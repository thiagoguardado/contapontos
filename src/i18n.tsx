import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { formatScore } from "./domain/scores";

export type Locale = "en" | "pt-BR";

export const LOCALE_STORAGE_KEY = "score-tracker:locale";
export const SUPPORTED_LOCALES: Locale[] = ["en", "pt-BR"];

export type Messages = typeof englishMessages;

const englishMessages = {
  meta: {
    title: "ContaPontos",
    description: "Keep score by voice or by hand in tabletop and card games.",
  },
  common: {
    language: "Language",
    theme: "Theme",
    system: "System",
    light: "Light",
    dark: "Dark",
    summer: "Summer",
    carnival: "Carnival",
    autumn: "Autumn",
    rain: "April Rain",
    coffee: "Coffee",
    junina: "June Festival",
    winter: "Winter",
    kites: "Kites",
    spring: "Spring",
    halloween: "Halloween",
    sunset: "Sunset",
    christmas: "Christmas",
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
    help: "Help",
    gotIt: "Got it",
    settings: "Settings",
    reorder: "Reorder players",
    done: "Done",
    moveUp: "Move up",
    moveDown: "Move down",
  },
  home: {
    tagline: "Keep score in tabletop games by voice or by hand.",
    resume: "Resume match",
    matchOptions: "Match options",
    tie: (total: number) => `Tied at ${formatScore(total, "en")}`,
    newGame: "New match",
    newGameSubtitle: "Set up players",
    savedOnDevice: "Saved on this device",
    history: "History",
    firstGame: "Your matches will be saved here",
    emptyDescription: "Start a match to keep score round by round.",
    storageError: "ContaPontos could not save on this device. Check browser storage and permissions.",
    inProgress: "In progress",
    finishedNoRounds: "Finished without rounds",
    winner: (name: string, total: number) => `${name} won with ${formatScore(total, "en")}`,
    gameSummary: (players: number, rounds: number) => `${players} ${players === 1 ? "player" : "players"} · ${rounds} ${rounds === 1 ? "round" : "rounds"}`,
    deleteGameConfirm: "Delete this match and all of its rounds? This cannot be undone.",
    deleteGameLabel: (date: string) => `Delete match from ${date}`,
    todayAt: (time: string) => `Today, ${time}`,
  },
  seasonal: {
    monthly: "Theme of the month",
    temporary: (theme: string) => `${theme} (seasonal)`,
    dismiss: "Dismiss theme notice",
    useSystem: "Use system theme",
    automatic: { title: (theme: string) => `${theme} theme is active`, description: (date: string) => `Applied through ${date}. Switch themes anytime.`, action: "Change theme" },
    available: { title: (theme: string) => `${theme} theme available`, description: (date: string) => `Try it through ${date}. Your usual theme comes back afterward.`, action: "Try theme" },
    trial: { title: (theme: string) => `Trying the ${theme} theme`, description: (date: string) => `Your usual theme comes back after ${date}.`, action: "Revert theme" },
  },
  footer: {
    developedBy: "Crafted with ♡ by Thiago Guardado",
    support: "Support",
    donate: "Found this helpful? Support my work",
    contact: "Contact",
    pix: "Pix",
    pixCopied: "Pix key copied",
    pixFailed: "Could not copy Pix key",
    share: "Share",
    shareCopied: "Link copied",
    shareFailed: "Could not share ContaPontos",
  },
  setup: {
    newGame: "New match",
    whoIsPlaying: "Who is playing?",
    setupHint: "Add at least two players to start.",
    optionalName: "Match name (optional)",
    matchNameExample: "E.g. Friday game night",
    voiceDescription: "Tap 🎤 → say names.",
    tellPlayers: "Dictate names",
    tellPlayersExample: "E.g.: Alex, Sam, Jordan",
    endConversation: "Tap to stop",
    voiceUnavailable: "Voice unavailable — use fields below.",
    voiceUnavailableLong: "Voice unavailable — add players below.",
    manualReview: "Players",
    players: "Players",
    playerNameLabel: (number: number) => `Player ${number} name`,
    removePlayerLabel: (number: number) => `Remove player ${number}`,
    namePlaceholder: "Name",
    addPlayer: "Add player",
    startGame: "Start match",
    needTwoUnique: "Enter at least two different names.",
    playersSpeech: (names: string[]) => `${names.length} players: ${names.join(", ")}.`,
    heardNames: (names: string[]) => `Heard: ${names.join(", ")}`,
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
    active: "Match in progress",
    match: "Match",
    savedRound: (count: number) => `Round ${count} saved`,
    roundTitle: (number: number) => `Round ${number}`,
    draftHint: "Tap a score to type or use − and +.",
    resumeDraft: "Resume round",
    discardDraft: "Discard",
    scoreLabel: (name: string) => `${name} score`,
    lastRound: "Last round",
    tiedLead: "Tied for first",
    winner: "Winner",
    editingResult: "Editing result",
    duplicateName: "That name is already in use.",
    emptyName: "Enter a player name.",
    finalResult: "Final result",
    ranking: "Ranking",
    rounds: "Rounds",
    players: "Players",
    roundCount: (count: number) => `${count} ${count === 1 ? "round" : "rounds"}`,
    currentRanking: "Current ranking",
    rankingOrder: "Ranking order",
    highestScoreWins: "Highest wins",
    lowestScoreWins: "Lowest wins",
    leading: "In the lead",
    noRounds: "No rounds yet",
    noRoundsDescription: "Add scores to see how the match unfolds.",
    editRoundLabel: (number: number) => `Edit round ${number}`,
    deleteRoundLabel: (number: number) => `Delete round ${number}`,
    deleteRoundConfirm: (number: number) => `Delete round ${number}? The ranking will be recalculated.`,
    playersNote: "Renaming keeps history.",
    editNameLabel: "Edit match name",
    nameInputLabel: "Match name",
    playerNameLabel: (name: string) => `${name} name`,
    removePlayerLabel: (name: string) => `Remove ${name}`,
    removePlayerConfirm: (name: string) => `Remove ${name}? This player's scores will be deleted from the match.`,
    newPlayer: "New player",
    addPlayer: "Add",
    shareResult: "Share result",
    stopEditing: "Stop editing",
    editResult: "Edit result",
    voiceUnavailable: "Voice unavailable in this browser",
    startVoice: "Dictate scores",
    stopVoice: "Stop listening",
    type: "Type scores",
    navigation: "Match navigation",
    finish: "Finish",
    finishConfirm: "Finish the match and lock the result?",
    finishWithDraft: "Finish the match? The scores in the open round will be discarded.",
    addRound: "Add round",
    editRound: "Edit round",
    manualEntry: "Manual entry",
    confirmRound: "Confirm round",
    roundLimit: "Each round score must be between -999,999 and 999,999.",
    totalLimit: "This score would put the total above the 999,999,999 limit.",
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
    idleMessage: "Tap and speak",
    idleExample: "E.g.: Alex 10, Sam 7",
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
    draftPaused: "Draft kept for this round.",
    roundCancelled: "Round cancelled. No scores were saved.",
    unknownGeneral: "I did not understand. Say each name with its score.",
    duplicatePlayer: "A player was mentioned more than once.",
    roundLimit: "Each round score must be between -999,999 and 999,999.",
    missingScore: (name: string) => `I did not understand ${name}'s score.`,
    noPlayers: "There are no players yet.",
    ranking: "Ranking",
    point: "point",
    points: "points",
  },
  help: {
    title: "How it works",
    intro: "",
    s1Title: "1. New match",
    s1Text: "Tap New match → add 2+ players. Say names on 🎤 or type.",
    s2Title: "2. Score",
    s2Text: "Tap 🎤 once → say “Alex 10, Sam 7”. Don’t hold — it stops by itself. Tap again to add missing scores. Check the draft, then Confirm.",
    s2Fallback: "Use Add round to type scores instead.",
    s3Title: "3. Follow the match",
    s3Text: "Ranking updates live. Edit rounds and players in their tabs. Tap Finish on the match card to end the game and share the result.",
    storage: "Games, language and theme are stored in this browser. Clearing site data deletes them.",
    privacy: "Privacy",
    speechPrivacy: "When you dictate, your browser or its speech provider may process your audio. ContaPontos does not save recordings.",
    analyticsPrivacy: "Cloudflare Web Analytics measures visits and performance without tracking cookies. It receives the page path and loading times. We exclude player names, scores and game IDs. We respect Global Privacy Control and Do Not Track.",
    privacyLink: "Cloudflare privacy policy",
    close: "Got it",
  },
  share: {
    title: "Match result",
    heading: "🏆 Match Result",
    roundsPlayed: (count: number) => `🎲 ${count} ${count === 1 ? "round played" : "rounds played"}`,
    callToAction: "Use ContaPontos → thiagoguardado.github.io/contapontos",
  },
};

const portugueseMessages: Messages = {
  meta: { title: "ContaPontos", description: "Marque pontos por voz ou digitando em jogos de mesa e baralho." },
  common: { language: "Idioma", theme: "Tema", system: "Sistema", light: "Claro", dark: "Escuro", summer: "Verão", carnival: "Carnaval", autumn: "Outono", rain: "Chuva de Abril", coffee: "Café", junina: "Festa Junina", winter: "Inverno", kites: "Pipas", spring: "Primavera", halloween: "Halloween", sunset: "Pôr do Sol", christmas: "Natal", english: "English", portuguese: "Português", close: "Fechar", back: "Voltar", home: "Início", cancel: "Cancelar", confirm: "Confirmar", add: "Adicionar", edit: "Editar", delete: "Excluir", manual: "Manual", byVoice: "Por voz", help: "Ajuda", gotIt: "Entendi", settings: "Configurações", reorder: "Reordenar jogadores", done: "Concluir", moveUp: "Mover para cima", moveDown: "Mover para baixo" },
  home: {
    tagline: "Marque pontos em jogos de mesa por voz ou digitando.", newGame: "Nova partida", newGameSubtitle: "Cadastre os jogadores", savedOnDevice: "Salvo neste aparelho", history: "Histórico",
    resume: "Retomar partida", matchOptions: "Opções da partida", tie: (total) => `Empate com ${formatScore(total, "pt-BR")} pontos`,
    firstGame: "Suas partidas ficam aqui", emptyDescription: "Comece uma partida para marcar os pontos de cada rodada.",
    storageError: "Não foi possível salvar neste aparelho. Verifique o espaço e as permissões do navegador.", inProgress: "Em andamento", finishedNoRounds: "Finalizado sem rodadas",
    winner: (name, total) => `${name} venceu com ${formatScore(total, "pt-BR")}`,
    gameSummary: (players, rounds) => `${players} ${players === 1 ? "jogador" : "jogadores"} · ${rounds} ${rounds === 1 ? "rodada" : "rodadas"}`,
    deleteGameConfirm: "Excluir esta partida e todas as suas rodadas? Essa ação não pode ser desfeita.", deleteGameLabel: (date) => `Excluir partida de ${date}`, todayAt: (time) => `Hoje, ${time}`,
  },
  seasonal: {
    monthly: "Tema do mês",
    temporary: (theme) => `${theme} (temporário)`,
    dismiss: "Fechar aviso de tema",
    useSystem: "Usar tema do sistema",
    automatic: { title: (theme) => `Tema ${theme} ativado`, description: (date) => `Aplicado até ${date}. Você pode trocar o tema quando quiser.`, action: "Trocar tema" },
    available: { title: (theme) => `Tema ${theme} disponível`, description: (date) => `Experimente até ${date}. Depois, seu tema habitual volta.`, action: "Experimentar tema" },
    trial: { title: (theme) => `Experimentando o tema ${theme}`, description: (date) => `Seu tema habitual volta depois de ${date}.`, action: "Reverter tema" },
  },
  footer: {
    developedBy: "Feito com ♡ por Thiago Guardado",
    support: "Apoie",
    donate: "Foi útil? Apoie meu trabalho",
    contact: "Contato",
    pix: "Pix",
    pixCopied: "Chave Pix copiada",
    pixFailed: "Não foi possível copiar a chave Pix",
    share: "Compartilhar",
    shareCopied: "Link copiado",
    shareFailed: "Não foi possível compartilhar o ContaPontos",
  },
  setup: {
    newGame: "Nova partida", whoIsPlaying: "Quem vai jogar?", voiceDescription: "Toque 🎤 → diga os nomes.",
    setupHint: "Adicione pelo menos dois jogadores para começar.", optionalName: "Nome da partida (opcional)", matchNameExample: "Ex.: Baralho de sexta",
    tellPlayers: "Ditar nomes", tellPlayersExample: "Ex.: Mário, Ana, João", endConversation: "Parar de ouvir",
    voiceUnavailable: "Voz indisponível — use os campos.", voiceUnavailableLong: "Voz indisponível — adicione abaixo.",
    manualReview: "Jogadores", players: "Jogadores", playerNameLabel: (number) => `Nome do jogador ${number}`, removePlayerLabel: (number) => `Remover jogador ${number}`,
    namePlaceholder: "Nome", addPlayer: "Adicionar jogador", startGame: "Começar partida", needTwoUnique: "Informe pelo menos dois nomes diferentes.",
    playersSpeech: (names) => `${names.length} jogadores: ${names.join(", ")}.`,
    heardNames: (names) => `Ouvi: ${names.join(", ")}`,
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
    active: "Em andamento", finalResult: "Resultado final", match: "Partida",
    savedRound: (count) => `Rodada ${count} salva`, roundTitle: (number) => `Rodada ${number}`, draftHint: "Toque num valor para digitar ou use − e +.", resumeDraft: "Retomar rodada", discardDraft: "Descartar", scoreLabel: (name) => `Pontos de ${name}`,
    lastRound: "Última rodada", tiedLead: "Empate na liderança", winner: "Vencedor", editingResult: "Editando resultado", duplicateName: "Já existe um jogador com esse nome.", emptyName: "Digite o nome do jogador.",
    ranking: "Ranking", rounds: "Rodadas", players: "Jogadores", roundCount: (count) => `${count} ${count === 1 ? "rodada" : "rodadas"}`, currentRanking: "Ranking atual", rankingOrder: "Ordem do ranking", highestScoreWins: "Maior vence", lowestScoreWins: "Menor vence", leading: "Na liderança",
    noRounds: "Nenhuma rodada ainda", noRoundsDescription: "Adicione os pontos para acompanhar a partida.", editRoundLabel: (number) => `Editar rodada ${number}`,
    deleteRoundLabel: (number) => `Excluir rodada ${number}`, deleteRoundConfirm: (number) => `Excluir a rodada ${number}? O ranking será recalculado.`,
    playersNote: "Renomear mantém histórico.", playerNameLabel: (name) => `Nome de ${name}`,
    editNameLabel: "Editar nome da partida", nameInputLabel: "Nome da partida",
    removePlayerLabel: (name) => `Remover ${name}`, removePlayerConfirm: (name) => `Remover ${name}? As pontuações desse jogador serão excluídas desta partida.`,
    newPlayer: "Novo jogador", addPlayer: "Adicionar", shareResult: "Compartilhar resultado", stopEditing: "Encerrar edição", editResult: "Editar resultado",
    voiceUnavailable: "Voz indisponível neste navegador", startVoice: "Ditar pontos", stopVoice: "Parar de ouvir", type: "Digitar pontos",
    navigation: "Navegação da partida", finish: "Finalizar", finishConfirm: "Finalizar a partida e fechar o placar?", finishWithDraft: "Finalizar a partida? Os pontos do rascunho serão descartados.", addRound: "Adicionar rodada", editRound: "Editar rodada",
    manualEntry: "Entrada manual", confirmRound: "Confirmar rodada", roundLimit: "Cada pontuação da rodada deve ficar entre -999.999 e 999.999.", totalLimit: "Essa pontuação ultrapassaria o limite total de 999.999.999.", toggleScoreSign: (name) => `Alternar o sinal da pontuação de ${name}`,
    pendingDraft: "Pontuações da rodada pendente", increaseScore: (name) => `Aumentar em um a pontuação de ${name}`, decreaseScore: (name) => `Diminuir em um a pontuação de ${name}`,
    resultCopied: "Resultado copiado", shareFailed: "Não foi possível compartilhar",
  },
  voice: {
    phase: { idle: "Pronto para ouvir", starting: "Ligando o microfone", listening: "Ouvindo", parsing: "Conferindo", error: "A voz precisa de atenção" },
    idleMessage: "Toque e fale",
    idleExample: "Ex.: Mário 10, Ana 7",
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
    roundSaved: "Rodada salva.", draftPaused: "Rascunho guardado para esta rodada.", roundCancelled: "Rodada descartada.",
    unknownGeneral: "Não entendi. Fale o nome com os pontos.",
    duplicatePlayer: "Um jogador foi mencionado mais de uma vez.", roundLimit: "Cada pontuação da rodada deve ficar entre -999.999 e 999.999.", missingScore: (name) => `Não entendi o valor de ${name}.`,
    noPlayers: "Ainda não há jogadores.", ranking: "Ranking", point: "ponto", points: "pontos",
  },
  help: { title: "Como funciona", intro: "", s1Title: "1. Nova partida", s1Text: "Toque em Nova partida e cadastre dois ou mais jogadores. Dite os nomes ou digite nos campos.", s2Title: "2. Lançar pontos", s2Text: "Toque em Ditar pontos e diga “Mário 10, Ana 7”. Você pode ditar em partes. Confira os valores e confirme a rodada.", s2Fallback: "Use Adicionar rodada para digitar os pontos.", s3Title: "3. Acompanhar", s3Text: "O ranking atualiza na hora. Edite rodadas e jogadores em suas abas. Toque em Finalizar no cartão da partida para encerrar e compartilhar o resultado.", storage: "Partidas, idioma e tema ficam neste navegador. Limpar os dados do site apaga essas informações.",
    privacy: "Privacidade",
    speechPrivacy: "Ao ditar, seu áudio pode ser processado pelo navegador ou pelo serviço de voz que ele usa. O ContaPontos não guarda gravações.",
    analyticsPrivacy: "O Cloudflare Web Analytics mede visitas e desempenho sem cookies de rastreamento. Recebe o caminho da página e tempos de carregamento. Excluímos nomes, pontos e identificadores de partidas. Respeitamos Global Privacy Control e Do Not Track.",
    privacyLink: "Política de privacidade da Cloudflare", close: "Entendi" },
  share: { title: "Resultado da Partida", heading: "🏆 Resultado da Partida", roundsPlayed: (count) => `🎲 ${count} ${count === 1 ? "rodada jogada" : "rodadas jogadas"}`, callToAction: "Use ContaPontos → thiagoguardado.github.io/contapontos" },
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
  const currentLanguage = languages[0]?.toLocaleLowerCase();
  if (currentLanguage?.startsWith("pt")) return "pt-BR";
  return "en";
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
