import { useEffect, useRef } from "react";
import { useI18n } from "../i18n";

export function HelpButton({ onClick }: { onClick: () => void }) {
  const { messages } = useI18n();
  return (
    <button className="help-button" aria-label={messages.common.help} onClick={onClick}>
      ?
    </button>
  );
}

export function HelpModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { messages } = useI18n();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="modal-backdrop help-backdrop" role="presentation" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <section className="sheet help-sheet" role="dialog" aria-modal="true" aria-labelledby="help-title">
        <div className="sheet-header">
          <h2 id="help-title">{messages.help.title}</h2>
          <button className="text-action" onClick={onClose} ref={closeRef}>{messages.common.close}</button>
        </div>
        <p className="help-intro">{messages.help.intro}</p>
        <ol className="help-steps">
          <li>
            <strong>{messages.help.s1Title}</strong>
            <span>{messages.help.s1Text}</span>
          </li>
          <li>
            <strong>{messages.help.s2Title}</strong>
            <span>{messages.help.s2Text}</span>
            <small>{messages.help.s2Fallback}</small>
          </li>
          <li>
            <strong>{messages.help.s3Title}</strong>
            <span>{messages.help.s3Text}</span>
          </li>
        </ol>
        <p className="help-storage">{messages.help.storage}</p>
        <button className="primary-button" onClick={onClose}>{messages.help.close}</button>
      </section>
    </div>
  );
}
