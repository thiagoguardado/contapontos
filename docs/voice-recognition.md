# Voice recognition

## Behavior

ContaPontos uses the browser’s available speech-recognition API directly (`SpeechRecognition` or `webkitSpeechRecognition`). Voice is used to dictate names and scores; persistent actions still require manual confirmation.

Microphone access is requested when the user chooses to dictate. Each dictation displays interim results and ends when speech finishes or the user taps Stop listening. Scores dictated in successive taps are merged into the same round draft, where the user can edit values before confirming.

- The parser accepts the name before or after the score, digits or number words, and natural connectors such as “ganhou”, “fez”, “marcou”, “scored”, “got”, “earned”, “for”, and “para”.

## Implementation notes

- The language selected in the interface is passed to recognition as `en-US` or `pt-BR`.
- Player names are supplied as recognition hints when the browser supports phrases; local ranking also helps resolve names and numbers.
- On iOS, a silent audio-session keeper and one-time microphone priming help the next tap start reliably after the previous session ends.
- Phantom sessions are detected when audio never starts after recognition reports `onstart`; teardown grace periods prevent overlapping sessions.
- iOS retries are limited and do not retry permission errors or a real no-speech result.
- The implementation does not use an embedded speech model, `MediaRecorder`, text-to-speech, or a custom transcription API.

## Limitations

Support depends on the browser, operating system, microphone permission, and secure page context. The app does not persist or upload audio itself, but the browser may route recognition through the provider integrated into the platform.

To test the complete flow, use a browser with Web Speech API support and grant microphone permission.

## Related code

- `src/speech.ts` — speech-recognition setup and transcript normalization;
- `src/hooks/useVoiceConversation.ts` — session lifecycle, retries, and draft integration;
- `src/domain/voiceParser.ts` — parsing names, scores, and voice commands;
- `tests/e2e/voice-draft.spec.ts` — end-to-end voice-draft coverage.
