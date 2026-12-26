'use strict';
// The colors of the figures that show a thin plate on the bevel.
// The plate (marks.force 'side' of section.js) is the one part in a bright
// color of its own (draw.js MATERIALS.push), on a white edge, so that it
// reads as a thing that does not belong to the lock: far from the brass of
// the latch bolt, the dark plates, the white gap, the red of a mark and the
// blue of a tag, for every kind of color vision, and 40 or more from the
// parts it touches in gray. Where the plate was once the door has opened:
// fine dots in the color of its edge. The sample of the legend has the same
// fill and edge. Its name 板 keeps the dark line, dot and letters of every
// name. A tag whose words say that the latch bolt holds (tone 'safe') has
// its words in blue (draw.js SAFE, the blue of 空き in toilet.js); every
// other tag is drawn as ever. A figure for one ink (capture-figures.py
// --ink) draws the blue words and the lines of the plate black. Nodes of
// the test DOM never go into assert: strings, numbers, true and false.
const test = require('node:test');
const assert = require('node:assert/strict');
const { load, svgIn, boot, read, copy } = require('./harness.cjs');

const win = load(['core.js', 'draw.js', 'ui.js', 'section.js']);
const D = win.LatchDiagrams, S = win.LatchSection, UI = win.LatchUI;
let count = 0;
const fresh = () => svgIn(win, 'plate-color-' + (++count));
const row = over => Object.assign({ cut: 'latch', swing: 'in', mount: 'correct', gap: 0, latch: 1, deadbolt: 0, pin: 'none', strike: 'fit', marks: { force: 'side' } }, over);
const drawn = opts => { const svg = fresh(); S.draw(svg, Object.assign({ lang: 'ja', frame: true, names: 'all', pick: null, travel: 0 }, opts)); return svg; };
const attr = (node, name) => node === null ? 'none found' : String(node.getAttribute(name));

const PLATE = '#f0368f', EDGE = '#7a1245', BLUE = '#1d5bc4', WHITE = '#ffffff';

// WCAG 2 contrast, gray as Pillow's convert('L'), and the colors as seen
// with a deficiency of color vision (Machado, Oliveira and Fernandes 2009,
// severity 1, on linear RGB), compared in CIELAB (ΔE 1976).
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lin = c => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const lum = c => { const [r, g, b] = c.map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const [x, y] = [lum(rgb(a)), lum(rgb(b))].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const gray = h => { const c = rgb(h); return 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]; };
const VISION = {
  usual: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]],
  tritan: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.303900]]
};
const seen = (h, kind) => { const v = rgb(h).map(lin); return VISION[kind].map(m => Math.min(1, Math.max(0, m[0] * v[0] + m[1] * v[1] + m[2] * v[2]))); };
function lab(v) {
  const x = (0.4124 * v[0] + 0.3576 * v[1] + 0.1805 * v[2]) / 0.95047, y = 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2], z = (0.0193 * v[0] + 0.1192 * v[1] + 0.9505 * v[2]) / 1.08883;
  const f = t => t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116;
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}
const apart = (a, b, kind) => { const p = lab(seen(a, kind)), q = lab(seen(b, kind)); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };

// The figures that show the plate: round the latch bolt (座学10・14, the
// cards of 「トイレのドア」), the lock case shut in its frame and the open
// door (座学12).
const FIGURES = {
  'round the latch bolt': { view: 'latch', rows: [row({})] },
  'round the latch bolt, room for the open door': { view: 'latch', travel: 0.9, rows: [row({})] },
  'on its way in': { view: 'latch', travel: 0.9, rows: [row({ marks: { force: 'side', insert: 0.4 } })] },
  'the lock case, shut': { view: 'case', rows: [row({ pin: 'pressed' })] },
  'the lock case, open': { view: 'case', frame: false, rows: [row({ pin: 'free', latch: 0, pinMoves: true })] }
};

test('the color of the plate: a bright fill and a darker edge of the same hue; in gray 40 or more from the parts it touches; apart from the other colors of a figure for every kind of color vision', () => {
  const M = D.MATERIALS;
  assert.equal(M.push.fill, PLATE);
  assert.equal(M.push.edge, EDGE);
  // In gray about 120: the latch bolt it meets, the dark plate it lies
  // against and the white of the gap.
  assert.ok(Math.abs(gray(PLATE) - 120) < 2, String(gray(PLATE)));
  for (const other of [M.latch.fill, M.plate.fill, WHITE]) assert.ok(Math.abs(gray(PLATE) - gray(other)) >= 40, other + ' ' + Math.abs(gray(PLATE) - gray(other)));
  assert.equal(D.luma(PLATE), gray(PLATE));
  // It reads as a shape on the white of the gap and on the dark plates
  // (3:1 or more), and its edge is darker than its fill.
  assert.ok(contrast(PLATE, WHITE) >= 3.5, 'on white ' + contrast(PLATE, WHITE));
  assert.ok(contrast(PLATE, M.plate.fill) >= 3.2, 'on the dark plates ' + contrast(PLATE, M.plate.fill));
  assert.ok(gray(PLATE) - gray(EDGE) >= 40 && contrast(EDGE, WHITE) >= 7, 'the edge');
  // No part of a figure has its color: not the brass of the latch bolt, the
  // dark plates, the white gap, the red of a mark or the blue of a tag.
  for (const kind of Object.keys(VISION)) {
    for (const [name, other] of [['the latch bolt', M.latch.fill], ['the dark plates', M.plate.fill], ['white', WHITE], ['a mark', D.MARK.color], ['the blue words', D.SAFE]]) {
      assert.ok(apart(PLATE, other, kind) >= 20, kind + ': ' + name + ' ' + apart(PLATE, other, kind).toFixed(1));
    }
  }
  // The only material with a color of its own: no other fill is this far from gray.
  const chroma = h => Math.max(...rgb(h)) - Math.min(...rgb(h));
  assert.ok(chroma(PLATE) > 150);
  for (const name of Object.keys(M)) if (name !== 'push' && name !== 'latch') assert.ok(chroma(M[name].fill) <= 40, name);
});

test('in the figures: the plate in its fill and its edge on a white edge; its shape, its place and its name as before', () => {
  for (const [name, opts] of Object.entries(FIGURES)) {
    for (const lang of ['ja', 'en']) {
      const svg = drawn(Object.assign({}, opts, { lang })), at = name + ' ' + lang;
      const force = svg.querySelector('[data-part="force"][data-force="side"]');
      assert.equal(force !== null, true, at);
      // The white edge first, then the plate on it: the same shape.
      assert.deepEqual(force.children.map(c => c.localName + ':' + (c.getAttribute('data-part') || '')), ['path:', 'path:force-plate'], at);
      const [white, plate] = force.children;
      assert.equal(attr(plate, 'fill'), PLATE, at);
      assert.equal(attr(plate, 'stroke'), EDGE, at);
      assert.equal(attr(plate, 'stroke-width'), '1.2', at);
      assert.equal(plate.getAttribute('stroke-dasharray') === null, true, at);
      assert.equal(attr(white, 'fill') === WHITE && attr(white, 'stroke') === WHITE && attr(white, 'stroke-width') === '3', true, at + ': the white edge');
      assert.equal(attr(white, 'd'), attr(plate, 'd'), at);
      // Nothing else in a figure has the colors of the plate.
      const colored = svg.all().filter(n => [PLATE, EDGE].includes(String(n.getAttribute('fill')).toLowerCase()) || [PLATE, EDGE].includes(String(n.getAttribute('stroke')).toLowerCase()));
      assert.deepEqual(colored.map(n => n.getAttribute('data-part')), ['force-plate'], at);
      // Its name, where the figure names it: the dark line, dot and letters of every name, on white.
      const card = svg.querySelector('[data-part="force-text-card"]');
      assert.equal(card !== null, name !== 'on its way in', at);
      if (card !== null) {
        assert.equal(attr(card.querySelector('[data-part="force-lead"]'), 'stroke'), D.INK, at);
        assert.equal(attr(card.querySelector('[data-part="force-dot"]'), 'fill'), D.INK, at);
        assert.equal(attr(card.querySelector('[data-part="force-dot"]'), 'stroke'), WHITE, at);
        assert.equal(attr(card.querySelector('[data-part="force-text"]'), 'fill'), D.INK, at);
        assert.equal(card.querySelector('[data-part="force-text"]').textContent, lang === 'ja' ? '板' : 'Thin plate', at);
        assert.equal(attr(card.querySelector('rect'), 'fill'), WHITE, at);
      }
    }
  }
});

test('the values of the plate in section.js are as before: its thickness, how far back it starts and how long it is drawn', () => {
  assert.deepEqual(copy(S.PLATE), { thick: 0.045, reach: 0.62, length: 1.4 });
});

test('once the door has opened: the plate stays in fine dots in the color of its edge, with no fill; the dots of the door beside it stay dark', () => {
  for (const lang of ['ja', 'en']) {
    const svg = drawn({ lang, view: 'latch', travel: 0.9, sides: { outside: lang === 'ja' ? '外側' : 'Outside', room: lang === 'ja' ? '内側' : 'Inside' },
      rows: [row({ gap: 0.55, latch: 0.3, marks: { force: 'side', opened: true } })] });
    const force = svg.querySelector('[data-part="force"]');
    assert.equal(attr(force, 'data-over'), 'true', lang);
    assert.deepEqual(force.children.map(c => c.getAttribute('data-part')), ['force-before'], lang);
    const dots = force.children[0];
    assert.equal(attr(dots, 'stroke'), EDGE, lang);
    assert.equal(attr(dots, 'fill'), 'none', lang);
    assert.equal(attr(dots, 'stroke-dasharray'), D.LINE.before.dash, lang);
    assert.equal(attr(dots, 'stroke-width'), String(D.LINE.before.width), lang);
    // Where the door was: fine dots too, in the dark ink of every line.
    const before = svg.querySelector('[data-part="door-before"]');
    assert.equal(before !== null, true, lang);
    const line = before.localName === 'g' ? before.querySelector('[stroke-dasharray]') : before;
    assert.equal(attr(line, 'stroke-dasharray'), D.LINE.before.dash, lang);
    assert.equal(attr(line, 'stroke'), D.INK, lang);
    assert.equal(svg.querySelectorAll('[data-part="force-plate"]').length, 0, lang);
  }
});

test('the sample of the legend: the fill and the edge of the plate', () => {
  assert.equal(UI.SWATCHES.includes('push'), true);
  const sample = UI.swatch('push');
  assert.equal(/^<svg [^>]+><rect [^>]*\/><\/svg>$/.test(sample), true, sample);
  assert.equal(sample.includes('fill="' + D.MATERIALS.push.fill + '"'), true, sample);
  assert.equal(sample.includes('stroke="' + D.MATERIALS.push.edge + '"'), true, sample);
  // A long thin strip, as the plate is.
  const size = /width="([\d.]+)" height="([\d.]+)" fill=/.exec(sample);
  assert.equal(size !== null && Number(size[1]) >= 5 * Number(size[2]), true, sample);
  // No other sample has its colors.
  for (const kind of UI.SWATCHES) if (kind !== 'push') assert.equal(UI.swatch(kind).includes(PLATE) || UI.swatch(kind).includes(EDGE), false, kind);
});

test('the blue of the words that say a part holds: one value, the blue of 空き of the toilet lock; it reads on the white of a tag', () => {
  assert.equal(D.SAFE, BLUE);
  const tone = /const TONE = Object\.freeze\(\{([^}]*)\}\)/.exec(read('toilet.js'));
  assert.equal(tone !== null, true, 'TONE of toilet.js');
  const vacant = /vacant: '(#[0-9a-fA-F]{6})'/.exec(tone[1]);
  assert.equal(vacant !== null && vacant[1].toLowerCase(), D.SAFE);
  assert.equal(read('css/toilet.css').toLowerCase().includes(D.SAFE), true, 'the same blue in css/toilet.css');
  assert.ok(contrast(D.SAFE, WHITE) >= 6, String(contrast(D.SAFE, WHITE)));
  // Not the red of a mark, for every kind of color vision.
  for (const kind of Object.keys(VISION)) assert.ok(apart(D.SAFE, D.MARK.color, kind) >= 20, kind + ' ' + apart(D.SAFE, D.MARK.color, kind).toFixed(1));
  // draw.js holds the value once.
  assert.equal(read('draw.js').split(BLUE).length - 1, 1);
  assert.equal(read('section.js').includes(BLUE), false);
});

// The still figures of 座学12 (the lock case) and 座学14 (round the latch
// bolt), with a tag under the row.
const TAGGED = {
  '座学12, shut': tag => ({ view: 'case', rows: [row({ pin: 'pressed', marks: { force: 'side', tags: [tag] } })] }),
  '座学12, open': tag => ({ view: 'case', frame: false, names: 'pin', rows: [row({ pin: 'free', latch: 0, pinMoves: true, marks: { force: 'side', tags: [tag] } })] }),
  '座学14': tag => ({ view: 'latch', rows: [row({ pin: 'pressed', marks: { force: 'side', pinNote: '受座の面で止まる', tags: [tag] } })] }),
  '座学14, with a cause': tag => ({ view: 'latch', names: 'none', rows: [row({ pin: 'free', strike: 'large', latch: 0, pinMoves: true, marks: { force: 'side', pinNote: '穴に入った', move: 'in', cause: '穴が広い', tags: [tag] } })] })
};

test("a tag with tone 'safe': its words in the blue, data-tone on the tag; the box, the size and the weight of the words as in every tag", () => {
  for (const [name, make] of Object.entries(TAGGED)) {
    for (const words of ['動かない', 'Does not move']) {
      const at = name + ' ' + words;
      const plain = drawn(make({ text: words, at: 'latch' })), blue = drawn(make({ text: words, at: 'latch', tone: 'safe' }));
      const pick = svg => svg.querySelectorAll('[data-part="tag"]').filter(g => g.textContent === words);
      assert.equal(pick(plain).length === 1 && pick(blue).length === 1, true, at);
      const a = pick(plain)[0], b = pick(blue)[0];
      // Without a tone: no data-tone, the words in the dark ink.
      assert.equal(a.getAttribute('data-tone') === null, true, at);
      assert.deepEqual(a.querySelectorAll('text').map(t => attr(t, 'fill')), [D.INK], at);
      // With it: the blue, and the mark on the tag.
      assert.equal(attr(b, 'data-tone'), 'safe', at);
      assert.deepEqual(b.querySelectorAll('text').map(t => attr(t, 'fill')), [D.SAFE], at);
      // The box: white, the dark line, the same place and size.
      for (const name of ['x', 'y', 'width', 'height', 'rx', 'fill', 'stroke', 'stroke-width']) assert.equal(attr(b.querySelector('rect'), name), attr(a.querySelector('rect'), name), at + ' ' + name);
      assert.equal(attr(b.querySelector('rect'), 'fill') === WHITE && attr(b.querySelector('rect'), 'stroke') === D.INK, true, at);
      // The words: the same place, size and weight.
      for (const name of ['x', 'y', 'font-size', 'font-weight', 'text-anchor']) assert.equal(attr(b.querySelector('text'), name), attr(a.querySelector('text'), name), at + ' ' + name);
      assert.equal(attr(b.querySelector('text'), 'font-weight'), '700', at);
      // Nothing else in the figure changes: the two figures are the same but
      // for the mark and the color of those words.
      const same = svg => svg.innerHTML.replace(/plate-color-\d+/g, 'figure');
      assert.equal(same(blue).replace(' data-tone="safe"', '').replace('fill="' + D.SAFE + '"', 'fill="' + D.INK + '"'), same(plain), at);
      assert.equal(same(blue).split(D.SAFE).length - 1, 1, at + ': the blue once');
      // A cause beside the result (座学14) keeps its dark words.
      for (const g of blue.querySelectorAll('[data-part="cause-tag"]')) {
        assert.equal(g.getAttribute('data-tone') === null && attr(g.querySelector('text'), 'fill') === D.INK, true, at + ': the cause');
      }
    }
  }
});

test('no tone, an empty tone and a tag given as words draw the tag as ever; an unknown tone is refused', () => {
  const make = TAGGED['座学12, shut'];
  const same = svg => svg.innerHTML.replace(/plate-color-\d+/g, 'figure');
  const plain = same(drawn(make({ text: '動かない', at: 'latch' })));
  for (const tag of [{ text: '動かない' }, { text: '動かない', at: 'latch', tone: null }, { text: '動かない', at: 'latch', tone: undefined }, { text: '動かない', tone: false }, { text: '動かない', tone: '' }, '動かない']) {
    assert.equal(same(drawn(make(tag))), plain, JSON.stringify(tag));
  }
  assert.equal(plain.includes('data-tone'), false);
  assert.equal(plain.includes(D.SAFE), false);
  for (const tone of ['blue', 'occupied', 'vacant', true]) {
    assert.throws(() => drawn(make({ text: '動かない', at: 'latch', tone })), { name: 'RangeError' }, String(tone));
  }
});

test('a tag that breaks into two lines keeps the tone on both lines; the tags of a moving figure take it too', () => {
  // Too long for one line under the row: two lines, both blue.
  const long = drawn(TAGGED['座学12, shut']({ text: 'Pulled in (the handle always opens it)', at: 'latch', tone: 'safe' }));
  const tag = long.querySelector('[data-part="tag"][data-tone="safe"]');
  assert.equal(tag !== null && tag.querySelectorAll('text').length, 2);
  assert.deepEqual(tag.querySelectorAll('text').map(t => attr(t, 'fill')), [D.SAFE, D.SAFE]);
  // A figure with room for an open door puts its tag in the free room by
  // the bolt (with or without a leader): the same words in the blue.
  for (const view of ['latch', 'case', 'edge']) {
    const svg = drawn({ view, travel: 0.9, rows: [row({ marks: { tags: [{ text: '動かない', at: 'latch', tone: 'safe' }] } })] });
    const moving = svg.querySelectorAll('[data-part="tag"]').filter(g => g.textContent === '動かない');
    assert.equal(moving.length, 1, view);
    assert.equal(attr(moving[0], 'data-tone'), 'safe', view);
    assert.equal(attr(moving[0].querySelector('text'), 'fill'), D.SAFE, view);
    // Its leader, where it has one, stays dark.
    for (const l of moving[0].querySelectorAll('[data-part="tag-leader"] line')) assert.equal([D.INK, WHITE].includes(attr(l, 'stroke')), true, view);
  }
});

test('in the page: the blue words are those of two tags only (座学12 held in × pushed on the bevel, 座学14 the opening that fits); the plate has its color wherever it is drawn', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#theory-12', reduce: true });
    const words = lang === 'ja' ? '動かない' : 'Does not move';
    const toned = id => page.need(id).querySelectorAll('[data-part="tag"]').map(g => [g.textContent, g.getAttribute('data-tone'), g.querySelectorAll('text').map(t => attr(t, 'fill')).join(',')]);
    assert.deepEqual(toned('learn-12-pressed-side'), [[words, 'safe', D.SAFE]], lang);
    for (const id of ['learn-12-pressed-handle', 'learn-12-free-side', 'learn-12-free-handle']) {
      for (const t of toned(id)) assert.equal(t[1] === null && t[2].split(',').every(f => f === D.INK), true, lang + ' ' + id + ' ' + t.join('|'));
      assert.equal(toned(id).length, 1, lang + ' ' + id);
    }
    page.hash('#theory-14');
    assert.deepEqual(toned('learn-14-fit'), [[words, 'safe', D.SAFE]], lang);
    for (const id of ['learn-14-large', 'learn-14-offset']) {
      const tags = toned(id);
      assert.equal(tags.length >= 1 && tags.every(t => t[1] === null && t[2] === D.INK), true, lang + ' ' + id);
    }
    // Everywhere else in the page: no tag of a section has a tone, and the
    // blue of the words is on nothing but those two tags.
    const blue = page.need('app').querySelectorAll('svg [data-tone="safe"]').map(g => g.closest('svg').id);
    assert.deepEqual(blue.sort(), ['learn-12-pressed-side', 'learn-14-fit'], lang);
    // The plate: the figures of 座学10・12・14.
    page.hash('#theory-10');
    for (const id of ['learn-10-push', 'learn-12-pressed-side', 'learn-12-free-side', 'learn-14-fit', 'learn-14-large', 'learn-14-offset']) {
      const plate = page.need(id).querySelector('[data-part="force-plate"]');
      assert.equal(attr(plate, 'fill') === PLATE && attr(plate, 'stroke') === EDGE, true, lang + ' ' + id);
    }
    assert.deepEqual(copy(page.errors), [], lang);
  }
});

test('a figure for one ink (capture-figures.py --ink): the blue words and the lines of the plate turn black; the fill of the plate stays', () => {
  const source = read('scripts/capture-figures.py');
  const ink = source.slice(source.indexOf('if (o.ink) {'), source.indexOf('return { titles: titles, changed: changed, states: states };'));
  const words = ink.split('\n').find(l => l.includes('[data-tone="safe"] text') && l.includes('querySelectorAll'));
  assert.equal(Boolean(words), true, 'a line turns the blue words');
  assert.equal(words.includes("setAttribute('fill', '#000000')"), true, 'black');
  assert.equal(words.includes('font') || words.includes('stroke'), false, 'as large and as heavy');
  const lines = ink.split('\n').find(l => l.includes('[data-part="force-plate"]') && l.includes('querySelectorAll'));
  assert.equal(Boolean(lines) && lines.includes('[data-part="force-before"]'), true, 'a line turns the lines of the plate');
  assert.equal(lines.includes("setAttribute('stroke', '#000000')") && !lines.includes("'fill'"), true, 'the edge black, the fill as it is');
  // The help says so.
  assert.equal(/The blue words of a tag \(data-tone="safe"\)\nturn black too\. The thin plate in the gap keeps its fill/.test(source), true, 'the description of --ink');
  assert.equal(source.includes("' The blue words of a tag and the edge of the thin plate turn black too; the fill of the plate stays.')"), true, 'the help of --ink');
});
