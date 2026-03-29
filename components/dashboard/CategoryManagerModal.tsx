"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Plus, Trash2, X, Tag, Palette, Search, Check, Edit2, ChevronDown, ChevronRight, Settings } from "lucide-react";
import { 
  createCategory, 
  updateCategory, 
  deleteCategory, 
  getCategories 
} from "@/lib/actions/categories";

interface Category {
  id: string;
  name: string;
  colorHex: string;
  parentId?: string | null;
  keywords?: string | null;
  _count?: {
    transactions: number;
  };
}

interface CategoryManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const NEON_PALETTE = [
  { name: "Rose", hex: "#e11d48" },
  { name: "Fuchsia", hex: "#c026d3" },
  { name: "Violet", hex: "#7c3aed" },
  { name: "Indigo", hex: "#4f46e5" },
  { name: "Blue", hex: "#2563eb" },
  { name: "Cyan", hex: "#0891b2" },
  { name: "Emerald", hex: "#059669" },
  { name: "Green", hex: "#16a34a" },
  { name: "Amber", hex: "#d97706" },
  { name: "Orange", hex: "#ea580c" },
];

const CategoryManagerModal = ({ isOpen, onClose }: CategoryManagerModalProps) => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [showAdvancedColor, setShowAdvancedColor] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    colorHex: NEON_PALETTE[4].hex, // Default to Blue
    keywords: "",
    parentId: "" as string | null,
  });

  const fetchCategories = async () => {
    const data = await getCategories();
    setCategories(data as any);
  };

  useEffect(() => {
    if (isOpen) {
      fetchCategories();
    }
  }, [isOpen]);

  const resetForm = () => {
    setFormData({ 
      name: "", 
      colorHex: NEON_PALETTE[4].hex, 
      keywords: "", 
      parentId: "" 
    });
    setEditingCategory(null);
    setShowAdvancedColor(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      if (editingCategory) {
        await updateCategory(editingCategory.id, {
          name: formData.name,
          colorHex: formData.colorHex,
          keywords: formData.keywords,
          parentId: formData.parentId || null,
        });
      } else {
        await createCategory({
          name: formData.name,
          colorHex: formData.colorHex,
          keywords: formData.keywords,
          parentId: formData.parentId || undefined,
        });
      }
      
      await fetchCategories();
      resetForm();
    } catch (error: any) {
      alert(error.message || "Ошибка при сохранении");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (cat: Category) => {
    setEditingCategory(cat);
    setFormData({
      name: cat.name,
      colorHex: cat.colorHex,
      keywords: cat.keywords || "",
      parentId: cat.parentId || "",
    });
    // Если цвет не из палитры — открываем продвинутые настройки
    const isPredefined = NEON_PALETTE.some(p => p.hex.toLowerCase() === cat.colorHex.toLowerCase());
    if (!isPredefined) setShowAdvancedColor(true);
  };

  const handleDelete = async (id: string, name: string) => {
    if (confirm(`Удалить категорию "${name}"?`)) {
      const result = await deleteCategory(id);
      if (result.success) {
        fetchCategories();
      } else {
        alert(result.error);
      }
    }
  };

  // Дерево категорий (1 уровень вложенности)
  const categoryTree = useMemo(() => {
    const roots = categories.filter(c => !c.parentId);
    return roots.map(root => ({
      ...root,
      children: categories.filter(c => c.parentId === root.id)
    }));
  }, [categories]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-background/95 backdrop-blur-xl animate-in fade-in duration-300">
      <div className="bg-card w-full max-w-5xl border border-white/5 rounded-[3rem] shadow-2xl flex flex-col max-h-[85vh] overflow-hidden">
        {/* Header */}
        <div className="p-10 border-b border-white/5 flex justify-between items-center bg-white/[0.02]">
          <div>
            <h2 className="text-3xl font-black uppercase tracking-tighter text-text-primary flex items-center gap-4">
              <span className="p-3 bg-accent-info/10 rounded-2xl text-accent-info">
                <Settings size={28} />
              </span>
              Архитектура Категорий
            </h2>
            <p className="text-[12px] text-text-muted uppercase font-bold tracking-[0.2em] mt-2 ml-1 hidden md:block">
              Контроль иерархии, визуальных триггеров и цветового кодирования системы
            </p>
          </div>
          <button onClick={onClose} className="p-4 bg-background hover:bg-white/5 rounded-2xl text-text-muted hover:text-text-primary transition-all active:scale-95">
            <X size={32} />
          </button>
        </div>

        <div className="flex-1 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          {/* List Area (6 columns) */}
          <div className="lg:col-span-7 p-10 flex flex-col gap-6 overflow-y-auto custom-scrollbar border-r border-white/5 bg-background/20">
            <h3 className="text-xs uppercase font-black tracking-widest text-text-muted flex items-center gap-3 mb-4">
              <Tag size={16} className="text-accent-info" /> СТРУКТУРА ДАННЫХ ({categories.length})
            </h3>
            
            <div className="space-y-3">
              {categoryTree.map((root) => (
                <div key={root.id} className="space-y-2">
                  {/* Root Category Card */}
                  <div 
                    className={`group flex items-center justify-between p-4 bg-card/60 rounded-2xl border border-white/5 hover:border-white/10 transition-all ${editingCategory?.id === root.id ? "border-accent-info ring-1 ring-accent-info/20" : ""}`}
                  >
                    <div className="flex items-center gap-4">
                      <div 
                        className="w-4 h-4 rounded-full shadow-[0_0_15px_rgba(0,0,0,0.5)] border border-white/10" 
                        style={{ backgroundColor: root.colorHex }}
                      />
                      <div>
                        <h4 className="text-sm font-black text-text-primary uppercase tracking-wider">{root.name}</h4>
                        {root._count && root._count.transactions > 0 && (
                          <span className="text-[9px] font-mono text-text-muted/40 uppercase tracking-tighter italic">
                             Транзакций: {root._count.transactions}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 opacity-40 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => handleEdit(root)} className="p-2.5 bg-background/50 text-text-muted hover:text-accent-info hover:bg-white/10 rounded-xl transition-all">
                        <Edit2 size={16} />
                      </button>
                      <button onClick={() => handleDelete(root.id, root.name)} className="p-2.5 bg-background/50 text-text-muted hover:text-danger hover:bg-danger/10 rounded-xl transition-all">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>

                  {/* Children Rendering */}
                  <div className="ml-8 space-y-2 relative">
                    {root.children.length > 0 && (
                       <div className="absolute -left-4 top-0 bottom-4 w-px bg-white/10" />
                    )}
                    {root.children.map((child) => (
                      <div 
                        key={child.id} 
                        className={`group flex items-center justify-between p-3 bg-background/30 rounded-xl border border-white/5 hover:border-white/10 transition-all relative ${editingCategory?.id === child.id ? "border-accent-info bg-accent-info/5" : ""}`}
                      >
                        <div className="absolute -left-4 top-1/2 -translate-y-1/2 w-4 h-[1px] bg-white/10" />
                        <div className="flex items-center gap-3">
                          <span className="text-text-muted/20 font-mono text-lg">└─</span>
                          <div 
                            className="w-3 h-3 rounded-full mr-1 opacity-80" 
                            style={{ backgroundColor: child.colorHex }}
                          />
                          <div>
                            <h5 className="text-[11px] font-bold text-text-primary uppercase tracking-tight">{child.name}</h5>
                            {child.keywords && (
                              <p className="text-[8px] text-text-muted/40 font-mono font-medium truncate max-w-[200px] mt-0.5 uppercase italic">
                                {child.keywords}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => handleEdit(child)} className="p-2 text-text-muted hover:text-accent-info transition-colors">
                            <Edit2 size={14} />
                          </button>
                          <button onClick={() => handleDelete(child.id, child.name)} className="p-2 text-text-muted hover:text-danger transition-colors">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              {categories.length === 0 && (
                <div className="py-20 text-center border-2 border-dashed border-white/5 rounded-[2.5rem] opacity-20">
                  <Tag size={40} className="mx-auto mb-4" />
                  <p className="text-xs uppercase font-black tracking-[0.3em]">Категории не найдены</p>
                </div>
              )}
            </div>
          </div>

          {/* Form Area (5 columns) */}
          <div className="lg:col-span-5 p-10 bg-white/[0.01] flex flex-col gap-8 overflow-y-auto custom-scrollbar">
            <div>
              <h3 className="text-xs uppercase font-black tracking-wider text-text-primary flex items-center gap-3">
                <span className="p-1.5 bg-accent-info rounded-lg text-background">
                  {editingCategory ? <Palette size={14} /> : <Plus size={14} />}
                </span>
                {editingCategory ? "Правка Конфигурации" : "Создание Узла"}
              </h3>
              <p className="text-[10px] text-text-muted uppercase font-bold tracking-widest mt-2 ml-10">
                {editingCategory ? `ID: ${editingCategory.id.slice(0, 8)}...` : "Новый объект в дереве данных"}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-8">
              {/* Name */}
              <div className="space-y-3">
                <label className="text-[10px] uppercase font-black tracking-widest text-text-muted ml-1 italic underline decoration-accent-info/30 underline-offset-4">Название Категории</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Бизнес, Еда, Подписки..."
                  className="w-full bg-background/50 border border-white/10 rounded-2xl py-5 px-6 text-sm font-bold focus:outline-none focus:border-accent-info focus:ring-1 focus:ring-accent-info/20 transition-all placeholder:opacity-20"
                  required
                />
              </div>

              {/* Parent */}
              <div className="space-y-3">
                <label className="text-[10px] uppercase font-black tracking-widest text-text-muted ml-1 italic underline decoration-accent-info/30 underline-offset-4">Привязка к Родителю</label>
                <div className="relative">
                  <select
                    value={formData.parentId || ""}
                    onChange={(e) => setFormData({ ...formData, parentId: e.target.value })}
                    className="w-full bg-background/50 border border-white/10 rounded-2xl py-5 px-6 text-[11px] font-black uppercase tracking-widest focus:outline-none focus:border-accent-info transition-all appearance-none cursor-pointer"
                  >
                    <option value="" className="bg-card">[ КОРНЕВАЯ КАТЕГОРИЯ ]</option>
                    {categories
                      .filter(c => !c.parentId && c.id !== editingCategory?.id)
                      .map(c => (
                        <option key={c.id} value={c.id} className="bg-card">└─ {c.name.toUpperCase()}</option>
                      ))
                    }
                  </select>
                  <div className="absolute right-6 top-1/2 -translate-y-1/2 pointer-events-none text-text-muted/40">
                     <ChevronDown size={14} />
                  </div>
                </div>
              </div>

              {/* Color Palette */}
              <div className="space-y-4">
                <label className="text-[10px] uppercase font-black tracking-widest text-text-muted ml-1 italic underline decoration-accent-info/30 underline-offset-4">Цветовая Маркировка</label>
                <div className="grid grid-cols-5 gap-3">
                  {NEON_PALETTE.map((color) => (
                    <button
                      key={color.hex}
                      type="button"
                      onClick={() => {
                        setFormData({ ...formData, colorHex: color.hex });
                        setShowAdvancedColor(false);
                      }}
                      className={`h-10 rounded-xl transition-all relative flex items-center justify-center border-2 ${
                        formData.colorHex.toLowerCase() === color.hex.toLowerCase() 
                          ? "border-white scale-110 shadow-[0_0_15px_rgba(255,255,255,0.2)]" 
                          : "border-transparent hover:scale-105"
                      }`}
                      style={{ backgroundColor: color.hex }}
                      title={color.name}
                    >
                      {formData.colorHex.toLowerCase() === color.hex.toLowerCase() && (
                        <Check size={14} className="text-white drop-shadow-md" />
                      )}
                    </button>
                  ))}
                </div>

                {/* Custom Color Toggle */}
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAdvancedColor(!showAdvancedColor)}
                    className="text-[9px] uppercase font-bold tracking-[0.2em] text-text-muted/60 hover:text-accent-info flex items-center gap-2 transition-colors ml-1"
                  >
                    {showAdvancedColor ? "← Стандартная палитра" : "+ Свой HEX цвет"}
                  </button>

                  {showAdvancedColor && (
                     <div className="mt-4 flex gap-4 animate-in fade-in slide-in-from-top-2 duration-300">
                        <input
                          type="color"
                          value={formData.colorHex}
                          onChange={(e) => setFormData({ ...formData, colorHex: e.target.value })}
                          className="w-14 h-14 bg-background border border-white/10 rounded-xl p-1 cursor-pointer shrink-0"
                        />
                        <input
                          type="text"
                          value={formData.colorHex}
                          onChange={(e) => setFormData({ ...formData, colorHex: e.target.value.toUpperCase() })}
                          className="flex-1 bg-background border border-white/10 rounded-xl py-4 px-5 text-xs font-mono font-bold focus:outline-none focus:border-accent-info transition-all uppercase"
                          placeholder="#000000"
                        />
                     </div>
                  )}
                </div>
              </div>

              {/* Keywords */}
              <div className="space-y-3">
                <label className="text-[10px] uppercase font-black tracking-widest text-text-muted ml-1 flex items-center justify-between italic underline decoration-accent-info/30 underline-offset-4">
                  <span>Масштабируемые Триггеры (NLP)</span>
                  <Search size={12} className="text-accent-info" />
                </label>
                <textarea
                  value={formData.keywords}
                  onChange={(e) => setFormData({ ...formData, keywords: e.target.value })}
                  placeholder="через запятую: бар, пиво, guinness, bootlegger..."
                  className="w-full bg-background border border-white/10 rounded-2xl py-5 px-6 text-xs font-bold focus:outline-none focus:border-accent-info transition-all min-h-[120px] resize-none placeholder:opacity-20 placeholder:italic"
                />
                <p className="text-[9px] text-text-muted uppercase leading-relaxed font-bold opacity-40 px-2 italic">
                  * Любое совпадение в терминале (Hard Rule) принудительно свяжет трату с этим узлом.
                </p>
              </div>

              {/* Actions */}
              <div className="flex gap-4 pt-4">
                {editingCategory && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="flex-1 bg-white/[0.03] hover:bg-white/5 border border-white/5 text-text-muted font-black py-5 rounded-2xl transition-all uppercase tracking-widest text-[10px] active:scale-95"
                  >
                    Сброс
                  </button>
                )}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-[2] bg-text-primary text-background font-black py-5 rounded-2xl transition-all active:scale-[0.98] uppercase tracking-widest text-xs disabled:opacity-50 shadow-[0_10px_30px_rgba(255,255,255,0.1)]"
                >
                  {isSubmitting ? "СИНХРОНИЗАЦИЯ..." : editingCategory ? "ОБНОВИТЬ УЗЕЛ" : "СОЗДАТЬ УЗЕЛ"}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CategoryManagerModal;
