"use client";

import { useEffect, useState } from "react";
import { LumenAvatar } from "@/components/avatar/lumen-avatar";
import styles from "@/app/(auth)/login/login.module.css";

type SplashPhase = "init" | "loading" | "done";

export function LoginSplash() {
  const [phase, setPhase] = useState<SplashPhase>("init");
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const t1 = setTimeout(() => setPhase("loading"), 400);
    const t2 = setTimeout(() => setPhase("done"), 1800);

    const interval = setInterval(() => {
      setProgress((p) => Math.min(p + 4, 100));
    }, 50);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearInterval(interval);
    };
  }, []);

  return (
    <div className={`${styles.splash} ${phase === "done" ? styles.splashHidden : ""}`}>
      <div className={styles.splashBrand}>
        <div className={styles.splashLogo}>
          <LumenAvatar state="idle" primaryColor="#6366f1" secondaryColor="#a5b4fc" size="sm" />
        </div>
        <span className={styles.splashWordmark}>Nexus AI</span>
      </div>

      <div className={styles.splashProgressTrack}>
        <div className={styles.splashProgressBar} style={{ width: `${progress}%` }} />
      </div>

      <p className={styles.splashText}>
        {phase === "init" ? "Preparando ambiente…" : "Carregando sua experiência…"}
      </p>
    </div>
  );
}
