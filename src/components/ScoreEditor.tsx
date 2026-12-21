import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { canApplyRound, isRoundScore, parseRoundScore, SCORE_INPUT_MAX_LENGTH } from "../domain/scores";
import { useI18n } from "../i18n";
import type { Game, Player, PlayerId } from "../types";
import { Icon } from "./Icon";
import { Sheet } from "./Sheet";

function readScore(value: string): number | null {
  return value === "" ? 0 : parseRoundScore(value);
}

function scoreText(value: number | undefined) {
  return String(value ?? 0);
}

export function PlayerAvatar({ name, index }: { name: string; index: number }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => Array.from(part)[0]).join("").toLocaleUpperCase();
  return <span className={`avatar avatar-${index % 5}`} aria-hidden="true">{initials}</span>;
}

export function ScoreEditor({ game, scores, roundId, title, locked, voice, onChange, onClose, onDiscard, onSave }: {
  game: Game;
  scores: Record<PlayerId, number>;
  roundId?: string;
  title: string;
  locked?: boolean;
  voice?: ReactNode;
  onChange?: (playerId: PlayerId, raw: string) => void;
  onClose: () => void;
  onDiscard?: () => void;
  onSave: (scores: Record<PlayerId, number>) => void;
}) {
  const { messages } = useI18n();
  const [inputs, setInputs] = useState(() => Object.fromEntries(game.players.map((player) => [player.id, scoreText(scores[player.id])])));
  const previousScores = useRef(scores);
  const fields = useRef<Record<PlayerId, HTMLInputElement | null>>({});
  const values = game.players.map(({ id }) => [id, readScore(inputs[id] ?? scoreText(scores[id]))] as const);
  const scoresAreValid = values.every(([, value]) => value !== null);
  const parsedScores = Object.fromEntries(values.map(([id, value]) => [id, value ?? 0]));
  const totalIsValid = scoresAreValid && canApplyRound(game, parsedScores, roundId);
  const formId = `score-form-${roundId ?? "new"}`;

  useLayoutEffect(() => {
    const previous = previousScores.current;
    previousScores.current = scores;
    const changed = game.players.filter(({ id }) => (scores[id] ?? 0) !== (previous[id] ?? 0));
    if (!changed.length) return;
    setInputs((current) => {
      const next = { ...current };
      for (const { id } of changed) {
        if (readScore(current[id] ?? "0") !== scores[id]) next[id] = scoreText(scores[id]);
      }
      return next;
    });
  }, [game.players, scores]);

  const change = (id: PlayerId, value: string) => {
    if (!/^-?\d*$/.test(value) || value.length > SCORE_INPUT_MAX_LENGTH) return;
    setInputs((current) => ({ ...current, [id]: value }));
    const parsed = readScore(value);
    if (parsed !== null && parsed !== (scores[id] ?? 0)) onChange?.(id, String(parsed));
  };

  const renderControls = (player: Player, index: number) => {
    const value = inputs[player.id] ?? scoreText(scores[player.id]);
    const score = readScore(value) ?? scores[player.id] ?? 0;
    const nudge = (delta: number) => change(player.id, String(score + delta));
    const flipSign = () => change(player.id, value.startsWith("-") ? value.slice(1) || "0" : !score ? "-" : `-${value}`);
    return (
      <div className="dock-score-field" key={player.id}>
        <div className="score-player"><PlayerAvatar name={player.name} index={index} /><strong>{player.name}</strong></div>
        <div className="dock-score-control">
          <button type="button" className="dock-step" aria-label={messages.game.decreaseScore(player.name)} disabled={!isRoundScore(score - 1)} onClick={() => nudge(-1)}><Icon name="minus" /></button>
          <div className="dock-score-input">
            <input
              ref={(element) => { fields.current[player.id] = element; }}
              aria-label={messages.game.scoreLabel(player.name)}
              inputMode="numeric"
              pattern="-?[0-9]*"
              maxLength={SCORE_INPUT_MAX_LENGTH}
              autoComplete="off"
              enterKeyHint={index < game.players.length - 1 ? "next" : "done"}
              aria-invalid={readScore(value) === null}
              value={value}
              onFocus={() => { if (value === "0") change(player.id, ""); }}
              onBlur={() => { if (value === "") change(player.id, "0"); }}
              onChange={(event) => change(player.id, event.target.value.trim())}
              onKeyDown={(event) => {
                if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
                event.preventDefault();
                const nextPlayer = game.players[index + 1];
                if (nextPlayer) fields.current[nextPlayer.id]?.focus();
                else event.currentTarget.blur();
              }}
            />
            <button type="button" className="dock-sign" aria-label={messages.game.toggleScoreSign(player.name)} onClick={flipSign}>±</button>
          </div>
          <button type="button" className="dock-step" aria-label={messages.game.increaseScore(player.name)} disabled={!isRoundScore(score + 1)} onClick={() => nudge(1)}><Icon name="plus" /></button>
        </div>
      </div>
    );
  };

  return (
    <Sheet className="score-sheet" title={title} subtitle={messages.game.draftHint} onClose={onClose} footer={
      <div className="score-footer">
        {!scoresAreValid && <p className="form-error" role="alert">{messages.game.roundLimit}</p>}
        {scoresAreValid && !totalIsValid && <p className="form-error" role="alert">{messages.game.totalLimit}</p>}
        <div className="paired-actions">
          {onDiscard ? <button className="secondary-button danger-text" onClick={onDiscard}>{messages.game.discardDraft}</button>
            : <button className="secondary-button" onClick={onClose}>{messages.common.cancel}</button>}
          <button className="primary-button" type="submit" form={formId} disabled={locked || !totalIsValid}><Icon name="check" />{messages.game.confirmRound}</button>
        </div>
      </div>
    }>
      {voice}
      <form id={formId} noValidate onSubmit={(event) => {
        event.preventDefault();
        if (!locked && totalIsValid) onSave(parsedScores);
      }}>
        <div className="dock-edit" role="group" aria-label={messages.game.pendingDraft}>
          <div className="dock-edit-scores">{game.players.map(renderControls)}</div>
        </div>
      </form>
    </Sheet>
  );
}
