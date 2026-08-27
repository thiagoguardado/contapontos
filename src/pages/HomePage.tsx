import { useEffect, useState } from "react";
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
  const [helpOpen, setHelpOpen] = useState(false);
  const [isDeviceShaking, setIsDeviceShaking] = useState(false);

  useEffect(() => {
    let lastShakeAt = 0;
    let previousAcceleration: { x: number; y: number; z: number } | undefined;
    let shakeTimer: number | undefined;
    const onDeviceMotion = (event: DeviceMotionEvent) => {
      const acceleration = event.accelerationIncludingGravity ?? event.acceleration;
      if (!acceleration) return;
      const current = { x: acceleration.x ?? 0, y: acceleration.y ?? 0, z: acceleration.z ?? 0 };
      const delta = previousAcceleration ? Math.sqrt((current.x - previousAcceleration.x) ** 2 + (current.y - previousAcceleration.y) ** 2 + (current.z - previousAcceleration.z) ** 2) : 0;
      previousAcceleration = current;
      const magnitude = Math.sqrt(current.x ** 2 + current.y ** 2 + current.z ** 2);
      const now = Date.now();
      if (Math.max(delta, magnitude) < 5 || now - lastShakeAt < 650) return;
      lastShakeAt = now;
      setIsDeviceShaking(true);
      window.clearTimeout(shakeTimer);
      shakeTimer = window.setTimeout(() => setIsDeviceShaking(false), 520);
    };
    window.addEventListener("devicemotion", onDeviceMotion);
    return () => { window.removeEventListener("devicemotion", onDeviceMotion); window.clearTimeout(shakeTimer); };
  }, []);

  const requestMotionPermission = () => {
    const motionEvent = DeviceMotionEvent as typeof DeviceMotionEvent & { requestPermission?: () => Promise<PermissionState> };
    if (typeof motionEvent.requestPermission === "function") void motionEvent.requestPermission().catch(() => undefined);
  };

  useEffect(() => {
    releaseMicrophoneCapture();
  }, []);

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

      <button className={`new-game-card${isDeviceShaking ? " is-device-shaking" : ""}`} onPointerDown={requestMotionPermission} onClick={openNewGame}>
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
          <div className="game-list">
            {games.map((game) => {
              const ranking = rankingFor(game, game.rounds, locale);
              const leader = game.rounds.length > 0 ? ranking[0] : undefined;
              const date = formatStartedAt(game.startedAt, locale, messages);
              return (
                <article className="game-card" key={game.id}>
                  <button className="game-card-main" onClick={() => openGame(game.id)}>
                    <span className="game-card-copy">
                      <strong>{date}</strong>
                      <small>{messages.home.gameSummary(game.players.length, game.rounds.length)}</small>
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
        </div>
      </footer>
    </main>
  );
}
