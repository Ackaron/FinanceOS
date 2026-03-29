"use server";

import { prisma } from "@/lib/db/prisma";
import { revalidatePath } from "next/cache";

export async function getFunds() {
  try {
    return await prisma.sinkingFund.findMany({
      orderBy: { name: "asc" },
    });
  } catch (error) {
    console.error("Failed to fetch sinking funds:", error);
    return [];
  }
}

export async function createFund(
  name: string,
  allocationType: string = "PERCENT",
  allocationValue: number = 0,
  icon?: string,
  keywords?: string,
  colorHex?: string
) {
  try {
    const fund = await prisma.sinkingFund.create({
      data: { name, allocationType, allocationValue, icon, keywords, colorHex },
    });
    revalidatePath("/");
    return { success: true, fund };
  } catch (error) {
    console.error("Failed to create sinking fund:", error);
    return { success: false, error: "Не удалось создать фонд" };
  }
}

export async function updateFund(
  id: string,
  data: { name?: string; allocationType?: string; allocationValue?: number; icon?: string; keywords?: string; colorHex?: string }
) {
  try {
    const fund = await prisma.sinkingFund.update({
      where: { id },
      data,
    });
    revalidatePath("/");
    return { success: true, fund };
  } catch (error) {
    console.error("Failed to update sinking fund:", error);
    return { success: false, error: "Не удалось обновить фонд" };
  }
}

export async function addMoneyToFund(id: string, amount: number) {
  try {
    const fund = await prisma.sinkingFund.update({
      where: { id },
      data: {
        balance: { increment: amount },
      },
    });
    revalidatePath("/");
    return { success: true, fund };
  } catch (error) {
    console.error("Failed to add money to fund:", error);
    return { success: false, error: "Не удалось пополнить фонд" };
  }
}

export async function deleteFund(id: string) {
  try {
    await prisma.sinkingFund.delete({
      where: { id },
    });
    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Failed to delete sinking fund:", error);
    return { success: false, error: "Не удалось удалить фонд" };
  }
}
