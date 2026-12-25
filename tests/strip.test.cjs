'use strict';
// The strip of the controls (F8), drawn by section.js: laid out as the
// front of the door (the cylinder and the thumbturn under the roses of the
// lever handles), words that say from which side each half is seen, and a
// key that goes into the keyhole along its axis and turns about it.
const test = require('node:test');
const assert = require('node:assert/strict');
const { load, svgIn, serialize, read } = require('./harness.cjs');

const win = load(['core.js', 'draw.js', 'section.js']);
const D = win.LatchDiagrams, S = win.LatchSection, ST = S.STRIP, K = S.KEY;
let count = 0;
const fresh = () => svgIn(win, 'strip-test-' + (++count));
const num = (node, name) => Number(node.getAttribute(name));
const strip = o => { const svg = fresh(); S.drawStrip(svg, Object.assign({ lang: 'ja', title: '操作部', desc: 'd' }, o)); return svg; };
const part = (svg, name) => svg.querySelector('[data-part="' + name + '"]');
const near = (a, b, e = 0.02) => Math.abs(a - b) <= e;

// ---- Geometry of what is drawn.

// The points of a path of absolute M, L, H, V, Q and A commands (an arc
// gives its end point).
function points(d) {
  const out = [];
  let x = 0, y = 0;
  for (const m of String(d).matchAll(/([MLHVQAZ])([^MLHVQAZ]*)/g)) {
    const v = m[2].trim().split(/[\s,]+/).filter(Boolean).map(Number);
    if (m[1] === 'H') x = v[0];
    else if (m[1] === 'V') y = v[0];
    else if (m[1] === 'Q') { out.push([v[0], v[1]]); x = v[2]; y = v[3]; }
    else if (m[1] === 'A') { x = v[5]; y = v[6]; }
    else if (m[1] !== 'Z') { x = v[0]; y = v[1]; }
    if (m[1] !== 'Z') out.push([x, y]);
  }
  return out;
}
const polygon = node => node.getAttribute('points').split(' ').map(q => q.split(',').map(Number));
const boxOf = list => [Math.min(...list.map(q => q[0])), Math.min(...list.map(q => q[1])), Math.max(...list.map(q => q[0])), Math.max(...list.map(q => q[1]))];
function ellipseBox(e) {
  const a = Number((/rotate\(([-\d.]+)/.exec(e.getAttribute('transform') || '') || [0, 0])[1]) * Math.PI / 180;
  const rx = num(e, 'rx'), ry = num(e, 'ry');
  const hw = Math.hypot(rx * Math.cos(a), ry * Math.sin(a)), hh = Math.hypot(rx * Math.sin(a), ry * Math.cos(a));
  return [num(e, 'cx') - hw, num(e, 'cy') - hh, num(e, 'cx') + hw, num(e, 'cy') + hh];
}
// Points round an ellipse as drawn (with its rotation).
function ellipsePoints(e, steps) {
  const a = Number((/rotate\(([-\d.]+)/.exec(e.getAttribute('transform') || '') || [0, 0])[1]) * Math.PI / 180, list = [];
  for (let i = 0; i < steps; i += 1) {
    const t = 2 * Math.PI * i / steps, x = num(e, 'rx') * Math.cos(t), y = num(e, 'ry') * Math.sin(t);
    list.push([num(e, 'cx') + x * Math.cos(a) - y * Math.sin(a), num(e, 'cy') + x * Math.sin(a) + y * Math.cos(a)]);
  }
  return list;
}
// How far a point is from a polygon (0 inside it).
function polygonDistance(p, pts) {
  let inside = false, least = Infinity;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i, i += 1) {
    const a = pts[j], b = pts[i];
    if ((b[1] > p[1]) !== (a[1] > p[1]) && p[0] < (a[0] - b[0]) * (p[1] - b[1]) / (a[1] - b[1]) + b[0]) inside = !inside;
    const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    least = Math.min(least, Math.hypot(a[0] + t * dx - p[0], a[1] + t * dy - p[1]));
  }
  return inside ? 0 : least;
}
const grow = (b, k) => [b[0] - k, b[1] - k, b[2] + k, b[3] + k];
const join = (a, b) => a ? [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])] : b;
const meet = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
const gapBetween = (a, b) => Math.max(b[0] - a[2], a[0] - b[2], b[1] - a[3], a[1] - b[3]);
// The ink of the key: its blade and its head, with half the width of their lines.
function keyInk(svg) {
  let box = null;
  for (const n of part(svg, 'key').querySelectorAll('path, ellipse')) {
    const b = n.localName === 'ellipse' ? ellipseBox(n) : boxOf(points(n.getAttribute('d')));
    box = join(box, grow(b, num(n, 'stroke-width') / 2));
  }
  return box;
}
// The points of the curved arrow: its arc (sampled) and its head.
function arcInk(group) {
  const d = group.querySelector('path').getAttribute('d');
  const m = /M ([-\d.]+) ([-\d.]+) A ([-\d.]+) [-\d.]+ 0 (\d) (\d) ([-\d.]+) ([-\d.]+)/.exec(d);
  const s = [Number(m[1]), Number(m[2])], r = Number(m[3]), e = [Number(m[6]), Number(m[7])];
  const mid = [(s[0] + e[0]) / 2, (s[1] + e[1]) / 2], chord = Math.hypot(e[0] - s[0], e[1] - s[1]);
  const dx = (e[0] - s[0]) / chord, dy = (e[1] - s[1]) / chord, h = Math.sqrt(Math.max(0, r * r - chord * chord / 4));
  // Clockwise on the screen (sweep 1): the center is on the left of the chord.
  const c = [mid[0] - h * dy, mid[1] + h * dx];
  const a0 = Math.atan2(s[1] - c[1], s[0] - c[0]);
  let a1 = Math.atan2(e[1] - c[1], e[0] - c[0]);
  if (a1 < a0) a1 += 2 * Math.PI;
  const list = [];
  for (let i = 0; i <= 24; i += 1) { const a = a0 + (a1 - a0) * i / 24; list.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]); }
  return { center: c, r, sweep: m[5], points: list.concat(polygon(group.querySelector('polygon'))) };
}
const leverBox = svg => {
  const lever = part(svg, 'lever-outside'), rose = lever.querySelector('circle');
  const r = num(rose, 'r');
  return join([num(rose, 'cx') - r, num(rose, 'cy') - r, num(rose, 'cx') + r, num(rose, 'cy') + r], boxOf(points(lever.querySelector('path').getAttribute('d'))));
};
// The drawn corners of the near face of the blade, and the middle of the head.
const blade = svg => points(part(svg, 'key-blade').getAttribute('d'));
const headMid = svg => {
  const a = part(svg, 'key-head'), b = part(svg, 'key-head-back');
  return [(num(a, 'cx') + num(b, 'cx')) / 2, (num(a, 'cy') + num(b, 'cy')) / 2];
};
// Along the axis of the key as drawn: how far a point is in front of the keyhole.
const view = [K.view[0] / Math.hypot(K.view[0], K.view[1]), K.view[1] / Math.hypot(K.view[0], K.view[1])];
const along = p => (p[0] - ST.cyl.x) * view[0] + (p[1] - ST.cyl.y) * view[1];
const across = p => (p[0] - ST.cyl.x) * -view[1] + (p[1] - ST.cyl.y) * view[0];

test('F8: 360 x 130; the words over each half say from which side the door is seen, and stay in their half', () => {
  assert.equal(ST.w, 360);
  assert.equal(ST.h, 130);
  // The two halves are as wide as each other.
  assert.equal(ST.split * 2, ST.w);
  for (const [lang, words] of [['ja', ['室外側から見た扉', '室内側から見た扉']], ['en', ['From outside', 'From the room side']]]) {
    const svg = strip({ lang, active: ['cylinder', 'thumbturn'], thumbturn: 1 });
    assert.equal(svg.getAttribute('viewBox'), '0 0 360 130');
    const sides = svg.querySelectorAll('[data-part="side-text"]');
    assert.deepEqual(sides.map(t => t.textContent), words);
    assert.deepEqual(sides.map(t => t.getAttribute('data-side')), ['outside', 'room']);
    sides.forEach(function (t, i) {
      const half = S.wordWidth(t.textContent, num(t, 'font-size')) / 2, x = num(t, 'x');
      assert.equal(t.getAttribute('text-anchor'), 'middle');
      assert.ok(i === 0 ? x - half > 4 && x + half < ST.split - 4 : x - half > ST.split + 4 && x + half < ST.w - 4, t.textContent);
    });
    const divider = part(svg, 'divider');
    assert.deepEqual([num(divider, 'x1'), num(divider, 'x2')], [ST.split, ST.split]);
    // Every word is 11px or more where the strip is narrowest (280px wide).
    for (const t of svg.querySelectorAll('text')) assert.ok(D.pxFor(num(t, 'font-size'), 360, 280) >= 11, t.textContent);
  }
});

test('F8: laid out as on the door: the cylinder right under the rose of the lever handle outside, the thumbturn under the one on the room side, as mirror images', () => {
  const svg = strip({ active: ['lever', 'cylinder', 'thumbturn'] });
  const rose = part(svg, 'lever-outside').querySelector('circle'), cyl = part(svg, 'cylinder').querySelector('circle');
  const roomRose = part(svg, 'lever').querySelector('circle'), turn = part(svg, 'thumbturn').querySelector('circle');
  // In line across the door (the same distance from its edge), the knob under the rose.
  assert.equal(num(rose, 'cx'), num(cyl, 'cx'));
  assert.equal(num(roomRose, 'cx'), num(turn, 'cx'));
  assert.ok(num(rose, 'cy') + num(rose, 'r') + 8 < num(cyl, 'cy') - num(cyl, 'r'), 'the cylinder is under the rose, apart');
  assert.ok(num(roomRose, 'cy') + num(roomRose, 'r') + 5 < num(turn, 'cy') - num(turn, 'r') - 5, 'the thumbturn and its bar are under the rose, apart');
  // The room side is the mirror image of the outside.
  assert.equal(num(rose, 'cx') + num(roomRose, 'cx'), ST.w);
  assert.deepEqual([num(rose, 'cy'), num(rose, 'r')], [num(roomRose, 'cy'), num(roomRose, 'r')]);
  assert.equal(num(cyl, 'cy'), num(turn, 'cy'));
  assert.ok(num(cyl, 'cx') < ST.split && num(turn, 'cx') > ST.split);
  // Each lever handle points toward the hinge side: right outside, left on the room side.
  const out = boxOf(points(part(svg, 'lever-outside').querySelector('path').getAttribute('d')));
  const room = boxOf(points(part(svg, 'lever').querySelector('g path').getAttribute('d')));
  assert.ok(out[2] > num(rose, 'cx') + 40 && out[0] >= num(rose, 'cx') - 0.01);
  assert.ok(room[0] < num(roomRose, 'cx') - 40 && room[2] <= num(roomRose, 'cx') + 0.01);
  assert.ok(near(out[2] - num(rose, 'cx'), num(roomRose, 'cx') - room[0]), 'the two lever handles are as long');
  // The rose is under the words of its half.
  for (const t of svg.querySelectorAll('[data-part="side-text"]')) assert.ok(num(t, 'y') + 4 < num(rose, 'cy') - num(rose, 'r'));
  // As on the front of the door (E1): each rose of a lever handle is as
  // large as the rose of the cylinder, and larger than the thumbturn's.
  assert.ok(num(rose, 'r') >= num(cyl, 'r') && num(roomRose, 'r') >= num(cyl, 'r'));
  assert.ok(num(roomRose, 'r') > num(turn, 'r'));
});

test('F8: the parts the card moves are drawn as they are, the others pale; the lever handle outside always pale', () => {
  const fills = (svg, name) => part(svg, name).querySelectorAll('circle, rect, path').map(n => n.getAttribute('fill-opacity'));
  const faded = String(D.LINE.faded.fillOpacity);
  const svg = strip({ active: ['thumbturn'], thumbturn: 1 });
  assert.ok(fills(svg, 'thumbturn').every(v => v === null));
  for (const name of ['cylinder', 'lever', 'lever-outside']) assert.ok(fills(svg, name).every(v => v === faded), name);
  // The thumbturn turned (locked) lies across.
  assert.match(part(svg, 'thumbturn').querySelector('g').getAttribute('transform'), /^rotate\(90 /);
  // Even with every part in use, the lever handle on the outside stays pale.
  const all = strip({ active: ['lever', 'cylinder', 'thumbturn'], key: 'wrong', tag: '回らない' });
  const out = part(all, 'lever-outside');
  assert.equal(out.getAttribute('data-side'), 'outside');
  assert.equal(out.getAttribute('data-active'), 'false');
  assert.ok(fills(all, 'lever-outside').every(v => v === faded));
  for (const name of ['cylinder', 'lever', 'thumbturn']) assert.ok(fills(all, name).every(v => v === null), name);
  // The lever handle on the room side turns down when it is operated.
  assert.match(part(strip({ active: ['lever'], lever: 1 }), 'lever').querySelector('g').getAttribute('transform'), /^rotate\(-32 /);
  assert.match(part(strip({ active: ['lever'], lever: 0 }), 'lever').querySelector('g').getAttribute('transform'), /^rotate\(0 /);
});

test('F8: a key goes into the keyhole along its axis, upright in line with the keyway; nothing of it is drawn behind the face of the plug', () => {
  const c = ST.cyl;
  const at = o => strip(Object.assign({ active: ['cylinder'], key: 'correct' }, o));
  const dist = p => Math.hypot(p[0] - c.x, p[1] - c.y);
  // Before it goes in: the tip is in front of the keyhole, clear of the
  // cylinder, and its end is upright (in line with the keyway).
  const before = at({ keyIn: 0 });
  assert.equal(part(before, 'key').getAttribute('data-key-in'), '0');
  assert.ok(Math.min(...blade(before).map(dist)) > c.r + 3, 'the tip is clear of the cylinder');
  const b0 = blade(before);
  assert.ok(near(b0[0][0], b0[3][0], 0.01), 'the end of the blade is upright');
  // The head comes toward the keyhole along one line (the axis of the key
  // as drawn), and gets a little smaller as it goes in.
  const steps = [0, 0.25, 0.5, 0.75, 1].map(k => at({ keyIn: k }));
  const mids = steps.map(headMid);
  for (let i = 1; i < mids.length; i += 1) assert.ok(along(mids[i]) < along(mids[i - 1]) - 3, 'step ' + i);
  for (const m of mids) assert.ok(Math.abs(across(m)) < 0.05, 'on the axis');
  const size = svg => num(part(svg, 'key-head'), 'rx');
  const grown = size(steps[0]) / size(steps[4]);
  assert.ok(grown >= 1.05 && grown <= 1.08, String(grown));
  // Nothing behind the face of the plug: no corner of the blade is drawn
  // farther back than its own width, at any depth or turn.
  const reach = K.half + K.thick;
  for (const kind of ['correct', 'wrong']) {
    for (const k of [0, 0.3, 0.5, 0.7, 1]) {
      for (const turn of [0, 0.5, 1]) {
        const svg = at({ key: kind, keyIn: k, keyTurn: turn, keyTry: turn });
        for (const name of ['key-blade', 'key-blade-back']) {
          for (const p of points(part(svg, name).getAttribute('d'))) assert.ok(along(p) >= -reach, kind + ' ' + k + ' ' + turn + ' ' + along(p));
        }
      }
    }
  }
  // Once the tip is in, the blade comes out of the keyway: the end of the
  // blade at the face of the plug is inside the keyway, which is longer.
  const inside = at({ keyIn: 1 }), end = blade(inside);
  const keyway = part(inside, 'keyway');
  assert.ok(num(keyway, 'height') / 2 > K.half + 3, 'the ends of the keyway show beside the blade');
  for (const p of [end[0], end[3]]) assert.ok(dist(p) <= num(keyway, 'height') / 2, 'at the keyway');
  assert.ok(near(end[0][0], end[3][0], 0.01));
});

test('F8: a key that fits turns a quarter turn about its own axis with the plug and the keyway; a wrong key gives a few degrees and comes back, the plug stays', () => {
  const c = ST.cyl;
  const at = o => strip(Object.assign({ active: ['cylinder'], keyIn: 1 }, o));
  const upright = at({ key: 'correct', keyTurn: 0 });
  for (const [k, deg] of [[0, '0'], [0.25, '22.5'], [0.5, '45'], [1, '90']]) {
    const svg = at({ key: 'correct', keyTurn: k });
    assert.equal(part(svg, 'key').getAttribute('data-turn'), deg);
    const plug = part(svg, 'plug');
    assert.equal(plug.getAttribute('transform'), 'rotate(' + deg + ' ' + c.x + ' ' + c.y + ')');
    // The keyway is in the plug, so it turns with it (upright, then across).
    assert.equal(part(svg, 'keyway').parentNode, plug);
    // It turns where it is: the head stays in front of the keyhole (it does
    // not swing round the keyhole on the face of the door).
    const m = headMid(svg), m0 = headMid(upright);
    assert.ok(near(m[0], m0[0]) && near(m[1], m0[1]), deg + ': ' + m + ' / ' + m0);
  }
  // Upright, the head is taller than it is wide; turned, wider than tall.
  const box = svg => ellipseBox(part(svg, 'key-head'));
  const b0 = box(upright), b1 = box(at({ key: 'correct', keyTurn: 1 }));
  assert.ok(b0[3] - b0[1] > b0[2] - b0[0] && b1[2] - b1[0] > 2 * (b1[3] - b1[1]));
  // The head never shows edge on while it turns: it is narrowest across
  // (a third of its radius or more), and round in between.
  const thin = [];
  for (let k = 0; k <= 1.0001; k += 0.05) thin.push(num(part(at({ key: 'correct', keyTurn: k }), 'key-head'), 'ry') / K.head);
  assert.ok(Math.min(...thin) > 0.3, thin.map(v => v.toFixed(2)).join(' '));
  assert.ok(Math.max(...thin) > 0.95);
  // A wrong key: all the way in, it gives a little twice (8 to 10 degrees,
  // enough to be seen on a phone) and comes back upright; the plug and the
  // keyway never turn, and the end of the blade stays on the keyway.
  const keyway = part(at({ key: 'wrong', keyTry: 0 }), 'keyway');
  const slotHalf = num(keyway, 'width') / 2;
  for (const k of [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1]) {
    const svg = at({ key: 'wrong', keyTry: k });
    const deg = Number(part(svg, 'key').getAttribute('data-turn'));
    assert.ok(deg >= 0 && deg <= 10, k + ': ' + deg);
    if (k === 0.25 || k === 0.75) assert.ok(deg >= 8, k + ': ' + deg);
    if (k === 0 || k === 0.5 || k === 1) assert.equal(deg, 0, String(k));
    assert.equal(part(svg, 'plug').getAttribute('transform'), 'rotate(0 ' + c.x + ' ' + c.y + ')');
    // The two corners at the face of the plug (the end of the near face of
    // the blade) stay across the keyway, within its width and its line.
    const ends = blade(svg).slice().sort((p, q) => along(p) - along(q)).slice(0, 2);
    for (const e of ends) assert.ok(Math.abs(e[0] - c.x) <= slotHalf + 0.75, k + ': ' + (e[0] - c.x).toFixed(2));
  }
  // keyTurn does nothing to a wrong key, and keyTry nothing to the one that fits.
  assert.equal(part(at({ key: 'wrong', keyTurn: 1 }), 'plug').getAttribute('transform'), 'rotate(0 ' + c.x + ' ' + c.y + ')');
  assert.equal(part(at({ key: 'correct', keyTry: 0.5 }), 'key').getAttribute('data-turn'), '0');
  // The key is in front of the cylinder (drawn after it); no key, no key drawn.
  const kids = Array.from(upright.childNodes);
  assert.ok(kids.indexOf(part(upright, 'key')) > kids.indexOf(part(upright, 'cylinder')));
  assert.equal(part(strip({ key: 'none' }), 'key'), null);
  // A key given without keyIn is all the way in.
  assert.equal(part(strip({ key: 'correct', keyTurn: 1 }), 'key').getAttribute('data-key-in'), '1');
});

test('F8: once a key that fits has turned, the outline of its head before the turn stays in fine dots (the still figure reads as turned)', () => {
  const c = ST.cyl;
  const at = o => strip(Object.assign({ active: ['cylinder'], key: 'correct', keyIn: 1 }, o));
  const turned = at({ keyTurn: 1 });
  const before = part(turned, 'key-before');
  assert.ok(before, 'the outline before the turn');
  assert.equal(before.localName, 'ellipse');
  assert.equal(before.getAttribute('fill'), 'none');
  assert.equal(before.getAttribute('stroke-dasharray'), D.LINE.before.dash);
  assert.equal(num(before, 'stroke-width'), D.LINE.before.width);
  // Not part of the key, and drawn before it (the key covers it).
  assert.equal(part(turned, 'key').querySelector('[data-part="key-before"]'), null);
  const kids = Array.from(turned.childNodes);
  assert.ok(kids.indexOf(before) < kids.indexOf(part(turned, 'key')));
  // The head as it was: upright (taller than wide), in front of the keyhole
  // where the head is now, and as the head was drawn before the turn.
  const upright = at({ keyTurn: 0 }), head = part(upright, 'key-head');
  for (const name of ['cx', 'cy', 'rx', 'ry']) assert.ok(near(num(before, name), num(head, name), 0.01), name);
  const b = ellipseBox(before);
  assert.ok(b[3] - b[1] > b[2] - b[0]);
  // Only once it has turned all the way (not while it turns, not a wrong
  // key, not on the way in).
  for (const o of [{ keyTurn: 0 }, { keyTurn: 0.5 }, { keyTurn: 0.99 }, { keyIn: 0.5, keyTurn: 0 }, { key: 'wrong', keyTry: 1, tag: '回らない' }]) {
    assert.equal(part(at(o), 'key-before'), null, JSON.stringify(o));
  }
  // It stays clear of the lever handle outside, inside the outside half.
  const lever = grow(leverBox(strip({})), 2), box = grow(b, 1);
  assert.ok(!meet(box, lever) && box[2] < ST.split - 4 && box[3] < ST.h - 3);
  assert.ok(Math.hypot(num(before, 'cx') - c.x, num(before, 'cy') - c.y) > c.r);
});

test('F8: the key is only an outline: a blade with four corners and a round head with a hole, white with dark lines', () => {
  for (const o of [{ key: 'correct', keyIn: 0 }, { key: 'correct', keyIn: 1, keyTurn: 0.6 }, { key: 'wrong', keyIn: 1, keyTry: 1 }]) {
    const key = part(strip(Object.assign({ active: ['cylinder'] }, o)), 'key');
    const shapes = key.querySelectorAll('*');
    assert.deepEqual(shapes.map(n => n.getAttribute('data-part')), ['key-blade-back', 'key-head-back', 'key-blade', 'key-head', 'key-hole']);
    for (const n of shapes) {
      assert.equal(n.getAttribute('fill'), D.PAPER);
      assert.equal(n.getAttribute('stroke'), D.INK);
    }
    // The blade: four corners, no cuts.
    for (const name of ['key-blade', 'key-blade-back']) {
      const d = key.querySelector('[data-part="' + name + '"]').getAttribute('d');
      assert.equal((d.match(/[MLHVQCA]/g) || []).length, 4, name);
    }
    for (const name of ['key-head', 'key-head-back', 'key-hole']) assert.equal(key.querySelector('[data-part="' + name + '"]').localName, 'ellipse', name);
  }
});

test('F8: arrows while the key moves: straight beside the blade toward the keyhole as it goes in, round its head as it turns', () => {
  const c = ST.cyl;
  const at = o => strip(Object.assign({ active: ['cylinder'] }, o));
  const has = (o, name) => Boolean(part(at(o), name));
  for (const k of [0, 0.4, 0.7]) {
    assert.ok(has({ key: 'correct', keyIn: k }, 'key-in-arrow'), 'in ' + k);
    assert.ok(!has({ key: 'correct', keyIn: k }, 'key-turn-arrow'), 'in ' + k);
  }
  // It goes before the head comes over it.
  for (const k of [K.push.until, 0.95, 1]) assert.ok(!has({ key: 'correct', keyIn: k }, 'key-in-arrow'), 'in ' + k);
  for (let k = 0; k < K.push.until; k += 0.02) {
    const svg = at({ key: 'correct', keyIn: k }), pts = polygon(part(svg, 'key-in-arrow'));
    // The edge of the head (both faces) stays off the arrow and its white edge.
    let least = Infinity;
    for (const name of ['key-head', 'key-head-back']) {
      for (const p of ellipsePoints(part(svg, name), 72)) least = Math.min(least, polygonDistance(p, pts));
    }
    assert.ok(least > 1.25 + 0.8, 'the arrow is clear of the head at ' + k.toFixed(2) + ': ' + least.toFixed(2));
  }
  assert.ok(!has({ key: 'correct', keyIn: 1, keyTurn: 0 }, 'key-turn-arrow'));
  // Round the head while it turns, and once a key that fits has turned.
  for (const k of [0.3, 0.7, 1]) assert.ok(has({ key: 'correct', keyIn: 1, keyTurn: k }, 'key-turn-arrow'), 'turn ' + k);
  // A wrong key: while it is tried and until its tag shows; not once the tag is out.
  assert.ok(has({ key: 'wrong', keyIn: 1, keyTry: 0.5 }, 'key-turn-arrow'));
  assert.ok(has({ key: 'wrong', keyIn: 1, keyTry: 1 }, 'key-turn-arrow'));
  assert.ok(!has({ key: 'wrong', keyIn: 1, keyTry: 0 }, 'key-turn-arrow'));
  assert.ok(!has({ key: 'wrong', keyIn: 1, keyTry: 1, tag: '回らない' }, 'key-turn-arrow'));
  // No arrow comes or goes in one frame: the straight arrow fades out
  // before it goes (from keyIn 0.55 to 0.72), and the curved one grows dark
  // over the first tenth of the turn (the opacity attribute, no style).
  const opacity = node => node.getAttribute('opacity') === null ? 1 : Number(node.getAttribute('opacity'));
  assert.equal(K.push.fade, 0.55);
  let last = 1;
  for (let k = 0; k < K.push.until; k += 0.01) {
    const o = opacity(part(at({ key: 'correct', keyIn: k }), 'key-in-arrow'));
    if (k <= K.push.fade) assert.equal(o, 1, k.toFixed(2));
    assert.ok(o <= last + 1e-9 && o >= 0, k.toFixed(2));
    last = o;
  }
  assert.ok(last < 0.1, 'nearly gone before it goes: ' + last);
  for (const [o, name] of [[{ key: 'correct', keyIn: 1, keyTurn: 0.02 }, 'turn'], [{ key: 'wrong', keyIn: 1, keyTry: 0.02 }, 'try']]) {
    const v = opacity(part(at(o), 'key-turn-arrow'));
    assert.ok(v > 0.1 && v < 0.3, name + ' ' + v);
  }
  for (const k of [0.1, 0.5, 1]) assert.equal(opacity(part(at({ key: 'correct', keyIn: 1, keyTurn: k }), 'key-turn-arrow')), 1, String(k));
  assert.ok(!has({ key: 'none' }, 'key-in-arrow') && !has({ key: 'none' }, 'key-turn-arrow'));
  // The straight arrow: a thick polygon with a white edge, parallel to the
  // key, pointing at the keyhole, beside the blade on its lower left.
  for (const k of [0, 0.4, 0.7]) {
    const svg = at({ key: 'correct', keyIn: k }), arrow = part(svg, 'key-in-arrow');
    assert.equal(arrow.localName, 'polygon');
    assert.equal(arrow.getAttribute('stroke'), D.PAPER);
    const pts = polygon(arrow), tip = pts[3], tail = [(pts[0][0] + pts[6][0]) / 2, (pts[0][1] + pts[6][1]) / 2];
    // About as thick as the arrows on the bolts in the sections.
    assert.ok(Math.hypot(pts[0][0] - pts[6][0], pts[0][1] - pts[6][1]) >= 3.5, 'thick enough to see');
    assert.ok(along(tip) < along(tail) - 15, 'toward the keyhole');
    assert.ok(near(across(tip), across(tail), 0.05), 'parallel to the key');
    // Beside the blade (not on it), near enough to belong to it, and its line
    // runs into the cylinder.
    const side = across(tip), corners = points(part(svg, 'key-blade').getAttribute('d')).concat(points(part(svg, 'key-blade-back').getAttribute('d')));
    assert.ok(side > 0 && side < c.r, String(side));
    assert.ok(Math.max(...corners.map(across)) < side - 4, 'clear of the blade');
    // Its tip stays off the cylinder.
    assert.ok(Math.hypot(tip[0] - c.x, tip[1] - c.y) > c.r + 2);
  }
  // The curved arrow: clockwise round the middle of the head, outside it.
  for (const o of [{ key: 'correct', keyIn: 1, keyTurn: 0.5 }, { key: 'correct', keyIn: 1, keyTurn: 1 }, { key: 'wrong', keyIn: 1, keyTry: 0.5 }]) {
    const svg = at(o), arc = arcInk(part(svg, 'key-turn-arrow')), mid = headMid(svg);
    assert.equal(arc.sweep, '1', 'clockwise');
    assert.ok(near(arc.center[0], mid[0], 0.1) && near(arc.center[1], mid[1], 0.1), arc.center + ' / ' + mid);
    assert.ok(num(part(svg, 'key-turn-arrow').querySelector('path'), 'stroke-width') >= 2.5);
    const head = grow(ellipseBox(part(svg, 'key-head')), 1);
    for (const p of arc.points.slice(0, 25)) assert.ok(!(p[0] > head[0] && p[0] < head[2] && p[1] > head[1] && p[1] < head[3]) || Math.hypot(p[0] - mid[0], p[1] - mid[1]) > K.head + 4, 'outside the head');
  }
  assert.equal(at({ key: 'correct', keyIn: 0.5 }).querySelectorAll('marker').length, 0);
});

test('F8: the key, its arrows and the tag stay clear of the lever handle outside, the divider and the edges', () => {
  const lever = grow(leverBox(strip({})), 2);
  for (const kind of ['correct', 'wrong']) {
    for (const k of [0, 0.25, 0.5, 0.75, 1]) {
      for (const t of [0, 0.5, 1]) {
        if (k < 1 && t > 0) continue;
        const svg = strip({ key: kind, keyIn: k, keyTurn: kind === 'correct' ? t : 0, keyTry: kind === 'wrong' ? t : 0, active: ['cylinder'] });
        const name = kind + ' ' + k + ' ' + t;
        let ink = keyInk(svg);
        const inArrow = part(svg, 'key-in-arrow'), turnArrow = part(svg, 'key-turn-arrow');
        if (inArrow) ink = join(ink, grow(boxOf(polygon(inArrow)), 2.5));
        if (turnArrow) ink = join(ink, grow(boxOf(arcInk(turnArrow).points), 1.2));
        assert.ok(!meet(ink, lever), name);
        assert.ok(ink[0] > 2 && ink[1] > 2 && ink[2] < ST.split - 4 && ink[3] < ST.h - 3, name + ' ' + ink.map(v => v.toFixed(1)));
      }
    }
  }
  // The tag of a wrong key: one line, right of the head of the key and clear
  // of it, under the lever handle, inside the outside half.
  for (const [lang, word] of [['ja', '回らない'], ['en', 'Won’t turn']]) {
    const svg = strip({ lang, key: 'wrong', keyIn: 1, keyTry: 1, tag: word, active: ['cylinder'] });
    const tag = part(svg, 'tag'), r = tag.querySelector('rect');
    const box = [num(r, 'x'), num(r, 'y'), num(r, 'x') + num(r, 'width'), num(r, 'y') + num(r, 'height')];
    assert.equal(tag.querySelectorAll('text').length, 1, lang);
    assert.equal(tag.querySelector('text').textContent, word);
    const ink = keyInk(svg);
    assert.ok(box[0] > ink[2] + 4.8, lang + ' clear of the key: ' + (box[0] - ink[2]).toFixed(1));
    assert.ok(gapBetween(box, ink) > 4.8, lang);
    assert.ok(box[1] > lever[3] + 10, lang + ' under the lever handle');
    assert.ok(box[2] <= ST.split - 4, lang + ' inside the outside half');
    assert.ok(box[3] < ST.h - 3, lang);
    // The words fit their box (as the strip measures them).
    assert.ok(S.wordWidth(word, num(tag.querySelector('text'), 'font-size')) + 10 <= num(r, 'width'), lang);
    assert.ok(D.pxFor(num(tag.querySelector('text'), 'font-size'), 360, 280) >= 11);
  }
});

// ---- The key that throws the deadbolt (「デッドボルト」 card 3).

test('F8: a key that fits can turn the other way (keyTurn below 0: counterclockwise as seen from the outside, the way that throws the deadbolt), with the plug; its curved arrow goes the way it turns now (keyDir, keyTurning), right of the head as the clockwise one is, clear of the cylinder; drawn out (keyOut), it has no straight arrow', () => {
  const draw = opts => strip(Object.assign({ active: ['cylinder'], key: 'correct' }, opts));
  const deg = s => Number(/rotate\((-?[\d.]+)/.exec(s)[1]);
  const arcOf = svg => {
    const g = svg.querySelector('[data-part="key-turn-arrow"]');
    if (!g) return null;
    const d = g.querySelector('path').getAttribute('d'), m = /M (-?[\d.]+) (-?[\d.]+) A [\d.]+ [\d.]+ 0 (\d) (\d) (-?[\d.]+) (-?[\d.]+)/.exec(d);
    const tip = g.querySelector('polygon').getAttribute('points').split(' ').map(p => p.split(',').map(Number));
    return { sweep: Number(m[4]), points: [[Number(m[1]), Number(m[2])], [Number(m[5]), Number(m[6])]].concat(tip), opacity: g.getAttribute('opacity') };
  };
  const headOf = svg => {
    const h = svg.querySelector('[data-part="key-head"]');
    return [Number(h.getAttribute('cx')), Number(h.getAttribute('cy'))];
  };
  const C = ST.cyl;
  // Thrown: a quarter turn counterclockwise, the plug and the keyway with it.
  const thrown = draw({ keyIn: 1, keyTurn: -1 });
  assert.equal(deg(thrown.querySelector('[data-part="plug"]').getAttribute('transform')), -90);
  assert.equal(Number(thrown.querySelector('[data-part="key"]').getAttribute('data-turn')), -90);
  const ccw = arcOf(thrown), [hx, hy] = headOf(thrown);
  assert.equal(ccw.sweep, 0);
  assert.equal(ccw.opacity, null);
  // Right of the head and below its middle; the clockwise arc right of it and above.
  assert.ok(ccw.points.every(p => p[0] >= hx - 3 && p[1] >= hy - 3), JSON.stringify(ccw.points));
  assert.ok(ccw.points.every(p => Math.hypot(p[0] - C.x, p[1] - C.y) > C.r + 4), 'clear of the rose of the cylinder');
  assert.ok(ccw.points.every(p => p[0] < ST.split - 4 && p[1] < ST.h - 4), 'inside its half');
  // The upright head before the turn, in fine dots, as after a turn clockwise.
  assert.equal(Boolean(thrown.querySelector('[data-part="key-before"]')), true);
  const opened = draw({ keyIn: 1, keyTurn: 1 }), cw = arcOf(opened), [cx, cy] = headOf(opened);
  assert.equal(cw.sweep, 1);
  assert.ok(cw.points.every(p => p[0] >= cx - 3 && p[1] <= cy + 3), JSON.stringify(cw.points));
  // Half way, by default the way of keyTurn; keyDir and keyTurning say the turn going now.
  assert.equal(arcOf(draw({ keyIn: 1, keyTurn: -0.5 })).sweep, 0);
  const back = arcOf(draw({ keyIn: 1, keyTurn: -0.5, keyDir: 1, keyTurning: 0.05 }));
  assert.equal(back.sweep, 1);
  assert.ok(Number(back.opacity) > 0 && Number(back.opacity) < 1, String(back.opacity));
  assert.equal(arcOf(draw({ keyIn: 1, keyTurn: -1, keyDir: 1, keyTurning: 0 })), null);
  assert.equal(Boolean(draw({ keyIn: 1, keyTurn: -0.5 }).querySelector('[data-part="key-before"]')), false);
  // Going in, the straight arrow; coming out, none.
  assert.equal(Boolean(draw({ keyIn: 0.3 }).querySelector('[data-part="key-in-arrow"]')), true);
  assert.equal(Boolean(draw({ keyIn: 0.3, keyOut: true }).querySelector('[data-part="key-in-arrow"]')), false);
  assert.equal(arcOf(draw({ keyIn: 0.3, keyOut: true })), null);
  // Card 5 draws as before (no keyDir, no keyTurning).
  const five = draw({ keyIn: 1, keyTurn: 0.5 });
  assert.equal(arcOf(five).sweep, 1);
  assert.equal(deg(five.querySelector('[data-part="plug"]').getAttribute('transform')), 45);
});

test('F8: the same state draws the same strip; an unknown key is refused', () => {
  const o = { lang: 'en', key: 'correct', keyIn: 1, keyTurn: 0.4, active: ['cylinder'] };
  assert.equal(serialize(strip(o)).replace(/strip-test-\d+/g, 'id'), serialize(strip(o)).replace(/strip-test-\d+/g, 'id'));
  assert.throws(() => strip({ key: 'copy' }), { name: 'RangeError' });
  // Printed figures: flat fills, no gradients.
  assert.doesNotMatch(serialize(strip({ key: 'correct', keyIn: 1, keyTurn: 1, active: ['cylinder'] })), /finish-|linearGradient|radialGradient/);
});

test('the frames of 「ラッチボルト」「デッドボルト」: the strip over a section 400 high, or a section as high as both; the style sheet keeps that shape', () => {
  const css = read('css/bolts.css');
  const m = /\.latch-rig,\.deadbolt-rig\{[^}]*aspect-ratio:(\d+) \/ (\d+)/.exec(css);
  assert.ok(m, 'aspect-ratio');
  assert.equal(Number(m[1]) / Number(m[2]), ST.w / (400 + ST.h));
  const row = { cut: 'latch', swing: 'out', mount: 'correct', gap: 1, latch: 1, deadbolt: 0, pin: 'none', strike: 'fit', marks: { closing: true } };
  assert.equal(S.layout({ view: 'case', rows: [row] }).h, 400);
  assert.equal(S.layout({ view: 'edge', rows: [row, Object.assign({}, row, { swing: 'in' })] }).h, 400 + ST.h);
});

// ---- One spindle turns both lever handles.

test('F8: the pale lever handle outside turns as far as the one on the room side (one spindle through the hub); seen from each side, each free end goes down', () => {
  for (const k of [0, 0.5, 1]) {
    const svg = strip({ active: ['lever'], lever: k });
    const angle = name => Number(/^rotate\((-?[\d.]+) /.exec(part(svg, name).querySelector('g').getAttribute('transform'))[1]);
    assert.equal(angle('lever'), -32 * k || 0);
    assert.equal(angle('lever-outside'), 32 * k);
    // Mirror images: the same size of turn, the other way round on screen.
    assert.equal(Math.abs(angle('lever')), Math.abs(angle('lever-outside')));
    // The free end of each lever goes down (larger y) as k grows.
    const end = name => {
      const L = name === 'lever' ? ST.lever : ST.outLever, dir = name === 'lever' ? -1 : 1, a = angle(name) * Math.PI / 180;
      return L.y + dir * L.len * Math.sin(a);
    };
    if (k > 0) { assert.ok(end('lever') > ST.lever.y); assert.ok(end('lever-outside') > ST.outLever.y); }
    // Still pale outside: the card operates the one on the room side.
    assert.equal(part(svg, 'lever-outside').getAttribute('data-active'), 'false');
  }
});
