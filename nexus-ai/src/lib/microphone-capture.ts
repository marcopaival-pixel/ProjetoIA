export type CaptureSensitivity = "low" | "medium" | "high";

export interface CaptureProfile {
  silenceMs: number;
  minChars: number;
  minConfidence: number;
  continuous: boolean;
  gain: number;
  noiseSuppression: boolean;
  restartMs: number;
  autoGainControl: boolean;
}

export const CAPTURE_PROFILES: Record<CaptureSensitivity, CaptureProfile> = {
  low: {
    silenceMs: 1800,
    minChars: 3,
    minConfidence: 0.45,
    continuous: true,
    gain: 1.2,
    noiseSuppression: true,
    restartMs: 450,
    autoGainControl: true,
  },
  medium: {
    silenceMs: 2200,
    minChars: 2,
    minConfidence: 0.25,
    continuous: true,
    gain: 2,
    noiseSuppression: false,
    restartMs: 250,
    autoGainControl: true,
  },
  high: {
    silenceMs: 3400,
    minChars: 2,
    minConfidence: 0.08,
    continuous: true,
    gain: 3.2,
    noiseSuppression: false,
    restartMs: 120,
    autoGainControl: true,
  },
};

export function resolveCaptureProfile(
  sensitivity: CaptureSensitivity,
  lowVolumeMode: boolean
): CaptureProfile {
  const base = CAPTURE_PROFILES[sensitivity];
  if (!lowVolumeMode) return base;

  return {
    ...base,
    silenceMs: base.silenceMs + 800,
    minConfidence: Math.max(0.05, base.minConfidence - 0.05),
    gain: Math.min(4, base.gain + 0.8),
    noiseSuppression: false,
    restartMs: Math.max(80, base.restartMs - 40),
  };
}

export function extractBestTranscript(
  result: SpeechRecognitionAlternative[] | SpeechRecognitionResult
): string {
  const alternatives: SpeechRecognitionAlternative[] = Array.isArray(result)
    ? result
    : Array.from({ length: result.length }, (_, i) => result[i]);

  if (!alternatives.length) return "";
  let best = alternatives[0];
  for (const alt of alternatives) {
    if ((alt.confidence || 0) > (best.confidence || 0)) best = alt;
  }
  return best.transcript?.trim() ?? "";
}

export function isTranscriptAccepted(text: string, confidence: number, profile: CaptureProfile): boolean {
  if (!text.trim()) return false;
  if (text.trim().length < profile.minChars) return false;
  if (confidence > 0 && confidence < profile.minConfidence) return false;
  return true;
}

export class MicrophoneCaptureSession {
  private stream: MediaStream | null = null;
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private levelBuffer: Uint8Array | null = null;

  async start(profile: CaptureProfile, echoCancellation: boolean): Promise<void> {
    await this.stop();

    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation,
        noiseSuppression: profile.noiseSuppression,
        autoGainControl: profile.autoGainControl,
        channelCount: 1,
      },
    });

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.audioContext = new AudioCtx();
    if (this.audioContext.state === "suspended") {
      await this.audioContext.resume();
    }

    const source = this.audioContext.createMediaStreamSource(this.stream);
    const gain = this.audioContext.createGain();
    gain.gain.value = profile.gain;

    this.analyser = this.audioContext.createAnalyser();
    this.analyser.fftSize = 512;
    this.analyser.smoothingTimeConstant = 0.35;
    this.levelBuffer = new Uint8Array(this.analyser.frequencyBinCount);

    source.connect(gain);
    gain.connect(this.analyser);
  }

  getAudioLevel(): number {
    if (!this.analyser || !this.levelBuffer) return 0;
    this.analyser.getByteTimeDomainData(this.levelBuffer as Uint8Array<ArrayBuffer>);
    let sum = 0;
    for (let i = 0; i < this.levelBuffer.length; i++) {
      const v = (this.levelBuffer[i] - 128) / 128;
      sum += v * v;
    }
    return Math.min(1, Math.sqrt(sum / this.levelBuffer.length) * 4);
  }

  async stop(): Promise<void> {
    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }
    if (this.audioContext) {
      await this.audioContext.close().catch(() => {});
      this.audioContext = null;
    }
    this.analyser = null;
    this.levelBuffer = null;
  }
}
