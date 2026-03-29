"use server";

import { prisma } from "@/lib/db/prisma";
import { revalidatePath } from "next/cache";

export async function getGoals() {
  try {
    const goals = await prisma.goal.findMany({
      orderBy: { createdAt: "desc" },
    });
    return goals;
  } catch (error) {
    console.error("Ошибка при получении целей:", error);
    return [];
  }
}

export async function createGoal(data: {
  name: string;
  targetAmount: number;
  weightPercentage: number;
}) {
  try {
    // Валидация суммарного веса
    const existingGoals = await prisma.goal.findMany();
    const totalWeight = existingGoals.reduce((sum, g) => sum + g.weightPercentage, 0);

    if (totalWeight + data.weightPercentage > 100) {
      throw new Error("Суммарный вес целей не может превышать 100%");
    }

    const goal = await prisma.goal.create({
      data: {
        name: data.name,
        targetAmount: data.targetAmount,
        currentAmount: 0,
        weightPercentage: data.weightPercentage,
      },
    });

    revalidatePath("/");
    return { success: true, goal };
  } catch (error) {
    console.error("Ошибка при создании цели:", error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : "Не удалось создать цель" 
    };
  }
}

export async function updateGoal(id: string, data: {
  name?: string;
  targetAmount?: number;
  weightPercentage?: number;
}) {
  try {
    const goal = await prisma.goal.update({
      where: { id },
      data,
    });
    revalidatePath("/");
    return { success: true, goal };
  } catch (error) {
    console.error("Ошибка при обновлении цели:", error);
    return { success: false, error: "Не удалось обновить цель" };
  }
}

export async function deleteGoal(id: string) {
  try {
    await prisma.goal.delete({
      where: { id },
    });
    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Ошибка при удалении цели:", error);
    return { success: false, error: "Не удалось удалить цель" };
  }
}
