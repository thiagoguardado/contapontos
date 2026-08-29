import type { Locale } from "../i18n";
import { getMessages } from "../i18n";
import { isRoundScore } from "./scores";
import type { Player, PlayerId } from "../types";
import { normalizeSpeech, parseLocalizedNumber, parseLocalizedNumberCandidates, type LocalizedNumberCandidate } from "./numbers";

export type GameVoiceCommand =
  | { type: "draft-round"; scores: Record<PlayerId, number>; omitted: Player[] }
  | { type: "unknown"; transcript: string; hint?: string };

const RESERVED_NAME_TOKENS: Record<Locale, Set<string>> = {
  en: new Set([
    "and", "at", "change", "correct", "earned", "earn", "get", "got", "give", "gave", "has", "have", "is", "minus", "negative", "on", "point", "points", "received", "score", "scored", "scores", "set", "to", "with", "won", "win",
  ]),
  "pt-BR": new Set([
    "com", "conseguiu", "conseguir", "corrigir", "e", "eh", "fica", "ficou", "foi", "ganha", "ganhei", "ganhar", "ganhou", "marcar", "marcou", "menos", "negativo", "para", "ponto", "pontos", "recebeu", "receber", "somar", "somou",
  ]),
};

const FORWARD_CUE_TOKENS: Record<Locale, Set<string>> = {
  en: new Set(["for", "to"]),
  "pt-BR": new Set(["para", "pro", "pra"]),
};

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function editDistance(left: string, right: string): number {
  const previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let leftIndex = 1; leftIndex <= left.length; leftIndex += 1) {
    const current = [leftIndex];
    for (let rightIndex = 1; rightIndex <= right.length; rightIndex += 1) {
      current[rightIndex] = Math.min(
        current[rightIndex - 1] + 1,
        previous[rightIndex] + 1,
        previous[rightIndex - 1] + (left[leftIndex - 1] === right[rightIndex - 1] ? 0 : 1),
      );
    }
    previous.splice(0, previous.length, ...current);
  }
  return previous[right.length];
}

function scoreFollows(tokens: string[], nameIndex: number, locale: Locale): boolean {
  for (let length = 1; length <= 6 && nameIndex + length < tokens.length; length += 1) {
    if (parseLocalizedNumber(tokens.slice(nameIndex + 1, nameIndex + length + 1).join(" "), locale) !== null) return true;
  }
  return false;
}

/**
 * Speech often returns a plausible spelling for a proper name. Correct only
 * a single word that is immediately associated with a score and has one clear
 * close match among the players. Ambiguous words are deliberately untouched.
 */
function canonicalizePlayerNames(transcript: string, players: Player[], locale: Locale): string {
  const tokens = normalizeSpeech(transcript).split(" ").filter(Boolean);
  const names = players
    .map((player) => ({ player, normalized: normalizeSpeech(player.name) }))
    .filter(({ normalized }) => normalized.length >= 3 && !normalized.includes(" "));

  return tokens.map((token, index) => {
    if (names.some(({ normalized }) => normalized === token)) return token;
    if (token.length < 3 || RESERVED_NAME_TOKENS[locale].has(token) || parseLocalizedNumber(token, locale) !== null) return token;
    if (!scoreFollows(tokens, index, locale)) return token;

    const ranked = names
      .map(({ normalized }) => {
        const distance = editDistance(token, normalized);
        return { normalized, distance, similarity: 1 - distance / Math.max(token.length, normalized.length) };
      })
      .sort((left, right) => left.distance - right.distance || right.similarity - left.similarity);
    const best = ranked[0];
    if (!best) return token;
    const distanceLimit = Math.max(token.length, best.normalized.length) <= 4 ? 1 : 2;
    if (best.distance > distanceLimit || best.similarity < 0.67) return token;
    const second = ranked[1];
    if (second && (second.distance === best.distance || second.similarity >= best.similarity - 0.12)) return token;
    return best.normalized;
  }).join(" ");
}

function hasForwardCue(text: string, locale: Locale): boolean {
  return normalizeSpeech(text)
    .split(" ")
    .some((token) => FORWARD_CUE_TOKENS[locale].has(token));
}

type PlayerOccurrence = { player: Player; name: string; start: number; end: number };

type ScoreAssignment = { candidate: LocalizedNumberCandidate; index: number };

function assignScores(
  normalized: string,
  occurrences: PlayerOccurrence[],
  candidates: LocalizedNumberCandidate[],
  locale: Locale,
): Map<PlayerId, ScoreAssignment> {
  const assignments = new Map<PlayerId, ScoreAssignment>();
  const usedCandidates = new Set<number>();

  for (let index = 0; index < occurrences.length; index += 1) {
    const current = occurrences[index];
    const previousEnd = occurrences[index - 1]?.end ?? 0;
    const nextStart = occurrences[index + 1]?.start;
    const before = candidates
      .map((candidate, candidateIndex) => ({ candidate, candidateIndex }))
      .filter(({ candidate, candidateIndex }) => candidate.end <= current.start && candidate.start >= previousEnd && !usedCandidates.has(candidateIndex));
    const after = candidates
      .map((candidate, candidateIndex) => ({ candidate, candidateIndex }))
      .filter(({ candidate, candidateIndex }) => candidate.start >= current.end && (nextStart === undefined || candidate.end <= nextStart) && !usedCandidates.has(candidateIndex));

    const explicitBefore = before
      .filter(({ candidate }) => hasForwardCue(normalized.slice(candidate.end, current.start), locale))
      .at(-1);
    const afterCandidate = after.find(({ candidate }) => nextStart === undefined || !hasForwardCue(normalized.slice(candidate.end, nextStart), locale));
    const selected = explicitBefore ?? afterCandidate ?? before.at(-1);

    if (selected) {
      assignments.set(current.player.id, { candidate: selected.candidate, index: selected.candidateIndex });
      usedCandidates.add(selected.candidateIndex);
    }
  }

  return assignments;
}

function roundFrom(transcript: string, players: Player[], locale: Locale): GameVoiceCommand | null {
  const normalized = canonicalizePlayerNames(transcript, players, locale);
  const messages = getMessages(locale);
  const occurrences = players
    .map((player) => {
      const name = normalizeSpeech(player.name);
      const matches = [...normalized.matchAll(new RegExp(`\\b${escapeRegExp(name)}\\b`, "g"))];
      return { player, name, matches };
    })
    .filter(({ matches }) => matches.length > 0);

  if (occurrences.some(({ matches }) => matches.length > 1)) {
    return { type: "unknown", transcript, hint: messages.voice.duplicatePlayer };
  }

  const ordered = occurrences
    .map(({ player, name, matches }) => ({ player, name, start: matches[0].index ?? 0, end: (matches[0].index ?? 0) + name.length }))
    .sort((a, b) => a.start - b.start);

  if (ordered.length === 0) return null;

  const assignments = assignScores(normalized, ordered, parseLocalizedNumberCandidates(normalized, locale), locale);
  const scores: Record<PlayerId, number> = Object.fromEntries(players.map((player) => [player.id, 0]));
  for (const current of ordered) {
    const assignment = assignments.get(current.player.id);
    if (!assignment) {
      return { type: "unknown", transcript, hint: messages.voice.missingScore(current.player.name) };
    }
    if (!isRoundScore(assignment.candidate.value)) {
      return { type: "unknown", transcript, hint: messages.voice.roundLimit };
    }
    scores[current.player.id] = assignment.candidate.value;
  }

  const mentioned = new Set(ordered.map(({ player }) => player.id));
  return { type: "draft-round", scores, omitted: players.filter((player) => !mentioned.has(player.id)) };
}

/**
 * Voice dictation is names + scores only. Every other action (confirm,
 * cancel, ranking, undo, finish) is manual — buttons and editable fields.
 */
export function parseGameVoiceCommand(
  transcript: string,
  players: Player[],
  locale: Locale = "en",
): GameVoiceCommand {
  return roundFrom(transcript, players, locale) ?? { type: "unknown", transcript };
}

export function parsePlayerNames(transcript: string, locale: Locale = "en"): string[] {
  const cleaned = locale === "pt-BR"
    ? transcript.replace(/^(os )?jogadores (sao|serao|são|serão)?\s*/i, "").replace(/\.$/, "").trim()
    : transcript.replace(/^(the )?players (are|will be)?\s*/i, "").replace(/\.$/, "").trim();
  if (!cleaned) return [];

  const conjunction = locale === "pt-BR" ? "e" : "and";
  const ignored = locale === "pt-BR" ? ["e", "jogador", "jogadores"] : ["and", "player", "players"];
  const commaParts = cleaned.split(/[,;]+/).map((part) => part.trim()).filter(Boolean);
  const conjunctionPattern = new RegExp(`\\s+${conjunction}\\s+`, "i");
  const expanded = commaParts.length > 1
    ? commaParts.flatMap((part) => part.split(conjunctionPattern))
    : cleaned.split(/\s+/).filter((part) => normalizeSpeech(part) !== conjunction);
  return expanded
    .map((name) => name.replace(new RegExp(`^${conjunction}\\s+`, "i"), "").trim())
    .filter((name) => name && !ignored.includes(normalizeSpeech(name)));
}
