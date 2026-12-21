import { expect, test, type Page } from "@playwright/test";

test.use({ locale: "en-US" });

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

async function createMatch(page: Page, name?: string) {
  await page.getByRole("link", { name: "New match" }).click();
  await page.getByLabel("Player 1 name").fill("Ana");
  await page.getByLabel("Player 2 name").fill("Bia");
  if (name) await page.getByLabel("Match name (optional)").fill(name);
  await page.getByRole("button", { name: "Start match" }).click();
}

async function addRound(page: Page, ana: string, bia: string) {
  await page.getByRole("button", { name: "Add round" }).click();
  await page.getByLabel("Ana score").fill(ana);
  await page.getByLabel("Bia score").fill(bia);
  await page.getByRole("button", { name: "Confirm round" }).click();
}

async function finishMatch(page: Page) {
  const finish = page.getByRole("button", { name: "Finish", exact: true });
  await expect(finish).toBeInViewport();
  await finish.click();
  await page.getByRole("dialog", { name: "Finish" }).getByRole("button", { name: "Finish", exact: true }).click();
}

test("creates, scores, persists, and finishes a match", async ({ page }) => {
  await createMatch(page, "Friday card night");
  await expect(page.getByRole("heading", { name: "Friday card night" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Ranking" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Add round" }).click();
  await page.getByLabel("Ana score").fill("10");
  await page.getByLabel("Bia score").fill("7");
  await page.getByRole("button", { name: "Toggle sign for Bia's score" }).click();
  await expect(page.getByLabel("Bia score")).toHaveValue("-7");
  await page.getByRole("button", { name: "Confirm round" }).click();

  await expect(page.getByRole("status").filter({ hasText: "Round 1 saved" })).toBeVisible();
  await expect(page.locator(".rank-score")).toHaveText(["10", "-7"]);
  await page.reload();
  await expect(page.locator(".rank-score")).toHaveText(["10", "-7"]);

  await finishMatch(page);
  await expect(page.getByText("Final result")).toBeVisible();
  await expect(page.getByRole("button", { name: "Finish", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Share result" })).toBeVisible();
  await page.getByRole("link", { name: "Home" }).click();
  await expect(page.getByRole("link", { name: /Friday card night.*Ana won/ })).toBeVisible();
});

test("renames and resumes a match from Home", async ({ page }) => {
  await createMatch(page);
  await page.getByRole("button", { name: "Edit match name" }).click();
  const name = page.getByRole("textbox", { name: "Match name" });
  await name.fill("Friday card night");
  await name.press("Enter");
  await expect(page.getByRole("heading", { name: "Friday card night" })).toBeVisible();
  await page.getByRole("link", { name: "Home" }).click();
  const resume = page.getByRole("region", { name: "Resume match" });
  await expect(resume.getByText("Friday card night")).toBeVisible();
  await resume.getByRole("link", { name: /Friday card night/ }).click();
  await expect(page.getByRole("heading", { name: "Friday card night" })).toBeVisible();
});

test("edits and deletes rounds from history", async ({ page }) => {
  await createMatch(page);
  await addRound(page, "4", "6");
  await page.getByRole("button", { name: "Rounds" }).click();
  await page.getByRole("button", { name: "Edit round 1" }).click();
  await page.getByLabel("Ana score").fill("9");
  await page.getByRole("button", { name: "Confirm round" }).click();
  await expect(page.getByText("9", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Delete round 1" }).click();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("heading", { name: "Round 1" })).toBeVisible();
  await page.getByRole("button", { name: "Delete round 1" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("No rounds yet", { exact: true })).toBeVisible();
});

test("persists Portuguese and makes localized fields available", async ({ page }) => {
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByLabel("Language").selectOption("pt-BR");
  await page.getByRole("button", { name: "Fechar" }).click();
  await expect(page.getByRole("link", { name: "Nova partida" })).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Configurações" }).click();
  await expect(page.getByLabel("Idioma")).toHaveValue("pt-BR");
  await page.getByRole("button", { name: "Fechar" }).click();
  await page.getByRole("link", { name: "Nova partida" }).click();
  await expect(page.getByLabel("Nome do jogador 1")).toBeVisible();
});

test("changes ranking order and hides it after finishing", async ({ page }) => {
  await createMatch(page);
  await expect(page.getByLabel("Ranking order")).toHaveValue("high-first");
  await page.getByLabel("Ranking order").selectOption("low-first");
  await page.reload();
  await expect(page.getByLabel("Ranking order")).toHaveValue("low-first");
  await addRound(page, "4", "9");
  await expect(page.locator(".ranking-row").first()).toContainText("Ana");
  await expect(page.locator(".ranking-row").last()).toContainText("Bia");
  await finishMatch(page);
  await expect(page.getByLabel("Ranking order")).toHaveCount(0);
});

test("moves players in setup and in a match using accessible buttons", async ({ page, hasTouch }) => {
  await page.getByRole("link", { name: "New match" }).click();
  await page.getByLabel("Player 1 name").fill("Ana");
  await page.getByLabel("Player 2 name").fill("Bia");
  await page.getByRole("button", { name: "Reorder players" }).click();
  const moveBia = page.getByRole("button", { name: "Move up: Bia" });
  if (hasTouch) await moveBia.tap();
  else await moveBia.click();
  await expect(page.getByLabel("Player 1 name")).toHaveValue("Bia");
  await page.getByRole("button", { name: "Start match" }).click();
  await page.getByRole("button", { name: "Players", exact: true }).click();
  await expect(page.getByLabel("Bia name")).toBeVisible();
  await page.getByRole("button", { name: "Reorder players" }).click();
  await page.getByRole("button", { name: "Move up: Ana" }).click();
  await expect(page.locator(".manage-player-list input").first()).toHaveValue("Ana");
});

test("supports system, light, and persistent dark themes", async ({ page }) => {
  await page.getByRole("button", { name: "Settings" }).click();
  await expect(page.getByLabel("Theme")).toHaveValue("system");
  await page.getByLabel("Theme").selectOption("dark");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(21, 32, 27)");
  await page.reload();
  await page.getByRole("button", { name: "Settings" }).click();
  await expect(page.getByLabel("Theme")).toHaveValue("dark");
  await page.getByLabel("Theme").selectOption("light");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("keeps score controls touch-sized while allowing pinch zoom", async ({ page }) => {
  await expect(page.locator('meta[name="viewport"]')).not.toHaveAttribute("content", /maximum-scale|user-scalable/);
  await createMatch(page);
  await page.getByRole("button", { name: "Add round" }).click();
  const input = page.getByLabel("Ana score");
  await expect(input).toHaveAttribute("inputmode", "numeric");
  await expect(input).toHaveCSS("font-size", "16px");
  for (const control of [input, page.getByRole("button", { name: "Increase Ana's score by one" }), page.getByRole("button", { name: "Toggle sign for Ana's score" })]) {
    const size = await control.evaluate((element: HTMLElement) => ({ height: element.offsetHeight, width: element.offsetWidth }));
    expect(size.height).toBeGreaterThanOrEqual(44);
    expect(size.width).toBeGreaterThanOrEqual(44);
  }
});

test("keeps confirmation reachable with many players in a small viewport", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.evaluate(() => {
    const players = Array.from({ length: 15 }, (_, index) => ({ id: `p${index}`, name: `Player ${index + 1}` }));
    localStorage.setItem("score-tracker:state:v1", JSON.stringify({
      version: 1,
      games: [{ id: "long-match", startedAt: new Date().toISOString(), status: "active", players, rounds: [] }],
    }));
  });
  await page.reload();
  await page.getByRole("region", { name: "Resume match" }).getByRole("link").click();
  await expect(page.getByRole("button", { name: "Finish", exact: true })).toBeInViewport();
  const add = page.getByRole("button", { name: "Add round" });
  await expect(add).toBeInViewport();
  await add.click();
  const body = page.locator(".score-sheet .sheet-body");
  await expect.poll(() => body.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true);
  const lastScore = page.getByLabel("Player 15 score");
  await lastScore.fill("-999999");
  await expect(lastScore).toHaveValue("-999999");
  const confirm = page.getByRole("button", { name: "Confirm round" });
  await expect(confirm).toBeInViewport();
  await confirm.click();
  await expect(page.getByRole("status").filter({ hasText: "Round 1 saved" })).toBeVisible();
});

test("asks for microphone permission when dictation is used", async ({ page }) => {
  await page.addInitScript(() => {
    const win = window as Window & { micRequests?: number };
    win.micRequests = 0;
    Object.defineProperty(win, "SpeechRecognition", { configurable: true, value: class {} });
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: {
        getUserMedia: async () => {
          win.micRequests = (win.micRequests ?? 0) + 1;
          return { getTracks: () => [{ stop() {} }] };
        },
      },
    });
  });
  const requests = () => page.evaluate(() => (window as Window & { micRequests?: number }).micRequests);
  await page.reload();
  await createMatch(page);
  await expect.poll(requests).toBe(0);
  await page.getByRole("button", { name: "Dictate scores" }).click();
  await expect.poll(requests).toBe(1);
});

test("scrolls the full Home page and keeps saved matches usable", async ({ page }) => {
  await page.evaluate(() => {
    const games = Array.from({ length: 20 }, (_, index) => ({
      id: `history-${index}`,
      name: `Card night ${index}`,
      startedAt: new Date(2026, 8, 1 + index).toISOString(),
      status: "finished",
      players: [{ id: "ana", name: "Ana" }, { id: "bia", name: "Bia" }],
      rounds: [],
    }));
    localStorage.setItem("score-tracker:state:v1", JSON.stringify({ version: 1, games }));
  });
  await page.reload();
  const oldest = page.getByRole("link", { name: /Card night 0 / });
  await oldest.scrollIntoViewIfNeeded();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await expect(oldest).toBeInViewport();
  await page.getByRole("button", { name: "Match options: Card night 0" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete", exact: true }).click();
  await expect(oldest).toHaveCount(0);
});
