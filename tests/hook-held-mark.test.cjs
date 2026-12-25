'use strict';
// 「鎌デッドボルト」 card 4: a sideways force moves neither door, and the bolt
// stays in the strike. The circle there says ここで止まったまま, the words of
// the deadbolt of 「デッドボルト」 card 4 (a bolt that has not moved and keeps
// holding). ここで止まる is left to a hook that moved and came to a stop
// (cards 2, 5 and 6). The legend of the tab names both. While card 5 moves,
// the circle sits where it ends: on the tip of the hook behind the strike.
// Nodes of the page are never given to assert: only words, numbers and
// true or false.
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot, load, svgIn, copy } = require('./harness.cjs');
const C = require('../core.js');

const HELD = ['ここで止まったまま', 'Still held here'], STOP = ['ここで止まる', 'Stops here'];
const LEGEND = {
  held: ['丸と「ここで止まったまま」：受座に入ったまま戸を止め続けているボルト', 'Circle and “Still held here”: the bolt that stays in the strike and keeps holding the doors'],
  stop: ['丸と「ここで止まる」：鎌が止まった所', 'Circle and “Stops here”: where the hook stopped']
};
const BOLTS = ['straight', 'hook'];
const win = load(['core.js', 'draw.js', 'ui.js', 'section.js', 'deadbolt.js', 'hook.js']);
const H = win.LatchHookTab, D = win.LatchDiagrams, P = H.PLAN.meeting;
let count = 0;
const fresh = () => svgIn(win, 'test-held-' + (++count));
const mark = svg => svg.querySelector('[data-pose="stop"]');
const shown = svg => mark(svg).getAttribute('display') !== 'none';
// The words of the circle (one text, without a second line), and how many
// names it carries.
const words = svg => mark(svg).querySelectorAll('text').map(t => t.textContent);
const parts = svg => mark(svg).querySelectorAll('[data-name]').map(g => g.getAttribute('data-part'));
const ring = svg => { const c = mark(svg).querySelector('[data-mark="attention"]'); return [Number(c.getAttribute('cx')), Number(c.getAttribute('cy'))]; };
// The room a text takes in the units of the figure, before the figure is
// turned over left to right (the turn swaps the anchor: end was start).
function span(text) {
  const x = Number(text.getAttribute('x')), w = D.measure(text.textContent, Number(text.getAttribute('font-size'))), anchor = text.getAttribute('text-anchor');
  return anchor === 'end' ? [x, x + w] : anchor === 'start' ? [x - w, x] : [x - w / 2, x + w / 2];
}

test('F3, the doors pushed sideways: the circle on the bolt says ここで止まったまま on both bolts, in one line; before the push ends there is no circle', () => {
  for (const i of [0, 1]) {
    for (const bolt of BOLTS) {
      const svg = fresh();
      H.drawPlan(svg, { lang: i ? 'en' : 'ja', view: 'meeting', bolt, slide: 1 });
      const where = (i ? 'en ' : 'ja ') + bolt;
      assert.equal(svg.getAttribute('data-stop'), 'held', where);
      assert.equal(shown(svg), true, where);
      assert.deepEqual(copy(words(svg)), [HELD[i]], where);
      assert.deepEqual(copy(parts(svg)), ['held-label'], where);
      assert.equal(mark(svg).querySelectorAll('tspan').length, 0, where);
      // The circle is where the bolt meets the edge of the strike opening.
      assert.deepEqual(ring(svg), [P.bolt.x + P.bolt.w + P.slot - 1.5, P.outer.y + P.thick - P.plate.t / 2], where);
      // One line in the top row, in the size of the other words, clear of
      // the name of the outside in the same row and within the figure.
      const text = mark(svg).querySelector('text'), box = span(text);
      assert.equal(Number(text.getAttribute('font-size')), P.size, where);
      assert.equal(Number(text.getAttribute('y')), P.rows.top, where);
      const outside = span(svg.querySelector('[data-part="outside-label"]'));
      assert.equal(Number(svg.querySelector('[data-part="outside-label"]').getAttribute('y')), P.rows.top, where);
      assert.ok(box[0] >= 10 && box[1] <= outside[0] - 12, where + ': ' + box + ' / ' + outside);
    }
  }
  for (const slide of [0, 0.5, 0.99]) {
    const svg = fresh();
    H.drawPlan(svg, { view: 'meeting', bolt: 'hook', slide });
    assert.equal(svg.getAttribute('data-stop'), 'none', String(slide));
    assert.equal(shown(svg), false, String(slide));
  }
});

test('a hook that moved and came to a stop keeps ここで止まる: pulled front and back (F3) and pulled along the bolt (F2)', () => {
  for (const i of [0, 1]) {
    const lang = i ? 'en' : 'ja';
    const apart = fresh();
    H.drawPlan(apart, { lang, view: 'meeting', bolt: 'hook', apart: C.HOOK.pull });
    assert.equal(apart.getAttribute('data-stop'), 'stop');
    assert.equal(shown(apart), true);
    assert.deepEqual(copy(words(apart)), [STOP[i]]);
    assert.deepEqual(copy(parts(apart)), ['stop-label']);
    // On the tip of the hook, behind the strike.
    assert.deepEqual(ring(apart), [P.bolt.x + P.bolt.w / 2 + P.tipSide, P.outer.y + P.thick - P.plate.t - P.clear / 2]);
    const straight = fresh();
    H.drawPlan(straight, { lang, view: 'meeting', bolt: 'straight', apart: C.HOOK.pull });
    assert.equal(straight.getAttribute('data-stop'), 'none');
    assert.equal(shown(straight), false);
    for (const door of ['sliding', 'swing']) {
      const side = fresh();
      H.drawSide(side, { lang, bolt: 'hook', door, thrown: 1, gap: door === 'swing' ? C.pry(3) : C.HOOK.pull });
      assert.deepEqual(copy(side.querySelectorAll('[data-part="stop-mark"] text').map(t => t.textContent)), [STOP[i]], door);
      assert.equal(side.textContent.includes(HELD[i]), false, door);
    }
  }
});

test('the words are those of the deadbolt of 「デッドボルト」 card 4, and the legend of the tab names both circles', () => {
  const plain = pair => copy(pair).map(s => s.replace(/\|/g, ''));
  assert.deepEqual(plain(H.TEXT.fig.held), HELD);
  assert.deepEqual(copy(H.TEXT.fig.held), copy(win.LatchSection.WORDS.held));
  assert.deepEqual(copy(H.TEXT.fig.stop), STOP);
  const legend = copy(H.TEXT.folds.legend);
  for (const name of ['held', 'stop']) assert.equal(legend.filter(item => item.swatch === 'stop' && item.text[0] === LEGEND[name][0] && item.text[1] === LEGEND[name][1]).length, 1, name);
  assert.equal(legend.filter(item => item.swatch === 'stop').length, 2);
  // The same words in the legend of 「デッドボルト」.
  const other = copy(win.LatchDeadboltTab.TEXT.legend).filter(item => item.swatch === 'stop');
  assert.equal(other.length, 1);
  assert.ok(other[0].text[0].includes('「' + HELD[0] + '」') && other[0].text[1].includes('“' + HELD[1] + '”'));
});

test('the page: card 4 shows the circle and ここで止まったまま once the push has ended, in both columns and both languages; card 5 keeps ここで止まる, on the tip of the hook from the moment it stops', () => {
  for (const i of [0, 1]) {
    const page = boot({ lang: i ? 'en' : 'ja', hash: '#hook' });
    const figure = (card, bolt) => page.need('hook-' + card + '-' + bolt);
    for (const bolt of BOLTS) assert.equal(shown(figure('slide', bolt)), false, bolt);
    page.click('hook-slide-go');
    page.tick(16 * 40);
    for (const bolt of BOLTS) assert.equal(shown(figure('slide', bolt)), false, bolt + ': not while the arrows grow');
    page.settle();
    for (const bolt of BOLTS) {
      assert.equal(shown(figure('slide', bolt)), true, bolt);
      assert.deepEqual(copy(words(figure('slide', bolt))), [HELD[i]], bolt);
    }
    // 最初に戻す takes the circle away again.
    page.click('hook-slide-go');
    for (const bolt of BOLTS) assert.equal(shown(figure('slide', bolt)), false, bolt);
    // Card 5: in the wait (the hook has met the back of the strike) the
    // circle is already where it is at the end.
    const tip = [P.bolt.x + P.bolt.w / 2 + P.tipSide, P.outer.y + P.thick - P.plate.t - P.clear / 2];
    page.click('hook-apart-go');
    page.tick(16 * 18);
    assert.equal(shown(figure('apart', 'hook')), true);
    assert.deepEqual(ring(figure('apart', 'hook')), tip);
    assert.deepEqual(copy(words(figure('apart', 'hook'))), [STOP[i]]);
    assert.equal(shown(figure('apart', 'straight')), false);
    page.settle();
    assert.deepEqual(ring(figure('apart', 'hook')), tip);
    assert.deepEqual(copy(words(figure('apart', 'hook'))), [STOP[i]]);
    assert.equal(shown(figure('apart', 'straight')), false);
    // The legend of the tab.
    const legend = page.need('hook-legend').textContent;
    assert.ok(legend.includes(LEGEND.held[i]) && legend.includes(LEGEND.stop[i]));
    assert.deepEqual(copy(page.errors), []);
  }
  // The scenes: the end of card 4, and its start.
  const scene = boot({ lang: 'ja', hash: '#hook-meeting-slide', reduce: true });
  for (const bolt of BOLTS) assert.deepEqual(copy(words(scene.need('hook-slide-' + bolt))), [HELD[0]], bolt);
  scene.hash('#hook-slide-start');
  for (const bolt of BOLTS) assert.equal(shown(scene.need('hook-slide-' + bolt)), false, bolt);
  assert.deepEqual(copy(scene.errors), []);
});
