import { cn } from "../lib/cn";
import type { AvatarState } from "../lib/voice";

type Props = {
  state: AvatarState;
  listening?: boolean;
  onClick: () => void;
};

export function WidgetOrb({ state, listening, onClick }: Props) {
  return (
    <button
      type="button"
      className={cn("widget-orb", state, listening && "listening")}
      onClick={onClick}
      aria-label="Abrir assistente Athenas"
      title="Clique para falar com a IA Mãe"
    >
      <span className="widget-orb-core" />
      <span className="widget-orb-ring" />
    </button>
  );
}
