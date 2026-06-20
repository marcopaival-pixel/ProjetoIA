"use client";

import { useEffect, useState } from "react";

export type LumenState = "idle" | "listening" | "thinking" | "speaking";

const SIZE_MAP = {
  sm: 96,
  md: 140,
  lg: 200,
  xl: 280,
  hero: 360,
} as const;

export type LumenSize = keyof typeof SIZE_MAP;

interface LumenAvatarProps {
  state?: LumenState;
  primaryColor?: string;
  secondaryColor?: string;
  size?: LumenSize;
  showLabel?: boolean;
  label?: string;
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

function rgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${alpha})`;
}

function lighten(hex: string, amount: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgb(${Math.min(255, r + amount)},${Math.min(255, g + amount)},${Math.min(255, b + amount)})`;
}

const STATE_LABELS: Record<LumenState, string> = {
  idle: "Disponível",
  listening: "Ouvindo",
  thinking: "Processando",
  speaking: "Respondendo",
};

export function LumenAvatar({
  state = "idle",
  primaryColor = "#6366f1",
  secondaryColor,
  size = "md",
  showLabel = false,
  label,
}: LumenAvatarProps) {
  const px = SIZE_MAP[size];
  const accent = secondaryColor ?? lighten(primaryColor, 60);
  const uid = primaryColor.replace(/[^a-z0-9]/gi, "");
  const [bars, setBars] = useState([0.3, 0.5, 0.7, 0.5, 0.3]);

  useEffect(() => {
    if (state !== "speaking") return;
    const iv = setInterval(() => {
      setBars(
        Array(5)
          .fill(0)
          .map(() => 0.2 + Math.random() * 0.8)
      );
    }, 110);
    return () => clearInterval(iv);
  }, [state]);

  const orbitSpeed =
    state === "thinking" ? "8s" : state === "listening" ? "14s" : state === "speaking" ? "10s" : "24s";
  const pulseSpeed = state === "speaking" ? "0.5s" : state === "listening" ? "1.2s" : "3.5s";

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 14,
        userSelect: "none",
      }}
    >
      <div
        style={{
          position: "relative",
          width: px,
          height: px,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {/* Outer ambient glow */}
        <div
          aria-hidden
          className="lumen-breathe"
          style={{
            position: "absolute",
            inset: "-12%",
            borderRadius: "50%",
            background: `radial-gradient(circle, ${rgba(primaryColor, 0.18)} 0%, transparent 68%)`,
            animationDuration: pulseSpeed,
            filter: "blur(18px)",
          }}
        />

        <svg
          viewBox="0 0 200 200"
          width={px}
          height={px}
          style={{ position: "relative", zIndex: 1, overflow: "visible" }}
        >
          <defs>
            <radialGradient id={`lumen-core-${uid}`} cx="38%" cy="32%" r="65%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
              <stop offset="30%" stopColor={accent} stopOpacity="0.95" />
              <stop offset="70%" stopColor={primaryColor} stopOpacity="0.9" />
              <stop offset="100%" stopColor={primaryColor} stopOpacity="0.2" />
            </radialGradient>

            <radialGradient id={`lumen-bg-${uid}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={primaryColor} stopOpacity="0.12" />
              <stop offset="100%" stopColor={primaryColor} stopOpacity="0" />
            </radialGradient>

            <linearGradient id={`lumen-arc-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={primaryColor} stopOpacity="0" />
              <stop offset="40%" stopColor={accent} stopOpacity="0.7" />
              <stop offset="100%" stopColor={primaryColor} stopOpacity="0" />
            </linearGradient>

            <filter id={`lumen-glow-${uid}`} x="-80%" y="-80%" width="260%" height="260%">
              <feGaussianBlur stdDeviation="4" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Soft background disc */}
          <circle cx="100" cy="100" r="92" fill={`url(#lumen-bg-${uid})`} />

          {/* Orbit ring 1 — thin elegant arc */}
          <g
            className="lumen-orbit-cw"
            style={{ animationDuration: orbitSpeed }}
          >
            <ellipse
              cx="100"
              cy="100"
              rx="78"
              ry="32"
              fill="none"
              stroke={`url(#lumen-arc-${uid})`}
              strokeWidth="1.2"
              opacity="0.85"
              transform="rotate(-20 100 100)"
            />
            <circle cx="178" cy="100" r="3" fill={accent} opacity="0.9" filter={`url(#lumen-glow-${uid})`} />
          </g>

          {/* Orbit ring 2 — counter rotation */}
          <g
            className="lumen-orbit-ccw"
            style={{ animationDuration: orbitSpeed }}
          >
            <ellipse
              cx="100"
              cy="100"
              rx="68"
              ry="68"
              fill="none"
              stroke={rgba(primaryColor, 0.22)}
              strokeWidth="0.8"
              strokeDasharray="4 12"
            />
            <circle cx="32" cy="100" r="2.5" fill={primaryColor} opacity="0.7" />
            <circle cx="168" cy="100" r="2" fill={accent} opacity="0.6" />
          </g>

          {/* Core orb */}
          <circle
            cx="100"
            cy="100"
            r={state === "listening" ? 34 : state === "speaking" ? 36 : 32}
            fill={`url(#lumen-core-${uid})`}
            filter={`url(#lumen-glow-${uid})`}
            className="lumen-breathe"
            style={{ transition: "r 0.4s ease", animationDuration: pulseSpeed }}
          />

          {/* Inner highlight */}
          <ellipse cx="88" cy="86" rx="10" ry="7" fill="#ffffff" opacity="0.35" />

          {/* Speaking waveform */}
          {state === "speaking" && (
            <g transform="translate(100,100)">
              {bars.map((h, i) => (
                <rect
                  key={i}
                  x={-22 + i * 9}
                  y={-h * 10}
                  width={4}
                  height={h * 20}
                  rx={2}
                  fill="#ffffff"
                  opacity={0.55 + h * 0.35}
                />
              ))}
            </g>
          )}

          {/* Thinking dots */}
          {state === "thinking" && (
            <g>
              {[0, 1, 2].map((i) => (
                <circle
                  key={i}
                  cx={88 + i * 12}
                  cy="100"
                  r="3"
                  fill="#ffffff"
                  opacity="0.7"
                  className="lumen-dot"
                  style={{ animationDelay: `${i * 0.2}s` }}
                />
              ))}
            </g>
          )}

          {/* Listening ripple */}
          {state === "listening" && (
            <>
              <circle
                cx="100"
                cy="100"
                r="44"
                fill="none"
                stroke={rgba(accent, 0.4)}
                strokeWidth="1"
                className="lumen-ripple"
              />
              <circle
                cx="100"
                cy="100"
                r="44"
                fill="none"
                stroke={rgba(primaryColor, 0.25)}
                strokeWidth="1"
                className="lumen-ripple"
                style={{ animationDelay: "0.6s" }}
              />
            </>
          )}
        </svg>
      </div>

      {showLabel && (
        <div style={{ textAlign: "center" }}>
          {label && (
            <p style={{ color: "#e2e8f0", fontSize: 13, fontWeight: 600, marginBottom: 2 }}>{label}</p>
          )}
          <p style={{ color: "#64748b", fontSize: 11, letterSpacing: "0.06em" }}>
            {STATE_LABELS[state]}
          </p>
        </div>
      )}
    </div>
  );
}
