import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { HelpButton, HelpModal } from "../components/HelpModal";
import { RankingOrderSelect } from "../components/RankingOrderSelect";
import { canApplyRound, formatScore, parseRoundScore, SCORE_INPUT_MAX_LENGTH } from "../domain/scores";
import { rankingFor, shareText } from "../domain/ranking";
import { useTouchDragReorder } from "../hooks/useTouchDragReorder";
import { useVoiceConversation } from "../hooks/useVoiceConversation";
import { useI18n, type Locale, type Messages } from "../i18n";
import { useAppStore } from "../store";
import { ensureVoicePermissions, releaseMicrophoneCapture } from "../speech";
import type { Game, PlayerId, Round, VoicePhase } from "../types";

type Panel = "ranking" | "history" | "players";

function formatGameDate(value: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(value));
}

function ordinal(position: number, locale: Locale): string {
  if (locale === "pt-BR") return `${position}º`;
  const suffix = position % 100 >= 11 && position % 100 <= 13 ? "th"
    : position % 10 === 1 ? "st" : position % 10 === 2 ? "nd" : position % 10 === 3 ? "rd" : "th";
  return `${position}${suffix}`;
}

function phaseLabel(phase: VoicePhase, messages: Messages): string {
  const labels: Record<VoicePhase, string> = {
    idle: messages.voice.phase.idle,
    starting: messages.voice.phase.starting,
    listening: messages.voice.phase.listening,
    parsing: messages.voice.phase.parsing,
    error: messages.voice.phase.error,
  };
  return labels[phase];
}

function scoreRecord(game: Game, initial?: Record<PlayerId, number>): Record<PlayerId, number> {
  return Object.fromEntries(game.players.map((player) => [player.id, initial?.[player.id] ?? 0]));
}

function scoreInputRecord(game: Game, initial?: Record<PlayerId, number>): Record<PlayerId, string> {
  return Object.fromEntries(Object.entries(scoreRecord(game, initial)).map(([playerId, score]) => [playerId, String(score)]));
}

function clearZeroOnFocus(event: React.FocusEvent<HTMLInputElement>, setValue: (value: string) => void): void {
  if (event.currentTarget.value === "0") setValue("");
}

function toggleScoreSign(value: string): string {
  return value.startsWith("-") ? value.slice(1) || "0" : value === "0" ? "-" : `-${value}`;
}

function ScoreForm({ game, initial, replacingRoundId, title, onSave, onClose }: {
  game: Game;
  initial?: Record<PlayerId, number>;
  replacingRoundId?: string;
  title: string;
  onSave: (scores: Record<PlayerId, number>) => void;
  onClose: () => void;
}) {
  const { messages } = useI18n();
  const [scoreInputs, setScoreInputs] = useState(() => scoreInputRecord(game, initial));
  const parsedScores = Object.fromEntries(game.players.map((player) => [player.id, parseRoundScore(scoreInputs[player.id] ?? "") ?? 0]));
  const scoresAreValid = game.players.every((player) => parseRoundScore(scoreInputs[player.id] ?? "") !== null);
  const totalIsValid = scoresAreValid && canApplyRound(game, parsedScores, replacingRoundId);
  const save = () => {
    if (!scoresAreValid || !totalIsValid) return;
    onSave(parsedScores);
  };
  return (
    <div className="modal-backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="sheet" role="dialog" aria-modal="true" aria-labelledby="score-form-title">
        <div className="sheet-header">
          <div><p className="eyebrow">{messages.game.manualEntry}</p><h2 id="score-form-title">{title}</h2></div>
          <button className="text-action" onClick={onClose}>{messages.common.close}</button>
        </div>
        <div className="score-fields">
          {game.players.map((player) => (
            <div className="score-field" key={player.id}>
              <span>{player.name}</span>
              <span className="score-input-control">
                <input
                  aria-label={player.name}
                  inputMode="numeric"
                  type="text"
                  pattern="-?[0-9]*"
                  maxLength={SCORE_INPUT_MAX_LENGTH}
                  autoComplete="off"
                  aria-invalid={parseRoundScore(scoreInputs[player.id] ?? "") === null}
                  value={scoreInputs[player.id]}
                  onFocus={(event) => clearZeroOnFocus(event, (value) => setScoreInputs((current) => ({ ...current, [player.id]: value })))}
                  onBlur={() => {
                    if (scoreInputs[player.id] === "") setScoreInputs((current) => ({ ...current, [player.id]: "0" }));
                  }}
                  onChange={(event) => {
                    const value = event.target.value.trim();
                    if (/^-?\d*$/.test(value)) setScoreInputs((current) => ({ ...current, [player.id]: value }));
                  }}
                />
                <button
                  className="score-sign-button"
                  type="button"
                  aria-label={messages.game.toggleScoreSign(player.name)}
                  onClick={() => setScoreInputs((current) => {
                    const value = current[player.id] ?? "0";
                    return { ...current, [player.id]: toggleScoreSign(value) };
                  })}
                >±</button>
              </span>
            </div>
          ))}
        </div>
        {!scoresAreValid && <p className="form-error">{messages.game.roundLimit}</p>}
        {scoresAreValid && !totalIsValid && <p className="form-error">{messages.game.totalLimit}</p>}
        <button className="primary-button" disabled={!scoresAreValid || !totalIsValid} onClick={save}>{messages.game.confirmRound}</button>
      </section>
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
  if (game.rounds.length === 0) {
    return <div className="panel-empty"><h3>{messages.game.noRounds}</h3></div>;
  }
  return (
    <div className="round-list">
      {[...game.rounds].reverse().map((round, reverseIndex) => {
        const number = game.rounds.length - reverseIndex;
        return (
          <article className="round-card" key={round.id}>
            <div className="round-card-header">
              <div><span className="round-number">R{number}</span><small>{round.source === "voice" ? messages.common.byVoice : messages.common.manual}</small></div>
              {canEdit && <div className="row-actions">
                <button className="text-action" aria-label={messages.game.editRoundLabel(number)} onClick={() => setEditing(round)}>{messages.common.edit}</button>
                <button className="text-action danger-subtle" aria-label={messages.game.deleteRoundLabel(number)} onClick={() => {
                  if (window.confirm(messages.game.deleteRoundConfirm(number))) deleteRound(round.id);
                }}>{messages.common.delete}</button>
              </div>}
            </div>
            <div className="round-scores">
              {game.players.map((player) => <span key={player.id}><small>{player.name}</small><strong>{formatScore(round.scores[player.id] ?? 0, locale)}</strong></span>)}
            </div>
          </article>
        );
      })}
      {editing && <ScoreForm
        game={game}
        initial={editing.scores}
        replacingRoundId={editing.id}
        title={messages.game.editRound}
        onClose={() => setEditing(null)}
        onSave={(scores) => { updateRound(editing.id, scores); setEditing(null); }}
      />}
    </div>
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
  const [draftNames, setDraftNames] = useState<Record<PlayerId, string>>(() => Object.fromEntries(game.players.map((player) => [player.id, player.name])));

  useEffect(() => {
    setDraftNames((current) => Object.fromEntries(game.players.map((player) => [player.id, current[player.id] ?? player.name])));
  }, [game.players]);

  const handleReorder = useCallback((fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex) return;
    const newPlayers = [...game.players];
    const [moved] = newPlayers.splice(fromIndex, 1);
    newPlayers.splice(toIndex, 0, moved);
    reorderPlayers(newPlayers.map((p) => p.id));
  }, [game.players, reorderPlayers]);

  const { draggedIndex, dragOverIndex, getHandleProps, getItemProps } = useTouchDragReorder(handleReorder);

  return (
    <div className="players-panel">
      <div className="manage-player-list">
        {game.players.map((player, index) => (
          <div
            className={`manage-player ${draggedIndex === index ? "is-dragging" : ""} ${dragOverIndex === index ? "is-drag-over" : ""}`}
            key={player.id}
            {...(canEdit ? getItemProps(index) : {})}
          >
            {canEdit && (
              <span
                className="drag-handle"
                title="Arrastar para reordenar"
                aria-label="Arrastar para reordenar"
                {...getHandleProps(index)}
              >
                ⠿
              </span>
            )}
            <span className="player-number">{index + 1}</span>
            <input
              aria-label={messages.game.playerNameLabel(player.name)}
              value={draftNames[player.id] ?? player.name}
              disabled={!canEdit}
              onChange={(event) => setDraftNames((current) => ({ ...current, [player.id]: event.target.value }))}
              onBlur={(event) => {
                const name = event.target.value.trim();
                const duplicate = game.players.some((candidate) => candidate.id !== player.id && candidate.name.localeCompare(name, locale, { sensitivity: "base" }) === 0);
                if (!name || duplicate) setDraftNames((current) => ({ ...current, [player.id]: player.name }));
                else {
                  renamePlayer(player.id, name);
                  setDraftNames((current) => ({ ...current, [player.id]: name }));
                }
              }}
            />
            {canEdit && <button className="text-action danger-subtle" aria-label={messages.game.removePlayerLabel(player.name)} disabled={game.players.length <= 2} onClick={() => {
              if (window.confirm(messages.game.removePlayerConfirm(player.name))) removePlayer(player.id);
            }}>{messages.common.delete}</button>}
          </div>
        ))}
      </div>
      {canEdit && <form className="add-player-form" onSubmit={(event) => {
        event.preventDefault();
        const name = newName.trim();
        if (!name) return;
        if (game.players.some((player) => player.name.localeCompare(name, locale, { sensitivity: "base" }) === 0)) return;
        addPlayer(name);
        setNewName("");
      }}>
        <input aria-label={messages.game.newPlayer} placeholder={messages.game.newPlayer} value={newName} onChange={(event) => setNewName(event.target.value)} />
        <button className="secondary-button" type="submit">{messages.game.addPlayer}</button>
      </form>}
    </div>
  );
}

export default function GamePage() {
  const { gameId } = useParams();
  const navigate = useNavigate();
  const { locale, messages } = useI18n();
  const { state, addRound, updateRound, deleteRound, renameGame, setRankingOrder, renamePlayer, addPlayer, removePlayer, reorderPlayers, finishGame } = useAppStore();
  const game = state.games.find((item) => item.id === gameId);
  const [panel, setPanel] = useState<Panel>("ranking");
  const [editingFinished, setEditingFinished] = useState(false);
  const [toast, setToast] = useState("");
  const [helpOpen, setHelpOpen] = useState(false);
  const [navScrolled, setNavScrolled] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const cancelNameEdit = useRef(false);

  const onAddRound = useCallback((scores: Record<PlayerId, number>, source: "voice" | "manual" = "voice"): boolean => {
    if (!game || !canApplyRound(game, scores)) {
      setToast(messages.game.totalLimit);
      window.setTimeout(() => setToast(""), 2500);
      return false;
    }
    addRound(game.id, scores, source);
    return true;
  }, [addRound, game, messages]);

  const emptyGame: Game = { id: "", startedAt: "", status: "active", players: [], rounds: [] };
  const voice = useVoiceConversation({ game: game ?? emptyGame, locale, onAddRound });
  const ranking = useMemo(() => game ? rankingFor(game, game.rounds, locale) : [], [game, locale]);
  const draft = voice.draftScores;
  const draftEditorOpen = Boolean(draft && voice.draftEditorOpen);
  const [dockInputs, setDockInputs] = useState<Record<PlayerId, string>>({});
  const draftScoresAreValid = Boolean(draft) && (game ?? emptyGame).players.every((player) => parseRoundScore(dockInputs[player.id] ?? String(draft?.[player.id] ?? 0)) !== null);

  useEffect(() => {
    setDockInputs(draft ? Object.fromEntries(Object.entries(draft).map(([id, value]) => [id, String(value)])) : {});
  }, [draft]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [panel]);

  useEffect(() => {
    const updateScrollState = () => setNavScrolled(window.scrollY > 4);
    updateScrollState();
    window.addEventListener("scroll", updateScrollState, { passive: true });
    return () => window.removeEventListener("scroll", updateScrollState);
  }, []);

  useEffect(() => {
    if (game?.status === "finished") releaseMicrophoneCapture();
    else if (game?.status === "active") void ensureVoicePermissions();
  }, [game?.status]);

  if (!game) return <Navigate to="/" replace />;
  const canEdit = game.status === "active" || editingFinished;
  const gameDate = formatGameDate(game.startedAt, locale);
  const gameTitle = game.name?.trim() || gameDate;

  const startNameEditing = () => {
    cancelNameEdit.current = false;
    setNameDraft(game.name ?? "");
    setEditingName(true);
  };

  const saveName = () => {
    if (cancelNameEdit.current) {
      cancelNameEdit.current = false;
    } else {
      renameGame(game.id, nameDraft);
    }
    setEditingName(false);
  };

  const share = async () => {
    const text = shareText(game, locale);
    try {
      if (navigator.share) {
        await navigator.share({ title: messages.share.title, text });
        return;
      }
      await navigator.clipboard.writeText(text);
      setToast(messages.game.resultCopied);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      try {
        await navigator.clipboard.writeText(text);
        setToast(messages.game.resultCopied);
      } catch {
        setToast(messages.game.shareFailed);
      }
    }
    window.setTimeout(() => setToast(""), 2500);
  };


  return (
    <main className={`game-page ${game.status === "finished" ? "finished" : ""}`}>
      <header className="game-topbar">
        <button className="text-action" onClick={() => navigate("/")}>{messages.common.home}</button>
        <div className="game-title">
          <small>
            {game.status === "active" ? messages.game.active : messages.game.finalResult}
            {game.name && <span className="game-date"> · {gameDate}</span>}
          </small>
          {editingName ? (
            <input
              className="game-name-input"
              aria-label={messages.game.nameInputLabel}
              autoFocus
              value={nameDraft}
              onChange={(event) => setNameDraft(event.target.value)}
              onBlur={saveName}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  saveName();
                }
                if (event.key === "Escape") {
                  cancelNameEdit.current = true;
                  setEditingName(false);
                }
              }}
            />
          ) : (
            <button className="game-name-button" type="button" aria-label={messages.game.editNameLabel} onClick={startNameEditing}>
              <strong title={game.name ? game.name : undefined}>{gameTitle}</strong>
              <span aria-hidden="true">✏️</span>
            </button>
          )}
        </div>
        <div className="game-topbar-actions">
          <HelpButton onClick={() => setHelpOpen(true)} />
        </div>
      </header>
      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />

      <section className="scoreboard-shell">
        <div className={`game-nav-row ${navScrolled ? "scrolled" : ""}`}>
          <div className="nav-row-inner">
          <nav className="game-nav" aria-label={messages.game.navigation}>
            <button className={panel === "ranking" ? "active" : ""} onClick={() => setPanel("ranking")}><span>{messages.game.ranking}</span></button>
            <button className={panel === "history" ? "active" : ""} onClick={() => setPanel("history")}><span>{messages.game.rounds}</span></button>
            <button className={panel === "players" ? "active" : ""} onClick={() => setPanel("players")}><span>{messages.game.players}</span></button>
          </nav>
          {game.status === "active" && (
            <button
              className="finish-pill"
              onClick={() => {
            if (window.confirm(messages.game.finishConfirm)) { finishGame(game.id); setPanel("ranking"); }
              }}
            >
              <span className="pill-icon" aria-hidden="true">🏁</span>
              {messages.game.finish}
            </button>
          )}
          </div>
        </div>

        {panel === "ranking" && <div className="ranking-panel">
          <div className="ranking-toolbar">
            <strong className="ranking-toolbar-title">{messages.game.currentRanking}</strong>
            {game.status === "active" && (
              <RankingOrderSelect value={game.rankingOrder ?? "high-first"} onChange={(order) => setRankingOrder(game.id, order)} />
            )}
          </div>
          <div className="ranking-list" aria-label={messages.game.currentRanking}>
          {ranking.map(({ player, total, position }, index) => (
            <article className={`ranking-row ${index === 0 && game.rounds.length > 0 ? "leader" : ""}`} key={player.id}>
              <span className="rank-position">{index === 0 && game.rounds.length > 0 && <span className="leader-emoji" aria-hidden="true">🏆</span>}{ordinal(position, locale)}</span>
              <span className="rank-name"><strong>{player.name}</strong>{index === 0 && game.rounds.length > 0 && <small>{messages.game.leading}</small>}</span>
              <strong className="rank-score">{formatScore(total, locale)}</strong>
            </article>
          ))}
          </div>
        </div>}

        {panel === "history" && <HistoryPanel game={game} canEdit={canEdit} updateRound={(roundId, scores) => updateRound(game.id, roundId, scores)} deleteRound={(roundId) => deleteRound(game.id, roundId)} />}
        {panel === "players" && <PlayersPanel game={game} canEdit={canEdit} renamePlayer={(playerId, name) => renamePlayer(game.id, playerId, name)} addPlayer={(name) => addPlayer(game.id, name)} removePlayer={(playerId) => removePlayer(game.id, playerId)} reorderPlayers={(playerIds) => reorderPlayers(game.id, playerIds)} />}

        {game.status === "finished" && panel === "ranking" && <div className="result-actions">
          <button className="primary-button" onClick={() => void share()}>{messages.game.shareResult}</button>
          <button className="secondary-button" onClick={() => setEditingFinished((value) => !value)}>{editingFinished ? messages.game.stopEditing : messages.game.editResult}</button>
        </div>}
      </section>

      {game.status === "active" && <div className="voice-dock">
        <div className={`voice-dock-panel ${draftEditorOpen ? "has-draft" : ""}`}>
          {(voice.status.transcript) && (
            <blockquote className="dock-transcript" aria-live="polite">“{voice.status.transcript}”</blockquote>
          )}
          {draftEditorOpen && draft && (
            <div className="dock-edit" role="group" aria-label={messages.game.pendingDraft}>
              <div className="dock-edit-scores">
                {game.players.map((player) => (
                  <div key={player.id} className="dock-score-field">
                    <span>{player.name}</span>
                    <span className="dock-score-control">
                      <button
                        type="button"
                        className="dock-step"
                        aria-label={messages.game.decreaseScore(player.name)}
                        onClick={() => voice.nudgeDraftScore(player.id, -1)}
                      >◀</button>
                      <span className="dock-score-input">
                          <input
                          aria-label={`${player.name} score`}
                          inputMode="numeric"
                          pattern="-?[0-9]*"
                          maxLength={SCORE_INPUT_MAX_LENGTH}
                          aria-invalid={dockInputs[player.id] !== undefined && parseRoundScore(dockInputs[player.id]) === null}
                          value={dockInputs[player.id] ?? String(draft[player.id] ?? 0)}
                          onFocus={(event) => clearZeroOnFocus(event, (value) => setDockInputs((current) => ({ ...current, [player.id]: value })))}
                          onChange={(e) => {
                            const value = e.target.value;
                            if (/^-?\d*$/.test(value)) {
                              setDockInputs((current) => ({ ...current, [player.id]: value }));
                              if (value !== "" && value !== "-") voice.updateDraftScore(player.id, value);
                            }
                          }}
                          onBlur={() => {
                            const value = dockInputs[player.id] ?? "";
                            if (parseRoundScore(value) === null) {
                              setDockInputs((current) => ({ ...current, [player.id]: String(draft[player.id] ?? 0) }));
                            }
                          }}
                        />
                        <button
                          type="button"
                          className="dock-sign"
                          aria-label={messages.game.toggleScoreSign(player.name)}
                          onClick={() => {
                            const value = dockInputs[player.id] ?? String(draft[player.id] ?? 0);
                            const next = toggleScoreSign(value);
                            setDockInputs((current) => ({ ...current, [player.id]: next }));
                            if (next !== "-") voice.updateDraftScore(player.id, next);
                          }}
                        >±</button>
                      </span>
                      <button
                        type="button"
                        className="dock-step"
                        aria-label={messages.game.increaseScore(player.name)}
                        onClick={() => voice.nudgeDraftScore(player.id, 1)}
                      >▶</button>
                    </span>
                  </div>
                ))}
              </div>
              <div className="voice-dock-actions">
                <button className="dock-action ghost" onClick={voice.cancelDraft}>{messages.common.cancel}</button>
                <button className="dock-action confirm" disabled={!draftScoresAreValid} onClick={voice.confirmDraft}>{messages.common.confirm}</button>
              </div>
            </div>
          )}
          <div className="dock-bar">
            <div className="dock-status">
              <strong className={voice.status.phase === "error" ? "error" : ""}>{voice.status.message || phaseLabel(voice.status.phase, messages)}</strong>
              <small>
                {!voice.supported
                  ? messages.game.voiceUnavailable
                  : voice.status.phase === "idle" && !draft
                    ? messages.voice.idleExample
                    : ""}
              </small>
            </div>
            {!draftEditorOpen && <button className="dock-action manual" onClick={() => voice.openManualDraft()}>{messages.game.type}</button>}
            <button
              className={`main-mic ${voice.listening ? "listening" : ""}`}
              aria-pressed={voice.listening}
              aria-label={voice.listening ? messages.game.stopVoice : messages.game.startVoice}
              disabled={!voice.supported}
              onPointerDown={(event) => {
                if (event.button !== 0) return;
                event.preventDefault();
                voice.toggle();
              }}
              onKeyDown={(event) => {
                if (event.repeat || (event.key !== "Enter" && event.key !== " ")) return;
                event.preventDefault();
                voice.toggle();
              }}
            >
              <strong aria-hidden="true">🎤</strong>
              <span className="sr-only">{voice.listening ? messages.game.stopVoice : messages.game.startVoice}</span>
            </button>
          </div>
        </div>
      </div>}

      {toast && <div className="toast" role="status">{toast}</div>}
    </main>
  );
}
