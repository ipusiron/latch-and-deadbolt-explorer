'use strict';
// Where the reader comes back to. A card opened from the list of key
// points or from the menu of chapters of 座学 is a step in the history, as
// a link in the text is, and shows its own way back; going back gives the
// focus to the link or the menu again. A link outside a card (in the guide
// of a tab, in a fold at its end, or in the help) gets the focus back too
// (the help: its button). Choosing in a menu moves nothing by itself: the
// chapters go with 移動 (or Enter), and a question chosen by its number
// keeps the focus on the menu and is read once.
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot, copy } = require('./harness.cjs');

test('a card opened from the list of key points: a step in the history, 「← 要点の一覧に戻る」, and back to the link', () => {
  for (const [lang, label] of [['ja', '← 要点の一覧に戻る'], ['en', '← Back to the key points']]) {
    const page = boot({ lang, hash: '#learn' });
    page.toggle('learn-points', true);
    const steps = page.window.history.length;
    page.click('learn-points-15');
    assert.equal(page.window.history.length, steps + 1);
    assert.equal(page.location.hash, '#theory-15');
    assert.equal(page.active.id, 'card-theory-15-head');
    const back = page.need('card-theory-15-back');
    assert.equal(back.hidden, false);
    assert.equal(back.textContent, label);
    assert.equal(back.getAttribute('href'), '#learn');
    // The browser's back button: the link takes the focus again, in the
    // list that is still open.
    page.back();
    assert.equal(page.attr('tab-learn', 'aria-selected'), 'true');
    assert.equal(page.active.id, 'learn-points-15');
    assert.equal(page.need('learn-points').open, true);
    // Forward, then the way back on the card does the same.
    page.forward();
    assert.equal(page.location.hash, '#theory-15');
    assert.equal(page.need('card-theory-15-back').textContent, label);
    page.click('card-theory-15-back');
    assert.equal(page.active.id, 'learn-points-15');
    assert.equal(page.need('card-theory-15-back').hidden, true);
    assert.deepEqual(copy(page.errors), []);
  }
});

test('the menu of chapters: choosing moves nothing; 移動 or Enter goes to the chapter with a step in the history and 「← 目次に戻る」', () => {
  for (const [lang, label] of [['ja', '← 目次に戻る'], ['en', '← Back to the chapter menu']]) {
    const page = boot({ lang, hash: '#learn' });
    const menu = page.need('learn-menu');
    menu.focus();
    const steps = page.window.history.length, scrolled = page.scrolled.length;
    // On a closed menu the arrow keys change the choice: each change fires
    // change, and nothing moves.
    for (const value of ['1', '2', '6', '3']) page.input('learn-menu', value);
    assert.equal(page.active.id, 'learn-menu');
    assert.equal(page.scrolled.length, scrolled);
    assert.equal(page.window.history.length, steps);
    assert.equal(page.location.hash, '#learn');
    // 移動: the heading of chapter 3 under the tabs, the address names its
    // first card, which shows the way back.
    page.click('learn-menu-go');
    assert.equal(page.active.id, 'learn-g3-head');
    assert.equal(page.scrolled.at(-1).id, 'learn-g3');
    assert.equal(page.location.hash, '#theory-07');
    assert.equal(page.window.history.length, steps + 1);
    assert.equal(page.need('card-theory-07-back').hidden, false);
    assert.equal(page.need('card-theory-07-back').textContent, label);
    // Back: the menu takes the focus again.
    page.back();
    assert.equal(page.active.id, 'learn-menu');
    // Enter on the menu goes there too.
    page.input('learn-menu', '6');
    page.key('learn-menu', 'Enter');
    assert.equal(page.active.id, 'learn-g6-head');
    assert.equal(page.location.hash, '#theory-16');
    page.click('card-theory-16-back');
    assert.equal(page.active.id, 'learn-menu');
    // With nothing chosen, 移動 leaves the focus on the menu.
    const fresh = boot({ lang, hash: '#learn' });
    fresh.click('learn-menu-go');
    assert.equal(fresh.active.id, 'learn-menu');
    assert.equal(fresh.location.hash, '#learn');
    assert.deepEqual(copy(page.errors.concat(fresh.errors)), []);
  }
});

test('the menu of the quiz: a number chosen shows that question, keeps the focus on the menu and says so once', () => {
  for (const [lang, said] of [['ja', '問5を表示しています。'], ['en', 'Showing question 5.']]) {
    const page = boot({ lang, hash: '#quiz' });
    page.need('quiz-index').focus();
    page.input('quiz-index', '4');
    assert.equal(page.active.id, 'quiz-index');
    assert.equal(page.visible('card-quiz-05'), true);
    assert.equal(page.visible('card-quiz-04'), false);
    const status = page.need('quiz-index-status');
    assert.equal(status.getAttribute('role'), 'status');
    assert.equal(status.textContent, said);
    // The next number, with the arrow key: still on the menu.
    page.input('quiz-index', '5');
    assert.equal(page.active.id, 'quiz-index');
    assert.equal(page.visible('card-quiz-06'), true);
    // The buttons move the focus to the question as before, and the line
    // read for the menu is emptied.
    page.click('quiz-prev');
    assert.equal(page.active.id, 'card-quiz-05-head');
    assert.equal(page.text('quiz-index-status'), '');
    assert.deepEqual(copy(page.errors), []);
  }
});

test('a link outside a card gives the focus back to itself when the reader comes back (the guide of a tab, a fold at the end of a tab)', () => {
  // The link in the guide of ドアまわり (it has an id).
  const page = boot({ lang: 'ja', hash: '#door' });
  page.click('door-bolt-link');
  assert.equal(page.location.hash, '#theory-01');
  assert.equal(page.need('card-theory-01-back').textContent, '← ドアまわりに戻る');
  page.click('card-theory-01-back');
  assert.equal(page.attr('tab-door', 'aria-selected'), 'true');
  assert.equal(page.active.id, 'door-bolt-link');
  // The browser's back button does the same.
  page.click('door-bolt-link');
  page.back();
  assert.equal(page.active.id, 'door-bolt-link');
  // A link in the fold 「この図で簡単にした所」 at the end of デッドボルト
  // and of トイレのドア (no id: found again by the fold and its place).
  for (const [tab, fold, lesson] of [['deadbolt', 'deadbolt-simplified', '11'], ['toilet', 'toilet-simplified', '15']]) {
    const p = boot({ lang: 'ja', hash: '#' + tab });
    p.toggle(fold, true);
    const link = p.need(fold).querySelector('a[data-lesson="' + lesson + '"]');
    assert.equal(link !== null, true, fold);
    p.document._fire(link, 'click', { button: 0 });
    assert.equal(p.location.hash, '#theory-' + lesson);
    p.back();
    assert.equal(p.attr('tab-' + tab, 'aria-selected'), 'true');
    assert.equal(p.active === p.need(fold).querySelector('a[data-lesson="' + lesson + '"]'), true, fold);
    // After a change of language (the page is built again), the same link.
    p.forward();
    p.click('language');
    p.back();
    assert.equal(p.active === p.need(fold).querySelector('a[data-lesson="' + lesson + '"]'), true, fold + ' after the language');
    assert.deepEqual(copy(p.errors), []);
  }
  assert.deepEqual(copy(page.errors), []);
});

test('a link in the help: coming back gives the focus to the button that opens the help', () => {
  const page = boot({ lang: 'ja', hash: '#door' });
  page.click('help-open');
  page.document._fire(page.need('help').querySelector('a[data-lesson="20"]'), 'click', { button: 0 });
  assert.equal(page.location.hash, '#theory-20');
  assert.equal(page.need('help').open, false);
  page.back();
  assert.equal(page.attr('tab-door', 'aria-selected'), 'true');
  assert.equal(page.active.id, 'help-open');
  page.forward();
  page.click('card-theory-20-back');
  assert.equal(page.active.id, 'help-open');
  assert.deepEqual(copy(page.errors), []);
});
