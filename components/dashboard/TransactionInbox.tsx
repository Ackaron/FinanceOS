"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Check, Info, MoreHorizontal, Tag, Wallet, Banknote } from "lucide-react";
import { formatCurrency } from "@/lib/utils/format";
import { getPendingTransactions, resolvePendingTransaction } from "@/lib/actions/transactions";
import { getCategories } from "@/lib/actions/categories";
import { getFunds } from "@/lib/actions/funds";

const TransactionInbox = () => {
  const router = useRouter();
  const [pending, setPending] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [funds, setFunds] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [resolvingId, setResolvingId] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [pData, cData, fData] = await Promise.all([
        getPendingTransactions(),
        getCategories(),
        getFunds(),
      ]);
      setPending(pData);
      setCategories(cData);
      setFunds(fData);
    } catch (error) {
      console.error("Inbox data fetch failed:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleResolve = async (id: string, catId: string | null, fundId: string | null) => {
    setResolvingId(id);
    const result = await resolvePendingTransaction(id, catId, fundId);
    if (result.success) {
      setPending(prev => prev.filter(p => p.id !== id));
      router.refresh();
    } else {
      alert(result.error);
    }
    setResolvingId(null);
  };

  if (pending.length === 0 && !loading) return null;

  return (
    <div className="bg-accent-warning/5 border border-accent-warning/20 rounded-[2.5rem] p-8 space-y-6 animate-in slide-in-from-top-4 duration-500">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-accent-warning/20 rounded-2xl text-accent-warning animate-pulse">
            <AlertCircle size={24} />
          </div>
          <div>
            <h3 className="text-sm font-black uppercase tracking-widest text-text-primary">Входящие задачи ({pending.length})</h3>
            <p className="text-[10px] text-text-muted uppercase font-bold tracking-tight mt-1">Требуется уточнение категории для обучения ИИ</p>
          </div>
        </div>
        <button onClick={fetchData} className="p-2 hover:bg-white/5 rounded-xl transition-all">
          <Info size={16} className="text-text-muted" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {pending.map((tx) => {
          // Получаем "Прочее" для Свободных денег
          const miscCat = categories.find(c => c.name.toLowerCase().includes("проч") || c.name.toLowerCase().includes("misc")) || null;

          return (
            <div key={tx.id} className="bg-background/40 border border-white/5 rounded-3xl p-6 flex flex-col justify-between hover:border-accent-warning/30 transition-all group relative overflow-hidden">
              <div className="space-y-4">
                 <div className="flex justify-between items-start">
                    <span className="text-lg font-mono font-black text-text-primary">{formatCurrency(tx.amount, false)}</span>
                    <span className="text-[9px] font-mono text-text-muted opacity-50">{new Date(tx.createdAt).toLocaleTimeString()}</span>
                 </div>
                 <p className="text-xs font-bold text-text-muted group-hover:text-text-primary transition-colors line-clamp-2 italic">
                    "{tx.description}"
                 </p>
                 <div className="flex items-center gap-2">
                    <Tag size={10} className="text-text-muted" />
                    <span className="text-[9px] uppercase font-black text-accent-warning/70">
                       Предположение: {tx.category?.name || tx.fund?.name || "Не определено"}
                    </span>
                 </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-2">
                 {/* Кнопка "Свободные деньги" */}
                 <button
                    onClick={() => handleResolve(tx.id, miscCat?.id || null, null)}
                    disabled={resolvingId === tx.id}
                    className="px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-[8px] uppercase font-black tracking-widest transition-all disabled:opacity-50 flex items-center gap-1.5 text-text-primary"
                    title="Списать как обычный расход"
                 >
                    <Banknote size={10} className="text-accent-success" />
                    Свободные деньги
                 </button>

                 {/* Кнопки Быстрого Выбора (Suggestions) - Если бы они были в стейте, но мы берем топ категорий */}
                 {categories.slice(0, 1).map((cat) => (
                   <button
                     key={cat.id}
                     onClick={() => handleResolve(tx.id, cat.id, null)}
                     disabled={resolvingId === tx.id}
                     className="px-3 py-2 bg-white/5 hover:bg-accent-warning/20 border border-white/5 rounded-xl text-[8px] uppercase font-black tracking-widest transition-all disabled:opacity-50"
                   >
                     {cat.name}
                   </button>
                 ))}

                 <div className="relative group/more shrink-0">
                    <button className="p-2 bg-white/5 border border-white/5 rounded-xl text-text-muted hover:text-text-primary transition-all">
                       <MoreHorizontal size={14} />
                    </button>
                    
                    <div className="absolute bottom-full mb-2 left-0 w-48 bg-card border border-white/10 rounded-2xl shadow-2xl p-4 opacity-0 scale-95 pointer-events-none group-hover/more:opacity-100 group-hover/more:scale-100 group-hover/more:pointer-events-auto transition-all z-50">
                       <p className="text-[8px] uppercase font-black text-text-muted mb-3 tracking-widest">Выбрать привязку</p>
                       <div className="space-y-1 max-h-40 overflow-y-auto custom-scrollbar">
                          {categories.map(c => (
                             <button 
                                key={c.id} 
                                onClick={() => handleResolve(tx.id, c.id, null)}
                                className="w-full text-left p-2 hover:bg-white/5 rounded-lg text-[10px] uppercase font-bold text-text-muted hover:text-text-primary flex items-center justify-between"
                             >
                                {c.name} <Tag size={10} />
                             </button>
                          ))}
                          <div className="h-px bg-white/5 my-2" />
                          {funds.map(f => (
                             <button 
                                key={f.id} 
                                onClick={() => handleResolve(tx.id, null, f.id)}
                                className="w-full text-left p-2 hover:bg-accent-blue/10 rounded-lg text-[10px] uppercase font-bold text-text-muted hover:text-accent-blue flex items-center justify-between"
                             >
                                {f.name} <Wallet size={10} />
                             </button>
                          ))}
                       </div>
                    </div>
                 </div>
              </div>
              
              {resolvingId === tx.id && (
                 <div className="absolute inset-0 bg-background/80 backdrop-blur-sm rounded-3xl flex items-center justify-center">
                    <div className="w-6 h-6 border-2 border-accent-warning border-t-transparent rounded-full animate-spin" />
                 </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default TransactionInbox;
