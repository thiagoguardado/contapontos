import { expect, test } from "@playwright/test";

function expectCentered(box: { x: number; width: number } | null, viewportWidth: number) {
  expect(box).not.toBeNull();
  expect(Math.abs((box!.x + box!.width / 2) - viewportWidth / 2)).toBeLessThanOrEqual(1);
}

test("keeps the headers, match details, and ranking aligned across widths", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  await expect(page.locator(".home-hero").getByRole("heading", { level: 1, name: "ContaPontos", exact: true })).toBeVisible();
  const mark = page.locator(".home-header img");
  await expect(mark).toHaveAttribute("src", /\/app-mark\.png$/);
  await expect(mark).toHaveJSProperty("naturalWidth", 96);

  const originalViewport = page.viewportSize()!;
  const viewportWidth = originalViewport.width;
  for (const width of [280, 320, 359, 360, 375, 430, 513, 620, 1280]) {
    await page.setViewportSize({ width, height: 667 });
    const [copy, dice, action] = await Promise.all([
      page.locator(".hero-copy").boundingBox(),
      page.locator(".hero-dice").boundingBox(),
      page.locator(".new-game-card").boundingBox(),
    ]);
    expect(copy!.x + copy!.width).toBeLessThan(dice!.x);
    const title = await page.locator("#hero-title").evaluate((heading) => {
      const text = document.createRange();
      text.selectNodeContents(heading);
      return { lines: text.getClientRects().length, right: text.getBoundingClientRect().right };
    });
    expect(title.lines, `ContaPontos at ${width}px`).toBe(1);
    expect(title.right, `ContaPontos at ${width}px`).toBeLessThanOrEqual(copy!.x + copy!.width + 1);
    const actionGap = action!.y - Math.max(copy!.y + copy!.height, dice!.y + dice!.height);
    expect(actionGap).toBeGreaterThanOrEqual(16);
    expect(actionGap).toBeLessThanOrEqual(24);
  }
  await page.setViewportSize(originalViewport);
  await page.getByRole("link", { name: /new match/i }).click();
  expectCentered(await page.locator(".topbar > span").boundingBox(), viewportWidth);

  await page.getByLabel("Player 1 name").fill("Ana");
  await page.getByLabel("Player 2 name").fill("Bia");
  await page.getByRole("button", { name: /start match|iniciar partida/i }).click();
  expectCentered(await page.locator(".game-topbar > span").boundingBox(), viewportWidth);

  const toolbar = await page.locator(".ranking-toolbar").boundingBox();
  const rankingList = await page.locator(".ranking-list").boundingBox();
  expect(toolbar).not.toBeNull();
  expect(rankingList).not.toBeNull();
  expect(Math.abs(toolbar!.x - rankingList!.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(toolbar!.width - rankingList!.width)).toBeLessThanOrEqual(1);

  for (const width of [320, 513]) {
    await page.setViewportSize({ width, height: 800 });
    const [date, rounds, finish] = await Promise.all([
      page.locator(".match-date").boundingBox(),
      page.locator(".match-rounds").boundingBox(),
      page.getByRole("button", { name: "Finish", exact: true }).boundingBox(),
    ]);

    expect(rounds!.y).toBeGreaterThan(date!.y + date!.height);
    expect(Math.abs(rounds!.x - date!.x)).toBeLessThanOrEqual(1);
    expect(Math.abs((rounds!.y + rounds!.height / 2) - (finish!.y + finish!.height / 2))).toBeLessThanOrEqual(1);
  }
});
