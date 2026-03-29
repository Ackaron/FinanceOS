"use client";

import React, { useState, useEffect } from "react";
import { getSettings, updateSettings, toggleStealthMode } from "@/lib/actions/settings";
import { Settings, Calendar, Shield, Save, CheckCircle2 } from "lucide-react";

export default function SettingsPage() {
  const [settings, setSettings] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showSavedMsg, setShowSavedMsg] = useState(false);

  useEffect(() => {
    async function load() {
      const s = await getSettings();
      setSettings(s);
      setIsLoading(s === null);
    }
    load();
  }, []);

  const handleSaveDates = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    await updateSettings({
      advanceDate: parseInt(settings.advanceDate),
      salaryDate: parseInt(settings.salaryDate),
    });
    setIsSaving(false);
    setShowSavedMsg(true);
    setTimeout(() => setShowSavedMsg(false), 3000);
  };

  const handleToggleStealth = async () => {
    const res = await toggleStealthMode();
    if (res.success) {
      setSettings((prev: any) => ({ ...prev, stealthMode: res.stealthMode }));
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="text-accent-info animate-pulse font-mono uppercase tracking-[0.3em]">Инициализация...</div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col gap-2">
        <h1 className="text-4xl font-black uppercase tracking-tighter text-text-primary neon-text-info">
          СИСТЕМНЫЕ / НАСТРОЙКИ
        </h1>
        <p className="text-text-muted font-mono text-xs uppercase tracking-widest">
          FinanceOS v1.0 / Конфигурация ядра
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Stream Calendar */}
        <div className="bg-card border border-white/5 rounded-3xl p-8 relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-1 h-full bg-accent-info opacity-30" />
          
          <div className="flex items-center gap-4 mb-8">
            <div className="p-3 bg-accent-info/10 rounded-2xl text-accent-info">
              <Calendar size={24} />
            </div>
            <h2 className="text-xl font-bold uppercase tracking-tight">Календарь Потоков</h2>
          </div>

          <form onSubmit={handleSaveDates} className="space-y-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-[10px] uppercase font-bold tracking-widest text-text-muted ml-1 italic">
                  День Аванса (1-31)
                </label>
                <input
                  type="number"
                  min="1"
                  max="31"
                  value={settings.advanceDate}
                  onChange={(e) => setSettings({ ...settings, advanceDate: e.target.value })}
                  className="w-full bg-background border border-white/5 rounded-xl py-4 px-6 text-xl font-mono focus:outline-none focus:border-accent-info transition-all text-accent-info"
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] uppercase font-bold tracking-widest text-text-muted ml-1 italic">
                  День Зарплаты (1-31)
                </label>
                <input
                  type="number"
                  min="1"
                  max="31"
                  value={settings.salaryDate}
                  onChange={(e) => setSettings({ ...settings, salaryDate: e.target.value })}
                  className="w-full bg-background border border-white/5 rounded-xl py-4 px-6 text-xl font-mono focus:outline-none focus:border-accent-info transition-all text-accent-info"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSaving}
              className="w-full bg-accent-info hover:bg-accent-info/90 text-white font-black py-4 rounded-xl transition-all active:scale-[0.98] uppercase tracking-widest text-xs flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(59,130,246,0.3)] shadow-accent-info/20"
            >
              <Save size={16} />
              {isSaving ? "Синхронизация..." : "Сохранить Конфигурацию"}
            </button>

            {showSavedMsg && (
              <div className="flex items-center justify-center gap-2 text-accent-success text-[10px] font-bold uppercase animate-in fade-in slide-in-from-top-2">
                <CheckCircle2 size={12} /> Настройки обновлены
              </div>
            )}
          </form>
        </div>

        {/* Privacy / Stealth Mode */}
        <div className="flex flex-col gap-8">
          <div className="bg-card border border-white/5 rounded-3xl p-8 relative overflow-hidden group flex-1">
            <div className="absolute top-0 left-0 w-1 h-full bg-danger opacity-30" />
            
            <div className="flex items-center gap-4 mb-8">
              <div className="p-3 bg-danger/10 rounded-2xl text-danger">
                <Shield size={24} />
              </div>
              <h2 className="text-xl font-bold uppercase tracking-tight">Конфиденциальность</h2>
            </div>

            <div className="space-y-6">
              <p className="text-xs text-text-muted leading-relaxed uppercase tracking-tight">
                Режим <span className="text-danger font-bold">STEALTH</span> скрывает все числовые балансы и ликвидность на дашборде. Идеально для использования в публичных местах.
              </p>

              <div className="flex items-center justify-between p-4 bg-background/50 rounded-2xl border border-white/5">
                <span className="text-[10px] uppercase font-bold tracking-widest text-text-muted">
                  Состояние: {settings.stealthMode ? "АКТИВЕН" : "ДЕАКТИВИРОВАН"}
                </span>
                <button
                  onClick={handleToggleStealth}
                  className={`relative w-14 h-8 rounded-full transition-all duration-300 ${
                    settings.stealthMode ? "bg-danger" : "bg-background border border-white/10"
                  }`}
                >
                  <div
                    className={`absolute top-1 left-1 w-6 h-6 rounded-full bg-white transition-all duration-300 transform ${
                      settings.stealthMode ? "translate-x-6" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              {settings.stealthMode && (
                <div className="p-4 bg-danger/5 border border-danger/20 rounded-xl">
                  <p className="text-[9px] text-danger uppercase font-bold leading-normal">
                    ВНИМАНИЕ: Все суммы заменены на символы маскировки. Система продолжает учет в штатном режиме.
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="bg-card/30 border border-white/5 rounded-3xl p-8">
            <div className="flex items-center gap-3 text-text-muted">
              <Settings size={16} />
              <span className="text-[10px] uppercase font-bold tracking-[0.2em]">Системный Дамп</span>
            </div>
            <pre className="mt-4 text-[8px] font-mono text-text-muted/40 overflow-auto whitespace-pre-wrap">
              {JSON.stringify(settings, null, 2)}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
