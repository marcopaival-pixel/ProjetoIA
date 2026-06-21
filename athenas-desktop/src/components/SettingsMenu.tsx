import { useEffect, useRef, useState } from "react";
import { cn } from "../lib/cn";
import { getPTBRVoices } from "../lib/voice";
import { AVATAR_MODE_LABELS, type AvatarMode } from "../lib/avatar";

type Props = {
  open: boolean;
  onClose: () => void;
  showWrittenResponse: boolean;
  allowTextInput: boolean;
  voiceEnabled: boolean;
  isMother: boolean;
  avatarMode?: AvatarMode;
  onAvatarModeChange?: (mode: AvatarMode) => void;
  selectedVoice: string;
  onShowWrittenChange: (value: boolean) => void;
  onTextInputChange: (value: boolean) => void;
  onVoiceChange: (value: boolean) => void;
  onVoiceSelect: (voiceName: string) => void;
  onOpenNexus: () => void;
  onLogout: () => void;
};

export function SettingsMenu({
  open,
  onClose,
  showWrittenResponse,
  allowTextInput,
  voiceEnabled,
  isMother,
  avatarMode = "orbital",
  onAvatarModeChange,
  selectedVoice,
  onShowWrittenChange,
  onTextInputChange,
  onVoiceChange,
  onVoiceSelect,
  onOpenNexus,
  onLogout,
}: Props) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const updateVoices = () => {
      setVoices(getPTBRVoices());
    };
    updateVoices();
    if ("speechSynthesis" in window) {
      window.speechSynthesis.addEventListener("voiceschanged", updateVoices);
    }
    return () => {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.removeEventListener("voiceschanged", updateVoices);
      }
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="settings-backdrop" role="presentation">
      <div ref={panelRef} className="settings-panel" role="dialog" aria-label="Configurações">
        <header className="settings-header">
          <h3>Configurações</h3>
          <button type="button" className="settings-close" onClick={onClose} aria-label="Fechar">
            ×
          </button>
        </header>

        <div className="settings-list">
          <SettingToggle
             label="Mostrar resposta escrita"
             hint="Exibe o texto das mensagens na tela"
             checked={showWrittenResponse}
             onChange={onShowWrittenChange}
          />
          <SettingToggle
             label="Entrada por teclado"
             hint="Campo de texto para digitar comandos"
             checked={allowTextInput}
             disabled={!showWrittenResponse}
             onChange={onTextInputChange}
          />
          <SettingToggle
             label="Resposta por voz"
             hint="A IA fala as respostas em voz alta"
             checked={voiceEnabled}
             onChange={onVoiceChange}
          />

          {isMother && onAvatarModeChange && (
            <div className="setting-row">
              <div>
                <span className="setting-label">Modo de avatar</span>
                <span className="setting-hint">Orbital holográfico ou Athenas Humana</span>
              </div>
              <div className="setting-segment">
                <button
                  type="button"
                  className={cn("setting-segment-btn", avatarMode === "orbital" && "active")}
                  onClick={() => onAvatarModeChange("orbital")}
                >
                  {AVATAR_MODE_LABELS.orbital}
                </button>
                <button
                  type="button"
                  className={cn("setting-segment-btn", avatarMode === "human" && "active")}
                  onClick={() => onAvatarModeChange("human")}
                >
                  {AVATAR_MODE_LABELS.human}
                </button>
              </div>
            </div>
          )}

          {voiceEnabled && voices.length > 0 && (
            <div className="setting-row voice-select-row">
              <div>
                <span className="setting-label">Voz da Athenas</span>
                <span className="setting-hint">Escolha a voz da síntese de fala</span>
              </div>
              <select
                value={selectedVoice}
                onChange={(e) => onVoiceSelect(e.target.value)}
                className="voice-select-dropdown"
              >
                <option value="">Automática (Padrão)</option>
                {voices.map((v) => (
                  <option key={v.name} value={v.name}>
                    {v.name.replace(/Microsoft|Google|Natural/g, "").trim()}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="settings-actions">
          <button type="button" className="btn btn-secondary settings-action" onClick={onOpenNexus}>
            {isMother ? "Modo Nexus" : "Abrir painel web"}
          </button>
          <button type="button" className="btn btn-secondary settings-action danger" onClick={onLogout}>
            Sair
          </button>
        </div>
      </div>
    </div>
  );
}

function SettingToggle({
  label,
  hint,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className={cn("setting-row", disabled && "disabled")}>
      <div>
        <span className="setting-label">{label}</span>
        <span className="setting-hint">{hint}</span>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        className={cn("setting-switch", checked && "on")}
        onClick={() => onChange(!checked)}
      >
        <span className="setting-switch-thumb" />
      </button>
    </label>
  );
}
