import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import * as Animatable from "react-native-animatable";
import { ChevronRight } from "lucide-react-native";
import { MobileProductCard, MobileProductItem } from "./MobileProductCard";
import { useApp } from "../context/AppContext";

interface MobileProductGridProps {
  products: MobileProductItem[];
  favorites?: Record<string, boolean>;
  isLoading?: boolean;
  onProductPress?: (id: string) => void;
  onFavoritePress?: (id: string) => void;
  onViewAllPress?: () => void;
  title?: string;
}

export function MobileProductGrid({
  products,
  favorites = {},
  isLoading = false,
  onProductPress,
  onFavoritePress,
  onViewAllPress,
  title,
}: MobileProductGridProps) {
  const { colors, t } = useApp();

  return (
    <View style={styles.container}>
      {/* Section Header */}
      <View style={styles.headerRow}>
        <View style={styles.titleGroup}>
          <View style={[styles.accentBar, { backgroundColor: colors.accent }]} />
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            {title || t.featuredTitle}
          </Text>
        </View>

        {onViewAllPress && (
          <TouchableOpacity
            onPress={onViewAllPress}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            style={styles.viewAllButton}
          >
            <Text style={[styles.viewAllText, { color: colors.primary }]}>{t.viewAll}</Text>
            <ChevronRight size={14} color={colors.primary} />
          </TouchableOpacity>
        )}
      </View>

      {/* Loading or Empty State */}
      {isLoading ? (
        <View style={[styles.emptyContainer, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <ActivityIndicator size="small" color={colors.primary} style={{ marginBottom: 8 }} />
          <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>Syncing live campus marketplace...</Text>
          <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
            Fetching latest verified student listings from PostgreSQL.
          </Text>
        </View>
      ) : products.length === 0 ? (
        <View style={[styles.emptyContainer, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>No matching student listings found</Text>
          <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
            Try adjusting your search query or campus filter.
          </Text>
        </View>
      ) : (
        /* 2-Column Symmetric Responsive Grid */
        <View style={styles.grid}>
          {products.map((item, index) => (
            <Animatable.View
              key={item.id}
              animation="fadeInUp"
              duration={380}
              delay={Math.min(index * 60, 300)}
              style={styles.gridItem}
            >
              <MobileProductCard
                product={item}
                isFavorite={!!favorites[item.id]}
                onPress={() => onProductPress?.(item.id)}
                onFavoritePress={() => onFavoritePress?.(item.id)}
                onOrderPress={() => onProductPress?.(item.id)}
              />
            </Animatable.View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 14,
    marginBottom: 16,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  titleGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  accentBar: {
    width: 3.5,
    height: 16,
    borderRadius: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  viewAllButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  viewAllText: {
    fontSize: 12,
    fontWeight: "700",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  gridItem: {
    width: "48.4%",
    marginBottom: 12,
  },
  emptyContainer: {
    padding: 24,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  emptyTitle: {
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 11,
    textAlign: "center",
  },
});
