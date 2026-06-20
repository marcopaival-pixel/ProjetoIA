"use client";

import { useRef, useState, useCallback } from "react";
import { CheckCircle2 } from "lucide-react";
import { LumenAvatar } from "@/components/avatar/lumen-avatar";
import styles from "@/app/(auth)/login/login.module.css";

export type AuthBrandPanelProps = {
  eyebrow: string;
  headline: string;
  subhead: string;
  capabilities: readonly string[];
};

export function AuthBrandPanel({
  eyebrow,
  headline,
  subhead,
  capabilities,
}: AuthBrandPanelProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [hovered, setHovered] = useState(false);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 14;
    const y = ((e.clientY - rect.top) / rect.height - 0.5) * 10;
    setParallax({ x, y });
  }, []);

  const handleMouseLeave = useCallback(() => {
    setParallax({ x: 0, y: 0 });
    setHovered(false);
  }, []);

  return (
    <div
      ref={containerRef}
      className={styles.ecosystem}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <div
        className={styles.coreContainer}
        style={{ transform: `translate(${parallax.x}px, ${parallax.y * 0.6}px)` }}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        <div className={`${styles.coreAvatar} ${hovered ? styles.coreAvatarHovered : ""}`}>
          <LumenAvatar
            state={hovered ? "listening" : "idle"}
            primaryColor="#6366f1"
            secondaryColor="#a5b4fc"
            size="hero"
          />
        </div>
      </div>

      <div className={styles.textContent}>
        <p className={styles.eyebrow}>{eyebrow}</p>
        <h1 className={styles.headline}>{headline}</h1>
        <p className={styles.subhead}>{subhead}</p>

        <ul className={styles.capabilities}>
          {capabilities.map((cap) => (
            <li key={cap} className={styles.capability}>
              <CheckCircle2 className={styles.capabilityIcon} size={15} />
              {cap}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
