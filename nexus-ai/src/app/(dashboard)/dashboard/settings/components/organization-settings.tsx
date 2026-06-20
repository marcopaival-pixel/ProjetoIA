"use client";

import { useEffect, useState } from "react";
import { Building, Globe, Upload } from "lucide-react";
import { toast } from "sonner";

export function OrganizationSettings() {
  const [orgName, setOrgName] = useState("");
  const [domain, setDomain] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetch("/api/org/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.organization) {
          setOrgName(data.organization.name ?? "");
          setDomain(data.organization.slug ?? "");
        }
      })
      .finally(() => setIsLoading(false));
  }, []);

  const handleSave = () => {
    setIsSaving(true);
    setTimeout(() => {
      setIsSaving(false);
      toast.success("Organização atualizada com sucesso!");
    }, 1000);
  };

  if (isLoading) {
    return <p className="text-gray-500 text-sm">Carregando organização...</p>;
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h2 className="text-xl font-semibold text-white mb-1">Organização</h2>
        <p className="text-sm text-gray-400">Gerencie as informações do seu workspace.</p>
      </div>

      <div className="flex flex-col md:flex-row gap-8">
        <div className="flex flex-col items-center space-y-4">
          <div className="relative group cursor-pointer">
            <div className="w-24 h-24 rounded-2xl bg-[#0f0f16] border-2 border-dashed border-white/20 flex flex-col items-center justify-center text-gray-500 overflow-hidden hover:border-indigo-500 hover:text-indigo-400 transition-colors">
              <Upload className="w-6 h-6 mb-2" />
              <span className="text-[10px] uppercase font-bold tracking-wider">Logo</span>
            </div>
          </div>
          <p className="text-xs text-gray-500 max-w-[120px] text-center">Recomendado: 256x256px (PNG ou SVG)</p>
        </div>

        <div className="flex-1 space-y-4 max-w-md">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300 flex items-center gap-2">
              <Building className="w-4 h-4 text-gray-500" />
              Nome da Organização
            </label>
            <input
              type="text"
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              className="w-full bg-[#0f0f16] border border-white/10 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300 flex items-center gap-2">
              <Globe className="w-4 h-4 text-gray-500" />
              Identificador (Slug)
            </label>
            <div className="flex rounded-lg overflow-hidden border border-white/10 focus-within:ring-2 focus-within:ring-indigo-500">
              <span className="bg-[#0f0f16] px-3 py-2 text-gray-500 text-sm border-r border-white/10 select-none">
                app/
              </span>
              <input
                type="text"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                className="flex-1 bg-[#1a1a2e] px-3 py-2 text-white focus:outline-none text-sm"
              />
            </div>
            <p className="text-xs text-gray-500">Usado para links públicos e APIs da sua IA.</p>
          </div>

          <div className="pt-4">
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-lg font-medium transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              {isSaving && <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
              Salvar Alterações
            </button>
          </div>
        </div>
      </div>

      <div className="border-t border-red-500/20 pt-8 mt-8">
        <h3 className="text-lg font-medium text-red-400 mb-2">Zona de Perigo</h3>
        <p className="text-sm text-gray-400 mb-4">Ações destrutivas relacionadas à sua organização.</p>
        <button className="bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 px-4 py-2 rounded-lg text-sm font-medium transition-colors">
          Excluir Organização
        </button>
      </div>
    </div>
  );
}
