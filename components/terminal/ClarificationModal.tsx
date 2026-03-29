"use client";

import React, { useEffect } from "react";
import {
  HelpCircle,
  X,
  Tag,
  PiggyBank,
  ChevronRight,
  ShieldCheck,
  Zap,
  Trophy,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils/format";
import { motion, AnimatePresence } from "framer-motion";

// ─────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────

interface Suggestion {
  id: string;
  name: string;
  type: "category" | "fund" | "goal";
}

interface PendingTx {
  id: string;
  description: string;
  amount: number;
  message?: string;
}

interface ClarificationModalProps {
  isOpen: boolean;
  transaction: PendingTx | null;
  suggestions: Suggestion[];
  onResolve: (id: string, suggestion: Suggestion) => void;
  onClose: () => void;
}

// ─────────────────────────────────────────────────────────
// Animation variants
// ─────────────────────────────────────────────────────────

const backdropVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0 },
};

const modalVariants = {
  hidden: { scale: 0.92, opacity: 0, y: 24 },
  visible: {
    scale: 1,
    opacity: 1,
    y: 0,
    transition: { type: "spring" as const, stiffness: 320, damping: 28 },
  },
  exit: { scale: 0.92, opacity: 0, y: 24, transition: { duration: 0.18 } },
};

// ─────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────

const ClarificationModal = ({
  isOpen,
  transaction,
  suggestions,
  onResolve,
  onClose,
}: ClarificationModalProps) => {
  // ESC handled at CommandInput level, but keep as safety net
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && transaction && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            variants={backdropVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={onClose}
            className="absolute inset-0 bg-background/60 backdrop-blur-xl"
          />

          {/* Modal Card */}
          <motion.div
            key="modal"
            variants={modalVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="relative w-full max-w-xl bg-card/40 border border-white/10 rounded-[3rem] shadow-2xl overflow-hidden backdrop-blur-2xl"
          >
            {/* Top accent line */}
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-accent-warning/60 to-transparent" />

            <div className="p-10 pt-12">
              {/* Close button */}
              <button
                onClick={onClose}
                aria-label="Закрыть"
                className="absolute top-8 right-8 p-2 rounded-full bg-white/5 hover:bg-white/10 text-text-muted hover:text-text-primary transition-all"
              >
                <X size={20} />
              </button>

              {/* Header */}
              <div className="flex items-center gap-2 mb-8">
                <div className="p-1.5 bg-accent-warning/20 rounded-lg text-accent-warning">
                  <HelpCircle size={16} className="animate-pulse" />
                </div>
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-accent-warning/80">
                  Требуется уточнение
                </span>
              </div>

              {/* Transaction summary */}
              <div className="mb-10">
                <h2 className="text-3xl font-black text-text-primary mb-2 tracking-tight capitalize">
                  {transaction.description}
                </h2>
                <div className="flex items-center gap-4">
                  <span className="text-2xl font-mono font-bold text-accent-info">
                    {formatCurrency(transaction.amount, false)}
                  </span>
                  <div className="h-1 w-1 rounded-full bg-white/20" />
                  <span className="text-xs text-text-muted font-medium italic opacity-70">
                    {transaction.message ?? "ИИ не уверен в категории этой операции"}
                  </span>
                </div>
              </div>

              {/* Suggestions */}
              <div className="space-y-3">
                <p className="text-[10px] font-black uppercase tracking-widest text-text-muted opacity-50 mb-4">
                  Выберите подходящую категорию или фонд:
                </p>

                {suggestions.map((s, idx) => (
                  <button
                    key={`${s.id}-${idx}`}
                    onClick={() => onResolve(transaction.id, s)}
                    className="group relative w-full flex items-center justify-between p-5 bg-white/5 hover:bg-white/10 border border-white/5 hover:border-accent-info/20 rounded-2xl transition-all text-left overflow-hidden"
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-accent-info/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

                    <div className="flex items-center gap-4 z-10">
                      <div className="p-3 bg-background/50 rounded-xl text-accent-info group-hover:scale-110 transition-transform shadow-lg">
                        {s.type === "fund" ? <PiggyBank size={20} /> : s.type === "goal" ? <Trophy size={20} /> : <Tag size={20} />}
                      </div>
                      <div>
                        <p className="text-sm font-black text-text-primary tracking-tight group-hover:text-accent-info transition-colors">
                          {s.name}
                        </p>
                        <p className="text-[9px] font-bold uppercase tracking-widest text-text-muted opacity-60">
                          {s.type === "fund" ? "Списание из фонда" : s.type === "goal" ? "Стратегическая цель" : "Обычный расход"}
                        </p>
                      </div>
                    </div>

                    <div className="p-2 bg-white/5 rounded-lg text-text-muted group-hover:text-accent-info group-hover:translate-x-1 transition-all z-10">
                      <ChevronRight size={18} />
                    </div>
                  </button>
                ))}

                {/* General Expense (Snickers) */}
                <button
                  onClick={() =>
                    onResolve(transaction.id, { id: "null", name: "Свободные деньги", type: "category" })
                  }
                  className="group relative w-full flex items-center justify-between p-5 bg-accent-info/5 hover:bg-accent-info/10 border border-accent-info/20 hover:border-accent-info/40 rounded-2xl transition-all text-left overflow-hidden"
                >
                  <div className="flex items-center gap-4 z-10">
                    <div className="p-3 bg-accent-info/20 rounded-xl text-accent-info group-hover:scale-110 transition-transform">
                      <Zap size={20} />
                    </div>
                    <div>
                      <p className="text-sm font-black text-accent-info tracking-tight">
                        💸 Свободные деньги
                      </p>
                      <p className="text-[9px] font-bold uppercase tracking-widest text-accent-info/60">
                        Обычный расход (без категории)
                      </p>
                    </div>
                  </div>
                  <div className="p-2 bg-accent-info/10 rounded-lg text-accent-info group-hover:translate-x-1 transition-all z-10">
                    <ChevronRight size={18} />
                  </div>
                </button>
              </div>

              {/* Footer */}
              <div className="mt-10 pt-8 border-t border-white/5 flex items-center justify-between text-text-muted">
                <div className="flex items-center gap-2">
                  <ShieldCheck size={14} className="text-accent-success" />
                  <span className="text-[10px] font-bold uppercase tracking-widest opacity-60">
                    Атомарная операция
                  </span>
                </div>
                <div className="flex items-center gap-1.5 bg-white/5 px-3 py-1 rounded-full">
                  <kbd className="text-[9px] font-mono font-bold">ESC</kbd>
                  <span className="text-[9px] font-bold uppercase tracking-tight">для отмены</span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default ClarificationModal;
