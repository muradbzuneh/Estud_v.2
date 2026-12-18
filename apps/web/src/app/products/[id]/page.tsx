"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  MapPin,
  ArrowLeftRight,
  ArrowRight,
  Heart,
  ChevronRight,
  BadgeCheck,
  MessageSquare,
  Check,
  Phone,
  Copy,
  ShoppingBag,
} from "lucide-react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { ProductGallery } from "@/components/product-gallery";
import { EscrowCheckoutModal } from "@/components/escrow-checkout-modal";
import { ExchangeProposalModal } from "@/components/exchange-proposal-modal";
import { CampusMapModal } from "@/components/campus-map-modal";
import { SAMPLE_FEATURED_PRODUCTS } from "@/components/featured-products";
import { trpc } from "@/trpc/client";

const DEFAULT_FALLBACK_IMG =
  "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205480/estud/products/i1rk4m8ywq8mccyfzuv1.jpg";

const FALLBACK_CATALOG: Record<string, any> = {
  "prod-1": {
    id: "prod-1",
    title: "Laptop i5 11th Gen (16GB RAM, 512GB SSD)",
    category: "Electronics & Computing",
    categorySlug: "laptops",
    price: 18000,
    originalPrice: 22000,
    condition: "Used · Like New",
    campus: "Wollo University (KIOT Campus)",
    sellerContactPhone: "+251 911 234 567",
    sellerContactHandle: "@abel_kiot",
    sellerContactAddress: "KIOT Main Gate · Dorm Block 4",
    seller: { name: "Abel Kassa" },
    images: [
      { id: "1", imageUrl: "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205480/estud/products/i1rk4m8ywq8mccyfzuv1.jpg", isPrimary: true },
      { id: "2", imageUrl: "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205483/estud/products/vmgc9gbcyr8x8w2sej01.jpg" },
    ],
    description: "Fast 11th Gen Intel Core i5 laptop with 16GB RAM, 512GB NVMe SSD, and 4-5 hour battery life. Ideal for coding, MATLAB, and CAD.",
    specs: [
      { label: "Processor", value: "Intel Core i5" },
      { label: "Memory", value: "16GB RAM · 512GB SSD" },
    ],
  },
  "prod-2": {
    id: "prod-2",
    title: "Wireless Earbuds with Noise Cancellation",
    category: "Phones & Accessories",
    categorySlug: "phones",
    price: 2500,
    originalPrice: 3500,
    condition: "New · Sealed",
    campus: "Wollo University (KIOT Campus)",
    sellerContactPhone: "+251 922 345 678",
    sellerContactHandle: "@meron_kiot",
    sellerContactAddress: "KIOT Engineering Library",
    seller: { name: "Meron Tadesse" },
    images: [
      { id: "1", imageUrl: "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205483/estud/products/vmgc9gbcyr8x8w2sej01.jpg", isPrimary: true },
    ],
    description: "Brand new sealed active noise-cancelling Bluetooth earbuds with 24h USB-C charging case, clear mic for lectures and library study.",
    specs: [
      { label: "Connectivity", value: "Bluetooth 5.3" },
      { label: "Battery", value: "24h with case" },
    ],
  },
  "prod-3": {
    id: "prod-3",
    title: "Calculus Textbook (Hardcover Edition)",
    category: "Books & Study Materials",
    categorySlug: "books",
    price: 600,
    originalPrice: 900,
    condition: "Used · Good",
    campus: "Wollo University (KIOT Campus)",
    sellerContactPhone: "+251 933 456 789",
    sellerContactHandle: "@dawit_kiot",
    sellerContactAddress: "KIOT Civil Eng. Building",
    seller: { name: "Dawit Bekele" },
    images: [
      { id: "1", imageUrl: "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205482/estud/products/gm1mw2kvp0cdxfh0e6ib.jpg", isPrimary: true },
    ],
    description: "Clean hardcover engineering calculus textbook with complete worked examples, practice problem sets, and no torn or highlighted pages.",
    specs: [
      { label: "Binding", value: "Hardcover" },
      { label: "Condition", value: "Clean pages" },
    ],
  },
  "prod-4": {
    id: "prod-4",
    title: "School Backpack (Waterproof)",
    category: "Fashion & Dorm",
    categorySlug: "fashion",
    price: 1200,
    originalPrice: 1500,
    condition: "New",
    campus: "Wollo University (KIOT Campus)",
    sellerContactPhone: "+251 944 567 890",
    sellerContactHandle: "@hanna_kiot",
    sellerContactAddress: "KIOT Student Cafe Area",
    seller: { name: "Hanna Gebre" },
    images: [
      { id: "1", imageUrl: "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205485/estud/products/epqmnjm8x3mmsx90yx6f.jpg", isPrimary: true },
    ],
    description: "Durable waterproof campus backpack with padded 15.6-inch laptop compartment, rain cover, and ergonomic breathable shoulder straps.",
    specs: [
      { label: "Laptop Fit", value: "Up to 15.6 inch" },
      { label: "Material", value: "Waterproof Oxford" },
    ],
  },
  "prod-5": {
    id: "prod-5",
    title: "Scientific Calculator Casio fx-991EX",
    category: "Electronics & Computing",
    categorySlug: "laptops",
    price: 2800,
    originalPrice: 3200,
    condition: "Used · Like New",
    campus: "Wollo University (KIOT Campus)",
    sellerContactPhone: "+251 955 678 901",
    sellerContactHandle: "@yonas_kiot",
    sellerContactAddress: "KIOT Block 10 Study Hall",
    seller: { name: "Yonas Girma" },
    images: [
      { id: "1", imageUrl: "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205488/estud/products/d0oj33bk0mas5z7m8kws.jpg", isPrimary: true },
    ],
    description: "Original Casio ClassWiz fx-991EX scientific calculator with high-res natural textbook display, solar + battery backup, and slide cover.",
    specs: [
      { label: "Model", value: "Casio fx-991EX" },
      { label: "Power", value: "Solar + Battery" },
    ],
  },
  "prod-6": {
    id: "prod-6",
    title: "Dorm Study Desk & Ergonomic Mesh Chair",
    category: "Furniture",
    categorySlug: "furniture",
    price: 4500,
    originalPrice: 5800,
    condition: "Used · Excellent",
    campus: "Wollo University (KIOT Campus)",
    sellerContactPhone: "+251 966 789 012",
    sellerContactHandle: "@biniyam_kiot",
    sellerContactAddress: "KIOT Dorm Block 12",
    seller: { name: "Biniyam Alemu" },
    images: [
      { id: "1", imageUrl: "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205489/estud/products/z6mrlwgjlclokysolrdg.jpg", isPrimary: true },
    ],
    description: "Compact wooden dorm study table paired with a breathable lumbar-support mesh desk chair. Easy pickup near KIOT main gate.",
    specs: [
      { label: "Included", value: "Desk + Mesh Chair" },
      { label: "Pickup", value: "KIOT Main Gate" },
    ],
  },
  "prod-7": {
    id: "prod-7",
    title: "Adjustable Dumbbells Set (20KG)",
    category: "Sports & Fitness",
    categorySlug: "sports",
    price: 2400,
    originalPrice: 3200,
    condition: "Used · Like New",
    campus: "Wollo University (KIOT Campus)",
    sellerContactPhone: "+251 977 890 123",
    sellerContactHandle: "@nahom_kiot",
    sellerContactAddress: "KIOT Sports Field Gate",
    seller: { name: "Nahom Tesfaye" },
    images: [
      { id: "1", imageUrl: "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205491/estud/products/toucxz480xisroboew86.jpg", isPrimary: true },
    ],
    description: "Complete 20kg adjustable spin-lock dumbbell pair with solid steel bar, anti-slip grip, and durable plates suitable for dorm workouts.",
    specs: [
      { label: "Weight", value: "20 KG Pair" },
      { label: "Lock", value: "Spin-lock collars" },
    ],
  },
};

export default function ProductDetailPage() {
  const params = useParams();
  const productId = (params?.id as string) || "prod-1";

  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isExchangeOpen, setIsExchangeOpen] = useState(false);
  const [isMapOpen, setIsMapOpen] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [copiedContact, setCopiedContact] = useState(false);

  const settingsQuery = trpc.finance.getPlatformSettings.useQuery();
  const dbProductQuery = trpc.products.getById.useQuery(
    { id: productId },
    { enabled: Boolean(productId) && productId.includes("-") && productId.length > 20 }
  );
  const suggestedQuery = trpc.products.list.useQuery({ limit: 12 });

  useEffect(() => {
    const syncLiked = () => {
      try {
        const raw =
          localStorage.getItem("bekise_favorites") ||
          localStorage.getItem("estud_favorites");
        if (raw) {
          const parsed = JSON.parse(raw);
          setIsSaved(Boolean(parsed[productId]));
        }
      } catch {}
    };
    syncLiked();
    window.addEventListener("bekise:favorites-updated", syncLiked);
    return () => window.removeEventListener("bekise:favorites-updated", syncLiked);
  }, [productId]);

  const toggleSave = () => {
    try {
      const raw =
        localStorage.getItem("bekise_favorites") ||
        localStorage.getItem("estud_favorites") ||
        "{}";
      const parsed = JSON.parse(raw);
      const next = !parsed[productId];
      parsed[productId] = next;
      localStorage.setItem("bekise_favorites", JSON.stringify(parsed));
      setIsSaved(next);
      window.dispatchEvent(new Event("bekise:favorites-updated"));
    } catch {}
  };

  const dbProd = dbProductQuery.data;

  const product = dbProd
    ? {
        id: dbProd.id,
        title: dbProd.title,
        category: dbProd.category?.name || "Marketplace Item",
        categorySlug: dbProd.category?.slug || "general",
        price: parseFloat(
          dbProd.publishedPrice || dbProd.approvedItemValue || dbProd.proposedPrice || "0"
        ),
        originalPrice: undefined as number | undefined,
        isExchangeEligible: dbProd.isExchangeEligible === true,
        condition:
          dbProd.condition === "NEW"
            ? "New"
            : dbProd.condition === "LIKE_NEW"
            ? "Like New"
            : "Used",
        campus: dbProd.campus?.name || "Wollo University (KIOT Campus)",
        showSellerContact: (dbProd as any).showSellerContact === true,
        sellerContactPhone: (dbProd as any).sellerContactPhone as string | null,
        sellerContactHandle: (dbProd as any).sellerContactHandle as string | null,
        sellerContactAddress:
          ((dbProd as any).sellerContactAddress as string | null) ||
          dbProd.campus?.name ||
          "Wollo University (KIOT Campus)",
        allowInAppP2P: (dbProd as any).allowInAppP2P !== false,
        availabilityState: ((dbProd as any).availabilityState ||
          (dbProd.status === "SOLD" ? "SOLD" : "AVAILABLE")) as
          | "AVAILABLE"
          | "PENDING"
          | "SOLD",
        sellerVerified: (dbProd as any).seller?.credentials?.kycStatus === "VERIFIED",
        seller: {
          name:
            (dbProd as any).seller?.profile?.fullName ||
            (dbProd as any).seller?.name ||
            "Campus Student",
        },
        images:
          dbProd.images && dbProd.images.length > 0
            ? dbProd.images.map((img: any) => ({
                id: img.id,
                imageUrl: img.imageUrl,
                isPrimary: img.isPrimary,
              }))
            : [{ id: "1", imageUrl: DEFAULT_FALLBACK_IMG, isPrimary: true }],
        description: dbProd.description,
        specs: [
          { label: "Condition", value: dbProd.condition },
          { label: "Swap", value: dbProd.isExchangeEligible ? "Available" : "Cash only" },
        ],
      }
    : FALLBACK_CATALOG[productId]
    ? {
        ...FALLBACK_CATALOG[productId],
        isExchangeEligible: true,
        availabilityState: "AVAILABLE" as const,
      }
    : null;

  const suggestedProducts = useMemo(() => {
    const dbItems = (suggestedQuery.data?.items ?? []).map((prod: any) => ({
      id: prod.id as string,
      title: prod.title as string,
      category: (prod.category?.slug || "general") as string,
      condition:
        prod.condition === "NEW"
          ? "New"
          : prod.condition === "LIKE_NEW"
          ? "Like New"
          : "Used",
      price: parseFloat(
        prod.publishedPrice || prod.approvedItemValue || prod.proposedPrice || "0"
      ),
      location: prod.campus?.name || "Wollo University (KIOT Campus)",
      imageUrl: prod.images?.[0]?.imageUrl || DEFAULT_FALLBACK_IMG,
    }));

    const pool =
      dbItems.length > 0
        ? [
            ...dbItems,
            ...SAMPLE_FEATURED_PRODUCTS.filter(
              (s) => !dbItems.some((d) => d.title === s.title)
            ),
          ]
        : SAMPLE_FEATURED_PRODUCTS;

    const currentCat = (product?.categorySlug || product?.category || "").toLowerCase();

    return pool
      .filter((item) => item.id !== productId && item.title !== product?.title)
      .sort((a, b) => {
        const aMatch = (a.category || "").toLowerCase() === currentCat ? 1 : 0;
        const bMatch = (b.category || "").toLowerCase() === currentCat ? 1 : 0;
        return bMatch - aMatch;
      })
      .slice(0, 4);
  }, [suggestedQuery.data, productId, product?.categorySlug, product?.category, product?.title]);

  if (!dbProductQuery.isLoading && !product) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
        <Navbar />
        <main className="flex-1 flex items-center justify-center px-4 py-16">
          <div className="max-w-md w-full rounded-3xl bg-white border border-slate-200 p-8 text-center shadow-sm space-y-4">
            <h1 className="text-xl font-bold text-slate-900">Listing Not Found</h1>
            <p className="text-xs text-slate-500">
              This item may have been sold, removed, or the link is invalid.
            </p>
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white font-bold text-xs px-6 py-2.5 transition"
            >
              Browse Campus Marketplace
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
        <Navbar />
        <main className="flex-1 flex items-center justify-center px-4 py-16 text-xs text-slate-500">
          Loading listing...
        </main>
        <Footer />
      </div>
    );
  }

  const escrowFeeType = settingsQuery.data?.escrowFeeType === "FIXED" ? "FIXED" : "PERCENTAGE";
  const escrowFeeValue = Number(settingsQuery.data?.escrowFeeValue ?? 0);
  const escrowFee =
    escrowFeeType === "FIXED"
      ? Number(escrowFeeValue.toFixed(2))
      : Number(((product.price * escrowFeeValue) / 100).toFixed(2));

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FB] text-slate-900">
      <Navbar />

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 py-5 sm:py-7 space-y-10">
        <div>
          {/* Compact Breadcrumb */}
          <nav className="flex items-center gap-2 text-xs text-slate-500 mb-4 overflow-x-auto">
            <Link href="/" className="hover:text-[#F97316] transition shrink-0">
              Marketplace
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <span className="text-slate-600 shrink-0">{product.category}</span>
            <ChevronRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            <span className="text-slate-900 font-semibold truncate">{product.title}</span>
          </nav>

          {/* Clean Minimal Product Detail Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Product Images */}
            <div className="lg:col-span-6">
              <ProductGallery images={product.images} title={product.title} />
            </div>

            {/* Right: Essential Product & Seller Info */}
            <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-4">
              {/* Condition, Campus & Like */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="px-2.5 py-1 rounded-full bg-orange-50 text-[#F97316] text-xs font-semibold shrink-0">
                    {product.condition}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsMapOpen(true)}
                    className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-[#F97316] transition cursor-pointer truncate"
                  >
                    <MapPin className="h-3.5 w-3.5 text-[#F97316] shrink-0" />
                    <span className="truncate">{product.campus}</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={toggleSave}
                  aria-label={isSaved ? "Unlike product" : "Like product"}
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition cursor-pointer ${
                    isSaved
                      ? "border-[#F97316]/40 bg-orange-50 text-[#F97316]"
                      : "border-slate-200 bg-white text-slate-400 hover:text-[#F97316]"
                  }`}
                >
                  <Heart className={`h-4 w-4 ${isSaved ? "fill-[#F97316]" : ""}`} />
                </button>
              </div>

              {/* Title & Price */}
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
                  {product.title}
                </h1>
                <div className="mt-2 flex items-baseline gap-2.5">
                  <span className="text-2xl font-black text-[#F97316]">
                    ETB {product.price.toLocaleString()}
                  </span>
                  {product.originalPrice && product.originalPrice > product.price && (
                    <span className="text-xs text-slate-400 line-through">
                      ETB {product.originalPrice.toLocaleString()}
                    </span>
                  )}
                </div>
                {escrowFee > 0 && (
                  <p className="mt-1 text-xs text-slate-500">
                    Service fee: +ETB {escrowFee.toLocaleString()}
                  </p>
                )}
              </div>

              {/* Concise Description + Specs */}
              <div className="space-y-2.5 pt-3 border-t border-slate-100">
                <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                  {product.description || "Verified student listing."}
                </p>
                {product.specs && product.specs.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {product.specs.map((spec: any, idx: number) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-50 border border-slate-200/70 px-2.5 py-1 text-xs text-slate-700"
                      >
                        <span className="text-slate-400">{spec.label}:</span>
                        <span className="font-semibold">{spec.value}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Compact Seller Address & Contact */}
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900 flex items-center gap-1.5">
                    {product.seller.name}
                    {product.sellerVerified && (
                      <BadgeCheck className="h-3.5 w-3.5 text-[#059669]" />
                    )}
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {product.sellerContactAddress || product.campus}
                  </span>
                </div>

                {product.showSellerContact !== false ? (
                  <>
                    {product.sellerContactPhone && (
                      <div className="flex items-center justify-between gap-2 bg-white rounded-lg px-3 py-1.5 border border-slate-200/80">
                        <a
                          href={`tel:${product.sellerContactPhone}`}
                          className="inline-flex items-center gap-1.5 font-mono font-bold text-slate-900 hover:text-[#F97316] truncate"
                        >
                          <Phone className="h-3.5 w-3.5 text-[#059669] shrink-0" />
                          <span className="truncate">{product.sellerContactPhone}</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(product.sellerContactPhone!);
                            setCopiedContact(true);
                            setTimeout(() => setCopiedContact(false), 2000);
                          }}
                          className="text-[11px] font-semibold text-slate-500 hover:text-slate-900 inline-flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          {copiedContact ? (
                            <Check className="h-3 w-3 text-emerald-600" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                          {copiedContact ? "Copied" : "Copy"}
                        </button>
                      </div>
                    )}

                    {product.sellerContactHandle && (
                      <div className="flex items-center gap-1.5 text-slate-700">
                        <MessageSquare className="h-3.5 w-3.5 text-[#2563EB] shrink-0" />
                        <span className="font-semibold text-slate-900">
                          {product.sellerContactHandle}
                        </span>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-[11px] text-slate-500">
                    Seller prefers in-app Protected Checkout (direct contact hidden).
                  </p>
                )}
              </div>

              {/* Availability Status Notice (SOLD / Pending) */}
              {product.availabilityState === "SOLD" && (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700 font-semibold">
                  SOLD &bull; This item has already been purchased and will be removed from listings after 3 days.
                </div>
              )}
              {product.availabilityState === "PENDING" && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800 font-semibold">
                  Payment Pending &bull; Another student has an active pending payment for this item.
                </div>
              )}

              {/* Action Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                {product.allowInAppP2P !== false && (
                  <button
                    type="button"
                    disabled={product.availabilityState !== "AVAILABLE"}
                    onClick={() => setIsCheckoutOpen(true)}
                    className="h-11 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <ShoppingBag className="h-4 w-4" />{" "}
                    {product.availabilityState === "SOLD"
                      ? "Sold Out"
                      : product.availabilityState === "PENDING"
                      ? "Payment Pending"
                      : "Buy Now"}
                  </button>
                )}

                {product.isExchangeEligible !== false && (
                  <button
                    type="button"
                    disabled={product.availabilityState !== "AVAILABLE"}
                    onClick={() => setIsExchangeOpen(true)}
                    className="h-11 rounded-full bg-[#EFF6FF] hover:bg-[#DBEAFE] border border-blue-200 text-[#1D4ED8] font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <ArrowLeftRight className="h-4 w-4 text-[#2563EB]" /> Swap Item
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Modern E-Commerce Related Products Section Below Product View */}
        {suggestedProducts.length > 0 && (
          <section aria-label="You May Also Like" className="border-t border-slate-200/80 pt-8">
            <div className="flex items-center justify-between gap-4 mb-5">
              <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
                You May Also Like
              </h2>
              <Link
                href="/#products"
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-[#F97316] transition"
              >
                <span>Browse all</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {suggestedProducts.map((item) => (
                <Link
                  key={item.id}
                  href={`/products/${item.id}`}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white transition hover:border-slate-300 hover:shadow-sm"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = DEFAULT_FALLBACK_IMG;
                      }}
                    />
                  </div>
                  <div className="p-3.5 flex flex-1 flex-col justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-medium text-slate-400 truncate">
                        {item.condition} · {item.location}
                      </p>
                      <h3 className="mt-1 line-clamp-1 text-xs sm:text-sm font-bold text-slate-900 group-hover:text-[#F97316] transition">
                        {item.title}
                      </h3>
                    </div>
                    <p className="text-sm font-extrabold text-slate-900">
                      ETB {item.price.toLocaleString()}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      {isCheckoutOpen && (
        <EscrowCheckoutModal
          isOpen={isCheckoutOpen}
          onClose={() => setIsCheckoutOpen(false)}
          product={{
            id: product.id,
            title: product.title,
            price: product.price,
            campus: product.campus,
            sellerName: product.seller.name,
          }}
        />
      )}

      {isExchangeOpen && (
        <ExchangeProposalModal
          isOpen={isExchangeOpen}
          onClose={() => setIsExchangeOpen(false)}
          targetProduct={{
            id: product.id,
            title: product.title,
            price: product.price,
            campus: product.campus,
            sellerName: product.seller.name,
          }}
        />
      )}

      {isMapOpen && (
        <CampusMapModal
          isOpen={isMapOpen}
          onClose={() => setIsMapOpen(false)}
          initialCampusId={product.campus}
        />
      )}

      <Footer />
    </div>
  );
}
