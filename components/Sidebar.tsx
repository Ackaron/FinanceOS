"use client";

import React, { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Target,
  ArrowLeftRight,
  Settings,
  CreditCard,
  PieChart,
  Terminal,
  LogOut,
  RotateCcw,
  Settings2,
  ChevronLeft,
  ChevronRight,
  History
} from "lucide-react";
import CategoryManagerModal from "@/components/dashboard/CategoryManagerModal";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { resetSystemData } from "@/lib/actions/system";

const Sidebar = () => {
  const pathname = usePathname();
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    const savedState = localStorage.getItem("sidebar-collapsed");
    if (savedState !== null) {
      setIsCollapsed(savedState === "true");
    }
    setIsMounted(true);
  }, []);

  const toggleCollapse = () => {
    const newState = !isCollapsed;
    setIsCollapsed(newState);
    localStorage.setItem("sidebar-collapsed", String(newState));
  };

  const handleReset = async () => {
    if (window.confirm("ВНИМАНИЕ: Это удалит все транзакции и обнулит балансы. Продолжить?")) {
      const result = await resetSystemData();
      if (result.success) {
        alert("Система успешно сброшена");
      } else {
        alert(`Ошибка: ${result.error}`);
      }
    }
  };

  const menuItems = [
    { icon: LayoutDashboard, label: "Дашборд", href: "/" },
    { icon: History, label: "Транзакции", href: "/transactions" },
    { icon: Target, label: "Цели", href: "/goals" },
    { icon: CreditCard, label: "Счета", href: "/accounts" },
    { icon: Settings, label: "Настройки", href: "/settings" },
  ];

  if (!isMounted) return null;

  return (
    <aside className={`fixed left-0 top-0 h-screen bg-card border-r border-background flex flex-col items-center py-8 z-50 transition-all duration-300 ease-in-out ${
      isCollapsed ? "w-20" : "w-64 px-4"
    }`}>
      {/* Collapse Toggle Button */}
      <button 
        onClick={toggleCollapse}
        className="absolute -right-3 top-10 w-6 h-6 bg-accent-info rounded-full flex items-center justify-center text-background border-2 border-background hover:scale-110 transition-transform active:scale-95 z-[60]"
      >
        {isCollapsed ? <ChevronRight size={14} strokeWidth={3} /> : <ChevronLeft size={14} strokeWidth={3} />}
      </button>

      {/* Logo Area */}
      <div className={`flex items-center gap-3 text-accent-info mb-12 transition-all duration-300 ${isCollapsed ? "justify-center" : "w-full px-4"}`}>
        <Terminal size={32} strokeWidth={2.5} className="shrink-0" />
        {!isCollapsed && (
          <div className="flex flex-col">
            <span className="text-xl font-black uppercase tracking-tighter leading-none text-text-primary">FINANCE</span>
            <span className="text-[10px] font-bold text-accent-info/70 uppercase tracking-[0.3em] mt-0.5">OS / v1.9</span>
          </div>
        )}
      </div>
      
      {/* Navigation */}
      <nav className="flex flex-col gap-2 flex-1 w-full">
        {menuItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-4 p-4 rounded-2xl transition-all duration-200 group relative
                ${isActive ? "text-accent-info bg-background/80 shadow-[inset_0_0_10px_rgba(59,130,246,0.1)]" : "text-text-muted hover:text-text-primary hover:bg-white/5"}
                ${isCollapsed ? "justify-center" : "px-6"}
              `}
            >
              <item.icon size={22} strokeWidth={isActive ? 2.5 : 1.5} className="shrink-0" />
              {!isCollapsed && (
                <span className={`text-[11px] font-black uppercase tracking-widest transition-all ${isActive ? "text-text-primary" : "text-text-muted"}`}>
                  {item.label}
                </span>
              )}
              
              {/* Tooltip for collapsed mode */}
              {isCollapsed && (
                <div className={`absolute left-24 bg-card border border-white/10 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-all duration-200 shadow-2xl z-[70] translate-x-[-10px] group-hover:translate-x-0`}>
                  {item.label}
                </div>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer Controls */}
      <div className="flex flex-col gap-2 mt-auto pt-6 border-t border-white/5 w-full">
        <button
          onClick={() => setIsCategoryModalOpen(true)}
          className={`flex items-center gap-4 py-4 rounded-2xl text-text-muted hover:text-accent-info hover:bg-white/5 transition-all group w-full ${isCollapsed ? "justify-center" : "px-6"}`}
        >
          <Settings2 size={20} className="shrink-0 group-hover:rotate-90 transition-transform duration-500" />
          {!isCollapsed && <span className="text-[10px] font-black uppercase tracking-widest">Категории</span>}
          {isCollapsed && (
             <div className="absolute left-24 bg-card border border-white/10 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-all duration-200 shadow-2xl z-[70]">
              Менеджер категорий
             </div>
          )}
        </button>

        <button
          onClick={handleReset}
          className={`flex items-center gap-4 py-4 rounded-2xl text-text-muted/40 hover:text-danger hover:bg-danger/5 transition-all group w-full ${isCollapsed ? "justify-center" : "px-6"}`}
        >
          <RotateCcw size={20} className="shrink-0 group-hover:rotate-[-180deg] transition-transform duration-700" />
          {!isCollapsed && <span className="text-[10px] font-black uppercase tracking-widest opacity-50">Hard Reset</span>}
          {isCollapsed && (
             <div className="absolute left-24 bg-danger border border-danger/20 text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-all duration-200 shadow-2xl z-[70]">
              Сброс системы
             </div>
          )}
        </button>
      </div>

      <CategoryManagerModal 
        isOpen={isCategoryModalOpen} 
        onClose={() => setIsCategoryModalOpen(false)} 
      />
    </aside>
  );
};

export default Sidebar;
