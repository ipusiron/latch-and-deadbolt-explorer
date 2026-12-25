'use strict';
// The tab 「ドアまわり」, cards 4 and 5: the tag at the top edge of the plan
// starts with a small drawing of the half turn when the room is at the top
// (the box of cards 2 and 3 with 室外 above the wall, turned into this one
// with 室内 above). And the figure of the person who looks (見る人): a head
// above the shoulders, drawn upright, in the plans of the handing (cards 4
// and 5, the four combinations, 座学03) and in 座学15, clear of every word.
// And the half turn of card 4 (an outswing door) the first time its plan
// comes into sight: from the way up of cards 2 and 3 to its own, once; and
// the button もう一度回す on the plan, which shows it again at each press.
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot, load, svgIn, copy, read } = require('./harness.cjs');

const num = (node, name) => Number(node.getAttribute(name));
const rectOf = r => [num(r, 'x'), num(r, 'y'), num(r, 'x') + num(r, 'width'), num(r, 'y') + num(r, 'height')];
const INK = '#222a30';
// The band of cards 4 and 5 (viewBox 0 -54 360 354) and the right end of a tag.
const BAND = { top: -54, right: 352 };

// The small drawing in the tag of a plan, as plain values.
function drawing(svg) {
  const tag = svg.querySelector('[data-part="orient"]');
  return tag.querySelectorAll('[data-part="orient-box"]').map(b => ({
    box: b.getAttribute('data-box'), top: b.getAttribute('data-top'),
    frame: rectOf(b.querySelector('rect')), wall: rectOf(b.querySelector('[data-part="orient-wall"]')),
    wallFill: b.querySelector('[data-part="orient-wall"]').getAttribute('fill'),
    words: b.querySelectorAll('[data-part="orient-word"]').map(t => ({ text: t.textContent, side: t.getAttribute('data-side'), x: num(t, 'x'), y: num(t, 'y'), size: num(t, 'font-size'), anchor: t.getAttribute('text-anchor') }))
  }));
}
// The x of every point of the mark of the half turn (its arc and its head).
function markXs(svg) {
  const mark = svg.querySelector('[data-part="orient"] [data-part="orient-mark"]');
  const d = mark.querySelector('path').getAttribute('d').match(/-?[\d.]+/g).map(Number);
  // M x y A r r 0 large sweep x y
  const xs = [d[0], d[7]];
  for (const p of mark.querySelector('polygon').getAttribute('points').trim().split(/\s+/)) xs.push(Number(p.split(',')[0]));
  return xs;
}
const spaces = svg => Object.fromEntries(svg.querySelectorAll('[data-part="space-name"]').map(t => [t.getAttribute('data-place'), t.getAttribute('data-side')]));

test('cards 4 and 5, the room at the top: the tag starts with the box of cards 2 and 3 (室外 over the wall, 室内 under it), the mark of the half turn, and the same box turned (室内 over 室外), then its words on two lines', () => {
  const page = boot({ lang: 'ja' });
  for (const id of ['door-hinge-plan', 'door-view-plan']) {
    const svg = page.need(id);
    assert.equal(svg.querySelector('[data-part="orient"]').getAttribute('data-turned'), 'true', id);
    const boxes = drawing(svg);
    assert.deepEqual(copy(boxes.map(b => [b.box, b.top])), [['cards-2-3', 'outside'], ['this', 'room']], id);
    assert.deepEqual(copy(boxes.map(b => b.words.map(w => [w.text, w.side]))), [[['室外', 'outside'], ['室内', 'room']], [['室内', 'room'], ['室外', 'outside']]], id);
    // The second box stands as the plan does: its words are the names of
    // the spaces at the top and the bottom edge of the plan.
    const at = spaces(svg);
    assert.deepEqual([boxes[1].words[0].side, boxes[1].words[1].side], [at.top, at.bottom], id);
    const names = Object.fromEntries(svg.querySelectorAll('[data-part="space-name"]').map(t => [t.getAttribute('data-place'), t.textContent]));
    assert.deepEqual([boxes[1].words[0].text, boxes[1].words[1].text], [names.top, names.bottom], id);
    for (const b of boxes) {
      // The same size, inside the band and inside the tag.
      assert.equal(b.frame[2] - b.frame[0], boxes[0].frame[2] - boxes[0].frame[0], id);
      assert.ok(b.frame[1] >= BAND.top + 2 && b.frame[3] <= -2, id + ': in the band');
      // The wall: a gray bar across the box, as the wall of the plan.
      assert.deepEqual([b.wall[0], b.wall[2]], [b.frame[0], b.frame[2]], id);
      assert.equal(b.wallFill, svg.querySelector('[data-part="wall"]').getAttribute('fill'), id);
      // One word above the bar, one under it (a word of 17 units reaches
      // about 0.85 of its size above its line), each in the middle of the box.
      const [up, down] = b.words;
      assert.ok(up.y <= b.wall[1] && up.y - up.size * 0.85 >= b.frame[1], id + ': the word above the wall');
      assert.ok(down.y - down.size * 0.85 >= b.wall[3] && down.y <= b.frame[3], id + ': the word under the wall');
      for (const w of b.words) {
        assert.equal(w.size, 17, id);
        assert.equal(w.anchor, 'middle', id);
        assert.equal(w.x, (b.frame[0] + b.frame[2]) / 2, id);
      }
    }
    // The mark between the two boxes, clear of both; the words of the tag after them.
    for (const x of markXs(svg)) assert.ok(x > boxes[0].frame[2] + 1 && x < boxes[1].frame[0] - 1, id + ': the mark at ' + x);
    // The words of the tag on two lines beside the boxes, as their two rows.
    const text = svg.querySelector('[data-part="orient-text"]');
    assert.equal(text.textContent, '2・3の図を180度回した向き', id);
    const lines = text.querySelectorAll('tspan');
    assert.deepEqual(copy(lines.map(l => l.textContent)), ['2・3の図を', '180度回した向き'], id);
    assert.equal(num(lines[0], 'x'), num(lines[1], 'x'), id);
    assert.equal(num(lines[1], 'y') - num(lines[0], 'y'), 20, id);
    assert.ok(num(lines[0], 'x') >= boxes[1].frame[2] + 6, id);
    const tag = rectOf(svg.querySelector('[data-part="orient"] > rect'));
    assert.ok(tag[0] === 8 && tag[2] <= BAND.right && tag[1] >= BAND.top && tag[3] <= 0, id + ': the tag in the band');
    assert.ok(boxes.every(b => b.frame[0] > tag[0] && b.frame[2] < tag[2] && b.frame[1] > tag[1] && b.frame[3] < tag[3]), id + ': the boxes in the tag');
    assert.equal(svg.querySelectorAll('marker').length, 0, id);
  }
  assert.deepEqual(copy(page.errors), []);
});

test('the small drawing in English: Out and Room, and the words of the tag on two lines that read as one', () => {
  const page = boot({ lang: 'en' });
  const svg = page.need('door-hinge-plan');
  const boxes = drawing(svg);
  assert.deepEqual(copy(boxes.map(b => b.words.map(w => w.text))), [['Out', 'Room'], ['Room', 'Out']]);
  const text = svg.querySelector('[data-part="orient-text"]');
  assert.equal(text.textContent, 'Cards 2 and 3 turned 180 degrees');
  const lines = text.querySelectorAll('tspan');
  assert.deepEqual(copy(lines.map(l => l.textContent.trim())), ['Cards 2 and 3', 'turned 180 degrees']);
  // The two lines start at the same place, one under the other, both in the band.
  assert.equal(num(lines[0], 'x'), num(lines[1], 'x'));
  assert.equal(num(lines[1], 'y') - num(lines[0], 'y'), 20);
  assert.ok(num(lines[0], 'x') >= boxes[1].frame[2] + 6);
  assert.ok(lines.every(l => num(l, 'y') < 0 && num(l, 'y') - 17 >= BAND.top));
  const tag = rectOf(svg.querySelector('[data-part="orient"] > rect'));
  assert.ok(tag[2] <= BAND.right);
  assert.deepEqual(copy(page.errors), []);
});

test('the outside at the top (the same way up as cards 2 and 3): no drawing, the tag alone; the band keeps the figure as high', () => {
  const page = boot({ lang: 'ja' });
  page.click('door-m5-toggle');
  page.settle();
  const other = page.need('door-view-plan');
  assert.equal(other.querySelector('[data-part="orient"]').getAttribute('data-turned'), 'false');
  assert.equal(other.querySelector('[data-part="orient-picture"]') === null, true);
  assert.equal(other.querySelector('[data-part="orient-text"]').textContent, '2・3の図と同じ向き');
  // An inward door: card 4 the same way up, card 5 from the other side turned.
  page.click('door-m2-in');
  page.settle();
  assert.equal(page.need('door-hinge-plan').querySelector('[data-part="orient-picture"]') === null, true);
  page.click('door-m5-toggle');
  page.settle();
  const turned = page.need('door-view-plan');
  assert.deepEqual(copy(drawing(turned).map(b => b.top)), ['outside', 'room']);
  assert.equal(spaces(turned).top, 'room');
  for (const id of ['door-hinge-plan', 'door-view-plan']) assert.equal(page.need(id).getAttribute('viewBox'), '0 -54 360 354', id);
  // The plans without the band have no drawing.
  for (const id of ['door-swing-plan', 'door-plan', 'door-four-out-right', 'door-four-in-left']) assert.equal(page.need(id).querySelector('[data-part="orient-picture"]') === null, true, id);
  assert.deepEqual(copy(page.errors), []);
});

test('showing the tab draws the plans of cards 4 and 5 again, with the words measured as the page draws them; nothing else changes', () => {
  const page = boot({ lang: 'en' });
  page.click('door-m5-toggle');
  page.settle();
  const before = {
    r4: page.text('door-m4-result-text'), r5: page.text('door-m5-result-text'), button: page.text('door-m5-toggle'),
    turn: page.need('door-view-plan').querySelector('[data-part="handing-turn"]').getAttribute('transform')
  };
  // The page measures a text: 9 units a letter here (the estimate of a
  // panel not shown is 0.55 of the size, 9.35 units).
  const proto = Object.getPrototypeOf(page.need('door-hinge-plan'));
  proto.getComputedTextLength = function () { return this.localName === 'text' || this.localName === 'tspan' ? 9 * this.textContent.length : 0; };
  try {
    page.click('tab-learn');
    page.settle();
    page.click('tab-door');
    page.settle();
    const boxes = drawing(page.need('door-hinge-plan'));
    // The longer word, Room, measured: 36 units, and 5 on each side.
    assert.equal(boxes[0].frame[2] - boxes[0].frame[0], 46);
    assert.deepEqual(copy({
      r4: page.text('door-m4-result-text'), r5: page.text('door-m5-result-text'), button: page.text('door-m5-toggle'),
      turn: page.need('door-view-plan').querySelector('[data-part="handing-turn"]').getAttribute('transform')
    }), copy(before));
  } finally {
    delete proto.getComputedTextLength;
  }
  assert.deepEqual(copy(page.errors), []);
});

test('showing the tab leaves a half turn of card 5 under way alone', () => {
  const page = boot({ lang: 'ja' });
  const svg = page.need('door-view-plan');
  page.click('door-m5-toggle');
  page.tick(200);
  const turn = svg.querySelector('[data-part="handing-turn"]').getAttribute('transform');
  assert.equal(svg.classList.contains('door-turning'), true);
  page.window.LatchCore.tabModule('door').show();
  assert.equal(svg.querySelector('[data-part="handing-turn"]').getAttribute('transform'), turn);
  assert.equal(svg.classList.contains('door-turning'), true);
  page.settle();
  assert.equal(svg.querySelector('[data-part="orient"]').getAttribute('data-turned'), 'false');
  assert.deepEqual(copy(page.errors), []);
});

// ---- The figure of a person (見る人).

// The points of a path of M, V, C and Z (absolute): V gives a y alone.
function pathPoints(d) {
  const xs = [], ys = [];
  for (const [, cmd, args] of d.matchAll(/([MVCZ])([^MVCZ]*)/g)) {
    const v = (args.match(/-?[\d.]+/g) || []).map(Number);
    if (cmd === 'V') ys.push(...v);
    else for (let i = 0; i < v.length; i += 2) { xs.push(v[i]); ys.push(v[i + 1]); }
  }
  return { xs, ys };
}
// Every number of the figure: the head (a circle) and the shoulders (a path).
function person(group) {
  const head = group.querySelector('[data-part="viewer-head"]'), body = group.querySelector('[data-part="viewer-shoulders"]');
  const d = body.getAttribute('d'), { xs, ys } = pathPoints(d);
  return {
    head: [num(head, 'cx'), num(head, 'cy'), num(head, 'r')], d,
    body: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)],
    // The whole figure with half of its line (2 units) round it.
    box: [Math.min(...xs) - 1, num(head, 'cy') - num(head, 'r') - 1, Math.max(...xs) + 1, Math.max(...ys) + 1],
    paint: [head, body].map(n => [n.getAttribute('fill'), n.getAttribute('stroke'), n.getAttribute('stroke-width')])
  };
}
// The room a text takes, on the safe side: a full-width letter 1 em, any
// other 0.62 em (bold), from 1 em above its line to 0.25 em under it.
function textBox(t) {
  const size = num(t, 'font-size'), x = num(t, 'x'), y = num(t, 'y');
  const lines = t.querySelectorAll('tspan');
  let w = 0;
  for (const ch of t.textContent) w += /[　-鿿＀-￯]/.test(ch) ? 1 : 0.62;
  w *= size;
  if (lines.length) return null;
  const anchor = t.getAttribute('text-anchor') || 'start';
  const x0 = anchor === 'end' ? x - w : anchor === 'middle' ? x - w / 2 : x;
  return [x0, y - size, x0 + w, y + size * 0.25];
}
const apart = (a, b, gap) => a[2] + gap <= b[0] || b[2] + gap <= a[0] || a[3] + gap <= b[1] || b[3] + gap <= a[1];
// Does the segment p-q pass through the box?
function crosses(box, p, q) {
  for (let k = 0; k <= 40; k += 1) {
    const x = p[0] + (q[0] - p[0]) * k / 40, y = p[1] + (q[1] - p[1]) * k / 40;
    if (x > box[0] && x < box[2] && y > box[1] && y < box[3]) return true;
  }
  return false;
}
const lineEnds = l => [[num(l, 'x1'), num(l, 'y1')], [num(l, 'x2'), num(l, 'y2')]];

test('the figure of a person: a round head above the shoulders, white inside with a dark outline, upright whichever way the person looks', () => {
  const win = load(['core.js', 'draw.js']);
  const D = win.LatchDiagrams;
  const svg = svgIn(win, 'person-test');
  D.reset(svg, { w: 200, h: 200, title: 'person' });
  for (const [scale, facing] of [[1, undefined], [2, 60], [1.25, -90]]) {
    const group = D.viewer(svg, 100, 100, { scale, facing });
    assert.equal(group.getAttribute('data-part'), 'viewer');
    // Upright: no turn, whatever o.facing says; no pointer (triangle) any more.
    assert.equal(group.getAttribute('transform'), null);
    assert.equal(group.querySelectorAll('polygon').length, 0);
    const p = person(group);
    // 28 by 24 units at scale 1, round (x, y): the head above the middle,
    // the shoulders under it, a little apart (2 units at scale 1).
    assert.deepEqual(copy(p.head), [100, 100 - 6 * scale, 6 * scale]);
    assert.deepEqual(copy(p.body), [100 - 14 * scale, 100 + 2 * scale, 100 + 14 * scale, 100 + 12 * scale]);
    assert.ok(p.head[1] + p.head[2] < p.body[1], 'the head is above the shoulders');
    // The shoulders: one closed line, rounded at the top (curves), straight below.
    assert.match(p.d, /^M [\d.]+ [\d.]+ V [\d.]+ C .+ C .+ V [\d.]+ Z$/);
    assert.deepEqual(copy(p.paint), [['#ffffff', INK, '2'], ['#ffffff', INK, '2']]);
  }
});

test('E3: the person stands under the door between 左 and 右, clear of every word and of the door swung open, in every plan of the handing', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#handing-four' });
    const check = svg => {
      const id = svg.getAttribute('id');
      const group = svg.querySelector('[data-part="viewer-head"]').parentNode;
      const p = person(group);
      // In the middle, under the plan, at the scale of 1.25.
      assert.equal(p.head[0], 180, id);
      assert.equal(p.head[2], 7.5, id);
      for (const t of svg.querySelectorAll('text')) {
        const box = textBox(t);
        if (box) assert.ok(apart(p.box, box, 1), id + ': ' + t.textContent);
      }
      // 左 and 右 at the height of the shoulders, one on each side.
      const left = textBox(svg.querySelector('[data-part="viewer-left"]')), right = textBox(svg.querySelector('[data-part="viewer-right"]'));
      assert.ok(left[2] < p.box[0] && right[0] > p.box[2], id);
      assert.ok(left[1] < p.body[3] && left[3] > p.body[1], id);
      // The lowest point of the plan (the walls, the door swung open, the
      // head of the arc), turned as drawn, stays 10 units or more above the person.
      const turn = Number(/rotate\((-?[\d.]+)/.exec(svg.querySelector('[data-part="handing-turn"]').getAttribute('transform'))[1]);
      const rot = (pt, deg, c) => { const a = deg * Math.PI / 180, dx = pt[0] - c[0], dy = pt[1] - c[1]; return [c[0] + dx * Math.cos(a) - dy * Math.sin(a), c[1] + dx * Math.sin(a) + dy * Math.cos(a)]; };
      let low = -Infinity;
      for (const node of svg.querySelector('[data-part="handing-turn"]').querySelectorAll('rect, polygon')) {
        let pts = node.localName === 'rect' ? (r => [[r[0], r[1]], [r[2], r[1]], [r[0], r[3]], [r[2], r[3]]])(rectOf(node)) : node.getAttribute('points').trim().split(/\s+/).map(s => s.split(',').map(Number));
        const leaf = node.parentNode.getAttribute('data-part') === 'door-leaf' ? /rotate\((-?[\d.]+) (-?[\d.]+) (-?[\d.]+)/.exec(node.parentNode.getAttribute('transform')) : null;
        if (leaf) pts = pts.map(pt => rot(pt, Number(leaf[1]), [Number(leaf[2]), Number(leaf[3])]));
        pts = pts.map(pt => rot(pt, turn, [180, 150]));
        for (const pt of pts) low = Math.max(low, pt[1]);
      }
      assert.ok(low + 10 <= p.box[1], id + ': ' + low + ' ' + p.box[1]);
      assert.equal(group.closest('[data-part="handing-turn"]') === null, true, id + ': the person does not turn');
    };
    for (const id of ['door-hinge-plan', 'door-view-plan', 'door-four-out-right', 'door-four-out-left', 'door-four-in-right', 'door-four-in-left']) check(page.need(id));
    page.click('door-m5-toggle');
    page.settle();
    check(page.need('door-view-plan'));
    const learn = boot({ lang, hash: '#theory-03' });
    for (const id of ['learn-03-out-right', 'learn-03-out-left', 'learn-03-in-right', 'learn-03-in-left']) check(learn.need(id));
    assert.deepEqual(copy(page.errors.concat(learn.errors)), []);
  }
});

test('座学15: the person stands clear of every word and every leader of the figure, and the line of sight starts just under it', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#theory-15' });
    const svg = page.need('learn-15-stop');
    const group = svg.querySelector('[data-part="viewer-head"]').parentNode;
    const p = person(group);
    for (const t of svg.querySelectorAll('text')) {
      const box = textBox(t);
      if (box) assert.ok(apart(p.box, box, 3), lang + ': ' + t.textContent);
    }
    // No line of the figure but the line of sight comes near the person.
    for (const l of svg.querySelectorAll('line')) {
      const [a, b] = lineEnds(l);
      assert.equal(crosses(p.box, a, b), false, lang + ': ' + (l.parentNode.getAttribute('data-part') || ''));
    }
    // The line of sight starts under the shoulders, near them, and goes
    // on to the door stop (down to the right, toward the gap).
    const [start, end] = lineEnds(svg.querySelector('[data-part="sight"]'));
    assert.ok(start[1] > p.box[3] && start[1] - p.box[3] < 12, lang);
    assert.ok(start[0] > p.box[0] && start[0] < p.box[2], lang);
    assert.ok(end[0] > start[0] && end[1] > start[1], lang);
    // The name 見る人 stands at the left of the person, at its height.
    const name = textBox(svg.querySelector('[data-part="viewer-text"]'));
    assert.ok(name[2] < p.box[0] && name[3] > p.box[1] && name[1] < p.box[3], lang);
    assert.deepEqual(copy(page.errors), []);
  }
});

test('the legend shows the same figure of a person: a round head above closed shoulders', () => {
  const page = boot({ lang: 'ja', hash: '#door-legend-fold' });
  const item = page.need('door-legend').querySelectorAll('li').find(li => li.textContent.includes('人の形：見る人'));
  assert.equal(Boolean(item), true);
  const swatch = item.querySelector('svg');
  const head = swatch.querySelector('circle'), body = swatch.querySelector('path');
  const { ys } = pathPoints(body.getAttribute('d'));
  assert.match(body.getAttribute('d'), /Z$/);
  assert.doesNotMatch(body.getAttribute('d'), /Q/);
  assert.ok(num(head, 'cy') + num(head, 'r') < Math.min(...ys));
  assert.deepEqual([head.getAttribute('fill'), body.getAttribute('fill')], ['#fff', '#fff']);
  assert.deepEqual(copy(page.errors), []);
});

// ---- Card 4: the half turn, the first time its plan comes into sight.

// A stand-in for IntersectionObserver that the test calls by hand (the
// page watches the plan of card 4 with it).
const watcher = win => {
  win.IntersectionObserver = class {
    constructor(fn, opts) { (win.watchers = win.watchers || []).push(this); this.fn = fn; this.opts = opts; this.off = false; }
    observe(el) { this.el = el; }
    disconnect() { this.off = true; }
  };
};
const watching = page => page.window.watchers.filter(w => !w.off).at(-1);
const sightAt = (page, ratio) => watching(page).fn([{ isIntersecting: ratio > 0, intersectionRatio: ratio }]);
const inSight = page => sightAt(page, 0.8);
const turnOf = svg => Number(/rotate\(([-\d.]+)/.exec(svg.querySelector('[data-part="handing-turn"]').getAttribute('transform'))[1]);
const topSpace = svg => svg.querySelector('[data-part="space-name"][data-place="top"]').getAttribute('data-side');
const turning = svg => svg.classList.contains('door-intro') || svg.classList.contains('door-turning');
// The plan of card 4 as it stands when nothing turns.
const atRest = svg => !turning(svg) && turnOf(svg) === 0 && topSpace(svg) === 'room' &&
  svg.querySelector('[data-part="orient"]').getAttribute('data-turned') === 'true';
const said = svg => [svg.querySelector('title').textContent, svg.querySelector('desc').textContent];

test('card 4, a door that opens outward: the first time the plan comes into sight it stands the way up of cards 2 and 3, then turns half round to its own', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#door', reduce: false, inject: watcher });
    const svg = page.need('door-hinge-plan');
    assert.equal(watching(page).el === svg, true);
    // The thresholds: 0 and every hundredth up to 0.6 (also a window too low
    // for 0.6 of the plan hears it come further in).
    assert.deepEqual(copy(watching(page).opts.threshold), Array.from({ length: 61 }, (_, i) => i / 100));
    const result = page.text('door-m4-result'), name = said(svg), focus = page.active.id;
    // Not yet in sight: the plan of card 4 as it is drawn.
    assert.equal(atRest(svg), true);
    inSight(page);
    // The way up of cards 2 and 3: the outside at the top, with its tag; the
    // person, the side and the hinges are hidden (the class does it). It is
    // read aloud as the plan of card 4 all the same.
    assert.equal(svg.classList.contains('door-intro'), true);
    assert.equal(turnOf(svg), 180);
    assert.equal(topSpace(svg), 'outside');
    assert.equal(svg.querySelector('[data-part="orient"]').getAttribute('data-turned'), 'false');
    assert.deepEqual(copy(said(svg)), copy(name));
    assert.equal(page.window.LatchUI.playing(), 1);
    // It holds a moment, then turns (the words fade during the turn).
    page.tick(300);
    assert.equal(turnOf(svg), 180);
    assert.equal(svg.classList.contains('door-turning'), false);
    page.tick(900);
    assert.equal(svg.classList.contains('door-turning'), true);
    // It turns clockwise, as the mark on the tag and the plan of card 5 do:
    // from 180 degrees up to 360 (0 again at the end).
    assert.ok(turnOf(svg) > 180 && turnOf(svg) < 360, String(turnOf(svg)));
    assert.deepEqual(copy(said(svg)), copy(name));
    page.settle();
    // At the end, the plan of card 4 again: the room at the top, the tag of
    // the half turn, the classes gone; nothing else changed, the focus stayed.
    assert.equal(atRest(svg), true);
    assert.deepEqual(copy(said(svg)), copy(name));
    assert.equal(page.text('door-m4-result'), result);
    assert.equal(page.active.id, focus);
    assert.equal(page.window.LatchUI.playing(), 0);
    // Once only.
    inSight(page);
    assert.equal(turning(svg), false);
    assert.deepEqual(copy(page.errors), []);
  }
  // The CSS hides the person, the side and the hinges while it stands the
  // way up of cards 2 and 3.
  const css = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'css', 'door.css'), 'utf8');
  for (const part of ['viewer', 'viewer-left', 'viewer-right', 'viewpoint', 'hinge-text']) assert.ok(css.includes('#panel-door .door-intro [data-part="' + part + '"]'), part);
});

test('card 4: no half turn for a door that opens inward or with reduced motion; a press ends one at once; once only, also after card 2 chooses outward again', () => {
  // An inward door is already the way up of cards 2 and 3; chosen while
  // card 4 is out of sight, the outward door turns when it comes into sight.
  const inward = boot({ lang: 'ja', hash: '#door', reduce: false, inject: watcher });
  inward.click('door-m2-in');
  inward.settle();
  inSight(inward);
  assert.equal(turning(inward.need('door-hinge-plan')), false);
  sightAt(inward, 0);
  inward.click('door-m2-out');
  inward.settle();
  inSight(inward);
  assert.equal(inward.need('door-hinge-plan').classList.contains('door-intro'), true);
  inward.settle();
  assert.equal(atRest(inward.need('door-hinge-plan')), true);
  // Reduced motion: nothing moves.
  const still = boot({ lang: 'ja', hash: '#door', reduce: true, inject: watcher });
  sightAt(still, 0.3);
  inSight(still);
  assert.equal(atRest(still.need('door-hinge-plan')), true);
  assert.equal(still.window.LatchUI.playing(), 0);
  // A press on a side of the hinges ends it, with the new side drawn.
  const page = boot({ lang: 'ja', hash: '#door', reduce: false, inject: watcher });
  inSight(page);
  page.tick(1300);
  page.click('door-m4-left');
  const svg = page.need('door-hinge-plan');
  assert.equal(turning(svg), false);
  assert.equal(turnOf(svg), 0);
  assert.equal(svg.querySelector('[data-part="hinge"]').getAttribute('data-hinge'), 'left');
  assert.equal(page.pending.frames, 0);
  assert.equal(page.window.LatchUI.playing(), 0);
  // Card 2 changes to inward and back to outward: it does not turn again.
  page.click('door-m2-in');
  page.settle();
  page.click('door-m2-out');
  page.settle();
  inSight(page);
  assert.equal(turning(svg), false);
  assert.equal(page.window.LatchUI.playing(), 0);
  assert.deepEqual(copy(inward.errors.concat(still.errors, page.errors)), []);
});

test('card 4 without IntersectionObserver (the test page, an older browser): the plan of card 4 at once, and no error', () => {
  const page = boot({ lang: 'ja', hash: '#door', reduce: false });
  assert.equal(typeof page.window.IntersectionObserver, 'undefined');
  const svg = page.need('door-hinge-plan');
  assert.equal(atRest(svg), true);
  page.click('door-m2-in');
  page.click('door-m2-out');
  page.settle();
  page.click('tab-latch');
  page.click('tab-door');
  assert.equal(atRest(svg), true);
  assert.equal(page.window.LatchUI.playing(), 0);
  assert.deepEqual(copy(page.errors), []);
});

test('card 4: a scene ends the half turn at once (also while it holds), and a scene of card 4 or 5 leaves none to come; another scene before card 4 is in sight leaves it', () => {
  const page = boot({ lang: 'ja', hash: '#door', reduce: false, inject: watcher });
  inSight(page);
  page.tick(300);
  page.hash('#handing-out-left');
  const svg = page.need('door-hinge-plan');
  assert.equal(turning(svg), false);
  assert.equal(turnOf(svg), 0);
  assert.equal(svg.querySelector('[data-part="hinge"]').getAttribute('data-hinge'), 'left');
  assert.equal(page.pending.frames, 0);
  // Opened by the scene of card 4 (or 5): it comes into sight as it is.
  for (const hash of ['#handing-out-right', '#door-view-start']) {
    const scene = boot({ lang: 'en', hash, reduce: false, inject: watcher });
    inSight(scene);
    assert.equal(atRest(scene.need('door-hinge-plan')), true, hash);
    assert.deepEqual(copy(scene.errors), [], hash);
  }
  // The scene of card 1, with card 4 out of sight: card 4 turns later.
  const first = boot({ lang: 'ja', hash: '#door-front', reduce: false, inject: watcher });
  inSight(first);
  assert.equal(first.need('door-hinge-plan').classList.contains('door-intro'), true);
  assert.deepEqual(copy(page.errors.concat(first.errors)), []);
});

test('card 4: another tab, the language, the theme, ゆっくり, print or a new width end the half turn at once with the plan of card 4', () => {
  const ends = {
    tab: page => { page.click('tab-latch'); },
    language: page => { page.click('language'); },
    theme: page => { page.click('theme'); },
    slow: page => { page.click('slow'); },
    help: page => { page.click('help-open'); },
    beforeprint: page => { page.winEvent('beforeprint'); },
    print: page => { page.window.matchMedia('print').listeners.forEach(fn => fn({ matches: true })); },
    width: page => { page.window.innerWidth = 600; page.winEvent('resize'); },
    reduce: page => { page.env.reduce = true; page.window.matchMedia('(prefers-reduced-motion: reduce)').listeners.forEach(fn => fn({ matches: true })); }
  };
  for (const [what, end] of Object.entries(ends)) {
    for (const at of [300, 1000]) {
      const page = boot({ lang: 'ja', hash: '#door', reduce: false, inject: watcher });
      inSight(page);
      page.tick(at);
      end(page);
      const svg = page.need('door-hinge-plan');
      assert.equal(atRest(svg), true, what + ' at ' + at);
      assert.equal(page.window.LatchUI.playing(), 0, what);
      // Not again.
      if (what !== 'tab') {
        inSight(page);
        assert.equal(turning(page.need('door-hinge-plan')), false, what);
      }
      assert.deepEqual(copy(page.errors), [], what);
    }
  }
  // Back on the tab after a change of tab: no half turn.
  const back = boot({ lang: 'ja', hash: '#door', reduce: false, inject: watcher });
  inSight(back);
  back.tick(1000);
  back.click('tab-latch');
  back.click('tab-door');
  inSight(back);
  assert.equal(atRest(back.need('door-hinge-plan')), true);
  // A new height alone (a phone hides its address bar as the page scrolls)
  // does not end it.
  const tall = boot({ lang: 'ja', hash: '#door', reduce: false, inject: watcher });
  inSight(tall);
  tall.tick(1000);
  tall.window.innerHeight = 700;
  tall.winEvent('resize');
  assert.equal(tall.need('door-hinge-plan').classList.contains('door-turning'), true);
  tall.settle();
  assert.equal(atRest(tall.need('door-hinge-plan')), true);
  assert.deepEqual(copy(back.errors.concat(tall.errors)), []);
});

test('card 4: half in sight it already stands the way up of cards 2 and 3, out of sight again it goes back; a press with it in sight gives the half turn up, one with it out of sight does not', () => {
  const page = boot({ lang: 'ja', hash: '#door', reduce: false, inject: watcher });
  const svg = page.need('door-hinge-plan');
  sightAt(page, 0.3);
  assert.equal(svg.classList.contains('door-intro'), true);
  assert.equal(topSpace(svg), 'outside');
  assert.equal(page.window.LatchUI.playing(), 0);
  page.tick(2000);
  assert.equal(svg.classList.contains('door-turning'), false);
  sightAt(page, 0);
  assert.equal(atRest(svg), true);
  // Out of sight, a press elsewhere leaves it to come.
  page.click('door-m1-door');
  sightAt(page, 0.3);
  assert.equal(svg.classList.contains('door-intro'), true);
  // In sight, a press gives it up.
  page.click('door-m1-frame');
  assert.equal(atRest(svg), true);
  inSight(page);
  assert.equal(turning(svg), false);
  assert.deepEqual(copy(page.errors), []);
});

// The entry a browser gives with its sizes: `seen` px of the plan, `plan`
// px high, in sight in a window `view` px high (no root when view is null).
const sightBox = (page, plan, seen, view) => watching(page).fn([{
  isIntersecting: seen > 0, intersectionRatio: seen / plan,
  boundingClientRect: { height: plan }, intersectionRect: { height: seen },
  rootBounds: view === null ? null : { height: view }
}]);
// The share of the plan in sight when it passes the last threshold below
// the most a window `view` px high can show of it.
const lastStep = (plan, view) => Math.floor(view / plan * 100) / 100;

test('card 4 in a window lower than 0.6 of the plan (a laptop zoomed to 300 or 400 %, a low window): it waits the way up of cards 2 and 3, then turns once the plan fills the window', () => {
  // The heights of the plan and the window, as browsers give them: 1366x768
  // at 400 %, 1280x720 and 1366x768 at 300 %, a window 250 px high, and
  // one far lower still.
  const windows = [[296, 164], [369, 206], [396, 219], [431, 250], [431, 30]];
  for (const lang of ['ja', 'en']) {
    for (const [plan, view] of windows) {
      const where = lang + ' ' + plan + ' in ' + view;
      const page = boot({ lang, hash: '#door', reduce: false, inject: watcher });
      const svg = page.need('door-hinge-plan');
      const name = said(svg), result = page.text('door-m4-result'), focus = page.active.id;
      // Coming in: the way up of cards 2 and 3, and it waits.
      sightBox(page, plan, view * 0.4, view);
      assert.equal(svg.classList.contains('door-intro'), true, where);
      assert.equal(topSpace(svg), 'outside', where);
      page.tick(2000);
      assert.equal(svg.classList.contains('door-turning'), false, where);
      assert.equal(page.window.LatchUI.playing(), 0, where);
      // The plan fills the window, less than 0.6 of it in sight: it holds
      // a moment, then turns to the plan of card 4.
      const last = lastStep(plan, view);
      assert.equal(last < 0.6, true, where);
      sightBox(page, plan, last * plan, view);
      assert.equal(page.window.LatchUI.playing(), 1, where);
      page.tick(300);
      assert.equal(turnOf(svg), 180, where);
      page.tick(900);
      assert.equal(svg.classList.contains('door-turning'), true, where);
      page.settle();
      assert.equal(atRest(svg), true, where);
      assert.deepEqual(copy(said(svg)), copy(name), where);
      assert.equal(page.text('door-m4-result'), result, where);
      assert.equal(page.active.id, focus, where);
      assert.equal(page.window.LatchUI.playing(), 0, where);
      // Once only.
      sightBox(page, plan, view, view);
      assert.equal(turning(svg), false, where);
      assert.deepEqual(copy(page.errors), [], where);
    }
  }
  // No root from the browser: the height of the window itself.
  const bare = boot({ lang: 'ja', hash: '#door', reduce: false, inject: watcher });
  bare.window.innerHeight = 219;
  sightBox(bare, 396, lastStep(396, 219) * 396, null);
  assert.equal(bare.window.LatchUI.playing(), 1);
  bare.settle();
  assert.equal(atRest(bare.need('door-hinge-plan')), true);
  // A tall window (a phone, upright) still waits for 0.6 of the plan.
  const tall = boot({ lang: 'ja', hash: '#door', reduce: false, inject: watcher });
  sightBox(tall, 344, 0.55 * 344, 844);
  tall.tick(2000);
  assert.equal(tall.need('door-hinge-plan').classList.contains('door-intro'), true);
  assert.equal(tall.window.LatchUI.playing(), 0);
  sightBox(tall, 344, 0.6 * 344, 844);
  assert.equal(tall.window.LatchUI.playing(), 1);
  tall.settle();
  assert.equal(atRest(tall.need('door-hinge-plan')), true);
  // Card 4 chooses the hinges on the left with its plan out of sight (above
  // the low window): the half turn is still to come, and ends on the left.
  const away = boot({ lang: 'ja', hash: '#door', reduce: false, inject: watcher });
  away.click('door-m4-left');
  const left = away.need('door-hinge-plan');
  sightBox(away, 296, 164 * 0.4, 164);
  assert.equal(left.classList.contains('door-intro'), true);
  sightBox(away, 296, lastStep(296, 164) * 296, 164);
  away.settle();
  assert.equal(atRest(left), true);
  assert.equal(left.querySelector('[data-part="hinge"]').getAttribute('data-hinge'), 'left');
  assert.equal(away.text('door-m4-result').includes('左勝手'), true);
  // With reduced motion, a low window does not turn it either.
  const still = boot({ lang: 'ja', hash: '#door', reduce: true, inject: watcher });
  sightBox(still, 396, lastStep(396, 219) * 396, 219);
  assert.equal(atRest(still.need('door-hinge-plan')), true);
  assert.equal(still.window.LatchUI.playing(), 0);
  assert.deepEqual(copy(bare.errors.concat(tall.errors, away.errors, still.errors)), []);
});

test('card 4 with ゆっくり: the hold and the half turn take three times as long, through the same pictures', () => {
  const quick = boot({ lang: 'ja', hash: '#door', reduce: false, inject: watcher });
  const slow = boot({ lang: 'ja', hash: '#door', reduce: false, inject: watcher });
  slow.click('slow');
  inSight(quick);
  inSight(slow);
  const a = quick.need('door-hinge-plan'), b = slow.need('door-hinge-plan');
  // 0.7 s hold, then 0.9 s; with ゆっくり 2.1 s, then 2.7 s.
  quick.tick(600);
  slow.tick(1800);
  assert.deepEqual([a.classList.contains('door-turning'), b.classList.contains('door-turning')], [false, false]);
  assert.deepEqual([turnOf(a), turnOf(b)], [180, 180]);
  // Halfway through the turn: the same picture at three times the time
  // (270 degrees: it turns clockwise, from 180 to 360).
  quick.tick(566);
  slow.tick(1666);
  assert.deepEqual([a.classList.contains('door-turning'), b.classList.contains('door-turning')], [true, true]);
  assert.ok(Math.abs(turnOf(a) - 270) < 0.5 && Math.abs(turnOf(b) - 270) < 0.5, turnOf(a) + ' ' + turnOf(b));
  quick.tick(500);
  assert.equal(atRest(a), true);
  slow.tick(500);
  assert.equal(b.classList.contains('door-turning'), true);
  slow.tick(1000);
  assert.equal(atRest(b), true);
  assert.deepEqual(copy(quick.errors.concat(slow.errors)), []);
});

// ---- Card 4: the button もう一度回す on the plan, the half turn again.

const REPLAY = 'door-m4-replay';
// The button, as plain values.
function replayFacts(page) {
  const b = page.need(REPLAY), stage = b.closest('.stage');
  return {
    text: b.textContent, name: b.getAttribute('aria-label'), type: b.getAttribute('type'), cls: b.getAttribute('class'),
    replay: b.hasAttribute('data-replay'), hidden: Boolean(b.hidden), card: b.closest('.card') ? b.closest('.card').id : null,
    // In the frame of the plan of card 4, after the figure (read after it).
    onPlan: Boolean(stage) && stage.querySelector('svg') === page.need('door-hinge-plan') && stage.children.indexOf(b) === stage.children.length - 1,
    // Not one of the controls of the card (the card keeps its two radio buttons).
    inControl: Boolean(b.closest('.radio-row, .controls, .btn-row, .names, .slider'))
  };
}
// What the press must leave as it is: the state, the results, the names
// read aloud, the live regions.
function cardFour(page) {
  const svg = page.need('door-hinge-plan');
  return {
    result: page.text('door-m4-result'), live: page.attr('door-m4-result-live', 'aria-live'), said: said(svg),
    hinges: ['door-m4-right', 'door-m4-left'].map(id => page.attr(id, 'aria-checked')),
    swings: ['door-m2-out', 'door-m2-in'].map(id => page.attr(id, 'aria-checked')),
    hinge: svg.querySelector('[data-part="hinge"]').getAttribute('data-hinge'),
    view: page.text('door-m5-result'),
    lives: page.need('panel-door').querySelectorAll('[aria-live], [role="status"]').length
  };
}
// The result of card 4 wholly under the screen (800px high), the tabs at
// the top, anything else in sight.
const resultBelow = node => {
  const box = (top, bottom) => ({ top, bottom, left: 0, right: 390, width: 390, height: bottom - top, x: 0, y: top });
  if (node.classList && node.classList.contains('tabs')) return box(0, 52);
  if (node.classList && node.classList.contains('result') && node.closest('#card-door-hinge')) return box(900, 990);
  return null;
};

test('card 4: the button もう一度回す lies on the plan of a door that opens outward (not one that opens inward); its name read aloud holds its words and says what turns, from where', () => {
  const words = { ja: ['もう一度回す', '2・3の図の向きから、図をもう一度回す'], en: ['Replay', 'Replay the turn from the way up of cards 2 and 3'] };
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#door', reduce: false });
    const f = replayFacts(page);
    assert.deepEqual([f.text, f.name], words[lang], lang);
    assert.equal(f.name.includes(f.text), true, lang);
    assert.deepEqual([f.type, f.cls, f.replay, f.card, f.onPlan, f.inControl, f.hidden], ['button', 'door-replay', true, 'card-door-hinge', true, false, false], lang);
    // A door that opens inward does not turn: no button. It stays hidden
    // when the page is built again in the other language, and comes back
    // with a door that opens outward.
    page.click('door-m2-in');
    page.settle();
    assert.equal(page.need(REPLAY).hidden, true, lang);
    page.click('language');
    assert.equal(page.need(REPLAY).hidden, true, lang);
    page.click('door-m2-out');
    page.settle();
    assert.equal(page.need(REPLAY).hidden, false, lang);
    assert.deepEqual(copy(page.errors), [], lang);
  }
  // Opened on an inward door (the scene of card 4), and in the first state
  // of an outward door (the scene of card 5).
  const inward = boot({ lang: 'ja', hash: '#handing-in-right', reduce: false });
  assert.equal(inward.need(REPLAY).hidden, true);
  const outward = boot({ lang: 'en', hash: '#door-view-start', reduce: false });
  assert.equal(outward.need(REPLAY).hidden, false);
  assert.deepEqual(copy(inward.errors.concat(outward.errors)), []);
});

test('card 4: a press on もう一度回す shows the half turn again: the way up of cards 2 and 3, 0.7 s still, half round clockwise in 0.9 s, the plan of card 4; nothing else changes, the focus stays on the button, the page does not scroll', () => {
  for (const lang of ['ja', 'en']) {
    for (const hinge of ['right', 'left']) {
      const where = lang + ' ' + hinge;
      const page = boot({ lang, hash: '#door', reduce: false, inject: watcher, height: 800, rect: resultBelow });
      if (hinge === 'left') page.click('door-m4-left');
      page.settle();
      const svg = page.need('door-hinge-plan');
      const before = cardFour(page), scrolled = page.scrolled.length;
      page.need(REPLAY).focus();
      page.click(REPLAY);
      // At once: the way up of cards 2 and 3 (the outside at the top, the
      // tag on one line; the person, the side and the hinges hidden by the
      // class), read aloud as the plan of card 4 all the same.
      assert.deepEqual([svg.classList.contains('door-intro'), svg.classList.contains('door-turning'), turnOf(svg), topSpace(svg)], [true, false, 180, 'outside'], where);
      assert.equal(svg.querySelector('[data-part="orient"]').getAttribute('data-turned'), 'false', where);
      assert.deepEqual(copy(said(svg)), copy(before.said), where);
      assert.equal(page.window.LatchUI.playing(), 1, where);
      // Still for 0.7 s.
      page.tick(600);
      assert.deepEqual([turnOf(svg), svg.classList.contains('door-turning')], [180, false], where);
      // Then half round clockwise: 270 degrees halfway through the turn (1.15 s).
      page.tick(566);
      assert.equal(svg.classList.contains('door-turning'), true, where);
      assert.ok(Math.abs(turnOf(svg) - 270) < 0.5, where + ' ' + turnOf(svg));
      assert.deepEqual(copy(said(svg)), copy(before.said), where);
      // Still turning just before 1.6 s, ended at 1.7 s: the plan of card 4.
      page.tick(400);
      assert.equal(svg.classList.contains('door-turning'), true, where);
      page.tick(134);
      assert.equal(atRest(svg), true, where);
      assert.equal(page.window.LatchUI.playing(), 0, where);
      // Nothing else changed: the state, the results, the names read aloud,
      // the live regions (nothing is announced). The focus stayed on the
      // button, and nothing was scrolled into sight.
      assert.deepEqual(copy(cardFour(page)), copy(before), where);
      assert.equal(page.active.id, REPLAY, where);
      page.settle();
      assert.equal(page.scrolled.length, scrolled, where);
      assert.deepEqual(copy(page.errors), [], where);
    }
  }
});

test('card 4: もう一度回す can be pressed again and again; pressed while the plan is still or turning, it starts again from the way up of cards 2 and 3', () => {
  const page = boot({ lang: 'ja', hash: '#door', reduce: false });
  const svg = page.need('door-hinge-plan');
  for (const at of [300, 1000]) {
    page.click(REPLAY);
    page.tick(at);
    assert.equal(svg.classList.contains('door-turning'), at > 700, String(at));
    page.click(REPLAY);
    // Back to the start: the way up of cards 2 and 3, one movement (not two).
    assert.deepEqual([svg.classList.contains('door-intro'), svg.classList.contains('door-turning'), turnOf(svg), topSpace(svg)], [true, false, 180, 'outside'], String(at));
    assert.equal(page.window.LatchUI.playing(), 1, String(at));
    // The whole time again: still 0.6 s after the second press, turning at 1.15 s.
    page.tick(600);
    assert.deepEqual([turnOf(svg), svg.classList.contains('door-turning')], [180, false], String(at));
    page.tick(566);
    assert.equal(svg.classList.contains('door-turning'), true, String(at));
    assert.ok(Math.abs(turnOf(svg) - 270) < 0.5, String(at));
    page.settle();
    assert.equal(atRest(svg), true, String(at));
    assert.equal(page.window.LatchUI.playing(), 0, String(at));
  }
  // Once it has ended, each press turns it again.
  for (let i = 0; i < 3; i += 1) {
    page.click(REPLAY);
    assert.equal(svg.classList.contains('door-intro'), true, String(i));
    page.settle();
    assert.equal(atRest(svg), true, String(i));
  }
  assert.deepEqual(copy(page.errors), []);
});

test('card 4: もう一度回す before or during the first half turn gives the first one up: never two half turns at once, and none by itself afterwards', () => {
  // Before: the plan half in sight, waiting the way up of cards 2 and 3.
  const waiting = boot({ lang: 'ja', hash: '#door', reduce: false, inject: watcher });
  const plan = waiting.need('door-hinge-plan');
  sightAt(waiting, 0.3);
  assert.deepEqual([plan.classList.contains('door-intro'), waiting.window.LatchUI.playing()], [true, 0]);
  waiting.click(REPLAY);
  assert.equal(waiting.window.LatchUI.playing(), 1);
  // Far enough in sight for the first half turn: it does not start.
  inSight(waiting);
  assert.equal(waiting.window.LatchUI.playing(), 1);
  waiting.tick(600);
  assert.deepEqual([turnOf(plan), plan.classList.contains('door-turning')], [180, false]);
  waiting.settle();
  assert.equal(atRest(plan), true);
  sightAt(waiting, 0);
  inSight(waiting);
  assert.deepEqual([turning(plan), waiting.window.LatchUI.playing()], [false, 0]);
  // While the first one holds or turns: the button starts its own from the start.
  for (const at of [300, 1000]) {
    const page = boot({ lang: 'en', hash: '#door', reduce: false, inject: watcher });
    const svg = page.need('door-hinge-plan');
    inSight(page);
    page.tick(at);
    page.click(REPLAY);
    assert.deepEqual([svg.classList.contains('door-intro'), svg.classList.contains('door-turning'), turnOf(svg), page.window.LatchUI.playing()], [true, false, 180, 1], String(at));
    page.tick(600);
    assert.deepEqual([turnOf(svg), svg.classList.contains('door-turning')], [180, false], String(at));
    page.settle();
    assert.equal(atRest(svg), true, String(at));
    // Out of sight and in again: no half turn by itself any more.
    sightAt(page, 0);
    inSight(page);
    assert.deepEqual([turning(svg), page.window.LatchUI.playing()], [false, 0], String(at));
    assert.deepEqual(copy(page.errors), [], String(at));
  }
  assert.deepEqual(copy(waiting.errors), []);
});

test('card 4: anything else pressed or changed while もう一度回す turns ends it at once with the plan of card 4; a new height alone does not', () => {
  const numLink = page => page.document._fire(page.need('card-door-hinge').querySelector('a.num-link'), 'click', { button: 0, clientX: 0, clientY: 0 });
  const ends = {
    hinge: page => { page.click('door-m4-left'); },
    'another card': page => { page.click('door-m1-door'); },
    'round number': numLink,
    fold: page => { page.click('door-four-summary'); },
    scene: page => { page.hash('#door-front'); },
    tab: page => { page.click('tab-latch'); },
    language: page => { page.click('language'); },
    theme: page => { page.click('theme'); },
    slow: page => { page.click('slow'); },
    help: page => { page.click('help-open'); },
    beforeprint: page => { page.winEvent('beforeprint'); },
    print: page => { page.window.matchMedia('print').listeners.forEach(fn => fn({ matches: true })); },
    width: page => { page.window.innerWidth = 600; page.winEvent('resize'); },
    reduce: page => { page.env.reduce = true; page.window.matchMedia('(prefers-reduced-motion: reduce)').listeners.forEach(fn => fn({ matches: true })); }
  };
  for (const [what, end] of Object.entries(ends)) {
    for (const at of [300, 1000]) {
      const page = boot({ lang: 'ja', hash: '#door', reduce: false, inject: watcher });
      page.click(REPLAY);
      page.tick(at);
      end(page);
      const svg = page.need('door-hinge-plan');
      assert.equal(atRest(svg), true, what + ' at ' + at);
      assert.equal(page.window.LatchUI.playing(), 0, what + ' at ' + at);
      // The button still turns it again (not with reduced motion, where it
      // is not shown; not from another tab or under the help).
      if (!['reduce', 'tab', 'help'].includes(what)) {
        page.click(REPLAY);
        assert.equal(page.need('door-hinge-plan').classList.contains('door-intro'), true, what);
        page.settle();
        assert.equal(atRest(page.need('door-hinge-plan')), true, what);
      }
      assert.deepEqual(copy(page.errors), [], what);
    }
  }
  // Card 2 chooses inward: the half turn ends, the plan of an inward door
  // (the outside at the top, never turned) and no button.
  const swing = boot({ lang: 'ja', hash: '#door', reduce: false });
  swing.click(REPLAY);
  swing.tick(1000);
  swing.click('door-m2-in');
  const inward = swing.need('door-hinge-plan');
  assert.deepEqual([turning(inward), turnOf(inward), topSpace(inward), swing.need(REPLAY).hidden], [false, 0, 'outside', true]);
  swing.settle();
  assert.equal(swing.window.LatchUI.playing(), 0);
  // A new height alone (a phone hides its address bar as the page scrolls)
  // does not end it.
  const tall = boot({ lang: 'ja', hash: '#door', reduce: false });
  tall.click(REPLAY);
  tall.tick(1000);
  tall.window.innerHeight = 700;
  tall.winEvent('resize');
  assert.equal(tall.need('door-hinge-plan').classList.contains('door-turning'), true);
  tall.settle();
  assert.equal(atRest(tall.need('door-hinge-plan')), true);
  assert.deepEqual(copy(swing.errors.concat(tall.errors)), []);
});

test('card 4: the CSS lays もう一度回す on the plan under its band, and shows it neither with reduced motion nor in print; with forced colors it takes the system colors', () => {
  const css = read('css/door.css');
  // (The CSS is compared by true or false: a failure does not print the file.)
  const has = re => re.test(css);
  // In the frame of the plan, under the band (54 of the 354 units of the
  // figure's height, 7 more below it) and centered at x = 225 of the 360.
  assert.equal(has(/#panel-door #card-door-hinge>\.door-plan-stage\{position:relative;container:door-hinge-plan \/ inline-size\}/), true, 'the frame');
  assert.equal(has(/#panel-door \.door-replay\{position:absolute;top:calc\(100% \* 61 \/ 354\);left:calc\(100% \* 225 \/ 360\);transform:translateX\(-50%\);[^}]*\}/), true, 'the place');
  const page = boot({ lang: 'ja', hash: '#door', reduce: false });
  assert.equal(page.attr('door-hinge-plan', 'viewBox'), '0 -54 360 354');
  // Hidden for an inward door, not shown with reduced motion, not printed.
  assert.equal(has(/#panel-door \.door-replay\[hidden\]\{display:none\}/), true, 'hidden');
  assert.equal(has(/@media\(prefers-reduced-motion:reduce\)\{#panel-door \.door-replay\{display:none\}\}/), true, 'reduced motion');
  // The rules in the last block of a media query (the blocks of several lines).
  const block = start => { const i = css.lastIndexOf(start); return i < 0 ? '' : css.slice(i, css.indexOf('\n}', i)); };
  assert.equal(/#panel-door \.door-replay\{display:none!important\}/.test(block('@media print{\n')), true, 'print');
  // The figure keeps its colors with forced colors; the button does not.
  assert.equal(/#panel-door \.door-replay\{forced-color-adjust:auto\}/.test(block('@media(forced-colors:active){\n')), true, 'forced colors');
  // With reduced motion a press would move nothing (the button is not shown there).
  const still = boot({ lang: 'ja', hash: '#door', reduce: true });
  still.click(REPLAY);
  assert.deepEqual([atRest(still.need('door-hinge-plan')), still.window.LatchUI.playing()], [true, 0]);
  assert.deepEqual(copy(page.errors.concat(still.errors)), []);
});

// Larger text (a reader's own font size): the button grows with the text
// (rem), the plan and its names only with the width of the figure, so on a
// narrow figure the button would cover the caption and the name of the
// space at the top (室内, which tells the way up). The frame of the plan of
// card 4 is a container: narrower than 14.5rem (Japanese) or 16.2rem
// (English, whose caption and name are longer), the button stands under
// the plan in the middle of the frame. Only its place and margins change,
// so hidden, reduced motion and print still keep it out. At the default
// size (16px) the frame is 16.25rem or wider (260px at a 300px screen),
// so the button stays on the plan there. (Measured in three browsers at
// 16 to 32px; scripts/capture-panels.py checks it: replay_large.)
test('card 4: with larger text, もう一度回す leaves a plan too narrow for it and stands under it, in the middle of the frame; at the default size it stays on the plan', () => {
  const css = read('css/door.css');
  const block = start => { const i = css.indexOf(start); return i < 0 ? '' : css.slice(i, css.indexOf('\n}', i)); };
  const ja = block('@container door-hinge-plan (max-width:14.5rem){'), en = block('@container door-hinge-plan (max-width:16.2rem){');
  assert.equal(/#panel-door #card-door-hinge>\.door-plan-stage\{position:relative;container:door-hinge-plan \/ inline-size\}/.test(css), true, 'the container');
  assert.equal(/#panel-door \.door-replay\{position:relative;top:auto;left:50%;margin:\.4rem 0 \.5rem;vertical-align:top\}/.test(ja), true, 'Japanese');
  assert.equal(/#panel-door \.door-replay:lang\(en\)\{position:relative;top:auto;left:50%;margin:\.4rem 0 \.5rem;vertical-align:top\}/.test(en), true, 'English');
  // After the rule that lays it on the plan (the same weight wins by order);
  // display is never set there (hidden, reduced motion and print keep it out).
  assert.equal(css.indexOf('@container door-hinge-plan') > css.indexOf('#panel-door .door-replay{position:absolute'), true, 'order');
  assert.equal(/display/.test(ja + en), false, 'display');
  // Under 16.25rem, the frame at the default size on a 300px screen
  // (300 - 2 x 6 of the page - 2 x 12 of the card - 2 x 1 of the card's
  // border - 2 x 1 of the frame's border = 260px).
  const limits = [...css.matchAll(/@container door-hinge-plan \(max-width:([\d.]+)rem\)/g)].map(m => Number(m[1]));
  assert.deepEqual(limits, [14.5, 16.2]);
  assert.equal(limits.every(v => v < 260 / 16), true);
  // The button lies in the frame, after the drawing (it flows under it there).
  const page = boot({ lang: 'ja', hash: '#door', reduce: false });
  const stage = page.need('door-hinge-plan').parentNode;
  assert.deepEqual(stage.children.map(n => n.localName + (n.id ? '#' + n.id : '')), ['svg#door-hinge-plan', 'button#' + REPLAY]);
  assert.deepEqual(copy(page.errors), []);
});

test('card 4 without IntersectionObserver (an older browser): もう一度回す still shows the half turn', () => {
  const page = boot({ lang: 'en', hash: '#door', reduce: false });
  assert.equal(typeof page.window.IntersectionObserver, 'undefined');
  const svg = page.need('door-hinge-plan');
  assert.equal(atRest(svg), true);
  page.click(REPLAY);
  assert.deepEqual([svg.classList.contains('door-intro'), turnOf(svg), page.window.LatchUI.playing()], [true, 180, 1]);
  page.tick(1166);
  assert.equal(svg.classList.contains('door-turning'), true);
  assert.ok(Math.abs(turnOf(svg) - 270) < 0.5, String(turnOf(svg)));
  page.settle();
  assert.equal(atRest(svg), true);
  assert.deepEqual(copy(page.errors), []);
});

test('card 4 with ゆっくり: the half turn of もう一度回す takes three times as long, through the same pictures', () => {
  const quick = boot({ lang: 'ja', hash: '#door', reduce: false });
  const slow = boot({ lang: 'ja', hash: '#door', reduce: false });
  slow.click('slow');
  quick.click(REPLAY);
  slow.click(REPLAY);
  const a = quick.need('door-hinge-plan'), b = slow.need('door-hinge-plan');
  // 0.7 s still, then 0.9 s; with ゆっくり 2.1 s, then 2.7 s.
  quick.tick(600);
  slow.tick(1800);
  assert.deepEqual([turnOf(a), turnOf(b), a.classList.contains('door-turning'), b.classList.contains('door-turning')], [180, 180, false, false]);
  quick.tick(566);
  slow.tick(1666);
  assert.deepEqual([a.classList.contains('door-turning'), b.classList.contains('door-turning')], [true, true]);
  assert.ok(Math.abs(turnOf(a) - 270) < 0.5 && Math.abs(turnOf(b) - 270) < 0.5, turnOf(a) + ' ' + turnOf(b));
  quick.tick(500);
  assert.equal(atRest(a), true);
  slow.tick(500);
  assert.equal(b.classList.contains('door-turning'), true);
  slow.tick(1000);
  assert.equal(atRest(b), true);
  assert.deepEqual(copy(quick.errors.concat(slow.errors)), []);
});
