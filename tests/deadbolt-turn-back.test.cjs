'use strict';
// 「デッドボルト」 cards 3 and 4 without 最初に戻す. Card 3: the thumbturn
// from the room side or the correct key from the outside throws the
// deadbolt; once the door is deadbolted, both buttons turn it back (逆に
// 回す), slowly, in the time the turn took, and the card is latched again,
// as often as you like. The key goes in as in card 5 and turns the other
// way, the way that throws the deadbolt. Card 4: the lever handle goes down
// and pulls the latch bolt in, and let go, both go back by themselves, so
// the button keeps its words. (How the strip draws the key turned the other
// way: tests/strip.test.cjs; the mark ここで止まったまま: tests/section.test.cjs
// and tests/bolts.test.cjs, with the loops of the state diagram.) Nodes of
// the page are never given to assert: only words, numbers and true or false.
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot, copy } = require('./harness.cjs');

const WORDS = {
  turn: ['室内側からサムターンを回す', 'Turn the thumbturn from the room side'],
  turnBack: ['室内側からサムターンを逆に回す', 'Turn the thumbturn back from the room side'],
  key: ['室外側から合う鍵を回す', 'Turn the correct key from the outside'],
  keyBack: ['室外側から合う鍵を逆に回す', 'Turn the correct key back from the outside'],
  handle: ['レバーハンドルを操作する', 'Operate the lever handle'],
  title: ['サムターンか鍵で本締まりにする', 'Deadbolt the door with the thumbturn or a key'],
  label: ['回す部品', 'What you turn']
};
const AGAIN = ['最初に戻す', 'Start over'];
const SPEC = {
  turned: 'デッドボルトが出て受座の穴に入り、本締まりになりました。',
  keyed: 'シリンダーの中の筒（内筒）が回り、錠箱の中の仕組みを通ってデッドボルトが押し出されて受座の穴に入り、室内側のサムターンもいっしょに回りました（施錠）。',
  // Turned back: the words of card 5 for the same movements.
  unturned: '室内側からは、鍵がなくてもサムターンでデッドボルトを引き込めます（開錠）。',
  unkeyed: 'シリンダーの中の筒（内筒）が回り、錠箱の中の仕組みを通ってデッドボルトが引き込まれ、室内側のサムターンもいっしょに回りました（開錠）。',
  handle: 'ラッチボルトは引き込まれても（レバーハンドルを離すとまた出ます）、デッドボルトが受座に入ったままなので、扉は開きません。',
  tags: { latched: '仮締まり（アンロック状態）', deadbolted: '本締まり（ロック状態）', still: '本締まり（ロック状態）のまま' },
  idle: 'ボタンを押すと、ここに結果が出ます。',
  moving: '動いています。止まると、ここに結果が出ます。',
  wait: '動いている間は押せません。'
};
const IDLE = [SPEC.idle, 'Press a button to see the result here.'];
const MOVING = [SPEC.moving, 'Moving. The result appears here when it stops.'];
const lang = i => (i ? 'en' : 'ja');
const TURN = 'deadbolt-thumbturn-turn', KEY = 'deadbolt-thumbturn-key', RESULT = 'deadbolt-thumbturn-result';

// A stand-in for LatchSection that records what the tab asks it to draw.
function recorder() {
  const calls = [];
  const inject = win => {
    win.LatchSection = Object.freeze({
      MODEL: win.LatchCore.MODEL,
      draw(svg, opts) { calls.push({ id: svg.id, opts: JSON.parse(JSON.stringify(opts)) }); },
      drawStrip(svg, opts) { calls.push({ id: svg.id, opts: JSON.parse(JSON.stringify(opts)) }); }
    });
  };
  const last = id => { for (let i = calls.length - 1; i >= 0; i -= 1) if (calls[i].id === id) return calls[i].opts; return null; };
  return { calls, inject, last };
}
function open(options) {
  const rec = recorder();
  const page = boot(Object.assign({ lang: 'ja', reduce: false, hash: '#deadbolt', inject: rec.inject }, options));
  return { page, rec };
}
const shown = (page, id) => ({ text: page.text(id + '-text'), tag: page.need(id + '-tag').hidden ? '' : page.text(id + '-tag') });
// The words a button of card 3 shows now (it holds both of its sets of
// words, the other one hidden), and the state of the card as the page
// shows it: the words on the buttons, and their aria-pressed (never there:
// the words of the button pressed turn to the next step, so neither button
// is marked as the one pressed).
const wordsOf = (page, id) => { const b = page.need(id); return b.querySelector('.word-sets>[data-set="' + b.getAttribute('data-words') + '"]').textContent; };
const buttons = page => [wordsOf(page, TURN), wordsOf(page, KEY), page.attr(TURN, 'aria-pressed'), page.attr(KEY, 'aria-pressed')];
const UNMARKED = [null, null];
// Run the clock in frames until no movement is left; the time it took.
function untilStill(page, limit = 4000) {
  const from = page.window._time.now;
  for (let i = 0; i < limit && page.window.LatchUI.playing(); i += 1) page.tick(16);
  return page.window._time.now - from;
}
// What card 3 shows at a time after a press (ms): the deadbolt (0..1 out),
// the link and the arrow on it, and the strip.
function timeline(page, rec, button, times) {
  page.click(button);
  let now = 0;
  const seen = times.map(function (at) {
    page.tick(at - now);
    now = at;
    const s = rec.last('deadbolt-thumbturn-strip'), o = rec.last('deadbolt-thumbturn-section'), link = o.rows[1].marks.link;
    return { at, deadbolt: o.rows[1].deadbolt, link: link.active, from: link.from, move: link.move, key: s.key, keyIn: s.keyIn, keyTurn: s.keyTurn,
      keyDir: s.keyDir === undefined ? null : s.keyDir, keyTurning: s.keyTurning === undefined ? null : s.keyTurning, keyOut: s.keyOut === true,
      thumbturn: s.thumbturn, active: s.active.join() };
  });
  untilStill(page);
  return seen;
}
const json = v => JSON.stringify(v);

test('card 3: two buttons in a set, the thumbturn from the room side and the correct key from the outside; neither is marked as pressed and the result asks for one', () => {
  for (const i of [0, 1]) {
    const { page } = open({ lang: lang(i), reduce: true });
    assert.equal(page.need('card-deadbolt-thumbturn').querySelector('.card-title').textContent, WORDS.title[i]);
    assert.equal(page.attr('deadbolt-thumbturn-choose', 'role'), 'group');
    assert.equal(page.attr('deadbolt-thumbturn-choose', 'aria-label'), WORDS.label[i]);
    assert.deepEqual(page.need('deadbolt-thumbturn-choose').querySelectorAll('button').map(b => b.id), [TURN, KEY]);
    assert.deepEqual(buttons(page), [WORDS.turn[i], WORDS.key[i]].concat(UNMARKED));
    // The names read aloud are the words shown (no other label).
    assert.equal(page.attr(TURN, 'aria-label'), null);
    assert.equal(page.attr(KEY, 'aria-label'), null);
    assert.equal(page.$('deadbolt-thumbturn-go') === null, true);
    if (!i) assert.deepEqual(shown(page, RESULT), { text: SPEC.idle, tag: SPEC.tags.latched });
    // One control in the card.
    assert.equal(page.need('card-deadbolt-thumbturn').querySelectorAll('.controls, .btn-row, .radio-row, .names, .slider').length, 1);
    assert.deepEqual(copy(page.errors), []);
  }
});

// A button whose words change says the next step once it is pressed, so the
// mark of the one pressed (aria-pressed, read as “…, pressed”, with the
// check mark and the fill of base.css) would sit on what has not been done:
// ✓ …を逆に回す right after the turn, ✓ …を回す once it is turned back
// (the latched door then reads as if 回す had unlocked it). WAI-ARIA APG:
// a toggle button keeps its name. Neither button of card 3 is marked, at no
// point, and no button with words that change carries aria-pressed on the
// whole page (L4 too). The state is told by the words on the buttons, the
// result and its tag.
test('card 3: a button whose words change is never marked as pressed (no aria-pressed, so no check mark and no fill): before, while and after each movement, from the scenes too, in both languages; nor is any such button elsewhere on the page', () => {
  const marked = page => page.document.querySelectorAll('button[data-words]').filter(b => b.getAttribute('aria-pressed') !== null).map(b => b.id);
  for (const i of [0, 1]) {
    for (const reduce of [false, true]) {
      const { page } = open({ lang: lang(i), reduce });
      const where = lang(i) + (reduce ? ' reduced' : '');
      const words = page.document.querySelectorAll('button[data-words]').map(b => b.id);
      assert.equal(words.includes(TURN) && words.includes(KEY) && words.includes('latch-handle-go'), true, where);
      assert.deepEqual(marked(page), [], where + ' before a press');
      for (const button of [TURN, TURN, KEY, KEY, KEY, TURN, TURN, KEY]) {
        page.click(button);
        assert.deepEqual(marked(page), [], where + ' while ' + button + ' moves');
        page.tick(500);
        assert.deepEqual(marked(page), [], where + ' while ' + button + ' moves');
        untilStill(page);
        page.settle();
        assert.deepEqual(marked(page), [], where + ' after ' + button);
      }
      // L4, whose words change too (扉を開ける, 扉を閉める), both ways.
      for (let n = 0; n < 2; n += 1) { page.click('latch-handle-go'); untilStill(page); page.settle(); }
      assert.deepEqual(marked(page), [], where + ' after L4');
      for (const name of ['deadbolt-thumbturn-start', 'thumbturn-deadbolted', 'key-deadbolted', 'latch-handle-start']) {
        page.hash('#' + name);
        assert.deepEqual(marked(page), [], where + ' ' + name);
      }
      assert.deepEqual(copy(page.errors), [], where);
    }
  }
  // The check mark and the fill are drawn for buttons with aria-pressed
  // only (base.css), and the style of card 3 adds no mark of its own.
  const read = f => require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'css', f), 'utf8');
  const base = read('base.css'), bolts = read('bolts.css');
  assert.equal(base.includes('button[aria-pressed]::before,button[role=radio]::before{content:"\\2713"'), true);
  assert.equal(base.includes('button[aria-pressed=true],button[role=radio][aria-checked=true]{background:var(--accent)'), true);
  assert.equal(/#deadbolt-thumbturn-choose[^{]*::?(before|after)/.test(bolts), false);
});

test('card 3: each button holds both of its words in one place, the ones not used now hidden from sight and from the reader, so the button keeps its height when they change', () => {
  for (const i of [0, 1]) {
    const { page } = open({ lang: lang(i), reduce: true });
    const sides = id => {
      const b = page.need(id), set = s => b.querySelector('.word-sets>[data-set="' + s + '"]');
      // Only these two sets, in this order.
      assert.deepEqual(b.querySelectorAll('.word-sets>span').map(s => s.getAttribute('data-set')), ['out', 'back']);
      return ['out', 'back'].map(s => [set(s).textContent, set(s).getAttribute('aria-hidden')]).concat([b.getAttribute('data-words')]);
    };
    assert.deepEqual(sides(TURN), [[WORDS.turn[i], null], [WORDS.turnBack[i], 'true'], 'out']);
    assert.deepEqual(sides(KEY), [[WORDS.key[i], null], [WORDS.keyBack[i], 'true'], 'out']);
    // Between words only (| in the text): <wbr> in both.
    assert.equal(page.need(TURN).querySelectorAll('wbr').length > 0, i === 0);
    page.click(KEY);
    assert.deepEqual(sides(TURN), [[WORDS.turn[i], 'true'], [WORDS.turnBack[i], null], 'back']);
    assert.deepEqual(sides(KEY), [[WORDS.key[i], 'true'], [WORDS.keyBack[i], null], 'back']);
    page.click(TURN);
    assert.deepEqual(sides(TURN), [[WORDS.turn[i], null], [WORDS.turnBack[i], 'true'], 'out']);
    assert.deepEqual(copy(page.errors), []);
  }
  // The style: both sets of words in one cell of a grid, the one not used
  // now hidden (it keeps its room; base.css, as for every button with sets
  // of words: tests/ui.test.cjs), two columns from 600px as in card 5.
  const css = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'css', 'bolts.css'), 'utf8');
  const has = s => css.includes(s);
  assert.equal(has('@media(min-width:600px){#deadbolt-thumbturn-choose{grid-template-columns:repeat(2,minmax(0,1fr))}}'), true);
  assert.equal(/#deadbolt-thumbturn-choose>button\{[^}]*word-break:keep-all/.test(css), true);
});

test('card 3: each way throws the deadbolt; then both buttons turn it back, the card is latched again and the buttons are as before; again and again, never 最初に戻す', () => {
  for (const reduce of [true, false]) {
    const { page } = open({ reduce });
    const marked = () => page.need('deadbolt-states-figure').querySelectorAll('[data-current="true"]').map(n => n.getAttribute('data-state')).join();
    const steps = [
      // [button, words on the buttons after (neither marked), result, tag, state in the diagram]
      [TURN, [WORDS.turnBack[0], WORDS.keyBack[0]], SPEC.turned, SPEC.tags.deadbolted, 'deadbolted'],
      [TURN, [WORDS.turn[0], WORDS.key[0]], SPEC.unturned, SPEC.tags.latched, 'latched'],
      [KEY, [WORDS.turnBack[0], WORDS.keyBack[0]], SPEC.keyed, SPEC.tags.deadbolted, 'deadbolted'],
      [KEY, [WORDS.turn[0], WORDS.key[0]], SPEC.unkeyed, SPEC.tags.latched, 'latched'],
      [KEY, [WORDS.turnBack[0], WORDS.keyBack[0]], SPEC.keyed, SPEC.tags.deadbolted, 'deadbolted'],
      [TURN, [WORDS.turn[0], WORDS.key[0]], SPEC.unturned, SPEC.tags.latched, 'latched'],
      [TURN, [WORDS.turnBack[0], WORDS.keyBack[0]], SPEC.turned, SPEC.tags.deadbolted, 'deadbolted'],
      [KEY, [WORDS.turn[0], WORDS.key[0]], SPEC.unkeyed, SPEC.tags.latched, 'latched']
    ];
    for (const [n, [button, words, text, tag, state]] of steps.entries()) {
      page.click(button);
      untilStill(page);
      page.settle();
      const where = (reduce ? 'reduced ' : '') + n;
      assert.deepEqual(buttons(page), words.concat(UNMARKED), where);
      assert.deepEqual(shown(page, RESULT), { text, tag }, where);
      assert.equal(marked(), state, where);
      assert.equal(page.need('card-deadbolt-thumbturn').textContent.includes(AGAIN[0]), false, where);
      assert.equal(page.attr(TURN, 'aria-disabled'), null, where);
    }
    assert.deepEqual(copy(page.errors), []);
  }
});

test('card 3, the thumbturn: it turns and from halfway the deadbolt comes out; turned back, it turns back in the same time and from halfway the deadbolt goes back in, standing part way out on the way', () => {
  const { page, rec } = open({});
  const T = page.window.LatchDeadboltTab.TIME;
  // Out: 200 ms still, then 700 ms of turning.
  const out = timeline(page, rec, TURN, [100, 400, 650, 800, 1000]);
  assert.ok(out[0].thumbturn === 0 && out[0].deadbolt === 0 && out[0].active === 'thumbturn' && out[0].move === 'out', json(out[0]));
  assert.ok(out[1].thumbturn > 0 && out[1].thumbturn < 0.5 && out[1].deadbolt === 0 && !out[1].link, json(out[1]));
  assert.ok(out[2].thumbturn > 0.5 && out[2].deadbolt > 0 && out[2].deadbolt < 1 && out[2].link, json(out[2]));
  assert.deepEqual([out[4].thumbturn, out[4].deadbolt, out[4].link, out[4].move], [1, 1, true, 'out']);
  // Back: the same drawing the other way.
  const back = timeline(page, rec, TURN, [100, 400, 650, 800, 1000]);
  assert.ok(back[0].thumbturn === 1 && back[0].deadbolt === 1 && !back[0].link && back[0].move === 'in', json(back[0]));
  assert.ok(back[1].thumbturn < 1 && back[1].thumbturn > 0.5 && back[1].deadbolt === 1, json(back[1]));
  assert.ok(back[2].thumbturn < 0.5 && back[2].deadbolt > 0 && back[2].deadbolt < 1 && back[2].link, json(back[2]));
  assert.deepEqual([back[4].thumbturn, back[4].deadbolt, back[4].link, back[4].move], [0, 0, true, 'in']);
  // The two take the same time (the hold and the turn).
  const times = [];
  for (let k = 0; k < 2; k += 1) { page.click(TURN); times.push(untilStill(page)); }
  assert.ok(Math.abs(times[0] - times[1]) <= 16 && Math.abs(times[0] - (T.hold + T.turn)) <= 48, json(times));
  assert.deepEqual(copy(page.errors), []);
});

test('card 3, the key: it goes in upright as in card 5 and turns a quarter turn the other way (counterclockwise from outside) with the thumbturn; turned back, it turns clockwise in the same time, the deadbolt goes back in, and the key comes out the way it went in', () => {
  const { page, rec } = open({});
  const T = page.window.LatchDeadboltTab.TIME;
  assert.deepEqual([T.hold, T.insert, T.pause, T.turn, T.half], [200, 600, 120, 700, 0.5]);
  // In: waits in front of the keyhole, goes in, waits, turns the way that throws the bolt.
  const go = timeline(page, rec, KEY, [100, 500, 850, 1100, 1450, 1700]);
  assert.ok(go[0].key === 'correct' && go[0].keyIn === 0 && go[0].keyTurn === 0 && go[0].active === 'cylinder' && go[0].from === 'key', json(go[0]));
  assert.ok(go[1].keyIn > 0 && go[1].keyIn < 1 && go[1].keyTurn === 0, json(go[1]));
  assert.ok(go[2].keyIn === 1 && go[2].keyTurn === 0 && go[2].deadbolt === 0, json(go[2]));
  assert.ok(go[3].keyTurn < 0 && go[3].keyTurn > -0.5 && go[3].deadbolt === 0 && go[3].thumbturn === 0 && !go[3].link, json(go[3]));
  assert.ok(go[4].keyTurn < -0.5 && go[4].keyTurn > -1 && go[4].deadbolt > 0 && go[4].deadbolt < 1 && go[4].link && go[4].move === 'out', json(go[4]));
  // The thumbturn on the room side turns with the key and the bolt.
  assert.ok(Math.abs(go[4].deadbolt - go[4].thumbturn) < 1e-9, json(go[4]));
  assert.deepEqual([go[5].keyIn, go[5].keyTurn, go[5].deadbolt, go[5].thumbturn], [1, -1, 1, 1]);
  // Back: still, then the turn back (clockwise, the curved arrow that way),
  // a wait, and the key comes out with no straight arrow.
  const back = timeline(page, rec, KEY, [100, 400, 700, 950, 1300, 1700]);
  assert.ok(back[0].keyIn === 1 && back[0].keyTurn === -1 && back[0].deadbolt === 1 && !back[0].link && back[0].move === 'in', json(back[0]));
  assert.ok(back[1].keyTurn > -1 && back[1].keyTurn < -0.5 && back[1].keyDir === 1 && back[1].keyTurning > 0 && back[1].keyTurning < 0.5 && back[1].deadbolt === 1, json(back[1]));
  assert.ok(back[2].keyTurn > -0.5 && back[2].keyTurn < 0 && back[2].deadbolt > 0 && back[2].deadbolt < 1 && back[2].link && Math.abs(back[2].thumbturn - back[2].deadbolt) < 1e-9, json(back[2]));
  assert.ok(back[3].keyIn === 1 && back[3].keyTurn === 0 && back[3].deadbolt === 0 && back[3].thumbturn === 0, json(back[3]));
  assert.ok(back[4].keyIn > 0 && back[4].keyIn < 1 && back[4].keyOut && back[4].keyTurn === 0, json(back[4]));
  assert.deepEqual([back[5].key, back[5].deadbolt, back[5].thumbturn], ['none', 0, 0]);
  // Both ways take the same time: the key, a wait and the turn.
  const times = [];
  for (let k = 0; k < 2; k += 1) { page.click(KEY); times.push(untilStill(page)); }
  const whole = T.hold + T.insert + T.pause + T.turn;
  assert.ok(Math.abs(times[0] - times[1]) <= 16 && Math.abs(times[0] - whole) <= 48, json(times));
  assert.deepEqual(copy(page.errors), []);
});

test('card 3: once the thumbturn has thrown the deadbolt, the key goes in and turns clockwise as in card 5; a press of the thumbturn takes away a key left in the keyhole', () => {
  const { page, rec } = open({});
  page.click(TURN); untilStill(page);
  const go = timeline(page, rec, KEY, [100, 850, 1450, 1700]);
  assert.ok(go[0].key === 'correct' && go[0].keyIn === 0 && go[0].deadbolt === 1, json(go[0]));
  assert.ok(go[2].keyTurn > 0.5 && go[2].keyTurn < 1 && go[2].deadbolt > 0 && go[2].deadbolt < 1 && go[2].move === 'in', json(go[2]));
  assert.deepEqual([go[3].keyIn, go[3].keyTurn, go[3].deadbolt, go[3].thumbturn], [1, 1, 0, 0]);
  assert.deepEqual(shown(page, RESULT), { text: SPEC.unkeyed, tag: SPEC.tags.latched });
  // Locked again with the key, then turned back with the thumbturn: the key goes away at the press.
  page.click(KEY); untilStill(page);
  assert.equal(rec.last('deadbolt-thumbturn-strip').keyTurn, -1);
  const turn = timeline(page, rec, TURN, [50, 650, 1000]);
  assert.ok(turn.every(s => s.key === 'none' && s.active === 'thumbturn'), json(turn));
  assert.deepEqual([turn[2].deadbolt, turn[2].thumbturn], [0, 0]);
  assert.deepEqual(copy(page.errors), []);
});

test('card 3: while it moves both buttons wait, with the line under them; the result keeps what it showed, unread, and the end is read once', () => {
  for (const i of [0, 1]) {
    const { page } = open({ lang: lang(i) });
    for (const button of [KEY, KEY, TURN, TURN]) {
      const before = shown(page, RESULT);
      page.click(button);
      assert.deepEqual([page.attr(TURN, 'aria-disabled'), page.attr(KEY, 'aria-disabled')], ['true', 'true'], button);
      assert.equal(page.text('deadbolt-thumbturn-choose-why'), i ? 'You can’t press this while it is moving.' : SPEC.wait);
      assert.equal(page.attr(RESULT + '-live', 'aria-live'), 'off');
      // A press now changes nothing.
      const words = buttons(page);
      page.click(button === KEY ? TURN : KEY);
      assert.deepEqual(buttons(page), words);
      page.tick(500);
      const during = shown(page, RESULT);
      assert.equal(during.tag, before.tag, button);
      // The words that asked for a press give way to the words of a move.
      if (before.text === IDLE[i]) assert.equal(during.text, MOVING[i]);
      else assert.equal(during.text, before.text, button);
      untilStill(page);
      assert.equal(page.attr(RESULT + '-live', 'aria-live'), 'polite');
      assert.notEqual(shown(page, RESULT).text, before.text, button);
      assert.equal(page.text('deadbolt-thumbturn-choose-why'), '');
    }
    assert.deepEqual(copy(page.errors), []);
  }
});

test('ゆっくり and reduced motion: card 3 takes three times as long both ways, and with reduced motion each press ends at once', () => {
  const T = boot({ lang: 'ja', reduce: true }).window.LatchDeadboltTab.TIME;
  const slow = open({}).page;
  slow.click('slow');
  const took = [TURN, TURN, KEY, KEY].map(b => { slow.click(b); return untilStill(slow, 12000); });
  const turn = T.hold + T.turn, key = T.hold + T.insert + T.pause + T.turn;
  assert.ok(took.every((ms, n) => Math.abs(ms - 3 * (n < 2 ? turn : key)) <= 48), json(took));
  const { page } = open({ reduce: true });
  for (const [button, words] of [[TURN, WORDS.turnBack[0]], [TURN, WORDS.turn[0]], [KEY, WORDS.turnBack[0]], [KEY, WORDS.turn[0]]]) {
    page.click(button);
    assert.deepEqual(copy(page.pending), { frames: 0, timers: 0 }, button);
    assert.equal(wordsOf(page, TURN), words, button);
    assert.equal(page.attr(RESULT + '-live', 'aria-live'), 'polite');
  }
  assert.deepEqual(copy(slow.errors.concat(page.errors)), []);
});

test('card 3: leaving the tab, a change of language or a scene ends the movement at once, where the press would leave it', () => {
  const { page } = open({});
  page.click(KEY);
  page.tick(600);
  page.click('tab-latch');
  assert.equal(page.window.LatchUI.playing(), 0);
  assert.deepEqual(buttons(page), [WORDS.turnBack[0], WORDS.keyBack[0]].concat(UNMARKED));
  assert.deepEqual(shown(page, RESULT), { text: SPEC.keyed, tag: SPEC.tags.deadbolted });
  page.click('tab-deadbolt');
  page.click(TURN);
  page.tick(400);
  page.click('language');
  assert.equal(page.window.LatchUI.playing(), 0);
  assert.deepEqual(buttons(page), [WORDS.turn[1], WORDS.key[1]].concat(UNMARKED));
  page.click(KEY);
  page.tick(300);
  page.hash('#deadbolt-thumbturn-start');
  assert.equal(page.window.LatchUI.playing(), 0);
  assert.deepEqual(buttons(page), [WORDS.turn[1], WORDS.key[1]].concat(UNMARKED));
  assert.equal(page.text(RESULT + '-text'), 'Press a button to see the result here.');
  assert.deepEqual(copy(page.errors), []);
});

test('card 4: the lever handle goes down and pulls the latch bolt in, and let go, both go back by themselves; the button keeps its words, again and again, never 最初に戻す', () => {
  for (const i of [0, 1]) {
    const { page, rec } = open({ lang: lang(i) });
    for (let n = 0; n < 3; n += 1) {
      const mark = rec.calls.length;
      page.click('deadbolt-handle-go');
      assert.equal(page.attr('deadbolt-handle-go', 'aria-disabled'), 'true');
      // Pressed again, the result shows the start until the end (read once).
      if (!i) assert.deepEqual(shown(page, 'deadbolt-handle-result'), { text: SPEC.moving, tag: SPEC.tags.deadbolted }, String(n));
      untilStill(page);
      const rows = rec.calls.slice(mark).filter(c => c.id === 'deadbolt-handle-section').map(c => c.opts);
      const strips = rec.calls.slice(mark).filter(c => c.id === 'deadbolt-handle-strip').map(c => c.opts);
      // Down and in, then back up and out by itself; the deadbolt never moves.
      assert.equal(Math.max(...strips.map(s => s.lever)), 1);
      assert.equal(Math.min(...rows.map(o => o.rows[0].latch)), 0);
      assert.deepEqual([strips.at(-1).lever, rows.at(-1).rows[0].latch], [0, 1]);
      assert.ok(rows.every(o => o.rows[1].deadbolt === 1));
      // The mark of the deadbolt held in the strike comes once the latch bolt is in, each time.
      const first = rows.findIndex(o => o.rows[1].marks.held);
      assert.ok(first > 0 && rows.slice(0, first).every(o => o.rows[0].latch > 0) && rows.slice(first).every(o => o.rows[1].marks.held), String(n));
      assert.equal(page.text('deadbolt-handle-go'), WORDS.handle[i]);
      assert.equal(page.attr('deadbolt-handle-go', 'aria-disabled'), null);
      assert.equal(page.attr('deadbolt-handle-result-live', 'aria-live'), 'polite');
      if (!i) assert.deepEqual(shown(page, 'deadbolt-handle-result'), { text: SPEC.handle, tag: SPEC.tags.still });
      assert.equal(page.need('card-deadbolt-handle').textContent.includes(AGAIN[i]), false);
    }
    // With reduced motion too.
    const still = open({ lang: lang(i), reduce: true }).page;
    for (let n = 0; n < 2; n += 1) {
      still.click('deadbolt-handle-go');
      assert.equal(still.text('deadbolt-handle-go'), WORDS.handle[i]);
      assert.deepEqual(copy(still.pending), { frames: 0, timers: 0 });
    }
    assert.deepEqual(copy(page.errors.concat(still.errors)), []);
  }
});

test('scenes: thumbturn-deadbolted and key-deadbolted open card 3 deadbolted, with the buttons that turn it back (neither marked); deadbolt-thumbturn-start before a press; deadbolted-handle keeps the words of card 4', () => {
  const cases = {
    'deadbolt-thumbturn-start': [[WORDS.turn[0], WORDS.key[0]].concat(UNMARKED), { text: SPEC.idle, tag: SPEC.tags.latched }, { key: 'none', keyTurn: 0, thumbturn: 0 }, 0],
    'thumbturn-deadbolted': [[WORDS.turnBack[0], WORDS.keyBack[0]].concat(UNMARKED), { text: SPEC.turned, tag: SPEC.tags.deadbolted }, { key: 'none', keyTurn: 0, thumbturn: 1 }, 1],
    'key-deadbolted': [[WORDS.turnBack[0], WORDS.keyBack[0]].concat(UNMARKED), { text: SPEC.keyed, tag: SPEC.tags.deadbolted }, { key: 'correct', keyTurn: -1, thumbturn: 1 }, 1]
  };
  for (const [name, [words, result, strip, out]] of Object.entries(cases)) {
    const { page, rec } = open({ reduce: true, hash: '#' + name });
    assert.equal(page.active.id, 'card-deadbolt-thumbturn-head', name);
    assert.deepEqual(buttons(page), words, name);
    assert.deepEqual(shown(page, RESULT), result, name);
    const s = rec.last('deadbolt-thumbturn-strip');
    assert.deepEqual({ key: s.key, keyTurn: s.keyTurn, thumbturn: s.thumbturn }, strip, name);
    assert.equal(rec.last('deadbolt-thumbturn-section').rows[1].deadbolt, out, name);
    // A press from the scene turns it back (or throws it), as on the page.
    page.click(out ? KEY : TURN);
    assert.deepEqual(buttons(page).slice(0, 2), out ? [WORDS.turn[0], WORDS.key[0]] : [WORDS.turnBack[0], WORDS.keyBack[0]], name);
    assert.deepEqual(copy(page.errors), [], name);
  }
  const { page } = open({ reduce: true, hash: '#deadbolted-handle' });
  assert.equal(page.text('deadbolt-handle-go'), WORDS.handle[0]);
  assert.deepEqual(shown(page, 'deadbolt-handle-result'), { text: SPEC.handle, tag: SPEC.tags.still });
  page.click('deadbolt-handle-go');
  assert.equal(page.text('deadbolt-handle-go'), WORDS.handle[0]);
  assert.deepEqual(copy(page.errors), []);
});
