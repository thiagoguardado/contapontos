import { useCallback, useEffect, useRef, useState } from "react";
import { parseGameVoiceCommand } from "../domain/voiceParser";
import { isRoundScore, parseRoundScore } from "../domain/scores";
import { getMessages, type Locale } from "../i18n";
import { finishListening, getSpeechErrorCode, listenOnce, stopAudio, supportsRecognition, useMicrophoneHealth } from "../speech";
import type { Game, PlayerId, VoicePhase, VoiceStatus } from "../types";

type Options = {
  game: Game;
  locale: Locale;
  onAddRound: (scores: Record<PlayerId, number>, source: "voice" | "manual") => boolean | void;
};

/**
 * Press-to-talk score dictation.
 *
 * Voice is used only to dictate names and scores. Pressing starts a single
 * recognition turn immediately; releasing does not cancel it. A second press
 * finishes the current turn and starts a fresh capture as soon as the first
 * one is released. The turn also ends by itself when the user stops talking; every
 * captured utterance is merged into the pending draft, so scores can be
 * dictated incrementally across several taps. Confirming, cancelling and all
 * other actions are manual. All feedback is visual — no text-to-speech.
 */
export function useVoiceConversation({ game, locale, onAddRound }: Options) {
  const messages = getMessages(locale);
  const [status, setStatus] = useState<VoiceStatus>({ phase: "idle", transcript: "", message: messages.voice.idleMessage });
  const [draftScores, setDraftScores] = useState<Record<PlayerId, number> | undefined>(undefined);
  const [draftEditorOpen, setDraftEditorOpen] = useState(false);
  const microphone = useMicrophoneHealth();

  const sessionActive = useRef(false);
  const ignoreCurrentTurn = useRef(false);
  const restartRequested = useRef(false);
  const mountedRef = useRef(true);
  const toggleRef = useRef<() => void>(() => {});
  const draftRef = useRef<Record<PlayerId, number> | undefined>(undefined);
  const draftSourceRef = useRef<"voice" | "manual">("voice");
  const mentionedNamesRef = useRef<Set<string>>(new Set());
  const statusRef = useRef(status);
  statusRef.current = status;
  const messagesRef = useRef(messages);
  messagesRef.current = messages;
  const localeRef = useRef(locale);
  localeRef.current = locale;
  const previousLocale = useRef(locale);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      sessionActive.current = false;
      restartRequested.current = false;
      stopAudio();
    };
  }, []);

  // Changing the language updates the status without discarding pending scores.
  useEffect(() => {
    if (previousLocale.current === locale) return;
    previousLocale.current = locale;
    if (sessionActive.current) return;
    const { idleMessage, roundReady, draftPaused } = messages.voice;
    const message = draftRef.current ? (draftEditorOpen ? roundReady : draftPaused) : idleMessage;
    setStatus({ phase: "idle", transcript: "", message });
  }, [locale, messages, draftEditorOpen]);

  const setPhase = (phase: VoicePhase, message: string, transcript = statusRef.current.transcript) => {
    const next: VoiceStatus = { phase, message, transcript };
    statusRef.current = next;
    setStatus(next);
  };

  const syncDraft = (next?: Record<PlayerId, number>) => {
    draftRef.current = next;
    setDraftScores(next ? { ...next } : undefined);
    if (next) setDraftEditorOpen(true);
  };

  const clearDraft = () => {
    draftRef.current = undefined;
    draftSourceRef.current = "voice";
    mentionedNamesRef.current = new Set();
    setDraftScores(undefined);
    setDraftEditorOpen(false);
  };

  const unmentionedNote = (): string => {
    const unmentioned = game.players.filter((player) => !mentionedNamesRef.current.has(player.name)).map((player) => player.name);
    if (unmentioned.length === 0) return "";
    const joinedNames = new Intl.ListFormat(localeRef.current, { style: "long", type: "conjunction" }).format(unmentioned);
    const { omittedOne, omittedMany } = messagesRef.current.voice;
    return unmentioned.length === 1 ? omittedOne(joinedNames) : omittedMany(joinedNames);
  };

  const markMentioned = (names: string[]) => {
    for (const name of names) mentionedNamesRef.current.add(name);
  };

  const friendlyError = (code: string): string => {
    const copy = messagesRef.current.voice;
    if (code.includes("not-allowed") || code.includes("service-not-allowed")) return copy.microphonePermissionDiagnostic(code);
    if (code.includes("unavailable")) return copy.unavailableBrowser;
    if (code.includes("audio-capture") || code.includes("microphone-interrupted")) return copy.microphoneInterrupted;
    if (code.includes("no-speech") || code.includes("timed-out")) return copy.noVoice;
    return copy.failedSafelyDiagnostic(code);
  };

  const handleTranscript = (transcript: string) => {
    const command = parseGameVoiceCommand(transcript, game.players, locale);
    const currentDraft = draftRef.current;

    if (command.type === "unknown") {
      const hint = locale === localeRef.current ? command.hint : undefined;
      setPhase("idle", hint ?? messagesRef.current.voice.unknownGeneral);
      return;
    }

    if (currentDraft) {
      // Incremental dictation: only the players mentioned in this utterance
      // are updated; previously dictated scores are kept.
      const mentioned = game.players.filter((player) => !command.omitted.some((omitted) => omitted.id === player.id));
      const next: Record<PlayerId, number> = { ...currentDraft };
      for (const player of mentioned) next[player.id] = command.scores[player.id];
      for (const player of game.players) next[player.id] ??= 0;
      syncDraft(next);
      draftSourceRef.current = "voice";
      markMentioned(mentioned.map((player) => player.name));
      const note = unmentionedNote();
      setPhase("idle", note || messagesRef.current.voice.roundReady);
      return;
    }

    syncDraft({ ...command.scores });
    draftSourceRef.current = "voice";
    markMentioned(game.players.filter((player) => !command.omitted.some((omitted) => omitted.id === player.id)).map((player) => player.name));
    const note = unmentionedNote();
    setPhase("idle", note || messagesRef.current.voice.roundReady);
  };

  const toggle = useCallback(() => {
    const phase = statusRef.current.phase;
    if (sessionActive.current) {
      // Finish this turn, then start the next one after its promise settles.
      restartRequested.current = true;
      if (phase === "starting" || phase === "listening") {
        finishListening();
        setPhase("parsing", messagesRef.current.voice.phase.parsing);
      }
      return;
    }
    if (!supportsRecognition()) {
      setPhase("error", messagesRef.current.voice.unavailable);
      return;
    }

    restartRequested.current = false;
    ignoreCurrentTurn.current = false;
    sessionActive.current = true;
    setPhase("starting", messagesRef.current.voice.startingMicrophone, "");
    void (async () => {
      try {
        const transcript = await listenOnce(
          locale,
          12_000,
          game.players.map((player) => player.name),
          () => { if (!ignoreCurrentTurn.current && mountedRef.current) setPhase("listening", messagesRef.current.voice.listening); },
          (partial) => { if (!ignoreCurrentTurn.current && mountedRef.current) setPhase("listening", `“${partial}”`); },
        );
        if (ignoreCurrentTurn.current || !mountedRef.current) return;
        setPhase("parsing", messagesRef.current.voice.phase.parsing, transcript);
        handleTranscript(transcript);
      } catch (error) {
        if (ignoreCurrentTurn.current || !mountedRef.current) return;
        const code = getSpeechErrorCode(error);
        if (code !== "aborted") setPhase("error", friendlyError(code));
        else if (statusRef.current.phase === "starting" || statusRef.current.phase === "listening") {
          setPhase("idle", messagesRef.current.voice.idleMessage);
        }
      } finally {
        sessionActive.current = false;
        stopAudio();
        if (restartRequested.current && mountedRef.current) {
          restartRequested.current = false;
          toggleRef.current();
        }
      }
    })();
  }, [game, locale, onAddRound]);
  toggleRef.current = toggle;

  useEffect(() => {
    if (!sessionActive.current || ignoreCurrentTurn.current) return;
    if (microphone.problem === "no-voice") setPhase("listening", messages.voice.noVoice);
    if (microphone.problem === "pcm-stalled") setPhase("error", messages.voice.pcmStalled);
    if (microphone.problem === "microphone-interrupted") setPhase("error", messages.voice.microphoneInterrupted);
  }, [microphone.problem, messages]);

  const stop = () => {
    if (!sessionActive.current) return;
    finishListening();
    setPhase("parsing", messagesRef.current.voice.phase.parsing);
  };

  const cancelDraft = () => {
    if (sessionActive.current) {
      ignoreCurrentTurn.current = true;
      restartRequested.current = false;
      stopAudio();
    }
    setDraftEditorOpen(false);
    setPhase("idle", messagesRef.current.voice.draftPaused, "");
  };

  const discardDraft = () => {
    cancelDraft();
    clearDraft();
    setPhase("idle", messagesRef.current.voice.roundCancelled, "");
  };

  const confirmDraft = useCallback((scores = draftRef.current) => {
    if (!scores) return;
    const source = draftSourceRef.current;
    if (onAddRound(scores, source) === false) return;
    clearDraft();
    setPhase("idle", messagesRef.current.voice.roundSaved, "");
  }, [onAddRound]);

  const updateDraftScore = useCallback((playerId: PlayerId, raw: string) => {
    if (!draftRef.current) return;
    if (raw === "" || raw === "-") return;
    const score = parseRoundScore(raw);
    if (score === null) return;
    const next = { ...draftRef.current, [playerId]: score };
    syncDraft(next);
    const playerName = game.players.find((player) => player.id === playerId)?.name;
    if (playerName) markMentioned([playerName]);
    if (!sessionActive.current) setPhase("idle", messagesRef.current.voice.roundReady);
  }, [game.players]);

  const nudgeDraftScore = useCallback((playerId: PlayerId, delta: number) => {
    if (!draftRef.current) return;
    const current = draftRef.current[playerId] ?? 0;
    const score = current + delta;
    if (!isRoundScore(score)) return;
    const next = { ...draftRef.current, [playerId]: score };
    syncDraft(next);
    const playerName = game.players.find((player) => player.id === playerId)?.name;
    if (playerName) markMentioned([playerName]);
    if (!sessionActive.current) setPhase("idle", messagesRef.current.voice.roundReady);
  }, [game.players]);

  const openManualDraft = useCallback(() => {
    if (!draftRef.current) {
      const initial: Record<PlayerId, number> = Object.fromEntries(game.players.map((player) => [player.id, 0]));
      syncDraft(initial);
      draftSourceRef.current = "manual";
      mentionedNamesRef.current = new Set();
    } else {
      setDraftEditorOpen(true);
    }
    setPhase("idle", messagesRef.current.voice.roundReady);
  }, [game.players]);

  const listening = status.phase === "starting" || status.phase === "listening";
  const busy = listening || status.phase === "parsing";

  return {
    status,
    draftScores,
    draftEditorOpen,
    listening,
    busy,
    supported: supportsRecognition(),
    microphone,
    toggle,
    stop,
    cancelDraft,
    discardDraft,
    confirmDraft,
    updateDraftScore,
    nudgeDraftScore,
    openManualDraft,
  };
}


