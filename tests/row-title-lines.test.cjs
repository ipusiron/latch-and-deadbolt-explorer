'use strict';
// The title of a row on a line of its own (section.js). It keeps its size
// (16 units). A title too long for one line of the figure, by D.measure
// (which keeps room for the widest letters), is broken after its × and
// drawn on two lines: one text, each line a tspan, so that the text of the
// element stays the title as given. The figures shown together (the four
// cases of 座学12) pass the titles of them all (opts.titleSet): when one
// takes two lines, every figure of the set keeps room for two and breaks
// its own title after its ×, so that the figures stay level. Nothing under
// the title moves nearer to it. Nodes of the test DOM never go into
// assert: strings, numbers, true and false.
const test = require('node:test');
const assert = require('node:assert/strict');
const { load, svgIn, boot, copy } = require('./harness.cjs');

const win = load(['core.js', 'draw.js', 'section.js']);
const D = win.LatchDiagrams, S = win.LatchSection;
let count = 0;
const fresh = () => svgIn(win, 'row-title-' + (++count));
const num = (node, name) => Number(node.getAttribute(name));
const row = over => Object.assign({ cut: 'latch', swing: 'in', mount: 'correct', gap: 0, latch: 1, deadbolt: 0, pin: 'none', strike: 'fit', marks: {} }, over);
const drawn = opts => { const svg = fresh(); S.draw(svg, Object.assign({ lang: 'ja', frame: true, names: 'all', pick: null, travel: 0 }, opts)); return svg; };
const heightOf = svg => Number(svg.getAttribute('viewBox').split(' ')[3]);
const same = svg => svg.innerHTML.replace(/row-title-\d+/g, 'figure');

// The titles of the four cases of 座学12.
const FOUR = {
  ja: ['受座の面で押されている×斜面に沿って押し込む', '受座の面で押されている×ハンドル', '押されていない×斜面に沿って押し込む', '押されていない×ハンドル'],
  en: ['Held in by the strike × push in along the bevel', 'Held in by the strike × handle', 'Not held in × push in along the bevel', 'Not held in × handle']
};
const W = 360, LEFT = 6, SIZE = 16, STEP = 20, ROOM = W - 2 * LEFT;
// The figure of case i (0 and 1: shut in the frame; 2 and 3: the door open).
function caseOf(lang, i, extra) {
  const pressed = i < 2, side = i % 2 === 0, title = FOUR[lang][i];
  return Object.assign({ lang, view: 'case', frame: pressed, names: i === 0 ? 'all' : 'pin',
    rows: [row({ title, pin: pressed ? 'pressed' : 'free', latch: pressed && side ? 1 : 0, pinMoves: !pressed,
      marks: Object.assign(side ? { force: 'side' } : { link: { from: 'spindle', active: true, move: 'in' } }, { tags: [{ text: lang === 'ja' ? '動かない' : 'Does not move', at: 'latch' }] }) })] }, extra);
}
const titleOf = svg => svg.querySelector('[data-part="row-title"]');
const linesOf = svg => titleOf(svg).querySelectorAll('tspan').map(t => ({ text: t.textContent, x: num(t, 'x'), y: num(t, 'y') }));

test('the widths: by D.measure the Japanese titles of 座学12 fit on one line of the figure, the longest English one does not', () => {
  const wide = lang => FOUR[lang].map(t => Math.round(D.measure(t, SIZE) * 10) / 10);
  assert.deepEqual(wide('ja'), [345.3, 249.3, 281.3, 185.3]);
  assert.deepEqual(wide('en'), [436.2, 278.4, 343.4, 185.6]);
  assert.equal(wide('ja').every(w => w <= ROOM), true);
  assert.equal(wide('en')[0] > ROOM, true);
  // Each line of a broken title fits.
  for (const t of FOUR.en) for (const part of [t.slice(0, t.indexOf('×') + 1), t.slice(t.indexOf('×') + 2)]) assert.ok(D.measure(part, SIZE) <= ROOM, part);
});

test('a title that fits is one line, as before: one text with no tspan, at the left edge, 16 units', () => {
  for (let i = 0; i < 4; i += 1) {
    const svg = drawn(caseOf('ja', i)), title = titleOf(svg);
    assert.equal(title.textContent, FOUR.ja[i]);
    assert.equal(title.querySelectorAll('tspan').length, 0, FOUR.ja[i]);
    assert.equal(title.getAttribute('data-lines') === null, true);
    assert.equal(num(title, 'x') === LEFT && num(title, 'font-size') === SIZE, true);
    // The set of the four Japanese titles changes nothing.
    assert.equal(same(drawn(caseOf('ja', i, { titleSet: FOUR.ja }))), same(svg), FOUR.ja[i]);
    assert.equal(same(drawn(caseOf('ja', i, { titleSet: [] }))), same(svg), FOUR.ja[i]);
  }
});

test('a title too long for one line: two lines, broken after the ×, the letters as large; its text is the title as given', () => {
  const svg = drawn(caseOf('en', 0)), title = titleOf(svg);
  assert.equal(svg.querySelectorAll('[data-part="row-title"]').length, 1);
  assert.equal(title.textContent, FOUR.en[0]);
  assert.equal(title.getAttribute('data-lines'), '2');
  assert.equal(num(title, 'font-size'), SIZE);
  const lines = linesOf(svg);
  assert.deepEqual(lines.map(l => l.text.trim()), ['Held in by the strike ×', 'push in along the bevel']);
  assert.equal(lines.every(l => l.x === LEFT), true);
  assert.equal(lines[0].y === num(title, 'y') && Math.abs(lines[1].y - lines[0].y - STEP) < 0.01, true, JSON.stringify(lines));
  // The figure is taller by that one line, and everything under the title
  // is that much lower: the same figure with a short title, moved down.
  const short = drawn(caseOf('en', 0, { rows: [Object.assign({}, caseOf('en', 0).rows[0], { title: 'Held in × push' })] }));
  assert.equal(titleOf(short).querySelectorAll('tspan').length, 0);
  assert.equal(heightOf(svg) - heightOf(short), STEP);
  const tops = s => s.querySelectorAll('[data-part="name-card"], [data-part="tag"] rect, clipPath rect').map(r => num(r, 'y'));
  assert.equal(tops(svg).length > 4 && tops(svg).length === tops(short).length, true);
  tops(svg).forEach((y, i) => assert.ok(Math.abs(y - tops(short)[i] - STEP) < 0.011, i + ': ' + y + ' / ' + tops(short)[i]));
  // The second line stands clear of the names in the band under it.
  const first = Math.min(...svg.querySelectorAll('[data-part="name-card"], [data-part="force-text-card"] rect').map(r => num(r, 'y')));
  assert.ok(first >= lines[1].y + 4, first + ' / ' + lines[1].y);
});

test('the four figures of a set stay level: with the titles of the set, every figure keeps two lines and breaks its own title after its ×', () => {
  const alone = FOUR.en.map((t, i) => drawn(caseOf('en', i))), set = FOUR.en.map((t, i) => drawn(caseOf('en', i, { titleSet: FOUR.en })));
  // Alone, only the long title takes two lines.
  assert.deepEqual(alone.map(svg => titleOf(svg).querySelectorAll('tspan').length), [2, 0, 0, 0]);
  // In the set, all four do.
  set.forEach(function (svg, i) {
    const title = titleOf(svg), lines = linesOf(svg), at = FOUR.en[i];
    assert.equal(title.textContent, at);
    assert.equal(lines.length, 2, at);
    assert.equal(lines[0].text.trim().endsWith('×') && lines[1].text === at.slice(at.indexOf('×') + 2), true, at);
    assert.equal(lines.every(l => l.x === LEFT) && Math.abs(lines[1].y - lines[0].y - STEP) < 0.01, true, at);
    assert.equal(heightOf(svg) - heightOf(alone[i]), i === 0 ? 0 : STEP, at);
    // No line runs out of the figure, by the closer width of the words as drawn.
    for (const l of lines) assert.ok(LEFT + S.wordWidth(l.text.trim(), SIZE) <= W - LEFT, l.text);
  });
  // The two figures side by side have the same height, and their rows start
  // at the same height (shut: 0 and 1; open: 2 and 3).
  const boxTop = svg => num(svg.querySelector('clipPath rect'), 'y');
  for (const [a, b] of [[0, 1], [2, 3]]) {
    assert.equal(heightOf(set[a]), heightOf(set[b]), a + '/' + b);
    assert.equal(boxTop(set[a]), boxTop(set[b]), a + '/' + b);
    assert.equal(linesOf(set[a])[0].y === linesOf(set[b])[0].y && linesOf(set[a])[1].y === linesOf(set[b])[1].y, true, a + '/' + b);
  }
  // The first figure is the same with or without the set.
  assert.equal(same(set[0]), same(alone[0]));
});

test('only a title with a × is broken, and only where both lines fit; a title in the band of the names stays as it is', () => {
  // Long, with no ×: one line, as given.
  const long = 'A title with no cross in it that is far too long for one line of a figure';
  const plain = drawn({ lang: 'en', view: 'latch', rows: [row({ title: long })] });
  assert.equal(titleOf(plain).querySelectorAll('tspan').length, 0);
  assert.equal(titleOf(plain).textContent, long);
  // A × at the very end or the very start: nothing to break.
  for (const title of ['Held in by the strike and pushed in along the bevel ×', '× held in by the strike and pushed in along the bevel']) {
    assert.equal(titleOf(drawn({ lang: 'en', view: 'latch', rows: [row({ title })] })).querySelectorAll('tspan').length, 0, title);
  }
  // Two rows of the whole edge: the titles stand in the band of the names
  // (not on a line of their own) and are never broken.
  const two = drawn({ lang: 'en', view: 'edge', titleSet: FOUR.en, rows: [row({ title: 'Opens inward × one' }), row({ title: 'Opens outward × two', swing: 'out' })] });
  assert.deepEqual(two.querySelectorAll('[data-part="row-title"]').map(t => t.querySelectorAll('tspan').length), [0, 0]);
  assert.equal(same(two), same(drawn({ lang: 'en', view: 'edge', rows: [row({ title: 'Opens inward × one' }), row({ title: 'Opens outward × two', swing: 'out' })] })));
  // A set that is not a list, or holds nothing: as without it.
  const base = same(drawn(caseOf('en', 1)));
  for (const titleSet of [null, undefined, 'Held in by the strike × push in along the bevel', [null, '']]) assert.equal(same(drawn(caseOf('en', 1, { titleSet }))), base, String(titleSet));
});

test('in the page: the four figures of 座学12 have their titles as given; side by side they are level, in both languages', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#theory-12', reduce: true });
    const ids = ['learn-12-pressed-side', 'learn-12-pressed-handle', 'learn-12-free-side', 'learn-12-free-handle'];
    const svgs = ids.map(id => page.need(id));
    const titles = svgs.map(svg => titleOf(svg).textContent);
    // Each title is its state × what is done, and no line of it is longer
    // than the room of the figure.
    svgs.forEach(function (svg, i) {
      const title = titleOf(svg), lines = title.querySelectorAll('tspan').map(t => t.textContent.trim());
      assert.equal(titles[i].includes('×'), true, lang + ' ' + ids[i]);
      for (const l of lines.length ? lines : [titles[i]]) assert.ok(D.measure(l, SIZE) <= ROOM, lang + ' ' + l + ' ' + D.measure(l, SIZE));
      assert.equal(num(title, 'font-size'), SIZE, lang + ' ' + ids[i]);
    });
    // Level: the same number of lines in all four, and the two of a pair
    // as tall as each other.
    const counts = svgs.map(svg => titleOf(svg).querySelectorAll('tspan').length);
    assert.equal(counts.every(c => c === counts[0]), true, lang + ' ' + counts.join(','));
    assert.equal(heightOf(svgs[0]) === heightOf(svgs[1]) && heightOf(svgs[2]) === heightOf(svgs[3]), true, lang);
    assert.deepEqual(copy(page.errors), [], lang);
  }
});
