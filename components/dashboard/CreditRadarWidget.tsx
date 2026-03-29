"use client";

import React, { useState } from "react";
import { Plus, Trash2, Pencil, Calendar, AlertCircle, X, ShieldAlert } from "lucide-react";
import { Debt } from "@prisma/client";
import { formatCurrency } from "@/lib/utils/format";
import { createDebt, updateDebt, deleteDebt } from "@/lib/actions/debts";

interface CreditRadarWidgetProps {
  debts: Debt[];
  isStealth?: boolean;
}

export default function CreditRadarWidget({ debts, isStealth = false }: CreditRadarWidgetProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDebt, setEditingDebt] = useState<Debt | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalType, setModalType] = useState<string>("CREDIT");

  const totalDebt = debts.reduce((sum, d) => sum + d.amount, 0);
  const totalMinPayments = debts.reduce((sum, d) => sum + d.minimumPayment, 0);

  const getDaysRemaining = (dueDate: Date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(dueDate);
    due.setHours(0, 0, 0, 0);
    const diffTime = due.getTime() - today.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    const formData = new FormData(e.currentTarget);
    const termValue = formData.get("termMonths");
    const data = {
      name: formData.get("name") as string,
      amount: parseFloat(formData.get("amount") as string),
      minimumPayment: parseFloat(formData.get("minimumPayment") as string),
      termMonths: termValue ? parseInt(termValue as string) : undefined,
      type: formData.get("type") as string,
      dueDate: new Date(formData.get("dueDate") as string),
      isPaid: formData.get("isPaid") === "on",
    };

    if (editingDebt) {
      await updateDebt(editingDebt.id, data);
    } else {
      await createDebt(data);
    }

    setIsSubmitting(false);
    setIsModalOpen(false);
    setEditingDebt(null);
  };

  const handleDelete = async (id: string, name: string) => {
    if (confirm(`Удалить долг "${name}"?`)) {
      await deleteDebt(id);
    }
  };

  return (
    <div className="bg-card/30 border border-background rounded-3xl p-6 flex flex-col h-full">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-text-primary/5 rounded-lg text-text-muted">
            <ShieldAlert size={18} />
          </div>
          <div>
            <h3 className="text-xs uppercase font-bold tracking-widest text-text-primary">Кредитный Радар</h3>
            <div className="flex flex-col gap-0.5 mt-0.5">
              <p className="text-[9px] text-text-muted uppercase font-bold tracking-widest leading-none">
                Платежей в месяц: <span className="text-accent-info lowercase bg-accent-info/10 px-1 rounded-sm">{formatCurrency(totalMinPayments, isStealth)}</span>
              </p>
              <p className="text-[8px] text-text-muted/40 uppercase font-bold tracking-widest leading-none">
                Всего долгов: <span className="lowercase">{formatCurrency(totalDebt, isStealth)}</span>
              </p>
            </div>
          </div>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="p-1.5 hover:bg-white/5 rounded-lg text-text-muted transition-all active:scale-95"
        >
          <Plus size={16} />
        </button>
      </div>

      <div className="flex-1 space-y-3">
        {debts.map((debt) => {
          const days = getDaysRemaining(debt.dueDate);
          const isDanger = days <= 0;
          const isWarning = days > 0 && days <= 5;
          const isMuted = days > 5;

          return (
            <div 
              key={debt.id} 
              className={`group flex items-center justify-between p-4 rounded-2xl border transition-all ${
                isDanger 
                  ? "bg-danger/5 border-danger/40 text-danger animate-pulse" 
                  : isWarning
                    ? "bg-background border-white/20 text-text-primary"
                    : "bg-background border-white/5 opacity-40 text-text-muted grayscale hover:grayscale-0 hover:opacity-100"
              }`}
            >
              <div className="min-w-0">
                <h4 className="text-[10px] font-black uppercase tracking-widest truncate">{debt.name}</h4>
                
                <div className="flex flex-col gap-1 mt-1">
                  <div className="flex items-center gap-2">
                    <p className="text-[8px] font-bold uppercase tracking-tighter text-text-muted/60">
                      Долг: <span className="text-text-primary/80">{formatCurrency(debt.amount, isStealth)}</span>
                    </p>
                    <span className="text-[8px] text-text-muted/20">•</span>
                    <p className="text-[8px] font-bold uppercase tracking-tighter text-text-muted/60">
                      Мин: <span className="text-accent-info/80">{formatCurrency(debt.minimumPayment, isStealth)}</span>
                    </p>
                  </div>

                  {debt.type === "CREDIT" && debt.termMonths && debt.minimumPayment > 0 && (
                    <div className="flex items-center gap-1.5 px-2 py-0.5 bg-danger/5 border border-danger/10 rounded-md w-fit">
                      {(() => {
                        const totalPayout = debt.minimumPayment * debt.termMonths!;
                        const overpayment = Math.max(0, totalPayout - debt.amount);
                        const overpaymentPercent = (overpayment / debt.amount) * 100;
                        return (
                          <p className="text-[7px] font-black uppercase tracking-widest text-danger/80">
                            Переплата: {formatCurrency(overpayment, isStealth)} ({overpaymentPercent.toFixed(1)}%)
                          </p>
                        );
                      })()}
                    </div>
                  )}
                </div>

                <p className="text-[9px] font-bold uppercase tracking-tighter mt-1 opacity-70">
                  До: {new Date(debt.dueDate).toLocaleDateString("ru-RU", { day: "numeric", month: "short" })} 
                  <span className="ml-2 font-black text-[8px]">[{days < 0 ? "Просрочено!" : `${days} дн.`}]</span>
                </p>
              </div>

              <div className="text-right flex items-center gap-3 ml-2">
                <p className="text-xs font-mono font-black">{formatCurrency(debt.amount, isStealth)}</p>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => { setEditingDebt(debt); setIsModalOpen(true); }} className="p-1 hover:text-accent-info">
                    <Pencil size={12} />
                  </button>
                  <button onClick={() => handleDelete(debt.id, debt.name)} className="p-1 hover:text-danger">
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            </div>
          );
        })}

        {debts.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center opacity-20 py-12">
            <Calendar size={32} className="mb-3" />
            <p className="text-[9px] uppercase font-bold tracking-[0.3em]">Чистый горизонт</p>
          </div>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-background/90 backdrop-blur-md animate-in fade-in duration-300">
           <div className="bg-card w-full max-w-sm border border-white/10 rounded-[2rem] p-8 shadow-2xl relative">
            <button
              onClick={() => { setIsModalOpen(false); setEditingDebt(null); }}
              className="absolute top-6 right-6 text-text-muted hover:text-text-primary"
            >
              <X size={20} />
            </button>
            <h2 className="text-xl font-bold uppercase tracking-tight mb-8">
              {editingDebt ? "Редактировать долг" : "Новый долг"}
            </h2>
            <form onSubmit={handleSave} className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] uppercase font-bold tracking-widest text-text-muted ml-1">Описание долга</label>
                <input
                  name="name"
                  type="text"
                  defaultValue={editingDebt?.name}
                  placeholder="Напр: Кредитка Альфа..."
                  className="w-full bg-background border border-white/5 rounded-xl py-4 px-5 text-sm focus:outline-none focus:border-accent-info transition-all"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-bold tracking-widest text-text-muted ml-1">Сумма (₽)</label>
                  <input
                    name="amount"
                    type="number"
                    step="0.01"
                    defaultValue={editingDebt?.amount}
                    placeholder="0"
                    className="w-full bg-background border border-white/5 rounded-xl py-4 px-5 text-sm font-mono focus:outline-none focus:border-accent-info transition-all"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-bold tracking-widest text-text-muted ml-1">Мин. платеж (₽)</label>
                  <input
                    name="minimumPayment"
                    type="number"
                    step="0.01"
                    defaultValue={editingDebt?.minimumPayment}
                    placeholder="0"
                    className="w-full bg-background border border-white/5 rounded-xl py-4 px-5 text-sm font-mono focus:outline-none focus:border-accent-info transition-all"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 items-end">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-bold tracking-widest text-text-muted ml-1">Тип долга</label>
                  <select 
                    name="type"
                    defaultValue={editingDebt?.type || "CREDIT"}
                    onChange={(e) => setModalType(e.target.value)}
                    className="w-full bg-background border border-white/5 rounded-xl py-4 px-5 text-[10px] font-bold uppercase tracking-widest focus:outline-none focus:border-accent-info transition-all appearance-none"
                  >
                    <option value="CREDIT">Кредит</option>
                    <option value="GRACE">Грейс-период</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-bold tracking-widest text-text-muted ml-1">Срок (мес.)</label>
                  <input
                    name="termMonths"
                    type="number"
                    defaultValue={editingDebt?.termMonths || ""}
                    placeholder="0"
                    className="w-full bg-background border border-white/5 rounded-xl py-4 px-5 text-sm font-mono focus:outline-none focus:border-accent-info transition-all"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] uppercase font-bold tracking-widest text-text-muted ml-1">Дата оплаты</label>
                <input
                  name="dueDate"
                  type="date"
                  defaultValue={editingDebt?.dueDate ? new Date(editingDebt.dueDate).toISOString().split('T')[0] : ""}
                  className="w-full bg-background border border-white/5 rounded-xl py-4 px-5 text-sm font-mono focus:outline-none focus:border-accent-info transition-all"
                  required
                />
              </div>

              {modalType === "CREDIT" && (
                <div className="flex items-center justify-between p-4 bg-background/50 border border-white/5 rounded-xl">
                  <div className="space-y-0.5">
                    <p className="text-[10px] font-bold uppercase text-text-primary">Уже оплачено</p>
                    <p className="text-[8px] text-text-muted uppercase">Перенести дату на 1 месяц вперед</p>
                  </div>
                  <input
                    name="isPaid"
                    type="checkbox"
                    className="w-5 h-5 rounded-md border-white/10 bg-background text-accent-info focus:ring-0 transition-all cursor-pointer"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-text-primary text-background font-black py-4 rounded-xl transition-all active:scale-95 uppercase tracking-widest text-xs disabled:opacity-50"
              >
                {isSubmitting ? "Синхронизация..." : editingDebt ? "Сохранить изменения" : "Добавить в радар"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
