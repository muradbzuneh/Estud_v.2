"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Menu,
  Bell,
  Search,
  SlidersHorizontal,
  LayoutGrid,
  BookOpen,
  Laptop,
  Smartphone,
  Shirt,
  Dumbbell,
  MoreHorizontal,
  Star,
  MapPin,
  Heart,
  ShoppingBag,
  Home,
  Compass,
  Plus,
  Clock,
  User,
  GraduationCap,
  ArrowRight,
  ShieldCheck,
  ChevronRight,
  CheckCircle2,
} from "lucide-react";
import { BekiseLogo } from "@/components/bekise-logo";
import { EscrowCheckoutModal } from "@/components/escrow-checkout-modal";
import { useLanguage } from "@/components/language-context";
import { LanguageToggle } from "@/components/language-toggle";

const MOBILE_CATEGORIES = [
  { id: "all", name: "All", icon: LayoutGrid },
  { id: "books", name: "Books", icon: BookOpen },
  { id: "laptops", name: "Laptops", icon: Laptop },
  { id: "phones", name: "Phones", icon: Smartphone },
  { id: "fashion", name: "Fashion", icon: Shirt },
  { id: "sports", name: "Sports", icon: Dumbbell },
  { id: "more", name: "More", icon: MoreHorizontal },
];

const MOBILE_PRODUCTS = [
  {
    id: "mob-1",
    title: "Laptop i5 11th Gen",
    description: "Fast 11th Gen Intel Core i5 laptop with 16GB RAM, 512GB NVMe SSD, and long battery life.",
    category: "laptops",
    condition: "Used • Like New",
    price: 18000,
    originalPrice: 22000,
    rating: 4.8,
    reviewCount: 120,
    badge: "Best Seller",
    location: "Addis Ababa",
    imageUrl: "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205480/estud/products/i1rk4m8ywq8mccyfzuv1.jpg",
  },
  {
    id: "mob-2",
    title: "Wireless Earbuds",
    description: "Active noise-cancelling Bluetooth earbuds with 24h USB-C charging case and clear call mic.",
    category: "phones",
    condition: "New",
    price: 2500,
    originalPrice: 3500,
    rating: 4.7,
    reviewCount: 95,
    badge: "Popular",
    location: "Addis Ababa",
    imageUrl: "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205483/estud/products/vmgc9gbcyr8x8w2sej01.jpg",
  },
  {
    id: "mob-3",
    title: "Calculus Textbook",
    description: "Clean hardcover engineering calculus textbook with complete worked examples and problem sets.",
    category: "books",
    condition: "Used • Good",
    price: 600,
    originalPrice: 900,
    rating: 4.9,
    reviewCount: 64,
    badge: "New",
    location: "Hawassa",
    imageUrl: "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205482/estud/products/gm1mw2kvp0cdxfh0e6ib.jpg",
  },
  {
    id: "mob-4",
    title: "School Backpack",
    description: "Waterproof campus backpack with padded 15.6-inch laptop sleeve and breathable straps.",
    category: "fashion",
    condition: "New",
    price: 1200,
    originalPrice: 1500,
    rating: 4.6,
    reviewCount: 78,
    badge: "20% OFF",
    location: "Mekelle",
    imageUrl: "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205485/estud/products/epqmnjm8x3mmsx90yx6f.jpg",
  },
  {
    id: "mob-5",
    title: "Gym Dumbbells Set (20KG)",
    description: "Adjustable 20kg spin-lock dumbbell pair with solid steel bars for dorm room fitness.",
    category: "sports",
    condition: "Used • Like New",
    price: 2100,
    originalPrice: 2800,
    rating: 4.8,
    reviewCount: 35,
    badge: "Popular",
    location: "ASTU (Adama)",
    imageUrl: "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205491/estud/products/toucxz480xisroboew86.jpg",
  },
  {
    id: "mob-6",
    title: "Casio fx-991EX Calculator",
    description: "Original Casio ClassWiz scientific calculator with natural textbook display and slide cover.",
    category: "laptops",
    condition: "Used • Like New",
    price: 2800,
    originalPrice: 3200,
    rating: 4.9,
    reviewCount: 142,
    badge: "Best Seller",
    location: "AAU (4 Kilo)",
    imageUrl: "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205488/estud/products/d0oj33bk0mas5z7m8kws.jpg",
  },
];

export default function MobileAppSimulatorPage() {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<"home" | "explore" | "sell" | "activity" | "profile">("home");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [favorites, setFavorites] = useState<Record<string, boolean>>({});
  const [selectedProduct, setSelectedProduct] = useState<typeof MOBILE_PRODUCTS[0] | null>(null);
  const [showDrawer, setShowDrawer] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showFilterModal, setShowFilterModal] = useState(false);

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const filteredProducts = MOBILE_PRODUCTS.filter((item) => {
    const matchesCategory =
      selectedCategory === "all" ||
      selectedCategory === "more" ||
      item.category === selectedCategory;

    const matchesSearch =
      !searchQuery.trim() ||
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.location.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesCategory && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-[#F5F7FB] flex flex-col items-center justify-center p-4 sm:p-8">
      {/* Top Banner Navigation back to Web */}
      <div className="w-full max-w-4xl flex flex-wrap items-center justify-between gap-3 text-slate-900 mb-6">
        <div className="flex items-center gap-2.5">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full bg-white border border-slate-200 px-4 py-2 text-xs font-bold text-[#0A2458] hover:bg-slate-50 transition shadow-xs"
          >
            &larr; Return to Marketplace
          </Link>
          <Link
            href={"/download" as any}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#F97316] hover:bg-[#EA580C] px-4 py-2 text-xs font-black text-white shadow-md shadow-orange-500/20 transition"
          >
            <span>Download APK v2.5.1</span>
          </Link>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>Interactive Bekise Mobile Simulator (iOS / Android)</span>
        </div>
      </div>

      {/* Smartphone Device Frame matching Image 3 Mobile Mockup */}
      <div className="relative w-full max-w-[390px] h-[820px] rounded-[52px] bg-white border-[10px] border-slate-800 shadow-2xl overflow-hidden flex flex-col">
        {/* iOS Dynamic Island / Status Bar */}
        <div className="h-10 w-full bg-white flex items-center justify-between px-6 pt-2 select-none shrink-0 z-30">
          <span className="text-xs font-bold text-slate-900">9:41</span>
          <div className="h-4 w-28 bg-slate-950 rounded-full mx-auto" />
          <div className="flex items-center gap-1.5 text-slate-900">
            <span className="text-[10px] font-bold">5G</span>
            <div className="h-2.5 w-4 border border-slate-900 rounded-sm p-0.5">
              <div className="h-full w-full bg-slate-900 rounded-2xs" />
            </div>
          </div>
        </div>

        {/* Top Header matching Mockup */}
        <div className="flex items-center justify-between px-4 py-3 bg-white border-b border-slate-100 shrink-0 relative">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowDrawer(!showDrawer)}
              className="p-1 text-slate-800 hover:text-brand-600 transition"
              aria-label="Open menu drawer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <BekiseLogo size={28} showText={true} />
          </div>

          <div className="flex items-center gap-2">
            <LanguageToggle />
            <button
              type="button"
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative p-1 text-slate-700 hover:text-brand-600 transition"
              aria-label="Open notifications"
            >
              <Bell className="h-5 w-5" />
              <span className="absolute top-0 right-0 h-4 w-4 rounded-full bg-rose-500 text-[9px] font-bold text-white flex items-center justify-center">
                2
              </span>
            </button>

            <Link
              href="/auth"
              className="h-8 w-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-700 border border-slate-200 hover:text-brand-600 transition"
              aria-label="Account"
            >
              <User className="h-4 w-4" />
            </Link>
          </div>

          {/* In-Frame Notifications Dropdown */}
          {showNotifications && (
            <div className="absolute top-full right-3 mt-1 w-64 rounded-2xl bg-white p-3 shadow-2xl border border-slate-100 z-50 text-xs animate-in fade-in">
              <div className="flex items-center justify-between font-bold text-slate-900 border-b border-slate-100 pb-1.5 mb-2">
                <span>Alerts</span>
                <span className="text-[10px] text-emerald-600">2 New</span>
              </div>
              <div className="space-y-2">
                <div className="rounded-xl bg-brand-50/70 p-2 text-[11px]">
                  <p className="font-bold text-brand-900">Pickup PIN Ready</p>
                  <p className="text-slate-600 mt-0.5">Order #EST-84920 ready at AAU 4-Kilo hub.</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-2 text-[11px]">
                  <p className="font-bold text-slate-800">New Exchange Offer</p>
                  <p className="text-slate-600 mt-0.5">Yohannes offered a laptop trade.</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* In-Frame Drawer Overlay */}
        {showDrawer && (
          <div className="absolute inset-0 z-40 bg-slate-950/40 backdrop-blur-xs flex">
            <div className="w-3/4 max-w-[280px] bg-white h-full p-4 shadow-2xl flex flex-col justify-between animate-in slide-in-from-left duration-200">
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <BekiseLogo size={24} showText={true} />
                  <button
                    type="button"
                    onClick={() => setShowDrawer(false)}
                    className="p-1 text-slate-400 hover:text-slate-700"
                  >
                    ✕
                  </button>
                </div>

                <div className="space-y-1 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("home");
                      setSelectedCategory("all");
                      setShowDrawer(false);
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl text-brand-600 bg-brand-50 font-bold"
                  >
                    Home Marketplace
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("explore");
                      setShowDrawer(false);
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl text-slate-700 hover:bg-slate-50"
                  >
                    Campuses & Hubs
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("activity");
                      setShowDrawer(false);
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl text-slate-700 hover:bg-slate-50"
                  >
                    Escrow & PIN Tracker
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("sell");
                      setShowDrawer(false);
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl text-emerald-700 hover:bg-emerald-50 font-bold"
                  >
                    Sell Items (0% Fee)
                  </button>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 text-[11px] text-slate-500">
                <p className="font-bold text-slate-700">Bekise Campus Network</p>
                <p>AAU • ASTU • Hawassa • Jimma</p>
              </div>
            </div>
            <div className="flex-1" onClick={() => setShowDrawer(false)} />
          </div>
        )}

        {/* Scrollable Mobile Body */}
        <div className="flex-1 overflow-y-auto no-scrollbar pb-20">
          {activeTab === "home" && (
            <div className="p-4 space-y-4">
              {/* Hero Card with Blue Stationery Background & 3D Backpack */}
              <div
                className="relative rounded-3xl p-4 border border-blue-400/30 overflow-hidden text-white bg-[#0d2b52] bg-cover bg-center shadow-lg"
                style={{ backgroundImage: "url('/images/school-supplies-bg.jpg')" }}
              >
                <div className="absolute inset-0 bg-blue-950/35 pointer-events-none" />
                <div className="relative z-10 max-w-[62%]">
                  <div className="inline-flex items-center gap-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 px-2.5 py-0.5 text-[10px] font-bold text-white mb-2">
                    <GraduationCap className="h-3 w-3 text-amber-300" />
                    Student Marketplace
                  </div>
                  <h2 className="text-base font-black text-white leading-tight">
                    Buy, Sell and <br />
                    Exchange with <br />
                    <span className="bg-clip-text text-transparent bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-400 font-black">Confidence.</span>
                  </h2>
                  <p className="text-[10px] text-blue-100/90 mt-1 leading-snug">
                    A trusted marketplace for students to find great deals on educational items.
                  </p>
                  <div className="mt-3 flex flex-col gap-1.5">
                    <a
                      href="#mobile-grid"
                      className="inline-flex items-center justify-center gap-1 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 px-3.5 py-1.5 text-[11px] font-extrabold shadow-sm"
                    >
                      Explore Marketplace <ArrowRight className="h-3 w-3" />
                    </a>
                    <Link
                      href="/sell"
                      className="inline-flex items-center justify-center rounded-full border border-white/30 bg-white/10 backdrop-blur-md px-3.5 py-1 text-[11px] font-bold text-white hover:bg-white/20"
                    >
                      Start Selling
                    </Link>
                  </div>
                </div>

                {/* Right Hero Student 3D Backpack Photo */}
                <div className="absolute right-2 top-3 bottom-3 w-32 rounded-2xl overflow-hidden border border-white/30 bg-white/95 p-1 shadow-md flex items-center justify-center">
                  <img
                    src="/images/student-backpack-3d.jpg"
                    alt="Student 3D Backpack"
                    className="h-full w-full object-contain"
                  />
                </div>
              </div>

              {/* Search Bar matching Image 3 */}
              <div className="relative flex items-center">
                <Search className="absolute left-3.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search for books, laptops, phones..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-9 text-xs font-medium focus:border-brand-600 focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowFilterModal(!showFilterModal)}
                  className={`absolute right-2.5 p-1 rounded-lg border transition ${
                    showFilterModal ? "bg-brand-600 border-brand-600 text-white" : "bg-white border-slate-200 text-slate-600"
                  }`}
                  aria-label="Filter campus hubs"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Campus Filter Modal Chips */}
              {showFilterModal && (
                <div className="rounded-2xl bg-brand-50/70 p-3 border border-brand-100 space-y-2 animate-in fade-in">
                  <div className="flex items-center justify-between text-[11px] font-bold text-brand-900">
                    <span>Filter by Campus Hub</span>
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="text-[10px] text-brand-600 underline"
                    >
                      Clear
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {["All Campuses", "Addis Ababa", "Hawassa", "Mekelle", "ASTU"].map((campus) => (
                      <button
                        key={campus}
                        type="button"
                        onClick={() => {
                          setSearchQuery(campus === "All Campuses" ? "" : campus);
                          setShowFilterModal(false);
                        }}
                        className="rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold text-slate-700 border border-slate-200 hover:bg-brand-600 hover:text-white transition"
                      >
                        {campus}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Category Squircle Carousel */}
              <div className="flex items-center gap-3 overflow-x-auto no-scrollbar py-1">
                {MOBILE_CATEGORIES.map((cat) => {
                  const Icon = cat.icon;
                  const isSelected = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedCategory(cat.id)}
                      className="flex flex-col items-center gap-1 shrink-0"
                    >
                      <div
                        className={`h-12 w-12 rounded-2xl flex items-center justify-center border transition ${
                          isSelected
                            ? "bg-brand-50 border-brand-600 text-brand-700 shadow-sm"
                            : "bg-slate-50 border-slate-200 text-slate-600"
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className={`text-[10px] font-bold ${isSelected ? "text-brand-600" : "text-slate-600"}`}>
                        {cat.name}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Section Header: Featured for Students */}
              <div id="mobile-grid" className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-1.5">
                  <span className="h-3 w-1 rounded-full bg-amber-500" />
                  <h3 className="text-xs font-black text-slate-900">Featured for Students</h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory("all");
                    setSearchQuery("");
                  }}
                  className="text-[11px] font-bold text-brand-600 flex items-center gap-0.5 hover:underline"
                >
                  View All <ChevronRight className="h-3 w-3" />
                </button>
              </div>

              {/* 2-Column Product Grid */}
              <div className="grid grid-cols-2 gap-3">
                {filteredProducts.map((item) => (
                  <div
                    key={item.id}
                    className="relative rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs"
                  >
                    {/* Image */}
                    <div className="relative aspect-square w-full bg-slate-100">
                      <img src={item.imageUrl} alt={item.title} className="h-full w-full object-cover" />
                      {item.badge && (
                        <span className="absolute top-2 left-2 rounded-full bg-blue-600 text-white text-[8px] font-extrabold px-2 py-0.5">
                          {item.badge}
                        </span>
                      )}
                      <button
                        onClick={() => toggleFavorite(item.id)}
                        className={`absolute top-2 right-2 h-6 w-6 rounded-full bg-white/90 backdrop-blur flex items-center justify-center ${
                          favorites[item.id] ? "text-rose-500" : "text-slate-400"
                        }`}
                      >
                        <Heart className={`h-3.5 w-3.5 ${favorites[item.id] ? "fill-rose-500" : ""}`} />
                      </button>
                    </div>

                    {/* Content */}
                    <div className="p-2.5 space-y-1">
                      <div className="text-[9px] font-bold text-brand-700">{item.condition}</div>
                      <h4 className="text-[11px] font-black text-slate-900 truncate">{item.title}</h4>
                      {item.description && (
                        <p className="text-[10px] leading-snug text-slate-500 line-clamp-2">
                          {item.description}
                        </p>
                      )}
                      <div className="flex items-baseline gap-1">
                        <span className="text-xs font-black text-slate-900">ETB {item.price.toLocaleString()}</span>
                        {item.originalPrice && (
                          <span className="text-[9px] text-slate-400 line-through">ETB {item.originalPrice.toLocaleString()}</span>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <div className="flex items-center gap-1 text-[10px] text-slate-600">
                          <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
                          <span className="font-bold">{item.rating}</span>
                        </div>

                        <button
                          onClick={() => setSelectedProduct(item)}
                          className="h-6 w-6 rounded-lg bg-brand-50 text-brand-700 flex items-center justify-center hover:bg-brand-600 hover:text-white transition"
                        >
                          <ShoppingBag className="h-3 w-3" />
                        </button>
                      </div>

                      <div className="flex items-center gap-1 text-[9px] text-slate-400 pt-0.5">
                        <MapPin className="h-2.5 w-2.5" />
                        <span>{item.location}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "explore" && (
            <div className="p-4 space-y-4">
              <div className="text-center space-y-1 py-2">
                <Compass className="h-8 w-8 text-brand-600 mx-auto" />
                <h3 className="text-sm font-black text-slate-900">Explore Ethiopian Campuses</h3>
                <p className="text-[11px] text-slate-500">Select your campus hub to view student listings nearby.</p>
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                {[
                  { name: "Addis Ababa University (4 Kilo)", tag: "Addis Ababa", count: "148 items" },
                  { name: "AAU AAiT (5 Kilo Campus)", tag: "Addis Ababa", count: "92 items" },
                  { name: "Hawassa University (Main Campus)", tag: "Hawassa", count: "64 items" },
                  { name: "ASTU (Adama Science & Tech)", tag: "ASTU", count: "51 items" },
                  { name: "Mekelle University (Arid Campus)", tag: "Mekelle", count: "38 items" },
                ].map((camp, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setSearchQuery(camp.tag);
                      setActiveTab("home");
                    }}
                    className="flex items-center justify-between p-3 rounded-2xl border border-slate-200 bg-white hover:border-brand-600 hover:bg-brand-50/40 transition text-left"
                  >
                    <div>
                      <p className="text-xs font-bold text-slate-900">{camp.name}</p>
                      <p className="text-[10px] text-slate-500">{camp.count}</p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeTab === "sell" && (
            <div className="p-6 text-center space-y-4">
              <div className="h-16 w-16 rounded-3xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto shadow-sm">
                <Plus className="h-8 w-8 stroke-[2.5]" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">List an Item (0% Seller Fee)</h3>
                <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                  Take photos of your textbooks, laptop, or dorm items. All seller proceeds are 100% yours.
                </p>
              </div>
              <Link
                href="/sell"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-600 text-white px-6 py-2.5 text-xs font-bold shadow-md hover:bg-emerald-700 transition"
              >
                Open Full Seller Studio <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}

          {activeTab === "activity" && (
            <div className="p-4 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-900">SafeTrade Escrow Activity</h3>
                <span className="text-[10px] font-bold text-brand-600 bg-brand-50 px-2 py-0.5 rounded-full">1 Active</span>
              </div>

              {/* Active Escrow Order Card with 4-Digit PIN */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 shadow-xs">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-bold text-slate-500">#EST-84920</span>
                  <span className="rounded-full bg-amber-100 text-amber-900 px-2.5 py-0.5 text-[10px] font-extrabold">
                    At Campus Hub
                  </span>
                </div>

                <div>
                  <h4 className="text-xs font-black text-slate-900">Laptop Dell Inspiron 15 (16GB RAM)</h4>
                  <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                    <MapPin className="h-3 w-3 text-brand-600" />
                    AAU 4 Kilo - Science Hub Desk
                  </p>
                </div>

                {/* Secret 4-digit PIN */}
                <div className="rounded-xl bg-brand-50/80 p-3 text-center border border-brand-100 space-y-1">
                  <div className="flex items-center justify-center gap-1 text-[10px] font-bold text-brand-900 uppercase">
                    <ShieldCheck className="h-3.5 w-3.5 text-brand-600" />
                    Secret Inspection PIN
                  </div>
                  <div className="text-2xl font-black font-mono tracking-widest text-brand-950">
                    7 2 9 4
                  </div>
                  <p className="text-[9px] text-slate-500">
                    Give this PIN to the campus hub manager only after inspecting your item.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => alert("Verification successful! Item marked accepted. 100% payout released to seller.")}
                  className="w-full rounded-full bg-emerald-600 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 transition"
                >
                  I Inspected & Accept Item
                </button>
              </div>
            </div>
          )}

          {activeTab === "profile" && (
            <div className="p-6 text-center space-y-3">
              <User className="h-10 w-10 text-slate-700 mx-auto" />
              <h3 className="text-sm font-bold text-slate-900">Verified Student Profile</h3>
              <p className="text-xs text-slate-500">AAU Software Engineering &bull; 98% Escrow Trust Score</p>
              <Link
                href="/auth"
                className="inline-block rounded-full bg-slate-900 text-white px-5 py-2 text-xs font-bold"
              >
                Manage Better Auth Account
              </Link>
            </div>
          )}
        </div>

        {/* 5-Tab Bottom Navigation Bar matching Image 3 */}
        <div className="absolute bottom-0 left-0 right-0 h-16 bg-white border-t border-slate-100 flex items-center justify-around px-2 z-30">
          <button
            onClick={() => setActiveTab("home")}
            className={`flex flex-col items-center gap-0.5 ${activeTab === "home" ? "text-brand-600" : "text-slate-400"}`}
          >
            <Home className="h-5 w-5" />
            <span className="text-[10px] font-bold">Home</span>
          </button>

          <button
            onClick={() => setActiveTab("explore")}
            className={`flex flex-col items-center gap-0.5 ${activeTab === "explore" ? "text-brand-600" : "text-slate-400"}`}
          >
            <Compass className="h-5 w-5" />
            <span className="text-[10px] font-bold">Explore</span>
          </button>

          {/* Elevated Center (+) Sell Button */}
          <button
            onClick={() => setActiveTab("sell")}
            className="flex flex-col items-center -top-3 relative group"
          >
            <div className="h-12 w-12 rounded-full bg-gradient-to-r from-[#FF8738] to-[#F59E0B] flex items-center justify-center text-slate-950 font-bold shadow-lg shadow-amber-500/30 border-4 border-white group-hover:scale-105 transition">
              <Plus className="h-6 w-6 stroke-[3]" />
            </div>
            <span className="text-[10px] font-bold text-brand-600 mt-0.5">Sell</span>
          </button>

          <button
            onClick={() => setActiveTab("activity")}
            className={`flex flex-col items-center gap-0.5 ${activeTab === "activity" ? "text-brand-600" : "text-slate-400"}`}
          >
            <Clock className="h-5 w-5" />
            <span className="text-[10px] font-bold">Activity</span>
          </button>

          <button
            onClick={() => setActiveTab("profile")}
            className={`flex flex-col items-center gap-0.5 ${activeTab === "profile" ? "text-brand-600" : "text-slate-400"}`}
          >
            <User className="h-5 w-5" />
            <span className="text-[10px] font-bold">Profile</span>
          </button>
        </div>
      </div>

      {/* Escrow Modal Trigger inside Simulator */}
      {selectedProduct && (
        <EscrowCheckoutModal
          isOpen={!!selectedProduct}
          onClose={() => setSelectedProduct(null)}
          product={{
            id: selectedProduct.id,
            title: selectedProduct.title,
            price: selectedProduct.price,
            campus: selectedProduct.location,
            sellerName: "Verified AAU Student",
          }}
        />
      )}
    </div>
  );
}
