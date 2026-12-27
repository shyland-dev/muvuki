// Desenha as cartas do Mil Histórias em `client/tales`. Rodar de novo depois de mudar uma cena: npm run build:tales
// Cada carta é um fundo e algumas peças fora de lugar ou de tamanho: é o que dá assunto para as pistas.
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const DIR = join(import.meta.dirname, '../projects/client/tales');

const path = (d, fill, more = '') => `<path d="${d}" fill="${fill}"${more}/>`;
const line = (d, stroke, width = 1.5) =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const dot = (x, y, r, fill, more = '') =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"${more}/>`;
const oval = (x, y, rx, ry, fill, more = '') =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"${more}/>`;
const box = (x, y, w, h, fill, rx = 0, more = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"${more}/>`;
const INK = '#1c1220';
const eyes = (x, y, gap = 3, r = 0.9) => dot(x - gap, y, r, INK) + dot(x + gap, y, r, INK);
/** Sombra de volume na metade direita. */
const SHADE = 'rgba(28,18,32,.18)';
const GLOW = 'rgba(255,255,255,.35)';

/** Fundos: céu em degradê, luz e chão. Coordenadas da carta inteira, 100 x 140. */
const GROUNDS = {
  night: () => ({
    sky: ['#1b1b4b', '#4b2a7b'],
    art:
      stars(1) +
      path('M0 118Q25 104 52 114T100 108V140H0z', '#241a4a') +
      path('M0 128Q40 116 100 126V140H0z', '#170f33'),
  }),
  dusk: () => ({
    sky: ['#ff8a5c', '#7a3b8f'],
    art:
      dot(74, 84, 15, '#ffd98a') +
      path('M0 100L22 78 40 96 62 70 100 102V140H0z', '#5a2a72') +
      path('M0 118Q50 104 100 116V140H0z', '#3a1a52'),
  }),
  sea: () => ({
    sky: ['#bfe8ff', '#5fb4e6'],
    art:
      dot(20, 24, 9, '#fff3c4') +
      path('M0 88q8-5 16 0t17 0 17 0 17 0 17 0 16 0V140H0z', '#2f7fc1') +
      path('M0 104q10-6 20 0t20 0 20 0 20 0 20 0V140H0z', '#1f5f9e') +
      path('M0 122q12-6 25 0t25 0 25 0 25 0V140H0z', '#17477c'),
  }),
  deep: () => ({
    sky: ['#1d8fa8', '#0b2a55'],
    art:
      path('M10 0L34 0 14 140H-20z', 'rgba(255,255,255,.08)') +
      path('M52 0L70 0 74 140H36z', 'rgba(255,255,255,.07)') +
      bubbles() +
      path('M0 126Q30 116 60 126T100 122V140H0z', '#0a1d3d') +
      line('M12 130q-6-10 0-18t0-16M88 130q6-9 0-16t0-14', '#1f7a6b', 3),
  }),
  desert: () => ({
    sky: ['#ffe3a8', '#ffb06b'],
    art:
      dot(78, 26, 11, '#fff6d8') +
      path('M0 100Q30 82 62 98T100 92V140H0z', '#e58f4e') +
      path('M0 118Q36 100 100 120V140H0z', '#c96f3a'),
  }),
  meadow: () => ({
    sky: ['#a8e4ff', '#e9f9d4'],
    art:
      cloudShape(20, 24, 0.8, '#ffffff') +
      cloudShape(78, 40, 0.6, '#ffffff') +
      path('M0 104Q30 88 60 102T100 96V140H0z', '#7cc66a') +
      path('M0 120Q50 106 100 120V140H0z', '#4fa35a'),
  }),
  forest: () => ({
    sky: ['#c7e6c0', '#4f8f7a'],
    art:
      [8, 26, 74, 92]
        .map((x, i) => path(`M${x} ${38 + (i % 2) * 10}l14 60h-28z`, '#2f6b5c'))
        .join('') +
      path('M0 108Q40 98 100 108V140H0z', '#24544a') +
      path('M0 124Q60 114 100 126V140H0z', '#183b36'),
  }),
  snow: () => ({
    sky: ['#8fa8d8', '#e6eefc'],
    art:
      [
        [14, 20],
        [38, 34],
        [66, 14],
        [88, 44],
        [24, 62],
        [78, 70],
        [52, 52],
      ]
        .map(([x, y]) => dot(x, y, 1.3, '#ffffff'))
        .join('') +
      path('M0 98L26 66 48 96 72 60 100 96V140H0z', '#b9c9ea') +
      path('M0 114Q50 98 100 114V140H0z', '#ffffff'),
  }),
  room: () => ({
    sky: ['#d98a8a', '#b8606e'],
    art:
      [12, 32, 52, 72, 92].map((x) => box(x - 2, 0, 4, 108, 'rgba(255,255,255,.1)')).join('') +
      box(0, 108, 100, 32, '#6b3f3a') +
      box(0, 106, 100, 3, '#f2d5b8') +
      line('M0 120H100M0 131H100M30 109V120M70 120V131', '#573029', 0.8),
  }),
  city: () => ({
    sky: ['#20305e', '#c25b8a'],
    art:
      [
        [0, 74, 18],
        [18, 58, 16],
        [36, 80, 14],
        [52, 50, 18],
        [72, 70, 14],
        [86, 60, 14],
      ]
        .map(
          ([x, y, w]) =>
            box(x, y, w, 90, '#1a1c3d') +
            [0, 1, 2, 3]
              .map(
                (n) =>
                  box(x + 3, y + 5 + n * 9, 3, 4, n % 2 ? '#ffd98a' : '#3b4078') +
                  box(x + w - 6, y + 5 + n * 9, 3, 4, n % 3 ? '#3b4078' : '#ffd98a'),
              )
              .join(''),
        )
        .join('') + box(0, 122, 100, 18, '#10112a'),
  }),
  space: () => ({
    sky: ['#0c0a2a', '#2c1456'],
    art: stars(0) + stars(40) + path('M0 60Q50 20 100 50 60 60 0 90z', 'rgba(255,95,168,.14)'),
  }),
  heaven: () => ({
    sky: ['#ffd0e4', '#a6c8ff'],
    art:
      cloudShape(16, 116, 1.6, '#ffffff') +
      cloudShape(56, 124, 2, '#ffffff') +
      cloudShape(94, 114, 1.5, '#ffffff') +
      cloudShape(82, 26, 0.7, 'rgba(255,255,255,.7)'),
  }),
};

function stars(offset) {
  return Array.from({ length: 26 }, (_, i) =>
    dot((i * 37 + offset) % 100, (i * 23 + offset) % 100, 0.4 + (i % 3) * 0.35, '#fff7d6'),
  ).join('');
}
function bubbles() {
  return Array.from({ length: 9 }, (_, i) =>
    dot(
      (i * 31 + 9) % 100,
      (i * 43 + 12) % 120,
      1 + (i % 3),
      'none',
      ' stroke="rgba(255,255,255,.4)" stroke-width=".6"',
    ),
  ).join('');
}
function cloudShape(x, y, scale, fill) {
  return `<g transform="translate(${x} ${y}) scale(${scale})">${dot(-9, 0, 7, fill)}${dot(0, -5, 9, fill)}${dot(10, 0, 7, fill)}${box(-16, 0, 33, 7, fill, 3.5)}</g>`;
}

/** Peças de uns 40 de altura, com o centro em 0,0. `c` troca a cor principal. */
const PARTS = {
  moon: (c = '#fff1b8') =>
    dot(0, 0, 18, c) + dot(-6, -5, 3.5, SHADE) + dot(6, 3, 4.5, SHADE) + dot(-3, 9, 2.2, SHADE),
  crescent: (c = '#ffe27a') => path('M6-18A18 18 0 1 0 6 18 14 14 0 1 1 6-18z', c),
  sun: (c = '#ffc93c') =>
    Array.from(
      { length: 12 },
      (_, i) => `<g transform="rotate(${i * 30})">${path('M-2.5-15L0-23 2.5-15z', c)}</g>`,
    ).join('') +
    dot(0, 0, 13, c) +
    eyes(0, -2, 4, 1.2) +
    line('M-4 4q4 4 8 0', INK),
  star: (c = '#ffe27a') => path('M0-18L5-6 18-5 8 3 11 16 0 9-11 16-8 3-18-5-5-6z', c),
  cloud: (c = '#ffffff') => cloudShape(0, 0, 1.2, c) + '',
  planet: (c = '#ff9f5a') =>
    dot(0, 0, 14, c) +
    path('M-13-5q13 5 26 0v5q-13 5-26 0z', SHADE) +
    `<ellipse rx="23" ry="6" fill="none" stroke="#ffe3b0" stroke-width="2.6" transform="rotate(-18)"/>` +
    path('M-13.6-3A14 14 0 0 1 12-7Q2-9-13.6-3z', c),
  whale: (c = '#4f7fd0') =>
    path('M-24 2Q-22-15 0-14 20-13 22 2 26 0 27-9 31-4 35-9 34 6 22 9 12 16-4 15-22 14-24 2z', c) +
    path('M-23 5Q-10 11 10 9 0 16-8 15-21 13-23 5z', '#dbe8ff') +
    dot(-13, -1, 1.5, INK) +
    line('M-2-15q-1-6-6-6M-2-15q1-7 6-6', '#dff3ff', 2),
  fish: (c = '#ff8a3d') =>
    path('M-16 0Q-4-13 10 0-4 13-16 0z', c) +
    path('M8 0L19-9 16 0 19 9z', c) +
    path('M-3-6q4 6 0 12', 'none', ' stroke="#fff" stroke-width="1.6"') +
    dot(-10, -2, 1.7, '#fff') +
    dot(-10, -2, 0.9, INK),
  jelly: (c = '#ff9fd0') =>
    line('M-9 0q-4 8 0 13t-1 8M-3 0q4 8 0 14t1 8M4 0q-4 8 0 13t0 9M10 0q4 8 0 12t1 8', c, 1.8) +
    path('M-15 2A15 16 0 0 1 15 2Q10 6 5 2 0 6-5 2-10 6-15 2z', c) +
    oval(-5, -7, 3, 4, GLOW),
  octopus: (c = '#d9536f') =>
    line('M-10 4q-10 4-9 13M-5 6q-6 8-3 14M0 7v14M5 6q6 8 3 14M10 4q10 4 9 13', c, 4) +
    oval(0, -5, 13, 14, c) +
    dot(-5, -3, 3, '#fff') +
    dot(5, -3, 3, '#fff') +
    eyes(0, -3, 5, 1.5),
  bird: (c = '#ff5f6d') =>
    path('M-15 0Q-14-12-2-11 8-10 12-2L23-4 14 5Q8 13-3 12-14 10-15 0z', c) +
    path('M-3-2Q6-6 11 3 3 9-3-2z', SHADE) +
    path('M-14-3l-8 3 8 3z', '#ffc93c') +
    dot(-8, -4, 1.5, INK) +
    line('M-3 12v6M2 12v6', '#ffc93c'),
  owl: (c = '#a5764a') =>
    path('M-13-16L-8-12H8L13-16V6A13 14 0 0 1-13 6z', c) +
    oval(0, 8, 7, 9, '#e8c99b') +
    dot(-5.5, -4, 5.5, '#fff') +
    dot(5.5, -4, 5.5, '#fff') +
    eyes(0, -4, 5, 2.4) +
    path('M-2 0h4L0 4z', '#ffb03c') +
    line('M-4 20v3M4 20v3', '#ffb03c', 2),
  cat: (c = '#3a3350') =>
    line('M12 12q12 0 9-14', c, 4) +
    path('M-12 18Q-14-2-6-6H6Q14-2 12 18z', c) +
    path('M-11-20L-5-16H5L11-20V-8A11 9 0 0 1-11-8z', c) +
    dot(-4.5, -10, 2.2, '#d8f26a') +
    dot(4.5, -10, 2.2, '#d8f26a') +
    eyes(0, -10, 4.5, 1) +
    path('M-1.5-6h3L0-4z', '#ff9fb8'),
  fox: (c = '#f0803c') =>
    path('M10 14Q26 12 24-4 16 2 9 6z', c) +
    path('M24-4q-6 2-6 5 5 0 6-5z', '#fff') +
    path('M-10 18Q-13 0 0-2 13 0 11 18z', c) +
    path('M-13-20L-6-14H6L13-20 11-6 0 4-11-6z', c) +
    path('M-10-6L0 4 10-6 3-4 0 0-3-4z', '#fff') +
    eyes(0, -8, 4.5, 1.2) +
    dot(0, 2.5, 1.5, INK),
  snail: (c = '#c98bdb') =>
    path('M-24 14Q-24 4-17 6-10 8-8 14H20q2 4-2 4H-20q-4 0-4-4z', '#f2cfa0') +
    line('M-20 6l-2-9M-16 6l1-9', '#f2cfa0', 1.6) +
    dot(-22, -3, 1.3, INK) +
    dot(-15, -3, 1.3, INK) +
    dot(3, 1, 14, c) +
    line('M3 1q4-4 5 1t-7 5-7-8 11-5', '#fff', 2),
  elephant: (c = '#8f9bb8') =>
    box(-14, 4, 7, 14, c, 2) +
    box(6, 4, 7, 14, c, 2) +
    oval(2, -1, 17, 12, c) +
    dot(-14, -6, 9.5, c) +
    path('M-22-4Q-25 8-20 14q3 2 4-1-3-7 0-13z', c) +
    oval(-8, -6, 6, 8, '#aab4cd') +
    dot(-17, -8, 1.3, INK) +
    path('M-18 0l-4 5 6-2z', '#fff'),
  butterfly: (c = '#ff7ac0') =>
    path('M0 0Q-8-20-19-15-23-3 0 2zM0 0Q8-20 19-15 23-3 0 2z', c) +
    path('M0 1Q-16 2-14 13-6 17 0 3zM0 1Q16 2 14 13 6 17 0 3z', '#ffc93c') +
    dot(-13, -9, 3, GLOW) +
    dot(13, -9, 3, GLOW) +
    box(-1.3, -8, 2.6, 20, INK, 1.3) +
    line('M0-8l-5-7M0-8l5-7', INK, 1),
  turtle: (c = '#5fb873') =>
    oval(-19, 4, 6, 5, '#b8dd8a') +
    dot(-21, 3, 1, INK) +
    box(-12, 6, 6, 9, '#b8dd8a', 2.5) +
    box(7, 6, 6, 9, '#b8dd8a', 2.5) +
    path('M-16 8A16 17 0 0 1 17 8z', c) +
    path(
      'M-6-7L0-10 6-7 4 0H-4zM-12 6l4-6M12 6L8 0',
      'none',
      ' stroke="rgba(28,18,32,.35)" stroke-width="1.6"',
    ),
  dragon: (c = '#4fb09a') =>
    path('M-4-4Q4-22 20-20 14-12 18-6 8-8 4 4z', '#ffb35c') +
    path('M-22-12Q-14-20-6-12-4-2 6 0 18 2 24 14 12 8 4 12-12 16-14-2z', c) +
    path('M-22-12l-3 5 9-1z', c) +
    dot(-14, -12, 1.4, INK) +
    path('M-10-16l3-6 2 7z', '#ffb35c') +
    line('M-4 11v7M6 11v7', c, 3.5),
  tree: (c = '#4fa35a') =>
    path('M-3 20Q-1 6-3-2H3Q1 6 3 20z', '#7a4b32') +
    dot(-9, -4, 9, c) +
    dot(9, -4, 9, c) +
    dot(0, -12, 11, c) +
    dot(4, -14, 5, GLOW),
  baretree: (c = '#4b3347') =>
    line('M0 20V-4M0 6L-11-6M0 0L10-12M-11-6l-6-1M-11-6l-1-9M10-12l7 0M10-12l-1-9M0-4l-4-13', c, 3),
  flower: (c = '#ff5fa8') =>
    line('M0 20V-4', '#4fa35a', 2.6) +
    path('M0 12Q-10 10-12 2-2 2 0 12zM0 15Q9 13 11 6 2 6 0 15z', '#4fa35a') +
    [0, 60, 120, 180, 240, 300]
      .map((a) => `<g transform="translate(0 -9) rotate(${a})">${oval(0, -7, 4.2, 6, c)}</g>`)
      .join('') +
    dot(0, -9, 4.5, '#ffd23f'),
  mushroom: (c = '#e8434f') =>
    path('M-5 0H5Q3 10 7 18H-7Q-3 10-5 0z', '#fff0dc') +
    path('M-19 2Q-17-18 0-18T19 2Q0 7-19 2z', c) +
    dot(-8, -6, 3, '#fff') +
    dot(5, -10, 3.4, '#fff') +
    dot(11, -2, 2.2, '#fff'),
  cactus: (c = '#4a9e6b') =>
    line('M0 20V-12M-11-2V4Q-11 9 0 9M11-7V0Q11 4 0 4', c, 7) +
    dot(0, -17, 3, '#ff7ac0') +
    line('M0-10V18', 'rgba(255,255,255,.3)', 0.8),
  island: (c = '#7cc66a') =>
    path('M-26 0H26Q18 8 8 10 4 22 0 24-5 20-8 11-20 8-26 0z', '#8a5a44') +
    path('M-26 0Q-22-6-10-5 0-9 12-5 24-6 26 0q-8 5-26 4T-26 0z', c),
  mountain: (c = '#6b6fa8') =>
    path('M-28 20L-6-20 6-4 12-12 30 20z', c) +
    path('M-6-20L-13-7-8-9-5-5-1-9 3-8z', '#fff') +
    path('M-6-20L6-4 12-12 30 20H4z', SHADE),
  house: (c = '#ffb35c') =>
    box(-13, -3, 26, 21, c) +
    path('M-18-2L0-19 18-2z', '#b8405a') +
    box(-4, 6, 8, 12, '#6b3f3a', 1) +
    box(5, 1, 5, 5, '#fff3b0') +
    box(-10, 1, 5, 5, '#fff3b0') +
    box(7, -17, 4, 8, '#8a4a4a'),
  castle: (c = '#b9a4d8') =>
    box(-18, -8, 9, 28, c) +
    box(9, -8, 9, 28, c) +
    box(-10, 0, 20, 20, c) +
    path('M-20-8L-13.500-22-7-8zM7-8L13.500-22 20-8z', '#e0507a') +
    path('M-10 0v-4h4v4h4v-4h4v4h4v-4h4v4z', c) +
    path('M-4 20V11a4 4 0 0 1 8 0v9z', '#4b3347') +
    box(-15, -3, 3, 5, INK, 1.5) +
    box(12, -3, 3, 5, INK, 1.5),
  lighthouse: (c = '#e8434f') =>
    path('M5-15L40-26V-4z', 'rgba(255,240,160,.45)') +
    path('M-6-9H6L9 20H-9z', '#fff') +
    path('M-6.800-1H6.800L7.600 6H-7.600zM-8.400 13H8.400L9 20H-9z', c) +
    box(-5, -18, 10, 9, '#ffe27a', 1) +
    path('M-7-18L0-25 7-18z', c),
  door: (c = '#3f9a8f') =>
    box(-13, -20, 26, 40, '#f2e2c4', 1) +
    box(-10, -17, 20, 37, c) +
    box(-7, -14, 14, 12, SHADE, 1) +
    box(-7, 2, 14, 14, SHADE, 1) +
    dot(7, 1, 1.6, '#ffd23f'),
  opendoor: (c = '#fff3b0') =>
    box(-13, -20, 26, 40, '#f2e2c4', 1) +
    box(-10, -17, 20, 37, c) +
    path('M-10-17L-20-12V25L-10 20z', '#b8603c') +
    dot(-17, 6, 1.2, '#ffd23f') +
    path('M-10 20H10L16 32H-16z', 'rgba(255,243,176,.4)'),
  stairs: (c = '#f2e2c4') =>
    path('M-22 20V13h9V6h9V-1h9V-8h9v-7h8V20z', c) +
    path(
      'M-13 13v7M-4 6v14M5-1v21M14-8v28',
      'none',
      ' stroke="rgba(28,18,32,.2)" stroke-width="1"',
    ),
  ladder: (c = '#c98a4e') =>
    line('M-6 35V-35M6 35V-35M-6-28H6M-6-18H6M-6-8H6M-6 2H6M-6 12H6M-6 22H6', c, 2.4),
  boat: (c = '#c9573c') =>
    line('M0 8V-20', '#6b3f3a', 2) +
    path('M2-19Q18-8 17 4H2z', '#fff') +
    path('M-2-15V4H-14Q-10-8-2-15z', '#ffe3b0') +
    path('M-21 8H21Q17 19 8 19H-8Q-17 19-21 8z', c),
  paperboat: (c = '#ffffff') =>
    path('M-22 2H22L12 14H-12z', c) +
    path('M-11 2L0-15 11 2z', c) +
    path('M0-15L11 2H0zM0 2H22L12 14H0z', SHADE),
  balloon: (c = '#ff5f6d') =>
    path('M0-24A16 16 0 0 1 16-8Q15 3 5 10H-5Q-15 3-16-8A16 16 0 0 1 0-24z', c) +
    path('M0-24Q8-14 3 10H-3Q-8-14 0-24z', '#ffe27a') +
    line('M-5 10l1 7M5 10l-1 7', '#6b3f3a', 1) +
    box(-5, 17, 10, 7, '#a5764a', 1.5),
  redballoon: (c = '#ff4f5e') =>
    line('M0 6q-4 8 0 14t0 14', '#ffffff', 1) +
    oval(0, -7, 10, 12, c) +
    path('M-2 5h4L0 2z', c) +
    oval(-4, -11, 2.2, 3.6, GLOW),
  train: (c = '#c0394f') =>
    [dot(-10, -22, 4, '#e9e4f2'), dot(-3, -27, 5, '#e9e4f2')].join('') +
    box(-17, -14, 5, 12, INK, 1) +
    box(-20, -3, 26, 14, c, 3) +
    box(4, -13, 16, 24, c, 2) +
    box(7, -9, 10, 8, '#ffe9a8', 1) +
    dot(-13, 13, 5, INK) +
    dot(-1, 13, 5, INK) +
    dot(13, 12, 6.5, INK) +
    [-13, -1, 13].map((x) => dot(x, 13, 1.8, '#d0bdce')).join(''),
  umbrella: (c = '#f7b02b') =>
    line('M0-14V16q0 5-5 5t-4-5', '#6b3f3a', 2) +
    path('M-21 0A21 19 0 0 1 21 0Q16-4 11 0 6-4 0 0-6-4-11 0-16-4-21 0z', c) +
    path('M0-19Q-9-10-11 0-6-4 0 0 6-4 11 0 9-10 0-19z', 'rgba(255,255,255,.3)'),
  bicycle: (c = '#ff5f6d') =>
    [-13, 13].map((x) => dot(x, 8, 9, 'none', ` stroke="${INK}" stroke-width="2"`)).join('') +
    line('M-13 8L-5-6H8L0 8H-13M-5-6L0 8M8-6L13 8M8-6l-1-6h5M-8-9h6', c, 2.2),
  rocket: (c = '#f4f1f5') =>
    path('M-5 14Q0 28 5 14z', '#ffb03c') +
    path('M-8 4L-15 15-7 13zM8 4L15 15 7 13z', '#e8434f') +
    path('M0-24Q11-10 7 14H-7Q-11-10 0-24z', c) +
    path('M0-24Q6-18 7.500-10H-7.500Q-6-18 0-24z', '#e8434f') +
    dot(0, -2, 4, '#5aa9ff', ' stroke="#4b3347" stroke-width="1.4"'),
  person: (c = '#ff5fa8') =>
    box(-4, 6, 3.4, 14, '#3a3350', 1.5) +
    box(0.6, 6, 3.4, 14, '#3a3350', 1.5) +
    path('M-6-6Q0-10 6-6L7 9H-7z', c) +
    line('M-6-4l-4 9M6-4l4 9', c, 2.8) +
    dot(0, -13, 5.5, '#f2c39b') +
    path('M-6-13A6 6.500 0 0 1 6-13Q2-16-6-13z', '#4b3347'),
  walker: (c = '#5aa9ff') =>
    line('M0 6L-5 19M0 6l6 13', '#3a3350', 3.4) +
    path('M-6-6Q0-10 6-6L6 8H-6z', c) +
    line('M-5-4l-5 8M5-4l6 6', c, 2.8) +
    dot(1, -13, 5.5, '#a5694a') +
    path('M-6-12A6.500 6.500 0 0 1 6-16Q0-13-2-8z', INK) +
    path('M-9-6h5v9h-5z', '#ffc93c'),
  astronaut: () =>
    box(-9, -6, 18, 16, '#cfd6e6', 4) +
    box(-7, 8, 5.5, 11, '#f4f1f5', 2.5) +
    box(1.5, 8, 5.5, 11, '#f4f1f5', 2.5) +
    line('M-8-2l-7 6M8-2l7-6', '#f4f1f5', 5) +
    box(-7, -5, 14, 15, '#f4f1f5', 4) +
    dot(0, -13, 9, '#f4f1f5') +
    oval(0, -13, 6.5, 5.5, '#24305e') +
    path('M-4-15q2-3 5-2', 'none', ' stroke="#fff" stroke-width="1.2" stroke-linecap="round"') +
    box(-3, 0, 6, 4, '#ff5f6d', 1),
  ghost: (c = '#f4f1f5') =>
    path('M-13 18V-4A13 14 0 0 1 13-4V18L8 13 4 18 0 13-4 18-8 13z', c) +
    oval(-4.5, -4, 2, 3, INK) +
    oval(4.5, -4, 2, 3, INK) +
    oval(0, 4, 2, 2.6, INK),
  king: (c = '#8a4bd0') =>
    path('M-12 20Q-12-4 0-6 12-4 12 20z', c) +
    path('M-3-5h6l2 25H-5z', '#fff') +
    dot(0, -11, 6, '#f2c39b') +
    path('M-7-8Q0 4 7-8 0-4-7-8z', '#e9e4f2') +
    path('M-7-15l-1-8 4 4 4-6 4 6 4-4-1 8z', '#ffd23f') +
    eyes(0, -11, 2.4, 0.8),
  robot: (c = '#8fb3c9') =>
    line('M0-20v-5', c, 1.6) +
    dot(0, -26, 2, '#ff5f6d') +
    box(-9, -20, 18, 13, c, 3) +
    dot(-4, -14, 2.4, '#ffe27a') +
    dot(4, -14, 2.4, '#ffe27a') +
    box(-10, -5, 20, 16, c, 3) +
    box(-6, -1, 12, 6, '#24305e', 1) +
    line('M-10-2l-6 7M10-2l6 7', c, 3) +
    box(-7, 11, 5, 8, c, 1.5) +
    box(2, 11, 5, 8, c, 1.5),
  key: (c = '#ffd23f') =>
    dot(0, -12, 8, 'none', ` stroke="${c}" stroke-width="4"`) +
    box(-2, -4, 4, 26, c, 1) +
    box(1, 11, 8, 3.4, c) +
    box(1, 17, 6, 3.4, c),
  clock: (c = '#f2e2c4') =>
    dot(0, 0, 18, '#7a4b32') +
    dot(0, 0, 14.5, c) +
    [0, 90, 180, 270]
      .map((a) => `<g transform="rotate(${a})">${box(-0.8, -13, 1.6, 3.4, INK)}</g>`)
      .join('') +
    line('M0 0V-9M0 0L6 4', INK, 1.8) +
    dot(0, 0, 1.6, '#e8434f'),
  book: (c = '#c0394f') =>
    path('M-24-10Q-12-16 0-9 12-16 24-10V13Q12 8 0 14-12 8-24 13z', c) +
    path('M-21-10Q-11-14 0-7V11Q-11 6-21 10zM21-10Q11-14 0-7V11Q11 6 21 10z', '#fff7e6') +
    line(
      'M-17-6q7-2 13 1M-17-1q7-2 13 1M-17 4q7-2 13 1M17-6q-7-2-13 1M17-1q-7-2-13 1',
      '#c9b8a4',
      1,
    ),
  lamp: (c = '#ffd98a') =>
    path('M-14 22L-30 40H30L14 22z', 'rgba(255,235,160,.25)') +
    line('M0-20V8M-7 20H7M0 8v12', '#4b3347', 2.4) +
    path('M-9-18H9L14 0H-14z', c),
  streetlamp: (c = '#ffe27a') =>
    dot(0, -22, 12, 'rgba(255,226,122,.28)') +
    line('M0 32V-14M-5 32H5', '#24243f', 2.6) +
    path('M-5-28H5L7-16H-7z', c) +
    path('M-8-28L0-34 8-28z', '#24243f'),
  mask: (c = '#ffffff') =>
    path('M-15-15Q0-20 15-15 17 8 0 18-17 8-15-15z', c) +
    path('M0-18Q9-18 15-15 17 8 0 18z', '#ff5fa8') +
    path('M-11-5q4-4 8 0-4 3-8 0zM3-5q4-4 8 0-4 3-8 0zM-7 5Q0 14 7 5 0 9-7 5z', INK),
  teacup: (c = '#7ac5c9') =>
    dot(15, 1, 6, 'none', ` stroke="${c}" stroke-width="3"`) +
    path('M-15-8H15Q14 13 5 15H-5Q-14 13-15-8z', c) +
    oval(0, -8, 15, 4, '#fff') +
    oval(0, -7.5, 12.5, 2.8, '#a5563a') +
    oval(0, 17, 19, 3, '#fff') +
    line('M-4-15q-3-4 0-7t0-6M4-15q-3-4 0-7t0-6', 'rgba(255,255,255,.7)', 1.6),
  bottle: (c = 'rgba(170,230,220,.55)') =>
    box(-4, -24, 8, 5, '#a5764a', 1) +
    path(
      'M-4-19H4V-10Q12-7 12 2V20q0 3-3 3H-9q-3 0-3-3V2Q-12-7-4-10z',
      c,
      ' stroke="#e9fffb" stroke-width="1.2"',
    ) +
    line('M-8 4V17', '#ffffff', 1.6),
  hourglass: (c = '#f2b84b') =>
    box(-13, -23, 26, 4, '#7a4b32', 1.5) +
    box(-13, 19, 26, 4, '#7a4b32', 1.5) +
    path('M-10-19H10Q10-6 2 0 10 6 10 19H-10Q-10 6-2 0-10-6-10-19z', 'rgba(255,255,255,.55)') +
    path('M-7-9H7Q5-4 0 0-5-4-7-9zM-9 19Q-7 10 0 9 7 10 9 19z', c) +
    line('M0 0V10', c, 1.2),
  candle: (c = '#fff0dc') =>
    dot(0, -17, 10, 'rgba(255,210,90,.3)') +
    path('M0-25Q6-16 0-12-6-16 0-25z', '#ffb03c') +
    box(-5, -10, 10, 28, c, 1.5) +
    path('M-5-6q3 7 5 1t5 3v-8H-5z', '#ffffff') +
    oval(0, 19, 12, 3, '#a5764a'),
  gift: (c = '#5aa9ff') =>
    box(-14, -5, 28, 22, c, 1) +
    box(-16, -10, 32, 7, c, 1) +
    box(-3, -10, 6, 27, '#ffd23f') +
    path('M0-10Q-14-12-11-19-4-21 0-10 4-21 11-19 14-12 0-10z', '#ffd23f'),
  guitar: (c = '#d9843c') =>
    box(-2, -30, 4, 28, '#4b3347') +
    box(-4, -34, 8, 7, '#4b3347', 1) +
    path('M0-6Q11-7 9 2 16 8 11 17 5 23 0 22-5 23-11 17-16 8-9 2-11-7 0-6z', c) +
    dot(0, 5, 4, INK) +
    box(-5, 14, 10, 2, INK) +
    line('M0-28V14', '#fff', 0.6),
  heart: (c = '#ff4f7b') =>
    path('M0 17Q-22 1-18-10-11-20 0-9 11-20 18-10 22 1 0 17z', c) + oval(-9, -8, 3, 4.5, GLOW),
  eye: (c = '#4fb0d8') =>
    path('M-26 0Q0-22 26 0 0 22-26 0z', '#fff') +
    dot(0, 0, 10, c) +
    dot(0, 0, 5, INK) +
    dot(3.5, -3.5, 2, '#fff') +
    line('M-26 0Q0-22 26 0M-16-12l-4-6M0-16v-7M16-12l4-6', INK, 1.8),
  hand: (c = '#f2c39b') =>
    path(
      'M-11 26V4L-17-5q0-5 5-3l5 6V-18q0-4 3-4t3 4v-4q0-4 3-4t3 4v4q1-3 3-3t3 4v5q1-3 3-2t2 4V8Q13 18 8 26z',
      c,
    ),
  swing: (c = '#a5764a') => line('M-9-45V14M9-45V14', '#f2e2c4', 1.2) + box(-12, 13, 24, 4, c, 1.5),
  crown: (c = '#ffd23f') =>
    path('M-18 12L-20-10-9-1 0-15 9-1 20-10 18 12z', c) +
    dot(-20, -11, 2.4, '#ff5f6d') +
    dot(0, -16, 2.8, '#5aa9ff') +
    dot(20, -11, 2.4, '#ff5f6d') +
    box(-18, 9, 36, 5, '#e0a820', 1),
  mirror: (c = '#dff3ff') =>
    oval(0, -4, 14, 19, '#c9963c') +
    oval(0, -4, 11, 16, c) +
    path(
      'M-6-10L2-17M-7-2L7-14',
      'none',
      ' stroke="#fff" stroke-width="2" stroke-linecap="round"',
    ) +
    box(-2, 14, 4, 12, '#c9963c', 1.5),
  suitcase: (c = '#b8603c') =>
    line('M-6-9V-14H6V-9', '#4b3347', 2.4) +
    box(-18, -9, 36, 25, c, 3) +
    box(-12, -9, 3, 25, '#ffe3b0') +
    box(9, -9, 3, 25, '#ffe3b0'),
  kite: (c = '#ffc93c') =>
    path('M0-20L13-4 0 14-13-4z', c) +
    path('M0-20L13-4H-13zM0-4V14L-13-4z', '#ff5f6d', ' opacity=".75"') +
    line('M0 14q8 6 0 12t2 14', '#fff', 1.2) +
    path('M0 24l-5-3v6zM0 24l5-3v6z', '#5aa9ff'),
  egg: (c = '#fff0dc') =>
    path('M0-20Q15-6 14 6A14 13 0 0 1-14 6Q-15-6 0-20z', c) +
    line('M-13 0l5 4 5-5 5 5 5-5 5 4', '#c9a98a', 1.6),
  chick: (c = '#ffd23f') =>
    dot(0, 2, 11, c) +
    dot(0, -10, 8, c) +
    eyes(0, -11, 3, 1.1) +
    path('M-2-8h4L0-5z', '#ff8a3d') +
    line('M-4 13v4M4 13v4', '#ff8a3d', 1.6),
  chess: (c = '#f4f1f5') =>
    path('M-9 20H9L7 14Q3 8 4-2H-4Q-3 8-7 14z', c) +
    dot(0, -9, 7, c) +
    box(-6, -4, 12, 3, c, 1.5) +
    box(-11, 18, 22, 4, c, 1.5) +
    path('M0-16A7 7 0 0 1 4-3Q3 8 7 14L9 22H0z', SHADE),
  phone: (c = '#e8434f') =>
    path('M-14 18Q-15-4-8-4H8Q15-4 14 18z', c) +
    path('M-19-6Q-18-17 0-17T19-6l-7 2-2-5H-10l-2 5z', c) +
    dot(0, 7, 7, '#fff') +
    dot(0, 7, 2.6, c),
  balloonhouse: () =>
    PARTS.house() +
    line('M-3-19L-9-38M0-19V-42M3-19L9-38', '#fff', 0.8) +
    oval(-11, -44, 7, 8, '#ff5f6d') +
    oval(11, -44, 7, 8, '#5aa9ff') +
    oval(0, -50, 8, 9, '#ffc93c'),
  piano: (c = '#2a2038') =>
    box(-20, -16, 40, 18, c, 2) +
    box(-22, 2, 44, 7, c, 1) +
    box(-20, 3, 40, 4, '#fff') +
    [-16, -12, -4, 0, 4, 12, 16].map((x) => box(x - 1, 3, 2, 2.4, INK)).join('') +
    box(-19, 9, 4, 11, c) +
    box(15, 9, 4, 11, c),
  anchor: (c = '#cfd6e6') =>
    dot(0, -17, 4, 'none', ` stroke="${c}" stroke-width="3"`) +
    line('M0-13V18M-8-6H8M-17 6Q-15 18 0 18T17 6', c, 3.4),
  skull: (c = '#f4f1f5') =>
    path('M-14-4A14 14 0 0 1 14-4Q14 6 8 8V15H-8V8Q-14 6-14-4z', c) +
    dot(-5.5, -3, 4, INK) +
    dot(5.5, -3, 4, INK) +
    path('M-1.500 4h3L0 1z', INK) +
    line('M-3 10v5M3 10v5', INK, 1),
  rain: (c = '#cfe6ff') =>
    line(
      'M-18-12l-4 10M-6-14l-4 10M6-12l-4 10M18-14l-4 10M-12 4l-4 10M0 2l-4 10M12 4l-4 10',
      c,
      1.8,
    ),
  notes: (c = '#ffffff') =>
    line('M-12 8V-10L2-14V4', c, 2) +
    oval(-15, 9, 4, 3, c) +
    oval(-1, 5, 4, 3, c) +
    line('M14 10V-4q6 2 5 7', c, 2) +
    oval(11, 11, 4, 3, c),
  wings: (c = '#ffffff') =>
    path(
      'M-3 0Q-12-18-28-16-24-8-26-4-20-2-21 3-14 4-12 8-6 8-3 0zM3 0Q12-18 28-16 24-8 26-4 20-2 21 3 14 4 12 8 6 8 3 0z',
      c,
    ),
  web: (c = 'rgba(255,255,255,.75)') =>
    line(
      'M0-24V24M-24 0H24M-17-17L17 17M17-17L-17 17M0-10L7-7 10 0 7 7 0 10-7 7-10 0-7-7zM0-19L13-13 19 0 13 13 0 19-13 13-19 0-13-13z',
      c,
      1,
    ),
};

/** Fundo e peças: `nome x y escala giro cor`. As últimas ficam na frente. */
const SCENES = [
  'night|moon 50 40 1.9|swing 50 62 1|person 50 58 .8 0 #ff8a3d',
  'sea|whale 50 46 1.7|lighthouse 52 12 .8|boat 22 112 .7',
  'deep|house 52 100 1.3|fish 24 48 .9|fish 76 34 .6 180 #ffd23f|jelly 30 82 .7',
  'desert|bottle 50 74 2.1|boat 50 88 .9|cactus 86 112 .6',
  'meadow|teacup 50 82 2|paperboat 50 62 .7|butterfly 78 34 .6',
  'space|astronaut 40 88 1.2|flower 72 70 1.3|planet 26 30 1',
  'city|cat 50 78 2.4 0 #2b2340|crescent 22 24 .8|streetlamp 88 104 .8',
  'forest|door 50 88 1.7|owl 78 34 .8|mushroom 18 118 .7',
  'heaven|stairs 46 84 2.1|opendoor 78 32 .9|walker 22 98 .6',
  'room|whale 50 66 1.4|teacup 80 100 .7|lamp 18 84 .9',
  'dusk|elephant 50 56 1.5|balloon 26 20 .8|balloon 76 22 .8 0 #5aa9ff',
  'snow|robot 40 92 1.5|bird 58 58 .6|heart 70 94 .7',
  'night|book 50 92 1.8|castle 50 58 1.2|star 82 28 .5|star 18 40 .4',
  'sea|octopus 50 96 2|crown 50 54 1',
  'deep|piano 48 98 1.4|octopus 48 64 1|notes 80 38 .9',
  'desert|clock 34 100 1.4 -20|clock 70 86 .9 25|hourglass 74 50 1',
  'meadow|snail 50 92 1.8|house 56 60 .9',
  'space|whale 48 66 1.6 -12 #8a7bff|star 20 30 .5|star 84 106 .6|crescent 78 24 .7',
  'city|dragon 50 46 1.7|person 24 110 .7|umbrella 25 92 .8 0 #ff5fa8',
  'forest|fox 34 100 1.3|chess 72 96 1.2|chess 88 104 .8 0 #3a3350',
  'heaven|bicycle 50 72 1.4|wings 50 58 .9|cloud 22 40 .7',
  'room|mirror 36 66 1.8|ghost 36 60 .8|person 74 90 1.1',
  'dusk|baretree 50 86 2|key 32 56 .5|key 64 50 .5|key 56 76 .5|bird 72 34 .5',
  'snow|train 46 88 1.6|bird 80 40 .5 0 #5aa9ff|tree 86 98 .8 0 #dfe9f7',
  'night|eye 50 44 1.6|ladder 50 98 .9|walker 50 110 .5',
  'sea|umbrella 50 78 2 180 #e8434f|cat 50 62 .8 0 #f2a65a|fish 84 118 .5',
  'deep|anchor 50 86 1.6|redballoon 50 48 1.2|redballoon 70 40 1 0 #ffc93c|redballoon 30 42 1 0 #5aa9ff',
  'desert|turtle 48 96 1.7|castle 50 62 1.1',
  'meadow|hand 50 98 1.6 0 #6b9e5c|tree 50 54 1|bird 82 40 .6',
  'space|train 50 78 1.4 -14|moon 82 26 .8|star 20 50 .4|star 34 24 .3',
  'city|redballoon 50 34 2.2|house 50 92 .8|rain 22 60 .9|rain 80 60 .9',
  'forest|candle 50 76 2|butterfly 28 50 .7 0 #ffd23f|butterfly 74 40 .6',
  'heaven|king 50 84 1.5|chess 20 100 .9|chess 80 100 .9 0 #3a3350',
  'room|gift 50 90 1.6|jelly 50 48 1.2|star 78 34 .4',
  'dusk|guitar 50 74 1.7 12|bird 28 42 .6 0 #ffd23f|notes 78 40 1',
  'snow|egg 50 84 2|crown 50 48 .8|chick 84 110 .6',
  'night|fish 30 40 .9 0 #7ae0ff|fish 66 28 .7 0 #ff9fd0|fish 76 58 .9 0 #ffe27a|boat 46 104 1.2',
  'sea|book 50 92 1.5|person 50 72 .7|crescent 80 26 .7',
  'deep|skull 50 100 1.6|fish 50 98 .5|flower 74 90 .8 0 #ffb35c',
  'desert|phone 50 92 1.6|snail 22 118 .5|web 82 34 .7',
  'meadow|umbrella 50 62 2 0 #ff7ac0|rain 50 96 1|elephant 50 104 .7',
  'space|teacup 50 88 1.6|planet 50 54 .8|rocket 82 36 .8 30',
  'city|octopus 50 56 1.8 0 #7a5bd0|train 26 116 .6|crescent 84 20 .5',
  'forest|mirror 50 84 1.9|sun 50 78 .5|fox 84 112 .6',
  'heaven|swing 50 74 1.2|king 50 78 .7|bird 80 44 .6|bird 20 52 .5 0 #5aa9ff',
  'room|bottle 50 80 2|castle 50 90 .7|eye 82 30 .5',
  'dusk|mask 50 60 1.8|person 34 112 .7|walker 66 112 .7',
  'snow|cat 36 90 1.4 0 #e8894a|clock 72 52 1.1|candle 78 104 .8',
  'night|balloonhouse 50 76 1.3|star 18 28 .4|star 84 44 .4',
  'sea|mushroom 50 78 2|paperboat 22 116 .7|bird 82 34 .5',
  'deep|astronaut 44 78 1.4|jelly 78 44 .9|turtle 22 112 .7',
  'desert|elephant 50 90 1.3 0 #c98bdb|umbrella 48 56 1.1|sun 22 28 .6',
  'meadow|key 50 74 2|snail 80 118 .5|flower 18 104 .8 0 #ffb35c',
  'space|door 46 76 1.5 0 #e8434f|astronaut 80 96 .7|star 84 34 .4',
  'city|heart 50 52 2|ladder 50 96 .7|cat 82 112 .6',
  'forest|piano 50 98 1.3|owl 50 66 1|notes 82 44 .9',
  'heaven|island 50 84 1.4|lighthouse 50 58 1.1|kite 82 40 .7',
  'room|opendoor 60 76 1.6 0 #5fb4e6|fish 58 70 .7|suitcase 22 102 .9',
  'dusk|kite 50 44 1.6|fox 32 108 .9|line 0 0 1',
  'snow|hand 50 88 1.7|person 50 52 .6 0 #5aa9ff|heart 80 34 .4',
  'night|dragon 54 80 1.5 0 #b06bd8|candle 22 104 1|book 80 118 .5',
  'sea|bicycle 50 80 1.5|fish 28 112 .7|fish 76 118 .6 0 #ffd23f',
  'deep|train 50 84 1.5 0 #ffb03c|octopus 80 40 .7|fish 22 44 .6',
  'desert|baretree 34 92 1.5|swing 68 82 .9|ghost 68 78 .8',
  'meadow|egg 50 86 1.9 0 #cfe6ff|dragon 50 46 .8|tree 88 104 .7',
  'space|clock 50 60 2|rocket 50 112 .8|planet 84 24 .6',
  'city|piano 50 60 1.3 -14|wings 48 40 1.1|person 22 112 .7',
  'forest|robot 50 88 1.5|flower 78 98 .9|butterfly 40 42 .7 0 #5aa9ff',
  'heaven|elephant 50 78 1.1|wings 52 60 1.2|crown 34 48 .4',
  'room|cactus 28 88 1.2|hourglass 72 80 1.3|redballoon 28 50 .9 0 #ff9fd0',
  'dusk|turtle 50 100 1.4|island 50 72 .9|tree 50 52 .8',
  'snow|mountain 50 74 1.7 0 #7a86b8|eye 46 78 .7|walker 82 112 .6',
];

/** Pipa e linha que faltam nas peças comuns. */
PARTS.line = () => line('M50 66Q44 88 38 102', '#ffffff', 1);

function draw(scene, index) {
  const [ground, ...parts] = scene.split('|');
  const { sky, art } = GROUNDS[ground]();
  const pieces = parts.map((part) => {
    const [name, x, y, scale, turn = '0', color] = part.split(' ');
    const turned = turn === '0' ? '' : ` rotate(${turn})`;
    return `<g transform="translate(${x} ${y}) scale(${scale})${turned}">${PARTS[name](color)}</g>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 140"><defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs><rect width="100" height="140" fill="url(#s)"/>${art}${pieces.join('')}</svg>\n`;
}

await mkdir(DIR, { recursive: true });
for (const name of await readdir(DIR)) if (/^\d+\.svg$/.test(name)) await rm(join(DIR, name));
await Promise.all(
  SCENES.map((scene, index) => writeFile(join(DIR, `${index}.svg`), draw(scene, index))),
);
console.log(`${SCENES.length} tale cards ready`);
