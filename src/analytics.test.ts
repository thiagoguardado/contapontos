import { afterEach, expect, it } from "vitest";
import { installAnalytics } from "./analytics";

const home = new URL("https://thiagoguardado.github.io/contapontos/");
const scripts = () => document.querySelectorAll<HTMLScriptElement>("script[data-cf-beacon]");
afterEach(() => scripts().forEach(script => script.remove()));

it("loads once with SPA tracking disabled", () => {
  installAnalytics(home, { doNotTrack: null });
  installAnalytics(home, { doNotTrack: null });
  expect(scripts()).toHaveLength(1);
  expect(JSON.parse(scripts()[0].dataset.cfBeacon!)).toMatchObject({ spa: false });
});

it("skips other sites, unexpected paths and privacy opt-outs", () => {
  installAnalytics(new URL("http://localhost/contapontos/"), { doNotTrack: null });
  installAnalytics(new URL("games/private", home), { doNotTrack: null });
  installAnalytics(home, { doNotTrack: "1" });
  installAnalytics(home, { doNotTrack: null, globalPrivacyControl: true });
  expect(scripts()).toHaveLength(0);
});
