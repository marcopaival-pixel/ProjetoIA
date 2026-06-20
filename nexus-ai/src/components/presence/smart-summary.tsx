"use client";

import { usePresence } from "@/contexts/presence-context";
import { motion, AnimatePresence } from "framer-motion";
import { Users, AlertTriangle, DollarSign, CheckSquare, Bell, X, Mic } from "lucide-react";

export function SmartSummary() {
  const {
    smartSummaryData,
    activeUserName,
    clearPresence,
    settings,
    activeSpeakerName,
    activeSpeakerRole,
    activeSpeakerConfidence
  } = usePresence();

  if (!smartSummaryData) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 50, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 50, scale: 0.9 }}
        className="fixed bottom-24 right-8 w-80 bg-gray-900/90 backdrop-blur-md border border-gray-800 rounded-xl shadow-2xl p-6 z-50 text-white"
      >
        <button 
          onClick={clearPresence}
          className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <h3 className="text-xl font-bold mb-4 text-indigo-400">
          Olá, {activeUserName}
        </h3>
        <p className="text-sm text-gray-400 mb-6">Aqui está o seu resumo de hoje:</p>

        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-500/20 rounded-lg text-indigo-400">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-medium">{smartSummaryData.newLeads} Novos Leads</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-500/20 rounded-lg text-red-400">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-medium">{smartSummaryData.delinquentClients} Inadimplentes</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-500/20 rounded-lg text-green-400">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-medium">
                {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(smartSummaryData.dailyRevenue)} Hoje
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="p-2 bg-yellow-500/20 rounded-lg text-yellow-400">
              <CheckSquare className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-medium">{smartSummaryData.pendingTasks} Tarefas Pendentes</p>
            </div>
          </div>

          {settings.ownerVoiceRecognition && (
            <div className="mt-4 pt-4 border-t border-gray-800">
              <div className="flex items-center gap-2 text-indigo-400 mb-2">
                <Mic className="w-4 h-4" />
                <span className="text-[10px] font-semibold uppercase tracking-wider">Biometria Vocal (Voice Print)</span>
              </div>
              <div className="bg-gray-800/40 p-2.5 rounded border border-gray-800 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-gray-400">Locutor:</span>
                  <span className="font-semibold text-white">{activeSpeakerName ?? "Aguardando fala..."}</span>
                </div>
                {activeSpeakerRole && (
                  <div className="flex justify-between">
                    <span className="text-gray-400">Autoridade:</span>
                    <span className="font-semibold text-cyan-400">{activeSpeakerRole}</span>
                  </div>
                )}
                {activeSpeakerConfidence && (
                  <div className="flex justify-between">
                    <span className="text-gray-400">Confiança:</span>
                    <span className="font-semibold text-emerald-400">{activeSpeakerConfidence}%</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {smartSummaryData.importantNotifications.length > 0 && (
            <div className="mt-4 pt-4 border-t border-gray-800">
              <div className="flex items-center gap-2 text-yellow-500 mb-2">
                <Bell className="w-4 h-4" />
                <span className="text-xs font-semibold uppercase tracking-wider">Avisos Importantes</span>
              </div>
              <ul className="space-y-2">
                {smartSummaryData.importantNotifications.map((note, idx) => (
                  <li key={idx} className="text-sm text-gray-300 bg-gray-800/50 p-2 rounded">
                    • {note}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
