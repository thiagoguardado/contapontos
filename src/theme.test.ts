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
  it("runs only in December and preserves existing December trials", () => {
    const december = getThemeSeason(new Date(2026, 11, 1));
    expect(december?.theme).toBe("christmas");
    expect(december.id).toBe("christmas:2026:1201");
    expect(december.endsOn).toEqual(new Date(2026, 11, 31));
    expect(getThemeSeason(new Date(2026, 11, 31, 23, 59))).toEqual(december);
    expect(getThemeSeason(new Date(2026, 10, 30, 23, 59)).theme).toBe("sunset");
    expect(getThemeSeason(new Date(2027, 0, 1)).theme).toBe("summer");
  });

  it("assigns a different trial ID to the next annual window", () => {
    expect(getThemeSeason(new Date(2027, 11, 1))?.id).not.toBe(getThemeSeason(new Date(2026, 11, 1))?.id);
  });
});

it.each([2027, 2028])("covers every day of %i and expires trials at the next season", (year) => {
  const expected = ["summer", "carnival", "autumn", "rain", "coffee", "junina",
    "winter", "kites", "spring", "halloween", "sunset", "christmas"];
  for (const [month, theme] of expected.entries()) {
    const start = new Date(year, month, 1);
    const end = new Date(year, month + 1, 0);
    const season = getThemeSeason(start);
    expect(season.theme).toBe(theme);
    expect(season.endsOn).toEqual(end);
    for (const day = new Date(start); day <= end; day.setDate(day.getDate() + 1)) {
      expect(getThemeSeason(day)).toEqual(season);
    }
    end.setDate(end.getDate() + 1);
    expect(getThemeSeason(end).id).not.toBe(season.id);
  }
});
