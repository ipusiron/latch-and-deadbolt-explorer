'use strict';
// The round number of each card of the five tabs that move is a link to
// that card in its first state (a scene), so that its address can be
// passed on: 44px to press, underlined, read aloud as カードNのリンク, and,
// pressed, it opens the card as the page first shows it and names it in
// the address without a new entry in the history.
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot, copy, read } = require('./harness.cjs');
const C = require('../core.js');

const TABS = ['door', 'latch', 'deadbolt', 'hook', 'toilet'];
// The markup of a card as a state: the attributes of each tag in one order,
// without the marks of a scene (the figure it points to) and of reading
// aloud, which say how the card was reached, not its state.
function state(markup) {
  return String(markup)
    .replace(/ ?is-scene-target/g, '').replace(/ aria-live="(?:polite|off)"/g, '').replace(/ class=""/g, '')
    .replace(/<([a-zA-Z][\w-]*)((?:\s+[^\s=>]+="[^"]*")*)\s*(\/?)>/g, (all, tag, attrs, slash) =>
      '<' + tag + (attrs.match(/[^\s=>]+="[^"]*"/g) || []).sort().map(a => ' ' + a).join('') + slash + '>');
}

test('the round number of each card of the five tabs is a link to its first state, read aloud as カードNのリンク', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang });
    for (const tab of TABS) {
      const cards = page.need('panel-' + tab).querySelectorAll('article.card');
      assert.equal(cards.length, 6, tab);
      cards.forEach((card, i) => {
        const head = page.need(card.id + '-head');
        const link = head.querySelector('a.num-link');
        assert.ok(link, card.id);
        // The first thing of the heading, round the number it had.
        assert.equal(head.firstElementChild, link, card.id);
        assert.equal(link.querySelector('.num').textContent, String(i + 1));
        assert.equal(link.querySelector('.num').getAttribute('aria-hidden'), 'true');
        const name = C.cardStart(card.id);
        assert.equal(C.sceneTab(name), tab, card.id);
        assert.equal(link.getAttribute('href'), '#' + name);
        assert.equal(link.getAttribute('data-card-scene'), name);
        assert.equal(link.getAttribute('aria-label'), lang === 'ja' ? 'カード' + (i + 1) + 'のリンク' : 'Link to card ' + (i + 1));
        assert.equal(link.getAttribute('target'), null);
      });
    }
    // The lessons and the questions keep a plain number (座学 has #theory-NN).
    assert.equal(page.need('panel-learn').querySelectorAll('.num-link').length, 0);
    assert.equal(page.need('panel-quiz').querySelectorAll('.num-link').length, 0);
    assert.equal(page.document.querySelectorAll('.num-link').length, 30);
    assert.deepEqual(copy(page.errors), []);
  }
});

test('pressed, the number opens its card as the page first shows it, under the tabs, named in the address without a new entry', () => {
  // One page per tab for the first states, one in which each card in turn
  // is moved away from its first state and set back by its number, and one
  // opened by the address of the first card, then by the address of each
  // next card (the cards of a tab are checked in order, so a card that
  // takes the choice of the card before it, as 「ドアまわり」3 to 5, sees
  // that card set back first). Every scene also opens by the address on a
  // new page in the tests of its tab.
  const cards = Object.entries(C.CARD_START);
  let checked = 0;
  for (const tab of [...new Set(cards.map(([, name]) => C.sceneTab(name)))]) {
    const fresh = boot({ lang: 'ja', hash: '#' + tab });
    fresh.settle();
    const page = boot({ lang: 'ja', hash: '#' + tab });
    let again = null;
    for (const [card, name] of cards.filter(([, n]) => C.sceneTab(n) === tab)) {
      const first = state(fresh.need(card).innerHTML);
      // Move the card away from its first state: press its buttons and let
      // them end (the names, the radio buttons and the main buttons).
      for (const button of page.need(card).querySelectorAll('button')) {
        page.document._fire(button, 'click', { button: 0 });
        page.settle();
      }
      const entries = page.window.history.length;
      page.document._fire(page.need(card + '-head').querySelector('a.num-link'), 'click', { button: 0 });
      page.settle();
      assert.equal(page.location.hash, '#' + name, card);
      assert.equal(page.window.history.length, entries, card + ': no new entry');
      assert.equal(page.attr('tab-' + tab, 'aria-selected'), 'true');
      assert.equal(page.scrolled.at(-1).id, card, card);
      assert.equal(page.active.id, card + '-head', card);
      assert.equal(state(page.need(card).innerHTML), first, card + ' is in its first state');
      // The address opens the same state (on a new page for the first card).
      if (again) again.hash('#' + name);
      else again = boot({ lang: 'ja', hash: '#' + name });
      again.settle();
      assert.equal(again.active.id, card + '-head', card + ' by its address');
      assert.equal(state(again.need(card).innerHTML), first, card + ' by its address');
      checked += 1;
    }
    assert.deepEqual(copy(page.errors.concat(fresh.errors, again.errors)), [], tab);
  }
  assert.equal(checked, 30);
});

test('the number keeps its look: the circle as before, the number underlined, the link 44px square (negative margins keep the heading)', () => {
  const css = read('css/base.css');
  assert.match(css, /\.num-link\{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;margin:calc\(\(1\.75rem - 44px\) \/ 2\);border-radius:50%;text-decoration:none\}/);
  assert.match(css, /\.num-link \.num\{text-decoration:underline;/);
  assert.match(css, /\.num\{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;width:1\.75rem;height:1\.75rem;border:2px solid var\(--accent\);border-radius:50%/);
  // Printed without the underline.
  assert.match(css, /@media print\{[\s\S]*\.num-link \.num\{text-decoration:none\}/);
});

test('the help and the READMEs say that the number gives the address of the card; the READMEs list the 116 scenes', () => {
  const ja = boot({ lang: 'ja' }), en = boot({ lang: 'en' });
  assert.ok(ja.need('help').textContent.includes('タブのカードの番号の丸を押すと、そのカードが最初の状態に戻り、アドレスの#がそのカードの名前になります。'));
  assert.ok(en.need('help').textContent.includes('Press the round number of a card in a tab to set that card back to its first state; the address after # becomes the name of that card.'));
  for (const name of ['README.md', 'README.en.md']) {
    const text = read(name);
    for (const scene of C.SCENE_NAMES.filter(n => !/^theory-/.test(n))) assert.ok(text.includes('`' + scene + '`'), name + ' ' + scene);
  }
  assert.match(read('README.md'), /ドアまわり（16）[\s\S]*ラッチボルト（19）[\s\S]*デッドボルト（21）[\s\S]*鎌デッドボルト（15）[\s\S]*トイレのドア（17）[\s\S]*座学（28）/);
  assert.match(read('README.en.md'), /Door and frame \(16\)[\s\S]*Latch bolt \(19\)[\s\S]*Deadbolt \(21\)[\s\S]*Hook bolt \(15\)[\s\S]*Toilet door \(17\)[\s\S]*Learn \(28\)/);
});

test('the scenes ending in -legend-fold open the fold 図の見方（線と模様） of their tab, under the tabs with its heading focused; printing opens the folds and closes them after', () => {
  for (const lang of ['ja', 'en']) {
    for (const tab of ['door', 'latch', 'deadbolt', 'hook', 'toilet']) {
      for (const how of ['load', 'hashchange']) {
        const page = how === 'load' ? boot({ lang, hash: '#' + tab + '-legend-fold', reduce: true }) : boot({ lang, hash: '#learn', reduce: true });
        if (how === 'hashchange') page.hash('#' + tab + '-legend-fold');
        assert.equal(page.need('panel-' + tab).hidden, false, tab);
        assert.equal(page.need(tab + '-legend').open, true, lang + ' ' + tab + ' ' + how);
        assert.equal(page.document.activeElement === page.need(tab + '-legend-summary'), true, lang + ' ' + tab + ' ' + how);
        assert.deepEqual(page.errors, []);
      }
    }
  }
  // Print: every legend fold that was shut is open while the page prints,
  // and shut again after; one the reader had opened stays open.
  const page = boot({ lang: 'ja', hash: '#latch', reduce: true });
  page.toggle('deadbolt-legend', true);
  const ids = ['door-legend', 'latch-legend', 'deadbolt-legend', 'hook-legend', 'toilet-legend'];
  assert.deepEqual(ids.map(id => page.need(id).open), [false, false, true, false, false]);
  page.winEvent('beforeprint');
  assert.deepEqual(ids.map(id => page.need(id).open), [true, true, true, true, true]);
  page.winEvent('afterprint');
  assert.deepEqual(ids.map(id => page.need(id).open), [false, false, true, false, false]);
  assert.deepEqual(page.errors, []);
});
