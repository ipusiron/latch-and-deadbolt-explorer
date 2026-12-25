'use strict';
// Two marks of the sections: the name of the fine dots where a door was
// before it opened (cards 5 and 6 of 「トイレのドア」), and the room kept for
// the whole open door in card 6 of 「デッドボルト」 (its outside face shows in
// both rows). Checked on the figures as the page draws them. Nodes of the
// test DOM are never handed to assert: only numbers, strings and booleans.
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot, copy } = require('./harness.cjs');

const num = (el, a) => Number(el.getAttribute(a));
const rectOf = r => ({ x0: num(r, 'x'), y0: num(r, 'y'), x1: num(r, 'x') + num(r, 'width'), y1: num(r, 'y') + num(r, 'height') });
const boxOfPoints = node => {
  const v = (String(node.getAttribute('points') || node.getAttribute('d')).match(/-?[\d.]+/g) || []).map(Number);
  const xs = v.filter((_, i) => i % 2 === 0), ys = v.filter((_, i) => i % 2 === 1);
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
};
const meets = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
const side = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
const cross = (a, b) => side(a[0], a[1], b[0]) * side(a[0], a[1], b[1]) < 0 && side(b[0], b[1], a[0]) * side(b[0], b[1], a[1]) < 0;
const toDot = (p, a, b) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(a[0] + t * dx - p[0], a[1] + t * dy - p[1]);
};
// The leaders of the names and of the tags: { part, a, b, dot }.
const leadersOf = svg => svg.querySelectorAll('[data-part$="-label"], [data-part="tag-leader"], [data-part="hit-words"]').map(g => {
  const l = g.querySelectorAll('line').find(x => x.getAttribute('stroke') !== '#ffffff'), dot = g.querySelector('circle');
  return l ? { part: g.getAttribute('data-name') || g.getAttribute('data-part'), a: [num(l, 'x1'), num(l, 'y1')], b: [num(l, 'x2'), num(l, 'y2')], dot: dot ? [num(dot, 'cx'), num(dot, 'cy')] : null } : null;
}).filter(Boolean);
// The box of the row (its clip): nothing of the row is drawn outside it.
const clipOf = (svg, i) => rectOf(svg.querySelector('#' + svg.id + '-row' + i + '-clip rect'));

const WORDS = { ja: '開く前の扉の位置', en: 'Where the door was' };
const READ = { ja: '細かい点線で囲んだ所は、開く前の扉の位置です。', en: 'The area outlined in fine dots is where the door was before it opened.' };
const ENDS = [['push-inswing', 'toilet-push-fig'], ['two-ways-push', 'toilet-ways-fig'], ['two-ways-emergency', 'toilet-ways-fig']];

test('toilet 5 and 6: once the door has opened, its fine dots are named 開く前の扉の位置, above the row, with a short leader straight down to the dotted face', () => {
  for (const lang of ['ja', 'en']) {
    for (const [scene, id] of ENDS) {
      const at = lang + ' #' + scene;
      const page = boot({ lang, hash: '#' + scene, reduce: true });
      const svg = page.need(id);
      const labels = svg.querySelectorAll('[data-part="door-before-label"]');
      assert.equal(labels.length, 1, at);
      const label = labels[0];
      assert.equal(label.querySelector('text').textContent, WORDS[lang], at);
      // The words have the size of the names (the name of the door stands on the same line).
      const door = svg.querySelector('[data-part="door-label"] text');
      assert.equal(label.querySelector('text').getAttribute('font-size'), door.getAttribute('font-size'), at);
      assert.equal(label.querySelector('text').getAttribute('y'), door.getAttribute('y'), at);
      // A straight leader down to the face of the shut door (the top of the
      // fine dots), near its corner by the edge of the door, with its dot there.
      const dots = rectOf(svg.querySelector('[data-part="door-before"]'));
      const line = label.querySelectorAll('line')[1], dot = label.querySelector('circle');
      const a = [num(line, 'x1'), num(line, 'y1')], b = [num(line, 'x2'), num(line, 'y2')];
      assert.ok(Math.abs(a[0] - b[0]) < 0.01, at + ' straight down');
      assert.ok(Math.abs(b[1] - dots.y0) < 0.01, at + ' on the dotted face');
      assert.ok(b[0] > dots.x1 - 10 && b[0] < dots.x1 - 3, at + ' near the corner, inside the dots: ' + b[0]);
      assert.deepEqual([num(dot, 'cx'), num(dot, 'cy')], b, at);
      // It starts in the band above the row (the words of the side and the
      // frame are under it), on the white card of the words.
      const clip = clipOf(svg, 0), card = rectOf(label.querySelector('[data-part="name-card"]'));
      assert.ok(a[1] < clip.y0 && card.y1 <= clip.y0, at + ' above the row');
      assert.ok(a[0] > card.x0 + 4 && a[0] < card.x1 - 4 && a[1] >= card.y1 - 0.5, at + ' from the foot of the words');
      assert.ok(card.x0 >= 0 && card.x1 <= 360, at + ' inside the figure');
      // Clear of the other names (their cards), of the words of the push and
      // of the dotted plate (the dot and its white edge).
      for (const other of svg.querySelectorAll('[data-part="name-card"]')) {
        if (other.parentNode === label) continue;
        assert.ok(!meets(card, rectOf(other)), at + ' meets the name ' + other.parentNode.getAttribute('data-name'));
      }
      const ring = { x0: b[0] - 4.5, y0: b[1] - 4.5, x1: b[0] + 4.5, y1: b[1] + 4.5 };
      const words = svg.querySelector('[data-part="force-text-card"] rect'), ghost = svg.querySelector('[data-part="force-before"]');
      assert.equal(Boolean(words) && Boolean(ghost), scene !== 'two-ways-emergency', at);
      if (words) assert.ok(!meets(ring, rectOf(words)) && !meets(card, rectOf(words)), at + ' the words of the push');
      if (ghost) assert.ok(ghost.localName === 'path' && !meets(ring, boxOfPoints(ghost)), at + ' the dotted plate');
      // No leader crosses it, none passes its dot, and it passes no dot.
      const mine = { a, b };
      for (const L of leadersOf(svg)) {
        if (L.part === 'door-before') continue;
        assert.ok(!cross([mine.a, mine.b], [L.a, L.b]), at + ' crosses ' + L.part);
        assert.ok(toDot(b, L.a, L.b) >= 6, at + ' the leader of ' + L.part + ' passes the dot');
        if (L.dot) assert.ok(toDot(L.dot, a, b) >= 6, at + ' passes the dot of ' + L.part);
      }
      // Read aloud as well (the description of the figure).
      assert.ok(svg.querySelector('desc').textContent.endsWith(READ[lang]), at + ' ' + svg.querySelector('desc').textContent);
      assert.deepEqual(copy(page.errors), []);
    }
  }
});

test('toilet 5 and 6: no such name at the start, in the frame between, or while the door moves; the plate of the push stays in fine dots where it was, with its word', () => {
  for (const lang of ['ja', 'en']) {
    for (const [scene, id] of [['toilet-push-start', 'toilet-push-fig'], ['push-inswing-retracted', 'toilet-push-fig'], ['toilet-ways-start', 'toilet-ways-fig']]) {
      const page = boot({ lang, hash: '#' + scene, reduce: true });
      const svg = page.need(id);
      assert.equal(svg.querySelector('[data-part="door-before-label"]'), null, lang + ' ' + scene);
      assert.equal(svg.querySelector('desc').textContent.includes(READ[lang]), false, lang + ' ' + scene);
    }
    for (const [scene, button, id] of [['toilet-push-start', 'toilet-push-go', 'toilet-push-fig'], ['toilet-ways-start', 'toilet-ways-push', 'toilet-ways-fig'], ['toilet-ways-start', 'toilet-ways-release', 'toilet-ways-fig']]) {
      const page = boot({ lang, hash: '#' + scene, reduce: false });
      page.click(button);
      let frames = 0, dotted = 0;
      for (let t = 0; t < 9000 && (page.pending.frames || page.pending.timers); t += 32) {
        page.tick(32);
        // (Until the movement itself has ended: what the page does right
        // after it, such as bringing the result into sight, is not a frame
        // of the door.)
        if (!page.window.LatchUI.playing()) break;
        const svg = page.need(id);
        frames += 1;
        if (svg.querySelector('[data-part="door-before"]')) dotted += 1;
        assert.equal(svg.querySelector('[data-part="door-before-label"]'), null, lang + ' ' + button + ' at ' + t + 'ms');
      }
      // The fine dots show while the door opens; the name comes with the end.
      assert.ok(frames > 10 && dotted > 3, lang + ' ' + button + ' ' + frames + ' ' + dotted);
      const svg = page.need(id);
      assert.equal(svg.querySelectorAll('[data-part="door-before-label"]').length, 1, lang + ' ' + button);
      // The push: the plate in fine dots where it was (no plate drawn solid), and its word.
      if (button !== 'toilet-ways-release') {
        assert.equal(svg.querySelectorAll('[data-part="force"]').length, 1);
        assert.equal(svg.querySelector('[data-part="force"]').getAttribute('data-over'), 'true');
        assert.equal(svg.querySelectorAll('[data-part="force-before"]').length, 1);
        assert.equal(svg.querySelectorAll('[data-part="force-plate"]').length, 0);
        assert.equal(svg.querySelector('[data-part="force-text"]').textContent, lang === 'ja' ? '板' : 'Thin plate');
      }
      assert.deepEqual(copy(page.errors), []);
    }
  }
});

test('deadbolt 6: the open door stays whole in both rows, its outside face in the figure, at the start and all the way to the frame', () => {
  const inside = (svg, at) => {
    const rows = svg.querySelectorAll('[data-part="row"]');
    assert.equal(rows.length, 2, at);
    rows.forEach((row, i) => {
      const clip = clipOf(svg, i), door = rectOf(row.querySelector('[data-part="door"]'));
      // The door opens outward (up): its outside face is its top edge.
      assert.ok(door.y0 >= clip.y0 + 2 && door.y1 <= clip.y1 - 2, at + ' row ' + i + ': ' + door.y0.toFixed(1) + ' in ' + clip.y0.toFixed(1));
    });
  };
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#deadbolt-thrown-start', reduce: true });
    const svg = page.need('deadbolt-thrown-section');
    inside(svg, lang + ' start');
    // Open far enough: the deadbolt is clear of the frame, and the lip does
    // not touch the latch bolt yet.
    const rows = svg.querySelectorAll('[data-part="row"]');
    const bolt = rectOf(rows[1].querySelector('[data-part="deadbolt"] rect')), frame = rectOf(rows[1].querySelector('[data-part="frame"]'));
    assert.ok(frame.y0 - bolt.y1 >= 5, lang + ' the deadbolt clear of the frame: ' + (frame.y0 - bolt.y1).toFixed(1));
    const B = page.window.LatchDeadboltTab, L = page.window.LatchLatchTab;
    assert.equal(L.latchAt(B.GAP.thrown), 1);
    assert.ok(B.GAP.thrown > B.GAP.frame + 0.1);
    assert.deepEqual(copy(page.errors), []);
  }
  // Every frame of the door closing, in both rows.
  const page = boot({ lang: 'ja', hash: '#deadbolt-thrown-start', reduce: false });
  page.click('deadbolt-thrown-go');
  let frames = 0;
  for (let t = 0; t < 9000 && (page.pending.frames || page.pending.timers); t += 32) {
    page.tick(32);
    inside(page.need('deadbolt-thrown-section'), 'at ' + t + 'ms');
    frames += 1;
  }
  assert.ok(frames > 10, String(frames));
  inside(page.need('deadbolt-thrown-section'), 'end');
  assert.ok(page.need('deadbolt-thrown-section').querySelector('[data-part="hit-words"]') !== null);
  assert.deepEqual(copy(page.errors), []);
});

test('deadbolt 3 to 5 keep their scale; card 6 alone takes room for the whole door, in a frame of the same shape', () => {
  const page = boot({ lang: 'ja', hash: '#deadbolt', reduce: true });
  const thick = {}, boxes = {};
  for (const key of ['thumbturn', 'handle', 'keys', 'thrown']) {
    const svg = page.need('deadbolt-' + key + '-section');
    boxes[key] = svg.getAttribute('viewBox');
    thick[key] = num(svg.querySelector('[data-part="row"] [data-part="door"]'), 'height');
  }
  assert.deepEqual([boxes.thumbturn, boxes.handle, boxes.keys, boxes.thrown], ['0 0 360 400', '0 0 360 400', '0 0 360 400', '0 0 360 400']);
  assert.ok(thick.thumbturn === thick.handle && thick.handle === thick.keys, JSON.stringify(thick));
  // The scale of the lock case view of two rows as before (travel 0.9, the bolts kept in sight).
  const S = page.window.LatchSection;
  const two = [{ cut: 'latch' }, { cut: 'deadbolt' }];
  assert.ok(Math.abs(thick.keys - S.layout({ view: 'case', frame: true, rows: two }).s) < 0.02, String(thick.keys));
  assert.ok(Math.abs(thick.thrown - S.layout({ view: 'case', frame: true, travel: page.window.LatchDeadboltTab.GAP.thrown, whole: true, rows: two }).s) < 0.02, String(thick.thrown));
  assert.ok(thick.thrown < thick.keys && thick.thrown > thick.keys * 0.85, JSON.stringify(thick));
  assert.deepEqual(copy(page.errors), []);
});
