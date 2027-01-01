import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { HelpButton, HelpModal } from "../components/HelpModal";
import { Icon } from "../components/Icon";
import { PreferenceFields } from "../components/PreferenceFields";
import { SeasonalThemeNotice } from "../components/SeasonalThemeNotice";
import { ConfirmSheet, Sheet } from "../components/Sheet";
import { rankingFor } from "../domain/ranking";
import { useI18n, type Locale, type Messages } from "../i18n";
import { useAppStore } from "../store";
import type { Game } from "../types";

const supportUrl = "https://buymeacoffee.com/thiagoguardado";

function formatStartedAt(value: string, locale: Locale, messages: Messages): string {
  const date = new Date(value);
  const time = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit" }).format(date);
  if (date.toDateString() === new Date().toDateString()) return messages.home.todayAt(time);
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(date);
}

function gamePath(id: string) {
  return `/games/${encodeURIComponent(id)}`;
}

export default function HomePage() {
  const { locale, messages } = useI18n();
  const { state, deleteGame, storageHealthy } = useAppStore();
  const games = [...state.games].sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  const current = games.find((game) => game.status === "active");
  const history = games.filter((game) => game !== current);
  const [menu, setMenu] = useState<"settings" | "help" | null>(null);
  const [selected, setSelected] = useState<Game | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [showQuickStart, setShowQuickStart] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const newGameRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const header = headerRef.current;
    const action = newGameRef.current;
    if (!header || !action) return;

    let observer: IntersectionObserver | undefined;
    const headerSize = new ResizeObserver(() => {
      observer?.disconnect();
      const headerHeight = header.offsetHeight;
      observer = new IntersectionObserver(([entry]) => {
        setShowQuickStart(!entry.isIntersecting && entry.boundingClientRect.bottom <= headerHeight);
      }, { rootMargin: `-${headerHeight}px 0px 0px` });
      observer.observe(action);
    });
    headerSize.observe(header);
    return () => {
      headerSize.disconnect();
      observer?.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!feedback) return;
    const timeout = window.setTimeout(() => setFeedback(""), 2800);
    return () => window.clearTimeout(timeout);
  }, [feedback]);

  const closeOptions = () => {
    setSelected(null);
    setConfirmDelete(false);
  };
  const shareApp = async () => {
    const url = new URL(window.location.href);
    url.hash = "";
    try {
      if (navigator.share) {
        await navigator.share({ title: messages.meta.title, text: messages.meta.description, url: url.href });
      } else {
        await navigator.clipboard.writeText(url.href);
        setFeedback(messages.footer.shareCopied);
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setFeedback(messages.footer.shareFailed);
    }
  };
  const copyPix = async () => {
    try {
      await navigator.clipboard.writeText("c3786650-c84e-4fda-979f-bed9843ec978");
      setFeedback(messages.footer.pixCopied);
    } catch {
      setFeedback(messages.footer.pixFailed);
    }
  };

  const renderGame = (game: Game, featured = false) => {
    const date = formatStartedAt(game.startedAt, locale, messages);
    const title = game.name?.trim() || date;
    const active = game.status === "active";
    const ranking = active || game.rounds.length === 0 ? [] : rankingFor(game, game.rounds, locale);
    const winner = ranking[0];
    const summary = active ? messages.home.inProgress : !winner ? messages.home.finishedNoRounds
      : ranking[1]?.position === winner.position ? messages.home.tie(winner.total) : messages.home.winner(winner.player.name, winner.total);
    return (
      <article className={`game-card ${featured ? "featured-game" : ""}`} key={game.id}>
        <Link className="game-card-main" to={gamePath(game.id)}>
          <span className={`tile-icon ${active ? "tile-accent" : "tile-warm"}`}><Icon name={active ? "dice" : "trophy"} /></span>
          <span className="game-card-copy">
            <strong>{title}</strong>
            <small>{game.name ? `${date} · ` : ""}{messages.home.gameSummary(game.players.length, game.rounds.length)}</small>
            <span className="game-summary">{summary}</span>
          </span>
          <Icon name={featured ? "arrow" : "chevron"} />
        </Link>
        <button className="icon-button match-options" aria-label={`${messages.home.matchOptions}: ${title}`} onClick={() => setSelected(game)}><Icon name="more" /></button>
      </article>
    );
  };

  return (
    <main className="page home-page">
      <header className="home-header" ref={headerRef}>
        <img className="home-app-icon" src={`${import.meta.env.BASE_URL}app-mark.png`} alt="" width={44} height={44} />
        <Link className="primary-button home-quick-start" to="/games/new" data-visible={showQuickStart}>
          <Icon name="plus" size={16} />{messages.home.newGame}
        </Link>
        <div className="header-actions">
          <HelpButton onClick={() => setMenu("help")} />
          <button className="icon-button" aria-label={messages.common.settings} onClick={() => setMenu("settings")}><Icon name="settings" /></button>
        </div>
      </header>
      <HelpModal open={menu === "help"} onClose={() => setMenu(null)} />
      {menu === "settings" && (
        <Sheet title={messages.common.settings} onClose={() => setMenu(null)}>
          <PreferenceFields />
          <div className="menu-list">
            <button className="menu-item" onClick={() => void shareApp()}><Icon name="share" />{messages.footer.share} {messages.meta.title}</button>
            <a className="menu-item" href={supportUrl} target="_blank" rel="noopener noreferrer"><Icon name="heart" /><span>{messages.footer.donate}</span></a>
            <button className="menu-item" onClick={() => void copyPix()}><Icon name="spark" />{messages.footer.pix}</button>
          </div>
          {feedback && <p className="inline-feedback" role="status">{feedback}</p>}
        </Sheet>
      )}
      {selected && !confirmDelete && (
        <Sheet title={selected.name?.trim() || formatStartedAt(selected.startedAt, locale, messages)} onClose={closeOptions}>
          <button className="menu-item danger-text" onClick={() => setConfirmDelete(true)}><Icon name="trash" />{messages.common.delete}</button>
        </Sheet>
      )}
      {selected && confirmDelete && (
        <ConfirmSheet title={messages.common.delete} message={messages.home.deleteGameConfirm} action={messages.common.delete} destructive onClose={closeOptions} onConfirm={() => {
          deleteGame(selected.id);
          closeOptions();
        }} />
      )}

      {!storageHealthy && <p className="alert" role="alert">{messages.home.storageError}</p>}
      <section className="home-hero" aria-labelledby="hero-title">
        <div className="hero-dice" aria-hidden="true" />
        <div className="hero-copy">
          <h1 id="hero-title">{messages.meta.title}</h1>
          <p>{messages.home.tagline}</p>
        </div>
        <Link className="new-game-card" to="/games/new" ref={newGameRef}>
          <Icon name="plus" />
          <strong>{messages.home.newGame}</strong>
          <Icon name="arrow" />
        </Link>
      </section>

      <SeasonalThemeNotice onOpenSettings={() => setMenu("settings")} />

      {current && (
        <section className="home-section" aria-labelledby="resume-title">
          <div className="section-heading"><h2 id="resume-title">{messages.home.resume}</h2></div>
          {renderGame(current, true)}
        </section>
      )}

      <section className="home-section history-section" aria-labelledby="history-title">
        <div className="section-heading">
          <h2 id="history-title" tabIndex={-1}>{messages.home.history}</h2>
          {history.length > 0 && <span className="count-badge">{history.length}</span>}
        </div>
        {history.length === 0 ? (
          <div className="empty-state">
            <span className="tile-icon"><Icon name="history" size={23} /></span>
            <div><h3>{messages.home.firstGame}</h3>{!current && <p>{messages.home.emptyDescription}</p>}</div>
          </div>
        ) : (
          <div className="game-list">{history.map((game) => renderGame(game))}</div>
        )}
      </section>

      <footer className="app-footer">
        <div className="footer-identity">
          <strong><img src={`${import.meta.env.BASE_URL}app-mark.png`} alt="" width={26} height={26} />{messages.meta.title}</strong>
          <a href="https://thiagoguardado.com.br/" target="_blank" rel="noopener noreferrer">{messages.footer.developedBy} @thiagoguardado</a>
        </div>
        <a className="footer-support" href={supportUrl} target="_blank" rel="noopener noreferrer">
          <Icon name="heart" size={17} />{messages.footer.support}
        </a>
        <span className="footer-storage"><Icon name="device" size={15} />{messages.home.savedOnDevice}</span>
      </footer>
    </main>
  );
}
