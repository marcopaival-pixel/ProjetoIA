"use client";

import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { PortalLogin } from "@/components/auth/portal-login";

function AdminLoginInner() {
  const searchParams = useSearchParams();

  useEffect(() => {
    if (searchParams.get("error") === "admin_portal_required") {
      toast.error("Use admin.nexus.com.br para acessar o painel administrativo.");
    }
  }, [searchParams]);

  return (
    <PortalLogin
      portal="admin"
      eyebrow="Nexus Admin"
      title="Painel Administrativo"
      subtitle="Gestão de clientes, assinaturas e suporte"
      showRegister={false}
    />
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={null}>
      <AdminLoginInner />
    </Suspense>
  );
}
