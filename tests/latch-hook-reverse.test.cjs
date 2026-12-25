'use strict';
// Two cards whose button does the opposite once they have moved, in place of
// 最初に戻す: card 4 of 「ラッチボルト」 (the lever handle opens the door, then
// 扉を閉める closes it as card 3 does, and the button opens it again) and
// card 1 of 「鎌デッドボルト」 (サムターンを回す throws both bolts, then
// サムターンを逆に回す takes them back into the lock case the way they came,
// in the same time). Both can be pressed again and again; the other cards
// of these tabs keep 最初に戻す.
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot, load, svgIn, copy } = require('./harness.cjs');
const C = require('../core.js');

const WORDS = {
  open: ['レバーハンドルを操作して扉を開ける', 'Operate the lever handle and open the door'],
  shut: ['扉を閉める', 'Close the door'],
  turn: ['サムターンを回す', 'Turn the thumbturn'],
  back: ['サムターンを逆に回す', 'Turn the thumbturn back']
};
const AGAIN = ['最初に戻す', 'Start over'];
const IDLE = 'ボタンを押すと、ここに結果が出ます。';
const WAIT = '動いている間は押せません。';
const SPEC = {
  opened: 'ラッチボルトが扉の中に引き込まれて扉が開き、レバーハンドルを離すと、ラッチボルトはバネでまた出ました。',
  // The closing of card 3, on the way and at the end.
  during: '斜面が受座の舌に当たり、ラッチボルトが扉の中へ押し込まれています。',
  closed: '穴の位置でラッチボルトがバネの力で飛び出し、受座の穴に入りました。',
  thrown: 'まっすぐなデッドボルトは受座の穴に入り、鎌デッドボルトは支点を軸に回って受座の裏に回り込みました。',
  returned: '鎌デッドボルトは支点を軸に逆に回り、2本とも錠箱の中に戻りました。',
  tags: { open: '扉が開いた状態', latched: '仮締まり（アンロック状態）' }
};
const lang = i => (i ? 'en' : 'ja');

// A stand-in for LatchSection that records what the latch tab asks it to draw.
function recorder() {
  const calls = [];
  const inject = win => {
    win.LatchSection = Object.freeze({
      MODEL: win.LatchCore.MODEL,
      draw(svg, opts) { calls.push({ id: svg.id, opts: JSON.parse(JSON.stringify(opts)) }); },
      drawStrip(svg, opts) { calls.push({ id: svg.id, opts: JSON.parse(JSON.stringify(opts)) }); }
    });
  };
  const since = (mark, id) => calls.slice(mark).filter(c => c.id === id).map(c => c.opts);
  const last = id => { for (let i = calls.length - 1; i >= 0; i -= 1) if (calls[i].id === id) return calls[i].opts; return null; };
  return { calls, inject, since, last };
}
const shown = (page, id) => ({ text: page.text(id + '-text'), tag: page.need(id + '-tag').hidden ? '' : page.text(id + '-tag') });
// The words a button shows (and reads aloud) now: card 4 of 「ラッチボルト」
// holds both its words, the ones not used now hidden (aria-hidden).
function shownWords(page, id) {
  const now = page.need(id).querySelector('.word-sets>span:not([aria-hidden])');
  return now === null ? page.text(id) : now.textContent;
}
// Run the clock in frames until no movement is left; the time it took.
function untilStill(page, limit = 4000) {
  const from = page.window._time.now;
  for (let i = 0; i < limit && page.window.LatchUI.playing(); i += 1) page.tick(16);
  return page.window._time.now - from;
}

// ---- 「ラッチボルト」 card 4.

test('latch card 4: the button opens the door with the lever handle, then 扉を閉める closes it, and the first button opens it again; never 最初に戻す', () => {
  for (const i of [0, 1]) {
    const page = boot({ lang: lang(i), hash: '#latch', reduce: false });
    const go = 'latch-handle-go';
    const T = page.window.LatchLatchTab.TEXT;
    assert.equal(shownWords(page, go), WORDS.open[i]);
    // In Japanese the words break only between 「レバーハンドルを」「操作して」「扉を開ける」.
    if (!i) assert.equal(page.need(go).querySelectorAll('wbr').length, 2);
    for (let round = 0; round < 2; round += 1) {
      page.click(go);
      assert.equal(page.attr(go, 'aria-disabled'), 'true');
      assert.equal(page.text(go + '-why'), i ? 'You can’t press this while it is moving.' : WAIT);
      untilStill(page);
      assert.equal(shownWords(page, go), WORDS.shut[i], 'round ' + round);
      assert.equal(page.attr(go, 'aria-disabled'), null);
      assert.equal(page.text(go + '-why'), '');
      assert.deepEqual(shown(page, 'latch-handle-result'), { text: T.handle.done[i], tag: T.tags.open[i] });
      page.click(go);
      assert.equal(page.attr(go, 'aria-disabled'), 'true');
      untilStill(page);
      assert.equal(shownWords(page, go), WORDS.open[i], 'round ' + round);
      assert.equal(page.attr(go, 'aria-disabled'), null);
      // Shut again: the end of the closing of card 3, and the tag of a latched door.
      assert.deepEqual(shown(page, 'latch-handle-result'), { text: T.close.done[i], tag: T.tags.latched[i] });
    }
    assert.notEqual(shownWords(page, go), AGAIN[i]);
    assert.deepEqual(copy(page.errors), []);
  }
});

test('latch card 4: the button holds both its words in one place, the ones not used now hidden, so that it keeps the height of the longer ones', () => {
  const page = boot({ lang: 'ja', hash: '#latch', reduce: true });
  const go = 'latch-handle-go';
  const look = () => {
    const sets = page.need(go).querySelectorAll('.word-sets>span');
    return { now: page.attr(go, 'data-words'), sets: sets.map(s => [s.getAttribute('data-set'), s.textContent, s.getAttribute('aria-hidden')]) };
  };
  assert.deepEqual(copy(look()), { now: 'open', sets: [['open', WORDS.open[0], null], ['shut', WORDS.shut[0], 'true']] });
  // The main button of the card, with the line under it that says why it waits.
  assert.equal(page.need(go).classList.contains('primary'), true);
  assert.equal(page.attr(go, 'aria-describedby'), go + '-why');
  assert.equal(page.need(go).closest('.controls') !== null, true);
  page.click(go);
  assert.deepEqual(copy(look()), { now: 'shut', sets: [['open', WORDS.open[0], 'true'], ['shut', WORDS.shut[0], null]] });
  page.click(go);
  assert.deepEqual(copy(look()).now, 'open');
  // Built again in English, with the words for now.
  page.click(go);
  page.click('language');
  assert.deepEqual(copy(look()), { now: 'shut', sets: [['open', WORDS.open[1], 'true'], ['shut', WORDS.shut[1], null]] });
  // Both lie in one cell, the one not used now hidden (base.css, as for every
  // button with sets of words: tests/ui.test.cjs); the words stay whole
  // (they break only at | in Japanese).
  const css = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'css', 'bolts.css'), 'utf8');
  assert.equal(/#latch-handle-go\{[^}]*word-break:keep-all;overflow-wrap:anywhere/.test(css), true);
  assert.deepEqual(copy(page.errors), []);
});

test('latch card 4: 扉を閉める closes the door as card 3 does: the lip pushes the bevel in, it stops there with the words of the way, and the latch bolt springs into the opening', () => {
  const rec = recorder();
  const page = boot({ lang: 'ja', hash: '#latch', reduce: false, inject: rec.inject });
  const L = page.window.LatchLatchTab;
  page.click('latch-handle-go');
  untilStill(page);
  let mark = rec.calls.length;
  page.click('latch-handle-go');
  // Read once, at the end: quiet while it moves; the result held as it was.
  assert.equal(page.attr('latch-handle-result-live', 'aria-live'), 'off');
  assert.deepEqual(shown(page, 'latch-handle-result'), { text: SPEC.opened, tag: SPEC.tags.open });
  // (In whole frames of 16ms, so that the frames below fall as those of card 3.)
  page.tick(16 * 63);
  // Stopped where the end of the lip presses on the bevel: the words of the
  // way (unread), the tag of the open door (it is not shut yet).
  assert.deepEqual(shown(page, 'latch-handle-result'), { text: SPEC.during, tag: SPEC.tags.open });
  assert.equal(page.attr('latch-handle-result-live', 'aria-live'), 'off');
  const paused = rec.last('latch-handle-section').rows[0];
  assert.ok(Math.abs(paused.gap - L.GAP.pause) < 1e-9 && paused.latch < 1 && paused.latch > 0.5, JSON.stringify([paused.gap, paused.latch]));
  untilStill(page);
  assert.equal(page.attr('latch-handle-result-live', 'aria-live'), 'polite');
  assert.deepEqual(shown(page, 'latch-handle-result'), { text: SPEC.closed, tag: SPEC.tags.latched });
  const rows = rec.since(mark, 'latch-handle-section').map(o => o.rows[0]);
  assert.ok(rows.length > 20, String(rows.length));
  // The door only moves toward shut; the latch bolt stays out until the
  // bevel meets the lip, goes in, and is all the way out at the end.
  for (let k = 1; k < rows.length; k += 1) assert.ok(rows[k].gap <= rows[k - 1].gap + 1e-9, String(k));
  for (const r of rows) if (r.gap >= L.GAP.touch) assert.equal(r.latch, 1);
  // At the most it goes in until its tip is level with the face of the strike.
  const M = page.window.LatchCore.MODEL;
  assert.ok(Math.abs(Math.min(...rows.map(r => r.latch)) - M.gap / M.latchOut) < 1e-6, String(Math.min(...rows.map(r => r.latch))));
  assert.deepEqual([rows.at(-1).gap, rows.at(-1).latch], [0, 1]);
  // The arrow of the closing door while it moves; the tag of the let-go
  // lever handle is gone from the first frame; the link stays thin.
  assert.ok(rows.slice(0, -1).every(r => r.gap === 0 || r.marks.closing === true), 'the closing arrow');
  assert.equal(rows.at(-1).marks.closing, false);
  assert.ok(rows.every(r => r.marks.tags.length === 0 && r.marks.link.active === false));
  // The lever handle is not touched (the strip keeps it still, as the card's part).
  for (const s of rec.since(mark, 'latch-handle-strip')) assert.deepEqual([s.lever, copy(s.active)], [0, ['lever']]);
  // The same pictures as the closing of card 3, frame by frame.
  mark = rec.calls.length;
  page.click('latch-close-go');
  untilStill(page);
  const three = rec.since(mark, 'latch-close-section').map(o => [o.rows[0].gap, o.rows[0].latch]);
  assert.deepEqual(rows.map(r => [r.gap, r.latch]), three);
  // The opening again starts from the result shown (held, not the words that ask for a press).
  page.click('latch-handle-go');
  assert.deepEqual(shown(page, 'latch-handle-result'), { text: SPEC.closed, tag: SPEC.tags.latched });
  untilStill(page);
  assert.equal(page.text('latch-handle-result-text'), SPEC.opened);
  assert.deepEqual(copy(page.errors), []);
});

test('latch card 4: the closing takes as long as that of card 3, three times as long with ゆっくり; with reduced motion each press ends at once', () => {
  const time = (slow, card) => {
    const page = boot({ lang: 'ja', hash: '#latch', reduce: false });
    if (slow) page.click('slow');
    if (card === 'handle') { page.click('latch-handle-go'); untilStill(page); }
    page.click('latch-' + card + '-go');
    const ms = untilStill(page);
    assert.deepEqual(copy(page.errors), []);
    return ms;
  };
  const shut = time(false, 'handle'), three = time(false, 'close'), slow = time(true, 'handle');
  // 700 + 600 + 450 + 160 ms, in frames of 16ms.
  assert.ok(shut >= 1910 && shut < 1910 + 48, String(shut));
  assert.equal(shut, three);
  assert.ok(Math.abs(slow - 3 * 1910) < 48, String(slow));
  // ゆっくり: frame 3k of the slow closing draws what frame k of the usual one
  // drew (the figures, the result and the button), and the end is the same.
  const watch = slowly => {
    const page = boot({ lang: 'ja', hash: '#latch', reduce: false });
    page.click('latch-handle-go');
    untilStill(page);
    if (slowly) page.click('slow');
    page.click('latch-handle-go');
    page.tick(16);
    const seen = [];
    let done = 0;
    for (const k of [10, 44, 62, 90, 115]) {
      const n = (slowly ? 3 : 1) * k;
      page.tick(16 * (n - done));
      done = n;
      seen.push(['latch-handle-section', 'latch-handle-strip', 'latch-handle-result'].map(id => page.need(id).innerHTML));
    }
    untilStill(page);
    seen.push([page.need('card-latch-handle').innerHTML]);
    assert.deepEqual(copy(page.errors), []);
    return seen;
  };
  const usual = watch(false), late = watch(true);
  usual.forEach((frame, i) => assert.equal(frame.every((m, j) => m === late[i][j]), true, 'frame ' + i));
  // With reduced motion: the end at once, drawn once, with no picture between.
  const rec = recorder();
  const page = boot({ lang: 'ja', hash: '#latch', reduce: true, inject: rec.inject });
  const isOpen = o => o.rows[0].gap > 0.8 && o.rows[0].latch === 1 && o.rows[0].marks.tags.length === 1;
  const isShut = o => o.rows[0].gap === 0 && o.rows[0].latch === 1 && o.rows[0].marks.closing === false && o.rows[0].marks.tags.length === 0;
  for (const [words, text, tag, check] of [[WORDS.shut[0], SPEC.opened, SPEC.tags.open, isOpen], [WORDS.open[0], SPEC.closed, SPEC.tags.latched, isShut], [WORDS.shut[0], SPEC.opened, SPEC.tags.open, isOpen]]) {
    const mark = rec.calls.length;
    page.click('latch-handle-go');
    assert.deepEqual(copy(page.pending), { frames: 0, timers: 0 });
    assert.equal(page.window.LatchUI.playing(), 0);
    assert.equal(shownWords(page, 'latch-handle-go'), words);
    assert.equal(page.attr('latch-handle-go', 'aria-disabled'), null);
    assert.deepEqual(shown(page, 'latch-handle-result'), { text, tag });
    assert.equal(page.attr('latch-handle-result-live', 'aria-live'), 'polite');
    const drawn = rec.since(mark, 'latch-handle-section');
    assert.equal(drawn.length, 1, words);
    assert.equal(check(drawn[0]), true, JSON.stringify(drawn[0].rows[0].gap));
  }
  assert.deepEqual(copy(page.errors), []);
});

test('latch card 4: a change of tab, of language or a scene while the door closes ends it at once, shut; leaving the window does not; a press while it moves does nothing', () => {
  const page = boot({ lang: 'ja', hash: '#latch', reduce: false });
  const closing = () => { page.click('latch-handle-go'); untilStill(page); page.click('latch-handle-go'); page.tick(300); };
  closing();
  page.click('latch-handle-go');
  page.winEvent('blur');
  assert.equal(page.attr('latch-handle-go', 'aria-disabled'), 'true');
  assert.equal(page.window.LatchUI.playing(), 1);
  page.click('tab-deadbolt');
  assert.equal(page.window.LatchUI.playing(), 0);
  assert.deepEqual(shown(page, 'latch-handle-result'), { text: SPEC.closed, tag: SPEC.tags.latched });
  assert.equal(page.attr('latch-handle-result-live', 'aria-live'), 'polite');
  assert.equal(shownWords(page, 'latch-handle-go'), WORDS.open[0]);
  assert.equal(page.attr('latch-handle-go', 'aria-disabled'), null);
  page.click('tab-latch');
  closing();
  page.click('language');
  const T = page.window.LatchLatchTab.TEXT;
  assert.equal(page.text('latch-handle-result-text'), T.close.done[1]);
  assert.equal(shownWords(page, 'latch-handle-go'), WORDS.open[1]);
  closing();
  page.hash('#handle-open');
  assert.equal(page.window.LatchUI.playing(), 0);
  assert.equal(shownWords(page, 'latch-handle-go'), WORDS.shut[1]);
  assert.equal(page.text('latch-handle-result-text'), T.handle.done[1]);
  assert.deepEqual(copy(page.errors), []);
});

test('latch card 4: the scenes keep their names: handle-open is the open door with 扉を閉める, latch-handle-start the shut door with the first words', () => {
  for (const i of [0, 1]) {
    let page = boot({ lang: lang(i), hash: '#handle-open', reduce: true });
    const T = page.window.LatchLatchTab.TEXT;
    assert.equal(shownWords(page, 'latch-handle-go'), WORDS.shut[i]);
    assert.deepEqual(shown(page, 'latch-handle-result'), { text: T.handle.done[i], tag: T.tags.open[i] });
    page.click('latch-handle-go');
    assert.equal(shownWords(page, 'latch-handle-go'), WORDS.open[i]);
    assert.equal(page.text('latch-handle-result-text'), T.close.done[i]);
    page = boot({ lang: lang(i), hash: '#latch-handle-start', reduce: true });
    assert.equal(shownWords(page, 'latch-handle-go'), WORDS.open[i]);
    assert.equal(page.text('latch-handle-result-text'), i ? 'Press a button to see the result here.' : IDLE);
    assert.deepEqual(copy(page.errors), []);
  }
  // The scene of the open door draws it as before: no arrow of a closing door.
  const rec = recorder();
  boot({ lang: 'ja', hash: '#handle-open', reduce: true, inject: rec.inject });
  const open = rec.last('latch-handle-section').rows[0];
  assert.deepEqual([open.gap > 0.8, open.marks.closing, open.marks.tags.length], [true, false, 1]);
});

// ---- 「鎌デッドボルト」 card 1.

const figure = (page, bolt) => page.need('hook-throw-' + bolt);
const transform = (page, bolt) => figure(page, bolt).querySelector('[data-pose="bolt"]').getAttribute('transform');
const angle = page => Number(/rotate\(([-\d.]+)/.exec(transform(page, 'hook'))[1]);
const slid = page => Number(/translate\(([-\d.]+)/.exec(transform(page, 'straight'))[1]);
// The poses of both columns, frame by frame, from a press to the end.
function frames(page) {
  const seen = [];
  for (let i = 0; i < 400 && page.window.LatchUI.playing(); i += 1) { page.tick(16); seen.push([slid(page), angle(page)]); }
  return seen;
}

test('hook card 1: サムターンを回す, then サムターンを逆に回す takes both bolts back into the lock case, and the first button turns it again; never 最初に戻す', () => {
  for (const i of [0, 1]) {
    const page = boot({ lang: lang(i), hash: '#hook', reduce: false });
    const go = 'hook-throw-go', T = page.window.LatchHookTab.TEXT.cards.throw;
    assert.equal(page.text(go), WORDS.turn[i]);
    for (let round = 0; round < 2; round += 1) {
      page.click(go);
      untilStill(page);
      assert.equal(page.text(go), WORDS.back[i], 'round ' + round);
      assert.equal(page.text('hook-throw-result-text'), T.result[i]);
      assert.deepEqual([slid(page), angle(page)], [C.HOOK.P * 50 + 6, 0]);
      page.click(go);
      assert.equal(page.attr(go, 'aria-disabled'), 'true');
      assert.equal(page.text(go + '-why'), i ? 'You can’t press this while it is moving.' : WAIT);
      // A press while it moves does nothing.
      page.tick(160);
      page.click(go);
      untilStill(page);
      assert.equal(page.text(go), WORDS.turn[i], 'round ' + round);
      assert.equal(page.attr(go, 'aria-disabled'), null);
      assert.equal(page.text('hook-throw-result-text'), T.returned[i]);
      assert.deepEqual([slid(page), angle(page)], [0, -90]);
    }
    assert.notEqual(page.text(go), AGAIN[i]);
    assert.deepEqual(copy(page.errors), []);
  }
});

test('hook card 1: turned back, both columns pass through the pictures of the turn in the reverse order, in the same time; three times as long with ゆっくり', () => {
  const page = boot({ lang: 'ja', hash: '#hook', reduce: false });
  page.click('hook-throw-go');
  const out = frames(page);
  page.click('hook-throw-go');
  // At once: the result held as it was (the end of the turn), not read.
  assert.equal(page.text('hook-throw-result-text'), SPEC.thrown);
  assert.equal(page.attr('hook-throw-result-live', 'aria-live'), 'off');
  const back = [];
  for (let i = 0; i < 400 && page.window.LatchUI.playing(); i += 1) {
    page.tick(16);
    back.push([slid(page), angle(page)]);
    if (page.window.LatchUI.playing()) {
      assert.equal(page.attr('hook-throw-result-live', 'aria-live'), 'off');
      assert.equal(page.text('hook-throw-result-text'), SPEC.thrown);
    }
  }
  assert.equal(page.attr('hook-throw-result-live', 'aria-live'), 'polite');
  assert.equal(page.text('hook-throw-result-text'), SPEC.returned);
  // As many frames (1200ms), the same poses the other way round.
  assert.equal(back.length, out.length);
  assert.ok(out.length >= 75 && out.length <= 77, String(out.length));
  back.forEach((pair, k) => {
    const mirror = out[out.length - 1 - k];
    assert.ok(Math.abs(pair[0] - mirror[0]) <= 0.02 && Math.abs(pair[1] - mirror[1]) <= 0.02, k + ': ' + JSON.stringify([pair, mirror]));
  });
  // On the way, the two columns go together (the hook turns, the straight one slides).
  const mid = back[Math.floor(back.length / 2)];
  assert.ok(mid[0] > 5 && mid[0] < 51 && mid[1] > -85 && mid[1] < -5, JSON.stringify(mid));
  assert.ok(Math.abs(mid[0] / (C.HOOK.P * 50 + 6) - (mid[1] + 90) / 90) < 0.02);
  // ゆっくり: three times the frames, through the same poses.
  const slow = boot({ lang: 'ja', hash: '#hook', reduce: false });
  slow.click('hook-throw-go');
  untilStill(slow);
  slow.click('slow');
  slow.click('hook-throw-go');
  const late = frames(slow);
  assert.ok(Math.abs(late.length - 3 * back.length) <= 3, late.length + ' / ' + back.length);
  for (let k = 0; 3 * k < late.length; k += 1) {
    const a = late[3 * k], b = back[k];
    if (b) assert.ok(Math.abs(a[0] - b[0]) <= 0.02 && Math.abs(a[1] - b[1]) <= 0.02, k + ': ' + JSON.stringify([a, b]));
  }
  assert.deepEqual(copy(page.errors), []);
  assert.deepEqual(copy(slow.errors), []);
});

test('hook card 1: turned back, the fine dots show where the hook was (in the strike) and the dotted arc points back into the lock case', () => {
  const page = boot({ lang: 'ja', hash: '#hook', reduce: true });
  const hook = () => figure(page, 'hook');
  const pivot = page.window.LatchHookTab.sideGeometry('sliding').pivot;
  const tip = () => Number(hook().querySelector('[data-part="hook-turn"] polygon').getAttribute('points').split(/[\s,]+/)[0]);
  const start = () => /^M\s*([-\d.]+)/.exec(hook().querySelector('[data-part="hook-turn"] path').getAttribute('d'))[1];
  // Before the first press: no marks of a turn.
  assert.equal(hook().querySelector('[data-part="hook-before"]') === null, true);
  page.click('hook-throw-go');
  const outBefore = hook().querySelector('[data-part="hook-before"]');
  assert.equal(outBefore.getAttribute('data-turn'), 'out');
  assert.ok(tip() > pivot[0], 'out: the head points at the frame');
  const outTip = tip(), outStart = Number(start());
  page.click('hook-throw-go');
  const before = hook().querySelector('[data-part="hook-before"]');
  assert.equal(before.getAttribute('data-turn'), 'back');
  // The dots are the outline of the hook where it was, thrown.
  page.window.LatchHookTab.drawSide(svgIn(page.window, 'hook-thrown-check'), { lang: 'ja', bolt: 'hook', door: 'sliding', thrown: 1 });
  const thrownOutline = page.need('hook-thrown-check').querySelector('[data-part="hook"]').getAttribute('d');
  assert.equal(before.getAttribute('d') === thrownOutline, true);
  assert.equal(before.getAttribute('stroke-dasharray'), page.window.LatchDiagrams.LINE.before.dash);
  // The same arc the other way: it starts where the head of the turn was, and its head is where that arc started.
  assert.ok(tip() < pivot[0], 'back: the head points into the lock case');
  assert.ok(Math.abs(Number(start()) - outTip) < 0.05 && Math.abs(tip() - outStart) < 0.05, JSON.stringify([start(), outTip, tip(), outStart]));
  assert.equal(hook().querySelector('[data-part="hook-turn"] path').getAttribute('stroke-dasharray'), '2 3');
  // The straight column has no marks of a turn either way.
  assert.equal(figure(page, 'straight').querySelector('[data-part="hook-before"]') === null, true);
  // The words read aloud: the bolts in the lock case (and, on the way, moving back).
  assert.equal(hook().querySelector('desc').textContent, '鎌は錠箱の中に引っ込んでいます。');
  const win = load(['core.js', 'draw.js', 'ui.js', 'hook.js']);
  for (const [bolt, words] of [['straight', 'デッドボルトが錠箱の中に戻っていくところです。'], ['hook', '鎌が支点を軸に逆に回り、錠箱の中に戻っていくところです。']]) {
    const svg = svgIn(win, 'way-back-' + bolt);
    win.LatchHookTab.drawSide(svg, { lang: 'ja', bolt, door: 'sliding', thrown: 0.5, turn: 'back' });
    assert.equal(svg.querySelector('desc').textContent, words, bolt);
  }
  // The next turn shows the marks of the way out again.
  page.click('hook-throw-go');
  assert.equal(hook().querySelector('[data-part="hook-before"]').getAttribute('data-turn'), 'out');
  assert.deepEqual(copy(page.errors), []);
});

test('hook card 1: with reduced motion each press ends at once; a change of tab, of language or a scene while it turns back ends it at once', () => {
  let page = boot({ lang: 'ja', hash: '#hook', reduce: true });
  for (const [words, text] of [[WORDS.back[0], SPEC.thrown], [WORDS.turn[0], SPEC.returned], [WORDS.back[0], SPEC.thrown]]) {
    page.click('hook-throw-go');
    assert.deepEqual(copy(page.pending), { frames: 0, timers: 0 });
    assert.equal(page.text('hook-throw-go'), words);
    assert.equal(page.text('hook-throw-result-text'), text);
    assert.equal(page.attr('hook-throw-result-live', 'aria-live'), 'polite');
  }
  assert.deepEqual(copy(page.errors), []);
  page = boot({ lang: 'ja', hash: '#hook', reduce: false });
  const turning = () => { page.click('hook-throw-go'); untilStill(page); page.click('hook-throw-go'); page.tick(300); };
  turning();
  page.winEvent('blur');
  assert.equal(page.window.LatchUI.playing(), 1);
  page.click('tab-door');
  assert.equal(page.window.LatchUI.playing(), 0);
  assert.equal(page.text('hook-throw-result-text'), SPEC.returned);
  assert.equal(page.attr('hook-throw-result-live', 'aria-live'), 'polite');
  assert.equal(page.text('hook-throw-go'), WORDS.turn[0]);
  assert.deepEqual([slid(page), angle(page)], [0, -90]);
  page.click('tab-hook');
  turning();
  page.click('language');
  const T = page.window.LatchHookTab.TEXT.cards.throw;
  assert.equal(page.text('hook-throw-result-text'), T.returned[1]);
  assert.equal(page.text('hook-throw-go'), WORDS.turn[1]);
  assert.equal(figure(page, 'hook').querySelector('[data-part="hook-before"]').getAttribute('data-turn'), 'back');
  turning();
  page.hash('#hook-throw');
  assert.equal(page.window.LatchUI.playing(), 0);
  assert.equal(page.text('hook-throw-go'), WORDS.back[1]);
  assert.equal(page.text('hook-throw-result-text'), T.result[1]);
  assert.deepEqual([slid(page), angle(page)], [C.HOOK.P * 50 + 6, 0]);
  assert.deepEqual(copy(page.errors), []);
});

test('hook card 1: the scenes keep their names: hook-throw has サムターンを逆に回す, hook-throw-start the first words with no marks of a turn', () => {
  for (const i of [0, 1]) {
    let page = boot({ lang: lang(i), hash: '#hook-throw' });
    assert.equal(page.text('hook-throw-go'), WORDS.back[i]);
    assert.equal(figure(page, 'hook').querySelector('[data-part="hook-before"]').getAttribute('data-turn'), 'out');
    page = boot({ lang: lang(i), hash: '#hook-throw-start' });
    assert.equal(page.text('hook-throw-go'), WORDS.turn[i]);
    assert.equal(page.text('hook-throw-result-text'), i ? 'Press a button to see the result here.' : IDLE);
    assert.equal(figure(page, 'hook').querySelector('[data-part="hook-before"]') === null, true);
    assert.deepEqual(copy(page.errors), []);
  }
  // Turned back, then opened by the address of its first state (the link
  // of its round number): the first state again.
  const page = boot({ lang: 'ja', hash: '#hook', reduce: true });
  page.click('hook-throw-go');
  page.click('hook-throw-go');
  assert.equal(page.text('hook-throw-result-text'), SPEC.returned);
  page.hash('#hook-throw-start');
  assert.equal(page.text('hook-throw-result-text'), IDLE);
  assert.equal(figure(page, 'hook').querySelector('[data-part="hook-before"]') === null, true);
  assert.deepEqual(copy(page.errors), []);
});

// ---- Both cards, and the rest of the two tabs.

test('the words: one sentence each, the result boxes keep room for them, and the other cards of the two tabs keep 最初に戻す', () => {
  const page = boot({ lang: 'ja', reduce: true });
  const L = page.window.LatchLatchTab.TEXT, H = page.window.LatchHookTab.TEXT.cards.throw;
  assert.deepEqual([L.handle.button, L.handle.shut, H.go, H.back].map(p => copy(p).map(s => s.replace(/\|/g, ''))), [WORDS.open, WORDS.shut, WORDS.turn, WORDS.back]);
  assert.equal(H.returned[0], SPEC.returned);
  assert.equal((H.returned[0].match(/。/g) || []).length, 1);
  assert.match(H.returned[1], /^[A-Z][^.]*\.$/);
  // No word of the door but 扉 (ドア is only in the names of tabs).
  for (const s of [L.handle.button[0], L.handle.shut[0], H.back[0], H.returned[0]]) assert.doesNotMatch(s, /ドア|最初に戻す/);
  const sizer = id => page.need(id).querySelector('.result-sizer').textContent;
  assert.ok(sizer('latch-handle-result').includes(SPEC.during + SPEC.tags.open + SPEC.closed + SPEC.tags.latched));
  assert.ok(sizer('hook-throw-result').includes(SPEC.returned));
  page.click('tab-latch');
  for (const card of ['close', 'swing', 'reversed']) {
    page.click('latch-' + card + '-go');
    assert.equal(page.text('latch-' + card + '-go'), AGAIN[0], card);
  }
  page.click('tab-hook');
  for (const card of ['pull', 'slide', 'apart']) {
    page.click('hook-' + card + '-go');
    assert.equal(page.text('hook-' + card + '-go'), AGAIN[0], card);
  }
  assert.deepEqual(copy(page.errors), []);
  assert.deepEqual(copy(page.writes), []);
});
