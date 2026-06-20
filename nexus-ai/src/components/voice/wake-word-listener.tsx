"use client";

import { useEffect, useRef, useState } from "react";
import { useVoiceSettings } from "@/contexts/voice-settings-context";
import {
  MicrophoneCaptureSession,
  resolveCaptureProfile,
  extractBestTranscript,
} from "@/lib/microphone-capture";
import { buildClientWakeWords } from "@/lib/client-panel";

interface WakeWordListenerProps {
  onWakeWordDetected: (text?: string) => void;
  isAssistantOpen: boolean;
  /** Tenant client panel: only the configured wake word + child AI name — no platform triggers. */
  clientMode?: boolean;
}

export function WakeWordListener({ onWakeWordDetected, isAssistantOpen, clientMode = false }: WakeWordListenerProps) {
  const { settings } = useVoiceSettings();
  const recognitionRef = useRef<any>(null);
  const micCaptureRef = useRef<MicrophoneCaptureSession | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [isAssistantListening, setIsAssistantListening] = useState(false);
  
  // Use refs to avoid stale closures in event listeners
  const isAssistantOpenRef = useRef(isAssistantOpen);
  const isWakeWordEnabledRef = useRef(settings.isWakeWordEnabled);

  useEffect(() => {
    isAssistantOpenRef.current = isAssistantOpen;
  }, [isAssistantOpen]);

  useEffect(() => {
    isWakeWordEnabledRef.current = settings.isWakeWordEnabled;
  }, [settings.isWakeWordEnabled]);

  useEffect(() => {
    const handleStart = () => setIsAssistantListening(true);
    const handleStop = () => setIsAssistantListening(false);
    window.addEventListener('nexus-ai-listening-start', handleStart);
    window.addEventListener('nexus-ai-listening-stop', handleStop);
    return () => {
      window.removeEventListener('nexus-ai-listening-start', handleStart);
      window.removeEventListener('nexus-ai-listening-stop', handleStop);
    };
  }, []);

  const audioCtxRef = useRef<AudioContext | null>(null);

  const playBloop = () => {
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume();

      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(600, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.1);

      gainNode.gain.setValueAtTime(0, ctx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.3, ctx.currentTime + 0.05);
      gainNode.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.3);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.3);
    } catch (e) {
      console.error("Audio bloop failed", e);
    }
  };

  useEffect(() => {
    // Se a assistente está aberta, ela assume o controle exclusivo do microfone.
    if (!settings.isWakeWordEnabled || isAssistantOpen) {
      if (recognitionRef.current) {
        try {
          const rec = recognitionRef.current;
          recognitionRef.current = null;
          rec.stop();
        } catch (e) {}
      }
      if (micCaptureRef.current) {
        micCaptureRef.current.stop().catch(() => {});
        micCaptureRef.current = null;
      }
      setIsListening(false);
      return;
    }

    if (!("webkitSpeechRecognition" in window) && !("SpeechRecognition" in window)) {
      return;
    }

    let cancelled = false;
    const captureProfile = resolveCaptureProfile(settings.sensitivity, settings.lowVolumeMode);

    const boot = async () => {
      try {
        if (!micCaptureRef.current) {
          micCaptureRef.current = new MicrophoneCaptureSession();
        }
        await micCaptureRef.current.start(captureProfile, settings.echoCancellation);
      } catch (e) {
        console.warn("Wake word mic capture failed:", e);
      }

      if (cancelled) return;

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 3;
    recognition.lang = settings.language;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event: any) => {
      let interim = "";
      let final = "";
      
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const best = extractBestTranscript(event.results[i] as SpeechRecognitionResult);
        if (event.results[i].isFinal) final += best;
        else interim += best;
      }

      let text = (final || interim).toLowerCase();
      let triggerWord = settings.wakeWord.toLowerCase();
      
      // Filtro fonético: ignora "h" mudo e acentos para facilitar o reconhecimento
      const removeHAndAccents = (str: string) => {
        return str
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/h/g, "");
      };

      text = removeHAndAccents(text);
      triggerWord = removeHAndAccents(triggerWord);
      
      const platformWords = ["atenas", "athenas", "antenas", "ia mae", "nexus", "nexos", "nexo", "nesus", "central"];
      const clientWords = buildClientWakeWords(settings.aiName || "Minha IA");
      const criticalWords = clientMode
        ? [triggerWord, ...clientWords.filter((w) => w !== triggerWord)]
        : [triggerWord, ...platformWords];
      const isCritical = criticalWords.some(w => text.includes(w));
      
      if (isCritical || (settings.allowBargeIn && text.trim().length > 0 && !settings.requireWakeWordForBargeIn && isAssistantOpenRef.current)) {
        
        const triggerInterrupt = () => {
          playBloop();
          if (recognitionRef.current) {
            const rec = recognitionRef.current;
            recognitionRef.current = null; // Prevent auto-restart
            rec.abort(); // abort libera o microfone imediatamente
          }
          
          if (isAssistantOpenRef.current) {
            window.dispatchEvent(new CustomEvent('nexus-ai-interrupted', { detail: { command: text } }));
          } else {
            onWakeWordDetected(text);
          }
        };

        if (settings.ownerVoiceRecognition) {
          fetch("/api/voice/verify", { method: "POST" })
            .then((res) => res.json().then((data) => ({ status: res.status, data })))
            .then(({ status, data }) => {
              if (data.match || status === 400) {
                triggerInterrupt();
              } else {
                console.warn("[Biometria de Voz] Assinatura vocal não reconhecida. Ignorando.");
              }
            })
            .catch(() => triggerInterrupt());
        } else {
          triggerInterrupt();
        }
      }
    };

    recognition.onerror = (event: any) => {
      const recoverableErrors = ["no-speech", "network", "service-not-available"];

      if (recoverableErrors.includes(event.error)) {
        if (
          isWakeWordEnabledRef.current &&
          !isAssistantOpenRef.current &&
          recognitionRef.current === recognition
        ) {
          const delay =
            event.error === "network" || event.error === "service-not-available"
              ? 1500
              : captureProfile.restartMs;
          setTimeout(() => {
            try {
              recognition.start();
            } catch {
              /* recognition may already be starting */
            }
          }, delay);
        }
        return;
      }
      if (event.error !== "aborted") {
        console.warn("Wake word recognition error:", event.error);
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      
      const shouldRestart = isWakeWordEnabledRef.current && 
                           !isAssistantOpenRef.current && 
                           recognitionRef.current === recognition;

      if (shouldRestart) {
        setTimeout(() => {
          if (isWakeWordEnabledRef.current && !isAssistantOpenRef.current && recognitionRef.current === recognition) {
            try {
              recognition.start();
            } catch (e) {}
          }
        }, captureProfile.restartMs);
      }
    };

    recognitionRef.current = recognition;
    
    try {
      recognition.start();
    } catch (e) {
      console.error("Failed to start wake word listener", e);
    }
    };

    boot();

    return () => {
      cancelled = true;
      if (recognitionRef.current) {
        try {
          const rec = recognitionRef.current;
          recognitionRef.current = null;
          rec.stop();
        } catch (e) {}
      }
      if (micCaptureRef.current) {
        micCaptureRef.current.stop().catch(() => {});
        micCaptureRef.current = null;
      }
    };
  }, [
    settings.isWakeWordEnabled,
    settings.wakeWord,
    settings.language,
    settings.sensitivity,
    settings.lowVolumeMode,
    settings.echoCancellation,
    isAssistantOpen,
    isAssistantListening,
    settings.allowBargeIn,
    settings.aiName,
    clientMode,
    onWakeWordDetected,
  ]);

  return null;
}
