'use strict';
// A push on the bevel from the side (marks.force 'side' of section.js) is
// drawn as a flat plate: a long rectangle in the gap, against the edge of
// the door (the face of the faceplate), that comes from the outside and
// ends on the bevel of the latch bolt. It passes through nothing: not the
// door, the faceplate, the frame, the strike, its lip or the latch bolt.
// No arrow is drawn with it, and only the word 板 (Thin plate) names it,
// with a leader and a dot like any other name (tests/plate-name.test.cjs).
// marks.insert draws it back the way it came; once the door has
// opened it stays in fine dots where it was. Checked on the figures as
// they are drawn, by their coordinates. (The cards of 「トイレのドア」 that
// move it: tests/toilet-plate.test.cjs.)
const test = require('node:test');
const assert = require('node:assert/strict');
const { load, svgIn, boot, copy } = require('./harness.cjs');

const win = load(['core.js', 'draw.js', 'section.js']);
const C = win.LatchCore, D = win.LatchDiagrams, S = win.LatchSection, G = S.GEOMETRY, M = C.MODEL;
let count = 0;
const fresh = () => svgIn(win, 'push-plate-' + (++count));
const num = (node, name) => Number(node.getAttribute(name));
const row = over => Object.assign({ cut: 'latch', swing: 'in', mount: 'correct', gap: 0, latch: 1, deadbolt: 0, pin: 'none', strike: 'fit', marks: { force: 'side' } }, over);
const pointsOf = d => [...String(d).matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(m => [Number(m[1]), Number(m[2])]);
const boxOf = pts => ({ x0: Math.min(...pts.map(p => p[0])), y0: Math.min(...pts.map(p => p[1])), x1: Math.max(...pts.map(p => p[0])), y1: Math.max(...pts.map(p => p[1])) });
const rectOf = r => ({ x0: num(r, 'x'), y0: num(r, 'y'), x1: num(r, 'x') + num(r, 'width'), y1: num(r, 'y') + num(r, 'height') });
// Do two boxes share more than an edge?
const meets = (a, b) => a.x0 < b.x1 - 0.05 && b.x0 < a.x1 - 0.05 && a.y0 < b.y1 - 0.05 && b.y0 < a.y1 - 0.05;
function inPoly(p, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}
// How far a point is from a segment.
function toLine(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(a[0] + t * dx - p[0], a[1] + t * dy - p[1]);
}
// The plate of a figure: its box (cut at the box of its row, as the figure
// is), the end toward the latch bolt, and whether it is in fine dots.
function plateOf(svg) {
  const force = svg.querySelector('[data-part="force"][data-force="side"]');
  if (!force) return null;
  const solid = force.querySelector('[data-part="force-plate"]'), dots = force.querySelector('[data-part="force-before"]');
  const node = solid || dots, box = boxOf(pointsOf(node.getAttribute('d')));
  const clip = rectOf(svg.querySelector('clipPath rect'));
  // It comes from the outside: up in every section.
  return { force, node, solid: Boolean(solid), end: box.y1, box: { x0: box.x0, y0: Math.max(box.y0, clip.y0), x1: box.x1, y1: box.y1 }, from: box.y0, clip };
}
// The plate against the parts of its row: in the gap, through nothing.
function checkPlate(svg, at) {
  const P = plateOf(svg), r = svg.querySelector('[data-part="row"]');
  const door = rectOf(r.querySelector('[data-part="door"]')), edge = door.x1;
  // Against the edge of the door, PLATE.thick wide.
  const scale = (door.y1 - door.y0) / M.door;
  assert.ok(Math.abs(P.box.x0 - edge) < 0.02, at + ': against the edge of the door');
  assert.ok(Math.abs(P.box.x1 - P.box.x0 - S.PLATE.thick * scale) < 0.02, at + ': its thickness');
  // From the outside (it runs out of the row at the top).
  assert.ok(P.from < P.clip.y0, at + ': from the outside');
  // Through nothing. (The door that has opened has moved off; the plate in
  // fine dots lies where the door was.)
  if (P.solid) assert.ok(!meets(P.box, door), at + ': the door');
  for (const f of r.querySelectorAll('[data-part="faceplate"] rect')) if (P.solid) assert.ok(!meets(P.box, rectOf(f)), at + ': the faceplate');
  const frame = r.querySelector('[data-part="frame"]');
  if (frame) {
    const F = rectOf(frame);
    assert.ok(!meets(P.box, F), at + ': the frame');
    // Inside the gap: short of the face of the strike, with room to spare.
    assert.ok(P.box.x1 < F.x0 - (F.x0 - edge) / 2, at + ': inside the gap');
    for (const s of r.querySelectorAll('[data-part="strike"] rect')) assert.ok(!meets(P.box, rectOf(s)), at + ': the strike');
    const lip = r.querySelector('[data-part="lip"]');
    if (lip) assert.ok(!meets(P.box, boxOf(pointsOf(lip.getAttribute('d')))), at + ': the lip');
    assert.equal(r.querySelector('[data-part="door-stop"]') === null, true, at + ': a figure with the plate leaves the door stop out');
  }
  // Not through the latch bolt: the corners of its end are not inside the bolt.
  if (P.solid) {
    const bolt = pointsOf(r.querySelector('[data-part="latch"] > path').getAttribute('d'));
    for (const x of [P.box.x0 + 0.4, (P.box.x0 + P.box.x1) / 2, P.box.x1 - 0.4]) assert.ok(!inPoly([x, P.end - 0.4], bolt), at + ': the latch bolt');
    // Its end on the line of the bevel, at the edge of the door.
    const bevel = r.querySelector('[data-part="bevel-face"]');
    const d = toLine([edge, P.end], [num(bevel, 'x1'), num(bevel, 'y1')], [num(bevel, 'x2'), num(bevel, 'y2')]);
    assert.ok(d < 0.05, at + ': the end of the plate is ' + d.toFixed(2) + ' from the bevel');
  }
  // Nothing else is drawn with it: no arrow, no line.
  assert.equal(P.force.querySelectorAll('polygon, line, circle').length, 0, at);
  assert.equal(P.force.getAttribute('data-from'), 'outside', at);
  return P;
}
function drawn(opts) {
  const svg = fresh();
  S.draw(svg, Object.assign({ lang: 'ja', frame: true, names: 'all', travel: 0 }, opts));
  return svg;
}

test('the plate lies in the gap against the edge of the door and ends on the bevel, wherever the latch bolt is (1, 0.7, 0.3, 0)', () => {
  for (const latch of [1, 0.7, 0.3, 0]) {
    for (const [name, opts] of [['latch', { view: 'latch', rows: [row({ latch })] }], ['latch moving', { view: 'latch', travel: 0.9, rows: [row({ latch })] }],
      ['shut case', { view: 'case', rows: [row({ latch, pin: 'pressed' })] }], ['open case', { view: 'case', frame: false, rows: [row({ latch, pin: 'free', pinMoves: true })] }]]) {
      const svg = drawn(opts), at = name + ' ' + latch, R = S.layout(Object.assign({ frame: true, travel: 0 }, opts)).rows[0];
      const P = checkPlate(svg, at);
      // Where the slope crosses the face of the faceplate: at the outer edge
      // of a bolt that is out, at its far edge once it is all the way in.
      const want = G.bolt.y0 + (G.bolt.y1 - G.bolt.y0) * (1 - latch);
      assert.ok(Math.abs(P.end - R.Y(want)) < 0.02, at + ' ' + P.end + ' / ' + R.Y(want));
      // The paint of the plate (its bright fill and its darker edge): in gray
      // 40 or more from the latch bolt, the faceplate and the white gap.
      const fill = P.node.getAttribute('fill');
      assert.equal(fill, D.MATERIALS.push.fill, at);
      assert.equal(P.node.getAttribute('stroke'), D.MATERIALS.push.edge, at);
      for (const other of [D.MATERIALS.latch.fill, D.MATERIALS.plate.fill, '#ffffff']) assert.ok(Math.abs(D.luma(fill) - D.luma(other)) >= 40, at + ' ' + other);
    }
  }
});

test('on a side that is not the bevel the plate stops on the flat side: a latch bolt fitted backward, a door that opens outward', () => {
  for (const over of [{ mount: 'reversed' }, { swing: 'out' }]) {
    const opts = { view: 'latch', names: 'none', rows: [row(over)] }, svg = drawn(opts), at = JSON.stringify(over);
    const P = plateOf(svg), r = svg.querySelector('[data-part="row"]'), door = rectOf(r.querySelector('[data-part="door"]'));
    assert.ok(Math.abs(P.box.x0 - door.x1) < 0.02, at);
    const flat = r.querySelector('[data-part="flat"]');
    // The end of the plate is level with the flat side (it rests on it).
    const pts = pointsOf(P.node.getAttribute('d')), ys = pts.map(p => p[1]);
    const end = Math.max(...ys);
    assert.ok(Math.abs(end - num(flat, 'y1')) < 0.02, at + ' ' + end + ' / ' + num(flat, 'y1'));
    assert.equal(flat.getAttribute('data-side'), 'outside', at);
  }
});

test('marks.insert draws the plate back the way it came, and its word comes only once it is in', () => {
  const ends = [0, 0.25, 0.5, 0.75, 1].map(insert => {
    const svg = drawn({ view: 'latch', travel: 0.9, rows: [row({ marks: { force: 'side', insert } })] });
    const P = checkInsert(svg, insert);
    return P.end;
  });
  function checkInsert(svg, insert) {
    const P = plateOf(svg), r = svg.querySelector('[data-part="row"]'), door = rectOf(r.querySelector('[data-part="door"]'));
    assert.ok(P.solid && Math.abs(P.box.x0 - door.x1) < 0.02, String(insert));
    assert.equal(svg.querySelectorAll('[data-part="force-text"]').length, insert >= 1 ? 1 : 0, String(insert));
    assert.equal(P.force.querySelectorAll('polygon, line').length, 0, String(insert));
    return P;
  }
  // Each step further in (down, toward the room), by the same amount; in, it ends on the bevel.
  for (let i = 1; i < ends.length; i += 1) assert.ok(ends[i] > ends[i - 1] + 1, ends.join(' '));
  assert.ok(Math.abs((ends[4] - ends[3]) - (ends[1] - ends[0])) < 0.02, ends.join(' '));
  const R = S.layout({ view: 'latch', frame: true, travel: 0.9, rows: [row({})] }).rows[0];
  assert.ok(Math.abs(ends[4] - R.Y(G.bolt.y0)) < 0.02);
  // Before it has gone in at all, its end is outside the door.
  assert.ok(ends[0] < R.Y(0), ends[0] + ' / ' + R.Y(0));
  // Values out of range are kept in range.
  const over = drawn({ view: 'latch', travel: 0.9, rows: [row({ marks: { force: 'side', insert: 3 } })] });
  assert.ok(Math.abs(plateOf(over).end - ends[4]) < 0.02);
});

test('once the door has opened the plate stays where it was, in fine dots; while the door is shut it is solid', () => {
  const opts = gap => ({ view: 'latch', travel: 0.9, rows: [row({ gap, latch: 0.3, marks: { force: 'side', opened: true } })] });
  const shut = drawn(opts(0)), open = drawn(opts(0.55));
  const A = checkPlate(shut, 'shut'), B = checkPlate(open, 'opened');
  assert.equal(A.solid, true);
  assert.equal(A.force.getAttribute('data-over'), 'false');
  assert.equal(B.solid, false);
  assert.equal(B.force.getAttribute('data-over'), 'true');
  assert.equal(B.force.children.length, 1);
  assert.equal(B.node.getAttribute('fill'), 'none');
  assert.equal(B.node.getAttribute('stroke-dasharray'), D.LINE.before.dash);
  // The same place as just before the door moved.
  assert.deepEqual([B.box.x0, B.box.x1, B.end], [A.box.x0, A.box.x1, A.end]);
  // Without the mark of a door that has opened, the plate rides with the door.
  const riding = drawn({ view: 'latch', travel: 0.9, rows: [row({ gap: 0.2, latch: 0.3 })] });
  assert.ok(plateOf(riding).solid && plateOf(riding).end > A.end + 1);
});

test('the word: 板 or Thin plate by the plate, one text on a white card; none where only the guard pin or nothing is named', () => {
  const figures = {
    latch: { view: 'latch', rows: [row({})] },
    'latch with the guard pin': { view: 'latch', rows: [row({ pin: 'pressed', marks: { force: 'side', pinNote: '受座の面で止まる' } })] },
    'toilet door': { view: 'latch', travel: 0.9, sides: { outside: '外側', room: '内側（個室の中）' }, rows: [row({ marks: { force: 'side', privacy: ['使用中', 'Occupied'] } })] },
    'shut case': { view: 'case', rows: [row({ pin: 'pressed' })] }
  };
  for (const [name, opts] of Object.entries(figures)) {
    for (const lang of ['ja', 'en']) {
      const svg = drawn(Object.assign({ lang }, opts)), at = name + ' ' + lang, P = plateOf(svg);
      const words = svg.querySelectorAll('[data-part="force-text"]');
      assert.deepEqual(words.map(t => t.textContent), [lang === 'ja' ? '板' : 'Thin plate'], at);
      const card = rectOf(svg.querySelector('[data-part="force-text-card"] rect'));
      const R = S.layout(Object.assign({ frame: true, travel: 0 }, opts)).rows[0];
      if (name === 'shut case') {
        // The still lock case: in the line of names over the row (not in
        // the opening of the strike), over the plate.
        assert.ok(card.y1 <= P.clip.y0, at + ': over the row');
        assert.ok(card.x0 < P.box.x1 && card.x1 > P.box.x0 - 0.2 * R.s, at + ': over the plate');
      } else {
        // Beside the plate, on the door (within 0.2 of the thickness of the door), level with the part of it in the row.
        const beside = P.box.x0 - card.x1;
        assert.ok(beside > 0 && beside <= 0.2 * R.s, at + ' ' + beside);
        assert.ok(card.y0 >= P.clip.y0 && card.y1 <= P.clip.y1, at + ': inside the row');
        assert.ok(card.y0 < P.end + 0.2 * R.s, at + ': level with the plate');
      }
      // Inside the figure; not over the plate, the strike plate, the lip or the bolt.
      assert.ok(card.x0 >= 0 && card.x1 <= 360, at);
      assert.ok(!meets(card, P.box), at + ': over the plate');
      const r = svg.querySelector('[data-part="row"]');
      // (The strike plate as far as the row shows it: it is cut at the box of the row.)
      for (const s of r.querySelectorAll('[data-part="strike"] rect')) assert.ok(!meets(card, Object.assign(rectOf(s), { y0: Math.max(rectOf(s).y0, P.clip.y0) })), at + ': over the strike plate');
      assert.ok(!meets(card, boxOf(pointsOf(r.querySelector('[data-part="lip"]').getAttribute('d')))), at + ': over the lip');
      const bolt = pointsOf(r.querySelector('[data-part="latch"] > path').getAttribute('d'));
      for (const p of [[card.x0, card.y0], [card.x1, card.y0], [card.x0, card.y1], [card.x1, card.y1]]) assert.ok(!inPoly(p, bolt), at + ': over the latch bolt');
      // Not over a name, the title of the row or the words of a side.
      const texts = svg.querySelectorAll('[data-part="name-card"], [data-part="side-text"] rect, [data-part="pin-note-card"]').map(rectOf);
      for (const t of texts) assert.ok(!meets(card, t), at + ': over other words at ' + JSON.stringify(t));
      const title = svg.querySelector('[data-part="row-title"]');
      if (title) assert.ok(card.y0 > num(title, 'y'), at + ': under the title of the row');
      // No leader of a name runs through it.
      for (const g of svg.querySelectorAll('[data-part$="-label"]')) {
        const l = g.querySelectorAll('line')[1];
        if (!l) continue;
        for (let k = 0; k <= 60; k += 1) {
          const x = num(l, 'x1') + (num(l, 'x2') - num(l, 'x1')) * k / 60, y = num(l, 'y1') + (num(l, 'y2') - num(l, 'y1')) * k / 60;
          assert.ok(!(x > card.x0 && x < card.x1 && y > card.y0 && y < card.y1), at + ': the leader of ' + g.getAttribute('data-name'));
        }
      }
    }
  }
  // names 'pin' (the later figures of 座学12): the plate without its word.
  for (const frame of [true, false]) {
    const svg = drawn({ view: 'case', frame, names: 'pin', rows: [row({ pin: frame ? 'pressed' : 'free', latch: frame ? 1 : 0, pinMoves: !frame })] });
    assert.ok(plateOf(svg).solid, String(frame));
    assert.equal(svg.querySelectorAll('[data-part="force-text"], [data-part="force-text-card"]').length, 0, String(frame));
    assert.deepEqual(svg.querySelectorAll('[data-part$="-label"]').map(g => g.getAttribute('data-name')), ['pin'], String(frame));
  }
  // names 'none' (the second and third figures of 座学14): the plate without its word.
  const bare = drawn({ view: 'latch', names: 'none', rows: [row({})] });
  assert.ok(plateOf(bare).solid);
  assert.equal(bare.querySelectorAll('[data-part="force-text"], [data-part="force-text-card"]').length, 0);
});

test('no plate without the mark, on a row of the deadbolt, or in the figure of the door stop', () => {
  assert.equal(drawn({ view: 'latch', rows: [row({ marks: {} })] }).querySelector('[data-part="force"]') === null, true);
  assert.equal(drawn({ view: 'case', rows: [row({ cut: 'deadbolt', deadbolt: 1 })] }).querySelector('[data-part="force"]') === null, true);
  assert.equal(drawn({ view: 'edge', rows: [row({ marks: { viewer: true } })] }).querySelector('[data-part="force"]') === null, true);
});

test('on the page: every figure with a push shows the plate in the gap, through nothing, in both languages (座学10・12・14, 「トイレのドア」5・6)', () => {
  const SCENES = ['theory-10', 'theory-12', 'theory-14', 'toilet-push-start', 'push-inswing-retracted', 'push-inswing', 'toilet-ways-start', 'two-ways-push', 'two-ways-emergency'];
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, reduce: true });
    const seen = {};
    for (const scene of SCENES) {
      page.hash('#' + scene);
      const shown = page.need('app').querySelectorAll('svg').filter(v => v.querySelector('[data-part="row"]') && v.querySelector('[data-part="force"][data-force="side"]') && v.closest('.panel') && !v.closest('.panel').hidden);
      for (const svg of shown) {
        checkPlate(svg, lang + ' #' + scene + ' ' + svg.id);
        seen[svg.id] = (seen[svg.id] || 0) + 1;
        // Only this word names it.
        const words = svg.querySelectorAll('[data-part="force-text"]').map(t => t.textContent);
        assert.ok(words.length <= 1 && words.every(w => w === (lang === 'ja' ? '板' : 'Thin plate')), lang + ' ' + svg.id + ' ' + words);
        // With the plate there is no arrow, and no line but the leader of its name.
        assert.equal(svg.querySelectorAll('[data-part="force"] polygon, [data-part="force"] line').length, 0, lang + ' ' + svg.id);
      }
    }
    // 座学10, the two pushes of 座学12, the three figures of 座学14, and the two cards of the toilet door.
    for (const id of ['learn-10-push', 'learn-12-pressed-side', 'learn-12-free-side', 'learn-14-fit', 'learn-14-large', 'learn-14-offset', 'toilet-push-fig', 'toilet-ways-fig']) assert.ok(seen[id] >= 1, lang + ' ' + id);
    // 座学12: the plate is named in the first figure; 座学15 has none.
    assert.equal(page.need('learn-12-pressed-side').querySelectorAll('[data-part="force-text"]').length, 1, lang);
    assert.equal(page.need('learn-12-free-side').querySelectorAll('[data-part="force-text"]').length, 0, lang);
    assert.equal(page.need('learn-15-stop').querySelector('[data-part="force"]') === null, true, lang);
    for (const id of ['learn-12-pressed-handle', 'learn-12-free-handle']) assert.equal(page.need(id).querySelector('[data-part="force"]') === null, true, lang + ' ' + id);
    // The lessons say what the long bar is, and nothing of the plate itself.
    const ten = page.need('card-theory-10').textContent;
    assert.ok(ten.includes(lang === 'ja' ? '図の「板」は、扉の端に沿って隙間にある、まっすぐな薄い板です。' : 'The “Thin plate” in the drawing is a straight thin plate in the gap, lying along the door edge.'), lang);
    assert.ok(ten.includes(lang === 'ja' ? '板の作り方や使い方は扱いません。' : 'It does not deal with how to make or use such a plate.'), lang);
    assert.doesNotMatch(page.need('panel-learn').textContent, lang === 'ja' ? /押す力の向き|矢印は、押す力/ : /direction of the pushing force|arrow of a push/i, lang);
    assert.deepEqual(copy(page.errors), []);
  }
});
