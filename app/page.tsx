import React from "react";
import { getAccounts } from "@/lib/actions/accounts";
import { getGoals } from "@/lib/actions/goals";
import { getEssentials } from "@/lib/actions/essentials";
import { getFunds } from "@/lib/actions/funds";
import { Wallet, Target } from "lucide-react";
import SetupWizardForm from "@/components/SetupWizardForm";
import LiquidityCard from "@/components/dashboard/LiquidityCard";
import CommandInput from "@/components/terminal/CommandInput";
import GoalsGrid from "@/components/dashboard/GoalsGrid";
import GoalManager from "@/components/goals/GoalManager";
import AccountCard from "@/components/dashboard/AccountCard";
import IncomeAction from "@/components/dashboard/IncomeAction";
import EssentialsWidget from "@/components/dashboard/EssentialsWidget";
import { getEssentialStatus as getStatus } from "@/lib/utils/essentials";
import SinkingFundsWidget from "@/components/dashboard/SinkingFundsWidget";
import { getSettings } from "@/lib/actions/settings";
import { getRecentTransactions } from "@/lib/actions/transactions";
import TransactionLedger from "@/components/dashboard/TransactionLedger";
import { getDebts } from "@/lib/actions/debts";
import AccountsWidget from "@/components/dashboard/AccountsWidget";
import CreditRadarWidget from "@/components/dashboard/CreditRadarWidget";
import ExpiredGraceModal from "@/components/dashboard/ExpiredGraceModal";
import AnalyticsWidget from "@/components/dashboard/AnalyticsWidget";
import { getCategories } from "@/lib/actions/categories";
import { getMonthlyTopExpenses } from "@/lib/actions/transactions";
import TopExpensesWidget from "@/components/dashboard/TopExpensesWidget";
import TransactionInbox from "@/components/dashboard/TransactionInbox";

export default async function Dashboard() {
  const accounts = await getAccounts();
  const goals = await getGoals();
  const essentials = await getEssentials();
  const funds = await getFunds();
  const settings = await getSettings();
  const transactions = await getRecentTransactions(50); // Увеличиваем лимит для аналитики
  const debts = await getDebts();
  const categories = await getCategories();
  const topExpenses = await getMonthlyTopExpenses(5);
  const allTransactions = await getRecentTransactions(100); 

  if (accounts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[85vh] animate-in fade-in duration-700">
        <div className="max-w-md w-full bg-card border border-accent-info/20 p-8 rounded-2xl shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-accent-info/50 animate-pulse" />
          
          <div className="flex flex-col items-center mb-8">
            <div className="p-4 bg-background rounded-full mb-4 border border-accent-info/30">
              <Wallet size={40} className="text-accent-info" />
            </div>
            <h1 className="text-2xl font-black uppercase tracking-widest text-text-primary text-center">
              СИСТЕМА НЕ ИНИЦИАЛИЗИРОВАНА
            </h1>
            <p className="text-text-muted text-xs uppercase tracking-tighter mt-2">
              ОБНАРУЖЕНО ПУСТОЕ СОСТОЯНИЕ / ТРЕБУЕТСЯ ДЕПОЗИТАРИЙ
            </p>
          </div>

          <SetupWizardForm />
        </div>
      </div>
    );
  }

  const totalBalance = accounts.reduce((sum, acc) => sum + acc.balance, 0);
  const goalReserves = goals.reduce((sum, goal) => sum + goal.currentAmount, 0);
  
  // Расчет обязательств: вычитаем только те, что НЕ оплачены (PENDING или DUE)
  const unpaidEssentials = (essentials as any[]).filter(p => getStatus(p) !== "PAID");
  const essentialTotal = unpaidEssentials.reduce((sum, p) => sum + p.amount, 0);
  const sinkingFundsTotal = funds.reduce((sum, f) => sum + f.balance, 0);

  return (
    <div className="flex flex-col gap-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <ExpiredGraceModal debts={debts} isStealth={settings.stealthMode} />
      {/* Header & Terminal Input */}
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-4xl font-black uppercase tracking-tighter text-text-primary neon-text-info">
            ТЕРМИНАЛ / УПРАВЛЕНИЕ
          </h1>
          <p className="text-text-muted font-mono text-xs uppercase tracking-widest mt-1">
            Status: System Operational
          </p>
        </div>
        
        <div className="max-w-2xl">
          <CommandInput />
        </div>

        <TransactionInbox />
      </div>

      {/* Cockpit Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-5">
          <LiquidityCard 
            totalBalance={totalBalance}
            goalReserves={goalReserves}
            essentialTotal={essentialTotal}
            sinkingFundsTotal={sinkingFundsTotal}
            isStealth={settings.stealthMode}
          />
        </div>
        
        <div className="lg:col-span-4">
          <CreditRadarWidget debts={debts} isStealth={settings.stealthMode} />
        </div>

        <div className="lg:col-span-3">
          <AccountsWidget accounts={accounts} isStealth={settings.stealthMode} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-8 flex flex-col gap-8">
          <div className="flex justify-between items-center bg-card/10 p-6 rounded-[2rem] border border-white/5">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-accent-success/10 rounded-lg text-accent-success">
                <Target size={20} />
              </div>
              <h2 className="text-xl font-bold uppercase tracking-tight">Стратегические Цели</h2>
            </div>
            <div className="flex items-center gap-4">
              <IncomeAction 
                accounts={accounts} 
                essentials={essentials} 
                advanceDate={settings.advanceDate} 
                salaryDate={settings.salaryDate} 
              />
              <GoalManager currentTotalWeight={goals.reduce((sum, g) => sum + g.weightPercentage, 0)} />
            </div>
          </div>
          
          {goals.length === 0 ? (
            <div className="p-12 bg-card/20 border border-dashed border-white/5 rounded-[2rem] flex flex-col items-center justify-center text-center">
              <Target size={32} className="text-text-muted/20 mb-4" />
              <p className="text-text-muted uppercase tracking-[0.3em] text-[10px] font-bold mb-2">Цели отсутствуют</p>
              <p className="text-text-muted/50 text-[10px] max-w-xs">
                Добавьте вашу первую финансовую цель, чтобы система начала распределять ликвидность.
              </p>
            </div>
          ) : (
            <GoalsGrid goals={goals} isStealth={settings.stealthMode} />
          )}
        </div>

        <div className="lg:col-span-4 space-y-8">
          <EssentialsWidget payments={essentials} accounts={accounts} isStealth={settings.stealthMode} />
          <SinkingFundsWidget funds={funds} isStealth={settings.stealthMode} />
        </div>
      </div>

      {/* Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-8">
          <AnalyticsWidget 
            transactions={allTransactions as any} 
            categories={categories} 
            isStealth={settings.stealthMode} 
          />
        </div>
        <div className="lg:col-span-4">
          <TopExpensesWidget 
            transactions={topExpenses as any} 
            isStealth={settings.stealthMode} 
          />
        </div>
      </div>
    </div>
  );
}
