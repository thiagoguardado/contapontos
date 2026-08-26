import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AppProvider } from "../store";
import { I18nProvider } from "../i18n";
import GamePage from "./GamePage";
import { STORAGE_KEY } from "../storage";

function makeState() {
  const now = new Date().toISOString();
  return {
    version: 1,
    games: [
      {
        id: "game",
        startedAt: now,
        status: "active",
        players: [
          { id: "p1", name: "Ana" },
          { id: "p2", name: "Bob" },
        ],
        rounds: [
          { id: "r1", createdAt: now, source: "manual", scores: { p1: 10, p2: 7 } },
        ],
      },
    ],
  };
}

describe("GamePage finish behavior", () => {
  beforeEach(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(makeState()));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns to ranking and shows share button when finishing from another panel", async () => {
    vi.spyOn(window, "confirm").mockImplementation(() => true);

    render(
      <I18nProvider>
        <AppProvider>
          <MemoryRouter initialEntries={["/games/game"]}>
            <Routes>
              <Route path="/games/:gameId" element={<GamePage />} />
            </Routes>
          </MemoryRouter>
        </AppProvider>
      </I18nProvider>
    );

    // switch to History (Rounds) panel
    const roundsButton = await screen.findByRole("button", { name: /Rounds/i });
    await userEvent.click(roundsButton);

    // finish the game
    const finishButton = await screen.findByRole("button", { name: /Finish/i });
    await userEvent.click(finishButton);

    // After finishing, Share result should be visible on the Ranking panel
    const share = await screen.findByRole("button", { name: /Share result/i });
    expect(share).toBeTruthy();
  });
});
