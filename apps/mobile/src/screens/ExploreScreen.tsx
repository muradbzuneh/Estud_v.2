import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
} from "react-native";
import { Search, ArrowUpRight, X } from "lucide-react-native";
import { useApp } from "../context/AppContext";
import { MobileSearchBar } from "../components/MobileSearchBar";
import { fetchLiveProductsMobile } from "../utils/api";

type MobileProductItem = ReturnType<typeof useApp>["products"][number];

const QUICK_SUGGESTIONS = ["Laptop", "Phone", "Book", "Calculator", "Headphones", "Charger"];

export function ExploreScreen() {
  const {
    products,
    setSelectedProduct,
    colors,
    language,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState("");
  const [remoteResults, setRemoteResults] = useState<MobileProductItem[] | null>(null);
  const [isSearchingRemote, setIsSearchingRemote] = useState(false);

  const trimmedQuery = searchQuery.trim();

  // Debounced live DB search by product name when typing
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
        const res = await fetchLiveProductsMobile(0, 10, trimmedQuery);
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

  // Match products strictly by name (title)
  const localMatches = trimmedQuery
    ? products.filter((item) =>
        item.title.toLowerCase().includes(trimmedQuery.toLowerCase())
      )
    : [];

  const mergedMatches = (() => {
    if (!trimmedQuery) return [];
    const byId = new Map<string, MobileProductItem>();
    for (const item of localMatches) byId.set(item.id, item);
    for (const item of remoteResults || []) {
      if (item.title.toLowerCase().includes(trimmedQuery.toLowerCase())) {
        byId.set(item.id, item);
      }
    }
    return Array.from(byId.values());
  })();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Play Store-style Auto-Focused Search Header */}
      <View style={[styles.searchHeader, { borderBottomColor: colors.border }]}>
        <MobileSearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          autoFocus={true}
          showFilterButton={false}
          placeholder={
            language === "am" ? "የዕቃ ስም ይፈልጉ..." : "Search products by name..."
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
      >
        {!trimmedQuery ? (
          <View style={styles.emptyPrompt}>
            <View style={[styles.searchBadge, { backgroundColor: colors.cardElevated }]}>
              <Search size={24} color={colors.primary} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
              {language === "am" ? "ዕቃዎችን በስም ይፈልጉ" : "Search Campus Marketplace"}
            </Text>
            <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
              {language === "am"
                ? "ፊደል ሲተይቡ የምርቶች ዝርዝር ወዲያውኑ ይታያል።"
                : "Type any letter to list matching products by name."}
            </Text>

            <View style={styles.suggestionsWrap}>
              {QUICK_SUGGESTIONS.map((term) => (
                <TouchableOpacity
                  key={term}
                  onPress={() => setSearchQuery(term)}
                  style={[
                    styles.suggestionChip,
                    { backgroundColor: colors.card, borderColor: colors.border },
                  ]}
                >
                  <Search size={12} color={colors.textMuted} />
                  <Text style={[styles.suggestionText, { color: colors.textPrimary }]}>
                    {term}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ) : (
          <View>
            <View style={styles.resultsHeader}>
              <Text style={[styles.resultsCount, { color: colors.textSecondary }]}>
                {mergedMatches.length}{" "}
                {mergedMatches.length === 1 ? "item" : "items"} matching &ldquo;{trimmedQuery}&rdquo;
              </Text>
              {isSearchingRemote && <ActivityIndicator size="small" color={colors.primary} />}
            </View>

            {mergedMatches.length === 0 && !isSearchingRemote ? (
              <View style={styles.noResults}>
                <Text style={[styles.noResultsTitle, { color: colors.textPrimary }]}>
                  No products found
                </Text>
                <Text style={[styles.noResultsSub, { color: colors.textSecondary }]}>
                  Try another product name or keyword.
                </Text>
              </View>
            ) : (
              mergedMatches.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  activeOpacity={0.8}
                  onPress={() => setSelectedProduct(item)}
                  style={[
                    styles.resultRow,
                    { backgroundColor: colors.card, borderColor: colors.border },
                  ]}
                >
                  <Image
                    source={{ uri: item.imageUrl }}
                    style={styles.resultThumb}
                    resizeMode="cover"
                  />
                  <View style={styles.resultInfo}>
                    <Text
                      style={[styles.resultTitle, { color: colors.textPrimary }]}
                      numberOfLines={1}
                    >
                      {item.title}
                    </Text>
                    <Text
                      style={[styles.resultMeta, { color: colors.textSecondary }]}
                      numberOfLines={1}
                    >
                      {item.location} &bull; {item.condition}
                    </Text>
                    <Text style={styles.resultPrice}>
                      ETB {item.price.toLocaleString()}
                    </Text>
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
    paddingTop: 12,
    paddingBottom: 4,
    borderBottomWidth: 1,
  },
  clearRow: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-end",
    gap: 4,
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  clearText: {
    fontSize: 11,
    fontWeight: "600",
  },
  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 16,
    paddingBottom: 28,
  },
  emptyPrompt: {
    alignItems: "center",
    paddingTop: 32,
    paddingHorizontal: 16,
  },
  searchBadge: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: "800",
    marginBottom: 6,
  },
  emptySub: {
    fontSize: 12,
    textAlign: "center",
    marginBottom: 20,
  },
  suggestionsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 8,
  },
  suggestionChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  suggestionText: {
    fontSize: 12,
    fontWeight: "600",
  },
  resultsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  resultsCount: {
    fontSize: 12,
    fontWeight: "600",
  },
  noResults: {
    paddingVertical: 40,
    alignItems: "center",
  },
  noResultsTitle: {
    fontSize: 15,
    fontWeight: "800",
    marginBottom: 4,
  },
  noResultsSub: {
    fontSize: 12,
  },
  resultRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 10,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 10,
  },
  resultThumb: {
    width: 54,
    height: 54,
    borderRadius: 12,
    backgroundColor: "#E2E8F0",
  },
  resultInfo: {
    flex: 1,
  },
  resultTitle: {
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 2,
  },
  resultMeta: {
    fontSize: 11,
    marginBottom: 3,
  },
  resultPrice: {
    fontSize: 13,
    fontWeight: "800",
    color: "#F97316",
  },
});
