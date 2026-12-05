"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Heart,
  MapPin,
  ArrowRight,
  ShoppingBag,
  ChevronLeft,
  ChevronRight,
  ArrowLeftRight,
} from "lucide-react";
import { EscrowCheckoutModal } from "./escrow-checkout-modal";
import { CampusMapModal } from "./campus-map-modal";
import { useLanguage } from "./language-context";
import { trpc } from "@/trpc/client";

export interface DisplayProduct {
  id: string;
  title: string;
  description: string;
  category: string;
  condition: string;
  price: number;
  originalPrice?: number;
  rating?: number;
  reviewCount?: number;
  isExchangeEligible?: boolean;
  badge?: string;
  location: string;
  imageUrl: string;
}

export const SAMPLE_FEATURED_PRODUCTS: DisplayProduct[] = [
  {
    id: "prod-1",
    title: "Laptop i5 11th Gen (16GB RAM, 512GB SSD)",
    description: "Fast 11th Gen Intel Core i5 laptop with 16GB RAM, 512GB NVMe SSD, and 4-5 hour battery life. Ideal for coding, MATLAB, and CAD.",
    category: "laptops",
    condition: "Used · Like New",
    price: 18000,
    originalPrice: 22000,
    rating: 4.8,
    reviewCount: 120,
    badge: "Best Seller",
    location: "Addis Ababa (4 Kilo)",
    imageUrl: "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205480/estud/products/i1rk4m8ywq8mccyfzuv1.jpg",
  },
  {
    id: "prod-2",
    title: "Wireless Earbuds with Noise Cancellation",
    description: "Brand new sealed active noise-cancelling Bluetooth earbuds with 24h USB-C charging case, clear mic for lectures and library study.",
    category: "phones",
    condition: "New · Sealed",
    price: 2500,
    originalPrice: 3500,
    rating: 4.7,
    reviewCount: 95,
    badge: "Popular",
    location: "Addis Ababa (AAiT)",
    imageUrl: "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205483/estud/products/vmgc9gbcyr8x8w2sej01.jpg",
  },
  {
    id: "prod-3",
    title: "Calculus Textbook (Hardcover Edition)",
    description: "Clean hardcover engineering calculus textbook with complete worked examples, practice problem sets, and no torn or highlighted pages.",
    category: "books",
    condition: "Used · Good",
    price: 600,
    originalPrice: 900,
    rating: 4.9,
    reviewCount: 64,
    badge: "New",
    location: "Hawassa University",
    imageUrl: "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205482/estud/products/gm1mw2kvp0cdxfh0e6ib.jpg",
  },
  {
    id: "prod-4",
    title: "School Backpack (Waterproof)",
    description: "Durable waterproof campus backpack with padded 15.6-inch laptop compartment, rain cover, and ergonomic breathable shoulder straps.",
    category: "fashion",
    condition: "New",
    price: 1200,
    originalPrice: 1500,
    rating: 4.6,
    reviewCount: 78,
    badge: "20% OFF",
    location: "Mekelle University",
    imageUrl: "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205485/estud/products/epqmnjm8x3mmsx90yx6f.jpg",
  },
  {
    id: "prod-5",
    title: "Scientific Calculator Casio fx-991EX",
    description: "Original Casio ClassWiz fx-991EX scientific calculator with high-res natural textbook display, solar + battery backup, and slide cover.",
    category: "laptops",
    condition: "Used · Like New",
    price: 2800,
    originalPrice: 3200,
    rating: 4.9,
    reviewCount: 142,
    badge: "Popular",
    location: "Addis Ababa (AAU 4 Kilo)",
    imageUrl: "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205488/estud/products/d0oj33bk0mas5z7m8kws.jpg",
  },
  {
    id: "prod-6",
    title: "Dorm Study Desk & Ergonomic Mesh Chair",
    description: "Compact wooden dorm study table paired with a breathable lumbar-support mesh desk chair. Easy pickup near 6 Kilo main gate.",
    category: "furniture",
    condition: "Used · Excellent",
    price: 4500,
    originalPrice: 5800,
    rating: 4.8,
    reviewCount: 42,
    badge: "Best Seller",
    location: "Addis Ababa (6 Kilo)",
    imageUrl: "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205489/estud/products/z6mrlwgjlclokysolrdg.jpg",
  },
  {
    id: "prod-7",
    title: "Adjustable Dumbbells Set (20KG)",
    description: "Complete 20kg adjustable spin-lock dumbbell pair with solid steel bar, anti-slip grip, and durable plates suitable for dorm workouts.",
    category: "sports",
    condition: "Used · Like New",
    price: 2400,
    originalPrice: 3200,
    rating: 4.8,
    reviewCount: 39,
    badge: "20% OFF",
    location: "ASTU (Adama)",
    imageUrl: "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205491/estud/products/toucxz480xisroboew86.jpg",
  },
];

interface FeaturedProductsProps {
  selectedCategory?: string;
  searchQuery?: string;
  onWishlistToggle?: (productId: string, isSaved: boolean) => void;
}

const getBadgeStyle = (badge?: string) => {
  switch (badge) {
    case "Swap Open":
      return "bg-white/95 text-[#F97316] border border-[#F97316]/25 backdrop-blur-md";
    case "20% OFF":
      return "bg-[#07152B]/90 text-white backdrop-blur-md";
    default:
      return "bg-white/92 text-slate-800 border border-slate-200/70 backdrop-blur-md";
  }
};

export function FeaturedProducts({
  selectedCategory = "all",
  searchQuery = "",
  onWishlistToggle,
}: FeaturedProductsProps) {
  const { t } = useLanguage();
  const [favorites, setFavorites] = useState<Record<string, boolean>>({});
  const [showAll, setShowAll] = useState(false);
  const [pageIndex, setPageIndex] = useState(0);
  const [checkoutProduct, setCheckoutProduct] = useState<DisplayProduct | null>(null);
  const [mapCampus, setMapCampus] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved =
        localStorage.getItem("bekise_favorites") ||
        localStorage.getItem("estud_favorites");
      if (saved) setFavorites(JSON.parse(saved));
    } catch {}
  }, []);

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const next = !prev[id];
      const updated = { ...prev, [id]: next };
      try { localStorage.setItem("bekise_favorites", JSON.stringify(updated)); } catch {}
      if (onWishlistToggle) onWishlistToggle(id, next);
      return updated;
    });
  };

  const dbProductsQuery = trpc.products.list.useQuery({ search: searchQuery || undefined });

  const liveDbProducts: DisplayProduct[] = (dbProductsQuery.data?.items ?? []).map((prod: any) => {
    const val = parseFloat(prod.publishedPrice || prod.approvedItemValue || prod.proposedPrice || "0");
    return {
      id: prod.id,
      title: prod.title,
      description: prod.description || "",
      category: prod.category?.slug || "electronics",
      condition: prod.condition === "NEW" ? "Brand New" : prod.condition === "LIKE_NEW" ? "Like New" : "Used",
      price: val,
      location: prod.campus?.name
        ? `${prod.institution?.shortCode ? prod.institution.shortCode + " · " : ""}${prod.campus.name}`
        : prod.institution?.name || "Campus Hub",
      imageUrl: prod.images?.[0]?.imageUrl || "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205480/estud/products/i1rk4m8ywq8mccyfzuv1.jpg",
    };
  });

  const allProductPool =
    liveDbProducts.length > 0
      ? [...liveDbProducts, ...SAMPLE_FEATURED_PRODUCTS.filter((s) => !liveDbProducts.some((d) => d.title === s.title))]
      : SAMPLE_FEATURED_PRODUCTS;

  const filteredProducts = allProductPool.filter((item) => {
    const matchesCategory =
      selectedCategory === "all" ||
      selectedCategory === "more" ||
      (selectedCategory === "deals"
        ? Boolean(item.originalPrice && item.originalPrice > item.price)
        : item.category === selectedCategory);

    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.location.toLowerCase().includes(q);

    return matchesCategory && matchesSearch;
  });

  const pageSize = 4;
  const maxPage = Math.max(0, Math.ceil(filteredProducts.length / pageSize) - 1);
  const displayedList = showAll
    ? filteredProducts
    : filteredProducts.slice(pageIndex * pageSize, pageIndex * pageSize + pageSize);

  return (
    <section id="products" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            {t("products.title")}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            {t("products.subtitle")}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowAll(!showAll)}
            className="flex items-center gap-1.5 rounded-full bg-white border border-slate-200 px-4 py-1.5 text-xs font-bold text-slate-700 hover:border-[#F97316]/40 hover:text-[#F97316] shadow-xs transition cursor-pointer"
          >
            {showAll ? t("products.showLess") : t("products.viewAll")}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>

          {!showAll && filteredProducts.length > pageSize && (
            <div className="flex items-center gap-1.5 pl-2 border-l border-slate-200">
              <button
                type="button"
                onClick={() => setPageIndex((p) => Math.max(0, p - 1))}
                disabled={pageIndex === 0}
                className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 hover:border-[#F97316]/40 hover:text-[#F97316] transition disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setPageIndex((p) => Math.min(maxPage, p + 1))}
                disabled={pageIndex >= maxPage}
                className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 hover:border-[#F97316]/40 hover:text-[#F97316] transition disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {displayedList.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 p-12 text-center">
          <p className="text-sm font-semibold text-slate-500">{t("products.noResults")}</p>
          <button
            onClick={() => setShowAll(true)}
            className="mt-3 text-xs font-bold text-[#F97316] hover:underline"
          >
            {t("products.clearFilters")}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {displayedList.map((item) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-20px" }}
              transition={{ duration: 0.35 }}
              whileHover={{ y: -5, transition: { duration: 0.22 } }}
              className="group relative flex h-full flex-col overflow-hidden rounded-[24px] border border-slate-200/70 bg-white shadow-[0_6px_24px_-8px_rgba(15,23,42,0.07)] transition-all duration-300 hover:border-[#F97316]/35 hover:shadow-[0_20px_42px_-16px_rgba(15,23,42,0.14)]"
            >
              {/* Inset Modern 2026 Image Stage */}
              <div className="relative p-2.5 pb-0">
                <Link
                  href={`/products/${item.id}`}
                  className="relative block aspect-[16/10] w-full overflow-hidden rounded-[18px] bg-[#F3F5F9]"
                >
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="h-full w-full object-cover transition duration-500 ease-out group-hover:scale-105"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205480/estud/products/i1rk4m8ywq8mccyfzuv1.jpg";
                    }}
                  />
                  {item.badge && (
                    <div
                      className={`absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-wide shadow-xs ${getBadgeStyle(item.badge)}`}
                    >
                      <span>{item.badge}</span>
                    </div>
                  )}
                </Link>

                {/* Frosted Favorite Button */}
                <motion.button
                  whileTap={{ scale: 0.82 }}
                  onClick={(e) => {
                    e.preventDefault();
                    toggleFavorite(item.id);
                  }}
                  aria-label="Save to favorites"
                  className={`absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 backdrop-blur-md shadow-sm transition z-10 cursor-pointer ${
                    favorites[item.id] ? "text-[#F97316]" : "text-slate-400 hover:text-slate-700"
                  }`}
                >
                  <Heart className={`h-4 w-4 ${favorites[item.id] ? "fill-[#F97316]" : ""}`} />
                </motion.button>
              </div>

              {/* Balanced Modern Card Content */}
              <div className="flex flex-1 flex-col p-4 pt-3">
                {/* Meta Strip: Condition Pill + Campus */}
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex shrink-0 items-center rounded-full bg-[#F3F5F9] px-2.5 py-0.5 text-[10px] font-semibold text-slate-600">
                    {item.condition}
                  </span>

                  <button
                    type="button"
                    onClick={() => setMapCampus(item.location)}
                    className="inline-flex min-w-0 items-center gap-1 text-[11px] font-medium text-slate-400 hover:text-[#F97316] transition cursor-pointer"
                    title={item.location}
                  >
                    <MapPin className="h-3 w-3 shrink-0 text-slate-400" />
                    <span className="truncate">{item.location}</span>
                  </button>
                </div>

                {/* Title */}
                <Link
                  href={`/products/${item.id}`}
                  className="mt-2.5 line-clamp-1 text-[15px] font-bold tracking-tight text-slate-900 group-hover:text-[#F97316] transition"
                >
                  {item.title}
                </Link>

                {/* Max 2-line Description with ... */}
                <p className="mt-1 line-clamp-2 min-h-[2.25rem] text-xs leading-[1.45] text-slate-500">
                  {item.description || `${item.condition} · ${item.location}`}
                </p>

                {/* Price & Action Bar */}
                <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <div className="flex items-baseline gap-1.5 min-w-0">
                    <span className="text-base font-extrabold tracking-tight text-slate-900">
                      {t("products.currency")} {item.price.toLocaleString()}
                    </span>
                    {item.originalPrice && item.originalPrice > item.price && (
                      <span className="text-[11px] text-slate-400 line-through truncate">
                        {item.originalPrice.toLocaleString()}
                      </span>
                    )}
                  </div>

                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => setCheckoutProduct(item)}
                    aria-label="Order item"
                    className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-[#F97316] hover:bg-[#EA580C] px-3.5 text-[11px] font-bold text-white shadow-xs shadow-orange-500/20 transition-colors duration-200 cursor-pointer"
                  >
                    <ShoppingBag className="h-3 w-3" />
                    <span>{t("products.buyBtn")}</span>
                  </motion.button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {checkoutProduct && (
        <EscrowCheckoutModal
          isOpen={!!checkoutProduct}
          onClose={() => setCheckoutProduct(null)}
          product={{
            id: checkoutProduct.id,
            title: checkoutProduct.title,
            price: checkoutProduct.price,
            campus: checkoutProduct.location,
            sellerName: "Verified Student",
          }}
        />
      )}
      {mapCampus && (
        <CampusMapModal
          isOpen={!!mapCampus}
          onClose={() => setMapCampus(null)}
          initialCampusId={mapCampus}
        />
      )}
    </section>
  );
}
