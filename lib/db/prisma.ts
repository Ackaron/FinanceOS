// Prisma Client singleton with schema update support
import { PrismaClient } from "@prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import path from "path";
import fs from "fs";

const globalForPrisma = global as unknown as { prisma: PrismaClient };

// Настройка пути к БД: перемещаем в папку prisma/ для консистентности
const dbDir = path.join(process.cwd(), "prisma");
const dbFile = path.join(dbDir, "financeos.db");

// Гарантируем, что директория существует перед инициализацией better-sqlite3
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const adapter = new PrismaBetterSqlite3({ url: dbFile });

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    adapter,
    log: ["query"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
