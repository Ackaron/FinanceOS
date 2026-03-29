"use server";

import { prisma } from "@/lib/db/prisma";
import { revalidatePath } from "next/cache";

export async function resetSystemData() {
  try {
    await prisma.$transaction([
      // 1. Удаляем все транзакции
      prisma.transaction.deleteMany(),
      
      // 2. Сбрасываем текущие накопления в целях
      prisma.goal.updateMany({
        data: {
          currentAmount: 0
        }
      }),
      
      // 3. Обнуляем балансы всех счетов
      prisma.account.updateMany({
        data: {
          balance: 0
        }
      }),

      // 4. Сбрасываем фонды амортизации
      prisma.sinkingFund.updateMany({
        data: {
          balance: 0
        }
      })
    ]);

    revalidatePath("/");
    revalidatePath("/transactions");
    
    return { success: true };
  } catch (error) {
    console.error("System Reset Failed:", error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : "Не удалось сбросить данные системы" 
    };
  }
}
