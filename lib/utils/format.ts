/**
 * Formats a number as a currency string.
 * If isStealth is true, masks the amount with asterisks.
 */
export function formatCurrency(amount: number, isStealth: boolean = false): string {
  if (isStealth) {
    return "*** ₽";
  }

  return new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Simplified version that returns just the masked string or the formatted number
 */
export function formatAmount(amount: number, isStealth: boolean = false): string {
  if (isStealth) {
    return "***";
  }

  return amount.toLocaleString("ru-RU", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
}
