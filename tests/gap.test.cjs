'use strict';
// The gap between the edge of a shut door and the frame (the strike, the
// door stop): apart from the plate of a push from the side (a part, drawn
// in the gap of the figures that leave the door stop out), nothing is
// drawn as a way in from the outside: no leader of a name or of a tag
// comes from the outside (up in every section) into that gap, in any
// scene and in any frame of a movement (the plate itself, with no arrow,
// is checked in push-plate.test.cjs). The bevel of a shut
// door that opens outward is shown by its dots alone, and the legends say
// so. Checked on the figures as the page draws them, by their coordinates.
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot } = require('./harness.cjs');

const num = (el, a) => Number(el.getAttribute(a));
const rectOf = r => ({ x0: num(r, 'x'), y0: num(r, 'y'), x1: num(r, 'x') + num(r, 'width'), y1: num(r, 'y') + num(r, 'height') });
const pointsOf = d => { const v = (String(d).match(/-?[\d.]+/g) || []).map(Number), out = []; for (let i = 0; i + 1 < v.length; i += 2) out.push([v[i], v[i + 1]]); return out; };
function inPoly(p, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}
// Above (on the outside of) a bolt that crosses x there?
function overBolt(p, bodies) {
  return bodies.some(list => list.some((a, i) => {
    const b = list[(i + 1) % list.length];
    if ((a[0] - p[0]) * (b[0] - p[0]) > 0 || a[0] === b[0]) return false;
    return a[1] + (b[1] - a[1]) * (p[0] - a[0]) / (b[0] - a[0]) > p[1];
  }));
}
// The gap of a row whose door is shut or nearly (open by a quarter of its
// thickness at most): the column between the edge of the door and the face
// of the strike, from its outside end (up) to its room end, the bolts that
// cross it, and the back of the strike box (back: a bolt in the strike lies
// between the edge of the door and there).
function gapOf(row) {
  const frame = row.querySelector('[data-part="frame"]'), door = row.querySelector('[data-part="door"]');
  if (!frame || !door) return null;
  const F = rectOf(frame), Dd = rectOf(door);
  const off = Math.min(Math.abs(Dd.y0 - F.y0), Math.abs(Dd.y1 - F.y1)) / (Dd.y1 - Dd.y0);
  if (off > 0.25 || F.x0 - Dd.x1 < 2) return null;
  const stop = row.querySelector('[data-part="door-stop"]');
  const out = row.getAttribute('data-swing') === 'out';
  const bodies = [];
  row.querySelectorAll('[data-part="latch"] > path').forEach(p => { if (p.getAttribute('fill') !== 'none' && !p.getAttribute('data-part')) bodies.push(pointsOf(p.getAttribute('d'))); });
  row.querySelectorAll('[data-part="deadbolt"] > rect, rect[data-part="pin"]').forEach(r => { const b = rectOf(r); bodies.push([[b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y1]]); });
  // The strike box: its rects (the empty opening and the box behind it).
  const box = row.querySelector('[data-part="strike-box"]');
  const back = Math.max(F.x0, ...(box ? box.querySelectorAll('rect').map(r => rectOf(r).x1) : []));
  return { x0: Dd.x1, x1: F.x0, back, top: Math.max(Dd.y0, F.y0), bottom: out && stop ? rectOf(stop).y0 : Dd.y1, bodies };
}
// The leaders of a figure: [what, from, to] (from: the end at the words).
function leadersOf(svg) {
  const out = [];
  svg.querySelectorAll('[data-part$="-label"]').forEach(g => {
    const l = g.querySelectorAll('line').find(x => x.getAttribute('stroke') !== '#ffffff');
    if (l) out.push(['name ' + (g.getAttribute('data-name') || g.getAttribute('data-part')), [num(l, 'x1'), num(l, 'y1')], [num(l, 'x2'), num(l, 'y2')]]);
  });
  svg.querySelectorAll('[data-part="tag-leader"] line').forEach(l => { if (l.getAttribute('stroke') !== '#ffffff') out.push(['tag', [num(l, 'x1'), num(l, 'y1')], [num(l, 'x2'), num(l, 'y2')]]); });
  return out;
}
// What in this figure comes from the outside into the gap.
function intoGap(svg) {
  const found = [];
  const gaps = svg.querySelectorAll('[data-part="row"]').map(gapOf).filter(Boolean);
  for (const g of gaps) {
    for (const [what, from, to] of leadersOf(svg)) {
      const outside = Math.min(from[1], to[1]) < g.top && from[1] < g.top;
      // Across the outside end of the gap, between the door and the strike
      // (with the white edge of the line, 2.5 units on each side).
      if (outside && (from[1] - g.top) * (to[1] - g.top) < 0) {
        const x = from[0] + (to[0] - from[0]) * (g.top - from[1]) / (to[1] - from[1]);
        if (x > g.x0 - 2.5 && x < g.x1 + 2.5) { found.push(what + ' across the outside end of the gap at x ' + x.toFixed(1)); continue; }
      }
      // From the outside down to a point below the outside end of the gap,
      // between the edge of the door and the back of the strike box: over
      // the lip or the strike plate to a bolt in the strike.
      if (outside && to[1] > g.top + 0.8 && to[0] > g.x0 - 2.5 && to[0] < g.back) { found.push(what + ' from the outside to ' + to.map(v => v.toFixed(1)).join(',') + ', in the strike'); continue; }
      for (let k = 0; k <= 80; k += 1) {
        const p = [from[0] + (to[0] - from[0]) * k / 80, from[1] + (to[1] - from[1]) * k / 80];
        if (p[0] <= g.x0 + 0.8 || p[0] >= g.x1 - 0.8 || p[1] <= g.top + 0.8 || p[1] >= g.bottom - 0.8) continue;
        if (g.bodies.some(b => inPoly(p, b))) continue;
        if (outside || overBolt(p, g.bodies)) { found.push(what + ' in the gap at ' + p.map(v => v.toFixed(1)).join(',')); break; }
      }
    }
  }
  return found;
}
const sections = root => root.querySelectorAll('svg').filter(v => v.querySelector('[data-part="row"]'));
const shown = page => sections(page.need('app')).filter(v => v.closest('.panel') && !v.closest('.panel').hidden);

test('no leader of a name or a tag comes from the outside into the gap of a shut door: every scene, both languages', () => {
  let figures = 0;
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, reduce: true });
    for (const scene of page.window.LatchCore.SCENE_NAMES) {
      page.hash('#' + scene);
      for (const svg of shown(page)) {
        figures += 1;
        assert.deepEqual(intoGap(svg), [], lang + ' #' + scene + ' ' + svg.id);
      }
    }
    // The small figures of 「確認問題」 (questions 7 and 16, on the screen
    // and on the printed sheet).
    page.hash('#quiz');
    const quiz = sections(page.need('panel-quiz'));
    assert.equal(quiz.length, 4, lang);
    for (const svg of quiz) {
      figures += 1;
      assert.deepEqual(intoGap(svg), [], lang + ' #quiz ' + svg.id);
    }
    assert.deepEqual(page.errors, []);
  }
  assert.ok(figures > 300, String(figures));
});

test('nor in any frame of a door that closes or opens (the cards of 「ラッチボルト」「デッドボルト」「トイレのドア」)', () => {
  // The start of each card, and the buttons that move its door.
  // (handle-open: card 4 of 「ラッチボルト」 with the door open, whose button closes it.)
  const CARDS = [['latch-close-start', ['latch-close-go']], ['latch-handle-start', ['latch-handle-go']], ['handle-open', ['latch-handle-go']], ['latch-swing-start', ['latch-swing-go']],
    ['latch-reversed-start', ['latch-reversed-go']], ['deadbolt-thrown-start', ['deadbolt-thrown-go']], ['toilet-empty-start', ['toilet-empty-go']],
    ['toilet-push-start', ['toilet-push-go']], ['push-inswing-retracted', ['toilet-push-go']], ['toilet-ways-start', ['toilet-ways-release', 'toilet-ways-push']]];
  let frames = 0;
  for (const lang of ['ja', 'en']) {
    for (const [scene, buttons] of CARDS) {
      for (const id of buttons) {
        const page = boot({ lang, hash: '#' + scene, reduce: false });
        const card = page.need(id).closest('.card');
        page.click(id);
        // page.pending is { frames, timers }: go on while either is waiting.
        for (let t = 0; t < 9000 && (page.pending.frames || page.pending.timers); t += 32) {
          page.tick(32);
          for (const svg of sections(card)) {
            frames += 1;
            assert.deepEqual(intoGap(svg), [], lang + ' ' + id + ' at ' + t + 'ms ' + svg.id);
          }
        }
        assert.deepEqual(page.errors, []);
      }
    }
  }
  assert.ok(frames > 500, String(frames));
});

test('a shut door that opens outward shows its bevel by the dots alone; one that opens inward names it from the room', () => {
  for (const lang of ['ja', 'en']) {
    // 「ラッチボルト」 card 3 shut, and card 5 with both doors shut.
    const page = boot({ lang, hash: '#latch-closed', reduce: true });
    const closed = page.need('latch-close-section');
    assert.equal(closed.querySelector('[data-part="bevel-label"]') === null, true, lang + ': the shut door that opens outward names no bevel');
    assert.ok(closed.querySelector('[data-part="bevel"]'), lang + ': the dots are there');
    page.hash('#swing-compare');
    const rows = page.need('latch-swing-section').querySelectorAll('[data-part="row"]');
    assert.deepEqual(rows.map(r => r.getAttribute('data-swing')), ['in', 'out']);
    const bevels = page.need('latch-swing-section').querySelectorAll('[data-part="bevel-label"]');
    assert.equal(bevels.length, 1, lang);
    // Its words are under the door that opens inward (the room side).
    const words = bevels[0].querySelector('text'), door = rectOf(rows[0].querySelector('[data-part="door"]'));
    assert.ok(num(words, 'y') > door.y1, lang);
    // Card 6: the door fitted the right way is shut, the other not.
    page.hash('#latch-reversed');
    assert.equal(page.need('latch-reversed-section').querySelectorAll('[data-part="bevel-label"]').length, 1, lang);
    // Before the doors close, every bevel has its name.
    page.hash('#latch-swing-start');
    assert.equal(page.need('latch-swing-section').querySelectorAll('[data-part="bevel-label"]').length, 2, lang);
    // The legend of the tab says what dots with no name are, and so does
    // that of 「トイレのドア」 (a latch bolt pushed in while the door is shut).
    page.hash('#latch');
    const legend = page.need('latch-legend').textContent;
    assert.match(legend, lang === 'ja' ? /名前のない点々の模様：ラッチボルトの斜面（外開きの扉を閉めた図では、斜面の名前を出さずに、この模様だけで示す）/ : /Dots with no name: the bevel of the latch bolt \(in a drawing of a shut door that opens outward, the bevel is not named, and these dots alone show it\)/);
    page.hash('#toilet');
    assert.match(page.need('toilet-legend').textContent, lang === 'ja' ? /名前のない点々の模様：ラッチボルトの斜面（扉が閉まったままラッチボルトが引き込まれた図では、斜面の名前を出さずに、この模様だけで示す）/ : /Dots with no name: the bevel of the latch bolt \(in a drawing where the latch bolt is pulled in while the door is still shut, the bevel is not named, and these dots alone show it\)/);
    // 座学05 says it under its figure.
    page.hash('#theory-05');
    assert.match(page.need('card-theory-05').textContent, lang === 'ja' ? /点々の模様が、ラッチボルトの斜面です。/ : /The dots show the bevel of the latch bolt\./);
  }
});

test('ドアまわり6 and 座学02: the faceplate is named on a line above the row of the deadbolt, its leader straight into the door left of the gap; the strike on the frame', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#door-edge', reduce: true });
    for (const id of ['door-edge-view', 'learn-02-edge']) {
      if (id === 'learn-02-edge') page.hash('#theory-02');
      const svg = page.need(id), rows = svg.querySelectorAll('[data-part="row"]');
      const door = rectOf(rows[1].querySelector('[data-part="door"]'));
      const face = svg.querySelector('[data-part="faceplate-label"]'), line = face.querySelectorAll('line')[1];
      const title = rows.length && svg.querySelectorAll('[data-part="row-title"]')[1];
      // Above the title of the row (a second line), its leader nearly upright,
      // entering the door through its outside face left of the edge.
      assert.ok(num(face.querySelector('text'), 'y') < num(title, 'y') - 15, lang + ' ' + id);
      const x = num(line, 'x1') + (num(line, 'x2') - num(line, 'x1')) * (door.y0 - num(line, 'y1')) / (num(line, 'y2') - num(line, 'y1'));
      assert.ok(x < door.x1 - 2.5, lang + ' ' + id + ' ' + x);
      assert.equal(svg.querySelector('[data-part="strike-label"]').getAttribute('data-place'), 'inside', lang + ' ' + id);
      assert.deepEqual(intoGap(svg), [], lang + ' ' + id);
    }
  }
});
