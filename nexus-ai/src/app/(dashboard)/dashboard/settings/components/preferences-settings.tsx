"use client";

import { useUiSettings } from "@/contexts/ui-settings-context";
import { Monitor, Type, Zap, LayoutTemplate } from "lucide-react";
import { toast } from "sonner";

export function PreferencesSettings() {
  const { uiSettings, updateUiSettings } = useUiSettings();

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h2 className="text-xl font-semibold text-white mb-1">Preferências da Interface</h2>
        <p className="text-sm text-gray-400">Personalize como a plataforma se comporta visualmente.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Theme Settings */}
        <div className="bg-[#0f0f16] border border-white/5 p-5 rounded-xl space-y-4">
          <div className="flex items-center gap-3 mb-2">
            <Monitor className="w-5 h-5 text-indigo-400" />
            <h3 className="font-medium text-white">Tema Visual</h3>
          </div>
          
          <div className="flex bg-[#1a1a2e] p-1 rounded-lg">
            <button
              onClick={() => updateUiSettings({ theme: "light" })}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${
                uiSettings.theme === "light" ? "bg-white text-black shadow" : "text-gray-400 hover:text-white"
              }`}
            >
              Claro
            </button>
            <button
              onClick={() => updateUiSettings({ theme: "dark" })}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${
                uiSettings.theme === "dark" ? "bg-gray-800 text-white shadow" : "text-gray-400 hover:text-white"
              }`}
            >
              Escuro
            </button>
            <button
              onClick={() => updateUiSettings({ theme: "system" as any })}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${
                uiSettings.theme === "system" as any ? "bg-gray-800 text-white shadow" : "text-gray-400 hover:text-white"
              }`}
            >
              Sistema
            </button>
          </div>
        </div>

        {/* Font Size */}
        <div className="bg-[#0f0f16] border border-white/5 p-5 rounded-xl space-y-4">
          <div className="flex items-center gap-3 mb-2">
            <Type className="w-5 h-5 text-indigo-400" />
            <h3 className="font-medium text-white">Tamanho da Fonte</h3>
          </div>
          
          <div className="flex bg-[#1a1a2e] p-1 rounded-lg">
            <button
              onClick={() => updateUiSettings({ fontSize: "small" })}
              className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors ${
                uiSettings.fontSize === "small" ? "bg-indigo-600 text-white shadow" : "text-gray-400 hover:text-white"
              }`}
            >
              Pequena
            </button>
            <button
              onClick={() => updateUiSettings({ fontSize: "medium" })}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${
                uiSettings.fontSize === "medium" ? "bg-indigo-600 text-white shadow" : "text-gray-400 hover:text-white"
              }`}
            >
              Média
            </button>
            <button
              onClick={() => updateUiSettings({ fontSize: "large" })}
              className={`flex-1 py-2 text-base font-medium rounded-md transition-colors ${
                uiSettings.fontSize === "large" ? "bg-indigo-600 text-white shadow" : "text-gray-400 hover:text-white"
              }`}
            >
              Grande
            </button>
          </div>
        </div>

        {/* Animations */}
        <div className="bg-[#0f0f16] border border-white/5 p-5 rounded-xl space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Zap className="w-5 h-5 text-indigo-400" />
              <div>
                <h3 className="font-medium text-white">Animações de UI</h3>
                <p className="text-xs text-gray-500 mt-0.5">Ativar transições suaves</p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input 
                type="checkbox" 
                className="sr-only peer"
                checked={uiSettings.animationsEnabled}
                onChange={(e) => updateUiSettings({ animationsEnabled: e.target.checked })}
              />
              <div className="w-11 h-6 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-500"></div>
            </label>
          </div>
        </div>

        {/* Layout Density */}
        <div className="bg-[#0f0f16] border border-white/5 p-5 rounded-xl space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <LayoutTemplate className="w-5 h-5 text-indigo-400" />
              <div>
                <h3 className="font-medium text-white">Modo Compacto</h3>
                <p className="text-xs text-gray-500 mt-0.5">Reduz espaçamentos verticais</p>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input 
                type="checkbox" 
                className="sr-only peer"
                checked={uiSettings.compactMode}
                onChange={(e) => updateUiSettings({ compactMode: e.target.checked })}
              />
              <div className="w-11 h-6 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-500"></div>
            </label>
          </div>
        </div>

      </div>
      
      <div className="flex justify-end pt-4">
        <button 
          onClick={() => {
            updateUiSettings({
              theme: "dark",
              fontSize: "medium",
              animationsEnabled: true,
              compactMode: false
            });
            toast.success("Preferências restauradas aos padrões.");
          }}
          className="text-sm text-gray-400 hover:text-white transition-colors"
        >
          Restaurar Padrões
        </button>
      </div>
    </div>
  );
}
