export default function UnauthorizedNetworkPage() {
  return (
    <div className="min-h-screen bg-[#080810] flex items-center justify-center p-6">
      <div className="max-w-md text-center space-y-4">
        <h1 className="text-2xl font-bold text-white">Acesso restrito</h1>
        <p className="text-gray-400">
          Este painel só pode ser acessado pela VPN ou rede autorizada da equipe Nexus.
        </p>
      </div>
    </div>
  );
}
