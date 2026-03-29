"use server";

import { prisma } from "@/lib/db/prisma";
import { revalidatePath } from "next/cache";

export async function distributeIncome(
  data: {
    accountId: string;
    totalAmount: number;
    essentialsTotal: number;
    goalsPercent: number;
    fundsPercent: number;
    description?: string;
  }
) {
  try {
    return await prisma.$transaction(async (tx) => {
      // 1. Update Account Balance
      const account = await tx.account.update({
        where: { id: data.accountId },
        data: {
          balance: { increment: data.totalAmount },
        },
      });

      // 2. Create Transaction Record
      await tx.transaction.create({
        data: {
          amount: data.totalAmount,
          type: "INCOME",
          accountId: data.accountId,
          description:
            data.description ||
            `Waterfall 2.0: Доход ${data.totalAmount} ₽ (Резерв: ${data.essentialsTotal} ₽)`,
        },
      });

      // Disposable 1: After mandatory payments
      const residual1 = Math.max(0, data.totalAmount - data.essentialsTotal);

      // 3. FIXED Sinking Funds (Highest priority after essentials)
      const allFunds = await tx.sinkingFund.findMany();
      const fixedFunds = allFunds.filter((f) => f.allocationType === "FIXED");

      let fixedTotal = 0;
      for (const fund of fixedFunds) {
        const amountToCredit = Math.min(
          residual1 - fixedTotal,
          fund.allocationValue
        );
        if (amountToCredit > 0) {
          await tx.sinkingFund.update({
            where: { id: fund.id },
            data: { balance: { increment: amountToCredit } },
          });
          fixedTotal += amountToCredit;
        }
      }

      // Disposable 2: Residual for percentage distribution
      const residual2 = Math.max(0, residual1 - fixedTotal);
      const goalsAllocation = (residual2 * data.goalsPercent) / 100;
      const fundsAllocation = (residual2 * data.fundsPercent) / 100;

      // 4. Distribute Strategic Goals (%)
      if (goalsAllocation > 0) {
        const goals = await tx.goal.findMany();
        const totalGoalWeight = goals.reduce(
          (sum, g) => sum + (g.weightPercentage || 0),
          0
        );

        for (const goal of goals) {
          if (goal.weightPercentage > 0) {
            const contribution =
              (goalsAllocation * goal.weightPercentage) / (totalGoalWeight || 1);
            await tx.goal.update({
              where: { id: goal.id },
              data: { currentAmount: { increment: contribution } },
            });
          }
        }
      }

      // 5. Distribute PERCENT Sinking Funds
      if (fundsAllocation > 0) {
        const percentFunds = allFunds.filter(
          (f) => f.allocationType === "PERCENT"
        );
        const totalFundWeight = percentFunds.reduce(
          (sum, f) => sum + (f.allocationValue || 0),
          0
        );

        if (percentFunds.length > 0) {
          for (const fund of percentFunds) {
            if (fund.allocationValue > 0) {
              const contribution =
                (fundsAllocation * fund.allocationValue) /
                (totalFundWeight || 1);
              await tx.sinkingFund.update({
                where: { id: fund.id },
                data: { balance: { increment: contribution } },
              });
            }
          }
        }
      }

      revalidatePath("/");
      return { success: true, account };
    });
  } catch (error) {
    console.error("Income distribution failed:", error);
    return { success: false, error: "Не удалось распределить доход" };
  }
}
