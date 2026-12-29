// Monta as páginas do site público. Sem JavaScript: quem busca, humano ou robô, recebe o texto inteiro no HTML.
import { GAMES, LIMITS, TAGS_OF } from '@muvuki/shared';
import { GAME_PAGES, KINDS } from './games.mjs';
import { CHANGELOG } from './changelog.mjs';
import { SITE } from './texts.mjs';
import { SITE_PAGES } from '../client/src/site-pages.ts';

export const ORIGIN = 'https://muvuki.party';
const LANGUAGES = Object.keys(SITE);
/** Para quem fala outro idioma. */
const DEFAULT_LANGUAGE = 'en';
const RELATED = 6;

const escape = (text) =>
  String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

/** "Quem é mais..." vira "quem-e-mais". */
export const slugOf = (name) =>
  name
    .normalize('NFD')
    .replace(/\p{Mn}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const homePath = (key) => `/${SITE[key].path}`;
const changelogPath = (key) => `/${SITE[key].path}${SITE[key].changelog.path}`;
const gamePath = (key, id) =>
  `/${SITE[key].path}${SITE[key].games}/${slugOf(SITE[key].app.games[id].name)}`;

function layout({ key, title, description, pathOf, data, body, isMissing = false }) {
  const site = SITE[key];
  const url = ORIGIN + pathOf(key);
  const links = isMissing
    ? '<meta name="robots" content="noindex" />'
    : [
        `<link rel="canonical" href="${url}" />`,
        ...LANGUAGES.map(
          (item) =>
            `<link rel="alternate" hreflang="${SITE[item].language}" href="${ORIGIN}${pathOf(item)}" />`,
        ),
        `<link rel="alternate" hreflang="x-default" href="${ORIGIN}${pathOf(DEFAULT_LANGUAGE)}" />`,
      ].join('\n    ');
  // Dentro de <script>, só `<` precisa de escape.
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': data }).replaceAll(
    '<',
    '\\u003c',
  );
  return `<!doctype html>
<html lang="${site.language}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <title>${escape(title)}</title>
    <meta name="description" content="${escape(description)}" />
    <meta name="theme-color" content="#100813" />
    ${links}
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Muvuki" />
    <meta property="og:title" content="${escape(title)}" />
    <meta property="og:description" content="${escape(description)}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:locale" content="${{ pt: 'pt_BR', en: 'en_US', es: 'es_ES' }[key]}" />
    <meta property="og:image" content="${ORIGIN}/images/${key}-share.jpg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${escape(site.title)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <link rel="icon" sizes="32x32" href="/favicon.ico" />
    <link rel="icon" type="image/svg+xml" href="/logo.svg" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <link rel="preload" href="/fonts/Fredoka-Variable.woff2" as="font" type="font/woff2" crossorigin />
    <link rel="stylesheet" href="/site.css" />
    ${data ? `<script type="application/ld+json">${json}</script>` : ''}
  </head>
  <body>
    <header class="top">
      <a class="logo keep-motion" href="${homePath(key)}"><img src="/logo.svg" alt="" width="48" height="48" /> Muvuki <small>${CHANGELOG[0].version}</small></a>
      <nav class="sections">
        ${['how', 'games', 'questions'].map((id, index) => `<a class="keep-motion" href="${homePath(key)}#${id}">${escape(site.nav[index])}</a>`).join('\n        ')}
        <a class="keep-motion" href="${changelogPath(key)}">${escape(site.changelog.title)}</a>
      </nav>
      <nav class="languages" aria-label="${escape(site.languages)}">
        ${LANGUAGES.map((item) => `<a class="keep-motion" href="${pathOf(item)}" hreflang="${SITE[item].language}" lang="${SITE[item].language}"${item === key ? ' aria-current="true"' : ''} aria-label="${SITE[item].label}" title="${SITE[item].label}"><img src="/flags/${item}.svg" alt="" width="32" height="32" /></a>`).join('\n        ')}
      </nav>
    </header>
    <nav class="menu" aria-label="${escape(site.app.menu)}">
      ${SITE_PAGES.map(({ id, link, icon }) => `<a class="keep-motion" href="/play${link}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icon}" /></svg>${escape(site.app.pages[id])}</a>`).join('\n      ')}
    </nav>
    <main>
${body}
    </main>
    <footer>
      <p>${escape(site.footer)} <a href="${changelogPath(key)}">${escape(site.changelog.title)}</a> · <a href="https://github.com/shyland-dev/muvuki">${escape(site.source)}</a></p>
    </footer>
  </body>
</html>
`;
}

const buttons = (site) => `<p class="actions">
          <a class="button devices keep-motion" href="/play/new">${escape(site.withoutPanel)}</a>
          <a class="button screen keep-motion" href="/panel/">${escape(site.onPanel)}</a>
        </p>`;

const card = (key, id) => {
  const { name, description } = SITE[key].app.games[id];
  return `<li><a class="keep-motion" href="${gamePath(key, id)}">
            <img src="/game-icons/${id}.svg" alt="" width="48" height="48" loading="lazy" />
            <strong>${escape(name)}</strong>
            <span>${escape(description)}</span>
          </a></li>`;
};

const publisher = { '@type': 'Organization', '@id': `${ORIGIN}/#publisher`, name: 'SHYLAND DEV' };
const offers = { '@type': 'Offer', price: 0, priceCurrency: 'BRL' };

function home(key) {
  const site = SITE[key];
  const count = GAMES.length;
  const faq = site.faq(count);
  const shot = (name, index, width, height) =>
    `<img class="${name}" src="/images/${key}-${name}.webp" alt="${escape(site.shots[index])}" width="${width}" height="${height}" />`;
  return layout({
    key,
    title: site.title,
    description: site.description(count),
    pathOf: homePath,
    data: [
      publisher,
      {
        '@type': 'WebSite',
        '@id': `${ORIGIN}/#site`,
        name: 'Muvuki',
        url: `${ORIGIN}/`,
        inLanguage: LANGUAGES.map((item) => SITE[item].language),
        publisher: { '@id': publisher['@id'] },
      },
      {
        '@type': ['WebApplication', 'VideoGame'],
        '@id': `${ORIGIN}/#app`,
        name: 'Muvuki',
        url: ORIGIN + homePath(key),
        description: site.description(count),
        image: `${ORIGIN}/images/${key}-share.jpg`,
        applicationCategory: 'GameApplication',
        operatingSystem: 'Any',
        browserRequirements: 'HTML5',
        gamePlatform: ['TV', 'Mobile', 'Tablet', 'PC'],
        playMode: ['MultiPlayer', 'CoOp', 'SinglePlayer'],
        numberOfPlayers: {
          '@type': 'QuantitativeValue',
          minValue: 1,
          maxValue: LIMITS.playersPerRoom,
        },
        inLanguage: LANGUAGES.map((item) => SITE[item].language),
        isAccessibleForFree: true,
        offers,
        publisher: { '@id': publisher['@id'] },
      },
      {
        '@type': 'ItemList',
        name: site.gamesTitle(count),
        numberOfItems: count,
        itemListElement: GAMES.map(({ id }, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: site.app.games[id].name,
          url: ORIGIN + gamePath(key, id),
        })),
      },
      {
        '@type': 'FAQPage',
        mainEntity: faq.map(([question, answer]) => ({
          '@type': 'Question',
          name: question,
          acceptedAnswer: { '@type': 'Answer', text: answer },
        })),
      },
    ],
    body: `      <section class="hero">
        <div>
          <h1>${escape(site.h1)}</h1>
          <p class="lead">${escape(site.lead(count))}</p>
          ${buttons(site)}
        </div>
        <div class="shots">
          ${shot('screen', 0, 1280, 720)}
          ${shot('race', 1, 540, 960)}
          ${shot('maze', 2, 540, 960)}
        </div>
      </section>
      <section id="how">
        <h2>${escape(site.howTitle)}</h2>
        <div class="columns">
          ${site.how
            .map(
              ([title, steps]) => `<div class="panel">
            <h3>${escape(title)}</h3>
            <ol>
              ${steps.map((step) => `<li>${escape(step)}</li>`).join('\n              ')}
            </ol>
          </div>`,
            )
            .join('\n          ')}
        </div>
      </section>
      <section id="games">
        <h2>${escape(site.gamesTitle(count))}</h2>
        ${KINDS.map(
          (kind) => `<h3>${escape(site.kinds[kind][0])}</h3>
        <p>${escape(site.kinds[kind][1])}</p>
        <ul class="cards">
          ${GAMES.filter(({ id }) => TAGS_OF[id][0] === kind)
            .map(({ id }) => card(key, id))
            .join('\n          ')}
        </ul>`,
        ).join('\n        ')}
      </section>
      <section>
        <h2>${escape(site.featuresTitle)}</h2>
        <div class="columns three">
          ${site.features.map(([title, text]) => `<div class="panel"><h3>${escape(title)}</h3><p>${escape(text)}</p></div>`).join('\n          ')}
        </div>
      </section>
      <section id="questions">
        <h2>${escape(site.faqTitle)}</h2>
        ${faq.map(([question, answer]) => `<h3>${escape(question)}</h3>\n        <p>${escape(answer)}</p>`).join('\n        ')}
      </section>
      <section class="closing">
        ${buttons(site)}
      </section>`,
  });
}

function gamePage(key, game) {
  const site = SITE[key];
  const { id, minPlayers, humansOnly, rules } = game;
  const { name, description } = site.app.games[id];
  const [kind] = TAGS_OF[id];
  const about = GAME_PAGES[id];
  const text = about[LANGUAGES.indexOf(key)];
  const facts = [
    [site.players, site.playersValue(minPlayers)],
    [site.type, site.kinds[kind][0]],
    rules.seconds && [site.turn, `${site.seconds(rules.seconds[0])} (${site.adjustable})`],
    rules.rounds && [site.rounds, `${rules.rounds[0]} (${site.adjustable})`],
    [site.bots, site.botsValue[humansOnly ? 1 : 0]],
    [site.where, site.whereValue],
    [site.price, site.free],
  ].filter(Boolean);
  const same = GAMES.filter((item) => TAGS_OF[item.id][0] === kind);
  const start = same.indexOf(game);
  // Os seguintes da mesma categoria, dando a volta: todas as páginas recebem links.
  const related = [...same.slice(start + 1), ...same.slice(0, start)].slice(0, RELATED);
  const summary = `${description} ${text}`;
  const pathOf = (item) => gamePath(item, id);
  return layout({
    key,
    title: site.gameTitle(name),
    description:
      summary.length > 158 ? `${summary.slice(0, summary.lastIndexOf(' ', 155))}...` : summary,
    pathOf,
    data: [
      publisher,
      {
        '@type': 'VideoGame',
        name,
        url: ORIGIN + pathOf(key),
        description: summary,
        image: `${ORIGIN}/images/${key}-share.jpg`,
        genre: site.kinds[kind][0],
        gamePlatform: ['TV', 'Mobile', 'Tablet', 'PC'],
        applicationCategory: 'GameApplication',
        operatingSystem: 'Any',
        playMode: kind === 'coop' ? ['CoOp', 'MultiPlayer'] : ['MultiPlayer'],
        numberOfPlayers: {
          '@type': 'QuantitativeValue',
          minValue: minPlayers,
          maxValue: LIMITS.playersPerRoom,
        },
        inLanguage: site.language,
        isPartOf: { '@id': `${ORIGIN}/#site` },
        isAccessibleForFree: true,
        offers,
        publisher: { '@id': publisher['@id'] },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Muvuki', item: ORIGIN + homePath(key) },
          { '@type': 'ListItem', position: 2, name },
        ],
      },
    ],
    body: `      <article>
        <p class="crumbs"><a href="${homePath(key)}">Muvuki</a> › <a href="${homePath(key)}#games">${escape(site.nav[1])}</a> › ${escape(name)}</p>
        <div class="title">
          <img src="/game-icons/${id}.svg" alt="" width="120" height="120" />
          <div>
            <h1>${escape(name)}</h1>
            <p class="lead">${escape(description)}</p>
          </div>
        </div>
        <p>${escape(text)}</p>
        ${buttons(site)}
        <div class="columns">
          <div class="panel">
            <h2>${escape(site.howToPlay(name))}</h2>
            <ol>
              ${site.app.guides[id].map((step) => `<li>${escape(step)}</li>`).join('\n              ')}
            </ol>
          </div>
          <dl class="panel facts">
            ${facts.map(([label, value]) => `<div><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`).join('\n            ')}
          </dl>
        </div>
        <h2>${escape(site.related)}</h2>
        <ul class="cards">
          ${related.map((item) => card(key, item.id)).join('\n          ')}
        </ul>
        <p><a href="${homePath(key)}#games">${escape(site.all)}</a></p>
      </article>`,
  });
}

/** As mesmas notas das releases do GitHub. */
function changelogPage(key) {
  const site = SITE[key];
  const { title, description, lead } = site.changelog;
  const index = LANGUAGES.indexOf(key);
  const formatDate = new Intl.DateTimeFormat(site.language, { dateStyle: 'long', timeZone: 'UTC' });
  return layout({
    key,
    title: `${title} | Muvuki`,
    description,
    pathOf: changelogPath,
    data: [
      publisher,
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Muvuki', item: ORIGIN + homePath(key) },
          { '@type': 'ListItem', position: 2, name: title },
        ],
      },
    ],
    body: `      <article>
        <p class="crumbs"><a href="${homePath(key)}">Muvuki</a> › ${escape(title)}</p>
        <h1>${escape(title)}</h1>
        <p class="lead">${escape(lead)} <a href="https://github.com/shyland-dev/muvuki/releases">GitHub</a></p>
        ${CHANGELOG.map(
          (entry) => `<section class="panel version" id="${entry.version}">
          <p><strong>${entry.version}</strong> <time datetime="${entry.date}">${formatDate.format(new Date(entry.date))}</time></p>
          <h2>${escape(entry.title[index])}</h2>
          <ul>
            ${entry.changes.map((change) => `<li>${escape(change[index])}</li>`).join('\n            ')}
          </ul>
        </section>`,
        ).join('\n        ')}
      </article>`,
  });
}

function missingPage() {
  const site = SITE.pt;
  return layout({
    key: 'pt',
    title: `${site.missing[0]} | Muvuki`,
    description: site.missing[1],
    pathOf: homePath,
    isMissing: true,
    body: `      <section class="closing">
        ${LANGUAGES.map((key) => `<div lang="${SITE[key].language}"><h1>${escape(SITE[key].missing[0])}</h1><p>${escape(SITE[key].missing[1])} <a href="${homePath(key)}">${escape(SITE[key].home)}</a></p></div>`).join('\n        ')}
      </section>`,
  });
}

/** Todos os endereços: um conjunto de idiomas por página. */
const pathSets = () => [
  homePath,
  changelogPath,
  ...GAMES.map(
    ({ id }) =>
      (key) =>
        gamePath(key, id),
  ),
];

const sitemap = () => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${pathSets()
  .flatMap((pathOf) =>
    LANGUAGES.map(
      (key) => `  <url>
    <loc>${ORIGIN}${pathOf(key)}</loc>
${[...LANGUAGES.map((item) => [SITE[item].language, item]), ['x-default', DEFAULT_LANGUAGE]].map(([language, item]) => `    <xhtml:link rel="alternate" hreflang="${language}" href="${ORIGIN}${pathOf(item)}" />`).join('\n')}
  </url>`,
    ),
  )
  .join('\n')}
</urlset>
`;

/** Resumo para assistentes de IA: https://llmstxt.org */
const llms = () => {
  const site = SITE.en;
  return `# Muvuki

> ${site.description(GAMES.length)}

- Address: ${ORIGIN}
- Price: free, no sign-up, no ads, no purchases
- Players: 1 to ${LIMITS.playersPerRoom} per room, plus ${LIMITS.audiencePerRoom} in the audience
- Panel (shared screen): the browser of a TV (2020 or newer), monitor, projector or computer
- Players: the browser of any device
- Languages: Portuguese, English and Spanish
- Made by SHYLAND DEV

## How to play

${site.how.map(([title, steps]) => `${title}:\n${steps.map((step, index) => `${index + 1}. ${step}`).join('\n')}`).join('\n\n')}

## Games

${GAMES.map(({ id, minPlayers }) => `- [${site.app.games[id].name}](${ORIGIN}${gamePath('en', id)}): ${site.app.games[id].description} ${site.kinds[TAGS_OF[id][0]][0]}, ${site.playersValue(minPlayers)} players.`).join('\n')}

## Questions

${site
  .faq(GAMES.length)
  .map(([question, answer]) => `- ${question} ${answer}`)
  .join('\n')}
`;
};

/** Caminho do arquivo e conteúdo. */
export function renderSite() {
  const files = new Map();
  for (const key of LANGUAGES) {
    files.set(`${SITE[key].path}index.html`, home(key));
    files.set(`${changelogPath(key).slice(1)}.html`, changelogPage(key));
    for (const game of GAMES)
      files.set(`${gamePath(key, game.id).slice(1)}.html`, gamePage(key, game));
  }
  files.set('404.html', missingPage());
  files.set('sitemap.xml', sitemap());
  files.set('llms.txt', llms());
  // Vale para todos, inclusive os robôs das buscas com IA. As salas não saem na busca: o servidor marca `noindex`.
  files.set('robots.txt', `User-agent: *\nDisallow: /api/\n\nSitemap: ${ORIGIN}/sitemap.xml\n`);
  return files;
}
