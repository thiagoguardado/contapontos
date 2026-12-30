type PrivacySettings = Pick<Navigator, "doNotTrack"> & { globalPrivacyControl?: boolean };

export function installAnalytics(url: URL, privacy: PrivacySettings) {
  if (url.origin !== "https://thiagoguardado.github.io" ||
      !["/contapontos/", "/contapontos/index.html"].includes(url.pathname) ||
      privacy.globalPrivacyControl || privacy.doNotTrack === "1" ||
      document.querySelector("script[data-cf-beacon]")) return;

  const beacon = document.createElement("script");
  beacon.type = "module";
  beacon.src = "https://static.cloudflareinsights.com/beacon.min.js";
  beacon.referrerPolicy = "no-referrer";
  // Count page loads only. Hash routes may contain local game IDs.
  beacon.dataset.cfBeacon = JSON.stringify({
    token: "5e3b900a6f134a0d8dfa13423d480fe4",
    spa: false,
  });
  document.head.append(beacon);
}
