'use strict';
// 「ラッチボルト」 cards 3 to 6, frame by frame, on the figures as the page
// draws them (by their coordinates): the latch bolt never runs into the
// strike lip, the strike plate or the door frame, and where the strike is
// said to push it, it rests on the strike (it does not hang clear of it).
// All of the latch bolt past the faceplate is the bevel, so the end of the
// lip lands on the slope itself; the closing stops for a moment there.
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot, copy } = require('./harness.cjs');

// Units of the figure (360 wide). The page writes two decimals.
const TOL = 0.05;
const num = (el, a) => Number(el.getAttribute(a));
const pointsOf = d => { const v = (String(d).match(/-?\d+(?:\.\d+)?/g) || []).map(Number), out = []; for (let i = 0; i + 1 < v.length; i += 2) out.push([v[i], v[i + 1]]); return out; };
const rectOf = r => { const x = num(r, 'x'), y = num(r, 'y'), w = num(r, 'width'), h = num(r, 'height'); return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; };
// Two convex shapes: how deep they overlap (0 or less: they do not), and
// how far apart they are.
function axes(P) {
  const out = [];
  P.forEach((a, i) => { const b = P[(i + 1) % P.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l > 1e-9) out.push([-dy / l, dx / l]); });
  return out;
}
function overlap(A, B) {
  let least = Infinity;
  for (const ax of axes(A).concat(axes(B))) {
    const a = A.map(p => p[0] * ax[0] + p[1] * ax[1]), b = B.map(p => p[0] * ax[0] + p[1] * ax[1]);
    least = Math.min(least, Math.min(Math.max(...a), Math.max(...b)) - Math.max(Math.min(...a), Math.min(...b)));
  }
  return least;
}
function toSegment(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}
function apart(A, B) {
  let least = Infinity;
  for (const [P, Q] of [[A, B], [B, A]]) for (const p of P) Q.forEach((a, i) => { least = Math.min(least, toSegment(p, a, Q[(i + 1) % Q.length])); });
  return least;
}
const inside = (p, R, grow) => p[0] > R[0][0] - grow && p[0] < R[2][0] + grow && p[1] > R[0][1] - grow && p[1] < R[2][1] + grow;

// The rows of a section as drawn now: the outline of the latch bolt, the
// lip, the two pieces of the strike plate, the frame and its two hollows
// (the opening through the plate and the strike box).
function rowsOf(page, id) {
  return page.need(id).querySelectorAll('[data-part="row"]').map(row => {
    const latch = row.querySelector('[data-part="latch"]');
    const bolt = pointsOf(latch.querySelector('path').getAttribute('d'));
    const lip = pointsOf(row.querySelector('[data-part="lip"]').getAttribute('d'));
    const plates = row.querySelector('[data-part="strike"]').querySelectorAll('rect').map(rectOf);
    const frame = rectOf(row.querySelector('[data-part="frame"]'));
    const hollows = row.querySelector('[data-part="strike-box"]').querySelectorAll('rect').map(rectOf);
    const face = row.querySelector('[data-part="bevel-face"]'), flat = row.querySelector('[data-part="flat"]');
    const edge = row.querySelector('[data-part="edge"]').querySelector('line');
    const ring = row.querySelector('[data-part="hit"]');
    assert.equal(bolt.length, 4);
    assert.equal(lip.length, 4);
    assert.equal(plates.length, 2);
    assert.equal(hollows.length, 2);
    const solid = [lip].concat(plates);
    // Points of the outline of the bolt that lie in the hatching of the
    // frame (not in the opening, not in the strike box).
    let inFrame = 0;
    bolt.forEach((a, i) => {
      const b = bolt[(i + 1) % bolt.length];
      for (let k = 0; k <= 40; k += 1) {
        const p = [a[0] + (b[0] - a[0]) * k / 40, a[1] + (b[1] - a[1]) * k / 40];
        if (inside(p, frame, -TOL * 4) && !hollows.some(H => inside(p, H, TOL * 4))) inFrame += 1;
      }
    });
    return {
      bolt, lip, plates,
      deep: Math.max(...solid.map(P => overlap(bolt, P))),
      clear: Math.min(...solid.map(P => apart(bolt, P))),
      inFrame,
      tipX: Math.max(...bolt.map(p => p[0])),
      edgeX: num(edge, 'x1'),
      bevel: [[num(face, 'x1'), num(face, 'y1')], [num(face, 'x2'), num(face, 'y2')]],
      flat: [[num(flat, 'x1'), num(flat, 'y1')], [num(flat, 'x2'), num(flat, 'y2')]],
      ring: ring ? [num(ring, 'cx'), num(ring, 'cy'), num(ring, 'r')] : null
    };
  });
}
// The page with its own LatchSection, which also notes the rows it is asked
// to draw (the gap and how far the latch bolt is out).
function open(options) {
  const asked = {};
  const page = boot(Object.assign({ lang: 'ja', reduce: false, hash: '#latch', inject: win => {
    const real = win.LatchSection;
    win.LatchSection = Object.freeze(Object.assign({}, real, {
      draw(svg, opts) {
        asked[svg.getAttribute('id')] = JSON.parse(JSON.stringify(opts.rows.map(r => ({ gap: r.gap, latch: r.latch, mount: r.mount, swing: r.swing }))));
        return real.draw(svg, opts);
      }
    }));
  } }, options));
  return { page, asked };
}
// Play a movement in frames of 16 ms and return every frame: what was asked
// and what was drawn.
function frames(page, asked, button, figure, ms) {
  const out = [];
  page.click(button);
  for (let t = 0; t <= ms; t += 16) {
    page.tick(16);
    out.push({ t, asked: copy(asked[figure]), rows: rowsOf(page, figure) });
  }
  page.settle();
  out.push({ t: ms + 16, asked: copy(asked[figure]), rows: rowsOf(page, figure) });
  return out;
}
// Never into the strike, in any frame.
function neverInto(list, name) {
  for (const f of list) f.rows.forEach((r, i) => {
    assert.ok(r.deep <= TOL, name + ' ' + f.t + ' ms, row ' + i + ': the latch bolt is ' + r.deep.toFixed(2) + ' into the strike');
    assert.equal(r.inFrame, 0, name + ' ' + f.t + ' ms, row ' + i + ': the latch bolt is in the door frame');
  });
}
// A door that closes with the latch bolt fitted the right way: clear of the
// strike until the bevel meets the end of the lip, then on the strike all
// the way (pushed in, never clear of it), and at the end in the opening
// with its flat side on the edge of the opening.
function closesOnTheStrike(list, row, L, name) {
  let pushed = 0;
  for (const f of list) {
    const a = f.asked[row], r = f.rows[row];
    if (a.gap > L.GAP.touch + 1e-6) {
      assert.equal(a.latch, 1, name + ' ' + f.t);
      assert.ok(r.clear > TOL, name + ' ' + f.t + ' ms: before the bevel meets the lip, the latch bolt is clear of it');
    } else if (a.gap > 0) {
      if (a.gap < L.GAP.touch - 1e-6) assert.ok(a.latch < 1, name + ' ' + f.t + ' ms: past the first touch the latch bolt is pushed in');
      assert.ok(r.clear <= TOL, name + ' ' + f.t + ' ms: the latch bolt is ' + r.clear.toFixed(2) + ' clear of the strike that pushes it');
      pushed += 1;
    } else {
      // In the opening (springing out, then out): the flat side lies on
      // the edge of the opening, which keeps the door shut.
      assert.ok(r.clear <= TOL, name + ' ' + f.t + ' ms: shut, the flat side lies on the edge of the opening');
    }
  }
  assert.ok(pushed >= 10, name + ': ' + pushed + ' frames with the latch bolt on the strike');
  const end = list.at(-1);
  assert.deepEqual([end.asked[row].gap, end.asked[row].latch], [0, 1], name);
}

test('card 3: frame by frame, the closing latch bolt never runs into the strike, and from the first touch it rests on the strike until it springs into the opening', () => {
  const { page, asked } = open();
  const L = page.window.LatchLatchTab;
  const list = frames(page, asked, 'latch-close-go', 'latch-close-section', 2000);
  assert.ok(list.length > 100, String(list.length));
  neverInto(list, 'card 3');
  closesOnTheStrike(list, 0, L, 'card 3');
  // The door only moves toward shut.
  for (let i = 1; i < list.length; i += 1) assert.ok(list[i].asked[0].gap <= list[i - 1].asked[0].gap + 1e-9, String(list[i].t));
  assert.deepEqual(copy(page.errors), []);
});

test('card 3: where the closing stops for a moment, the end of the lip is on the bevel itself (not past its tip), and the latch bolt is seen pushed in', () => {
  for (const lang of ['ja', 'en']) {
    const { page, asked } = open({ lang, reduce: true, hash: '#latch-closing' });
    const L = page.window.LatchLatchTab, M = page.window.LatchCore.MODEL;
    const a = asked['latch-close-section'][0], r = rowsOf(page, 'latch-close-section')[0];
    assert.ok(Math.abs(a.gap - L.GAP.pause) < 1e-9 && a.gap < L.GAP.touch, lang);
    // The end of the lip on the side of the door (its second corner) lies
    // on the line of the bevel, between its start and its tip.
    const end = r.lip[1];
    assert.ok(toSegment(end, r.bevel[0], r.bevel[1]) <= TOL, lang + ': the end of the lip is ' + toSegment(end, r.bevel[0], r.bevel[1]).toFixed(2) + ' off the bevel');
    const along = Math.hypot(end[0] - r.bevel[0][0], end[1] - r.bevel[0][1]) / Math.hypot(r.bevel[1][0] - r.bevel[0][0], r.bevel[1][1] - r.bevel[0][1]);
    assert.ok(along > 0.5 && along < 0.98, lang + ': ' + along.toFixed(3) + ' of the way along the bevel');
    assert.ok(r.deep <= TOL && r.clear <= TOL && r.inFrame === 0, lang);
    // Pushed in far enough to see: 6 units or more of a figure 360 wide,
    // with the outline of where it rests in fine dots.
    const scale = (r.plates[0][1][0] - r.plates[0][0][0]) / M.strikePlate;
    assert.ok((1 - a.latch) * M.latchOut * scale >= 6, lang + ': pushed in ' + ((1 - a.latch) * M.latchOut * scale).toFixed(1));
    assert.equal(page.need('latch-close-section').querySelectorAll('[data-part="latch-before"]').length, 1, lang);
    assert.deepEqual(copy(page.errors), []);
  }
});

test('card 4: the door moves only once the latch bolt is all the way in the door; the latch bolt never runs into the strike; 扉を閉める closes it on the strike as card 3 does', () => {
  const { page, asked } = open();
  const L = page.window.LatchLatchTab;
  const opening = frames(page, asked, 'latch-handle-go', 'latch-handle-section', 1700);
  neverInto(opening, 'card 4, opening');
  let moving = 0;
  for (const f of opening) {
    const a = f.asked[0], r = f.rows[0];
    if (a.gap > 0 && a.gap < L.GAP.open - 1e-9) {
      // Pulled in all the way: the tip is level with the face of the faceplate.
      assert.equal(a.latch, 0, 'card 4 ' + f.t);
      assert.ok(Math.abs(r.tipX - r.edgeX) <= TOL, 'card 4 ' + f.t + ' ms: the tip is ' + (r.tipX - r.edgeX).toFixed(2) + ' past the edge of the door');
      moving += 1;
    }
    // While the door is shut, the flat side stays level with the edge of
    // the opening (the latch bolt slides along it).
    if (a.gap === 0 && a.latch > 0.42) assert.ok(r.clear <= TOL, 'card 4 ' + f.t);
  }
  assert.ok(moving >= 10, String(moving));
  assert.deepEqual([opening.at(-1).asked[0].gap, opening.at(-1).asked[0].latch], [L.GAP.open, 1]);
  const closing = frames(page, asked, 'latch-handle-go', 'latch-handle-section', 2000);
  neverInto(closing, 'card 4, closing');
  closesOnTheStrike(closing, 0, L, 'card 4, closing');
  assert.deepEqual(copy(page.errors), []);
});

test('card 5: both doors (opening inward and outward) close on the strike frame by frame, mirror images of each other', () => {
  const { page, asked } = open();
  const L = page.window.LatchLatchTab;
  const list = frames(page, asked, 'latch-swing-go', 'latch-swing-section', 1400);
  assert.deepEqual(list[0].asked.map(a => a.swing), ['in', 'out']);
  neverInto(list, 'card 5');
  closesOnTheStrike(list, 0, L, 'card 5, inward');
  closesOnTheStrike(list, 1, L, 'card 5, outward');
  // The bevel leads on both: its start (at the edge of the door) is on the
  // side the door closes toward, which is up (the outside) on the door that
  // opens inward and down (the room) on the one that opens outward.
  const first = list[0].rows;
  assert.ok(first[0].bevel[0][1] < first[0].bevel[1][1] && first[1].bevel[0][1] > first[1].bevel[1][1]);
  for (const f of list) assert.ok(Math.abs(f.rows[0].clear - f.rows[1].clear) <= TOL && Math.abs(f.rows[0].tipX - f.rows[1].tipX) <= TOL, 'card 5 ' + f.t);
  assert.deepEqual(copy(page.errors), []);
});

test('card 6: the door fitted backward stops with its flat side on the end of the lip, inside the ring, and never runs into the strike; the other door closes on the strike', () => {
  const { page, asked } = open();
  const L = page.window.LatchLatchTab;
  const list = frames(page, asked, 'latch-reversed-go', 'latch-reversed-section', 1400);
  assert.deepEqual(list[0].asked.map(a => a.mount), ['correct', 'reversed']);
  neverInto(list, 'card 6');
  closesOnTheStrike(list, 0, L, 'card 6, fitted correctly');
  for (const f of list) {
    const a = f.asked[1], r = f.rows[1];
    assert.equal(a.latch, 1, 'card 6 ' + f.t);
    assert.ok(a.gap >= L.GAP.reversed - 1e-9, 'card 6 ' + f.t);
    // Clear of the lip while it still moves, on it once it has stopped
    // (the ring shows from then on).
    if (a.gap > L.GAP.reversed + 1e-6) { assert.ok(r.clear > TOL, 'card 6 ' + f.t); assert.equal(r.ring, null, 'card 6 ' + f.t); }
    else { assert.ok(r.clear <= TOL, 'card 6 ' + f.t + ' ms: ' + r.clear.toFixed(2) + ' clear of the lip'); assert.notEqual(r.ring, null, 'card 6 ' + f.t); }
  }
  const end = list.at(-1).rows[1];
  // What touches is the flat side (the bevel is on the other side), on the
  // end of the lip, and the ring is drawn round that place.
  const lipEnd = end.lip[1];
  assert.ok(toSegment(lipEnd, end.flat[0], end.flat[1]) <= TOL, String(toSegment(lipEnd, end.flat[0], end.flat[1])));
  assert.ok(toSegment(lipEnd, end.bevel[0], end.bevel[1]) > 1, 'the bevel is clear of the lip');
  assert.ok(Math.hypot(end.ring[0] - lipEnd[0], end.ring[1] - lipEnd[1]) <= 1 && end.ring[2] >= 14, JSON.stringify(end.ring));
  // The door fitted backward is still open by most of its thickness.
  assert.ok(list.at(-1).asked[1].gap > 0.8);
  assert.deepEqual(copy(page.errors), []);
});

test('ゆっくり: the frames of a slow closing are the same pictures at three times the time, and none runs into the strike', () => {
  const { page, asked } = open();
  const L = page.window.LatchLatchTab;
  page.click('slow');
  const list = [];
  page.click('latch-close-go');
  for (let t = 0; t <= 6000; t += 48) { page.tick(48); list.push({ t, asked: copy(asked['latch-close-section']), rows: rowsOf(page, 'latch-close-section') }); }
  page.settle();
  list.push({ t: 6048, asked: copy(asked['latch-close-section']), rows: rowsOf(page, 'latch-close-section') });
  neverInto(list, 'slow');
  closesOnTheStrike(list, 0, L, 'slow');
  // Stopped at the same place, three times as long (0.6 s becomes 1.8 s).
  const paused = list.filter(f => Math.abs(f.asked[0].gap - L.GAP.pause) < 1e-9);
  assert.ok(paused.length >= 36 && paused.length <= 40, String(paused.length));
  assert.deepEqual(copy(page.errors), []);
});
