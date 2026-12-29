/**
 * Confere uma tela aberta: nome dos controles, tamanho e alcance dos toques, contraste, tamanho e corte dos textos.
 * Roda dentro da página, até no Chromium 68 do painel: sem `?.`, `??` nem `flatMap`.
 */
function audit({ minTarget, minText }) {
  const found = [];
  const viewWidth = document.documentElement.clientWidth;
  const viewHeight = innerHeight;
  const place = (element) => {
    const names = [];
    for (let node = element; node && node !== document.body; node = node.parentElement) {
      const tag = node.localName;
      const css = typeof node.className === 'string' ? node.className : node.className.baseVal;
      const classes = css
        .split(/\s+/)
        .filter((name) => name && !/^(ng|cdk)-/.test(name))
        .slice(0, 2);
      names.unshift([tag, ...classes].join('.'));
      if (/^(app|mv)-/.test(tag)) break;
    }
    return names.slice(0, 1).concat(names.slice(1).slice(-2)).join(' ');
  };
  const add = (rule, element, detail) => found.push([rule, place(element), String(detail)]);
  const isShown = (element) => {
    const box = element.getBoundingClientRect();
    if (box.width < 1 || box.height < 1) return false;
    for (let node = element; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.visibility === 'hidden' || style.display === 'none' || Number(style.opacity) < 0.05)
        return false;
      if (node.getAttribute('aria-hidden') === 'true') return false;
    }
    return true;
  };
  const parse = (color) => {
    const parts = (color.match(/[\d.]+/g) || []).map(Number);
    if (!color.startsWith('rgb') || parts.length < 3) return null;
    return [parts[0], parts[1], parts[2], parts.length > 3 ? parts[3] : 1];
  };
  const over = (top, below) => [
    ...[0, 1, 2].map((i) => top[i] * top[3] + below[i] * (1 - top[3])),
    1,
  ];
  const light = (color) => {
    const [r, g, b] = color.slice(0, 3).map((value) => {
      const part = value / 255;
      return part <= 0.03928 ? part / 12.92 : Math.pow((part + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  /** Cor atrás do elemento, ou `null` se há imagem ou degradê no caminho. */
  const behind = (element) => {
    const layers = [];
    for (let node = element; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.backgroundImage !== 'none') return null;
      const color = parse(style.backgroundColor);
      if (!color) return null;
      if (color[3] > 0) layers.push(color);
      if (color[3] === 1) break;
      if (style.position === 'absolute' || style.position === 'fixed') return null;
    }
    return layers.reduceRight((below, top) => over(top, below), [13, 6, 16, 1]);
  };

  const controls = [
    ...document.querySelectorAll(
      'button, a[href], input, select, summary, [role="button"], [tabindex="0"]',
    ),
  ].filter(isShown);
  for (const item of controls) {
    const label = item.getAttribute('aria-label') || item.getAttribute('aria-labelledby');
    const image = item.querySelector('img[alt]:not([alt=""]), [aria-label]');
    if (!label && !image && !item.textContent.trim() && !(item.labels && item.labels.length))
      add('no name', item, item.outerHTML.slice(0, 80));
    if (item.disabled) continue;
    const box = item.getBoundingClientRect();
    const isInline = getComputedStyle(item).display === 'inline';
    const smallest = Math.round(Math.min(box.width, box.height));
    if (!isInline && smallest < minTarget) add('small target', item, smallest);
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    if (x < 0 || y < 0 || x >= viewWidth || y >= viewHeight) continue;
    const top = document.elementFromPoint(x, y);
    if (
      top &&
      !item.contains(top) &&
      !top.contains(item) &&
      !(top.closest('label') || item).contains(item)
    )
      add('covered', item, place(top));
  }

  const ids = [...document.querySelectorAll('[id]')].map(({ id }) => id);
  for (const id of new Set(ids.filter((id, index) => ids.indexOf(id) !== index)))
    add('repeated id', document.getElementById(id), id);
  for (const image of document.querySelectorAll('img:not([alt])')) add('no alt', image, image.src);

  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set();
  while (walker.nextNode()) {
    const element = walker.currentNode.parentElement;
    if (
      !walker.currentNode.data.trim() ||
      seen.has(element) ||
      element.closest('svg, script, style')
    )
      continue;
    seen.add(element);
    if (!isShown(element)) continue;
    const style = getComputedStyle(element);
    const size = parseFloat(style.fontSize);
    const text = element.textContent.trim().slice(0, 24);
    if (size < minText) add('small text', element, `${size.toFixed(1)} ${text}`);
    const isCut = style.overflowX === 'hidden' && element.scrollWidth > element.clientWidth + 1;
    if (isCut) add('cut text', element, text);
    if (element.closest(':disabled')) continue;
    const color = parse(style.color);
    const base = behind(element);
    if (!color || !base) continue;
    let opacity = 1;
    for (let node = element; node; node = node.parentElement)
      opacity *= Number(getComputedStyle(node).opacity);
    const shown = over([color[0], color[1], color[2], color[3] * opacity], base);
    const [a, b] = [light(shown), light(base)].sort((one, two) => two - one);
    const ratio = (a + 0.05) / (b + 0.05);
    const isLarge = size >= 24 || (size >= 18.6 && Number(style.fontWeight) >= 700);
    if (ratio < (isLarge ? 3 : 4.5)) add('contrast', element, `${ratio.toFixed(2)} ${text}`);
  }
  return found;
}

const findings = new Map();

/** Junta o mesmo achado de várias telas em uma linha. */
export async function auditScreen(page, kind, name) {
  const limits = kind === 'panel' ? { minTarget: 0, minText: 18 } : { minTarget: 36, minText: 11 };
  for (const [rule, place, detail] of await page.evaluate(
    `(${audit})(${JSON.stringify(limits)})`,
  )) {
    const key = `${kind} | ${rule} | ${place}`;
    const found = findings.get(key) ?? { screens: new Set(), detail };
    found.screens.add(name);
    findings.set(key, found);
  }
}

export const auditReport = () =>
  [...findings]
    .sort(([one], [two]) => one.localeCompare(two))
    .map(
      ([key, { screens, detail }]) => `${key} | ${detail} | ${[...screens].slice(0, 5).join(', ')}`,
    );
