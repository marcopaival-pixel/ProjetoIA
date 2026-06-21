import { cn } from "../../lib/cn";
import type { AvatarState } from "../../lib/voice";
import { orbitalGlowIntensity } from "../../lib/avatar";

type Props = {
  state: AvatarState;
  emotion?: string;
  listening: boolean;
  voiceVolume: number;
  micVolume: number;
  activeScale: number;
  activeGlowScale: number;
  primaryColor?: string;
};

export function OrbitalAvatar({
  state,
  emotion = "normal",
  listening,
  voiceVolume,
  micVolume,
  activeScale,
  activeGlowScale,
}: Props) {
  const currentVolume = listening ? micVolume : state === "speaking" ? voiceVolume : 0;
  const glowIntensity = orbitalGlowIntensity(emotion);

  return (
    <div
      className={cn("hud-rings", state, emotion, listening && "listening")}
      style={{ "--orbital-glow": glowIntensity } as React.CSSProperties}
    >
      <div className="hud-holo-grid">
        <div className="hud-scan-line" />
      </div>

      <div className="hud-ring hud-ring-outer-dashed" />
      <div className="hud-ring hud-ring-outer-blocks" />
      <div className="hud-ring hud-ring-mid-dashed" />
      <div className="hud-ring hud-ring-mid-solid" />
      <div
        className="hud-ring hud-ring-inner-glow"
        style={{
          transform: `scale(${activeGlowScale})`,
          transition: "transform 0.08s ease",
          opacity: glowIntensity,
        }}
      />

      {listening && (
        <div className="hud-particles-container">
          {[...Array(12)].map((_, i) => (
            <span
              key={i}
              className="hud-particle"
              style={{
                left: `${20 + Math.random() * 60}%`,
                bottom: "-10px",
                "--x-offset": `${-30 + Math.random() * 60}px`,
                "--drift": `${-20 + Math.random() * 40}px`,
                animationDelay: `${Math.random() * 1.5}s`,
                animationDuration: `${1.2 + Math.random() * 1}s`,
              } as React.CSSProperties}
            />
          ))}
        </div>
      )}

      {currentVolume > 0 && (
        <div className="hud-soundwaves">
          {[...Array(7)].map((_, i) => {
            const distanceToCenter = Math.abs(i - 3);
            const heightMult = (4 - distanceToCenter) * 12;
            const waveHeight = 8 + currentVolume * heightMult;
            return (
              <span
                key={i}
                className="hud-wave-bar"
                style={{
                  height: `${waveHeight}px`,
                  "--wave-color":
                    emotion === "error" ? "#f87171" : emotion === "success" ? "#34d399" : "#00f0ff",
                } as React.CSSProperties}
              />
            );
          })}
        </div>
      )}

      <div className="hud-core" style={{ transform: `scale(${activeScale})`, transition: "transform 0.08s ease" }}>
        <span className="hud-core-dot hud-core-dot-1" />
        <span className="hud-core-dot hud-core-dot-2" />
        <span className="hud-core-dot hud-core-dot-3" />
        <span className="hud-core-dot hud-core-dot-4" />
        <span className="hud-core-dot hud-core-dot-5" />
      </div>
    </div>
  );
}
