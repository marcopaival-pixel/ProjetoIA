const WRITTEN_KEY = "athenas-desktop-show-written";
const TEXT_INPUT_KEY = "athenas-desktop-text-input";
const VOICE_KEY = "athenas-desktop-voice";

export function loadShowWrittenPreference(serverDefault: boolean): boolean {
  const raw = localStorage.getItem(WRITTEN_KEY);
  if (raw === null) return serverDefault;
  return raw === "true";
}

export function saveShowWrittenPreference(value: boolean): void {
  localStorage.setItem(WRITTEN_KEY, String(value));
}

export function loadTextInputPreference(serverDefault: boolean): boolean {
  const raw = localStorage.getItem(TEXT_INPUT_KEY);
  if (raw === null) return serverDefault;
  return raw === "true";
}

export function saveTextInputPreference(value: boolean): void {
  localStorage.setItem(TEXT_INPUT_KEY, String(value));
}

export function loadVoicePreference(): string {
  return localStorage.getItem(VOICE_KEY) ?? "";
}

export function saveVoicePreference(value: string): void {
  localStorage.setItem(VOICE_KEY, value);
}

export function clearDesktopPreferences(): void {
  localStorage.removeItem(WRITTEN_KEY);
  localStorage.removeItem(TEXT_INPUT_KEY);
  localStorage.removeItem(VOICE_KEY);
}
