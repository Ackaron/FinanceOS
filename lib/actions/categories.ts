"use server";

import { prisma } from "@/lib/db/prisma";
import { revalidatePath } from "next/cache";

export async function getCategories() {
  try {
    return await prisma.category.findMany({
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: { transactions: true }
        }
      }
    });
  } catch (error) {
    console.error("Failed to fetch categories:", error);
    return [];
  }
}

export async function createCategory(data: {
  name: string;
  colorHex: string;
  keywords?: string;
  parentId?: string;
}) {
  try {
    await prisma.category.create({
      data: {
        name: data.name,
        colorHex: data.colorHex,
        keywords: data.keywords,
        parentId: data.parentId,
      },
    });
    revalidatePath("/");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function updateCategory(
  id: string,
  data: {
    name?: string;
    colorHex?: string;
    keywords?: string;
    parentId?: string | null;
  }
) {
  try {
    await prisma.category.update({
      where: { id },
      data,
    });
    revalidatePath("/");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function deleteCategory(id: string) {
  try {
    const category = await prisma.category.findUnique({
      where: { id },
      include: {
        _count: {
          select: { transactions: true }
        }
      }
    });

    if (category && category._count.transactions > 0) {
      throw new Error(`Недопустимо: Категория "${category.name}" содержит ${category._count.transactions} транзакций. Сначала удалите или переместите их.`);
    }

    // Проверка на наличие подкатегорий
    const childrenCount = await prisma.category.count({
      where: { parentId: id }
    });

    if (childrenCount > 0) {
      throw new Error(`Недопустимо: Категория содержит ${childrenCount} подкатегорий. Сначала удалите или переместите их.`);
    }

    await prisma.category.delete({
      where: { id },
    });
    revalidatePath("/");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
