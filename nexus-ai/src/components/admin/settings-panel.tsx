"use client";

import { useState } from "react";
import {
  Settings, Shield, Key, Bell, Server, Check,
  Save, Globe, Mail, Lock, Database, Power
} from "lucide-react";
import { cn } from "@/lib/utils";

const tabs = [
  { id: "general", label: "Geral", icon: <Settings className="w-4 h-4" /> },
  { id: "security", label: "Segurança", icon: <Shield className="w-4 h-4" /> },
  { id: "api", label: "API & Webhooks", icon: <Key className="w-4 h-4" /> },
  { id: "notifications", label: "Notificações", icon: <Bell className="w-4 h-4" /> },
  { id: "advanced", label: "Avançado", icon: <Server className="w-4 h-4" /> },
];

export function SettingsPanel() {
  const [activeTab, setActiveTab] = useState("general");
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    setIsSaving(true);
    await new Promise((r) => setTimeout(r, 800));
    setIsSaving(false);
  };

  return (
    <div className="flex flex-col lg:flex-row gap-6">
      {/* Sidebar */}
      <div className="w-full lg:w-64 flex-shrink-0 space-y-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition font-medium text-sm",
              activeTab === tab.id
                ? "bg-purple-600/10 text-purple-400 border border-purple-500/20"
                : "text-gray-400 hover:text-white hover:bg-white/5 border border-transparent"
            )}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 bg-[#0d0d14] border border-white/5 rounded-xl p-6">
        {activeTab === "general" && (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-bold text-white mb-1">Configurações Gerais</h3>
              <p className="text-gray-400 text-sm">Informações básicas da plataforma.</p>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">Nome da Plataforma</label>
                <input
                  type="text"
                  defaultValue="Nexus AI Core"
                  className="w-full max-w-md bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-white focus:ring-2 focus:ring-purple-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">Domínio Principal</label>
                <div className="flex items-center max-w-md">
                  <span className="bg-white/5 border border-white/10 border-r-0 rounded-l-lg px-4 py-2 text-gray-500 flex items-center">
                    <Globe className="w-4 h-4" />
                  </span>
                  <input
                    type="text"
                    defaultValue="app.nexusai.com"
                    className="w-full bg-white/5 border border-white/10 rounded-r-lg px-4 py-2 text-white focus:ring-2 focus:ring-purple-500 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">E-mail de Suporte</label>
                <div className="flex items-center max-w-md">
                  <span className="bg-white/5 border border-white/10 border-r-0 rounded-l-lg px-4 py-2 text-gray-500 flex items-center">
                    <Mail className="w-4 h-4" />
                  </span>
                  <input
                    type="email"
                    defaultValue="support@nexusai.com"
                    className="w-full bg-white/5 border border-white/10 rounded-r-lg px-4 py-2 text-white focus:ring-2 focus:ring-purple-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "security" && (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-bold text-white mb-1">Políticas de Segurança</h3>
              <p className="text-gray-400 text-sm">Gerencie o acesso e requisitos de senha.</p>
            </div>
            
            <div className="space-y-4 border-t border-white/5 pt-4">
              <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/5">
                <div>
                  <h4 className="text-white font-medium flex items-center gap-2"><Lock className="w-4 h-4 text-purple-400" /> Autenticação de 2 Fatores (2FA)</h4>
                  <p className="text-gray-400 text-xs mt-1">Exigir 2FA para todos os administradores da plataforma.</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" className="sr-only peer" defaultChecked />
                  <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                </label>
              </div>

              <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/5">
                <div>
                  <h4 className="text-white font-medium flex items-center gap-2"><Shield className="w-4 h-4 text-purple-400" /> Forçar Complexidade de Senha</h4>
                  <p className="text-gray-400 text-xs mt-1">Requer 8+ caracteres, números e símbolos.</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" className="sr-only peer" defaultChecked />
                  <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                </label>
              </div>
            </div>
          </div>
        )}

        {activeTab === "api" && (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-bold text-white mb-1">Chaves de API</h3>
              <p className="text-gray-400 text-sm">Gerencie o acesso programático ao sistema Nexus.</p>
            </div>
            
            <div className="p-4 bg-white/5 rounded-lg border border-white/5">
              <div className="flex justify-between items-center mb-4">
                <div>
                  <h4 className="text-white text-sm font-medium">Chave Mestre de Produção</h4>
                  <p className="text-xs text-gray-500">Último uso: Há 2 horas</p>
                </div>
                <button className="text-xs bg-red-500/10 text-red-400 px-3 py-1.5 rounded border border-red-500/20 hover:bg-red-500/20 transition">Revogar</button>
              </div>
              <div className="flex items-center gap-2">
                <code className="flex-1 bg-black/50 text-green-400 px-3 py-2 rounded text-sm font-mono tracking-wider">nxai_live_8f7d6a5s4d3f2g1h...</code>
                <button className="bg-white/10 hover:bg-white/20 text-white px-3 py-2 rounded text-sm transition">Copiar</button>
              </div>
            </div>
            <button className="text-purple-400 text-sm hover:underline font-medium">+ Gerar Nova Chave</button>
          </div>
        )}

        {activeTab === "notifications" && (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-bold text-white mb-1">Canais de Notificação</h3>
              <p className="text-gray-400 text-sm">Onde você quer receber alertas do sistema?</p>
            </div>
            <div className="space-y-3">
              {['Emails para Administradores', 'Canal do Slack (#alerts-nexus)', 'Webhooks de Integração'].map((item, idx) => (
                <label key={idx} className="flex items-center gap-3 p-3 bg-white/5 rounded-lg border border-white/5 cursor-pointer hover:bg-white/10 transition">
                  <input type="checkbox" defaultChecked className="w-4 h-4 rounded border-gray-600 text-purple-600 focus:ring-purple-600 bg-black/50" />
                  <span className="text-gray-300 text-sm">{item}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {activeTab === "advanced" && (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-bold text-white mb-1">Configurações Avançadas</h3>
              <p className="text-gray-400 text-sm text-red-400">Atenção: Ações críticas que afetam todos os usuários.</p>
            </div>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-yellow-500/10 rounded-lg border border-yellow-500/20">
                <div>
                  <h4 className="text-yellow-400 font-medium flex items-center gap-2"><Power className="w-4 h-4" /> Modo de Manutenção</h4>
                  <p className="text-gray-400 text-xs mt-1">Bloqueia acesso de usuários não-admin para atualizações.</p>
                </div>
                <button className="bg-yellow-500 text-black font-semibold px-4 py-2 rounded-lg text-sm hover:bg-yellow-400 transition">
                  Ativar
                </button>
              </div>

              <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/5">
                <div>
                  <h4 className="text-white font-medium flex items-center gap-2"><Database className="w-4 h-4 text-blue-400" /> Limpar Cache do Sistema</h4>
                  <p className="text-gray-400 text-xs mt-1">Força o recarregamento de todas as integrações e modelos.</p>
                </div>
                <button className="bg-white/10 text-white font-medium px-4 py-2 rounded-lg text-sm hover:bg-white/20 transition">
                  Limpar Cache
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="mt-8 pt-6 border-t border-white/5 flex items-center justify-end">
          <button 
            onClick={handleSave}
            disabled={isSaving}
            className="flex items-center gap-2 nexus-gradient text-white px-6 py-2.5 rounded-xl text-sm font-medium hover:opacity-90 transition disabled:opacity-70"
          >
            {isSaving ? (
              <span className="flex items-center gap-2"><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Salvando...</span>
            ) : (
              <><Save className="w-4 h-4" /> Salvar Alterações</>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
