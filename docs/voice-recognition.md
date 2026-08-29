# Voice recognition / Reconhecimento de voz

## Comportamento / Behavior

**PT-BR:** O ContaPontos usa diretamente a API de reconhecimento de voz disponível no navegador (SpeechRecognition ou webkitSpeechRecognition). A voz serve para ditar nomes e pontuações; as ações persistentes continuam dependendo de confirmação manual.

**EN:** ContaPontos uses the browser’s available speech-recognition API directly (SpeechRecognition or webkitSpeechRecognition). Voice is used to dictate names and scores; persistent actions still require manual confirmation.

Cada toque cria uma sessão independente, mostra o resultado parcial e encerra a escuta quando a fala termina. Pontuações ditadas em toques sucessivos são mescladas no mesmo rascunho da rodada. / Each tap creates an independent session, displays interim results, and ends listening when speech finishes. Scores dictated in successive taps are merged into the same round draft.

- O parser aceita nome antes ou depois da pontuação, números em algarismos ou por extenso e conectores naturais como “ganhou”, “fez”, “marcou”, “scored”, “got”, “earned”, “for” e “para”. / The parser accepts the name before or after the score, digits or number words, and natural connectors such as “ganhou”, “fez”, “marcou”, “scored”, “got”, “earned”, “for”, and “para”.

## Notas de implementação / Implementation notes

- O idioma selecionado pela interface é passado ao reconhecimento como en-US ou pt-BR.
- Player names are supplied as recognition hints when the browser supports phrases; local ranking also helps resolve names and numbers.
- On iOS, a silent audio-session keeper and one-time microphone priming help the next tap start reliably after the previous session ends.
- Phantom sessions are detected when audio never starts after recognition reports onstart; teardown grace periods prevent overlapping sessions.
- iOS retries are limited and do not retry permission errors or a real no-speech result.
- The implementation does not use an embedded speech model, MediaRecorder, text-to-speech, or a custom transcription API.

## Limitações / Limitations

**PT-BR:** O suporte depende do navegador, do sistema operacional, da permissão do microfone e do ambiente seguro da página. O app não persiste nem envia áudio por conta própria, mas o navegador pode encaminhar o reconhecimento ao provedor integrado à plataforma.

**EN:** Support depends on the browser, operating system, microphone permission, and secure page context. The app does not persist or upload audio itself, but the browser may route recognition through the provider integrated into the platform.

Para testar o fluxo completo, use um navegador com suporte a Web Speech API e conceda permissão de microfone. / To test the full flow, use a browser with Web Speech API support and grant microphone permission.

## Código relacionado / Related code

- src/speech.ts — speech-recognition setup and transcript normalization;
- src/hooks/useVoiceConversation.ts — session lifecycle, retries, and draft integration;
- src/domain/voiceParser.ts — parsing names, scores, and voice commands;
- tests/e2e/voice-draft.spec.ts — end-to-end voice-draft coverage.

