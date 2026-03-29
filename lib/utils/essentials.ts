import { EssentialPayment } from "@prisma/client";

export type EssentialStatus = "PAID" | "DUE" | "PENDING";

/**
 * Определяет статус обязательного платежа:
 * - PAID: если payment.lastPaidDate существует и относится к текущему календарному месяцу.
 * - DUE: если платёж ещё не оплачен, и сегодняшнее число >= dayOfMonth.
 * - PENDING: платёж ещё не наступил.
 */
export function getEssentialStatus(payment: EssentialPayment): EssentialStatus {
  const now = new Date();
  const today = now.getDate();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  if (payment.lastPaidDate) {
    const lastPaid = new Date(payment.lastPaidDate);
    const paidInCurrentMonth =
      lastPaid.getMonth() === currentMonth &&
      lastPaid.getFullYear() === currentYear;

    if (paidInCurrentMonth) {
      return "PAID";
    }
  }

  // Если сегодня >= дню оплаты — пора платить
  if (today >= payment.dayOfMonth) {
    return "DUE";
  }

  // Платёж ещё впереди
  return "PENDING";
}
