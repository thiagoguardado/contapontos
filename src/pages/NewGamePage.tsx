import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { normalizeSpeech } from "../domain/numbers";
import { parsePlayerNames } from "../domain/voiceParser";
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
  const sessionActive = useRef(false);
  const supported = supportsRecognition();

  useEffect(() => () => {
    sessionActive.current = false;
    stopAudio();
  }, []);

  useEffect(() => {
    if (supported) void ensureVoicePermissions();
  }, [supported]);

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
        <span aria-hidden="true" />
      </header>

      <section className="setup-hero">
        <p className="eyebrow">{messages.setup.whoIsPlaying}</p>
        {(voiceMessage || error) && <p className="setup-voice-feedback" aria-live="polite">{error || voiceMessage}</p>}
      </section>

      <section className="manual-setup" aria-labelledby="players-title">
        <div className="section-heading compact">
          <div><p className="eyebrow">{messages.setup.manualReview}</p><h2 id="players-title">{messages.setup.players}</h2></div>
          <span className="count-badge">{fields.filter((field) => field.name.trim()).length}</span>
        </div>
        <div className="player-fields">
          {fields.map((field, index) => (
            <div className="player-field" key={field.id}>
              <span className="player-number">{index + 1}</span>
              <input
                aria-label={messages.setup.playerNameLabel(index + 1)}
                placeholder={messages.setup.namePlaceholder}
                value={field.name}
                onChange={(event) => {
                  setFields((current) => current.map((item) => item.id === field.id ? { ...item, name: event.target.value } : item));
                  setError("");
                }}
              />
              <button className="text-action danger-subtle" aria-label={messages.setup.removePlayerLabel(index + 1)} disabled={fields.length <= 2} onClick={() => setFields((current) => current.filter((item) => item.id !== field.id))}>{messages.common.delete}</button>
            </div>
          ))}
        </div>
        <button className="text-button" onClick={() => setFields((current) => [...current, newField()])}>{messages.setup.addPlayer}</button>
        {error && <div className="form-error" role="alert">{error}</div>}
        <button className="primary-button" onClick={startManually}>{messages.setup.startGame}</button>
      </section>

      <div className="voice-dock setup-voice-dock">
        <div className="voice-dock-panel">
          {voiceMessage && !listening && <blockquote className="dock-transcript" aria-live="polite">{voiceMessage}</blockquote>}
          <div className="dock-bar">
            <div className="dock-status">
              <strong className={listening ? "" : "muted"}>{listening ? voiceMessage || messages.setup.listening : messages.setup.tellPlayers}</strong>
              <small>{supported ? messages.setup.voiceDescription : messages.setup.voiceUnavailable}</small>
            </div>
            <button
              className={`main-mic ${listening ? "listening" : ""}`}
              aria-pressed={listening}
              aria-label={listening ? messages.setup.endConversation : messages.setup.tellPlayers}
              disabled={!supported}
              onClick={toggleVoice}
            >
              <strong aria-hidden="true">🎤</strong>
              <span className="sr-only">{listening ? messages.setup.endConversation : messages.setup.tellPlayers}</span>
            </button>
          </div>
        </div>
      </div>

      {!supported && <div className="voice-unavailable">{messages.setup.voiceUnavailable}</div>}
    </main>
  );
}
