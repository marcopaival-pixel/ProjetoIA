"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { toast } from "sonner";
import {
  Loader2,
  User,
  Building2,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Shield,
  Sparkles,
} from "lucide-react";
import styles from "../login/login.module.css";
import { AuthBrandPanel } from "@/components/auth/auth-brand-panel";

const CAPABILITIES = [
  "Conta gratuita para começar",
  "IA treinada com seu conhecimento",
  "Painel completo desde o dia 1",
] as const;

export default function RegisterPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    organizationName: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || "Erro ao criar conta.");
        return;
      }

      await signIn("credentials", {
        email: form.email,
        password: form.password,
        redirect: false,
      });

      router.push("/dashboard");
      toast.success("Conta criada com sucesso!");
    } catch {
      toast.error("Erro ao criar conta. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.split}>
        <aside className={styles.avatarPanel}>
          <div className={styles.avatarPanelBg} />
          <div className={styles.avatarPanelGrain} />
          <div className={styles.avatarPanelGlow} />
          <div className={styles.avatarPanelInner}>
            <AuthBrandPanel
              eyebrow="Comece em minutos"
              headline="Sua IA começa aqui"
              subhead="Crie sua conta e configure assistentes especializados para o seu negócio."
              capabilities={CAPABILITIES}
            />
          </div>
        </aside>

        <section className={styles.loginPanel}>
          <div className={styles.loginPanelBg} />
          <div className={styles.loginPanelInner}>
            <div className={`${styles.formCard} ${styles.formCardWide}`}>
              <div className={styles.formHeader}>
                <div className={styles.formBrandRow}>
                  <div className={styles.formBrandIcon}>
                    <Sparkles size={18} className="text-indigo-300" />
                  </div>
                  <span className={styles.formBrandName}>Nexus AI</span>
                </div>
                <h2 className={styles.formTitle}>Criar conta grátis</h2>
                <p className={styles.formSubtitle}>
                  Comece sua jornada com IAs especializadas
                </p>
              </div>

              <form onSubmit={handleSubmit} className={styles.form}>
                <div className={styles.inputGroup}>
                  <label className={styles.label} htmlFor="name">
                    Seu nome
                  </label>
                  <div className={styles.inputWrap}>
                    <User className={styles.inputIcon} size={17} />
                    <input
                      id="name"
                      type="text"
                      required
                      autoComplete="name"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className={styles.input}
                      placeholder="João Silva"
                    />
                  </div>
                </div>

                <div className={styles.inputGroup}>
                  <label className={styles.label} htmlFor="organization">
                    Nome da empresa
                  </label>
                  <div className={styles.inputWrap}>
                    <Building2 className={styles.inputIcon} size={17} />
                    <input
                      id="organization"
                      type="text"
                      required
                      value={form.organizationName}
                      onChange={(e) =>
                        setForm({ ...form, organizationName: e.target.value })
                      }
                      className={styles.input}
                      placeholder="Minha Empresa"
                    />
                  </div>
                </div>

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
                      placeholder="seu@email.com"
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
                      minLength={8}
                      autoComplete="new-password"
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      className={styles.input}
                      placeholder="Mínimo 8 caracteres"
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

                <p className={styles.legal}>
                  Ao criar uma conta, você concorda com nossos{" "}
                  <Link href="/terms" className={styles.link}>
                    Termos de Uso
                  </Link>{" "}
                  e{" "}
                  <Link href="/privacy" className={styles.link}>
                    Política de Privacidade
                  </Link>
                  .
                </p>

                <button type="submit" disabled={loading} className={styles.button}>
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  {loading ? "Criando conta…" : "Criar conta grátis"}
                </button>
              </form>

              <div className={styles.trust}>
                <Shield size={14} className={styles.trustIcon} />
                <span>Seus dados ficam isolados na sua organização</span>
              </div>

              <p className={styles.footer}>
                Já tem conta?{" "}
                <Link href="/login" className={styles.link}>
                  Entrar
                </Link>
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
