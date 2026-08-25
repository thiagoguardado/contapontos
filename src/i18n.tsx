import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type Locale = "en" | "pt-BR";

export const LOCALE_STORAGE_KEY = "score-tracker:locale";
export const SUPPORTED_LOCALES: Locale[] = ["en", "pt-BR"];

export type Messages = typeof englishMessages;

const englishMessages = {
  meta: {
    title: "Tally",
    description: "Voice-first scoreboard for tabletop and card games.",
  },
  common: {
    language: "Language",
    theme: "Theme",
    system: "System",
    light: "Light",
    dark: "Dark",
    english: "English",
    portuguese: "Português",
    close: "Close",
    back: "Back",
    home: "Home",
    cancel: "Cancel",
    confirm: "Confirm",
    add: "Add",
    edit: "Edit",
    delete: "Delete",
    manual: "Manual",
    byVoice: "By voice",
  },
  home: {
    tagline: "Voice scoreboard for tabletop & card games",
    newGame: "New game",
    newGameSubtitle: "Set up players",
    savedOnDevice: "Saved on this device",
    history: "History",
    firstGame: "Your first game starts here",
    emptyDescription: "Games and every round are saved automatically on this device.",
    storageError: "Tally could not save on this device. Check browser storage and permissions.",
    inProgress: "In progress",
    finishedNoRounds: "Finished without rounds",
    winner: (name: string, total: number) => `${name} won with ${total}`,
    gameSummary: (players: number, rounds: number) => `${players} ${players === 1 ? "player" : "players"} · ${rounds} ${rounds === 1 ? "round" : "rounds"}`,
    deleteGameConfirm: "Delete this game and all of its rounds? This cannot be undone.",
    deleteGameLabel: (date: string) => `Delete game from ${date}`,
    todayAt: (time: string) => `Today, ${time}`,
  },
  footer: {
    developedBy: "Crafted with ♡ by Thiago Guardado",
    support: "Support",
    donate: "Buy me a coffee",
    contact: "Contact",
    pix: "Pix",
  },
  setup: {
    newGame: "New game",
    whoIsPlaying: "Who is playing?",
    voiceDescription: "Tap the mic and say the names; tap again to add more.",
    tellPlayers: "Tap to say players",
    endConversation: "Tap to stop",
    voiceUnavailable: "Voice is unavailable; use the fields below.",
    voiceUnavailableLong: "Voice is unavailable in this browser. Add the players below.",
    manualReview: "Manual review",
    players: "Players",
    playerNameLabel: (number: number) => `Player ${number} name`,
    removePlayerLabel: (number: number) => `Remove player ${number}`,
    namePlaceholder: "Name",
    addPlayer: "Add player",
    startGame: "Start game",
    needTwoUnique: "Enter at least two different names.",
    playersSpeech: (names: string[]) => `${names.length} players: ${names.join(", ")}.`,
    sayAllNames: "Tap the mic and say all player names.",
    permissionSpeechError: (code: string) => `Microphone access was denied. Check this site's microphone permission. Diagnostic: ${code}.`,
    noSpeechError: "No speech was detected. Speak after Listening appears, then tap the mic again. Diagnostic: no-speech.",
    audioCaptureError: "The microphone could not start. Check its permission, then tap the mic again. Diagnostic: audio-capture.",
    networkSpeechError: "The speech service could not connect. Check the connection and try again. Diagnostic: network.",
    interruptedSpeechError: "The microphone was interrupted. Tap the mic again to reconnect.",
    languageSpeechError: "Speech recognition is not available for the selected language on this device. Diagnostic: language-not-supported.",
    unknownSpeechError: (code: string) => `Speech recognition failed. Nothing was changed. Diagnostic: ${code}.`,
    startingMicrophone: "Starting microphone…",
    listening: "Listening…",
  },
  game: {
    active: "Game in progress",
    finalResult: "Final result",
    ranking: "Ranking",
    rounds: "Rounds",
    players: "Players",
    roundCount: (count: number) => `${count} ${count === 1 ? "round" : "rounds"}`,
    currentRanking: "Current ranking",
    leading: "In the lead",
    noRounds: "No rounds yet",
    noRoundsDescription: "Tap the microphone to enter the first scores, or use Type.",
    editRoundLabel: (number: number) => `Edit round ${number}`,
    deleteRoundLabel: (number: number) => `Delete round ${number}`,
    deleteRoundConfirm: (number: number) => `Delete round ${number}? The ranking will be recalculated.`,
    playersNote: "Renaming keeps the history. A new player starts with zero in earlier rounds.",
    playerNameLabel: (name: string) => `${name} name`,
    removePlayerLabel: (name: string) => `Remove ${name}`,
    removePlayerConfirm: (name: string) => `Remove ${name}? This player's scores will be deleted from the game.`,
    newPlayer: "New player",
    addPlayer: "Add",
    shareResult: "Share result",
    stopEditing: "Stop editing",
    editResult: "Edit result",
    voiceUnavailable: "Voice unavailable in this browser",
    startVoice: "Tap to talk",
    stopVoice: "Tap to stop",
    type: "Type",
    navigation: "Game navigation",
    finish: "Finish",
    finishConfirm: "Finish the game and lock the result?",
    addRound: "Add round",
    editRound: "Edit round",
    manualEntry: "Manual entry",
    confirmRound: "Confirm round",
    toggleScoreSign: (name: string) => `Toggle sign for ${name}'s score`,
    pendingDraft: "Pending round scores",
    increaseScore: (name: string) => `Increase ${name}'s score by one`,
    decreaseScore: (name: string) => `Decrease ${name}'s score by one`,
    resultCopied: "Result copied",
    shareFailed: "Could not share the result",
  },
  voice: {
    phase: {
      idle: "Ready to listen",
      starting: "Starting microphone",
      listening: "Listening",
      parsing: "Checking",
      error: "Voice needs attention",
    },
    idleMessage: "Tap the mic and say names and scores",
    startingMicrophone: "Starting microphone…",
    listening: "Listening…",
    unavailable: "Voice is unavailable here. Use manual entry.",
    microphonePermissionDiagnostic: (code: string) => `Allow microphone access for this site. Diagnostic: ${code}.`,
    unavailableBrowser: "Voice is unavailable in this browser. You can still type the round.",
    failedSafelyDiagnostic: (code: string) => `Voice could not continue. Nothing was changed. Diagnostic: ${code}.`,
    microphoneInterrupted: "Microphone interrupted. Tap the mic again to reconnect.",
    pcmStalled: "The microphone opened, but no audio reached the app. Tap the mic again to reconnect.",
    noVoice: "The microphone is on, but no voice is reaching the app.",
    scoreListSeparator: " · ",
    roundReady: "Add more scores or confirm.",
    omittedOne: (names: string) => `${names} was not mentioned and starts at zero.`,
    omittedMany: (names: string) => `${names} were not mentioned and start at zero.`,
    operationCancelled: "Round cancelled. No scores were saved.",
    roundSaved: "Round saved.",
    roundCancelled: "Round cancelled. No scores were saved.",
    unknownGeneral: "I did not understand. Say each name with its score.",
    duplicatePlayer: "A player was mentioned more than once.",
    missingScore: (name: string) => `I did not understand ${name}'s score.`,
    noPlayers: "There are no players yet.",
    ranking: "Ranking",
    point: "point",
    points: "points",
  },
  share: {
    title: "Game result",
    heading: "Game result",
    roundsPlayed: (count: number) => `${count} ${count === 1 ? "round played" : "rounds played"}`,
  },
};

const portugueseMessages: Messages = {
  meta: { title: "ContaPontos", description: "Placar por voz para jogos de mesa e baralho." },
  common: { language: "Idioma", theme: "Tema", system: "Sistema", light: "Claro", dark: "Escuro", english: "English", portuguese: "Português", close: "Fechar", back: "Voltar", home: "Início", cancel: "Cancelar", confirm: "Confirmar", add: "Adicionar", edit: "Editar", delete: "Excluir", manual: "Manual", byVoice: "Por voz" },
  home: {
    tagline: "Placar por voz para jogos de mesa e baralho", newGame: "Novo jogo", newGameSubtitle: "Cadastre os jogadores", savedOnDevice: "Salvo neste aparelho", history: "Histórico",
    firstGame: "Sua primeira partida começa aqui", emptyDescription: "Os jogos e todas as rodadas ficam salvos automaticamente neste aparelho.",
    storageError: "Não foi possível salvar neste aparelho. Verifique o espaço e as permissões do navegador.", inProgress: "Em andamento", finishedNoRounds: "Finalizado sem rodadas",
    winner: (name, total) => `${name} venceu com ${total}`,
    gameSummary: (players, rounds) => `${players} ${players === 1 ? "jogador" : "jogadores"} · ${rounds} ${rounds === 1 ? "rodada" : "rodadas"}`,
    deleteGameConfirm: "Excluir este jogo e todas as suas rodadas? Essa ação não pode ser desfeita.", deleteGameLabel: (date) => `Excluir jogo de ${date}`, todayAt: (time) => `Hoje, ${time}`,
  },
  footer: {
    developedBy: "Feito com ♡ por Thiago Guardado",
    support: "Apoie",
    donate: "Me pague um café",
    contact: "Contato",
    pix: "Pix",
  },
  setup: {
    newGame: "Novo jogo", whoIsPlaying: "Quem vai jogar?", voiceDescription: "Toque no microfone e diga os nomes; toque de novo para acrescentar.",
    tellPlayers: "Toque para dizer", endConversation: "Toque para parar",
    voiceUnavailable: "Voz indisponível; use os campos abaixo.", voiceUnavailableLong: "A voz não está disponível neste navegador. Cadastre os jogadores abaixo.",
    manualReview: "Conferência manual", players: "Jogadores", playerNameLabel: (number) => `Nome do jogador ${number}`, removePlayerLabel: (number) => `Remover jogador ${number}`,
    namePlaceholder: "Nome", addPlayer: "Adicionar jogador", startGame: "Começar jogo", needTwoUnique: "Informe pelo menos dois nomes diferentes.",
    playersSpeech: (names) => `${names.length} jogadores: ${names.join(", ")}.`,
    sayAllNames: "Toque no microfone e diga todos os nomes dos jogadores.",
    permissionSpeechError: (code) => `O acesso ao microfone foi recusado. Verifique a permissão de microfone deste site. Diagnóstico: ${code}.`,
    noSpeechError: "Nenhuma fala foi detectada. Fale depois que aparecer Ouvindo e toque no microfone novamente. Diagnóstico: no-speech.",
    audioCaptureError: "Não foi possível iniciar o microfone. Verifique a permissão e toque no microfone novamente. Diagnóstico: audio-capture.",
    networkSpeechError: "O serviço de voz não conseguiu se conectar. Verifique a conexão e tente novamente. Diagnóstico: network.",
    interruptedSpeechError: "O microfone foi interrompido. Toque no microfone novamente para reconectar.",
    languageSpeechError: "O reconhecimento de voz não está disponível neste aparelho para o idioma selecionado. Diagnóstico: language-not-supported.",
    unknownSpeechError: (code) => `O reconhecimento de voz falhou. Nada foi alterado. Diagnóstico: ${code}.`, startingMicrophone: "Ligando o microfone…", listening: "Ouvindo…",
  },
  game: {
    active: "Jogo em andamento", finalResult: "Resultado final",
    ranking: "Ranking", rounds: "Rodadas", players: "Jogadores", roundCount: (count) => `${count} ${count === 1 ? "rodada" : "rodadas"}`, currentRanking: "Ranking atual", leading: "Na liderança",
    noRounds: "Nenhuma rodada ainda", noRoundsDescription: "Toque no microfone para lançar os primeiros pontos ou use Digitar.", editRoundLabel: (number) => `Editar rodada ${number}`,
    deleteRoundLabel: (number) => `Excluir rodada ${number}`, deleteRoundConfirm: (number) => `Excluir a rodada ${number}? O ranking será recalculado.`,
    playersNote: "Renomear preserva o histórico. Um jogador novo começa com zero nas rodadas anteriores.", playerNameLabel: (name) => `Nome de ${name}`,
    removePlayerLabel: (name) => `Remover ${name}`, removePlayerConfirm: (name) => `Remover ${name}? As pontuações desse jogador serão excluídas desta partida.`,
    newPlayer: "Novo jogador", addPlayer: "Adicionar", shareResult: "Compartilhar resultado", stopEditing: "Encerrar edição", editResult: "Editar resultado",
    voiceUnavailable: "Voz indisponível neste navegador", startVoice: "Toque para falar", stopVoice: "Toque para parar", type: "Digitar",
    navigation: "Navegação do jogo", finish: "Finalizar", finishConfirm: "Finalizar o jogo e congelar o resultado?", addRound: "Adicionar rodada", editRound: "Editar rodada",
    manualEntry: "Entrada manual", confirmRound: "Confirmar rodada", toggleScoreSign: (name) => `Alternar o sinal da pontuação de ${name}`,
    pendingDraft: "Pontuações da rodada pendente", increaseScore: (name) => `Aumentar em um a pontuação de ${name}`, decreaseScore: (name) => `Diminuir em um a pontuação de ${name}`,
    resultCopied: "Resultado copiado", shareFailed: "Não foi possível compartilhar",
  },
  voice: {
    phase: { idle: "Pronto para ouvir", starting: "Ligando o microfone", listening: "Ouvindo", parsing: "Conferindo", error: "A voz precisa de atenção" },
    idleMessage: "Toque no microfone e fale nome e pontos",
    startingMicrophone: "Ligando o microfone…", listening: "Ouvindo…",
    unavailable: "A voz não está disponível aqui. Use a entrada manual.",
    microphonePermissionDiagnostic: (code) => `Permita o uso do microfone para este site. Diagnóstico: ${code}.`,
    unavailableBrowser: "A voz não está disponível neste navegador. Você ainda pode digitar a rodada.",
    failedSafelyDiagnostic: (code) => `Não consegui continuar por voz. Nada foi alterado. Diagnóstico: ${code}.`,
    microphoneInterrupted: "O microfone foi interrompido. Toque no microfone novamente para reconectar.",
    pcmStalled: "O microfone abriu, mas nenhum áudio chegou ao app. Toque no microfone novamente para reconectar.",
    noVoice: "O microfone está ligado, mas nenhuma voz está chegando ao app.",
    scoreListSeparator: " · ", roundReady: "Diga mais pontos ou confirme.",
    omittedOne: (names) => `${names} não foi mencionado e começa com zero.`, omittedMany: (names) => `${names} não foram mencionados e começam com zero.`,
    operationCancelled: "Rodada cancelada. Nenhum valor foi salvo.",
    roundSaved: "Rodada salva.", roundCancelled: "Rodada cancelada. Nenhum valor foi salvo.",
    unknownGeneral: "Não entendi. Fale o nome com os pontos.",
    duplicatePlayer: "Um jogador foi mencionado mais de uma vez.", missingScore: (name) => `Não entendi o valor de ${name}.`,
    noPlayers: "Ainda não há jogadores.", ranking: "Ranking", point: "ponto", points: "pontos",
  },
  share: { title: "Resultado da partida", heading: "Resultado da partida", roundsPlayed: (count) => `${count} ${count === 1 ? "rodada jogada" : "rodadas jogadas"}` },
};

const MESSAGE_SETS: Record<Locale, Messages> = { en: englishMessages, "pt-BR": portugueseMessages };

export function getMessages(locale: Locale): Messages {
  return MESSAGE_SETS[locale] ?? englishMessages;
}

export function detectInitialLocale(languages: readonly string[] = [...navigator.languages, navigator.language]): Locale {
  let stored: string | null = null;
  try {
    stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
  } catch {
    // The app still works when a browser blocks local storage.
  }
  if (SUPPORTED_LOCALES.includes(stored as Locale)) return stored as Locale;
  return languages.some((language) => language.toLocaleLowerCase().startsWith("pt")) ? "pt-BR" : "en";
}

type I18nValue = {
  locale: Locale;
  messages: Messages;
  setLocale: (locale: Locale) => void;
};

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(detectInitialLocale);
  const messages = getMessages(locale);

  const setLocale = useCallback((nextLocale: Locale) => {
    setLocaleState(nextLocale);
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, nextLocale);
    } catch {
      // Keep the in-memory choice for this session when storage is unavailable.
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = messages.meta.title;
    document.querySelector('meta[name="description"]')?.setAttribute("content", messages.meta.description);
  }, [locale, messages]);

  const value = useMemo(() => ({ locale, messages, setLocale }), [locale, messages, setLocale]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const value = useContext(I18nContext);
  if (!value) throw new Error("useI18n must be used within I18nProvider");
  return value;
}

