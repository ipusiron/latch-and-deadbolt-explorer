'use strict';
// The shape of the latch bolt in the sections (section.js, with the sizes
// of core.js): the bevel starts at the face of the faceplate, so the part
// of the bolt that stands out past the faceplate is the triangle of the
// bevel alone. The side of the bevel has no flat part there; the sharp
// corner of the tip is on the flat side. A guard pin that nothing holds in
// reaches as far as the tip. Checked on the figures as they are drawn, by
// their coordinates.
const test = require('node:test');
const assert = require('node:assert/strict');
const { load, svgIn, boot, copy } = require('./harness.cjs');

const win = load(['core.js', 'draw.js', 'section.js']);
const C = win.LatchCore, S = win.LatchSection, G = S.GEOMETRY, M = C.MODEL;
let count = 0;
const fresh = () => svgIn(win, 'latch-shape-' + (++count));
const num = (node, name) => Number(node.getAttribute(name));
const row = over => Object.assign({ cut: 'latch', swing: 'in', mount: 'correct', gap: 0, latch: 1, deadbolt: 0, pin: 'none', strike: 'fit', marks: {} }, over);
const pointsOf = d => [...String(d).matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(m => [Number(m[1]), Number(m[2])]);
// The outline of the latch bolt of a row: the first path of its group.
const outlineOf = node => pointsOf(node.querySelector('[data-part="latch"] > path').getAttribute('d'));
const lineOf = node => [[num(node, 'x1'), num(node, 'y1')], [num(node, 'x2'), num(node, 'y2')]];
function drawn(over, opts) {
  const o = Object.assign({ lang: 'ja', view: 'edge', frame: true, names: 'none', travel: 0, rows: [row(over)] }, opts || {});
  const svg = fresh();
  S.draw(svg, o);
  return { svg, R: S.layout(o).rows[0] };
}

test('the sizes: the bevel is as long as the latch bolt stands out, and a free guard pin reaches as far', () => {
  assert.equal(M.bevel, M.latchOut);
  assert.equal(M.pin.free, M.latchOut);
  // The tip still reaches past the gap and the strike plate into the strike box.
  assert.ok(M.latchOut > M.gap + M.strikePlate && M.latchOut < M.gap + M.strikeBox);
  // The flat side lies along the edge of the opening that fits.
  assert.equal(G.opening.fit[1], G.bolt.y1);
});

test('out: past the faceplate the bolt is one triangle; the bevel starts at the face of the faceplate, the sharp corner is on the flat side', () => {
  for (const swing of ['in', 'out']) {
    for (const mount of ['correct', 'reversed']) {
      const at = swing + ' ' + mount, { svg, R } = drawn({ swing, mount, gap: mount === 'reversed' ? 1 : 0 }, { travel: 1 });
      const Y = y => R.Yg(y), face = R.X(0);
      const pts = outlineOf(svg);
      assert.equal(pts.length, 4, at);
      // One corner past the faceplate: the tip. The other three are in the door or on its edge.
      const past = pts.filter(p => p[0] > face + 0.02);
      assert.equal(past.length, 1, at + ' ' + JSON.stringify(pts));
      const tip = past[0];
      assert.ok(Math.abs(tip[0] - R.X(M.latchOut)) < 0.02, at);
      // The bevel: from the face of the faceplate (x 0) on one side of the bolt to the tip on the other.
      const bevel = lineOf(svg.querySelector('[data-part="bevel-face"]')).sort((a, b) => a[0] - b[0]);
      assert.ok(Math.abs(bevel[0][0] - face) < 0.02 && Math.abs(bevel[1][0] - tip[0]) < 0.02 && Math.abs(bevel[1][1] - tip[1]) < 0.02, at);
      assert.ok(Math.abs(Math.abs(bevel[0][1] - bevel[1][1]) - M.latchThick * R.s) < 0.02, at + ': across the whole thickness');
      // The sharp corner of the tip is on the flat side: the flat side ends at the tip.
      const flat = lineOf(svg.querySelector('[data-part="flat"]')).sort((a, b) => a[0] - b[0]);
      assert.ok(Math.abs(flat[1][0] - tip[0]) < 0.02 && Math.abs(flat[1][1] - tip[1]) < 0.02 && Math.abs(flat[0][1] - tip[1]) < 0.02, at);
      // Which side: the bevel on the side the door closes toward when fitted
      // correctly (y 0 in the units of the row), the flat side on the other.
      const side = C.arrangement(swing, mount);
      assert.equal(svg.querySelector('[data-part="bevel"]').getAttribute('data-side'), side.bevel, at);
      assert.equal(svg.querySelector('[data-part="flat"]').getAttribute('data-side'), side.flat, at);
      const flatY = mount === 'correct' ? G.bolt.y1 : G.bolt.y0;
      assert.ok(Math.abs(tip[1] - Y(flatY)) < 0.02, at);
      assert.ok(Math.abs(bevel[0][1] - Y(mount === 'correct' ? G.bolt.y0 : G.bolt.y1)) < 0.02, at);
      // The dots of the bevel cover that triangle.
      const dots = pointsOf(svg.querySelector('[data-part="bevel"]').getAttribute('d'));
      assert.equal(dots.length, 3, at);
      assert.equal(dots.filter(p => Math.abs(p[0] - face) < 0.02).length, 2, at);
      assert.ok(dots.some(p => Math.abs(p[0] - tip[0]) < 0.02 && Math.abs(p[1] - tip[1]) < 0.02), at);
    }
  }
});

test('on the way in the shape stays the same; all the way in, the tip is at the face of the faceplate', () => {
  for (const latch of [1, 0.7, 0.3, 0]) {
    const { svg, R } = drawn({ latch });
    const pts = outlineOf(svg), xs = pts.map(p => p[0]);
    assert.ok(Math.abs(Math.max(...xs) - R.X(M.latchOut * latch)) < 0.02, String(latch));
    const bevel = lineOf(svg.querySelector('[data-part="bevel-face"]')).sort((a, b) => a[0] - b[0]);
    assert.ok(Math.abs(bevel[1][0] - bevel[0][0] - M.bevel * R.s) < 0.02, String(latch));
    // Where it rests when nothing pushes it: in fine dots, past the faceplate only.
    const before = svg.querySelector('[data-part="latch-before"]');
    assert.equal(before !== null, latch < 0.98, String(latch));
    if (before) assert.ok(Math.min(...pointsOf(before.getAttribute('d')).map(p => p[0])) >= R.X(0), String(latch));
  }
});

test('shut in the opening that fits: the tip is inside the strike box, the flat side along the edge of the opening, clear of the strike plate and the lip', () => {
  const { svg, R } = drawn({});
  const pts = outlineOf(svg), tip = pts.reduce((a, b) => (b[0] > a[0] ? b : a));
  const plates = svg.querySelectorAll('[data-part="strike"] rect').map(r => ({ x0: num(r, 'x'), y0: num(r, 'y'), x1: num(r, 'x') + num(r, 'width'), y1: num(r, 'y') + num(r, 'height') }));
  assert.equal(plates.length, 2);
  // Past the strike plate, short of the back of the box.
  assert.ok(tip[0] > plates[0].x1 + 1 && tip[0] < R.X(G.strike.box) - 1);
  // The bolt passes between the two pieces of the plate, its flat side on the edge of one.
  const ys = pts.map(p => p[1]), top = Math.min(...ys), bottom = Math.max(...ys);
  const upper = plates.reduce((a, b) => (a.y0 < b.y0 ? a : b)), lower = plates.reduce((a, b) => (a.y0 > b.y0 ? a : b));
  assert.ok(top >= upper.y1 - 0.02 && bottom <= lower.y0 + 0.02, [top, upper.y1, bottom, lower.y0].join(' '));
  assert.ok(Math.abs(bottom - lower.y0) < 0.02, 'the flat side on the edge of the opening');
  assert.ok(Math.abs(tip[1] - bottom) < 0.02, 'the tip on the flat side');
  // The lip starts below that piece of the plate.
  const lip = pointsOf(svg.querySelector('[data-part="lip"]').getAttribute('d'));
  assert.ok(Math.min(...lip.map(p => p[1])) > bottom);
});

test('a guard pin that nothing holds in is out as far as the tip of the latch bolt; held in, it ends at the face of the strike', () => {
  const tipOf = svg => Math.max(...outlineOf(svg).map(p => p[0]));
  const pinOf = svg => { const r = svg.querySelector('[data-part="pin"]'); return num(r, 'x') + num(r, 'width'); };
  const open = drawn({ pin: 'free' }, { view: 'case', frame: false });
  assert.ok(Math.abs(pinOf(open.svg) - tipOf(open.svg)) < 0.02);
  const large = drawn({ pin: 'free', strike: 'large' }, { view: 'latch' });
  assert.ok(Math.abs(pinOf(large.svg) - tipOf(large.svg)) < 0.02);
  const fit = drawn({ pin: 'pressed' }, { view: 'latch' });
  assert.ok(Math.abs(pinOf(fit.svg) - fit.R.X(M.gap)) < 2);
});

test('the arrow on a latch bolt that moves lies on the bolt, out or pulled in', () => {
  for (const latch of [1, 0.5, 0]) {
    for (const marks of [{ link: { from: 'spindle', active: true, move: 'in' } }, { move: 'in' }]) {
      const view = marks.link ? 'case' : 'latch';
      const { svg, R } = drawn({ latch, marks }, { view, travel: view === 'case' ? 0.9 : 0 });
      const arrow = svg.querySelector('[data-part="move"] polygon');
      assert.ok(arrow !== null, view + ' ' + latch);
      const xs = arrow.getAttribute('points').trim().split(/\s+/).map(p => Number(p.split(',')[0]));
      const body = outlineOf(svg).map(p => p[0]);
      // From the back end of the bolt to where its middle line meets the slope.
      const back = Math.min(...body), tip = Math.max(...body);
      assert.ok(Math.min(...xs) > back && Math.max(...xs) < (R.X(M.latchOut * latch - M.bevel) + tip) / 2, view + ' ' + latch + ' ' + [Math.min(...xs), Math.max(...xs), back, tip].join(' '));
    }
  }
});

test('on the page: in every scene with a section, no latch bolt has more than its tip past the edge of its door', () => {
  const page = boot({ lang: 'ja', reduce: true });
  const SCENES = ['door-edge', 'latch-close-start', 'latch-closing', 'latch-closed', 'latch-handle-start', 'handle-open', 'latch-swing-start', 'swing-compare',
    'latch-reversed-start', 'latch-reversed', 'deadbolt-thumbturn-start', 'deadbolt-thrown-start', 'deadbolt-thrown-close', 'toilet-privacy-start', 'toilet-empty-start', 'locked-empty',
    'toilet-push-start', 'push-inswing-retracted', 'push-inswing', 'two-ways-emergency', 'two-ways-push', 'theory-02', 'theory-05', 'theory-10', 'theory-11', 'theory-12', 'theory-14', 'theory-15'];
  let bolts = 0;
  for (const scene of SCENES) {
    page.hash('#' + scene);
    const shown = page.need('app').querySelectorAll('svg').filter(v => v.querySelector('[data-part="row"]') && v.closest('.panel') && !v.closest('.panel').hidden);
    for (const svg of shown) {
      for (const r of svg.querySelectorAll('[data-part="row"]')) {
        const latch = r.querySelector('[data-part="latch"] > path'), door = r.querySelector('[data-part="door"]');
        if (!latch) continue;
        bolts += 1;
        const edge = num(door, 'x') + num(door, 'width');
        const past = pointsOf(latch.getAttribute('d')).filter(p => p[0] > edge + 0.02);
        assert.ok(past.length <= 1, scene + ' ' + svg.id + ': ' + past.length + ' corners past the edge of the door');
      }
    }
  }
  assert.ok(bolts > 30, String(bolts));
  assert.deepEqual(copy(page.errors), []);
});
