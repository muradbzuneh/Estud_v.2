"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ShieldCheck,
  MapPin,
  Star,
  Clock,
  CheckCircle2,
  ArrowLeftRight,
  Heart,
  Share2,
  Lock,
  ChevronRight,
  GraduationCap,
  Sparkles,
  Info,
  BadgeCheck,
  MessageSquare,
  Building2,
  Check,
  Phone,
  Copy,
} from "lucide-react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { ProductGallery } from "@/components/product-gallery";
import { EscrowCheckoutModal } from "@/components/escrow-checkout-modal";
import { ExchangeProposalModal } from "@/components/exchange-proposal-modal";
import { CampusMapModal } from "@/components/campus-map-modal";
import { trpc } from "@/trpc/client";

const FALLBACK_CATALOG: Record<string, any> = {
  "prod-1": {
    id: "prod-1",
    title: "HP Laptop 15 Core i5 (16GB RAM, 512GB SSD)",
    category: "Electronics & Computing",
    price: 18000,
    originalPrice: 22000,
    condition: "Used • Like New",
    campus: "Addis Ababa University (4 Kilo)",
    createdAt: "Today",
    seller: {
      name: "Abel Kassa",
      avatar: "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205486/estud/products/rxwxchigrz0dw3njh8ig.jpg",
      university: "AAU",
      department: "Software Engineering",
      rating: 4.9,
      completedOrders: 14,
    },
    images: [
      { id: "1", imageUrl: "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205480/estud/products/i1rk4m8ywq8mccyfzuv1.jpg", isPrimary: true },
      { id: "2", imageUrl: "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205483/estud/products/vmgc9gbcyr8x8w2sej01.jpg" },
    ],
    description: "Fast 11th Gen Intel Core i5 laptop with 16GB RAM, 512GB NVMe SSD, and 4-5 hour battery life. Ideal for coding, MATLAB, and CAD.",
    specs: [
      { label: "Processor", value: "Intel Core i5 (up to 4.2 GHz)" },
      { label: "RAM", value: "16GB DDR4" },
      { label: "Storage", value: "512GB NVMe SSD" },
      { label: "Battery", value: "4-5 hours backup" },
    ],
  },
  "prod-2": {
    id: "prod-2",
    title: "Wireless Earbuds with Noise Cancellation",
    category: "Phones & Accessories",
    price: 2500,
    originalPrice: 3500,
    condition: "New • Sealed",
    campus: "Addis Ababa (AAiT)",
    createdAt: "Today",
    seller: {
      name: "Meron Tadesse",
      avatar: "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205486/estud/products/rxwxchigrz0dw3njh8ig.jpg",
      university: "AAiT",
      department: "Electrical Engineering",
      rating: 4.8,
      completedOrders: 9,
    },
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
    price: 600,
    originalPrice: 900,
    condition: "Used • Good",
    campus: "Hawassa University",
    createdAt: "Yesterday",
    seller: {
      name: "Dawit Bekele",
      avatar: "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205486/estud/products/rxwxchigrz0dw3njh8ig.jpg",
      university: "HU",
      department: "Civil Engineering",
      rating: 4.9,
      completedOrders: 11,
    },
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
    price: 1200,
    originalPrice: 1500,
    condition: "New",
    campus: "Mekelle University",
    createdAt: "Today",
    seller: {
      name: "Hanna Gebre",
      avatar: "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205486/estud/products/rxwxchigrz0dw3njh8ig.jpg",
      university: "MU",
      department: "Computer Science",
      rating: 4.7,
      completedOrders: 7,
    },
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
    price: 2800,
    originalPrice: 3200,
    condition: "Used • Like New",
    campus: "Addis Ababa (AAU 4 Kilo)",
    createdAt: "Today",
    seller: {
      name: "Yonas Girma",
      avatar: "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205486/estud/products/rxwxchigrz0dw3njh8ig.jpg",
      university: "AAU",
      department: "Mathematics",
      rating: 4.9,
      completedOrders: 16,
    },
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
    price: 4500,
    originalPrice: 5800,
    condition: "Used • Excellent",
    campus: "Addis Ababa (6 Kilo)",
    createdAt: "Today",
    seller: {
      name: "Biniyam Alemu",
      avatar: "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205486/estud/products/rxwxchigrz0dw3njh8ig.jpg",
      university: "AAU",
      department: "Economics",
      rating: 4.8,
      completedOrders: 5,
    },
    images: [
      { id: "1", imageUrl: "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205489/estud/products/z6mrlwgjlclokysolrdg.jpg", isPrimary: true },
    ],
    description: "Compact wooden dorm study table paired with a breathable lumbar-support mesh desk chair. Easy pickup near 6 Kilo main gate.",
    specs: [
      { label: "Included", value: "Desk + Mesh Chair" },
      { label: "Pickup", value: "6 Kilo Main Gate" },
    ],
  },
  "prod-7": {
    id: "prod-7",
    title: "Adjustable Dumbbells Set (20KG)",
    category: "Sports & Fitness",
    price: 2400,
    originalPrice: 3200,
    condition: "Used • Like New",
    campus: "ASTU (Adama)",
    createdAt: "Today",
    seller: {
      name: "Nahom Tesfaye",
      avatar: "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205486/estud/products/rxwxchigrz0dw3njh8ig.jpg",
      university: "ASTU",
      department: "Mechanical Engineering",
      rating: 4.8,
      completedOrders: 8,
    },
    images: [
      { id: "1", imageUrl: "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205491/estud/products/toucxz480xisroboew86.jpg", isPrimary: true },
    ],
    description: "Complete 20kg adjustable spin-lock dumbbell pair with solid steel bar, anti-slip grip, and durable plates suitable for dorm workouts.",
    specs: [
      { label: "Total Weight", value: "20 KG Pair" },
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
  const [activeTab, setActiveTab] = useState<"details" | "inspection" | "seller">("details");

  const settingsQuery = trpc.finance.getPlatformSettings.useQuery();

  // Query DB product
  const dbProductQuery = trpc.products.getById.useQuery(
    { id: productId },
    { enabled: Boolean(productId) && productId.includes("-") && productId.length > 20 }
  );

  const dbProd = dbProductQuery.data;

  // Build unified product object
  const product = dbProd
    ? {
        id: dbProd.id,
        title: dbProd.title,
        category: dbProd.category?.name || "Marketplace Item",
        price: parseFloat(dbProd.publishedPrice || dbProd.approvedItemValue || dbProd.proposedPrice || "0"),
        originalPrice: Math.round(parseFloat(dbProd.approvedItemValue || dbProd.proposedPrice || "0") * 1.15),
        condition:
          dbProd.condition === "NEW"
            ? "Brand New • Sealed"
            : dbProd.condition === "LIKE_NEW"
            ? "Used • Like New"
            : "Used • Good",
        campus: dbProd.campus?.name || "Addis Ababa University",
        createdAt: new Date(dbProd.createdAt).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
        showSellerContact: Boolean((dbProd as any).showSellerContact),
        sellerContactPhone: (dbProd as any).sellerContactPhone as string | null,
        sellerContactHandle: (dbProd as any).sellerContactHandle as string | null,
        sellerContactAddress: (dbProd as any).sellerContactAddress as string | null,
        allowInAppP2P: (dbProd as any).allowInAppP2P !== false,
        sellerVerified: (dbProd as any).seller?.credentials?.kycStatus === "VERIFIED",
        seller: {
          name: (dbProd as any).seller?.profile?.fullName || (dbProd as any).seller?.name || "Campus Student",
          avatar: (dbProd as any).seller?.image || "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205486/estud/products/rxwxchigrz0dw3njh8ig.jpg",
          university: (dbProd as any).seller?.profile?.institution?.shortCode || "AAU",
          department:
            (dbProd as any).seller?.credentials?.kycStatus === "VERIFIED"
              ? "Verified KYC Trader"
              : "Campus Student",
          rating: 4.9,
          completedOrders: 12,
        },
        images:
          dbProd.images && dbProd.images.length > 0
            ? dbProd.images.map((img: any) => ({
                id: img.id,
                imageUrl: img.imageUrl,
                isPrimary: img.isPrimary,
              }))
            : [{ id: "1", imageUrl: "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205480/estud/products/i1rk4m8ywq8mccyfzuv1.jpg", isPrimary: true }],
        description: dbProd.description,
        specs: [
          { label: "Item Condition", value: dbProd.condition },
          { label: "Campus Location", value: dbProd.campus?.name || "Campus Gate Hub" },
          { label: "Exchange / Barter", value: dbProd.isExchangeEligible ? "Open for trade" : "Cash purchase only" },
        ],
      }
    : FALLBACK_CATALOG[productId] || {
        ...FALLBACK_CATALOG["prod-1"],
        id: productId,
        title: `Campus Item (${productId})`,
      };

  const escrowFeeType = settingsQuery.data?.escrowFeeType === "FIXED" ? "FIXED" : "PERCENTAGE";
  const escrowFeeValue = Number(settingsQuery.data?.escrowFeeValue ?? 0);
  const escrowFee =
    escrowFeeType === "FIXED"
      ? Number(escrowFeeValue.toFixed(2))
      : Number(((product.price * escrowFeeValue) / 100).toFixed(2));

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900 transition-colors duration-200">
      <Navbar />

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-6">
        {/* Compact Breadcrumb */}
        <nav className="flex items-center gap-2 text-xs text-slate-500 mb-4 overflow-x-auto">
          <Link href="/" className="hover:text-brand-600 transition">Marketplace</Link>
          <ChevronRight className="h-3 w-3 text-slate-400" />
          <span className="text-slate-600">{product.category}</span>
          <ChevronRight className="h-3 w-3 text-slate-400" />
          <span className="text-slate-900 font-medium truncate max-w-xs">{product.title}</span>
        </nav>

        {/* Modern Clean 2-Column Product Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Left Column: Compact Gallery & Specs */}
          <div className="md:col-span-7 space-y-4">
            <ProductGallery images={product.images} title={product.title} />

            {/* Escrow 48h SafeTrade Protection Pill */}
            <div className="rounded-2xl border border-brand-500/20 bg-brand-50/40 p-4">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white shadow-xs">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <h3 className="text-xs font-bold text-slate-900">
                    Direct Deal or Optional P2P SafeTrade Escrow
                  </h3>
                  <p className="mt-0.5 text-[11px] text-slate-600 leading-relaxed">
                    Meet near <span className="font-semibold text-slate-900">{product.campus}</span> or use optional in-app P2P SafeTrade where funds are held safely until mutual handover PIN confirmation.
                  </p>
                  <div className="mt-2 flex flex-wrap gap-3 text-[11px] font-semibold text-brand-700">
                    <span className="flex items-center gap-1"><Check className="h-3.5 w-3.5" /> 0% Buyer Markup</span>
                    <span className="flex items-center gap-1"><Check className="h-3.5 w-3.5" /> PIN &amp; Dispute Protection</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Clean Details Tabs */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
              <div className="flex border-b border-slate-100 pb-2.5 gap-5 text-xs font-semibold">
                <button
                  onClick={() => setActiveTab("details")}
                  className={`pb-1.5 transition ${
                    activeTab === "details"
                      ? "text-brand-600 border-b-2 border-brand-600"
                      : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  Description & Specs
                </button>
                <button
                  onClick={() => setActiveTab("inspection")}
                  className={`pb-1.5 transition ${
                    activeTab === "inspection"
                      ? "text-brand-600 border-b-2 border-brand-600"
                      : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  Campus Handover
                </button>
                <button
                  onClick={() => setActiveTab("seller")}
                  className={`pb-1.5 transition ${
                    activeTab === "seller"
                      ? "text-brand-600 border-b-2 border-brand-600"
                      : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  Seller Profile
                </button>
              </div>

              <div className="pt-4">
                {activeTab === "details" && (
                  <div className="space-y-3">
                    <p className="text-sm text-slate-600 leading-relaxed font-normal whitespace-pre-line">
                      {product.description || "Verified pre-owned campus item in excellent working condition."}
                    </p>
                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                      {product.specs?.map((spec: any, idx: number) => (
                        <div key={idx} className="p-2 rounded-lg bg-slate-50 text-xs">
                          <span className="text-muted-foreground block text-[10px]">{spec.label}</span>
                          <span className="font-semibold text-foreground">{spec.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeTab === "inspection" && (
                  <div className="text-xs text-slate-600 space-y-2">
                    <p>Meet at the official <span className="font-semibold text-foreground">{product.campus}</span> Bekise partner desk.</p>
                    <p className="text-muted-foreground">Campus representatives assist in package inspection before PIN entry.</p>
                  </div>
                )}

                {activeTab === "seller" && (
                  <div className="flex items-center gap-3 pt-1">
                    <img src={product.seller.avatar} alt={product.seller.name} className="h-10 w-10 rounded-full object-cover" />
                    <div>
                      <div className="text-xs font-bold text-foreground">{product.seller.name}</div>
                      <div className="text-[11px] text-muted-foreground">{product.seller.university} · {product.seller.completedOrders} trades completed</div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Pricing & Purchase Actions */}
          <div className="md:col-span-5 space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 text-[11px] font-semibold">
                    {product.condition}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsMapOpen(true)}
                    className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-brand-600 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200/60 transition cursor-pointer"
                    title="View Campus SafeTrade Hub on Google Map"
                  >
                    <MapPin className="h-3.5 w-3.5 text-brand-600" />
                    <span className="font-medium underline underline-offset-2">{product.campus}</span>
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  </button>
                </div>

                <h1 className="text-lg font-bold text-slate-900 mt-2 leading-snug">
                  {product.title}
                </h1>
              </div>

              {/* Price Block */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-black text-brand-600">
                    ETB {product.price.toLocaleString()}
                  </span>
                  {product.originalPrice && product.originalPrice > product.price && (
                    <span className="text-xs text-slate-400 line-through">
                      ETB {product.originalPrice.toLocaleString()}
                    </span>
                  )}
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>In-App P2P Escrow Fee:</span>
                  <span className="font-semibold text-emerald-600">
                    {escrowFee <= 0 ? "ETB 0 (Buyer pays item price only)" : `+ETB ${escrowFee.toLocaleString()}`}
                  </span>
                </div>
              </div>

              {/* Optional Seller Contact Card (Jiji style) */}
              {product.showSellerContact && (product.sellerContactPhone || product.sellerContactHandle) ? (
                <div className="p-3.5 rounded-xl border border-brand-500/25 bg-brand-50/30 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 text-brand-600" />
                      Seller Direct Contact
                    </span>
                    <span className="text-[10px] text-slate-500">Optional Direct Deal</span>
                  </div>
                  {product.sellerContactPhone && (
                    <div className="flex items-center justify-between gap-2 bg-white rounded-lg px-3 py-2 border border-slate-200/70">
                      <a
                        href={`tel:${product.sellerContactPhone}`}
                        className="font-mono font-bold text-brand-600 hover:underline"
                      >
                        {product.sellerContactPhone}
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(product.sellerContactPhone!);
                          setCopiedContact(true);
                          setTimeout(() => setCopiedContact(false), 2000);
                        }}
                        className="text-[11px] font-semibold text-slate-500 hover:text-foreground inline-flex items-center gap-1"
                      >
                        {copiedContact ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                        {copiedContact ? "Copied" : "Copy"}
                      </button>
                    </div>
                  )}
                  {product.sellerContactHandle && (
                    <div className="text-[11px] text-slate-600 flex items-center gap-1.5">
                      <MessageSquare className="h-3.5 w-3.5 text-brand-500" />
                      <span>Telegram / WhatsApp: <strong className="text-foreground">{product.sellerContactHandle}</strong></span>
                    </div>
                  )}
                  {product.sellerContactAddress && (
                    <div className="text-[11px] text-slate-600 flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-brand-500" />
                      <span>Address: <strong className="text-foreground">{product.sellerContactAddress}</strong></span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/60 text-[11px] text-slate-500">
                  Seller contact is hidden — trade securely via In-App P2P SafeTrade below.
                </div>
              )}

              {/* Action Buttons */}
              <div className="space-y-2.5 pt-1">
                {product.allowInAppP2P !== false && (
                  <button
                    onClick={() => setIsCheckoutOpen(true)}
                    className="w-full h-11 rounded-full bg-[#F97316] hover:bg-[#EA580C] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-orange-500/20 transition cursor-pointer"
                  >
                    <Lock className="h-4 w-4" /> Buy via In-App P2P SafeTrade
                  </button>
                )}

                <button
                  onClick={() => setIsExchangeOpen(true)}
                  className="w-full h-11 rounded-full bg-[#EFF6FF] hover:bg-[#DBEAFE] border border-blue-200/80 text-[#1D4ED8] font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5 text-[#2563EB]" /> Propose Student Item Exchange
                </button>
              </div>

              {/* Seller Trust Box */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2.5">
                  <div className="h-8 w-8 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center text-xs">
                    {product.seller.name.charAt(0)}
                  </div>
                  <div>
                    <span className="font-semibold text-foreground flex items-center gap-1">
                      {product.seller.name}
                      {product.sellerVerified && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-brand-600">
                          <BadgeCheck className="h-3.5 w-3.5" /> Verified
                        </span>
                      )}
                    </span>
                    <span className="text-[11px] text-muted-foreground">{product.seller.university}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1 text-amber-500 font-bold text-xs">
                  <Star className="h-3.5 w-3.5 fill-current" />
                  <span>{product.seller.rating}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Escrow Checkout Modal */}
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

      {/* Exchange Proposal Modal */}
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

      {/* Interactive Google Map Campus Hub Modal */}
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
