"use client";

import React from "react";
import { AlertTriangle } from "lucide-react";
import { formatAmount } from "@/lib/utils/format";

interface LiquidityCardProps {
  totalBalance: number;
  goalReserves: number;
  essentialTotal: number;
  sinkingFundsTotal: number;
  isStealth?: boolean;
}

const LiquidityCard = ({ totalBalance, goalReserves, essentialTotal, sinkingFundsTotal, isStealth = false }: LiquidityCardProps) => {
  const reserved = goalReserves + essentialTotal + sinkingFundsTotal;
  const netLiquidity = totalBalance - reserved;
  const isNegative = netLiquidity < 0;

  // Процент "занятости" ликвидности: сколько от баланса занято резервами
  const consumedPercent = totalBalance > 0
    ? Math.min(Math.round((reserved / totalBalance) * 100), 100)
    : 0;

  const safeLabel = isNegative
    ? "OVERDRAFT"
    : consumedPercent >= 90
    ? "CRITICAL"
    : consumedPercent >= 70
    ? "WARNING"
    : "SAFE";

  const barColor = isNegative || consumedPercent >= 90
    ? "bg-danger shadow-[0_0_10px_rgba(239,68,68,0.5)]"
    : consumedPercent >= 70
    ? "bg-accent-warning shadow-[0_0_10px_rgba(245,158,11,0.4)]"
    : "bg-accent-info shadow-[0_0_10px_rgba(59,130,246,0.5)]";

  const primaryTextClass = isNegative
    ? "text-danger neon-text-danger"
    : "text-text-primary neon-text-info";

  return (
    <div className={`bg-card p-8 rounded-3xl border transition-all relative overflow-hidden group ${
      isNegative ? "border-danger/30" : "border-background"
    }`}>
      {/* Background Glow */}
      <div className={`absolute -top-24 -right-24 w-48 h-48 rounded-full blur-3xl transition-all duration-700 ${
        isNegative ? "bg-danger/10 group-hover:bg-danger/15" : "bg-accent-info/5 group-hover:bg-accent-info/10"
      }`} />

      <div className="relative z-10">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-text-muted text-xs uppercase font-bold tracking-[0.2em]">
            Чисто Свободно
          </h3>
          {isNegative && (
            <div className="flex items-center gap-1.5 text-danger text-[10px] font-bold uppercase tracking-widest">
              <AlertTriangle size={14} className="animate-pulse" />
              Дефицит ликвидности
            </div>
          )}
        </div>

        <div className="flex items-baseline gap-2 mb-2">
          <span className={`text-6xl font-mono font-black tracking-tighter ${primaryTextClass}`}>
            {formatAmount(Math.abs(netLiquidity), isStealth)}
          </span>
          <span className="text-2xl font-mono font-bold text-text-muted italic">₽</span>
          {isNegative && <span className="text-danger font-bold text-sm">(−)</span>}
        </div>

        {/* Breakdown */}
        <div className="flex flex-wrap gap-x-4 gap-y-1 mb-6 text-[10px] uppercase font-bold tracking-widest text-text-muted/40">
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-text-muted/20" />
            Баланс: <span className="text-text-muted/60">{formatAmount(totalBalance, isStealth)}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-accent-success/40" />
            Цели: <span className="text-text-muted/60">{formatAmount(goalReserves, isStealth)}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-danger/40" />
            Обязательства: <span className="text-text-muted/60">{formatAmount(essentialTotal, isStealth)}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-accent-info/40" />
            Фонды: <span className="text-text-muted/60">{formatAmount(sinkingFundsTotal, isStealth)}</span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="flex justify-between text-[10px] uppercase font-bold tracking-widest text-text-muted/60">
            <span>Расход Ликвидности</span>
            <span className={isNegative || consumedPercent >= 90 ? "text-danger" : consumedPercent >= 70 ? "text-accent-warning" : ""}>
              {isNegative ? "100+" : consumedPercent}% / {safeLabel}
            </span>
          </div>
          <div className="h-1.5 w-full bg-background rounded-full overflow-hidden border border-white/5">
            <div
              className={`h-full transition-all duration-1000 ease-out ${barColor}`}
              style={{ width: `${isNegative ? 100 : consumedPercent}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default LiquidityCard;
