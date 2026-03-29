"use client";

import React, { useState } from "react";
import { X, Wallet, CreditCard, Landmark } from "lucide-react";
import { updateAccount, createAccount } from "@/lib/actions/accounts";
import { Account } from "@prisma/client";

interface AccountManagerProps {
  initialAccount?: Account;
  onClose: () => void;
}

const AccountManager = ({ initialAccount, onClose }: AccountManagerProps) => {
  const [name, setName] = useState(initialAccount?.name || "");
  const [balance, setBalance] = useState(initialAccount?.balance.toString() || "0");
  const [type, setType] = useState(initialAccount?.type || "Checking");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      if (initialAccount?.id) {
        const result = await updateAccount(initialAccount.id, {
          name,
          balance: parseFloat(balance),
          type,
        });
        if (result.success) onClose();
        else setError(result.error || "Ошибка при обновлении счета");
      } else {
        const formData = new FormData();
        formData.append("name", name);
        formData.append("balance", balance);
        formData.append("type", type);
        const result = await createAccount(formData);
        if (result.success) onClose();
        else setError(result.error || "Ошибка при создании счета");
      }
    } catch (err) {
      setError("Системная ошибка");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-background/90 backdrop-blur-md animate-in fade-in duration-300">
      <div className="bg-card w-full max-w-sm border border-white/10 rounded-[2rem] p-8 shadow-2xl relative">
        <button 
          onClick={onClose}
          className="absolute top-6 right-6 text-text-muted hover:text-text-primary transition-colors"
        >
          <X size={20} />
        </button>

        <div className="flex items-center gap-3 mb-8">
          <div className="p-3 bg-background rounded-2xl text-accent-info border border-white/5">
            <Wallet size={24} />
          </div>
          <div>
            <h2 className="text-xl font-bold uppercase tracking-tight">
              {initialAccount?.id ? "Изменить Счет" : "Новый Счет"}
            </h2>
            <p className="text-[10px] text-text-muted uppercase font-bold tracking-widest">Управление депозитарием</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label className="text-[10px] uppercase font-bold tracking-widest text-text-muted ml-1">Название счета</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Напр: Основной банк..."
              className="w-full bg-background border border-white/5 rounded-xl py-4 px-5 text-sm focus:outline-none focus:border-accent-info transition-all"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] uppercase font-bold tracking-widest text-text-muted ml-1">Баланс (₽)</label>
              <input
                type="number"
                value={balance}
                onChange={(e) => setBalance(e.target.value)}
                className="w-full bg-background border border-white/5 rounded-xl py-4 px-5 text-sm focus:outline-none focus:border-accent-info transition-all font-mono"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] uppercase font-bold tracking-widest text-text-muted ml-1">Тип счета</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full bg-background border border-white/5 rounded-xl py-4 px-5 text-sm focus:outline-none focus:border-accent-info transition-all appearance-none"
                required
              >
                <option value="Checking">Checking</option>
                <option value="Savings">Savings</option>
                <option value="Credit">Credit</option>
                <option value="Investment">Investment</option>
                <option value="Cash">Cash</option>
              </select>
            </div>
          </div>

          {error && (
            <div className="p-4 bg-danger/10 border border-danger/20 rounded-xl text-danger text-[10px] font-bold uppercase">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-text-primary text-background font-black py-4 rounded-xl transition-all active:scale-95 uppercase tracking-widest text-xs disabled:opacity-50"
          >
            {isSubmitting ? "Синхронизация..." : initialAccount?.id ? "Сохранить изменения" : "Открыть счет"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AccountManager;
