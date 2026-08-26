# ContaPontos

[![Build and deploy](https://github.com/thiagoguardado/contapontos/actions/workflows/pages.yml/badge.svg)](https://github.com/thiagoguardado/contapontos/actions/workflows/pages.yml)

## Sobre / About

**PT-BR:** ContaPontos é uma PWA mobile-first para marcar pontos em jogos de mesa, cartas e partidas entre amigos. O app funciona sem backend próprio, banco de dados, analytics ou armazenamento persistente de áudio.

**EN:** ContaPontos is a mobile-first PWA for keeping score in board games, card games, and matches with friends. It has no custom backend, database, analytics, or persistent audio storage.

O idioma é escolhido automaticamente pelo navegador e pode ser alterado manualmente entre português do Brasil e inglês. / The app follows the browser language on first use and supports a persistent manual choice between Brazilian Portuguese and English.

## Recursos / Features

**PT-BR**

- cadastro e revisão de jogadores por toque e voz;
- lançamento de rodadas em várias etapas, com rascunho editável;
- edição manual, ranking com empates, desfazer e encerramento;
- histórico de várias partidas salvo no dispositivo;
- compartilhamento do resultado com fallback para clipboard;
- PWA instalável, acesso offline e temas claro, escuro e sistema.

**EN**

- add and review players with tap-to-talk voice input;
- dictate a round in multiple turns with an editable draft;
- manual editing, tied rankings, undo, and finish controls;
- multiple games stored on the device;
- result sharing with a clipboard fallback;
- installable PWA, offline access, and light, dark, and system themes.

## Ditado de voz / Voice dictation

**PT-BR:** A voz é usada para ditar nomes e pontuações. Todas as ações persistentes exigem confirmação manual. Exemplos: Alex dez, Sam sete ou, em partes, Alex dez e depois Sam sete.

**EN:** Voice is used to dictate names and scores. Every persistent action requires manual confirmation. Examples: Alex ten, Sam seven, or in separate turns Alex ten followed by Sam seven.

O reconhecimento usa a API de voz do navegador; a disponibilidade e o comportamento dependem do navegador e do sistema operacional. / Recognition uses the browser’s speech API; availability and behavior depend on the browser and operating system. Technical implementation notes are in [docs/voice-recognition.md](docs/voice-recognition.md).

## Dados e privacidade / Data and privacy

**PT-BR:** As partidas ficam no localStorage do navegador, sob a chave score-tracker:state:v1. Preferências de idioma e tema ficam separadas. O app não envia nem persiste áudio por conta própria; o processamento do reconhecimento pode depender do provedor integrado ao navegador. Limpar os dados do site apaga partidas e preferências.

**EN:** Games are stored in the browser’s localStorage under score-tracker:state:v1; language and theme preferences use separate keys. The app does not upload or persist audio itself, but speech processing may depend on the provider integrated into the browser. Clearing site data removes games and preferences.

## Desenvolvimento / Development

Requer Node.js 22 ou mais recente. / Requires Node.js 22 or newer.

~~~bash
npm ci
npm run dev
~~~

Validação local / Local validation:

~~~bash
npm test
npm run build
npx playwright install chromium
npm run test:e2e
~~~

O script de CI em [.github/workflows/pages.yml](.github/workflows/pages.yml) executa os mesmos testes antes de publicar. / The CI workflow runs the same checks before deploying.

## Estrutura / Project structure

~~~text
src/                    application code, pages, domain logic, and unit tests
tests/e2e/              Playwright end-to-end tests
public/                 PWA and favicon assets
assets/                 source artwork
scripts/                asset validation and conversion scripts
docs/                   implementation notes
.github/workflows/      GitHub Pages CI/CD
~~~

O arquivo assets/icon-source.png é a fonte dos ícones. Para regenerá-los no Windows, use scripts/check-source.ps1 e scripts/convert-source.ps1. / The source artwork is converted into the tracked PWA and favicon assets by those PowerShell scripts.

## Publicação / Deployment

O push para main executa testes, build e publicação do conteúdo de dist no GitHub Pages. / Pushing to main runs tests, builds the app, and deploys dist to GitHub Pages.

- GitHub Pages: https://thiagoguardado.github.io/contapontos/

## Licença / License

Nenhuma licença open source foi definida ainda. / No open-source license has been defined yet. Add one before granting reuse rights.
