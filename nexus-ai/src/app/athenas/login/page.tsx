"use client";

import { PortalLogin } from "@/components/auth/portal-login";

export default function AthenasLoginPage() {
  return (
    <PortalLogin
      portal="athenas"
      eyebrow="Athenas Core"
      title="Centro de Comando"
      subtitle="IA Mãe · Gateway · Conhecimento Global"
      showRegister={false}
    />
  );
}
