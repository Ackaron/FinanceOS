"use client";

import React, { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { createAccount } from "@/lib/actions/accounts";
import { Plus, Wallet } from "lucide-react";

/**
 * Кнопка отправки формы с индикацией загрузки
 */
function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className={`mt-4 bg-accent-success hover:bg-accent-success/80 text-background font-black py-4 rounded-xl transition-all duration-300 uppercase tracking-widest flex items-center justify-center gap-2 group overflow-hidden relative disabled:opacity-50 disabled:cursor-not-allowed`}
    >
      <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
      <Plus size={20} strokeWidth={3} className={pending ? "hidden" : "block"} />
      <div className={`${pending ? "block" : "hidden"} w-5 h-5 border-2 border-background border-t-transparent rounded-full animate-spin`} />
      <span>{pending ? "ЗАГРУЗКА..." : "ЗАПУСТИТЬ СИСТЕМУ"}</span>
    </button>
  );
}

export default function SetupWizardForm() {
  // Используем React 19 useActionState для обработки результата Server Action
  const [state, formAction] = useActionState(
    async (prevState: any, formData: FormData) => {
      const result = await createAccount(formData);
      return result;
    },
    null
  );

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <label htmlFor="name" className="text-xs uppercase font-bold text-text-muted tracking-wide">
          Название счета
        </label>
        <input
          type="text"
          name="name"
          id="name"
          defaultValue="Основной бюджет"
          required
          className="bg-background border border-card p-3 rounded-lg text-text-primary focus:outline-none focus:border-accent-info transition-colors font-mono"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="balance" className="text-xs uppercase font-bold text-text-muted tracking-wide">
          Начальный баланс
        </label>
        <div className="relative">
          <input
            type="number"
            name="balance"
            id="balance"
            step="0.01"
            required
            placeholder="0.00"
            className="w-full bg-background border border-card p-3 rounded-lg text-text-primary focus:outline-none focus:border-accent-info transition-colors font-mono pl-10"
          />
          <Wallet size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
        </div>
      </div>

      {state?.error && (
        <div className="p-3 bg-danger/10 border border-danger/30 rounded-lg text-danger text-xs font-mono uppercase tracking-tighter">
          КРИТИЧЕСКАЯ ОШИБКА: {state.error}
        </div>
      )}

      <SubmitButton />
    </form>
  );
}
