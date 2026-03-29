"use client";

import React, { useEffect, useState } from "react";

export default function MainContentWrapper({ children }: { children: React.ReactNode }) {
  const [isCollapsed, setIsCollapsed] = useState(false);

  useEffect(() => {
    // Синхронизируем отступ с состоянием сайдбара из localStorage
    const checkState = () => {
      const savedState = localStorage.getItem("sidebar-collapsed");
      if (savedState !== null) {
        setIsCollapsed(savedState === "true");
      }
    };

    checkState();
    
    // Слушаем изменения в localStorage (если открыто несколько вкладок)
    window.addEventListener('storage', checkState);
    
    // Специальное событие для мгновенного обновления в рамках одной вкладки
    const interval = setInterval(checkState, 100); 

    return () => {
      window.removeEventListener('storage', checkState);
      clearInterval(interval);
    };
  }, []);

  return (
    <main className={`flex-1 transition-all duration-300 min-h-screen p-8 ${
      isCollapsed ? "ml-20" : "ml-64"
    }`}>
      {children}
    </main>
  );
}
