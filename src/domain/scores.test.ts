import { describe, expect, it } from "vitest";
import type { Game } from "../types";
import { canApplyRound, formatScore, isRoundScore, MAX_ROUND_SCORE, MAX_TOTAL_SCORE, parseRoundScore } from "./scores";

const game: Game = {
  id: "game",
  startedAt: "2026-08-09T12:00:00.000Z",
  status: "active",
  players: [{ id: "a", name: "Ana" }, { id: "b", name: "Bia" }],
  rounds: [{ id: "r1", createdAt: "2026-08-09T12:01:00.000Z", source: "manual", scores: { a: 999_999, b: 0 } }],
};

describe("score limits", () => {
  it("accepts round scores up to 999,999 in either direction", () => {
    expect(isRoundScore(MAX_ROUND_SCORE)).toBe(true);
    expect(isRoundScore(-MAX_ROUND_SCORE)).toBe(true);
    expect(parseRoundScore("999999")).toBe(MAX_ROUND_SCORE);
    expect(parseRoundScore("-1000000")).toBeNull();
  });

  it("rejects a round that would exceed the total limit", () => {
    const nearLimitGame = {
      ...game,
      rounds: Array.from({ length: 1_000 }, (_, index) => ({
        id: `r${index}`,
        createdAt: game.startedAt,
        source: "manual" as const,
        scores: { a: MAX_ROUND_SCORE, b: 0 },
      })),
    };
    expect(canApplyRound(nearLimitGame, { a: 999, b: 0 })).toBe(true);
    expect(canApplyRound(nearLimitGame, { a: 1_000, b: 0 })).toBe(false);
    expect(canApplyRound(nearLimitGame, { a: 0, b: 0 })).toBe(true);
  });

  it("formats large scores for the selected locale", () => {
    expect(formatScore(MAX_TOTAL_SCORE, "pt-BR")).toBe("999.999.999");
    expect(formatScore(MAX_TOTAL_SCORE, "en")).toBe("999,999,999");
  });
});
