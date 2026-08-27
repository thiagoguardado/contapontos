import { expect, test } from "@playwright/test";

function expectCentered(box: { x: number; width: number } | null, viewportWidth: number) {
  expect(box).not.toBeNull();
  expect(Math.abs((box!.x + box!.width / 2) - viewportWidth / 2)).toBeLessThanOrEqual(1);
}

test("keeps the central header element aligned to the full viewport", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  const viewportWidth = page.viewportSize()!.width;
  await page.getByRole("button", { name: /new match/i }).click();
  expectCentered(await page.locator(".topbar > span").boundingBox(), viewportWidth);

  await page.getByLabel("Player 1 name").fill("Ana");
  await page.getByLabel("Player 2 name").fill("Bia");
  await page.getByRole("button", { name: /start match|iniciar partida/i }).click();
  expectCentered(await page.locator(".game-topbar .game-title").boundingBox(), viewportWidth);
});
