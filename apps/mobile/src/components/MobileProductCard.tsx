import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
} from "react-native";
import { MapPin, Heart, Phone } from "lucide-react-native";
import { useApp } from "../context/AppContext";

export interface MobileProductItem {
  id: string;
  title: string;
  category?: string;
  condition: string;
  price: number;
  originalPrice?: number;
  rating: number;
  reviewCount: number;
  badge?: string;
  location: string;
  imageUrl: string;
  images?: string[];
  description?: string;
  sellerName?: string;
  sellerTrust?: number;
  isExchangeEligible?: boolean;
  status?: string;
  adminFeedback?: string;
  decidedAt?: number;
  postingFeeAmount?: number;
  postingFeePaid?: boolean;
  gatewayCheckoutUrl?: string | null;
  gatewayPaymentId?: string | null;
  gatewayPaymentStatus?: string | null;
  showSellerContact?: boolean;
  sellerContactPhone?: string | null;
  sellerContactHandle?: string | null;
  sellerContactAddress?: string | null;
  allowInAppP2P?: boolean;
  sellerVerified?: boolean;
  availabilityState?: "AVAILABLE" | "PENDING" | "SOLD";
}

interface MobileProductCardProps {
  product: MobileProductItem;
  isFavorite?: boolean;
  onPress?: () => void;
  onFavoritePress?: () => void;
  onOrderPress?: () => void;
}

export function MobileProductCard({
  product,
  isFavorite = false,
  onPress,
  onFavoritePress,
}: MobileProductCardProps) {
  const { colors } = useApp();

  const getBadgeStyle = (badge?: string) => {
    switch (badge) {
      case "Swap Open":
        return { bg: "rgba(255, 255, 255, 0.94)", text: "#F97316" };
      case "20% OFF":
        return { bg: "#07152B", text: "#FFFFFF" };
      default:
        return { bg: "rgba(255, 255, 255, 0.94)", text: "#0F172A" };
    }
  };

  const badgeTheme = getBadgeStyle(product.badge);

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={onPress}
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
        },
      ]}
    >
      {/* Inset Rounded Image Stage */}
      <View style={styles.imageStage}>
        <View style={[styles.imageContainer, { backgroundColor: "#F3F5F9" }]}>
          <Image
            source={{ uri: product.imageUrl }}
            style={styles.image}
            resizeMode="cover"
          />

        {product.availabilityState === "SOLD" ? (
          <View style={[styles.badge, { backgroundColor: "#DC2626" }]}>
            <Text style={[styles.badgeText, { color: "#FFFFFF" }]}>SOLD</Text>
          </View>
        ) : product.availabilityState === "PENDING" ? (
          <View style={[styles.badge, { backgroundColor: "#D97706" }]}>
            <Text style={[styles.badgeText, { color: "#FFFFFF" }]}>Pending</Text>
          </View>
        ) : product.badge ? (
          <View style={[styles.badge, { backgroundColor: badgeTheme.bg }]}>
            <Text style={[styles.badgeText, { color: badgeTheme.text }]}>
              {product.badge}
            </Text>
          </View>
        ) : null}

          {/* Favorite Heart Button */}
          <TouchableOpacity
            onPress={onFavoritePress}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            style={[
              styles.heartButton,
              { backgroundColor: "rgba(255, 255, 255, 0.94)" },
            ]}
          >
            <Heart
              size={14}
              color={isFavorite ? "#F97316" : colors.textMuted}
              fill={isFavorite ? "#F97316" : "transparent"}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Details */}
      <View style={styles.content}>
        {/* Condition & Campus Meta */}
        <View style={styles.bottomMetaRow}>
          <View style={[styles.conditionBadge, { backgroundColor: "#F3F5F9" }]}>
            <Text numberOfLines={1} style={[styles.conditionShort, { color: colors.textSecondary }]}>
              {product.condition.replace(/Used • |Brand New • /g, "")}
            </Text>
          </View>
          <View style={styles.campusTag}>
            <MapPin size={10} color={colors.textMuted} />
            <Text numberOfLines={1} style={[styles.campusText, { color: colors.textMuted }]}>
              {product.location.split("(")[0].trim()}
            </Text>
          </View>
        </View>

        {/* Title */}
        <Text numberOfLines={1} style={[styles.title, { color: colors.textPrimary }]}>
          {product.title}
        </Text>

        {/* Description: max 2 lines with ... */}
        <Text
          numberOfLines={2}
          ellipsizeMode="tail"
          style={[styles.description, { color: colors.textSecondary }]}
        >
          {product.description?.trim() || `${product.condition} · ${product.location}`}
        </Text>

        {/* Seller Address & Contact */}
        {(product.sellerContactAddress || product.sellerContactPhone) && (
          <View style={styles.contactRow}>
            {product.sellerContactAddress ? (
              <Text numberOfLines={1} style={[styles.contactText, { color: colors.textMuted }]}>
                {product.sellerContactAddress}
              </Text>
            ) : null}
            {product.sellerContactPhone ? (
              <View style={styles.phoneTag}>
                <Phone size={9} color="#059669" />
                <Text numberOfLines={1} style={styles.phoneText}>
                  {product.sellerContactPhone}
                </Text>
              </View>
            ) : null}
          </View>
        )}

        {/* Price Row */}
        <View style={[styles.priceRow, { borderTopColor: colors.border }]}>
          <Text style={[styles.price, { color: colors.textPrimary }]}>
            ETB {product.price.toLocaleString()}
          </Text>
          {product.originalPrice && product.originalPrice > product.price && (
            <Text style={[styles.originalPrice, { color: colors.textMuted }]}>
              ETB {product.originalPrice.toLocaleString()}
            </Text>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    width: "100%",
    borderRadius: 22,
    borderWidth: 1,
    overflow: "hidden",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
  imageStage: {
    padding: 8,
    paddingBottom: 0,
  },
  imageContainer: {
    width: "100%",
    aspectRatio: 1.35,
    borderRadius: 16,
    overflow: "hidden",
    position: "relative",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  badge: {
    position: "absolute",
    top: 7,
    left: 7,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.2,
  },
  heartButton: {
    position: "absolute",
    top: 7,
    right: 7,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  content: {
    padding: 11,
    paddingTop: 9,
  },
  title: {
    fontSize: 13.5,
    fontWeight: "700",
    lineHeight: 18,
    marginTop: 7,
  },
  description: {
    fontSize: 11,
    lineHeight: 15,
    minHeight: 30,
    marginTop: 3,
    marginBottom: 6,
  },
  contactRow: {
    marginBottom: 6,
    gap: 2,
  },
  contactText: {
    fontSize: 9.5,
    fontWeight: "600",
  },
  phoneTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  phoneText: {
    fontSize: 9.5,
    fontWeight: "700",
    color: "#059669",
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 5,
    marginTop: 9,
    paddingTop: 8,
    borderTopWidth: 1,
  },
  price: {
    fontSize: 14.5,
    fontWeight: "800",
  },
  originalPrice: {
    fontSize: 10,
    textDecorationLine: "line-through",
  },
  bottomMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  campusTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    flex: 1,
    minWidth: 0,
    justifyContent: "flex-end",
  },
  campusText: {
    fontSize: 10,
    fontWeight: "500",
    flexShrink: 1,
  },
  conditionBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 999,
    flexShrink: 0,
  },
  conditionShort: {
    fontSize: 9.5,
    fontWeight: "700",
  },
});
