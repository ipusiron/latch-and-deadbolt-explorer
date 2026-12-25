'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot, copy } = require('./harness.cjs');

// The results of the quiz: for each question missed at least once, the
// places it already has (its lesson card, and the card of a tab where the
// same can be moved), then the next step after the quiz. The cards opened
// from here come back to the results (their link, and the browser's back
// and forward).

const pad = n => String(n).padStart(2, '0');
const quizPage = lang => { const page = boot({ lang }); page.click('tab-quiz'); return page; };
const Q = page => copy(page.window.LatchQuizTab.QUESTIONS);
const wrongOf = q => [0, 1, 2].filter(j => j !== q.correct);
const fire = (page, node) => page.document._fire(node, 'click', { button: 0 });
// Question 2 solved after a miss, questions 8 and 16 missed, 20 right; the
// rest left unanswered.
function toResults(page) {
  const list = Q(page);
  page.click('quiz-opt-01-' + list[0].correct);
  page.click('quiz-next');
  page.click('quiz-opt-02-' + wrongOf(list[1])[0]);
  page.click('quiz-opt-02-' + list[1].correct);
  page.input('quiz-index', '7');
  page.click('quiz-opt-08-' + wrongOf(list[7])[0]);
  page.input('quiz-index', '15');
  page.click('quiz-opt-16-' + wrongOf(list[15])[0]);
  page.input('quiz-index', '19');
  page.click('quiz-opt-20-' + list[19].correct);
  page.click('quiz-next');
  assert.equal(page.visible('quiz-results-title'), true);
}
const items = page => page.need('quiz-review-list').querySelectorAll('li').map(li => li.textContent);
const item = (page, n) => page.need('quiz-review-item-' + pad(n));

test('the results list each question missed at least once with its lesson card and, when it has one, the card of a tab', () => {
  for (const lang of ['ja', 'en']) {
    const page = quizPage(lang);
    toResults(page);
    assert.equal(page.visible('quiz-review-box'), true);
    assert.deepEqual(items(page), lang === 'ja'
      ? ['問2：座学06を読む／動かして確かめる（「ラッチボルト」タブの3）', '問8：座学05を読む／動かして確かめる（「ラッチボルト」タブの6）', '問16：座学14を読む']
      : ['Q2: Read card 06 / Try it out (card 3 of the Latch bolt tab)', 'Q8: Read card 05 / Try it out (card 6 of the Latch bolt tab)', 'Q16: Read card 14']);
    // The links: the lesson card of the question, and its scene.
    const links = n => item(page, n).querySelectorAll('a').map(a => a.getAttribute('data-lesson') || a.getAttribute('data-scene'));
    assert.deepEqual(links(2), ['06', 'latch-closed']);
    assert.deepEqual(links(8), ['05', 'latch-reversed']);
    assert.deepEqual(links(16), ['14']);
    // The lines of numbers above stay as they were.
    assert.equal(page.text('quiz-recap'), lang === 'ja'
      ? 'まちがえた問題（2問）：問8・16\n未回答（15問）：問3〜7・9〜15・17〜19\n解き直して正解（1問）：問2'
      : 'Incorrect (2): 8, 16\nUnanswered (15): 3–7, 9–15, 17–19\nCorrect after a retry (1): 2');
    assert.equal(page.visible('quiz-next-step'), true);
    assert.equal(page.text('quiz-next-step'), lang === 'ja'
      ? '次に：座学19で自宅の扉を目で見る／座学20の関連ツールでシリンダーの中を見る'
      : 'Next: check your own door by eye with card 19, and look inside a cylinder with the related tools on card 20.');
    assert.deepEqual(page.need('quiz-next-step').querySelectorAll('a').map(a => a.getAttribute('data-lesson')), ['19', '20']);
    assert.deepEqual(copy(page.errors), []);
  }
});

test('the next step shows in the results even when all 20 are right; the list of places to review is then left out', () => {
  const page = quizPage('ja');
  Q(page).forEach((q, i) => {
    page.click('quiz-opt-' + pad(i + 1) + '-' + q.correct);
    page.click('quiz-next');
  });
  assert.equal(page.visible('quiz-results-title'), true);
  assert.equal(page.visible('quiz-review-box'), false);
  assert.deepEqual(items(page), []);
  assert.equal(page.visible('quiz-next-step'), true);
  assert.deepEqual(copy(page.errors), []);
});

test('outside the results, neither the list nor the next step shows', () => {
  const page = quizPage('ja');
  assert.equal(page.visible('quiz-review-box'), false);
  assert.equal(page.visible('quiz-next-step'), false);
  page.click('quiz-opt-01-' + wrongOf(Q(page)[0])[0]);
  assert.equal(page.visible('quiz-review-box'), false);
  assert.equal(page.visible('quiz-next-step'), false);
});

test('a lesson card opened from the list or the next step shows 「← 結果に戻る」 and comes back to the results; so does the browser’s back button', () => {
  for (const lang of ['ja', 'en']) {
    const page = quizPage(lang);
    toResults(page);
    fire(page, item(page, 16).querySelector('a[data-lesson]'));
    assert.equal(page.attr('tab-learn', 'aria-selected'), 'true');
    assert.equal(page.location.hash, '#theory-14');
    assert.equal(page.text('card-theory-14-back'), lang === 'ja' ? '← 結果に戻る' : '← Back to the results');
    page.click('card-theory-14-back');
    assert.equal(page.attr('tab-quiz', 'aria-selected'), 'true');
    assert.equal(page.visible('quiz-results-title'), true);
    assert.equal(page.active.id, 'quiz-score');
    assert.deepEqual(items(page).length, 3);
    // The next step, then the browser's back and forward.
    fire(page, page.need('quiz-next-step').querySelector('a[data-lesson="19"]'));
    assert.equal(page.location.hash, '#theory-19');
    assert.equal(page.visible('card-theory-19-back'), true);
    page.back();
    assert.equal(page.attr('tab-quiz', 'aria-selected'), 'true');
    assert.equal(page.visible('quiz-results-title'), true);
    page.forward();
    assert.equal(page.attr('tab-learn', 'aria-selected'), 'true');
    assert.equal(page.location.hash, '#theory-19');
    page.back();
    assert.equal(page.visible('quiz-results-title'), true);
    assert.deepEqual(copy(page.errors), []);
  }
});

test('a card of a tab opened from the list shows 「← 結果に戻る」 and comes back to the results; so does the browser’s back button', () => {
  for (const lang of ['ja', 'en']) {
    const page = quizPage(lang);
    toResults(page);
    fire(page, item(page, 8).querySelector('a[data-scene]'));
    assert.equal(page.attr('tab-latch', 'aria-selected'), 'true');
    assert.equal(page.location.hash, '#latch-reversed');
    assert.equal(page.text('scene-back'), lang === 'ja' ? '← 結果に戻る' : '← Back to the results');
    assert.equal(page.attr('scene-back', 'href'), '#quiz');
    page.click('scene-back');
    assert.equal(page.attr('tab-quiz', 'aria-selected'), 'true');
    assert.equal(page.visible('quiz-results-title'), true);
    assert.deepEqual(items(page).length, 3);
    fire(page, item(page, 2).querySelector('a[data-scene]'));
    assert.equal(page.location.hash, '#latch-closed');
    page.back();
    assert.equal(page.attr('tab-quiz', 'aria-selected'), 'true');
    assert.equal(page.visible('quiz-results-title'), true);
    page.forward();
    assert.equal(page.attr('tab-latch', 'aria-selected'), 'true');
    assert.equal(page.text('scene-back'), lang === 'ja' ? '← 結果に戻る' : '← Back to the results');
    assert.deepEqual(copy(page.errors), []);
  }
});

test('the questions and the print sheet stay as they were: 20 questions, the answers on a page of their own', () => {
  const page = quizPage('ja');
  assert.equal(Q(page).length, 20);
  assert.equal(page.need('quiz-print').querySelectorAll('.quiz-print-q').length, 20);
  assert.equal(page.need('quiz-print-answers').querySelectorAll('.quiz-print-a').length, 20);
  // The list and the next step are part of the results, not of the sheet.
  assert.equal(page.need('quiz-print').querySelector('#quiz-review-list'), null);
  assert.equal(page.need('quiz-print').querySelector('#quiz-next-step'), null);
});
