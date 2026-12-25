'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { load, svgIn, read } = require('./harness.cjs');

const win = load(['core.js', 'draw.js']);
const D = win.LatchDiagrams;
let count = 0;
const fresh = () => svgIn(win, 'test-figure-' + (++count));
const pts = node => node.getAttribute('points').split(' ').map(p => p.split(',').map(Number));

test('reset: the viewBox, the name and the description read aloud, white paper', () => {
  const svg = fresh();
  D.reset(svg, { w: 360, h: 300, title: '扉の平面図', desc: '扉は閉まっています。' });
  assert.equal(svg.getAttribute('viewBox'), '0 0 360 300');
  assert.equal(svg.getAttribute('role'), 'img');
  assert.equal(svg.getAttribute('aria-labelledby'), svg.id + '-title');
  assert.equal(svg.getAttribute('aria-describedby'), svg.id + '-desc');
  assert.deepEqual(svg.childNodes.map(n => n.localName), ['title', 'desc', 'rect']);
  assert.equal(svg.querySelector('title').textContent, '扉の平面図');
  assert.equal(svg.querySelector('[data-part="paper"]').getAttribute('fill'), '#ffffff');
  D.circle(svg, 1, 2, 3);
  D.reset(svg, { w: 360, h: 300, title: 'again' });
  assert.deepEqual(svg.childNodes.map(n => n.localName), ['title', 'rect']);
  assert.equal(svg.getAttribute('aria-describedby'), null);
  // Kept nodes stay (with their listeners and focus); the rest go.
  const kept = D.g(svg, { 'data-part': 'door-leaf' });
  D.circle(svg, 0, 0, 1);
  D.reset(svg, { w: 360, h: 300, title: 'kept', keep: kept });
  assert.deepEqual(svg.childNodes.map(n => n.localName), ['title', 'rect', 'g']);
  assert.equal(svg.lastChild, kept);
  D.describe(svg, 'new name', 'new description');
  assert.equal(svg.querySelector('title').textContent, 'new name');
  assert.equal(svg.querySelector('desc').textContent, 'new description');
  assert.throws(() => D.reset(svg, { w: 0, h: 10 }), { name: 'RangeError' });
});

test('patterns are made once per figure, with ids from the figure', () => {
  const a = fresh(), b = fresh();
  D.reset(a, { w: 100, h: 100, title: 'a' });
  D.reset(b, { w: 100, h: 100, title: 'b' });
  for (const kind of D.PATTERNS) {
    const url = D.pattern(a, kind);
    assert.equal(D.pattern(a, kind), url);
    assert.equal(url, 'url(#' + a.id + '-pattern-' + kind + ')');
    assert.notEqual(D.pattern(b, kind), url);
  }
  assert.equal(a.querySelectorAll('pattern').length, D.PATTERNS.length);
  for (const p of a.querySelectorAll('pattern')) assert.equal(p.getAttribute('patternUnits'), 'userSpaceOnUse');
  assert.equal(a.querySelector('defs'), a.childNodes[1]);
  // The dots of a bevel: 8 apart, radius 1.6 (the same in 2D and 3D).
  const dots = a.querySelector('[data-pattern="dots"]');
  assert.equal(dots.getAttribute('width'), '8');
  assert.equal(dots.querySelector('circle').getAttribute('r'), '1.6');
  assert.throws(() => D.pattern(a, 'stripes'), { name: 'RangeError' });
  // The door (fine parallel lines) and the frame (45-degree lines) differ.
  const wood = a.querySelector('[data-pattern="wood"]'), hatch = a.querySelector('[data-pattern="hatch"]');
  assert.notEqual(wood.getAttribute('width'), hatch.getAttribute('width'));
  assert.notEqual(wood.querySelector('path').getAttribute('d'), hatch.querySelector('path').getAttribute('d'));
  const steel = D.finishes(a).steel;
  assert.equal(D.finishes(a).steel, steel);
  assert.equal(a.querySelectorAll('linearGradient').length, 6);
});

test('the kinds of line differ: lock case 8:5, before moving 2:3, center line 12 3 2 3', () => {
  assert.equal(D.LINE.case.dash, '8 5');
  assert.equal(D.LINE.before.dash, '2 3');
  assert.equal(D.LINE.axis.dash, '12 3 2 3');
  assert.ok(D.LINE.case.width > D.LINE.before.width);
  assert.equal(D.LINE.faded.fillOpacity, 0.3);
  assert.equal(new Set([D.LINE.case.dash, D.LINE.before.dash, D.LINE.axis.dash]).size, 3);
});

test('arrows are polygons that end at the tip; no marker anywhere', () => {
  const svg = fresh();
  D.reset(svg, { w: 200, h: 200, title: 'arrows' });
  const force = D.arrow(svg, 10, 100, 150, 100, { part: 'force' });
  assert.equal(force.localName, 'polygon');
  const p = pts(force);
  assert.equal(p.length, 7);
  assert.deepEqual(p[3], [150, 100]);
  assert.equal(force.getAttribute('fill'), '#111111');
  const thin = D.arrow(svg, 10, 50, 150, 50, { thin: true });
  const width = poly => Math.max(...pts(poly).map(q => q[1])) - Math.min(...pts(poly).map(q => q[1]));
  assert.ok(width(thin) < width(force));
  const arc = D.arcArrow(svg, 100, 100, 50, 0, 90, { dotted: true, part: 'swing' });
  assert.equal(arc.querySelector('path').getAttribute('stroke-dasharray'), '2 3');
  assert.equal(arc.querySelector('polygon').localName, 'polygon');
  D.label(svg, { x: 10, y: 20, text: '扉', to: [50, 60], part: 'door' });
  D.tag(svg, 100, 20, 'ここで止まる');
  D.badge(svg, 20, 20, 3);
  D.ring(svg, 1, 1, 5); D.stopMark(svg, 1, 1, 5); D.dragMark(svg, 5, 5); D.viewer(svg, 50, 50); D.spring(svg, 0, 0, 40, 0);
  D.placeholder(fresh(), { w: 360, h: 200 });
  assert.equal(svg.querySelectorAll('marker').length, 0);
  assert.doesNotMatch(read('draw.js'), /'marker'|marker-end|marker-start/);
});

test('a name with a leader: white edging under a dark line, a dot on the part, a halo on the text', () => {
  const svg = fresh();
  D.reset(svg, { w: 200, h: 200, title: 'label' });
  const g = D.label(svg, { x: 10, y: 20, text: '戸枠', to: [80, 90], part: 'frame', anchor: 'start' });
  assert.equal(g.getAttribute('data-part'), 'frame-label');
  const lines = g.querySelectorAll('line');
  assert.deepEqual(lines.map(l => [l.getAttribute('stroke'), l.getAttribute('stroke-width')]), [['#ffffff', '4'], [D.INK, '1.6']]);
  const dot = g.querySelector('circle');
  assert.deepEqual([dot.getAttribute('cx'), dot.getAttribute('cy')], ['80', '90']);
  const t = g.querySelector('text');
  assert.equal(t.textContent, '戸枠');
  assert.equal(t.getAttribute('paint-order'), 'stroke');
  assert.equal(t.getAttribute('stroke'), '#ffffff');
  // Without a part to point at, only the text.
  assert.equal(D.label(svg, { x: 0, y: 0, text: '室内側' }).querySelectorAll('line').length, 0);
});

test('a chosen number and a chosen tag are white on black', () => {
  const svg = fresh();
  D.reset(svg, { w: 100, h: 100, title: 'badges' });
  const on = D.badge(svg, 20, 20, 4, { selected: true }), off = D.badge(svg, 60, 20, 5);
  assert.equal(on.querySelector('circle').getAttribute('fill'), D.INK);
  assert.equal(on.querySelector('text').getAttribute('fill'), D.PAPER);
  assert.equal(off.querySelector('circle').getAttribute('fill'), D.PAPER);
  assert.equal(on.querySelector('circle').getAttribute('r'), '12');
  const tag = D.tag(svg, 50, 70, '在室', { inverse: true });
  assert.equal(tag.querySelector('rect').getAttribute('fill'), D.INK);
});

test('the drag mark takes the pointer in a circle of 28 units', () => {
  const svg = fresh();
  D.reset(svg, { w: 100, h: 100, title: 'drag' });
  const mark = D.dragMark(svg, 50, 50);
  const hit = mark.querySelector('[data-hit="true"]');
  assert.equal(hit.getAttribute('r'), '28');
  assert.equal(hit.getAttribute('pointer-events'), 'all');
  assert.equal(mark.querySelectorAll('circle').length, 3);
});

test('materials: the brightness in gray of each part, and 40 or more between parts that touch', () => {
  const M = D.MATERIALS, L = name => D.luma(M[name].fill);
  const ranges = { latch: [185, 200], deadbolt: [90, 105], faceplate: [140, 150], hub: [195, 210], spindle: [125, 140], cylinder: [140, 150], linkage: [255, 255], case: [230, 240], ink: [35, 45] };
  for (const [name, [lo, hi]] of Object.entries(ranges)) assert.ok(L(name) >= lo && L(name) <= hi, name + ' ' + L(name));
  for (const [a, b] of [['latch', 'faceplate'], ['deadbolt', 'faceplate'], ['hub', 'linkage'], ['hub', 'spindle'], ['hub', 'cylinder'], ['latch', 'linkage'], ['latch', 'pin'], ['wall', 'door'], ['latch', 'deadbolt']]) {
    assert.ok(Math.abs(L(a) - L(b)) >= 40, a + '/' + b + ' ' + Math.abs(L(a) - L(b)));
  }
  // The 2D faceplate and strike (the dark plates) and the bolts and the
  // guard pin that pass through them, in a printed figure of one ink.
  assert.ok(L('plate') >= 45 && L('plate') <= 55, 'plate ' + L('plate'));
  for (const b of ['deadbolt', 'latch', 'pin']) assert.ok(Math.abs(L(b) - L('plate')) >= 40, b + '/plate ' + Math.abs(L(b) - L('plate')));
  assert.equal(D.luma('#ffffff'), 255);
  assert.equal(D.shade('#808080', 0.5), '#404040');
  assert.equal(D.shade('#808080', 3), '#ffffff');
  assert.throws(() => D.luma('red'), { name: 'RangeError' });
});

test('sizes of text: 11px on screen, 7pt on a printed column', () => {
  assert.equal(D.MIN_PX, 11);
  assert.equal(D.pxFor(16, 360, 288), 12.8);
  assert.equal(D.unitsFor(11, 480, 288), 11 * 480 / 288);
  assert.ok(Math.abs(D.PRINT_SHARE * 480 - 10.32) < 1e-9);
  // The placeholder's text is at least 11px when its figure is 288px wide.
  const svg = fresh();
  D.placeholder(svg, { w: 480, h: 600, lang: 'en' });
  const size = Number(svg.querySelector('text').getAttribute('font-size'));
  assert.ok(D.pxFor(size, 480, 278) >= 11, String(size));
  assert.equal(svg.querySelector('text').textContent, 'In preparation');
});

test('the swatches of the legends use the fills of the figures (the plates, the guard pin and the bolts)', () => {
  const src = read('ui.js'), M = D.MATERIALS;
  const fillOf = kind => { const m = src.match(new RegExp('\\n\\s+' + kind + ": '<[a-z]+ [^']*?(?:fill|stroke)=\"(#[0-9a-f]{6})\"")); return m && m[1]; };
  assert.equal(fillOf('plate'), M.plate.fill);
  assert.equal(fillOf('pin'), M.pin.fill);
  assert.equal(fillOf('latch'), M.latch.fill);
  assert.equal(fillOf('deadbolt'), M.deadbolt.fill);
});
