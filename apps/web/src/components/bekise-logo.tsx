"use client";

import React from "react";

export interface BekiseLogoProps {
  className?: string;
  size?: number;
  showText?: boolean;
}

export function BekiseLogo({
  className = "",
  size = 32,
  showText = true,
}: BekiseLogoProps) {
  if (!showText) {
    const iconHeight = Math.round(size * 1.05);
    const iconWidth = Math.round(iconHeight * (879 / 696));
    return (
      <div className={`inline-flex items-center select-none ${className}`}>
        <img
          src="/images/logos/bekise-icon.png"
          alt="Bekise"
          width={iconWidth}
          height={iconHeight}
          draggable={false}
          style={{ height: iconHeight, width: iconWidth }}
          className="object-contain shrink-0 transition-transform duration-200 group-hover:scale-105"
        />
      </div>
    );
  }

  const logoHeight = Math.round(size * 1.06);
  const logoWidth = Math.round(logoHeight * (1674 / 506));

  return (
    <div className={`inline-flex items-center select-none ${className}`}>
      <img
        src="/images/logos/bekise-logo.png"
        alt="Bekise"
        width={logoWidth}
        height={logoHeight}
        draggable={false}
        style={{ height: logoHeight, width: logoWidth }}
        className="object-contain shrink-0 transition-transform duration-200 group-hover:scale-[1.02]"
      />
    </div>
  );
}
