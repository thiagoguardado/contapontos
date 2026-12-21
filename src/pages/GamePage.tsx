import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { HelpModal } from "../components/HelpModal";
import { Icon, type IconName } from "../components/Icon";
import { MicButton } from "../components/MicButton";
import { PlayerOrderButtons } from "../components/PlayerOrderButtons";
import { PreferenceFields } from "../components/PreferenceFields";
import { RankingOrderSelect } from "../components/RankingOrderSelect";
import { PlayerAvatar, ScoreEditor } from "../components/ScoreEditor";
import { ConfirmSheet, Sheet } from "../components/Sheet";
import { canApplyRound, formatScore } from "../domain/scores";
import { rankingFor, shareText } from "../domain/ranking";
import { useTouchDragReorder } from "../hooks/useTouchDragReorder";
import { useVoiceConversation } from "../hooks/useVoiceConversation";
import { useI18n, type Locale } from "../i18n";
import { useAppStore } from "../store";
import type { Game, PlayerId, RankingEntry, Round } from "../types";

const panels = [
  { id: "ranking", icon: "ranking", label: "ranking" },
  { id: "history", icon: "history", label: "rounds" },
  { id: "players", icon: "players", label: "players" },
] as const;

type Panel = typeof panels[number]["id"];



function formatGameDate(value: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(value));
}

function BlankPanel({ icon, title, description }: { icon: IconName; title: string; description?: string }) {
  return (
    <div className="empty-state">
      <span className="tile-icon"><Icon name={icon} size={23} /></span>
      <div><h3>{title}</h3>{description && <p>{description}</p>}</div>
    </div>
  );
}

function RankingPanel({ game, ranking, setRankingOrder }: {
  game: Game;
  ranking: RankingEntry[];
  setRankingOrder: (order: NonNullable<Game["rankingOrder"]>) => void;
}) {
  const { locale, messages } = useI18n();
  const list = useRef<HTMLDivElement>(null);
  const previousPositions = useRef(new Map<string, number>());
  const latest = game.rounds.at(-1);
  const tied = ranking[1]?.position === 1;

  useLayoutEffect(() => {
    const previous = previousPositions.current;
    const rows = Array.from(list.current?.querySelectorAll<HTMLElement>("[data-player]") ?? []);
    const next = new Map(rows.map((row) => [row.dataset.player!, row.offsetTop]));
    previousPositions.current = next;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const animations = rows.flatMap((row) => {
      const from = previous.get(row.dataset.player!);
      const distance = from === undefined ? 0 : from - row.offsetTop;
      if (!distance || typeof row.animate !== "function") return [];
      return [row.animate([{ transform: `translateY(${distance}px)` }, { transform: "none" }], {
        duration: 340, easing: "cubic-bezier(.2,.75,.2,1)",
      })];
    });
    return () => animations.forEach((animation) => animation.cancel());
  }, [ranking]);

  return (
    <div className="ranking-panel">
      <div className="section-heading ranking-toolbar">
        <h2>{messages.game.currentRanking}</h2>
        {game.status === "active" && <RankingOrderSelect value={game.rankingOrder ?? "high-first"} onChange={setRankingOrder} />}
      </div>
      <div className="ranking-list" ref={list}>
        {ranking.map(({ player, total, position }) => {
          const leader = Boolean(latest) && position === 1;
          const delta = latest?.scores[player.id] ?? 0;
          const leadLabel = tied ? messages.game.tiedLead : game.status === "finished" ? messages.game.winner : messages.game.leading;
          return (
            <article className={`ranking-row ${leader ? "leader" : ""}`} data-player={player.id} key={player.id}>
              <span className="rank-position">{leader ? <Icon name="trophy" /> : latest ? position : "–"}</span>
              <PlayerAvatar name={player.name} index={game.players.indexOf(player)} />
              <span className="rank-name"><strong>{player.name}</strong>{leader && <small>{leadLabel}</small>}</span>
              <span className="rank-value">
                <strong className="rank-score" key={total}>{formatScore(total, locale)}</strong>
                {delta !== 0 && <small aria-label={`${messages.game.lastRound}: ${delta}`}>{delta > 0 ? "+" : ""}{formatScore(delta, locale)}</small>}
              </span>
            </article>
          );
        })}
      </div>
      {!latest && <p className="ranking-hint"><Icon name="spark" size={16} />{game.status === "active" ? messages.game.noRoundsDescription : messages.game.noRounds}</p>}
    </div>
  );
}

function HistoryPanel({ game, canEdit, updateRound, deleteRound }: {
  game: Game;
  canEdit: boolean;
  updateRound: (roundId: string, scores: Record<PlayerId, number>) => void;
  deleteRound: (roundId: string) => void;
}) {
  const { locale, messages } = useI18n();
  const [editing, setEditing] = useState<Round | null>(null);
  const [deleting, setDeleting] = useState<{ id: string; number: number } | null>(null);

  return (
    <>
      <div className="section-heading"><h2>{messages.game.rounds}</h2><span className="count-badge">{game.rounds.length}</span></div>
      {game.rounds.length === 0 && <BlankPanel icon="history" title={messages.game.noRounds} description={game.status === "active" ? messages.game.noRoundsDescription : undefined} />}
      <div className="round-list">
        {[...game.rounds].reverse().map((round, reverseIndex) => {
          const number = game.rounds.length - reverseIndex;
          return (
            <article className="round-card" key={round.id}>
              <header className="round-card-header">
                <div><h3>{messages.game.roundTitle(number)}</h3><small>{round.source === "voice" ? messages.common.byVoice : messages.common.manual}</small></div>
                {canEdit && <div className="row-actions">
                  <button className="icon-button" aria-label={messages.game.editRoundLabel(number)} onClick={() => setEditing(round)}><Icon name="edit" size={18} /></button>
                  <button className="icon-button quiet danger-text" aria-label={messages.game.deleteRoundLabel(number)} onClick={() => setDeleting({ id: round.id, number })}><Icon name="trash" size={18} /></button>
                </div>}
              </header>
              <div className="round-scores">{game.players.map((player) => <div key={player.id}><span>{player.name}</span><strong>{formatScore(round.scores[player.id] ?? 0, locale)}</strong></div>)}</div>
            </article>
          );
        })}
      </div>
      {editing && <ScoreEditor
        game={game}
        scores={editing.scores}
        roundId={editing.id}
        title={messages.game.editRound}
        onClose={() => setEditing(null)}
        onSave={(scores) => { updateRound(editing.id, scores); setEditing(null); }}
      />}
      {deleting && <ConfirmSheet
        title={messages.game.deleteRoundLabel(deleting.number)}
        message={messages.game.deleteRoundConfirm(deleting.number)}
        action={messages.common.delete}
        destructive
        onClose={() => setDeleting(null)}
        onConfirm={() => { deleteRound(deleting.id); setDeleting(null); }}
      />}
    </>
  );
}

function PlayersPanel({ game, canEdit, renamePlayer, addPlayer, removePlayer, reorderPlayers }: {
  game: Game;
  canEdit: boolean;
  renamePlayer: (playerId: PlayerId, name: string) => void;
  addPlayer: (name: string) => void;
  removePlayer: (playerId: PlayerId) => void;
  reorderPlayers: (playerIds: PlayerId[]) => void;
}) {
  const { locale, messages } = useI18n();
  const [newName, setNewName] = useState("");
  const [error, setError] = useState("");
  const [reordering, setReordering] = useState(false);
  const [deleting, setDeleting] = useState<Game["players"][number] | null>(null);
  const [draftNames, setDraftNames] = useState<Record<PlayerId, string>>({});

  const handleReorder = useCallback((fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex) return;
    const players = [...game.players];
    const [moved] = players.splice(fromIndex, 1);
    players.splice(toIndex, 0, moved);
    reorderPlayers(players.map(({ id }) => id));
  }, [game.players, reorderPlayers]);

  const { draggedIndex, dragOverIndex, getHandleProps, getItemProps } = useTouchDragReorder(handleReorder);
  const checkName = (name: string, playerId?: PlayerId) => {
    if (!name) return messages.game.emptyName;
    if (game.players.some((player) => player.id !== playerId && player.name.localeCompare(name, locale, { sensitivity: "base" }) === 0)) return messages.game.duplicateName;
    return "";
  };

  return (
    <div className="players-panel">
      <div className="section-heading">
        <div className="heading-with-count"><h2>{messages.game.players}</h2><span className="count-badge">{game.players.length}</span></div>
        {canEdit && <button className="text-button" aria-pressed={reordering} onClick={() => setReordering(!reordering)}>{reordering ? messages.common.done : messages.common.reorder}</button>}
      </div>
      <div className="manage-player-list">
        {game.players.map((player, index) => (
          <div className={`player-field ${draggedIndex === index ? "is-dragging" : ""} ${dragOverIndex === index ? "is-drag-over" : ""}`} key={player.id} {...(canEdit ? getItemProps(index) : {})}>
            {canEdit && <span className="drag-handle" aria-hidden="true" {...getHandleProps(index)}><Icon name="grip" size={18} /></span>}
            <PlayerAvatar name={player.name} index={index} />
            {canEdit ? (
              <input
                aria-label={messages.game.playerNameLabel(player.name)}
                value={draftNames[player.id] ?? player.name}
                enterKeyHint="done"
                autoComplete="off"
                onChange={(event) => {
                  const name = event.target.value;
                  setDraftNames((current) => ({ ...current, [player.id]: name }));
                  setError("");
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.nativeEvent.isComposing) event.currentTarget.blur();
                }}
                onBlur={(event) => {
                  const name = event.target.value.trim();
                  const validation = checkName(name, player.id);
                  if (name !== player.name) {
                    setError(validation);
                    if (!validation) renamePlayer(player.id, name);
                  }
                  setDraftNames((current) => {
                    const next = { ...current };
                    delete next[player.id];
                    return next;
                  });
                }}
              />
            ) : <strong className="static-player-name">{player.name}</strong>}
            {canEdit && reordering && <PlayerOrderButtons index={index} count={game.players.length} name={player.name} onMove={handleReorder} />}
            {canEdit && !reordering && game.players.length > 2 && <button className="icon-button quiet danger-text" aria-label={messages.game.removePlayerLabel(player.name)} onClick={() => setDeleting(player)}><Icon name="trash" size={18} /></button>}
          </div>
        ))}
      </div>
      {canEdit && <form className="add-player-form" onSubmit={(event) => {
        event.preventDefault();
        const name = newName.trim();
        const validation = checkName(name);
        setError(validation);
        if (validation) return;
        addPlayer(name);
        setNewName("");
      }}>
        <input aria-label={messages.game.newPlayer} placeholder={messages.game.newPlayer} value={newName} autoComplete="off" onChange={(event) => { setNewName(event.target.value); setError(""); }} />
        <button className="secondary-button" type="submit"><Icon name="plus" />{messages.game.addPlayer}</button>
      </form>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {deleting && <ConfirmSheet title={messages.game.removePlayerLabel(deleting.name)} message={messages.game.removePlayerConfirm(deleting.name)} action={messages.common.delete} destructive onClose={() => setDeleting(null)} onConfirm={() => {
        removePlayer(deleting.id);
        setDeleting(null);
      }} />}
    </div>
  );
}

export default function GamePage() {
  const { gameId } = useParams();
  const actions = useAppStore();
  const game = actions.state.games.find((item) => item.id === gameId);
  return game ? <Match key={game.id} game={game} actions={actions} /> : <Navigate to="/" replace />;
}

type MatchActions = Omit<ReturnType<typeof useAppStore>, "state" | "createGame" | "deleteGame">;

function Match({ game, actions }: { game: Game; actions: MatchActions }) {
  const { locale, messages } = useI18n();
  const [panel, setPanel] = useState<Panel>("ranking");
  const [editingFinished, setEditingFinished] = useState(false);
  const [toast, setToast] = useState<{ message: string; success: boolean } | null>(null);
  const [menu, setMenu] = useState<"options" | "help" | "rename" | "finish" | null>(null);
  const [nameDraft, setNameDraft] = useState("");
  const [celebrating, setCelebrating] = useState(false);
  const onAddRound = useCallback((scores: Record<PlayerId, number>, source: Round["source"]): boolean => {
    if (!canApplyRound(game, scores)) {
      setToast({ message: messages.game.totalLimit, success: false });
      return false;
    }
    actions.addRound(game.id, scores, source);
    setPanel("ranking");
    setToast({ message: messages.game.savedRound(game.rounds.length + 1), success: true });
    window.scrollTo({ top: 0 });
    return true;
  }, [actions.addRound, game, messages]);

  const voice = useVoiceConversation({ game, locale, onAddRound });
  const ranking = useMemo(() => rankingFor(game, game.rounds, locale), [game, locale]);
  const active = game.status === "active";
  const canEdit = active || editingFinished;
  const gameDate = formatGameDate(game.startedAt, locale);
  const closeMenu = () => setMenu(null);
  const requestFinish = () => setMenu("finish");

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const saveName = (event: React.FormEvent) => {
    event.preventDefault();
    actions.renameGame(game.id, nameDraft);
    closeMenu();
  };

  const finish = () => {
    if (voice.draftScores) voice.discardDraft();
    actions.finishGame(game.id);
    setCelebrating(game.rounds.length > 0);
    setPanel("ranking");
    closeMenu();
    window.scrollTo({ top: 0 });
  };

  const share = async () => {
    const text = shareText(game, locale);
    try {
      if (navigator.share) {
        await navigator.share({ title: messages.share.title, text });
        return;
      }
      await navigator.clipboard.writeText(text);
      setToast({ message: messages.game.resultCopied, success: true });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      try {
        await navigator.clipboard.writeText(text);
        setToast({ message: messages.game.resultCopied, success: true });
      } catch {
        setToast({ message: messages.game.shareFailed, success: false });
      }
    }
  };

  const voiceButton = (label = messages.game.startVoice) => (
    <MicButton label={voice.listening ? messages.game.stopVoice : label} listening={voice.listening} disabled={voice.busy && !voice.listening} onToggle={voice.listening ? voice.stop : voice.toggle} />
  );
  const voiceStatus = voice.status.message === messages.voice.idleMessage || voice.status.message === messages.voice.roundSaved
    ? messages.voice.idleExample : voice.status.message;

  return (
    <main className={`page game-page ${active ? "" : "finished"}`}>
      <header className="topbar game-topbar">
        <Link className="icon-button" to="/" aria-label={messages.common.home}><Icon name="back" /></Link>
        <span>{messages.meta.title}</span>
        <button className="icon-button" aria-label={messages.home.matchOptions} onClick={() => setMenu("options")}><Icon name="more" size={22} /></button>
      </header>

      <div className={`match-hero ${celebrating ? "celebrating" : ""}`}>
        <div className="match-heading">
          <span className="match-status"><span aria-hidden="true" />{active ? messages.game.active : messages.game.finalResult}</span>
          <h1>{game.name?.trim() || messages.game.match}</h1>
          <time className="match-date" dateTime={game.startedAt}>{gameDate}</time>
        </div>
        <button className="icon-button hero-edit" aria-label={messages.game.editNameLabel} onClick={() => { setNameDraft(game.name ?? ""); setMenu("rename"); }}><Icon name="edit" size={18} /></button>
        <div className="match-footer">
          <div className="match-rounds" key={game.rounds.length}><Icon name={active ? "dice" : "trophy"} size={17} />{messages.game.roundCount(game.rounds.length)}</div>
          {active && (
            <button className="hero-finish" type="button" aria-haspopup="dialog" disabled={voice.busy} onClick={requestFinish}>
              <Icon name="flag" size={17} />{messages.game.finish}
            </button>
          )}
        </div>
      </div>

      {menu === "options" && <Sheet title={messages.home.matchOptions} onClose={closeMenu}>
        <PreferenceFields />
        <div className="menu-list">
          <button className="menu-item" onClick={() => { setNameDraft(game.name ?? ""); setMenu("rename"); }}><Icon name="edit" />{messages.game.editNameLabel}</button>
          {active && <button className="menu-item" aria-haspopup="dialog" disabled={voice.busy} onClick={requestFinish}><Icon name="flag" />{messages.game.finish}</button>}
          {!active && <button className="menu-item" onClick={() => { setEditingFinished(!editingFinished); closeMenu(); }}><Icon name="edit" />{editingFinished ? messages.game.stopEditing : messages.game.editResult}</button>}
          <button className="menu-item" onClick={() => setMenu("help")}><Icon name="help" />{messages.common.help}</button>
        </div>
      </Sheet>}
      <HelpModal open={menu === "help"} onClose={closeMenu} />
      {menu === "finish" && <ConfirmSheet title={messages.game.finish} action={messages.game.finish} message={voice.draftScores ? messages.game.finishWithDraft : messages.game.finishConfirm} onClose={closeMenu} onConfirm={finish} />}
      {menu === "rename" && <Sheet title={messages.game.editNameLabel} onClose={closeMenu} footer={
        <button className="primary-button full-width" type="submit" form="rename-match">{messages.common.confirm}</button>
      }>
        <form id="rename-match" onSubmit={saveName}>
          <label className="field-label">{messages.game.nameInputLabel}
            <input value={nameDraft} onChange={(event) => setNameDraft(event.target.value)} autoComplete="off" enterKeyHint="done" placeholder={messages.setup.matchNameExample} />
          </label>
        </form>
      </Sheet>}

      {!actions.storageHealthy && <p className="alert" role="alert">{messages.home.storageError}</p>}

      <div className="game-nav-dock">
        <nav className="game-nav" aria-label={messages.game.navigation}>
          {panels.map(({ id, icon, label }) => (
            <button type="button" key={id} className={panel === id ? "active" : ""} aria-pressed={panel === id} onClick={() => setPanel(id)}>
              <Icon name={icon} size={18} /><span>{messages.game[label]}</span>
            </button>
          ))}
        </nav>
      </div>

      <section className="scoreboard-shell">
        {editingFinished && <div className="editing-banner">
          <span><Icon name="edit" size={17} />{messages.game.editingResult}</span>
          <button className="text-button" onClick={() => setEditingFinished(false)}>{messages.common.done}</button>
        </div>}
        <div className="game-panel" key={panel}>
          {panel === "ranking" && <RankingPanel game={game} ranking={ranking} setRankingOrder={(order) => actions.setRankingOrder(game.id, order)} />}
          {panel === "history" && <HistoryPanel game={game} canEdit={canEdit} updateRound={(id, scores) => actions.updateRound(game.id, id, scores)} deleteRound={(id) => actions.deleteRound(game.id, id)} />}
          {panel === "players" && <PlayersPanel game={game} canEdit={canEdit} renamePlayer={(id, name) => actions.renamePlayer(game.id, id, name)} addPlayer={(name) => actions.addPlayer(game.id, name)} removePlayer={(id) => actions.removePlayer(game.id, id)} reorderPlayers={(ids) => actions.reorderPlayers(game.id, ids)} />}
        </div>
      </section>

      {active ? (
        <div className="voice-dock bottom-dock">
          <div className="dock-status" role="status">
            {voice.supported ? voiceStatus : messages.game.voiceUnavailable}
          </div>
          <div className={`dock-bar ${voice.supported ? "" : "manual-only"}`}>
            <button className="primary-button" onClick={voice.openManualDraft} disabled={voice.busy}>
              <Icon name={voice.draftScores ? "edit" : "plus"} />{voice.draftScores ? messages.game.resumeDraft : messages.game.addRound}
            </button>
            {voice.supported && voiceButton()}
          </div>
          {voice.draftEditorOpen && voice.draftScores && <ScoreEditor
            game={game}
            scores={voice.draftScores}
            title={messages.game.roundTitle(game.rounds.length + 1)}
            locked={voice.busy}
            onChange={voice.updateDraftScore}
            onClose={voice.cancelDraft}
            onDiscard={voice.discardDraft}
            onSave={voice.confirmDraft}
            voice={voice.supported && <div className="voice-assist sheet-voice">
              {voiceButton()}
              <p role="status">{voice.status.transcript && <span className="transcript">“{voice.status.transcript}”</span>}{voiceStatus}</p>
            </div>}
          />}
        </div>
      ) : (
        <div className="bottom-dock"><button className="primary-button full-width" onClick={() => void share()}><Icon name="share" />{messages.game.shareResult}</button></div>
      )}

      {toast && <div className="toast" role="status">{toast.success && <Icon name="check" size={18} />}{toast.message}</div>}
    </main>
  );
}
