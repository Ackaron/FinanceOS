/**
 * transactionHelpers.ts
 * Вынесенная логика сопоставления категорий, фондов и ключевых слов.
 * Нет зависимостей от Prisma — только чистые функции.
 */

// ------------- Types -------------

export interface ParsedInput {
  amount: number;
  description: string;
}

export interface MatchResult {
  fundId: string;
  categoryId: string | null;
  type: "FUND_SPEND";
  matchName: string;
}

// ------------- Helpers -------------

/**
 * Извлекает сумму (первое целое число) и описание (всё остальное) из строки ввода.
 */
export function extractAmountAndDescription(input: string): ParsedInput {
  const match = input.match(/(\d[\d\s]*)/);
  const amount = match ? parseInt(match[0].replace(/\s/g, ""), 10) : 0;
  const description = input.replace(/\d[\d\s]*/g, "").trim();
  return { amount, description };
}

/**
 * Нечёткое совпадение: поддерживает прямое включение и сравнение по корню слова.
 * SQLite-совместимо: нет запросов к БД, только in-memory.
 */
export function isFuzzyMatch(input: string, keywords: string): boolean {
  if (!keywords || keywords.trim() === "") return false;

  const normalizedInput = input.toLowerCase().trim();
  if (!normalizedInput) return false;

  const keywordList = keywords
    .toLowerCase()
    .split(",")
    .map((k) => k.trim())
    .filter((k) => k.length > 0);

  return keywordList.some((k) => {
    // Прямое включение
    if (normalizedInput.includes(k) || k.includes(normalizedInput)) return true;

    // Корневое совпадение (≥ 4 символов и ≥ 80% длины более короткого)
    const rootLen = Math.max(4, Math.floor(Math.min(normalizedInput.length, k.length) * 0.8));
    if (Math.min(normalizedInput.length, k.length) < rootLen) return normalizedInput === k;

    return normalizedInput.substring(0, rootLen) === k.substring(0, rootLen);
  });
}

/**
 * Атомарное разрешение типа транзакции: получив categoryId, ищет связанный SinkingFund.
 * Возвращает { fundId, categoryId, type: 'FUND_SPEND' } или null.
 *
 * Логика (Deep Resolve):
 *   1. Если передан fundId — сразу FUND_SPEND, пытаемся найти категорию-тёзку.
 *   2. Если передан categoryId — ищем фонд с точно таким же именем (trim).
 *
 * @param categoryId  - ID выбранной Category (или null)
 * @param fundId      - ID выбранного SinkingFund (или null)
 * @param allFunds    - результат prisma.sinkingFund.findMany()
 * @param allCats     - результат prisma.category.findMany()
 */
export function syncTransactionType(
  categoryId: string | null,
  fundId: string | null,
  allFunds: { id: string; name: string }[],
  allCats: { id: string; name: string }[]
): MatchResult | null {
  // Путь 1: fundId передан напрямую (пользователь кликнул карточку фонда)
  if (fundId) {
    const fund = allFunds.find((f) => f.id === fundId);
    if (!fund) return null;

    // Ищем категорию-тёзку для аналитики (cross-linking)
    const matchingCat = allCats.find(
      (c) => c.name.trim().toLowerCase() === fund.name.trim().toLowerCase()
    );

    return {
      fundId: fund.id,
      categoryId: matchingCat?.id ?? categoryId,
      type: "FUND_SPEND",
      matchName: fund.name,
    };
  }

  // Путь 2: categoryId передан, ищем фонд-тёзку
  if (categoryId) {
    const cat = allCats.find((c) => c.id === categoryId);
    if (!cat) return null;

    const matchingFund = allFunds.find(
      (f) => f.name.trim().toLowerCase() === cat.name.trim().toLowerCase()
    );

    if (matchingFund) {
      return {
        fundId: matchingFund.id,
        categoryId: cat.id,
        type: "FUND_SPEND",
        matchName: matchingFund.name,
      };
    }
  }

  return null; // Фонд не найден → обычный EXPENSE
}

/**
 * Добавляет новое ключевое слово в строку keywords, если его ещё нет.
 */
export function appendKeyword(existing: string | null, newWord: string): string {
  const words = (existing ?? "")
    .split(",")
    .map((k) => k.trim())
    .filter((k) => k.length > 0);
  const norm = newWord.toLowerCase().trim();
  if (!norm || words.includes(norm)) return existing ?? "";
  return [...words, norm].join(", ");
}
