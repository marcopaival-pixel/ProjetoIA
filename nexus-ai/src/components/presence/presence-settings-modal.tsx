"use client";

import { usePresence } from "@/contexts/presence-context";
import { X } from "lucide-react";

interface PresenceSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenEnrollment: () => void;
}

export function PresenceSettingsModal({ isOpen, onClose, onOpenEnrollment }: PresenceSettingsModalProps) {
  const { settings, updateSettings } = usePresence();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="relative bg-gray-900 border border-gray-800 rounded-xl shadow-2xl w-full max-w-md overflow-hidden text-white">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-800">
          <h2 className="text-lg font-semibold">Presença Inteligente</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-800 rounded-full text-gray-400 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="space-y-4">
            <h4 className="text-sm font-medium text-gray-400 uppercase tracking-wider">Reconhecimento</h4>
            
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <label className="text-base text-gray-200 block">Reconhecimento Facial</label>
                <p className="text-sm text-gray-500">Detectar presença via webcam</p>
              </div>
              <button
                type="button"
                onClick={() => updateSettings({ isFaceEnabled: !settings.isFaceEnabled })}
                className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  settings.isFaceEnabled ? 'bg-indigo-600' : 'bg-gray-700'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    settings.isFaceEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <label className="text-base text-gray-200 block">Biometria de Voz</label>
                <p className="text-sm text-gray-500">Identificar locutor (Voice Print)</p>
              </div>
              <button
                type="button"
                onClick={() => updateSettings({ ownerVoiceRecognition: !settings.ownerVoiceRecognition })}
                className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  settings.ownerVoiceRecognition ? 'bg-indigo-600' : 'bg-gray-700'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    settings.ownerVoiceRecognition ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="text-sm font-medium text-gray-400 uppercase tracking-wider">Preferências</h4>
            
            <div className="space-y-2">
              <label className="text-sm text-gray-200 block">Saudação Personalizada</label>
              <input
                type="text"
                value={settings.customGreeting}
                onChange={(e) => updateSettings({ customGreeting: e.target.value })}
                placeholder="Ex: Olá, bem-vindo de volta"
                className="w-full rounded-md bg-gray-800 border border-gray-700 text-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-gray-800">
            <button 
              onClick={onOpenEnrollment} 
              className="w-full px-4 py-2 rounded-lg text-sm font-medium border border-indigo-500 text-indigo-400 hover:bg-indigo-500/10 transition-colors"
            >
              Configurar Biometria
            </button>
            <p className="text-xs text-center text-gray-500 mt-3">
              Suas biometrias são criptografadas e armazenadas de forma segura.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
