"use server";

import { prisma } from "@/lib/db/prisma";
import { revalidatePath } from "next/cache";

export async function getDebts() {
  try {
    return await prisma.debt.findMany({
      orderBy: {
        dueDate: "asc",
      },
    });
  } catch (error) {
    console.error("Failed to fetch debts:", error);
    return [];
  }
}

export async function createDebt(data: {
  name: string;
  amount: number;
  minimumPayment: number;
  termMonths?: number;
  type: string;
  dueDate: Date;
  isPaid?: boolean;
}) {
  try {
    let finalDueDate = new Date(data.dueDate);
    if (data.type === "CREDIT" && data.isPaid) {
      finalDueDate.setMonth(finalDueDate.getMonth() + 1);
    }

    await prisma.debt.create({
      data: {
        name: data.name,
        amount: data.amount,
        minimumPayment: data.minimumPayment,
        termMonths: data.termMonths,
        type: data.type,
        dueDate: finalDueDate,
      },
    });
    revalidatePath("/");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function updateDebt(
  id: string,
  data: {
    name?: string;
    amount?: number;
    minimumPayment?: number;
    termMonths?: number | null;
    type?: string;
    dueDate?: Date;
    isPaid?: boolean;
  }
) {
  try {
    const currentDebt = await prisma.debt.findUnique({ where: { id } });
    if (!currentDebt) throw new Error("Debt not found");

    const finalData: any = { ...data };
    delete finalData.isPaid;

    if (data.isPaid && (data.type === "CREDIT" || (!data.type && currentDebt.type === "CREDIT"))) {
      const baseDate = data.dueDate ? new Date(data.dueDate) : new Date(currentDebt.dueDate);
      baseDate.setMonth(baseDate.getMonth() + 1);
      finalData.dueDate = baseDate;
    }

    await prisma.debt.update({
      where: { id },
      data: finalData,
    });
    revalidatePath("/");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function mergeDebts(sourceId: string, targetId: string, newTerms: {
  amount: number;
  minimumPayment: number;
  termMonths: number;
}) {
  try {
    await prisma.$transaction([
      prisma.debt.update({
        where: { id: targetId },
        data: {
          amount: newTerms.amount,
          minimumPayment: newTerms.minimumPayment,
          termMonths: newTerms.termMonths,
        },
      }),
      prisma.debt.delete({
        where: { id: sourceId },
      }),
    ]);
    revalidatePath("/");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function deleteDebt(id: string) {
  try {
    await prisma.debt.delete({
      where: { id },
    });
    revalidatePath("/");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
