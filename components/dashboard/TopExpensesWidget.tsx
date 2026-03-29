"use client";

import React from "react";
import { ArrowUpRight, ArrowDownRight, RefreshCw, Trophy, ChevronRight } from "lucide-react";
import { formatCurrency } from "@/lib/utils/format";
import Link from "next/link";

interface TopExpensesWidgetProps {
  transactions: any[];
  isStealth: boolean;
}

export default function TopExpensesWidget({ transactions, isStealth }: TopExpensesWidgetProps) {
  const formatDate = (date: Date) => {
    const d = new Date(date);
    return d.toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
  };

  return (
    <div className="bg-card/40 border border-white/5 rounded-[2.5rem] p-8 flex flex-col h-full group hover:border-white/10 transition-all">
      <div className="flex justify-between items-center mb-8">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-danger/10 rounded-xl text-danger">
            <Trophy size={18} />
          </div>
          <div>
            <h3 className="text-xs uppercase font-black tracking-widest text-text-primary">Топ-5 Расходов</h3>
            <p className="text-[10px] text-text-muted uppercase font-bold tracking-tighter mt-1">Антирейтинг месяца</p>
          </div>
        </div>
      </div>

      <div className="space-y-4 flex-1">
        {transactions.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-12 opacity-20">
            <Trophy size={32} className="mb-4" />
            <p className="text-[10px] uppercase font-bold tracking-[0.3em]">История пуста</p>
          </div>
        ) : (
          transactions.map((tx, index) => {
            return (
              <div 
                key={tx.id}
                className="flex items-center gap-4 group/item"
              >
                <div className="flex-shrink-0 w-8 text-[10px] font-black text-text-muted/30 group-hover/item:text-danger transition-colors italic">
                  #{index + 1}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-text-primary truncate uppercase tracking-tight">
                    {tx.description || tx.category?.name || "Без описания"}
                  </p>
                  <p className="text-[9px] text-text-muted/50 font-medium uppercase tracking-tighter mt-0.5">
                    {tx.category?.name || "Прочее"} • {formatDate(tx.date || tx.createdAt)}
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-sm font-mono font-black text-danger">
                    -{formatCurrency(tx.amount, isStealth)}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>

      <Link 
        href="/transactions" 
        className="mt-8 flex items-center justify-center gap-2 py-4 bg-background/40 hover:bg-white/5 rounded-2xl border border-white/5 text-[10px] font-black uppercase tracking-[0.2em] text-text-muted hover:text-text-primary transition-all active:scale-[0.98]"
      >
        <span>Смотреть все</span>
        <ChevronRight size={14} className="text-accent-info" />
      </Link>
    </div>
  );
}
