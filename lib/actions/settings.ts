"use server";

import { prisma } from "@/lib/db/prisma";
import { revalidatePath } from "next/cache";

export async function getSettings() {
  let settings = await prisma.systemSettings.findUnique({
    where: { id: 1 },
  });

  if (!settings) {
    settings = await prisma.systemSettings.create({
      data: {
        id: 1,
        advanceDate: 20,
        salaryDate: 5,
        stealthMode: false,
      },
    });
  }

  return settings;
}

export async function updateSettings(data: {
  advanceDate?: number;
  salaryDate?: number;
  stealthMode?: boolean;
}) {
  const settings = await prisma.systemSettings.update({
    where: { id: 1 },
    data,
  });

  revalidatePath("/");
  revalidatePath("/settings");
  return { success: true, settings };
}

export async function toggleStealthMode() {
  const current = await getSettings();
  const settings = await prisma.systemSettings.update({
    where: { id: 1 },
    data: { stealthMode: !current.stealthMode },
  });

  revalidatePath("/");
  return { success: true, stealthMode: settings.stealthMode };
}
