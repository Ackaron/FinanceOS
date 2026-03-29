import React from "react";
import { getRecentTransactions } from "@/lib/actions/transactions";
import { getSettings } from "@/lib/actions/settings";
import TransactionLedger from "@/components/dashboard/TransactionLedger";
import { ArrowLeft, Activity } from "lucide-react";
import Link from "next/link";

export default async function TransactionsPage() {
  const transactions = await getRecentTransactions(500); // Показываем много
  const settings = await getSettings();

  return (
    <div className="flex flex-col gap-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-6">
          <Link 
            href="/" 
            className="p-3 bg-card border border-white/5 rounded-2xl hover:bg-white/5 transition-all text-text-muted hover:text-text-primary group"
          >
            <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
          </Link>
          <div>
            <h1 className="text-4xl font-black uppercase tracking-tighter text-text-primary neon-text-info">
              МАТРИЦА / ИСТОРИЯ
            </h1>
            <p className="text-text-muted font-mono text-xs uppercase tracking-widest mt-1">
              Full Transaction Audit Log
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-3 px-4 py-2 bg-accent-info/10 rounded-full border border-accent-info/20">
          <Activity size={14} className="text-accent-info animate-pulse" />
          <span className="text-[10px] font-black uppercase tracking-widest text-accent-info">
            {transactions.length} ЗАПИСЕЙ
          </span>
        </div>
      </div>

      <div className="max-w-4xl">
        <TransactionLedger transactions={transactions as any} isStealth={settings.stealthMode} />
      </div>
    </div>
  );
}
