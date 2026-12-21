import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import { HelpButton, HelpModal } from "../components/HelpModal";
import { Icon } from "../components/Icon";
import { MicButton } from "../components/MicButton";
import { PlayerOrderButtons } from "../components/PlayerOrderButtons";
import { normalizeSpeech } from "../domain/numbers";
import { parsePlayerNames } from "../domain/voiceParser";
import { useTouchDragReorder } from "../hooks/useTouchDragReorder";
import { useI18n, type Messages } from "../i18n";
import { finishListening, getSpeechErrorCode, listenOnce, stopAudio, supportsRecognition } from "../speech";
import { useAppStore } from "../store";

type NameField = { id: string; name: string };

const newField = (name = ""): NameField => ({ id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`, name });

function setupSpeechError(code: string, messages: Messages): string {
  if (code.includes("not-allowed") || code.includes("service-not-allowed")) return messages.setup.permissionSpeechError(code);
  if (code === "no-speech" || code === "timed-out") return messages.setup.noSpeechError;
  if (code === "audio-capture") return messages.setup.audioCaptureError;
  if (code === "microphone-interrupted") return messages.setup.interruptedSpeechError;
  if (code === "network") return messages.setup.networkSpeechError;
  if (code === "language-not-supported") return messages.setup.languageSpeechError;
  return messages.setup.unknownSpeechError(code);
}

function mergeSpokenNames(fields: NameField[], names: NameField[]): NameField[] {
  const seen = new Set(fields.map((field) => normalizeSpeech(field.name)));
  const additions = names.filter((field) => {
    const key = normalizeSpeech(field.name);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return [...fields.map((field) => field.name.trim() ? field : additions.shift() ?? field), ...additions];
}

export default function NewGamePage() {
  const navigate = useNavigate();
  const { locale, messages } = useI18n();
  const { createGame } = useAppStore();
  const [fields, setFields] = useState<NameField[]>(() => [newField(), newField()]);
  const [matchName, setMatchName] = useState("");
  const [voiceMessage, setVoiceMessage] = useState("");
  const [listening, setListening] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [voiceError, setVoiceError] = useState("");
  const [error, setError] = useState("");
  const [helpOpen, setHelpOpen] = useState(false);
  const [reordering, setReordering] = useState(false);
  const sessionActive = useRef(false);
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const supported = supportsRecognition();
  const names = fields.map((field) => field.name.trim()).filter(Boolean);

  useEffect(() => () => {
    sessionActive.current = false;
    stopAudio();
  }, []);

  const startManually = (event: React.FormEvent) => {
    event.preventDefault();
    if (names.length < 2 || new Set(names.map(normalizeSpeech)).size !== names.length) {
      setError(messages.setup.needTwoUnique);
      return;
    }
    const id = createGame(names, matchName);
    navigate(`/games/${encodeURIComponent(id)}`, { replace: true });
  };

  const moveField = useCallback((fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex) return;
    setFields((previous) => {
      const copy = [...previous];
      const [moved] = copy.splice(fromIndex, 1);
      copy.splice(toIndex, 0, moved);
      return copy;
    });
  }, []);

  const { draggedIndex, dragOverIndex, getHandleProps, getItemProps } = useTouchDragReorder(moveField);

  const addPlayer = () => {
    const field = newField();
    // iOS needs focus inside the tap to open the software keyboard.
    flushSync(() => setFields((current) => [...current, field]));
    inputRefs.current[field.id]?.focus();
  };

  const handleNameEnter = (index: number, event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    event.preventDefault();
    if (index < fields.length - 1) inputRefs.current[fields[index + 1].id]?.focus();
    else if (fields[index].name.trim()) addPlayer();
  };

  const toggleVoice = () => {
    if (sessionActive.current) {
      setListening(false);
      setParsing(true);
      setVoiceMessage(messages.voice.phase.parsing);
      finishListening();
      return;
    }

    sessionActive.current = true;
    setListening(true);
    setVoiceError("");
    setVoiceMessage(messages.setup.startingMicrophone);
    void (async () => {
      try {
        const transcript = await listenOnce(
          locale, 12_000, [],
          () => setVoiceMessage(messages.setup.listening),
          (partial) => setVoiceMessage(`“${partial}”`),
        );
        if (!sessionActive.current) return;
        const spoken = parsePlayerNames(transcript, locale);
        if (spoken.length === 0) {
          setVoiceMessage(messages.setup.sayAllNames);
          return;
        }
        const additions = spoken.map(newField);
        setFields((current) => mergeSpokenNames(current, additions));
        setVoiceMessage(messages.setup.heardNames(spoken));
        setError("");
      } catch (failure) {
        if (!sessionActive.current) return;
        const code = getSpeechErrorCode(failure);
        if (code !== "aborted") setVoiceError(setupSpeechError(code, messages));
        setVoiceMessage("");
      } finally {
        if (sessionActive.current) {
          sessionActive.current = false;
          stopAudio();
          setListening(false);
          setParsing(false);
        }
      }
    })();
  };

  return (
    <main className="page setup-page">
      <header className="topbar">
        <Link className="icon-button" to="/" aria-label={messages.common.home}><Icon name="back" /></Link>
        <span>{messages.setup.newGame}</span>
        <HelpButton onClick={() => setHelpOpen(true)} />
      </header>
      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />

      <form className="setup-form" onSubmit={startManually}>
        <div className="setup-content">
          <div className="setup-heading">
            <span className="tile-icon tile-accent"><Icon name="players" size={24} /></span>
            <h1>{messages.setup.whoIsPlaying}</h1>
            <p>{messages.setup.setupHint}</p>
          </div>

          {supported && <div className="voice-dock setup-voice">
            <div className="voice-assist">
              <MicButton label={listening ? messages.setup.endConversation : messages.setup.tellPlayers} listening={listening} disabled={parsing} onToggle={toggleVoice} />
              <p role="status">{voiceMessage || messages.setup.tellPlayersExample}</p>
            </div>
            {voiceError && <p className="alert" role="alert">{voiceError}</p>}
          </div>}

          <section className="manual-setup" aria-labelledby="setup-players">
            <div className="section-heading">
              <div className="heading-with-count"><h2 id="setup-players">{messages.setup.players}</h2><span className="count-badge">{names.length}</span></div>
              {names.length > 1 && <button className="text-button" type="button" aria-pressed={reordering} onClick={() => setReordering(!reordering)}>{reordering ? messages.common.done : messages.common.reorder}</button>}
            </div>
            <div className="player-fields">
              {fields.map((field, index) => (
                <div className={`player-field ${draggedIndex === index ? "is-dragging" : ""} ${dragOverIndex === index ? "is-drag-over" : ""}`} key={field.id} {...getItemProps(index)}>
                  <span className="drag-handle" aria-hidden="true" {...getHandleProps(index)}><Icon name="grip" size={18} /></span>
                  <span className="player-number" aria-hidden="true">{index + 1}</span>
                  <input
                    ref={(el) => { inputRefs.current[field.id] = el; }}
                    aria-label={messages.setup.playerNameLabel(index + 1)}
                    placeholder={messages.setup.namePlaceholder}
                    value={field.name}
                    autoComplete="off"
                    autoCapitalize="words"
                    enterKeyHint="next"
                    onKeyDown={(event) => handleNameEnter(index, event)}
                    onChange={(event) => {
                      const name = event.target.value;
                      setFields((current) => current.map((item) => item.id === field.id ? { ...item, name } : item));
                      setError("");
                    }}
                  />
                  {reordering ? (
                    <PlayerOrderButtons index={index} count={fields.length} name={field.name || messages.setup.playerNameLabel(index + 1)} onMove={moveField} />
                  ) : fields.length > 2 && (
                    <button className="icon-button quiet danger-text" type="button" aria-label={messages.setup.removePlayerLabel(index + 1)} onClick={() => {
                      setFields((current) => current.filter((item) => item.id !== field.id));
                      setError("");
                    }}><Icon name="trash" size={18} /></button>
                  )}
                </div>
              ))}
            </div>
            <button className="secondary-button add-player" type="button" onClick={addPlayer}><Icon name="plus" />{messages.setup.addPlayer}</button>
          </section>

          <label className="field-label">
            <span>{messages.setup.optionalName}</span>
            <input value={matchName} onChange={(event) => setMatchName(event.target.value)} placeholder={messages.setup.matchNameExample} autoComplete="off" />
          </label>
        </div>
        <div className="bottom-dock">
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="primary-button full-width" type="submit" disabled={listening || parsing}>{messages.setup.startGame}<Icon name="arrow" /></button>
        </div>
      </form>
    </main>
  );
}
