"use client";

import { cn } from "@/lib/utils";
import type { AvatarExpression } from "@/lib/avatar";

type Props = {
  expression: AvatarExpression;
  voiceVolume?: number;
  micVolume?: number;
  listening?: boolean;
  speaking?: boolean;
  className?: string;
};

const EXPRESSION_LABELS: Partial<Record<AvatarExpression, string>> = {
  listening: "Escutando…",
  processing: "Buscando informações…",
  speaking: "Respondendo…",
};

export function HumanAvatar({
  expression,
  voiceVolume = 0,
  micVolume = 0,
  listening = false,
  speaking = false,
  className,
}: Props) {
  const lipOpen = speaking ? 0.35 + voiceVolume * 0.45 : listening ? 0.12 + micVolume * 0.2 : 0.05;
  const statusLabel = EXPRESSION_LABELS[expression];

  return (
    <div className={cn("human-avatar", `human-avatar--${expression}`, className)}>
      <div className="human-avatar__halo" />
      <div className="human-avatar__platform" />

      <div className="human-avatar__portrait">
        <div className="human-avatar__head">
          <div className="human-avatar__hair" />
          <div className="human-avatar__face">
            <div className="human-avatar__brow human-avatar__brow--left" />
            <div className="human-avatar__brow human-avatar__brow--right" />
            <div className="human-avatar__eyes">
              <span className="human-avatar__eye human-avatar__eye--left">
                <span className="human-avatar__pupil" />
              </span>
              <span className="human-avatar__eye human-avatar__eye--right">
                <span className="human-avatar__pupil" />
              </span>
            </div>
            <div className="human-avatar__nose" />
            <div className="human-avatar__mouth" style={{ transform: `scaleY(${lipOpen})` }} />
          </div>
          <div className="human-avatar__neck" />
          <div className="human-avatar__collar" />
        </div>
      </div>

      {listening && (
        <div className="human-avatar__waveform">
          {[...Array(9)].map((_, i) => {
            const center = Math.abs(i - 4);
            const h = 6 + micVolume * (28 - center * 4);
            return (
              <span
                key={i}
                className="human-avatar__wave-bar"
                style={{ height: `${h}px`, animationDelay: `${i * 0.05}s` }}
              />
            );
          })}
        </div>
      )}

      {statusLabel && <p className="human-avatar__status">{statusLabel}</p>}

      {expression === "processing" && (
        <div className="human-avatar__processing">
          <span className="human-avatar__spinner" />
          <span>Buscando informações…</span>
        </div>
      )}
    </div>
  );
}
