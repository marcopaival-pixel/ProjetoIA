"use client";

import { useEffect, useState } from "react";
import { useWeather } from "@/contexts/weather-context";

export type HUDState = "idle" | "listening" | "thinking" | "speaking" | "interrupted";

const SIZE_MAP = { sm: 120, md: 160, lg: 220, xl: 300, xxl: 450, hero: 580 };

const CX = 120;
const CY = 120;
const BARS = 9;

function hex2rgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

function buildTicks() {
  const ticks: { x1: number; y1: number; x2: number; y2: number; isMajor: boolean; isMed: boolean }[] = [];
  for (let i = 0; i < 60; i++) {
    const deg = i * 6;
    const rad = (deg - 90) * (Math.PI / 180);
    const isMajor = deg % 90 === 0;
    const isMed = !isMajor && deg % 30 === 0;
    const outerR = 84;
    const innerR = isMajor ? 75 : isMed ? 79 : 81.5;
    
    // Arredondar para 4 casas decimais para evitar erro de hidratação (diferença de precisão Node vs Browser)
    ticks.push({
      x1: Number((CX + outerR * Math.cos(rad)).toFixed(4)),
      y1: Number((CY + outerR * Math.sin(rad)).toFixed(4)),
      x2: Number((CX + innerR * Math.cos(rad)).toFixed(4)),
      y2: Number((CY + innerR * Math.sin(rad)).toFixed(4)),
      isMajor,
      isMed,
    });
  }
  return ticks;
}

const TICKS = buildTicks();

const IDLE_DOTS = [0, 72, 144, 216, 288].map((deg, i) => {
  const rad = (deg - 90) * (Math.PI / 180);
  return { 
    cx: Number((CX + 42 * Math.cos(rad)).toFixed(4)), 
    cy: Number((CY + 42 * Math.sin(rad)).toFixed(4)), 
    delay: i * 0.5 
  };
});

interface HUDAvatarProps {
  state?: HUDState;
  primaryColor?: string;
  size?: "sm" | "md" | "lg" | "xl" | "xxl" | "hero";
  showLabel?: boolean;
  aiName?: string;
  premium?: boolean;
  micLevel?: number;
}

export function HUDAvatar({
  state = "idle",
  primaryColor = "#6366f1",
  size = "md",
  showLabel = false,
  aiName = "Minha IA",
  premium,
  micLevel = 0,
}: HUDAvatarProps) {
  const px = SIZE_MAP[size];
  const isPremium =
    typeof premium === "boolean"
      ? premium
      : size === "xxl" || size === "hero";
  const [bars, setBars] = useState<number[]>(() => Array(BARS).fill(0.2));

  const { weather } = useWeather();
  const condition = weather?.condition || "sunny";

  const weatherColors = {
    sunny: "#f59e0b",
    rainy: "#3b82f6",
    stormy: "#8b5cf6",
    snowy: "#e2e8f0",
    night: "#312e81",
    cloudy: "#64748b",
  };

  const activeColor = primaryColor === "#6366f1" ? (weatherColors[condition] || primaryColor) : primaryColor;

  useEffect(() => {
    if (state !== "speaking" && state !== "listening") {
      setBars(Array(BARS).fill(0.2));
      return;
    }

    if (state === "listening") {
      const center = (BARS - 1) / 2;
      setBars(
        Array(BARS)
          .fill(0)
          .map((_, i) => {
            const dist = Math.abs(i - center);
            const envelope = 1 - (dist / center) * 0.4;
            const level = micLevel ?? 0;
            const rand = 0.5 + Math.random() * 0.5;
            return Math.min(1.2, (0.05 + level * 2.8 * rand) * envelope);
          })
      );
      return;
    }

    const iv = setInterval(() => {
      setBars(
        Array(BARS)
          .fill(0)
          .map((_, i) => {
            const center = (BARS - 1) / 2;
            const envelope = 1 - (Math.abs(i - center) / center) * 0.35;
            return (0.15 + Math.random() * 0.85) * envelope;
          })
      );
    }, 120);
    return () => clearInterval(iv);
  }, [state, micLevel]);

  const c = (a: number) => hex2rgba(activeColor, a);

  const outerDur = state === "speaking" ? "5s" : state === "listening" ? "10s" : state === "interrupted" ? "3s" : "22s";
  const innerDur = state === "speaking" ? "3.5s" : state === "listening" ? "7s" : state === "interrupted" ? "2s" : "15s";
  const pulseDur = state === "speaking" ? "0.4s" : state === "listening" ? "0.9s" : state === "interrupted" ? "0.6s" : "3s";

  // Usar um ID estático estável para que o Chrome/Edge atualize as cores do gradiente SVG em tempo real
  const uid = "static-hud-avatar";

  const barW = 4.5;
  const barGap = 3;
  const totalBarsW = BARS * barW + (BARS - 1) * barGap;
  const maxBarH = 38;

  const stateLabel =
    state === "idle" ? "Disponível" :
    state === "listening" ? "Ouvindo..." :
    state === "thinking" ? "Processando..." :
    state === "interrupted" ? "Interrompida" :
    "Falando...";

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyItems: "center", justifyContent: "center", gap: 12, userSelect: "none", width: px, height: px, maxWidth: "100%", maxHeight: "100%" }}>
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          maxWidth: "100%",
          maxHeight: "100%",
          aspectRatio: "1 / 1",
          animation: isPremium ? "hud-float 6s ease-in-out infinite" : undefined,
        }}
      >
        {isPremium && (
          <>
            <div
              aria-hidden
              style={{
                position: "absolute",
                inset: "-18%",
                borderRadius: "50%",
                background: `radial-gradient(circle, ${c(0.22)} 0%, ${c(0.08)} 35%, transparent 70%)`,
                filter: "blur(28px)",
                pointerEvents: "none",
              }}
            />
            <div
              aria-hidden
              style={{
                position: "absolute",
                inset: "-8%",
                borderRadius: "50%",
                background: `radial-gradient(circle at 50% 45%, ${c(0.12)} 0%, transparent 55%)`,
                pointerEvents: "none",
              }}
            />
          </>
        )}
        <svg viewBox="0 0 240 240" style={{ position: "relative", zIndex: 1, width: "100%", height: "100%" }}>
          <defs>
            <radialGradient id={`hud-bg-${uid}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%"   stopColor={activeColor} stopOpacity={isPremium ? "0.2" : "0.14"} />
              <stop offset="100%" stopColor={activeColor} stopOpacity="0.01" />
            </radialGradient>
 
            <radialGradient id={`hud-core-${uid}`} cx="38%" cy="32%" r="65%">
              <stop offset="0%"   stopColor="#ffffff" stopOpacity="1" />
              <stop offset="22%"  stopColor="#f0fdff" stopOpacity="0.98" />
              <stop offset="45%"  stopColor={activeColor} stopOpacity="0.95" />
              <stop offset="100%" stopColor={activeColor} stopOpacity="0.25" />
            </radialGradient>

            <linearGradient id={`hud-sweep-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="45%" stopColor="#ffffff" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </linearGradient>

            <filter id={`hud-glow-${uid}`} x="-60%" y="-60%" width="220%" height="220%">
              <feGaussianBlur stdDeviation={isPremium ? "6" : "5"} result="b" />
              <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>

            <filter id={`hud-glow2-${uid}`} x="-100%" y="-100%" width="300%" height="300%">
              <feGaussianBlur stdDeviation={isPremium ? "14" : "11"} result="b" />
              <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>

            <filter id={`hud-bloom-${uid}`} x="-120%" y="-120%" width="340%" height="340%">
              <feGaussianBlur stdDeviation="18" result="b" />
              <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>

            <clipPath id={`hud-clip-${uid}`}>
              <circle cx={CX} cy={CY} r="30" />
            </clipPath>
          </defs>

          {/* ── Background glow ── */}
          {isPremium && (
            <circle cx={CX} cy={CY} r="118" fill={c(0.06)} filter={`url(#hud-bloom-${uid})`} />
          )}
          <circle cx={CX} cy={CY} r="116" fill={`url(#hud-bg-${uid})`} />
          <circle cx={CX} cy={CY} r="116" fill="none" stroke={c(isPremium ? 0.16 : 0.1)} strokeWidth="1" />

          {isPremium && (
            <g style={{ transformBox: "fill-box", transformOrigin: "center", animation: `hud-cw ${state === "thinking" ? "4s" : "18s"} linear infinite` }}>
              <circle cx={CX} cy={CY} r="112" fill="none"
                stroke={`url(#hud-sweep-${uid})`} strokeWidth="1.2"
                strokeDasharray="18 222" strokeLinecap="round" opacity="0.55" />
            </g>
          )}

          {/* ── Outer block ring – CW ── */}
          <g style={{ transformBox: "fill-box", transformOrigin: "center", animation: `hud-cw ${outerDur} linear infinite` }}>
            <circle cx={CX} cy={CY} r="108" fill="none"
              stroke={c(0.75)} strokeWidth="9" strokeLinecap="butt"
              strokeDasharray="20 7.3" />
          </g>

          {/* ── Thin segmented ring – CCW ── */}
          <g style={{ transformBox: "fill-box", transformOrigin: "center", animation: `hud-ccw ${innerDur} linear infinite` }}>
            <circle cx={CX} cy={CY} r="97" fill="none"
              stroke={c(0.85)} strokeWidth="2.5" strokeLinecap="butt"
              strokeDasharray="48 12 8 12" />
          </g>

          {/* ── Static outer thin ring ── */}
          <circle cx={CX} cy={CY} r="89" fill="none" stroke={c(0.28)} strokeWidth="1" />

          {/* ── Tick marks ── */}
          {TICKS.map((t, i) => (
            <line key={i}
              x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2}
              stroke={t.isMajor ? "#ffffff" : c(t.isMed ? 0.8 : 0.4)}
              strokeWidth={t.isMajor ? 2 : t.isMed ? 1.5 : 0.8}
              strokeOpacity={t.isMajor ? 0.85 : t.isMed ? 0.6 : 0.35}
            />
          ))}

          {/* Tick ring base */}
          <circle cx={CX} cy={CY} r="84" fill="none" stroke={c(0.22)} strokeWidth="0.8" />

          {/* ── Inner dashed ring ── */}
          <circle cx={CX} cy={CY} r="72" fill="none"
            stroke={c(0.45)} strokeWidth="1.3" strokeDasharray="2.5 4.5" />

          {/* ── Inner fine ring ── */}
          <circle cx={CX} cy={CY} r="62" fill="none" stroke={c(0.2)} strokeWidth="0.8" />

          {/* ── Cardinal square indicators (r=84) ── */}
          {([0, 90, 180, 270] as const).map((deg) => {
            const rad = (deg - 90) * (Math.PI / 180);
            const x = CX + 84 * Math.cos(rad);
            const y = CY + 84 * Math.sin(rad);
            return (
              <rect key={deg} x={x - 3.5} y={y - 3.5} width={7} height={7}
                fill={activeColor} opacity={0.85}
                transform={`rotate(${deg},${x},${y})`} />
            );
          })}

          {/* ── Corner brackets (r=97 at 45° intervals) ── */}
          {[45, 135, 225, 315].map((deg) => {
            const rad = (deg - 90) * (Math.PI / 180);
            const x = CX + 97 * Math.cos(rad);
            const y = CY + 97 * Math.sin(rad);
            return (
              <g key={deg} transform={`translate(${x},${y}) rotate(${deg - 45})`}>
                <path d="M-6,-6 L-6,6 L6,6" fill="none"
                  stroke={c(0.7)} strokeWidth="1.8" strokeLinecap="square" />
              </g>
            );
          })}

          {/* ── THINKING: inner spinner ── */}
          {state === "thinking" && (
            <g style={{ transformBox: "fill-box", transformOrigin: "center", animation: "hud-cw 1.1s linear infinite" }}>
              <circle cx={CX} cy={CY} r="50" fill="none"
                stroke={activeColor} strokeWidth="3"
                strokeDasharray="36 128" strokeLinecap="round" opacity="0.9" />
              <circle cx={CX} cy={CY} r="50" fill="none"
                stroke="white" strokeWidth="1.5"
                strokeDasharray="12 152" strokeLinecap="round" opacity="0.7" />
            </g>
          )}

          {/* ── LISTENING: expanding ping rings ── */}
          {state === "listening" && (
            <>
              <circle cx={CX} cy={CY} r="40" fill="none"
                stroke={activeColor} strokeWidth="2"
                style={{ transformBox: "fill-box", transformOrigin: "center", animation: "hud-ping 1.6s ease-out infinite" }} />
              <circle cx={CX} cy={CY} r="40" fill="none"
                stroke={activeColor} strokeWidth="2"
                style={{ transformBox: "fill-box", transformOrigin: "center", animation: "hud-ping 1.6s ease-out infinite 0.72s" }} />
            </>
          )}

          {/* ── INTERRUPTED: dynamic pulsing ring ── */}
          {state === "interrupted" && (
            <>
              <circle cx={CX} cy={CY} r="42" fill="none"
                stroke={activeColor} strokeWidth="2.5"
                style={{ transformBox: "fill-box", transformOrigin: "center", animation: "hud-pulse 0.6s ease-in-out infinite" }}
                opacity={0.9} />
              <circle cx={CX} cy={CY} r="42" fill="none"
                stroke={activeColor} strokeWidth="1"
                style={{ transformBox: "fill-box", transformOrigin: "center", animation: "hud-ping 1.2s ease-out infinite" }}
                opacity={0.5} />
            </>
          )}

          {/* ── Core outer glow ── */}
          <circle cx={CX} cy={CY} r="36"
            fill={c(0.1)}
            filter={`url(#hud-glow2-${uid})`}
            style={{ transformBox: "fill-box", transformOrigin: "center", animation: `hud-pulse ${pulseDur} ease-in-out infinite` }} />

          {/* ── Core sphere ── */}
          <circle cx={CX} cy={CY} r="28"
            fill={`url(#hud-core-${uid})`}
            filter={`url(#hud-glow-${uid})`}
            style={{ transformBox: "fill-box", transformOrigin: "center", animation: `hud-pulse ${pulseDur} ease-in-out infinite` }} />

          {isPremium && (
            <ellipse cx={CX - 7} cy={CY - 9} rx="9" ry="6"
              fill="white" fillOpacity="0.35"
              transform={`rotate(-25 ${CX - 7} ${CY - 9})`} />
          )}

          {/* Core bright center */}
          <circle cx={CX} cy={CY} r="14"
            fill="white" fillOpacity="0.96"
            filter={`url(#hud-glow-${uid})`} />

          {isPremium && (
            <circle cx={CX} cy={CY} r="8"
              fill="white" fillOpacity="0.55"
              style={{ transformBox: "fill-box", transformOrigin: "center", animation: `hud-pulse ${pulseDur} ease-in-out infinite` }} />
          )}

          {/* ── SPEAKING / LISTENING: audio bars ── */}
          {(state === "speaking" || state === "listening") && bars.map((h, i) => {
            const bx = CX - totalBarsW / 2 + i * (barW + barGap);
            const barH = Math.max(4, h * maxBarH);
            return (
              <rect key={i}
                x={bx} y={CY - barH / 2}
                width={barW} height={barH} rx="2"
                fill="white" fillOpacity={0.55 + h * 0.45}
                clipPath={`url(#hud-clip-${uid})`} />
            );
          })}

          {/* ── IDLE: orbiting dots ── */}
          {state === "idle" && IDLE_DOTS.map((d, i) => (
            <circle key={i} cx={d.cx} cy={d.cy} r="2.5"
              fill={primaryColor}
              style={{
                transformBox: "fill-box", transformOrigin: "center",
                animation: `hud-pulse 2.6s ease-in-out infinite ${d.delay}s`
              }} />
          ))}

          {isPremium && (
            <g style={{ transformBox: "fill-box", transformOrigin: "center", animation: "hud-ccw 28s linear infinite" }}>
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
                const rad = (deg - 90) * (Math.PI / 180);
                const x = CX + 105 * Math.cos(rad);
                const y = CY + 105 * Math.sin(rad);
                return (
                  <circle key={deg} cx={x} cy={y} r="1.2"
                    fill="white" fillOpacity={deg % 90 === 0 ? 0.7 : 0.35} />
                );
              })}
            </g>
          )}
        </svg>
      </div>

      {/* CSS keyframes injected once per component instance */}
      <style>{`
        @keyframes hud-cw   { to { transform: rotate(360deg);  } }
        @keyframes hud-ccw  { to { transform: rotate(-360deg); } }
        @keyframes hud-pulse {
          0%,100% { transform: scale(1);    opacity: 0.85; }
          50%     { transform: scale(1.09); opacity: 1;    }
        }
        @keyframes hud-ping {
          0%   { transform: scale(1);   opacity: 0.75; }
          100% { transform: scale(2.4); opacity: 0;    }
        }
        @keyframes hud-float {
          0%, 100% { transform: translateY(0px); }
          50%      { transform: translateY(-6px); }
        }
      `}</style>

      {showLabel && (
        <div style={{ textAlign: "center" }}>
          <p style={{ fontWeight: 600, color: "white", fontSize: px < 160 ? 12 : 14, margin: 0 }}>
            {aiName}
          </p>
          <p style={{ color: "#9ca3af", fontSize: 11, marginTop: 2 }}>
            {stateLabel}
          </p>
        </div>
      )}
    </div>
  );
}
