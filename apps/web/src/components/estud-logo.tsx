"use client";

import React, { useState, useEffect } from "react";
import { useTheme } from "next-themes";

export interface EstudLogoProps {
  className?: string;
  size?: number;
  showText?: boolean;
  variant?: "auto" | "light" | "dark";
}

export function EstudLogo({
  className = "",
  size = 30,
  showText = true,
  variant = "auto",
}: EstudLogoProps) {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark =
    variant === "dark" ||
    (variant === "auto" && mounted && resolvedTheme === "dark");

  const capColor = isDark ? "#FFFFFF" : "#0A2458";
  const textColor = isDark ? "#FFFFFF" : "#0A2458";
  const markHeight = Math.round(size * 1.08);
  const markWidth = Math.round(markHeight * (36 / 44));
  const wordSize = Math.round(size * 0.78);

  return (
    <div className={`inline-flex items-end select-none ${className}`}>
      <svg
        width={markWidth}
        height={markHeight}
        viewBox="0 0 36 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Estud Brand Mark"
        className="shrink-0 transition-transform duration-200 group-hover:scale-105"
      >
        <polygon points="18,2 34,8.5 18,15 2,8.5" fill={capColor} />
        <path
          d="M8.5 12V17.5C8.5 19.3 12.8 20.8 18 20.8C23.2 20.8 27.5 19.3 27.5 17.5V12L18 15.5L8.5 12Z"
          fill={capColor}
          opacity={0.94}
        />
        <path
          d="M4.5 9.8V17"
          stroke="#F97316"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="4.5" cy="18.6" r="1.9" fill="#F97316" />
        <path
          d="M29.8 32.2C29.8 26.8 25.5 22.8 19.1 22.8C12.4 22.8 7.8 27.3 7.8 33.4C7.8 39.6 12.4 43.6 19.4 43.6C24.1 43.6 27.6 41.7 29.3 38.6L24.8 36.2C23.7 37.8 21.8 38.7 19.5 38.7C16.2 38.7 13.9 37.1 13.4 34.7H29.7C29.8 33.9 29.8 33.1 29.8 32.2ZM13.6 31.1C14.2 28.8 16.3 27.2 19.0 27.2C21.7 27.2 23.7 28.8 24.2 31.1H13.6Z"
          fill="#F97316"
        />
      </svg>

      {showText && (
        <span
          style={{
            fontSize: wordSize,
            lineHeight: 0.9,
            color: textColor,
            marginLeft: -2,
            marginBottom: 1,
          }}
          className="font-black tracking-[-0.04em] transition-colors"
        >
          stud
        </span>
      )}
    </div>
  );
}
