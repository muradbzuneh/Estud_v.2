"use client";

import React, { useState, useEffect } from "react";
import { TopAnnouncementBanner } from "@/components/top-announcement-banner";
import { Navbar } from "@/components/navbar";
import { HeroSection } from "@/components/hero-section";
import { CategoryDock } from "@/components/category-dock";
import { FeaturedProducts } from "@/components/featured-products";
import { LatestProducts } from "@/components/latest-products";
import { HowItWorks } from "@/components/how-it-works";
import { BekiseServices } from "@/components/bekise-services";
import { Footer } from "@/components/footer";

export default function HomePage() {
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [wishlistCount, setWishlistCount] = useState(0);

  useEffect(() => {
    const syncCount = () => {
      try {
        const saved =
          localStorage.getItem("bekise_favorites") ||
          localStorage.getItem("estud_favorites");
        if (saved) {
          const parsed = JSON.parse(saved);
          const count = Object.values(parsed).filter(Boolean).length;
          setWishlistCount(count);
        }
      } catch {
        // Ignore localStorage read error
      }
    };

    syncCount();
    try {
      const params = new URLSearchParams(window.location.search);
      const catParam = params.get("category");
      const searchParam = params.get("search");
      if (catParam) setSelectedCategory(catParam);
      if (searchParam) setSearchQuery(searchParam);
    } catch {}

    window.addEventListener("bekise:favorites-updated", syncCount);
    window.addEventListener("storage", syncCount);
    return () => {
      window.removeEventListener("bekise:favorites-updated", syncCount);
      window.removeEventListener("storage", syncCount);
    };
  }, []);

  const handleWishlistToggle = (_id: string, isSaved: boolean) => {
    setWishlistCount((prev) => (isSaved ? prev + 1 : Math.max(0, prev - 1)));
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FB]">
      {/* Top Banner (Auto-dismisses smoothly after 5 seconds) */}
      <TopAnnouncementBanner autoHideDuration={5000} />

      {/* Modern Responsive Navbar with Bekise Brand Logo */}
      <Navbar
        onSearch={(q) => setSearchQuery(q)}
        onSelectCategory={(cat) => setSelectedCategory(cat)}
        wishlistCount={wishlistCount}
      />

      {/* Main Content */}
      <main className="flex-1">
        <HeroSection onSelectCategory={(cat) => setSelectedCategory(cat)} />

        <LatestProducts onWishlistToggle={handleWishlistToggle} />

        <CategoryDock
          selectedCategory={selectedCategory}
          onSelectCategory={(catId) => setSelectedCategory(catId)}
        />

        <FeaturedProducts
          selectedCategory={selectedCategory}
          searchQuery={searchQuery}
          onWishlistToggle={handleWishlistToggle}
        />


        <HowItWorks />

        <BekiseServices />
      </main>

      <Footer />
    </div>
  );
}
