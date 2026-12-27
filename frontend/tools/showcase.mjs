// Lista de jogos do README. Rodar quando os jogos mudarem.
// BANNER=1 refaz os banners do repositório e de quem compartilha o link. Eles não dependem dos jogos nem da quantidade
// deles: só mudam com a marca, e o do repositório também precisa ser enviado de novo ao GitHub, à mão.
// SCREENSHOTS=<pasta com as capturas do check:party em pt> refaz também a galeria.
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { GAMES, TAGS_OF } from '@muvuki/shared';
import { KINDS } from '../projects/site/games.mjs';
import { SITE } from '../projects/site/texts.mjs';
import { currentChromium, openBrowser } from './browser.mjs';

const IMAGES = 'projects/site/images';
const DOCS = '../docs/images';
const README = '../README.md';
/** Etapa de cada jogo mostrada na galeria do README. */
const GALLERY = [
  'race-moving',
  'tycoon-moving',
  'conquest-playing',
  'domino-playing',
  'detective-moving',
  'groups-playing',
  'queens-reveal',
  'suns-reveal',
  'sumo-running',
];

/** Ícones do banner. Lista fixa, para ele não mudar a cada jogo novo. */
const BANNER_ICONS = [
  'boss',
  'taps',
  'word',
  'suns',
  'math',
  'escape',
  'tycoon',
  'race',
  'rps',
  'duel',
  'telephone',
  'tune',
  'bluff',
];

const TAGLINES = {
  pt: ['Jogos de festa grátis', 'para jogar com os amigos'],
  en: ['Free party games', 'to play with friends'],
  es: ['Juegos de fiesta gratis', 'para jugar con amigos'],
};

const TYPES = {
  svg: 'image/svg+xml',
  webp: 'image/webp',
  png: 'image/png',
  woff2: 'font/woff2',
};
const embed = async (file) =>
  `data:${TYPES[file.split('.').at(-1)]};base64,${await readFile(file, 'base64')}`;

const unit = (value) => `calc(var(--shy-responsive-unit) * ${value})`;
const icons = await Promise.all(BANNER_ICONS.map((id) => embed(`projects/client/games/${id}.svg`)));
const logo = await embed('projects/brand/icons/logo.svg');
const font = await embed('projects/brand/fonts/Fredoka-Variable.woff2');

async function banner(language, width, height) {
  const [screen, device] = await Promise.all(
    ['screen', 'race'].map((name) => embed(`${IMAGES}/${language}-${name}.webp`)),
  );
  const [first, second] = TAGLINES[language];
  return `<!doctype html><meta charset="utf-8" /><style>
    @font-face { font-family: Fredoka; src: url(${font}); font-weight: 300 700; }
    :root { --shy-responsive-unit: 1px; }
    body {
      position: relative; width: ${unit(width)}; height: ${unit(height)};
      margin-top: 0; margin-right: 0; margin-bottom: 0; margin-left: 0;
      overflow-x: hidden; overflow-y: hidden; color: #ffffff; font-family: Fredoka; background-color: #140a18;
      background-image: radial-gradient(circle at 8% 0%, #8a1d5c, transparent 48%), radial-gradient(circle at 96% 100%, #3b2a8c, transparent 52%);
    }
    img, .text, .icons { position: absolute; }
    .logo { top: ${unit(44)}; left: ${unit(56)}; width: ${unit(120)}; }
    .text { top: ${unit(168)}; left: ${unit(56)}; }
    h1, p { margin-top: 0; margin-right: 0; margin-bottom: 0; margin-left: 0; }
    h1 { font-size: ${unit(112)}; font-weight: 700; line-height: 1; }
    p { margin-top: ${unit(20)}; font-size: ${unit(35)}; font-weight: 500; line-height: 1.2; }
    .screen {
      top: ${unit(56)}; right: ${unit(-56)}; width: ${unit(690)};
      border-top-left-radius: ${unit(20)}; border-bottom-left-radius: ${unit(20)};
      box-shadow: 0 0 0 ${unit(5)} #5b4a63, 0 ${unit(24)} ${unit(60)} #000000;
    }
    .device {
      top: ${unit(104)}; right: ${unit(462)}; height: ${unit(370)};
      border-top-left-radius: ${unit(20)}; border-top-right-radius: ${unit(20)};
      border-bottom-right-radius: ${unit(20)}; border-bottom-left-radius: ${unit(20)};
      box-shadow: 0 0 0 ${unit(5)} #ff2f92, 0 ${unit(20)} ${unit(50)} #000000;
    }
    .icons {
      right: ${unit(44)}; bottom: ${unit(24)}; left: ${unit(44)}; display: grid;
      grid-template-columns: repeat(13, ${unit(70)}); justify-content: space-between;
    }
    .icons img { position: static; width: ${unit(70)}; }
  </style>
  <img class="logo" src="${logo}" />
  <div class="text"><h1>Muvuki</h1><p>${first}<br />${second}</p></div>
  <img class="screen" src="${screen}" /><img class="device" src="${device}" />
  <div class="icons">${icons.map((icon) => `<img src="${icon}" />`).join('')}</div>`;
}

const page = await openBrowser({ name: 'showcase', ...currentChromium() });
/** Abre o HTML no tamanho pedido e grava a imagem. */
async function draw(html, width, height, file, format, quality) {
  await page.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await page.evaluate(
    `document.open(); document.write(${JSON.stringify(html)}); document.close();`,
  );
  await page.waitFor(
    `document.readyState === 'complete' && document.fonts.status === 'loaded' && [...document.images].every((image) => image.complete && image.naturalWidth)`,
  );
  await page.evaluate('document.fonts.ready.then(() => true)');
  const { data } = await page.send('Page.captureScreenshot', { format, quality });
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, Buffer.from(data, 'base64'));
}

try {
  if (process.env.BANNER) {
    for (const language of Object.keys(SITE))
      // JPEG abaixo de 300 kB: o WhatsApp ignora imagens grandes.
      await draw(
        await banner(language, 1200, 630),
        1200,
        630,
        `${IMAGES}/${language}-share.jpg`,
        'jpeg',
        88,
      );
    await draw(await banner('pt', 1280, 640), 1280, 640, `${DOCS}/banner.jpg`, 'jpeg', 90);
  }

  const shots = process.env.SCREENSHOTS;
  if (shots) {
    const files = await readdir(shots, { recursive: true });
    for (const stage of GALLERY) {
      const file = files.filter((name) => name.endsWith(`-${stage}-panel.png`)).at(-1);
      if (!file) throw new Error(`No screenshot of ${stage}`);
      const html = `<style>body { margin-top: 0; margin-right: 0; margin-bottom: 0; margin-left: 0; } img { display: block; width: 100%; }</style><img src="${await embed(join(shots, file))}" />`;
      await draw(html, 960, 540, `${DOCS}/${stage.split('-')[0]}.webp`, 'webp', 82);
    }
  }
} finally {
  await page.close();
}

const { app, kinds } = SITE.pt;
const row = ({ id, minPlayers }) =>
  `| <img src="frontend/projects/client/games/${id}.svg" alt="" width="40" /> | **${app.games[id].name}** | ${app.games[id].description} | ${minPlayers === 1 ? '1 ou mais' : `${minPlayers} ou mais`} |`;
const lists = KINDS.map((kind) => {
  const games = GAMES.filter(({ id }) => TAGS_OF[id][0] === kind);
  return `<details>
<summary><b>${kinds[kind][0]}</b> (${games.length})</summary>

| | Jogo | Como é | Jogadores |
|---|---|---|---|
${games.map(row).join('\n')}

</details>`;
});
const readme = await readFile(README, 'utf8');
await writeFile(
  README,
  readme.replace(
    /(<!-- jogos -->\n)[^]*?(<!-- \/jogos -->)/,
    (_, start, end) =>
      `${start}\n**${GAMES.length} jogos**, com nome e regras em três idiomas:\n\n${lists.join('\n\n')}\n\n${end}`,
  ),
);
console.log('Showcase ready');
