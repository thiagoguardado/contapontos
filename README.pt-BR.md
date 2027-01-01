# ContaPontos

[English version](README.md)

ContaPontos é uma PWA mobile-first para marcar pontos em jogos de mesa, cartas e partidas entre amigos. O app funciona sem backend próprio, banco de dados ou armazenamento persistente de áudio.

## Recursos

- cadastro e revisão de jogadores por toque e voz;
- lançamento de rodadas em várias etapas, com rascunho editável;
- edição manual, ranking com empates, desfazer e encerramento;
- histórico de várias partidas salvo no dispositivo;
- compartilhamento do resultado com fallback para clipboard;
- O manifesto oferece prévias de instalação e atalhos para Nova partida e Histórico nos navegadores compatíveis. As capturas de exemplo ficam fora do cache offline.
- PWA instalável, acesso offline e temas claro, escuro e sistema.

## Ditado de voz

A voz é usada para ditar nomes e pontuações. Todas as ações persistentes exigem confirmação manual.

Exemplos:

- Alex dez, Sam sete
- Alex dez, seguido de Sam sete em um segundo toque

- Frases naturais também funcionam: Fulano ganhou 129 pontos, Fulano fez cento e vinte e nove pontos ou 129 pontos para Fulano.
- Você pode misturar a ordem e falar uma frase por jogador; o rascunho continua exigindo revisão e confirmação manual.

O reconhecimento usa a API de voz do navegador; a disponibilidade e o comportamento dependem do navegador e do sistema operacional. As notas técnicas estão em [docs/voice-recognition.md](docs/voice-recognition.md).

## Dados e privacidade

No GitHub Pages, o Cloudflare Web Analytics mede acessos e desempenho sem cookies. A medição respeita Do Not Track e Global Privacy Control e exclui rotas das partidas, pontos, nomes e áudio.

As partidas ficam no localStorage do navegador, sob a chave score-tracker:state:v1. Preferências de idioma e tema ficam separadas. O app não envia nem persiste áudio por conta própria; o processamento do reconhecimento pode depender do provedor integrado ao navegador. Limpar os dados do site apaga partidas e preferências.

## Desenvolvimento

Requer Node.js 22 ou mais recente.

~~~bash
npm ci
npm run dev
~~~

Validação local:

~~~bash
npm test
npm run build
npx playwright install chromium
npm run test:e2e
~~~

O workflow em [.github/workflows/pages.yml](.github/workflows/pages.yml) executa os mesmos testes antes da publicação.

## Estrutura do projeto

~~~text
src/                    código da aplicação, páginas, domínio e testes unitários
tests/e2e/              testes end-to-end com Playwright
public/                 assets da PWA e favicons
assets/                 arte fonte
scripts/                validação e conversão de assets
docs/                   notas de implementação
.github/workflows/      CI/CD do GitHub Pages
~~~

O arquivo fonte dos ícones é assets/icon-source.png. No Windows, use scripts/check-source.ps1 e scripts/convert-source.ps1 para validar e regenerar os ícones rastreados.

## Publicação

Cada push para main executa os testes, gera o build e publica dist no GitHub Pages.

- GitHub Pages: https://thiagoguardado.github.io/contapontos/

## Apoie o projeto

Se o ContaPontos foi útil:

- [Patrocine no GitHub Sponsors](https://github.com/sponsors/thiagoguardado)
- [Compre um café via Buy Me a Coffee](https://buymeacoffee.com/thiagoguardado)
- Apoie via Pix usando a chave aleatória:

~~~text
c3786650-c84e-4fda-979f-bed9843ec978
~~~

## Licença

Distribuído sob a licença MIT. Consulte o arquivo [LICENSE](LICENSE) para obter mais informações.
