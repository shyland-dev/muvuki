// Converte CSS moderno para o Chromium 68. O painel é sempre LTR, então as propriedades lógicas viram físicas.
import postcss from 'postcss';
import selectorParser from 'postcss-selector-parser';

const SIDES = {
  'block-start': 'top',
  'inline-end': 'right',
  'block-end': 'bottom',
  'inline-start': 'left',
};
const PROPS = {
  'inline-size': 'width',
  'block-size': 'height',
  'min-inline-size': 'min-width',
  'min-block-size': 'min-height',
  'max-inline-size': 'max-width',
  'max-block-size': 'max-height',
  'border-start-start-radius': 'border-top-left-radius',
  'border-start-end-radius': 'border-top-right-radius',
  'border-end-start-radius': 'border-bottom-left-radius',
  'border-end-end-radius': 'border-bottom-right-radius',
};
for (const [logical, side] of Object.entries(SIDES)) {
  for (const box of ['margin', 'padding', 'scroll-margin', 'scroll-padding'])
    PROPS[`${box}-${logical}`] = `${box}-${side}`;
  for (const part of ['', '-width', '-style', '-color'])
    PROPS[`border-${logical}${part}`] = `border-${side}${part}`;
  PROPS[`inset-${logical}`] = side;
}
// Propriedades de eixo: um ou dois valores.
const AXES = {};
for (const box of ['margin', 'padding', 'inset', 'scroll-margin', 'scroll-padding']) {
  AXES[`${box}-inline`] = [`${box}-inline-start`, `${box}-inline-end`];
  AXES[`${box}-block`] = [`${box}-block-start`, `${box}-block-end`];
}

/** Separa por um caractere, ignorando o que está dentro de parênteses. */
function split(text, isSeparator) {
  const parts = [];
  let depth = 0;
  let current = '';
  for (const char of text) {
    if (char === '(') depth++;
    if (char === ')') depth--;
    if (depth === 0 && isSeparator(char)) {
      parts.push(current);
      current = '';
    } else current += char;
  }
  parts.push(current);
  return parts.map((part) => part.trim()).filter(Boolean);
}

/** Troca min(), max(), clamp() e env(), que o Chromium 68 não entende, por um valor fixo aproximado. */
function lowerFunctions(value) {
  const match = /(^|[^\w-])(min|max|clamp|env)\(/.exec(value);
  if (!match) return value;
  const start = match.index + match[1].length;
  const open = start + match[2].length;
  let depth = 0;
  let end = open;
  for (; end < value.length; end++) {
    if (value[end] === '(') depth++;
    if (value[end] === ')' && --depth === 0) break;
  }
  const args = split(value.slice(open + 1, end), (char) => char === ',');
  const pick = {
    min: () => args.find((arg) => !/%|dynamic/.test(arg)) ?? args[0],
    max: () => args.find((arg) => !/safe-area/.test(arg)) ?? args[0],
    clamp: () => args[1],
    env: () => args[1] ?? '0px',
  }[match[2]]();
  return lowerFunctions(`${value.slice(0, start)}calc(${pick})${value.slice(end + 1)}`);
}

/** Devolve os seletores equivalentes que o Chromium 68 entende (lista vazia = descartar). */
function lowerSelector(selector) {
  const root = selectorParser().astSync(selector);
  const list = root.nodes[0];
  let expanded = null;
  let unsupported = false;
  list.walkPseudos((pseudo) => {
    if (expanded || unsupported) return;
    if (pseudo.value === ':focus-visible') pseudo.value = ':focus';
    else if (
      pseudo.value === ':has' ||
      pseudo.value === ':modal' ||
      pseudo.value === ':popover-open'
    )
      unsupported = true;
    else if (pseudo.value === ':dir') {
      if (pseudo.nodes.toString().includes('rtl')) unsupported = true;
      else pseudo.remove();
    } else if (pseudo.value === ':is' || pseudo.value === ':where') {
      const options = pseudo.nodes.map((node) => node.toString().trim());
      const marker = '.__option__';
      pseudo.replaceWith(selectorParser.className({ value: '__option__' }));
      const base = list.toString();
      expanded = options.map((option) => {
        // `x:is(tag)`: a tag precisa vir antes dos demais seletores simples.
        const at = base.indexOf(marker);
        const isTag = /^[a-z*]/i.test(option);
        if (!isTag) return base.replace(marker, option);
        const from =
          Math.max(...[' ', '>', '+', '~', '('].map((char) => base.lastIndexOf(char, at))) + 1;
        return base.slice(0, from) + option + base.slice(from, at) + base.slice(at + marker.length);
      });
    } else if (pseudo.value === ':not' && pseudo.nodes.length > 1) {
      const options = pseudo.nodes.map((node) => node.toString().trim());
      pseudo.replaceWith(
        selectorParser.tag({ value: options.map((option) => `:not(${option})`).join('') }),
      );
      expanded = [list.toString()];
    }
  });
  if (unsupported) return [];
  return expanded ? expanded.flatMap(lowerSelector) : [list.toString()];
}

const plugin = {
  postcssPlugin: 'muvuki-legacy',
  Once(root) {
    root.walkDecls((decl) => {
      if (AXES[decl.prop]) {
        const [first, second = first] = split(decl.value, (char) => char === ' ');
        const [startProp, endProp] = AXES[decl.prop];
        decl.cloneBefore({ prop: startProp, value: first });
        decl.cloneBefore({ prop: endProp, value: second });
        decl.remove();
      } else if (decl.prop === 'inset') {
        const [top, right = top, bottom = top, left = right] = split(
          decl.value,
          (char) => char === ' ',
        );
        for (const [prop, value] of Object.entries({ top, right, bottom, left }))
          decl.cloneBefore({ prop, value });
        decl.remove();
      }
    });
    root.walkDecls((decl) => {
      decl.prop = PROPS[decl.prop] ?? decl.prop;
      if (/^(transition|transition-property|will-change)$/.test(decl.prop)) {
        decl.value = decl.value.replace(/[a-z][a-z-]*/g, (word) => PROPS[word] ?? word);
      }
      decl.value = lowerFunctions(decl.value);
    });
    root.walkRules((rule) => {
      if (rule.parent.type === 'atrule' && /keyframes$/.test(rule.parent.name)) return;
      const selectors = [...new Set(rule.selectors.flatMap(lowerSelector))];
      if (!selectors.length) return rule.remove();
      rule.selectors = selectors;

      // `gap` em flexbox chegou no Chromium 84: vira margem entre os filhos.
      const get = (prop) =>
        rule.nodes.filter((node) => node.type === 'decl' && node.prop === prop).at(-1)?.value;
      if (!/^(inline-)?flex$/.test(get('display') ?? '')) return;
      const column = (get('flex-direction') ?? 'row').startsWith('column');
      const gap = get(column ? 'row-gap' : 'column-gap');
      if (!gap) return;
      const spacer = postcss.rule({
        selectors: selectors
          .filter((item) => !item.includes('::'))
          .map((item) => `${item} > * + *`),
      });
      if (!spacer.selector) return;
      spacer.append({ prop: column ? 'margin-top' : 'margin-left', value: gap });
      rule.after(spacer);
    });
  },
};

export function lowerCss(css) {
  // O Angular usa %COMP% nos atributos de escopo, e o parser de seletores não aceita `%`.
  const input = css.replaceAll('%COMP%', 'NGCOMP');
  return postcss([plugin]).process(input, { from: undefined }).css.replaceAll('NGCOMP', '%COMP%');
}
