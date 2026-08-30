import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { HelpButton, HelpModal } from "../components/HelpModal";
import { LanguageSelect } from "../components/LanguageSelect";
import { ThemeSelect } from "../components/ThemeSelect";
import { rankingFor } from "../domain/ranking";
import { useI18n, type Locale, type Messages } from "../i18n";
import { useAppStore } from "../store";
import { ensureVoicePermissions, releaseMicrophoneCapture } from "../speech";

function formatStartedAt(value: string, locale: Locale, messages: Messages): string {
  const date = new Date(value);
  const today = new Date();
  const sameDay = date.toDateString() === today.toDateString();
  const time = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit" }).format(date);
  if (sameDay) return messages.home.todayAt(time);
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(date);
}

export default function HomePage() {
  const navigate = useNavigate();
  const { locale, messages } = useI18n();
  const { state, deleteGame, storageHealthy } = useAppStore();
  const games = [...state.games].sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  const [pixCopied, setPixCopied] = useState(false);
  const [shareStatus, setShareStatus] = useState<"idle" | "copied" | "failed">("idle");
  const [helpOpen, setHelpOpen] = useState(false);
  const historyListRef = useRef<HTMLDivElement>(null);
  const [historyScroll, setHistoryScroll] = useState({ top: false, bottom: false });
  useEffect(() => {
    releaseMicrophoneCapture();
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("home-scroll-locked");
    return () => root.classList.remove("home-scroll-locked");
  }, []);

  useEffect(() => {
    const list = historyListRef.current;
    if (!list) {
      setHistoryScroll({ top: false, bottom: false });
      return;
    }

    const updateScrollState = () => {
      const maxScrollTop = Math.max(0, list.scrollHeight - list.clientHeight);
      setHistoryScroll({
        top: list.scrollTop > 1,
        bottom: maxScrollTop - list.scrollTop > 1,
      });
    };

    updateScrollState();
    list.addEventListener("scroll", updateScrollState, { passive: true });
    window.addEventListener("resize", updateScrollState);
    return () => {
      list.removeEventListener("scroll", updateScrollState);
      window.removeEventListener("resize", updateScrollState);
    };
  }, [games.length, locale, storageHealthy]);

  const removeGame = (gameId: string) => {
    if (window.confirm(messages.home.deleteGameConfirm)) deleteGame(gameId);
  };

  const openNewGame = () => {
    void ensureVoicePermissions();
    navigate("/games/new");
  };

  const openGame = (gameId: string) => {
    void ensureVoicePermissions();
    navigate(`/games/${encodeURIComponent(gameId)}`);
  };
  const shareApp = async () => {
    const shareData = { title: messages.meta.title, text: messages.meta.description, url: window.location.href };
    try {
      if (typeof navigator.share === "function") {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(window.location.href);
        setShareStatus("copied");
        window.setTimeout(() => setShareStatus("idle"), 2000);
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setShareStatus("failed");
      window.setTimeout(() => setShareStatus("idle"), 3000);
    }
  };

  return (
    <main className="page home-page">
      <header className="home-header">
        <div className="home-title-row">
          <h1>{messages.meta.title}</h1>
          <HelpButton onClick={() => setHelpOpen(true)} />
        </div>
        <div className="preference-selects">
          <LanguageSelect />
          <ThemeSelect />
        </div>
      </header>
      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />

      {!storageHealthy && <div className="alert" role="alert">{messages.home.storageError}</div>}

      <button className="new-game-card" onClick={openNewGame}>
        <div className="new-game-icons" aria-hidden="true">
          <span className="game-emoji emoji-edge emoji-puzzle">🧩</span>
          <span className="game-emoji emoji-card">🃏</span>
          <span className="game-emoji emoji-dice">🎲</span>
          <span className="game-emoji emoji-target">🎯</span>
          <span className="game-emoji emoji-edge emoji-trophy">🏆</span>
        </div>
        <strong>{messages.home.newGame}</strong>
      </button>

      <section className="history-section" aria-labelledby="history-title">
        <div className="section-heading">
          <div>
            <h2 id="history-title">📜 {messages.home.history}</h2>
          </div>
        </div>

        {games.length === 0 ? (
          <div className="empty-state">
            <h3>{messages.home.firstGame}</h3>
          </div>
        ) : (
          <div
            ref={historyListRef}
            className={`game-list ${historyScroll.top ? "has-scroll-top" : ""} ${historyScroll.bottom ? "has-scroll-bottom" : ""}`}
          >
            {games.map((game) => {
              const ranking = rankingFor(game, game.rounds, locale);
              const leader = game.rounds.length > 0 ? ranking[0] : undefined;
              const date = formatStartedAt(game.startedAt, locale, messages);
              const title = game.name?.trim() || date;
              return (
                <article className="game-card" key={game.id}>
                  <button className="game-card-main" onClick={() => openGame(game.id)}>
                    <span className="game-card-copy">
                      <strong title={game.name ? game.name : undefined}>{title}</strong>
                      <small>{game.name ? `${date} · ` : ""}{messages.home.gameSummary(game.players.length, game.rounds.length)}</small>
                      <span className="game-summary">
                        {game.status === "active" ? messages.home.inProgress : leader ? messages.home.winner(leader.player.name, leader.total) : messages.home.finishedNoRounds}
                      </span>
                    </span>
                  </button>
                  <button className="text-action danger-subtle" aria-label={messages.home.deleteGameLabel(date)} onClick={() => removeGame(game.id)}>{messages.common.delete}</button>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <footer className="app-footer" aria-label="footer">
        <div className="app-footer-line">
          <span>
            {locale === "pt-BR" ? "Feito com ♡ por " : "Crafted with ♡ by "}
            <a href="https://thiagoguardado.com.br/" target="_blank" rel="noopener noreferrer">
              @thiagoguardado
            </a>
          </span>
        </div>
        <div className="app-footer-line">
          <a href="https://buymeacoffee.com/thiagoguardado" target="_blank" rel="noopener noreferrer">
            ☕ {messages.footer.donate}
          </a>
          <span aria-hidden="true">·</span>
          <button
            className="link"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText("c3786650-c84e-4fda-979f-bed9843ec978");
                setPixCopied(true);
                setTimeout(() => setPixCopied(false), 2000);
              } catch {}
            }}
            title="c3786650-c84e-4fda-979f-bed9843ec978"
          >
            {pixCopied ? "✓ Pix copiado" : `♦ ${messages.footer.pix}`}
          </button>
          <span aria-hidden="true">·</span>
          <button className="link" onClick={() => void shareApp()}>
            {shareStatus === "copied" ? `✓ ${messages.footer.shareCopied}` : shareStatus === "failed" ? messages.footer.shareFailed : `⤴️ ${messages.footer.share}`}
          </button>
        </div>
      </footer>
    </main>
  );
}
