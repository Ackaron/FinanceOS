"use client";

import React, { useState } from "react";
import { ArrowUpCircle } from "lucide-react";
import IncomeModal from "./IncomeModal";
import { Account, EssentialPayment } from "@prisma/client";

interface IncomeActionProps {
  accounts: Account[];
  essentials: EssentialPayment[];
  advanceDate: number;
  salaryDate: number;
}

const IncomeAction = ({ accounts, essentials, advanceDate, salaryDate }: IncomeActionProps) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setIsModalOpen(true)}
        className="flex items-center gap-2 bg-accent-success/10 border border-accent-success/30 hover:bg-accent-success/20 text-accent-success px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-widest transition-all group active:scale-95 shadow-lg shadow-accent-success/5"
      >
        <ArrowUpCircle size={16} className="group-hover:scale-110 transition-transform" />
        Зачислить Доход
      </button>

      {isModalOpen && (
        <IncomeModal 
          accounts={accounts} 
          essentials={essentials}
          advanceDate={advanceDate}
          salaryDate={salaryDate}
          onClose={() => setIsModalOpen(false)} 
        />
      )}
    </>
  );
};

export default IncomeAction;
