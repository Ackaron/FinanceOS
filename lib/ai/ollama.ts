// ─────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────

export type OllamaAction =
  | "SPEND"
  | "FUND_SPEND"
  | "FUND_TRANSFER"
  | "FUND_TO_GOAL"
  | "PAY_ESSENTIAL"
  | "INCOME_ERROR"
  | "ASK_CLARIFICATION";

export interface OllamaResponse {
  action: OllamaAction;
  amount: number;
  description: string;
  targetId: string | null;
  sourceId: string | null;
  confidence: number;
  message?: string;
  suggestions?: { id: string; name: string; type: "category" | "fund" | "goal" }[];
}

// ─────────────────────────────────────────────────────────
// Context types (from Prisma)
// ─────────────────────────────────────────────────────────

interface ContextCategory { id: string; name: string; keywords: string | null }
interface ContextFund     { id: string; name: string; keywords: string | null }
interface ContextEssential{ id: string; name: string }
interface ContextGoal     { id: string; name: string }

// ─────────────────────────────────────────────────────────
// queryOllama
// ─────────────────────────────────────────────────────────

export async function queryOllama(
  prompt: string,
  categories: ContextCategory[],
  funds: ContextFund[],
  essentials: ContextEssential[],
  goals: ContextGoal[]
): Promise<OllamaResponse> {

  const systemPrompt = `Ты — точный финансовый интеллект системы FinanceOS. Твоя задача — проанализировать ввод пользователя и вернуть один валидный JSON-объект.

### ДОСТУПНЫЙ КОНТЕКСТ:

КАТЕГОРИИ:
${categories.map(c => `  • id="${c.id}" name="${c.name}" keywords="${c.keywords ?? ""}"`).join("\n")}

ФОНДЫ (Sinking Funds):
${funds.map(f => `  • id="${f.id}" name="${f.name}"`).join("\n")}

СТРАТЕГИЧЕСКИЕ ЦЕЛИ (Goals):
${goals.map(g => `  • id="${g.id}" name="${g.name}"`).join("\n")}

ОБЯЗАТЕЛЬНЫЕ ПЛАТЕЖИ:
${essentials.map(e => `  • id="${e.id}" name="${e.name}"`).join("\n")}

---

### ПРАВИЛА РАСПОЗНАВАНИЯ ДЕЙСТВИЙ:

**ПЕРЕВОДЫ (action = "FUND_TO_GOAL" или "FUND_TRANSFER"):**
- Если пользователь говорит "перекинул", "переведи", "закинь с ... на ...", "перевожу" — это перевод, НЕ расход.
- "FUND_TO_GOAL": деньги идут ИЗ Фонда В Цель. sourceId = id Фонда, targetId = id Цели. Account.balance не меняется.
- "FUND_TRANSFER": деньги идут ИЗ одного Фонда В другой Фонд. sourceId = source fund id, targetId = target fund id.
- При переводах ищи совпадения по имени в ФОНДАХ и ЦЕЛЯХ. Например: "участок" → найди Goal с name="Участок".

**РАСХОДЫ:**
- "FUND_SPEND": трата из конкретного фонда (по name или keyword). targetId = fund id.
- "SPEND": обычный расход из категории. targetId = category id.

**ОСТОРОЖНОСТЬ (СКРОМНОСТЬ):**
- Если встречаешь технический жаргон ("колки", "порожек", "бридж", "датчик") без прямого совпадения в keywords — ставь confidence: 0.1, action: "ASK_CLARIFICATION".
- В suggestions предлагай 2-3 подходящих варианта из Фондов, Категорий или Целей.

**ОБЯЗАТЕЛЬНО:**
- amount и description всегда заполнять.
- confidence < 0.8 → action = "ASK_CLARIFICATION".
- Вернуть ТОЛЬКО валидный JSON. Без комментариев, без markdown-оберток.

---

### ФОРМАТ JSON:
{
  "action": "SPEND|FUND_SPEND|FUND_TRANSFER|FUND_TO_GOAL|ASK_CLARIFICATION",
  "amount": number,
  "description": "...",
  "targetId": "uuid или null",
  "sourceId": "uuid или null",
  "confidence": number,
  "message": "вопрос пользователю (только для ASK_CLARIFICATION)",
  "suggestions": [{ "id": "uuid", "name": "название", "type": "category|fund|goal" }]
}`;

  const response = await fetch("http://localhost:11434/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "deepseek-r1:8b",
      prompt: `СИСТЕМНАЯ УСТАНОВКА:\n${systemPrompt}\n\nПОЛЬЗОВАТЕЛЬ: ${prompt}`,
      stream: false,
    }),
  });

  if (!response.ok) {
    throw new Error(`Ollama Error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  let text: string = data.response ?? "";

  // Strip <think>...</think> blocks (DeepSeek R1)
  text = text.replace(/<think>[\s\S]*?<\/think>/g, "").trim();
  console.log("[Ollama RAW]", text);

  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("JSON не найден в ответе Ollama");

  const result = JSON.parse(jsonMatch[0]) as OllamaResponse;
  result.confidence ??= 1.0;

  return result;
}
