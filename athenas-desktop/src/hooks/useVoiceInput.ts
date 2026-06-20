import { useCallback, useEffect, useRef, useState } from "react";
import { createSpeechRecognition, isSpeechRecognitionSupported, type AvatarState } from "../lib/voice";

type Options = {
  enabled: boolean;
  onTranscript: (text: string) => void;
  onStateChange: (state: AvatarState) => void;
};

export function useVoiceInput({ enabled, onTranscript, onStateChange }: Options) {
  const recognitionRef = useRef<ReturnType<typeof createSpeechRecognition> | null>(null);
  const [listening, setListening] = useState(false);
  const supported = isSpeechRecognitionSupported();

  useEffect(() => {
    if (!enabled || !supported) {
      recognitionRef.current = null;
      return;
    }

    recognitionRef.current = createSpeechRecognition(
      (text) => {
        setListening(false);
        onStateChange("thinking");
        onTranscript(text);
      },
      () => {
        setListening(false);
        onStateChange("idle");
      }
    );
  }, [enabled, supported, onTranscript, onStateChange]);

  const stopListen = useCallback(() => {
    recognitionRef.current?.stop();
    setListening(false);
    onStateChange("idle");
  }, [onStateChange]);

  const toggleListen = useCallback(() => {
    if (!recognitionRef.current) return;
    if (listening) {
      stopListen();
      return;
    }
    setListening(true);
    onStateChange("listening");
    recognitionRef.current.start();
  }, [listening, onStateChange, stopListen]);

  return { listening, supported, toggleListen, stopListen };
}
