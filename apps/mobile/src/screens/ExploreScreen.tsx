import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from "react-native";
import * as Animatable from "react-native-animatable";
import { SlidersHorizontal, ArrowUpDown, MapPin, ShieldCheck } from "lucide-react-native";
import { useApp } from "../context/AppContext";
import { MobileSearchBar } from "../components/MobileSearchBar";
import { MobileCategoryList } from "../components/MobileCategoryList";
import { MobileProductGrid } from "../components/MobileProductGrid";

export function ExploreScreen() {
  const {
    products,
    favorites,
    toggleFavorite,
    setSelectedProduct,
    currentCampus,
    setCampusModalVisible,
    setLostFoundModalVisible,
    colors,
    t,
    refreshLiveProducts,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [sortBy, setSortBy] = useState<"featured" | "price_asc" | "rating">("featured");
  const [isRefreshing, setIsRefreshing] = useState(false);

  const onRefresh = async () => {
    setIsRefreshing(true);
    await refreshLiveProducts();
    setIsRefreshing(false);
  };

  // Filter products (including active campus)
  const campusToken = (currentCampus || "")
    .split(/–|-/)
    .pop()
    ?.replace(/\(.*\)/, "")
    .trim()
    .toLowerCase();

  const filteredProducts = products.filter((item) => {
    const matchesCategory =
      selectedCategory === "all" ||
      selectedCategory === "more" ||
      item.category === selectedCategory;

    const matchesCampus =
      !campusToken ||
      campusToken === "all campuses" ||
      item.location.toLowerCase().includes(campusToken) ||
      (item.sellerContactAddress || "").toLowerCase().includes(campusToken);

    const matchesSearch =
      !searchQuery.trim() ||
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.description || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.location.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesCategory && matchesCampus && matchesSearch;
  });

  // Sort products
  const sortedProducts = [...filteredProducts].sort((a, b) => {
    if (sortBy === "price_asc") return a.price - b.price;
    if (sortBy === "rating") return b.rating - a.rating;
    return 0;
  });

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[styles.container, { backgroundColor: colors.background }]}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={onRefresh}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
    >
      {/* Top Banner with Animation */}
      <Animatable.View animation="fadeInDown" duration={450} style={styles.topBanner}>
        <Text style={[styles.bannerTitle, { color: colors.textPrimary }]}>{t.exploreTitle}</Text>
        <Text style={[styles.bannerSubtitle, { color: colors.textSecondary }]}>
          {t.exploreSubtitle}
        </Text>

        {/* Campus Location Switcher Bar */}
        <TouchableOpacity
          onPress={() => setCampusModalVisible(true)}
          style={[
            styles.campusBar,
            {
              backgroundColor: colors.cobaltLight,
              borderColor: "#BFDBFE",
            },
          ]}
        >
          <View style={styles.campusBarLeft}>
            <MapPin size={13} color={colors.cobalt} />
            <Text style={[styles.campusBarText, { color: colors.cobalt }]}>
              {t.filterByCampus} {currentCampus}
            </Text>
          </View>
          <Text style={[styles.changeText, { color: colors.primary }]}>{t.change}</Text>
        </TouchableOpacity>

        {/* Campus Lost & Found Desk Banner - Deep Royal Navy Card matching Design */}
        <TouchableOpacity
          onPress={() => setLostFoundModalVisible(true)}
          activeOpacity={0.88}
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            marginTop: 10,
            padding: 13,
            borderRadius: 18,
            backgroundColor: "#0A2458",
            borderWidth: 1,
            borderColor: "#153D8A",
            shadowColor: "#0A2458",
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.16,
            shadowRadius: 8,
            elevation: 3,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flex: 1 }}>
            <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: "rgba(249, 115, 22, 0.18)", borderWidth: 1, borderColor: "rgba(249, 115, 22, 0.4)", alignItems: "center", justifyContent: "center" }}>
              <ShieldCheck size={18} color="#FB923C" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 13, fontWeight: "900", color: "#FFFFFF" }}>
                Campus Lost &amp; Found Desk
              </Text>
              <Text style={{ fontSize: 10, color: "#CBD5E1" }}>
                Find what you lost or claim found gear at campus hubs
              </Text>
            </View>
          </View>
          <View style={{ backgroundColor: "#F97316", paddingHorizontal: 11, paddingVertical: 5, borderRadius: 12 }}>
            <Text style={{ color: "#FFFFFF", fontSize: 10, fontWeight: "800" }}>Open Desk</Text>
          </View>
        </TouchableOpacity>
      </Animatable.View>

      {/* Search Input */}
      <MobileSearchBar
        value={searchQuery}
        onChangeText={setSearchQuery}
        onFilterPress={() => setCampusModalVisible(true)}
      />

      {/* Category Horizontal Filter */}
      <MobileCategoryList
        selectedId={selectedCategory}
        onSelectCategory={setSelectedCategory}
      />

      {/* Sort Pills Row */}
      <View style={styles.sortRow}>
        <View style={[styles.countBadge, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.countText, { color: colors.textSecondary }]}>
            {sortedProducts.length} {t.itemsCount}
          </Text>
        </View>

        <View style={styles.sortOptions}>
          <TouchableOpacity
            onPress={() => setSortBy("featured")}
            style={[
              styles.sortChip,
              {
                backgroundColor: sortBy === "featured" ? colors.primaryLight : colors.card,
                borderColor: sortBy === "featured" ? colors.primary : colors.border,
              },
            ]}
          >
            <Text
              style={[
                styles.sortChipText,
                { color: sortBy === "featured" ? colors.primary : colors.textSecondary },
                sortBy === "featured" && { fontWeight: "800" },
              ]}
            >
              {t.sortFeatured}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setSortBy("price_asc")}
            style={[
              styles.sortChip,
              {
                backgroundColor: sortBy === "price_asc" ? colors.primaryLight : colors.card,
                borderColor: sortBy === "price_asc" ? colors.primary : colors.border,
              },
            ]}
          >
            <Text
              style={[
                styles.sortChipText,
                { color: sortBy === "price_asc" ? colors.primary : colors.textSecondary },
                sortBy === "price_asc" && { fontWeight: "800" },
              ]}
            >
              {t.sortLowestPrice}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setSortBy("rating")}
            style={[
              styles.sortChip,
              {
                backgroundColor: sortBy === "rating" ? colors.primaryLight : colors.card,
                borderColor: sortBy === "rating" ? colors.primary : colors.border,
              },
            ]}
          >
            <Text
              style={[
                styles.sortChipText,
                { color: sortBy === "rating" ? colors.primary : colors.textSecondary },
                sortBy === "rating" && { fontWeight: "800" },
              ]}
            >
              {t.sortTopRated}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Product Grid */}
      <MobileProductGrid
        products={sortedProducts}
        favorites={favorites}
        onProductPress={(id) => {
          const item = products.find((p) => p.id === id);
          if (item) setSelectedProduct(item);
        }}
        onFavoritePress={toggleFavorite}
        title={t.exploreTitle}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingBottom: 24,
  },
  topBanner: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 14,
  },
  bannerTitle: {
    fontSize: 22,
    fontWeight: "900",
    letterSpacing: -0.4,
  },
  bannerSubtitle: {
    fontSize: 12,
    marginTop: 2,
    marginBottom: 10,
  },
  campusBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
  },
  campusBarLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  campusBarText: {
    fontSize: 11,
    fontWeight: "700",
  },
  changeText: {
    fontSize: 11,
    fontWeight: "800",
  },
  sortRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  countBadge: {
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  countText: {
    fontSize: 11,
    fontWeight: "700",
  },
  sortOptions: {
    flexDirection: "row",
    gap: 6,
  },
  sortChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
  },
  sortChipText: {
    fontSize: 10,
    fontWeight: "600",
  },
});
