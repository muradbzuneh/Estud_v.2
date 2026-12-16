"use client";

import React, { useEffect, useState } from "react";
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
import { trpc } from "@/trpc/client";
import { SAMPLE_FEATURED_PRODUCTS } from "./featured-products";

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
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  useEffect(() => {
    const syncLiked = () => {
      try {
        const raw =
          localStorage.getItem("bekise_favorites") ||
          localStorage.getItem("estud_favorites");
        if (!raw) {
          setLikedIds([]);
          return;
        }
        const parsed = JSON.parse(raw) as Record<string, boolean>;
        setLikedIds(Object.keys(parsed).filter((k) => Boolean(parsed[k])));
      } catch {
        setLikedIds([]);
      }
    };
    syncLiked();
    window.addEventListener("bekise:favorites-updated", syncLiked);
    window.addEventListener("storage", syncLiked);
    return () => {
      window.removeEventListener("bekise:favorites-updated", syncLiked);
      window.removeEventListener("storage", syncLiked);
    };
  }, []);

  const dbProductsQuery = trpc.products.list.useQuery(
    { limit: 50 },
    { enabled: wishlistOpen || likedIds.length > 0 }
  );

  const likedProducts = React.useMemo(() => {
    if (likedIds.length === 0) return [];
    const likedSet = new Set(likedIds);
    const dbItems = (dbProductsQuery.data?.items ?? []).map((prod: any) => ({
      id: prod.id as string,
      title: prod.title as string,
      price: parseFloat(prod.publishedPrice || prod.approvedItemValue || prod.proposedPrice || "0"),
      location: prod.campus?.name || "Wollo University (KIOT Campus)",
      imageUrl:
        prod.images?.[0]?.imageUrl ||
        "https://res.cloudinary.com/dyq706cyi/image/upload/v1795205480/estud/products/i1rk4m8ywq8mccyfzuv1.jpg",
    }));
    const pool = new Map<string, { id: string; title: string; price: number; location: string; imageUrl: string }>();
    dbItems.forEach((p) => pool.set(p.id, p));
    SAMPLE_FEATURED_PRODUCTS.forEach((p) => {
      if (!pool.has(p.id)) {
        pool.set(p.id, {
          id: p.id,
          title: p.title,
          price: p.price,
          location: p.location,
          imageUrl: p.imageUrl,
        });
      }
    });
    return likedIds
      .filter((id) => likedSet.has(id))
      .map((id) => pool.get(id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));
  }, [likedIds, dbProductsQuery.data]);

  const removeLikedItem = (id: string) => {
    try {
      const raw =
        localStorage.getItem("bekise_favorites") ||
        localStorage.getItem("estud_favorites") ||
        "{}";
      const parsed = JSON.parse(raw) as Record<string, boolean>;
      delete parsed[id];
      localStorage.setItem("bekise_favorites", JSON.stringify(parsed));
      window.dispatchEvent(new Event("bekise:favorites-updated"));
    } catch {}
  };

  const clearLikedItems = () => {
    try {
      localStorage.setItem("bekise_favorites", JSON.stringify({}));
      window.dispatchEvent(new Event("bekise:favorites-updated"));
    } catch {}
  };

  const effectiveWishlistCount = likedIds.length > 0 ? likedIds.length : wishlistCount;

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

            {/* Wishlist / Liked Products */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setWishlistOpen((prev) => !prev);
                  setUserDropdownOpen(false);
                  setCategoriesOpen(false);
                }}
                aria-label="Liked products"
                className={`relative flex h-8 w-8 items-center justify-center rounded-full border transition cursor-pointer ${
                  wishlistOpen || effectiveWishlistCount > 0
                    ? "border-[#F97316]/40 bg-orange-50/60 text-[#F97316]"
                    : "border-slate-200/80 bg-white text-slate-600 hover:border-[#F97316]/40 hover:text-[#F97316]"
                }`}
              >
                <Heart className={`h-3.5 w-3.5 ${effectiveWishlistCount > 0 ? "fill-[#F97316]" : ""}`} />
                {effectiveWishlistCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#F97316] text-[9px] font-bold text-white">
                    {effectiveWishlistCount}
                  </span>
                )}
              </button>

              {wishlistOpen && (
                <div
                  onMouseLeave={() => setWishlistOpen(false)}
                  className="absolute right-0 top-full mt-2 w-72 sm:w-80 rounded-2xl bg-white p-3 shadow-xl border border-slate-100 z-50 text-xs"
                >
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                    <span className="font-bold text-slate-900">
                      Liked Products ({effectiveWishlistCount})
                    </span>
                    {likedIds.length > 0 && (
                      <button
                        type="button"
                        onClick={clearLikedItems}
                        className="text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer"
                      >
                        Clear all
                      </button>
                    )}
                  </div>

                  {likedProducts.length === 0 ? (
                    <div className="py-6 text-center space-y-2">
                      <Heart className="h-6 w-6 text-slate-300 mx-auto" />
                      <p className="text-slate-500">No liked products yet.</p>
                      <button
                        type="button"
                        onClick={() => {
                          setWishlistOpen(false);
                          navigateToSection("products");
                        }}
                        className="text-[#F97316] font-bold hover:underline cursor-pointer"
                      >
                        Browse Marketplace
                      </button>
                    </div>
                  ) : (
                    <div className="max-h-72 overflow-y-auto space-y-2 pr-0.5">
                      {likedProducts.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center gap-2.5 rounded-xl p-1.5 hover:bg-slate-50 transition"
                        >
                          <Link
                            href={`/products/${item.id}`}
                            onClick={() => setWishlistOpen(false)}
                            className="flex items-center gap-2.5 flex-1 min-w-0"
                          >
                            <img
                              src={item.imageUrl}
                              alt={item.title}
                              className="h-10 w-10 rounded-lg object-cover bg-slate-100 shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="font-semibold text-slate-900 truncate">
                                {item.title}
                              </p>
                              <p className="text-[11px] text-slate-500 truncate">
                                ETB {item.price.toLocaleString()} · {item.location}
                              </p>
                            </div>
                          </Link>
                          <button
                            type="button"
                            onClick={() => removeLikedItem(item.id)}
                            aria-label={`Remove ${item.title} from liked products`}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition cursor-pointer shrink-0"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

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
