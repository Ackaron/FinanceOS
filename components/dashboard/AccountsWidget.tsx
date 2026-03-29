"use client";

import React, { useState } from "react";
import { Account } from "@prisma/client";
import { Wallet, Plus, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { formatCurrency } from "@/lib/utils/format";
import { deleteAccount } from "@/lib/actions/accounts";
import AccountManager from "./AccountManager";

interface AccountsWidgetProps {
  accounts: Account[];
  isStealth?: boolean;
}

export default function AccountsWidget({ accounts, isStealth = false }: AccountsWidgetProps) {
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [activeMenu, setActiveMenu] = useState<string | null>(null);

  const handleDelete = async (id: string, name: string) => {
    if (window.confirm(`Удалить счет "${name}"?`)) {
      await deleteAccount(id);
    }
  };

  return (
    <div className="bg-card border border-white/5 rounded-3xl p-6 space-y-6 h-full">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-text-primary/5 rounded-lg text-text-muted">
            <Wallet size={18} />
          </div>
          <h3 className="text-xs uppercase font-bold tracking-widest text-text-primary italic">Депозитарий</h3>
        </div>
        <button
          onClick={() => setEditingAccount({} as Account)}
          className="p-1.5 hover:bg-white/5 rounded-lg text-text-muted transition-colors"
        >
          <Plus size={16} />
        </button>
      </div>

      <div className="space-y-1">
        {accounts.map((account) => (
          <div
            key={account.id}
            className="group relative flex items-center justify-between p-3 rounded-xl hover:bg-white/5 transition-all text-[11px] font-mono"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className={`w-1.5 h-1.5 rounded-full ${
                account.type === "Checking" || account.type === "debit" ? "bg-accent-info shadow-[0_0_5px_rgba(59,130,246,0.5)]" :
                account.type === "Savings" ? "bg-accent-success shadow-[0_0_5px_rgba(34,197,94,0.5)]" :
                "bg-text-muted"
              }`} />
              <span className="text-text-primary uppercase tracking-tight truncate">{account.name}</span>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-text-primary font-bold">
                {formatCurrency(account.balance, isStealth)}
              </span>
              
              <div className="relative">
                <button
                  onClick={() => setActiveMenu(activeMenu === account.id ? null : account.id)}
                  className="opacity-0 group-hover:opacity-100 p-1 hover:text-text-primary transition-all text-text-muted"
                >
                  <MoreHorizontal size={14} />
                </button>

                {activeMenu === account.id && (
                  <>
                    <div 
                      className="fixed inset-0 z-10" 
                      onClick={() => setActiveMenu(null)} 
                    />
                    <div className="absolute right-0 top-full mt-1 bg-background border border-white/10 rounded-xl shadow-2xl py-2 z-20 min-w-[120px] animate-in fade-in zoom-in-95 duration-200">
                      <button
                        onClick={() => {
                          setEditingAccount(account);
                          setActiveMenu(null);
                        }}
                        className="w-full flex items-center gap-2 px-4 py-2 text-[10px] uppercase font-bold text-text-muted hover:text-accent-info hover:bg-white/5 transition-all"
                      >
                        <Pencil size={12} /> Изменить
                      </button>
                      <button
                        onClick={() => {
                          handleDelete(account.id, account.name);
                          setActiveMenu(null);
                        }}
                        className="w-full flex items-center gap-2 px-4 py-2 text-[10px] uppercase font-bold text-text-muted hover:text-danger hover:bg-white/5 transition-all"
                      >
                        <Trash2 size={12} /> Удалить
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        ))}

        {accounts.length === 0 && (
          <p className="text-center py-4 text-[9px] uppercase font-bold text-text-muted/30">Счета не обнаружены</p>
        )}
      </div>

      {editingAccount && (
        <AccountManager
          initialAccount={editingAccount.id ? editingAccount : undefined}
          onClose={() => setEditingAccount(null)}
        />
      )}
    </div>
  );
}
