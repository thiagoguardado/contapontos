import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readThemePreference, resolveTheme, THEME_STORAGE_KEY } from "./theme";
import { getThemeSeason } from "./themes/seasonal";

describe("theme selection", () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => vi.unstubAllGlobals());

  it("distinguishes the implicit default from an explicit system preference", () => {
    expect(readThemePreference()).toBeNull();
    window.localStorage.setItem(THEME_STORAGE_KEY, "system");
    expect(readThemePreference()).toBe("system");
  });

  it("gives a saved manual choice priority", () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, "dark");
    expect(readThemePreference()).toBe("dark");
    window.localStorage.setItem(THEME_STORAGE_KEY, "christmas");
    expect(readThemePreference()).toBe("christmas");
  });

  it("resolves the current system color scheme", () => {
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: true })));
    expect(resolveTheme("system")).toBe("dark");
    expect(resolveTheme("light")).toBe("light");
    expect(resolveTheme("christmas")).toBe("christmas");
  });
});

describe("Christmas season", () => {
  it("includes December 1 and January 6 in the same local-date window", () => {
    const december = getThemeSeason(new Date(2026, 11, 1));
    expect(december?.theme).toBe("christmas");
    expect(december?.endsOn).toEqual(new Date(2027, 0, 6));
    expect(getThemeSeason(new Date(2027, 0, 6, 23, 59))).toEqual(december);
    expect(getThemeSeason(new Date(2026, 10, 30, 23, 59))).toBeNull();
    expect(getThemeSeason(new Date(2027, 0, 7))).toBeNull();
  });

  it("assigns a different trial ID to the next annual window", () => {
    expect(getThemeSeason(new Date(2027, 11, 1))?.id).not.toBe(getThemeSeason(new Date(2026, 11, 1))?.id);
  });
});
