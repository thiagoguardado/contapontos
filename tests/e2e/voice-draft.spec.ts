import { expect, test, type Page } from "@playwright/test";

// Injects a deterministic fake SpeechRecognition so the press-to-talk flow can be
// exercised end-to-end without a microphone. Each press consumes the transcript
// stored in window.__nextTranscript at start time.
const fakeRecognitionInit = `
  class FakeRecognition {
    constructor() {
      this.lang = "";
      this.continuous = false;
      this.interimResults = false;
      this.maxAlternatives = 1;
    }
    start() {
      const transcript = window.__nextTranscript ?? "";
      window.__nextTranscript = null;
      queueMicrotask(() => {
        this.onstart?.();
        this.onaudiostart?.();
        setTimeout(() => {
          if (!transcript) return;
          this.onresult?.({
            resultIndex: 0,
            results: [{ 0: { transcript }, length: 1, isFinal: true }],
            length: 1,
          });
        }, 120);
      });
    }
    stop() { queueMicrotask(() => this.onend?.()); }
    abort() { queueMicrotask(() => { this.onerror?.({ error: "aborted", message: "" }); this.onend?.(); }); }
  }
  window.SpeechRecognition = FakeRecognition;
`;

test.beforeEach(async ({ page }) => {
  await page.addInitScript(fakeRecognitionInit);
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole("button", { name: /new match/i }).click();
  await page.getByLabel("Player 1 name").fill("Alex");
  await page.getByLabel("Player 2 name").fill("Bia");
  await page.getByRole("button", { name: "Start match" }).click();
  await expect(page.getByRole("button", { name: "Ranking" })).toHaveClass(/active/);
});

async function dictate(page: Page, transcript: string) {
  await page.evaluate((text) => { (window as unknown as { __nextTranscript?: string }).__nextTranscript = text; }, transcript);
  await page.locator(".voice-dock .main-mic").click();
  // The fake consumes the transcript when the recognition starts; the turn must
  // also finish (mic no longer pressed) before the next interaction.
  await page.waitForFunction(() => (window as unknown as { __nextTranscript?: string }).__nextTranscript === null);
  await expect(page.locator(".voice-dock .main-mic")).toHaveAttribute("aria-pressed", "false");
}

test("registers players by voice in setup, incrementally", async ({ page }) => {
  await page.getByRole("button", { name: "Home" }).click();
  await page.getByRole("button", { name: /new match/i }).click();

  await dictate(page, "Mario, Thiago");
  await expect(page.getByLabel("Player 1 name")).toHaveValue("Mario");
  await expect(page.getByLabel("Player 2 name")).toHaveValue("Thiago");

  // Another tap adds more names without losing the first ones.
  await dictate(page, "Paula and Tomas");
  await expect(page.getByLabel("Player 3 name")).toHaveValue("Paula");
  await expect(page.getByLabel("Player 4 name")).toHaveValue("Tomas");

  // Repeating a name does not duplicate it.
  await dictate(page, "Mario");
  await expect(page.getByLabel("Player 5 name")).toHaveCount(0);
  await expect(page.getByLabel("Player 1 name")).toHaveValue("Mario");

  await page.getByRole("button", { name: "Start match" }).click();
  await expect(page.getByRole("button", { name: "Ranking" })).toHaveClass(/active/);
  await expect(page.getByText("Tomas")).toBeVisible();
});

test("starts voice capture on press before release", async ({ page }) => {
  await page.evaluate(() => { (window as unknown as { __nextTranscript?: string }).__nextTranscript = "Alex ten"; });
  const mic = page.locator(".voice-dock .main-mic");

  await mic.dispatchEvent("pointerdown", { button: 0, pointerType: "touch" });
  await expect(mic).toHaveAttribute("aria-pressed", "true");
  await expect(mic).toHaveClass(/listening/);

  await mic.dispatchEvent("pointerup", { button: 0, pointerType: "touch" });
  await expect(mic).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByLabel("Alex score")).toHaveValue("10");
});

test("dictates scores in parts, edits the draft, and confirms", async ({ page }) => {
  await dictate(page, "Alex ten");
  const draft = page.locator(".dock-edit");
  await expect(draft).toBeVisible();
  await expect(page.locator(".dock-status strong")).toContainText(/Bia was not mentioned/i);

  const alexInput = page.getByLabel("Alex score");
  const biaInput = page.getByLabel("Bia score");
  await expect(alexInput).toHaveValue("10");
  await expect(biaInput).toHaveValue("0");

  // Second tap adds another player's score without losing the first.
  await dictate(page, "Bia five");
  await expect(page.locator(".dock-status strong")).toContainText(/Add more scores/i);
  await expect(alexInput).toHaveValue("10");
  await expect(biaInput).toHaveValue("5");

  // Manual stepper adjustment on the pending draft.
  await page.getByRole("button", { name: "Increase Bia's score by one" }).click();
  await expect(biaInput).toHaveValue("6");

  await page.getByRole("button", { name: "Confirm", exact: true }).click();
  await expect(draft).toBeHidden();
  await expect(page.getByRole("button", { name: /ranking/i })).toBeVisible();
  await expect(page.getByText("10", { exact: true })).toBeVisible();
  await expect(page.getByText("6", { exact: true })).toBeVisible();
});

test("hides a pending draft without losing scores", async ({ page }) => {
  await dictate(page, "Alex ten and Bia three");
  await expect(page.getByLabel("Alex score")).toHaveValue("10");
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.locator(".dock-edit")).toBeHidden();
  await expect(page.getByText("No rounds yet")).toBeHidden();

  await page.getByRole("button", { name: "Rounds" }).click();
  await expect(page.getByText("No rounds yet")).toBeVisible();

  await page.getByRole("button", { name: "Type" }).click();
  await expect(page.getByLabel("Alex score")).toHaveValue("10");
  await expect(page.getByLabel("Bia score")).toHaveValue("3");

  await page.getByRole("button", { name: "Confirm", exact: true }).click();
  await expect(page.locator(".dock-edit")).toBeHidden();
  await page.getByRole("button", { name: "Type" }).click();
  await expect(page.getByLabel("Alex score")).toHaveValue("0");
  await expect(page.getByLabel("Bia score")).toHaveValue("0");
});

test("voice only dictates scores — other actions stay manual", async ({ page }) => {
  await dictate(page, "Alex ten and Bia three");
  await expect(page.getByLabel("Alex score")).toHaveValue("10");
  await page.getByRole("button", { name: "Confirm", exact: true }).click();
  await expect(page.getByText("10", { exact: true })).toBeVisible();

  // Spoken commands no longer trigger anything; no draft is created.
  await dictate(page, "finish game");
  await expect(page.locator(".dock-edit")).toBeHidden();
  await expect(page.getByText("Final result")).toBeHidden();

  // A fresh dictation starts a new draft at zero for unmentioned players.
  await dictate(page, "Bia four");
  await expect(page.getByLabel("Alex score")).toHaveValue("0");
  await expect(page.getByLabel("Bia score")).toHaveValue("4");
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.locator(".dock-edit")).toBeHidden();

  // Manual finish still locks the result.
  await Promise.all([
    page.waitForEvent("dialog").then((dialog) => dialog.accept()),
    page.getByRole("button", { name: "Finish" }).click(),
  ]);
  await expect(page.getByText("Final result")).toBeVisible();
});
