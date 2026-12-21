import { ensureVoicePermissions } from "../speech";
import { Icon } from "./Icon";

export function MicButton({ label, listening, disabled, onToggle }: {
  label: string;
  listening: boolean;
  disabled?: boolean;
  onToggle: () => void;
}) {
  const toggle = () => {
    if (!listening) void ensureVoicePermissions();
    onToggle();
  };
  return (
    <button
      className={`main-mic ${listening ? "listening" : ""}`}
      type="button"
      aria-pressed={listening}
      disabled={disabled}
      onClick={toggle}
    >
      <Icon name={listening ? "stop" : "mic"} />
      {label}
      {listening && <span className="sound-wave" aria-hidden="true"><i /><i /><i /><i /></span>}
    </button>
  );
}
