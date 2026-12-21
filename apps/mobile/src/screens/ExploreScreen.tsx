import React, { useState, useEffect, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
} from "react-native";
import { Search, ArrowUpRight, X, MapPin } from "lucide-react-native";
import { useApp } from "../context/AppContext";
import { MobileSearchBar } from "../components/MobileSearchBar";
import { MobileProductGrid } from "../components/MobileProductGrid";
import { fetchLiveProductsMobile } from "../utils/api";

type MobileProductItem = ReturnType<typeof useApp>["products"][number];

const QUICK_SUGGESTIONS = ["Laptop", "Phone", "Book", "Calculator", "Headphones", "Charger"];

function buildDescriptionSuggestions(
  items: MobileProductItem[],
  query: string
): string[] {
  const q = query.trim().toLowerCase();
  if (q.length < 1) return [];

  const counts = new Map<string, number>();
  for (const item of items) {
    const text = `${item.title} ${item.description || ""} ${item.category || ""}`;
    const words = text.split(/[^a-zA-Z0-9\u1200-\u137F]+/).filter((w) => w.length >= 3);
    for (const rawWord of words) {
      const lower = rawWord.toLowerCase();
      if (lower.includes(q) && lower !== q) {
        const formatted = rawWord.charAt(0).toUpperCase() + rawWord.slice(1);
        counts.set(formatted, (counts.get(formatted) || 0) + 1);
      }
    }
  }

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([word]) => word);
}

function matchesQuery(item: MobileProductItem, q: string): boolean {
  const lower = q.toLowerCase();
  return (
    item.title.toLowerCase().includes(lower) ||
    (item.description || "").toLowerCase().includes(lower) ||
    (item.category || "").toLowerCase().includes(lower) ||
    (item.location || "").toLowerCase().includes(lower) ||
    (item.condition || "").toLowerCase().includes(lower) ||
    (item.sellerName || "").toLowerCase().includes(lower) ||
    (item.sellerContactAddress || "").toLowerCase().includes(lower)
  );
}

export function ExploreScreen() {
  const {
    products,
    favorites,
    toggleFavorite,
    setSelectedProduct,
    hasMoreProducts,
    isLoadingMoreProducts,
    loadMoreProducts,
    colors,
    language,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState("");
  const [remoteResults, setRemoteResults] = useState<MobileProductItem[] | null>(null);
  const [isSearchingRemote, setIsSearchingRemote] = useState(false);

  const trimmedQuery = searchQuery.trim();

  // Debounced live DB search across title, description, and seller address
  useEffect(() => {
    if (!trimmedQuery) {
      setRemoteResults(null);
      setIsSearchingRemote(false);
      return;
    }

    let cancelled = false;
    setIsSearchingRemote(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetchLiveProductsMobile(0, 20, trimmedQuery);
        if (!cancelled && res) {
          setRemoteResults(res.items);
        }
      } finally {
        if (!cancelled) setIsSearchingRemote(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [trimmedQuery]);

  const mergedMatches = useMemo(() => {
    if (!trimmedQuery) return [];
    const byId = new Map<string, MobileProductItem>();
    for (const item of products) {
      if (matchesQuery(item, trimmedQuery)) {
        byId.set(item.id, item);
      }
    }
    for (const item of remoteResults || []) {
      if (matchesQuery(item, trimmedQuery)) {
        byId.set(item.id, item);
      }
    }
    return Array.from(byId.values());
  }, [products, remoteResults, trimmedQuery]);

  const smartSuggestions = useMemo(() => {
    if (!trimmedQuery) return [];
    const pool = [...products, ...(remoteResults || [])];
    return buildDescriptionSuggestions(pool, trimmedQuery);
  }, [products, remoteResults, trimmedQuery]);

  const handleInfiniteScroll = (e: any) => {
    if (trimmedQuery) return;
    const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;
    if (
      hasMoreProducts &&
      !isLoadingMoreProducts &&
      layoutMeasurement.height + contentOffset.y >= contentSize.height - 420
    ) {
      loadMoreProducts();
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Clean Play Store-style Search Header */}
      <View style={[styles.searchHeader, { borderBottomColor: colors.border }]}>
        <MobileSearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          autoFocus={true}
          showFilterButton={false}
          placeholder={
            language === "am"
              ? "በስም፣ መግለጫ ወይም አድራሻ ይፈልጉ..."
              : "Search by name, description, or address..."
          }
        />
        {trimmedQuery.length > 0 && (
          <TouchableOpacity
            onPress={() => setSearchQuery("")}
            style={styles.clearRow}
          >
            <X size={13} color={colors.textMuted} />
            <Text style={[styles.clearText, { color: colors.textMuted }]}>
              {language === "am" ? "አጽዳ" : "Clear search"}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
        scrollEventThrottle={100}
        onScroll={handleInfiniteScroll}
        onScrollEndDrag={handleInfiniteScroll}
        onMomentumScrollEnd={handleInfiniteScroll}
      >
        {!trimmedQuery ? (
          <View style={styles.browseContainer}>
            {/* Clean Quick Search Chips */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.quickChipsRow}
            >
              {QUICK_SUGGESTIONS.map((term) => (
                <TouchableOpacity
                  key={term}
                  onPress={() => setSearchQuery(term)}
                  style={[
                    styles.suggestionChip,
                    { backgroundColor: colors.cardElevated, borderColor: colors.border },
                  ]}
                >
                  <Search size={12} color={colors.textMuted} />
                  <Text style={[styles.suggestionText, { color: colors.textPrimary }]}>
                    {term}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Full Browsable Catalog (for View All & Infinite Scroll) */}
            <MobileProductGrid
              products={products}
              favorites={favorites}
              isLoading={products.length === 0 && isLoadingMoreProducts}
              onProductPress={(id) => {
                const found = products.find((p) => p.id === id);
                if (found) setSelectedProduct(found);
              }}
              onFavoritePress={toggleFavorite}
              title={language === "am" ? "ሁሉም ዕቃዎች" : "All Campus Items"}
            />

            {(hasMoreProducts || isLoadingMoreProducts) && (
              <View style={styles.loadingMoreRow}>
                {isLoadingMoreProducts && (
                  <ActivityIndicator size="small" color={colors.primary} />
                )}
                <Text style={[styles.loadingMoreText, { color: colors.textMuted }]}>
                  {language === "am" ? "ተጨማሪ በመጫን ላይ..." : "Loading more items..."}
                </Text>
              </View>
            )}
          </View>
        ) : (
          <View style={styles.resultsSection}>
            {/* Smart "You may search" suggestions from descriptions & titles */}
            {smartSuggestions.length > 0 && (
              <View style={styles.maySearchBlock}>
                <Text style={[styles.maySearchLabel, { color: colors.textMuted }]}>
                  {language === "am" ? "ምናልባት ይህን ይፈልጋሉ:" : "You may search:"}
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.quickChipsRow}
                >
                  {smartSuggestions.map((word) => (
                    <TouchableOpacity
                      key={word}
                      onPress={() => setSearchQuery(word)}
                      style={[
                        styles.suggestionChip,
                        { backgroundColor: colors.cardElevated, borderColor: colors.border },
                      ]}
                    >
                      <Search size={11} color={colors.primary} />
                      <Text style={[styles.suggestionText, { color: colors.textPrimary }]}>
                        {word}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            <View style={styles.resultsHeaderRow}>
              <Text style={[styles.resultsCount, { color: colors.textSecondary }]}>
                {mergedMatches.length}{" "}
                {mergedMatches.length === 1 ? "result" : "results"} for &ldquo;{trimmedQuery}&rdquo;
              </Text>
              {isSearchingRemote && (
                <ActivityIndicator size="small" color={colors.primary} />
              )}
            </View>

            {mergedMatches.length === 0 && !isSearchingRemote ? (
              <View style={styles.noMatchBox}>
                <Text style={[styles.noMatchText, { color: colors.textSecondary }]}>
                  {language === "am"
                    ? `"${trimmedQuery}" የሚል ዕቃ አልተገኘም`
                    : `No items found matching "${trimmedQuery}"`}
                </Text>
              </View>
            ) : (
              mergedMatches.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  onPress={() => setSelectedProduct(item)}
                  activeOpacity={0.8}
                  style={[
                    styles.resultRow,
                    { backgroundColor: colors.card, borderColor: colors.border },
                  ]}
                >
                  <Image source={{ uri: item.imageUrl }} style={styles.resultThumb} />
                  <View style={styles.resultBody}>
                    <View style={styles.resultTitleRow}>
                      <Text
                        numberOfLines={1}
                        style={[styles.resultTitle, { color: colors.textPrimary }]}
                      >
                        {item.title}
                      </Text>
                      {item.availabilityState === "SOLD" && (
                        <View style={styles.soldPill}>
                          <Text style={styles.soldPillText}>SOLD</Text>
                        </View>
                      )}
                    </View>
                    <Text numberOfLines={1} style={[styles.resultDesc, { color: colors.textMuted }]}>
                      {item.description || item.category}
                    </Text>
                    <View style={styles.resultMetaRow}>
                      <Text style={[styles.resultPrice, { color: colors.primary }]}>
                        ETB {item.price.toLocaleString()}
                      </Text>
                      <View style={styles.resultLocWrap}>
                        <MapPin size={10} color={colors.textMuted} />
                        <Text numberOfLines={1} style={[styles.resultMeta, { color: colors.textMuted }]}>
                          {item.sellerContactAddress || item.location}
                        </Text>
                      </View>
                    </View>
                  </View>
                  <ArrowUpRight size={16} color={colors.textMuted} />
                </TouchableOpacity>
              ))
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchHeader: {
    paddingTop: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  clearRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  clearText: {
    fontSize: 12,
    fontWeight: "600",
  },
  scrollContent: {
    paddingBottom: 120,
  },
  browseContainer: {
    paddingTop: 12,
  },
  quickChipsRow: {
    paddingHorizontal: 16,
    gap: 8,
    paddingBottom: 12,
  },
  suggestionChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  suggestionText: {
    fontSize: 12,
    fontWeight: "600",
  },
  loadingMoreRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
  },
  loadingMoreText: {
    fontSize: 12,
    fontWeight: "600",
  },
  resultsSection: {
    paddingHorizontal: 16,
    paddingTop: 14,
    gap: 10,
  },
  maySearchBlock: {
    gap: 6,
    marginHorizontal: -16,
  },
  maySearchLabel: {
    fontSize: 11,
    fontWeight: "700",
    paddingHorizontal: 16,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  resultsHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  resultsCount: {
    fontSize: 12,
    fontWeight: "700",
  },
  noMatchBox: {
    paddingVertical: 32,
    alignItems: "center",
  },
  noMatchText: {
    fontSize: 13,
    fontWeight: "600",
  },
  resultRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 10,
    borderRadius: 16,
    borderWidth: 1,
  },
  resultThumb: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: "#E2E8F0",
  },
  resultBody: {
    flex: 1,
    gap: 3,
  },
  resultTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  resultTitle: {
    fontSize: 14,
    fontWeight: "700",
    flexShrink: 1,
  },
  resultDesc: {
    fontSize: 11,
    fontWeight: "500",
  },
  soldPill: {
    backgroundColor: "#E11D48",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
  },
  soldPillText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: "800",
  },
  resultMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  resultPrice: {
    fontSize: 12,
    fontWeight: "800",
  },
  resultLocWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    flex: 1,
  },
  resultMeta: {
    fontSize: 11,
    fontWeight: "500",
    flexShrink: 1,
  },
});
