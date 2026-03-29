"use server";

import { prisma } from "@/lib/db/prisma";
import { revalidatePath } from "next/cache";

export async function getEssentials() {
  try {
    return await prisma.essentialPayment.findMany({
      orderBy: { dayOfMonth: "asc" },
    });
  } catch (error) {
    console.error("Failed to fetch essentials:", error);
    return [];
  }
}

export async function createEssential(data: {
  name: string;
  amount: number;
  dayOfMonth: number;
  linkedIncome?: string;
  isPaid?: boolean;
}) {
  try {
    const lastPaidDate = data.isPaid ? new Date() : null;
    const lastPaidMonth = data.isPaid ? new Date().toISOString().slice(0, 7) : null;

    await prisma.essentialPayment.create({
      data: {
        name: data.name,
        amount: data.amount,
        dayOfMonth: data.dayOfMonth,
        linkedIncome: data.linkedIncome || "salary",
        lastPaidDate,
        lastPaidMonth,
      },
    });
    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Failed to create essential:", error);
    return { success: false, error: "Не удалось создать платеж" };
  }
}

export async function updateEssential(
  id: string,
  data: {
    name: string;
    amount: number;
    dayOfMonth: number;
    linkedIncome?: string;
    isPaid?: boolean;
  }
) {
  try {
    const lastPaidDate = data.isPaid ? new Date() : undefined;
    const lastPaidMonth = data.isPaid ? new Date().toISOString().slice(0, 7) : undefined;

    await prisma.essentialPayment.update({
      where: { id },
      data: {
        name: data.name,
        amount: data.amount,
        dayOfMonth: data.dayOfMonth,
        linkedIncome: data.linkedIncome || "salary",
        lastPaidDate,
        lastPaidMonth,
      },
    });
    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Failed to update essential:", error);
    return { success: false, error: "Не удалось обновить платеж" };
  }
}

export async function deleteEssential(id: string) {
  try {
    await prisma.essentialPayment.delete({ where: { id } });
    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Failed to delete essential:", error);
    return { success: false, error: "Не удалось удалить платеж" };
  }
}

export async function payEssential(id: string, accountId: string) {
  try {
    const result = await prisma.$transaction(async (tx) => {
      // 1. Получаем платеж
      const payment = await tx.essentialPayment.findUnique({ where: { id } });
      if (!payment) throw new Error("Платеж не найден");

      // 2. Проверяем счёт
      const account = await tx.account.findUnique({ where: { id: accountId } });
      if (!account) throw new Error("Счет не найден");
      if (account.balance < payment.amount) throw new Error("Недостаточно средств");

      // 3. Списываем со счета
      await tx.account.update({
        where: { id: accountId },
        data: { balance: { decrement: payment.amount } },
      });

      // 4. Создаем транзакцию
      await tx.transaction.create({
        data: {
          amount: payment.amount,
          type: "EXPENSE",
          accountId,
          description: `Оплата: ${payment.name}`,
        },
      });

      // 5. Фиксируем дату оплаты
      await tx.essentialPayment.update({
        where: { id },
        data: { lastPaidDate: new Date() },
      });

      return { success: true };
    });

    revalidatePath("/");
    revalidatePath("/transactions");
    return result;
  } catch (error) {
    console.error("Payment failed:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Не удалось выполнить оплату",
    };
  }
}
