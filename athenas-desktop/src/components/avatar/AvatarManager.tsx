import { cn } from "../../lib/cn";
import {
  AVATAR_MODE_LABELS,
  mapToAvatarExpression,
  type AvatarMode,
} from "../../lib/avatar";
import type { AvatarState } from "../../lib/voice";
import { HumanAvatar } from "./HumanAvatar";
import { OrbitalAvatar } from "./OrbitalAvatar";

type Props = {
  mode: AvatarMode;
  state: AvatarState;
  emotion?: string;
  listening: boolean;
  voiceVolume: number;
  micVolume: number;
  activeScale: number;
  activeGlowScale: number;
  onToggleMode?: () => void;
  showToggle?: boolean;
};

/**
 * Gerenciador de Avatar — camada visual desacoplada do núcleo Athenas.
 * Roteia renderização para Orbital ou Humano conforme modo selecionado.
 */
export function AvatarManager({
  mode,
  state,
  emotion = "normal",
  listening,
  voiceVolume,
  micVolume,
  activeScale,
  activeGlowScale,
  onToggleMode,
  showToggle = true,
}: Props) {
  const expression = mapToAvatarExpression(state, emotion);

  return (
    <div className={cn("avatar-manager", `avatar-manager--${mode}`)}>
      {showToggle && onToggleMode && (
        <button
          type="button"
          className="avatar-mode-toggle"
          onClick={(e) => {
            e.stopPropagation();
            onToggleMode();
          }}
          title={`Alternar para ${mode === "orbital" ? AVATAR_MODE_LABELS.human : AVATAR_MODE_LABELS.orbital}`}
          aria-label="Alternar avatar"
        >
          {mode === "orbital" ? "👤" : "◎"}
        </button>
      )}

      {mode === "orbital" ? (
        <OrbitalAvatar
          state={state}
          emotion={emotion}
          listening={listening}
          voiceVolume={voiceVolume}
          micVolume={micVolume}
          activeScale={activeScale}
          activeGlowScale={activeGlowScale}
        />
      ) : (
        <HumanAvatar
          expression={expression}
          voiceVolume={voiceVolume}
          micVolume={micVolume}
          listening={listening}
          speaking={state === "speaking"}
        />
      )}
    </div>
  );
}
