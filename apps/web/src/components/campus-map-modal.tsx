"use client";

import React, { useState } from "react";
import { MapPin, X, Building2 } from "lucide-react";
import { trpc } from "@/trpc/client";

export interface CampusHub {
  id: string;
  name: string;
  shortCode: string;
  city: string;
  gate: string;
  lat: number;
  lng: number;
}

// Coordinate directory for Ethiopian universities/cities used to project DB campuses on the embedded map
const KNOWN_COORDINATES: Array<{
  keywords: string[];
  lat: number;
  lng: number;
}> = [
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

function resolveCoordinates(text: string): { lat: number; lng: number } | null {
  const lower = text.toLowerCase();
  for (const entry of KNOWN_COORDINATES) {
    if (entry.keywords.some((kw) => lower.includes(kw))) {
      return { lat: entry.lat, lng: entry.lng };
    }
  }
  return null;
}

interface CampusMapModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialCampusId?: string;
}

export function CampusMapModal({
  isOpen,
  onClose,
  initialCampusId,
}: CampusMapModalProps) {
  const institutionsQuery = trpc.auth.listInstitutions.useQuery(undefined, {
    enabled: isOpen,
  });

  const adminCampuses: CampusHub[] = React.useMemo(() => {
    const insts = institutionsQuery.data ?? [];
    const list: CampusHub[] = [];
    for (const inst of insts) {
      if (!inst.campuses || inst.campuses.length === 0) {
        const coords = resolveCoordinates(`${inst.shortCode} ${inst.name} ${inst.city}`);
        list.push({
          id: inst.id,
          name: inst.name,
          shortCode: inst.shortCode,
          city: inst.city,
          gate: "Main Campus",
          lat: coords?.lat ?? 9.0354,
          lng: coords?.lng ?? 38.7615,
        });
      } else {
        for (const c of inst.campuses) {
          const coords = resolveCoordinates(`${inst.shortCode} ${inst.name} ${c.name} ${inst.city}`);
          list.push({
            id: c.id,
            name: `${inst.name} - ${c.name}`,
            shortCode: `${inst.shortCode} – ${c.name}`,
            city: inst.city,
            gate: c.details || "Verified Campus Location",
            lat: coords?.lat ?? 9.0354,
            lng: coords?.lng ?? 38.7615,
          });
        }
      }
    }
    return list;
  }, [institutionsQuery.data]);

  const [selectedCampusId, setSelectedCampusId] = useState<string | null>(null);

  React.useEffect(() => {
    setSelectedCampusId(null);
  }, [initialCampusId, isOpen]);

  if (!isOpen) return null;

  const rawLocation = (initialCampusId || "").trim();

  const hubMatch =
    (selectedCampusId && adminCampuses.find((h) => h.id === selectedCampusId)) ||
    (rawLocation
      ? adminCampuses.find((h) => {
          const q = rawLocation.toLowerCase();
          return (
            h.id.toLowerCase() === q ||
            h.shortCode.toLowerCase().includes(q) ||
            q.includes(h.shortCode.toLowerCase()) ||
            h.name.toLowerCase().includes(q) ||
            q.includes(h.name.toLowerCase()) ||
            h.city.toLowerCase().includes(q)
          );
        })
      : adminCampuses[0]) ||
    adminCampuses[0];

  const fallbackCoords = resolveCoordinates(rawLocation);
  const lat = hubMatch?.lat ?? fallbackCoords?.lat;
  const lng = hubMatch?.lng ?? fallbackCoords?.lng;

  const displayName = hubMatch?.name || rawLocation || "Campus Map";
  const displayAddress = hubMatch
    ? `${hubMatch.gate} · ${hubMatch.city}`
    : rawLocation || "Ethiopia";

  const embedUrl =
    lat !== undefined && lng !== undefined
      ? `https://maps.google.com/maps?q=${lat},${lng}&hl=en&z=16&output=embed`
      : `https://maps.google.com/maps?q=${encodeURIComponent(displayName + ", Ethiopia")}&hl=en&z=15&output=embed`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#0A2458]/40 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-2xl overflow-hidden rounded-[28px] bg-white border border-slate-100 shadow-[0_24px_64px_-16px_rgba(15,23,42,0.18)] flex flex-col text-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-white">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F97316]/12 text-[#F97316]">
              <MapPin className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 leading-tight truncate">
                {displayName}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 truncate">
                {displayAddress}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F5F9] text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 transition cursor-pointer shrink-0"
            aria-label="Close map"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Admin-configured Campus Switcher inside Map Modal */}
        {adminCampuses.length > 0 && (
          <div className="px-6 py-3 border-b border-slate-100 bg-[#F9FAFC] flex items-center gap-2 overflow-x-auto">
            <Building2 className="h-3.5 w-3.5 text-[#F97316] shrink-0" />
            {adminCampuses.map((c) => {
              const active = hubMatch?.id === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedCampusId(c.id)}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap transition cursor-pointer ${
                    active
                      ? "bg-[#F97316] text-white shadow-xs shadow-orange-500/25"
                      : "bg-white text-slate-600 border border-slate-200/70 hover:border-[#F97316]/50"
                  }`}
                >
                  {c.shortCode}
                </button>
              );
            })}
          </div>
        )}

        {/* In-App Embedded Map (stays inside Bekise without external redirect) */}
        <div className="relative w-full h-[360px] sm:h-[420px] bg-slate-100">
          <iframe
            title={`In-App Map of ${displayName}`}
            src={embedUrl}
            width="100%"
            height="100%"
            style={{ border: 0 }}
            allowFullScreen={false}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="w-full h-full"
          />
        </div>

        {/* Footer — stays in-app */}
        <div className="flex items-center justify-between px-6 py-3.5 border-t border-slate-100 bg-white">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>In-App Campus Location View</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-[#F97316] hover:bg-[#EA580C] px-6 py-2 text-xs font-bold text-white shadow-sm shadow-orange-500/25 transition cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
