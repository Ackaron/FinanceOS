"use client";

import React from "react";
import { ArrowUpRight, ArrowDownRight, RefreshCw, Activity } from "lucide-react";
import { formatCurrency } from "@/lib/utils/format";
import { Transaction, Category } from "@prisma/client";

interface TransactionWithCategory extends Transaction {
  category: Category | null;
}

interface TransactionLedgerProps {
  transactions: TransactionWithCategory[];
  isStealth: boolean;
}

export default function TransactionLedger({ transactions, isStealth }: TransactionLedgerProps) {
  const formatDate = (date: Date) => {
    const d = new Date(date);
    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();
    const isYesterday = new Date(now.setDate(now.getDate() - 1)).toDateString() === d.toDateString();

    const time = d.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
    
    if (isToday) return `Сегодня, ${time}`;
    if (isYesterday) return `Вчера, ${time}`;
    
    return d.toLocaleDateString("ru-RU", { day: "numeric", month: "short" }) + `, ${time}`;
  };

  return (
    <div className="bg-card border border-white/5 rounded-3xl p-6 flex flex-col">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-text-primary/5 rounded-lg text-text-muted">
          <Activity size={18} />
        </div>
        <h3 className="text-sm font-bold uppercase tracking-widest text-text-primary">Матрица Транзакций</h3>
      </div>

      <div className="space-y-3">
        {transactions.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-12 opacity-20">
            <Activity size={32} className="mb-4" />
            <p className="text-[10px] uppercase font-bold tracking-[0.3em]">История пуста</p>
          </div>
        ) : (
          transactions.map((tx) => {
            const isIncome = tx.type === "INCOME";
            const isExpense = tx.type === "EXPENSE";
            const isTransfer = !isIncome && !isExpense;

            return (
              <div 
                key={tx.id}
                className="group flex items-center gap-4 p-3 rounded-2xl bg-background/30 border border-white/5 hover:border-white/10 transition-all"
              >
                <div className={`p-2.5 rounded-xl ${
                  isIncome ? "bg-accent-success/10 text-accent-success" :
                  isExpense ? "bg-danger/10 text-danger" :
                  "bg-accent-info/10 text-accent-info"
                }`}>
                  {isIncome ? <ArrowDownRight size={16} /> :
                   isExpense ? <ArrowUpRight size={16} /> :
                   <RefreshCw size={16} />}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-[11px] font-mono font-bold text-text-primary truncate uppercase tracking-tight">
                    {tx.description || tx.category?.name || "Без описания"}
                  </p>
                  <p className="text-[9px] text-text-muted/50 font-medium uppercase tracking-tighter mt-0.5">
                    {formatDate(tx.createdAt)}
                  </p>
                </div>

                <div className="text-right">
                  <p className={`text-xs font-mono font-black ${
                    isIncome ? "text-accent-success" :
                    isExpense ? "text-danger" :
                    "text-accent-info"
                  }`}>
                    {isIncome ? "+" : isExpense ? "-" : ""}
                    {formatCurrency(tx.amount, isStealth)}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="mt-4 pt-4 border-t border-white/5 flex justify-between items-center opacity-30">
        <span className="text-[8px] uppercase font-bold tracking-[0.2em]">End of Feed</span>
        <div className="flex gap-1">
          <div className="w-1 h-1 rounded-full bg-text-muted" />
          <div className="w-1 h-1 rounded-full bg-text-muted" />
          <div className="w-1 h-1 rounded-full bg-text-muted" />
        </div>
      </div>
    </div>
  );
}
