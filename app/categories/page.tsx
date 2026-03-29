"use client";

import React, { useState, useEffect } from "react";
import { getCategories, createCategory } from "@/lib/actions/categories";
import { Plus, ChevronRight, Hash, Tag, Layers, Palette } from "lucide-react";

export default function CategoriesPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form state
  const [name, setName] = useState("");
  const [keywords, setKeywords] = useState("");
  const [parentId, setParentId] = useState("");
  const [colorHex, setColorHex] = useState("#3B82F6");

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    setIsLoading(true);
    const data = await getCategories();
    setCategories(data);
    setIsLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    const result = await createCategory({
      name,
      keywords,
      parentId: parentId || undefined,
      colorHex,
    });

    if (result.success) {
      setName("");
      setKeywords("");
      setParentId("");
      setColorHex("#3B82F6");
      fetchCategories();
    } else {
      alert(result.error);
    }
    
    setIsSubmitting(false);
  };

  const renderCategoryTree = (nodes: any[], level = 0) => {
    return nodes.map((node) => (
      <div key={node.id} className="flex flex-col">
        <div 
          className="flex items-center gap-3 p-3 hover:bg-white/5 rounded-lg transition-colors group cursor-default"
          style={{ marginLeft: `${level * 24}px` }}
        >
          <div className="w-1 h-6 rounded-full" style={{ backgroundColor: node.colorHex }} />
          <div className="flex-1">
            <h4 className="text-sm font-bold text-text-primary capitalize">{node.name}</h4>
            {node.keywords && (
              <p className="text-[10px] text-text-muted font-mono truncate max-w-xs">{node.keywords}</p>
            )}
          </div>
          <div className="opacity-0 group-hover:opacity-100 transition-opacity">
            <span className="text-[10px] uppercase font-bold text-text-muted/40 tracking-widest">ID: {node.id.slice(-4)}</span>
          </div>
        </div>
        {node.children && node.children.length > 0 && renderCategoryTree(node.children, level + 1)}
      </div>
    ));
  };

  // Flat list for select dropdown
  const getFlatCategories = (nodes: any[], depth = 0): any[] => {
    let list: any[] = [];
    nodes.forEach(node => {
      list.push({ id: node.id, name: node.name, depth });
      if (node.children) {
        list = [...list, ...getFlatCategories(node.children, depth + 1)];
      }
    });
    return list;
  };

  const flatCategories = getFlatCategories(categories);

  return (
    <div className="max-w-6xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="mb-12">
        <h1 className="text-4xl font-black uppercase tracking-tighter text-text-primary neon-text-info mb-2">
          ЦЕНТР КАТЕГОРИЙ
        </h1>
        <p className="text-text-muted font-mono text-xs uppercase tracking-widest">
          Hierarchy & Logic Mapping for DeepSeek-R1
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* Creation Form */}
        <div className="lg:col-span-1">
          <div className="bg-card border border-background p-8 rounded-3xl sticky top-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-background rounded-lg text-accent-info">
                <Plus size={20} />
              </div>
              <h2 className="text-lg font-bold uppercase tracking-tight">Новая Категория</h2>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] uppercase font-bold tracking-widest text-text-muted ml-1">Название</label>
                <div className="relative">
                  <Tag className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" size={14} />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Напр: Хобби"
                    className="w-full bg-background border border-white/5 rounded-xl py-3 pl-10 pr-4 text-sm focus:outline-none focus:border-accent-info transition-all"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] uppercase font-bold tracking-widest text-text-muted ml-1">Ключевые слова (через запятую)</label>
                <div className="relative">
                  <Hash className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" size={14} />
                  <input
                    type="text"
                    value={keywords}
                    onChange={(e) => setKeywords(e.target.value)}
                    placeholder="гитара, струны, музыка"
                    className="w-full bg-background border border-white/5 rounded-xl py-3 pl-10 pr-4 text-sm focus:outline-none focus:border-accent-info transition-all"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] uppercase font-bold tracking-widest text-text-muted ml-1">Родительская группа</label>
                <div className="relative">
                  <Layers className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" size={14} />
                  <select
                    value={parentId}
                    onChange={(e) => setParentId(e.target.value)}
                    className="w-full bg-background border border-white/5 rounded-xl py-3 pl-10 pr-4 text-sm focus:outline-none focus:border-accent-info appearance-none transition-all"
                  >
                    <option value="">Без родителя (Корневая)</option>
                    {flatCategories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {"\u00A0".repeat(cat.depth * 2)} {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] uppercase font-bold tracking-widest text-text-muted ml-1">Цвет акцента</label>
                <div className="flex gap-3">
                  <input
                    type="color"
                    value={colorHex}
                    onChange={(e) => setColorHex(e.target.value)}
                    className="w-12 h-12 bg-background border border-white/5 rounded-xl cursor-pointer p-1"
                  />
                  <input
                    type="text"
                    value={colorHex}
                    onChange={(e) => setColorHex(e.target.value)}
                    className="flex-1 bg-background border border-white/5 rounded-xl px-4 text-sm font-mono focus:outline-none focus:border-accent-info transition-all"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-accent-info hover:bg-accent-info/90 disabled:bg-accent-info/50 text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-accent-info/20 mt-4 active:scale-95"
              >
                {isSubmitting ? "СОЗДАНИЕ..." : "ДОБАВИТЬ КАТЕГОРИЮ"}
              </button>
            </form>
          </div>
        </div>

        {/* Categories List/Tree */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-card/50 border border-background p-8 rounded-3xl min-h-[500px]">
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-sm font-bold uppercase tracking-widest text-text-muted">Структура Категорий</h3>
              <span className="text-[10px] font-mono text-text-muted/50">Total Nodes: {flatCategories.length}</span>
            </div>

            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-20 gap-4">
                <div className="w-10 h-10 border-4 border-accent-info/20 border-t-accent-info rounded-full animate-spin" />
                <p className="text-[10px] uppercase font-bold tracking-widest text-text-muted animate-pulse">Загрузка данных...</p>
              </div>
            ) : categories.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-center opacity-30">
                <Layers size={48} strokeWidth={1} className="mb-4" />
                <p className="text-xs uppercase font-bold tracking-widest">Список пуст</p>
                <p className="text-[10px] mt-1">Добавьте первую категорию для начала работы</p>
              </div>
            ) : (
              <div className="space-y-1">
                {renderCategoryTree(categories)}
              </div>
            )}
          </div>
          
          <div className="p-6 bg-accent-info/5 border border-accent-info/10 rounded-2xl flex items-start gap-4">
            <div className="p-2 bg-accent-info/10 rounded-lg text-accent-info">
              <ChevronRight size={16} />
            </div>
            <div>
              <p className="text-xs font-bold text-accent-info uppercase mb-1">DeepSeek Mapping Tip</p>
              <p className="text-[10px] text-text-muted leading-relaxed">
                Используйте качественные ключевые слова. Например, для категории "Гитара" лучше указать 
                <span className="text-text-primary px-1 font-mono">струны, медиатор, musicstore, комбик</span>. 
                Это позволит системе точнее распределять транзакции из NLP-терминала.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
