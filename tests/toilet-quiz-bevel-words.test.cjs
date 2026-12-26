'use strict';
// The words of 「トイレのドア」 and 「確認問題」 for a latch bolt that is
// pushed in along its bevel (斜面に沿って押し込む, Push in along the bevel).
// - The name of the action is the same on the button, the titles and the
//   column of card 6, and in the sentence that quotes the button.
// - The direction of the force is told without 横 (and without "from the
//   side"): those words stay only for the way a figure is seen.
// - What goes in is the latch bolt (not the door); pushed at the bevel it is
//   pushed in (押し込まれる), and only the handle pulls it in (引き込まれる).
// - A deadlatch whose guard pin is held in is said not to move when its bevel
//   is pushed (never "even if pushed in"); a deadbolt has no bevel.
// - Pushing the bevel is never told as a way to open a door.
// Nodes of the test DOM are never handed to assert: only strings, numbers
// and booleans.
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot, load, copy } = require('./harness.cjs');

// Plain words: no marks of line breaks or ranges, and a link to a lesson
// card as its words.
const plain = s => String(s).replace(/\d{2}([^]*)/g, '$1').replace(/[|]/g, '');
const SCRIPTS = ['core.js', 'draw.js', 'ui.js', 'solid.js', 'section.js', 'toilet.js', 'quiz.js'];
// Every string of a table of texts ([ja, en] pairs, nested), by language.
function strings(value, k, out) {
  if (Array.isArray(value) && value.length === 2 && typeof value[0] === 'string' && typeof value[1] === 'string') out.push(plain(value[k]));
  else if (Array.isArray(value)) value.forEach(v => strings(v, k, out));
  else if (value && typeof value === 'object') Object.keys(value).forEach(key => strings(value[key], k, out));
  return out;
}

test('the action has one name: the group, the title and the button of card 5, the title and the column of card 6, and the sentence that quotes the button', () => {
  const T = copy(load(SCRIPTS).LatchToiletTab.TEXT);
  assert.deepEqual(T.groups[2], ['斜面に沿って押し込む', 'Push in along the bevel']);
  // | marks where a line may break: between the two phrases, never inside one.
  assert.deepEqual(T.push.title, ['斜面に沿って|押し込む', 'Push in along the bevel']);
  assert.deepEqual(T.push.button, ['斜面に沿って押し込む', 'Push in along the bevel']);
  assert.equal(T.ways.title[0], '非常解錠と、|斜面に沿って|押し込まれた場合を|比べる');
  assert.match(T.ways.title[1], /pushed in along its bevel$/);
  assert.deepEqual(T.ways.push, ['斜面に沿って|押し込まれた場合', 'Pushed in along the bevel']);
  for (const [lang, k] of [['ja', 0], ['en', 1]]) {
    const page = boot({ lang, hash: '#toilet' });
    const button = page.text('toilet-push-go');
    assert.equal(button, T.push.button[k]);
    // The lead of card 5 quotes the button in the words of the button.
    const lead = page.need('card-toilet-push').querySelectorAll(':scope > .lead').map(p => p.textContent).join('');
    assert.equal(lead.includes(lang === 'ja' ? '「' + button + '」のボタンを押すと、' : 'When you press “' + button + '”,'), true, lead);
    assert.equal(page.text('toilet-ways-push'), plain(T.ways.push[k]));
    // The legend names the plate by what it does, with no name of a color.
    page.toggle('toilet-legend', true);
    const legend = page.need('toilet-legend').querySelectorAll('li').map(li => li.textContent);
    const strip = lang === 'ja' ? '明るい色の細長い帯：斜面に沿ってラッチボルトを押し込む板' : 'Long bright strip: the thin plate that pushes the latch bolt in along its bevel';
    assert.equal(legend.includes(strip), true, legend.join(' / '));
    assert.deepEqual(copy(page.errors), []);
  }
});

test('no 横から and no "from the side" for the push: the two tabs tell the force by the bevel, and the direction as across the way the latch bolt moves', () => {
  const win = load(SCRIPTS);
  const T = copy(win.LatchToiletTab.TEXT), Q = copy(win.LatchQuizTab.QUESTIONS);
  for (const [lang, k] of [['ja', 0], ['en', 1]]) {
    const texts = strings(T, k, []).concat(strings(Q, k, []));
    assert.ok(texts.length > 200, String(texts.length));
    for (const text of texts) {
      assert.doesNotMatch(text, lang === 'ja' ? /横から/ : /from the side/i, text);
      // Held by its guard pin, the latch bolt is not "pushed in and yet
      // still": the sentence names the cause only (斜面を押されても).
      assert.doesNotMatch(text, lang === 'ja' ? /押し込んでも|押し込まれても/ : /even (?:if|when|though) (?:it is |it was )?pushed in/i, text);
      // What is pushed in is the latch bolt, never the door.
      assert.doesNotMatch(text, lang === 'ja' ? /扉[がはも]、?(?:斜面に沿って)?押し込まれ/ : /door (?:is|was|has been) pushed in\b/i, text);
      // English: not the same word as subject and verb (a push … pushes).
      if (lang === 'en') assert.doesNotMatch(text, /\bpush on the bevel (?:then )?pushes\b/i, text);
      // Never a way to open a door.
      assert.doesNotMatch(text, lang === 'ja' ? /横から押して開け|斜面に沿って押し込んで開け|押し込んで開け|斜面を押して開け|斜面を押せば開/
        : /push(?:ing)? (?:it |the latch bolt )?in along (?:the|its) bevel to open|open (?:it|the door|a door) by pushing|push from the side/i, text);
    }
    // The direction is told on card 5 without 横, and in short (card 10
    // of the Learn tab tells it in full: at right angles to the way the
    // latch bolt moves).
    assert.doesNotMatch(plain(T.push.lead[k]), lang === 'ja' ? /直角|横/ : /right angles|sideways|from the side/i);
    const lead = plain(T.push.lead[k]);
    assert.equal(lead.includes(lang === 'ja' ? 'この斜面が外側から内側へ押されると、ラッチボルトは斜面に沿って扉の中へ押し込まれます。'
      : 'When this bevel is pushed from the outside toward the inside, the latch bolt is pushed in along its bevel, into the door.'), true, lead);
  }
});

test('pushed at the bevel, the latch bolt is pushed in (押し込まれる); only the handle pulls it in (引き込まれる): cards 5 and 6, and questions 14, 16 and 17', () => {
  const win = load(SCRIPTS);
  const T = copy(win.LatchToiletTab.TEXT), Q = copy(win.LatchQuizTab.QUESTIONS);
  for (const [lang, k] of [['ja', 0], ['en', 1]]) {
    const pulled = lang === 'ja' ? /引き込|引っ込|押し戻/ : /pulled in|pushed back|back in\b|moves? back/i;
    const pushedIn = lang === 'ja' ? /押し込まれ/ : /push(?:ed|es) (?:in\b|the latch bolt in\b|in only the latch bolt)/i;
    // Card 5: the result, the frame between and the lines under them.
    for (const text of [T.push.result[k], T.push.during[k], plain(T.push.note[1][k])]) {
      assert.match(text, pushedIn, text);
      assert.doesNotMatch(text, pulled, text);
    }
    // Card 6: the case of the plate.
    assert.match(T.ways.compare.push.explain[k], pushedIn);
    assert.doesNotMatch(strings(T.ways.compare.push, k, []).join(' ') + plain(T.ways.note[k]) + plain(T.ways.lead[k]), pulled);
    // What the figures leave simple: the latch bolt stays where it was pushed in to.
    assert.equal(strings(T.simplified, k, []).some(s => s.includes(lang === 'ja' ? '斜面に沿って押し込まれたラッチボルトは、扉が開いたあとも押し込まれた位置のまま描いた' : 'A latch bolt pushed in along its bevel is drawn where it was pushed in to, even after the door has opened')), true);
    // The questions on a push at the bevel (14, 16, 17).
    for (const n of [14, 16, 17]) {
      const q = Q[n - 1];
      const all = strings([q.q, q.choices, q.why, q.hints], k, []).join(' ');
      // (In question 16 a wrong choice is about the handle.)
      assert.doesNotMatch(n === 16 ? strings([q.q, q.why, q.hints], k, []).join(' ') : all, pulled, n + ' ' + all);
    }
    assert.match(Q[13].why[k], pushedIn);
    assert.match(Q[15].why[k], pushedIn);
    // Question 15: the two choices with a push name its cause only, and the
    // explanation says the latch bolt does not move though its bevel is pushed.
    const q15 = Q[14];
    assert.deepEqual(q15.choices.map(c => plain(c[k])).filter(c => (lang === 'ja' ? /斜面を押されたとき$/ : /and the bevel is pushed$/).test(c)).length, 2);
    assert.equal(q15.why[k].includes(lang === 'ja' ? '斜面を押されてもラッチボルトは動きません。' : 'a push on the bevel does not move the latch bolt.'), true, q15.why[k]);
    // The handle keeps its own word.
    assert.match(q15.why[k], lang === 'ja' ? /ハンドルを操作すれば、いつでも引き込まれます。$/ : /The handle still pulls it in at any time\.$/);
  }
});

test('read aloud while it moves: with the plate the latch bolt is pushed in, after the emergency release the handle pulls it in', () => {
  for (const lang of ['ja', 'en']) {
    const pushed = lang === 'ja' ? /ラッチボルトが押し込まれ/ : /the latch bolt (?:is|was) pushed in/i;
    const pulled = lang === 'ja' ? /ラッチボルトが引き込まれ/ : /the latch bolt (?:is|was) pulled in/i;
    for (const [start, go, id, own, other] of [['toilet-push-start', 'toilet-push-go', 'toilet-push-fig', pushed, pulled],
      ['toilet-ways-start', 'toilet-ways-push', 'toilet-ways-fig', pushed, pulled], ['toilet-ways-start', 'toilet-ways-release', 'toilet-ways-fig', pulled, pushed]]) {
      const page = boot({ lang, hash: '#' + start, reduce: false });
      page.click(go);
      let seen = 0;
      for (let t = 0; t < 4000 && (page.pending.frames || page.pending.timers); t += 16) {
        page.tick(16);
        const words = page.need(id).querySelector('desc').textContent;
        if (own.test(words)) seen += 1;
        assert.equal(other.test(words), false, lang + ' ' + go + ' at ' + t + ': ' + words);
        assert.doesNotMatch(words, lang === 'ja' ? /横から/ : /from the side/i);
      }
      page.settle();
      const end = page.need(id).querySelector('desc').textContent;
      assert.ok(seen > 10, lang + ' ' + go + ' ' + seen);
      assert.equal(own.test(end) && !other.test(end), true, lang + ' ' + go + ': ' + end);
      assert.deepEqual(copy(page.errors), [], lang + ' ' + go);
    }
    // While the plate pushes, the figure says what it pushes: the bevel.
    const between = boot({ lang, hash: '#push-inswing-retracted', reduce: true });
    const desc = between.need('toilet-push-fig').querySelector('desc').textContent;
    assert.equal(desc.includes(lang === 'ja' ? '隙間に入った板が、ラッチボルトの斜面を押しています。' : 'A thin plate in the gap pushes the bevel of the latch bolt.'), true, desc);
  }
});

test('the hints of the questions point at words that are on the lesson cards: the row of the table of card 13, the tag of the figures of card 14', () => {
  const Q = copy(load(SCRIPTS).LatchQuizTab.QUESTIONS);
  for (const [lang, k] of [['ja', 0], ['en', 1]]) {
    const page = boot({ lang, hash: '#theory-13' });
    const row = lang === 'ja' ? '斜面を押されると' : 'When the bevel is pushed';
    assert.equal(Q[16].hints[0][k].includes(lang === 'ja' ? '「' + row + '」' : '“' + row + '”'), true, Q[16].hints[0][k]);
    const heads = page.need('card-theory-13').querySelectorAll('th').map(th => th.textContent);
    assert.equal(heads.includes(row), true, heads.join(' / '));
    const tag = lang === 'ja' ? '押し込まれる' : 'Pushed in';
    assert.equal(Q[15].hints[0][k].includes(lang === 'ja' ? '「' + tag + '」' : '“' + tag + '”'), true, Q[15].hints[0][k]);
    page.hash('#theory-14');
    const tags = ['learn-14-fit', 'learn-14-large', 'learn-14-offset'].map(id => page.need(id).querySelectorAll('[data-tag="true"]').map(g => g.textContent).join('|'));
    assert.deepEqual(tags.map(t => t.split('|').includes(tag)), [false, true, true], tags.join(' / '));
    assert.deepEqual(copy(page.errors), []);
  }
});
