import { useEffect } from "react";
import { HashRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AppProvider } from "./store";
import HomePage from "./pages/HomePage";
import NewGamePage from "./pages/NewGamePage";
import GamePage from "./pages/GamePage";
import { I18nProvider } from "./i18n";
import { ThemeProvider } from "./theme";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (pathname === "/history") {
      document.getElementById("history-title")?.focus({ preventScroll: true });
      document.querySelector(".history-section")?.scrollIntoView({ block: "start" });
    } else {
      window.scrollTo({ top: 0, left: 0 });
    }
    const updateScrollState = () => document.documentElement.toggleAttribute("data-scrolled", window.scrollY > 0);
    updateScrollState();
    window.addEventListener("scroll", updateScrollState, { passive: true });
    return () => window.removeEventListener("scroll", updateScrollState);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <ThemeProvider>
      <I18nProvider>
        <AppProvider>
          <HashRouter>
            <ScrollToTop />
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/history" element={<HomePage />} />
              <Route path="/games/new" element={<NewGamePage />} />
              <Route path="/games/:gameId" element={<GamePage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </HashRouter>
        </AppProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}
