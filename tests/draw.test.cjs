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

// The numbers of an arc arrow, read from its path (M x y A r r 0 large
// sweep x y) and its head (the tip, then the two corners of the base).
function arcOf(group) {
  const d = group.querySelector('path').getAttribute('d').match(/-?[\d.]+/g).map(Number);
  const head = pts(group.querySelector('polygon'));
  return { start: [d[0], d[1]], r: d[2], large: d[5], sweep: d[6], end: [d[7], d[8]], tip: head[0], corners: [head[1], head[2]], count: head.length };
}
const onCircle = (cx, cy, r, a) => [cx + r * Math.cos(a * Math.PI / 180), cy + r * Math.sin(a * Math.PI / 180)];
const gap = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);

test('an arc arrow: the arc stops at the middle of the base of the head, on the circle, and the head points from there to the tip, at the end of the turn (clockwise and counterclockwise)', () => {
  const svg = fresh();
  D.reset(svg, { w: 400, h: 400, title: 'arc arrows' });
  // [center x, center y, radius, from, to, options, head length, head width]:
  // the arcs of the figures (the swing of a door either way, the mark of the
  // half turn, the loops of the state diagram, the hook, the coin, the key).
  const cases = [
    [100, 100, 50, 0, 90, { dotted: true }, 11, 11],
    [100, 100, 50, 90, 0, {}, 11, 11],
    [120, 160, 110, 0, -90, { dotted: true }, 11, 11],
    [180, 150, 110, 180, 90, { dotted: true }, 11, 11],
    [60, 40, 9, 180, 360, { width: 2.2, headLength: 7, headWidth: 9 }, 7, 9],
    [200, 200, 18, 0, 180, { width: 2.2 }, 11, 11],
    [200, 200, 92, -110, -45, { dotted: true }, 11, 11],
    [112, 156, 47, -40, 30, {}, 11, 11],
    [150, 120, 27, -95, -5, { width: 2.6, headLength: 10, headWidth: 11 }, 10, 11]
  ];
  for (const [cx, cy, r, a0, a1, o, length, width] of cases) {
    const name = [r, a0, a1].join(' ');
    const turn = a1 > a0 ? 1 : -1, back = 2 * Math.asin(length / (2 * r)) * 180 / Math.PI;
    const arc = arcOf(D.arcArrow(svg, cx, cy, r, a0, a1, Object.assign({ part: 'arc' }, o)));
    const base = [(arc.corners[0][0] + arc.corners[1][0]) / 2, (arc.corners[0][1] + arc.corners[1][1]) / 2];
    assert.equal(arc.count, 3, name);
    // The tip is where it always was: the point of the circle at the end of the turn.
    assert.ok(gap(arc.tip, onCircle(cx, cy, r, a1)) < 0.01, name + ': tip');
    // The arc starts at the start of the turn and turns the same way.
    assert.ok(gap(arc.start, onCircle(cx, cy, r, a0)) < 0.01, name + ': start');
    assert.equal(arc.r, r, name);
    assert.equal(arc.sweep, turn > 0 ? 1 : 0, name + ': sweep');
    assert.equal(arc.large, Math.abs(a1 - a0) - back > 180 ? 1 : 0, name + ': large');
    // The arc ends at the middle of the base of the head (the line stops at
    // the base, nothing sticks out at the tip), and that point is on the
    // circle, the length of the head back from the tip.
    assert.ok(gap(arc.end, base) < 0.02, name + ': the arc ends at the base ' + arc.end + ' / ' + base);
    assert.ok(Math.abs(gap(base, [cx, cy]) - r) < 0.02, name + ': the base on the circle');
    assert.ok(gap(arc.end, onCircle(cx, cy, r, a1 - turn * back)) < 0.01, name + ': the base behind the tip');
    assert.ok(Math.abs(gap(arc.tip, base) - length) < 0.02, name + ': the length of the head');
    // The head points from the base to the tip: its base is square to that
    // line and as wide on both sides.
    const ux = (arc.tip[0] - base[0]) / gap(arc.tip, base), uy = (arc.tip[1] - base[1]) / gap(arc.tip, base);
    const ex = arc.corners[1][0] - arc.corners[0][0], ey = arc.corners[1][1] - arc.corners[0][1];
    assert.ok(Math.abs(ux * ex + uy * ey) < 0.03, name + ': the base square to the head');
    assert.ok(Math.abs(gap(arc.corners[0], base) - gap(arc.corners[1], base)) < 0.02, name + ': as wide on both sides');
    assert.ok(Math.abs(gap(arc.corners[0], arc.corners[1]) - width) < 0.02, name + ': the width of the head');
    // And it points the way of the turn (clockwise on the screen when the angle grows).
    const t = a1 * Math.PI / 180, along = (-Math.sin(t) * ux + Math.cos(t) * uy) * turn;
    assert.ok(along > Math.cos(back / 2 * Math.PI / 180) - 0.01, name + ': the way of the turn ' + along);
  }
});

test('an arc arrow: a head too long for its circle or for its arc is made shorter, its base still on the circle and some arc still drawn', () => {
  const svg = fresh();
  D.reset(svg, { w: 200, h: 200, title: 'short arcs' });
  // A head longer than the circle is wide: a quarter of the circle at most.
  const small = arcOf(D.arcArrow(svg, 100, 100, 4, 0, 180, {}));
  const base = [(small.corners[0][0] + small.corners[1][0]) / 2, (small.corners[0][1] + small.corners[1][1]) / 2];
  assert.ok(gap(small.tip, [96, 100]) < 0.01);
  assert.ok(gap(small.end, base) < 0.02 && Math.abs(gap(base, [100, 100]) - 4) < 0.02);
  assert.ok(gap(small.end, onCircle(100, 100, 4, 90)) < 0.01, String(small.end));
  assert.ok(gap(small.start, small.end) > 4);
  // A head longer than half of a short arc: half of the arc at most.
  const short = arcOf(D.arcArrow(svg, 100, 100, 50, 0, -10, {}));
  assert.ok(gap(short.tip, onCircle(100, 100, 50, -10)) < 0.01);
  assert.ok(gap(short.end, onCircle(100, 100, 50, -5)) < 0.01, String(short.end));
  assert.equal(short.sweep, 0);
  // No circle or no turn: no arrow.
  assert.throws(() => D.arcArrow(svg, 100, 100, 0, 0, 90, {}), { name: 'RangeError' });
  assert.throws(() => D.arcArrow(svg, 100, 100, 20, 45, 45, {}), { name: 'RangeError' });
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
  const tag = D.tag(svg, 50, 70, '使用中', { inverse: true });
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
  // The thin plate that pushes on the bevel (a bright color of its own,
  // about 120 in gray): 40 or more from the latch bolt it meets, the
  // faceplate it lies against and the white of the gap.
  assert.ok(L('push') >= 110 && L('push') <= 130, 'push ' + L('push'));
  for (const b of ['latch', 'plate']) assert.ok(Math.abs(L(b) - L('push')) >= 40, b + '/push ' + Math.abs(L(b) - L('push')));
  assert.ok(255 - L('push') >= 40);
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

test('the swatches of the legends use the fills of the figures (the plates, the guard pin, the bolts and the plate of a push)', () => {
  const src = read('ui.js'), M = D.MATERIALS;
  const fillOf = kind => { const m = src.match(new RegExp('\\n\\s+' + kind + ": '<[a-z]+ [^']*?(?:fill|stroke)=\"(#[0-9a-f]{6})\"")); return m && m[1]; };
  assert.equal(fillOf('plate'), M.plate.fill);
  assert.equal(fillOf('pin'), M.pin.fill);
  assert.equal(fillOf('latch'), M.latch.fill);
  assert.equal(fillOf('deadbolt'), M.deadbolt.fill);
  assert.equal(fillOf('push'), M.push.fill);
});
