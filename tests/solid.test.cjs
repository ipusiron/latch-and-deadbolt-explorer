'use strict';
// The 3D view (figure S) and the cards 1 and 2 of the tabs 「ラッチボルト」
// and 「デッドボルト」.
const test = require('node:test');
const assert = require('node:assert/strict');
const { load, boot, svgIn, copy, read, makeMatrix } = require('./harness.cjs');

const win = load(['core.js', 'draw.js', 'ui.js', 'solid.js']);
const S = win.LatchSolid, C = win.LatchCore, D = win.LatchDiagrams;

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const close = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps;
const same3 = (a, b, eps = 1e-9) => a.every((v, i) => close(v, b[i], eps));
// Every 5 degrees: 72 yaws x 25 pitches (-30..90) = 1800 views.
const ALL = [];
for (let yaw = 0; yaw < 360; yaw += 5) for (let pitch = -30; pitch <= 90; pitch += 5) ALL.push({ yaw, pitch });
// Every 15 degrees: 24 x 9 = 216 views.
const GRID = ALL.filter(a => a.yaw % 15 === 0 && a.pitch % 15 === 0);
const PRESETS = { oblique: { yaw: 30, pitch: 30 }, faceplate: { yaw: 90, pitch: 0 }, top: { yaw: 0, pitch: 90 }, room: { yaw: 0, pitch: 0 } };
const CARDS = ['L1', 'L2', 'D1', 'D2'];
const piecesById = state => Object.fromEntries(S.pieces(state || {}).map(p => [p.id, p]));
const faceOf = (piece, name) => piece.faces.find(f => f.name === name);
const faces = built => built.items.filter(i => i.attrs['data-face']);
const part = (built, name) => built.items.filter(i => i.attrs['data-part'] === name);

// The sentences of the results, as they must read.
const SPEC = {
  latch: {
    oblique: '室内側の斜め上から見ると、ラッチボルトの先は、室内側の面だけが斜めに削られています。',
    faceplate: 'フロントの側から見ると、上にラッチボルト、下にデッドボルトの先が並んでいます。',
    top: '真上から見ると、ラッチボルトの先は、片側が斜面、反対側が平らな面です。',
    room: '室内側から見ると、ラッチボルトはレバーハンドルの軸と同じ高さにあり、間を連動部がつないでいます。'
  },
  deadbolt: {
    oblique: '室内側の斜め上から見ると、デッドボルトの先には斜めの面がなく、四角い形をしています。',
    faceplate: 'フロントの側から見ると、ラッチボルトの下に、デッドボルトの四角い先があります。',
    top: '真上から見ても、デッドボルトの先は四角いままで、斜面はありません。',
    room: '室内側から見ると、デッドボルトはサムターンの軸と同じ高さにあり、間を連動部がつないでいます。'
  },
  parts: {
    latch: {
      case: '扉の中に埋め込まれた箱で、2本の棒と、それを動かす仕組みが入っています。',
      faceplate: '扉の木口に見える金属の板で、2本の棒はここから出入りします。',
      latch: '先の片側が斜めになった棒で、扉を閉めるだけで受座の穴に入ります。',
      bevel: '扉が閉まるときに進む側（外開きの扉では室内側）を向いた面で、受座の舌に押されるとラッチボルトが引っ込みます。',
      flat: '斜面の反対側にある平らな面で、受座の穴の縁に掛かって、扉が開かないように留めます。',
      spring: 'ラッチボルトを外へ押し出しているバネで、引っ込んだラッチボルトは、このバネの力で元の位置に戻ります。',
      // The other name of the spindle (角芯) follows in a sentence of its own.
      spindle: 'レバーハンドルとつながる四角い軸で、レバーハンドルを操作すると、連動部を通してラッチボルトが引き込まれます。扉や窓などの建具（たてぐ）の資料では、角芯（かくしん）とも呼びます。',
      linkage: '軸の動きを棒に伝える部分で、この図では中を省いて箱で描いています。'
    },
    deadbolt: {
      case: '扉の中に埋め込まれた箱で、2本の棒と、それを動かす仕組みが入っています。',
      faceplate: '扉の木口に見える金属の板で、2本の棒はここから出入りします。',
      deadbolt: '先が四角い棒で、鍵かサムターンで出し入れします。',
      // Held inside the lock case once it is all the way out (the condition is said).
      tip: '斜めの面がなく、最後まで出ると錠箱の中で支えられて、先を押されても引っ込みません。',
      thumbturn: 'サムターンとつながる平たい軸で、サムターンを回すと、連動部を通してデッドボルトが出入りします。',
      cylinder: '室外側から鍵を差し込む部品で、合う鍵を回すと、サムターンと同じようにデッドボルトが出入りします。',
      linkage: '軸の動きを棒に伝える部分で、この図では中を省いて箱で描いています。'
    }
  },
  prompt: '名前を1つ押してください。',
  // The back of the case is said with what it means (opposite the faceplate).
  dirs: ['室内側', '室内側とフロントの間', 'フロント', 'フロントと室外側の間', '室外側', '室外側と錠箱の後ろ（フロントと反対の側）の間', '錠箱の後ろ（フロントと反対の側）', '錠箱の後ろ（フロントと反対の側）と室内側の間'],
  top: 'いまは真上から見下ろしています。',
  levels: { high: 'いまは{D}から、真上に近い角度で見下ろしています。', down: 'いまは{D}から、斜めに見下ろしています。', level: 'いまは{D}から、ほぼ水平に見ています。', up: 'いまは{D}から、斜めに見上げています。' },
  names: {
    latch: ['錠箱', 'フロント', 'ラッチボルト', '斜面', '平らな面', 'バネ', 'レバーハンドルの軸', '連動部（中は省略）'],
    deadbolt: ['錠箱', 'フロント', 'デッドボルト', '四角い先', 'サムターンの軸', 'シリンダー', '連動部（中は省略）']
  },
  views: { latch: { case: [30, 30], faceplate: [60, 20], latch: [30, 30], bevel: [30, 30], flat: [150, 25], spring: [0, 15], spindle: [-30, 20], linkage: [0, 15] },
    deadbolt: { case: [30, 30], faceplate: [60, 20], deadbolt: [30, 30], tip: [60, 20], thumbturn: [-30, 20], cylinder: [210, 20], linkage: [0, 15] } }
};
const oneSentence = s => (s.match(/。/g) || []).length === 1 && s.endsWith('。');

// ---- 1. The projection.
test('the view: r, u and v are orthonormal with r x u = v in 216 views; the fixed views mean what they say', () => {
  assert.equal(GRID.length, 216);
  for (const a of GRID) {
    const { r, u, v } = S.basis(a);
    for (const w of [r, u, v]) assert.ok(close(dot(w, w), 1), JSON.stringify(a));
    assert.ok(close(dot(r, u), 0) && close(dot(r, v), 0) && close(dot(u, v), 0), JSON.stringify(a));
    assert.ok(same3(cross(r, u), v), JSON.stringify(a));
  }
  const b = name => S.basis(PRESETS[name]);
  // Angled: from the room side, the faceplate side and above.
  assert.ok(b('oblique').v.every(x => x > 0));
  // From the faceplate side: v = +x; the right of the screen is -z (the room side on the left).
  assert.ok(same3(b('faceplate').v, [1, 0, 0]) && same3(b('faceplate').r, [0, 0, -1]));
  // From above: v = +y, the right of the screen +x (the faceplate), its top -z (the room side down).
  assert.ok(same3(b('top').v, [0, 1, 0]) && same3(b('top').r, [1, 0, 0]) && same3(b('top').u, [0, 0, -1]));
  // From the room side: v = +z, the right of the screen +x.
  assert.ok(same3(b('room').v, [0, 0, 1]) && same3(b('room').r, [1, 0, 0]));
  assert.deepEqual(copy(S.PRESETS), PRESETS);
  // The projection: the center of the box at (240, 274), 150 units for the thickness of the door.
  const p = S.project([-0.43, 0, 0], PRESETS.room), q = S.project([0.57, 0, 0], PRESETS.room);
  assert.deepEqual(copy(p.map(x => Math.round(x * 1e6) / 1e6)), [240, 274, 0]);
  assert.ok(close(q[0] - p[0], 150));
  assert.deepEqual(copy(S.VIEW), { w: 480, h: 600 });
});

// ---- 2. Angles, snapping and the names of the views.
test('angles: yaw goes round, pitch stays within -30..90; a drag ends on a fixed view within 6 degrees', () => {
  assert.equal(S.normalize({ yaw: 370, pitch: 0 }).yaw, 10);
  assert.equal(S.normalize({ yaw: -30, pitch: 0 }).yaw, 330);
  assert.equal(S.normalize({ yaw: 0, pitch: 100 }).pitch, 90);
  assert.equal(S.normalize({ yaw: 0, pitch: -45 }).pitch, -30);
  assert.deepEqual(copy(S.PITCH), [-30, 90]);
  const name = a => S.presetName(S.snap(a));
  assert.equal(name({ yaw: 4, pitch: -3 }), 'room');
  assert.equal(name({ yaw: 93, pitch: 2 }), 'faceplate');
  assert.equal(name({ yaw: 2, pitch: 86 }), 'top');
  assert.equal(name({ yaw: 36, pitch: 25 }), 'oblique');
  assert.deepEqual(copy(S.snap({ yaw: 20, pitch: 20 })), { yaw: 20, pitch: 20 });
  assert.equal(name({ yaw: 357, pitch: 4 }), 'room');
  // One turn of an arrow key leaves a fixed view; the turn back returns to it.
  for (const [preset, a] of Object.entries(PRESETS)) {
    assert.equal(S.presetName(a), preset);
    const turned = { yaw: a.yaw + 15, pitch: a.pitch };
    assert.equal(S.presetName(turned), 'custom');
    assert.equal(S.presetName({ yaw: turned.yaw - 15, pitch: a.pitch }), preset);
  }
});

// ---- 3. Faces turned away.
test('faces turned away are not drawn, except the faces of the case (far ones at .35, near ones at .12)', () => {
  const byId = piecesById();
  const fp = S.build({ card: 'L1', ...PRESETS.faceplate });
  const plate = part(fp, 'faceplate').map(i => i.attrs['data-face']);
  assert.ok(plate.includes('px'));
  assert.equal(plate.includes('nx'), false);
  for (const a of [PRESETS.room, PRESETS.oblique, { yaw: 200, pitch: -20 }]) {
    const built = S.build({ card: 'L2', ...a });
    const v = S.basis(a).v;
    for (const item of faces(built)) {
      const piece = byId[item.attrs['data-part']];
      if (!piece || piece.kind === 'case' || ['walls', 'holes'].includes(item.attrs['data-face'])) continue;
      assert.ok(dot(faceOf(piece, item.attrs['data-face']).normal, v) > 1e-6, item.key + ' ' + JSON.stringify(a));
    }
    const walls = faces(built).filter(i => byId[i.attrs['data-part']] && byId[i.attrs['data-part']].kind === 'case');
    assert.equal(walls.length, 5);
    for (const w of walls) {
      const n = byId[w.attrs['data-part']].faces[0].normal;
      assert.equal(w.attrs['fill-opacity'], dot(n, v) > 0 ? 0.12 : 0.35, w.key);
    }
  }
  // From the room side, no opaque face turned toward -z is drawn.
  const room = S.build({ card: 'L1', ...PRESETS.room });
  for (const item of faces(room)) {
    const piece = byId[item.attrs['data-part']];
    if (!piece || piece.kind === 'case' || ['walls', 'holes'].includes(item.attrs['data-face'])) continue;
    assert.ok(faceOf(piece, item.attrs['data-face']).normal[2] >= 0, item.key);
  }
});

// ---- 4. The order of drawing.
// An outline on the screen (a test's own convex hull and separating axes).
function hullOf(points) {
  const p = points.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], hi = [];
  for (const q of p) { while (lo.length >= 2 && turn(lo.at(-2), lo.at(-1), q) <= 1e-12) lo.pop(); lo.push(q); }
  for (const q of p.slice().reverse()) { while (hi.length >= 2 && turn(hi.at(-2), hi.at(-1), q) <= 1e-12) hi.pop(); hi.push(q); }
  return lo.slice(0, -1).concat(hi.slice(0, -1));
}
function overlaps(a, b) {
  for (const poly of [a, b]) {
    for (let i = 0; i < poly.length; i += 1) {
      const p = poly[i], q = poly[(i + 1) % poly.length], n = [q[1] - p[1], p[0] - q[0]], l = Math.hypot(...n);
      if (l < 1e-12) continue;
      const proj = pts => pts.map(s => (s[0] * n[0] + s[1] * n[1]) / l);
      const A = proj(a), B = proj(b);
      if (Math.max(...A) <= Math.min(...B) + 1e-6 || Math.max(...B) <= Math.min(...A) + 1e-6) return false;
    }
  }
  return true;
}
test('the order: no cycle in 1800 views; of two overlapping pieces, the one on the viewer\'s side of the plane between them comes later', () => {
  const list = S.pieces({});
  const inside = p => p.kind !== 'case' && p.bbox.min.every((v, k) => v >= S.CASE.min[k] - 1e-9) && p.bbox.max.every((v, k) => v <= S.CASE.max[k] + 1e-9);
  assert.deepEqual(copy(list.filter(inside).map(p => p.id).sort()), ['deadbolt-inner', 'hub-lever', 'hub-thumbturn', 'latch-tail', 'link-deadbolt', 'link-latch']);
  let pairs = 0;
  for (const a of ALL) {
    const b = S.basis(a), ordered = S.order(list, a), at = Object.fromEntries(ordered.map((p, i) => [p.id, i]));
    assert.equal(ordered.length, list.length);
    const outline = p => hullOf(p.verts.map(q => [dot(q, b.r), -dot(q, b.u)]));
    const shapes = list.map(outline);
    for (let i = 0; i < list.length; i += 1) {
      for (let j = i + 1; j < list.length; j += 1) {
        if (!overlaps(shapes[i], shapes[j])) continue;
        const p = list[i], q = list[j];
        // The plane between their boxes most across the view.
        let best = null;
        for (let k = 0; k < 3; k += 1) {
          const side = p.bbox.max[k] <= q.bbox.min[k] + 1e-9 ? 1 : q.bbox.max[k] <= p.bbox.min[k] + 1e-9 ? -1 : 0;
          if (side && (!best || Math.abs(b.v[k]) > Math.abs(b.v[best.k]))) best = { k, side };
        }
        assert.ok(best, p.id + '/' + q.id);
        if (Math.abs(b.v[best.k]) < 1e-12) continue;
        const qNearer = (best.side === 1) === (b.v[best.k] > 0);
        assert.equal(at[q.id] > at[p.id], qNearer, p.id + '/' + q.id + ' ' + JSON.stringify(a));
        pairs += 1;
      }
    }
    // The far faces of the case before every piece inside it, the near faces after.
    for (const w of list.filter(p => p.kind === 'case')) {
      const nv = dot(w.faces[0].normal, b.v);
      if (Math.abs(nv) < 1e-9) continue;
      for (const p of list.filter(inside)) assert.equal(at[w.id] < at[p.id], nv < 0, w.id + '/' + p.id + ' ' + JSON.stringify(a));
    }
  }
  assert.ok(pairs > 10000, String(pairs));
  // The center lines come after every face.
  for (const card of CARDS) {
    for (const a of [PRESETS.oblique, PRESETS.faceplate, PRESETS.top, { yaw: 225, pitch: -15 }]) {
      const items = S.build({ card, ...a }).items;
      const lastFace = Math.max(...items.map((it, i) => (it.attrs['data-face'] ? i : -1)));
      const axes = items.map((it, i) => (it.attrs['data-part'] === 'axis-line' ? i : -1)).filter(i => i >= 0);
      assert.ok(axes.length >= 1 && axes.every(i => i > lastFace), card + ' ' + JSON.stringify(a));
    }
  }
});

// ---- 5. The shapes.
test('the shapes: the bevel, the flat side, the sizes shared with the 2D figures, the spindles at the heights of the bolts', () => {
  const M = C.MODEL;
  const out = piecesById({ swing: 'out' }), inn = piecesById({ swing: 'in' });
  // The bevel crosses the whole thickness over the length MODEL.bevel: its
  // face points out of the door edge (+x) and to the side the door closes
  // toward (the room, +z, on a door that opens outward).
  const slope = Math.hypot(M.latchThick, M.bevel), nx = M.latchThick / slope, nz = M.bevel / slope;
  assert.ok(nx > 0.5 && nz > 0.5, nx + ' ' + nz);
  assert.ok(same3(faceOf(out['latch-bolt'], 'bevel').normal, [nx, 0, nz]));
  assert.ok(same3(faceOf(inn['latch-bolt'], 'bevel').normal, [nx, 0, -nz]));
  assert.ok(same3(faceOf(out['latch-bolt'], 'flat').normal, [0, 0, -1]));
  assert.ok(same3(faceOf(inn['latch-bolt'], 'flat').normal, [0, 0, 1]));
  // The bevel runs from the tip (on the flat side) back by MODEL.bevel to the other side; the sharp corner is on the flat side.
  const bevel = faceOf(out['latch-bolt'], 'bevel').points;
  assert.ok(bevel.some(p => close(p[0], M.latchOut) && close(p[2], -M.latchThick / 2)));
  assert.ok(bevel.some(p => close(p[0], M.latchOut - M.bevel) && close(p[2], M.latchThick / 2)));
  const size = (p, k) => p.bbox.max[k] - p.bbox.min[k];
  assert.ok(close(out['latch-bolt'].bbox.max[0], M.latchOut) && close(out['latch-bolt'].bbox.min[0], 0));
  assert.ok(close(out.deadbolt.bbox.max[0], M.deadboltOut) && close(out.deadbolt.bbox.min[0], 0));
  assert.ok(close(size(out['latch-bolt'], 2), M.latchThick) && close(size(out.deadbolt, 2), M.deadboltThick));
  assert.ok(close(size(out.faceplate, 0), M.faceplate) && close(out.faceplate.bbox.max[0], 0));
  assert.ok(close(S.CASE.max[0], -M.faceplate));
  // The faceplate is wider than the case and narrower than the door; the case holds the parts inside it.
  assert.ok(size(out.faceplate, 2) > S.CASE.max[2] - S.CASE.min[2] && size(out.faceplate, 2) < M.door);
  // The spindles at the heights of the bolts.
  const mid = (p, k) => (p.bbox.min[k] + p.bbox.max[k]) / 2;
  assert.ok(close(mid(out['hub-lever'], 1), mid(out['latch-bolt'], 1)) && close(mid(out['spindle-lever-room'], 1), mid(out['latch-bolt'], 1)));
  assert.ok(close(mid(out['hub-thumbturn'], 1), mid(out.deadbolt, 1)) && close(mid(out['spindle-thumbturn'], 1), mid(out.deadbolt, 1)));
  assert.ok(close(mid(out.cylinder, 1), mid(out.deadbolt, 1)));
  // The spindle reaches the faces of the door (z +-0.5); the thumbturn spindle only on the room side; the cylinder outside.
  assert.ok(close(out['spindle-lever-room'].bbox.max[2], 0.5) && close(out['spindle-lever-out'].bbox.min[2], -0.5));
  assert.ok(out['spindle-thumbturn'].bbox.min[2] >= 0.25 - 1e-9 && out.cylinder.bbox.max[2] <= -0.25 + 1e-9);
  // The linkage lies between the part with the hole and the tail, a little apart from both.
  for (const [link, hub, tail] of [['link-latch', 'hub-lever', 'latch-tail'], ['link-deadbolt', 'hub-thumbturn', 'deadbolt-inner']]) {
    const g1 = out[link].bbox.min[0] - out[hub].bbox.max[0], g2 = out[tail].bbox.min[0] - out[link].bbox.max[0];
    assert.ok(g1 >= 0.02 - 1e-6 && g1 <= 0.035 && g2 >= 0.02 - 1e-6 && g2 <= 0.035, link + ' ' + g1 + ' ' + g2);
  }
  // Boxes that overlap: only the spring and the tail (one piece, the spring in two halves round the tail).
  const parts = [];
  for (const p of Object.values(out)) {
    if (p.id === 'latch-tail') {
      const tail = p.faces.flatMap(f => f.points);
      const bb = pts => ({ min: [0, 1, 2].map(k => Math.min(...pts.map(q => q[k]))), max: [0, 1, 2].map(k => Math.max(...pts.map(q => q[k]))) });
      parts.push({ id: 'tail', bbox: bb(tail) }, { id: 'spring', bbox: bb(p.coil) });
    } else parts.push({ id: p.id, bbox: p.bbox });
  }
  const clash = [];
  for (let i = 0; i < parts.length; i += 1) {
    for (let j = i + 1; j < parts.length; j += 1) {
      const a = parts[i].bbox, b = parts[j].bbox;
      if ([0, 1, 2].every(k => a.min[k] < b.max[k] - 1e-9 && b.min[k] < a.max[k] - 1e-9)) clash.push(parts[i].id + '/' + parts[j].id);
    }
  }
  assert.deepEqual(clash, ['tail/spring']);
  // The faces: about 130 before those turned away are left out, 60-75 drawn.
  const total = Object.values(out).reduce((s, p) => s + p.faces.length, 0);
  assert.ok(total >= 120 && total <= 160, String(total));
  for (const a of [PRESETS.oblique, { yaw: 60, pitch: 20 }, { yaw: 210, pitch: 20 }]) {
    const n = faces(S.build({ card: 'L1', ...a })).length;
    assert.ok(n >= 40 && n <= 100, JSON.stringify(a) + ' ' + n);
  }
  // The later part of the tabs does not use them, but the bolts can go in and the spindles turn.
  const pulled = piecesById({ latchOut: 0.5, deadboltOut: 0, lever: 30, thumbturn: 90 });
  assert.ok(close(pulled['latch-bolt'].bbox.max[0], M.latchOut * 0.5));
  assert.equal(pulled.deadbolt, undefined);
  assert.ok(pulled['spindle-lever-room'].bbox.max[0] - pulled['spindle-lever-room'].bbox.min[0] > 0.14 + 1e-3);
  for (const a of [PRESETS.oblique, { yaw: 150, pitch: 60 }]) assert.doesNotThrow(() => S.order(Object.values(pulled), a));
});

// ---- 6. The size.
test('the size: in 1800 views every vertex stays inside the room of the solid (not in the columns of numbers or the band below)', () => {
  const list = S.pieces({});
  const points = list.flatMap(p => p.verts.concat(p.coil || []));
  for (const y of [0.6, -0.6]) points.push([-1.15, y, -0.62], [-1.15, y, 0.62]);
  for (const a of ALL) {
    for (const p of points) {
      const q = S.project(p, a);
      assert.ok(q[0] >= S.FRAME.column && q[0] <= S.VIEW.w - S.FRAME.column && q[1] >= 0 && q[1] <= S.VIEW.h - S.FRAME.band, JSON.stringify(a) + ' ' + JSON.stringify(p));
    }
  }
  // The scale is the same in every view (it never changes as the solid
  // turns): a unit across the screen is 150 units.
  assert.equal(S.FRAME.scale, 150);
  for (const a of [PRESETS.oblique, PRESETS.top, PRESETS.faceplate, PRESETS.room, { yaw: 123, pitch: -17 }, { yaw: 80, pitch: 40 }]) {
    const { r } = S.basis(a), o = S.project([0, 0, 0], a), e = S.project(r, a);
    assert.ok(close(e[0] - o[0], 150, 1e-6) && close(e[1] - o[1], 0, 1e-6));
  }
  // It is as large as it can be: in the view that needs the most room, the
  // solid comes within 6% of the edge of its room.
  let tightest = Infinity;
  for (const a of ALL) {
    for (const p of points) {
      const q = S.project(p, a);
      tightest = Math.min(tightest, q[0] - S.FRAME.column, S.VIEW.w - S.FRAME.column - q[0], q[1], S.VIEW.h - S.FRAME.band - q[1]);
    }
  }
  assert.ok(tightest >= 0 && tightest < 0.06 * 274, String(tightest));
});

// ---- 7. The chosen part.
test('a chosen part: its faces carry data-pick with a thick line (white 6 under dark 3); the other bolt is pale and the chosen is not', () => {
  const picks = { L2: ['case', 'faceplate', 'latch', 'bevel', 'flat', 'spring', 'spindle', 'linkage'], D2: ['case', 'faceplate', 'deadbolt', 'tip', 'thumbturn', 'cylinder', 'linkage'] };
  for (const [card, list] of Object.entries(picks)) {
    const tab = card === 'L2' ? 'latch' : 'deadbolt';
    for (const pick of list) {
      const built = S.build({ card, pick, ...S.bestView(pick, tab) });
      const marked = built.items.filter(i => i.attrs['data-pick'] === pick);
      const lines = marked.filter(i => i.attrs.class === 'pick-line');
      assert.ok(lines.length >= 1, card + ' ' + pick);
      for (const l of lines) assert.ok(l.attrs['stroke-width'] >= (pick === 'case' ? 2 : 3), pick);
      if (pick !== 'case') {
        assert.ok(marked.some(i => i.attrs['stroke-width'] === 6 && i.attrs.stroke === D.PAPER), pick);
        assert.ok(lines.every(l => l.attrs.stroke === D.INK), pick);
      }
      assert.equal(marked.some(i => i.attrs['data-faded'] === 'true'), false, pick);
      // The number of the chosen part is white on black.
      const badge = built.items.find(i => i.attrs['data-part'] === 'badge' && i.attrs['data-name'] === pick);
      assert.equal(badge.attrs.fill, D.INK);
      assert.equal(built.items.filter(i => i.attrs['data-part'] === 'badge' && i.attrs['data-selected'] === 'true').length, 1);
    }
  }
  // Only the bevel's face for 「斜面」, only the tip's for 「四角い先」.
  const bevel = S.build({ card: 'L2', pick: 'bevel', ...PRESETS.oblique });
  assert.deepEqual([...new Set(faces(bevel).filter(i => i.attrs['data-pick']).map(i => i.attrs['data-face']))], ['bevel']);
  const tip = S.build({ card: 'D2', pick: 'tip', yaw: 60, pitch: 20 });
  assert.deepEqual([...new Set(faces(tip).filter(i => i.attrs['data-pick']).map(i => i.attrs['data-face']))], ['tip']);
  // A spindle: the spindle alone, not the hub it goes through (the large
  // round part, named in the legend), which a learner would take for it.
  for (const [card, pick, wanted, hub] of [['L2', 'spindle', ['spindle-lever-room'], 'hub-lever'], ['D2', 'thumbturn', ['spindle-thumbturn'], 'hub-thumbturn']]) {
    const built = S.build({ card, pick, yaw: 330, pitch: 20 });
    const got = new Set(faces(built).filter(i => i.attrs['data-pick'] === pick).map(i => i.attrs['data-part']));
    for (const w of wanted) assert.ok(got.has(w), pick + ' ' + w);
    assert.equal(got.has(hub), false, pick + ' ' + hub);
    assert.ok(faces(built).some(i => i.attrs['data-part'] === hub), hub + ' is drawn');
  }
  // The legend names the hub (the round part with the square hole).
  assert.ok(S.LEGEND.some(l => l.swatch === 'hub-solid' && l.text[0] === '淡い灰色の丸い筒：軸を受ける部品（ハブ）'));
  // The case: its dashed edges grow thick.
  const box = S.build({ card: 'L2', pick: 'case', ...PRESETS.oblique });
  const edges = part(box, 'case-edge');
  assert.equal(edges.length, 12);
  assert.ok(edges.every(e => e.attrs['data-pick'] === 'case' && e.attrs['stroke-dasharray'] === '8 5'));
  // The other bolt is pale (.3), never in the tab's own bolt.
  for (const [card, pale] of [['L1', 'deadbolt'], ['L2', 'deadbolt'], ['D1', 'latch'], ['D2', 'latch']]) {
    const built = S.build({ card, ...PRESETS.oblique });
    const drawn = faces(built).filter(i => i.attrs['data-group'] === pale);
    assert.ok(drawn.length > 5);
    assert.ok(drawn.every(i => i.attrs['fill-opacity'] === 0.3 && i.attrs['data-faded'] === 'true' && !/url\(/.test(i.attrs.fill)), card);
    assert.ok(faces(built).filter(i => i.attrs['data-group'] !== pale && i.attrs['data-group'] !== 'common').every(i => i.attrs['data-faded'] === undefined), card);
    assert.equal(built.items.some(i => i.attrs['data-pick']), false);
  }
});

test('seen from nearly straight above, the other bolt fades out: from 「真上から」 its outline never lies across the tab\'s own bolt', () => {
  // From above the two bolts lie one over the other: the pale latch bolt
  // drew its bevel across the deadbolt (as if the deadbolt had one), and the
  // pale deadbolt showed as a square end beyond the bevel of the latch bolt.
  for (const [card, pale] of [['L1', 'deadbolt'], ['L2', 'deadbolt'], ['D1', 'latch'], ['D2', 'latch']]) {
    const ids = new Set(S.pieces({}).filter(p => p.group === pale).map(p => p.id));
    const ofPale = i => i.attrs['data-faded'] === 'true' || i.attrs['data-group'] === pale || ids.has(String(i.attrs['data-part']).replace(/-outline$/, '')) || (pale === 'deadbolt' && i.attrs['data-part'] === 'keyway');
    for (let yaw = 0; yaw < 360; yaw += 15) {
      // Up to 45 degrees, as they were (no opacity of their own).
      const low = S.build({ card, yaw, pitch: 45 }).items.filter(i => i.attrs['data-faded'] === 'true');
      assert.ok(low.length > 0 && low.every(i => i.attrs.opacity === undefined), card + ' ' + yaw);
      // In between, fainter.
      const mid = S.build({ card, yaw, pitch: 60 }).items.filter(i => i.attrs['data-faded'] === 'true');
      assert.ok(mid.length > 0 && mid.every(i => i.attrs.opacity > 0 && i.attrs.opacity < 1), card + ' ' + yaw);
      // From 80 degrees up, none of the other bolt's parts.
      for (const pitch of [80, 85, 90]) assert.equal(S.build({ card, yaw, pitch }).items.some(ofPale), false, card + ' ' + yaw + ' ' + pitch);
    }
  }
  // 「真上から」 still shows the tab's own bolt, the case and the faceplate.
  for (const [card, own] of [['D1', 'deadbolt'], ['L1', 'latch-bolt']]) {
    const top = S.build({ card, ...PRESETS.top });
    assert.ok(top.items.some(i => i.attrs['data-part'] === own && i.attrs['data-face']), card);
    assert.ok(part(top, 'case-edge').length > 0 && top.items.some(i => i.attrs['data-part'] === 'faceplate'), card);
  }
  // The legend says so.
  assert.ok(S.LEGEND.some(l => l.swatch === 'faded' && l.text[0] === '薄い塗り：もう一方の棒の組（真上に近い向きでは描かない）'));
});

// ---- 8. The views that show each part.
test('each part shows in its view: its face turns toward the viewer (n.v >= 0.35) and its point is not hidden', () => {
  for (const tab of ['latch', 'deadbolt']) {
    assert.deepEqual(copy(S.PARTS[tab].map(p => p.id)), Object.keys(SPEC.views[tab]));
    for (const spec of S.PARTS[tab]) {
      const want = SPEC.views[tab][spec.id];
      assert.deepEqual(copy(S.bestView(spec.id, tab)), copy(S.normalize({ yaw: want[0], pitch: want[1] })), spec.id);
      const v = S.basis(S.bestView(spec.id, tab)).v, byId = piecesById();
      const key = spec.key[0];
      if (key.face !== 'coil') assert.ok(dot(faceOf(byId[key.piece], key.face).normal, v) >= 0.35, tab + ' ' + spec.id);
      assert.equal(S.visible(spec.id, { tab, ...S.bestView(spec.id, tab) }), true, tab + ' ' + spec.id);
    }
  }
  // Hidden from the other side.
  assert.equal(S.visible('flat', { tab: 'latch', ...PRESETS.oblique }), false);
  assert.equal(S.visible('cylinder', { tab: 'deadbolt', ...PRESETS.oblique }), false);
  assert.throws(() => S.visible('nothing', { tab: 'latch' }), { name: 'RangeError' });
});

// ---- 9. The numbers.
function segCross(p1, p2, p3, p4) {
  const d = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const d1 = d(p3, p4, p1), d2 = d(p3, p4, p2), d3 = d(p1, p2, p3), d4 = d(p1, p2, p4);
  return ((d1 > 1e-9 && d2 < -1e-9) || (d1 < -1e-9 && d2 > 1e-9)) && ((d3 > 1e-9 && d4 < -1e-9) || (d3 < -1e-9 && d4 > 1e-9));
}
test('the numbers of the cards 2: one for each name, in two columns, apart, lines in a column never crossing; 11px or more at 320px', () => {
  for (const card of ['L2', 'D2']) {
    const tab = card === 'L2' ? 'latch' : 'deadbolt';
    for (const width of [240, 280, 350, 518]) {
      for (const a of Object.values(PRESETS).concat([{ yaw: 150, pitch: 25 }, { yaw: 330, pitch: 20 }, { yaw: 210, pitch: -30 }])) {
        const built = S.build({ card, width, ...a });
        const badges = built.items.filter(i => i.attrs['data-part'] === 'badge');
        assert.deepEqual(badges.map(b => b.attrs['data-name']).sort(), S.PARTS[tab].map(p => p.id).sort());
        const c = badges.map(b => ({ x: b.attrs.cx, y: b.attrs.cy, r: b.attrs.r, name: b.attrs['data-name'], side: b.attrs['data-column'] }));
        for (const b of c) {
          // In its column (44 units each side; on a narrow figure, just inside the edge).
          assert.equal(b.side, b.x < 240 ? 'left' : 'right');
          assert.ok(b.side === 'left' ? b.x <= Math.max(22, b.r + 2) + 1e-9 : b.x >= 480 - Math.max(22, b.r + 2) - 1e-9, String(b.x));
          assert.ok(b.x - b.r >= 0 && b.x + b.r <= 480 && b.y - b.r >= 0 && b.y + b.r <= 548, b.x + ' ' + b.y);
        }
        for (let i = 0; i < c.length; i += 1) {
          for (let j = i + 1; j < c.length; j += 1) {
            if (c[i].side === c[j].side) assert.ok(Math.abs(c[i].y - c[j].y) >= 44 - 1e-6, card + ' ' + JSON.stringify(a));
            assert.ok(Math.hypot(c[i].x - c[j].x, c[i].y - c[j].y) >= c[i].r + c[j].r + 1, card + ' ' + width + ' ' + JSON.stringify(a));
          }
        }
        // The lines of a column (from the number to the point) never cross.
        const lead = name => {
          const b = c.find(x => x.name === name), dot = built.items.find(i => i.attrs['data-part'] === 'leader-dot' && i.attrs['data-name'] === name);
          return { side: b.side, from: [b.x, b.y], to: [dot.attrs.cx, dot.attrs.cy] };
        };
        const leads = c.map(b => lead(b.name));
        for (let i = 0; i < leads.length; i += 1) {
          for (let j = i + 1; j < leads.length; j += 1) {
            if (leads[i].side !== leads[j].side) continue;
            assert.equal(segCross(leads[i].from, leads[i].to, leads[j].from, leads[j].to), false, card + ' ' + width + ' ' + JSON.stringify(a));
          }
        }
        // Every text of the figure is 11px or more at this width (12px: the number, the direction mark).
        for (const t of built.items.filter(i => i.tag === 'text')) assert.ok(D.pxFor(t.attrs['font-size'], 480, width) >= D.MIN_PX - 1e-9, t.key);
        assert.ok(c.every(b => D.pxFor(b.r, 480, width) >= 11.9));
      }
    }
  }
  // While dragging, a number keeps its column until its point is 30 units past the middle.
  const first = S.build({ card: 'L2', yaw: 30, pitch: 30, width: 300 });
  const kept = S.build({ card: 'L2', yaw: 35, pitch: 30, width: 300, dragging: true, columns: first.columns });
  for (const [name, side] of Object.entries(first.columns)) {
    const dot = kept.items.find(i => i.attrs['data-part'] === 'leader-dot' && i.attrs['data-name'] === name);
    if (Math.abs(dot.attrs.cx - 240) <= 30) assert.equal(kept.columns[name], side, name);
  }
});

// ---- 10. Black and white.
test('black and white: parts that touch differ by 40 or more in gray; the case dashed 8 5, the center line 12 3 2 3, pale lines solid; the bevel dotted', () => {
  const L = name => D.luma(D.MATERIALS[name].fill);
  for (const [a, b] of [['latch', 'faceplate'], ['deadbolt', 'faceplate'], ['hub', 'linkage'], ['hub', 'spindle'], ['hub', 'cylinder'], ['latch', 'linkage'], ['latch', 'deadbolt']]) {
    assert.ok(Math.abs(L(a) - L(b)) >= 40, a + '/' + b);
  }
  const built = S.build({ card: 'L1', ...PRESETS.oblique });
  const edges = part(built, 'case-edge');
  assert.ok(edges.length === 12 && edges.every(e => e.attrs['stroke-dasharray'] === '8 5'));
  assert.ok(part(built, 'axis-line').every(e => e.attrs['stroke-dasharray'] === '12 3 2 3'));
  const pale = built.items.filter(i => i.attrs['data-faded'] === 'true');
  assert.ok(pale.length > 0 && pale.every(i => i.attrs['stroke-dasharray'] === undefined));
  assert.equal(new Set(['8 5', '12 3 2 3', 'none']).size, 3);
  const dots = part(built, 'bevel-dots');
  assert.equal(dots.length, 1);
  assert.equal(dots[0].attrs.fill, 'url(#solid-figure-pattern-dots)');
  // Painted: the dots are a pattern 8 apart (radius 1.6), and five steps of each metal within 10% of its base.
  const svg = svgIn(win, 'solid-figure');
  S.paint(svg, built);
  const pattern = svg.querySelector('[id="solid-figure-pattern-dots"]');
  assert.equal(pattern.getAttribute('width'), '8');
  assert.equal(pattern.querySelector('circle').getAttribute('r'), '1.6');
  for (const name of S.METALS) {
    for (let k = 0; k < 5; k += 1) {
      const g = svg.querySelector('[id="solid-figure-g-' + name + '-' + k + '"]');
      const stops = g.querySelectorAll('stop').map(s => D.luma(s.getAttribute('stop-color')));
      assert.equal(stops.length, 3);
      assert.ok(stops[1] >= L(name) * 0.9 - 1.5 && stops[1] <= L(name) * 1.1 + 1.5, name + k);
      assert.ok(stops[0] >= stops[1] && stops[2] <= stops[1]);
    }
  }
  // No marker, no CSS in the figure.
  assert.equal(svg.querySelectorAll('marker').length, 0);
  assert.equal(svg.querySelectorAll('style').length, 0);
  // The words of the cards name no colors.
  const words = JSON.stringify(S.TEXT);
  for (const w of ['赤', '青', '緑', '橙', 'オレンジ', '金色', '黄色', '紫', '真鍮']) assert.equal(words.includes(w), false, w);
  assert.doesNotMatch(words, /\b(red|blue|green|orange|golden|gold|yellow|purple|brass)\b/i);
});

// ---- 11. The same input, the same output.
test('build(state) gives the same result twice, with coordinates to two decimals', () => {
  for (const card of CARDS) {
    const state = { card, yaw: 47, pitch: 22, pick: card.endsWith('2') ? 'linkage' : null, lang: 'en', width: 333 };
    const a = JSON.stringify(S.build(state)), b = JSON.stringify(S.build(state));
    assert.equal(a, b);
    assert.equal(JSON.stringify(S.scene(state)), a);
    assert.doesNotMatch(a, /\d\.\d{3,}/);
  }
});

// ---- 12. Security.
test('solid.js: no inline styles, no randomness; index.html loads it', () => {
  const source = read('solid.js');
  assert.doesNotMatch(source, /\.style\b|'style'|"style"|Math\.random|innerHTML|localStorage/);
  assert.ok(/<script defer src="solid\.js"><\/script>/.test(read('index.html')));
  assert.doesNotMatch(read('css/solid.css'), /@import|url\(/);
});

// ---- 13. The cards on the page.
const view = (page, tab, kind) => page.need(tab + '-' + kind + '-view');
const resultOf = (page, tab, kind) => page.text(tab + '-' + kind + '-result-text');
const pressed = (page, tab) => ['oblique', 'faceplate', 'top', 'room'].filter(n => page.attr(tab + '-solid-btn-' + n, 'aria-pressed') === 'true');
const bandWords = svg => svg.querySelectorAll('[data-part="direction"]').filter(n => n.localName === 'text').map(n => n.textContent);
const drawing = svg => svg.querySelector('[data-part="solid"]').innerHTML;

test('the cards: group 「1 形を見る」, cards 1 and 2 with the figure, the result right under it, then the control', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#latch' });
    assert.deepEqual(copy(page.errors), []);
    for (const tab of ['latch', 'deadbolt']) {
      page.click('tab-' + tab);
      const g = page.need(tab + '-g1');
      // The headings of the groups carry no number (only the cards do).
      assert.equal(g.querySelector('.group-num'), null);
      assert.equal(g.querySelector('.group-title').textContent, lang === 'ja' ? '形を見る' : 'See the shape');
      const cards = g.querySelectorAll('article.card');
      assert.deepEqual(cards.map(c => c.id), ['card-' + tab + '-solid', 'card-' + tab + '-parts']);
      for (const card of cards) {
        const kids = card.children.map(c => c.className.split(' ')[0]);
        assert.deepEqual(kids.slice(0, 4), ['card-head', 'lead', 'stage', 'result'], card.id);
        // One control: the view buttons (card 1) or the names (card 2).
        const controls = card.querySelectorAll('.btn-row, .names, .radio-row, .slider, .primary');
        assert.equal(controls.length, 1, card.id);
        const svg = card.querySelector('svg.figure');
        assert.equal(svg.getAttribute('viewBox'), '0 0 480 600');
        assert.equal(svg.parentNode.className, 'stage solid-stage');
        assert.equal(svg.getAttribute('role'), 'img');
        assert.equal(svg.getAttribute('tabindex'), '0');
        assert.match(svg.getAttribute('data-figure'), /^fig-(latch|deadbolt)-(solid|parts)$/);
        assert.ok(svg.getAttribute('aria-labelledby') && svg.getAttribute('aria-describedby'));
        assert.equal(page.need(svg.getAttribute('aria-labelledby')).textContent, lang === 'ja'
          ? (card.id.endsWith('solid') ? '錠箱と2本の棒の立体の図（' + (tab === 'latch' ? 'ラッチボルト' : 'デッドボルト') + 'を強調）' : (tab === 'latch' ? 'ラッチボルト' : 'デッドボルト') + 'の部品に番号を付けた立体の図')
          : S.TEXT.figure[tab][card.id.endsWith('solid') ? 'solid' : 'parts'][1]);
      }
      const head = page.need('card-' + tab + '-solid').querySelector('.card-title').textContent;
      assert.equal(head, lang === 'ja' ? '錠箱を透かして見る' : 'See through the lock case');
      assert.equal(page.need('card-' + tab + '-parts').querySelector('.card-title').textContent,
        lang === 'ja' ? (tab === 'latch' ? 'ラッチボルトの部品と特徴' : 'デッドボルトの部品と特徴') : S.TEXT.title[tab].parts[1]);
      // The view buttons: one group named 「どこから見るか」, 「斜め上から」 pressed at first.
      const group = page.need(tab + '-solid-views');
      assert.equal(group.getAttribute('role'), 'group');
      assert.equal(group.getAttribute('aria-label'), lang === 'ja' ? 'どこから見るか' : 'Where to look from');
      assert.deepEqual(group.querySelectorAll('button').map(b => b.textContent), lang === 'ja' ? ['斜め上から', 'フロント側から', '真上から', '室内側から'] : ['Angled', 'Faceplate side', 'From above', 'Room side']);
      assert.deepEqual(pressed(page, tab), ['oblique']);
      // The names, numbered, nothing pressed.
      const names = page.need(tab + '-parts-names').querySelectorAll('button');
      assert.deepEqual(names.map(b => b.querySelector('.name-num').textContent), names.map((_, i) => String(i + 1)));
      if (lang === 'ja') assert.deepEqual(names.map(b => b.querySelector('.name-text').textContent), SPEC.names[tab]);
      assert.ok(names.every(b => b.getAttribute('aria-pressed') === 'false'));
      // Each piece of a name breaks only at |, 7 full-width characters at most.
      if (lang === 'ja') for (const p of S.PARTS[tab]) for (const piece of S.TEXT.parts[tab][p.id].name[0].split('|')) assert.ok(piece.length <= 7, piece);
      assert.equal(resultOf(page, tab, 'solid'), lang === 'ja' ? SPEC[tab].oblique : S.TEXT.result[tab].oblique[1]);
      assert.equal(resultOf(page, tab, 'parts'), lang === 'ja' ? SPEC.prompt : 'Press one of the names.');
      // The note under the buttons is read with the figure.
      assert.ok(view(page, tab, 'solid').getAttribute('aria-describedby').split(' ').includes(tab + '-solid-note'));
    }
    assert.deepEqual(copy(page.writes), []);
  }
});

test('the sentences of the results are those of the specification, one sentence each (33 for the other views)', () => {
  for (const tab of ['latch', 'deadbolt']) {
    for (const [name, text] of Object.entries(SPEC[tab])) assert.equal(S.TEXT.result[tab][name][0], text);
    // (A word and its reading never break: the marks of such a range are left out here.)
    for (const [id, text] of Object.entries(SPEC.parts[tab])) assert.equal(S.TEXT.parts[tab][id].text[0].replace(/[\ue000\ue001]/g, ''), text, id);
    // The four views, the words while a button or a drag turns the figure, and the 33 others.
    assert.equal(S.resultTexts(tab, 'solid').length, 4 + 2 + 33);
    assert.equal(S.resultTexts(tab, 'parts').length, 1 + S.PARTS[tab].length);
    // The words while it turns are two sentences, as those of the other cards while they move.
    for (const pair of S.resultTexts(tab, 'solid').filter(p => p !== S.TEXT.turning && p !== S.TEXT.dragging).concat(S.resultTexts(tab, 'parts'))) {
      // One sentence; the spindle adds its other name in a second one.
      assert.ok(oneSentence(pair[0].replace(/(?<=。)扉や窓などの[\ue000]?建具（たてぐ）[\ue001]?の資料では、[\ue000]?角芯（かくしん）[\ue001]?とも呼びます。$/, '')), pair[0]);
      assert.doesNotMatch(pair[0], /（[^）]*（/, pair[0]);
      assert.ok(/^[A-Z][^.]*\.$/.test(pair[1].replace(/\(.*?\)/g, '')), pair[1]);
    }
  }
  assert.equal(S.TEXT.prompt[0], SPEC.prompt);
  // The eight directions and the heights of the eye, from the angles.
  const want = (dir, level) => SPEC.levels[level].replace('{D}', SPEC.dirs[dir]);
  const cases = [
    [{ yaw: 0, pitch: 30 }, want(0, 'down')], [{ yaw: 22.4, pitch: 30 }, want(0, 'down')], [{ yaw: 22.5, pitch: 30 }, want(1, 'down')],
    [{ yaw: 45, pitch: 0 }, want(1, 'level')], [{ yaw: 90, pitch: 60 }, want(2, 'high')], [{ yaw: 135, pitch: 14.9 }, want(3, 'level')],
    [{ yaw: 180, pitch: -15 }, want(4, 'up')], [{ yaw: 225, pitch: -14.9 }, want(5, 'level')], [{ yaw: 270, pitch: 15 }, want(6, 'down')],
    [{ yaw: 315, pitch: 89 }, want(7, 'high')], [{ yaw: 337.4, pitch: -30 }, want(7, 'up')], [{ yaw: 337.5, pitch: 45 }, want(0, 'down')],
    [{ yaw: 135, pitch: 90 }, SPEC.top], [{ yaw: 15, pitch: 90 }, SPEC.top]
  ];
  for (const [a, text] of cases) assert.equal(S.resultText({ tab: 'latch', kind: 'solid', ...a })[0], text, JSON.stringify(a));
  // All 33 differ and all appear in the list for the height of the result.
  const seen = new Set();
  for (let dir = 0; dir < 8; dir += 1) for (const level of ['high', 'down', 'level', 'up']) seen.add(want(dir, level));
  seen.add(SPEC.top);
  assert.equal(seen.size, 33);
  const listed = new Set(S.resultTexts('deadbolt', 'solid').map(p => p[0]));
  for (const s of seen) assert.ok(listed.has(s), s);
  // A fixed view gives its own sentence, in each tab.
  for (const tab of ['latch', 'deadbolt']) for (const [name, a] of Object.entries(PRESETS)) assert.equal(S.resultText({ tab, kind: 'solid', ...a })[0], SPEC[tab][name]);
});

test('the view buttons turn the figure in 450ms (at once with reduced motion); the result follows; nothing is saved', () => {
  const page = boot({ lang: 'ja', hash: '#latch' });
  const svg = view(page, 'latch', 'solid'), before = drawing(svg);
  page.click('latch-solid-btn-top');
  // The pressed button moves at once; the figure turns over the next frames.
  assert.deepEqual(pressed(page, 'latch'), ['top']);
  page.tick(200);
  const middle = drawing(svg);
  assert.notEqual(middle, before);
  // While it turns, the result says so (in the quiet color, not read
  // aloud): the sentence of the old view would not match the drawing.
  assert.equal(resultOf(page, 'latch', 'solid'), '回っています。止まると、ここに説明が出ます。');
  assert.equal(page.need('latch-solid-result-text').classList.contains('solid-turning'), true);
  assert.equal(page.attr('latch-solid-result-live', 'aria-live'), 'off');
  page.tick(400);
  assert.equal(resultOf(page, 'latch', 'solid'), SPEC.latch.top);
  assert.equal(page.need('latch-solid-result-text').classList.contains('solid-turning'), false);
  assert.equal(page.attr('latch-solid-result-live', 'aria-live'), 'polite');
  assert.equal(svg.querySelector('desc').textContent, SPEC.latch.top);
  // The box keeps room for those words too, in both tabs and languages.
  for (const tab of ['latch', 'deadbolt']) assert.ok(S.resultTexts(tab, 'solid').some(t => t[0] === '回っています。止まると、ここに説明が出ます。' && t[1] === 'Turning. The description appears here when it stops.'), tab);
  assert.notEqual(drawing(svg), middle);
  for (const [name, text] of [['faceplate', SPEC.latch.faceplate], ['room', SPEC.latch.room], ['oblique', SPEC.latch.oblique]]) {
    page.click('latch-solid-btn-' + name);
    page.settle();
    assert.equal(resultOf(page, 'latch', 'solid'), text);
    assert.deepEqual(pressed(page, 'latch'), [name]);
  }
  // A press during a turn starts a new turn from where it is.
  page.click('latch-solid-btn-top');
  page.tick(100);
  page.click('latch-solid-btn-room');
  page.settle();
  assert.equal(resultOf(page, 'latch', 'solid'), SPEC.latch.room);
  // An arrow key during a turn stops it there; the sentence of that view
  // follows after the keys, and is read aloud again.
  page.click('latch-solid-btn-top');
  page.tick(100);
  page.key('latch-solid-view', 'ArrowLeft');
  page.settle();
  assert.match(resultOf(page, 'latch', 'solid'), /^いまは/);
  assert.equal(page.need('latch-solid-result-text').classList.contains('solid-turning'), false);
  assert.equal(page.attr('latch-solid-result-live', 'aria-live'), 'polite');
  page.click('latch-solid-btn-room');
  page.settle();
  // A tap on the figure during a turn leaves the turn alone; a drag stops it where it is.
  page.click('latch-solid-btn-top');
  page.tick(100);
  page.pointer('latch-solid-view', 'pointerdown', { clientX: 5, clientY: 5 });
  page.pointer('latch-solid-view', 'pointerup', { clientX: 5, clientY: 5 });
  page.settle();
  assert.equal(resultOf(page, 'latch', 'solid'), SPEC.latch.top);
  page.click('latch-solid-btn-oblique');
  page.tick(100);
  page.pointer('latch-solid-view', 'pointerdown', { clientX: 5, clientY: 5 });
  page.pointer('latch-solid-view', 'pointermove', { clientX: 65, clientY: 5 });
  page.settle();
  page.pointer('latch-solid-view', 'pointerup', { clientX: 65, clientY: 5 });
  assert.equal(page.pending.frames, 0);
  assert.deepEqual(pressed(page, 'latch'), []);
  assert.match(resultOf(page, 'latch', 'solid'), /^いまは/);
  assert.deepEqual(copy(page.errors), []);
  assert.deepEqual(copy(page.writes), []);
  // Reduced motion: at once, no frame in between.
  const quiet = boot({ lang: 'ja', hash: '#deadbolt', reduce: true });
  const qsvg = view(quiet, 'deadbolt', 'solid');
  quiet.click('deadbolt-solid-btn-faceplate');
  assert.equal(resultOf(quiet, 'deadbolt', 'solid'), SPEC.deadbolt.faceplate);
  assert.equal(quiet.pending.frames, 0);
  const after = drawing(qsvg);
  quiet.settle();
  assert.equal(drawing(qsvg), after);
  assert.deepEqual(copy(quiet.errors), []);
});

test('keys on the figure: arrows by 15 degrees (5 with Shift), Home back to 「斜め上から」; the result after 300ms', () => {
  const page = boot({ lang: 'ja', hash: '#latch' });
  const id = 'latch-solid-view';
  const key = (k, shift) => { page.key(id, k, { shiftKey: Boolean(shift) }); };
  key('ArrowRight');
  page.tick(100);
  // Not yet read: the result waits 300ms after the last key.
  assert.equal(resultOf(page, 'latch', 'solid'), SPEC.latch.oblique);
  page.tick(300);
  assert.equal(resultOf(page, 'latch', 'solid'), SPEC.levels.down.replace('{D}', SPEC.dirs[0]));
  assert.deepEqual(pressed(page, 'latch'), []);
  key('ArrowLeft');
  page.tick(400);
  assert.equal(resultOf(page, 'latch', 'solid'), SPEC.latch.oblique);
  assert.deepEqual(pressed(page, 'latch'), ['oblique']);
  // Down shows more of the top: from 30 degrees, 4 presses reach 90 (straight above, yaw 30).
  for (let i = 0; i < 4; i += 1) key('ArrowDown');
  page.tick(400);
  assert.equal(resultOf(page, 'latch', 'solid'), SPEC.top);
  // To 「真上から」 with the arrows alone: yaw 30 -> 0.
  key('ArrowRight'); key('ArrowRight');
  page.tick(400);
  assert.equal(resultOf(page, 'latch', 'solid'), SPEC.latch.top);
  // Shift turns by 5 degrees.
  key('ArrowUp', true);
  page.tick(400);
  assert.equal(resultOf(page, 'latch', 'solid'), SPEC.levels.high.replace('{D}', SPEC.dirs[0]));
  page.key(id, 'Home');
  page.settle();
  assert.equal(resultOf(page, 'latch', 'solid'), SPEC.latch.oblique);
  assert.deepEqual(copy(page.errors), []);
});

test('dragging the figure: across turns it (0.5 degree per px), down shows the top (0.4 per px); it ends on a fixed view within 6 degrees', () => {
  const page = boot({ lang: 'ja', hash: '#latch' });
  const id = 'latch-solid-view', svg = page.need(id);
  const p = (type, x, y, extra) => page.pointer(id, type, Object.assign({ clientX: x, clientY: y }, extra || {}));
  const desc = () => svg.querySelector('desc').textContent;
  p('pointerdown', 100, 100);
  assert.ok(svg.hasPointerCapture(1));
  p('pointermove', 102, 101);
  // Under 4px nothing moves.
  page.tick(32);
  assert.equal(svg.classList.contains('is-dragging'), false);
  p('pointermove', 160, 100);
  assert.ok(svg.classList.contains('is-dragging'));
  assert.equal(page.attr('latch-solid-result-live', 'aria-live'), 'off');
  // While it is dragged, no view button keeps its mark, and the result says
  // what comes when it is let go (in the quiet color, not read aloud).
  assert.deepEqual(pressed(page, 'latch'), []);
  assert.equal(resultOf(page, 'latch', 'solid'), '回しています。離すと、ここにいまの向きの説明が出ます。');
  assert.equal(page.need('latch-solid-result-text').classList.contains('solid-turning'), true);
  page.tick(32);
  // Dragged right by 60px: yaw 30 - 30 = 0; the description waits for the release.
  assert.equal(desc(), SPEC.latch.oblique);
  assert.equal(resultOf(page, 'latch', 'solid'), '回しています。離すと、ここにいまの向きの説明が出ます。');
  p('pointermove', 160, 150);
  page.tick(32);
  p('pointerup', 160, 150);
  assert.equal(page.attr('latch-solid-result-live', 'aria-live'), 'polite');
  // yaw 0, pitch 30 + 20 = 50: from the room side, looking down at an angle.
  assert.equal(resultOf(page, 'latch', 'solid'), SPEC.levels.down.replace('{D}', SPEC.dirs[0]));
  assert.equal(page.need('latch-solid-result-text').classList.contains('solid-turning'), false);
  assert.deepEqual(pressed(page, 'latch'), []);
  assert.equal(desc(), resultOf(page, 'latch', 'solid'));
  assert.equal(svg.classList.contains('is-dragging'), false);
  // A drag that ends within 6 degrees of a fixed view takes it: back to yaw 30, pitch 30 - 2.
  p('pointerdown', 100, 100);
  p('pointermove', 40, 100);
  p('pointermove', 40, 50);
  p('pointermove', 40, 45);
  page.tick(32);
  assert.deepEqual(pressed(page, 'latch'), []);
  p('pointerup', 40, 45);
  assert.equal(resultOf(page, 'latch', 'solid'), SPEC.latch.oblique);
  assert.deepEqual(pressed(page, 'latch'), ['oblique']);
  // The words fit a mouse and a finger alike, in both languages, and the box keeps room for them.
  for (const tab of ['latch', 'deadbolt']) assert.ok(S.resultTexts(tab, 'solid').some(t => t[0] === '回しています。離すと、ここにいまの向きの説明が出ます。' && t[1] === 'Turning. Let go, and the description of this view appears here.'), tab);
  assert.doesNotMatch(S.TEXT.dragging[0], /指|マウス|クリック/);
  assert.doesNotMatch(S.TEXT.dragging[1], /finger|mouse|click/i);
  // A tap does nothing (no name is chosen by a tap either).
  p('pointerdown', 10, 10); p('pointerup', 10, 10);
  assert.equal(resultOf(page, 'latch', 'solid'), SPEC.latch.oblique);
  assert.deepEqual(copy(page.errors), []);
  assert.deepEqual(copy(page.writes), []);
});

test('touch: a drag that starts up or down is left to the page; across, it turns; pointercancel and a second finger go back', () => {
  const page = boot({ lang: 'ja', hash: '#deadbolt' });
  const id = 'deadbolt-solid-view', svg = page.need(id), before = drawing(svg);
  const t = (type, x, y, pid) => page.pointer(id, type, { clientX: x, clientY: y, pointerType: 'touch', pointerId: pid || 5 });
  // Up or down first: not turned.
  t('pointerdown', 100, 100); t('pointermove', 102, 106); t('pointermove', 103, 130); t('pointermove', 130, 135);
  page.tick(50);
  t('pointerup', 130, 135);
  assert.equal(drawing(svg), before);
  assert.equal(resultOf(page, 'deadbolt', 'solid'), SPEC.deadbolt.oblique);
  // Under 10px across nothing moves; past it, the solid turns.
  t('pointerdown', 100, 100); t('pointermove', 108, 100);
  page.tick(32);
  assert.equal(svg.classList.contains('is-dragging'), false);
  t('pointermove', 140, 102);
  page.tick(32);
  assert.ok(svg.classList.contains('is-dragging'));
  assert.notEqual(drawing(svg), before);
  // A finger turns it as a mouse does: no view button marked, the same words.
  assert.deepEqual(pressed(page, 'deadbolt'), []);
  assert.equal(resultOf(page, 'deadbolt', 'solid'), '回しています。離すと、ここにいまの向きの説明が出ます。');
  // The page took the touch to scroll: back to where it was.
  t('pointercancel', 140, 102);
  page.tick(32);
  assert.equal(drawing(svg), before);
  assert.equal(resultOf(page, 'deadbolt', 'solid'), SPEC.deadbolt.oblique);
  assert.deepEqual(pressed(page, 'deadbolt'), ['oblique']);
  assert.equal(page.need('deadbolt-solid-result-text').classList.contains('solid-turning'), false);
  // A second finger: stop turning, back to where it was.
  t('pointerdown', 100, 100); t('pointermove', 150, 100);
  page.tick(32);
  t('pointerdown', 200, 200, 6);
  page.tick(32);
  assert.equal(drawing(svg), before);
  assert.equal(svg.classList.contains('is-dragging'), false);
  // Leaving the window ends a drag where it is.
  t('pointerdown', 100, 100, 7); t('pointermove', 160, 100, 7);
  page.tick(32);
  page.winEvent('blur');
  assert.equal(svg.classList.contains('is-dragging'), false);
  assert.equal(resultOf(page, 'deadbolt', 'solid'), SPEC.levels.down.replace('{D}', SPEC.dirs[0]));
  // So do Esc and a lost capture.
  t('pointerdown', 100, 100, 8); t('pointermove', 40, 100, 8);
  page.tick(32);
  page.key(id, 'Escape');
  assert.equal(svg.classList.contains('is-dragging'), false);
  assert.equal(resultOf(page, 'deadbolt', 'solid'), SPEC.deadbolt.oblique);
  t('pointerdown', 100, 100, 9); t('pointermove', 160, 100, 9);
  page.fire(id, 'lostpointercapture', { pointerId: 9 });
  assert.equal(svg.classList.contains('is-dragging'), false);
  assert.deepEqual(copy(page.errors), []);
});

test('the names: a press marks the part and turns to it only when it cannot be seen; a second press clears it; turning keeps the sentence', () => {
  const page = boot({ lang: 'ja', hash: '#latch' });
  const svg = view(page, 'latch', 'parts');
  const marked = () => svg.querySelectorAll('[data-pick]').length;
  // The bevel shows from 「斜め上から」: no turn.
  const before = drawing(svg).replace(/ data-pick="[^"]*"| class="pick-line"/g, '');
  page.click('latch-parts-n-bevel');
  assert.equal(page.attr('latch-parts-n-bevel', 'aria-pressed'), 'true');
  assert.equal(resultOf(page, 'latch', 'parts'), SPEC.parts.latch.bevel);
  assert.equal(page.pending.frames, 0);
  assert.ok(marked() > 0);
  assert.ok(svg.querySelector('[data-part="badge"][data-name="bevel"]').getAttribute('data-selected') === 'true');
  const faceD = svg.querySelector('[data-part="latch-bolt"][data-face="bevel"]').getAttribute('d');
  assert.ok(before.includes(faceD));
  // The flat side cannot be seen from here: a turn to (150, 25).
  page.click('latch-parts-n-flat');
  assert.equal(resultOf(page, 'latch', 'parts'), SPEC.parts.latch.flat);
  assert.ok(page.pending.frames > 0);
  page.settle();
  assert.ok(svg.querySelector('[data-part="latch-bolt"][data-face="flat"][data-pick="flat"]'));
  // Turning by keys and by a drag keeps the sentence of the chosen part.
  page.key('latch-parts-view', 'ArrowLeft');
  page.tick(400);
  assert.equal(resultOf(page, 'latch', 'parts'), SPEC.parts.latch.flat);
  page.pointer('latch-parts-view', 'pointerdown', { clientX: 10, clientY: 10 });
  page.pointer('latch-parts-view', 'pointermove', { clientX: 90, clientY: 30 });
  page.tick(32);
  page.pointer('latch-parts-view', 'pointerup', { clientX: 90, clientY: 30 });
  assert.equal(resultOf(page, 'latch', 'parts'), SPEC.parts.latch.flat);
  // A second press clears the part and the line.
  page.click('latch-parts-n-flat');
  page.settle();
  assert.equal(page.attr('latch-parts-n-flat', 'aria-pressed'), 'false');
  assert.equal(resultOf(page, 'latch', 'parts'), SPEC.prompt);
  assert.equal(marked(), 0);
  // Every name gives its sentence.
  for (const tab of ['latch', 'deadbolt']) {
    page.click('tab-' + tab);
    for (const p of S.PARTS[tab]) {
      if (page.attr(tab + '-parts-n-' + p.id, 'aria-pressed') === 'true') page.click(tab + '-parts-n-' + p.id);
      page.click(tab + '-parts-n-' + p.id);
      page.settle();
      assert.equal(resultOf(page, tab, 'parts'), SPEC.parts[tab][p.id], p.id);
      assert.ok(svg.ownerDocument.getElementById(tab + '-parts-view').querySelector('[data-pick="' + p.id + '"]'), p.id);
    }
  }
  assert.deepEqual(copy(page.errors), []);
  assert.deepEqual(copy(page.writes), []);
});

test('the four figures keep their own views, across tabs and languages, and are not saved', () => {
  const page = boot({ lang: 'ja', hash: '#latch' });
  page.click('latch-solid-btn-top');
  page.settle();
  page.click('tab-deadbolt');
  assert.equal(resultOf(page, 'deadbolt', 'solid'), SPEC.deadbolt.oblique);
  page.click('deadbolt-parts-n-tip');
  page.settle();
  const parts = drawing(view(page, 'deadbolt', 'parts'));
  page.click('tab-latch');
  assert.equal(resultOf(page, 'latch', 'solid'), SPEC.latch.top);
  assert.equal(resultOf(page, 'latch', 'parts'), SPEC.prompt);
  page.click('language');
  assert.equal(resultOf(page, 'latch', 'solid'), S.TEXT.result.latch.top[1]);
  assert.deepEqual(pressed(page, 'latch'), ['top']);
  page.click('tab-deadbolt');
  assert.equal(resultOf(page, 'deadbolt', 'parts'), S.TEXT.parts.deadbolt.tip.text[1]);
  assert.equal(page.attr('deadbolt-parts-n-tip', 'aria-pressed'), 'true');
  // The same view and the same mark in the other language (only the words of the band differ).
  const strip = s => s.replace(/<text[^>]*data-part="direction"[^>]*>[^<]*<\/text>/g, '');
  assert.equal(strip(drawing(view(page, 'deadbolt', 'parts'))), strip(parts));
  assert.deepEqual(copy(page.writes), [['latch-and-deadbolt-lang', 'en']]);
  assert.deepEqual(copy(page.errors), []);
});

test('the scenes of the 3D view open their card in that view (and with that name) at once', () => {
  const want = {
    'latch-solid': ['latch', 'solid', SPEC.latch.oblique, 'oblique'], 'latch-solid-faceplate': ['latch', 'solid', SPEC.latch.faceplate, 'faceplate'],
    'latch-solid-top': ['latch', 'solid', SPEC.latch.top, 'top'], 'latch-solid-room-side': ['latch', 'solid', SPEC.latch.room, 'room'],
    'latch-parts': ['latch', 'parts', SPEC.prompt, null], 'latch-parts-bevel': ['latch', 'parts', SPEC.parts.latch.bevel, 'bevel'],
    'latch-parts-flat': ['latch', 'parts', SPEC.parts.latch.flat, 'flat'], 'latch-parts-spring': ['latch', 'parts', SPEC.parts.latch.spring, 'spring'],
    'latch-parts-spindle': ['latch', 'parts', SPEC.parts.latch.spindle, 'spindle'],
    'deadbolt-solid': ['deadbolt', 'solid', SPEC.deadbolt.oblique, 'oblique'], 'deadbolt-solid-faceplate': ['deadbolt', 'solid', SPEC.deadbolt.faceplate, 'faceplate'],
    'deadbolt-solid-top': ['deadbolt', 'solid', SPEC.deadbolt.top, 'top'], 'deadbolt-solid-room-side': ['deadbolt', 'solid', SPEC.deadbolt.room, 'room'],
    'deadbolt-parts': ['deadbolt', 'parts', SPEC.prompt, null], 'deadbolt-parts-tip': ['deadbolt', 'parts', SPEC.parts.deadbolt.tip, 'tip'],
    'deadbolt-parts-thumbturn': ['deadbolt', 'parts', SPEC.parts.deadbolt.thumbturn, 'thumbturn'], 'deadbolt-parts-cylinder': ['deadbolt', 'parts', SPEC.parts.deadbolt.cylinder, 'cylinder']
  };
  assert.deepEqual(Object.keys(want), copy(S.SCENES.latch.concat(S.SCENES.deadbolt)));
  for (const name of Object.keys(want)) assert.equal(C.sceneTab(name), want[name][0]);
  for (const [name, [tab, kind, text, chosen]] of Object.entries(want)) {
    const page = boot({ lang: 'ja', hash: '#' + name });
    assert.deepEqual(copy(page.errors), [], name);
    assert.equal(page.attr('tab-' + tab, 'aria-selected'), 'true', name);
    assert.equal(page.scrolled.at(-1).id, 'card-' + tab + '-' + kind, name);
    assert.equal(page.active.id, 'card-' + tab + '-' + kind + '-head', name);
    assert.equal(resultOf(page, tab, kind), text, name);
    assert.equal(page.pending.frames, 0, name);
    const svg = view(page, tab, kind);
    if (kind === 'solid') {
      assert.deepEqual(pressed(page, tab), [chosen], name);
      assert.equal(svg.querySelector('desc').textContent, text);
    } else {
      const on = S.PARTS[tab].filter(p => page.attr(tab + '-parts-n-' + p.id, 'aria-pressed') === 'true').map(p => p.id);
      assert.deepEqual(copy(on), chosen ? [chosen] : [], name);
      assert.equal(svg.querySelectorAll('[data-pick]').length > 0, Boolean(chosen), name);
    }
    // The scene again after a turn: the same view at once.
    page.key(tab + '-' + kind + '-view', 'ArrowLeft');
    page.hash('#' + tab);
    page.hash('#' + name);
    assert.equal(resultOf(page, tab, kind), text, name);
  }
  // A scene of the same tab while a turn runs: the turn stops, the scene shows.
  const page = boot({ lang: 'en', hash: '#latch-solid' });
  page.click('latch-solid-btn-faceplate');
  page.tick(100);
  page.hash('#latch-solid-room-side');
  assert.equal(resultOf(page, 'latch', 'solid'), S.TEXT.result.latch.room[1]);
  page.settle();
  assert.equal(resultOf(page, 'latch', 'solid'), S.TEXT.result.latch.room[1]);
  assert.deepEqual(copy(page.errors), []);
});

test('the figure: data-part on every face, the room side and the outside named, the text size from the width shown', () => {
  const page = boot({ lang: 'ja', hash: '#latch', width: 320, rect: node => (/-(solid|parts)-view$/.test(node.id) ? { left: 0, top: 0, right: 280, bottom: 350, width: 280, height: 350, x: 0, y: 0 } : null) });
  const svg = view(page, 'latch', 'parts');
  for (const f of svg.querySelectorAll('[data-face]')) assert.ok(f.getAttribute('data-part'), f.getAttribute('data-face'));
  assert.deepEqual(bandWords(svg).sort(), ['室内側', '室外側']);
  for (const t of svg.querySelectorAll('text')) assert.ok(D.pxFor(Number(t.getAttribute('font-size')), 480, 280) >= 11, t.textContent);
  assert.ok(Math.abs(Number(svg.querySelector('[data-part="badge-number"]').getAttribute('font-size')) - 12 * 480 / 280) < 0.01);
  assert.equal(svg.querySelectorAll('marker').length, 0);
  // From the room side the z axis shrinks to a point: words say where the room side is.
  page.hash('#latch-solid-room-side');
  assert.deepEqual(bandWords(view(page, 'latch', 'solid')), ['手前が室内側']);
  page.click('latch-solid-btn-faceplate');
  page.settle();
  assert.deepEqual(bandWords(view(page, 'latch', 'solid')).sort(), ['室内側', '室外側']);
  const back = S.build({ card: 'L1', yaw: 180, pitch: 0, lang: 'en' });
  assert.deepEqual(copy(back.items.filter(i => i.attrs['data-part'] === 'direction' && i.tag === 'text').map(i => i.text)), ['Room side away from you']);
  // The head of the mark is at the room side: down from above, to the lower left from 「斜め上から」.
  const top = S.build({ card: 'L1', ...PRESETS.top });
  const room = top.items.find(i => i.key === 'band:room'), outside = top.items.find(i => i.key === 'band:outside');
  assert.ok(room.attrs.y > outside.attrs.y);
  assert.deepEqual([room.attrs['data-side'], outside.attrs['data-side']], ['room', 'outside']);
  const angled = S.build({ card: 'D1', ...PRESETS.oblique });
  const r2 = angled.items.find(i => i.key === 'band:room'), o2 = angled.items.find(i => i.key === 'band:outside');
  assert.ok(r2.attrs.x < o2.attrs.x && r2.attrs.y > o2.attrs.y);
  // The sides of the parts that stick out of the case.
  const side = name => [...new Set(angled.items.filter(i => i.attrs['data-part'] === name && i.attrs['data-face']).map(i => i.attrs['data-side']))];
  assert.deepEqual(copy(side('spindle-thumbturn')), ['room']);
  assert.deepEqual(copy(side('cylinder')), ['outside']);
  assert.deepEqual(copy(side('case-room')), ['room']);
  assert.deepEqual(copy(side('case-outside')), ['outside']);
  assert.deepEqual(copy(page.errors), []);
});

test('paint: elements are reused and moved only when needed; at most 250 are written in a step of a drag', () => {
  const svg = svgIn(win, 'paint-test');
  const a = S.build({ card: 'L2', yaw: 30, pitch: 30, prefix: 'paint-test' });
  const first = S.paint(svg, a);
  const root = svg.querySelector('[data-part="solid"]');
  assert.equal(root.children.length, a.items.length);
  const plate = root.children.find(n => n.getAttribute('data-part') === 'faceplate');
  assert.equal(S.paint(svg, a), 0);
  const b = S.build({ card: 'L2', yaw: 30.5, pitch: 30, prefix: 'paint-test', dragging: true, columns: a.columns });
  const writes = S.paint(svg, b);
  assert.ok(writes <= 250 && first <= 250, writes + ' ' + first);
  assert.ok(root.children.includes(plate));
  assert.equal(root.children.length, b.items.length);
  assert.deepEqual(root.children.map(n => n.getAttribute('d') || n.getAttribute('cx') || n.getAttribute('x')), copy(b.items.map(i => String(i.attrs.d || i.attrs.cx || i.attrs.x))));
  // The gradients are made once.
  assert.equal(svg.querySelectorAll('linearGradient').length, S.METALS.length * 5 + 1);
  S.paint(svg, S.build({ card: 'L2', yaw: 200, pitch: -10, prefix: 'paint-test' }));
  assert.equal(svg.querySelectorAll('linearGradient').length, S.METALS.length * 5 + 1);
  assert.ok(a.items.length <= 250);
});

test('the tab modules call the group of the 3D view; LEGEND and SIMPLIFIED carry the lines of its marks', () => {
  for (const f of ['group', 'bind', 'show', 'stop', 'scene', 'build', 'paint', 'pieces', 'order', 'basis', 'project', 'normalize', 'snap', 'presetName', 'classify', 'bestView', 'visible']) {
    assert.equal(typeof S[f], 'function', f);
  }
  assert.deepEqual(copy(S.LEGEND.map(l => l.swatch)), ['case', 'dots', 'axis', 'hub-solid', 'box', 'faded', 'leader-hidden']);
  // A dashed leader points to a place out of sight (data-hidden), as the legend says.
  assert.equal(S.LEGEND.at(-1).text[0], '破線の引き出し線：向こう側にあって見えない所');
  const leaders = S.build({ card: 'L2', yaw: 30, pitch: 30, lang: 'ja', width: 300 }).items.filter(i => i.attrs && i.attrs['data-part'] === 'leader');
  for (const l of leaders) assert.equal(Boolean(l.attrs['stroke-dasharray']), l.attrs['data-hidden'] === 'true', l.attrs['data-name']);
  assert.ok(leaders.some(l => l.attrs['data-hidden'] === 'true'));
  for (const l of S.LEGEND) assert.ok(win.LatchUI.SWATCHES.includes(l.swatch));
  assert.throws(() => S.group('hook', { lang: 'ja' }), { name: 'RangeError' });
  assert.equal(S.scene('door-front'), null);
});

// ---- 14. Time.
test('time: 1800 views of a card are built in 2 seconds or less', () => {
  // The time counted is the CPU time of this process (process.cpuUsage),
  // not the time on the clock: other test files running at the same time
  // slow the clock, not the work done here. The code is warmed up first,
  // and a run over the limit is measured again, up to three runs; the
  // least of them counts (the limit stays 2 seconds).
  for (const card of ['L1', 'L2']) {
    for (const a of ALL.slice(0, 300)) S.build({ card, ...a, width: 300 });
    let least = Infinity;
    for (let run = 0; run < 3 && least > 2000; run += 1) {
      const start = process.cpuUsage();
      for (const a of ALL) S.build({ card, ...a, width: 300 });
      const used = process.cpuUsage(start);
      least = Math.min(least, (used.user + used.system) / 1000);
    }
    assert.ok(least <= 2000, card + ' ' + Math.round(least) + 'ms of CPU time');
  }
});

test('the faster search for the places of the numbers draws the same: 1800 views of cards 2 as fixed hashes', () => {
  // A change that does not help is undone by putting the places back
  // (instead of placing them again), and the distances are found without
  // making arrays: the figures stay exactly as they were. Update these
  // hashes only when the drawing of the 3D views is meant to change (the
  // last change: the latch bolt past the faceplate is the triangle of its
  // bevel alone, so every view was drawn anew, and the points of the
  // numbers of the latch bolt, the bevel and the flat side moved onto the
  // new faces).
  const crypto = require('node:crypto');
  const HASH = { L2: '158a58b242da88fb30eb2372ee4ad86f31c8c74d169d7fee646e1ab228dbb073', D2: '80957b9bec9840d267d12c62e5a3ac4e32df6273dcfdbc76c6aae5faa9a8594e' };
  for (const card of ['L2', 'D2']) {
    const h = crypto.createHash('sha256');
    for (const a of ALL) h.update(JSON.stringify(S.build({ card, ...a, width: 300, lang: 'ja' }).items));
    assert.equal(h.digest('hex'), HASH[card], card);
  }
});

test('readers that speak the page hear that the 3D views turn, and how (drag, arrow keys, Home)', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#latch' });
    for (const tab of ['latch', 'deadbolt']) {
      page.click('tab-' + tab);
      for (const kind of ['solid', 'parts']) {
        const svg = page.need(tab + '-' + kind + '-view');
        assert.equal(svg.getAttribute('tabindex'), '0');
        assert.equal(svg.getAttribute('aria-roledescription'), lang === 'ja' ? '回せる立体の図' : '3D view you can turn');
        const ids = svg.getAttribute('aria-describedby').split(' ');
        assert.ok(ids.includes(tab + '-' + kind + '-keys'), ids.join(' '));
        const keys = page.need(tab + '-' + kind + '-keys');
        assert.equal(keys.className, 'sr-only');
        assert.match(keys.textContent, lang === 'ja' ? /矢印キー.*Homeキー/ : /arrow keys.*Home/);
      }
      // The lead of card 1, above the drawing, asks the reader to drag
      // sideways first (the drawing does not turn by itself), says that the
      // buttons and the arrow keys turn it too, and which view shows the tip
      // best (「真上から」).
      const lead = page.need('card-' + tab + '-solid').querySelector('.lead').textContent;
      assert.match(lead, lang === 'ja' ? /まず図を左右にドラッグして回してください（ボタンや矢印キーでも向きを変えられます）。/ : /First, drag the drawing sideways to turn it \(the buttons and the arrow keys also change the view\)\./);
      assert.doesNotMatch(lead, /図は、まず左右にドラッグして回します|Turn the drawing by dragging it sideways first/);
      const top = { latch: { ja: '「真上から」を押すと、斜面と平らな面がはっきり見えます。', en: 'Press “From above” to see the bevel and the flat side clearly.' },
        deadbolt: { ja: '「真上から」を押すと、四角い先に斜面がないことがはっきり見えます。', en: 'Press “From above” to see clearly that the square tip has no bevel.' } };
      assert.ok(lead.endsWith(top[tab][lang]), lead);
      // Why: on a phone a drag that starts up or down scrolls the page (the
      // note under the buttons). The sentence starts with スマホでは and is
      // shown on touch screens only (a screen with a mouse hides it).
      const note = page.need(tab + '-solid-note');
      const touch = note.querySelector('.solid-touch');
      assert.equal(touch.textContent, lang === 'ja' ? 'スマホでは、指を上下に動かし始めると、図は回らずにページが動きます。' : 'On a phone, if your finger starts moving up or down, the page scrolls and the drawing does not turn. ');
      // Then which door the lock is for, and how the room side is shown in
      // every view (an arrow, or the words seen from the room side).
      assert.match(page.text(tab + '-solid-note'), lang === 'ja' ? /図の錠は外開きの扉のものです。図の下の矢印か文字で、室内側を示しています。$/ : /The lock is for a door that opens outward\. The arrow or the words under the drawing show the room side\.$/);
      assert.doesNotMatch(page.text(tab + '-solid-note'), /矢印の先が室内側|arrow under the drawing points/);
      // What the buttons change is in the help.
      assert.match(page.need('help').textContent, lang === 'ja' ? /「真上から」「フロント側から」などの向きのボタンでは、見下ろす角度も変わります。/ : /View buttons such as From above and Faceplate side also change how steeply you look down on it\./);
    }
    assert.deepEqual(copy(page.errors), []);
  }
});

test('the words of the direction mark are 14px on screen', () => {
  for (const width of [288, 400, 520]) {
    const built = S.build({ card: 'L1', yaw: 30, pitch: 30, lang: 'ja', width });
    const words = built.items.filter(i => i.tag === 'text' && i.attrs['data-part'] === 'direction');
    assert.ok(words.length >= 1);
    for (const w of words) assert.ok(Math.abs(Number(w.attrs['font-size']) * width / S.VIEW.w - 14) < 0.05, String(w.attrs['font-size']));
  }
});

test('the leader of another part never runs over the end of the spindle (L2: the linkage, the spring; D2: the parts near the thumbturn)', () => {
  const poly = d => { const n = (d.match(/-?[\d.]+/g) || []).map(Number), out = []; for (let i = 0; i + 1 < n.length; i += 2) out.push([n[i], n[i + 1]]); return out; };
  const inside = (p, pts) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i, i += 1) { const a = pts[i], b = pts[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const over = (a, b, pts) => inside(a, pts) || inside(b, pts) || pts.some((p, i) => segCross(a, b, pts[(i + pts.length - 1) % pts.length], p));
  for (const [card, piece, own] of [['L2', 'spindle-lever-room', 'spindle'], ['D2', 'spindle-thumbturn', 'thumbturn']]) {
    for (const width of [280, 350, 518]) {
      // The first view of the card, and the views the names turn to.
      for (const a of [{ yaw: 30, pitch: 30 }, { yaw: 0, pitch: 15 }, { yaw: -30, pitch: 20 }]) {
        const built = S.build({ card, width, ...a });
        const faces = built.items.filter(i => i.attrs['data-part'] === piece && i.attrs['data-face'] && i.attrs['data-faded'] !== 'true').map(i => poly(i.attrs.d));
        assert.ok(faces.length, card + ' ' + JSON.stringify(a));
        for (const line of built.items.filter(i => i.attrs['data-part'] === 'badge')) {
          const name = line.attrs['data-name'];
          if (name === own) continue;
          const dot = built.items.find(i => i.attrs['data-part'] === 'leader-dot' && i.attrs['data-name'] === name);
          const from = [line.attrs.cx, line.attrs.cy], to = [dot.attrs.cx, dot.attrs.cy];
          for (const f of faces) assert.equal(over(from, to, f), false, card + ' ' + width + ' ' + JSON.stringify(a) + ' ' + name);
        }
      }
    }
  }
});

test('the sentence on the finger under the 3D view is for touch screens only', () => {
  const css = read('css/solid.css').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.match(css, /@media \(hover:hover\) and \(pointer:fine\)\{\.solid-touch\{display:none\}\}/);
  assert.match(css, /@media print\{\.solid-touch\{display:none\}\}/);
});

// ---- Cards 1 straight from above: drawn larger.
// The extent of the faces and lines of the solid (not the direction mark).
const extentOf = built => {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const it of built.items) {
    if (it.tag !== 'path' || String(it.attrs['data-part']).startsWith('direction')) continue;
    const nums = String(it.attrs.d).match(/-?\d+(\.\d+)?/g).map(Number);
    for (let i = 0; i + 1 < nums.length; i += 2) { x0 = Math.min(x0, nums[i]); x1 = Math.max(x1, nums[i]); y0 = Math.min(y0, nums[i + 1]); y1 = Math.max(y1, nums[i + 1]); }
  }
  return { x0, x1, y0, y1, w: x1 - x0, h: y1 - y0 };
};
test('cards 1 draw 「真上から」 1.3 times as large, inside the frame; every other view, and cards 2 always, keep the scale of 150', () => {
  assert.equal(S.ZOOM.top, 1.3);
  assert.equal(S.FRAME.scale, 150);
  // Only the view 「真上から」 of cards 1 settles larger.
  for (const tab of ['latch', 'deadbolt']) {
    assert.equal(S.zoomOf({ tab, kind: 'solid', ...PRESETS.top }), 1.3, tab);
    for (const a of ALL.filter(v => !(v.yaw === 0 && v.pitch === 90))) assert.equal(S.zoomOf({ tab, kind: 'solid', ...a }), 1, tab + JSON.stringify(a));
    for (const a of ALL) assert.equal(S.zoomOf({ tab, kind: 'parts', ...a }), 1, tab + JSON.stringify(a));
  }
  for (const card of ['L1', 'D1']) {
    const usual = extentOf(S.build({ card, ...PRESETS.top, width: 300 }));
    const large = extentOf(S.build({ card, ...PRESETS.top, width: 300, zoom: 1.3 }));
    assert.ok(close(large.w / usual.w, 1.3, 0.01) && close(large.h / usual.h, 1.3, 0.01), card);
    // Inside the frame: 12 units from the left and right edges (no numbers
    // in cards 1), above the band, around the same center.
    assert.ok(large.x0 >= 12 && large.x1 <= S.VIEW.w - 12 && large.y0 >= 4 && large.y1 <= S.VIEW.h - S.FRAME.band - 4, card + ' ' + JSON.stringify(large));
    assert.ok(close((large.y0 + large.y1) / 2, S.FRAME.cy, 1), card);
  }
  // Cards 2 ignore it (their numbers stand in the columns).
  assert.equal(JSON.stringify(S.build({ card: 'L2', ...PRESETS.top, width: 300, zoom: 1.3 }).items), JSON.stringify(S.build({ card: 'L2', ...PRESETS.top, width: 300 }).items));
});

test('on the way to 「真上から」 and back, the size changes with the turn, and no frame takes the solid out of its frame', () => {
  const ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const yawDiff = (to, from) => ((((to - from) % 360) + 540) % 360) - 180;
  let frames = 0;
  for (const card of ['L1', 'D1']) {
    for (const a of ALL.filter(v => v.yaw % 30 === 0 && v.pitch % 15 === 0)) {
      for (const [from, to, z0, z1] of [[a, PRESETS.top, 1, 1.3], [PRESETS.top, a, 1.3, 1]]) {
        const turn = yawDiff(to.yaw, from.yaw), lift = to.pitch - from.pitch;
        for (let k = 0; k <= 10; k += 1) {
          const p = ease(k / 10);
          const e = extentOf(S.build({ card, yaw: from.yaw + turn * p, pitch: from.pitch + lift * p, zoom: z0 + (z1 - z0) * p, width: 300 }));
          assert.ok(e.x0 >= 12 - 1e-6 && e.x1 <= S.VIEW.w - 12 + 1e-6 && e.y0 >= -1e-6 && e.y1 <= S.VIEW.h - S.FRAME.band + 1e-6, card + ' ' + JSON.stringify([from, to, k, e]));
          frames += 1;
        }
      }
    }
  }
  assert.ok(frames > 4000, String(frames));
});

test('the page: 「真上から」 grows the drawing with its turn; a drag, a key or another button takes it back to the usual size', () => {
  for (const tab of ['latch', 'deadbolt']) {
    const page = boot({ lang: 'ja', hash: '#' + tab });
    const svg = view(page, tab, 'solid'), width = () => extentOf({ items: svg.querySelectorAll('[data-part="solid"] path').map(n => ({ tag: 'path', attrs: { d: n.getAttribute('d'), 'data-part': n.getAttribute('data-part') } })) }).w;
    const usual = extentOf(S.build({ tab, kind: 'solid', ...PRESETS.top, width: 300 })).w;
    page.click(tab + '-solid-btn-top');
    page.tick(225);
    // Half way through the turn, the size is on its way.
    const mid = width();
    page.settle();
    assert.ok(close(width(), usual * 1.3, 1), tab + ' ' + width());
    assert.deepEqual(pressed(page, tab), ['top']);
    assert.ok(mid > 0 && mid !== width());
    // A key from there: the usual size again (after its short change).
    page.key(tab + '-solid-view', 'ArrowUp');
    page.settle();
    assert.ok(close(width(), extentOf(S.build({ tab, kind: 'solid', yaw: 0, pitch: 75, width: 300 })).w, 1), tab + ' after a key');
    page.key(tab + '-solid-view', 'ArrowDown');
    page.settle();
    assert.ok(close(width(), usual * 1.3, 1), tab + ' back to the top by a key');
    // A drag leaves it: the usual size while it is dragged, and after.
    const p = (type, x, y) => page.pointer(tab + '-solid-view', type, { clientX: x, clientY: y });
    p('pointerdown', 100, 100); p('pointermove', 160, 100);
    page.settle();
    p('pointerup', 160, 100);
    page.settle();
    const other = extentOf(S.build({ tab, kind: 'solid', ...S.normalize({ yaw: 330, pitch: 90 }), width: 300 })).w;
    assert.ok(close(width(), other, 1.5), tab + ' after a drag ' + width() + ' ' + other);
    // Another button turns it back to the usual size.
    page.click(tab + '-solid-btn-top');
    page.settle();
    page.click(tab + '-solid-btn-oblique');
    page.settle();
    assert.ok(close(width(), extentOf(S.build({ tab, kind: 'solid', ...PRESETS.oblique, width: 300 })).w, 1), tab + ' oblique');
    // The scene opens it at its size at once; with reduced motion, a press does too.
    page.hash('#' + tab + '-solid-top');
    assert.ok(close(width(), usual * 1.3, 1), tab + ' scene');
    const quiet = boot({ lang: 'en', hash: '#' + tab, reduce: true });
    quiet.click(tab + '-solid-btn-top');
    assert.equal(quiet.pending.frames, 0);
    const qsvg = view(quiet, tab, 'solid');
    assert.ok(close(extentOf({ items: qsvg.querySelectorAll('[data-part="solid"] path').map(n => ({ tag: 'path', attrs: { d: n.getAttribute('d'), 'data-part': n.getAttribute('data-part') } })) }).w, usual * 1.3, 1), tab + ' reduced motion');
    // Cards 2 never grow, even straight from above.
    for (let i = 0; i < 4; i += 1) page.key(tab + '-parts-view', 'ArrowDown');
    page.settle();
    const psvg = view(page, tab, 'parts');
    const pw = extentOf({ items: psvg.querySelectorAll('[data-part="solid"] path').filter(n => !/^(pick|badge|leader)/.test(String(n.getAttribute('data-part')))).map(n => ({ tag: 'path', attrs: { d: n.getAttribute('d'), 'data-part': n.getAttribute('data-part') } })) }).w;
    assert.ok(pw <= usual * 1.05 + 40, tab + ' cards 2 ' + pw);
    assert.deepEqual(copy(page.errors.concat(quiet.errors)), []);
  }
});

test('the bolts of the 3D view: the deadbolt about a fifth of the height of the case, the latch bolt a little lower; what is seen from above stays', () => {
  const M = C.MODEL, out = piecesById({ swing: 'out' });
  const size = (p, k) => p.bbox.max[k] - p.bbox.min[k], mid = (p, k) => (p.bbox.min[k] + p.bbox.max[k]) / 2;
  const caseHeight = S.CASE.max[1] - S.CASE.min[1];
  // The deadbolt is about a fifth of the case (a plate, not a tall bar), higher than thick.
  assert.ok(close(size(out.deadbolt, 1), 0.52, 1e-9) && close(size(out['deadbolt-inner'], 1), 0.52, 1e-9));
  assert.ok(size(out.deadbolt, 1) / caseHeight >= 0.18 && size(out.deadbolt, 1) / caseHeight <= 0.22);
  assert.ok(size(out.deadbolt, 1) > M.deadboltThick);
  // The latch bolt a little lower than the deadbolt.
  assert.ok(close(size(out['latch-bolt'], 1), 0.46, 1e-9));
  assert.ok(size(out['latch-bolt'], 1) < size(out.deadbolt, 1));
  // Unchanged: how far they come out and how thick they are (the view from
  // above and the 2D sections), and the heights of their centers (the spindles).
  assert.ok(close(out.deadbolt.bbox.max[0], M.deadboltOut) && close(size(out.deadbolt, 2), M.deadboltThick));
  assert.ok(close(out['latch-bolt'].bbox.max[0], M.latchOut) && close(size(out['latch-bolt'], 2), M.latchThick));
  assert.ok(close(mid(out.deadbolt, 1), -0.60) && close(mid(out['latch-bolt'], 1), 0.60));
  // The view from straight above draws the bolts as before: the same outline in x and z.
  const top = S.build({ card: 'D1', yaw: 0, pitch: 90, width: 300 });
  assert.ok(top.items.some(i => i.attrs['data-part'] === 'deadbolt'));
  // The points of the names of the bevel and the flat side are on their faces.
  const bevel = S.PARTS.latch.find(p => p.id === 'bevel').key[0].at, flat = S.PARTS.latch.find(p => p.id === 'flat').key[0].at;
  for (const at of [bevel, flat]) assert.ok(at[1] > out['latch-bolt'].bbox.min[1] && at[1] < out['latch-bolt'].bbox.max[1], JSON.stringify(at));
});
