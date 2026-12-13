"use client";

import { motion } from "framer-motion";
import {
  LayoutGrid,
  BookOpen,
  Laptop,
  Smartphone,
  Shirt,
  Armchair,
  Dumbbell,
  MoreHorizontal,
} from "lucide-react";
import { useLanguage } from "./language-context";

export interface CategoryItem {
  id: string;
  nameKey: string;
  icon: typeof BookOpen;
}

const CATEGORIES: CategoryItem[] = [
  { id: "all", nameKey: "cat.all", icon: LayoutGrid },
  { id: "books", nameKey: "cat.books", icon: BookOpen },
  { id: "laptops", nameKey: "cat.laptops", icon: Laptop },
  { id: "phones", nameKey: "cat.phones", icon: Smartphone },
  { id: "fashion", nameKey: "cat.fashion", icon: Shirt },
  { id: "furniture", nameKey: "cat.furniture", icon: Armchair },
  { id: "sports", nameKey: "cat.sports", icon: Dumbbell },
  { id: "more", nameKey: "cat.more", icon: MoreHorizontal },
];

interface CategoryDockProps {
  selectedCategory: string;
  onSelectCategory: (id: string) => void;
}

export function CategoryDock({ selectedCategory, onSelectCategory }: CategoryDockProps) {
  const { t } = useLanguage();

  const handleSelect = (id: string) => {
    onSelectCategory(id);
    const productsEl = document.getElementById("products");
    if (productsEl) {
      productsEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.1 }}
      className="relative z-20 pt-8 pb-2 mx-auto max-w-7xl px-4 sm:px-6"
    >
      <div className="flex items-center justify-start md:justify-between gap-2 overflow-x-auto rounded-2xl border border-slate-200/80 bg-white/95 p-2 shadow-sm backdrop-blur-md no-scrollbar">
        {CATEGORIES.map((cat, index) => {
          const Icon = cat.icon;
          const isSelected = selectedCategory === cat.id;

          return (
            <motion.button
              key={cat.id}
              type="button"
              onClick={() => handleSelect(cat.id)}
              whileHover={{ y: -1, scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: index * 0.03 }}
              className={`flex h-9 shrink-0 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold transition-colors duration-200 cursor-pointer ${
                isSelected
                  ? "bg-[#F97316] text-white shadow-sm shadow-orange-500/25"
                  : "bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-[#F97316]"
              }`}
            >
              <Icon className={`h-3.5 w-3.5 ${isSelected ? "text-white" : "text-slate-400"}`} />
              <span className="whitespace-nowrap">{t(cat.nameKey)}</span>
            </motion.button>
          );
        })}
      </div>
    </motion.section>
  );
}
