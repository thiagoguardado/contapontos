import type { Locale } from "../i18n";
import type { Game, PlayerId, Round } from "../types";

export const MAX_ROUND_SCORE = 999_999;
export const MAX_TOTAL_SCORE = 999_999_999;
export const SCORE_INPUT_MAX_LENGTH = String(MAX_ROUND_SCORE).length + 1;

export function isRoundScore(value: number): boolean {
  return Number.isSafeInteger(value) && Math.abs(value) <= MAX_ROUND_SCORE;
}

export function parseRoundScore(value: string): number | null {
  if (!/^-?\d+$/.test(value)) return null;
  const score = Number(value);
  return isRoundScore(score) ? score : null;
}

export function totalsWithinLimit(game: Game, rounds: Round[] = game.rounds): boolean {
  const totals = Object.fromEntries(game.players.map((player) => [player.id, 0]));
  for (const round of rounds) {
    for (const player of game.players) totals[player.id] += round.scores[player.id] ?? 0;
  }
  return game.players.every((player) => Number.isSafeInteger(totals[player.id]) && Math.abs(totals[player.id]) <= MAX_TOTAL_SCORE);
}

export function canApplyRound(game: Game, scores: Record<PlayerId, number>, replacingRoundId?: string): boolean {
  if (!game.players.every((player) => isRoundScore(scores[player.id] ?? 0))) return false;
  const rounds = game.rounds.filter((round) => round.id !== replacingRoundId);
  return totalsWithinLimit(game, [...rounds, { id: "pending", createdAt: "", source: "manual", scores }]);
}

export function formatScore(value: number, locale: Locale): string {
  return new Intl.NumberFormat(locale).format(value);
}
