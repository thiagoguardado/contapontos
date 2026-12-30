import { useI18n } from "../i18n";
import { Icon } from "./Icon";
import { Sheet } from "./Sheet";

export function HelpButton({ onClick }: { onClick: () => void }) {
  const { messages } = useI18n();
  return <button className="icon-button" type="button" aria-label={messages.common.help} onClick={onClick}><Icon name="help" /></button>;
}

export function HelpModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { messages } = useI18n();
  if (!open) return null;
  return (
    <Sheet title={messages.help.title} onClose={onClose} footer={<button className="primary-button full-width" onClick={onClose}>{messages.help.close}</button>}>
      <ol className="help-steps">
        <li><strong>{messages.help.s1Title}</strong><p>{messages.help.s1Text}</p></li>
        <li><strong>{messages.help.s2Title}</strong><p>{messages.help.s2Text} {messages.help.s2Fallback}</p></li>
        <li><strong>{messages.help.s3Title}</strong><p>{messages.help.s3Text}</p></li>
      </ol>
      <details className="help-storage">
        <summary>{messages.help.privacy}</summary>
        <p>{messages.help.storage}</p>
        <p>{messages.help.speechPrivacy}</p>
        <p>{messages.help.analyticsPrivacy}</p>
        <a href="https://www.cloudflare.com/privacypolicy/" target="_blank" rel="noopener noreferrer">{messages.help.privacyLink} ↗</a>
      </details>
    </Sheet>
  );
}
