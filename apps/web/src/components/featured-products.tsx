"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Heart,
  ShoppingCart,
  Star,
  MapPin,
  ArrowRight,
  GraduationCap,
  Sparkles,
  ShoppingBag,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { EscrowCheckoutModal } from "./escrow-checkout-modal";
import { CampusMapModal } from "./campus-map-modal";
import { useLanguage } from "./language-context";
import { trpc } from "@/trpc/client";

export interface DisplayProduct {
  id: string;
  title: string;
  category: string;
  condition: string;
  price: number;
  originalPrice?: number;
  rating: number;
  reviewCount: number;
  badge?: "New" | "Best Seller" | "Popular" | "20% OFF";
  location: string;
  imageUrl: string;
}

export const SAMPLE_FEATURED_PRODUCTS: DisplayProduct[] = [
  {
    id: "prod-1",
    title: "Laptop i5 11th Gen (16GB RAM, 512GB SSD)",
    category: "laptops",
    condition: "Used • Like New",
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
    category: "phones",
    condition: "New • Sealed",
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
    category: "books",
    condition: "Used • Good",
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
    title: "School Backpack (Waterproof Student Edition)",
    category: "fashion",
    condition: "New • Waterproof",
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
    category: "laptops",
    condition: "Used • Like New",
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
    category: "furniture",
    condition: "Used • Excellent",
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
    title: "Adjustable Dumbbells Set (20KG with Connector Bar)",
    category: "sports",
    condition: "Used • Like New",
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
      const saved = localStorage.getItem("estud_favorites");
      if (saved) {
        setFavorites(JSON.parse(saved));
      }
    } catch {
      // Ignore JSON error
    }
  }, []);

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const next = !prev[id];
      const updated = { ...prev, [id]: next };
      try {
        localStorage.setItem("estud_favorites", JSON.stringify(updated));
      } catch {
        // Ignore storage error
      }
      if (onWishlistToggle) onWishlistToggle(id, next);
      return updated;
    });
  };

  const getBadgeStyle = (badge?: string) => {
    switch (badge) {
      case "Best Seller":
        return "bg-[#F97316] text-white font-black shadow-xs";
      case "Popular":
        return "bg-[#0A2458] text-white font-black shadow-xs";
      case "New":
        return "bg-emerald-500 text-white font-black shadow-xs";
      case "20% OFF":
        return "bg-rose-500 text-white font-black shadow-xs";
      default:
        return "bg-[#0A2458] text-white";
    }
  };

  const dbProductsQuery = trpc.products.list.useQuery({
    search: searchQuery || undefined,
  });

  const liveDbProducts: DisplayProduct[] = (dbProductsQuery.data?.items ?? []).map((prod: any) => ({
    id: prod.id,
    title: prod.title,
    category: prod.category?.slug || "electronics",
    condition:
      prod.condition === "NEW"
        ? "Brand New • Sealed"
        : prod.condition === "LIKE_NEW"
        ? "Used • Like New"
        : "Used • Good",
    price: parseFloat(prod.approvedItemValue || prod.proposedPrice),
    originalPrice: Math.round(parseFloat(prod.approvedItemValue || prod.proposedPrice) * 1.15),
    rating: 4.9,
    reviewCount: 42,
    badge: "Best Seller" as const,
    location: "Addis Ababa (4 Kilo)",
    imageUrl:
      prod.images?.[0]?.imageUrl ||
      "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205480/estud/products/i1rk4m8ywq8mccyfzuv1.jpg",
  }));

  const allProductPool =
    liveDbProducts.length > 0
      ? [...liveDbProducts, ...SAMPLE_FEATURED_PRODUCTS.filter((s) => !liveDbProducts.some((d) => d.title === s.title))]
      : SAMPLE_FEATURED_PRODUCTS;

  // Filter products by active category and search
  const filteredProducts = allProductPool.filter((item) => {
    const matchesCategory =
      selectedCategory === "all" ||
      selectedCategory === "more" ||
      (selectedCategory === "deals"
        ? Boolean(item.originalPrice && item.originalPrice > item.price)
        : item.category === selectedCategory);

    const matchesSearch =
      !searchQuery.trim() ||
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.location.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesCategory && matchesSearch;
  });

  const pageSize = 4;
  const maxPage = Math.max(0, Math.ceil(filteredProducts.length / pageSize) - 1);
  const displayedList = showAll
    ? filteredProducts
    : filteredProducts.slice(pageIndex * pageSize, pageIndex * pageSize + pageSize);

  return (
    <section id="products" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      {/* Section Header matching Image 3 */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#F97316] shadow-xs shadow-orange-500/50" />
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t("products.sectionTag")}
            </span>
          </div>
          <h2 className="mt-1 text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t("products.title")}
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowAll(!showAll)}
            className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 hover:text-brand-600 dark:hover:text-brand-400 transition"
          >
            <span>{showAll ? t("products.showLess") : t("products.viewAll")}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>

          {!showAll && filteredProducts.length > pageSize && (
            <div className="flex items-center gap-1.5 pl-2 border-l border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setPageIndex((prev) => Math.max(0, prev - 1))}
                disabled={pageIndex === 0}
                aria-label="Previous products"
                className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 transition hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setPageIndex((prev) => Math.min(maxPage, prev + 1))}
                disabled={pageIndex >= maxPage}
                aria-label="Next products"
                className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 transition hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {displayedList.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 p-12 text-center">
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">{t("products.noResults")}</p>
          <button
            onClick={() => {
              setShowAll(true);
            }}
            className="mt-3 text-xs font-bold text-brand-600 dark:text-brand-400 hover:underline"
          >
            {t("products.clearFilters")}
          </button>
        </div>
      ) : (
        /* Cards Grid + Promotional Card */
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 sm:gap-6">
          {displayedList.map((item) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-20px" }}
              transition={{ duration: 0.35 }}
              whileHover={{ y: -4, transition: { duration: 0.2 } }}
              className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/80 dark:border-twilight-700 bg-white dark:bg-twilight-800 transition-shadow duration-200 hover:border-brand-500/50 dark:hover:border-brand-500/50 hover:shadow-md shadow-xs"
            >
              {/* Image & Badges */}
              <Link href={`/products/${item.id}`} className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-twilight-750 block shrink-0">
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205480/estud/products/i1rk4m8ywq8mccyfzuv1.jpg";
                  }}
                />

                {/* Status Badge */}
                {item.badge && (
                  <div
                    className={`absolute left-3 top-3 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider shadow-sm ${getBadgeStyle(
                      item.badge
                    )}`}
                  >
                    {item.badge}
                  </div>
                )}
              </Link>

              {/* Favorite Heart Button */}
              <motion.button
                whileTap={{ scale: 0.82 }}
                onClick={(e) => {
                  e.preventDefault();
                  toggleFavorite(item.id);
                }}
                aria-label="Save to favorites"
                className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 dark:bg-twilight-750/95 backdrop-blur shadow-xs transition z-10 cursor-pointer ${

                  favorites[item.id] ? "text-rose-500" : "text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                }`}
              >
                <Heart className={`h-4 w-4 ${favorites[item.id] ? "fill-rose-500" : ""}`} />
              </motion.button>

              {/* Content */}
              <div className="flex flex-1 flex-col p-4">
                {/* Condition */}
                <div className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                  {item.condition}
                </div>

                {/* Title (uniform 2-line height so every card row aligns evenly) */}
                <Link
                  href={`/products/${item.id}`}
                  className="mt-1 line-clamp-2 min-h-[2.5rem] text-xs sm:text-sm font-bold leading-5 text-slate-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition"
                >
                  {item.title}
                </Link>

                {/* Rating */}
                <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                  <span className="font-extrabold text-slate-800 dark:text-slate-200">{item.rating}</span>
                  <span className="text-[11px]">({item.reviewCount})</span>
                </div>

                {/* Location Badge (Click to view Campus Hub on Google Map) */}
                <button
                  type="button"
                  onClick={() => setMapCampus(item.location)}
                  className="mt-2 flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-brand-600 dark:hover:text-brand-400 transition cursor-pointer"
                  title="View Campus SafeTrade Hub on Google Map"
                >
                  <MapPin className="h-3 w-3 text-brand-600 dark:text-brand-400 shrink-0" />
                  <span className="truncate underline underline-offset-2">{item.location}</span>
                </button>

                {/* Price & Action */}
                <div className="mt-auto pt-4">
                  <div className="flex items-center justify-between border-t border-slate-100 dark:border-twilight-700 pt-3">
                  <div className="flex flex-col">
                    <span className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                      {t("products.currency")} {item.price.toLocaleString()}
                    </span>
                    {item.originalPrice && (
                      <span className="text-[10px] text-slate-400 line-through">
                        {t("products.currency")} {item.originalPrice.toLocaleString()}
                      </span>
                    )}
                  </div>

                  <motion.button
                    whileHover={{ scale: 1.08 }}
                    whileTap={{ scale: 0.92 }}
                    onClick={() => setCheckoutProduct(item)}
                    aria-label="Order with SafeTrade Escrow"
                    className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500/10 dark:bg-orange-500/20 text-[#F97316] dark:text-orange-400 transition hover:bg-[#F97316] hover:text-white cursor-pointer"
                  >
                    <ShoppingBag className="h-4 w-4" />
                  </motion.button>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}

          {/* Promotional Sell Card (Campus Navy + Signature Orange) */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4 }}
            whileHover={{ y: -3 }}
            className="relative flex h-full min-h-[320px] flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-[#081C44] via-[#0C2E6B] to-[#051330] border border-white/15 p-6 text-white shadow-lg"
          >
            <div className="space-y-4">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 backdrop-blur border border-white/15 text-[#FB923C]">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-black leading-snug">
                  {t("products.promoTitle")}
                </h3>
                <p className="mt-1 text-xs text-slate-200 leading-relaxed font-normal">
                  {t("products.promoDesc")}
                </p>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-white/15">
              <Link
                href="/sell"
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#F97316] hover:bg-[#EA580C] py-3 text-xs font-bold text-white transition-all shadow-md shadow-orange-500/25 hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
              >
                {t("products.promoBtn")} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </motion.div>
        </div>
      )}

      {/* Escrow Checkout Modal */}
      {checkoutProduct && (
        <EscrowCheckoutModal
          isOpen={!!checkoutProduct}
          onClose={() => setCheckoutProduct(null)}
          product={{
            id: checkoutProduct.id,
            title: checkoutProduct.title,
            price: checkoutProduct.price,
            campus: checkoutProduct.location,
            sellerName: "Verified AAU Student",
          }}
        />
      )}
      {/* Interactive Google Map Campus Hub Modal */}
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
