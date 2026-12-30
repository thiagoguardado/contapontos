# ContaPontos

[Portuguese version](README.pt-BR.md)

ContaPontos is a mobile-first PWA for keeping score in board games, card games, and matches with friends. It has no custom backend, database, or persistent audio storage.

## Features

- add and review players with tap-to-talk voice input;
- dictate a round in multiple turns with an editable draft;
- manual editing, tied rankings, undo, and finish controls;
- multiple games stored on the device;
- result sharing with a clipboard fallback;
- installable PWA, offline access, and light, dark, and system themes.

## Voice dictation

Voice is used to dictate names and scores. Every persistent action requires manual confirmation.

Examples:

- Alex ten, Sam seven
- Alex ten, followed by Sam seven in a second turn

- Natural phrases also work: Fulano scored 129 points, Fulano got one hundred twenty-nine points, or 129 points for Fulano.
- You can mix the order and use one phrase per player; the draft still requires manual review and confirmation.

Recognition uses the browser speech API. Availability and behavior depend on the browser and operating system. Technical implementation notes are in [docs/voice-recognition.md](docs/voice-recognition.md).

## Data and privacy

On GitHub Pages, Cloudflare Web Analytics measures visits and performance without cookies. It skips Do Not Track and Global Privacy Control users. Game routes, scores, player names and audio are excluded.

Games are stored in the browser localStorage under the key score-tracker:state:v1. Language and theme preferences use separate keys. The app does not upload or persist audio itself, but speech processing may depend on the provider integrated into the browser. Clearing site data removes games and preferences.

## Development

Requires Node.js 22 or newer.

~~~bash
npm ci
npm run dev
~~~

Local validation:

~~~bash
npm test
npm run build
npx playwright install chromium
npm run test:e2e
~~~

The CI workflow in [.github/workflows/pages.yml](.github/workflows/pages.yml) runs the same checks before deployment.

## Project structure

~~~text
src/                    application code, pages, domain logic, and unit tests
tests/e2e/              Playwright end-to-end tests
public/                 PWA and favicon assets
assets/                 source artwork
scripts/                asset validation and conversion scripts
docs/                   implementation notes
.github/workflows/      GitHub Pages CI/CD
~~~

The source artwork is assets/icon-source.png. On Windows, use scripts/check-source.ps1 and scripts/convert-source.ps1 to validate and regenerate the tracked icons.

## Deployment

Pushing to main runs tests, builds the app, and deploys dist to GitHub Pages.

- GitHub Pages: https://thiagoguardado.github.io/contapontos/

## Support the project

If ContaPontos was useful:

- [Sponsor on GitHub Sponsors](https://github.com/sponsors/thiagoguardado)
- [Buy me a coffee](https://buymeacoffee.com/thiagoguardado)
- Support via Pix using the random key:

~~~text
c3786650-c84e-4fda-979f-bed9843ec978
~~~

## License

Distributed under the MIT License. See [LICENSE](LICENSE) for more information.
