'use strict';
// After a press on a card of a tab that moves, the result comes into sight:
// only when the result box is wholly out of sight, only after the movement
// (at three times the time with ゆっくり), the least scroll (block: nearest;
// at once with reduced motion), never moving the focus, never while or
// just after the reader scrolls, and never for a scene, the history or a
// change of language. On the cards whose names are pressed, the part drawn
// with thick lines is brought in, as far as the button pressed stays on
// the screen.
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot, copy, read } = require('./harness.cjs');

const H = 800;
const box = (top, bottom) => ({ top, bottom, left: 0, right: 390, width: 390, height: bottom - top, x: 0, y: top });
// Where things are on the screen: the tabs at the top, the result of one
// card at the given place; anything else in sight.
function place(card, result, extra) {
  return node => {
    if (node.classList && node.classList.contains('tabs')) return box(0, 52);
    if (extra) { const r = extra(node); if (r) return r; }
    if (node.classList && node.classList.contains('result') && node.closest('#' + card)) return box(result[0], result[1]);
    return null;
  };
}
// The results scrolled to (ids and options, copied out of the page).
const results = page => page.scrolled.filter(s => s.node.classList.contains('result')).map(s => ({ id: s.id, opts: copy(s.opts) }));

test('a card that moves: once the movement has ended, a result wholly below the screen is scrolled to, the least (nearest), smoothly', () => {
  for (const [hash, card, press, id] of [['#latch', 'card-latch-close', 'latch-close-go', 'latch-close-result'],
    ['#deadbolt', 'card-deadbolt-keys', 'deadbolt-keys-correct', 'deadbolt-keys-result'],
    ['#hook', 'card-hook-apart', 'hook-apart-go', 'hook-apart-result'],
    ['#toilet', 'card-toilet-push', 'toilet-push-go', 'toilet-push-result'],
    ['#door', 'card-door-swing', 'door-m2-in', 'door-m2-result']]) {
    const page = boot({ lang: 'ja', hash, reduce: false, height: H, rect: place(card, [900, 990]) });
    const focus = page.active.id;
    page.click(press);
    assert.deepEqual(results(page), [], hash + ' not while it moves');
    page.tick(200);
    assert.deepEqual(results(page), [], hash + ' not while it moves');
    page.settle();
    const done = results(page);
    assert.equal(done.length, 1, hash);
    assert.equal(done[0].id, id);
    assert.deepEqual(done[0].opts, { block: 'nearest', behavior: 'smooth' });
    // The focus does not move.
    assert.equal(page.active.id, focus, hash);
    assert.deepEqual(copy(page.errors), []);
  }
});

test('a result above the screen (under the tabs) is brought in too; a result partly in sight is left alone', () => {
  const above = boot({ lang: 'ja', hash: '#latch', reduce: false, height: H, rect: place('card-latch-close', [-120, 40]) });
  above.click('latch-close-go');
  above.settle();
  assert.equal(results(above).length, 1);
  for (const at of [[700, 820], [20, 80], [300, 400]]) {
    const page = boot({ lang: 'ja', hash: '#latch', reduce: false, height: H, rect: place('card-latch-close', at) });
    page.click('latch-close-go');
    page.settle();
    assert.deepEqual(results(page), [], String(at));
  }
});

test('a card that does not move: at once; with reduced motion: at once, without the smooth scroll', () => {
  const still = boot({ lang: 'ja', hash: '#toilet', reduce: false, height: H, rect: place('card-toilet-sides', [900, 990]) });
  still.click('toilet-sides-out');
  assert.equal(results(still).length, 1);
  assert.deepEqual(results(still)[0].opts, { block: 'nearest', behavior: 'smooth' });
  const reduced = boot({ lang: 'ja', hash: '#deadbolt', reduce: true, height: H, rect: place('card-deadbolt-keys', [900, 990]) });
  reduced.click('deadbolt-keys-wrong');
  assert.equal(results(reduced).length, 1);
  assert.deepEqual(results(reduced)[0].opts, { block: 'nearest', behavior: 'auto' });
});

test('with ゆっくり the result comes after the longer movement', () => {
  const quick = boot({ lang: 'ja', hash: '#latch', reduce: false, height: H, rect: place('card-latch-close', [900, 990]) });
  const slow = boot({ lang: 'ja', hash: '#latch', reduce: false, height: H, rect: place('card-latch-close', [900, 990]) });
  slow.click('slow');
  quick.click('latch-close-go'); slow.click('latch-close-go');
  let frames = 0;
  while (!results(quick).length && frames < 1000) { quick.tick(16); slow.tick(16); frames++; }
  assert.equal(results(quick).length, 1);
  assert.equal(results(slow).length, 0, 'the slow one still moves');
  slow.settle();
  assert.equal(results(slow).length, 1);
});

test('never while the reader scrolls, touches or drags, nor just after, nor once the reader has scrolled since the press', () => {
  const make = () => boot({ lang: 'ja', hash: '#latch', reduce: false, height: H, rect: place('card-latch-close', [900, 990]) });
  // Scrolling (wheel, a scroll of the page, touch moves) during the movement.
  for (const type of ['wheel', 'scroll', 'touchmove']) {
    const page = make();
    page.click('latch-close-go');
    page.tick(300);
    page.winEvent(type);
    page.settle();
    assert.deepEqual(results(page), [], type);
  }
  // A finger still on the screen when the movement ends.
  const held = make();
  held.click('latch-close-go');
  held.winEvent('touchstart', { touches: [{}] });
  held.settle();
  assert.deepEqual(results(held), [], 'touching');
  // A drag (more than a few pixels with the button held).
  const drag = make();
  drag.click('latch-close-go');
  drag.tick(100);
  drag.winEvent('pointerdown', { clientX: 10, clientY: 10 });
  drag.winEvent('pointermove', { clientX: 10, clientY: 60, buttons: 1 });
  drag.settle();
  assert.deepEqual(results(drag), [], 'drag');
  // A small slip of the pointer during a press is not a drag.
  const slip = make();
  slip.winEvent('pointerdown', { clientX: 10, clientY: 10 });
  slip.winEvent('pointermove', { clientX: 12, clientY: 13, buttons: 1 });
  slip.winEvent('pointerup', {});
  slip.tick(600);
  slip.click('latch-close-go');
  slip.settle();
  assert.equal(results(slip).length, 1, 'slip');
  // Space on a button presses it and scrolls nothing: the result still
  // comes. PageDown on the page scrolls it: not just after.
  const space = boot({ lang: 'ja', hash: '#toilet', reduce: false, height: H, rect: place('card-toilet-sides', [900, 990]) });
  space.key('toilet-sides-out', ' ');
  space.click('toilet-sides-out');
  assert.equal(results(space).length, 1, 'space on a button');
  const pageDown = boot({ lang: 'ja', hash: '#toilet', reduce: false, height: H, rect: place('card-toilet-sides', [900, 990]) });
  pageDown.document._fire(pageDown.document.body, 'keydown', { key: 'PageDown' });
  pageDown.click('toilet-sides-out');
  assert.deepEqual(results(pageDown), [], 'PageDown');
  // Half a second after scrolling, a card that does not move: not yet.
  const soon = boot({ lang: 'ja', hash: '#toilet', reduce: false, height: H, rect: place('card-toilet-sides', [900, 990]) });
  soon.winEvent('wheel');
  soon.tick(300);
  soon.click('toilet-sides-out');
  assert.deepEqual(results(soon), [], 'within half a second');
  soon.tick(400);
  soon.click('toilet-sides-in');
  assert.equal(results(soon).length, 1, 'after half a second');
});

test('a scene, the history, a change of language or of tab while it moves: nothing is scrolled for the press', () => {
  const make = () => boot({ lang: 'ja', hash: '#latch', reduce: false, height: H, rect: place('card-latch-close', [900, 990]) });
  const steps = {
    scene: page => page.hash('#handle-open'),
    language: page => page.click('language'),
    tab: page => page.click('tab-deadbolt'),
    help: page => page.click('help-open'),
    forward: page => page.forward()
  };
  for (const [name, step] of Object.entries(steps)) {
    const page = make();
    if (name === 'forward') {
      // Out to a lesson card by a link of the tab, and back: the browser's
      // forward then leaves the tab while the card moves.
      const link = page.need('card-latch-reversed').querySelector('a[data-lesson]');
      page.document._fire(link, 'click', { button: 0 });
      page.back();
      assert.equal(page.attr('tab-latch', 'aria-selected'), 'true');
    }
    page.click('latch-close-go');
    page.tick(100);
    const before = results(page).length;
    step(page);
    page.settle();
    assert.equal(results(page).filter(s => s.id === 'latch-close-result').length, before, name);
    assert.deepEqual(copy(page.errors), [], name);
  }
  // The quiz and the lessons keep their own ways (not this one).
  const quiz = boot({ lang: 'ja', hash: '#quiz', reduce: false, height: H, rect: node => node.classList && node.classList.contains('result') ? box(900, 990) : null });
  quiz.click('quiz-opt-01-0');
  assert.deepEqual(results(quiz), []);
});

test('a name of a part: when the part drawn with thick lines is out of sight, the figure comes in, as far as the button stays on the screen', () => {
  // The figure starts 300px above the screen, the part 200px above; the
  // name pressed ends 80px above the bottom of the screen.
  const geometry = (figure, part, button) => node => {
    if (node.classList && node.classList.contains('tabs')) return box(0, 52);
    if (node.closest && node.closest('.stage') && (node.getAttribute('data-part') === 'picked' || node.classList.contains('pick-line'))) return box(part[0], part[1]);
    if (node.classList && node.classList.contains('stage')) return box(figure[0], figure[1]);
    if (node.id === button) return box(H - 124, H - 80);
    return null;
  };
  for (const [hash, button] of [['#latch', 'latch-parts-n-spindle'], ['#deadbolt', 'deadbolt-parts-n-cylinder'], ['#door', 'door-m6-door-stop'], ['#door', 'door-m1-hinge']]) {
    const page = boot({ lang: 'ja', hash, reduce: false, height: H, rect: geometry([-300, 140], [-200, -150], button) });
    page.window.scrollTo(0, 2000);
    page.click(button);
    page.settle();
    // Up by the room under the button (80 - 4), not as far as the top of the figure (300 + 52 + 8).
    assert.equal(page.window.scrollY, 2000 - 76, hash + ' ' + button);
    assert.deepEqual(results(page), [], 'the result is not used for a name');
    // The part in sight: nothing moves.
    const seen = boot({ lang: 'ja', hash, reduce: false, height: H, rect: geometry([-300, 140], [100, 160], button) });
    seen.window.scrollTo(0, 2000);
    seen.click(button);
    seen.settle();
    assert.equal(seen.window.scrollY, 2000, hash + ' in sight');
    // Pressed again, the name is cleared: nothing is marked, nothing moves.
    seen.click(button);
    seen.settle();
    assert.equal(seen.window.scrollY, 2000, hash + ' cleared');
  }
  // The top of the figure comes under the tabs when there is room enough.
  const roomy = boot({ lang: 'ja', hash: '#latch', reduce: false, height: H, rect: node => {
    if (node.classList && node.classList.contains('tabs')) return box(0, 52);
    if (node.closest && node.closest('.stage') && node.classList.contains('pick-line')) return box(-60, -10);
    if (node.classList && node.classList.contains('stage')) return box(-100, 300);
    if (node.id === 'latch-parts-n-spindle') return box(400, 444);
    return null;
  } });
  roomy.window.scrollTo(0, 1500);
  roomy.click('latch-parts-n-spindle');
  roomy.settle();
  assert.equal(roomy.window.scrollY, 1500 - 160);
});

test('the source: one place for this (app.js), smooth or at once by the motion setting; no module of a tab scrolls the page by itself', () => {
  const app = read('app.js');
  assert.match(app, /result\.scrollIntoView\(\{ block: 'nearest', behavior: behavior \}\)/);
  assert.match(app, /const behavior = reducedMotion\.matches \? 'auto' : 'smooth';/);
  // No module of a tab scrolls the page by itself.
  for (const name of ['door.js', 'latch.js', 'deadbolt.js', 'hook.js', 'toilet.js', 'solid.js', 'section.js']) {
    assert.doesNotMatch(read(name), /scrollIntoView|scrollTo|scrollBy/, name);
  }
});
