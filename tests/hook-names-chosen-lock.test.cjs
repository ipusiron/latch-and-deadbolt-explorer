'use strict';
// 「鎌デッドボルト」 card 3, the doors seen from above: the names 錠箱, 受座
// and 鎌 point at the parts of the chosen lock, never at a lock drawn pale.
// With the meeting-stile lock chosen, the lock case is named from below and
// the strike and the hook stand beside the ring of that lock, their leaders
// crossing no door. With the edge lock chosen (or no lock, as in 座学08)
// the three names are those of the edge locks.
const test = require('node:test');
const assert = require('node:assert/strict');
const { load, svgIn } = require('./harness.cjs');

const win = load(['core.js', 'draw.js', 'ui.js', 'hook.js']);
const H = win.LatchHookTab, D = win.LatchDiagrams, P = H.PLAN.whole;
let count = 0;
function whole(lang, lock) {
  const svg = svgIn(win, 'test-names-' + (++count));
  H.drawPlan(svg, { lang, view: 'whole', lock });
  return svg;
}
const num = (node, name) => Number(node.getAttribute(name));
const rectOf = node => ({ x0: num(node, 'x'), y0: num(node, 'y'), x1: num(node, 'x') + num(node, 'width'), y1: num(node, 'y') + num(node, 'height') });
const inRect = (p, r, slack) => p[0] >= r.x0 - slack && p[0] <= r.x1 + slack && p[1] >= r.y0 - slack && p[1] <= r.y1 + slack;
const points = path => { const v = (path.getAttribute('d').match(/-?\d+(?:\.\d+)?/g) || []).map(Number), out = []; for (let i = 0; i + 1 < v.length; i += 2) out.push([v[i], v[i + 1]]); return out; };
function inPolygon(p, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i, i += 1) {
    const a = poly[i], b = poly[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}
// A name: its leader (from the words to the part) and the dot on the part.
function nameOf(svg, part) {
  const group = svg.querySelector('[data-part="' + part + '-label"]');
  const line = group.querySelectorAll('line').at(-1), dot = group.querySelector('circle'), text = group.querySelector('text');
  return { from: [num(line, 'x1'), num(line, 'y1')], to: [num(line, 'x2'), num(line, 'y2')], dot: [num(dot, 'cx'), num(dot, 'cy')], text };
}
// The room a text takes, before the figure is turned over left to right
// (the turn swaps the anchor: end was start).
function boxOf(text) {
  const x = num(text, 'x'), y = num(text, 'y'), size = num(text, 'font-size'), w = D.measure(text.textContent, size), anchor = text.getAttribute('text-anchor');
  const x0 = anchor === 'end' ? x : anchor === 'start' ? x - w : x - w / 2;
  return { x0, y0: y - size * 0.86, x1: x0 + w, y1: y + size * 0.2 };
}
const overlap = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
// The parts of one lock, by the name that points at them.
const partsOf = (svg, part, lock) => svg.querySelectorAll('[data-part="' + part + '"][data-lock="' + lock + '"]');
const NAMES = [['strike', 'strike'], ['hook-name', 'hook'], ['lock-case', 'lock-case']];

function onPart(svg, name, part, lock) {
  const at = nameOf(svg, name).dot, list = partsOf(svg, part, lock);
  if (part === 'hook') return list.some(node => inPolygon(at, points(node)));
  return list.some(node => inRect(at, rectOf(node), 0.75));
}

test('the names of the lock case, the strike and the hook end on the chosen lock; no name points at a part drawn pale', () => {
  for (const lang of ['ja', 'en']) {
    for (const [lock, want] of [['meeting', 'meeting'], ['edge', 'edge'], [null, 'edge']]) {
      const svg = whole(lang, lock), where = lang + ' ' + lock;
      for (const [name, part] of NAMES) {
        assert.equal(svg.querySelectorAll('[data-part="' + name + '-label"]').length, 1, where + ' ' + name);
        const at = nameOf(svg, name);
        assert.deepEqual(at.to, at.dot, where + ' ' + name);
        assert.equal(onPart(svg, name, part, want), true, where + ' ' + name + ': on the ' + want + ' lock');
        assert.equal(onPart(svg, name, part, want === 'edge' ? 'meeting' : 'edge'), false, where + ' ' + name);
        for (const node of partsOf(svg, part, want)) assert.equal(node.getAttribute('data-faded'), null, where + ' ' + name);
        // The name itself is drawn as the other names are (dark, heavy).
        assert.equal(at.text.getAttribute('font-weight'), '700', where + ' ' + name);
        assert.equal(num(at.text, 'font-size'), P.size, where + ' ' + name);
      }
      // What is pale is the other lock, all of it, when one is chosen.
      const other = lock === 'meeting' ? 'edge' : 'meeting';
      for (const node of svg.querySelectorAll('[data-lock="' + other + '"]')) assert.equal(node.getAttribute('data-faded'), lock ? 'true' : null, where);
    }
  }
});

test('the meeting-stile lock chosen: the strike and the hook stand beside its ring, the lock case under it; the leaders cross no door and the words meet no other words', () => {
  for (const lang of ['ja', 'en']) {
    const svg = whole(lang, 'meeting');
    const doors = ['outer-door', 'inner-door'].map(part => rectOf(svg.querySelector('rect[data-part="' + part + '"]')));
    const ring = svg.querySelector('[data-part="lock-ring"]'), center = [num(ring, 'cx'), num(ring, 'cy')], r = num(ring, 'r');
    for (const [name] of NAMES) {
      const at = nameOf(svg, name), len = Math.hypot(at.to[0] - at.from[0], at.to[1] - at.from[1]);
      // The strike and the hook are named inside the ring of the chosen
      // lock (the lock case reaches below the ring, and is named there).
      if (name !== 'lock-case') assert.ok(Math.hypot(at.to[0] - center[0], at.to[1] - center[1]) < r, lang + ' ' + name);
      // Along the leader, up to its last 6 units (where it reaches the
      // part), no point is inside a door.
      for (let d = 0; d <= len - 6; d += 1) {
        const p = [at.from[0] + (at.to[0] - at.from[0]) * d / len, at.from[1] + (at.to[1] - at.from[1]) * d / len];
        for (const door of doors) assert.equal(inRect(p, door, -0.5), false, lang + ' ' + name + ' at ' + p);
      }
      // The words stand clear of the doors, within the figure.
      const box = boxOf(at.text);
      assert.ok(box.x0 >= 8 && box.x1 <= P.w - 8 && box.y0 >= 0 && box.y1 <= P.h, lang + ' ' + name);
      for (const door of doors) assert.equal(overlap(box, door), false, lang + ' ' + name);
      for (const other of svg.querySelectorAll('text')) {
        if (other === at.text) continue;
        assert.equal(overlap(box, boxOf(other)), false, lang + ' ' + name + ' / ' + other.textContent);
      }
    }
    // The strike under the outer door and the hook above the inner door, on
    // either side of the ring; the lock case in the lower row.
    const strike = boxOf(nameOf(svg, 'strike').text), hook = boxOf(nameOf(svg, 'hook-name').text), lockCase = nameOf(svg, 'lock-case').text;
    assert.ok(strike.y0 > doors[0].y1 && strike.x0 > center[0] + r, lang);
    assert.ok(hook.y1 < doors[1].y0 && hook.x1 < center[0] - r, lang);
    assert.equal(num(lockCase, 'y'), P.rows.lower, lang);
  }
});

test('the edge lock chosen, or no lock: the three names stay where they were (the lock case in the upper row, the strike and the hook in the lower row)', () => {
  for (const lang of ['ja', 'en']) {
    for (const lock of ['edge', null]) {
      const svg = whole(lang, lock);
      assert.equal(num(nameOf(svg, 'lock-case').text, 'y'), P.rows.upper, lang + ' ' + lock);
      assert.equal(num(nameOf(svg, 'strike').text, 'y'), P.rows.lower, lang + ' ' + lock);
      assert.equal(num(nameOf(svg, 'hook-name').text, 'y'), P.rows.lower, lang + ' ' + lock);
    }
  }
});
