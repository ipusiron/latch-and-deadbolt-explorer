'use strict';
// The latch bolt of the 3D view (cards 1 and 2 of the tabs 「ラッチボルト」 and
// 「デッドボルト」): past the faceplate it is the triangle of its bevel alone
// (no flat part on the side of the bevel), no face of the solid is without
// area, the numbers and the thick line of a chosen name are on the new
// faces, and the view from straight above has the shape of the section.
const test = require('node:test');
const assert = require('node:assert/strict');
const { load, boot, svgIn } = require('./harness.cjs');

const win = load(['core.js', 'draw.js', 'ui.js', 'solid.js', 'section.js']);
const S = win.LatchSolid, C = win.LatchCore, Section = win.LatchSection;
const M = C.MODEL;

const close = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const piecesById = state => Object.fromEntries(Array.from(S.pieces(state || {}), p => [p.id, p]));
const faceOf = (piece, name) => Array.from(piece.faces).find(f => f.name === name);
// The area of a flat polygon in space.
function area3(points) {
  let sum = [0, 0, 0];
  for (let i = 1; i + 1 < points.length; i += 1) {
    const c = cross(sub(points[i], points[0]), sub(points[i + 1], points[0]));
    sum = [sum[0] + c[0], sum[1] + c[1], sum[2] + c[2]];
  }
  return Math.hypot(sum[0], sum[1], sum[2]) / 2;
}
// A point lies on a face: in its plane and inside its outline (the faces are convex).
function onFace(point, face) {
  const pts = Array.from(face.points, p => Array.from(p)), n = Array.from(face.normal);
  if (Math.abs(dot(sub(point, pts[0]), n)) > 1e-9) return false;
  let plus = 0, minus = 0;
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length], side = dot(cross(sub(b, a), sub(point, a)), n);
    if (side > 1e-9) plus += 1; else if (side < -1e-9) minus += 1;
  });
  return plus === 0 || minus === 0;
}
// The corners of a path 'M x y L x y ... Z' (its first ring).
const corners = d => d.split('Z')[0].replace(/[ML]/g, ' ').trim().split(/\s+/).map(Number)
  .reduce((list, v, i) => { if (i % 2) list[list.length - 1].push(v); else list.push([v]); return list; }, []);
function inside(p, poly) {
  let odd = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i, i += 1) {
    const a = poly[i], b = poly[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) odd = !odd;
  }
  return odd;
}
function edgeDist(p, poly) {
  let best = Infinity;
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length], dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy;
    const t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0;
    best = Math.min(best, Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy));
  });
  return best;
}
// On a polygon of the drawing, or within its line (coordinates have two decimals).
const onPoly = (p, poly) => inside(p, poly) || edgeDist(p, poly) < 0.6;
const itemsOf = (built, part, faceName) => Array.from(built.items).filter(i => i.attrs['data-part'] === part && (!faceName || i.attrs['data-face'] === faceName));
const ALL = [];
for (let yaw = 0; yaw < 360; yaw += 5) for (let pitch = -30; pitch <= 90; pitch += 5) ALL.push({ yaw, pitch });

test('past the faceplate the latch bolt is the triangle of its bevel: the flat side, the bevel, nothing flat on the side of the bevel', () => {
  // All of the latch bolt that stands out is under the bevel.
  assert.ok(close(M.bevel, M.latchOut), M.bevel + ' ' + M.latchOut);
  for (const swing of ['out', 'in']) {
    const s = swing === 'in' ? -1 : 1, t = M.latchThick / 2;
    const bolt = piecesById({ swing })['latch-bolt'];
    assert.deepEqual(Array.from(bolt.faces, f => f.name).sort(), ['bevel', 'flat', 'ny', 'py'], swing);
    // The top and the bottom: three corners (the faceplate on the flat
    // side, the tip on the flat side, the faceplate on the side of the bevel).
    for (const name of ['py', 'ny']) {
      const pts = Array.from(faceOf(bolt, name).points, p => Array.from(p));
      assert.equal(pts.length, 3, swing + ' ' + name);
      const want = [[0, -s * t], [M.latchOut, -s * t], [0, s * t]];
      for (const w of want) assert.ok(pts.some(p => close(p[0], w[0]) && close(p[2], w[1])), swing + ' ' + name + ' ' + JSON.stringify(w));
    }
    // The bevel starts at the face of the faceplate and ends at the tip.
    const bevel = Array.from(faceOf(bolt, 'bevel').points, p => Array.from(p));
    assert.equal(bevel.length, 4);
    assert.ok(bevel.filter(p => close(p[0], 0) && close(p[2], s * t)).length === 2, swing);
    assert.ok(bevel.filter(p => close(p[0], M.latchOut) && close(p[2], -s * t)).length === 2, swing);
    // The flat side runs from the faceplate to the tip.
    const flat = Array.from(faceOf(bolt, 'flat').points, p => Array.from(p));
    assert.ok(flat.every(p => close(p[2], -s * t)) && close(Math.min(...flat.map(p => p[0])), 0) && close(Math.max(...flat.map(p => p[0])), M.latchOut), swing);
    // On the side of the bevel, no corner stands out of the faceplate; the
    // farther from the faceplate, the nearer the flat side (a slope all the way).
    const verts = Array.from(bolt.verts, p => Array.from(p));
    assert.ok(verts.filter(p => close(p[2], s * t)).every(p => close(p[0], 0)), swing);
    for (const p of verts) assert.ok(close(p[0], 0) || close(p[0], M.latchOut), swing + ' ' + JSON.stringify(p));
    assert.ok(faceOf(bolt, 'side') === undefined, swing);
  }
});

test('no face without area and no side without length, with the bolts out and on their way in', () => {
  let count = 0;
  for (const swing of ['out', 'in']) {
    for (const latchOut of [1, 0.8, 0.5, 0.2, 0.02]) {
      for (const deadboltOut of [1, 0.4]) {
        for (const piece of S.pieces({ swing, latchOut, deadboltOut })) {
          for (const face of piece.faces) {
            const pts = Array.from(face.points, p => Array.from(p)), where = [swing, latchOut, deadboltOut, piece.id, face.name].join(' ');
            assert.ok(pts.length >= 3, where);
            pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; assert.ok(Math.hypot(...sub(b, a)) > 1e-6, where + ' side ' + i); });
            assert.ok(area3(pts) > 1e-6, where + ' area');
            assert.ok(close(Math.hypot(...Array.from(face.normal)), 1, 1e-9), where + ' normal');
            count += 1;
          }
        }
      }
    }
  }
  assert.ok(count > 2000, String(count));
  // The latch bolt on its way in keeps its three sides (the faceplate cuts the triangle short).
  const half = piecesById({ latchOut: 0.5 })['latch-bolt'];
  assert.deepEqual(Array.from(half.faces, f => f.name).sort(), ['bevel', 'flat', 'ny', 'py']);
  assert.ok(close(half.bbox.max[0], M.latchOut * 0.5) && close(half.bbox.min[0], 0));
  assert.equal(faceOf(half, 'py').points.length, 3);
  // All the way in, nothing of it is left to draw; the cards still draw, without its numbers.
  assert.ok(piecesById({ latchOut: 0 })['latch-bolt'] === undefined);
  for (const card of ['L1', 'L2', 'D1', 'D2']) {
    const built = S.build({ card, latchOut: 0, deadboltOut: 0 });
    assert.equal(itemsOf(built, 'latch-bolt').length, 0, card);
    if (card === 'L2') assert.deepEqual(itemsOf(built, 'badge').map(i => i.attrs['data-name']), ['case', 'faceplate', 'spring', 'spindle', 'linkage']);
    if (card === 'D2') assert.deepEqual(itemsOf(built, 'badge').map(i => i.attrs['data-name']), ['case', 'faceplate', 'thumbturn', 'cylinder', 'linkage']);
  }
});

test('the points of the numbers lie on faces that are there: the bevel, the flat side and the latch bolt on the new shape', () => {
  const out = piecesById({});
  let withPoint = 0;
  for (const tab of ['latch', 'deadbolt']) {
    for (const spec of S.PARTS[tab]) {
      for (const c of Array.from(spec.key).concat(Array.from(spec.more || []))) {
        if (c.face === 'coil') continue;
        const face = faceOf(out[c.piece], c.face);
        assert.ok(face, tab + ' ' + spec.id + ' ' + c.piece + ' ' + c.face);
        if (!c.at) continue;
        assert.ok(onFace(Array.from(c.at), face), tab + ' ' + spec.id + ' ' + c.face + ' ' + JSON.stringify(Array.from(c.at)));
        withPoint += 1;
      }
    }
  }
  assert.ok(withPoint >= 20, String(withPoint));
  const spec = id => S.PARTS.latch.find(p => p.id === id);
  // The bevel is marked high on its face, the flat side low (their numbers run 4, 5 down the column).
  assert.ok(spec('bevel').key[0].at[1] > 0.60 && spec('flat').key[0].at[1] < 0.60);
  assert.ok(spec('bevel').key[0].face === 'bevel' && spec('flat').key[0].face === 'flat');
  // The latch bolt has a point on the bevel too (the face seen level from the room side), apart from the point of the bevel.
  const onBevel = Array.from(spec('latch').more).find(c => c.face === 'bevel');
  assert.ok(onBevel && onBevel.at);
  assert.ok(Math.hypot(...sub(Array.from(onBevel.at), Array.from(spec('bevel').key[0].at))) > 0.12);
});

test('in 1800 views the lines of the latch bolt, the bevel and the flat side end on the latch bolt, and on their own face when it shows', () => {
  const seen = { latch: 0, bevel: 0, flat: 0 };
  for (const a of ALL) {
    const built = S.build({ card: 'L2', ...a, width: 300 });
    const bolt = Array.from(piecesById({})['latch-bolt'].verts, p => { const q = S.project(Array.from(p), a); return [q[0], q[1]]; });
    const hull = Array.from(S.hull(bolt), p => Array.from(p));
    for (const name of ['latch', 'bevel', 'flat']) {
      const line = built.items.find(i => i.attrs['data-part'] === 'leader' && i.attrs['data-name'] === name);
      const point = built.items.find(i => i.attrs['data-part'] === 'leader-dot' && i.attrs['data-name'] === name);
      const p = [point.attrs.cx, point.attrs.cy], where = name + ' ' + a.yaw + ',' + a.pitch;
      // Never beside the latch bolt (a point of the old shape was in the air past the new bevel).
      assert.ok(hull.length < 3 || onPoly(p, hull), where + ' off the latch bolt');
      if (line.attrs['data-hidden'] === 'true') continue;
      seen[name] += 1;
      const polys = itemsOf(built, 'latch-bolt', name === 'latch' ? null : name).map(i => corners(i.attrs.d));
      assert.ok(polys.some(poly => onPoly(p, poly)), where + ' off its face');
    }
  }
  assert.ok(seen.latch > 1200 && seen.bevel > 700 && seen.flat > 600, JSON.stringify(seen));
  // Seen level from the room side, the bevel is the face of the latch bolt that shows: its line is not dashed.
  for (const a of [{ yaw: 0, pitch: 0 }, { yaw: 345, pitch: 0 }, { yaw: 15, pitch: 0 }, { yaw: 0, pitch: -15 }]) {
    const built = S.build({ card: 'L2', ...a, width: 300 });
    for (const name of ['latch', 'bevel']) {
      assert.equal(built.items.find(i => i.attrs['data-part'] === 'leader' && i.attrs['data-name'] === name).attrs['data-hidden'], 'false', name + ' ' + JSON.stringify(a));
    }
  }
});

test('a chosen name: the thick line goes round the whole bevel, from the faceplate to the tip; the dots fill the same face', () => {
  const t = M.latchThick / 2, y = piecesById({})['latch-bolt'].bbox;
  const pair = p => [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100];
  for (const a of [{ yaw: 30, pitch: 30 }, { yaw: 0, pitch: 0 }, { yaw: 60, pitch: 20 }]) {
    const built = S.build({ card: 'L2', pick: 'bevel', ...a, width: 300 });
    const face = itemsOf(built, 'latch-bolt', 'bevel')[0];
    const got = corners(face.attrs.d);
    // The four corners of the bevel: at the faceplate on the room side, at the tip on the flat side.
    const want = [[0, y.min[1], t], [M.latchOut, y.min[1], -t], [M.latchOut, y.max[1], -t], [0, y.max[1], t]].map(p => pair(S.project(p, a)));
    assert.equal(got.length, 4);
    for (const w of want) assert.ok(got.some(p => close(p[0], w[0], 0.011) && close(p[1], w[1], 0.011)), JSON.stringify(a) + ' ' + JSON.stringify(w));
    const lines = itemsOf(built, 'pick-line');
    assert.equal(lines.length, 1);
    assert.equal(lines[0].attrs.d, face.attrs.d);
    assert.equal(itemsOf(built, 'bevel-dots')[0].attrs.d, face.attrs.d);
    assert.deepEqual(Array.from(built.items).filter(i => i.attrs['data-face'] && i.attrs['data-pick']).map(i => i.attrs['data-face']), ['bevel']);
  }
  // 「平らな面」 in its view: the thick line round the flat side alone.
  const flatView = S.bestView('flat', 'latch');
  const flat = S.build({ card: 'L2', pick: 'flat', yaw: flatView.yaw, pitch: flatView.pitch, width: 300 });
  assert.equal(itemsOf(flat, 'pick-line')[0].attrs.d, itemsOf(flat, 'latch-bolt', 'flat')[0].attrs.d);
  // 「ラッチボルト」: round every face of it that is drawn (from 「斜め上から」, the top and the bevel).
  const whole = S.build({ card: 'L2', pick: 'latch', yaw: 30, pitch: 30, width: 300 });
  const drawn = itemsOf(whole, 'latch-bolt');
  assert.deepEqual(drawn.map(i => i.attrs['data-face']).sort(), ['bevel', 'py']);
  const line = whole.items.find(i => i.key === 'pick:latch-bolt:line').attrs.d;
  for (const f of drawn) assert.ok(line.includes(f.attrs.d), f.attrs['data-face']);
  // Each part still shows in the view its name turns to.
  for (const name of ['latch', 'bevel', 'flat']) {
    const v = S.bestView(name, 'latch');
    assert.equal(S.visible(name, { tab: 'latch', yaw: v.yaw, pitch: v.pitch }), true, name);
  }
});

test('seen from straight above, the latch bolt has the shape it has in the section of card 3', () => {
  // The same triangle, the same way up: both drawings have the outside at
  // the top and the faceplate on the left of the tip.
  const shape = pts => {
    const x0 = Math.min(...pts.map(p => p[0])), y0 = Math.min(...pts.map(p => p[1])), h = Math.max(...pts.map(p => p[1])) - y0;
    return pts.map(p => [(p[0] - x0) / h, (p[1] - y0) / h]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  };
  const top = S.build({ card: 'L1', yaw: 0, pitch: 90, width: 300, zoom: S.ZOOM.top });
  const face = itemsOf(top, 'latch-bolt');
  assert.deepEqual(face.map(i => i.attrs['data-face']), ['py']);
  const solid = shape(corners(face[0].attrs.d));
  assert.equal(solid.length, 3);
  const svg = svgIn(win, 'wedge-section');
  Section.draw(svg, { lang: 'ja', view: 'case', travel: 0, rows: [{ cut: 'latch', swing: 'out', mount: 'correct', gap: 1, latch: 1, deadbolt: 0, pin: 'none', strike: 'fit', marks: {} }] });
  const dots = svg.querySelector('[data-part="bevel"]');
  assert.ok(dots !== null);
  const section = shape(corners(dots.getAttribute('d')));
  assert.equal(section.length, 3);
  solid.forEach((p, i) => assert.ok(close(p[0], section[i][0], 0.02) && close(p[1], section[i][1], 0.02), JSON.stringify(solid) + ' ' + JSON.stringify(section)));
  // In numbers: as long as MODEL.latchOut for a thickness of MODEL.latchThick, the tip at the top (the outside).
  const width = Math.max(...solid.map(p => p[0]));
  assert.ok(close(width, M.latchOut / M.latchThick, 0.01), String(width));
  const tip = solid[2];
  assert.ok(close(tip[0], width, 1e-9) && close(tip[1], 0, 1e-9), JSON.stringify(tip));
  // The scale of 「真上から」 on cards 1 keeps it inside the frame.
  assert.ok(corners(face[0].attrs.d).every(p => p[0] > S.ZOOM.edge && p[0] < S.VIEW.w - S.ZOOM.edge));
});

test('the tab 「デッドボルト」 draws the latch bolt pale, in the same triangle; the pages of both tabs draw it without errors', () => {
  for (const card of ['D1', 'D2']) {
    const built = S.build({ card, yaw: 30, pitch: 30, width: 300 });
    const drawn = itemsOf(built, 'latch-bolt');
    assert.deepEqual(drawn.map(i => i.attrs['data-face']).sort(), ['bevel', 'py'], card);
    assert.ok(drawn.every(i => i.attrs['data-faded'] === 'true'), card);
    assert.equal(corners(drawn.find(i => i.attrs['data-face'] === 'py').attrs.d).length, 3, card);
    assert.equal(itemsOf(built, 'bevel-dots').length, 0, card);
  }
  for (const [hash, id, faded] of [['#latch-solid', 'latch-solid-view', false], ['#latch-parts-bevel', 'latch-parts-view', false], ['#deadbolt-solid', 'deadbolt-solid-view', true]]) {
    for (const lang of ['ja', 'en']) {
      const page = boot({ lang, hash });
      const svg = page.$(id);
      const topFace = svg.querySelector('[data-part="latch-bolt"][data-face="py"]');
      assert.ok(topFace !== null, hash);
      assert.equal(corners(topFace.getAttribute('d')).length, 3, hash);
      assert.equal(topFace.getAttribute('data-faded') === 'true', faded, hash);
      assert.ok(svg.querySelector('[data-part="latch-bolt"][data-face="side"]') === null, hash);
      assert.equal(page.errors.length, 0, hash + ' ' + lang);
    }
  }
});
