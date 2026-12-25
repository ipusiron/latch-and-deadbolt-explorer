'use strict';
// The result of a card while the card moves, in every tab: it keeps the
// words and the tag of the state the movement starts from (never an empty
// box, never a lost tag), and it is not read aloud until the end, which is
// read once (aria-live off while it moves, polite again at the end).
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot, copy } = require('./harness.cjs');

const IDLE = 'ボタンを押すと、ここに結果が出ます。';
// What the result says while the card moves from that start (the same tag).
const MOVING = '動いています。止まると、ここに結果が出ます。';
// [tab, the button, the result, words the result may show on the way (spec)]
const CARDS = [
  ['latch', 'latch-close-go', 'latch-close-result', ['斜面が受座の舌に当たり、ラッチボルトが扉の中へ押し込まれています。']],
  ['latch', 'latch-handle-go', 'latch-handle-result'],
  ['latch', 'latch-swing-go', 'latch-swing-result'],
  ['latch', 'latch-reversed-go', 'latch-reversed-result'],
  ['deadbolt', 'deadbolt-thumbturn-turn', 'deadbolt-thumbturn-result'],
  ['deadbolt', 'deadbolt-thumbturn-key', 'deadbolt-thumbturn-result'],
  ['deadbolt', 'deadbolt-handle-go', 'deadbolt-handle-result'],
  ['deadbolt', 'deadbolt-keys-correct', 'deadbolt-keys-result'],
  ['deadbolt', 'deadbolt-keys-wrong', 'deadbolt-keys-result'],
  ['deadbolt', 'deadbolt-keys-thumbturn', 'deadbolt-keys-result'],
  ['deadbolt', 'deadbolt-thrown-go', 'deadbolt-thrown-result'],
  ['hook', 'hook-throw-go', 'hook-throw-result'],
  ['hook', 'hook-pull-go', 'hook-pull-result'],
  ['hook', 'hook-slide-go', 'hook-slide-result'],
  ['hook', 'hook-apart-go', 'hook-apart-result'],
  ['toilet', 'toilet-privacy-go', 'toilet-privacy-result'],
  ['toilet', 'toilet-release-groove', 'toilet-release-result'],
  ['toilet', 'toilet-release-button', 'toilet-release-result'],
  ['toilet', 'toilet-empty-go', 'toilet-empty-result'],
  ['toilet', 'toilet-push-go', 'toilet-push-result'],
  ['toilet', 'toilet-ways-release', 'toilet-ways-result'],
  ['toilet', 'toilet-ways-push', 'toilet-ways-result']
];
const shown = (page, id) => ({ text: page.text(id + '-text'), tag: page.need(id + '-tag').hidden ? '' : page.text(id + '-tag') });
const live = (page, id) => page.attr(id + '-live', 'aria-live');

// Press, and look at the result every 50ms until the movement ends.
function watch(page, button, id, start, onWay) {
  page.click(button);
  assert.equal(live(page, id), 'off', button + ': not read while it moves');
  // At once: the words that asked for the button give way to MOVING, in
  // the same quiet color, with the tag of the start.
  const held = start.text === IDLE ? MOVING : start.text;
  assert.deepEqual(shown(page, id), { text: held, tag: start.tag }, button + ': shows the press at once');
  assert.equal(page.need(id + '-text').classList.contains('is-idle'), start.text === IDLE, button);
  const seen = [];
  for (let i = 0; i < 120 && (page.pending.frames || page.pending.timers); i += 1) {
    const now = shown(page, id);
    seen.push(now);
    if (page.pending.frames || page.pending.timers) assert.equal(live(page, id), 'off', button + ' at ' + (i * 50) + 'ms');
    page.tick(50);
  }
  page.settle();
  // On the way: the start as it was (or the words the specification puts
  // on the way), never empty.
  for (const now of seen) {
    assert.ok(now.text !== '', button + ': the result is never empty');
    const same = now.text === held && now.tag === start.tag;
    assert.ok(same || (onWay || []).includes(now.text), button + ': ' + JSON.stringify(now) + ' / ' + JSON.stringify(start));
  }
  assert.equal(live(page, id), 'polite', button + ': read at the end');
  return shown(page, id);
}

// One page per tab; the first press of each result (the other buttons of a
// set are pressed again in the next test).
const FIRST = CARDS.filter((c, i) => CARDS.findIndex(d => d[2] === c[2]) === i);
const TABS = [...new Set(CARDS.map(c => c[0]))];

test('while a card moves, its result keeps the words and the tag it showed, and only the end is read aloud', () => {
  for (const tab of TABS) {
    const page = boot({ lang: 'ja', hash: '#' + tab });
    for (const [, button, id, onWay] of FIRST.filter(c => c[0] === tab)) {
      const start = shown(page, id);
      assert.equal(start.text, IDLE, button);
      const end = watch(page, button, id, start, onWay);
      assert.notEqual(end.text, IDLE, button);
      assert.notEqual(end.text, '', button);
    }
    assert.deepEqual(copy(page.errors), [], tab);
  }
});

test('a set of buttons pressed again starts again: the result shows that start (as before the first press) until the new end', () => {
  for (const [tab, first, second, id, startTag] of [
    ['deadbolt', 'deadbolt-keys-correct', 'deadbolt-keys-wrong', 'deadbolt-keys-result', '本締まり（ロック状態）'],
    ['deadbolt', 'deadbolt-keys-thumbturn', 'deadbolt-keys-correct', 'deadbolt-keys-result', '本締まり（ロック状態）'],
    ['toilet', 'toilet-release-groove', 'toilet-release-button', 'toilet-release-result', ''],
    ['toilet', 'toilet-ways-release', 'toilet-ways-push', 'toilet-ways-result', '']
  ]) {
    const page = boot({ lang: 'ja', hash: '#' + tab });
    page.click(first);
    page.settle();
    const before = shown(page, id);
    assert.notEqual(before.text, IDLE);
    const end = watch(page, second, id, { text: IDLE, tag: startTag });
    assert.notDeepEqual(end, before, second);
    assert.deepEqual(copy(page.errors), [], second);
  }
});

test('with reduced motion the end shows at once and is read (nothing is held)', () => {
  for (const tab of TABS) {
    const page = boot({ lang: 'ja', hash: '#' + tab, reduce: true });
    for (const [, button, id] of CARDS.filter(c => c[0] === tab)) {
      page.click(button);
      assert.equal(live(page, id), 'polite', button);
      assert.notEqual(page.text(id + '-text'), IDLE, button);
    }
    assert.deepEqual(copy(page.errors), [], tab);
  }
});

test('leaving the tab while a card moves ends it, and its result is read again', () => {
  const page = boot({ lang: 'ja', hash: '#hook' });
  page.click('hook-pull-go');
  page.tick(100);
  assert.equal(live(page, 'hook-pull-result'), 'off');
  page.click('tab-door');
  assert.equal(live(page, 'hook-pull-result'), 'polite');
  assert.notEqual(page.text('hook-pull-result-text'), IDLE);
  assert.deepEqual(copy(page.errors), []);
});

// ---- The room kept for the result.

test('before a press, the words that ask for it stand in the middle of the room kept for the longest result; the room keeps its height', () => {
  const css = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'css', 'base.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.match(css, /\.result\.is-waiting>\.result-live\{align-content:center\}/);
  // The room itself is kept (every text in the sizer) as before.
  assert.match(css, /\.result-sizer\{display:grid;visibility:hidden\}/);
  const page = boot({ lang: 'ja', reduce: true, hash: '#deadbolt' });
  const box = id => page.need(id);
  // A card with buttons: waiting before, not after, waiting again from the
  // start (card 6, with 最初に戻す; card 3 turns its deadbolt back instead).
  assert.equal(box('deadbolt-thrown-result').classList.contains('is-waiting'), true);
  page.click('deadbolt-thrown-go');
  page.settle();
  assert.equal(box('deadbolt-thrown-result').classList.contains('is-waiting'), false);
  page.click('deadbolt-thrown-go');
  page.settle();
  assert.equal(box('deadbolt-thrown-result').classList.contains('is-waiting'), true);
  assert.equal(box('deadbolt-thumbturn-result').classList.contains('is-waiting'), true);
  page.click('deadbolt-thumbturn-turn');
  page.click('deadbolt-thumbturn-turn');
  assert.equal(box('deadbolt-thumbturn-result').classList.contains('is-waiting'), false);
  // The cards whose names you press wait for a name in the same way (quiet color, middle).
  assert.equal(box('deadbolt-parts-result').classList.contains('is-waiting'), true);
  assert.equal(page.need('deadbolt-parts-result-text').classList.contains('is-idle'), true);
  page.click('deadbolt-parts-n-tip');
  page.settle();
  assert.equal(box('deadbolt-parts-result').classList.contains('is-waiting'), false);
  assert.equal(page.need('deadbolt-parts-result-text').classList.contains('is-idle'), false);
  page.click('tab-door');
  assert.equal(box('door-m1-result').classList.contains('is-waiting'), true);
  page.click('door-m1-door');
  assert.equal(box('door-m1-result').classList.contains('is-waiting'), false);
  page.click('door-m1-door');
  assert.equal(box('door-m1-result').classList.contains('is-waiting'), true);
  assert.equal(box('door-m6-result').classList.contains('is-waiting'), true);
  // A result that never waits (the view of card 1 of 「ラッチボルト」) is not marked.
  page.click('tab-latch');
  assert.equal(box('latch-solid-result').classList.contains('is-waiting'), false);
  assert.deepEqual(copy(page.errors), []);
});

test('the notes needed to read a figure are 14px or more on a phone: .note and .small, never made smaller under a figure', () => {
  const fs = require('node:fs'), path = require('node:path');
  const dir = path.join(__dirname, '..', 'css');
  const all = fs.readdirSync(dir).map(f => fs.readFileSync(path.join(dir, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')).join('\n');
  assert.match(all, /\.note\{font-size:\.875rem/);
  assert.match(all, /\.small\{font-size:\.875rem/);
  // No rule sets a smaller size for the notes under the figures.
  for (const cls of ['latch-view-note', 'deadbolt-view-note', 'solid-note', 'note', 'small']) {
    const rules = all.match(new RegExp('[^{}]*\\.' + cls + '[^{}]*\\{[^}]*\\}', 'g')) || [];
    for (const rule of rules) {
      const m = /font-size:([\d.]+)rem/.exec(rule);
      if (m) assert.ok(Number(m[1]) >= 0.875, cls + ': ' + rule);
    }
  }
});
