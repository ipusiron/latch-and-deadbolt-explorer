'use strict';
// ゆっくり: one switch at the top of the page makes every movement take three
// times as long. The pictures on the way are the same (at three times the
// time), the end is the same, the result is read once at the end, nothing
// is saved, and with reduced motion the switch is not shown.
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot, load, copy, read } = require('./harness.cjs');

test('the switch ゆっくり sits with the language and the theme: pressed or not, read aloud with its words, never saved', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, reduce: false });
    const actions = page.document.querySelector('.header-actions');
    assert.deepEqual(actions.children.map(b => b.id), ['slow', 'language', 'theme', 'help-open']);
    const slow = page.need('slow');
    assert.equal(slow.localName, 'button');
    assert.equal(slow.getAttribute('type'), 'button');
    assert.equal(slow.textContent, lang === 'ja' ? 'ゆっくり' : 'Slow');
    // The name read aloud holds the words shown.
    assert.equal(slow.getAttribute('aria-label'), lang === 'ja' ? '動きをゆっくり見る' : 'Slow motion');
    assert.ok(slow.getAttribute('aria-label').includes(slow.textContent));
    assert.equal(slow.getAttribute('aria-pressed'), 'false');
    page.click('slow');
    assert.equal(page.attr('slow', 'aria-pressed'), 'true');
    // Kept through a change of language (the page is built again), not saved.
    page.click('language');
    assert.equal(page.attr('slow', 'aria-pressed'), 'true');
    page.click('slow');
    assert.equal(page.attr('slow', 'aria-pressed'), 'false');
    assert.deepEqual(copy(page.writes).map(w => w[0]), ['latch-and-deadbolt-lang']);
    assert.deepEqual(copy(page.errors), []);
  }
  // A page opened again starts at the usual speed, whatever was saved.
  const again = boot({ lang: 'ja', storage: { 'latch-and-deadbolt-slow': 'true' } });
  assert.equal(again.attr('slow', 'aria-pressed'), 'false');
});

test('a press of ゆっくり says what changed just under the row of tabs for a few seconds, read once (on and off, both languages)', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, reduce: false });
    const note = page.need('slow-note');
    // In the header, under the four buttons (not one of them), empty at first.
    assert.equal(note.closest('header') !== null, true);
    assert.equal(note.closest('.header-actions'), null);
    assert.equal(note.parentNode, page.document.querySelector('.header-inner'));
    assert.equal(note.getAttribute('role'), 'status');
    assert.equal(note.getAttribute('aria-live'), 'polite');
    assert.equal(note.getAttribute('aria-atomic'), 'true');
    assert.equal(note.textContent, '');
    const on = lang === 'ja' ? 'カードの動きを、3倍の時間で見せます。' : 'The movements of the cards now take three times as long.';
    const off = lang === 'ja' ? 'ふつうの速さに戻しました。' : 'Back to the usual speed.';
    page.click('slow');
    assert.equal(note.textContent, on);
    page.tick(3900);
    assert.equal(note.textContent, on);
    page.tick(200);
    // Gone after a few seconds (emptied, it is not read again).
    assert.equal(note.textContent, '');
    page.click('slow');
    assert.equal(note.textContent, off);
    // A press while a note shows starts its few seconds again.
    page.tick(3000);
    page.click('slow');
    assert.equal(note.textContent, on);
    page.tick(3000);
    assert.equal(note.textContent, on);
    page.tick(1100);
    assert.equal(note.textContent, '');
    // Through a change of language the page is built again, with no note; a press still says it.
    page.click('language');
    assert.equal(page.text('slow-note'), '');
    // (It was on; the press turns it off, in the other language now.)
    assert.equal(page.attr('slow', 'aria-pressed'), 'true');
    page.click('slow');
    assert.equal(page.text('slow-note'), lang === 'ja' ? 'Back to the usual speed.' : 'ふつうの速さに戻しました。');
    assert.deepEqual(copy(page.writes).map(w => w[0]), ['latch-and-deadbolt-lang']);
    assert.deepEqual(copy(page.errors), []);
  }
  // The words of the switch stand in the middle when it is off (the room
  // of the check mark is shared out on both sides, so the width stays);
  // the note stands over the page (nothing below moves) and is not printed.
  const css = read('css/base.css');
  assert.match(css, /\.header-actions \.slow-button\[aria-pressed=false\]::before\{display:none\}/);
  assert.match(css, /\.header-actions \.slow-button\[aria-pressed=false\]\{padding-inline:calc\(\.5rem \+ \.6em\)\}/);
  assert.match(css, /button\[aria-pressed\]::before,button\[role=radio\]::before\{content:"\\2713";content:"\\2713" \/ "";display:inline-block;width:1em;margin-inline-end:\.2em;visibility:hidden\}/);
  assert.match(css, /\.slow-note\{position:absolute;[^}]*pointer-events:none\}/);
  assert.match(css, /\.slow-note:empty\{padding:0;border:0;box-shadow:none\}/);
  assert.match(css, /@media print\{[\s\S]*\.tabs,\.header-actions,\.slow-note,/);
  // The help says so too.
  const help = boot({ lang: 'ja' }).need('help').textContent;
  assert.ok(help.includes('押したときは、タブの並びのすぐ下に数秒だけ、変わったことを知らせる文が出ます。'));
});

test('the switch: 44px tall, never broken, hidden with reduced motion and in print; forced colors mark it as the chosen buttons', () => {
  const css = read('css/base.css');
  assert.match(css, /\.header-actions \.slow-button\{[^}]*white-space:nowrap/);
  // Buttons are 44px or more (the shared rule); the switch keeps it.
  assert.match(css, /button,select\{min-height:44px;min-width:44px/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)\{[^\n]*\.header-actions \.slow-button\{display:none\}\}/);
  assert.match(css, /@media print\{[\s\S]*\.tabs,\.header-actions,/);
  assert.match(css, /@media\(forced-colors:active\)\{[\s\S]*button\[aria-pressed=true\][^{]*\{forced-color-adjust:none;background:Highlight/);
  // Below 37.5rem the four buttons take a row of their own, in one line
  // (with reduced motion, three buttons stay beside the name as before).
  assert.match(css, /@media\(prefers-reduced-motion:no-preference\)\{\s*@container \(max-width:37\.49rem\)\{\s*\.header-inner\{grid-template-columns:minmax\(0,1fr\);gap:\.3rem\}\s*\.header-copy,\.header-actions\{grid-column:1;justify-self:center\}\s*\}\s*\}/);
});

test('UI.play: with ゆっくり, every part and pause lasts three times as long, through the same values; one factor for all', () => {
  const win = load(['core.js', 'draw.js', 'ui.js']);
  const UI = win.LatchUI;
  assert.equal(UI.SLOW, 3);
  // What each frame shows (the steps called in it), frame by frame.
  const run = (slow, count) => {
    const seen = [], frames = [];
    const ctx = { reduced: () => false, slow: () => slow };
    UI.play(ctx, [{ ms: 160, step: p => seen.push(['a', p]) }, { wait: 48 }, { ms: 96, linear: true, step: p => seen.push(['b', p]) }], () => seen.push(['done']));
    for (let k = 0; k < count; k++) { const at = seen.length; win._time.tick(16); frames.push(seen.slice(at)); }
    return frames;
  };
  const quick = run(false, 30), slow = run(true, 90);
  assert.deepEqual(quick.flat().at(-1), ['done']);
  assert.deepEqual(slow.flat().at(-1), ['done']);
  // Frame 3k of the slow movement shows what frame k of the usual one
  // showed (frame 0 starts the clock at p = 0): the same values, at three
  // times the time; the parts and the pause between them keep their share.
  let compared = 0;
  for (let k = 0; k < quick.length; k++) {
    if (!quick[k].length) continue;
    assert.deepEqual(slow[3 * k], quick[k], 'frame ' + k);
    compared++;
  }
  assert.ok(compared >= 15, String(compared));
  // The usual movement ends at frame 19 (304 ms after the first), the slow
  // one at frame 57 (912 ms).
  assert.equal(quick.findIndex(f => f.some(s => s[0] === 'done')), 19);
  assert.equal(slow.findIndex(f => f.some(s => s[0] === 'done')), 57);
  // With reduced motion the end comes at once, slow or not.
  const ends = [];
  UI.play({ reduced: () => true, slow: () => true }, [{ ms: 500, step: p => ends.push(p) }], () => ends.push('done'));
  assert.deepEqual(ends, [1, 'done']);
  // Only ui.js stretches the time: no tab keeps a speed of its own.
  for (const name of ['door.js', 'latch.js', 'deadbolt.js', 'hook.js', 'toilet.js', 'solid.js']) {
    assert.doesNotMatch(read(name), /\.slow\b|\bSLOW\b/, name);
  }
  assert.equal((read('ui.js').match(/\* factor/g) || []).length, 1);
});

// The figures of a card at frame k of the usual movement and at frame 3k
// with ゆっくり: the same markup; the end the same as well.
const CASES = [
  { hash: '#door', press: 'door-m2-in', figures: ['door-swing-plan'], result: 'door-m2-result', frames: [4, 13, 25, 60, 80] },
  { hash: '#door', press: 'door-m5-toggle', figures: ['door-view-plan'], result: 'door-m5-result', frames: [3, 12, 30] },
  { hash: '#latch', press: 'latch-close-go', figures: ['latch-close-section', 'latch-close-strip'], result: 'latch-close-result', frames: [10, 44, 70, 90] },
  { hash: '#latch', press: 'latch-handle-go', figures: ['latch-handle-section', 'latch-handle-strip'], result: 'latch-handle-result', frames: [10, 30, 60, 80] },
  { hash: '#deadbolt', press: 'deadbolt-keys-correct', figures: ['deadbolt-keys-section', 'deadbolt-keys-strip'], result: 'deadbolt-keys-result', frames: [6, 31, 50, 62, 90] },
  { hash: '#deadbolt', press: 'deadbolt-thrown-go', figures: ['deadbolt-thrown-section'], result: 'deadbolt-thrown-result', frames: [8, 30] },
  { hash: '#hook', press: 'hook-apart-go', figures: ['hook-apart-straight', 'hook-apart-hook'], result: 'hook-apart-result', frames: [10, 40, 70] },
  { hash: '#toilet', press: 'toilet-release-groove', figures: ['toilet-release-fig'], result: 'toilet-release-result', frames: [10, 30, 50, 75] },
  { hash: '#toilet', press: 'toilet-push-go', figures: ['toilet-push-fig'], result: 'toilet-push-result', frames: [10, 25, 50, 80] }
];
function watch(c, slow) {
  const page = boot({ lang: 'ja', hash: c.hash, reduce: false });
  if (slow) page.click('slow');
  page.click(c.press);
  page.tick(16);
  const seen = [], live = [];
  let done = 0;
  for (const k of c.frames) {
    const n = (slow ? 3 : 1) * k;
    page.tick(16 * (n - done));
    done = n;
    seen.push(c.figures.map(id => page.need(id).innerHTML));
    live.push(page.attr(c.result + '-live', 'aria-live'));
  }
  return { page, seen, live };
}

test('every tab that moves: with ゆっくり the figures pass through the same pictures at three times the time, and end the same', () => {
  for (const c of CASES) {
    const quick = watch(c, false), slow = watch(c, true);
    c.frames.forEach((k, i) => assert.ok(quick.seen[i].every((m, j) => m === slow.seen[i][j]), c.press + ' frame ' + k));
    // Read once, at the end: quiet while it moves (the same as at the usual speed).
    assert.deepEqual(slow.live, quick.live, c.press);
    quick.page.settle();
    // When the usual movement is over, the slow one still moves.
    const left = slow.page.window.LatchUI.playing();
    slow.page.settle();
    assert.equal(slow.page.need(c.press).closest('.card').innerHTML, quick.page.need(c.press).closest('.card').innerHTML, c.press + ' end');
    for (const id of c.figures) assert.equal(slow.page.need(id).innerHTML, quick.page.need(id).innerHTML, c.press + ' ' + id);
    // (The swing and the turn of the door tab say their result at the press.)
    if (!/^door-/.test(c.press)) assert.equal(slow.page.attr(c.result + '-live', 'aria-live'), 'polite', c.press);
    assert.ok(left >= 0);
    assert.deepEqual(copy(slow.page.errors), [], c.press);
  }
});

test('ゆっくり takes three times as long: the slow movement is still running when the usual one has ended', () => {
  for (const c of CASES) {
    const quick = boot({ lang: 'ja', hash: c.hash, reduce: false }), slow = boot({ lang: 'ja', hash: c.hash, reduce: false });
    slow.click('slow');
    quick.click(c.press); slow.click(c.press);
    let frames = 0;
    while (quick.window.LatchUI.playing() && frames < 2000) { quick.tick(16); slow.tick(16); frames++; }
    assert.ok(frames > 3, c.press);
    assert.equal(slow.window.LatchUI.playing(), 1, c.press + ' still moving');
    let more = 0;
    while (slow.window.LatchUI.playing() && more < 6000) { slow.tick(16); more++; }
    // About twice as many frames again (three times in all), give or take a frame per part.
    assert.ok(Math.abs(frames + more - 3 * frames) <= 12, c.press + ' ' + frames + ' + ' + more);
  }
});

test('with reduced motion the end shows at once, even with ゆっくり on', () => {
  const page = boot({ lang: 'ja', hash: '#deadbolt', reduce: true });
  page.click('slow');
  page.click('deadbolt-keys-correct');
  assert.equal(page.pending.frames, 0);
  assert.equal(page.window.LatchUI.playing(), 0);
  assert.equal(page.attr('deadbolt-keys-result-live', 'aria-live'), 'polite');
  assert.match(page.text('deadbolt-keys-result-text'), /^シリンダーの中の筒/);
});

test('the help and the READMEs tell how to use ゆっくり', () => {
  const ja = boot({ lang: 'ja' }), en = boot({ lang: 'en' });
  assert.ok(ja.need('help').textContent.includes('画面の上の「ゆっくり」を押すと、カードの動きが3倍の時間をかけて進み、途中の様子を見やすくなります。もう一度押すか、ページを開き直すと、ふつうの速さに戻ります。'));
  assert.ok(en.need('help').textContent.includes('Press Slow at the top of the page to make the movements of the cards take three times as long, so that you can follow each step. Press it again, or open the page again, to go back to the usual speed.'));
  assert.match(read('README.md'), /「ゆっくり」を押すと、カードの動きが3倍の時間をかけて進みます（もう一度押すとふつうの速さ。保存はせず、動きを減らす設定のときは出ません）。/);
  assert.match(read('README.en.md'), /\*\*Slow\*\* makes the movements of the cards take three times as long/);
});
