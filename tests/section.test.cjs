'use strict';
// The sections of the door edge (F1, F1', F6), drawn by section.js with the
// options the tabs pass. The strip of the controls (F8) is in strip.test.cjs.
const test = require('node:test');
const assert = require('node:assert/strict');
const { load, svgIn, serialize } = require('./harness.cjs');

const win = load(['core.js', 'draw.js', 'section.js']);
const C = win.LatchCore, D = win.LatchDiagrams, S = win.LatchSection, G = S.GEOMETRY;
let count = 0;
const fresh = () => svgIn(win, 'section-test-' + (++count));
const num = (node, name) => Number(node.getAttribute(name));
const row = over => Object.assign({ cut: 'latch', swing: 'out', mount: 'correct', gap: 0, latch: 1, deadbolt: 0, pin: 'none', strike: 'fit', marks: {} }, over);

// The figures as the tabs ask for them.
const CASES = {
  'door M6': { view: 'edge', pick: null, rows: [row({ title: 'ラッチボルトの高さ', deadbolt: 1 }), row({ title: 'デッドボルトの高さ', cut: 'deadbolt', deadbolt: 1 })] },
  'latch L3': { view: 'case', rows: [row({ gap: 0.6, latch: 0.55, marks: { closing: true } })] },
  'latch L4': { view: 'case', rows: [row({ gap: 0.9, marks: { link: { from: 'spindle', active: false }, tags: [{ text: 'レバーハンドルを離すと、バネで出る' }] } })] },
  'latch L5': { view: 'edge', rows: [row({ title: '内開き', swing: 'in', gap: 1, marks: { closing: true } }), row({ title: '外開き', gap: 1, marks: { closing: true } })] },
  'latch L6': { view: 'edge', rows: [row({ title: '正しい向き', marks: { closing: true, tags: [{ text: '仮締まり' }] } }), row({ title: '逆向き', mount: 'reversed', gap: 0.8665, marks: { closing: true, hit: 'strike' } })] },
  'deadbolt D5': { view: 'case', rows: [row({ title: 'ラッチボルトの高さ', deadbolt: 0, marks: { link: { from: 'spindle', active: false } } }),
    row({ title: 'デッドボルトの高さ', cut: 'deadbolt', deadbolt: 0, marks: { link: { from: 'key', active: true } } })] },
  'deadbolt D6': { view: 'case', rows: [row({ title: 'ラッチボルトの高さ', gap: 0.65, latch: 0.8, deadbolt: 1, marks: { closing: true } }),
    row({ title: 'デッドボルトの高さ', cut: 'deadbolt', gap: 0.65, deadbolt: 1, marks: { closing: true, hit: 'frame' } })] },
  'toilet T5': { view: 'latch', rows: [row({ swing: 'in', gap: 0.35, latch: 0.3, marks: { privacy: ['使用中', 'Occupied'], force: 'side', closing: false } })] },
  '座学10': { view: 'latch', travel: 0, rows: [row({ title: '内開きの扉（閉めた状態）', swing: 'in', marks: { force: 'side' } })] },
  // (The first of the four figures of 座学12 names the parts; the other three, as this one, only the guard pin.)
  '座学12': { view: 'case', frame: false, travel: 0, names: 'pin', rows: [row({ title: '押されていない×斜面に沿って押し込む', swing: 'in', pin: 'free', latch: 0, pinMoves: true, marks: { force: 'side', tags: [{ text: 'ガードピンといっしょに押し込まれる', at: 'latch' }] } })] },
  // The door shut in its frame: the face of the strike holds the guard pin in (a still figure of the lock case).
  '座学12 押されている': { view: 'case', frame: true, travel: 0, rows: [row({ title: '受座の面で押されている×斜面に沿って押し込む', swing: 'in', pin: 'pressed', marks: { force: 'side', tags: [{ text: '動かない', at: 'latch', tone: 'safe' }] } })] },
  '座学11': { view: 'case', frame: false, travel: 0, rows: [row({ title: '扉を開けた状態', swing: 'in', pin: 'free' })] },
  '座学14': { view: 'latch', travel: 0, rows: [row({ title: '大きすぎる穴', swing: 'in', pin: 'free', strike: 'large', marks: { force: 'side', tags: [{ text: '押し込まれる', at: 'latch' }] } })] },
  '座学15': { view: 'edge', travel: 0, rows: [row({ title: '内開きの扉（閉めた状態）', swing: 'in', marks: { viewer: true } })] }
};
function draw(name, lang, over) {
  const svg = fresh();
  S.draw(svg, Object.assign({ lang: lang || 'ja', title: name, desc: name, frame: true, names: 'all' }, CASES[name], over || {}));
  return svg;
}
const texts = svg => svg.querySelectorAll('text');

test('every figure the tabs ask for is drawn, with its name, description, rows and parts', () => {
  for (const name of Object.keys(CASES)) {
    for (const lang of ['ja', 'en']) {
      const svg = draw(name, lang);
      const [, , w, h] = svg.getAttribute('viewBox').split(' ').map(Number);
      assert.equal(w, 360, name);
      assert.ok(h >= 200 && h <= 400 + S.STRIP.h, name + ' ' + h);
      assert.equal(svg.querySelector('title').textContent, name);
      assert.equal(svg.querySelector('desc').textContent, name);
      assert.equal(svg.querySelectorAll('[data-part="row"]').length, CASES[name].rows.length, name);
      assert.equal(svg.querySelectorAll('marker').length, 0, name);
      for (const part of ['door', 'faceplate', 'case', 'edge']) assert.ok(svg.querySelector('[data-part="' + part + '"]'), name + ' ' + part);
      if (CASES[name].frame !== false) for (const part of ['frame', 'strike', 'strike-box']) assert.ok(svg.querySelector('[data-part="' + part + '"]'), name + ' ' + part);
      else assert.equal(svg.querySelector('[data-part="frame"]'), null, name);
      // Printed figures: flat fills, no gradients.
      assert.doesNotMatch(serialize(svg), /finish-|linearGradient/, name);
    }
  }
});

test('the views keep the door stop, the lock case inside and the rows as the tabs need them', () => {
  // The area round the latch bolt leaves the door stop out (T5, 座学10・14).
  assert.equal(draw('toilet T5').querySelector('[data-part="door-stop"]'), null);
  assert.ok(draw('latch L5').querySelector('[data-part="door-stop"]'));
  // Only the view of the lock case shows the spindles and the linkage.
  const d5 = draw('deadbolt D5');
  for (const part of ['spindle', 'thumbturn', 'cylinder', 'linkage', 'hub', 'link']) assert.ok(d5.querySelector('[data-part="' + part + '"]'), part);
  for (const part of ['spindle', 'linkage', 'link']) assert.equal(draw('door M6').querySelector('[data-part="' + part + '"]'), null, part);
  // The spindles cross the door: drawn as bars (a cut, a fine mesh), never as circles.
  const spindle = d5.querySelector('[data-part="spindle"]');
  assert.equal(spindle.localName, 'rect');
  assert.match(spindle.getAttribute('fill'), /pattern-mesh/);
  assert.ok(num(spindle, 'height') > num(spindle, 'width') * 4);
  // The link operated is drawn thicker.
  const links = d5.querySelectorAll('[data-part="link"]');
  assert.deepEqual(links.map(l => [l.getAttribute('data-from'), l.getAttribute('data-active')]), [['spindle', 'false'], ['key', 'true']]);
  // The row of the deadbolt has no lip.
  const rows = draw('door M6').querySelectorAll('[data-part="row"]');
  assert.ok(rows[0].querySelector('[data-part="lip"]'));
  assert.equal(rows[1].querySelector('[data-part="lip"]'), null);
});

test('the parts on each side: the bevel with the door stop, the flat side, the lip and the guard pin on the other', () => {
  for (const swing of ['out', 'in']) {
    const svg = fresh();
    S.draw(svg, { lang: 'ja', view: 'edge', travel: 0, rows: [row({ swing, pin: 'free' })] });
    const side = C.arrangement(swing);
    const sideOf = part => svg.querySelector('[data-part="' + part + '"]').getAttribute('data-side');
    assert.equal(sideOf('bevel'), side.closing, swing);
    assert.equal(sideOf('door-stop'), side.closing, swing);
    for (const part of ['flat', 'lip', 'pin']) assert.equal(sideOf(part), C.otherSide(side.closing), swing + ' ' + part);
    // The stop and the bevel are on the same side in the drawing as well.
    const stop = svg.querySelector('[data-part="door-stop"]'), bevel = svg.querySelector('[data-part="bevel-face"]');
    const stopY = num(stop, 'y') + num(stop, 'height') / 2, lipBox = svg.querySelector('[data-part="lip"]');
    const lipY = Number(lipBox.getAttribute('d').match(/M [\d.-]+ ([\d.-]+)/)[1]);
    const bevelY = Math.min(num(bevel, 'y1'), num(bevel, 'y2'));
    assert.equal(stopY < lipY, swing === 'in', swing);
    assert.equal(bevelY < lipY, swing === 'in', swing);
  }
  // A latch bolt fitted backward swaps only the bevel and the flat side.
  const svg = fresh();
  S.draw(svg, { lang: 'ja', view: 'edge', travel: 0, rows: [row({ mount: 'reversed' })] });
  assert.equal(svg.querySelector('[data-part="bevel"]').getAttribute('data-side'), 'outside');
  assert.equal(svg.querySelector('[data-part="door-stop"]').getAttribute('data-side'), 'room');
  assert.equal(svg.querySelector('[data-part="lip"]').getAttribute('data-side'), 'outside');
});

test('every row says which side is the outside (up) and the room (down)', () => {
  for (const name of Object.keys(CASES)) {
    const svg = draw(name, 'ja');
    const outside = svg.querySelectorAll('[data-part="side-text"][data-side="outside"]').map(g => num(g.querySelector('text'), 'y'));
    const room = svg.querySelectorAll('[data-part="side-text"][data-side="room"]').map(g => num(g.querySelector('text'), 'y'));
    assert.equal(outside.length, CASES[name].rows.length, name);
    assert.equal(room.length, outside.length, name);
    outside.forEach((y, i) => assert.ok(y < room[i], name));
    assert.deepEqual(svg.querySelectorAll('[data-part="side-text"] text').map(t => t.textContent).slice(0, 2), ['室外側', '室内側']);
  }
});

test('names: every planned part has a name with a leader, inside the figure, none on top of another', () => {
  for (const name of Object.keys(CASES)) {
    for (const lang of ['ja', 'en']) {
      const opts = Object.assign({ lang, frame: true, names: 'all' }, CASES[name]);
      const svg = fresh();
      S.draw(svg, opts);
      const plan = JSON.parse(JSON.stringify(S.namePlan(opts)));
      assert.ok(plan.length >= (opts.names === 'pin' ? 1 : 3), name);
      // 16 round the latch bolt, with the door open, and in a still figure of the lock case (座学12).
      const size = opts.view === 'latch' || opts.frame === false || (opts.view === 'case' && opts.travel === 0) ? 16 : 15;
      const boxes = [];
      const labels = svg.querySelectorAll('[data-part$="-label"]');
      assert.deepEqual(labels.map(l => l.getAttribute('data-part')).sort(), plan.map(p => p[1] + '-label').sort(), name);
      for (const label of labels) {
        const p = [0, label.getAttribute('data-name')];
        assert.ok(svg.querySelector('[data-part="' + p[1] + '"]'), name + ' ' + p[1] + ' drawn');
        assert.equal(label.querySelectorAll('line').length, 2, name + ' leader');
        assert.equal(label.querySelectorAll('circle').length, 1, name + ' dot');
        const t = label.querySelector('text');
        assert.equal(Number(t.getAttribute('font-size')), size);
        const w = D.measure(t.textContent, size), x = num(t, 'x'), y = num(t, 'y');
        const left = t.getAttribute('text-anchor') === 'middle' ? x - w / 2 : x;
        assert.ok(left >= 0 && left + w <= 360, name + ' ' + lang + ' ' + p[1] + ' ' + left + ' ' + w);
        boxes.push({ part: p[1], left, right: left + w, top: y - size, bottom: y + 3 });
      }
      for (let i = 0; i < boxes.length; i += 1) {
        for (let j = i + 1; j < boxes.length; j += 1) {
          const a = boxes[i], b = boxes[j];
          const apart = a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;
          assert.ok(apart, name + ' ' + lang + ': ' + a.part + ' / ' + b.part);
        }
      }
      // The names never end in -label on anything that is not a name (the
      // narrow screen of 「ドアまわり」 hides those).
      for (const node of svg.querySelectorAll('[data-part$="-label"]')) assert.ok(node.getAttribute('data-name'), name);
    }
  }
});

test('M6: the chosen part is outlined and its name is white on black; picked and none', () => {
  for (const part of ['edge', 'faceplate', 'case', 'latch', 'deadbolt', 'strike', 'lip', 'strike-box', 'door-stop']) {
    const svg = draw('door M6', 'ja', { pick: part });
    const label = svg.querySelector('[data-part="' + part + '-label"]');
    assert.ok(label.classList.contains('is-picked'), part);
    assert.equal(label.querySelector('rect').getAttribute('fill'), D.INK);
    assert.equal(label.querySelector('text').getAttribute('fill'), D.PAPER);
    assert.equal(svg.querySelectorAll('.is-picked').length, 1);
    const picked = svg.querySelector('[data-part="picked"]');
    assert.equal(picked.getAttribute('data-name'), part);
    assert.ok(picked.querySelectorAll('[data-part="pick-line"]').length >= 1, part);
  }
  assert.equal(draw('door M6').querySelector('[data-part="picked"]'), null);
  const only = draw('door M6', 'ja', { pick: 'lip', names: 'picked' });
  assert.deepEqual(only.querySelectorAll('[data-part$="-label"]').map(n => n.getAttribute('data-part')), ['lip-label']);
  assert.equal(draw('door M6', 'ja', { names: 'none' }).querySelectorAll('[data-part$="-label"]').length, 0);
});

test('text: at least 11px when the figure is shown 280px wide, 12.9px in the grids of 座学12・14', () => {
  for (const name of Object.keys(CASES)) {
    const svg = draw(name, 'en');
    const grid = /^座学1[24]/.test(name);
    for (const t of texts(svg)) {
      const size = Number(t.getAttribute('font-size'));
      assert.ok(D.pxFor(size, 360, 280) >= 11, name + ' ' + size + ' ' + t.textContent);
      if (grid) assert.ok(D.pxFor(size, 360, 292) >= 12.9, name + ' ' + size);
    }
  }
});

test('the lines and patterns tell the parts apart in black and white', () => {
  const svg = draw('latch L3');
  const door = svg.querySelector('[data-part="door"]'), frame = svg.querySelector('[data-part="frame"]');
  assert.match(door.getAttribute('fill'), /pattern-wood/);
  assert.match(frame.getAttribute('fill'), /pattern-hatch/);
  assert.match(svg.querySelector('[data-part="bevel"]').getAttribute('fill'), /pattern-dots/);
  assert.equal(svg.querySelector('[data-part="case"]').getAttribute('stroke-dasharray'), D.LINE.case.dash);
  assert.equal(svg.querySelector('[data-part="latch-before"]').getAttribute('stroke-dasharray'), D.LINE.before.dash);
  assert.notEqual(D.LINE.case.dash, D.LINE.before.dash);
  // Neighbors in gray: the latch bolt and the plates, the deadbolt and the
  // white box; the deadbolt and the plates keep a white gap between them.
  assert.ok(Math.abs(D.luma(D.MATERIALS.latch.fill) - D.luma(D.MATERIALS.plate.fill)) >= 40);
  assert.ok(Math.abs(D.luma(D.MATERIALS.deadbolt.fill) - D.luma('#ffffff')) >= 40);
  assert.ok(G.clear > 0);
});

test('the shapes follow the shared sizes: the bolts, the opening of the strike, the guard pin', () => {
  const M = C.MODEL;
  assert.ok(Math.abs(G.bolt.y1 - G.bolt.y0 - M.latchThick) < 1e-9);
  assert.ok(Math.abs(G.strike.back - G.strike.face - M.strikePlate) < 1e-9);
  assert.ok(Math.abs(G.strike.box - G.strike.face - M.strikeBox) < 1e-9);
  // The opening that fits: the flat side runs along its edge on the side of
  // the lip, with room on the side of the bevel; the guard pin meets the plate.
  assert.equal(G.opening.fit[1], G.bolt.y1);
  assert.ok(Math.abs(G.opening.fit[0] - (G.bolt.y0 - M.strikeOpening.room)) < 1e-9);
  assert.ok(G.pin.y0 > G.opening.fit[1]);
  // Too large: wider toward the lip, in front of the guard pin.
  assert.equal(G.opening.large[0], G.opening.fit[0]);
  assert.ok(G.opening.large[1] >= G.pin.y1);
  // Moved: the same size, toward the lip, in front of the latch bolt and the pin.
  assert.ok(Math.abs((G.opening.offset[1] - G.opening.offset[0]) - (G.opening.fit[1] - G.opening.fit[0])) < 1e-9);
  assert.ok(G.opening.offset[0] <= G.bolt.y0 && G.opening.offset[1] >= G.pin.y1);
  // The lip leaves the corner of the frame 0.25 long, bent 30 degrees away from the door.
  assert.ok(Math.abs(Math.hypot(G.lip.x - M.gap, G.lip.y - M.door) - M.lip.length) < 1e-9);
  assert.ok(G.lip.x > M.gap && G.lip.y > M.door);
  // The door stop reaches over the gap.
  assert.ok(G.stop.x1 - G.stop.x0 > M.gap);
});

test('the bolts move: the latch bolt goes in flush, the guard pin goes in with it when it should', () => {
  const tipOf = (svg, part) => {
    const found = svg.querySelector('[data-part="' + part + '"]');
    const node = found.localName === 'g' ? found.querySelector('path') : found;
    const xs = node.localName === 'rect' ? [num(node, 'x') + num(node, 'width')] : [...node.getAttribute('d').matchAll(/(?:M|L) ([\d.-]+)/g)].map(m => Number(m[1]));
    return Math.max(...xs);
  };
  const L = S.layout(CASES['座学12']).rows[0];
  const shut = fresh(), pulled = fresh();
  S.draw(shut, { view: 'case', frame: false, travel: 0, rows: [row({ swing: 'in', pin: 'free' })] });
  S.draw(pulled, { view: 'case', frame: false, travel: 0, rows: [row({ swing: 'in', pin: 'free', latch: 0, pinMoves: true })] });
  const face = L.X(0);
  assert.ok(Math.abs(tipOf(pulled, 'latch') - face) < 1, 'flush');
  assert.ok(Math.abs(tipOf(shut, 'latch') - L.X(C.MODEL.latchOut)) < 1);
  assert.ok(Math.abs(tipOf(shut, 'pin') - L.X(C.MODEL.pin.free)) < 1);
  assert.ok(tipOf(pulled, 'pin') <= face + 1);
  assert.ok(pulled.querySelector('[data-part="pin-before"]'));
  // Pressed in: the tip of the pin is level with the face of the strike.
  const pressed = fresh();
  S.draw(pressed, { view: 'case', frame: false, travel: 0, rows: [row({ swing: 'in', pin: 'pressed' })] });
  assert.ok(Math.abs(tipOf(pressed, 'pin') - L.X(C.MODEL.pin.pressed)) < 1);
});

test('a push on the bevel is a flat plate in the gap, against the edge of the door, with its end on the bevel, and the word 板', () => {
  const M = C.MODEL;
  for (const name of ['toilet T5', '座学10', '座学14', '座学12', '座学12 押されている']) {
    for (const lang of ['ja', 'en']) {
      const svg = draw(name, lang);
      const force = svg.querySelector('[data-part="force"]');
      assert.ok(force, name);
      // Only the plate (on a white edge): no arrow, no line, and its word is
      // drawn over the names (one text; none where only the guard pin is named).
      assert.deepEqual(force.children.map(c => c.localName), ['path', 'path'], name);
      assert.equal(force.querySelectorAll('polygon, line').length, 0, name);
      assert.equal(force.getAttribute('data-from'), 'outside');
      assert.deepEqual(svg.querySelectorAll('[data-part="force-text"]').map(t => t.textContent), ['pin', 'none'].includes(CASES[name].names) ? [] : [lang === 'ja' ? '板' : 'Thin plate'], name);
      const plate = force.querySelector('[data-part="force-plate"]');
      const pts = [...plate.getAttribute('d').matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(m => [Number(m[1]), Number(m[2])]);
      const R = S.layout(CASES[name]).rows[0];
      // Against the edge of the door (x 0), inside the gap.
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
      assert.ok(Math.abs(Math.min(...xs) - R.X(0)) < 0.01, name);
      assert.ok(Math.max(...xs) < R.X(M.gap / 2), name);
      // It comes from the outside (up), and its end is on the line of the bevel.
      const end = Math.max(...ys), bevel = svg.querySelector('[data-part="bevel-face"]');
      const a = [num(bevel, 'x1'), num(bevel, 'y1')], b = [num(bevel, 'x2'), num(bevel, 'y2')];
      assert.ok(Math.min(...ys) < R.box[0], name + ': from the outside');
      const t = Math.max(0, Math.min(1, ((R.X(0) - a[0]) * (b[0] - a[0]) + (end - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2)));
      assert.ok(Math.hypot(a[0] + t * (b[0] - a[0]) - R.X(0), a[1] + t * (b[1] - a[1]) - end) < 0.6, name + ': the end of the plate on the bevel');
    }
  }
  // No force where none is asked for; the viewer of 座学15 has no plate and no arrow at all.
  assert.equal(draw('door M6').querySelector('[data-part="force"]'), null);
  const view = draw('座学15');
  assert.equal(view.querySelector('[data-part="force"]'), null);
  assert.ok(view.querySelector('[data-part="viewer"]'));
  assert.ok(view.querySelector('[data-part="sight-stop"]'));
});

test('the word of the plate of a push: no leader of a name crosses it, and it keeps off the strike', () => {
  // Does the segment a-b pass through the box [x0, y0, x1, y1]?
  const crosses = (b, a, c) => {
    let t0 = 0, t1 = 1;
    const dx = c[0] - a[0], dy = c[1] - a[1];
    for (const [p, q] of [[-dx, a[0] - b[0]], [dx, b[2] - a[0]], [-dy, a[1] - b[1]], [dy, b[3] - a[1]]]) {
      if (p === 0) { if (q < 0) return false; continue; }
      const t = q / p;
      if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; }
    }
    return true;
  };
  const shut = { view: 'latch', rows: [row({ swing: 'in', marks: { privacy: ['使用中', 'Occupied'], force: 'side' } })] };
  const pulled = { view: 'latch', rows: [row({ swing: 'in', latch: 0.3, marks: { privacy: ['使用中', 'Occupied'], force: 'side' } })] };
  for (const name of ['toilet T5', '座学10', '座学14', '座学12 押されている', 'shut', 'pulled']) {
    for (const lang of ['ja', 'en']) {
      const svg = name === 'shut' || name === 'pulled' ? (() => { const f = fresh(); S.draw(f, Object.assign({ lang, title: name, desc: name, frame: true, names: 'all' }, name === 'shut' ? shut : pulled)); return f; })() : draw(name, lang);
      const card = svg.querySelector('[data-part="force-text-card"] rect');
      const box = [num(card, 'x'), num(card, 'y'), num(card, 'x') + num(card, 'width'), num(card, 'y') + num(card, 'height')];
      for (const g of svg.querySelectorAll('[data-part$="-label"]')) {
        const l = g.querySelectorAll('line')[1];
        if (!l) continue;
        assert.ok(!crosses(box, [num(l, 'x1'), num(l, 'y1')], [num(l, 'x2'), num(l, 'y2')]), name + ' ' + lang + ': the leader of ' + g.getAttribute('data-name'));
      }
      // Clear of the strike plate (dark): its boxes, as far as the row shows
      // them (it is cut at the box of the row), do not meet the card.
      const clipTop = num(svg.querySelector('clipPath rect'), 'y');
      for (const plate of svg.querySelectorAll('[data-part="strike"] rect')) {
        const p = [num(plate, 'x'), Math.max(num(plate, 'y'), clipTop), num(plate, 'x') + num(plate, 'width'), num(plate, 'y') + num(plate, 'height')];
        assert.ok(!(p[0] < box[2] && box[0] < p[2] && p[1] < box[3] && box[1] < p[3]), name + ' ' + lang + ': the strike plate');
      }
      // Inside the figure.
      const vb = svg.getAttribute('viewBox').split(' ').map(Number);
      const text = svg.querySelector('[data-part="force-text"]');
      assert.ok(num(text, 'x') >= 0 && num(text, 'x') + S.wordWidth(text.textContent, num(text, 'font-size')) <= vb[2] + 1, name + ' ' + lang);
    }
  }
  // Around the latch bolt, the latch bolt is named inside the lock case
  // (a short level leader), so that the room above it stays free.
  const t5 = draw('toilet T5');
  const latch = t5.querySelector('[data-part="latch-label"]');
  assert.equal(latch.getAttribute('data-place'), 'case');
  const lead = latch.querySelectorAll('line')[1];
  assert.equal(num(lead, 'y1'), num(lead, 'y2'));
  assert.ok(num(lead, 'x2') - num(lead, 'x1') < 30);
});

test('a door that has opened shows where it was shut, in fine dots', () => {
  const opened = fresh();
  S.draw(opened, { lang: 'ja', view: 'latch', rows: [row({ swing: 'in', gap: 0.35, latch: 0.3, marks: { force: 'side', opened: true } })] });
  const before = opened.querySelector('[data-part="door-before"]');
  assert.ok(before);
  assert.equal(before.getAttribute('stroke-dasharray'), D.LINE.before.dash);
  assert.equal(before.getAttribute('fill'), 'none');
  // Drawn under the door that has moved.
  const all = opened.all();
  assert.ok(all.indexOf(before) < all.indexOf(opened.querySelector('[data-part="door-group"]')));
  // Not while the door is shut, nor without the mark.
  const shut = fresh();
  S.draw(shut, { lang: 'ja', view: 'latch', rows: [row({ swing: 'in', gap: 0, marks: { opened: true } })] });
  assert.equal(shut.querySelector('[data-part="door-before"]'), null);
  const plain = fresh();
  S.draw(plain, { lang: 'ja', view: 'latch', rows: [row({ swing: 'in', gap: 0.35, marks: {} })] });
  assert.equal(plain.querySelector('[data-part="door-before"]'), null);
});

test('marks: the closing arrow, where it hits, the indicator, the tags (no finger on the guard pin)', () => {
  const l6 = draw('latch L6');
  const hit = l6.querySelector('[data-part="hit"]');
  assert.equal(hit.getAttribute('data-hit'), 'strike');
  assert.equal(l6.querySelectorAll('[data-part="closing"]').length, 2);
  assert.equal(l6.querySelector('[data-part="tag"] text').textContent, '仮締まり');
  assert.equal(draw('deadbolt D6').querySelector('[data-part="hit"]').getAttribute('data-hit'), 'frame');
  // The open door of 座学11 has no arrow at all: nothing holds its guard pin in.
  const l11 = draw('座学11');
  assert.equal(l11.querySelectorAll('[data-part="finger"], [data-part="force"], polygon').length, 0);
  const toilet = draw('toilet T5', 'en');
  assert.equal(toilet.querySelector('[data-part="privacy-word"]').textContent, 'Occupied');
  // A long tag is broken into two lines that fit.
  const l4 = draw('latch L4');
  const lines = l4.querySelectorAll('[data-part="tag"] text');
  assert.ok(lines.length >= 1);
  for (const t of lines) assert.ok(D.measure(t.textContent, 15) <= 340);
});

test('the figure keeps its size while the door moves; the same state draws the same figure', () => {
  const size = svg => svg.getAttribute('viewBox');
  for (const [name, gaps] of [['latch L3', [0, 0.6, 0.9]], ['latch L5', [0, 0.5, 1]], ['toilet T5', [0, 0.35, 0.9]], ['deadbolt D6', [0.9, 0.65]]]) {
    const seen = new Set(gaps.map(gap => {
      const svg = fresh();
      S.draw(svg, Object.assign({}, CASES[name], { rows: CASES[name].rows.map(r => Object.assign({}, r, { gap })) }));
      return size(svg);
    }));
    assert.equal(seen.size, 1, name);
  }
  // The frames of 「ラッチボルト」「デッドボルト」: with the strip 360x400, without
  // it as high as the strip and the section together (360x530).
  assert.equal(size(draw('latch L3')), '0 0 360 400');
  assert.equal(size(draw('deadbolt D5')), '0 0 360 400');
  assert.equal(size(draw('latch L5')), '0 0 360 ' + (400 + S.STRIP.h));
  assert.equal(size(draw('latch L6')), '0 0 360 530');
  const a = draw('deadbolt D5', 'en'), b = draw('deadbolt D5', 'en');
  assert.equal(serialize(a).replace(/section-test-\d+/g, 'id'), serialize(b).replace(/section-test-\d+/g, 'id'));
  // Unknown values are refused.
  assert.throws(() => S.draw(fresh(), { view: 'plan' }), { name: 'RangeError' });
  assert.throws(() => S.draw(fresh(), { rows: [{ swing: 'up' }] }), { name: 'RangeError' });
});

test('links: lines without heads from a spindle (or the keyhole) to a bolt; a bolt that moves has an arrow on it', () => {
  // At rest: a thin line with a dot at each end, no head, and no arrow on the bolt.
  const rest = draw('latch L4');
  const link = rest.querySelector('[data-part="link"]');
  assert.equal(link.querySelectorAll('polygon').length, 0);
  assert.equal(link.querySelectorAll('circle').length, 2);
  assert.ok(num(link.querySelector('[data-part="link-line"]'), 'stroke-width') < 2);
  assert.equal(rest.querySelector('[data-part="move"]'), null);
  const arrow = svg => {
    const pts = svg.querySelector('[data-part="move"] polygon').getAttribute('points').split(' ').map(q => q.split(',').map(Number));
    return { tip: pts[3], tail: [(pts[0][0] + pts[6][0]) / 2, (pts[0][1] + pts[6][1]) / 2] };
  };
  // Operated and pulling the latch bolt in: a thick line, and an arrow on the bolt toward the door (left).
  for (const latch of [1, 0.5, 0]) {
    const pulled = fresh();
    S.draw(pulled, { lang: 'ja', view: 'case', rows: [row({ latch, marks: { link: { from: 'spindle', active: true, move: 'in' } } })] });
    assert.ok(num(pulled.querySelector('[data-part="link-line"]'), 'stroke-width') > 3);
    const a = arrow(pulled), L = S.layout({ view: 'case', rows: [row({ latch })] }).rows[0];
    assert.ok(a.tip[0] < a.tail[0], 'toward the door');
    // On the bolt, clear of the linkage box.
    assert.ok(a.tip[0] > L.X(G.linkage.x1) + 2, String(latch));
    assert.equal(pulled.querySelector('[data-part="move"]').getAttribute('data-move'), 'in');
  }
  // Thrown by the thumbturn: toward the frame (right).
  const thrown = fresh();
  S.draw(thrown, { lang: 'ja', view: 'case', rows: [row({ cut: 'deadbolt', deadbolt: 1, marks: { link: { from: 'thumbturn', active: true, move: 'out' } } })] });
  const b = arrow(thrown);
  assert.ok(b.tip[0] > b.tail[0], 'toward the frame');
  // Operated without a movement given (or not operated): no arrow.
  const still = fresh();
  S.draw(still, { lang: 'ja', view: 'case', rows: [row({ marks: { link: { from: 'spindle', active: true } } })] });
  assert.equal(still.querySelector('[data-part="move"]'), null);
});

test('the indicator of a privacy lock is a line of its own under the section, not a part on the door', () => {
  for (const lang of ['ja', 'en']) {
    const svg = draw('toilet T5', lang);
    const R = S.layout(CASES['toilet T5']).rows[0];
    const ind = svg.querySelector('[data-part="privacy"]');
    assert.ok(num(ind.querySelector('rect'), 'y') >= R.bands.bottom[1] - 0.5, 'under the names below the row');
    assert.equal(svg.querySelector('[data-part="door-group"] [data-part="privacy"]'), null);
    assert.equal(svg.querySelector('[data-part="privacy-head"]').textContent, lang === 'ja' ? '外側の表示：' : 'Indicator outside: ');
    assert.equal(svg.querySelector('[data-part="privacy-word"]').textContent, lang === 'ja' ? '使用中' : 'Occupied');
    const rect = ind.querySelector('rect');
    assert.ok(num(rect, 'x') >= 0 && num(rect, 'x') + num(rect, 'width') <= 360);
  }
  // No indicator: no room is kept for it.
  assert.ok(S.layout(CASES['座学10']).h < S.layout(Object.assign({}, CASES['座学10'], { rows: [row({ swing: 'in', marks: { force: 'side', privacy: ['使用中', 'Occupied'] } })] })).h);
});

test('the words of the sides: 室外側 and 室内側, or the words a tab gives (外側 and 内側 in the toilet)', () => {
  const words = svg => svg.querySelectorAll('[data-part="side-text"] text').map(t => t.textContent);
  assert.deepEqual(words(draw('latch L3')), ['室外側', '室内側']);
  const toilet = draw('toilet T5', 'ja', { sides: { outside: '外側', room: '内側（個室の中）' } });
  assert.deepEqual(words(toilet), ['外側', '内側（個室の中）']);
  // The names below the row keep clear of the longer word in the corner.
  const corner = 360 - 6 - D.measure('内側（個室の中）', S.layout(CASES['toilet T5']).size);
  for (const g of toilet.querySelectorAll('[data-part$="-label"]')) {
    const t = g.querySelector('text');
    if (!t || num(t, 'y') < 200) continue;
    const w = D.measure(t.textContent, num(t, 'font-size'));
    assert.ok(num(t, 'x') - w / 2 < corner, t.textContent);
  }
});

test('a door standing open shows whole: its far face and the lock case stay inside the row', () => {
  const open = {
    'latch L5': CASES['latch L5'],
    'latch L6': { view: 'edge', rows: [row({ title: '正しい向き', gap: 1, marks: { closing: true } }), row({ title: '逆向き', mount: 'reversed', gap: 1, marks: { closing: true } })] },
    'toilet T4': { view: 'latch', rows: [row({ swing: 'in', gap: 0.9, marks: { privacy: ['使用中', 'Occupied'], closing: true } })] },
    'latch L3': { view: 'case', rows: [row({ gap: 0.9, marks: { closing: true } })] }
  };
  for (const [name, opts] of Object.entries(open)) {
    const L = S.layout(Object.assign({ lang: 'ja', frame: true, names: 'all' }, opts));
    for (const R of L.rows) {
      for (const y of [1, G.lock.y1, G.lock.y0, 0]) {
        const at = R.Yg(y);
        assert.ok(at >= R.box[0] - 0.01 && at <= R.box[1] + 0.01, name + ' row ' + R.index + ' y ' + y);
      }
    }
  }
  // The frames of 「ラッチボルト」「デッドボルト」 keep their size.
  assert.equal(draw('latch L5').getAttribute('viewBox'), '0 0 360 ' + (400 + S.STRIP.h));
  assert.equal(draw('latch L3').getAttribute('viewBox'), '0 0 360 400');
});

test('two rows are two figures: a thin line between them', () => {
  for (const name of ['latch L5', 'latch L6', 'door M6', 'deadbolt D5']) {
    const svg = draw(name);
    const lines = svg.querySelectorAll('[data-part="row-divider"]');
    assert.equal(lines.length, 1, name);
    const L = S.layout(Object.assign({ lang: 'ja', frame: true, names: 'all' }, CASES[name]));
    assert.equal(num(lines[0], 'y1'), D.n(L.rows[1].top), name);
    assert.equal(num(lines[0], 'x1'), 0);
    assert.equal(num(lines[0], 'x2'), 360);
  }
  for (const name of ['latch L3', 'toilet T5', '座学14']) assert.equal(draw(name).querySelectorAll('[data-part="row-divider"]').length, 0, name);
});

test('names of the moving bolt sit on its side, the lip beside it: no leader crosses a name or the door', () => {
  const plan = opts => S.namePlan(Object.assign({ lang: 'ja', frame: true, names: 'all' }, opts)).map(p => p.slice(0, 3).join(' '));
  // Two doors (L5, L6): open, the latch bolt and its bevel are named on the
  // far side; shut, the latch bolt goes under the door (left of the door
  // stop), and the bevel is named by the gap from the room if the door
  // opens inward; a shut door that opens outward (its far side is the
  // outside) shows its bevel by the dots alone. The lip is named beside it.
  const L6open = plan({ view: 'edge', rows: [row({ gap: 1, marks: { closing: true } }), row({ mount: 'reversed', gap: 1, marks: { closing: true } })] });
  for (const p of ['0 bevel far', '0 latch far', '0 lip in', '0 door-stop near', '1 bevel far', '1 flat far']) assert.ok(L6open.includes(p), p + ' / ' + L6open);
  const L6shut = plan(CASES['latch L6']);
  for (const p of ['0 latch near', '0 lip in', '1 bevel far']) assert.ok(L6shut.includes(p), p);
  assert.ok(!L6shut.includes('0 bevel far'), L6shut.join(' / '));
  const ways = opts => [...S.namePlan(Object.assign({ lang: 'ja', frame: true, names: 'all' }, opts))].filter(p => p[5]).map(p => p[0] + ' ' + p[1] + ' ' + p[5]);
  assert.deepEqual(ways(CASES['latch L6']), ['0 latch door']);
  assert.deepEqual(ways({ view: 'edge', rows: [row({ swing: 'in' }), row({})] }), ['0 bevel gap', '1 latch door']);
  const L5open = plan(CASES['latch L5']);
  for (const p of ['0 bevel far', '0 lip in', '1 bevel far', '1 latch far', '1 lip in']) assert.ok(L5open.includes(p), p + ' / ' + L5open);
  // The area round the latch bolt (トイレのドア): the strike and the lip
  // beside them; the latch bolt inside the lock case (so the room above it
  // stays free for a push), its bevel on the far side while the door stands
  // open.
  const T4open = plan({ view: 'latch', rows: [row({ swing: 'in', gap: 0.9, marks: { closing: true } })] });
  for (const p of ['0 latch case', '0 bevel far', '0 strike in', '0 lip in']) assert.ok(T4open.includes(p), p);
  // Shut, the bevel is named from the room by the gap (no leader over the
  // hatching of the frame from the outside).
  const T5 = plan(CASES['toilet T5']);
  for (const p of ['0 latch case', '0 bevel far', '0 strike in', '0 lip in']) assert.ok(T5.includes(p), p);
  assert.ok(ways(CASES['toilet T5']).includes('0 bevel gap-latch'), ways(CASES['toilet T5']).join(' / '));
  // Still figures keep the names of the frame under it: with the guard pin
  // in the gap (座学14), the bevel is named inside the strike box; with the
  // bevel named under the gap (座学10), the lip alone is named under the
  // frame and the strike on the frame beside it, as in the toilet door.
  const still = plan(CASES['座学14']);
  for (const p of ['0 strike far', '0 lip far', '0 bevel box']) assert.ok(still.includes(p), p);
  const ten = plan(CASES['座学10']);
  for (const p of ['0 latch case', '0 bevel far', '0 lip far', '0 strike in']) assert.ok(ten.includes(p), p + ' / ' + ten);
  assert.ok(ways(CASES['座学10']).includes('0 bevel gap-latch'));
  // Every name still has its leader to the part.
  for (const name of ['latch L5', 'latch L6', 'toilet T5']) {
    for (const g of draw(name, 'en').querySelectorAll('[data-name]')) assert.ok(g.querySelector('line') && g.querySelector('text'), name + ' ' + g.getAttribute('data-name'));
  }
});

test('the indicator of a privacy lock is one line laid out by the browser, in a box that fits it', () => {
  for (const lang of ['ja', 'en']) {
    const svg = draw('toilet T5', lang);
    const line = svg.querySelector('[data-part="privacy-text"]');
    assert.equal(line.localName, 'text');
    assert.equal(line.getAttribute('text-anchor'), 'middle');
    assert.equal(num(line, 'x'), 180);
    assert.deepEqual(line.children.map(t => [t.localName, t.getAttribute('data-part')]), [['tspan', 'privacy-head'], ['tspan', 'privacy-word']]);
    assert.equal(line.textContent, lang === 'ja' ? '外側の表示：使用中' : 'Indicator outside: Occupied');
    // The box is centered and no wider than D.measure would make it.
    const box = svg.querySelector('[data-part="privacy"] rect');
    assert.ok(Math.abs(num(box, 'x') + num(box, 'width') / 2 - 180) < 0.01);
    assert.ok(num(box, 'width') <= D.measure(line.textContent, 16) + 20);
  }
  // The white card behind a word of a side fits its letters (English is
  // narrower than D.measure allows for), so it covers no leader around it.
  const svg = draw('toilet T5', 'en', { sides: { outside: 'Outside', room: 'Inside (in the cubicle)' } });
  const room = svg.querySelector('[data-part="side-text"][data-side="room"]');
  assert.ok(num(room.querySelector('rect'), 'width') < D.measure('Inside (in the cubicle)', 16) - 20);
});

// ---- Names that stay put while a door moves, the tag of an opened door,
// the ring by the guard pin, the door stop.

// Where each name is written ({ part: [x, y] of its text }) and where its leader ends.
const namesOf = svg => Object.fromEntries(svg.querySelectorAll('[data-part$="-label"]').map(g => {
  const t = g.querySelector('text'), dot = g.querySelector('circle');
  return [g.getAttribute('data-name') + '@' + Math.round(num(t, 'y')), { x: num(t, 'x'), y: num(t, 'y'), to: dot ? [num(dot, 'cx'), num(dot, 'cy')] : null }];
}));

test('a row with nameAt keeps its names where that pose puts them: the leaders follow the door, the words do not move', () => {
  // L5: two doors closing from open (gap 1) to shut, the names of the start kept all the way.
  const at = { gap: 1, latch: 1 };
  const frames = [1, 0.7, 0.45, 0.2, 0].map(gap => draw('latch L5', 'ja', { rows: [row({ title: '内開き', swing: 'in', gap: gap, nameAt: at, marks: { closing: true } }), row({ title: '外開き', gap: gap, nameAt: at, marks: { closing: true } })] }));
  const first = namesOf(frames[0]);
  frames.forEach(function (svg, i) {
    const now = namesOf(svg);
    // A name whose leader would come from the outside into the gap of the
    // door that opens outward, as it shuts, is left out (the words of the
    // others do not move).
    const left = Object.keys(first).filter(k => !now[k]).sort();
    if (i < 3) assert.deepEqual(left, [], String(i));
    else assert.ok(left.length && left.every(k => ['bevel@286', 'latch@286'].includes(k)), i + ' ' + left);
    for (const [key, n] of Object.entries(now)) assert.deepEqual([n.x, n.y], [first[key].x, first[key].y], key);
  });
  // The leader of the bevel follows the bevel down to the strike.
  const bevel = svg => Object.entries(namesOf(svg)).filter(([k]) => k.startsWith('bevel@'));
  assert.notDeepEqual(bevel(frames[0]).map(b => b[1].to), bevel(frames.at(-1)).map(b => b[1].to));
  // Without nameAt (a door at rest), a shut door names its latch bolt under
  // the door, and its bevel by the gap only if it opens inward; with
  // nameAt, the names of the open door it started from.
  const shut = S.namePlan({ lang: 'ja', frame: true, names: 'all', view: 'edge', rows: [row({ swing: 'in', gap: 0, nameAt: { gap: 1, latch: 1 } }), row({ gap: 0 })] }).map(p => p.slice(0, 3).concat(p[5] || []).join(' '));
  assert.ok(shut.includes('0 bevel far') && shut.includes('1 latch near door'), shut.join(' / '));
  assert.ok(!shut.some(p => p.startsWith('1 bevel')), shut.join(' / '));
  // Around the latch bolt (トイレのドア): the side of the bevel follows nameAt too.
  const toilet = gap => S.namePlan({ lang: 'ja', frame: true, names: 'all', view: 'latch', travel: 0.9, rows: [row({ swing: 'in', gap: gap, nameAt: { gap: 0.9, latch: 1 } })] }).map(p => p.slice(0, 3).join(' '));
  assert.ok(toilet(0).includes('0 bevel far'));
  assert.ok(toilet(0.9).includes('0 bevel far'));
});

test('a door that has opened can carry the tag 扉が開いた, in the room it opened into, clear of the side words', () => {
  for (const lang of ['ja', 'en']) {
    const words = lang === 'ja' ? '扉が開いた' : 'Door opened';
    const svg = draw('toilet T5', lang, { sides: lang === 'ja' ? { outside: '外側', room: '内側（個室の中）' } : { outside: 'Outside', room: 'Inside (in the cubicle)' },
      rows: [row({ swing: 'in', gap: 0.55, latch: 0.3, marks: { privacy: ['使用中', 'Occupied'], force: 'side', opened: true, openedTag: words } })] });
    const tag = svg.querySelector('[data-part="opened-tag"]');
    assert.ok(tag, lang);
    // (Two lines in English, so that it ends left of the leader of the bevel.)
    assert.equal(tag.querySelectorAll('text').map(t => t.textContent).join(' '), words);
    const box = tag.querySelector('rect');
    // No leader of a name runs through it.
    const edges = [num(box, 'x'), num(box, 'y'), num(box, 'x') + num(box, 'width'), num(box, 'y') + num(box, 'height')];
    for (const g of svg.querySelectorAll('[data-part$="-label"]')) {
      const l = g.querySelectorAll('line')[1];
      if (!l) continue;
      for (let k = 0; k <= 40; k += 1) {
        const x = num(l, 'x1') + (num(l, 'x2') - num(l, 'x1')) * k / 40, y = num(l, 'y1') + (num(l, 'y2') - num(l, 'y1')) * k / 40;
        assert.ok(!(x > edges[0] && x < edges[2] && y > edges[1] && y < edges[3]), lang + ': the leader of ' + g.getAttribute('data-name'));
      }
    }
    const L = S.layout({ lang, view: 'latch', frame: true, names: 'all', rows: [row({ swing: 'in', gap: 0.55, marks: { privacy: ['使用中', 'Occupied'] } })] });
    const R = L.rows[0];
    // Under the door (which opened toward the room, down) and above the end of the row.
    assert.ok(num(box, 'y') > R.Y(0.55 + 1), lang);
    assert.ok(num(box, 'y') + num(box, 'height') <= R.box[1] + 0.5, lang);
    // At the left, clear of the words of the side in the corner.
    const side = svg.querySelector('[data-part="side-text"][data-side="room"] rect');
    assert.ok(num(box, 'x') >= 0 && num(box, 'x') + num(box, 'width') < num(side, 'x'), lang);
  }
  // Not drawn for a shut door, nor without the words.
  assert.equal(draw('toilet T5', 'ja', { rows: [row({ swing: 'in', gap: 0, marks: { privacy: ['使用中', 'Occupied'], openedTag: '扉が開いた' } })] }).querySelector('[data-part="opened-tag"]'), null);
  assert.equal(draw('toilet T5').querySelector('[data-part="opened-tag"]'), null);
});

test('座学14: a thick ring round the tip of the guard pin with the words beside it, and the arrow of a latch bolt pushed in', () => {
  for (const [strike, pin, words, move] of [['fit', 'pressed', '受座の面で止まる', null], ['large', 'free', '穴に入った', 'in'], ['offset', 'free', '穴に入った', 'in']]) {
    const svg = draw('座学14', 'ja', { rows: [row({ title: strike, swing: 'in', pin: pin, strike: strike, marks: { force: 'side', pinNote: words, move: move, tags: [{ text: '結果', at: 'latch' }] } })] });
    const note = svg.querySelector('[data-part="pin-note"]');
    assert.ok(note, strike);
    const ring = note.querySelector('[data-part="pin-ring"]'), text = note.querySelector('[data-part="pin-note-text"]');
    assert.equal(text.textContent, words);
    // The ring is round the tip of the guard pin; the words start right of it.
    const pinRect = svg.querySelector('[data-part="pin"]');
    const tipX = num(pinRect, 'x') + num(pinRect, 'width'), midY = num(pinRect, 'y') + num(pinRect, 'height') / 2;
    assert.ok(Math.abs(num(ring, 'cx') - tipX) < 2.5 && Math.abs(num(ring, 'cy') - midY) < 0.5, strike);
    assert.ok(num(text, 'x') > num(ring, 'cx') + num(ring, 'r'), strike);
    // Inside the figure, at least 11px at 280px wide.
    assert.ok(num(text, 'x') + D.measure(words, num(text, 'font-size')) <= 360, strike);
    assert.ok(D.pxFor(num(text, 'font-size'), 360, 280) >= D.MIN_PX - 1e-9, strike);
    // The arrow on the latch bolt, toward the door (into it), only where the push pulls it in.
    const arrow = svg.querySelector('[data-part="move"]');
    assert.equal(Boolean(arrow), move === 'in', strike);
    if (arrow) assert.equal(arrow.getAttribute('data-move'), 'in');
  }
});

test('the door stop has its own hatching, closer and darker than that of the frame', () => {
  for (const name of ['door M6', 'latch L5', '座学15']) {
    const svg = draw(name);
    const stop = svg.querySelector('[data-part="door-stop"]'), frame = svg.querySelector('[data-part="frame"]');
    assert.match(stop.getAttribute('fill'), /pattern-stop\)$/, name);
    assert.match(frame.getAttribute('fill'), /pattern-hatch\)$/, name);
  }
  const stop = win.document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  stop.setAttribute('id', 'stop-pattern-test');
  D.pattern(stop, 'stop'); D.pattern(stop, 'hatch');
  const p = kind => stop.querySelector('[data-pattern="' + kind + '"]');
  // Closer lines (a smaller tile) and a darker stroke than the hatching of the frame.
  assert.ok(num(p('stop'), 'width') < num(p('hatch'), 'width'));
  const ink = kind => D.luma(p(kind).querySelector('path').getAttribute('stroke'));
  assert.ok(ink('stop') < ink('hatch'));
});

test('around the latch bolt the closing arrow runs left of the name of the latch bolt (never over its words)', () => {
  for (const lang of ['ja', 'en']) {
    const svg = draw('toilet T5', lang, { rows: [row({ swing: 'in', gap: 0.9, marks: { privacy: ['使用中', 'Occupied'], closing: true } })] });
    const arrow = svg.querySelector('[data-part="closing"]');
    const xs = arrow.getAttribute('points').trim().split(/\s+/).map(p => Number(p.split(',')[0]));
    const name = svg.querySelector('[data-part="latch-label"] text');
    const w = D.measure(name.textContent, num(name, 'font-size'));
    const left = num(name, 'x') - w / 2;
    assert.ok(Math.max(...xs) < left, lang + ' ' + Math.max(...xs) + ' / ' + left);
    assert.ok(Math.min(...xs) > 0, lang);
  }
});

test('座学11 and the four cases of 座学12: the names keep one order (and one place in each kind of figure), and no two leaders cross', () => {
  // The rows as card 12 asks for them (and the open door of card 11): held
  // in by the face of the strike, the door is shut in its frame; not held
  // in, the door is open (no frame).
  const cases = {
    'pressed-side': [true, row({ swing: 'in', pin: 'pressed', latch: 1, marks: { force: 'side', tags: [{ text: '動かない', at: 'latch', tone: 'safe' }] } })],
    'pressed-handle': [true, row({ swing: 'in', pin: 'pressed', latch: 0, marks: { link: { from: 'spindle', active: true, move: 'in' }, tags: [{ text: '引き込まれる', at: 'latch' }] } })],
    'free-side': [false, row({ swing: 'in', pin: 'free', latch: 0, pinMoves: true, marks: { force: 'side', tags: [{ text: 'ガードピンといっしょに押し込まれる', at: 'latch' }] } })],
    'free-handle': [false, row({ swing: 'in', pin: 'free', latch: 0, pinMoves: true, marks: { link: { from: 'spindle', active: true, move: 'in' }, tags: [{ text: 'ガードピンといっしょに引き込まれる', at: 'latch' }] } })],
    'card 11': [false, row({ swing: 'in', pin: 'free' })]
  };
  // Two segments cross when each one's ends lie on both sides of the other.
  const side = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  const cross = (a, b) => side(a[0], a[1], b[0]) * side(a[0], a[1], b[1]) < 0 && side(b[0], b[1], a[0]) * side(b[0], b[1], a[1]) < 0;
  for (const lang of ['ja', 'en']) {
    const places = { open: [], shut: [] };
    for (const [name, [frame, r]] of Object.entries(cases)) {
      const svg = fresh(), opts = { lang, view: 'case', frame, travel: 0, names: 'all', title: name, desc: name, rows: [r] };
      S.draw(svg, opts);
      const R = S.layout(opts).rows[0];
      const labels = svg.querySelectorAll('[data-part$="-label"]').map(g => {
        const t = g.querySelector('text'), l = g.querySelectorAll('line')[1];
        return { part: g.getAttribute('data-name'), x: num(t, 'x'), y: num(t, 'y'), leader: [[num(l, 'x1'), num(l, 'y1')], [num(l, 'x2'), num(l, 'y2')]] };
      });
      const at = part => labels.find(l => l.part === part);
      // From left to right: the latch bolt, the faceplate, the bevel. The
      // latch bolt and the faceplate stand over the row (on the outside),
      // the guard pin under it (the room side). The bevel of a shut door is
      // named inside the strike box, and not at all once the bolt is pulled
      // in behind the faceplate; the strike of a shut door, under the row
      // right of the guard pin.
      const order = labels.filter(l => ['latch', 'faceplate', 'bevel'].includes(l.part)).sort((a, b) => a.x - b.x).map(l => l.part);
      assert.deepEqual(order, name === 'pressed-handle' ? ['latch', 'faceplate'] : ['latch', 'faceplate', 'bevel'], lang + ' ' + name);
      assert.ok(at('latch').y < R.box[0] && at('faceplate').y < R.box[0] && at('pin').y > R.box[1], lang + ' ' + name);
      assert.deepEqual(labels.map(l => l.part).sort(), (frame ? ['faceplate', 'latch', 'pin', 'strike'].concat(name === 'pressed-side' ? ['bevel'] : []) : ['bevel', 'faceplate', 'latch', 'pin']).sort(), lang + ' ' + name);
      if (frame) {
        assert.ok(at('bevel') === undefined || (at('bevel').y > R.box[0] && at('bevel').y < R.box[1]), lang + ' ' + name);
        assert.ok(at('strike').x > at('pin').x && at('strike').y > R.box[1], lang + ' ' + name);
      } else assert.ok(at('bevel').y < R.box[0], lang + ' ' + name);
      // The same places in each kind of figure (the bevel of a shut door
      // aside). In the shut figure with a push, the latch bolt and the
      // faceplate stand further left, on the same line, to make room for
      // the name of the plate (板), which stands right of them: there only
      // the guard pin and the strike are compared (the page names the
      // other parts in that figure alone).
      const moved = name === 'pressed-side';
      places[frame ? 'shut' : 'open'].push(labels.filter(l => !(frame && l.part === 'bevel') && !(frame && ['latch', 'faceplate'].includes(l.part))).map(l => l.part + ' ' + l.x + ' ' + l.y).sort().join(', '));
      if (frame) {
        const plate = svg.querySelector('[data-part="force-text-card"]');
        assert.equal(Boolean(plate), moved, lang + ' ' + name);
        assert.equal(at('latch').y, at('faceplate').y, lang + ' ' + name);
        if (moved) {
          const word = plate.querySelector('[data-part="force-text"]'), lead = plate.querySelector('[data-part="force-lead"]');
          assert.equal(num(word, 'y'), at('faceplate').y, lang + ' ' + name + ': on the line of the names');
          assert.ok(at('faceplate').x < num(lead, 'x1') && at('faceplate').x < R.X(G.face.x0 / 2), lang + ' ' + name);
          // Its leader crosses no leader of a name.
          const mine = [[num(lead, 'x1'), num(lead, 'y1')], [num(lead, 'x2'), num(lead, 'y2')]];
          for (const l of labels) assert.ok(!cross(mine, l.leader), lang + ' ' + name + ': plate / ' + l.part);
        } else assert.ok(Math.abs(at('faceplate').x - R.X(G.face.x0 / 2)) < 0.01, lang + ' ' + name + ': the faceplate right over its point');
      }
      for (let i = 0; i < labels.length; i += 1) {
        for (let j = i + 1; j < labels.length; j += 1) {
          assert.ok(!cross(labels[i].leader, labels[j].leader), lang + ' ' + name + ': ' + labels[i].part + ' / ' + labels[j].part);
        }
      }
    }
    assert.equal(new Set(places.open).size, 1, lang + ': ' + places.open.join(' | '));
    assert.equal(new Set(places.shut).size, 1, lang + ': ' + places.shut.join(' | '));
  }
});

// ---- The names of card 6 of ドアまわり.

test('M6 (and 座学02): the latch bolt is named inside the lock case, the door edge left of the door stop; no two leaders cross, none runs over the door stop', () => {
  const side = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  const cross = (a, b) => side(a[0], a[1], b[0]) * side(a[0], a[1], b[1]) < 0 && side(b[0], b[1], a[0]) * side(b[0], b[1], a[1]) < 0;
  for (const lang of ['ja', 'en']) {
    for (const pick of [null, 'latch', 'edge', 'door-stop']) {
      const svg = draw('door M6', lang, { pick });
      const labels = svg.querySelectorAll('[data-part$="-label"]').map(g => {
        const t = g.querySelector('text'), l = g.querySelectorAll('line')[1];
        return { g, part: g.getAttribute('data-name'), x: num(t, 'x'), leader: [[num(l, 'x1'), num(l, 'y1')], [num(l, 'x2'), num(l, 'y2')]] };
      });
      for (let i = 0; i < labels.length; i += 1) {
        for (let j = i + 1; j < labels.length; j += 1) assert.ok(!cross(labels[i].leader, labels[j].leader), lang + ' ' + pick + ': ' + labels[i].part + ' / ' + labels[j].part);
      }
      const at = part => labels.find(l => l.part === part);
      // The latch bolt: inside the lock case, a short level leader.
      assert.equal(at('latch').g.getAttribute('data-place'), 'case');
      assert.equal(at('latch').leader[0][1], at('latch').leader[1][1]);
      // The door stop of the upper row: its leader is the only one that
      // touches it, and its name stands under it.
      const stop = svg.querySelector('[data-row="0"] [data-part="door-stop"]');
      const s = { x0: num(stop, 'x'), y0: num(stop, 'y') }; s.x1 = s.x0 + num(stop, 'width'); s.y1 = s.y0 + num(stop, 'height');
      const edges = [[[s.x0, s.y0], [s.x1, s.y0]], [[s.x1, s.y0], [s.x1, s.y1]], [[s.x1, s.y1], [s.x0, s.y1]], [[s.x0, s.y1], [s.x0, s.y0]]];
      for (const l of labels.filter(l => l.part !== 'door-stop')) {
        for (const e of edges) assert.ok(!cross(l.leader, e), lang + ' ' + pick + ': the leader of ' + l.part + ' runs over the door stop');
      }
      assert.ok(at('edge').x < s.x0, lang + ': the door edge is named left of the door stop');
      assert.ok(Math.abs(at('door-stop').x - (s.x0 + s.x1) / 2) < 40, lang + ': the name of the door stop stands under it ' + at('door-stop').x);
    }
  }
});

// ---- The deadbolt held in the strike, and the
// larger ring where the flat side of a backward latch bolt meets the lip.

test('marks.held: a circle with a white edge round the deadbolt at the strike plate, and ここで止まったまま on a white card beside it, its leader ending on the circle', () => {
  const win = load(['core.js', 'draw.js', 'ui.js', 'solid.js', 'section.js']);
  const S = win.LatchSection;
  for (const lang of ['ja', 'en']) {
    const svg = svgIn(win, 'held-test-' + lang);
    const row = (cut, held) => ({ title: cut, cut, swing: 'out', mount: 'correct', gap: 0, latch: 1, deadbolt: 1, pin: 'none', strike: 'fit', marks: { held } });
    S.draw(svg, { lang, view: 'case', frame: true, names: 'all', rows: [row('latch', true), row('deadbolt', true)] });
    // Only on the row of the deadbolt.
    const groups = svg.querySelectorAll('[data-part="held"]');
    assert.equal(groups.length, 1);
    const ring = groups[0].querySelector('[data-part="held-ring"]');
    const cx = Number(ring.getAttribute('cx')), cy = Number(ring.getAttribute('cy')), r = Number(ring.getAttribute('r'));
    assert.equal(ring.getAttribute('fill'), 'none');
    // Under it, a white circle of the same size (it reads over the dark bolt).
    const edge = groups[0].querySelectorAll('circle').find(c => c.getAttribute('stroke') === '#ffffff');
    assert.ok(edge && Number(edge.getAttribute('r')) === r);
    const label = groups[0].querySelector('[data-part="held-label"]');
    // One text: in Japanese on two lines (ここで, then 止まったまま in a tspan
    // under it, as wide as the room right of the strike box is not), in
    // English on one.
    const texts = label.querySelectorAll('text');
    assert.equal(texts.length, 1);
    assert.equal(texts[0].textContent, lang === 'ja' ? 'ここで止まったまま' : 'Still held here');
    const second = texts[0].querySelectorAll('tspan');
    assert.equal(second.length, lang === 'ja' ? 1 : 0);
    if (lang === 'ja') {
      assert.equal(second[0].textContent, '止まったまま');
      assert.equal(second[0].getAttribute('x'), texts[0].getAttribute('x'));
      assert.ok(Number(second[0].getAttribute('dy')) >= 15, second[0].getAttribute('dy'));
    }
    // The leader ends on the circle, without a dot of its own.
    const line = label.querySelectorAll('line')[1];
    assert.ok(Math.abs(Math.hypot(Number(line.getAttribute('x2')) - cx, Number(line.getAttribute('y2')) - cy) - r) < 0.01);
    assert.equal(label.querySelectorAll('circle').length, 0);
    // The words stand right of the strike box, inside the figure, on a white card.
    const tx = Number(label.querySelector('text').getAttribute('x'));
    const box = svg.querySelectorAll('[data-part="strike-box"] path')[0];
    const boxRight = Math.max(...box.getAttribute('d').match(/-?[\d.]+/g).map(Number).filter((v, i) => i % 2 === 0));
    assert.ok(tx > boxRight, lang + ' ' + tx + ' ' + boxRight);
    // The white card holds every line, inside the figure; the leader meets
    // the circle at the height of the bolt (between the two lines).
    const card = groups[0].querySelector('[data-part="held-card"]');
    assert.ok(Number(card.getAttribute('x')) + Number(card.getAttribute('width')) <= 360 - 2);
    assert.ok(Number(card.getAttribute('height')) >= (lang === 'ja' ? 33 : 15), card.getAttribute('height'));
    assert.ok(Math.abs(Number(line.getAttribute('y2')) - cy) < 0.01);
  }
});

test('marks.hit strike: the ring where the flat side meets the lip is larger (16) than where the square tip meets the frame (12)', () => {
  const win = load(['core.js', 'draw.js', 'ui.js', 'solid.js', 'section.js']);
  const S = win.LatchSection;
  const svg = svgIn(win, 'hit-test');
  const row = (mount, hit, cut) => ({ title: 'x', cut: cut || 'latch', swing: 'out', mount, gap: 0.87, latch: 1, deadbolt: 1, pin: 'none', strike: 'fit', marks: { hit } });
  S.draw(svg, { lang: 'ja', view: 'edge', frame: true, names: 'all', travel: 1, rows: [row('correct', null), row('reversed', 'strike')] });
  assert.equal(Number(svg.querySelector('[data-hit="strike"]').getAttribute('r')), 16);
  S.draw(svg, { lang: 'ja', view: 'case', frame: true, names: 'all', rows: [row('correct', null), row('correct', 'frame', 'deadbolt')] });
  assert.equal(Number(svg.querySelector('[data-hit="frame"]').getAttribute('r')), 12);
});

// ---- Where the frame closes the bolts in.

test('cards 3-6 of 「ラッチボルト」, 座学05, 10, 12 and 14 and the toilet door, at rest: no leader of a name runs over the strike, the lip, the door stop or the hatching of the frame, or crosses another leader', () => {
  const { boot } = require('./harness.cjs');
  const side = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  const cross = (a, b) => side(a[0], a[1], b[0]) * side(a[0], a[1], b[1]) < 0 && side(b[0], b[1], a[0]) * side(b[0], b[1], a[1]) < 0;
  const box = r => [num(r, 'x'), num(r, 'y'), num(r, 'x') + num(r, 'width'), num(r, 'y') + num(r, 'height')];
  const inBox = (p, b, e) => p[0] > b[0] + e && p[0] < b[2] - e && p[1] > b[1] + e && p[1] < b[3] - e;
  const polyOf = d => { const v = (d.match(/-?[\d.]+/g) || []).map(Number), out = []; for (let i = 0; i + 1 < v.length; i += 2) out.push([v[i], v[i + 1]]); return out; };
  const inPoly = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const toDot = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(a[0] + t * dx - p[0], a[1] + t * dy - p[1]); };
  // The scenes: the start, the stop on the way (card 3) and the end of each card.
  const SCENES = { 'latch-close-section': ['latch-close-start', 'latch-closing', 'latch-closed'], 'latch-handle-section': ['latch-handle-start', 'handle-open'],
    'latch-swing-section': ['latch-swing-start', 'swing-compare'], 'latch-reversed-section': ['latch-reversed-start', 'latch-reversed'], 'learn-05-swing': ['theory-05'],
    // The figures round the latch bolt of an inswing door: the bevel named
    // from the room by the gap (座学10, the toilet door at rest) or inside the
    // strike box (座学14, with the guard pin in the gap), and the strike right
    // of the lip. (The other two figures of 座学14 name no part.) The shut
    // doors of 座学12, where the face of the strike holds the guard pin in.
    'learn-10-push': ['theory-10'], 'learn-14-fit': ['theory-14'], 'learn-12-pressed-side': ['theory-12'], 'learn-12-pressed-handle': ['theory-12'],
    'toilet-privacy-fig': ['toilet-privacy-start'], 'toilet-push-fig': ['toilet-push-start'], 'toilet-ways-fig': ['toilet-ways-start'] };
  for (const lang of ['ja', 'en']) {
    for (const [id, scenes] of Object.entries(SCENES)) {
      for (const scene of scenes) {
        const page = boot({ lang, hash: '#' + scene, reduce: true });
        const svg = page.$(id), at = lang + ' ' + scene;
        const zones = [];
        svg.querySelectorAll('[data-part="row"]').forEach(r => {
          const holes = r.querySelectorAll('[data-part="strike-box"] rect').map(box);
          const frame = box(r.querySelector('[data-part="frame"]'));
          zones.push(['frame', p => inBox(p, frame, 0.8) && !holes.some(h => inBox(p, h, -0.8))]);
          const stop = r.querySelector('[data-part="door-stop"]');
          if (stop) zones.push(['door-stop', p => inBox(p, box(stop), 0.8)]);
          r.querySelectorAll('[data-part="strike"] rect').forEach(s => zones.push(['strike', p => inBox(p, box(s), 0.8)]));
          const lip = r.querySelector('[data-part="lip"]');
          if (lip) { const poly = polyOf(lip.getAttribute('d')); zones.push(['lip', p => inPoly(p, poly)]); }
        });
        // The leaders of the names and of the tags; the names of the strike
        // and the lip are written on the frame (data-place inside).
        const leaders = svg.querySelectorAll('[data-part$="-label"], [data-part="tag-leader"]').map(g => {
          const l = g.querySelectorAll('line')[1], dot = g.querySelector('circle');
          return { part: g.getAttribute('data-name') || 'tag', inside: g.getAttribute('data-place') === 'inside', a: [num(l, 'x1'), num(l, 'y1')], b: [num(l, 'x2'), num(l, 'y2')], dot: dot ? [num(dot, 'cx'), num(dot, 'cy')] : null };
        });
        // (The later figures of 座学12 name the guard pin alone.)
        assert.ok(leaders.length >= (id === 'learn-12-pressed-handle' ? 1 : 4), at);
        for (const L of leaders.filter(L => !L.inside)) {
          const len = Math.hypot(L.b[0] - L.a[0], L.b[1] - L.a[1]);
          for (let k = 0; k <= 200; k += 1) {
            const t = k / 200;
            if (len * (1 - t) < 5) continue;
            const p = [L.a[0] + (L.b[0] - L.a[0]) * t, L.a[1] + (L.b[1] - L.a[1]) * t];
            for (const [name, hit] of zones) if (name !== L.part) assert.ok(!hit(p), at + ': the leader of ' + L.part + ' runs over the ' + name);
          }
        }
        for (const A of leaders) {
          for (const B of leaders) {
            if (A === B) continue;
            assert.ok(!cross([A.a, A.b], [B.a, B.b]), at + ': ' + A.part + ' / ' + B.part);
            if (B.dot) assert.ok(toDot(B.dot, A.a, A.b) >= 6, at + ': the leader of ' + A.part + ' passes the dot of ' + B.part);
          }
        }
      }
    }
  }
  // Shut (the door opens outward), the bevel has no name (its dots show it)
  // and the latch bolt is named under the door (where the bolt passes the
  // faceplate); open, as before.
  const shut = boot({ lang: 'ja', hash: '#latch-closed', reduce: true }).$('latch-close-section');
  assert.equal(shut.querySelector('[data-part="bevel-label"]'), null);
  const latchDot = shut.querySelector('[data-part="latch-label"] circle'), face = shut.querySelector('[data-part="faceplate"] rect');
  assert.ok(num(latchDot, 'cx') > num(face, 'x') && num(latchDot, 'cx') < num(face, 'x') + num(face, 'width'), 'the leader of the latch bolt ends where it passes the faceplate');
});
