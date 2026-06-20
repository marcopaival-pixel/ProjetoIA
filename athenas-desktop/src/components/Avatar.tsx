import type { DesktopConfig } from "../lib/api";
import { cn } from "../lib/cn";
import type { AvatarState } from "../lib/voice";
import { speakText, stopSpeaking } from "../lib/voice";

type AvatarProps = {
  state: AvatarState;
  avatar?: DesktopConfig["avatar"];
  label?: string;
  onClick?: () => void;
  size?: "companion" | "float";
  listening?: boolean;
};

export function CompanionAvatar({
  state,
  avatar,
  label = "Athenas",
  onClick,
  size = "companion",
  listening,
}: AvatarProps) {
  const primary = avatar?.primaryColor ?? "#6366f1";
  const accent = avatar?.accentColor ?? "#818cf8";

  return (
    <button
      type="button"
      className={cn("avatar-core", size, state, listening && "listening")}
      onClick={onClick}
      title={label}
      aria-label={`${label}. Toque para falar.`}
      style={{
        background: avatar?.url
          ? `center/cover no-repeat url(${avatar.url})`
          : `radial-gradient(circle at 30% 30%, ${accent}, ${primary} 58%, #1e1b4b)`,
        boxShadow: `0 16px 48px ${primary}44, 0 0 0 3px ${accent}33`,
      }}
    >
      <span className="avatar-ring" aria-hidden />
    </button>
  );
}

export function speakReply(
  text: string,
  onStateChange: (state: AvatarState) => void,
  voiceName?: string
): void {
  onStateChange("speaking");
  speakText(text, () => onStateChange("idle"), voiceName);
}

export function cancelSpeech(onStateChange: (state: AvatarState) => void): void {
  stopSpeaking();
  onStateChange("idle");
}

export type { AvatarState };
