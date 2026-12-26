'use strict';
// Cards 5 and 6 of 「トイレのドア」: the push on the bevel is a thin plate
// that comes into the gap from the outside, along the edge of the door,
// meets the bevel of the latch bolt and goes on as the latch bolt goes in.
// Checked on the figures as the page draws them, frame by frame: the plate
// lies in the gap, clear of the frame, the strike, the door and the latch
// bolt, with its end on the bevel. Also: the words that tell it, the latch
// bolt of card 4 against the lip and the strike, and the deadlatch named
// only as a lock of front doors. Nodes of the test DOM are never handed to
// assert: only numbers, strings and booleans.
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot, copy } = require('./harness.cjs');
const C = require('../core.js');

const num = (el, a) => Number(el.getAttribute(a));
const rectOf = r => ({ x0: num(r, 'x'), y0: num(r, 'y'), x1: num(r, 'x') + num(r, 'width'), y1: num(r, 'y') + num(r, 'height') });
// The corners of a path of straight pieces (M x y L x y ... Z).
const pointsOf = node => (String(node.getAttribute('d')).match(/-?[\d.]+ -?[\d.]+/g) || []).map(p => p.split(' ').map(Number));
const boxOf = pts => ({ x0: Math.min(...pts.map(p => p[0])), y0: Math.min(...pts.map(p => p[1])), x1: Math.max(...pts.map(p => p[0])), y1: Math.max(...pts.map(p => p[1])) });
const meets = (a, b) => a.x0 < b.x1 - 0.05 && b.x0 < a.x1 - 0.05 && a.y0 < b.y1 - 0.05 && b.y0 < a.y1 - 0.05;
const inPoly = (p, poly) => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
};
const toEdge = (p, a, b) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(a[0] + t * dx - p[0], a[1] + t * dy - p[1]);
};
// How deep a point is inside a shape (0 when outside it).
const depth = (p, poly) => inPoly(p, poly) ? Math.min(...poly.map((a, i) => toEdge(p, a, poly[(i + 1) % poly.length]))) : 0;
const cornersOf = b => [[b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y1]];

// What a section shows, in the units of its drawing (y grows from the
// outside, at the top, to the inside of the cubicle).
function look(svg) {
  const one = sel => svg.querySelector(sel);
  const door = rectOf(one('[data-part="door"]'));
  const latch = pointsOf(one('[data-part="latch"]').querySelector('path'));
  const face = one('[data-part="bevel-face"]');
  const solid = one('[data-part="force-plate"]'), ghost = one('[data-part="force-before"]');
  const word = one('[data-part="force-text"]');
  return {
    door, latch,
    frame: rectOf(one('[data-part="frame"]')),
    strike: one('[data-part="strike"]').querySelectorAll('rect').map(rectOf),
    lip: pointsOf(one('[data-part="lip"]')),
    bevel: [[num(face, 'x1'), num(face, 'y1')], [num(face, 'x2'), num(face, 'y2')]],
    clip: rectOf(one('#' + svg.id + '-row0-clip rect')),
    plate: solid ? boxOf(pointsOf(solid)) : ghost ? boxOf(pointsOf(ghost)) : null,
    solid: Boolean(solid), ghost: Boolean(ghost), pushes: svg.querySelectorAll('[data-part="force"]').length,
    word: word ? word.textContent : null,
    desc: one('desc').textContent
  };
}
// Where the line of the bevel is at x.
const bevelAt = (v, x) => { const [a, b] = v.bevel; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); };
// The sections this tab asks for (as tests/toilet.test.cjs records them).
function spy(record) {
  return win => {
    const real = win.LatchSection;
    win.LatchSection = Object.freeze(Object.assign({}, real, {
      draw(svg, opts) {
        if (/^toilet-/.test(svg.id)) record.push({ id: svg.id, row: JSON.parse(JSON.stringify(opts.rows[0])) });
        return real.draw(svg, opts);
      }
    }));
  };
}
const last = (record, id) => record.filter(r => r.id === id).at(-1).row;

const PUSHES = [['toilet-push-start', 'toilet-push-go', 'toilet-push-fig'], ['toilet-ways-start', 'toilet-ways-push', 'toilet-ways-fig']];
const WORD = { ja: '板', en: 'Thin plate' };

test('cards 5 and 6: no plate before the press; pressed, the plate comes in from the outside along the edge of the door, meets the bevel, and goes on as the latch bolt goes in', () => {
  for (const lang of ['ja', 'en']) {
    for (const [scene, button, id] of PUSHES) {
      const at = lang + ' ' + button;
      const record = [];
      const page = boot({ lang, hash: '#' + scene, reduce: false, inject: spy(record) });
      const start = look(page.need(id));
      assert.deepEqual([start.pushes, start.plate, start.word], [0, null, null], at + ' before the press');
      page.click(button);
      const seen = [];
      for (let t = 0; t < 4000 && (page.pending.frames || page.pending.timers); t += 16) {
        page.tick(16);
        seen.push(Object.assign(look(page.need(id)), { t, row: last(record, id) }));
      }
      assert.ok(seen.length > 100, at + ' ' + seen.length);
      const gapWidth = start.strike[0].x0 - start.door.x1;
      assert.ok(gapWidth > 10, at);
      let entering = 0, pushing = 0, opening = 0, endOfSolid = null;
      seen.forEach(function (v, i) {
        const w = at + ' at ' + v.t + 'ms';
        const P = v.plate, m = v.row.marks;
        // One plate in every frame of the push, never an arrow.
        assert.deepEqual([v.pushes, v.solid !== v.ghost, m.force], [1, true, 'side'], w);
        // A long thin rectangle against the edge of the door (the face of
        // the faceplate), thinner than half the gap, clear of the strike.
        assert.ok(Math.abs(P.x0 - start.door.x1) < 0.05, w + ' against the edge of the door: ' + P.x0);
        assert.ok(P.x1 - P.x0 > 2 && P.x1 - P.x0 < gapWidth / 2, w + ' thin: ' + (P.x1 - P.x0));
        assert.ok(P.y1 - P.y0 > 10 * (P.x1 - P.x0), w + ' long');
        assert.ok(P.x1 < start.strike[0].x0 - 3, w + ' clear of the strike');
        // It comes from the outside: its outer end runs out of the row.
        assert.ok(P.y0 < v.clip.y0, w + ' from the outside');
        // Through no wall: not over the frame, the strike plate or its lip.
        assert.equal(meets(P, v.frame), false, w + ' over the frame');
        assert.equal(v.strike.some(s => meets(P, s)), false, w + ' over the strike');
        assert.equal(cornersOf(P).some(c => depth(c, v.lip) > 0.1), false, w + ' over the lip');
        if (v.ghost) {
          // The door has moved off: the plate stays in fine dots where it
          // was when the push ended (the door shut).
          opening += 1;
          assert.ok(v.row.gap > 0.02 && m.opened === true && m.insert === 1, w);
          assert.ok(Math.abs(P.y1 - endOfSolid) < 0.2, w + ' stays where it was: ' + P.y1 + ' ' + endOfSolid);
          assert.equal(v.word, WORD[lang], w);
          return;
        }
        // The door is still shut (or has only just started): the plate is
        // not over the door, and not over the latch bolt.
        assert.ok(v.row.gap <= 0.02, w);
        assert.equal(meets(P, v.door), false, w + ' over the door');
        assert.equal(cornersOf(P).some(c => depth(c, v.latch) > 0.3), false, w + ' over the latch bolt');
        assert.equal(v.latch.some(c => depth(c, cornersOf(P)) > 0.3), false, w + ' the latch bolt in the plate');
        const meet = bevelAt(v, P.x0);
        if (m.insert < 1) {
          // On its way in: the latch bolt all the way out, the door shut,
          // the end of the plate short of the bevel; no word yet.
          entering += 1;
          assert.deepEqual([v.row.gap, v.row.latch, v.word], [0, 1, null], w);
          assert.ok(P.y1 < meet + 0.05, w + ' not past the bevel: ' + P.y1 + ' ' + meet);
          if (m.insert < 0.9) assert.ok(P.y1 < meet - 5, w + ' short of the bevel: ' + P.y1 + ' ' + meet);
        } else {
          // In: its end is on the bevel, where the slope crosses the face
          // of the faceplate, however far the latch bolt has gone in. Once
          // the door has started to open (it has barely moved yet), the push
          // is over: the plate stays where it was, and does not ride away
          // with the door.
          if (v.row.gap === 0) {
            pushing += 1;
            assert.ok(Math.abs(P.y1 - meet) < 0.6, w + ' on the bevel: ' + P.y1 + ' ' + meet);
          } else {
            assert.equal(m.opened, true, w);
            assert.ok(Math.abs(P.y1 - endOfSolid) < 0.2, w + ' stays where the push ended: ' + P.y1 + ' ' + endOfSolid);
          }
          assert.equal(v.word, WORD[lang], w);
          // The latch bolt goes in no further than the push asks.
          assert.ok(v.row.latch >= 0.3 - 1e-9, w);
        }
        // It only goes further in.
        if (i > 0 && seen[i - 1].solid) assert.ok(P.y1 >= seen[i - 1].plate.y1 - 0.75, w + ' only further in: ' + P.y1 + ' ' + seen[i - 1].plate.y1);
        endOfSolid = v.row.gap === 0 ? P.y1 : endOfSolid;
      });
      // The three parts, in this order: the plate comes in (about 0.7 s),
      // the latch bolt goes in (about 0.55 s), the door opens (about 0.65 s).
      assert.ok(entering >= 38 && entering <= 46, at + ' entering ' + entering);
      assert.ok(pushing >= 30 && pushing <= 38, at + ' pushing ' + pushing);
      assert.ok(opening >= 30, at + ' opening ' + opening);
      const order = seen.map(v => v.ghost ? 'c' : v.row.marks.insert < 1 ? 'a' : 'b').join('');
      assert.match(order, /^a+b+c+$/, at);
      // The plate starts beyond the outside face of the door, and at the
      // start of the push its end is at the outer edge of the latch bolt.
      assert.ok(seen[0].plate.y1 < start.door.y0, at + ' starts outside');
      const first = seen.find(v => v.row.marks.insert === 1);
      assert.ok(Math.abs(first.plate.y1 - Math.min(...first.latch.map(p => p[1]))) < 0.6, at + ' meets the bevel at the outer edge of the latch bolt');
      // The end: the door open, the latch bolt as far in as the push moved
      // it, the plate in fine dots, the result read once.
      const end = seen.at(-1);
      assert.deepEqual([end.row.gap, end.row.latch, end.ghost, end.row.marks.openedTag !== null], [0.55, 0.3, true, true], at);
      assert.equal(page.attr(id.replace('-fig', '-result') + '-live', 'aria-live'), 'polite', at);
      assert.deepEqual(copy(page.errors), [], at);
    }
  }
});

test('the plate goes on with the latch bolt: at every reach of the latch bolt its end is on the bevel; pushed in just enough, the tip of the latch bolt is clear of the strike', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#push-inswing-retracted', reduce: true });
    const v = look(page.need('toilet-push-fig'));
    assert.deepEqual([v.pushes, v.solid, v.ghost, v.word], [1, true, false, WORD[lang]], lang);
    assert.ok(Math.abs(v.plate.y1 - bevelAt(v, v.plate.x0)) < 0.6, lang + ' on the bevel');
    assert.equal(cornersOf(v.plate).some(c => depth(c, v.latch) > 0.3), false, lang + ' over the latch bolt');
    // The tip of the latch bolt: still out of the faceplate, and short of
    // the face of the strike, so that the door can pass.
    const tip = Math.max(...v.latch.map(p => p[0]));
    assert.ok(tip > v.door.x1 + 3 && tip < v.strike[0].x0 - 2, lang + ' tip ' + tip + ' between ' + v.door.x1 + ' and ' + v.strike[0].x0);
    // The end of the plate has gone past the outer edge of the latch bolt
    // (it rode down the bevel), and not past its far edge.
    const ys = v.latch.map(p => p[1]);
    assert.ok(v.plate.y1 > Math.min(...ys) + 5 && v.plate.y1 < Math.max(...ys) - 1, lang);
    assert.deepEqual(copy(page.errors), [], lang);
  }
  // The same in the shared sizes: pulled in to 0.3, the tip is at 0.105 of
  // the thickness of the door, short of the gap of 0.14.
  const M = C.MODEL;
  assert.ok(M.latchOut * 0.3 < M.gap);
  assert.equal(M.bevel, M.latchOut);
});

test('the emergency release of card 6, cards 2 and 4, and every start: never a plate', () => {
  const record = [];
  const page = boot({ lang: 'ja', hash: '#toilet-ways-start', reduce: false, inject: spy(record) });
  page.click('toilet-ways-release');
  let frames = 0;
  for (let t = 0; t < 4000 && (page.pending.frames || page.pending.timers); t += 16) {
    page.tick(16);
    frames += 1;
    const v = look(page.need('toilet-ways-fig'));
    assert.deepEqual([v.pushes, v.plate, v.word], [0, null, null], 'release at ' + t + 'ms');
  }
  assert.ok(frames > 60, String(frames));
  assert.ok(record.filter(r => r.id === 'toilet-ways-fig').every(r => r.row.marks.force === null && r.row.marks.insert === null));
  for (const [scene, id] of [['toilet-privacy-start', 'toilet-privacy-fig'], ['privacy-locked', 'toilet-privacy-fig'], ['toilet-empty-start', 'toilet-empty-fig'], ['locked-empty', 'toilet-empty-fig'],
    ['toilet-push-start', 'toilet-push-fig'], ['toilet-ways-start', 'toilet-ways-fig'], ['two-ways-emergency', 'toilet-ways-fig']]) {
    const still = boot({ lang: 'ja', hash: '#' + scene, reduce: true });
    assert.equal(still.need(id).querySelectorAll('[data-part="force"]').length, 0, scene);
    assert.doesNotMatch(still.need(id).querySelector('desc').textContent, /板/, scene);
  }
});

test('the plate while things change: ゆっくり takes three times as long; reduced motion, a change of tab, of language or of scene go straight to the end; the buttons wait while it moves', () => {
  // ゆっくり: at 0.7 s the plate is still on its way in (it is in at 2.1 s).
  const slow = boot({ lang: 'ja', hash: '#toilet-push-start', reduce: false });
  slow.click('slow');
  slow.click('toilet-push-go');
  slow.tick(16);
  for (let t = 0; t < 704; t += 16) slow.tick(16);
  let v = look(slow.need('toilet-push-fig'));
  assert.deepEqual([v.solid, v.word], [true, null]);
  assert.ok(v.plate.y1 < bevelAt(v, v.plate.x0) - 5, 'slow: still on its way in');
  for (let t = 704; t < 2128; t += 16) slow.tick(16);
  v = look(slow.need('toilet-push-fig'));
  assert.equal(v.word, '板');
  assert.ok(Math.abs(v.plate.y1 - bevelAt(v, v.plate.x0)) < 0.6, 'slow: in at 2.1 s');
  // While it moves the button waits: a press changes nothing.
  assert.equal(slow.attr('toilet-push-go', 'aria-disabled'), 'true');
  const before = slow.need('toilet-push-fig').innerHTML;
  slow.click('toilet-push-go');
  assert.equal(slow.need('toilet-push-fig').innerHTML, before);
  slow.settle();
  assert.equal(look(slow.need('toilet-push-fig')).ghost, true);
  // Reduced motion: the end at once (the plate in fine dots), no frame.
  const reduced = boot({ lang: 'ja', hash: '#toilet-push-start', reduce: true });
  reduced.click('toilet-push-go');
  assert.equal(reduced.pending.frames, 0);
  v = look(reduced.need('toilet-push-fig'));
  assert.deepEqual([v.ghost, v.solid, v.word], [true, false, '板']);
  // A change of tab, of language, or a scene ends the movement at its end.
  for (const how of ['tab', 'language', 'scene']) {
    for (const [scene, button, id] of PUSHES) {
      const page = boot({ lang: 'ja', hash: '#' + scene, reduce: false });
      page.click(button);
      page.tick(16);
      page.tick(320);
      assert.equal(look(page.need(id)).solid, true, how);
      if (how === 'tab') page.click('tab-learn'); else if (how === 'language') page.click('language'); else page.hash('#locked-empty');
      assert.equal(page.window.LatchUI.playing(), 0, how + ' ' + button);
      v = look(page.need(id));
      assert.deepEqual([v.ghost, v.solid, v.word], [true, false, how === 'language' ? 'Thin plate' : '板'], how + ' ' + button);
      assert.deepEqual(copy(page.errors), [], how);
    }
  }
  // Card 6: while the plate moves, both buttons wait.
  const ways = boot({ lang: 'ja', hash: '#toilet-ways-start', reduce: false });
  ways.click('toilet-ways-push');
  ways.tick(16);
  ways.tick(300);
  assert.deepEqual(['toilet-ways-release', 'toilet-ways-push'].map(id => ways.attr(id, 'aria-disabled')), ['true', 'true']);
  const shot = ways.need('toilet-ways-fig').innerHTML;
  ways.click('toilet-ways-release');
  assert.equal(ways.need('toilet-ways-fig').innerHTML, shot);
});

test('the words read aloud follow the plate: coming in, pushing the bevel, then left in fine dots; the result is read once, at the end', () => {
  const READ = {
    ja: { entering: '外側から、板が隙間に入ってきます。', force: '隙間に入った板が、ラッチボルトの斜面を押しています。', left: '斜面を押した板は、扉が開く前の位置に細かい点線で残しています。', before: '細かい点線で囲んだ所は、開く前の扉の位置です。' },
    en: { entering: 'A thin plate comes into the gap from the outside.', force: 'A thin plate in the gap pushes the bevel of the latch bolt.', left: 'The thin plate that pushed the bevel stays in fine dots where it was before the door opened.', before: 'The area outlined in fine dots is where the door was before it opened.' }
  };
  for (const lang of ['ja', 'en']) {
    const R = READ[lang];
    const page = boot({ lang, hash: '#toilet-push-start', reduce: false });
    const desc = () => page.need('toilet-push-fig').querySelector('desc').textContent;
    assert.equal([R.entering, R.force, R.left].some(s => desc().includes(s)), false, lang);
    page.click('toilet-push-go');
    page.tick(16);
    page.tick(304);
    assert.equal(desc().endsWith(R.entering), true, lang + ' ' + desc());
    assert.equal(page.attr('toilet-push-result-live', 'aria-live'), 'off', lang);
    page.tick(608);
    assert.equal(desc().endsWith(R.force), true, lang + ' ' + desc());
    page.tick(608);
    assert.equal(desc().endsWith(R.left), true, lang + ' ' + desc());
    assert.equal(page.attr('toilet-push-result-live', 'aria-live'), 'off', lang);
    page.settle();
    assert.equal(desc().endsWith(R.left + (lang === 'en' ? ' ' : '') + R.before), true, lang + ' ' + desc());
    assert.equal(page.attr('toilet-push-result-live', 'aria-live'), 'polite', lang);
    // The frame between (its scene): the plate pushes.
    const between = boot({ lang, hash: '#push-inswing-retracted', reduce: true });
    assert.equal(between.need('toilet-push-fig').querySelector('desc').textContent.endsWith(R.force), true, lang);
    // No sentence says a force without what pushes any more.
    for (const scene of ['push-inswing', 'push-inswing-retracted', 'two-ways-push']) {
      const still = boot({ lang, hash: '#' + scene, reduce: true });
      assert.doesNotMatch(still.need('panel-toilet').textContent, lang === 'ja' ? /押す力|力がかかっています/ : /pushing force|A force pushes/i, lang + ' ' + scene);
    }
    assert.deepEqual(copy(page.errors), [], lang);
  }
});

test('card 5 says what pushes in the figure and why the card shows it; the plate is only named (no size, material, way to make or to put it in); the drawings leave the door stop out', () => {
  const WHY = {
    ja: 'このカードでは、防犯（ラッチボルトだけでは錠にならないこと）と緊急時（中の人を助け出すとき）の知識として、この原理を確かめます。外から開けるために錠のメーカーが用意した方法は、非常解錠です（3でたどります）。',
    en: 'This card shows the principle as knowledge for security (a latch bolt alone does not make a lock) and for emergencies (when someone inside has to be rescued). The way the lock manufacturer provides for opening the door from outside is the emergency release (followed in card 3).'
  };
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#toilet' });
    const card = page.need('card-toilet-push');
    const lead = card.querySelectorAll(':scope > .lead').map(p => p.textContent).join('');
    assert.equal(lead.endsWith(lang === 'ja' ? '「斜面に沿って押し込む」のボタンを押すと、図の隙間に薄い板が入ってきて、この斜面を押します。' : 'When you press “Push in along the bevel”, a thin plate comes into the gap in the drawing and pushes this bevel.'), true, lead);
    // Why: the last of the lines under the result (the result and its two
    // lines stay where they were).
    const notes = card.querySelectorAll(':scope > .note').map(p => p.textContent);
    assert.equal(notes.length, 3, lang);
    assert.equal(notes[2], WHY[lang]);
    // The way the lock manufacturer provides is the emergency release
    // (card 6 says the same of the two cases).
    assert.match(page.need('card-toilet-ways').textContent, lang === 'ja' ? /錠のメーカーが、外から開けるために用意した方法です。/ : /This is the way the lock manufacturer provides for opening it from outside\./);
    assert.match(page.need('card-toilet-ways').textContent, lang === 'ja' ? /錠のメーカーが用意した開け方ではなく/ : /This is not a way the lock manufacturer provides/);
    // The button, the title and the result keep their words.
    assert.equal(page.text('toilet-push-go'), lang === 'ja' ? '斜面に沿って押し込む' : 'Push in along the bevel');
    // Every sentence on the plate, in the cards and the folds of the tab:
    // 「板」 or 「薄い板」 (a thin plate) and what it does, nothing on the
    // plate itself.
    // (Read piece by piece: a paragraph, a line of a list, a word of a figure.)
    const pieces = page.need('panel-toilet').querySelectorAll('p, li, text, desc, td, th').map(n => n.textContent);
    const about = pieces.flatMap(t => lang === 'ja' ? t.split('。') : t.split(/(?<=\.)\s/)).filter(s => lang === 'ja' ? s.includes('板') : /\bplates?\b/i.test(s));
    assert.ok(about.length >= 4, lang + ' ' + about.length);
    for (const s of about) {
      assert.match(s, lang === 'ja' ? /板/ : /\bthin plate\b/i, s);
      assert.doesNotMatch(s, lang === 'ja' ? /大きさ|長さ|幅|厚|素材|材質|金属|プラスチック|作り方|作る|用意|角度|こつ|コツ|戸当たりを(?:よけ|越)/ : /size|\blength\b|\bwide\b|width|thick|material|metal|plastic|\bmake\b|\bmade\b|\bangle\b|where to|trick|past the door stop|round the door stop/i, s);
    }
    // The drawings of cards 5 and 6 leave the door stop out, and say so.
    for (const id of ['card-toilet-push', 'card-toilet-ways']) {
      assert.match(page.need(id).querySelector('p.small').textContent, lang === 'ja' ? /戸当たりは省いています/ : /leaves? out the door stop/, id);
      assert.equal(page.need(id).querySelectorAll('svg [data-part="door-stop"]').length, 0, id);
    }
    assert.deepEqual(copy(page.errors), [], lang);
  }
});

test('the legend and the list of what is simplified: the plate has a sample of its own, in the fill of the plate of the figures; the thick arrow is only the way the door closes', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#toilet' });
    const UI = page.window.LatchUI, D = page.window.LatchDiagrams;
    assert.equal(UI.SWATCHES.includes('push'), true);
    assert.equal(new RegExp('^<svg [^>]+><rect [^>]*fill="' + D.MATERIALS.push.fill + '"[^>]*/></svg>$').test(UI.swatch('push')), true, UI.swatch('push'));
    // Told apart from the samples next to it in black and white too: the
    // plate is lighter than the faceplate and the strike, darker than the
    // latch bolt.
    const gray = hex => { const v = parseInt(hex.slice(1), 16); return 0.299 * (v >> 16) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255); };
    assert.ok(gray(D.MATERIALS.push.fill) - gray(D.MATERIALS.plate.fill) >= 40 && gray(D.MATERIALS.latch.fill) - gray(D.MATERIALS.push.fill) >= 40);
    page.toggle('toilet-legend', true);
    const items = page.need('toilet-legend').querySelectorAll('li').map(li => li.textContent);
    const plate = lang === 'ja' ? '明るい色の細長い帯：斜面に沿ってラッチボルトを押し込む板' : 'Long bright strip: the thin plate that pushes the latch bolt in along its bevel';
    const arrow = lang === 'ja' ? '太い黒の矢印：扉が閉まる向き' : 'Thick black arrow: the way the door closes';
    assert.equal(items.indexOf(plate) >= 0 && items.indexOf(arrow) === items.indexOf(plate) + 1, true, items.join(' / '));
    // The sample is the plate's (a bar), the arrow's is the arrow.
    const samples = page.need('toilet-legend').querySelectorAll('li').map(li => li.querySelector('svg.swatch').innerHTML);
    assert.match(samples[items.indexOf(plate)], new RegExp('^<rect [^>]*fill="' + D.MATERIALS.push.fill + '"'));
    assert.match(samples[items.indexOf(arrow)], /^<polygon /);
    page.toggle('toilet-simplified', true);
    const simplified = page.need('toilet-simplified').querySelectorAll('li').map(li => li.textContent);
    assert.equal(simplified.includes(lang === 'ja' ? '扉が開いたあとの図では、閉まっていたときの扉の位置を細かい点線で示した。板も、扉が動く前の位置に細かい点線で残した（押し続けているのではない）。斜面に沿って押し込まれたラッチボルトは、扉が開いたあとも押し込まれた位置のまま描いた（実際は、押されなくなるとバネで出てくる）'
      : 'Once a door has opened, fine dots show where it was when shut. The thin plate stays in fine dots where it was before the door moved (it is no longer pushing). A latch bolt pushed in along its bevel is drawn where it was pushed in to, even after the door has opened (in fact its spring pushes it out again once nothing pushes it)'), true, simplified.join(' / '));
    assert.equal(simplified.includes(lang === 'ja' ? '板は、斜面を押す物を示す形だけを描いた' : 'The thin plate is drawn only as a shape that stands for what pushes the bevel'), true, simplified.join(' / '));
    assert.equal(simplified.some(s => (lang === 'ja' ? /戸当たりは省いた/ : /leave out the door stop/).test(s)), true);
    assert.deepEqual(copy(page.errors), [], lang);
  }
});

test('the deadlatch is named as a lock of front doors, after the toilet lock that a push does not open; never tied to the emergency release', () => {
  const NOTE = {
    ja: 'つまみで小さなデッドボルトを出す型の表示錠では、デッドボルトに斜面がないので押し込まれず、扉は開きません。玄関などの錠でも、デッドボルトで閉まった扉は、同じ理由で開きません。玄関などの錠には、ラッチボルトが斜面に沿って押し込まれないようにガードピンで止めるデッドラッチ（座学11・座学14）もあります。デッドラッチで閉まった扉は、受座の穴が合っていてガードピンが受座の面で押し込まれていれば、斜面を押されても開きません。',
    en: 'With a privacy lock whose thumbturn throws a small deadbolt, the deadbolt has no bevel, so it is not pushed in and the door does not open. On a front door or the like, too, a door held shut by a deadbolt does not open, for the same reason. Some locks of front doors and the like are deadlatches (see card 11 and card 14 in the Learn tab), which use a guard pin so that the latch bolt cannot be pushed in along its bevel. A door held by a deadlatch does not open when the bevel is pushed, if its strike opening fits and the face of the strike holds the guard pin in.'
  };
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#toilet' });
    const note = page.need('card-toilet-ways').querySelector(':scope > .note');
    assert.equal(note.textContent, NOTE[lang]);
    assert.deepEqual(note.querySelectorAll('a.lesson-link').map(a => a.getAttribute('data-lesson')), ['11', '14']);
    // In the whole tab, the deadlatch comes only in this line, and first
    // as a lock of front doors.
    const text = page.need('panel-toilet').textContent;
    const word = lang === 'ja' ? /デッドラッチ/g : /deadlatch/gi;
    assert.equal((text.match(word) || []).length, 2, lang);
    assert.equal((note.textContent.match(word) || []).length, 2, lang);
    assert.match(note.textContent, lang === 'ja' ? /玄関などの錠には、[^。]*デッドラッチ/ : /Some locks of front doors and the like are deadlatches/);
    // No sentence joins the deadlatch (or the guard pin) and the emergency release.
    // (Read piece by piece: a paragraph, a line of a list, a cell.)
    const sentences = page.need('panel-toilet').querySelectorAll('p, li, td, th, desc').flatMap(n => n.textContent.split(lang === 'ja' ? '。' : /(?<=\.)\s/));
    assert.ok(sentences.length > 60, String(sentences.length));
    for (const s of sentences) {
      assert.equal((lang === 'ja' ? /デッドラッチ|ガードピン/ : /deadlatch|guard pin/i).test(s) && (lang === 'ja' ? /非常解錠/ : /emergency release/i).test(s), false, s);
    }
    assert.deepEqual(copy(page.errors), [], lang);
  }
});

test('card 4 with the latch bolt whose whole reach is the bevel: closing, it never cuts into the lip or the strike, rides the face of the strike, and springs out when shut', () => {
  const record = [];
  const page = boot({ lang: 'ja', hash: '#toilet-empty-start', reduce: false, inject: spy(record) });
  const id = 'toilet-empty-fig';
  page.click('toilet-empty-go');
  let frames = 0, riding = 0, pushedIn = 0;
  for (let t = 0; t < 4000 && (page.pending.frames || page.pending.timers); t += 16) {
    page.tick(16);
    if (!(page.pending.frames || page.pending.timers)) break;
    frames += 1;
    const v = look(page.need(id)), r = last(record, id), w = 'at ' + t + 'ms';
    // Points along the bevel, the flat side and the tip of the latch bolt.
    const [a, b] = v.bevel, tip = v.latch.reduce((m, p) => p[0] > m[0] ? p : m);
    const pts = [];
    for (let k = 0; k <= 20; k += 1) pts.push([a[0] + (b[0] - a[0]) * k / 20, a[1] + (b[1] - a[1]) * k / 20]);
    pts.push(tip);
    const strikes = v.strike.map(cornersOf);
    const deep = Math.max(...pts.map(p => Math.max(depth(p, v.lip), ...strikes.map(s => depth(p, s)))));
    assert.ok(deep < 1, w + ' cuts ' + deep.toFixed(2) + ' into the strike or its lip (gap ' + r.gap + ', latch ' + r.latch + ')');
    if (r.latch < 0.999) pushedIn += 1;
    // Sliding along the face of the strike: the tip is at that face.
    if (r.gap > 0 && r.gap <= 0.35 && r.latch < 0.999) {
      riding += 1;
      assert.ok(Math.abs(tip[0] - v.strike[0].x0) < 1, w + ' tip ' + tip[0] + ' face ' + v.strike[0].x0);
    }
    assert.equal(v.pushes, 0, w);
  }
  assert.ok(frames > 80 && pushedIn > 40 && riding > 20, [frames, pushedIn, riding].join(' '));
  const end = last(record, id);
  assert.deepEqual([end.gap, end.latch], [0, 1]);
  // Shut: the latch bolt is in the opening of the strike, past its face.
  const shut = look(page.need(id));
  assert.ok(Math.max(...shut.latch.map(p => p[0])) > shut.strike[0].x0 + 10);
  // The sizes the closing follows (latchAt): where the lip first meets the
  // bevel, the latch bolt is still all the way out.
  const at = page.window.LatchToiletTab.latchAt;
  assert.equal(at(0.9), 1);
  assert.ok(at(0.5) < 1 && at(0.5) > at(0.36));
  assert.ok(Math.abs(at(0.2) * C.MODEL.latchOut - C.MODEL.gap) < 0.006);
  assert.deepEqual(copy(page.errors), []);
});
