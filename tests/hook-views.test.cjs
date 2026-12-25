'use strict';
// The tab 「鎌デッドボルト」: how its drawings are read. Card 3 says once
// how the hook is drawn from above, with two small frames under the note
// (as it really is, as drawn here), and cards 4 and 5 send the reader
// there; card 3 only names the locks and leaves what the names mean to
// card 08 of 座学. Card 6 shows the hook column open a little before the
// hook stops (its play is one step of the slider), and says that the door
// stop of the hinged door is left out.
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot, load, svgIn, copy } = require('./harness.cjs');
const C = require('../core.js');

// The note starts with the hook as it really is, then each frame by its
// place (the left one, the right one).
const NOTE = '本当の鎌は上下に回り、この例では曲がりが下を向いています（下の左の図）。上からは見えないその曲がりを、この図では横に倒して描いています（下の右の図）。';
const NOTE_EN = 'A real hook turns up and down; in this example its curl points down (the left frame below). The curl cannot be seen from above, so this drawing shows it laid on its side (the right frame below).';
const TO_NOTE = '図の見方は、3の最後の注を見てください。';
const TO_NOTE_EN = 'For how to read the drawing, see the note at the end of card 3.';
const open = (lang, hash) => boot({ lang: lang || 'ja', hash: hash || '#hook' });
const shown = el => { for (let n = el; n && n.nodeType === 1; n = n.parentNode) if (n.getAttribute('display') === 'none') return false; return true; };
const texts = svg => svg.querySelectorAll('text').filter(shown).map(t => t.textContent);
const nums = d => (String(d).match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
const pairs = list => { const out = []; for (let i = 0; i + 1 < list.length; i += 2) out.push([list[i], list[i + 1]]); return out; };
const transformOf = g => {
  const t = g.getAttribute('transform') || '';
  const m = /translate\(([-\d.]+)[ ,]+([-\d.]+)\)/.exec(t);
  return { dx: m ? Number(m[1]) : 0, dy: m ? Number(m[2]) : 0, quarter: /rotate\(-90\)/.test(t) };
};
// A point of a frame in the units of the whole figure.
const onPage = (frame, p) => frame.quarter ? [frame.dx + p[1], frame.dy - p[0]] : [frame.dx + p[0], frame.dy + p[1]];

test('how the plan is drawn is said in card 3 only; cards 4 and 5 send the reader there with a link', () => {
  for (const [lang, note, toNote, label] of [['ja', NOTE, TO_NOTE, '3の最後の注'], ['en', NOTE_EN, TO_NOTE_EN, 'the note at the end of card 3']]) {
    const page = open(lang);
    for (const id of ['card-hook-slide', 'card-hook-apart']) {
      const card = page.need(id);
      assert.equal(card.textContent.includes(note), false, id);
      const foot = card.querySelectorAll('p.small');
      assert.equal(foot.length, 1, id);
      assert.equal(foot[0].textContent, toNote, id);
      const links = foot[0].querySelectorAll('a[data-scene]');
      assert.equal(links.length, 1, id);
      assert.equal(links[0].getAttribute('data-scene'), 'hook-names-meeting', id);
      assert.equal(links[0].textContent, label, id);
    }
    // Card 3 holds the note once, at its end, with the two small frames.
    const names = page.need('card-hook-names');
    assert.equal(names.textContent.split(note).length - 1, 1);
    assert.ok(page.text('hook-turned-note').includes(note));
    assert.equal(names.children.at(-1).id, 'hook-turned');
    assert.deepEqual(copy(page.errors), []);
  }
  // The link opens card 3, with the way back to the card it came from.
  const page = open('ja');
  page.document._fire(page.need('card-hook-apart').querySelector('a[data-scene]'), 'click', { button: 0 });
  assert.equal(page.attr('tab-hook', 'aria-selected'), 'true');
  assert.equal(page.location.hash, '#hook-names-meeting');
  assert.equal(page.text('scene-back'), '← 5に戻る');
  assert.equal(page.need('scene-back').parentNode.id, 'card-hook-names');
  assert.equal(page.scrolled.at(-1).id, 'card-hook-names');
  page.click('scene-back');
  assert.equal(page.active.id, 'card-hook-apart-head');
  assert.deepEqual(copy(page.errors), []);
});

test('card 3 only names the three locks: its lead defines no word, and a link leads to card 08 of 座学', () => {
  for (const lang of ['ja', 'en']) {
    const page = open(lang);
    const leads = page.need('card-hook-names').querySelectorAll('.lead');
    assert.equal(leads.length, 2);
    const words = leads.map(p => p.textContent).join('');
    if (lang === 'ja') {
      // No 召し合わせ, 召合錠 or 引手錠 in the lead, and nothing is called anything.
      assert.doesNotMatch(words, /召し合わせ|召合錠|引手錠|と呼び/);
      assert.equal(leads[0].textContent, '引違い戸は、閉めると2枚の戸が中央で前後に重なります。錠を選ぶと、その錠が付く場所と鎌が出る向きがわかります。');
    } else {
      assert.doesNotMatch(words, /meeting stile|meeting-stile lock|edge lock|is called/i);
    }
    const link = leads[1].querySelectorAll('a[data-lesson]');
    assert.deepEqual(link.map(a => a.getAttribute('data-lesson')), ['08']);
    assert.equal(link[0].textContent, lang === 'ja' ? '座学08' : 'card 08 in the Learn tab');
    // The names stay in the drawing and on the buttons.
    const plan = texts(page.need('hook-names-plan')).join(' ');
    if (lang === 'ja') for (const name of ['召し合わせ', '召合錠', '引手錠']) assert.ok(plan.includes(name), name);
    assert.deepEqual(copy(page.errors), []);
  }
  // The reading of 召し合わせ, which the lead gave before, is in the result.
  const page = open('ja');
  assert.match(page.text('hook-names-result-text'), /^召し合わせ（めしあわせ）に付く錠で/);
  page.click('hook-lock-edge');
  page.click('hook-lock-meeting');
  assert.match(page.text('hook-names-result-text'), /^召し合わせ（めしあわせ）に付く錠で/);
  // The link opens card 08 of 座学, which explains the names.
  page.document._fire(page.need('card-hook-names').querySelector('a[data-lesson="08"]'), 'click', { button: 0 });
  assert.equal(page.attr('tab-learn', 'aria-selected'), 'true');
  assert.match(page.need('card-theory-08').textContent, /召合錠/);
  assert.ok(page.$('card-theory-08-back'), 'the way back to the tab');
  assert.deepEqual(copy(page.errors), []);
});

test('the two small frames: as it really is (seen from the side, the curl points down) and as drawn here (seen from above, the curl to the side)', () => {
  const page = open('ja');
  const svg = page.need('hook-names-turned');
  assert.equal(svg.getAttribute('viewBox'), '0 0 360 180');
  assert.equal(svg.getAttribute('data-figure'), 'fig-hook-turned');
  assert.equal(svg.getAttribute('role'), 'img');
  // Under the note, not a .stage: the scenes of card 3 keep the plan alone
  // as their figure (the figure of a card is its pairs, grids and stages).
  assert.equal(svg.closest('.stage'), null);
  assert.ok(svg.closest('.hook-turned-fig') !== null);
  assert.equal(page.need('hook-turned').firstElementChild.id, 'hook-turned-note');
  const card = page.need('card-hook-names');
  const all = card.querySelectorAll('.pair, .stage-grid, .stage');
  assert.deepEqual(all.filter(el => !all.some(other => other !== el && other.contains(el))).map(el => el.querySelector('svg').id), ['hook-names-plan']);
  // The words of the two frames.
  const words = texts(svg);
  for (const w of ['本当の向き', '横から見た図', 'この図の向き', '上から見た図']) assert.equal(words.filter(t => t === w).length, 1, w);
  assert.equal(words.filter(t => t === '室外').length, 2);
  assert.equal(words.filter(t => t === '室内').length, 2);
  for (const w of ['上', '下']) assert.equal(words.filter(t => t === w).length, 1, w);
  assert.match(svg.querySelector('title').textContent, /本当の向きとこの図の向き/);
  assert.match(svg.querySelector('desc').textContent, /横から見た図/);
  // The frame from the side is the frame from above turned a quarter.
  const T = page.window.LatchHookTab.TURNED;
  const sideG = svg.querySelector('[data-part="turned-side"]'), aboveG = svg.querySelector('[data-part="turned-above"]');
  const side = transformOf(sideG), above = transformOf(aboveG);
  assert.equal(side.quarter, true);
  assert.equal(above.quarter, false);
  for (const g of [sideG, aboveG]) {
    for (const part of ['outer-door', 'inner-door', 'strike', 'faceplate', 'strike-box', 'lock-case', 'hook']) assert.ok(g.querySelector('[data-part="' + part + '"]'), part);
  }
  const hookPts = g => pairs(nums(g.querySelector('[data-part="hook"]').getAttribute('d')));
  const half = T.band / 2;
  // Seen from the side: the arm runs from the room side (right) to the
  // outside (left), and the curl hangs below it; nothing rises above the
  // arm, so from above the curl hides under it.
  const s = hookPts(sideG).map(p => onPage(side, p));
  assert.ok(Math.max(...s.map(p => p[1])) > side.dy + half + 6, 'the curl hangs down');
  assert.ok(Math.min(...s.map(p => p[1])) >= side.dy - half - 1e-6, 'nothing above the arm');
  assert.ok(Math.max(...s.map(p => p[0])) > side.dx + T.gap, 'the arm starts in the inner door (the room, right)');
  assert.ok(Math.min(...s.map(p => p[0])) < side.dx, 'the curl is in the outer door (the outside, left)');
  // Seen from above (as F3): the arm goes up to the outside, the curl lies
  // to the side.
  const a = hookPts(aboveG).map(p => onPage(above, p));
  assert.ok(Math.min(...a.map(p => p[0])) < above.dx - half - 6, 'the curl lies to the side');
  assert.ok(Math.max(...a.map(p => p[0])) <= above.dx + half + 1e-6);
  assert.ok(Math.min(...a.map(p => p[1])) < above.dy, 'the arm reaches the outer door (the outside, up)');
  // The spaces: in the frame from the side, the outside left of the outer
  // door and the room right of the inner door, both at the same height
  // inside the height of the doors (they read as left and right, not as
  // top and bottom), with 上 over the frame and 下 under it; in the frame
  // from above, the outside over the doors and the room under them.
  const label = (side_, x0, x1) => svg.querySelectorAll('[data-side="' + side_ + '"]').filter(t => Number(t.getAttribute('x')) >= x0 && Number(t.getAttribute('x')) <= x1);
  const [sOut] = label('outside', 0, T.arrow.x0), [sRoom] = label('room', 0, T.arrow.x0);
  assert.equal(sOut.getAttribute('text-anchor'), 'end');
  assert.ok(Number(sOut.getAttribute('x')) <= side.dx - T.thick, 'the outside left of the outer door');
  assert.ok(Number(sRoom.getAttribute('x')) >= side.dx + T.gap + T.thick, 'the room right of the inner door');
  assert.equal(sOut.getAttribute('y'), sRoom.getAttribute('y'));
  const y = Number(sOut.getAttribute('y'));
  assert.ok(y > side.dy + T.side.reach[0] && y < side.dy + T.side.reach[1], 'inside the height of the doors');
  const up = svg.querySelector('[data-part="turned-up"]'), down = svg.querySelector('[data-part="turned-down"]');
  assert.equal(up.textContent, '上');
  assert.equal(down.textContent, '下');
  assert.ok(Number(up.getAttribute('y')) < side.dy + T.side.reach[0] && Number(down.getAttribute('y')) > side.dy + T.side.reach[1]);
  assert.equal(Number(up.getAttribute('x')), side.dx);
  assert.equal(Number(down.getAttribute('x')), side.dx);
  const [aOut] = label('outside', T.arrow.x1, T.w), [aRoom] = label('room', T.arrow.x1, T.w);
  assert.ok(Number(aOut.getAttribute('y')) < above.dy - T.thick);
  assert.ok(Number(aRoom.getAttribute('y')) > above.dy + T.gap + T.thick);
  // The arrow between the two frames, from the left one to the right one.
  const arrow = pairs(nums(svg.querySelector('[data-part="turned-arrow"]').getAttribute('points')));
  assert.ok(Math.min(...arrow.map(p => p[0])) >= T.arrow.x0 - 1e-6 && Math.max(...arrow.map(p => p[0])) <= T.arrow.x1 + 1e-6);
  assert.deepEqual(copy(page.errors), []);
});

test('the small frames use the lines of the figures, stay readable on a 320px screen, and keep their words apart', () => {
  const win = load(['core.js', 'draw.js', 'ui.js', 'hook.js']);
  const H = win.LatchHookTab, D = win.LatchDiagrams, T = H.TURNED, M = D.MATERIALS;
  let count = 0;
  for (const lang of ['ja', 'en']) {
    const svg = svgIn(win, 'turned-' + (++count));
    H.drawTurned(svg, { lang });
    for (const g of svg.querySelectorAll('[data-part="turned-side"], [data-part="turned-above"]')) {
      // The lock case dashed, the strike box solid, the plates thick and
      // dark, the hook dark gray, the doors in fine lines.
      assert.equal(g.querySelector('[data-part="lock-case"]').getAttribute('stroke-dasharray'), D.LINE.case.dash);
      assert.equal(g.querySelector('[data-part="strike-box"]').getAttribute('stroke-dasharray'), null);
      assert.equal(g.querySelector('[data-part="strike-box"]').getAttribute('fill'), D.PAPER);
      for (const part of ['strike', 'faceplate']) for (const r of g.querySelector('[data-part="' + part + '"]').querySelectorAll('rect')) assert.equal(r.getAttribute('fill'), M.plate.fill, part);
      assert.equal(g.querySelector('[data-part="hook"]').getAttribute('fill'), M.deadbolt.fill);
      for (const part of ['outer-door', 'inner-door']) assert.match(g.querySelector('[data-part="' + part + '"]').getAttribute('fill'), /pattern-wood/);
    }
    assert.equal(svg.querySelectorAll('marker').length, 0);
    assert.equal(svg.querySelectorAll('linearGradient').length, 0);
    // No word under 15 units: 11px or more where the figure is 270px wide
    // (it is 280px on a 320px screen).
    const ts = svg.querySelectorAll('text');
    for (const t of ts) assert.ok(Number(t.getAttribute('font-size')) >= 15, t.textContent);
    assert.ok(D.pxFor(15, T.w, 270) >= D.MIN_PX);
    // Every word inside the figure, and the words of each frame on its own
    // side of the arrow.
    for (const t of ts) {
      const size = Number(t.getAttribute('font-size')), w = D.measure(t.textContent, size), x = Number(t.getAttribute('x'));
      const anchor = t.getAttribute('text-anchor') || 'start';
      const left = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
      assert.ok(left >= 0 && left + w <= T.w, lang + ': ' + t.textContent);
      assert.ok(left + w <= T.arrow.x0 || left >= T.arrow.x1, lang + ': ' + t.textContent + ' runs into the arrow');
      assert.ok(Number(t.getAttribute('y')) <= T.h - 4, t.textContent);
    }
    if (lang === 'en') {
      assert.doesNotMatch(svg.textContent, /[ぁ-んァ-ヶ一-龠]/);
      for (const w of ['As it really is', 'Seen from the side', 'As drawn here', 'Seen from above']) assert.ok(ts.some(t => t.textContent === w), w);
    }
  }
});

test('the small frames are drawn again in English when the language changes', () => {
  const page = open('ja');
  page.click('language');
  const words = texts(page.need('hook-names-turned'));
  for (const w of ['As it really is', 'Seen from the side', 'As drawn here', 'Seen from above', 'Outside', 'Room', 'Up', 'Down']) assert.ok(words.includes(w), w);
  assert.doesNotMatch(page.need('hook-names-turned').textContent, /[ぁ-んァ-ヶ一-龠]/);
  assert.equal(page.text('hook-turned-note').includes(NOTE_EN), true);
  assert.deepEqual(copy(page.errors), []);
});

test('座学08: under its note, the same two small frames as card 3, drawn when the tab is shown and again in English; the figure of its scenes stays the plan', () => {
  for (const [lang, note, words] of [['ja', NOTE, ['本当の向き', '横から見た図', 'この図の向き', '上から見た図']], ['en', NOTE_EN, ['As it really is', 'Seen from the side', 'As drawn here', 'Seen from above']]]) {
    const page = open(lang, '#theory-08');
    const card = page.need('card-theory-08');
    const svg = page.need('learn-08-turned');
    assert.equal(svg.getAttribute('data-figure'), 'fig-learn-08-turned');
    assert.equal(svg.getAttribute('viewBox'), '0 0 360 180');
    // Last in the card, right under the note; not a .stage, so the scene
    // theory-08 and the figures for print keep the plan alone.
    assert.equal(svg.closest('.stage'), null);
    assert.equal(card.children.at(-1) === svg.parentNode, true);
    assert.equal(svg.parentNode.classList.contains('hook-turned-fig'), true);
    const before = card.children.at(-2);
    assert.equal(before.classList.contains('small') && before.textContent.includes(note), true);
    assert.deepEqual(card.querySelectorAll('.stage svg').map(s => s.id), ['learn-08-plan']);
    // The same frames as in card 3: words, title and description.
    const here = page.need('hook-names-turned');
    for (const w of words) assert.equal(texts(svg).filter(t => t === w).length, 1, lang + ' ' + w);
    assert.deepEqual(copy(texts(svg)), copy(texts(here)));
    assert.equal(svg.querySelector('title').textContent, here.querySelector('title').textContent);
    assert.equal(svg.querySelector('desc').textContent, here.querySelector('desc').textContent);
    assert.equal(svg.querySelectorAll('[data-part="hook"]').length, 2);
    assert.deepEqual(copy(page.errors), []);
  }
  // A change of language draws them again (the tab draws its figures when
  // it is next shown).
  const page = open('ja', '#theory-08');
  page.click('language');
  assert.doesNotMatch(page.need('learn-08-turned').textContent, /[ぁ-んァ-ヶ一-龠]/);
  assert.ok(texts(page.need('learn-08-turned')).includes('As it really is'));
  assert.deepEqual(copy(page.errors), []);
});

// ---- Card 6.

const figure = (page, bolt) => page.need('hook-pry-' + bolt);
const shift = svg => Number(/translate\(([-\d.]+)/.exec(svg.querySelector('[data-pose="door"]').getAttribute('transform'))[1]);
const stopShown = svg => { const n = svg.querySelector('[data-pose="stop"]'); return Boolean(n) && n.getAttribute('display') !== 'none'; };

test('card 6: the hook column opens a little with the first step, as the straight one does, and stays there', () => {
  const page = open('ja');
  const S = page.window.LatchHookTab.SIDE;
  for (let k = 0; k <= 6; k++) {
    page.input('hook-pry-k', k);
    const hook = figure(page, 'hook'), straight = figure(page, 'straight');
    assert.equal(shift(straight), -C.pry(k) * S.unit || 0, 'k=' + k);
    assert.equal(shift(hook), k === 0 ? 0 : -C.HOOK.pryStep * S.unit, 'k=' + k);
    assert.equal(stopShown(hook), k >= 1, 'k=' + k);
    if (k === 1) assert.equal(shift(hook), shift(straight), 'the first step moves both doors alike');
    // The gap of the hook column, once open, is three times the gap of the
    // shut door or more: it reads as open.
    if (k >= 1) assert.ok(S.gap - shift(hook) >= 3 * S.gap, 'k=' + k);
  }
  assert.deepEqual(copy(page.errors), []);
});

test('card 6: the hook of the hinged door waits one step behind the strike, with the curl of the other hook, in the same strike as the straight column', () => {
  const win = load(['core.js', 'draw.js', 'ui.js', 'hook.js']);
  const H = win.LatchHookTab, S = H.SIDE;
  const G = H.sideGeometry('swing'), G0 = H.sideGeometry();
  const strikeBack = S.edge + S.gap + S.plate;
  assert.ok(Math.abs(G.pivot[0] + G.tip[0] - strikeBack - (C.HOOK.pryPlay * S.unit + S.clear)) < 1e-9);
  assert.ok(Math.abs(G0.pivot[0] + G0.tip[0] - strikeBack - (C.HOOK.c * S.unit + S.clear)) < 1e-9);
  // The same curl, on an arm longer by the larger play.
  assert.ok(Math.abs(G.Ro - G0.Ro) < 1e-9);
  assert.ok(Math.abs(G.ao - G0.ao - (C.HOOK.pryPlay - C.HOOK.c) * S.unit) < 1e-9);
  assert.deepEqual(copy(G.pivot), copy(G0.pivot));
  // The slots and the strike box of the other hook: the strike of the two
  // columns stays the same (the straight column of card 6 does not change),
  // and the thrown hook fits them: what crosses a plate is within its slot,
  // and what is behind the strike is within the strike box.
  for (const name of ['faceSlot', 'strikeSlot', 'box']) assert.deepEqual(copy(G[name]), copy(G0[name]), name);
  const strips = [[S.edge - S.face, S.edge, G.faceSlot], [S.edge + S.gap, strikeBack, G.strikeSlot], [strikeBack + 0.01, strikeBack + S.box.depth, G.box]];
  for (const p of G.pts) {
    const x = G.pivot[0] + p[0], y = G.pivot[1] + p[1];
    for (const [x0, x1, slot] of strips) if (x >= x0 && x <= x1) assert.ok(y > slot[0] && y < slot[1], x + ',' + y);
    assert.ok(x < strikeBack + S.box.depth, 'within the depth of the strike box: ' + x);
  }
  // Thrown and pulled one step, the tip meets the back of the strike (a
  // hairline left) where the circle of ここで止まる is.
  const svg = svgIn(win, 'pry-hook');
  H.drawSide(svg, { bolt: 'hook', door: 'swing', thrown: 1, gap: C.pry(1) });
  const tipX = G.pivot[0] + G.tip[0] - C.HOOK.pryPlay * S.unit;
  assert.ok(Math.abs(tipX - strikeBack - S.clear) < 1e-9);
  const ring = svg.querySelector('[data-part="stop-mark"] circle');
  assert.ok(Math.abs(Number(ring.getAttribute('cx')) - (strikeBack + S.clear / 2)) < 0.01);
  // The sliding doors keep their hook (K1, K2 and 座学07 draw it).
  const slide = svgIn(win, 'pull-hook');
  H.drawSide(slide, { bolt: 'hook', door: 'sliding', thrown: 1, gap: C.HOOK.pull });
  assert.equal(slide.querySelector('[data-pose="door"]').getAttribute('transform'), 'translate(' + (-C.HOOK.c * S.unit) + ' 0)');
});

test('card 6: no line, path or arrow is drawn inside the gap of the hook column, at any step (only the hook crosses it)', () => {
  const page = open('ja');
  const S = page.window.LatchHookTab.SIDE, strikeX = S.edge + S.gap;
  for (let k = 0; k <= 6; k++) {
    page.input('hook-pry-k', k);
    const svg = figure(page, 'hook'), face = S.edge + shift(svg);
    const inGap = p => p[0] > face + 0.5 && p[0] < strikeX - 0.5 && p[1] > 0 && p[1] < S.h;
    for (const el of svg.querySelectorAll('line, path, polygon, polyline').filter(shown)) {
      // (The patterns in defs have their own small units.)
      if (el.getAttribute('data-part') === 'hook' || el.closest('defs')) continue;
      // Points of the element in the units of the figure (the door group
      // moves with the pull).
      const dx = el.closest('[data-pose="door"]') ? shift(svg) : 0;
      let pts;
      if (el.localName === 'line') pts = [[+el.getAttribute('x1'), +el.getAttribute('y1')], [+el.getAttribute('x2'), +el.getAttribute('y2')]];
      else pts = pairs(nums(el.getAttribute(el.localName === 'path' ? 'd' : 'points')));
      pts = pts.map(p => [p[0] + dx, p[1]]);
      assert.equal(pts.some(inGap), false, 'k=' + k + ': ' + (el.getAttribute('data-part') || (el.parentNode && el.parentNode.getAttribute('data-part')) || el.localName));
    }
  }
  assert.deepEqual(copy(page.errors), []);
});

test('card 6 says that the door stop of the hinged door is left out (with a link to card 15), and so does the fold of what is simplified', () => {
  for (const [lang, line, simple] of [
    ['ja', '図は、開き戸の戸当たりを省いています（戸当たりは座学15で見ます）。', '6の開き戸の図では、戸当たりを省いた'],
    ['en', 'The drawings leave out the door stop of the hinged door (card 15 in the Learn tab shows the door stop).', 'In card 6, the drawings of the hinged door leave out the door stop']]) {
    const page = open(lang);
    const smalls = page.need('card-hook-pry').querySelectorAll('p.small');
    const stop = smalls.filter(p => p.textContent === line);
    assert.equal(stop.length, 1, lang);
    assert.deepEqual(stop[0].querySelectorAll('a[data-lesson]').map(a => a.getAttribute('data-lesson')), ['15']);
    assert.ok(page.need('hook-simple').querySelectorAll('li').some(li => li.textContent === simple), lang);
    assert.deepEqual(copy(page.errors), []);
  }
});

test('card 6 says the hook moved a little: in the result from 1 to 3, and in the words read aloud of the hook column', () => {
  const page = open('ja');
  for (const k of [1, 2, 3]) {
    page.input('hook-pry-k', k);
    assert.equal(page.text('hook-pry-result-text'), '鎌は少し動いて受座の裏で止まり、まっすぐなデッドボルトもまだ受座に入っています。', 'k=' + k);
    assert.equal(figure(page, 'hook').querySelector('desc').textContent, '扉は少し動いたところで、鎌が受座の裏に引っかかって止まっています。', 'k=' + k);
  }
  const en = open('en', '#hook-pry-holding');
  assert.equal(en.text('hook-pry-result-text'), 'The hook moves a little and stops behind the strike, and the straight deadbolt is still in its strike too.');
  assert.match(figure(en, 'hook').querySelector('desc').textContent, /^The door has moved a little and stopped, with the hook caught behind the strike\.$/);
  assert.deepEqual(copy(page.errors.concat(en.errors)), []);
});
