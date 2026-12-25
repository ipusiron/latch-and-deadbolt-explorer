'use strict';
// 「デッドボルト」 card 3, the result while the card moves. Every movement,
// the first and every one after it, shows the words of a movement
// (動いています。止まると、ここに結果が出ます。) with the tag of the state it
// starts from, as cards 4 and 5 do when pressed again: the result of the
// turn before does not stay over a movement that undoes it. It is not read
// while the card moves, and the end is read once. The same card, deadbolted
// with the key left in the keyhole: a press of the thumbturn takes the key
// out of the drawing before anything moves, and the fold of what the
// drawings simplify says so. Nodes of the page are never given to assert:
// only words, numbers and true or false.
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot, copy } = require('./harness.cjs');

const TURN = 'deadbolt-thumbturn-turn', KEY = 'deadbolt-thumbturn-key', RESULT = 'deadbolt-thumbturn-result';
const IDLE = ['ボタンを押すと、ここに結果が出ます。', 'Press a button to see the result here.'];
const MOVING = ['動いています。止まると、ここに結果が出ます。', 'Moving. The result appears here when it stops.'];
const TAGS = { latched: ['仮締まり（アンロック状態）', 'Latched (unlocked)'], deadbolted: ['本締まり（ロック状態）', 'Deadbolted (locked)'] };
const NOTE = ['3の図では、鍵を鍵穴に残したままサムターンを逆に回すと、鍵が先に消える（鍵を抜く動きは省いた）',
  'In card 3, when you turn the thumbturn back with the key still in the keyhole, the key disappears first (drawing it out is not shown)'];
const shown = page => ({ text: page.text(RESULT + '-text'), tag: page.need(RESULT + '-tag').hidden ? '' : page.text(RESULT + '-tag'),
  quiet: page.need(RESULT + '-text').classList.contains('is-idle'), live: page.attr(RESULT + '-live', 'aria-live') });
function untilStill(page) { for (let i = 0; i < 4000 && page.window.LatchUI.playing(); i += 1) page.tick(16); }

test('card 3: every movement shows the words of a movement with the tag of its start, never the result of the turn before, and the end is read once', () => {
  // The thumbturn and back, the key and back (drawn out), then one thrown
  // by the thumbturn and taken back by a key, and one thrown by the key and
  // taken back by the thumbturn.
  const PRESSES = [[TURN, 'latched'], [TURN, 'deadbolted'], [KEY, 'latched'], [KEY, 'deadbolted'], [TURN, 'latched'], [KEY, 'deadbolted'], [KEY, 'latched'], [TURN, 'deadbolted']];
  for (const i of [0, 1]) {
    const page = boot({ lang: i ? 'en' : 'ja', hash: '#deadbolt' });
    const first = shown(page);
    assert.deepEqual([first.text, first.tag, first.quiet], [IDLE[i], TAGS.latched[i], true]);
    const ends = [];
    PRESSES.forEach(([button, from], n) => {
      const where = (i ? 'en ' : 'ja ') + n + ' ' + button;
      assert.equal(shown(page).tag, TAGS[from][i], where + ': the start');
      page.click(button);
      const during = { text: MOVING[i], tag: TAGS[from][i], quiet: true, live: 'off' };
      assert.deepEqual(shown(page), during, where + ': at once');
      // The same all the way (every 100ms), until the last frame.
      for (let k = 0; k < 400 && page.window.LatchUI.playing(); k += 1) {
        assert.deepEqual(shown(page), during, where + ' at ' + (k * 96) + 'ms');
        page.tick(96);
      }
      untilStill(page);
      const end = shown(page);
      assert.equal(end.live, 'polite', where);
      assert.equal(end.quiet, false, where);
      assert.equal(end.tag, TAGS[from === 'latched' ? 'deadbolted' : 'latched'][i], where);
      assert.equal([IDLE[i], MOVING[i], ''].includes(end.text), false, where);
      ends.push(end.text);
    });
    // Four different sentences end the eight movements.
    assert.equal(new Set(ends).size, 4, JSON.stringify(ends));
    assert.deepEqual(copy(page.errors), []);
  }
});

test('with reduced motion the end shows at once, with no words of a movement', () => {
  const page = boot({ lang: 'ja', hash: '#deadbolt', reduce: true });
  for (const button of [TURN, TURN, KEY, KEY]) {
    page.click(button);
    const now = shown(page);
    assert.equal(now.live, 'polite', button);
    assert.equal([IDLE[0], MOVING[0], ''].includes(now.text), false, button);
    assert.deepEqual(copy(page.pending), { frames: 0, timers: 0 }, button);
  }
  assert.deepEqual(copy(page.errors), []);
});

test('deadbolted with the key left in the keyhole: a press of the thumbturn takes the key out of the drawing before anything moves, and the fold of what the drawings simplify says so', () => {
  // A stand-in for the figures that records what the tab asks them to draw.
  const calls = [];
  const inject = win => {
    win.LatchSection = Object.freeze({
      MODEL: win.LatchCore.MODEL,
      draw(svg, opts) { calls.push({ id: svg.id, opts: JSON.parse(JSON.stringify(opts)) }); },
      drawStrip(svg, opts) { calls.push({ id: svg.id, opts: JSON.parse(JSON.stringify(opts)) }); }
    });
  };
  const strip = () => { for (let n = calls.length - 1; n >= 0; n -= 1) if (calls[n].id === 'deadbolt-thumbturn-strip') return calls[n].opts; return null; };
  const page = boot({ lang: 'ja', hash: '#deadbolt', inject });
  page.click(KEY);
  untilStill(page);
  let s = strip();
  assert.deepEqual([s.key, s.keyIn, s.keyTurn, s.thumbturn], ['correct', 1, -1, 1]);
  page.click(TURN);
  // At once, before the thumbturn starts to turn back.
  s = strip();
  assert.deepEqual([s.key, s.thumbturn], ['none', 1]);
  untilStill(page);
  s = strip();
  assert.deepEqual([s.key, s.thumbturn], ['none', 0]);
  assert.deepEqual(copy(page.errors), []);
  for (const i of [0, 1]) {
    const lines = boot({ lang: i ? 'en' : 'ja', hash: '#deadbolt', reduce: true }).need('deadbolt-simplified').querySelectorAll('li').map(li => li.textContent);
    assert.equal(lines.filter(line => line === NOTE[i]).length, 1, JSON.stringify(lines));
  }
});
