"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import {
  Search,
  Heart,
  Menu,
  X,
  ChevronDown,
  User,
  LogOut,
  ShieldAlert,
  Activity as ActivityIcon,
} from "lucide-react";
import { BekiseLogo } from "./bekise-logo";
import { useLanguage } from "./language-context";
import { LanguageToggle } from "./language-toggle";
import { AuthModal } from "./auth-modal";
import { useSession, signOut } from "@/lib/auth-client";

interface NavbarProps {
  onSearch?: (query: string) => void;
  onSelectCategory?: (category: string) => void;
  wishlistCount?: number;
}

export function Navbar({
  onSearch,
  onSelectCategory,
  wishlistCount = 0,
}: NavbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useLanguage();
  const { data: session } = useSession();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const isAdmin =
    session?.user &&
    ((session.user as any).role === "admin" ||
      session.user.email === "murad@gmail.com" ||
      session.user.email === "admin@bekise.et" ||
      session.user.email === "admin@estud.et");

  const navigateToSection = (sectionId: string) => {
    if (pathname === "/") {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
        return;
      }
    }
    router.push(`/#${sectionId}`);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pathname === "/") {
      if (onSearch) onSearch(searchQuery);
      const el = document.getElementById("products");
      if (el) el.scrollIntoView({ behavior: "smooth" });
    } else {
      router.push(`/?search=${encodeURIComponent(searchQuery)}#products`);
    }
  };

  const handleCategoryClick = (categoryKey: string) => {
    setCategoriesOpen(false);
    setMobileMenuOpen(false);
    if (pathname === "/") {
      if (onSelectCategory) onSelectCategory(categoryKey);
      const el = document.getElementById("products");
      if (el) el.scrollIntoView({ behavior: "smooth" });
    } else {
      router.push(`/?category=${categoryKey}#products`);
    }
  };

  const handleActivityClick = () => {
    setMobileMenuOpen(false);
    if (session?.user) {
      router.push("/activity");
    } else {
      setAuthModalOpen(true);
    }
  };

  const handleSellClick = (e: React.MouseEvent) => {
    if (!session?.user) {
      e.preventDefault();
      setAuthModalOpen(true);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 shrink-0 group">
            <BekiseLogo size={32} showText={true} />
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-7 text-xs font-medium tracking-wide text-slate-600">
            <button
              type="button"
              onClick={() => navigateToSection("products")}
              className="hover:text-[#F97316] transition cursor-pointer"
            >
              {t("nav.explore")}
            </button>

            {/* Categories Dropdown */}
            <div className="relative">
              <button
                onClick={() => setCategoriesOpen(!categoriesOpen)}
                className="flex items-center gap-1.5 hover:text-[#F97316] transition cursor-pointer"
              >
                {t("nav.categories")}
                <ChevronDown className={`h-3 w-3 transition-transform duration-200 ${categoriesOpen ? "rotate-180" : ""}`} />
              </button>

              {categoriesOpen && (
                <div
                  onMouseLeave={() => setCategoriesOpen(false)}
                  className="absolute left-0 top-full mt-3 w-48 rounded-2xl bg-white p-2 shadow-xl border border-slate-100 animate-in fade-in slide-in-from-top-2 z-50"
                >
                  {[
                    { key: "laptops", label: t("nav.catElectronics") },
                    { key: "books", label: t("nav.catBooks") },
                    { key: "phones", label: t("nav.catPhones") },
                    { key: "fashion", label: t("nav.catFashion") },
                  ].map(({ key, label }) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleCategoryClick(key)}
                      className="w-full rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#F97316] text-left transition"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => navigateToSection("how-it-works")}
              className="hover:text-[#F97316] transition cursor-pointer"
            >
              {t("nav.howItWorks")}
            </button>

            <button
              type="button"
              onClick={handleActivityClick}
              className={`flex items-center gap-1.5 transition cursor-pointer ${pathname === "/activity" ? "text-[#F97316] font-bold" : "hover:text-[#F97316]"}`}
            >
              {t("nav.activity") || "My Activity"}
              {session?.user && (
                <span className="inline-flex h-1.5 w-1.5 rounded-full bg-[#F97316]" />
              )}
            </button>

            <Link
              href={"/lost-found" as any}
              className={`transition cursor-pointer ${pathname === "/lost-found" ? "text-[#F97316] font-bold" : "hover:text-[#F97316]"}`}
            >
              Lost &amp; Found
            </Link>
          </nav>

          {/* Search Bar */}
          <form
            onSubmit={handleSearchSubmit}
            className="relative hidden md:flex flex-1 max-w-xs xl:max-w-sm items-center"
          >
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              placeholder={t("nav.searchPlaceholder")}
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (onSearch && pathname === "/") onSearch(e.target.value);
              }}
              className="w-full rounded-full border border-slate-200/80 bg-slate-100/70 py-2 pl-9 pr-4 text-xs text-slate-900 placeholder:text-slate-400 transition focus:border-[#F97316] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#F97316]/30"
            />
          </form>

          {/* Right Actions */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            <LanguageToggle />

            {/* Wishlist */}
            <button
              type="button"
              onClick={() => navigateToSection("products")}
              aria-label="Wishlist"
              className="relative hidden sm:flex h-8 w-8 items-center justify-center rounded-full border border-slate-200/80 bg-white text-slate-600 hover:border-[#F97316]/40 hover:text-[#F97316] transition cursor-pointer"
            >
              <Heart className="h-3.5 w-3.5" />
              {wishlistCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#F97316] text-[9px] font-bold text-white">
                  {wishlistCount}
                </span>
              )}
            </button>

            {/* Sell CTA */}
            <Link
              href="/sell"
              onClick={handleSellClick}
              className="inline-flex items-center justify-center rounded-full bg-[#059669] hover:bg-[#047857] text-white px-4 py-2 text-xs font-bold transition shadow-sm shadow-emerald-600/20 active:scale-95"
            >
              {t("nav.sell")}
            </Link>

            {/* User Menu */}
            {session?.user ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="flex items-center pl-1 cursor-pointer"
                >
                  <div className="h-8 w-8 overflow-hidden rounded-full ring-1 ring-slate-200 bg-[#0A2458] text-white flex items-center justify-center font-bold text-xs">
                    {session.user.image ? (
                      <img src={session.user.image} alt={session.user.name || "User"} className="h-full w-full object-cover" />
                    ) : (
                      <span>{(session.user.name || "U")[0].toUpperCase()}</span>
                    )}
                  </div>
                </button>

                {userDropdownOpen && (
                  <div
                    onMouseLeave={() => setUserDropdownOpen(false)}
                    className="absolute right-0 top-full mt-2 w-48 rounded-2xl bg-white p-2 shadow-xl border border-slate-100 z-50 text-xs"
                  >
                    <div className="px-3 py-2 border-b border-slate-100">
                      <div className="font-semibold text-slate-900 truncate">
                        {session.user.name || "Student"}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {session.user.email}
                      </div>
                    </div>

                    <Link
                      href="/activity"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-slate-700 hover:bg-slate-50 transition"
                    >
                      <ActivityIcon className="h-3.5 w-3.5 text-slate-400" />
                      My Orders
                    </Link>

                    {isAdmin && (
                      <Link
                        href="/admin"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2 rounded-xl px-3 py-2 text-[#F97316] hover:bg-orange-50 transition"
                      >
                        <ShieldAlert className="h-3.5 w-3.5" />
                        Admin Portal
                      </Link>
                    )}

                    <button
                      type="button"
                      onClick={async () => {
                        setUserDropdownOpen(false);
                        await signOut();
                      }}
                      className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-slate-500 hover:bg-slate-50 transition text-left cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:text-[#F97316] hover:border-[#F97316]/30 transition cursor-pointer"
              >
                <User className="h-3.5 w-3.5 text-slate-400" />
                <span className="hidden sm:inline">{t("nav.signIn")}</span>
              </button>
            )}

            {/* Mobile Menu Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="flex lg:hidden p-2 rounded-xl text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="border-t border-slate-100 bg-white p-4 lg:hidden space-y-3 animate-in fade-in">
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder={t("nav.searchPlaceholder")}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-xs text-slate-900"
              />
            </form>

            <nav className="flex flex-col gap-1 pt-1 text-sm font-medium text-slate-700">
              <button
                type="button"
                onClick={() => { setMobileMenuOpen(false); navigateToSection("products"); }}
                className="text-left rounded-xl px-3 py-2 hover:bg-slate-50 transition"
              >
                {t("nav.explore")}
              </button>

              <button
                type="button"
                onClick={() => { setMobileMenuOpen(false); navigateToSection("how-it-works"); }}
                className="text-left rounded-xl px-3 py-2 hover:bg-slate-50 transition"
              >
                {t("nav.howItWorks")}
              </button>

              <button
                type="button"
                onClick={handleActivityClick}
                className="flex items-center justify-between text-left rounded-xl px-3 py-2 hover:bg-slate-50 transition"
              >
                {t("nav.activity") || "My Activity"}
                {session?.user && (
                  <span className="inline-flex h-1.5 w-1.5 rounded-full bg-[#F97316]" />
                )}
              </button>

              <Link
                href={"/lost-found" as any}
                onClick={() => setMobileMenuOpen(false)}
                className={`rounded-xl px-3 py-2 transition ${pathname === "/lost-found" ? "text-[#F97316] font-bold" : "hover:text-[#F97316]"}`}
              >
                Lost &amp; Found
              </Link>

              {isAdmin && (
                <Link
                  href="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl px-3 py-2 font-bold text-[#F97316] hover:bg-orange-50 transition flex items-center gap-2"
                >
                  <ShieldAlert className="h-4 w-4" />
                  Admin Portal
                </Link>
              )}

              <Link
                href="/sell"
                onClick={(e) => { setMobileMenuOpen(false); handleSellClick(e); }}
                className="rounded-xl px-3 py-2 font-bold text-[#F97316] hover:bg-orange-50 transition"
              >
                {t("nav.sell")}
              </Link>

              {!session?.user && (
                <button
                  type="button"
                  onClick={() => { setMobileMenuOpen(false); setAuthModalOpen(true); }}
                  className="text-left rounded-xl px-3 py-2 hover:bg-slate-50 text-slate-600 transition"
                >
                  {t("nav.signIn")}
                </button>
              )}
            </nav>
          </div>
        )}
      </header>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        initialMode="signin"
      />
    </>
  );
}
