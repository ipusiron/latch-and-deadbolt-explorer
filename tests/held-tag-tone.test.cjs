'use strict';
// The one result that the guard pin is for: the bevel is pushed and the
// latch bolt does not move. Its tag (動かない / Does not move) is written
// in blue in two figures only: the first of the four of card 12 of 座学
// (held in by the strike × push in along the bevel) and the first of the
// three of card 14 (the opening that fits). No other tag of any figure
// takes the tone, and the words still say the result (no name of a color
// on screen).
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot, copy, read } = require('./harness.cjs');
const C = require('../core.js');

const HELD = ['learn-12-pressed-side', 'learn-14-fit'];
const TAB_SOURCES = ['door.js', 'latch.js', 'deadbolt.js', 'hook.js', 'toilet.js', 'learn.js', 'quiz.js'];

// Every call of LatchSection.draw is noted (and drawn as ever).
function noting(calls) {
  return win => {
    const draw = win.LatchSection.draw;
    win.LatchSection = Object.assign({}, win.LatchSection, {
      draw: (svg, opts) => {
        calls.push({ id: svg.getAttribute('id'), rows: JSON.parse(JSON.stringify(opts.rows || [])) });
        return draw(svg, opts);
      }
    });
  };
}
const tagsOf = call => call.rows.reduce((all, r) => all.concat((r.marks && r.marks.tags) || []), []);

for (const lang of ['ja', 'en']) {
  test('the tag of a latch bolt that holds against a push at the bevel asks for the tone safe, in two figures only (' + lang + ')', () => {
    const calls = [];
    const page = boot({ lang, inject: noting(calls) });
    for (const id of C.TAB_IDS) page.click('tab-' + id);
    assert.deepEqual(copy(page.errors), []);
    // The figures of the lessons were drawn.
    for (const id of HELD.concat(['learn-12-pressed-handle', 'learn-12-free-side', 'learn-12-free-handle', 'learn-14-large', 'learn-14-offset'])) {
      assert.ok(calls.some(c => c.id === id), id);
    }
    const toned = [];
    for (const call of calls) for (const tag of tagsOf(call)) if (tag.tone !== undefined) toned.push([call.id, tag.tone, tag.text, tag.at]);
    const still = lang === 'ja' ? '動かない' : 'Does not move';
    assert.deepEqual([...new Set(toned.map(t => t.join('|')))].sort(), HELD.map(id => [id, 'safe', still, 'latch'].join('|')).sort());
    // The other tags of cards 12 and 14 are plain: no tone at all.
    for (const call of calls.filter(c => /^learn-1[24]-/.test(c.id) && !HELD.includes(c.id))) {
      for (const tag of tagsOf(call)) assert.equal('tone' in tag, false, call.id);
    }
    // The two are the cases where the rule says the latch bolt does not move.
    assert.equal(C.deadlatch('pressed', 'side').latchMoves, false);
    assert.equal(C.strikeTest('fit').latchMoves, false);
    for (const [pin, force] of [['pressed', 'handle'], ['free', 'side'], ['free', 'handle']]) assert.equal(C.deadlatch(pin, force).latchMoves, true, pin + ' ' + force);
    for (const strike of C.STRIKES.filter(s => s !== 'fit')) assert.equal(C.strikeTest(strike).latchMoves, true, strike);
  });

  test('on the page, the tags marked data-tone="safe" are those two, and only their words are in the blue of LatchDiagrams.SAFE (' + lang + ')', () => {
    const page = boot({ lang });
    for (const id of C.TAB_IDS) page.click('tab-' + id);
    const D = page.window.LatchDiagrams;
    assert.equal(D.SAFE, '#1d5bc4');
    const app = page.document.getElementById('app');
    const marked = app.querySelectorAll('[data-tone="safe"]');
    const holder = node => { for (let n = node; n && n.nodeType === 1; n = n.parentNode) if (n.localName === 'svg') return n.getAttribute('id'); return null; };
    assert.deepEqual(marked.map(holder).sort(), HELD.slice().sort());
    for (const tag of marked) {
      assert.equal(tag.getAttribute('data-part'), 'tag');
      const words = tag.querySelectorAll('text');
      assert.ok(words.length >= 1);
      assert.equal(words.map(t => t.textContent).join(''), lang === 'ja' ? '動かない' : 'Does not move');
      for (const t of words) assert.equal(t.getAttribute('fill'), D.SAFE);
    }
    // No other words of the figures of the lessons and the quiz are blue.
    const blue = [];
    for (const panel of ['panel-learn', 'panel-quiz']) {
      for (const t of page.need(panel).querySelectorAll('svg text')) {
        if (String(t.getAttribute('fill') || '').toLowerCase() === D.SAFE) blue.push(holder(t));
      }
    }
    assert.deepEqual([...new Set(blue)].sort(), HELD.slice().sort());
    // The color is not named: the words of the tag say the result.
    const words = page.need('card-theory-12').textContent + page.need('card-theory-14').textContent;
    assert.doesNotMatch(words, lang === 'ja' ? /青/ : /\bblue\b/i);
    assert.deepEqual(copy(page.errors), []);
  });
}

test('only the lessons ask for the tone, in one place of their code', () => {
  for (const name of TAB_SOURCES) {
    const found = read(name).match(/tone:\s*'safe'/g) || [];
    assert.equal(found.length, name === 'learn.js' ? 1 : 0, name);
  }
  // That place gives the tone only to a tag whose latch bolt is held.
  assert.match(read('learn.js'), /const latchTag = \(text, held\) => \(held \? \{ text: text, at: 'latch', tone: 'safe' \} : \{ text: text, at: 'latch' \}\);/);
});
