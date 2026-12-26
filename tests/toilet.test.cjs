'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot, load, svgIn, copy } = require('./harness.cjs');
const C = require('../core.js');

// The texts of the tab as the specification gives them.
const SPEC = {
  guide: 'トイレの扉の錠を例に、外と内から見比べ、表示錠（ひょうじじょう）を掛けてから非常解錠（ひじょうかいじょう）で外すまでの手順をたどります。ラッチボルトの斜面が押されると何が起きるかも確かめます。',
  groups: ['外と内から見比べる', '表示錠と非常解錠', '斜面に沿って押し込む'],
  titles: ['外側と内側', '表示錠を掛ける', '非常解錠の手順をたどる', '開けたまま表示錠を掛けて閉める', '斜面に沿って押し込む', '非常解錠と、斜面に沿って押し込まれた場合を比べる'],
  leads: [
    // Card 1 tells only the door of the tab above the figure, in two parts:
    // the lock it is drawn with (of this tab only), then the way it opens.
    // The other type and the other places come under the result (places).
    'このタブのトイレの錠には、扉を閉めるだけで掛かるラッチボルトと、内側のつまみで掛ける表示錠が付いています。この表示錠は、つまみで外側のハンドルを動かなくする型です。' +
      'このタブの扉は、個室の中へ開く内開きです。駅などにある、個室が並んだトイレに見られる開き方です。',
    '表示錠は、内側のつまみで掛ける錠です。閉まった扉で、つまみを回します。',
    // 閉じ込め says what it is where it first comes (the handle inside always
    // opens the door), with no example of who; a door that opens inward can
    // be blocked by a person who has collapsed inside.
    '外側の非常解錠の溝やボタンは、外から表示錠を外すためのものです。中で人が倒れたときや、中の人が自分で開けられなくなったとき（閉じ込め）に使います。内開きの扉は、中で倒れた人に当たって開きにくいことがあります。' +
      '溝の型は硬貨などで回し、ボタンの型は細い物で押します。',
    '扉を開けたまま内側のつまみを回し、表示を「使用中」にしてあります。この扉を閉めます。',
    // What force on the bevel pushes the latch bolt in: its direction, in
    // words as in the figure; then what pushes in the figure once the button is pressed (a
    // thin plate in the gap). The bevel is the face that is pushed: what
    // goes in is the latch bolt.
    'ラッチボルトの斜面は、扉を閉めるときに受座の舌に押される面です。内開きの扉では外側を向いています。この斜面が外側から内側へ押されると、ラッチボルトは斜面に沿って扉の中へ押し込まれます。「斜面に沿って押し込む」のボタンを押すと、図の隙間に薄い板が入ってきて、この斜面を押します。',
    '「使用中」の扉を、非常解錠で開けた場合と、ラッチボルトが斜面に沿って押し込まれた場合で比べます。'
  ],
  controls: {
    sides: ['内側を見る', '外側を見る'],
    privacy: 'つまみを回す',
    release: ['溝の型の非常解錠を使う', 'ボタンの型の非常解錠を使う'],
    empty: '扉を閉める',
    push: '斜面に沿って押し込む',
    ways: ['非常解錠で開けた場合', '斜面に沿って押し込まれた場合']
  },
  results: {
    inside: '内側には、ハンドルと、表示錠を掛けるつまみがあります。',
    outside: '外側には、ハンドルと、使用中か空きかを示す表示と、非常解錠の溝かボタンがあります。',
    privacy: '表示が「使用中」に変わり、外からハンドルを操作しても、ラッチボルトは引き込まれなくなりました。',
    // The knob turned back (the same button, pressed again).
    privacyBack: '表示が「空き」に戻り、外からハンドルを操作すると、ラッチボルトが引き込まれるようになりました。',
    groove: '硬貨で溝を回すと表示が「空き」に戻り、ハンドルを操作すると扉が開きました。',
    button: '細い物でボタンを押すと表示が「空き」に戻り、ハンドルを操作すると扉が開きました。',
    empty: 'ラッチボルトは閉めるだけで受座に入るので、中に誰もいないのに外から開けられない扉になりました。',
    push: '斜面が押されてラッチボルトが押し込まれ、表示は「使用中」のままでも扉は開きます。',
    // The scene of card 5 between (push-inswing-retracted).
    pushDuring: '斜面が押されてラッチボルトが押し込まれ、扉はまだ閉まっています。',
    release: '扉が開き、表示は「空き」に戻りました。',
    pushed: '扉は開きましたが、表示は「使用中」のままです。'
  },
  tags: { privacy: '表示錠で施錠（使用中）', release: '空き', privacyBack: '空き' },
  notes: {
    sides: '図の「座」は、ハンドルの根元にある丸い部品です。',
    // The つまみ is a thumbturn, the same kind of part as on a front door.
    thumbturn: '表示錠のつまみは、玄関の錠のサムターン（「デッドボルト」タブ）と同じ種類の部品です。',
    // The person inside can always get out.
    privacy: '表示錠を掛けていても内側のハンドルは動くので、中からは開けられます。',
    empty: '外側の非常解錠で元に戻せます。',
    // Card 5: first the type of privacy lock that a push does not open (as
    // in cards 1 and 6), then that the way a door opens does not guard it.
    pushType: 'つまみで小さなデッドボルトを出す型の表示錠では、デッドボルトに斜面がないので押し込まれず、扉は開きません（6で比べます）。',
    push: '外開きの扉でも、斜面に力がかかればラッチボルトは同じように押し込まれるので、開く向きだけでは守れません（玄関などの扉の守り方は座学11〜15）。',
    // Card 5, last: why the card shows this principle (for guarding a door
    // and for an emergency), and the way the lock manufacturer provides.
    pushWhy: 'このカードでは、防犯（ラッチボルトだけでは錠にならないこと）と緊急時（中の人を助け出すとき）の知識として、この原理を確かめます。外から開けるために錠のメーカーが用意した方法は、非常解錠です（3でたどります）。',
    // First the toilet lock that a push does not open, then the locks of
    // front doors and the like, said to be those: the deadbolt, and the
    // deadlatch (not a part of a toilet lock), which has its lesson cards
    // next to it and holds only when its strike opening fits and the face
    // of the strike holds the guard pin in (座学14).
    ways: 'つまみで小さなデッドボルトを出す型の表示錠では、デッドボルトに斜面がないので押し込まれず、扉は開きません。玄関などの錠でも、デッドボルトで閉まった扉は、同じ理由で開きません。玄関などの錠には、ラッチボルトが斜面に沿って押し込まれないようにガードピンで止めるデッドラッチ（座学11・座学14）もあります。デッドラッチで閉まった扉は、受座の穴が合っていてガードピンが受座の面で押し込まれていれば、斜面を押されても開きません。',
    // Who does what when someone is shut in (the link goes to 座学09).
    shutIn: '中の人が閉じ込められたときは、外にいる人が非常解錠を使います。非常解錠がなければ、自分で開けようとせずに、施設の人など周りに知らせて助けを呼びます（座学09）。'
  },
  // The fold of card 1: how toilet doors open, by place, and why. What a
  // guide recommends is said so; the doors of a row of cubicles mostly open
  // inward (a maker of toilet cubicles says so), first for why, then what
  // still helps. The note names the place, not the number of its row.
  swings: {
    summary: 'トイレの扉の開き方',
    head: ['場所', '開き方', '理由'],
    rows: [
      ['家庭のトイレ', '外開きがすすめられる', '中に置いたスリッパなどに扉が当たらない。中で人が倒れても、扉を外へ開けやすい'],
      ['駅などにある、個室が並んだトイレ', '内開きが多い', '外へ開くと、通り道を歩く人に扉が当たる。中で人が扉にもたれて倒れても、仕切りの上が開いた作りなので、助け出す方法が残る'],
      ['多目的トイレ', '引き戸がすすめられる', '車いすのまま出入りしやすい']
    ],
    note: 'このタブの扉の開き方は、表の「駅などにある、個室が並んだトイレ」と同じ内開きです。'
  },
  compare: {
    // The lock manufacturer's way; its downside ends with what the release
    // means: a privacy lock keeps no one out.
    release: ['錠のメーカーが、外から開けるために用意した方法です。', '表示錠も外れるので、閉め直しても、外から開けられない扉に戻りません。', '非常解錠の仕組みがない錠や、壊れた錠では使えません。硬貨などがあれば外から外せるので、表示錠は防犯のための錠ではありません。'],
    // Pushed in along the bevel: not a way to open the door. Its よい点 says so,
    // and what to do when someone is shut in (card 16 of 座学).
    // The downside says first what goes wrong (the door opened though the
    // privacy lock was set), then why it stays a problem.
    push: ['錠のメーカーが用意した開け方ではなく、表示錠は外れずに、ラッチボルトだけが押し込まれました。', 'この開き方には、よい点はありません。', '表示錠を掛けていても、扉が開いてしまいます。表示錠は掛かったままで表示も「使用中」のままなので、閉め直すと、また外から開けられない扉に戻ります。']
  },
  // The result of a card before its button is pressed.
  idle: 'ボタンを押すと、ここに結果が出ます。',
  moving: '動いています。止まると、ここに結果が出ます。'
};
const CARDS = ['card-toilet-sides', 'card-toilet-privacy', 'card-toilet-release', 'card-toilet-empty', 'card-toilet-push', 'card-toilet-ways'];
// Plain words: no marks of line breaks or ranges, and a link to a lesson
// card (UI.lesson) as its words.
const plain = s => String(s).replace(/\ue002\d{2}\ue003([^\ue004]*)\ue004/g, '$1').replace(/[|\ue000\ue001]/g, '');

// A stand-in for LatchSection that records every section this tab asks for
// (other tabs draw sections too), then draws it with the real module.
function spySection(record) {
  return win => {
    const real = win.LatchSection;
    const spy = Object.assign({}, real, {
      draw(svg, opts) {
        if (/^toilet-/.test(svg.id)) record.push({ id: svg.id, opts: JSON.parse(JSON.stringify(opts)) });
        return real.draw(svg, opts);
      }
    });
    win.LatchSection = Object.freeze(spy);
  };
}
const lastFor = (record, id) => record.filter(r => r.id === id).at(-1);
const row = r => r.opts.rows[0];
const busy = (page, id) => page.attr(id, 'aria-disabled') === 'true';
const word = (page, id) => page.need(id).querySelector('[data-part="window-word"]').textContent;
const has = (page, id, part) => Boolean(page.need(id).querySelector('[data-part="' + part + '"]'));

test('the panel: the guide first, three groups, six numbered cards with one control each, two closed folds', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#toilet' });
    assert.deepEqual(copy(page.errors), []);
    const panel = page.need('panel-toilet');
    assert.equal(page.visible('panel-toilet'), true);
    assert.equal(panel.firstElementChild.className, 'tab-guide');
    const groups = panel.querySelectorAll('section.group');
    assert.deepEqual(groups.map(g => g.id), ['toilet-g1', 'toilet-g2', 'toilet-g3']);
    // The headings of the groups carry no number (only the cards do).
    assert.deepEqual(groups.map(g => g.querySelector('.group-num')), [null, null, null]);
    assert.deepEqual(groups.map(g => g.querySelectorAll('article.card').map(c => c.id)), [CARDS.slice(0, 1), CARDS.slice(1, 4), CARDS.slice(4)]);
    const cards = panel.querySelectorAll('article.card');
    assert.deepEqual(cards.map(c => c.id), CARDS);
    assert.deepEqual(cards.map(c => c.querySelector('.num').textContent), ['1', '2', '3', '4', '5', '6']);
    for (const card of cards) {
      // One control on a card: a set of radio buttons, a main button or a set of buttons.
      assert.equal(card.querySelectorAll('.controls, .btn-row, .radio-row, .names, .slider').length, 1, card.id);
      // Card 2 has the knob and the handle from the front above its section.
      assert.equal(card.querySelectorAll('svg.figure').length, card.id === 'card-toilet-privacy' ? 2 : 1, card.id);
      assert.equal(card.querySelectorAll('.result').length, 1, card.id);
    }
    // Only card 6 compares (結果の説明・よい点・困る点).
    assert.deepEqual(panel.querySelectorAll('.compare').map(c => c.closest('article').id), ['card-toilet-ways']);
    const folds = panel.querySelectorAll('details.fold-box');
    // The fold of how toilet doors open ends card 1; the other two follow the cards.
    assert.deepEqual(folds.map(f => [f.id, f.open]), [['toilet-swings', false], ['toilet-legend', false], ['toilet-simplified', false]]);
    assert.ok(page.need('card-toilet-sides').contains(page.need('toilet-swings')));
    if (lang === 'ja') {
      assert.equal(panel.firstElementChild.textContent, SPEC.guide);
      assert.deepEqual(groups.map(g => g.querySelector('.group-title').textContent), SPEC.groups);
      assert.deepEqual(cards.map(c => c.querySelector('.card-title').textContent), SPEC.titles);
      assert.deepEqual(cards.map(c => c.querySelectorAll('.lead').map(p => p.textContent).join('')), SPEC.leads);
      assert.deepEqual(['toilet-sides-in', 'toilet-sides-out'].map(page.text), SPEC.controls.sides);
      assert.equal(page.text('toilet-privacy-go'), SPEC.controls.privacy);
      assert.deepEqual(['toilet-release-groove', 'toilet-release-button'].map(page.text), SPEC.controls.release);
      assert.equal(page.text('toilet-empty-go'), SPEC.controls.empty);
      assert.equal(page.text('toilet-push-go'), SPEC.controls.push);
      assert.deepEqual(['toilet-ways-release', 'toilet-ways-push'].map(page.text), SPEC.controls.ways);
      assert.deepEqual(folds.map(f => page.text(f.id + '-summary')), [SPEC.swings.summary, '図の見方（線と模様）', 'この図で簡単にした所']);
      // The fixed lines under the results.
      // Then the other type of privacy lock and the other places, right
      // above the fold of how toilet doors open.
      assert.deepEqual(page.need('card-toilet-sides').querySelectorAll(':scope > .note').map(n => n.textContent), [SPEC.notes.sides, SPEC.notes.thumbturn,
        '個室が並んだトイレには、ラッチボルトがなく、つまみで小さなデッドボルトを出す型の表示錠もあります。5のように押されても、この型ではデッドボルトに斜面がないので押し込まれず、扉は開きません（6で比べます）。このタブでは、ラッチボルトの動きを見るために、ハンドルとラッチボルトの付いた型を描いています。', '家庭のトイレでは外開きが、多目的トイレでは引き戸がすすめられています。場所による違いは、下の「トイレの扉の開き方」の表で比べられます。']);
      assert.equal(page.need('card-toilet-empty').querySelector('.note').textContent, SPEC.notes.empty);
      assert.equal(page.need('card-toilet-privacy').querySelector('.note').textContent, SPEC.notes.privacy);
      // Card 5: the type of privacy lock that a push does not open, first;
      // why the card shows the principle, last.
      assert.deepEqual(page.need('card-toilet-push').querySelectorAll(':scope > .note').map(n => n.textContent), [SPEC.notes.pushType, SPEC.notes.push, SPEC.notes.pushWhy]);
      assert.equal(page.need('card-toilet-ways').querySelector('.note').textContent, SPEC.notes.ways);
      // The fixed line of card 6 follows 結果の説明・よい点・困る点, so that
      // it does not split the result from them.
      const kids = page.need('card-toilet-ways').children.map(n => n.className.split(' ')[0]);
      assert.ok(kids.indexOf('note') > kids.indexOf('compare'), kids.join(','));
      // The numbers of the lesson cards are links (they never break inside).
      assert.equal(page.need('card-toilet-push').querySelector('.note .nowrap').textContent, '座学11〜15');
      assert.equal(page.need('card-toilet-push').querySelector('.note a.lesson-link').getAttribute('data-lesson'), '11');
      assert.equal(page.need('card-toilet-ways').querySelector('.note a.lesson-link').getAttribute('data-lesson'), '11');
    }
  }
});

test('the texts of the results, tags and comparisons are those of the specification, one sentence each', () => {
  const page = boot({ lang: 'ja' });
  const T = page.window.LatchToiletTab.TEXT;
  const ja = pair => plain(pair[0]);
  assert.equal(ja(T.sides.results.inside), SPEC.results.inside);
  assert.equal(ja(T.sides.results.outside), SPEC.results.outside);
  assert.equal(ja(T.privacy.result), SPEC.results.privacy);
  assert.equal(ja(T.privacy.back.result), SPEC.results.privacyBack);
  assert.equal(ja(T.privacy.back.tag), SPEC.tags.privacyBack);
  assert.equal(ja(T.release.results.groove), SPEC.results.groove);
  assert.equal(ja(T.release.results.button), SPEC.results.button);
  assert.equal(ja(T.empty.result), SPEC.results.empty);
  assert.equal(ja(T.push.result), SPEC.results.push);
  assert.equal(ja(T.ways.results.release), SPEC.results.release);
  assert.equal(ja(T.ways.results.push), SPEC.results.pushed);
  assert.equal(ja(T.privacy.tag), SPEC.tags.privacy);
  assert.equal(ja(T.release.tag), SPEC.tags.release);
  for (const kind of ['release', 'push']) {
    const set = T.ways.compare[kind];
    assert.deepEqual([set.explain, set.pro, set.con].map(ja), SPEC.compare[kind]);
  }
  assert.equal(ja(T.empty.note), SPEC.notes.empty);
  assert.equal(ja(T.privacy.note), SPEC.notes.privacy);
  assert.deepEqual(Array.from(T.push.note, ja), [SPEC.notes.pushType, SPEC.notes.push, SPEC.notes.pushWhy]);
  assert.equal(ja(T.ways.note), SPEC.notes.ways);
  const results = [T.sides.results.inside, T.sides.results.outside, T.privacy.result, T.privacy.back.result, T.release.results.groove, T.release.results.button,
    T.empty.result, T.push.result, T.ways.results.release, T.ways.results.push];
  for (const pair of results) {
    assert.equal((pair[0].match(/。/g) || []).length, 1, pair[0]);
    assert.ok(pair[0].endsWith('。'), pair[0]);
    assert.equal((pair[1].match(/[.!?](?=\s|$)/g) || []).length, 1, pair[1]);
    assert.doesNotMatch(pair[1], /[ぁ-んァ-ヶ一-龠々ー、。「」（）]/);
  }
  // In English the two buttons of card 3 stay on one row at 320px, so that
  // its figure and its result fit on a 320 x 568 screen together.
  assert.ok(plain(T.release.groove[1]).length + plain(T.release.button[1]).length <= 24);
});

test('the style sheet of the tab: only its own rules, sizes by class, nothing from outside', () => {
  const css = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'css', 'toilet.css'), 'utf8');
  const rules = css.replace(/\/\*[\s\S]*?\*\//g, '').split('}').map(r => r.trim()).filter(Boolean);
  assert.ok(rules.length >= 2);
  for (const rule of rules) {
    // A rule inside a media query starts with the query (the fold of card 1
    // shows one of its two tables from 600px).
    const parts = rule.split('{').slice(0, -1).filter(part => !/^@media\b/.test(part.trim()));
    for (const selector of parts.join(',').split(',')) assert.match(selector.trim(), /^#panel-toilet\b|^\.toilet-/, selector);
  }
  assert.match(css, /\.toilet-swings-wide\{display:none\}\s*@media\(min-width:600px\)\{\s*\.toilet-swings-stack\{display:none\}\s*\.toilet-swings-wide\{display:block\}\s*\}/);
  assert.match(css, /#panel-toilet \.card>\.stage\.toilet-face\{max-width:\d+px\}/);
  assert.match(css, /#panel-toilet \.card>\.stage\.toilet-cut\{max-width:\d+px\}/);
  assert.doesNotMatch(css, /@import|url\(|!important/);
});

test('card 1: the inside and the outside, by a press or the arrow keys; the figure shows that side', () => {
  const page = boot({ lang: 'ja', hash: '#toilet' });
  const fig = page.need('toilet-sides-fig');
  assert.equal(page.attr('toilet-sides-in', 'aria-checked'), 'true');
  assert.equal(page.text('toilet-sides-result-text'), SPEC.results.inside);
  assert.equal(fig.getAttribute('data-view'), 'inside');
  assert.ok(fig.querySelector('[data-side="room"] [data-part="knob"]'));
  assert.equal(fig.querySelector('[data-side="outside"]'), null);
  page.click('toilet-sides-out');
  assert.equal(page.attr('toilet-sides-out', 'aria-checked'), 'true');
  assert.equal(page.text('toilet-sides-result-text'), SPEC.results.outside);
  assert.equal(fig.getAttribute('data-view'), 'outside');
  assert.equal(word(page, 'toilet-sides-fig'), '空き');
  // Both kinds of release, side by side and named.
  assert.deepEqual(fig.querySelectorAll('[data-part="release-type"]').map(b => b.getAttribute('data-kind')), ['groove', 'button']);
  assert.deepEqual(fig.querySelectorAll('[data-part="release-type"] text').map(t => t.textContent), ['溝の型', 'ボタンの型']);
  page.key('toilet-sides-out', 'ArrowLeft');
  assert.equal(page.attr('toilet-sides-in', 'aria-checked'), 'true');
  assert.equal(page.active.id, 'toilet-sides-in');
  assert.equal(fig.getAttribute('data-view'), 'inside');
  page.key('toilet-sides-in', 'End');
  assert.equal(page.text('toilet-sides-result-text'), SPEC.results.outside);
  assert.equal(page.text('toilet-sides-result-tag'), '');
  assert.deepEqual(copy(page.errors), []);
  assert.deepEqual(copy(page.writes), []);
});

test('card 2: turning the knob sets the privacy lock; the button then says つまみを逆に回す', () => {
  const record = [];
  const page = boot({ lang: 'ja', hash: '#toilet', inject: spySection(record) });
  const first = lastFor(record, 'toilet-privacy-fig');
  assert.deepEqual([row(first).gap, row(first).latch, row(first).marks.privacy], [0, 1, ['空き', 'Vacant']]);
  assert.equal(page.text('toilet-privacy-result-text'), SPEC.idle);
  assert.equal(page.need('toilet-privacy-result-tag').hidden, true);
  // Above the section, the knob stands upright and the handle outside moves.
  const strip = page.need('toilet-privacy-strip');
  const knobTurn = () => strip.querySelector('[data-part="knob"]').getAttribute('transform');
  assert.match(knobTurn(), /^rotate\(0 /);
  assert.equal(strip.querySelector('[data-part="handle-still"]') === null, true);
  page.click('toilet-privacy-go');
  // The knob turns first; the button waits, and the result comes at the
  // end. Meanwhile the result says that it moves, and is not read aloud.
  assert.equal(page.text('toilet-privacy-go-why'), '動いている間は押せません。');
  assert.equal(page.text('toilet-privacy-result-text'), SPEC.moving);
  assert.equal(page.attr('toilet-privacy-result-live', 'aria-live'), 'off');
  page.tick(300);
  const half = Number(/^rotate\(([\d.]+)/.exec(knobTurn())[1]);
  assert.ok(half > 0 && half < 90, String(half));
  page.settle();
  assert.equal(page.attr('toilet-privacy-result-live', 'aria-live'), 'polite');
  assert.match(knobTurn(), /^rotate\(90 /);
  assert.equal(strip.querySelector('[data-part="handle-still"] text').textContent, '動かない');
  assert.equal(strip.getAttribute('data-locked'), 'true');
  assert.deepEqual(row(lastFor(record, 'toilet-privacy-fig')).marks.privacy, ['使用中', 'Occupied']);
  assert.equal(page.text('toilet-privacy-result-text'), SPEC.results.privacy);
  assert.equal(page.text('toilet-privacy-result-tag'), SPEC.tags.privacy);
  // Not 最初に戻す: the knob is turned back (what that does:
  // tests/toilet-knob.test.cjs).
  assert.equal(page.text('toilet-privacy-go'), 'つまみを逆に回す');
  assert.deepEqual(copy(page.errors), []);
});

test('card 3: each release runs its two steps from 「使用中」, and the buttons wait while it moves', () => {
  const page = boot({ lang: 'ja', hash: '#toilet' });
  const id = 'toilet-release-fig';
  // At first: both types, 「使用中」, no step yet.
  assert.deepEqual(page.need(id).querySelectorAll('[data-part="release-type"]').map(b => b.getAttribute('data-kind')), ['groove', 'button']);
  assert.deepEqual(page.need(id).querySelectorAll('[data-part="window-word"]').map(t => t.textContent), ['使用中', '使用中']);
  page.click('toilet-release-groove');
  assert.equal(page.attr('toilet-release-groove', 'aria-pressed'), 'true');
  assert.equal(page.attr('toilet-release-button', 'aria-pressed'), 'false');
  assert.ok(busy(page, 'toilet-release-groove') && busy(page, 'toilet-release-button'));
  assert.equal(page.text('toilet-release-pick-why'), '動いている間は押せません。');
  assert.equal(page.text('toilet-release-result-text'), SPEC.moving);
  assert.equal(page.attr('toilet-release-result-live', 'aria-live'), 'off');
  page.tick(400);
  // Step 1: the coin turns the groove; the window still says 「使用中」.
  assert.ok(has(page, id, 'step-1') && has(page, id, 'coin'));
  assert.equal(has(page, id, 'step-2'), false);
  assert.equal(word(page, id), '使用中');
  const turning = Number(page.need(id).querySelector('[data-part="slot"]').getAttribute('transform').match(/rotate\(([-\d.]+)/)[1]);
  assert.ok(turning > 0 && turning < 90, String(turning));
  // A press while it moves does nothing.
  page.click('toilet-release-button');
  assert.equal(page.attr('toilet-release-groove', 'aria-pressed'), 'true');
  page.tick(700);
  assert.equal(word(page, id), '空き');
  page.settle();
  assert.ok(has(page, id, 'step-2') && has(page, id, 'opened'));
  assert.equal(page.need(id).querySelector('[data-part="handle"]').getAttribute('data-turn'), '1');
  assert.deepEqual(page.need(id).querySelectorAll('[data-tag] text').map(t => t.textContent), ['外側', '手順1', '手順2', '扉が開く']);
  assert.equal(page.text('toilet-release-result-text'), SPEC.results.groove);
  assert.equal(page.text('toilet-release-result-tag'), SPEC.tags.release);
  assert.equal(busy(page, 'toilet-release-groove'), false);
  assert.equal(page.text('toilet-release-pick-why'), '');
  // The other type starts again from 「使用中」, and so does the result
  // (as before the first press: no tag of 空き).
  page.click('toilet-release-button');
  assert.equal(word(page, id), '使用中');
  assert.equal(has(page, id, 'step-2'), false);
  assert.equal(page.text('toilet-release-result-text'), SPEC.moving);
  assert.equal(page.need('toilet-release-result-tag').hidden, true);
  assert.equal(page.attr('toilet-release-result-live', 'aria-live'), 'off');
  page.tick(500);
  assert.ok(has(page, id, 'thin-object') && has(page, id, 'release-button'));
  page.settle();
  assert.equal(page.need(id).querySelector('[data-part="release-button"]').getAttribute('data-pressed'), 'true');
  assert.equal(page.text('toilet-release-result-text'), SPEC.results.button);
  assert.equal(page.attr('toilet-release-button', 'aria-pressed'), 'true');
  assert.equal(page.attr('toilet-release-groove', 'aria-pressed'), 'false');
  assert.deepEqual(copy(page.errors), []);
});

test('card 4: closing the open door with 「使用中」 set: the lip pushes the latch bolt in, then it goes into the strike', () => {
  const record = [];
  const page = boot({ lang: 'ja', hash: '#toilet', inject: spySection(record) });
  const id = 'toilet-empty-fig';
  const start = row(lastFor(record, id));
  assert.deepEqual([start.gap, start.latch, start.marks.closing, start.marks.privacy[0]], [0.9, 1, true, '使用中']);
  const before = record.length;
  page.click('toilet-empty-go');
  assert.equal(busy(page, 'toilet-empty-go'), true);
  assert.equal(page.text('toilet-empty-go-why'), '動いている間は押せません。');
  page.settle();
  const frames = record.slice(before).filter(r => r.id === id).map(row);
  // On the way the door was closing and the latch bolt was pushed in.
  assert.ok(frames.some(f => f.gap > 0 && f.gap < 0.9 && f.latch < 0.5));
  assert.ok(frames.every(f => f.marks.privacy[0] === '使用中'));
  const gaps = frames.map(f => f.gap);
  assert.ok(gaps.every((g, i) => i === 0 || g <= gaps[i - 1]), 'the door only moves toward shut');
  const end = frames.at(-1);
  assert.deepEqual([end.gap, end.latch, end.marks.closing], [0, 1, false]);
  assert.equal(page.text('toilet-empty-result-text'), SPEC.results.empty);
  assert.equal(page.need('toilet-empty-result-tag').hidden, true);
  assert.equal(page.text('toilet-empty-go'), '最初に戻す');
  page.click('toilet-empty-go');
  assert.deepEqual([row(lastFor(record, id)).gap, row(lastFor(record, id)).marks.closing], [0.9, true]);
  assert.equal(page.text('toilet-empty-result-text'), SPEC.idle);
  assert.equal(page.text('toilet-empty-go'), SPEC.controls.empty);
  assert.deepEqual(copy(page.errors), []);
});

test('card 5: a push on the bevel pushes the latch bolt in and the door opens, still 「使用中」', () => {
  const record = [];
  const page = boot({ lang: 'ja', hash: '#toilet', inject: spySection(record) });
  const id = 'toilet-push-fig';
  // Before the push: no plate.
  assert.deepEqual([row(lastFor(record, id)).marks.force, row(lastFor(record, id)).marks.insert], [null, null]);
  const before = record.length;
  page.click('toilet-push-go');
  page.tick(200);
  // First the plate comes into the gap: the door shut, the latch bolt out.
  let now = row(lastFor(record, id));
  assert.deepEqual([now.marks.force, now.gap, now.latch], ['side', 0, 1]);
  assert.ok(now.marks.insert > 0 && now.marks.insert < 1, String(now.marks.insert));
  page.settle();
  const frames = record.slice(before).filter(r => r.id === id).map(row);
  // The plate reaches the bevel before the latch bolt moves, and the latch
  // bolt goes in before the door moves.
  const pushed = frames.findIndex(f => f.latch < 1);
  assert.ok(pushed > 0 && frames[pushed - 1].marks.insert === 1 && frames.slice(pushed).every(f => f.marks.insert === 1));
  const moved = frames.findIndex(f => f.gap > 0);
  assert.ok(moved > pushed && frames[moved - 1].latch <= 0.31);
  const end = frames.at(-1);
  assert.deepEqual([end.gap, end.latch, end.marks.force, end.marks.insert, end.marks.privacy[0]], [0.55, 0.3, 'side', 1, '使用中']);
  // Once the door has stopped: the tag 扉が開いた, and the names laid out for
  // the end (while it moved they stayed where they were at the start).
  assert.equal(end.marks.openedTag, '扉が開いた');
  assert.equal(end.nameAt, null);
  assert.ok(frames.slice(0, -1).every(f => !f.marks.openedTag && f.nameAt && f.nameAt.gap === 0 && f.nameAt.latch === 1));
  assert.equal(page.text('toilet-push-result-text'), SPEC.results.push);
  assert.equal(page.text('toilet-push-go'), '最初に戻す');
  page.click('toilet-push-go');
  assert.equal(row(lastFor(record, id)).marks.force, null);
  assert.equal(page.text('toilet-push-result-text'), SPEC.idle);
  assert.deepEqual(copy(page.errors), []);
});

test('card 6: the emergency release takes 「使用中」 off, a push leaves it; each shows its comparison', () => {
  const record = [];
  const page = boot({ lang: 'ja', hash: '#toilet', inject: spySection(record) });
  const id = 'toilet-ways-fig';
  for (const name of ['explain', 'pro', 'con']) assert.equal(page.need('toilet-ways-compare-' + name + '-row').hidden, true);
  assert.equal(page.text('toilet-ways-result-text'), SPEC.idle);
  assert.ok(page.need('toilet-ways-compare').classList.contains('is-idle'));
  page.click('toilet-ways-release');
  assert.ok(busy(page, 'toilet-ways-release') && busy(page, 'toilet-ways-push'));
  page.settle();
  let end = row(lastFor(record, id));
  // The handle draws the latch bolt all the way in (its tip at the face of
  // the faceplate); a push moves it only as far as the door needs.
  assert.deepEqual([end.gap, end.latch, end.marks.force, end.marks.privacy[0], end.marks.openedTag], [0.55, 0, null, '空き', '扉が開いた']);
  assert.equal(page.text('toilet-ways-result-text'), SPEC.results.release);
  assert.deepEqual(['explain', 'pro', 'con'].map(n => page.text('toilet-ways-compare-' + n)), SPEC.compare.release);
  assert.equal(page.attr('toilet-ways-release', 'aria-pressed'), 'true');
  page.click('toilet-ways-push');
  // It starts again from the shut 「使用中」 door.
  page.tick(16);
  assert.equal(row(lastFor(record, id)).marks.privacy[0], '使用中');
  assert.equal(page.text('toilet-ways-result-text'), SPEC.moving);
  assert.equal(page.attr('toilet-ways-result-live', 'aria-live'), 'off');
  // While it moves, the room of the comparison says what comes there (not an empty box).
  assert.ok(page.need('toilet-ways-compare').classList.contains('is-moving'));
  assert.equal(page.need('toilet-ways-compare-moving').hidden, false);
  assert.equal(page.text('toilet-ways-compare-moving'), '動きが止まると、ここに結果の説明・よい点・困る点が出ます。');
  page.settle();
  end = row(lastFor(record, id));
  assert.deepEqual([end.gap, end.latch, end.marks.force, end.marks.privacy[0], end.marks.openedTag], [0.55, 0.3, 'side', '使用中', '扉が開いた']);
  assert.equal(page.text('toilet-ways-result-text'), SPEC.results.pushed);
  assert.deepEqual(['explain', 'pro', 'con'].map(n => page.text('toilet-ways-compare-' + n)), SPEC.compare.push);
  assert.equal(page.need('toilet-ways-compare-moving').hidden, true);
  assert.equal(page.need('toilet-ways-compare').classList.contains('is-moving'), false);
  assert.equal(page.attr('toilet-ways-push', 'aria-pressed'), 'true');
  assert.equal(busy(page, 'toilet-ways-push'), false);
  // The boxes hold every text they can show, so their height never changes.
  assert.deepEqual(page.need('toilet-ways-result').querySelectorAll('.result-sizer .result-text').map(p => p.textContent), [SPEC.idle, SPEC.results.release, SPEC.results.pushed, SPEC.moving]);
  assert.equal(page.need('toilet-ways-compare').classList.contains('is-idle'), false);
  assert.equal(page.need('toilet-ways-compare').querySelectorAll('.compare-sizer .compare-variant').length, 2);
  assert.deepEqual(copy(page.errors), []);
});

test('reduced motion: every card goes straight to its end, with no frame in between', () => {
  const record = [];
  const page = boot({ lang: 'ja', hash: '#toilet', reduce: true, inject: spySection(record) });
  for (const [button, id] of [['toilet-empty-go', 'toilet-empty-fig'], ['toilet-push-go', 'toilet-push-fig'], ['toilet-ways-push', 'toilet-ways-fig'], ['toilet-ways-release', 'toilet-ways-fig']]) {
    const before = record.length;
    page.click(button);
    const drawn = record.slice(before).filter(r => r.id === id);
    assert.equal(drawn.length, 1, button);
    assert.equal(page.pending.frames, 0, button);
    assert.equal(busy(page, button), false, button);
  }
  assert.equal(page.text('toilet-empty-result-text'), SPEC.results.empty);
  assert.equal(page.text('toilet-push-result-text'), SPEC.results.push);
  assert.equal(page.text('toilet-ways-result-text'), SPEC.results.release);
  page.click('toilet-release-button');
  assert.equal(page.pending.frames, 0);
  assert.ok(has(page, 'toilet-release-fig', 'opened'));
  assert.equal(word(page, 'toilet-release-fig'), '空き');
  assert.equal(page.text('toilet-release-result-text'), SPEC.results.button);
  assert.deepEqual(copy(page.errors), []);
});

const SCENE_STATE = {
  'toilet-inside': page => { assert.equal(page.attr('toilet-sides-in', 'aria-checked'), 'true'); assert.equal(page.attr('toilet-sides-fig', 'data-view'), 'inside'); },
  'toilet-outside': page => { assert.equal(page.attr('toilet-sides-out', 'aria-checked'), 'true'); assert.equal(page.attr('toilet-sides-fig', 'data-view'), 'outside'); },
  // The fold of card 1 (how toilet doors open), open: the table itself.
  'toilet-swings-table': page => { assert.equal(page.need('toilet-swings').open, true); },
  'privacy-locked': (page, rec) => {
    assert.equal(page.text('toilet-privacy-result-text'), SPEC.results.privacy);
    assert.equal(page.text('toilet-privacy-result-tag'), SPEC.tags.privacy);
    assert.equal(row(lastFor(rec, 'toilet-privacy-fig')).marks.privacy[0], '使用中');
  },
  'emergency-groove': page => {
    assert.equal(page.attr('toilet-release-groove', 'aria-pressed'), 'true');
    assert.equal(page.text('toilet-release-result-text'), SPEC.results.groove);
    assert.ok(has(page, 'toilet-release-fig', 'release-groove') && has(page, 'toilet-release-fig', 'coin') && has(page, 'toilet-release-fig', 'opened'));
  },
  'emergency-button': page => {
    assert.equal(page.attr('toilet-release-button', 'aria-pressed'), 'true');
    assert.equal(page.text('toilet-release-result-text'), SPEC.results.button);
    assert.ok(has(page, 'toilet-release-fig', 'release-button') && has(page, 'toilet-release-fig', 'thin-object') && has(page, 'toilet-release-fig', 'opened'));
  },
  'locked-empty': (page, rec) => {
    assert.equal(page.text('toilet-empty-result-text'), SPEC.results.empty);
    const r = row(lastFor(rec, 'toilet-empty-fig'));
    assert.deepEqual([r.gap, r.latch, r.marks.privacy[0]], [0, 1, '使用中']);
  },
  'push-inswing': (page, rec) => {
    assert.equal(page.text('toilet-push-result-text'), SPEC.results.push);
    const r = row(lastFor(rec, 'toilet-push-fig'));
    assert.deepEqual([r.marks.force, r.marks.privacy[0], r.swing], ['side', '使用中', 'in']);
  },
  // The frame between: the latch bolt in, the door still shut.
  'push-inswing-retracted': (page, rec) => {
    assert.equal(page.text('toilet-push-result-text'), SPEC.results.pushDuring);
    const r = row(lastFor(rec, 'toilet-push-fig'));
    assert.deepEqual([r.gap, r.latch, r.marks.force, r.marks.privacy[0], r.marks.opened, r.marks.openedTag], [0, 0.3, 'side', '使用中', false, null]);
    assert.equal(page.text('toilet-push-go'), '斜面に沿って押し込む');
  },
  'two-ways-emergency': (page, rec) => {
    assert.equal(page.text('toilet-ways-result-text'), SPEC.results.release);
    assert.equal(page.text('toilet-ways-compare-explain'), SPEC.compare.release[0]);
    assert.deepEqual([row(lastFor(rec, 'toilet-ways-fig')).marks.privacy[0], row(lastFor(rec, 'toilet-ways-fig')).marks.force], ['空き', null]);
  },
  'two-ways-push': (page, rec) => {
    assert.equal(page.text('toilet-ways-result-text'), SPEC.results.pushed);
    assert.equal(page.text('toilet-ways-compare-con'), SPEC.compare.push[2]);
    assert.deepEqual([row(lastFor(rec, 'toilet-ways-fig')).marks.privacy[0], row(lastFor(rec, 'toilet-ways-fig')).marks.force], ['使用中', 'side']);
  }
};
// The first states (the links of the round numbers): as the page opens,
// the result asking for a button and nothing chosen.
for (const card of ['privacy', 'release', 'empty', 'push', 'ways']) {
  SCENE_STATE['toilet-' + card + '-start'] = page => {
    assert.equal(page.text('toilet-' + card + '-result-text'), SPEC.idle, card);
    assert.equal(page.need('card-toilet-' + card).querySelectorAll('[aria-pressed="true"]').length, 0, card);
  };
}

test('scenes: every name opens this tab, shows its card with the figure marked, in the state it stops in', () => {
  // The fold of the legend is opened by the page (cardlink.test.cjs).
  const own = C.SCENES.toilet.filter(n => !C.legendFold(n));
  assert.deepEqual(Object.keys(SCENE_STATE).sort(), own.slice().sort());
  for (const name of own) {
    assert.equal(C.sceneTab(name), 'toilet');
    for (const how of ['load', 'hashchange']) {
      const rec = [];
      const page = how === 'load' ? boot({ lang: 'ja', hash: '#' + name, inject: spySection(rec) }) : boot({ lang: 'ja', inject: spySection(rec) });
      if (how === 'hashchange') page.hash('#' + name);
      assert.equal(page.attr('tab-toilet', 'aria-selected'), 'true', name);
      assert.equal(page.visible('panel-toilet'), true, name);
      const card = page.scrolled.at(-1).id;
      if (name === 'toilet-swings-table') {
        // A fold: put under the tabs, its summary takes the focus, and no
        // figure is marked.
        assert.equal(card, 'toilet-swings', name);
        assert.equal(page.active.id, 'toilet-swings-summary', name);
        assert.equal(page.document.querySelectorAll('.is-scene-target').length, 0, name);
      } else {
        assert.ok(CARDS.includes(card), name + ' ' + card);
        assert.equal(page.active.id, card + '-head', name);
        // The figure of the card (the section in card 2, not the strip above it).
        const target = page.need(card.replace(/^card-/, '') + '-fig');
        assert.ok(target.classList.contains('is-scene-target'), name);
      }
      SCENE_STATE[name](page, rec);
      // Shown at once: nothing moves.
      assert.equal(page.pending.frames, 0, name);
      assert.deepEqual(copy(page.errors), [], name);
    }
  }
  // A scene ends a movement that is running on another card.
  const page = boot({ lang: 'ja', hash: '#toilet' });
  page.click('toilet-empty-go');
  page.tick(100);
  page.hash('#push-inswing');
  assert.equal(page.text('toilet-empty-result-text'), SPEC.results.empty);
  assert.equal(page.text('toilet-empty-go'), '最初に戻す');
  assert.equal(page.text('toilet-push-result-text'), SPEC.results.push);
});

test('the state stays through a change of language and of tab; nothing is saved', () => {
  const page = boot({ lang: 'ja', hash: '#toilet' });
  page.click('toilet-sides-out');
  page.click('toilet-privacy-go');
  page.click('toilet-release-groove');
  page.settle();
  page.click('toilet-ways-push');
  page.tick(200);
  page.toggle('toilet-legend', true);
  assert.deepEqual(copy(page.writes), []);
  // Switching the language ends the movement of card 6 at its last state.
  page.click('language');
  assert.equal(page.document.documentElement.lang, 'en');
  assert.equal(page.attr('toilet-sides-out', 'aria-checked'), 'true');
  assert.equal(page.attr('toilet-sides-fig', 'data-view'), 'outside');
  assert.equal(page.text('toilet-sides-result-text'), 'The outside has a handle, an indicator that shows “Occupied” or “Vacant”, and a slot or a button for the emergency release.');
  assert.equal(page.text('toilet-privacy-go'), 'Turn the thumbturn back');
  assert.equal(page.text('toilet-privacy-result-tag'), 'Privacy lock set (Occupied)');
  assert.equal(page.attr('toilet-release-groove', 'aria-pressed'), 'true');
  assert.equal(word(page, 'toilet-release-fig'), 'Vacant');
  assert.equal(page.attr('toilet-ways-push', 'aria-pressed'), 'true');
  assert.equal(page.text('toilet-ways-result-text'), 'The door opened, but the indicator still shows “Occupied”.');
  assert.equal(page.visible('toilet-ways-compare-pro'), true);
  assert.equal(page.need('toilet-legend').open, true);
  assert.equal(page.need('toilet-simplified').open, false);
  assert.equal(page.pending.frames, 0);
  assert.deepEqual(copy(page.writes), [['latch-and-deadbolt-lang', 'en']]);
  // Leaving the window does not stop a movement here (nothing is dragged);
  // a change of tab ends it at its last state.
  page.click('toilet-push-go');
  page.winEvent('blur');
  assert.equal(busy(page, 'toilet-push-go'), true);
  page.click('tab-learn');
  assert.equal(busy(page, 'toilet-push-go'), false);
  assert.equal(page.text('toilet-push-go'), 'Start over');
  assert.equal(page.text('toilet-push-result-text'), 'The force on the bevel pushes the latch bolt in, so the door opens even though the indicator still shows “Occupied”.');
  assert.deepEqual(copy(page.errors), []);
});

test('the sections: a door that opens inward, cut at the latch bolt, close round it; the push only as a plate in the gap, in cards 5 and 6', () => {
  const record = [];
  const page = boot({ lang: 'ja', hash: '#toilet', inject: spySection(record) });
  page.click('toilet-privacy-go');
  for (const id of ['toilet-empty-go', 'toilet-push-go', 'toilet-ways-release', 'toilet-ways-push']) { page.click(id); page.settle(); }
  assert.ok(record.length > 20);
  const ids = new Set(record.map(r => r.id));
  assert.deepEqual([...ids].sort(), ['toilet-empty-fig', 'toilet-privacy-fig', 'toilet-push-fig', 'toilet-ways-fig']);
  for (const { id, opts } of record) {
    assert.equal(opts.lang, 'ja');
    assert.equal(opts.view, 'latch', id);
    assert.equal(opts.frame, true, id);
    assert.equal(opts.rows.length, 1, id);
    const r = opts.rows[0];
    assert.deepEqual([r.cut, r.swing, r.mount, r.pin, r.strike, r.deadbolt], ['latch', 'in', 'correct', 'none', 'fit', 0], id);
    assert.ok(r.gap >= 0 && r.gap <= 0.9 && r.latch >= 0 && r.latch <= 1, id);
    // While the door moves, the names keep the pose it started from.
    assert.ok(r.nameAt === null || (r.nameAt.gap === 0.9 && id === 'toilet-empty-fig') || (r.nameAt.gap === 0 && id !== 'toilet-empty-fig'), id);
    // Never a finger, a link, a viewer or tags: only the indicator, the
    // closing arrow, the plate of a push on the bevel (and how far it has
    // come into the gap), where the door was shut once it has opened, and
    // at the end of cards 5 and 6 the tag 扉が開いた and the name of those
    // fine dots (開く前の扉の位置).
    assert.deepEqual(Object.keys(r.marks).sort(), ['beforeTag', 'closing', 'force', 'insert', 'opened', 'openedTag', 'privacy'], id);
    assert.ok(r.marks.openedTag === null || (r.marks.openedTag === '扉が開いた' && ['toilet-push-fig', 'toilet-ways-fig'].includes(id) && r.gap === 0.55), id);
    assert.ok(r.marks.openedTag === null ? r.marks.beforeTag === null : r.marks.beforeTag === '開く前の扉の位置', id);
    assert.ok(r.marks.force === null || r.marks.force === 'side', id);
    if (r.marks.force) assert.ok(['toilet-push-fig', 'toilet-ways-fig'].includes(id), id);
    // The plate is on its way in only while the door is shut and the latch
    // bolt is all the way out; without a push there is no plate.
    assert.ok(r.marks.force ? r.marks.insert >= 0 && r.marks.insert <= 1 : r.marks.insert === null, id);
    if (r.marks.force && r.marks.insert < 1) assert.deepEqual([r.gap, r.latch], [0, 1], id);
    assert.ok([['使用中', 'Occupied'], ['空き', 'Vacant']].some(p => p[0] === r.marks.privacy[0] && p[1] === r.marks.privacy[1]), id);
    assert.ok(opts.title && opts.desc, id);
    assert.doesNotMatch(opts.title + opts.desc, /ドア|[^戸]枠/);
    // This tab says 外側 and 内側 (個室の中) for the two sides.
    assert.deepEqual(opts.sides, { outside: '外側', room: '内側（個室の中）' }, id);
  }
  assert.deepEqual(copy(page.errors), []);
});

test('the closing of card 4 follows the shared sizes: the bolt meets the lip, rides the strike, springs out when shut', () => {
  const page = boot({ lang: 'ja' });
  const at = page.window.LatchToiletTab.latchAt;
  const M = C.MODEL;
  assert.equal(at(0.9), 1);
  assert.equal(at(0), 1);
  // While it slides along the face of the strike, the bolt is out just as
  // far as the gap between the faceplate and the strike.
  for (const gap of [0.05, 0.2, 0.34]) assert.ok(Math.abs(at(gap) * M.latchOut - M.gap) < 0.006, String(gap));
  let last = 1;
  for (let gap = 0.9; gap >= 0.35; gap -= 0.01) { const v = at(gap); assert.ok(v <= last + 1e-9, String(gap)); last = v; }
  assert.ok(at(0.6) < 1 && at(0.6) > at(0.4));
});

test('F5 (drawFaces): parts, sides, the size of the text, no marker, readable in black and white', () => {
  const win = load(['core.js', 'draw.js', 'ui.js', 'solid.js', 'section.js', 'toilet.js']);
  const T = win.LatchToiletTab, D = win.LatchDiagrams;
  let count = 0;
  const draw = opts => T.drawFaces(svgIn(win, 'face-test-' + (++count)), opts);
  const texts = svg => svg.querySelectorAll('text').map(t => t.textContent);
  const parts = svg => new Set(svg.querySelectorAll('[data-part]').map(n => n.getAttribute('data-part')));
  const minSize = svg => Math.min(...svg.querySelectorAll('text').map(t => Number(t.getAttribute('font-size'))));
  const views = [
    { side: 'outside' }, { side: 'inside' }, { side: 'both' }, { side: 'outside', release: 'groove', privacy: 'occupied' },
    { side: 'outside', close: true, privacy: 'occupied' },
    { side: 'outside', close: true, release: 'groove', privacy: 'vacant', step: 2, act: 1, lever: 1, opened: true },
    { side: 'outside', close: true, release: 'button', privacy: 'vacant', step: 2, act: 1, lever: 1, opened: true }
  ];
  for (const lang of ['ja', 'en']) {
    for (const v of views) {
      const svg = draw(Object.assign({ lang }, v));
      const label = lang + ' ' + JSON.stringify(v);
      const vb = svg.getAttribute('viewBox').split(' ').map(Number);
      assert.deepEqual(vb, [0, 0, 360, v.side === 'both' && !v.close ? 640 : 320], label);
      // At least 11px on a 320px screen (the figure is about 280px wide),
      // and 7pt when printed 480px wide.
      assert.ok(D.pxFor(minSize(svg), vb[2], 280) >= D.MIN_PX, label);
      assert.ok(D.pxFor(minSize(svg), vb[2], 480) >= D.PRINT_SHARE * 480, label);
      assert.equal(svg.querySelectorAll('marker').length, 0, label);
      assert.equal(svg.querySelectorAll('[marker-end],[marker-start],[marker-mid]').length, 0, label);
      assert.ok(svg.querySelector('title').textContent, label);
      assert.ok(svg.querySelector('desc').textContent, label);
      assert.equal(svg.getAttribute('aria-labelledby'), svg.id + '-title');
      const all = texts(svg).join(' ') + svg.querySelector('title').textContent + svg.querySelector('desc').textContent;
      if (lang === 'en') assert.doesNotMatch(all, /[ぁ-んァ-ヶ一-龠々ー、。「」（）]/, label);
      else assert.doesNotMatch(all.replace(/手順[12]/g, ''), /[A-Za-z]/, label);
      // The indicator says 使用中 (never 在室), and no name of a color.
      assert.doesNotMatch(all, /ドア|[^戸]枠|在室|赤|青|緑|黄色/, label);
      // Every name points at its part with a leader line, or is a tag.
      for (const g of svg.querySelectorAll('[data-name]')) assert.ok(g.querySelector('line') && g.querySelector('text'), label + ' ' + g.getAttribute('data-name'));
      // The door and the frame differ by pattern; the strip of the frame
      // is drawn only where the lock is.
      if (svg.querySelector('[data-part="frame"]')) assert.notEqual(svg.querySelector('[data-part="frame"]').getAttribute('fill'), svg.querySelector('[data-part="door"]').getAttribute('fill'));
    }
  }
  // The outside: the window says the state in words, the release is named,
  // and both types are shown side by side.
  const out = draw({ lang: 'ja', side: 'outside', privacy: 'occupied' });
  assert.ok(out.querySelector('[data-side="outside"]'));
  assert.equal(out.querySelector('[data-side="room"]'), null);
  for (const p of ['door', 'frame', 'indicator', 'window', 'release-spot', 'rose', 'handle', 'window-label', 'release-label', 'handle-label', 'rose-label']) assert.ok(parts(out).has(p), p);
  assert.equal(out.querySelector('[data-part="window-word"]').textContent, '使用中');
  assert.deepEqual(out.querySelectorAll('[data-part="release-type"]').map(b => b.getAttribute('data-kind')), ['groove', 'button']);
  // The two types differ in shape: a slot, or a button in a hole.
  assert.ok(out.querySelector('[data-kind="groove"] [data-part="slot"] rect'));
  assert.equal(out.querySelector('[data-kind="button"] [data-part="slot"]'), null);
  assert.equal(out.querySelector('[data-part="side-name"] text').textContent, '外側');
  // The frame is on the side of the lock: left from the outside, right from the inside.
  assert.equal(out.querySelector('[data-part="frame"]').getAttribute('x'), '0');
  const inside = draw({ lang: 'ja', side: 'inside', privacy: 'vacant' });
  assert.ok(inside.querySelector('[data-side="room"]'));
  assert.equal(inside.querySelector('[data-part="frame"]').getAttribute('x'), '340');
  assert.equal(inside.querySelector('[data-part="side-name"] text').textContent, '内側（個室の中）');
  for (const p of ['knob', 'knob-label', 'handle', 'rose', 'handle-label']) assert.ok(parts(inside).has(p), p);
  assert.equal(parts(inside).has('window'), false);
  // The knob is upright when vacant and level when occupied.
  assert.match(inside.querySelector('[data-part="knob"]').getAttribute('transform'), /^rotate\(0 /);
  assert.match(draw({ lang: 'ja', side: 'inside', privacy: 'occupied' }).querySelector('[data-part="knob"]').getAttribute('transform'), /^rotate\(90 /);
  // Both sides: the outside above the inside.
  const both = draw({ lang: 'ja', side: 'both' });
  assert.deepEqual(both.querySelectorAll('[data-side]').map(g => g.getAttribute('data-side')), ['outside', 'room']);
  // Close, both types: two indicators, each named, the parts named once with a leader to each.
  const two = draw({ lang: 'ja', side: 'outside', close: true, privacy: 'occupied' });
  assert.deepEqual(two.querySelectorAll('[data-part="type-name"]').map(t => t.textContent), ['溝の型', 'ボタンの型']);
  assert.equal(two.querySelectorAll('[data-name="window"] circle').length, 2);
  assert.equal(two.querySelectorAll('[data-name="release"] circle').length, 2);
  // The steps: the tags 手順1 and 手順2 one after the other; the window turns
  // to 空き only when the coin has turned the groove all the way.
  const step = (o) => draw(Object.assign({ lang: 'ja', side: 'outside', close: true, release: 'groove' }, o));
  const s1 = step({ privacy: 'occupied', step: 1, act: 0.5 });
  assert.deepEqual(s1.querySelectorAll('[data-tag] text').map(t => t.textContent), ['外側', '手順1']);
  assert.match(s1.querySelector('[data-part="coin"]').getAttribute('transform'), /^rotate\(45 /);
  assert.equal(s1.querySelector('[data-part="window-word"]').textContent, '使用中');
  const s2 = step({ privacy: 'vacant', step: 2, act: 1, lever: 0.5 });
  assert.deepEqual(s2.querySelectorAll('[data-tag] text').map(t => t.textContent), ['外側', '手順1', '手順2']);
  assert.equal(s2.querySelector('[data-part="handle"]').getAttribute('data-turn'), '0.5');
  assert.match(s2.querySelector('[data-part="handle"]').getAttribute('transform'), /^rotate\(10 /);
  // Bad values are refused.
  assert.throws(() => draw({ side: 'top' }), { name: 'RangeError' });
  assert.throws(() => draw({ release: 'key' }), { name: 'RangeError' });
  assert.throws(() => draw({ privacy: 'busy' }), { name: 'RangeError' });
});

test('ids, figures and words: the tab keeps to its names and to what it leaves out', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#toilet' });
    const panel = page.need('panel-toilet');
    const ids = panel.all().map(n => n.id).filter(Boolean);
    for (const id of ids) {
      assert.match(id, /^(toilet-|card-toilet-)/, id);
      assert.equal(C.SCENE_NAMES.includes(id), false, id);
    }
    const figures = panel.querySelectorAll('svg.figure').map(s => s.getAttribute('data-figure'));
    assert.deepEqual(figures, ['fig-toilet-sides', 'fig-toilet-privacy-strip', 'fig-toilet-privacy', 'fig-toilet-release', 'fig-toilet-empty', 'fig-toilet-push', 'fig-toilet-ways']);
    // What the tab never shows: how a plate is made or used (what pushes
    // the bevel is named 板, a thin plate, and nothing more is said of it:
    // no size, thickness, material, way to put it in), a tool for the gap,
    // a way in, product names and sizes, handcuffs.
    const text = panel.textContent;
    if (lang === 'ja') {
      assert.doesNotMatch(text, /シム|差し込|すき間に|道具|型番|寸法|厚さ|厚み|素材|材質|型紙|こつ|コツ|角度|手錠/);
      // 板 only as 「板」 or 「薄い板」, never with how it is made or held.
      assert.doesNotMatch(text, /板の(?:作り|大きさ|長さ|幅|使い方|入れ方|当て方|動かし方)|板を(?:作|用意|切)/);
    } else {
      // (Slippers, left inside a toilet at home, are the footwear of the
      // fold of card 1, not a way to slip anything in.)
      assert.doesNotMatch(text, /shim|slip(?!pers)|insert|tool|model number|dimension|thickness|material|template|\bangle\b|handcuff/i);
      // The plate is always 「thin plate」.
      assert.equal((text.match(/\bplates?\b/gi) || []).length, (text.match(/\bthin plate\b/gi) || []).length);
    }
    // The legend names lines and patterns, never colors.
    page.toggle('toilet-legend', true);
    const legend = page.need('toilet-legend').querySelectorAll('li').map(li => li.textContent);
    assert.equal(legend.length, 12);
    // The plate has a sample of its own; the thick arrow is only the way
    // the door closes (the push is no longer an arrow).
    assert.deepEqual(legend.slice(7, 9), lang === 'ja' ? ['明るい色の細長い帯：斜面に沿ってラッチボルトを押し込む板', '太い黒の矢印：扉が閉まる向き']
      : ['Long bright strip: the thin plate that pushes the latch bolt in along its bevel', 'Thick black arrow: the way the door closes']);
    // The sample has the fill and the edge of the plate of the figures, and
    // the words name no color.
    const sample = page.need('toilet-legend').querySelectorAll('li')[7].querySelector('svg.swatch').innerHTML;
    const PUSH = page.window.LatchDiagrams.MATERIALS.push;
    assert.equal(sample.includes('fill="' + PUSH.fill + '"') && sample.includes('stroke="' + PUSH.edge + '"'), true, sample);
    assert.doesNotMatch(legend[7], lang === 'ja' ? /灰色|赤紫|ピンク|桃色|紫/ : /gray|grey|pink|magenta|purple/i);
    assert.doesNotMatch(text, lang === 'ja' ? /押す力/ : /pushing force/i);
    // A shut door whose latch bolt has gone in shows its bevel by dots with
    // no name (no leader line runs into the gap): the legend says so.
    assert.equal(legend[4], lang === 'ja' ? '名前のない点々の模様：ラッチボルトの斜面（扉が閉まったままラッチボルトが引っ込んだ図では、斜面の名前を出さずに、この模様だけで示す）' : 'Dots with no name: the bevel of the latch bolt (in a drawing where the latch bolt has gone in while the door is still shut, the bevel is not named, and these dots alone show it)');
    assert.ok(legend.every(t => (lang === 'ja' ? /：/ : /:/).test(t)));
    assert.deepEqual(copy(page.errors), []);
  }
  const page = boot({ lang: 'ja', hash: '#toilet' });
  assert.deepEqual(page.need('toilet-simplified').querySelectorAll('li').map(li => li.textContent), [
    '表示錠の中の仕組みは省いた', 'トイレの錠の作りは製品によって違う', '真上から見た断面図（2・4〜6）は、ラッチボルトのまわりだけを拡大し、戸当たりは省いた（戸当たりは座学15で見る）',
    '扉が開いたあとの図では、閉まっていたときの扉の位置を細かい点線で示した。板も、扉が動く前の位置に細かい点線で残した（押し続けているのではない）。斜面に沿って押し込まれたラッチボルトは、扉が開いたあとも押し込まれた位置のまま描いた（実際は、押されなくなるとバネで出てくる）',
    '板は、斜面を押す物を示す形だけを描いた',
    '外側の表示は「使用中」「空き」の文字で示し、札の色でも分けた（実物の表示には、色だけで示すものや、別の言葉を使うものもある）']);
  // Cards 5 and 6 say under them that the drawing leaves the door stop out,
  // and that a real door that opens inward has it over the gap.
  for (const card of ['card-toilet-push', 'card-toilet-ways']) {
    assert.equal(page.need(card).querySelector('p.small').textContent, '図はラッチボルトのまわりだけを拡大し、戸当たりは省いています（戸当たりは座学15）。実際の内開きの扉では、戸当たりが外側から扉の端の隙間を覆っています。', card);
  }
});

test('pushing the latch bolt in along its bevel is never offered as a way to open a door: card 6 names it as a case with no よい点, and a line of its own sends to the emergency release and to help', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#toilet' });
    const text = page.need('panel-toilet').textContent;
    if (lang === 'ja') {
      assert.doesNotMatch(text, /横から押して開け|斜面に沿って押し込んで開け|押し込んで開け|斜面を押して開け/);
      assert.equal(page.text('toilet-ways-push'), '斜面に沿って押し込まれた場合');
    } else {
      assert.doesNotMatch(text, /Open by pushing|push(?:ing)? (?:it |the latch bolt )?in along (?:the|its) bevel to open/i);
      assert.equal(page.text('toilet-ways-push'), 'Pushed in along the bevel');
    }
    page.click('toilet-ways-push');
    page.settle();
    const pro = page.text('toilet-ways-compare-pro');
    // The row of よい点 stays, with a sentence that there is none (the three
    // rows keep one form).
    assert.equal(pro, lang === 'ja' ? 'この開き方には、よい点はありません。' : 'This way of opening has no upside.');
    assert.equal(page.need('toilet-ways-compare-pro-row').hidden, false);
    assert.deepEqual(['explain', 'pro', 'con'].map(k => Boolean(page.$('toilet-ways-compare-' + k + '-row'))), [true, true, true]);
    // What to do when shut in: a fixed line under the comparison, shown
    // whichever case is chosen (and before any). It says who does what (the
    // person outside uses the release), and its link goes to 座学09, which
    // says the same (not to 座学16, a card on front doors).
    const notes = page.need('card-toilet-ways').querySelectorAll(':scope > p.note');
    const shut = lang === 'ja' ? SPEC.notes.shutIn
      : 'If the person inside is shut in, someone outside uses the emergency release. If there is none, do not try to open the door yourself; tell the people around, such as the staff of the building, and call for help (card 09 in the Learn tab).';
    const line = notes.find(p => p.textContent === shut);
    assert.ok(line, notes.map(p => p.textContent).join(' / '));
    assert.deepEqual(line.querySelectorAll('a.lesson-link').map(a => a.getAttribute('data-lesson')), ['09']);
    assert.match(page.text('toilet-ways-compare-explain'), lang === 'ja' ? /^錠のメーカーが用意した開け方ではなく/ : /^This is not a way the lock manufacturer provides/);
    assert.deepEqual(copy(page.errors), []);
  }
});

// ---- The plate of a push once the door has opened.

test('cards 5 and 6: once the door has opened, the plate of the push stays in fine dots where it was before the door moved; while it pushes it is solid; never an arrow', () => {
  const win = load(['core.js', 'draw.js', 'ui.js', 'solid.js', 'section.js']);
  const S = win.LatchSection, D = win.LatchDiagrams;
  const svg = svgIn(win, 'push-over');
  const row = (gap, latch, opened) => ({ title: '', cut: 'latch', swing: 'in', mount: 'correct', gap, latch, pin: 'none', strike: 'fit',
    marks: { force: 'side', insert: 1, opened, privacy: ['外側の表示：', '使用中'] } });
  const pushOf = () => svg.querySelector('[data-part="force"]');
  // The corners of the plate (its path: M x y L x y L x y L x y Z).
  const pointsOf = node => (String(node.getAttribute('d')).match(/-?[\d.]+ -?[\d.]+/g) || []).map(p => p.split(' ').map(Number));
  // Pushing: a solid plate (on a white edge), filled with the color of the plate.
  S.draw(svg, { lang: 'ja', view: 'latch', frame: true, names: 'all', travel: 0.9, sides: { outside: '外側', room: '内側（個室の中）' }, rows: [row(0, 0.3, false)] });
  const solid = pushOf().querySelector('[data-part="force-plate"]');
  assert.equal(pushOf().getAttribute('data-over'), 'false');
  assert.equal(solid.getAttribute('fill'), D.MATERIALS.push.fill);
  assert.equal(pushOf().querySelector('[data-part="force-before"]') === null, true);
  const before = pointsOf(solid);
  assert.equal(before.length, 4);
  // The door has opened: the same plate, in the same place (the door shut),
  // in fine dots and not filled; the word stays with it.
  S.draw(svg, { lang: 'ja', view: 'latch', frame: true, names: 'all', travel: 0.9, sides: { outside: '外側', room: '内側（個室の中）' }, rows: [row(0.55, 0.3, true)] });
  const ghost = pushOf().querySelector('[data-part="force-before"]');
  assert.equal(pushOf().getAttribute('data-over'), 'true');
  assert.equal(ghost.getAttribute('fill'), 'none');
  assert.equal(ghost.getAttribute('stroke-dasharray'), D.LINE.before.dash);
  assert.deepEqual(pointsOf(ghost), before);
  assert.equal(pushOf().querySelector('[data-part="force-plate"]') === null, true);
  assert.equal(svg.querySelector('[data-part="force-text"]').textContent, '板');
  // The push is a plate, never an arrow: no polygon in it, no marker.
  assert.equal(svg.querySelectorAll('[data-part="force"] polygon').length, 0);
  assert.equal(svg.querySelectorAll('marker').length, 0);
});

test('card 1: a fold of how toilet doors open (place, how, why) ends the card; the note names the place the door of the tab opens like; no way into a cubicle but by its lock', () => {
  const EN = {
    summary: 'How toilet doors open',
    head: ['Place', 'How it opens', 'Why'],
    places: ['A toilet at home', 'A toilet with a row of cubicles, such as at a station', 'A multipurpose toilet'],
    ways: ['Opening outward is recommended', 'Opening inward is common', 'A sliding door is recommended']
  };
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#toilet' });
    const card = page.need('card-toilet-sides'), fold = page.need('toilet-swings');
    assert.equal(fold.localName, 'details');
    assert.equal(fold.open, false);
    // The last part of card 1, after the fixed lines under the result.
    const kids = card.children;
    assert.equal(kids.at(-1).id, 'toilet-swings');
    assert.equal(kids.at(-2).className, 'note');
    // Two forms of one table (the style sheet shows one): place by place on
    // a phone, one row a place from 600px.
    const [stack, table] = fold.querySelectorAll('table');
    assert.ok(stack.closest('.toilet-swings-stack') && table.closest('.toilet-swings-wide'));
    const head = table.querySelectorAll('thead th').map(th => th.textContent);
    const rows = table.querySelectorAll('tbody tr').map(tr => tr.children.map(cell => cell.textContent));
    // The place heads each row (a row header), then how the door opens and why.
    assert.deepEqual(table.querySelectorAll('tbody tr').map(tr => tr.children[0].localName + ':' + tr.children[0].getAttribute('scope')), ['th:row', 'th:row', 'th:row']);
    // On a phone: a heading row for the place, then how and why under it.
    const groups = stack.querySelectorAll('tbody');
    assert.equal(groups.length, 3);
    groups.forEach((group, i) => {
      const trs = group.querySelectorAll('tr');
      assert.equal(trs[0].children[0].getAttribute('scope'), 'rowgroup');
      assert.deepEqual([trs[0].textContent, trs[1].children.map(x => x.textContent), trs[2].children.map(x => x.textContent)],
        [rows[i][0], [head[1], rows[i][1]], [head[2], rows[i][2]]]);
    });
    // The short cells break only where the words allow.
    assert.deepEqual(table.querySelectorAll('tbody th').map(th => th.querySelectorAll('wbr').length), lang === 'ja' ? [1, 2, 1] : [0, 0, 0]);
    const note = fold.querySelector('.note').textContent;
    // The note names the place (on a phone the table is read place by
    // place, so a number of a row is hard to find), and only the way the
    // door opens: the lock it is drawn with is told in the lead.
    assert.doesNotMatch(note, /行目|2行|second row|row 2/);
    if (lang === 'ja') {
      assert.equal(page.text('toilet-swings-summary'), SPEC.swings.summary);
      assert.deepEqual(head, SPEC.swings.head);
      assert.deepEqual(rows, SPEC.swings.rows);
      assert.equal(note, SPEC.swings.note);
      assert.ok(note.includes('「' + rows[1][0] + '」'), note);
      // 多い only where a maker of toilet cubicles says so (a row of
      // cubicles); what a guide recommends is すすめられる.
      assert.deepEqual(rows.map(r => /多い|多く/.test(r.join(''))), [false, true, false]);
      // The reason for a row of cubicles comes first (an outward door would
      // hit the people in the way, as in card 2 of the Door and frame tab),
      // then what still helps if someone collapses against the door.
      assert.deepEqual(rows[1][2].split('。'), ['外へ開くと、通り道を歩く人に扉が当たる', '中で人が扉にもたれて倒れても、仕切りの上が開いた作りなので、助け出す方法が残る']);
      assert.doesNotMatch(card.textContent, /手立て/);
    } else {
      assert.equal(page.text('toilet-swings-summary'), EN.summary);
      assert.deepEqual(head, EN.head);
      assert.deepEqual(rows.map(r => r[0]), EN.places);
      assert.deepEqual(rows.map(r => r[1]), EN.ways);
      assert.equal(note, 'The door in this tab opens inward, as in “A toilet with a row of cubicles, such as at a station” in the table.');
      assert.deepEqual(rows.map(r => /\b(most|usually|common|often)\b/i.test(r.join(' '))), [false, true, false]);
      assert.match(rows[1][2], /^A door that opened outward would hit people walking past\. Even if someone collapses against the door inside, /);
    }
    // The open top of the partitions only leaves a way to get someone out:
    // nothing on getting over, or looking over, the partitions.
    const words = card.textContent + page.need('card-toilet-release').textContent;
    assert.doesNotMatch(words, /乗り越|よじ登|のぞ|覗|上から入|climb|look over|peer over|over the top/i);
    // Card 3: a door that opens inward can be blocked by a person who has
    // collapsed inside.
    assert.match(page.need('card-toilet-release').querySelectorAll('.lead')[0].textContent,
      lang === 'ja' ? /内開きの扉は、中で倒れた人に当たって開きにくいことがあります。$/ : /A door that opens inward can be hard to open when it hits a person who has collapsed inside\.$/);
    // The fold keeps its state through a change of language (nothing saved).
    page.toggle('toilet-swings', true);
    page.click('language');
    assert.equal(page.need('toilet-swings').open, true);
    assert.deepEqual(copy(page.writes), [['latch-and-deadbolt-lang', lang === 'ja' ? 'en' : 'ja']]);
    assert.deepEqual(copy(page.errors), []);
  }
});

test('card 5: the scene of the frame between (the latch bolt in, the door still shut) is the frame of the movement, and the button goes on from it', () => {
  // The frame of the movement where the latch bolt has gone in, before the door moves.
  const record = [];
  const moving = boot({ lang: 'ja', hash: '#toilet', inject: spySection(record) });
  const before = record.length;
  moving.click('toilet-push-go');
  moving.settle();
  const frames = record.slice(before).filter(r => r.id === 'toilet-push-fig').map(r => r.opts);
  // (Numbers to 6 places: the movement reaches 0.3 by steps.)
  const round = rows => JSON.parse(JSON.stringify(rows), (k, v) => typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v);
  const between = frames.filter(f => f.rows[0].gap === 0 && Math.abs(f.rows[0].latch - 0.3) < 1e-9).at(-1);
  assert.ok(between);
  // The scene draws that same frame: the plate gone on with the latch bolt
  // (all the way in the gap: insert 1) and the word 板, the names where
  // they were at the start, no tag 扉が開いた.
  for (const lang of ['ja', 'en']) {
    const rec = [];
    const page = boot({ lang, hash: '#push-inswing-retracted', inject: spySection(rec) });
    const shown = lastFor(rec, 'toilet-push-fig').opts;
    if (lang === 'ja') assert.deepEqual(round(shown.rows), round(between.rows));
    const r = shown.rows[0];
    assert.deepEqual([r.gap, r.latch, r.marks.force, r.marks.insert, r.marks.closing, r.marks.opened, r.marks.openedTag], [0, 0.3, 'side', 1, false, false, null]);
    assert.deepEqual(r.nameAt, { gap: 0, latch: 1 });
    const svg = page.need('toilet-push-fig');
    assert.equal(svg.querySelector('[data-part="opened-tag"]'), null);
    assert.equal(svg.querySelector('[data-part="door-before"]'), null);
    assert.equal(svg.querySelectorAll('[data-part="force"]').length, 1);
    assert.equal(svg.querySelectorAll('[data-part="force-plate"]').length, 1);
    assert.equal(svg.querySelector('[data-part="force-text"]').textContent, lang === 'ja' ? '板' : 'Thin plate');
    assert.equal(page.text('toilet-push-result-text'), lang === 'ja' ? '斜面が押されてラッチボルトが押し込まれ、扉はまだ閉まっています。' : 'The force on the bevel has pushed the latch bolt in, and the door is still shut.');
    assert.equal(page.need('toilet-push-result-text').classList.contains('is-idle'), false);
    // The button goes on: the door opens from there (the latch bolt stays in).
    assert.equal(page.text('toilet-push-go'), lang === 'ja' ? '斜面に沿って押し込む' : 'Push in along the bevel');
    const mark = rec.length;
    page.click('toilet-push-go');
    page.tick(100);
    assert.equal(page.text('toilet-push-result-text'), lang === 'ja' ? '斜面が押されてラッチボルトが押し込まれ、扉はまだ閉まっています。' : 'The force on the bevel has pushed the latch bolt in, and the door is still shut.');
    page.settle();
    const next = rec.slice(mark).filter(x => x.id === 'toilet-push-fig').map(x => x.opts.rows[0]);
    assert.ok(next.every(f => Math.abs(f.latch - 0.3) < 1e-9), lang);
    assert.ok(next.length > 2 && next[0].gap >= 0 && next.at(-1).gap === 0.55, lang);
    assert.equal(next.at(-1).marks.openedTag, lang === 'ja' ? '扉が開いた' : 'Door opened');
    assert.equal(page.text('toilet-push-result-text'), lang === 'ja' ? SPEC.results.push : 'The force on the bevel pushes the latch bolt in, so the door opens even though the indicator still shows “Occupied”.');
    assert.equal(page.text('toilet-push-go'), lang === 'ja' ? '最初に戻す' : 'Start over');
    assert.deepEqual(copy(page.errors), []);
  }
  // The result box keeps room for this line too (one of its variants).
  const page = boot({ lang: 'ja', hash: '#toilet' });
  assert.ok(page.need('toilet-push-result').querySelector('.result-sizer').textContent.includes('扉はまだ閉まっています。'));
});

// ---- The door of the tab, its lock and the
// places, who does what when someone is shut in, and plain words.

test('card 1 tells the lock it is drawn with and the way the door opens apart; the places and the table are not folded; the other type of privacy lock is named in cards 1, 5 and 6 in the same words', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#toilet' });
    const card = page.need('card-toilet-sides');
    // Above the figure, only the lock and the door of this tab; the other
    // type and the other places come under the result, right above the fold
    // (read in that order as lead[2] and lead[3]).
    const above = card.querySelectorAll(':scope > .lead').map(p => p.textContent);
    assert.equal(above.length, 2);
    const fold = page.need('toilet-swings');
    const notes = card.querySelectorAll(':scope > .note');
    const lead = above.concat(notes.slice(-2).map(p => p.textContent));
    assert.ok(notes.at(-1).nextElementSibling === fold);
    // The four paragraphs stand outside the fold.
    assert.ok(card.querySelectorAll(':scope > .lead').every(p => !fold.contains(p)));
    const summary = page.text('toilet-swings-summary');
    const note5 = page.need('card-toilet-push').querySelectorAll(':scope > .note').map(n => n.textContent);
    const note6 = page.need('card-toilet-ways').querySelector(':scope > .note').textContent;
    if (lang === 'ja') {
      // The lock: of this tab only (not every toilet lock).
      assert.match(lead[0], /^このタブのトイレの錠には、/);
      assert.match(lead[0], /この表示錠は、つまみで外側のハンドルを動かなくする型です。$/);
      // The way it opens, where such doors are found (not that the whole
      // door, lock and all, is that of a station).
      assert.equal(lead[1], 'このタブの扉は、個室の中へ開く内開きです。駅などにある、個室が並んだトイレに見られる開き方です。');
      assert.doesNotMatch(lead.join(''), /例にしています|例の扉/);
      // The other type, which a push does not open, with the card that
      // compares, right after the toilets it is found in.
      assert.equal(lead[2], '個室が並んだトイレには、ラッチボルトがなく、つまみで小さなデッドボルトを出す型の表示錠もあります。5のように押されても、この型ではデッドボルトに斜面がないので押し込まれず、扉は開きません（6で比べます）。このタブでは、ラッチボルトの動きを見るために、ハンドルとラッチボルトの付いた型を描いています。');
      // Then homes and multipurpose toilets, and the table by its name.
      assert.match(lead[3], /^家庭のトイレでは外開きが、多目的トイレでは引き戸がすすめられています。/);
      assert.ok(lead[3].includes('下の「' + summary + '」の表で比べられます。'), lead[3]);
      // Card 5: right under its result, before the line on outward doors.
      assert.equal(note5[0], 'つまみで小さなデッドボルトを出す型の表示錠では、デッドボルトに斜面がないので押し込まれず、扉は開きません（6で比べます）。');
      // Card 1 comes before any push: it says which push (that of card 5).
      assert.ok(lead[2].includes('5のように押されても、この型ではデッドボルトに斜面がないので押し込まれず、扉は開きません（6で比べます）。'), lead[2]);
      // The same words in the three cards.
      for (const text of [lead[2], note5[0], note6]) {
        assert.ok(text.includes('つまみで小さなデッドボルトを出す型の表示錠'), text);
        assert.ok(text.includes('デッドボルトに斜面がないので押し込まれず、扉は開きません'), text);
      }
      assert.doesNotMatch(card.textContent + page.need('card-toilet-push').textContent + page.need('card-toilet-ways').textContent, /横から|押し込んでも|押し込まれても/);
    } else {
      assert.match(lead[0], /^The toilet lock in this tab has /);
      assert.equal(lead[1], 'The door in this tab opens inward, into the cubicle. Doors open this way in toilets with a row of cubicles, such as at a station.');
      assert.match(lead[2], /no latch bolt, whose thumbturn throws a small deadbolt\. With that type, the deadbolt has no bevel, so it is not pushed in and the door does not open when pushed as in card 5 \(compared in card 6\)\. This tab draws the type with a handle and a latch bolt, to show how the latch bolt moves\.$/);
      assert.ok(lead[3].includes('The table “' + summary + '” below compares the places.'), lead[3]);
      assert.equal(note5[0], 'With a privacy lock whose thumbturn throws a small deadbolt, the deadbolt has no bevel, so it is not pushed in and the door does not open (compared in card 6).');
      for (const text of [note5[0], note6]) assert.ok(text.includes('privacy lock whose thumbturn throws a small deadbolt'), text);
      assert.ok(lead[2].includes('the door does not open when pushed as in card 5 (compared in card 6).'), lead[2]);
      for (const text of [lead[2], note5[0], note6]) assert.ok(text.includes('the deadbolt has no bevel, so it is not pushed in and the door does not open'), text);
      assert.doesNotMatch(card.textContent + page.need('card-toilet-push').textContent + page.need('card-toilet-ways').textContent, /from the side|sideways/i);
    }
    // Card 5 adds no way to open a door: the line says which type stays shut.
    assert.doesNotMatch(note5[0], lang === 'ja' ? /開けられ|開く方法/ : /can be opened|way to open/);
    assert.deepEqual(copy(page.errors), []);
  }
});

test('plain words: 「駅などにある、個室が並んだトイレ」 everywhere, no row of the table named by its number, 「錠のメーカー」 for who provides the release', () => {
  const ja = boot({ lang: 'ja' }), en = boot({ lang: 'en' });
  const all = page => {
    for (const id of C.TAB_IDS) page.click('tab-' + id);
    page.click('help-open');
    return ['door', 'latch', 'deadbolt', 'hook', 'toilet', 'learn', 'quiz'].map(t => page.need('panel-' + t).textContent).join('\n') + page.need('help').textContent;
  };
  const textJa = all(ja), textEn = all(en);
  // The old wording, with a comma right after の, is gone.
  assert.doesNotMatch(textJa, /駅などの、|個室が並ぶ/);
  assert.ok(textJa.split('駅などにある、個室が並んだトイレ').length - 1 >= 3);
  assert.doesNotMatch(textJa, /表の\d行目|表の[一二三]行目/);
  assert.doesNotMatch(textEn, /second row|row 2/i);
  // 錠のメーカー, never 錠を作った人 (as other cards say メーカー).
  assert.doesNotMatch(textJa, /錠を作った|作った人/);
  assert.doesNotMatch(textEn, /maker of the lock/i);
  assert.ok(textJa.split('錠のメーカー').length - 1 >= 4, 'at least: card 6 (twice), 座学09 (point and text)');
  for (const name of ['README.md', 'README.en.md']) {
    const text = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', name), 'utf8');
    assert.doesNotMatch(text, /駅などの、|個室が並ぶ|表の2行目|second row|錠を作った|maker of the lock/, name);
  }
  assert.deepEqual(copy(ja.errors.concat(en.errors)), []);
});

test('card 6: the emergency release is a way the lock manufacturer provides, and its downside says a privacy lock keeps no one out; the line on being shut in says who does what and opens 座学09', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#two-ways-emergency' });
    const con = page.text('toilet-ways-compare-con');
    assert.match(con, lang === 'ja' ? /硬貨などがあれば外から外せるので、表示錠は防犯のための錠ではありません。$/ : /A privacy lock can be released from outside with something like a coin, so it is not a security lock\.$/);
    // Nothing new on how the release is worked (the steps stay those of card 3).
    assert.doesNotMatch(con, lang === 'ja' ? /回し|押し|差し込|手順/ : /turn|press|insert|step/i);
    assert.match(page.text('toilet-ways-compare-explain'), lang === 'ja' ? /^錠のメーカーが、外から開けるために用意した方法です。$/ : /^This is the way the lock manufacturer provides for opening it from outside\.$/);
    // The line on being shut in: the person outside uses the release.
    const line = page.need('card-toilet-ways').querySelectorAll(':scope > p.note')[1];
    assert.match(line.textContent, lang === 'ja' ? /^中の人が閉じ込められたときは、外にいる人が非常解錠を使います。/ : /^If the person inside is shut in, someone outside uses the emergency release\./);
    // Its link opens 座学09, which says the same, with a way back.
    const link = line.querySelector('a.lesson-link');
    assert.equal(link.getAttribute('data-lesson'), '09');
    page.document._fire(link, 'click', { button: 0 });
    assert.equal(page.attr('tab-learn', 'aria-selected'), 'true');
    assert.equal(page.active.id, 'card-theory-09-head');
    assert.equal(page.text('card-theory-09-back'), lang === 'ja' ? '← トイレのドアに戻る' : '← Back to Toilet door');
    const card = page.need('card-theory-09').textContent;
    assert.ok(card.includes(lang === 'ja' ? '中の人が閉じ込められたときは、外にいる人が非常解錠を使います。非常解錠がなければ、自分で開けようとせずに、施設の人など周りに知らせて助けを呼びます。'
      : 'If the person inside is shut in, someone outside uses the emergency release. If there is none, do not try to open the door yourself; tell the people around, such as the staff of the building, and call for help.'), card);
    assert.ok(card.includes(lang === 'ja' ? '硬貨などがあれば外から外せるので、表示錠は防犯のための錠ではありません。' : 'A privacy lock can be released from outside with something like a coin, so it is not a security lock.'), card);
    assert.deepEqual(copy(page.errors), []);
  }
});

test('the words read aloud: once the handle has opened the door in card 3, its close view says so; the end of cards 5 and 6 says the latch bolt was pushed in by the plate, and pulled in by the handle; each word of the table has its own key', () => {
  const T = load(['core.js', 'draw.js', 'ui.js', 'solid.js', 'section.js', 'toilet.js']).LatchToiletTab.TEXT.read;
  // Two different sentences under two keys (one key written twice keeps
  // only the second, and the close view of card 3 lost its sentence).
  assert.equal(T.handleOpened[0], 'ハンドルを操作して、扉が開きました。');
  assert.equal(T.opened[0], 'ラッチボルトが引き込まれ、扉が開きました。');
  // Pushed at the bevel, the latch bolt is pushed in (押し込まれる); the
  // handle pulls it in (引き込まれる).
  assert.deepEqual(copy([T.pushedIn, T.pushedOpening, T.pushedOpened]), [
    ['扉は閉まったまま、ラッチボルトが押し込まれています。', 'The door is still shut, and the latch bolt is pushed in.'],
    ['ラッチボルトが押し込まれ、扉が開き始めています。', 'The latch bolt is pushed in, and the door is starting to open.'],
    ['ラッチボルトが押し込まれ、扉が開きました。', 'The latch bolt was pushed in, and the door opened.']]);
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'toilet.js'), 'utf8');
  const start = src.indexOf('\n    read: {'), end = src.indexOf('\n    },', start);
  const keys = src.slice(start, end).split('\n').map(line => (/^ {6}([A-Za-z]+):/.exec(line) || [])[1]).filter(Boolean);
  assert.ok(keys.length >= 15, String(keys.length));
  assert.equal(new Set(keys).size, keys.length, keys.join(' '));
  for (const lang of ['ja', 'en']) {
    for (const scene of ['emergency-groove', 'emergency-button']) {
      const page = boot({ lang, hash: '#' + scene, reduce: true });
      const desc = page.need('toilet-release-fig').querySelector('desc').textContent;
      assert.equal(desc.endsWith(lang === 'ja' ? 'ハンドルを操作して、扉が開きました。' : 'The handle was operated, and the door opened.'), true, lang + ' ' + scene);
      assert.equal(desc.includes(lang === 'ja' ? 'ラッチボルトが引き込まれ' : 'The latch bolt was pulled in'), false, lang + ' ' + scene);
      assert.deepEqual(copy(page.errors), []);
    }
    const end = boot({ lang, hash: '#two-ways-push', reduce: true });
    const cut = end.need('toilet-ways-fig').querySelector('desc').textContent;
    assert.equal(cut.startsWith(lang === 'ja' ? 'ラッチボルトが押し込まれ、扉が開きました。' : 'The latch bolt was pushed in, and the door opened.'), true, lang);
    assert.deepEqual(copy(end.errors), []);
    for (const scene of ['push-inswing']) {
      const five = boot({ lang, hash: '#' + scene, reduce: true });
      const said = five.need('toilet-push-fig').querySelector('desc').textContent;
      assert.equal(said.startsWith(lang === 'ja' ? 'ラッチボルトが押し込まれ、扉が開きました。' : 'The latch bolt was pushed in, and the door opened.'), true, lang + ' ' + said);
    }
    // After the emergency release, the handle pulled the latch bolt in.
    const released = boot({ lang, hash: '#two-ways-emergency', reduce: true });
    const other = released.need('toilet-ways-fig').querySelector('desc').textContent;
    assert.equal(other.startsWith(lang === 'ja' ? 'ラッチボルトが引き込まれ、扉が開きました。' : 'The latch bolt was pulled in, and the door opened.'), true, lang + ' ' + other);
    assert.deepEqual(copy(released.errors), []);
  }
});
