"use client";

import React, { useState } from "react";
import { Account } from "@prisma/client";
import { Wallet, Pencil, Trash2 } from "lucide-react";
import { deleteAccount } from "@/lib/actions/accounts";
import AccountManager from "./AccountManager";
import { formatCurrency } from "@/lib/utils/format";

interface AccountCardProps {
  account: Account;
  isStealth?: boolean;
}

const AccountCard = ({ account, isStealth = false }: AccountCardProps) => {
  const [isEditing, setIsEditing] = useState(false);

  const handleDelete = async () => {
    if (window.confirm(`Вы уверены, что хотите удалить счет "${account.name}"?`)) {
      const result = await deleteAccount(account.id);
      if (!result.success) {
        alert(result.error);
      }
    }
  };

  return (
    <>
      <div className="bg-card p-6 rounded-2xl border border-background hover:border-accent-info/30 transition-all group relative overflow-hidden">
        {/* Quick Actions — внутри group div, чтобы hover работал */}
        <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-20">
          <button
            onClick={() => setIsEditing(true)}
            className="p-1.5 bg-background rounded-lg text-text-muted hover:text-accent-info border border-white/5 transition-colors"
            title="Редактировать"
          >
            <Pencil size={14} />
          </button>
          <button
            onClick={handleDelete}
            className="p-1.5 bg-background rounded-lg text-text-muted hover:text-danger border border-white/5 transition-colors"
            title="Удалить"
          >
            <Trash2 size={14} />
          </button>
        </div>

        <div className="flex justify-between items-start mb-4">
          <div className="p-2 bg-background rounded-lg text-accent-info">
            <Wallet size={20} strokeWidth={1.5} />
          </div>
          <span className="text-[10px] bg-background px-2 py-1 rounded text-text-muted uppercase font-bold tracking-widest mr-12 group-hover:mr-20 transition-all duration-200">
            {account.type}
          </span>
        </div>

        <h3 className="text-text-muted text-xs uppercase font-bold tracking-tight mb-1">{account.name}</h3>
        <p className="text-2xl font-mono font-bold text-text-primary tracking-tighter">
          {formatCurrency(account.balance, isStealth)}
        </p>
      </div>

      {isEditing && (
        <AccountManager
          initialAccount={account}
          onClose={() => setIsEditing(false)}
        />
      )}
    </>
  );
};

export default AccountCard;
