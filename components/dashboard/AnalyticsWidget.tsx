"use client";

import React, { useMemo } from "react";
import { TrendingDown, Info, EyeOff, BarChart3, ChevronRight } from "lucide-react";
import { formatCurrency } from "@/lib/utils/format";

interface CategoryData {
  id: string;
  name: string;
  colorHex: string;
  amount: number;
  parentId: string | null;
  children: CategoryData[];
  transactions: any[];
}

interface AnalyticsWidgetProps {
  transactions: any[];
  categories: any[];
  isStealth?: boolean;
}

const AnalyticsWidget = ({ transactions, categories, isStealth = false }: AnalyticsWidgetProps) => {
  const currentMonthData = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    // 1. Фильтруем расходы текущего месяца
    const monthlyExpenses = transactions.filter((t) => {
      const d = new Date(t.date || t.createdAt);
      return (
        (t.type === "EXPENSE" || t.type === "FUND_SPEND") &&
        d.getMonth() === currentMonth &&
        d.getFullYear() === currentYear
      );
    });

    const totalSpent = monthlyExpenses.reduce((sum, t) => sum + t.amount, 0);

    // 2. Строим дерево категорий и агрегируем суммы
    const categoryMap: Record<string, CategoryData> = {};
    categories.forEach((cat) => {
      categoryMap[cat.id] = { 
        ...cat, 
        amount: 0, 
        children: [], 
        transactions: [] 
      };
    });

    // Добавляем "Прочее" (id: null)
    categoryMap["null"] = {
      id: "null",
      name: "Прочее",
      colorHex: "#475569",
      amount: 0,
      parentId: null,
      children: [],
      transactions: []
    };

    // Распределяем транзакции по категориям
    monthlyExpenses.forEach((t) => {
      const catId = t.categoryId || "null";
      if (categoryMap[catId]) {
        categoryMap[catId].amount += t.amount;
        categoryMap[catId].transactions.push(t);
      } else {
        categoryMap["null"].amount += t.amount;
      }
    });

    // Собираем дерево и аккумулируем суммы в корни
    const rootCategories: CategoryData[] = [];
    Object.values(categoryMap).forEach((cat) => {
      if (cat.parentId && categoryMap[cat.parentId]) {
        categoryMap[cat.parentId].children.push(cat);
      } else if (cat.id !== "null" || cat.amount > 0) {
        if (!cat.parentId) rootCategories.push(cat);
      }
    });

    // Функция для расчета полной суммы корня (я + дети)
    const calculateTotal = (cat: CategoryData): number => {
      const childrenTotal = cat.children.reduce((sum, child) => sum + calculateTotal(child), 0);
      return cat.amount + childrenTotal;
    };

    const finalData = rootCategories
      .map((root) => ({
        ...root,
        totalAmount: calculateTotal(root),
      }))
      .filter((root) => root.totalAmount > 0)
      .sort((a, b) => b.totalAmount - a.totalAmount);

    const maxAmount = Math.max(...finalData.map((d) => d.totalAmount), 1);

    return { finalData, totalSpent, maxAmount };
  }, [transactions, categories]);

  const { finalData, totalSpent, maxAmount } = currentMonthData;

  // SVG Chart Config
  const chartHeight = 240;
  const barWidth = 44;
  const gap = 32;

  return (
    <div className="bg-card/40 rounded-[2.5rem] border border-white/5 p-8 flex flex-col h-full group hover:border-white/10 transition-all">
      <div className="flex justify-between items-center mb-10">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-accent-info/10 rounded-xl text-accent-info">
            <BarChart3 size={18} />
          </div>
          <div>
            <h3 className="text-xs uppercase font-black tracking-widest text-text-primary">Аналитика Расходов</h3>
            <p className="text-[10px] text-text-muted uppercase font-bold tracking-tighter mt-1">Иерархия категорий</p>
          </div>
        </div>
        {!isStealth && (
          <div className="text-right">
            <span className="text-xs font-mono font-bold text-text-muted uppercase tracking-widest mr-2 opacity-50">Всего:</span>
            <span className="text-xl font-mono font-black text-text-primary">{formatCurrency(totalSpent, false)}</span>
          </div>
        )}
      </div>

      <div className="flex-1 flex flex-col gap-10">
        {/* Animated Stacked Bar Chart */}
        <div className="relative h-[240px] w-full flex items-end gap-8 pb-8 border-b border-white/5 overflow-x-auto custom-scrollbar">
          {finalData.map((root) => {
            const h = (root.totalAmount / maxAmount) * chartHeight;
            let currentY = 0;

            // Подготавливаем сегменты: сначала сам корень, потом дети
            const segments = [
              { name: root.name, amount: root.amount, color: root.colorHex },
              ...root.children.map((child) => ({
                name: child.name,
                amount: child.amount,
                color: child.colorHex,
              }))
            ].filter(s => s.amount > 0);

            return (
              <div key={root.id} className="relative group/bar flex flex-col items-center" style={{ width: barWidth }}>
                {/* Visual Bar Tooltip (Hidden) */}
                <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-background border border-white/10 px-3 py-1.5 rounded-lg opacity-0 group-hover/bar:opacity-100 transition-opacity whitespace-nowrap z-20 pointer-events-none group-hover/bar:scale-100 scale-95 origin-bottom">
                  <p className="text-[10px] font-black uppercase tracking-widest text-text-primary">{root.name}</p>
                  <p className="text-[9px] font-mono text-accent-info">{formatCurrency(root.totalAmount, isStealth)}</p>
                </div>

                <div 
                  className="relative w-full overflow-hidden rounded-t-xl border-t border-x border-white/10" 
                  style={{ 
                    height: h,
                    borderColor: `${root.colorHex}40`,
                    boxShadow: `0 -5px 15px ${root.colorHex}10`
                  }}
                >
                   {segments.map((seg, sIdx) => {
                      const segH = (seg.amount / root.totalAmount) * 100;
                      return (
                        <div 
                          key={sIdx}
                          className="w-full transition-all duration-700 hover:brightness-125 border-b border-white/5 last:border-0"
                          style={{ 
                            height: `${segH}%`, 
                            backgroundColor: seg.color,
                            boxShadow: sIdx === 0 ? `inset 0 4px 10px rgba(255,255,255,0.1)` : 'none'
                          }}
                        />
                      );
                   })}
                </div>
                
                {/* Root Label */}
                <span className="absolute -bottom-6 left-0 right-0 text-center text-[8px] font-black uppercase tracking-tighter text-text-muted truncate">
                  {root.name}
                </span>
              </div>
            );
          })}
          
          {finalData.length === 0 && (
             <div className="absolute inset-0 flex flex-col items-center justify-center opacity-10">
                <BarChart3 size={48} className="mb-4" />
                <p className="text-xs uppercase font-bold tracking-[0.5em]">Нет данных</p>
             </div>
          )}
        </div>

        {/* Legend Table */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-4">
          {finalData.slice(0, 6).map((root) => (
            <div key={root.id} className="flex items-center justify-between group/legend">
              <div className="flex items-center gap-3">
                <div 
                  className="w-2.5 h-2.5 rounded shadow-[0_0_8px_rgba(0,0,0,0.5)] transition-transform group-hover/legend:scale-125" 
                  style={{ backgroundColor: root.colorHex, boxShadow: `0 0 10px ${root.colorHex}40` }} 
                />
                <span className="text-[11px] font-bold uppercase tracking-wider text-text-primary/80 group-hover/legend:text-text-primary transition-colors truncate max-w-[120px]">
                  {root.name}
                </span>
              </div>
              <div className="flex items-center gap-4">
                {!isStealth && (
                  <span className="text-[10px] font-mono font-medium text-text-muted italic">
                    {formatCurrency(root.totalAmount, false)}
                  </span>
                )}
                <span className="text-[11px] font-mono font-black text-text-primary w-12 text-right">
                  {((root.totalAmount / totalSpent) * 100).toFixed(0)}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AnalyticsWidget;
