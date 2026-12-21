import { useId, useLayoutEffect, useRef, type ReactNode } from "react";
import { useI18n } from "../i18n";
import { Icon } from "./Icon";

export function Sheet({ title, subtitle, children, footer, onClose, className = "" }: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  onClose: () => void;
  className?: string;
}) {
  const { messages } = useI18n();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const subtitleId = useId();

  useLayoutEffect(() => {
    const dialog = dialogRef.current!;
    const trigger = document.activeElement;
    const viewport = window.visualViewport;
    const positionAboveKeyboard = () => {
      if (!viewport || viewport.scale !== 1) return;
      dialog.style.setProperty("--sheet-viewport", `${viewport.height}px`);
      dialog.style.setProperty("--sheet-inset", `${Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)}px`);
    };
    positionAboveKeyboard();
    viewport?.addEventListener("resize", positionAboveKeyboard);
    viewport?.addEventListener("scroll", positionAboveKeyboard);

    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
    dialog.querySelector("button")?.focus({ preventScroll: true });

    return () => {
      viewport?.removeEventListener("resize", positionAboveKeyboard);
      viewport?.removeEventListener("scroll", positionAboveKeyboard);
      if (typeof dialog.close === "function") dialog.close();
      else dialog.removeAttribute("open");
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);

  return (
    <dialog
      className={`sheet ${className}`}
      ref={dialogRef}
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={subtitle ? subtitleId : undefined}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className="sheet-layout">
        <header className="sheet-header">
          <div>
            <h2 id={titleId}>{title}</h2>
            {subtitle && <p id={subtitleId}>{subtitle}</p>}
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label={messages.common.close}><Icon name="close" /></button>
        </header>
        <div className="sheet-body">{children}</div>
        {footer && <footer className="sheet-footer">{footer}</footer>}
      </div>
    </dialog>
  );
}

export function ConfirmSheet({ title, message, action, onConfirm, onClose, destructive = false }: {
  title: string;
  message: string;
  action: string;
  onConfirm: () => void;
  onClose: () => void;
  destructive?: boolean;
}) {
  const { messages } = useI18n();
  return (
    <Sheet title={title} onClose={onClose} footer={
      <div className="paired-actions">
        <button className="secondary-button" onClick={onClose}>{messages.common.cancel}</button>
        <button className={destructive ? "danger-button" : "primary-button"} onClick={onConfirm}>{action}</button>
      </div>
    }>
      <p className="muted-copy">{message}</p>
    </Sheet>
  );
}
