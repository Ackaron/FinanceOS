"use client";

import React, { useState, useEffect } from "react";
import { Plus, X, Target, BarChart3, PieChart } from "lucide-react";
import { createGoal, updateGoal } from "@/lib/actions/goals";
import { Goal } from "@prisma/client";

interface GoalManagerProps {
  currentTotalWeight: number; // уже НЕ включает вес редактируемой цели (при edit)
  initialGoal?: Goal;
  onClose?: () => void;
}

const GoalManager = ({ currentTotalWeight, initialGoal, onClose }: GoalManagerProps) => {
  const [isOpen, setIsOpen] = useState(!!initialGoal);
  const [name, setName] = useState(initialGoal?.name || "");
  const [targetAmount, setTargetAmount] = useState(initialGoal?.targetAmount.toString() || "");
  const [weight, setWeight] = useState(initialGoal?.weightPercentage.toString() || "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEditing = !!initialGoal;

  // Максимально доступный вес (при создании currentTotalWeight уже включает всё, при edit — минус вес редактируемой)
  const maxWeight = Math.max(0, 100 - currentTotalWeight);
  const weightNum = parseInt(weight) || 0;
  const projectedTotal = currentTotalWeight + weightNum;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    const targetNum = parseFloat(targetAmount);

    if (weightNum < 1) {
      setError("Вес должен быть минимум 1%.");
      setIsSubmitting(false);
      return;
    }

    if (projectedTotal > 100) {
      setError(`Лимит превышен! Суммарный вес превысит 100%. Доступно: ${maxWeight}%.`);
      setIsSubmitting(false);
      return;
    }

    let result;
    if (isEditing) {
      result = await updateGoal(initialGoal.id, {
        name,
        targetAmount: targetNum,
        weightPercentage: weightNum,
      });
    } else {
      result = await createGoal({
        name,
        targetAmount: targetNum,
        weightPercentage: weightNum,
      });
    }

    if (result.success) {
      if (onClose) onClose();
      setIsOpen(false);
      if (!isEditing) {
        setName("");
        setTargetAmount("");
        setWeight("");
      }
    } else {
      setError(result.error || "Ошибка при выполнении операции");
    }

    setIsSubmitting(false);
  };

  return (
    <>
      {!isEditing && (
        <button
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-2 bg-background border border-accent-success/30 hover:bg-accent-success/10 text-accent-success px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-widest transition-all group active:scale-95"
        >
          <Plus size={16} className="group-hover:rotate-90 transition-transform" />
          Добавить Цель
        </button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-card w-full max-w-md border border-white/5 rounded-3xl p-8 shadow-2xl relative">
            <button
              onClick={() => {
                setIsOpen(false);
                if (onClose) onClose();
              }}
              className="absolute top-6 right-6 text-text-muted hover:text-text-primary transition-colors"
            >
              <X size={20} />
            </button>

            <div className="flex items-center gap-3 mb-8">
              <div className="p-3 bg-background rounded-2xl text-accent-success">
                <Target size={24} />
              </div>
              <div>
                <h2 className="text-xl font-bold uppercase tracking-tight">
                  {isEditing ? "Изменить Цель" : "Новая Цель"}
                </h2>
                <p className="text-[10px] text-text-muted uppercase font-bold tracking-widest">Стратегическое планирование</p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] uppercase font-bold tracking-widest text-text-muted ml-1">Название цели</label>
                <div className="relative">
                  <BarChart3 className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" size={14} />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Напр: Новый ПК или Отпуск"
                    className="w-full bg-background border border-white/5 rounded-xl py-3 pl-10 pr-4 text-sm focus:outline-none focus:border-accent-success transition-all"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-bold tracking-widest text-text-muted ml-1">Сумма (₽)</label>
                  <input
                    type="number"
                    value={targetAmount}
                    onChange={(e) => setTargetAmount(e.target.value)}
                    placeholder="50000"
                    min="1"
                    className="w-full bg-background border border-white/5 rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-accent-success transition-all font-mono"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-bold tracking-widest text-text-muted ml-1">
                    Вес (%) · макс {maxWeight}%
                  </label>
                  <div className="relative">
                    <PieChart className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted" size={14} />
                    <input
                      type="number"
                      value={weight}
                      onChange={(e) => setWeight(e.target.value)}
                      placeholder="10"
                      min="1"
                      max={maxWeight}
                      className="w-full bg-background border border-white/5 rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-accent-success transition-all font-mono"
                      required
                    />
                  </div>
                </div>
              </div>

              {error && (
                <div className="p-4 bg-danger/10 border border-danger/20 rounded-xl text-danger text-[10px] font-bold uppercase leading-relaxed">
                  {error}
                </div>
              )}

              <div className="p-4 bg-accent-success/5 border border-accent-success/10 rounded-2xl flex flex-col gap-1">
                <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-widest">
                  <span className="text-text-muted">Занятость системы весов</span>
                  <span className={projectedTotal > 100 ? "text-danger" : "text-accent-success"}>
                    {projectedTotal}% / 100%
                  </span>
                </div>
                <div className="h-1 w-full bg-background rounded-full overflow-hidden mt-1">
                  <div
                    className={`h-full transition-all duration-500 ${projectedTotal > 100 ? "bg-danger" : "bg-accent-success"}`}
                    style={{ width: `${Math.min(projectedTotal, 100)}%` }}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting || projectedTotal > 100}
                className="w-full bg-accent-success hover:bg-accent-success/90 disabled:bg-accent-success/30 disabled:cursor-not-allowed text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-accent-success/20 mt-2 active:scale-95 uppercase tracking-widest text-xs"
              >
                {isSubmitting ? "Обработка..." : isEditing ? "Сохранить изменения" : "Создать цель"}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default GoalManager;
