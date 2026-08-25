# ContaPontos · Tally

A mobile-first, voice-first PWA for keeping score at the table — board games, card games, and anything you play with friends. No backend, database, remote AI, analytics, or persistent audio storage.

> **PT-BR:** `ContaPontos` · **EN:** `Tally` — o mesmo app, placar por voz para jogos de mesa e baralho.

The app is English-first and currently includes Brazilian Portuguese. On first use it follows the browser language, falls back to English, and remembers a manual language choice across sessions. Voice recognition and commands always follow the selected app language.

## Features

- add and review players with tap-to-talk voice input;
- dictate a round in parts — each tap merges the newly mentioned scores into the pending draft;
- edit the pending draft by voice, by typing, or with ± steppers before confirming;
- complete manual entry and editing as a fallback — confirm, cancel, ranking, undo, and finish are all buttons;
- multiple games stored on the device;
- rankings recalculated from rounds, including shared positions for ties;
- native result sharing with clipboard fallback;
- on-device speech recognition via the platform Web Speech API (no model download, no transcription API calls);
- tap-to-talk with live interim transcript; every turn ends on its own — no button holding required;
- installable PWA with offline access to the manual app and saved data;
- monochrome, text-only interface with no decorative images or in-app icons.
- system, light, and dark themes with a persistent manual preference.

No persistent action is applied until it is confirmed. Short voice turns exist only in memory while they are recognized and are never persisted or uploaded. All feedback is visual — the app does not use text-to-speech narration.

## Development

Requires Node.js 22 or newer.

```bash
npm install
npm run dev
```

Validation:

```bash
npm test
npm run build
npm run test:e2e
```

## Voice dictation

Voice is used only to dictate names and scores — every other action (confirm, cancel, ranking, undo, finish, corrections) is manual: buttons, editable fields, and the round history.

English examples:

- `Alex ten, Sam seven` — full round
- `Alex ten` — partial dictation; tap the mic again and say `Sam seven`

Portuguese examples:

- `Alex dez, Sam sete`
- `Alex dez` — ditado parcial; toque no microfone e diga `Sam sete`

After each tap the recognized scores appear as an editable draft (type or use the ± steppers), and confirming is always a button press.

## Voice recognition (native — iOS PWA hardened)

The app uses the platform `SpeechRecognition` / `webkitSpeechRecognition` directly — no `AudioWorklet`, `MediaRecorder`, Transformers.js, Whisper model, speech synthesis, or transcription API. The previous offline Whisper path was removed for speed/quality, but the iPhone failure (“1st tap works with orange dot, 2nd tap shows Dynamic Island mic but no orange dot and `no-speech`/`aborted`”) persists on stable iOS because of **WebKit bug 317741** (“Speech recognition microphone source should keep its audio session active while capturing”, fixed in STP 248 2026-06-26, not yet in stable iOS 18/26).

Architecture that correctly works around the bug (verified against WICG/web-speech-api#96 and SO 79991991):

- **Persistent AVAudioSession keeper** — a silent `AudioContext` (`OscillatorNode` → `GainNode(0.0001)` → `destination`) plus a looping silent `<audio>` (`data:audio/wav` 44 bytes, `volume=0.001`, `playsinline`) started on the first user gesture and resumed on `visibilitychange`. This is the same keeper the former `AudioWorklet` pipeline used; without it the session deactivates between turns and the 2nd `start()` becomes a phantom session (mic icon but no orange dot).
- **One-time `getUserMedia({audio:true})` priming on iOS only** — right before the first `start()`, await `getUserMedia` then immediately `track.stop()` (120 ms). Only once; doing it on every retry adds churn. On non-iOS/jsdom it is skipped so `npm test` stays green.
- **Tap-to-talk with one fresh `SpeechRecognition` per tap, never reused** — a tap (user gesture) warms the keeper and calls `recognition.start()` inside the same gesture chain. The turn ends by itself when the user stops talking, or when they tap the mic again; `interimResults=true` streams partial text while listening.
- **Phantom-session detection** — if `onaudiostart` never fires within 1.8 s after `onstart`, the session is the bug’s phantom (Dynamic Island mic without orange dot); it is aborted as `phantom-audio-start` and retried. Without this the app would hang 10 s until `timed-out`.
- **Full teardown with grace timers** — `stop()`/`abort()` + `750 ms` + `250 ms` fallback so the next `start()` never collides with a still-releasing session.
- **Escalating auto-retry (iOS only)** — phantom or `network` failures are retried up to 4 times with delays `[0, 350, 1000, 2100] ms` (SO 79991991). Permission/user-cancel errors (`not-allowed`, `aborted`) are never retried. Real `no-speech` (with `onaudiostart`) is surfaced as `noVoice` instead of retried.
- **One utterance per tap** — each tap yields exactly one transcript, which is parsed on its own; scores dictated across several taps are merged into the same pending draft.

The selected app language (`en-US` / `pt-BR`) is passed as `recognition.lang`. Player names are supplied as `maxAlternatives=5` hints (`preferredPhrases`) and re-ranked locally (`preferredTranscript()` in `src/speech.ts`) for better name/number accuracy.

The required device flow is:

1. tap the voice button (a user gesture);
2. say scores or a command while interim text appears; the turn ends on its own;
3. review the editable draft — type, use the ± steppers, or tap the mic again to dictate the remaining players;
4. press `Confirm` (or say `confirm`) to save the round and see the updated ranking.

## Data

Games are stored in `localStorage` under `score-tracker:state:v1`. Language and theme preferences are stored separately under `score-tracker:locale` and `score-tracker:theme`. Data is not synchronized between devices or separate browser storage contexts. Clearing site data removes the game history and preferences.

## Deployment

Live: **https://thiagoguardado.github.io/contapontos/** · futuro: **https://contapontos.app** (via `public/CNAME`).

The workflow at `.github/workflows/pages.yml` tests, builds, and deploys `dist` to GitHub Pages after every push to `main`. Renamed from `score-tracker` → `contapontos` (old URL redirects).
