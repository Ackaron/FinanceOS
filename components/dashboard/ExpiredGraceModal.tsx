"use client";

import React, { useState } from "react";
import { Debt } from "@prisma/client";
import { X, AlertTriangle, CheckCircle2, RefreshCcw, Layers, ArrowRight } from "lucide-react";
import { formatCurrency } from "@/lib/utils/format";
import { deleteDebt, updateDebt, mergeDebts } from "@/lib/actions/debts";

interface ExpiredGraceModalProps {
  debts: Debt[];
  isStealth?: boolean;
}

export default function ExpiredGraceModal({ debts, isStealth = false }: ExpiredGraceModalProps) {
  const [step, setStep] = useState<"SELECT_ACTION" | "CONVERT" | "MERGE">("SELECT_ACTION");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [targetDebtId, setTargetDebtId] = useState<string>("");

  // Находим первый просроченный грейс
  const expiredDebt = debts.find(d => d.type === "GRACE" && new Date(d.dueDate) < new Date());

  if (!expiredDebt) return null;

  const handlePaid = async () => {
    setIsSubmitting(true);
    await deleteDebt(expiredDebt.id);
    setIsSubmitting(false);
  };

  const handleConvert = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    const formData = new FormData(e.currentTarget);
    await updateDebt(expiredDebt.id, {
      type: "CREDIT",
      minimumPayment: parseFloat(formData.get("minimumPayment") as string),
      termMonths: parseInt(formData.get("termMonths") as string),
      dueDate: new Date(formData.get("dueDate") as string),
    });
    setIsSubmitting(false);
    setStep("SELECT_ACTION");
  };

  const handleMerge = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    const formData = new FormData(e.currentTarget);
    const targetId = formData.get("targetId") as string;
    const targetDebt = debts.find(d => d.id === targetId)!;

    await mergeDebts(expiredDebt.id, targetId, {
      amount: targetDebt.amount + expiredDebt.amount,
      minimumPayment: parseFloat(formData.get("minimumPayment") as string),
      termMonths: parseInt(formData.get("termMonths") as string),
    });
    setIsSubmitting(false);
    setStep("SELECT_ACTION");
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-background/95 backdrop-blur-xl animate-in fade-in duration-500">
      <div className="bg-card w-full max-w-lg border border-danger/30 rounded-[2.5rem] p-10 shadow-[0_0_50px_rgba(239,68,68,0.15)] relative overflow-hidden">
        {/* Glow effect */}
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-danger/10 rounded-full blur-3xl" />
        
        <div className="flex items-center gap-4 mb-8">
          <div className="p-4 bg-danger/10 rounded-2xl text-danger animate-pulse border border-danger/20">
            <AlertTriangle size={32} />
          </div>
          <div>
            <h2 className="text-2xl font-black uppercase tracking-tighter text-text-primary">СУДНЫЙ ДЕНЬ</h2>
            <p className="text-[10px] text-danger uppercase font-black tracking-[0.2em]">Обнаружен просроченный грейс-период</p>
          </div>
        </div>

        <div className="bg-background/50 border border-white/5 rounded-2xl p-6 mb-8">
          <h4 className="text-[10px] uppercase font-bold text-text-muted mb-1 tracking-widest">{expiredDebt.name}</h4>
          <p className="text-3xl font-mono font-black text-text-primary">
            {formatCurrency(expiredDebt.amount, isStealth)}
          </p>
          <p className="text-[9px] text-danger uppercase font-bold mt-2">
            Срок истек: {new Date(expiredDebt.dueDate).toLocaleDateString("ru-RU")}
          </p>
        </div>

        {step === "SELECT_ACTION" && (
          <div className="grid grid-cols-1 gap-4">
            <button
              onClick={handlePaid}
              disabled={isSubmitting}
              className="group flex items-center justify-between p-5 bg-background border border-white/5 rounded-2xl hover:border-accent-success/50 hover:bg-accent-success/5 transition-all text-left"
            >
              <div className="flex items-center gap-4">
                <div className="p-2 bg-accent-success/10 rounded-lg text-accent-success group-hover:scale-110 transition-transform">
                  <CheckCircle2 size={20} />
                </div>
                <div>
                  <h4 className="text-xs font-black uppercase tracking-widest leading-none mb-1">Я всё погасил</h4>
                  <p className="text-[9px] text-text-muted uppercase font-bold">Удалить долг из системы</p>
                </div>
              </div>
              <ArrowRight size={16} className="text-text-muted/30" />
            </button>

            <button
              onClick={() => setStep("CONVERT")}
              disabled={isSubmitting}
              className="group flex items-center justify-between p-5 bg-background border border-white/5 rounded-2xl hover:border-accent-info/50 hover:bg-accent-info/5 transition-all text-left"
            >
              <div className="flex items-center gap-4">
                <div className="p-2 bg-accent-info/10 rounded-lg text-accent-info group-hover:scale-110 transition-transform">
                  <RefreshCcw size={20} />
                </div>
                <div>
                  <h4 className="text-xs font-black uppercase tracking-widest leading-none mb-1">Превратить в кредит</h4>
                  <p className="text-[9px] text-text-muted uppercase font-bold">Размазать сумму на долгий срок</p>
                </div>
              </div>
              <ArrowRight size={16} className="text-text-muted/30" />
            </button>

            <button
              onClick={() => setStep("MERGE")}
              disabled={isSubmitting}
              className="group flex items-center justify-between p-5 bg-background border border-white/5 rounded-2xl hover:border-accent-warning/50 hover:bg-accent-warning/5 transition-all text-left"
            >
              <div className="flex items-center gap-4">
                <div className="p-2 bg-accent-warning/10 rounded-lg text-accent-warning group-hover:scale-110 transition-transform">
                  <Layers size={20} />
                </div>
                <div>
                  <h4 className="text-xs font-black uppercase tracking-widest leading-none mb-1">Объединить долги</h4>
                  <p className="text-[9px] text-text-muted uppercase font-bold">Слить с существующим кредитом</p>
                </div>
              </div>
              <ArrowRight size={16} className="text-text-muted/30" />
            </button>
          </div>
        )}

        {step === "CONVERT" && (
          <form onSubmit={handleConvert} className="space-y-6 animate-in slide-in-from-right-4 duration-300">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-[10px] uppercase font-bold tracking-widest text-text-muted ml-1">Мин. платеж (₽)</label>
                <input name="minimumPayment" type="number" step="0.01" className="w-full bg-background border border-white/5 rounded-xl py-4 px-5 text-sm font-mono focus:outline-none focus:border-accent-info" required />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] uppercase font-bold tracking-widest text-text-muted ml-1">Срок (мес.)</label>
                <input name="termMonths" type="number" className="w-full bg-background border border-white/5 rounded-xl py-4 px-5 text-sm font-mono focus:outline-none focus:border-accent-info" required />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] uppercase font-bold tracking-widest text-text-muted ml-1">Новая дата оплаты</label>
              <input name="dueDate" type="date" className="w-full bg-background border border-white/5 rounded-xl py-4 px-5 text-sm font-mono focus:outline-none focus:border-accent-info" required />
            </div>
            <div className="flex gap-4 pt-2">
              <button type="button" onClick={() => setStep("SELECT_ACTION")} className="flex-1 border border-white/5 py-4 rounded-xl text-[10px] uppercase font-bold text-text-muted hover:bg-white/5 transition-all">Назад</button>
              <button type="submit" disabled={isSubmitting} className="flex-[2] bg-text-primary text-background py-4 rounded-xl text-[10px] uppercase font-black tracking-widest hover:scale-[1.02] active:scale-95 transition-all">Конвертировать</button>
            </div>
          </form>
        )}

        {step === "MERGE" && (
          <form onSubmit={handleMerge} className="space-y-6 animate-in slide-in-from-right-4 duration-300">
            <div className="space-y-2">
              <label className="text-[10px] uppercase font-bold tracking-widest text-text-muted ml-1">Присоединить к долгу</label>
              <select name="targetId" value={targetDebtId} onChange={(e) => setTargetDebtId(e.target.value)} className="w-full bg-background border border-white/5 rounded-xl py-4 px-5 text-[10px] font-bold uppercase tracking-widest focus:outline-none focus:border-accent-warning appearance-none" required>
                <option value="">Выберите цель...</option>
                {debts.filter(d => d.type === "CREDIT").map(d => (
                  <option key={d.id} value={d.id}>{d.name} ({formatCurrency(d.amount, isStealth)})</option>
                ))}
              </select>
            </div>
            {targetDebtId && (
              <div className="space-y-4 pt-2 border-t border-white/5">
                <p className="text-[9px] uppercase font-bold text-accent-warning text-center">Новые условия объединенного долга:</p>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase font-bold tracking-widest text-text-muted ml-1">Общий платеж (₽)</label>
                    <input name="minimumPayment" type="number" step="0.01" className="w-full bg-background border border-white/5 rounded-xl py-4 px-5 text-sm font-mono focus:outline-none focus:border-accent-warning" required />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase font-bold tracking-widest text-text-muted ml-1">Новый срок (мес.)</label>
                    <input name="termMonths" type="number" className="w-full bg-background border border-white/5 rounded-xl py-4 px-5 text-sm font-mono focus:outline-none focus:border-accent-warning" required />
                  </div>
                </div>
              </div>
            )}
            <div className="flex gap-4 pt-2">
              <button type="button" onClick={() => setStep("SELECT_ACTION")} className="flex-1 border border-white/5 py-4 rounded-xl text-[10px] uppercase font-bold text-text-muted hover:bg-white/5 transition-all">Назад</button>
              <button type="submit" disabled={isSubmitting || !targetDebtId} className="flex-[2] bg-accent-warning text-background py-4 rounded-xl text-[10px] uppercase font-black tracking-widest hover:scale-[1.02] active:scale-95 transition-all">Слить долги</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
