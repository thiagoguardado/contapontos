import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test("creates, scores, persists, and finishes a game", async ({ page }) => {
  await page.getByRole("button", { name: /new match/i }).click();
  await expect(page.getByRole("button", { name: "Home" })).toBeVisible();
  await expect(page.getByLabel("Language")).toHaveCount(0);
  await expect(page.getByLabel("Theme")).toHaveCount(0);
  const setupMic = page.locator(".voice-dock .main-mic");
  // Native SpeechRecognition has no model download phase — mic is ready immediately.
  await expect(setupMic).toBeVisible();
  await expect(setupMic).toHaveAccessibleName(/Tap and speak|Toque e fale/i);
  // Dock is fixed at viewport bottom so Start button is never hidden
  await expect(page.locator(".voice-dock").first()).toHaveCSS("position", "fixed");
  await page.getByLabel("Player 1 name").fill("Thiago");
  await page.getByLabel("Player 2 name").fill("Mario");
  // Start button must be reachable by scrolling past the sticky dock
  await expect(page.getByRole("button", { name: "Start match" })).toBeVisible();
  await page.getByRole("button", { name: "Start match" }).click();

  await expect(page.getByRole("button", { name: "Ranking" })).toHaveClass(/active/);
  await expect(page.getByText(/Tap and speak|Toque e fale/i)).toBeVisible();
  await expect(page.locator(".voice-dock")).toHaveCSS("position", "fixed");
  await expect(page.getByLabel("Language")).toHaveCount(0);
  await expect(page.getByLabel("Theme")).toHaveCount(0);
  await page.getByRole("button", { name: "Type" }).click();
  await page.getByLabel("Thiago score").fill("10");
  await expect(page.getByLabel("Mario score")).toHaveAttribute("inputmode", "numeric");
  await page.getByLabel("Mario score").fill("7");
  await page.getByRole("button", { name: "Toggle sign for Mario's score" }).click();
  await expect(page.getByLabel("Mario score")).toHaveValue("-7"); // wait for re-render to settle
  await page.getByRole("button", { name: "Confirm", exact: true }).click({ force: true });

  await expect(page.getByText("10", { exact: true })).toBeVisible();
  await expect(page.getByText("-7", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText("10", { exact: true })).toBeVisible();
  await expect(page.getByText("-7", { exact: true })).toBeVisible();

  await Promise.all([
    page.waitForEvent("dialog").then((dialog) => dialog.accept()),
    page.getByRole("button", { name: "Finish" }).click(),
  ]);
  await expect(page.getByText("Final result")).toBeVisible();
  await expect(page.getByRole("button", { name: /share result/i })).toBeVisible();
});

test("edits and deletes rounds from history", async ({ page }) => {
  await page.getByRole("button", { name: /new match/i }).click();
  await page.getByLabel("Player 1 name").fill("Ana");
  await page.getByLabel("Player 2 name").fill("Bia");
  await page.getByRole("button", { name: "Start match" }).click();
  await page.getByRole("button", { name: "Type" }).click();
  await page.getByLabel("Ana score").fill("4");
  await page.getByLabel("Bia score").fill("6");
  await page.getByRole("button", { name: "Confirm", exact: true }).click({ force: true });

  await page.getByRole("button", { name: "Rounds" }).click();
  await page.getByRole("button", { name: "Edit round 1" }).click();
  await page.getByLabel("Ana", { exact: true }).fill("9", { force: true });
  await page.getByRole("button", { name: "Confirm round" }).click({ force: true });
  await expect(page.getByText("9", { exact: true })).toBeVisible();

  await Promise.all([
    page.waitForEvent("dialog").then((dialog) => dialog.accept()),
    page.getByRole("button", { name: "Delete round 1" }).click(),
  ]);
  await expect(page.getByText("No rounds yet")).toBeVisible();
});

test("persists a manual Portuguese language choice", async ({ page }) => {
  await page.getByLabel("Language").selectOption("pt-BR");
  await expect(page.getByRole("button", { name: /nova partida/i })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Idioma")).toHaveValue("pt-BR");
  await expect(page.getByRole("button", { name: /nova partida/i })).toBeVisible();
});

test("supports system, light, and persistent dark themes", async ({ page }) => {
  await expect(page.getByLabel("Theme")).toHaveValue("system");

  await page.getByLabel("Theme").selectOption("dark");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(0, 0, 0)");
  await expect(page.getByLabel("Theme").locator("option").first()).toHaveCSS("color", "rgb(0, 0, 0)");
  await expect(page.getByLabel("Theme").locator("option").first()).toHaveCSS("background-color", "rgb(255, 255, 255)");

  await page.reload();
  await expect(page.getByLabel("Theme")).toHaveValue("dark");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  await page.getByLabel("Theme").selectOption("light");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(255, 255, 255)");
});

test("keeps settings on Home and returns there from game flows", async ({ page }) => {
  await expect(page.getByLabel("Language")).toBeVisible();
  await expect(page.getByLabel("Theme")).toBeVisible();
  await page.getByRole("button", { name: /new match/i }).click();
  await page.getByRole("button", { name: "Home" }).click();
  await expect(page.getByLabel("Language")).toBeVisible();
  await expect(page.getByLabel("Theme")).toBeVisible();
});

test("keeps manual score editing from triggering mobile zoom", async ({ page }) => {
  await expect(page.locator('meta[name="viewport"]')).toHaveAttribute(
    "content",
    /maximum-scale=1\.0.*user-scalable=no/,
  );
  await expect(page.locator("html")).toHaveCSS("touch-action", "manipulation");

  await page.getByRole("button", { name: /new match/i }).click();
  await page.getByLabel("Player 1 name").fill("Ana");
  await page.getByLabel("Player 2 name").fill("Bia");
  await page.getByRole("button", { name: "Start match" }).click();
  await page.getByRole("button", { name: "Type" }).click();
  await expect(page.getByLabel("Ana score")).toHaveCSS("font-size", "16px");
});

test("requests microphone permission before opening an active saved game", async ({ page }) => {
  await page.evaluate(() => {
    localStorage.setItem("score-tracker:state:v1", JSON.stringify({
      version: 1,
      games: [{
        id: "saved-game",
        startedAt: "2026-08-27T12:00:00.000Z",
        status: "active",
        players: [{ id: "ana", name: "Ana" }, { id: "bia", name: "Bia" }],
        rounds: [],
      }],
    }));
  });
  await page.reload();
  await page.evaluate(() => {
    const win = window as Window & { __micPermissionRequests?: number };
    win.__micPermissionRequests = 0;
    Object.defineProperty(win, "SpeechRecognition", { configurable: true, value: class {} });
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: {
        getUserMedia: async () => {
          win.__micPermissionRequests = (win.__micPermissionRequests ?? 0) + 1;
          return { getTracks: () => [{ stop() {} }] };
        },
      },
    });
  });

  await page.locator(".game-card-main").click();
  await expect(page.getByRole("button", { name: "Ranking" })).toBeVisible();
  await expect.poll(() => page.evaluate(() => (window as Window & { __micPermissionRequests?: number }).__micPermissionRequests)).toBe(1);
});
