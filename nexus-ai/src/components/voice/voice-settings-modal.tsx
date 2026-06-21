"use client";

import { useVoiceSettings } from "@/contexts/voice-settings-context";
import { useUiSettings } from "@/contexts/ui-settings-context";
import { AVATAR_MODE_LABELS, type AvatarMode } from "@/lib/avatar";
import { cn } from "@/lib/utils";
import { Mic, Volume2, X } from "lucide-react";

type VoiceSettingsModalProps = {
  showAvatarMode?: boolean;
};

export function VoiceSettingsModal({ showAvatarMode = false }: VoiceSettingsModalProps) {
  const { settings, updateSettings, isSettingsModalOpen, setSettingsModalOpen } = useVoiceSettings();
  const { uiSettings, updateUiSettings } = useUiSettings();

  if (!isSettingsModalOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm" 
        onClick={() => setSettingsModalOpen(false)}
      />
      <div className="relative bg-[#0f0f16] border border-white/10 rounded-2xl w-full max-w-[425px] max-h-[min(90vh,720px)] flex flex-col overflow-hidden text-white shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        <div className="shrink-0 p-6 border-b border-white/10 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-xl font-semibold">
            <Mic className="w-5 h-5 text-indigo-400" />
            Configurações de Voz
          </h2>
          <button 
            onClick={() => setSettingsModalOpen(false)}
            className="text-gray-400 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-6 grid gap-6">
          {/* Wake Word Enable */}
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <label htmlFor="wake-word-enabled" className="text-base font-medium cursor-pointer">
                Ativar por Voz (Wake Word)
              </label>
              <p className="text-sm text-gray-400">
                Ouvir continuamente a palavra de ativação
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input 
                type="checkbox" 
                id="wake-word-enabled" 
                className="sr-only peer"
                checked={settings.isWakeWordEnabled}
                onChange={(e) => updateSettings({ isWakeWordEnabled: e.target.checked })}
              />
              <div className="w-11 h-6 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-500"></div>
            </label>
          </div>

          {/* Auto FullScreen */}
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <label htmlFor="auto-fullscreen-enabled" className="text-base font-medium cursor-pointer">
                Expandir Automaticamente
              </label>
              <p className="text-sm text-gray-400">
                Abrir em tela cheia ao ouvir "{settings.wakeWord}"
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input 
                type="checkbox" 
                id="auto-fullscreen-enabled" 
                className="sr-only peer"
                checked={settings.autoFullScreenOnWakeWord}
                onChange={(e) => updateSettings({ autoFullScreenOnWakeWord: e.target.checked })}
                disabled={!settings.isWakeWordEnabled}
              />
              <div className={`w-11 h-6 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all ${settings.isWakeWordEnabled ? 'peer-checked:bg-indigo-500' : 'opacity-50 cursor-not-allowed'}`}></div>
            </label>
          </div>

          {/* Wake Word Input */}
          <div className="space-y-2">
            <label htmlFor="wake-word" className="text-sm font-medium">Palavra de Ativação (Wake Word)</label>
            <input
              id="wake-word"
              type="text"
              value={settings.wakeWord}
              onChange={(e) => updateSettings({ wakeWord: e.target.value })}
              className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
              disabled={!settings.isWakeWordEnabled}
            />
          </div>

          {/* AI Name Input */}
          <div className="space-y-2">
            <label htmlFor="ai-name" className="text-sm font-medium">Nome Visual da IA</label>
            <input
              id="ai-name"
              type="text"
              value={settings.aiName || "Minha IA"}
              onChange={(e) => updateSettings({ aiName: e.target.value })}
              className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="Ex: Assistente Comercial"
            />
          </div>

          {/* Language Select */}
          <div className="space-y-2">
            <label htmlFor="language" className="text-sm font-medium">Idioma Reconhecimento</label>
            <select
              id="language"
              value={settings.language}
              onChange={(e) => updateSettings({ language: e.target.value })}
              className="w-full bg-[#1a1a2e] border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="pt-BR">Português (Brasil)</option>
              <option value="en-US">English (US)</option>
              <option value="es-ES">Español</option>
            </select>
          </div>

          {/* AI Voice Select */}
          <div className="space-y-2">
            <label htmlFor="ai-voice" className="text-sm font-medium flex items-center gap-2">
              <Volume2 className="w-4 h-4" /> Voz da IA
            </label>
            <select
              id="ai-voice"
              value={settings.aiVoice}
              onChange={(e) => updateSettings({ aiVoice: e.target.value })}
              className="w-full bg-[#1a1a2e] border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="alloy">Alloy (Neutro)</option>
              <option value="echo">Echo (Masculino)</option>
              <option value="fable">Fable (Expressivo)</option>
              <option value="nova">Nova (Feminino)</option>
              <option value="shimmer">Shimmer (Claro)</option>
            </select>
          </div>

          {showAvatarMode && (
            <div className="space-y-2">
              <label className="text-sm font-medium">Modo de avatar (IA Mãe)</label>
              <div className="flex gap-2">
                {(["orbital", "human"] as AvatarMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => updateUiSettings({ avatarMode: mode })}
                    className={cn(
                      "flex-1 px-3 py-2 rounded-lg text-xs border transition-colors",
                      uiSettings.avatarMode === mode
                        ? "border-cyan-500/50 bg-cyan-500/10 text-cyan-300"
                        : "border-white/10 text-gray-400 hover:border-white/20"
                    )}
                  >
                    {AVATAR_MODE_LABELS[mode]}
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-500">
                Alterne também por voz: &quot;Athenas, trocar avatar&quot; ou pelo botão no assistente.
              </p>
            </div>
          )}

          <div className="my-4 border-t border-white/10" />

          {/* Barge-In Section */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium text-indigo-400">Interrupção (Barge-In)</h3>
            
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <label htmlFor="allow-barge-in" className="text-base font-medium cursor-pointer">
                  Permitir Interrupção por Voz
                </label>
                <p className="text-sm text-gray-400">
                  Interromper a fala da IA com a palavra de ativação
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  id="allow-barge-in" 
                  className="sr-only peer"
                  checked={settings.allowBargeIn}
                  onChange={(e) => updateSettings({ allowBargeIn: e.target.checked })}
                />
                <div className="w-11 h-6 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-500"></div>
              </label>
            </div>

            <div className="space-y-2">
              <label htmlFor="barge-in-mode" className="text-sm font-medium">Comportamento ao Interromper</label>
              <select
                id="barge-in-mode"
                value={settings.bargeInMode}
                onChange={(e) => updateSettings({ bargeInMode: e.target.value as any })}
                disabled={!settings.allowBargeIn}
                className="w-full bg-[#1a1a2e] border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
              >
                <option value="interrupt">Modo A: Interromper (Substituir)</option>
                <option value="pause">Modo B: Pausar e Retomar</option>
                <option value="queue">Modo C: Adicionar à Fila</option>
              </select>
            </div>
          </div>

          <div className="my-4 border-t border-white/10" />

          {/* Capture Sensitivity */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium text-indigo-400">Captura de Voz</h3>

            <div className="space-y-2">
              <label htmlFor="sensitivity" className="text-sm font-medium">Sensibilidade do microfone</label>
              <select
                id="sensitivity"
                value={settings.sensitivity}
                onChange={(e) => updateSettings({ sensitivity: e.target.value as "low" | "medium" | "high" })}
                className="w-full bg-[#1a1a2e] border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="low">Baixa — ambientes barulhentos</option>
                <option value="medium">Média — uso geral</option>
                <option value="high">Alta — capta voz baixa</option>
              </select>
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <label htmlFor="low-volume-mode" className="text-base font-medium cursor-pointer">
                  Modo voz baixa
                </label>
                <p className="text-sm text-gray-400">
                  Amplifica o microfone e aguarda mais tempo antes de enviar
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  id="low-volume-mode"
                  className="sr-only peer"
                  checked={settings.lowVolumeMode}
                  onChange={(e) => updateSettings({ lowVolumeMode: e.target.checked })}
                />
                <div className="w-11 h-6 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-500"></div>
              </label>
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <label htmlFor="vad-enabled" className="text-base font-medium cursor-pointer">
                  Detecção de voz (VAD)
                </label>
                <p className="text-sm text-gray-400">
                  Mantém o microfone ativo mesmo em pausas curtas
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  id="vad-enabled"
                  className="sr-only peer"
                  checked={settings.vadEnabled}
                  onChange={(e) => updateSettings({ vadEnabled: e.target.checked })}
                />
                <div className="w-11 h-6 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-500"></div>
              </label>
            </div>
          </div>

          <div className="my-4 border-t border-white/10" />

          {/* Security & VAD Section */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium text-indigo-400">Segurança & Áudio</h3>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <label htmlFor="echo-cancellation" className="text-base font-medium cursor-pointer">
                  Cancelamento de Eco
                </label>
                <p className="text-sm text-gray-400">
                  Evita que a IA ouça a própria voz
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  id="echo-cancellation" 
                  className="sr-only peer"
                  checked={settings.echoCancellation}
                  onChange={(e) => updateSettings({ echoCancellation: e.target.checked })}
                />
                <div className="w-11 h-6 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-500"></div>
              </label>
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <label htmlFor="owner-voice" className="text-base font-medium cursor-pointer flex items-center gap-2">
                  Reconhecimento do Proprietário <span className="text-[10px] bg-indigo-500/20 text-indigo-300 px-1.5 py-0.5 rounded uppercase">Beta</span>
                </label>
                <p className="text-sm text-gray-400">
                  Apenas vozes autorizadas podem interromper
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  id="owner-voice" 
                  className="sr-only peer"
                  checked={settings.ownerVoiceRecognition}
                  onChange={(e) => updateSettings({ ownerVoiceRecognition: e.target.checked })}
                />
                <div className="w-11 h-6 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-500"></div>
              </label>
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <label htmlFor="anti-self-triggering" className="text-base font-medium cursor-pointer">
                  Proteção Anti-Autoescuta
                </label>
                <p className="text-sm text-gray-400">
                  Pausa/filtra o microfone enquanto a IA fala
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  id="anti-self-triggering" 
                  className="sr-only peer"
                  checked={settings.antiSelfTriggering}
                  onChange={(e) => updateSettings({ antiSelfTriggering: e.target.checked })}
                />
                <div className="w-11 h-6 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-500"></div>
              </label>
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <label htmlFor="require-wakeword-always" className="text-base font-medium cursor-pointer">
                  Ativação Obrigatória
                </label>
                <p className="text-sm text-gray-400">
                  Sempre exigir "Athenas" para executar comandos
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  id="require-wakeword-always" 
                  className="sr-only peer"
                  checked={settings.requireWakeWordAlways}
                  onChange={(e) => updateSettings({ requireWakeWordAlways: e.target.checked })}
                />
                <div className="w-11 h-6 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-500"></div>
              </label>
            </div>
          </div>
          
        </div>
      </div>
    </div>
  );
}
