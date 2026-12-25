'use strict';
// Two rules of the style sheet. The ring of the focus on the selected tab
// (the tab that takes the focus in the row) is drawn in the color of its
// words, so that it shows on its dark ground, and in the system colors
// with forced colors. In print, a heading stays with what follows it, and
// the first card of a tab may break between its parts (laid out as a
// block), so that the first page does not hold only the title and the
// guide; figures, results and tables do not break.
const test = require('node:test');
const assert = require('node:assert/strict');
const { read } = require('./harness.cjs');

const css = read('css/base.css');
// The rules of one block (@media print, @media(forced-colors:active)).
function block(name) {
  const at = css.indexOf(name);
  assert.ok(at >= 0, name);
  let depth = 0, i = css.indexOf('{', at);
  const start = i;
  for (; i < css.length; i += 1) {
    if (css[i] === '{') depth += 1;
    else if (css[i] === '}') { depth -= 1; if (!depth) break; }
  }
  return css.slice(start + 1, i).replace(/\/\*[\s\S]*?\*\//g, '');
}
const declarations = (text, selector) => {
  const at = text.indexOf(selector + '{');
  assert.ok(at >= 0, selector);
  return text.slice(at + selector.length + 1, text.indexOf('}', at));
};
// The contrast of two colors (#rrggbb).
function ratio(a, b) {
  const lum = hex => {
    const v = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

test('the selected tab: its ring of the focus is in the color of its words, inside it, and shows on its ground in both themes and with forced colors', () => {
  const rule = declarations(css, '.tabs [role=tab][aria-selected=true]:focus-visible');
  assert.match(rule, /outline-color:var\(--on-accent\)/);
  assert.match(rule, /outline-offset:-5px/);
  // The colors of the two themes: the ring against the ground of the tab.
  const long = hex => hex.length === 4 ? '#' + [...hex.slice(1)].map(c => c + c).join('') : hex;
  const value = (theme, name) => long(new RegExp(theme + '\\{[^}]*--' + name + ':(#[0-9a-f]{6}|#[0-9a-f]{3})\\b').exec(css)[1]);
  for (const theme of [':root', ':root\\[data-theme="dark"\\]']) {
    const ring = value(theme, 'on-accent'), ground = value(theme, 'accent');
    assert.ok(ratio(ring, ground) >= 4.5, theme + ' ' + ratio(ring, ground).toFixed(2));
  }
  // The ring of the other tabs and controls keeps --focus.
  assert.match(css, /:focus-visible\{outline:3px solid var\(--focus\);outline-offset:3px\}/);
  // With forced colors the selected tab is Highlight: its ring HighlightText.
  const forced = block('@media(forced-colors:active)');
  assert.match(declarations(forced, '.tabs [role=tab][aria-selected=true]:focus-visible'), /outline-color:HighlightText/);
});

test('print: a heading stays with what follows; the first card of a tab may break as a block; figures, results and tables do not break', () => {
  const print = block('@media print');
  assert.match(print, /\.card\{break-inside:avoid;box-shadow:none\}/);
  assert.match(declarations(print, '.group-head,.card-head'), /break-after:avoid/);
  const first = '.panel .group:first-of-type>.cards>.card:first-child';
  const rule = declarations(print, first);
  assert.match(rule, /display:block/);
  assert.match(rule, /break-inside:auto/);
  // The gap of the grid between its parts, and its figures in the middle.
  assert.match(declarations(print, first + '>*+*'), /margin-top:\.7rem/);
  assert.match(declarations(print, first + '>*'), /margin-inline:auto/);
  assert.match(declarations(print, '.stage,.pair-item,.result,.compare,.table-wrap'), /break-inside:avoid/);
  // The rule for the first card comes after the rule for every card.
  assert.ok(print.indexOf(first + '{') > print.indexOf('.card{break-inside:avoid'));
});
