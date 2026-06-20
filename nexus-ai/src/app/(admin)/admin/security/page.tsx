import { AdminMfaSetup } from "@/components/admin/mfa-setup";

export default function AdminSecurityPage() {
  return (
    <div className="p-8 max-w-3xl">
      <h1 className="text-2xl font-bold text-white mb-2">Segurança</h1>
      <p className="text-gray-400 text-sm mb-8">
        MFA, acesso por portal e políticas de superadministrador.
      </p>
      <AdminMfaSetup />
    </div>
  );
}
