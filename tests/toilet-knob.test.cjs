'use strict';
// Card 2 of 「トイレのドア」: once the knob is turned, its button says
// つまみを逆に回す (not 最初に戻す). Pressed, the knob turns back upright
// over the same time, through the same drawings the other way; then the tag
// 動かない goes and the indicator says 空き again. The button then turns the
// knob again, as many times as one likes. While the knob turns, the button
// waits, the result keeps the state it started from and is read once at
// the end. ゆっくり makes it three times as long, reduced motion shows the
// end at once, and a change of tab, of language, the help or a scene ends
// it at once. (Nodes are never given to assert.)
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot, copy } = require('./harness.cjs');

const WORDS = {
  ja: { turn: 'つまみを回す', back: 'つまみを逆に回す', wait: '動いている間は押せません。', still: '動かない',
    set: '表示が「使用中」に変わり、外からハンドルを操作しても、ラッチボルトは引き込まれなくなりました。', setTag: '表示錠で施錠（使用中）',
    undone: '表示が「空き」に戻り、外からハンドルを操作すると、ラッチボルトが引き込まれるようになりました。', undoneTag: '空き',
    sign: { occupied: '外側の表示：使用中', vacant: '外側の表示：空き' } },
  en: { turn: 'Turn the thumbturn', back: 'Turn the thumbturn back', wait: 'You can’t press this while it is moving.', still: 'Won’t move',
    set: 'The indicator changed to “Occupied”, and operating the handle from outside no longer pulls the latch bolt in.', setTag: 'Privacy lock set (Occupied)',
    undone: 'The indicator went back to “Vacant”, and operating the handle from outside pulls the latch bolt in again.', undoneTag: 'Vacant',
    sign: { occupied: 'Indicator outside: Occupied', vacant: 'Indicator outside: Vacant' } }
};

// What card 2 shows now, as plain values.
function look(page) {
  const strip = page.need('toilet-privacy-strip'), knob = strip.querySelector('[data-part="knob"]');
  const still = strip.querySelector('[data-part="handle-still"]');
  const sign = page.need('toilet-privacy-fig').querySelector('[data-part="privacy"]');
  return {
    angle: Number(/^rotate\(([-\d.]+)/.exec(knob.getAttribute('transform'))[1]),
    still: still === null ? null : still.getAttribute('data-tone') + ' ' + still.textContent,
    sign: sign === null ? null : sign.getAttribute('data-tone') + ' ' + sign.textContent,
    button: page.text('toilet-privacy-go'),
    busy: page.attr('toilet-privacy-go', 'aria-disabled') === 'true',
    why: page.text('toilet-privacy-go-why'),
    text: page.text('toilet-privacy-result-text'),
    tag: page.need('toilet-privacy-result-tag').hidden ? '' : page.text('toilet-privacy-result-tag'),
    live: page.attr('toilet-privacy-result-live', 'aria-live')
  };
}
// Press the button and look at the card at every frame until it stops.
function run(page) {
  page.click('toilet-privacy-go');
  const frames = [];
  for (let i = 0; i < 400 && page.window.LatchUI.playing(); i += 1) { frames.push(look(page)); page.tick(16); }
  return { frames, end: look(page) };
}

test('card 2: once set, the button turns the knob back over the same time and the same drawings the other way, then 空き; it turns the knob again, as often as one likes', () => {
  for (const lang of ['ja', 'en']) {
    const W = WORDS[lang];
    const page = boot({ lang, hash: '#toilet' });
    const start = look(page);
    assert.deepEqual(copy([start.angle, start.still, start.sign, start.button, start.tag]), [0, null, 'vacant ' + W.sign.vacant, W.turn, '']);
    const on = run(page);
    assert.deepEqual(copy([on.end.angle, on.end.still, on.end.sign, on.end.button, on.end.busy, on.end.text, on.end.tag, on.end.live]),
      [90, 'occupied ' + W.still, 'occupied ' + W.sign.occupied, W.back, false, W.set, W.setTag, 'polite']);
    const off = run(page);
    // While it turns back: the knob comes down from across to upright; the
    // tag 動かない, the indicator and the result stay as they were (the lock
    // changes when the knob reaches its end); the button waits; nothing is
    // read aloud.
    assert.ok(off.frames.length > 10, String(off.frames.length));
    for (const [i, f] of off.frames.entries()) {
      assert.deepEqual(copy([f.still, f.sign, f.button, f.busy, f.why, f.text, f.tag, f.live]),
        ['occupied ' + W.still, 'occupied ' + W.sign.occupied, W.back, true, W.wait, W.set, W.setTag, 'off'], lang + ' frame ' + i);
      if (i) assert.ok(f.angle <= off.frames[i - 1].angle, lang + ' frame ' + i);
    }
    assert.ok(off.frames.some(f => f.angle > 10 && f.angle < 80), lang + ': on the way');
    // The same drawings the other way, in the same time: at each frame the
    // knob is where the turn put it at that frame, mirrored (90 − angle).
    assert.equal(off.frames.length, on.frames.length, lang);
    on.frames.forEach((f, i) => assert.ok(Math.abs(f.angle + off.frames[i].angle - 90) <= 0.02, lang + ' frame ' + i + ': ' + f.angle + ' ' + off.frames[i].angle));
    // At the end: upright, the handle moves (no 動かない), 空き, read once.
    assert.deepEqual(copy([off.end.angle, off.end.still, off.end.sign, off.end.button, off.end.busy, off.end.why, off.end.text, off.end.tag, off.end.live]),
      [0, null, 'vacant ' + W.sign.vacant, W.turn, false, '', W.undone, W.undoneTag, 'polite']);
    // Again and again: turn, back, turn.
    const again = run(page);
    assert.deepEqual(copy([again.end.angle, again.end.still, again.end.button, again.end.text]), [90, 'occupied ' + W.still, W.back, W.set]);
    // While it turns again, the result keeps 空き (the state it started from).
    assert.ok(again.frames.every(f => f.text === W.undone && f.tag === W.undoneTag && f.live === 'off'), lang);
    const twice = run(page);
    assert.deepEqual(copy([twice.end.angle, twice.end.still, twice.end.button, twice.end.text]), [0, null, W.turn, W.undone]);
    assert.deepEqual(copy(page.errors), [], lang);
  }
});

test('card 2: a press while the knob turns back does nothing; the button says what it does in words, which are its name', () => {
  const page = boot({ lang: 'ja', hash: '#privacy-locked' });
  assert.equal(page.text('toilet-privacy-go'), WORDS.ja.back);
  // The name read aloud is the words on the button (no label of its own).
  assert.equal(page.attr('toilet-privacy-go', 'aria-label'), null);
  assert.equal(page.attr('toilet-privacy-go', 'aria-describedby'), 'toilet-privacy-go-why');
  page.click('toilet-privacy-go');
  page.tick(200);
  const mid = look(page);
  page.click('toilet-privacy-go');
  page.tick(16);
  assert.ok(look(page).angle <= mid.angle);
  assert.equal(page.window.LatchUI.playing(), 1);
  page.settle();
  assert.deepEqual(copy([look(page).angle, look(page).button, look(page).text]), [0, WORDS.ja.turn, WORDS.ja.undone]);
  // The room of the result holds this text as well (its height does not change).
  assert.ok(page.need('toilet-privacy-result').querySelector('.result-sizer').textContent.includes(WORDS.ja.undone));
  assert.deepEqual(copy(page.errors), []);
});

test('card 2: ゆっくり turns the knob back in three times the time through the same drawings; reduced motion shows the end at once', () => {
  const watch = slow => {
    const page = boot({ lang: 'ja', hash: '#privacy-locked' });
    if (slow) page.click('slow');
    page.click('toilet-privacy-go');
    page.tick(16);
    const shots = [];
    let done = 0;
    for (const k of [2, 10, 20, 30, 36, 40]) {
      const n = (slow ? 3 : 1) * k;
      page.tick(16 * (n - done));
      done = n;
      shots.push(page.need('toilet-privacy-strip').innerHTML + page.need('toilet-privacy-fig').innerHTML);
    }
    let frames = 0;
    while (page.window.LatchUI.playing() && frames < 2000) { page.tick(16); frames += 1; }
    return { page, shots, frames: done + frames };
  };
  const quick = watch(false), slow = watch(true);
  quick.shots.forEach((s, i) => assert.equal(s === slow.shots[i], true, 'shot ' + i));
  // Three times as long, give or take a frame for each part.
  assert.ok(Math.abs(slow.frames - 3 * quick.frames) <= 6, quick.frames + ' ' + slow.frames);
  assert.equal(slow.page.need('card-toilet-privacy').innerHTML === quick.page.need('card-toilet-privacy').innerHTML, true, 'the same end');
  // Reduced motion: both ways at once, no frame in between.
  const still = boot({ lang: 'ja', hash: '#toilet', reduce: true });
  still.click('toilet-privacy-go');
  assert.deepEqual(copy([still.pending.frames, look(still).angle, look(still).button, look(still).live]), [0, 90, WORDS.ja.back, 'polite']);
  still.click('toilet-privacy-go');
  assert.deepEqual(copy([still.pending.frames, look(still).angle, look(still).still, look(still).button, look(still).text, look(still).live]),
    [0, 0, null, WORDS.ja.turn, WORDS.ja.undone, 'polite']);
  assert.deepEqual(copy(quick.page.errors.concat(slow.page.errors, still.errors)), []);
});

test('card 2: a change of tab, of language, the help or a scene while the knob turns back ends it at once, at 空き', () => {
  const STOPS = {
    tab: page => page.click('tab-learn'),
    language: page => page.click('language'),
    help: page => page.click('help-open'),
    scene: page => page.hash('#emergency-groove')
  };
  for (const [why, act] of Object.entries(STOPS)) {
    const page = boot({ lang: 'ja', hash: '#privacy-locked' });
    page.click('toilet-privacy-go');
    page.tick(300);
    assert.ok(look(page).angle > 0 && look(page).angle < 90, why);
    act(page);
    assert.equal(page.window.LatchUI.playing(), 0, why);
    const W = why === 'language' ? WORDS.en : WORDS.ja;
    const end = look(page);
    assert.deepEqual(copy([end.angle, end.still, end.sign, end.button, end.busy, end.text, end.tag]),
      [0, null, 'vacant ' + W.sign.vacant, W.turn, false, W.undone, W.undoneTag], why);
    assert.deepEqual(copy(page.errors), [], why);
  }
});

test('card 2: the scenes show the button of their state; the state turned back stays through a change of language', () => {
  for (const lang of ['ja', 'en']) {
    const W = WORDS[lang];
    const locked = boot({ lang, hash: '#privacy-locked' });
    assert.deepEqual(copy([look(locked).angle, look(locked).still, look(locked).button, look(locked).text, look(locked).tag]), [90, 'occupied ' + W.still, W.back, W.set, W.setTag]);
    const first = boot({ lang, hash: '#toilet-privacy-start' });
    assert.deepEqual(copy([look(first).angle, look(first).still, look(first).button, look(first).tag]), [0, null, W.turn, '']);
    assert.equal(first.need('toilet-privacy-result-text').classList.contains('is-idle'), true);
    // Turned back, then the other language: the same state, in its words.
    locked.click('toilet-privacy-go');
    locked.settle();
    locked.click('language');
    const O = WORDS[lang === 'ja' ? 'en' : 'ja'];
    assert.deepEqual(copy([look(locked).angle, look(locked).still, look(locked).sign, look(locked).button, look(locked).text, look(locked).tag]),
      [0, null, 'vacant ' + O.sign.vacant, O.turn, O.undone, O.undoneTag]);
    // The number of the card sets it back to its first state.
    locked.document._fire(locked.need('card-toilet-privacy-head').querySelector('a.num-link'), 'click', { button: 0 });
    assert.deepEqual(copy([look(locked).button, look(locked).tag]), [O.turn, '']);
    assert.deepEqual(copy(locked.errors.concat(first.errors)), [], lang);
  }
});
