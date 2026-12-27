import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lowerCss } from './legacy-css.mjs';

const cases = {
  'expands :where and :is': ['.a:where(b, .c) d{top:0}', 'b.a d, .a.c d{top:0}'],
  'turns logical properties into physical ones': [
    '.a{inset:0 1px;margin-inline:2px 3px;inline-size:4px}',
    '.a{top:0;right:1px;bottom:0;left:1px;margin-left:2px;margin-right:3px;width:4px}',
  ],
  'keeps the Angular scope placeholder': [
    '.a[_ngcontent-%COMP%]:focus-visible{top:0}',
    '.a[_ngcontent-%COMP%]:focus{top:0}',
  ],
  'splits :not lists': ['.a:not(.b,.c){top:0}', '.a:not(.b):not(.c){top:0}'],
  'drops rules that need :has or RTL': [
    '.a:has(b){top:0}.b:dir(rtl){top:0}.c:dir(ltr){top:0}',
    '.c{top:0}',
  ],
  'replaces flex gap with margins': [
    '.a{display:flex;column-gap:2px}',
    '.a{display:flex;column-gap:2px}.a > * + *{margin-left:2px}',
  ],
  'replaces math functions and env': [
    '.a{width:min(100%, 3px);height:clamp(1px, 2px, 3px);top:env(safe-area-inset-top, 0px)}',
    '.a{width:calc(3px);height:calc(2px);top:calc(0px)}',
  ],
};

for (const [name, [input, expected]] of Object.entries(cases)) {
  test(name, () => assert.equal(lowerCss(input).replace(/\}\s+/g, '}'), expected));
}
