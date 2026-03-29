"use server";

import { prisma } from "@/lib/db/prisma";
import { revalidatePath } from "next/cache";

export async function getAccounts() {
  try {
    const accounts = await prisma.account.findMany({
      orderBy: { createdAt: "asc" },
    });
    return accounts;
  } catch (error) {
    console.error("Ошибка при получении счетов:", error);
    return [];
  }
}

export async function createAccount(formData: FormData) {
  const name = formData.get("name") as string;
  const balanceRaw = formData.get("balance") as string;
  const balance = parseFloat(balanceRaw) || 0;
  const type = (formData.get("type") as string) || "debit";
  const currency = (formData.get("currency") as string) || "RUB";

  console.log("Attempting to create account:", { name, balance, type, currency });

  if (!name) {
    return { success: false, error: "Название счета обязательно" };
  }

  try {
    const newAccount = await prisma.account.create({
      data: {
        name,
        balance,
        type,
        currency,
      },
    });
    console.log("Account created successfully:", newAccount.id);
    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Error creating account:", error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : "Не удалось создать счет в базе данных" 
    };
  }
}

export async function updateAccount(id: string, data: {
  name?: string;
  balance?: number;
  type?: string;
}) {
  try {
    const account = await prisma.account.update({
      where: { id },
      data,
    });
    revalidatePath("/");
    return { success: true, account };
  } catch (error) {
    console.error("Ошибка при обновлении счета:", error);
    return { success: false, error: "Не удалось обновить счет" };
  }
}

export async function deleteAccount(id: string) {
  try {
    await prisma.account.delete({
      where: { id },
    });
    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Ошибка при удалении счета:", error);
    return { success: false, error: "Не удалось удалить счет" };
  }
}
