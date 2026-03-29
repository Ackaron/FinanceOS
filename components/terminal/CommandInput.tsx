"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  Terminal,
  ChevronRight,
  HelpCircle,
  PiggyBank,
  ArrowRightLeft,
  Target,
  Receipt,
  CreditCard,
} from "lucide-react";
import { processTerminalCommand, resolvePendingTransaction } from "@/lib/actions/transactions";
import { useRouter } from "next/navigation";
import ClarificationModal from "./ClarificationModal";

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

type FeedbackState = {
  type: "success" | "error" | "clarify";
  message: string;
  action?: string;
} | null;

// ─────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────

const CommandInput = () => {
  const [input, setInput] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackState>(null);
  const [pendingTx, setPendingTx] = useState<PendingTx | null>(null);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);

  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Auto-clear feedback after 5s — but NOT for clarify mode
  const scheduleFeedbackClear = useCallback((type: string) => {
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    if (type !== "clarify") {
      feedbackTimerRef.current = setTimeout(() => setFeedback(null), 5000);
    }
  }, []);

  // ESC key: cancel dialog, leave transaction in inbox
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && pendingTx) {
        setPendingTx(null);
        setSuggestions([]);
        setFeedback({ type: "success", message: "Уточнение отменено. Транзакция в Инбоксе." });
        scheduleFeedbackClear("success");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pendingTx, scheduleFeedbackClear]);

  // Auto-focus input when not processing
  useEffect(() => {
    if (!isProcessing && !pendingTx) inputRef.current?.focus();
  }, [isProcessing, pendingTx]);

  // Cleanup timer on unmount
  useEffect(() => () => {
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
  }, []);

  // ── Icons ─────────────────────────────────────────────────

  const getActionIcon = (type: string, action?: string) => {
    if (type === "clarify") return <HelpCircle size={12} className="text-accent-warning animate-pulse" />;
    switch (action) {
      case "FUND_SPEND":    return <PiggyBank size={12} className="text-accent-info" />;
      case "FUND_TRANSFER": return <ArrowRightLeft size={12} className="text-accent-success" />;
      case "FUND_TO_GOAL":  return <Target size={12} className="text-accent-success" />;
      case "PAY_ESSENTIAL": return <Receipt size={12} className="text-accent-success" />;
      default:              return <CreditCard size={12} className="text-accent-info" />;
    }
  };

  // ── Handlers ──────────────────────────────────────────────

  const handleResolve = async (txId: string, suggestion: Suggestion) => {
    setIsProcessing(true);
    try {
      const res = await resolvePendingTransaction(
        txId,
        suggestion.type === "category" ? suggestion.id : null,
        suggestion.type === "fund"     ? suggestion.id : null,
        suggestion.type === "goal"     ? suggestion.id : null
      );

      if (res.success) {
        setPendingTx(null);
        setSuggestions([]);
        setInput("");
        setFeedback({ type: "success", message: res.message });
        scheduleFeedbackClear("success");
        router.refresh();
      } else {
        setFeedback({ type: "error", message: res.error });
        scheduleFeedbackClear("error");
      }
    } catch {
      setFeedback({ type: "error", message: "Ошибка соединения с сервером." });
      scheduleFeedbackClear("error");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isProcessing) return;

    setIsProcessing(true);
    setFeedback(null);

    try {
      const res = await processTerminalCommand(input);

      if (!res.success) {
        setFeedback({ type: "error", message: res.error });
        scheduleFeedbackClear("error");
        return;
      }

      setInput("");

      if (res.action === "ASK_CLARIFICATION") {
        setPendingTx({
          id: res.transactionId,
          description: input,
          amount: res.amount,
          message: res.message,
        });
        setSuggestions(res.suggestions);
        setFeedback({ type: "clarify", message: res.message });
        // No schedule — clarify stays until resolved
      } else {
        const txRes = res as unknown as { transaction: { type: string } };
        setFeedback({
          type: "success",
          message: "Транзакция выполнена",
          action: txRes.transaction?.type,
        });
        scheduleFeedbackClear("success");
        router.refresh();
      }
    } catch {
      setFeedback({ type: "error", message: "Ошибка системы. Попробуйте ещё раз." });
      scheduleFeedbackClear("error");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleModalClose = useCallback(() => {
    setPendingTx(null);
    setSuggestions([]);
    setFeedback({ type: "success", message: "Уточнение отменено. Транзакция в Инбоксе." });
    scheduleFeedbackClear("success");
  }, [scheduleFeedbackClear]);

  // ── Render ────────────────────────────────────────────────

  return (
    <>
      <div className="relative group">
        <form
          onSubmit={handleSubmit}
          className={`
            relative flex items-center gap-4 px-6 py-4 rounded-2xl border transition-all duration-300
            ${pendingTx
              ? "bg-accent-warning/5 border-accent-warning/20 shadow-[0_0_20px_rgba(234,179,8,0.1)]"
              : "bg-white/5 border-white/5 group-hover:bg-white/10 group-hover:border-white/10"
            }
          `}
        >
          <div
            className={`p-2 rounded-lg transition-colors ${
              pendingTx ? "bg-accent-warning/20 text-accent-warning" : "bg-white/5 text-text-muted"
            }`}
          >
            <Terminal size={18} />
          </div>

          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isProcessing}
            autoFocus
            placeholder={
              pendingTx
                ? "Выберите вариант в окне уточнения..."
                : "Введите команду (например: медиатор 200)"
            }
            className="flex-1 bg-transparent border-none outline-none text-sm font-mono text-text-primary placeholder:text-text-muted/50"
          />

          <div className="flex items-center gap-3">
            {isProcessing ? (
              <div className="w-8 h-8 flex items-center justify-center">
                <div className="w-4 h-4 border-2 border-accent-info border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                className="p-2 hover:bg-white/10 rounded-lg text-text-muted hover:text-text-primary transition-all disabled:opacity-0"
              >
                <ChevronRight size={18} />
              </button>
            )}
          </div>
        </form>

        {/* Feedback Banner */}
        {feedback && (
          <div
            className={`
              absolute -top-12 left-0 right-0 flex items-center gap-2 px-4 py-2 rounded-xl 
              text-[10px] font-black uppercase tracking-widest border 
              animate-in slide-in-from-bottom-2 duration-300
              ${feedback.type === "success"
                ? "bg-accent-success/10 border-accent-success/20 text-accent-success"
                : feedback.type === "clarify"
                ? "bg-accent-warning/10 border-accent-warning/20 text-accent-warning animate-pulse"
                : "bg-accent-danger/10 border-accent-danger/20 text-accent-danger"
              }
            `}
          >
            {getActionIcon(feedback.type, feedback.action)}
            <span className="truncate">{feedback.message}</span>
          </div>
        )}
      </div>

      <ClarificationModal
        isOpen={!!pendingTx}
        transaction={pendingTx}
        suggestions={suggestions}
        onResolve={handleResolve}
        onClose={handleModalClose}
      />
    </>
  );
};

export default CommandInput;
