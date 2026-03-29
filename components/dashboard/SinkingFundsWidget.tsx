"use client";

import React, { useState } from "react";
import { Plus, Trash2, PiggyBank, Coins, X, Edit2, AlertCircle } from "lucide-react";
import { createFund, addMoneyToFund, deleteFund, updateFund } from "@/lib/actions/funds";
import { SinkingFund } from "@prisma/client";
import { formatAmount } from "@/lib/utils/format";

interface SinkingFundsWidgetProps {
  funds: SinkingFund[];
  isStealth?: boolean;
}

const SinkingFundsWidget = ({ funds, isStealth = false }: SinkingFundsWidgetProps) => {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingFund, setEditingFund] = useState<SinkingFund | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    allocationType: "PERCENT" as "PERCENT" | "FIXED",
    allocationValue: "0",
    keywords: "",
    colorHex: "#3B82F6",
  });
  const [addAmount, setAddAmount] = useState("");
  const [addError, setAddError] = useState<string | null>(null);

  const totalFunds = funds.reduce((sum, f) => sum + f.balance, 0);

  const resetForm = () => {
    setFormData({ name: "", allocationType: "PERCENT", allocationValue: "0", keywords: "", colorHex: "#3B82F6" });
    setEditingFund(null);
    setIsCreateModalOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      if (editingFund) {
        await updateFund(editingFund.id, {
          allocationValue: parseFloat(formData.allocationValue),
          keywords: formData.keywords,
          colorHex: formData.colorHex,
        });
      } else {
        await createFund(
          formData.name, 
          formData.allocationType, 
          parseFloat(formData.allocationValue),
          undefined, // icon
          formData.keywords,
          formData.colorHex
        );
      }
      resetForm();
    } catch (err) {
      console.error("Failed to save fund:", err);
      alert("Ошибка при сохранении фонда");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (fund: SinkingFund) => {
    setEditingFund(fund);
    setFormData({
      name: fund.name,
      allocationType: (fund.allocationType || "PERCENT") as "PERCENT" | "FIXED",
      allocationValue: (fund.allocationValue ?? 0).toString(),
      keywords: fund.keywords || "",
      colorHex: fund.colorHex || "#3B82F6",
    });
    setIsCreateModalOpen(true);
  };

  const handleAddMoney = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAddModalOpen) return;

    const parsedAmount = parseFloat(addAmount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setAddError("Введите корректную сумму больше 0");
      return;
    }

    setIsSubmitting(true);
    setAddError(null);
    await addMoneyToFund(isAddModalOpen, parsedAmount);
    setAddAmount("");
    setIsAddModalOpen(null);
    setIsSubmitting(false);
  };

  const handleDelete = async (id: string) => {
    if (confirm("Удалить этот фонд? Все накопления будут виртуально возвращены в свободный баланс.")) {
      await deleteFund(id);
    }
  };

  return (
    <div className="bg-card/50 rounded-3xl border border-white/5 p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-background rounded-lg text-text-muted">
            <PiggyBank size={18} />
          </div>
          <div>
            <h3 className="text-xs uppercase font-bold tracking-widest text-text-primary">Амортизация</h3>
            <p className="text-[10px] text-text-muted uppercase tracking-tighter">Буферные фонды</p>
          </div>
        </div>
        <button
          onClick={() => setIsCreateModalOpen(true)}
          className="p-2 bg-background hover:bg-background/80 text-text-primary rounded-xl border border-white/5 transition-all active:scale-95"
        >
          <Plus size={16} />
        </button>
      </div>

      <div className="grid grid-cols-1 gap-2">
        {funds.map((fund) => (
          <div
            key={fund.id}
            className="group flex justify-between items-center p-4 bg-background/40 rounded-2xl border border-white/5 hover:border-white/10 transition-all hover:bg-background/60"
            style={{ borderLeft: `4px solid ${fund.colorHex || '#3B82F6'}` }}
          >
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-background flex items-center justify-center border border-white/5 text-text-muted">
                <Coins size={18} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-xs font-bold text-text-primary uppercase tracking-wider">{fund.name}</h4>
                  <span className={`text-[8px] px-1.5 py-0.5 rounded font-bold uppercase ${
                    fund.allocationType === "FIXED"
                      ? "bg-accent-success/10 text-accent-success"
                      : "bg-accent-info/10 text-accent-info"
                  }`}>
                    {fund.allocationType === "FIXED" ? `ФИКС: ${fund.allocationValue} ₽` : `ВЕС: ${fund.allocationValue}%`}
                  </span>
                </div>
                <p className="text-[10px] font-mono font-bold" style={{ color: fund.colorHex || '#3B82F6' }}>
                  {formatAmount(fund.balance, isStealth)} ₽
                </p>
                {fund.keywords && (
                  <p className="text-[7px] text-text-muted uppercase font-mono mt-0.5 truncate max-w-[120px]">
                    {fund.keywords.split(',').join(' • ')}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={() => setIsAddModalOpen(fund.id)}
                className="p-2 bg-accent-info/10 text-accent-info hover:bg-accent-info/20 rounded-lg transition-all"
                title="Пополнить вручную"
              >
                <Plus size={14} />
              </button>
              <button
                onClick={() => handleEdit(fund)}
                className="opacity-0 group-hover:opacity-100 p-2 text-text-muted hover:text-accent-info transition-all"
                title="Редактировать"
              >
                <Edit2 size={14} />
              </button>
              <button
                onClick={() => handleDelete(fund.id)}
                className="opacity-0 group-hover:opacity-100 p-2 text-text-muted hover:text-danger transition-all"
                title="Удалить"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}

        {funds.length === 0 && (
          <div className="py-8 text-center border-2 border-dashed border-white/5 rounded-2xl">
            <p className="text-[10px] uppercase font-bold text-text-muted tracking-widest italic">Нет фондов</p>
          </div>
        )}
      </div>

      <div className="pt-4 border-t border-white/5 flex justify-between items-baseline">
        <span className="text-[10px] uppercase font-bold text-text-muted tracking-widest">ВСЕГО В РЕЗЕРВЕ:</span>
        <span className="text-lg font-mono font-black text-text-primary">{formatAmount(totalFunds, isStealth)} ₽</span>
      </div>

      {/* Create/Edit Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-background/90 backdrop-blur-md animate-in fade-in duration-300">
          <div className="bg-card w-full max-w-sm border border-white/10 rounded-[2rem] p-8 shadow-2xl relative">
            <button
              onClick={resetForm}
              className="absolute top-6 right-6 text-text-muted hover:text-text-primary"
            >
              <X size={20} />
            </button>
            <h2 className="text-xl font-bold uppercase tracking-tight mb-8">
              {editingFund ? "Редактировать Фонд" : "Создать Фонд"}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] uppercase font-bold tracking-widest text-text-muted ml-1">Название фонда</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Напр: Обслуживание гитары..."
                  className="w-full bg-background border border-white/5 rounded-xl py-4 px-5 text-sm focus:outline-none focus:border-accent-info transition-all"
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] uppercase font-bold tracking-widest text-text-muted ml-1">Тип пополнения</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, allocationType: "FIXED" })}
                    className={`p-3 rounded-xl border text-[10px] font-bold uppercase tracking-widest transition-all ${
                      formData.allocationType === "FIXED"
                        ? "border-accent-success bg-accent-success/10 text-text-primary"
                        : "border-white/5 bg-background/50 text-text-muted"
                    }`}
                  >
                    Фикс. сумма (₽)
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, allocationType: "PERCENT" })}
                    className={`p-3 rounded-xl border text-[10px] font-bold uppercase tracking-widest transition-all ${
                      formData.allocationType === "PERCENT"
                        ? "border-accent-info bg-accent-info/10 text-text-primary"
                        : "border-white/5 bg-background/50 text-text-muted"
                    }`}
                  >
                    Процент (%)
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] uppercase font-bold tracking-widest text-text-muted ml-1">
                  {formData.allocationType === "FIXED" ? "Сумма (₽)" : "Процент (%)"}
                </label>
                <input
                  type="number"
                  min="0"
                  step={formData.allocationType === "FIXED" ? "1" : "0.1"}
                  value={formData.allocationValue}
                  onChange={(e) => setFormData({ ...formData, allocationValue: e.target.value })}
                  placeholder="0"
                  className="w-full bg-background border border-white/5 rounded-xl py-4 px-5 text-sm font-mono focus:outline-none focus:border-accent-info transition-all"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-bold tracking-widest text-text-muted ml-1">Цвет</label>
                  <div className="flex gap-2">
                    <input
                      type="color"
                      value={formData.colorHex}
                      onChange={(e) => setFormData({ ...formData, colorHex: e.target.value })}
                      className="w-10 h-10 bg-background border border-white/5 rounded-lg p-1 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={formData.colorHex}
                      onChange={(e) => setFormData({ ...formData, colorHex: e.target.value })}
                      className="flex-1 bg-background border border-white/5 rounded-lg px-3 py-2 text-xs font-mono focus:outline-none focus:border-accent-info transition-all"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-bold tracking-widest text-text-muted ml-1 font-black">Слова-триггеры</label>
                  <input
                    type="text"
                    value={formData.keywords}
                    onChange={(e) => setFormData({ ...formData, keywords: e.target.value })}
                    placeholder="струны, шины..."
                    className="w-full bg-background border border-white/5 rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-accent-info transition-all"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-text-primary text-background font-black py-4 rounded-xl transition-all active:scale-95 uppercase tracking-widest text-xs disabled:opacity-50"
              >
                {isSubmitting ? "Обработка..." : editingFund ? "Сохранить изменения" : "Открыть Фонд"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Add Money Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-background/90 backdrop-blur-md animate-in fade-in duration-300">
          <div className="bg-card w-full max-w-sm border border-white/10 rounded-[2rem] p-8 shadow-2xl relative">
            <button onClick={() => { setIsAddModalOpen(null); setAddError(null); setAddAmount(""); }} className="absolute top-6 right-6 text-text-muted hover:text-text-primary">
              <X size={20} />
            </button>
            <h2 className="text-xl font-bold uppercase tracking-tight mb-8">Пополнить Фонд</h2>
            <form onSubmit={handleAddMoney} className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] uppercase font-bold tracking-widest text-text-muted ml-1">Сумма пополнения (₽)</label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={addAmount}
                  onChange={(e) => { setAddAmount(e.target.value); setAddError(null); }}
                  placeholder="0"
                  className="w-full bg-background border border-white/5 rounded-xl py-4 px-5 text-sm font-mono focus:outline-none focus:border-accent-info transition-all"
                  required
                  autoFocus
                />
                {addError && (
                  <div className="flex items-center gap-2 text-danger text-[10px] font-bold uppercase mt-1">
                    <AlertCircle size={12} /> {addError}
                  </div>
                )}
                <p className="text-[9px] text-text-muted uppercase leading-relaxed mt-2 italic px-1">
                  * Эти средства будут зарезервированы из свободной ликвидности.
                </p>
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-accent-info text-white font-black py-4 rounded-xl transition-all active:scale-95 uppercase tracking-widest text-xs disabled:opacity-50"
              >
                {isSubmitting ? "Обработка..." : "Внести в Резерв"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SinkingFundsWidget;
