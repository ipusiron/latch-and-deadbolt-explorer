'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot, copy, textOf, read } = require('./harness.cjs');
const C = require('../core.js');

const pad = n => String(n).padStart(2, '0');
// The 20 questions of the specification: the question, the right answer,
// the two other choices, the lesson to review. In question 19 the room side
// is called 室内側, as everywhere outside the toilet tab.
const SPEC = [
  ['扉を閉めるだけで掛かる棒はどれ？', 'ラッチボルト', ['デッドボルト', '鎌デッドボルト'], '04'],
  ['ラッチボルトだけが受座に入って扉が閉じている状態の名前は？', '仮締まり', ['本締まり', '扉が開いた状態'], '06'],
  ['デッドボルトを出し入れできる部品は？', '鍵とサムターン', ['レバーハンドル', '受座の舌とバネ'], '04'],
  ['このツールの錠で、本締まりの扉のハンドルを室外側から操作すると？', 'ラッチボルトだけ引き込まれ、扉は開かない', ['デッドボルトも引き込まれて、扉が開く', 'ハンドルが動かず、どちらの棒も引き込まれない'], '04'],
  ['受座の裏にある箱の名前は？', '箱受', ['錠箱', 'フロント'], '02'],
  ['ロック状態にあたるのはどれ？', '本締まりだけ', ['仮締まりと本締まり', '扉が開いた状態'], '06'],
  ['ラッチボルトの斜面が室外側を向いている扉は？', '内開き', ['外開き', '斜面の向きでは決まらない'], '05'],
  ['ラッチボルトを逆向きに付けて扉を閉めると？', '平らな面が受座に当たって閉まらない', ['デッドボルトも出て、本締まりになる', '斜面が受座の舌を滑り、ふだんどおり閉まる'], '05'],
  ['右勝手か左勝手かを決めるとき、まず確かめることは？', 'どちら側から見ているか', ['扉が何でできているか', '扉に錠がいくつあるか'], '03'],
  ['1枚の引き戸で、まっすぐなデッドボルトが施錠にならないのはなぜ？', 'ボルトが出る向きと戸が滑る向きが同じだから', ['ボルトが短く、受座の奥まで届かないから', '引き戸には戸当たりがなく、戸が止まらないから'], '07'],
  ['召合錠で、まっすぐなデッドボルトでは受け止められず、鎌デッドボルトなら受け止められる力は？', '2枚の戸を前後に引き離す力', ['2枚の戸を左右に滑らせる力', '2枚の戸を閉める向きに押す力'], '07'],
  ['開き戸で、まっすぐなデッドボルトが受座から抜けるのはいつ？', '隙間がボルトの出ている長さより広がったとき', ['扉を閉める向きに強く押したとき', '隙間がボルトの出ている長さより狭いうち'], '07'],
  // 13: the toilet door of this tool, in short (the explanation names the type).
  ['このツールのトイレの扉で、表示錠を掛けて外からハンドルを操作すると？', 'ラッチボルトは引き込まれない', ['ラッチボルトが引き込まれて開く', '表示が「空き」に変わる'], '09'],
  ['ラッチボルトが斜面に沿って押し込まれて、「使用中」の扉が開いたとき、表示はどうなる？', '「使用中」のまま', ['「空き」に変わる', '表示が消える'], '10'],
  // 15: in the words of the figures of card 12 (受座の面で押されている: the door
  // shut; 押されていない: the door open).
  ['デッドラッチで、ラッチボルトが動かないのはどの組み合わせ？', 'ガードピンが受座の面で押されていて、斜面を押されたとき', ['ガードピンが押されていない状態（出たまま）で、斜面を押されたとき', 'ガードピンが受座の面で押されていて、ハンドルを操作したとき'], '12'],
  ['ガードピンが受座の穴に入ってしまうと？', 'ふつうのラッチボルトと同じになる', ['扉が戸枠に当たって閉まらなくなる', 'ハンドルを操作しても引き込まれなくなる'], '14'],
  // 17: what catches by itself, and of those two which a push does not open
  // (the latch bolt alone does not lock).
  ['扉を閉めるだけで掛かり、斜面を押されても開かないのはどれ？', 'デッドラッチ', ['ラッチボルト', 'デッドボルト'], '13'],
  ['内開きの扉で、室外側から扉の端の隙間が見えにくいのはなぜ？', '戸当たりが室外側から隙間を覆うから', ['受座の舌が室外側に曲がり、隙間をふさぐから', 'ラッチボルトが長く、隙間を内側からふさぐから'], '15'],
  ['鍵を持っていない人でも、室内側からは本締まりを外せるのはなぜ？', '室内側のサムターンで動かせるから', ['室内側からは、バネでデッドボルトが戻るから', '室内側の鍵穴には、どの鍵でも入るから'], '16'],
  ['外開きの扉が室内側へ開かないのはなぜ？', '戸当たりが室内側にあり、扉が当たって止まるから', ['ラッチボルトが受座に掛かって、扉を止めるから', '蝶番が室内側にあり、扉を引き止めるから'], '03']
];
const plain = s => s.replace(/\|/g, '');
const quizPage = (lang, extra) => { const page = boot(Object.assign({ lang }, extra || {})); page.click('tab-quiz'); return page; };
const shownQuestions = page => SPEC.map((_, i) => pad(i + 1)).filter(n => page.visible('card-quiz-' + n));
const Q = page => page.window.LatchQuizTab.QUESTIONS;
const wrongOf = q => [0, 1, 2].filter(j => j !== q.correct);

test('20 questions of the specification, three choices each, the review lesson of each', () => {
  const page = quizPage('ja');
  const list = copy(Q(page));
  assert.equal(list.length, 20);
  list.forEach((q, i) => {
    const [ask, right, others, card] = SPEC[i];
    assert.equal(plain(q.q[0]), ask, 'question ' + (i + 1));
    assert.equal(q.choices.length, 3);
    assert.equal(plain(q.choices[q.correct][0]), right, 'answer ' + (i + 1));
    assert.deepEqual(q.choices.filter((_, j) => j !== q.correct).map(c => plain(c[0])), others, 'choices ' + (i + 1));
    assert.equal(q.card, card, 'card ' + (i + 1));
    // The review lesson exists in the tab 座学.
    assert.ok(page.$('card-theory-' + card), card);
  });
  assert.deepEqual(copy(page.errors), []);
});

test('the length of a choice does not give the answer away', () => {
  // The right answer is the longest choice in only a few questions, in
  // both languages (the wrong choices are as concrete as the right one).
  for (const k of [0, 1]) {
    const longest = copy(Q(quizPage('ja'))).filter(q => {
      const len = q.choices.map(c => plain(c[k]).length);
      return len[q.correct] > Math.max(...len.filter((_, j) => j !== q.correct));
    }).length;
    assert.ok(longest <= 6, (k ? 'en ' : 'ja ') + longest);
  }
});

test('the right answers sit at fixed places: 7, 7 and 6 questions, never three in a row', () => {
  const keys = copy(Q(quizPage('en'))).map(q => q.correct);
  assert.deepEqual([0, 1, 2].map(k => keys.filter(v => v === k).length), [7, 7, 6]);
  for (let i = 2; i < keys.length; i += 1) assert.ok(!(keys[i] === keys[i - 1] && keys[i] === keys[i - 2]), 'question ' + (i + 1));
});

test('two hints for each question: where to look (with the lesson), then the point of the lesson in one sentence', () => {
  const list = copy(Q(quizPage('ja')));
  const firsts = new Set(), seconds = new Set();
  list.forEach((q, i) => {
    const [first, second] = q.hints;
    assert.notEqual(first[0], second[0]);
    assert.notEqual(first[1], second[1]);
    assert.ok(first[0].includes('座学' + q.card), 'hint 1 of ' + (i + 1));
    assert.ok(first[1].includes('card ' + q.card), 'hint 1 (en) of ' + (i + 1));
    assert.equal((second[0].match(/。/g) || []).length, 1, 'hint 2 of ' + (i + 1));
    // A hint never gives the answer away word for word.
    assert.ok(!first[0].includes(plain(q.choices[q.correct][0])) || plain(q.choices[q.correct][0]).length < 4, 'hint 1 of ' + (i + 1));
    for (const text of [q.q[1], q.why[1], first[1], second[1]].concat(q.choices.map(c => c[1]))) assert.doesNotMatch(text, /[ぁ-んァ-ヶ一-龠々]/, text);
    firsts.add(first[0]); seconds.add(second[0]);
  });
  assert.equal(firsts.size, 20);
  assert.equal(seconds.size, 20);
});

test('an English hint puts the names of the rows, columns and tags it points at in “ ”, as the Japanese hint puts them in 「」 (the name of a tab stays plain)', () => {
  const list = copy(Q(quizPage('en')));
  const learn = read('learn.js');
  const tabs = new Set(C.TABS.map(t => t.ja.replace(/\|/g, '')));
  list.forEach((q, i) => {
    const ja = (q.hints[0][0].match(/「[^」]+」/g) || []).map(m => m.slice(1, -1)).filter(name => !tabs.has(name));
    const en = [...q.hints[0][1].matchAll(/“([^”]+)”/g)].map(m => m[1]);
    assert.equal(en.length, ja.length, 'hint 1 (en) of ' + (i + 1));
    // Each quoted name is a name on a card of the Learn tab, word for word.
    for (const name of en) assert.equal(learn.includes("'" + name + "'"), true, 'hint 1 (en) of ' + (i + 1) + ': ' + name);
  });
});

test('the answers agree with the rules of the lock in LatchCore', () => {
  const lock = C.lockState;
  // 1: closing the door is enough for the latch bolt.
  assert.equal(C.close(lock({ door: 'open' })).state.door, 'closed');
  // 2 and 6: the names of the states; only deadbolted is locked.
  assert.equal(C.stateName(lock({ door: 'closed', deadbolt: 'in' })), 'latched');
  assert.equal(C.locked(lock({ door: 'closed', deadbolt: 'in' })), false);
  assert.equal(C.locked(lock({ door: 'closed', deadbolt: 'out' })), true);
  // 3 and 19: the key and the thumbturn move the deadbolt; the handle does not.
  assert.equal(C.turn(lock({ door: 'closed', deadbolt: 'out' })).deadbolt, 'in');
  assert.equal(C.key(lock({ door: 'closed', deadbolt: 'in' })).deadbolt, 'out');
  // 4: the handle pulls in only the latch bolt; the door stays shut.
  const held = C.handle(lock({ door: 'closed', deadbolt: 'out' }));
  assert.deepEqual([held.opened, held.steps[0].latch, held.steps[0].deadbolt, held.state.door], [false, 'retracted', 'out', 'closed']);
  // 7: the bevel of an inswing door faces the outside.
  assert.equal(C.arrangement('in').bevel, 'outside');
  // 8: fitted the wrong way round, the flat side meets the strike.
  assert.equal(C.close(lock({ mount: 'reversed' })).blocked, 'strike');
  // 10 to 12: the straight bolt and the hook.
  assert.deepEqual([C.hookBolt('straight', 'sliding', C.HOOK.pull).out, C.hookBolt('hook', 'sliding', C.HOOK.pull).stopped], [true, true]);
  assert.deepEqual([C.hookBolt('straight', 'meetingSlide').move, C.hookBolt('hook', 'meetingSlide').move], [0, 0]);
  assert.deepEqual([C.hookBolt('straight', 'meetingApart', C.HOOK.pull).out, C.hookBolt('hook', 'meetingApart', C.HOOK.pull).out], [true, false]);
  assert.deepEqual([C.hookBolt('straight', 'swingPry', C.pry(3)).out, C.hookBolt('straight', 'swingPry', C.pry(4)).out], [false, true]);
  // 13: with the privacy lock set, the handle does not move.
  assert.equal(C.handle(lock({ door: 'closed', privacy: 'occupied', handleLocked: true })).moved, false);
  // 14: a push on the bevel opens the door and leaves 使用中.
  const pushed = C.pushSide(lock({ swing: 'in', door: 'closed', privacy: 'occupied', handleLocked: true }));
  assert.deepEqual([pushed.opened, pushed.state.privacy], [true, 'occupied']);
  // 15 and 16: the deadlatch and the opening of the strike.
  assert.deepEqual([['pressed', 'side'], ['pressed', 'handle'], ['free', 'side'], ['free', 'handle']].map(([p, f]) => C.deadlatch(p, f).latchMoves), [false, true, true, true]);
  assert.deepEqual([C.strikeTest('large').latchMoves, C.strikeTest('offset').latchMoves, C.strikeTest('fit').latchMoves], [true, true, false]);
  // 20: the door stop of an outswing door is on the room side.
  assert.equal(C.stopSide('out'), 'room');
});

for (const lang of ['ja', 'en']) {
  test('one question at a time: a miss shows the first hint, a second miss the second, the right answer the reason (' + lang + ')', () => {
    const page = quizPage(lang);
    const ja = lang === 'ja', q0 = copy(Q(page))[0];
    assert.equal(page.need('panel-quiz').firstElementChild.className, 'tab-guide');
    assert.deepEqual(shownQuestions(page), ['01']);
    assert.deepEqual(['quiz-g1', 'quiz-g2', 'quiz-g3', 'quiz-g4'].map(page.visible), [true, false, false, false]);
    assert.equal(page.visible('quiz-title'), true);
    assert.equal(page.need('quiz-next').disabled, true);
    assert.equal(page.need('quiz-prev').disabled, true);
    assert.equal(page.text('quiz-progress-text'), ja ? '0問正解' : '0 solved');
    // The heading reads the number of the question as well.
    assert.equal(page.need('card-quiz-01-head').querySelector('.sr-only').textContent, ja ? '問1：' : 'Question 1: ');
    const [w1, w2] = wrongOf(q0);
    page.click('quiz-opt-01-' + w1);
    assert.equal(page.attr('card-quiz-01', 'data-result'), 'wrong');
    assert.equal(page.text('quiz-mark-01-' + w1), '×');
    assert.equal(page.text('quiz-note-01-' + w1), ja ? '（まちがい）' : ' (incorrect)');
    assert.equal(page.attr('quiz-opt-01-' + w1, 'aria-disabled'), 'true');
    assert.equal(page.text('quiz-feedback-01'), (ja ? 'ちがいます。' : 'Incorrect. ') + q0.hints[0][ja ? 0 : 1]);
    assert.equal(page.need('quiz-next').disabled, false);
    // Pressing the same wrong choice again does nothing.
    page.click('quiz-opt-01-' + w1);
    assert.equal(page.attr('card-quiz-01', 'data-result'), 'wrong');
    page.click('quiz-opt-01-' + w2);
    assert.equal(page.attr('card-quiz-01', 'data-result'), 'again');
    assert.equal(page.text('quiz-feedback-01'), (ja ? 'ちがいます。' : 'Incorrect. ') + q0.hints[1][ja ? 0 : 1]);
    page.click('quiz-opt-01-' + q0.correct);
    assert.equal(page.attr('card-quiz-01', 'data-result'), 'right');
    assert.equal(page.text('quiz-mark-01-' + q0.correct), '✓');
    assert.equal(page.attr('quiz-opt-01-' + q0.correct, 'aria-pressed'), 'true');
    assert.equal(page.text('quiz-feedback-01'), (ja ? '正解です。' : 'Correct. ') + q0.why[ja ? 0 : 1]);
    assert.equal(page.text('quiz-progress-text'), ja ? '1問正解' : '1 solved');
    assert.equal(page.text('quiz-score'), ja ? '初回で正解：0問\u3000解き直して正解：1問' : 'Correct on the first try: 0. After a retry: 1.');
    // The four messages share one place, and the review link names its lesson.
    const result = page.need('quiz-result-01');
    assert.deepEqual(result.children.map(n => n.className), ['quiz-wait', 'quiz-right', 'quiz-wrong', 'quiz-again']);
    assert.equal(page.text('quiz-review-01'), ja ? '座学04を読む' : 'Read card 04');
    assert.equal(page.attr('quiz-review-01', 'href'), '#theory-04');
    // On to the next question, and back.
    page.click('quiz-next');
    assert.deepEqual(shownQuestions(page), ['02']);
    assert.equal(page.active.id, 'card-quiz-02-head');
    assert.equal(page.visible('quiz-title'), false);
    page.click('quiz-prev');
    assert.deepEqual(shownQuestions(page), ['01']);
    assert.equal(page.attr('card-quiz-01', 'data-result'), 'right');
    // The menu picks any question; the sections follow.
    page.input('quiz-index', '12');
    assert.deepEqual(shownQuestions(page), ['13']);
    assert.deepEqual(['quiz-g1', 'quiz-g2', 'quiz-g3', 'quiz-g4'].map(page.visible), [false, false, true, false]);
    assert.deepEqual(copy(page.errors), []);
    assert.deepEqual(copy(page.writes), []);
  });
}

test('results, review of the missed questions, the unanswered ones, a restart and its undo', () => {
  const page = quizPage('ja');
  const list = copy(Q(page));
  // Question 1 right after a miss, question 2 missed, question 20 right; the rest unanswered.
  page.click('quiz-opt-01-' + wrongOf(list[0])[0]);
  page.click('quiz-opt-01-' + list[0].correct);
  page.click('quiz-next');
  page.click('quiz-opt-02-' + wrongOf(list[1])[0]);
  page.input('quiz-index', '19');
  page.click('quiz-opt-20-' + list[19].correct);
  assert.equal(page.text('quiz-next'), '結果を見る');
  page.click('quiz-next');
  assert.equal(page.visible('quiz-results-title'), true);
  assert.equal(page.visible('quiz-actions'), false);
  assert.equal(page.visible('quiz-storage'), true);
  assert.equal(page.active.id, 'quiz-score');
  assert.equal(page.text('quiz-recap'), 'まちがえた問題（1問）：問2\n未回答（17問）：問3〜19\n解き直して正解（1問）：問1');
  assert.equal(page.text('quiz-resume'), '問2を解き直す');
  // Review the missed one: the picker gives way to what is left.
  page.click('quiz-resume');
  assert.deepEqual(shownQuestions(page), ['02']);
  assert.equal(page.visible('quiz-picker'), false);
  assert.equal(page.text('quiz-remaining'), '復習中\u3000残り1問（問2）');
  page.click('quiz-opt-02-' + list[1].correct);
  assert.equal(page.text('quiz-remaining'), '復習完了');
  assert.equal(page.text('quiz-next'), '結果に戻る');
  page.click('quiz-next');
  assert.equal(page.text('quiz-resume'), '問3に進む');
  // The unanswered ones, one after another; one can be left for later.
  page.click('quiz-resume');
  assert.deepEqual(shownQuestions(page), ['03']);
  assert.equal(page.text('quiz-prev'), 'あとで答える');
  page.click('quiz-opt-03-' + list[2].correct);
  assert.equal(page.text('quiz-next'), '次の未回答へ（問4）');
  page.click('quiz-next');
  assert.deepEqual(shownQuestions(page), ['04']);
  // Restart, then undo it.
  page.click('quiz-reset');
  assert.equal(page.text('quiz-reset'), 'やり直しを取り消す');
  assert.equal(page.text('quiz-progress-text'), '0問正解');
  assert.deepEqual(shownQuestions(page), ['01']);
  assert.equal(page.attr('card-quiz-01', 'data-result'), 'none');
  page.click('quiz-reset');
  assert.equal(page.text('quiz-progress-text'), '4問正解');
  assert.equal(page.text('quiz-reset'), '最初からやり直す');
  // A new answer ends the chance to undo.
  page.click('quiz-reset');
  page.click('quiz-opt-01-0');
  assert.equal(page.text('quiz-reset'), '最初からやり直す');
  assert.deepEqual(copy(page.errors), []);
  assert.deepEqual(copy(page.writes), []);
});

test('all 20 right on the first try', () => {
  const page = quizPage('en');
  const list = copy(Q(page));
  list.forEach((q, i) => {
    page.click('quiz-opt-' + pad(i + 1) + '-' + q.correct);
    page.click('quiz-next');
  });
  assert.equal(page.visible('quiz-results-title'), true);
  assert.equal(page.text('quiz-score'), 'All solved. Correct on the first try: 20. After a retry: 0.');
  assert.equal(page.text('quiz-recap'), 'You answered all 20 questions correctly on the first try.');
  assert.equal(page.visible('quiz-resume'), false);
});

test('all 20 right with retries: the first line says that the retries are counted (全問正解 is kept for the first try)', () => {
  for (const lang of ['ja', 'en']) {
    const page = quizPage(lang);
    const list = copy(Q(page));
    list.forEach((q, i) => {
      // Questions 2 and 5 are missed once, then solved.
      if (i === 1 || i === 4) page.click('quiz-opt-' + pad(i + 1) + '-' + wrongOf(q)[0]);
      page.click('quiz-opt-' + pad(i + 1) + '-' + q.correct);
      page.click('quiz-next');
    });
    assert.equal(page.visible('quiz-results-title'), true);
    assert.equal(page.text('quiz-score'), lang === 'ja'
      ? '解き直しを含めて、20問すべてに正解しました。初回で正解：18問\u3000解き直して正解：2問'
      : 'All 20 solved, counting retries. Correct on the first try: 18. After a retry: 2.');
    assert.doesNotMatch(page.text('quiz-score'), /全問正解|All solved\./);
    // On a narrow screen a line breaks between the two counts, never inside one.
    if (lang === 'ja') assert.deepEqual(page.need('quiz-score').querySelectorAll('.nowrap').map(n => n.textContent), ['初回で正解：18問', '解き直して正解：2問']);
    assert.equal(page.text('quiz-recap'), lang === 'ja' ? '解き直して正解（2問）：問2・5' : 'Correct after a retry (2): 2, 5');
    assert.equal(page.visible('quiz-resume'), false);
    assert.deepEqual(copy(page.errors), []);
  }
});

test('answers stay through a change of language and are never saved', () => {
  const page = quizPage('ja');
  const list = copy(Q(page));
  page.click('quiz-opt-01-' + wrongOf(list[0])[0]);
  page.click('quiz-next');
  page.click('language');
  assert.deepEqual(shownQuestions(page), ['02']);
  page.click('quiz-prev');
  assert.equal(page.attr('card-quiz-01', 'data-result'), 'wrong');
  assert.equal(page.text('quiz-feedback-01'), 'Incorrect. ' + list[0].hints[0][1]);
  assert.equal(page.text('quiz-progress-text'), '0 solved');
  assert.deepEqual(copy(page.writes), [['latch-and-deadbolt-lang', 'en']]);
});

test('before an answer, a line under the buttons says why the next button waits, and how to move on', () => {
  for (const lang of ['ja', 'en']) {
    const page = quizPage(lang);
    assert.equal(page.need('quiz-next').disabled, true);
    assert.equal(page.attr('quiz-next', 'aria-describedby'), 'quiz-next-why');
    assert.equal(page.visible('quiz-next-why'), true);
    assert.equal(page.text('quiz-next-why'), lang === 'ja'
      ? '答えを選ぶと押せます。答えずにほかの問題へ移るときは、上の「問題」の欄で番号を選びます。'
      : 'You can press it after choosing an answer. To go to another question without answering, choose its number under Question at the top.');
    page.click('quiz-opt-01-1');
    assert.equal(page.need('quiz-next').disabled, false);
    assert.equal(page.visible('quiz-next-why'), false);
    page.input('quiz-index', '1');
    assert.equal(page.visible('quiz-next-why'), true);
    assert.deepEqual(copy(page.errors), []);
  }
});

test('a lesson opened from the results comes back to the results', () => {
  const page = quizPage('ja');
  page.input('quiz-index', '19');
  page.click('quiz-opt-20-0');
  page.click('quiz-next');
  assert.equal(page.visible('quiz-results-title'), true);
  page.click('quiz-review-20');
  assert.equal(page.attr('tab-learn', 'aria-selected'), 'true');
  assert.equal(page.text('card-theory-03-back'), '← 結果に戻る');
  page.click('card-theory-03-back');
  assert.equal(page.attr('tab-quiz', 'aria-selected'), 'true');
  assert.equal(page.visible('quiz-results-title'), true);
  assert.equal(page.active.id, 'quiz-score');
  assert.equal(page.scrolled.at(-1).id, 'quiz-end');
  assert.deepEqual(copy(page.errors), []);
});

test('the choices are buttons marked with a number, a check or a cross; the quiz says ちがいます and 室内側', () => {
  for (const lang of ['ja', 'en']) {
    const page = quizPage(lang);
    const options = page.document.querySelectorAll('#panel-quiz .quiz-option');
    assert.equal(options.length, 60);
    for (const o of options) {
      assert.equal(o.getAttribute('type'), 'button');
      assert.ok(o.querySelector('.quiz-mark[aria-hidden="true"]'));
    }
    const text = textOf(page.need('panel-quiz').innerHTML);
    // (The spacing and the other words are checked for the whole screen in wording.test.cjs.)
    if (lang === 'ja') assert.doesNotMatch(text, /不正|(?<!室)内側のサムターン|(?<!室)外側から鍵/);
    else assert.doesNotMatch(text, /[ぁ-んァ-ヶ一-龠々ー、。「」（）]/);
  }
});

test('pressing the choices in a repeated order gets at most 8 of the 20 right', () => {
  // The six orders of 1, 2 and 3 pressed over and over, and the same
  // choice every time: none of them finds the places of the answers.
  const keys = copy(Q(quizPage('ja'))).map(q => q.correct);
  const orders = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  for (const order of orders) {
    const hits = keys.filter((k, i) => k === order[i % 3]).length;
    assert.ok(hits <= 8, order.map(v => v + 1).join('-') + ': ' + hits);
  }
  for (const k of [0, 1, 2]) assert.ok(keys.filter(v => v === k).length <= 8);
  // The English questions keep the same places (one list for both).
  assert.deepEqual(copy(Q(quizPage('en'))).map(q => q.correct), keys);
});

test('question 13 asks in short about the toilet door of this tool; its explanation and second hint keep to the type of privacy lock', () => {
  for (const lang of ['ja', 'en']) {
    const page = quizPage(lang);
    const q = copy(Q(page))[12];
    const i = lang === 'ja' ? 0 : 1;
    if (lang === 'ja') {
      assert.equal(plain(q.q[0]), 'このツールのトイレの扉で、表示錠を掛けて外からハンドルを操作すると？');
      assert.doesNotMatch(plain(q.q[0]), /（|型/);
      assert.match(q.why[0], /^このツールの表示錠（外側のハンドルを動かなくする型）を掛けると、/);
      assert.match(q.hints[1][0], /^このツールの表示錠（外側のハンドルを動かなくする型）は、/);
    } else {
      assert.equal(plain(q.q[1]), 'On the toilet door of this tool, what happens when you set the privacy lock and operate the handle from outside?');
      assert.doesNotMatch(q.q[1], /\(/);
      assert.match(q.why[1], /the kind that stops the handle outside from moving/);
    }
    // Short enough not to need the type in brackets: shorter than before.
    assert.ok(plain(q.q[i]).length < (lang === 'ja' ? 40 : 120));
    assert.deepEqual(copy(page.errors), []);
  }
});

// ---- The figures of questions 7 and 16, and the sheet that prints.

// The words a figure shows: its texts, its name and description read
// aloud, and the line under it.
function figureWords(page, svgId) {
  const svg = page.need(svgId);
  const caption = svg.closest('figure').querySelector('figcaption').textContent;
  return [svg.querySelectorAll('text').map(t => t.textContent).join(' '), (svg.querySelector('title') || { textContent: '' }).textContent,
    (svg.querySelector('desc') || { textContent: '' }).textContent, caption].join(' ');
}

test('questions 7 and 16 show a small figure between the question and the choices; the others none', () => {
  for (const lang of ['ja', 'en']) {
    const page = quizPage(lang);
    for (let i = 0; i < 20; i++) {
      const n = pad(i + 1), card = page.need('card-quiz-' + n);
      const figs = card.querySelectorAll('svg.figure');
      if (n !== '07' && n !== '16') { assert.equal(figs.length, 0, n); continue; }
      assert.equal(figs.length, 1, n);
      const svg = figs[0];
      assert.equal(svg.id, 'quiz-fig-' + n);
      assert.equal(svg.getAttribute('data-figure'), 'fig-quiz-' + n);
      assert.equal(svg.getAttribute('role'), 'img');
      // Drawn (by section.js, as the tabs draw their sections), with words.
      assert.ok(svg.querySelectorAll('[data-part]').length > 10, n);
      // Under the question, above the choices.
      const order = card.children.map(c => c.className.split(' ')[0]);
      assert.deepEqual(order.slice(0, 3), ['card-head', 'quiz-figure', 'quiz-options'], n);
      assert.match(svg.closest('figure').querySelector('figcaption').textContent, lang === 'ja' ? /^図：扉を閉めた状態を真上から見た断面です。/ : /^Drawing: a closed door seen from above, cut at the latch bolt\./);
    }
    assert.deepEqual(copy(page.errors), []);
  }
  // Small: narrower than the figures of the tabs.
  assert.match(read('css/quiz.css'), /\.quiz-figure\{display:grid;gap:\.3rem;margin:0;width:100%;max-width:22\.5rem;justify-self:center\}/);
});

test('the figures never give the answer away: no words of the right choice, no swing, no result of a push', () => {
  for (const lang of ['ja', 'en']) {
    const page = quizPage(lang);
    const qs = copy(Q(page)), k = lang === 'ja' ? 0 : 1;
    for (const [n, i] of [['07', 6], ['16', 15]]) {
      const words = figureWords(page, 'quiz-fig-' + n);
      const right = plain(qs[i].choices[qs[i].correct][k]).replace(/^An? /, '');
      assert.ok(!words.includes(right), n + ': ' + right);
      // Nor the other choices.
      qs[i].choices.forEach(choice => assert.ok(!words.includes(plain(choice[k]).replace(/^An? /, '')), n + ': ' + choice[k]));
    }
    // Question 7: the bevel faces the outside (the question), the swing is
    // not named, and no arrow shows which way the door closes.
    const q7 = page.need('quiz-fig-07'), w7 = figureWords(page, 'quiz-fig-07');
    assert.doesNotMatch(w7, lang === 'ja' ? /内開き|外開き/ : /inswing|outswing|inward|outward/i);
    assert.equal(q7.querySelector('[data-part="bevel"]').getAttribute('data-side'), 'outside');
    assert.ok(q7.querySelector('[data-part="bevel-label"]'), 'the bevel is named');
    assert.equal(q7.querySelectorAll('[data-part="closing"], [data-part="force"]').length, 0);
    // Question 16: the guard pin in the opening (the question), and nothing
    // that says what a push would do.
    const q16 = page.need('quiz-fig-16'), w16 = figureWords(page, 'quiz-fig-16');
    assert.match(w16, lang === 'ja' ? /穴に入った/ : /In the opening/);
    assert.doesNotMatch(w16, lang === 'ja' ? /引き込まれ|押し込まれ|動かない|ふつう/ : /Pushed back|Pushed in|Does not move|ordinary/i);
    assert.equal(q16.querySelectorAll('[data-part="force"], [data-part="tag"]').length, 0);
    assert.ok(q16.querySelector('[data-part="pin"]'));
  }
});

test('the figures read at 320px: the smallest word is 11px or more in the card (282px wide), and they are drawn in black and white materials', () => {
  const page = quizPage('ja');
  for (const n of ['07', '16']) {
    const svg = page.need('quiz-fig-' + n);
    const w = Number(svg.getAttribute('viewBox').split(/\s+/)[2]);
    const smallest = Math.min(...svg.querySelectorAll('text').map(t => Number(t.getAttribute('font-size'))).filter(Number.isFinite));
    assert.ok(smallest * 282 / w >= 11, n + ': ' + (smallest * 282 / w).toFixed(2) + 'px');
    // No gradient fills (printed in one color).
    assert.equal(svg.querySelectorAll('linearGradient, radialGradient').length, 0, n);
  }
});

test('print: the 20 questions with their choices in the order on screen, then the answers on a page of their own (both languages)', () => {
  for (const lang of ['ja', 'en']) {
    const page = quizPage(lang);
    const qs = copy(Q(page)), k = lang === 'ja' ? 0 : 1;
    const sheet = page.need('quiz-print');
    // Never hidden with the attribute (the quiz hides those with !important).
    assert.equal(sheet.hasAttribute('hidden'), false);
    assert.equal(page.need('panel-quiz').children.at(-1), sheet);
    assert.equal(page.text('quiz-print-title'), lang === 'ja' ? '確認問題（20問）' : 'Quiz (20 questions)');
    assert.deepEqual(sheet.querySelectorAll('.quiz-print-section').map(h => h.textContent),
      lang === 'ja' ? ['2本の棒と3つの状態', '勝手と鎌デッドボルト', 'トイレの扉とデッドラッチ', '戸当たりと玄関の錠'] : ['Two bolts and three states', 'Handing and hook bolts', 'Toilet doors and deadlatches', 'Door stops and front door locks']);
    const items = sheet.querySelectorAll('.quiz-print-q');
    assert.equal(items.length, 20);
    items.forEach((item, i) => {
      assert.equal(item.id, 'quiz-print-q-' + pad(i + 1));
      assert.equal(item.querySelector('.quiz-print-text').textContent, (lang === 'ja' ? '問' + (i + 1) + '：' : 'Question ' + (i + 1) + ': ') + plain(qs[i].q[k]));
      assert.deepEqual(item.querySelectorAll('.quiz-print-choices li').map(li => li.textContent), qs[i].choices.map((c, j) => (j + 1) + plain(c[k])));
      // The figures of questions 7 and 16 print as well (their own copies).
      assert.equal(item.querySelectorAll('svg.figure').length, i === 6 || i === 15 ? 1 : 0, String(i + 1));
    });
    assert.ok(page.need('quiz-print-fig-07').querySelectorAll('[data-part]').length > 10);
    // The answers: after all the questions, on a page of their own.
    const answers = page.need('quiz-print-answers');
    assert.equal(sheet.children.at(-1), answers);
    assert.equal(page.text('quiz-print-answers-title'), lang === 'ja' ? '答え' : 'Answers');
    const lines = answers.querySelectorAll('.quiz-print-a');
    assert.equal(lines.length, 20);
    lines.forEach((line, i) => {
      const q = qs[i];
      assert.equal(line.querySelector('b').textContent, (lang === 'ja' ? '問' + (i + 1) + '：' : 'Question ' + (i + 1) + ': ') + (q.correct + 1) + plain(q.choices[q.correct][k]));
      assert.equal(line.querySelector('.quiz-print-why').textContent, q.why[k] + (lang === 'ja' ? '（復習：座学' + q.card + '）' : ' (Review: card ' + q.card + ' in the Learn tab)'));
    });
    // What was chosen on screen does not change the sheet.
    const before = sheet.innerHTML;
    page.click('quiz-opt-01-1');
    page.click('quiz-opt-01-0');
    assert.equal(sheet.innerHTML, before);
    assert.deepEqual(copy(page.errors), []);
  }
  const css = read('css/quiz.css');
  // On screen the sheet never shows; in print it takes the place of the quiz.
  assert.match(css, /\n\.quiz-print\{display:none\}/);
  const print = css.slice(css.indexOf('@media print{'));
  assert.match(print, /#panel-quiz>:not\(\.quiz-print\)\{display:none!important\}/);
  assert.match(print, /#panel-quiz \.quiz-print\{display:grid;/);
  assert.match(print, /\.quiz-print-answers\{break-before:page;/);
  assert.match(print, /\.quiz-print-q,\.quiz-print-a\{break-inside:avoid\}/);
});
