"use client";

import React, { useState } from "react";
import { Plus, Trash2, Calendar, Receipt, ShieldCheck, X, Edit2, Wallet, CheckCircle, AlertCircle, Clock } from "lucide-react";
import { createEssential, deleteEssential, updateEssential, payEssential } from "@/lib/actions/essentials";
import { getEssentialStatus as getStatus } from "@/lib/utils/essentials";
import { EssentialPayment, Account } from "@prisma/client";
import { formatAmount } from "@/lib/utils/format";

interface EssentialsWidgetProps {
  payments: EssentialPayment[];
  accounts: Account[];
  isStealth?: boolean;
}

const EssentialsWidget = ({ payments, accounts, isStealth = false }: EssentialsWidgetProps) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState<EssentialPayment | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    amount: "",
    dayOfMonth: "1",
    linkedIncome: "salary",
    isPaid: false,
  });

  // Состояние для оплаты
  const [payingPayment, setPayingPayment] = useState<EssentialPayment | null>(null);
  const [selectedAccountId, setSelectedAccountId] = useState(accounts[0]?.id || "");
  const [payError, setPayError] = useState<string | null>(null);

  const totalMonthly = payments.reduce((sum, p) => sum + p.amount, 0);
  
  const currentMonthFormat = new Date().toISOString().slice(0, 7);
  const paidCount = payments.filter((p) => p.lastPaidMonth === currentMonthFormat).length;

  const resetForm = () => {
    setFormData({ name: "", amount: "", dayOfMonth: "1", linkedIncome: "salary", isPaid: false });
    setEditingPayment(null);
    setIsModalOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    if (editingPayment) {
      await updateEssential(editingPayment.id, {
        name: formData.name,
        amount: parseFloat(formData.amount),
        dayOfMonth: parseInt(formData.dayOfMonth),
        linkedIncome: formData.linkedIncome,
        isPaid: formData.isPaid,
      });
    } else {
      await createEssential({
        name: formData.name,
        amount: parseFloat(formData.amount),
        dayOfMonth: parseInt(formData.dayOfMonth),
        linkedIncome: formData.linkedIncome,
        isPaid: formData.isPaid,
      });
    }

    resetForm();
    setIsSubmitting(false);
  };

  const handleEdit = (payment: EssentialPayment) => {
    setEditingPayment(payment);
    setFormData({
      name: payment.name,
      amount: payment.amount.toString(),
      dayOfMonth: payment.dayOfMonth.toString(),
      linkedIncome: payment.linkedIncome || "salary",
      isPaid: getStatus(payment) === "PAID",
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (confirm("Удалить обязательный платеж?")) {
      await deleteEssential(id);
    }
  };

  const handlePay = async () => {
    if (!payingPayment || !selectedAccountId) return;
    setIsSubmitting(true);
    setPayError(null);
    try {
      const result = await payEssential(payingPayment.id, selectedAccountId);
      if (result.success) {
        setPayingPayment(null);
      } else {
        setPayError((result as any).error || "Ошибка оплаты");
      }
    } catch (error) {
      console.error(error);
      setPayError("Ошибка при выполнении оплаты");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-card/50 rounded-3xl border border-white/5 p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-background rounded-lg text-text-muted">
            <Receipt size={18} />
          </div>
          <div>
            <h3 className="text-xs uppercase font-bold tracking-widest text-text-primary">Обязательства</h3>
            <p className="text-[10px] text-text-muted uppercase tracking-tighter">
              {paidCount}/{payments.length} оплачено
            </p>
          </div>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="p-2 bg-background hover:bg-background/80 text-text-primary rounded-xl border border-white/5 transition-all active:scale-95"
        >
          <Plus size={16} />
        </button>
      </div>

      <div className="space-y-2">
        {payments.map((payment) => {
          const today = new Date();
          today.setHours(0,0,0,0);
          
          const currentMonth = today.getMonth();
          const currentYear = today.getFullYear();
          const currentMonthMonthFormat = today.toISOString().slice(0, 7);

          // 1. Предполагаемая дата в текущем месяце
          let targetDate = new Date(currentYear, currentMonth, payment.dayOfMonth);
          
          // 2. Если день прошел ИЛИ уже оплачено в этом месяце -> переносим на следующий
          const alreadyPaidThisMonth = payment.lastPaidMonth === currentMonthMonthFormat;
          if (targetDate < today || alreadyPaidThisMonth) {
            targetDate.setMonth(targetDate.getMonth() + 1);
          }

          // 3. Абсолютный расчет дней
          const diffTime = targetDate.getTime() - today.getTime();
          const daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          
          const isDanger = daysLeft <= 0;
          const isWarning = daysLeft > 0 && daysLeft <= 5;
          const isMuted = daysLeft > 5;

          return (
            <div
              key={payment.id}
              className={`group flex justify-between items-center p-4 bg-background/40 rounded-2xl border transition-all hover:bg-background/60
                ${isMuted ? "opacity-40 border-white/5" : ""}
                ${isWarning ? "border-white/20" : ""}
                ${isDanger ? "border-danger/40 bg-danger/5" : ""}
              `}
            >
              <div className="flex items-center gap-4">
                <div className={`w-10 h-10 rounded-xl bg-background flex flex-col items-center justify-center border border-white/5 ${isDanger ? "border-danger/30 text-danger" : ""}`}>
                  <span className="text-[10px] uppercase font-black leading-none">{payment.dayOfMonth}</span>
                  <span className="text-[8px] uppercase font-bold opacity-40 leading-none mt-0.5">ДЕНЬ</span>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className={`text-xs font-bold uppercase tracking-wider ${isDanger ? "text-danger" : "text-text-primary"}`}>
                      {payment.name}
                    </h4>
                    {alreadyPaidThisMonth ? (
                      <span className="flex items-center gap-1 text-[8px] font-black uppercase tracking-tighter text-accent-success bg-accent-success/10 px-1.5 py-0.5 rounded">
                        <CheckCircle size={8} /> ОПЛАЧЕНО
                      </span>
                    ) : isDanger ? (
                      <span className="flex items-center gap-1 text-[8px] font-black uppercase tracking-tighter text-danger bg-danger/10 px-1.5 py-0.5 rounded animate-pulse">
                        <AlertCircle size={8} /> ПОРА ОПЛАТИТЬ
                      </span>
                    ) : isWarning ? (
                      <span className="flex items-center gap-1 text-[8px] font-black uppercase tracking-tighter text-text-primary bg-white/10 px-1.5 py-0.5 rounded">
                        <Clock size={8} /> СКОРО Срок
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-[8px] font-black uppercase tracking-tighter text-text-muted bg-white/5 px-1.5 py-0.5 rounded">
                        <Clock size={8} /> ОЖИДАЕТ
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <p className="text-[10px] font-mono text-text-muted">{formatAmount(payment.amount, isStealth)} ₽</p>
                    <span className="text-[8px] uppercase font-bold text-text-muted/40">•</span>
                    <span className={`text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded ${
                      payment.linkedIncome === "advance" 
                        ? "bg-accent-info/10 text-accent-info" 
                        : "bg-text-primary/10 text-text-primary/60"
                    }`}>
                      {payment.linkedIncome === "advance" ? "С Аванса" : "С ЗП"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1">
                {!alreadyPaidThisMonth && (
                  <button
                    onClick={(e) => { e.stopPropagation(); setPayingPayment(payment); setPayError(null); }}
                    className="p-2 text-text-muted hover:text-accent-info transition-all bg-background/40 rounded-lg hover:bg-background"
                    title="Оплатить"
                  >
                    <Wallet size={14} />
                  </button>
                )}
                <button
                  onClick={(e) => { e.stopPropagation(); handleEdit(payment); }}
                  className="opacity-0 group-hover:opacity-100 p-2 text-text-muted hover:text-accent-info transition-all"
                  title="Редактировать"
                >
                  <Edit2 size={14} />
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); handleDelete(payment.id); }}
                  className="opacity-0 group-hover:opacity-100 p-2 text-text-muted hover:text-danger transition-all"
                  title="Удалить"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          );
        })}

        {payments.length === 0 && (
          <div className="py-8 text-center border-2 border-dashed border-white/5 rounded-2xl">
            <p className="text-[10px] uppercase font-bold text-text-muted tracking-widest italic">Нет обязательств</p>
          </div>
        )}
      </div>

      <div className="pt-4 border-t border-white/5 flex justify-between items-baseline">
        <span className="text-[10px] uppercase font-bold text-text-muted tracking-widest">ИТОГО В МЕСЯЦ:</span>
        <span className="text-lg font-mono font-black text-text-primary">{formatAmount(totalMonthly, isStealth)} ₽</span>
      </div>

      {/* Create/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-background/90 backdrop-blur-md animate-in fade-in duration-300">
          <div className="bg-card w-full max-w-sm border border-white/10 rounded-[2rem] p-8 shadow-2xl relative">
            <button
              onClick={resetForm}
              className="absolute top-6 right-6 text-text-muted hover:text-text-primary"
            >
              <X size={20} />
            </button>

            <h2 className="text-xl font-bold uppercase tracking-tight mb-8">
              {editingPayment ? "Редактировать" : "Новое Обязательство"}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] uppercase font-bold tracking-widest text-text-muted ml-1">Название</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Напр: Аренда, Интернет..."
                  className="w-full bg-background border border-white/5 rounded-xl py-4 px-5 text-sm focus:outline-none focus:border-accent-info transition-all"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-bold tracking-widest text-text-muted ml-1">Сумма (₽)</label>
                  <input
                    type="number"
                    min="1"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    placeholder="0"
                    className="w-full bg-background border border-white/5 rounded-xl py-4 px-5 text-sm font-mono focus:outline-none focus:border-accent-info transition-all"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-bold tracking-widest text-text-muted ml-1">День списания</label>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    value={formData.dayOfMonth}
                    onChange={(e) => setFormData({ ...formData, dayOfMonth: e.target.value })}
                    className="w-full bg-background border border-white/5 rounded-xl py-4 px-5 text-sm font-mono focus:outline-none focus:border-accent-info transition-all"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] uppercase font-bold tracking-widest text-text-muted ml-1">Привязка к доходу</label>
                <select
                  value={formData.linkedIncome}
                  onChange={(e) => setFormData({ ...formData, linkedIncome: e.target.value })}
                  className="w-full bg-background border border-white/5 rounded-xl py-4 px-5 text-sm focus:outline-none focus:border-accent-info transition-all appearance-none cursor-pointer"
                >
                  <option value="salary">Зарплата (Основной доход)</option>
                  <option value="advance">Аванс</option>
                </select>
              </div>

              <div className="flex items-center justify-between p-4 bg-background/50 border border-white/5 rounded-xl">
                <div className="space-y-0.5">
                  <p className="text-[10px] font-bold uppercase text-text-primary">Уже оплачено</p>
                  <p className="text-[8px] text-text-muted uppercase">В этом календарном месяце</p>
                </div>
                <input
                  type="checkbox"
                  checked={formData.isPaid}
                  onChange={(e) => setFormData({ ...formData, isPaid: e.target.checked })}
                  className="w-5 h-5 rounded-md border-white/10 bg-background text-accent-info focus:ring-0 transition-all cursor-pointer"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-text-primary text-background font-black py-4 rounded-xl transition-all active:scale-[0.98] uppercase tracking-widest text-xs disabled:opacity-50"
              >
                {isSubmitting ? "Обработка..." : editingPayment ? "Сохранить изменения" : "Добавить Платеж"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {payingPayment && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-background/90 backdrop-blur-md animate-in fade-in duration-300">
          <div className="bg-card w-full max-w-sm border border-white/10 rounded-[2rem] p-8 shadow-2xl relative">
            <button
              onClick={() => { setPayingPayment(null); setPayError(null); }}
              className="absolute top-6 right-6 text-text-muted hover:text-text-primary"
            >
              <X size={20} />
            </button>

            <h2 className="text-xl font-bold uppercase tracking-tight mb-2">Оплата Обязательства</h2>
            <p className="text-xs text-text-muted mb-8 uppercase tracking-widest font-bold">
              {payingPayment.name} — {payingPayment.amount.toLocaleString()} ₽
            </p>

            <div className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] uppercase font-bold tracking-widest text-text-muted ml-1">
                  Выберите счет для списания
                </label>
                <select
                  value={selectedAccountId}
                  onChange={(e) => setSelectedAccountId(e.target.value)}
                  className="w-full bg-background border border-white/5 rounded-xl py-4 px-5 text-sm focus:outline-none focus:border-accent-info transition-all appearance-none cursor-pointer"
                >
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name} ({acc.balance.toLocaleString()} ₽)
                    </option>
                  ))}
                </select>
              </div>

              {payError && (
                <div className="flex items-center gap-2 p-3 bg-danger/10 border border-danger/20 rounded-xl text-danger text-[10px] font-bold uppercase">
                  <AlertCircle size={14} /> {payError}
                </div>
              )}

              <button
                onClick={handlePay}
                disabled={isSubmitting}
                className="w-full bg-accent-success text-white font-black py-4 rounded-xl transition-all active:scale-[0.98] uppercase tracking-widest text-xs shadow-[0_4px_20px_rgba(16,185,129,0.3)] hover:shadow-[0_4px_30px_rgba(16,185,129,0.5)] disabled:opacity-50 disabled:grayscale"
              >
                {isSubmitting ? "Обработка..." : "Подтвердить Оплату"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EssentialsWidget;
