"use client";

import React, { useState } from "react";
import { Goal } from "@prisma/client";
import { Target, TrendingUp, Pencil, Trash2, CheckCircle2 } from "lucide-react";
import { deleteGoal } from "@/lib/actions/goals";
import GoalManager from "@/components/goals/GoalManager";
import { formatAmount } from "@/lib/utils/format";

interface GoalsGridProps {
  goals: Goal[];
  isStealth?: boolean;
}

const GoalsGrid = ({ goals, isStealth = false }: GoalsGridProps) => {
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);

  if (goals.length === 0) return null;

  // Суммарный вес всех целей
  const currentTotalWeight = goals.reduce((sum, g) => sum + g.weightPercentage, 0);

  const handleDelete = async (id: string, name: string) => {
    if (window.confirm(`Вы уверены, что хотите удалить цель "${name}"?`)) {
      await deleteGoal(id);
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {goals.map((goal) => {
        const progress = goal.targetAmount > 0
          ? Math.min((goal.currentAmount / goal.targetAmount) * 100, 100)
          : 0;
        const isComplete = progress >= 100;

        return (
          <div
            key={goal.id}
            className={`bg-card p-6 rounded-2xl border transition-all group relative overflow-hidden ${
              isComplete
                ? "border-accent-success/30 bg-accent-success/5"
                : "border-background hover:border-accent-success/20"
            }`}
          >
            {/* Background Accent */}
            <div className="absolute top-0 right-0 p-4 opacity-5 text-accent-success group-hover:opacity-10 transition-opacity">
              <Target size={64} strokeWidth={1} />
            </div>

            {/* Quick Actions */}
            <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-20">
              <button
                onClick={(e) => { e.stopPropagation(); setEditingGoal(goal); }}
                className="p-1.5 bg-background rounded-lg text-text-muted hover:text-accent-info border border-white/5 transition-colors"
                title="Редактировать"
              >
                <Pencil size={14} />
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); handleDelete(goal.id, goal.name); }}
                className="p-1.5 bg-background rounded-lg text-text-muted hover:text-danger border border-white/5 transition-colors"
                title="Удалить"
              >
                <Trash2 size={14} />
              </button>
            </div>

            <div className="relative z-10">
              <div className="flex justify-between items-start mb-4">
                <div className="flex flex-col">
                  <span className="text-[10px] uppercase font-bold tracking-[0.2em] text-text-muted mb-1">
                    Стратегическая Цель
                  </span>
                  <h3 className="text-lg font-bold text-text-primary capitalize">{goal.name}</h3>
                </div>
                <div className="bg-accent-success/10 text-accent-success px-2 py-1 rounded text-[10px] font-bold uppercase tracking-tighter mr-12 group-hover:mr-16 transition-all">
                  Вес: {goal.weightPercentage}%
                </div>
              </div>

              <div className="flex justify-between items-end mb-2">
                <div className="flex flex-col">
                  <span className="text-[10px] text-text-muted uppercase font-bold">Прогресс</span>
                  <p className="text-sm font-mono font-bold text-text-primary">
                    {formatAmount(goal.currentAmount, isStealth)} / {formatAmount(goal.targetAmount, isStealth)} ₽
                  </p>
                </div>
                <span className="text-xs font-mono font-black text-accent-success">
                  {progress.toFixed(1)}%
                </span>
              </div>

              <div className="h-1.5 w-full bg-background rounded-full overflow-hidden border border-white/5">
                <div
                  className="h-full bg-accent-success transition-all duration-1000 ease-out shadow-[0_0_10px_rgba(16,185,129,0.3)]"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <div className="mt-4 flex items-center gap-2 text-[10px] text-text-muted font-bold uppercase tracking-widest">
                {isComplete ? (
                  <><CheckCircle2 size={12} className="text-accent-success" /><span className="text-accent-success">Цель достигнута!</span></>
                ) : (
                  <><TrendingUp size={12} className="text-accent-success" /><span>Авто-наполнение активно</span></>
                )}
              </div>
            </div>
          </div>
        );
      })}

      {editingGoal && (
        <GoalManager
          // При редактировании вычитаем вес редактируемой цели из totalWeight,
          // чтобы поле "Вес" показывало корректный доступный лимит
          currentTotalWeight={currentTotalWeight - editingGoal.weightPercentage}
          initialGoal={editingGoal}
          onClose={() => setEditingGoal(null)}
        />
      )}
    </div>
  );
};

export default GoalsGrid;
