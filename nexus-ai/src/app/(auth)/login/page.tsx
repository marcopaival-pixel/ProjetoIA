"use client";

import { PortalLogin } from "@/components/auth/portal-login";

export default function LoginPage() {
  return (
    <PortalLogin
      portal="app"
      eyebrow="Nexus AI"
      title="Bem-vindo de volta"
      subtitle="Acesse o painel da sua inteligência artificial"
      showRegister
    />
  );
}
