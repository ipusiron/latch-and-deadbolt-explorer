'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot, copy } = require('./harness.cjs');

// The four cards whose result can surprise ask before the press: the
// second sentence of the lead is a question (the lead keeps one or two
// sentences), and the result box answers it only after the press. The
// toilet door cards 5 and 6 ask nothing.

const CARDS = [
  ['#latch', 'card-latch-reversed', 'latch-reversed-result',
    '上は正しい向き、下はラッチボルトを逆向きに付けた外開きの扉です。逆向きの扉は閉まるでしょうか。',
    'Both doors open outward: the top one has the latch bolt fitted the right way, and the bottom one has it fitted backward. Will the backward door close?'],
  ['#deadbolt', 'card-deadbolt-thrown', 'deadbolt-thrown-result',
    '扉が開いたままサムターンを回すと、デッドボルトは出たままになります。出たままのデッドボルトは、閉めるとどこに当たるでしょうか。',
    'If you turn the thumbturn while the door is open, the deadbolt stays out. Where will the deadbolt hit when you close the door?'],
  ['#hook', 'card-hook-pull', 'hook-pull-result',
    '1枚の引き戸では、錠は戸の先に付き、ボルトは戸が滑る向きに出ます。施錠（せじょう）したまま戸を開ける向きに引くと、どちらのボルトが戸を止めるでしょうか。',
    'On a single sliding door, the lock is at the leading edge of the door, and the bolt comes out in the direction the door slides. If you pull the locked door the way it opens, which bolt will stop it?'],
  ['#hook', 'card-hook-pry', 'hook-pry-result',
    '扉をこじって（むりやり力をかけて）戸枠から引き離そうとすると、扉と戸枠の隙間が広がります。引き離す量を少しずつ増やすと、どちらのボルトが受座から抜けるでしょうか。',
    'Prying a door (forcing it) to pull it away from its frame widens the gap between the door and the frame. As you increase the pull little by little, which bolt will come out of its strike?']
];
const leads = (page, card) => page.need(card).querySelectorAll('.lead').map(p => p.textContent);
const sentences = s => s.split(/(?<=[。？?])/).map(x => x.trim()).filter(Boolean);

test('four cards ask a question before the press, as the second of two sentences of the lead, in both languages', () => {
  for (const [hash, card, , ja, en] of CARDS) {
    for (const lang of ['ja', 'en']) {
      const page = boot({ lang, hash });
      const lead = leads(page, card);
      assert.deepEqual(lead, [lang === 'ja' ? ja : en], card);
      const parts = lang === 'ja' ? sentences(lead[0]) : lead[0].split(/(?<=[.?])\s+/);
      assert.equal(parts.length, 2, card + ' ' + lang);
      assert.match(parts[1], lang === 'ja' ? /でしょうか。$/ : /\?$/, card + ' ' + lang);
      assert.doesNotMatch(parts[0], lang === 'ja' ? /でしょうか/ : /\?/, card + ' ' + lang);
      assert.deepEqual(copy(page.errors), []);
    }
  }
});

test('the question of card 6 of the hook bolt asks which bolt, not how far: it does not give the answer of question 12', () => {
  const page = boot({ lang: 'ja', hash: '#hook' });
  const lead = leads(page, 'card-hook-pry')[0];
  assert.match(lead, /どちらのボルト/);
  assert.doesNotMatch(lead, /長さ|より広|どれだけ|どのくらい|いつ/);
  const q12 = page.window.LatchQuizTab.QUESTIONS[11];
  assert.doesNotMatch(lead, new RegExp(q12.choices[q12.correct][0].replace(/\|/g, '')));
});

test('before the press, the result box does not answer the question; the answer comes in the same box after it', () => {
  for (const [hash, card, result] of CARDS) {
    const page = boot({ lang: 'ja', hash, reduce: true });
    // What is read and seen: the live part (the sizer only keeps the room).
    const text = page.text(result + '-text') + page.text(result + '-tag');
    // No word of the answers: closing or not, the frame, which bolt stops or comes out.
    assert.doesNotMatch(text, /閉まりません|戸枠に当たって|引っかかって|抜けました|抜けて/, card + ': ' + text);
    // The press (with reduced motion, the end at once): the answer.
    if (card === 'card-hook-pry') page.input('hook-pry-k', '4');
    else page.click(result.replace(/-result$/, '-go'));
    page.tick(10000);
    const after = page.text(result + '-text');
    assert.match(after, { 'card-latch-reversed': /閉まりません/, 'card-deadbolt-thrown': /戸枠に当たって/, 'card-hook-pull': /引っかかって/, 'card-hook-pry': /まっすぐなデッドボルトだけが受座から抜けました/ }[card], card + ': ' + after);
    assert.deepEqual(copy(page.errors), []);
  }
});

test('the toilet door cards 5 and 6 ask nothing before the press', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#toilet' });
    for (const card of ['card-toilet-push', 'card-toilet-ways']) {
      for (const p of leads(page, card)) assert.doesNotMatch(p, lang === 'ja' ? /でしょうか|？/ : /\?/, card);
    }
  }
});

test('the sentence on products taken out of the lead of card 6 of the latch bolt stays, as a note under the result', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#latch' });
    const notes = page.need('card-latch-reversed').querySelectorAll('.note').map(p => p.textContent);
    assert.deepEqual(notes, [lang === 'ja' ? 'ラッチボルトを引き出して、向きを変えられる製品もあります。' : 'On some products you can pull the latch bolt out and turn it around.']);
  }
});
