'use strict';
// The guard pin of a deadlatch in the lessons (cards 11, 12 and 14) and in
// the figure of question 16: with the door open, or in an opening of the
// strike, nothing holds it in, so it is out as far as the tip of the latch
// bolt; with the door shut, the face of the strike holds it in. Never a
// finger. The four cases of card 12 keep their result. (Where the names of
// the shut doors of card 12 go and that no two leaders cross:
// tests/section.test.cjs; that none comes into the gap: tests/gap.test.cjs;
// the choices of question 15: tests/quiz.test.cjs.)
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot, copy, textOf } = require('./harness.cjs');
const C = require('../core.js');

const num = (node, name) => Number(node.getAttribute(name));
// The right end of a rect, or of the points of a path (M and L).
const rightOf = node => node.localName === 'rect' ? num(node, 'x') + num(node, 'width')
  : Math.max(...[...node.getAttribute('d').matchAll(/(?:M|L) ([\d.-]+)/g)].map(m => Number(m[1])));
const latchTip = svg => rightOf(svg.querySelector('[data-part="latch"] path'));
const pinTip = svg => rightOf(svg.querySelector('[data-part="pin"]'));
// The face of the strike: the left side of its plate.
const strikeFace = svg => Math.min(...svg.querySelectorAll('[data-part="strike"] rect').map(r => num(r, 'x')));

test('card 11: the door open, the guard pin out, its tip level with the tip of the latch bolt; no finger, no arrow', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#theory-11' });
    const svg = page.need('learn-11-pin');
    assert.equal(svg.querySelector('[data-part="frame"]'), null);
    assert.equal(svg.querySelector('[data-part="pin"]').getAttribute('data-side'), 'room');
    assert.ok(Math.abs(pinTip(svg) - latchTip(svg)) < 0.5, lang + ' ' + pinTip(svg) + ' / ' + latchTip(svg));
    assert.equal(svg.querySelectorAll('[data-part="finger"], [data-part="finger-text"], [data-part="force"], polygon').length, 0, lang);
    const words = svg.querySelectorAll('text').map(t => t.textContent).join(' ') + ' ' + svg.querySelector('title').textContent + ' ' + svg.querySelector('desc').textContent;
    assert.doesNotMatch(words, /指|finger/i, lang);
    assert.match(svg.querySelector('desc').textContent, lang === 'ja' ? /ガードピンは出ていて、先端はラッチボルトの先端の位置にあります。/ : /it is out, and its tip is level with the tip of the latch bolt/);
    // The text says the same, and what closing the door does.
    const text = page.need('card-theory-11').textContent;
    assert.ok(text.includes(lang === 'ja' ? '扉を開けているときは、ガードピンは出ていて、先端はラッチボルトの先端の位置にあります。扉を閉めると、受座の面でガードピンが押し込まれます（座学12）。'
      : 'While the door is open, the guard pin is out, and its tip is level with the tip of the latch bolt. When the door closes, the face of the strike presses the guard pin in (card 12).'), lang);
    assert.ok(page.need('card-theory-11').querySelector('.lead a[data-lesson="12"]'));
    assert.deepEqual(copy(page.errors), []);
  }
});

test('card 12: held in by the face of the strike, the door is shut in its frame; not held in, the door is open and the pin reaches the tip of the latch bolt', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#deadlatch-four' });
    const D = page.window.LatchDiagrams;
    let still = 0;
    for (const [pin, force] of [['pressed', 'side'], ['pressed', 'handle'], ['free', 'side'], ['free', 'handle']]) {
      const svg = page.need('learn-12-' + pin + '-' + force), at = lang + ' ' + pin + '-' + force, rule = C.deadlatch(pin, force);
      const tags = svg.querySelectorAll('[data-part="tag"]').map(t => t.textContent);
      if (tags.includes(lang === 'ja' ? '動かない' : 'Does not move')) still += 1;
      assert.equal(svg.querySelectorAll('[data-part="finger"], [data-part="finger-text"]').length, 0, at);
      if (pin === 'pressed') {
        // The frame, the strike, its box and its lip; no door stop (left out
        // as in the figures round the latch bolt).
        for (const part of ['frame', 'strike', 'strike-box', 'lip']) assert.ok(svg.querySelector('[data-part="' + part + '"]'), at + ' ' + part);
        assert.equal(svg.querySelector('[data-part="door-stop"]'), null, at);
        // The tip of the guard pin rests on the face of the strike (a hairline of white between them).
        assert.ok(Math.abs(pinTip(svg) - strikeFace(svg)) < 2.5, at + ' ' + pinTip(svg) + ' / ' + strikeFace(svg));
        assert.ok(pinTip(svg) < strikeFace(svg), at);
        // Out, the latch bolt is in the opening of the strike, past its face.
        if (!rule.latchMoves) assert.ok(latchTip(svg) > strikeFace(svg) + 10, at);
      } else {
        assert.equal(svg.querySelector('[data-part="frame"]'), null, at);
        // Pulled in with the latch bolt: where both rested (fine dots) ends at the same place.
        assert.ok(Math.abs(rightOf(svg.querySelector('[data-part="pin-before"]')) - rightOf(svg.querySelector('[data-part="latch-before"]'))) < 0.5, at);
      }
      // The words of the grid: 12.9px at 292px wide.
      for (const t of svg.querySelectorAll('text')) assert.ok(D.pxFor(num(t, 'font-size'), 360, 292) >= 12.9 - 1e-9, at + ' ' + t.textContent);
    }
    // The four cases keep their result: one stays put, the handle always pulls the latch bolt in.
    assert.equal(still, 1, lang);
    assert.deepEqual(copy(page.errors), []);
  }
});

test('card 12: the two states are said as 受座の面で押されている (the door shut) and 押されていない (the door open), in the titles, the table and the text; the words before are gone from the lessons, the quiz and the help', () => {
  const ja = boot({ lang: 'ja', hash: '#theory-12' }), en = boot({ lang: 'en', hash: '#theory-12' });
  const squeeze = t => t.replace(/\s+(?=[^A-Za-z])|(?<=[^A-Za-z])\s+/g, '');
  const card = page => page.need('card-theory-12');
  assert.deepEqual(['pressed-side', 'pressed-handle', 'free-side', 'free-handle'].map(n => ja.need('learn-12-' + n).querySelector('[data-part="row-title"]').textContent),
    ['受座の面で押されている×斜面に沿って押し込む', '受座の面で押されている×ハンドル', '押されていない×斜面に沿って押し込む', '押されていない×ハンドル']);
  assert.deepEqual(['pressed-side', 'pressed-handle', 'free-side', 'free-handle'].map(n => en.need('learn-12-' + n).querySelector('[data-part="row-title"]').textContent),
    ['Held in by the strike × push in along the bevel', 'Held in by the strike × handle', 'Not held in × push in along the bevel', 'Not held in × handle']);
  // The head of the table names the two forces in the same words.
  assert.deepEqual(card(ja).querySelectorAll('thead th').map(th => th.textContent), ['ガードピン', '斜面に沿って押し込む', 'ハンドルを操作する']);
  assert.deepEqual(card(en).querySelectorAll('thead th').map(th => th.textContent), ['Guard pin', 'Push in along the bevel', 'Operate the handle']);
  // Pushed at the bevel, the latch bolt is pushed in; from the handle, pulled in.
  assert.deepEqual(card(ja).querySelectorAll('tbody tr')[1].querySelectorAll('td').map(td => td.textContent), ['ガードピンといっしょに押し込まれる', 'ガードピンといっしょに引き込まれる']);
  assert.deepEqual(card(en).querySelectorAll('tbody tr')[1].querySelectorAll('td').map(td => td.textContent), ['Pushed in with the guard pin', 'Pulled in with the guard pin']);
  assert.deepEqual(card(ja).querySelectorAll('tbody th').map(th => th.textContent), ['受座の面で押されている（扉を閉めた状態）', '押されていない（扉を開けた状態）']);
  assert.deepEqual(card(en).querySelectorAll('tbody th').map(th => th.textContent), ['Held in by the strike (door shut)', 'Not held in (door open)']);
  const words = squeeze(textOf(card(ja).innerHTML));
  assert.ok(words.includes('ラッチボルトが動かないのは、ガードピンが受座の面で押されたまま、斜面を押されたときだけです。'));
  assert.ok(words.includes('4通りのうち、ラッチボルトが動かないのは1つだけです。ガードピンが受座の面で押されたまま、斜面を押されたときです。'));
  // The plate in the note under the figures: a long bright strip (no name of a color).
  assert.ok(words.includes('「斜面に沿って押し込む」の2枚で扉の端に沿っている、明るい色の細長い帯は、斜面を押す板です。「ハンドル」の2枚の矢印は、ラッチボルトが引き込まれる向きです。'));
  assert.ok(textOf(card(en).innerHTML).replace(/\s+/g, ' ').includes('In the two “push in along the bevel” drawings, the long bright strip along the door edge is the thin plate that pushes the bevel.'));
  assert.ok(words.includes('「受座の面で押されている」2枚は扉を閉めた状態で、戸当たりは省いています（戸当たりは座学15で見ます）。「押されていない」2枚は扉を開けた状態で、戸枠は描いていません。'));
  // The way of saying it before (a finger, or the pin left alone) is gone,
  // from the lessons, the quiz and the help.
  for (const page of [ja, en]) {
    page.click('tab-quiz');
    const all = textOf(page.need('panel-learn').innerHTML + page.need('panel-quiz').innerHTML + page.need('help').innerHTML);
    assert.doesNotMatch(all, /指で押し込|押し込んだまま|触らない|触らず|finger|left alone/i);
  }
  assert.deepEqual(copy(ja.errors.concat(en.errors)), []);
});

test('card 14: the names of the parts in the first figure only; a guard pin in the opening is out as far as the latch bolt, the one that fits rests on the face of the strike', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#strike-three' });
    const fit = page.need('learn-14-fit');
    assert.ok(fit.querySelectorAll('[data-part$="-label"]').length >= 5, lang);
    assert.ok(Math.abs(pinTip(fit) - strikeFace(fit)) < 2.5, lang);
    for (const strike of ['large', 'offset']) {
      const svg = page.need('learn-14-' + strike), at = lang + ' ' + strike;
      // No names; what differs stays: the ring and its words, the arrows, the tags.
      assert.equal(svg.querySelectorAll('[data-part$="-label"]').length, 0, at);
      assert.ok(svg.querySelector('[data-part="pin-note"]') && svg.querySelector('[data-part="move"]') && svg.querySelector('[data-part="force"]'), at);
      assert.ok(svg.querySelector('[data-part="cause-tag"]') && svg.querySelector('[data-part="tag"]'), at);
      // Still which side is which.
      assert.equal(svg.querySelectorAll('[data-part="side-text"]').length, 2, at);
      // In the opening, free: its tip level with the tip of the latch bolt,
      // and the ring round it; its words inside the figure (two lines if long).
      assert.ok(Math.abs(pinTip(svg) - latchTip(svg)) < 0.5, at + ' ' + pinTip(svg) + ' / ' + latchTip(svg));
      const ring = svg.querySelector('[data-part="pin-ring"]');
      assert.ok(Math.abs(num(ring, 'cx') - pinTip(svg)) < 0.5, at);
      // (By the width of the words as they are drawn, with 6 units to the
      // edge of the figure: the free pin ends nearer the door than it did,
      // so the English words fit on one line.)
      const S = page.window.LatchSection;
      for (const t of svg.querySelectorAll('[data-part="pin-note-text"]')) assert.ok(num(t, 'x') + S.wordWidth(t.textContent, num(t, 'font-size')) <= 360 - 6, at + ' ' + t.textContent);
      assert.equal(svg.querySelectorAll('[data-part="pin-note-text"]').map(t => t.textContent).join(' '), lang === 'ja' ? '穴に入った' : 'In the opening', at);
    }
    const foot = textOf(page.need('card-theory-14').querySelectorAll('p.small').map(p => p.innerHTML).join(' '));
    assert.ok(foot.replace(/\s+(?=[^A-Za-z])|(?<=[^A-Za-z])\s+/g, lang === 'ja' ? '' : ' ').includes(lang === 'ja'
      ? '穴に入ったガードピンは押されないので、先端はラッチボルトの先端の位置まで出ています。部品の名前は、「合っている穴」の図にだけ書いています。'
      : 'A guard pin in the opening is not held in, so its tip comes out as far as the tip of the latch bolt. The parts are named only in the drawing of the opening that fits.'), lang);
    assert.deepEqual(copy(page.errors), []);
  }
});

test('question 16: the guard pin in the opening reaches the tip of the latch bolt; its name comes up the gap from the room side', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#quiz' });
    for (const id of ['quiz-fig-16', 'quiz-print-fig-16']) {
      const svg = page.need(id), at = lang + ' ' + id;
      assert.ok(Math.abs(pinTip(svg) - latchTip(svg)) < 0.5, at);
      const door = svg.querySelector('[data-part="door"]'), edge = num(door, 'x') + num(door, 'width');
      const line = svg.querySelectorAll('[data-part="pin-label"] line')[1];
      assert.ok(num(line, 'x2') > edge && num(line, 'x2') < strikeFace(svg), at);
      assert.ok(num(line, 'y1') > num(line, 'y2'), at);
    }
    assert.deepEqual(copy(page.errors), []);
  }
});
