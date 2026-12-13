"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useAnimationFrame, useMotionValue } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight, Eye, Heart, MapPin, Pause, Phone, Play, Sparkles } from "lucide-react";
import { trpc } from "@/trpc/client";
import { useLanguage } from "./language-context";
import { SAMPLE_FEATURED_PRODUCTS, type DisplayProduct } from "./featured-products";

const DEFAULT_FALLBACK_IMG =
  "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205480/estud/products/i1rk4m8ywq8mccyfzuv1.jpg";

interface LatestProductsProps {
  onWishlistToggle?: (productId: string, isSaved: boolean) => void;
}

export function LatestProducts({ onWishlistToggle }: LatestProductsProps) {
  const { t } = useLanguage();
  const [favorites, setFavorites] = useState<Record<string, boolean>>({});
  const [isPaused, setIsPaused] = useState(false);
  const [manualPaused, setManualPaused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const trackRef = useRef<HTMLDivElement | null>(null);
  const x = useMotionValue(0);

  const dbProductsQuery = trpc.products.list.useQuery({ limit: 8 });

  useEffect(() => {
    const loadFavorites = () => {
      try {
        const saved =
          localStorage.getItem("bekise_favorites") ||
          localStorage.getItem("estud_favorites");
        if (saved) setFavorites(JSON.parse(saved));
      } catch {}
    };
    loadFavorites();
    window.addEventListener("bekise:favorites-updated", loadFavorites);
    window.addEventListener("storage", loadFavorites);
    return () => {
      window.removeEventListener("bekise:favorites-updated", loadFavorites);
      window.removeEventListener("storage", loadFavorites);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener?.("change", handler);
    return () => mq.removeEventListener?.("change", handler);
  }, []);

  const toggleFavorite = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    const next = !favorites[id];
    const updated = { ...favorites, [id]: next };
    setFavorites(updated);
    try {
      localStorage.setItem("bekise_favorites", JSON.stringify(updated));
      window.dispatchEvent(new Event("bekise:favorites-updated"));
    } catch {}
    onWishlistToggle?.(id, next);
  };

  const liveDbProducts: DisplayProduct[] = (dbProductsQuery.data?.items ?? []).map((prod: any) => {
    const val = parseFloat(prod.publishedPrice || prod.approvedItemValue || prod.proposedPrice || "0");
    return {
      id: prod.id,
      title: prod.title,
      description: prod.description || "",
      category: prod.category?.slug || "electronics",
      condition:
        prod.condition === "NEW"
          ? "Brand New"
          : prod.condition === "LIKE_NEW"
          ? "Like New"
          : "Used",
      price: val,
      location: prod.campus?.name
        ? `${prod.institution?.shortCode ? prod.institution.shortCode + " · " : ""}${prod.campus.name}`
        : prod.institution?.name || "Wollo University (KIOT Campus)",
      sellerContactPhone: prod.sellerContactPhone || null,
      sellerContactHandle: prod.sellerContactHandle || null,
      sellerContactAddress:
        prod.sellerContactAddress || prod.campus?.name || "Wollo University (KIOT Campus)",
      imageUrl: prod.images?.[0]?.imageUrl || DEFAULT_FALLBACK_IMG,
    };
  });

  const latestItems = (
    liveDbProducts.length > 0
      ? [
          ...liveDbProducts,
          ...SAMPLE_FEATURED_PRODUCTS.filter(
            (s) => !liveDbProducts.some((d) => d.title === s.title)
          ),
        ]
      : SAMPLE_FEATURED_PRODUCTS
  ).slice(0, 7);

  // Seamless duplicated track for infinite continuous horizontal motion
  const loopItems = [...latestItems, ...latestItems];

  useAnimationFrame((_, delta) => {
    if (isPaused || manualPaused || prefersReducedMotion || latestItems.length === 0) return;
    const trackEl = trackRef.current;
    if (!trackEl) return;

    const halfWidth = trackEl.scrollWidth / 2;
    if (halfWidth <= 0) return;

    // Smooth ~42px/sec leftward glide
    const speedPxPerSec = 42;
    let nextX = x.get() - (speedPxPerSec * Math.min(delta, 50)) / 1000;
    if (nextX <= -halfWidth) {
      nextX += halfWidth;
    }
    x.set(nextX);
  });

  const nudgeTrack = (direction: -1 | 1) => {
    const trackEl = trackRef.current;
    if (!trackEl) return;
    const halfWidth = trackEl.scrollWidth / 2;
    if (halfWidth <= 0) return;

    let nextX = x.get() + direction * 260;
    if (nextX > 0) nextX -= halfWidth;
    if (nextX <= -halfWidth) nextX += halfWidth;
    x.set(nextX);
  };

  return (
    <section
      id="latest-products"
      className="relative overflow-hidden border-b border-slate-200/80 bg-gradient-to-b from-white via-[#FAFBFD] to-[#F5F7FB] py-10 sm:py-12"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-orange-50 border border-orange-200/70 px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wider text-[#F97316]">
              <Sparkles className="h-3 w-3" />
              <span>Fresh on KIOT Campus</span>
            </div>
            <h2 className="mt-1.5 text-lg sm:text-xl font-extrabold tracking-tight text-slate-900">
              {t("latest.title")}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {t("latest.subtitle")}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setManualPaused((prev) => !prev)}
              aria-label={manualPaused ? "Resume auto-scroll" : "Pause auto-scroll"}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 hover:border-[#F97316]/40 hover:text-[#F97316] shadow-2xs transition cursor-pointer"
              title={manualPaused ? "Play marquee" : "Pause marquee"}
            >
              {manualPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => nudgeTrack(1)}
              aria-label="Scroll left"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 hover:border-[#F97316]/40 hover:text-[#F97316] shadow-2xs transition cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => nudgeTrack(-1)}
              aria-label="Scroll right"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 hover:border-[#F97316]/40 hover:text-[#F97316] shadow-2xs transition cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <a
              href="#products"
              className="ml-1 inline-flex h-8 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-700 hover:border-[#F97316]/40 hover:text-[#F97316] shadow-2xs transition"
            >
              <span>{t("latest.browseAll")}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>

      {/* Full-bleed Smooth Auto-Scrolling Horizontal Showcase */}
      <div
        className="relative mx-auto max-w-[1440px] overflow-hidden py-1"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onFocus={() => setIsPaused(true)}
        onBlur={() => setIsPaused(false)}
      >
        {/* Subtle edge fade gradients */}
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 sm:w-16 bg-gradient-to-r from-[#FAFBFD] to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 sm:w-16 bg-gradient-to-l from-[#FAFBFD] to-transparent" />

        <motion.div
          ref={trackRef}
          style={{ x }}
          className="flex w-max gap-4 px-4 sm:px-8"
        >
          {loopItems.map((item, idx) => (
            <motion.div
              key={`${item.id}-${idx}`}
              whileHover={{ y: -4, transition: { duration: 0.2 } }}
              className="group relative flex w-[228px] sm:w-[248px] shrink-0 flex-col overflow-hidden rounded-[22px] border border-slate-200/80 bg-white shadow-[0_8px_24px_-12px_rgba(15,23,42,0.12)] transition-shadow duration-300 hover:border-[#F97316]/40 hover:shadow-[0_18px_36px_-14px_rgba(249,115,22,0.2)]"
            >
              {/* Tall Showcase Image Stage with Floating Overlay Badges */}
              <Link
                href={`/products/${item.id}`}
                className="relative block h-[196px] w-full overflow-hidden bg-slate-100"
              >
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  className="h-full w-full object-cover transition duration-500 ease-out group-hover:scale-105"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = DEFAULT_FALLBACK_IMG;
                  }}
                />

                {/* Smooth bottom gradient scrim */}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent" />

                {/* Top Left Live Pill */}
                <div className="absolute left-2.5 top-2.5 inline-flex items-center gap-1.5 rounded-full bg-slate-950/75 px-2.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-white backdrop-blur-md">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#F97316]" />
                  <span>New</span>
                </div>

                {/* Floating Price & Quick View Pill at Bottom of Photo */}
                <div className="absolute inset-x-2.5 bottom-2.5 flex items-center justify-between gap-2">
                  <span className="rounded-xl bg-white/95 px-2.5 py-1 text-xs font-black text-slate-900 shadow-sm backdrop-blur-md">
                    {t("products.currency")} {item.price.toLocaleString()}
                  </span>
                  <span className="inline-flex h-7 items-center gap-1 rounded-full bg-[#F97316] px-2.5 text-[10px] font-bold text-white shadow-sm transition group-hover:bg-[#EA580C]">
                    <Eye className="h-3 w-3" />
                    <span>{t("products.viewBtn")}</span>
                  </span>
                </div>
              </Link>

              {/* Heart Toggle */}
              <button
                type="button"
                onClick={(e) => toggleFavorite(e, item.id)}
                aria-label="Like product"
                className={`absolute right-2.5 top-2.5 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 backdrop-blur-md shadow-sm transition cursor-pointer ${
                  favorites[item.id] ? "text-[#F97316]" : "text-slate-500 hover:text-slate-900"
                }`}
              >
                <Heart className={`h-3.5 w-3.5 ${favorites[item.id] ? "fill-[#F97316]" : ""}`} />
              </button>

              {/* Clean Minimal Editorial Footer */}
              <div className="flex flex-1 flex-col justify-between p-3">
                <div>
                  <div className="flex items-center justify-between gap-2 text-[10px]">
                    <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-600">
                      {item.condition}
                    </span>
                    <span className="inline-flex items-center gap-1 truncate text-slate-400">
                      <MapPin className="h-2.5 w-2.5 shrink-0" />
                      <span className="truncate">{item.sellerContactAddress || item.location}</span>
                    </span>
                  </div>

                  <Link
                    href={`/products/${item.id}`}
                    className="mt-1.5 block line-clamp-1 text-[13.5px] font-bold tracking-tight text-slate-900 group-hover:text-[#F97316] transition"
                  >
                    {item.title}
                  </Link>
                </div>

                {(item.sellerContactPhone || item.sellerContactHandle) && (
                  <div className="mt-2 flex items-center gap-1.5 border-t border-slate-100 pt-2 text-[10.5px] font-semibold text-[#059669]">
                    <Phone className="h-3 w-3 shrink-0" />
                    <span className="truncate">
                      {item.sellerContactPhone || item.sellerContactHandle}
                    </span>
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
