import { useEffect, useRef } from "react";
import { isSpeechRecognitionSupported } from "../lib/voice";

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { resultIndex: number; results: Array<Array<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type Options = {
  enabled: boolean;
  keywords: string[];
  onWake: () => void;
};

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function useWakeWord({ enabled, keywords, onWake }: Options) {
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const restartingRef = useRef(false);

  useEffect(() => {
    if (!enabled || !isSpeechRecognitionSupported() || keywords.length === 0) {
      recognitionRef.current?.stop();
      recognitionRef.current = null;
      return;
    }

    const w = window as Window & {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRecognitionCtor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!SpeechRecognitionCtor) return;

    const normalizedKeywords = keywords.map(normalize).filter(Boolean);
    const recognition = new SpeechRecognitionCtor();
    recognition.lang = "pt-BR";
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      let transcript = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        transcript += event.results[i]?.[0]?.transcript ?? "";
      }
      const normalized = normalize(transcript);
      if (normalizedKeywords.some((keyword) => normalized.includes(keyword))) {
        onWake();
      }
    };

    recognition.onend = () => {
      if (!restartingRef.current) return;
      try {
        recognition.start();
      } catch {
        /* ignore restart race */
      }
    };

    recognition.onerror = () => {
      restartingRef.current = false;
    };

    restartingRef.current = true;
    try {
      recognition.start();
    } catch {
      /* ignore */
    }

    recognitionRef.current = recognition;

    return () => {
      restartingRef.current = false;
      recognition.stop();
      recognitionRef.current = null;
    };
  }, [enabled, keywords, onWake]);
}
