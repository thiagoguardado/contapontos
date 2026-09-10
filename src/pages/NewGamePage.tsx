import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { HelpButton, HelpModal } from "../components/HelpModal";
import { normalizeSpeech } from "../domain/numbers";
import { parsePlayerNames } from "../domain/voiceParser";
import { useTouchDragReorder } from "../hooks/useTouchDragReorder";
import { useI18n, type Messages } from "../i18n";
import { ensureVoicePermissions, finishListening, getSpeechErrorCode, listenOnce, stopAudio, supportsRecognition } from "../speech";
import { useAppStore } from "../store";

type NameField = { id: string; name: string };

const newField = (name = ""): NameField => ({ id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`, name });

function validNames(fields: NameField[]): string[] | null {
  const names = fields.map((field) => field.name.trim()).filter(Boolean);
  if (names.length < 2) return null;
  const normalized = names.map(normalizeSpeech);
  return new Set(normalized).size === normalized.length ? names : null;
}

function setupSpeechError(code: string, messages: Messages): string {
  if (code.includes("not-allowed") || code.includes("service-not-allowed")) return messages.setup.permissionSpeechError(code);
  if (code === "no-speech" || code === "timed-out") return messages.setup.noSpeechError;
  if (code === "audio-capture") return messages.setup.audioCaptureError;
  if (code === "microphone-interrupted") return messages.setup.interruptedSpeechError;
  if (code === "network") return messages.setup.networkSpeechError;
  if (code === "language-not-supported") return messages.setup.languageSpeechError;
  return messages.setup.unknownSpeechError(code);
}

export default function NewGamePage() {
  const navigate = useNavigate();
  const { locale, messages } = useI18n();
  const { createGame } = useAppStore();
  const [fields, setFields] = useState<NameField[]>([newField(), newField()]);
  const [voiceMessage, setVoiceMessage] = useState("");
  const [listening, setListening] = useState(false);
  const [error, setError] = useState("");
  const [helpOpen, setHelpOpen] = useState(false);
  const [navScrolled, setNavScrolled] = useState(false);
  const sessionActive = useRef(false);
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const supported = supportsRecognition();
  const filledCount = fields.map((field) => field.name.trim()).filter(Boolean).length;

  useEffect(() => () => {
    sessionActive.current = false;
    stopAudio();
  }, []);

  useEffect(() => {
    if (supported) void ensureVoicePermissions();
  }, [supported]);

  useEffect(() => {
    const updateScrollState = () => setNavScrolled(window.scrollY > 4);
    updateScrollState();
    window.addEventListener("scroll", updateScrollState, { passive: true });
    return () => window.removeEventListener("scroll", updateScrollState);
  }, []);

  const commitGame = (names: string[]) => {
    const id = createGame(names);
    navigate(`/games/${encodeURIComponent(id)}`);
  };

  const startManually = () => {
    const names = validNames(fields);
    if (!names) {
      setError(messages.setup.needTwoUnique);
      return;
    }
    commitGame(names);
  };

  const moveField = useCallback((fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex) return;
    setFields((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(fromIndex, 1);
      copy.splice(toIndex, 0, moved);
      return copy;
    });
  }, []);

  const { draggedIndex, dragOverIndex, getHandleProps, getItemProps } = useTouchDragReorder(moveField);

  const handleAddPlayer = () => {
    const field = newField();
    setFields((current) => [...current, field]);
    setTimeout(() => {
      inputRefs.current[field.id]?.focus();
      inputRefs.current[field.id]?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 50);
  };

  const handleKeyDown = (index: number, event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      if (index < fields.length - 1) {
        inputRefs.current[fields[index + 1].id]?.focus();
      } else {
        handleAddPlayer();
      }
    }
  };

  const applyVoiceNames = (transcript: string): string[] | null => {
    const spoken = parsePlayerNames(transcript, locale);
    if (spoken.length === 0) {
      setVoiceMessage(messages.setup.sayAllNames);
      return null;
    }
    // Incremental registration: dictated names are merged with the fields —
    // new names are appended, existing ones are kept in place.
    const current = fields.map((field) => field.name.trim()).filter(Boolean);
    const seen = new Set(current.map(normalizeSpeech));
    const merged = [...current];
    for (const name of spoken) {
      const key = normalizeSpeech(name);
      if (!seen.has(key)) {
        seen.add(key);
        merged.push(name);
      }
    }
    setVoiceMessage(messages.setup.playersSpeech(merged));
    return merged;
  };

  const toggleVoice = () => {
    if (sessionActive.current) {
      if (listening) {
        setListening(false);
        setVoiceMessage(messages.voice.phase.parsing);
        finishListening();
      }
      return;
    }
    if (!supported) {
      setError(messages.setup.voiceUnavailableLong);
      return;
    }

    sessionActive.current = true;
    setListening(true);
    setError("");
    setVoiceMessage(messages.setup.startingMicrophone);
    void (async () => {
      let names: string[] | null = null;
      try {
        const transcript = await listenOnce(
          locale,
          12_000,
          [],
          () => setVoiceMessage(messages.setup.listening),
          (partial) => setVoiceMessage(`“${partial}”`),
        );
        setVoiceMessage(`“${transcript}”`);
        names = applyVoiceNames(transcript);
      } catch (voiceError) {
        const code = getSpeechErrorCode(voiceError);
        if (code !== "aborted") setError(setupSpeechError(code, messages));
        setVoiceMessage("");
      } finally {
        sessionActive.current = false;
        stopAudio();
        setListening(false);
      }
      if (names) setFields(names.map(newField));
    })();
  };

  return (
    <main className="page setup-page">
      <header className="topbar">
        <button className="text-action" onClick={() => navigate("/")}>{messages.common.home}</button>
        <span>{messages.setup.newGame}</span>
        <HelpButton onClick={() => setHelpOpen(true)} />
      </header>
      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />

      <section className="manual-setup" aria-labelledby="players-tab">
        <div className={`game-nav-row setup-nav-row ${navScrolled ? "scrolled" : ""}`}>
          <nav className="game-nav single-tab" aria-label={messages.setup.players}>
            <button id="players-tab" className="active" aria-disabled="true">
              <span>{messages.setup.players}</span>
              <span className="tab-count">({filledCount})</span>
            </button>
          </nav>
          <button className="finish-pill" onClick={startManually}>
            <span className="pill-icon" aria-hidden="true">⏱️</span>
            {messages.setup.startGame}
          </button>
        </div>
        <div className="player-fields">
          {fields.map((field, index) => (
            <div
              className={`player-field ${draggedIndex === index ? "is-dragging" : ""} ${dragOverIndex === index ? "is-drag-over" : ""}`}
              key={field.id}
              {...getItemProps(index)}
            >
              <span
                className="drag-handle"
                title="Arrastar para reordenar"
                aria-label="Arrastar para reordenar"
                {...getHandleProps(index)}
              >
                ⠿
              </span>
              <span className="player-number">{index + 1}</span>
              <input
                ref={(el) => { inputRefs.current[field.id] = el; }}
                aria-label={messages.setup.playerNameLabel(index + 1)}
                placeholder={messages.setup.namePlaceholder}
                value={field.name}
                onKeyDown={(event) => handleKeyDown(index, event)}
                onChange={(event) => {
                  setFields((current) => current.map((item) => item.id === field.id ? { ...item, name: event.target.value } : item));
                  setError("");
                }}
              />
              <button className="text-action danger-subtle" aria-label={messages.setup.removePlayerLabel(index + 1)} disabled={fields.length <= 2} onClick={() => setFields((current) => current.filter((item) => item.id !== field.id))}>{messages.common.delete}</button>
            </div>
          ))}
        </div>
        <button className="secondary-button" onClick={handleAddPlayer}>{messages.setup.addPlayer}</button>
        {error && <div className="form-error" role="alert">{error}</div>}
      </section>

      <div className="voice-dock">
        <div className="voice-dock-panel">
          {voiceMessage && !listening && <blockquote className="dock-transcript" aria-live="polite">{voiceMessage}</blockquote>}
          <div className="dock-bar">
            <div className="dock-status">
              <strong className={listening ? "" : "muted"}>{listening ? voiceMessage || messages.setup.listening : messages.setup.tellPlayers}</strong>
              <small>{!supported ? messages.setup.voiceUnavailable : listening ? "" : messages.setup.tellPlayersExample}</small>
            </div>
            <button
              className={`main-mic ${listening ? "listening" : ""}`}
              aria-pressed={listening}
              aria-label={listening ? messages.setup.endConversation : messages.setup.tellPlayers}
              disabled={!supported}
              onPointerDown={(event) => {
                if (event.button !== 0) return;
                event.preventDefault();
                toggleVoice();
              }}
              onKeyDown={(event) => {
                if (event.repeat || (event.key !== "Enter" && event.key !== " ")) return;
                event.preventDefault();
                toggleVoice();
              }}
            >
              <strong aria-hidden="true">🎤</strong>
              <span className="sr-only">{listening ? messages.setup.endConversation : messages.setup.tellPlayers}</span>
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
