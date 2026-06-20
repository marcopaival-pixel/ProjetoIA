"use client";

import { useState } from "react";
import { signIn, getSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Loader2, Mail, Lock, Eye, EyeOff, Shield } from "lucide-react";
import styles from "@/app/(auth)/login/login.module.css";
import { LoginSplash } from "@/components/auth/login-splash";
import { LoginEcosystem } from "@/components/auth/login-ecosystem";
import type { HostPortal } from "@/lib/security/host-portal";
import { getPostLoginPath } from "@/lib/security/host-portal";

type LoginStep = "idle" | "auth" | "sync";

const STEP_LABELS: Record<LoginStep, string> = {
  idle: "Entrar",
  auth: "Autenticando…",
  sync: "Carregando…",
};

type PortalLoginProps = {
  portal: HostPortal;
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  showRegister?: boolean;
};

export function PortalLogin({
  portal,
  title = "Bem-vindo de volta",
  subtitle = "Acesse o painel da sua inteligência artificial",
  eyebrow = "Nexus AI",
  showRegister = portal === "app",
}: PortalLoginProps) {
  const router = useRouter();
  const [step, setStep] = useState<LoginStep>("idle");
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({ email: "", password: "" });

  const loading = step !== "idle";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStep("auth");

    const result = await signIn("credentials", {
      email: form.email,
      password: form.password,
      portal,
      redirect: false,
    });

    if (result?.error) {
      setStep("idle");
      if (result.error === "USE_ADMIN_PORTAL") {
        toast.error("Superadministradores devem usar admin.nexus.com.br ou athenas.nexus.com.br.");
      } else {
        toast.error("Email ou senha incorretos.");
      }
      return;
    }

    setStep("sync");
    setTimeout(async () => {
      const session = await getSession();
      const isSuperAdmin = !!session?.user?.isSuperAdmin;
      const needsMfa =
        isSuperAdmin &&
        session?.user?.totpEnabled &&
        !session?.mfaVerified &&
        (portal === "admin" || portal === "athenas");

      if (needsMfa) {
        router.push("/mfa");
        return;
      }

      router.push(getPostLoginPath(portal, isSuperAdmin));
    }, 600);
  };

  return (
    <div className={styles.container}>
      <LoginSplash />

      <div className={styles.split}>
        <aside className={styles.avatarPanel}>
          <div className={styles.avatarPanelBg} />
          <div className={styles.avatarPanelGrain} />
          <div className={styles.avatarPanelGlow} />
          <div className={styles.avatarPanelInner}>
            <LoginEcosystem />
          </div>
        </aside>

        <section className={styles.loginPanel}>
          <div className={styles.loginPanelBg} />
          <div className={styles.loginPanelInner}>
            <div className={styles.formCard}>
              <div className={styles.formHeader}>
                <p className={styles.formEyebrow}>{eyebrow}</p>
                <h2 className={styles.formTitle}>{title}</h2>
                <p className={styles.formSubtitle}>{subtitle}</p>
              </div>

              <form onSubmit={handleSubmit} className={styles.form}>
                <div className={styles.inputGroup}>
                  <label className={styles.label} htmlFor="email">
                    Email
                  </label>
                  <div className={styles.inputWrap}>
                    <Mail className={styles.inputIcon} size={17} />
                    <input
                      id="email"
                      type="email"
                      required
                      autoComplete="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className={styles.input}
                      placeholder="voce@empresa.com"
                    />
                  </div>
                </div>

                <div className={styles.inputGroup}>
                  <label className={styles.label} htmlFor="password">
                    Senha
                  </label>
                  <div className={styles.inputWrap}>
                    <Lock className={styles.inputIcon} size={17} />
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      className={styles.input}
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className={styles.passwordToggle}
                      aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                    >
                      {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </div>

                <button type="submit" disabled={loading} className={styles.button}>
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  {STEP_LABELS[step]}
                </button>
              </form>

              <div className={styles.trust}>
                <Shield size={14} className={styles.trustIcon} />
                <span>Conexão criptografada · Acesso isolado por portal</span>
              </div>

              {showRegister && (
                <p className={styles.footer}>
                  Não possui acesso?{" "}
                  <Link href="/register" className={styles.link}>
                    Criar conta
                  </Link>
                </p>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
