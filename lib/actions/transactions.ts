"use server";

import { prisma } from "@/lib/db/prisma";
import { revalidatePath } from "next/cache";
import { queryOllama, OllamaResponse, OllamaAction } from "@/lib/ai/ollama";
import {
  extractAmountAndDescription,
  isFuzzyMatch,
  syncTransactionType,
  appendKeyword,
} from "./transactionHelpers";

// ─────────────────────────────────────────────────────────
// Lightweight row types (for in-memory JS matching)
// ─────────────────────────────────────────────────────────

interface FundRow     { id: string; name: string; keywords: string | null }
interface CatRow      { id: string; name: string; parentId: string | null; keywords: string | null }
interface GoalRow     { id: string; name: string }
interface EssentialRow{ id: string; name: string }

// ─────────────────────────────────────────────────────────
// Response types
// ─────────────────────────────────────────────────────────

interface Suggestion {
  id: string;
  name: string;
  type: "category" | "fund" | "goal";
}

type ActionResult =
  | { success: true; transaction: object }
  | {
      success: true;
      action: "ASK_CLARIFICATION";
      message: string;
      transactionId: string;
      amount: number;
      suggestions: Suggestion[];
    }
  | { success: false; error: string };

type ResolveResult =
  | { success: true; transaction: object; message: string }
  | { success: false; error: string };

// ─────────────────────────────────────────────────────────
// Deduplication helper
// ─────────────────────────────────────────────────────────

/** Merge suggestions with the same name, preferring fund > goal > category. */
function deduplicateSuggestions(raw: Suggestion[]): Suggestion[] {
  const map = new Map<string, Suggestion>();
  const priority: Record<Suggestion["type"], number> = { fund: 2, goal: 1, category: 0 };
  for (const s of raw) {
    const key = s.name.toLowerCase().trim();
    const existing = map.get(key);
    if (!existing || priority[s.type] > priority[existing.type]) {
      map.set(key, s);
    }
  }
  return Array.from(map.values());
}

// ─────────────────────────────────────────────────────────
// DB fetch helpers (raw SQL workaround for Prisma type lag)
// ─────────────────────────────────────────────────────────

async function fetchFunds(): Promise<FundRow[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (prisma as any).sinkingFund.findMany({
    select: { id: true, name: true, keywords: true },
  });
}

async function fetchCategories(): Promise<CatRow[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (prisma as any).category.findMany({
    select: { id: true, name: true, parentId: true, keywords: true },
  });
}

async function fetchGoals(): Promise<GoalRow[]> {
  return prisma.goal.findMany({ select: { id: true, name: true } });
}

async function fetchEssentials(): Promise<EssentialRow[]> {
  return prisma.essentialPayment.findMany({ select: { id: true, name: true } });
}

// ─────────────────────────────────────────────────────────
// processTerminalCommand
// ─────────────────────────────────────────────────────────

export async function processTerminalCommand(rawInput: string): Promise<ActionResult> {
  try {
    const [allCategories, funds, essentials, goals] = await Promise.all([
      fetchCategories(),
      fetchFunds(),
      fetchEssentials(),
      fetchGoals(),
    ]);

    const childCategories = allCategories.filter((c) => c.parentId !== null);
    const parentCategories = allCategories.filter((c) => c.parentId === null);

    const { amount, description } = extractAmountAndDescription(rawInput);

    // ── Transfer detection shortcut ──────────────────────────────
    const isTransfer = /перекин|переведи|перевел|перевёл|перевожу|закин|отправил|отправь|положи на|пополни|скинул|скинь|transfer|add to/i.test(rawInput);

    console.log("[TERM]", JSON.stringify({ rawInput, amount, isTransfer, goals: goals.map(g => g.name) }));

    if (isTransfer && amount > 0) {
      const inputLower = rawInput.toLowerCase();

      // Find matching goal in the input text
      const goalMatch = goals.find((g) => inputLower.includes(g.name.toLowerCase()));
      console.log("[TERM] goalMatch:", goalMatch?.name ?? "NONE");

      if (goalMatch) {
        // Check if a named fund is the source (e.g. "с гитары", "из гитары")
        const fundSource = funds.find((f) => inputLower.includes(f.name.toLowerCase()));

        // Fund → Goal if a named fund is found, otherwise Account → Goal (default)
        // sourceId: null = Account is source, no Sinking Fund involved
        return finalizeTransaction(
          {
            action: "FUND_TO_GOAL",
            amount,
            description: `Перевод в цель «${goalMatch.name}»`,
            targetId: goalMatch.id,
            sourceId: fundSource?.id ?? null,
            confidence: 1.0,
          },
          allCategories, funds, goals
        );
      }

      // Transfer keyword found but no goal matched — check fund-to-fund
      const fundTarget = funds.find((f) => inputLower.includes(f.name.toLowerCase()));
      const fundSource = funds.filter((f) => inputLower.includes(f.name.toLowerCase()));
      if (fundSource.length >= 2) {
        // Two funds mentioned → FUND_TRANSFER
        return finalizeTransaction(
          { action: "FUND_TRANSFER", amount, description: rawInput.trim(), targetId: fundSource[1].id, sourceId: fundSource[0].id, confidence: 1.0 },
          allCategories, funds, goals
        );
      }
      // Otherwise fall through to AI for ambiguous transfers
    }

    // ── Hard Rules (Bottom-Up Keyword Priority) ──────────────────
    if (!isTransfer && amount > 0 && description.length > 1) {
      const matchedFund = funds.find((f) => isFuzzyMatch(description, f.keywords ?? ""));
      if (matchedFund) {
        return finalizeTransaction(
          { action: "FUND_SPEND", amount, description, targetId: matchedFund.id, sourceId: null, confidence: 1.0 },
          allCategories, funds, goals
        );
      }

      const matchedChild = childCategories.find((c) => isFuzzyMatch(description, c.keywords ?? ""));
      if (matchedChild) {
        const relatedFund = funds.find(
          (f) => f.name.trim().toLowerCase() === matchedChild.name.trim().toLowerCase()
        );
        return finalizeTransaction(
          {
            action: relatedFund ? "FUND_SPEND" : "SPEND",
            amount, description,
            targetId: relatedFund ? relatedFund.id : matchedChild.id,
            sourceId: null, confidence: 1.0,
          },
          allCategories, funds, goals
        );
      }

      const matchedParent = parentCategories.find((c) => isFuzzyMatch(description, c.keywords ?? ""));
      if (matchedParent) {
        return finalizeTransaction(
          { action: "SPEND", amount, description, targetId: matchedParent.id, sourceId: null, confidence: 1.0 },
          allCategories, funds, goals
        );
      }
    }

    // ── AI Fallback ──────────────────────────────────────────────
    const aiResponse = await queryOllama(rawInput, allCategories, funds, essentials, goals);
    return finalizeTransaction(aiResponse, allCategories, funds, goals);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Неизвестная ошибка";
    console.error("[processTerminalCommand]", message);
    return { success: false, error: message };
  }
}

// ─────────────────────────────────────────────────────────
// finalizeTransaction (internal)
// ─────────────────────────────────────────────────────────

async function finalizeTransaction(
  aiResponse: OllamaResponse,
  allCategories: CatRow[],
  allFunds: FundRow[],
  allGoals: GoalRow[]
): Promise<ActionResult> {
  const account =
    (await prisma.account.findFirst({ where: { type: { in: ["Checking", "debit", "Cash"] } } }))
    ?? (await prisma.account.findFirst());

  if (!account) throw new Error("Счет не найден");

  const rawTargetId = aiResponse.targetId?.trim() || null;
  const rawSourceId = aiResponse.sourceId?.trim() || null;

  let categoryId: string | null = null;
  let fundId: string | null = null;

  if (aiResponse.action === "SPEND") {
    categoryId = rawTargetId;
  } else if (aiResponse.action === "FUND_SPEND") {
    fundId = rawTargetId;
    const fund = allFunds.find((f) => f.id === fundId);
    if (fund) {
      const matchCat = allCategories.find(
        (c) => c.name.trim().toLowerCase() === fund.name.trim().toLowerCase()
      );
      if (matchCat) categoryId = matchCat.id;
    }
  }

  const typeMap: Partial<Record<OllamaAction, string>> = {
    FUND_SPEND: "FUND_SPEND",
    FUND_TRANSFER: "TRANSFER",
    FUND_TO_GOAL: "FUND_TO_GOAL",
    SPEND: "EXPENSE",
    PAY_ESSENTIAL: "EXPENSE",
  };
  const txType = typeMap[aiResponse.action] ?? "EXPENSE";

  const isPending = aiResponse.confidence < 0.8 || aiResponse.action === "ASK_CLARIFICATION";
  const status = isPending ? "PENDING_REVIEW" : "CONFIRMED";

  // Use raw Prisma client to sidestep type-lag until next generate
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = prisma as any;

  const result = await prisma.$transaction(async (tx) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const ctx = tx as any;

    if (status === "CONFIRMED") {
      switch (aiResponse.action) {
        case "FUND_SPEND": {
          if (!fundId) throw new Error("fundId обязателен для FUND_SPEND");
          await ctx.sinkingFund.update({ where: { id: fundId }, data: { balance: { decrement: aiResponse.amount } } });
          await ctx.account.update({ where: { id: account.id }, data: { balance: { decrement: aiResponse.amount } } });
          break;
        }
        case "FUND_TO_GOAL": {
          if (!rawTargetId) throw new Error("targetId (Goal ID) обязателен для FUND_TO_GOAL");
          if (rawSourceId) {
            // Fund → Goal: Fund balance ↓, Goal progress ↑
            await ctx.sinkingFund.update({ where: { id: rawSourceId }, data: { balance: { decrement: aiResponse.amount } } });
          } else {
            // Account → Goal (из свободных): Account MUST NOT BE DECREMENTED.
            // By purely increasing Goal.currentAmount, NetLiquidity automatically drops.
            // Thus, we literally do nothing to the Account row.
          }
          await ctx.goal.update({ where: { id: rawTargetId }, data: { currentAmount: { increment: aiResponse.amount } } });
          break;
        }
        case "FUND_TRANSFER": {
          if (!rawSourceId || !rawTargetId) throw new Error("sourceId и targetId обязательны для FUND_TRANSFER");
          await ctx.sinkingFund.update({ where: { id: rawSourceId }, data: { balance: { decrement: aiResponse.amount } } });
          await ctx.sinkingFund.update({ where: { id: rawTargetId }, data: { balance: { increment: aiResponse.amount } } });
          break;
        }
        default: {
          await ctx.account.update({ where: { id: account.id }, data: { balance: { decrement: aiResponse.amount } } });
        }
      }
    }

    const storeFundId = aiResponse.action === "FUND_SPEND" ? fundId : rawSourceId;

    const transaction = await ctx.transaction.create({
      data: {
        amount: aiResponse.amount,
        type: txType,
        description: aiResponse.description,
        accountId: account.id,
        categoryId,
        fundId: storeFundId,
        status,
      },
      include: { category: true, fund: true },
    });

    return transaction;
  });

  revalidatePath("/");

  if (result.status === "PENDING_REVIEW") {
    const rawSuggestions: Suggestion[] = (aiResponse.suggestions ?? []) as Suggestion[];
    return {
      success: true,
      action: "ASK_CLARIFICATION",
      message: aiResponse.message ?? `Я не уверен, куда отнести "${result.description}".`,
      transactionId: result.id,
      amount: result.amount,
      suggestions: deduplicateSuggestions(rawSuggestions),
    };
  }

  return { success: true, transaction: result };
}

// ─────────────────────────────────────────────────────────
// resolvePendingTransaction
// ─────────────────────────────────────────────────────────

export async function resolvePendingTransaction(
  id: string,
  categoryId: string | null,
  fundId: string | null,
  goalId: string | null = null
): Promise<ResolveResult> {
  try {
    const safeCategoryId = !categoryId || categoryId === "null" ? null : categoryId;
    const safeFundId     = !fundId     || fundId === "null"     ? null : fundId;
    const safeGoalId     = !goalId     || goalId === "null"     ? null : goalId;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = prisma as any;

    const transaction = await db.transaction.findUnique({ where: { id } });
    if (!transaction) throw new Error("Транзакция не найдена");

    const [allFunds, allCats, allGoals] = await Promise.all([
      fetchFunds(),
      fetchCategories(),
      fetchGoals(),
    ]);

    // ── Case 1: Goal selected → FUND_TO_GOAL ────────────────────
    if (safeGoalId) {
      const sourceFundId = transaction.fundId as string | null;

      await prisma.$transaction(async (tx) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const ctx = tx as any;

        if (sourceFundId) {
          // Fund → Goal: Fund balance ↓, Goal currentAmount ↑
          // NO account involvement, both are already earmarked funds vs Net Liquidity
          await ctx.sinkingFund.update({ where: { id: sourceFundId }, data: { balance: { decrement: transaction.amount } } });
        } else {
          // Account → Goal (из свободных): Account balance MUST NOT BE DECREMENTED.
          // Why? NetLiquidity = AccountBalance - TotalGoals - TotalFunds.
          // By increasing Goal.currentAmount, NetLiquidity automatically drops.
          // If we also drop AccountBalance, we double-charge NetLiquidity.
        }

        await ctx.goal.update({ where: { id: safeGoalId }, data: { currentAmount: { increment: transaction.amount } } });

        await ctx.transaction.update({
          where: { id },
          data: { status: "CONFIRMED", type: "FUND_TO_GOAL", fundId: sourceFundId },
        });
      });

      revalidatePath("/");
      const goal = allGoals.find((g) => g.id === safeGoalId);
      return { success: true, transaction: {}, message: `✓ Перевод в Цель «${goal?.name ?? ""}» подтверждён.` };
    }

    // ── Case 2: Fund/Category → FUND_SPEND or EXPENSE ───────────
    const syncResult = syncTransactionType(safeCategoryId, safeFundId, allFunds, allCats);
    const finalFundId     = syncResult?.fundId ?? null;
    const finalCategoryId = syncResult?.categoryId ?? safeCategoryId;
    const finalType       = syncResult ? "FUND_SPEND" : "EXPENSE";
    const fundName        = syncResult?.matchName ?? null;

    const updatedTx = await prisma.$transaction(async (tx) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const ctx = tx as any;

      if (finalType === "FUND_SPEND" && finalFundId) {
        await ctx.sinkingFund.update({ where: { id: finalFundId }, data: { balance: { decrement: transaction.amount } } });
        await ctx.account.update({ where: { id: transaction.accountId }, data: { balance: { decrement: transaction.amount } } });
      } else {
        await ctx.account.update({ where: { id: transaction.accountId }, data: { balance: { decrement: transaction.amount } } });
      }

      const updated = await ctx.transaction.update({
        where: { id },
        data: { categoryId: finalCategoryId, fundId: finalFundId, status: "CONFIRMED", type: finalType },
        include: { category: true, fund: true },
      });

      // Auto-learning
      const newKeyword = (transaction.description as string | null)?.toLowerCase().trim() ?? "";
      if (newKeyword.length > 2) {
        if (finalFundId) {
          const fund = allFunds.find((f) => f.id === finalFundId);
          if (fund) await ctx.sinkingFund.update({ where: { id: finalFundId }, data: { keywords: appendKeyword(fund.keywords, newKeyword) } });
        } else if (finalCategoryId) {
          const cat = allCats.find((c) => c.id === finalCategoryId);
          if (cat) await ctx.category.update({ where: { id: finalCategoryId }, data: { keywords: appendKeyword(cat.keywords, newKeyword) } });
        }
      }

      return updated;
    });

    revalidatePath("/");

    const message = fundName
      ? `✓ Обучение завершено. Списано из Фонда «${fundName}»`
      : `✓ Обучение завершено. Транзакция подтверждена.`;

    return { success: true, transaction: updatedTx, message };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Неизвестная ошибка";
    console.error("[resolvePendingTransaction]", message);
    return { success: false, error: message };
  }
}

// ─────────────────────────────────────────────────────────
// Read queries
// ─────────────────────────────────────────────────────────

export async function getPendingTransactions() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (prisma as any).transaction.findMany({
    where: { status: "PENDING_REVIEW" },
    include: { category: true, fund: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function getRecentTransactions(limit = 15) {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return await (prisma as any).transaction.findMany({
      where: { status: "CONFIRMED", type: { in: ["EXPENSE", "FUND_SPEND", "FUND_TO_GOAL", "TRANSFER"] } },
      take: limit,
      orderBy: { date: "desc" },
      include: { category: true, account: true, fund: true },
    });
  } catch { return []; }
}

export async function getMonthlyTopExpenses() {
  try {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return await (prisma as any).transaction.findMany({
      where: {
        status: "CONFIRMED",
        type: { in: ["EXPENSE", "FUND_SPEND"] },
        date: { gte: startOfMonth },
      },
      include: { category: true, account: true, fund: true },
      orderBy: { amount: "desc" },
      take: 5,
    });
  } catch { return []; }
}
