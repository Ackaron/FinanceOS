"use client";

import React, { useState, useMemo, useEffect } from "react";
import { X, Wallet, ArrowUpCircle, Info, CheckCircle2, Circle, ArrowRight, ArrowLeft, ShieldCheck } from "lucide-react";
import { distributeIncome } from "@/lib/actions/income";
import { getEssentialStatus as getStatus } from "@/lib/utils/essentials";
import { Account, EssentialPayment } from "@prisma/client";

interface IncomeModalProps {
  accounts: Account[];
  essentials: EssentialPayment[];
  advanceDate: number;
  salaryDate: number;
  onClose: () => void;
}

const IncomeModal = ({ accounts, essentials, advanceDate, salaryDate, onClose }: IncomeModalProps) => {
  const [step, setStep] = useState(1);
  const [incomeType, setIncomeType] = useState<"salary" | "advance" | "hustle">("salary");
  const [selectedAccountId, setSelectedAccountId] = useState(accounts[0]?.id || "");
  const [totalIncome, setTotalIncome] = useState("");
  const [selectedEssentialIds, setSelectedEssentialIds] = useState<Set<string>>(new Set());
  const [goalsPercent, setGoalsPercent] = useState(20);
  const [fundsPercent, setFundsPercent] = useState(10);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const amount = parseFloat(totalIncome) || 0;
  const totalPercentage = goalsPercent + fundsPercent;

  // Автоопределение типа дохода при открытии
  useEffect(() => {
    const today = new Date().getDate();
    
    // Вычисляем расстояние до дат (с учетом циклического месяца 1-31)
    const dist = (d1: number, d2: number) => {
      const a = Math.abs(d1 - d2);
      return Math.min(a, 31 - a);
    };

    const dAdvance = dist(today, advanceDate);
    const dSalary = dist(today, salaryDate);

    if (dAdvance < dSalary) {
      setIncomeType("advance");
    } else {
      setIncomeType("salary");
    }
  }, [advanceDate, salaryDate]);

  // Авто-подбор обязательств при смене типа дохода
  useEffect(() => {
    const autoSelected = new Set<string>();
    if (incomeType !== "hustle") {
      (essentials as EssentialPayment[]).forEach((p) => {
        const matchesType = (p.linkedIncome || "salary") === incomeType;
        const unpaid = getStatus(p) !== "PAID";
        if (matchesType && unpaid) {
          autoSelected.add(p.id);
        }
      });
    }
    setSelectedEssentialIds(autoSelected);
  }, [incomeType, essentials]);

  // Calculations
  const essentialsTotal = useMemo(() => {
    return essentials
      .filter((p) => selectedEssentialIds.has(p.id))
      .reduce((sum, p) => sum + p.amount, 0);
  }, [essentials, selectedEssentialIds]);

  const disposableIncome = Math.max(0, amount - essentialsTotal);
  const goalsAllocation = (disposableIncome * goalsPercent) / 100;
  const fundsAllocation = (disposableIncome * fundsPercent) / 100;
  const freeRemaining = Math.max(0, disposableIncome - goalsAllocation - fundsAllocation);

  const toggleEssential = (id: string) => {
    const newSet = new Set(selectedEssentialIds);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedEssentialIds(newSet);
  };

  // Ограничение ползунков: суммарно не более 100%
  const handleGoalsChange = (newGoals: number) => {
    const clamped = Math.min(100, Math.max(0, newGoals));
    setGoalsPercent(clamped);
    // Если сумма превышает 100, сжимаем fundsPercent
    if (clamped + fundsPercent > 100) {
      setFundsPercent(100 - clamped);
    }
  };

  const handleFundsChange = (newFunds: number) => {
    const clamped = Math.min(100, Math.max(0, newFunds));
    setFundsPercent(clamped);
    // Если сумма превышает 100, сжимаем goalsPercent
    if (goalsPercent + clamped > 100) {
      setGoalsPercent(100 - clamped);
    }
  };

  const handleSubmit = async () => {
    if (!selectedAccountId || amount <= 0) return;

    setIsSubmitting(true);
    setError(null);

    const result = await distributeIncome({
      accountId: selectedAccountId,
      totalAmount: amount,
      essentialsTotal: essentialsTotal,
      goalsPercent: goalsPercent,
      fundsPercent: fundsPercent,
      description: `Waterfall 2.0 (${incomeType}): Доход ${amount} ₽`,
    });

    if (result.success) {
      onClose();
    } else {
      setError((result as any).error || "Ошибка при распределении");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-card w-full max-w-xl border border-white/5 rounded-[2.5rem] shadow-2xl relative overflow-hidden flex flex-col max-h-[90vh]">
        {/* Neon Accent */}
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-accent-success/10 blur-[100px] rounded-full" />

        <div className="p-8 pb-4">
          <button
            onClick={onClose}
            className="absolute top-8 right-8 text-text-muted hover:text-text-primary transition-colors z-20"
          >
            <X size={20} />
          </button>

          <div className="flex items-center gap-4 mb-6 relative z-10">
            <div className="p-4 bg-background rounded-2xl text-accent-success shadow-inner border border-white/5">
              <ArrowUpCircle size={24} />
            </div>
            <div>
              <h2 className="text-xl font-bold uppercase tracking-tight">Системный Ритуал</h2>
              <div className="flex gap-1 mt-1">
                {[1, 2, 3].map((s) => (
                  <div
                    key={s}
                    className={`h-1 w-8 rounded-full transition-all ${step >= s ? "bg-accent-success" : "bg-white/5"}`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-8 py-2 custom-scrollbar">
          {/* ===== STEP 1: Сумма + Тип + Счёт ===== */}
          {step === 1 && (
            <div className="space-y-8 animate-in slide-in-from-right-4 duration-300">
              <div className="space-y-3">
                <label className="text-[10px] uppercase font-bold tracking-[0.2em] text-text-muted ml-1">Сумма зачисления (₽)</label>
                <input
                  type="number"
                  step="100"
                  value={totalIncome}
                  onChange={(e) => setTotalIncome(e.target.value)}
                  placeholder="0.00"
                  className="w-full bg-background border border-white/5 rounded-2xl py-6 px-6 text-4xl font-mono font-bold focus:outline-none focus:border-accent-success transition-all text-center tracking-tighter"
                  autoFocus
                />
              </div>

              <div className="space-y-3">
                <label className="text-[10px] uppercase font-bold tracking-[0.2em] text-text-muted ml-1 italic">Тип дохода</label>
                <div className="grid grid-cols-3 gap-2">
                  {(["salary", "advance", "hustle"] as const).map((type) => (
                    <button
                      key={type}
                      onClick={() => setIncomeType(type)}
                      className={`p-3 rounded-xl border text-[10px] font-bold uppercase tracking-widest transition-all ${
                        incomeType === type
                          ? type === "hustle" 
                            ? "border-accent-info bg-accent-info/10 text-text-primary" 
                            : "border-accent-success bg-accent-success/10 text-text-primary"
                          : "border-white/5 bg-background/50 text-text-muted hover:border-white/10"
                      }`}
                    >
                      {type === "salary" ? "Зарплата" : type === "advance" ? "Аванс" : "Халтура"}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-[10px] uppercase font-bold tracking-[0.2em] text-text-muted ml-1 flex items-center gap-2">
                  <Wallet size={12} /> Депозитарий
                </label>
                <div className="grid grid-cols-1 gap-2">
                  {accounts.map((acc) => (
                    <button
                      key={acc.id}
                      onClick={() => setSelectedAccountId(acc.id)}
                      className={`flex justify-between items-center p-4 rounded-xl border transition-all ${
                        selectedAccountId === acc.id
                          ? "border-accent-success bg-accent-success/5 text-text-primary"
                          : "border-white/5 bg-background/50 text-text-muted hover:border-white/10"
                      }`}
                    >
                      <span className="text-xs font-bold uppercase tracking-widest">{acc.name}</span>
                      <span className="font-mono text-xs opacity-60">{acc.balance.toLocaleString()} ₽</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ===== STEP 2: Обязательные платежи ===== */}
          {step === 2 && (
            <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
              <div className="flex justify-between items-end">
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wider">Обязательные Платежи</h3>
                  <p className="text-[10px] text-text-muted uppercase font-bold mt-1">Выберите, что резервируем сейчас</p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-text-muted uppercase font-bold tracking-widest">К резерву:</span>
                  <p className="text-lg font-mono font-bold text-accent-info">{essentialsTotal.toLocaleString()} ₽</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                {essentials.map((p) => {
                  const status = getStatus(p);
                  const isPaid = status === "PAID";

                  return (
                    <button
                      key={p.id}
                      onClick={() => !isPaid && toggleEssential(p.id)}
                      disabled={isPaid}
                      className={`flex items-center gap-4 p-4 rounded-2xl border transition-all ${
                        selectedEssentialIds.has(p.id)
                          ? "border-accent-info bg-accent-info/5 text-text-primary"
                          : isPaid
                          ? "border-white/5 bg-background/20 opacity-40 cursor-not-allowed"
                          : "border-white/5 bg-background/50 text-text-muted hover:border-white/10"
                      }`}
                    >
                      {isPaid ? (
                        <ShieldCheck className="text-accent-success" size={20} />
                      ) : selectedEssentialIds.has(p.id) ? (
                        <CheckCircle2 className="text-accent-info" size={20} />
                      ) : (
                        <Circle size={20} className="opacity-20" />
                      )}
                      <div className="flex-1 text-left">
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-bold uppercase tracking-wider">{p.name}</p>
                          {isPaid && <span className="text-[8px] font-black text-accent-success uppercase">Оплачено</span>}
                        </div>
                        <p className="text-[10px] font-mono opacity-60">
                          {p.linkedIncome === "advance" ? "АВАНС" : "ЗП"} • {p.amount.toLocaleString()} ₽
                        </p>
                      </div>
                    </button>
                  );
                })}
                {essentials.length === 0 && (
                  <p className="text-center py-8 text-[10px] uppercase font-bold text-text-muted italic">
                    Нет активных обязательств
                  </p>
                )}
              </div>
            </div>
          )}

          {/* ===== STEP 3: Распределение ===== */}
          {step === 3 && (
            <div className="space-y-8 animate-in slide-in-from-right-4 duration-300">
              <div className="p-6 bg-background rounded-3xl border border-white/5 space-y-6">
                <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-widest text-text-muted">
                  <span>Свободный остаток</span>
                  <span className="text-text-primary font-mono text-xs">{disposableIncome.toLocaleString()} ₽</span>
                </div>

                {/* Goals Slider */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] uppercase font-bold tracking-widest text-text-muted">В Цели (%)</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        value={goalsPercent}
                        onChange={(e) => handleGoalsChange(parseInt(e.target.value) || 0)}
                        className="w-12 bg-background border border-white/5 rounded-lg py-1 px-2 text-[10px] font-mono font-bold text-accent-success text-center focus:outline-none focus:border-accent-success transition-all"
                      />
                      <span className="text-[10px] font-bold text-text-muted">%</span>
                    </div>
                  </div>
                  <input
                    type="range" min="0" max="100" step="1"
                    value={goalsPercent}
                    onChange={(e) => handleGoalsChange(parseInt(e.target.value))}
                    className="w-full h-1.5 bg-background border border-white/5 rounded-full appearance-none cursor-pointer accent-accent-success"
                  />
                  <p className="text-[10px] font-mono text-accent-success text-right">
                    +{goalsAllocation.toLocaleString()} ₽
                  </p>
                </div>

                {/* Funds Slider */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] uppercase font-bold tracking-widest text-text-muted">В Фонды (%)</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        value={fundsPercent}
                        onChange={(e) => handleFundsChange(parseInt(e.target.value) || 0)}
                        className="w-12 bg-background border border-white/5 rounded-lg py-1 px-2 text-[10px] font-mono font-bold text-accent-info text-center focus:outline-none focus:border-accent-info transition-all"
                      />
                      <span className="text-[10px] font-bold text-text-muted">%</span>
                    </div>
                  </div>
                  <input
                    type="range" min="0" max="100" step="1"
                    value={fundsPercent}
                    onChange={(e) => handleFundsChange(parseInt(e.target.value))}
                    className="w-full h-1.5 bg-background border border-white/5 rounded-full appearance-none cursor-pointer accent-accent-info"
                  />
                  <p className="text-[10px] font-mono text-accent-info text-right">
                    +{fundsAllocation.toLocaleString()} ₽
                  </p>
                </div>

                <div className="pt-4 border-t border-white/5 flex justify-between items-center">
                  <span className="text-[10px] uppercase font-bold tracking-widest text-text-muted">Всего распределено:</span>
                  <span className="text-xs font-mono font-bold text-accent-success">
                    {totalPercentage}% / 100%
                  </span>
                </div>
              </div>

              <div className="p-6 bg-accent-success/5 rounded-3xl border border-accent-success/10">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Чисто Свободно</span>
                  <span className="text-xl font-mono font-black text-accent-success">{freeRemaining.toLocaleString()} ₽</span>
                </div>
                <div className="h-1.5 w-full bg-background rounded-full overflow-hidden">
                  <div
                    className="h-full bg-accent-success transition-all duration-500"
                    style={{ width: disposableIncome > 0 ? `${(freeRemaining / disposableIncome) * 100}%` : "0%" }}
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="p-8 pt-4 space-y-4">
          {error && (
            <p className="text-[10px] font-bold uppercase text-danger text-center bg-danger/10 py-3 rounded-xl">
              {error}
            </p>
          )}

          <div className="flex gap-4">
            {step > 1 && (
              <button
                onClick={() => setStep(step - 1)}
                className="flex-1 p-4 bg-background border border-white/5 rounded-2xl text-text-muted hover:text-text-primary transition-all flex items-center justify-center gap-2"
              >
                <ArrowLeft size={16} /> <span className="text-[10px] uppercase font-bold tracking-widest">Назад</span>
              </button>
            )}

            {step < 3 ? (
              <button
                onClick={() => setStep(step + 1)}
                disabled={amount <= 0}
                className="flex-[2] p-4 bg-text-primary text-background rounded-2xl font-black transition-all flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50"
              >
                <span className="text-[10px] uppercase font-bold tracking-widest">Далее</span> <ArrowRight size={16} />
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={isSubmitting || amount <= 0}
                className="flex-[2] p-4 bg-accent-success text-white rounded-2xl font-black transition-all flex items-center justify-center gap-2 active:scale-95 shadow-lg shadow-accent-success/20 disabled:opacity-50 disabled:grayscale"
              >
                <ArrowUpCircle size={18} />
                <span className="text-[10px] uppercase font-bold tracking-widest">
                  {isSubmitting ? "Обработка..." : "Активировать Waterfall"}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default IncomeModal;
