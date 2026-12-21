import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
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

function renderGame() {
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
}

describe("GamePage finish behavior", () => {
  beforeEach(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(makeState()));
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("returns to ranking and shows share button when finishing from another panel", async () => {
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

    const finishButton = screen.getByRole("button", { name: "Finish" });
    await userEvent.click(finishButton);
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancel" }));
    expect(roundsButton).toHaveAttribute("aria-pressed", "true");
    expect(finishButton).toHaveFocus();

    await userEvent.click(finishButton);
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Finish" }));

    // After finishing, Share result should be visible on the Ranking panel
    const share = await screen.findByRole("button", { name: /Share result/i });
    expect(share).toBeTruthy();
  });

  it("renames the match from the header and persists the custom name", async () => {
    const user = userEvent.setup();
    renderGame();

    await user.click(screen.getByRole("button", { name: "Edit match name" }));
    const nameInput = screen.getByRole("textbox", { name: "Match name" });
    await user.clear(nameInput);
    await user.type(nameInput, "Friday card night");
    await user.keyboard("{Enter}");

    expect(screen.getByText("Friday card night", { exact: true })).toBeVisible();
    await waitFor(() => {
      expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}").games[0].name).toBe("Friday card night");
    });
  });

  it("clears zero on focus and supports negative manual draft scores", async () => {
    const user = userEvent.setup();
    renderGame();

    await user.click(await screen.findByRole("button", { name: "Add round" }));
    const anaInput = screen.getByRole("textbox", { name: "Ana score" });
    expect(anaInput).toHaveValue("0");
    expect(anaInput.parentElement).toHaveClass("dock-score-input");
    expect(within(anaInput.parentElement as HTMLElement).getByRole("button", { name: "Toggle sign for Ana's score" })).toBeVisible();

    await user.click(within(screen.getByRole("group", { name: "Pending round scores" })).getByText("Ana", { exact: true }));
    expect(anaInput).toHaveValue("0");
    await user.click(anaInput);
    expect(anaInput).toHaveValue("");
    await user.click(screen.getByRole("button", { name: "Toggle sign for Ana's score" }));
    expect(anaInput).toHaveValue("-");
    await user.click(anaInput);
    await user.keyboard("8");
    expect(anaInput).toHaveValue("-8");

    await user.click(screen.getByRole("button", { name: "Confirm round" }));
    await user.click(screen.getByRole("button", { name: "Rounds" }));
    expect(await screen.findByText("-8", { exact: true })).toBeVisible();
  });

  it("clears zero while editing a round and accepts a negative value", async () => {
    const state = makeState();
    state.games[0].rounds[0].scores.p2 = 0;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    const user = userEvent.setup();
    renderGame();

    await user.click(await screen.findByRole("button", { name: "Rounds" }));
    await user.click(screen.getByRole("button", { name: "Edit round 1" }));
    const bobInput = screen.getByRole("textbox", { name: "Bob score" });
    await user.click(bobInput);
    expect(bobInput).toHaveValue("");
    await user.keyboard("-3");
    expect(bobInput).toHaveValue("-3");

    await user.click(screen.getByRole("button", { name: "Confirm round" }));
    expect(await screen.findByText("-3", { exact: true })).toBeVisible();
  });
});
