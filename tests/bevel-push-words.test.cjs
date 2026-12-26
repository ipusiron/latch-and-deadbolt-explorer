'use strict';
// How the push on the bevel of a latch bolt is said. The latch bolt is
// 「斜面に沿って押し込まれる」 (pushed in along its bevel); the screen does not
// say 「横から」 (from the side) for it: 横 is only a way on the drawing.
// 「横から」 and "from the side" stay where they tell how a drawing is seen
// (横から見た図, Seen from the side) and which side a door is named from
// (from the side where you pull …). Checked on every tab, lesson card,
// quiz question, the help, the names and descriptions of the figures, the
// noscript of index.html, and in the words of the code.
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot, copy, read } = require('./harness.cjs');
const C = require('../core.js');

const SOURCES = ['app.js', 'core.js', 'door.js', 'latch.js', 'deadbolt.js', 'hook.js', 'toilet.js', 'learn.js', 'quiz.js', 'ui.js', 'draw.js', 'section.js', 'solid.js'];

// ---- The two checks.

// Japanese: after 横から見 (how a drawing is seen) is taken away, no 横から
// is left; the three forms of the push are named one by one as well.
const SEEN_JA = /横から見/g;
function sideJa(text) {
  const found = [];
  for (const form of ['横から押', '横から力', '横からの力']) if (text.includes(form)) found.push(form);
  if (text.replace(SEEN_JA, '').includes('横から')) found.push('横から');
  return found;
}
// English: after the two allowed uses are taken away, no "from the side"
// is left (a push from the side, pushed from the side, a force from the
// side: any of them).
const SEEN_EN = /seen from the side|from the side where you pull/gi;
function sideEn(text) {
  const rest = text.replace(SEEN_EN, '');
  const found = rest.match(/[^.\n]{0,60}from the side[^.\n]{0,20}/gi) || [];
  // (A sliding door is still pulled sideways: that is not this push.)
  const m = rest.match(/(?:push(?:es|ed|ing)?|forces?)\b[^.\n]{0,40}\bfrom (?:one|its|a) side\b/i);
  if (m) found.push(m[0]);
  return found;
}

// ---- Everything on screen, as tests/wording.test.cjs reads it: the text
// of the page and of the figures, and the labels read aloud.
function screen(lang) {
  const page = boot({ lang });
  for (const id of C.TAB_IDS) page.click('tab-' + id);
  page.click('help-open');
  const app = page.document.getElementById('app');
  const other = node => { for (let n = node; n && n.nodeType === 1; n = n.parentNode) if (n.getAttribute('lang') && n.getAttribute('lang') !== lang) return true; return false; };
  const INLINE = new Set(['wbr', 'span', 'b', 'i', 'em', 'strong', 'a', 'small', 'sub', 'sup', 'tspan', 'abbr']);
  const parts = [];
  const walk = node => node.childNodes.forEach(child => {
    if (child.nodeType === 3) { if (!other(child.parentNode)) parts.push(child.data); return; }
    const inline = INLINE.has(child.localName);
    if (!inline) parts.push('\n');
    walk(child);
    if (!inline) parts.push('\n');
  });
  walk(app);
  const texts = [parts.join('')];
  for (const node of app.all()) {
    if (other(node)) continue;
    for (const name of ['aria-label', 'title', 'alt', 'aria-valuetext']) if (node.getAttribute(name)) texts.push(node.getAttribute(name));
  }
  return { page, text: texts.join('\n') };
}

// The code without its comments (the comments are in English and may still
// name the push as the code does: marks.force 'side'). A line comment is
// cut where // follows a space and the quotes before it are closed.
function code(source) {
  const out = [];
  let block = false;
  for (const line of source.split('\n')) {
    let s = line;
    if (block) { const end = s.indexOf('*/'); if (end < 0) continue; s = s.slice(end + 2); block = false; }
    s = s.replace(/\/\*.*?\*\//g, '');
    const open = s.indexOf('/*');
    if (open >= 0 && !/['"`]/.test(s.slice(0, open))) { s = s.slice(0, open); block = true; }
    if (/^\s*\/\//.test(s)) continue;
    for (let at = s.indexOf(' //'); at >= 0; at = s.indexOf(' //', at + 1)) {
      const before = s.slice(0, at).replace(/\\./g, '');
      const closed = ch => (before.split(ch).length - 1) % 2 === 0;
      if (closed("'") && closed('"') && closed('`')) { s = s.slice(0, at); break; }
    }
    out.push(s);
  }
  return out.join('\n');
}

test('the checks find what they look for, and leave how a drawing is seen and the side a door is named from', () => {
  assert.deepEqual(sideJa('横から押すと引き込まれる理由'), ['横から押', '横から']);
  assert.deepEqual(sideJa('斜面に横から力がかかる'), ['横から力', '横から']);
  assert.deepEqual(sideJa('横からの力とは'), ['横からの力', '横から']);
  assert.deepEqual(sideJa('ラッチボルトが横から押し戻されないように'), ['横から押', '横から']);
  assert.deepEqual(sideJa('左は横から見た図で、左が室外です。斜面に沿って押し込まれる理由'), []);
  assert.equal(sideEn('Why a push from the side moves the latch bolt in').length > 0, true);
  assert.equal(sideEn('when the bevel was pushed from the side, the indicator stays').length > 0, true);
  assert.equal(sideEn('A force on the bevel from the side (inswing door)').length > 0, true);
  assert.equal(sideEn('the latch bolt is pushed in from one side').length > 0, true);
  assert.deepEqual(sideEn('Seen from the side. On the left, seen from the side, the outside is on the left. In this tool, it is named from the side where you pull the door toward you to open it.'), []);
  assert.deepEqual(sideEn('Push in along the bevel. The latch bolt is pushed in along its bevel. The guard pin sits beside the flat side of the latch bolt.'), []);
  // The comments are left out of the code that is checked.
  assert.equal(code("const a = 'x'; // a push from the side\n// from the side\n/* from the side */ const b = 'https://example.test/';").includes('from the side'), false);
  assert.equal(code("const a = ['横から押す', 'Push from the side'];").includes('from the side'), true);
});

for (const lang of ['ja', 'en']) {
  test('every tab, lesson card, the help and the figures: the push on the bevel is not said with ' + (lang === 'ja' ? '横から' : 'from the side') + ' (' + lang + ')', () => {
    const { page, text } = screen(lang);
    // All of it was read: the lessons, the help, a figure of card 12.
    assert.ok(text.includes(lang === 'ja' ? '斜面に沿って押し込まれる理由' : 'Why the latch bolt can be pushed in along its bevel'));
    assert.ok(text.includes(lang === 'ja' ? '受座の面で押されている×斜面に沿って押し込む' : 'Held in by the strike × push in along the bevel'));
    assert.ok(text.includes(lang === 'ja' ? '原理だけを示す図です。' : 'show only the principle'));
    assert.deepEqual(lang === 'ja' ? sideJa(text) : sideEn(text), []);
    // What stays: how the drawing of the hook is seen.
    assert.ok(text.includes(lang === 'ja' ? '横から見た図' : 'Seen from the side'));
    assert.deepEqual(copy(page.errors), []);
  });
}

test('every quiz question, with its choices, explanation and hints, in both languages', () => {
  const page = boot({ lang: 'ja' });
  const questions = copy(page.window.LatchQuizTab.QUESTIONS);
  assert.equal(questions.length, 20);
  const words = i => questions.map(q => [q.q[i], q.why[i]].concat(q.choices.map(c => c[i]), q.hints.map(h => h[i])).join('\n')).join('\n');
  assert.deepEqual(sideJa(words(0)), []);
  assert.deepEqual(sideEn(words(1)), []);
  assert.deepEqual(copy(page.errors), []);
});

test('the noscript of index.html, in both languages', () => {
  const box = read('index.html').match(/<noscript>([\s\S]*?)<\/noscript>/)[1];
  const part = lang => box.match(new RegExp('<section lang="' + lang + '">([\\s\\S]*?)</section>'))[1].replace(/<[^>]+>/g, '\n');
  assert.deepEqual(sideJa(part('ja')), []);
  assert.deepEqual(sideEn(part('en')), []);
  // The deadlatch is defined by what it stops.
  assert.ok(part('ja').includes('ラッチボルトが斜面に沿って押し込まれないように、小さな棒（ガードピン）で止める錠です。'));
  assert.ok(part('en').includes('so that it cannot be pushed in along its bevel.'));
});

test('the words of the code (texts shown only after a press, and those read aloud): no 横から but 横から見…, no "from the side" outside the two allowed uses', () => {
  for (const name of SOURCES) {
    const source = read(name);
    // Japanese is only in the words for the screen (and in comments that
    // quote them): the whole file is checked.
    assert.deepEqual(sideJa(source), [], name);
    assert.deepEqual(sideEn(code(source)), [], name);
  }
  // The value in the code is not a word on screen: it stays.
  assert.match(read('section.js'), /force: 'side'|force === 'side'/);
});
