import React, { useState } from "react";
import { View, Text, StyleSheet, Image, TouchableOpacity, Platform } from "react-native";
import { MapPin, Plus, Minus, Building2 } from "lucide-react-native";
import { useApp } from "../context/AppContext";

const KNOWN_COORDS: Array<{ keywords: string[]; lat: number; lng: number }> = [
  { keywords: ["4 kilo", "4kilo", "science"], lat: 9.0354, lng: 38.7615 },
  { keywords: ["5 kilo", "aait", "technology"], lat: 9.0438, lng: 38.7611 },
  { keywords: ["6 kilo", "6kilo", "main"], lat: 9.0478, lng: 38.7601 },
  { keywords: ["tikur", "anbessa", "medical", "health"], lat: 9.0195, lng: 38.7512 },
  { keywords: ["astu", "adama"], lat: 8.5562, lng: 39.2903 },
  { keywords: ["hawassa", "hu", "sidama"], lat: 7.0518, lng: 38.4877 },
  { keywords: ["jimma", "jit", "ju"], lat: 7.6766, lng: 36.8344 },
  { keywords: ["mekelle", "mu"], lat: 13.4872, lng: 39.4678 },
  { keywords: ["bahir dar", "bdu", "poly"], lat: 11.5975, lng: 37.3912 },
  { keywords: ["gondar", "uog"], lat: 12.603, lng: 37.4521 },
  { keywords: ["haramaya", "hru"], lat: 9.4222, lng: 42.0372 },
  { keywords: ["aau", "addis ababa"], lat: 9.0354, lng: 38.7615 },
];

export function resolveCampusCoordinates(text: string): { lat: number; lng: number } {
  const lower = (text || "").toLowerCase();
  for (const item of KNOWN_COORDS) {
    if (item.keywords.some((kw) => lower.includes(kw))) {
      return { lat: item.lat, lng: item.lng };
    }
  }
  return { lat: 9.0354, lng: 38.7615 };
}

function latLngToTile(lat: number, lng: number, zoom: number) {
  const n = Math.pow(2, zoom);
  const xFloat = ((lng + 180) / 360) * n;
  const latRad = (lat * Math.PI) / 180;
  const yFloat =
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
  const xTile = Math.floor(xFloat);
  const yTile = Math.floor(yFloat);
  const fracX = xFloat - xTile;
  const fracY = yFloat - yTile;
  return { xTile, yTile, fracX, fracY };
}

interface InAppCampusMapProps {
  locationName: string;
  details?: string;
  height?: number;
}

export function InAppCampusMap({
  locationName,
  details,
  height = 200,
}: InAppCampusMapProps) {
  const { colors, institutionsData } = useApp();
  const [zoom, setZoom] = useState(15);

  // Enrich with Admin DB institution/campus info if matched
  let matchedDetails = details;
  let matchedCity = "";
  if (institutionsData && institutionsData.length > 0) {
    const q = locationName.toLowerCase();
    for (const inst of institutionsData) {
      for (const c of inst.campuses || []) {
        const combo = `${inst.shortCode} – ${c.name}`.toLowerCase();
        if (combo === q || q.includes(c.name.toLowerCase()) || q.includes(inst.shortCode.toLowerCase())) {
          matchedCity = inst.city;
          if (!matchedDetails && c.details) matchedDetails = c.details;
          break;
        }
      }
    }
  }

  const { lat, lng } = resolveCampusCoordinates(`${locationName} ${matchedCity}`);
  const { xTile, yTile, fracX, fracY } = latLngToTile(lat, lng, zoom);

  if (Platform.OS === "web") {
    const embedSrc = `https://maps.google.com/maps?q=${lat},${lng}&hl=en&z=${zoom}&output=embed`;
    return (
      <View style={[styles.container, { height, borderColor: colors.border, backgroundColor: colors.cardElevated }]}>
        <iframe
          title={`Campus Map - ${locationName}`}
          src={embedSrc}
          style={{ width: "100%", height: "100%", border: 0 }}
          loading="lazy"
        />
        <View style={[styles.overlayBadge, { backgroundColor: "rgba(255,255,255,0.94)", borderColor: colors.border }]}>
          <Building2 size={12} color={colors.primary} />
          <Text numberOfLines={1} style={[styles.overlayText, { color: colors.textPrimary }]}>
            {locationName}{matchedDetails ? ` · ${matchedDetails}` : ""}
          </Text>
        </View>
      </View>
    );
  }

  // Native 3x3 OSM tile mosaic centered around campus tile
  const tileUrl = (dx: number, dy: number) =>
    `https://tile.openstreetmap.org/${zoom}/${xTile + dx}/${yTile + dy}.png`;

  return (
    <View style={[styles.container, { height, borderColor: colors.border, backgroundColor: colors.cardElevated }]}>
      <View style={styles.tileViewport}>
        {[-1, 0, 1].map((dy) => (
          <View key={dy} style={styles.tileRow}>
            {[-1, 0, 1].map((dx) => (
              <Image
                key={`${dx}-${dy}`}
                source={{
                  uri: tileUrl(dx, dy),
                  headers: { "User-Agent": "BekiseCampusApp/2.5" },
                }}
                style={styles.tileImg}
                resizeMode="cover"
              />
            ))}
          </View>
        ))}

        {/* Campus Pin projected onto center tile */}
        <View
          pointerEvents="none"
          style={[
            styles.pinWrapper,
            {
              left: `${((1 + fracX) / 3) * 100}%`,
              top: `${((1 + fracY) / 3) * 100}%`,
            },
          ]}
        >
          <View style={styles.pinBubble}>
            <MapPin size={18} color="#FFFFFF" />
          </View>
          <View style={styles.pinTail} />
        </View>
      </View>

      {/* In-App Zoom Controls */}
      <View style={styles.zoomControls}>
        <TouchableOpacity
          onPress={() => setZoom((z) => Math.min(17, z + 1))}
          style={[styles.zoomBtn, { backgroundColor: "rgba(255,255,255,0.95)", borderColor: colors.border }]}
        >
          <Plus size={14} color={colors.textPrimary} />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setZoom((z) => Math.max(13, z - 1))}
          style={[styles.zoomBtn, { backgroundColor: "rgba(255,255,255,0.95)", borderColor: colors.border }]}
        >
          <Minus size={14} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>

      {/* Bottom In-App Campus Label */}
      <View style={[styles.overlayBadge, { backgroundColor: "rgba(255,255,255,0.95)", borderColor: colors.border }]}>
        <MapPin size={12} color="#F97316" />
        <Text numberOfLines={1} style={[styles.overlayText, { color: colors.textPrimary }]}>
          {locationName}
          {matchedCity ? ` (${matchedCity})` : ""}
          {matchedDetails ? ` · ${matchedDetails}` : ""}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
    position: "relative",
  },
  tileViewport: {
    flex: 1,
    position: "relative",
  },
  tileRow: {
    flex: 1,
    flexDirection: "row",
  },
  tileImg: {
    flex: 1,
    height: "100%",
  },
  pinWrapper: {
    position: "absolute",
    marginLeft: -16,
    marginTop: -36,
    alignItems: "center",
  },
  pinBubble: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#F97316",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#FFFFFF",
    shadowColor: "#000",
    shadowOpacity: 0.35,
    shadowRadius: 4,
    elevation: 6,
  },
  pinTail: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 8,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderTopColor: "#F97316",
    marginTop: -2,
  },
  zoomControls: {
    position: "absolute",
    right: 10,
    top: 10,
    gap: 6,
  },
  zoomBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  overlayBadge: {
    position: "absolute",
    left: 10,
    right: 10,
    bottom: 10,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  overlayText: {
    fontSize: 11,
    fontWeight: "700",
    flex: 1,
  },
});
