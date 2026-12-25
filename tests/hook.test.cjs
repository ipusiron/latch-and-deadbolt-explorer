'use strict';
// The tab 「鎌デッドボルト」 (hook.js): the six cards, the comparisons that
// move both columns at once, the scenes, and the figures F2 (drawSide) and
// F3 (drawPlan) that the tab 座学 draws as well.
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot, load, svgIn, copy, read } = require('./harness.cjs');
const C = require('../core.js');

// The texts of the specification, word for word.
const SPEC = {
  // Where a reader may have seen such a lock comes first (a sliding front door).
  guide: '先が鎌の形をしたデッドボルトは、玄関の引き戸のように、戸を横に滑らせて開ける扉の錠に使われます。まっすぐなデッドボルトと並べて同じ力をかけ、どこで違いが出るかを3つの場面で確かめます。',
  // The group of 引違い戸 and 召合錠 gives their readings: they first appear there.
  groups: ['1枚の引き戸', '引違い戸（ひきちがいど）の召合錠（めしあわせじょう）', '開き戸'],
  titles: ['鎌を出す', '1枚の引き戸を引く', '引違い戸の錠の場所', '召合錠で戸を滑らせる', '召合錠の2枚を前後に引き離す', '開き戸をこじる'],
  leads: {
    throw: '鎌デッドボルトは、先が鎌のように曲がったデッドボルトです（英語ではフックボルト）。錠箱（じょうばこ）の中の支点を軸に回って出入りします。',
    pull: '1枚の引き戸では、錠は戸の先に付き、ボルトは戸が滑る向きに出ます。施錠（せじょう）したまま戸を開ける向きに引くと、どちらのボルトが戸を止めるでしょうか。',
    // Two lines: the second, right above the drawing, says that its three
    // locks are examples of places put together in one figure. The names
    // are only named here (three new words at once were too many); what they
    // mean is in card 08 of 座学 (a link).
    names: '引違い戸は、閉めると2枚の戸が中央で前後に重なります。錠を選ぶと、その錠が付く場所と鎌が出る向きがわかります。錠が付く場所の例を、1つの図にまとめて描いています。錠の名前の説明は、座学08にあります。',
    slide: '召合錠のボルトは、戸が滑る向きと直角に交わる向きに出ています。施錠したまま、戸を左右に滑らせます。',
    // Compared with the straight deadbolt of card 4 (it does not let the doors slide either).
    apart: 'まっすぐなデッドボルトでも戸は滑らないのに、召合錠の鎌は何を受け止めているのでしょうか。2枚の戸を前後に引き離す力をかけます。',
    // こじる is new to many readers: a short gloss where it first appears.
    pry: '扉をこじって（むりやり力をかけて）戸枠から引き離そうとすると、扉と戸枠の隙間が広がります。引き離す量を少しずつ増やすと、どちらのボルトが受座から抜けるでしょうか。'
  },
  go: { throw: 'サムターンを回す', pull: '戸を開ける向きに引く', slide: '戸を左右に滑らせる', apart: '2枚の戸を前後に引き離す' },
  results: {
    throw: 'まっすぐなデッドボルトは受座の穴に入り、鎌デッドボルトは支点を軸に回って受座の裏に回り込みました。',
    pull: 'まっすぐなデッドボルトは受座から抜けて戸が開き、鎌デッドボルトは受座の裏に引っかかって戸が止まりました。',
    // The reading of 召し合わせ, which the lead no longer gives.
    meeting: '召し合わせ（めしあわせ）に付く錠で、この図の鎌は室内側の戸から、戸の面と直角に交わる向きに出て、室外側の戸の受座に掛かります。',
    // The other name of the edge lock (戸先錠), with its reading, in a
    // sentence of its own (the button and the drawing keep 引手錠 alone).
    edge: '戸の端の引手の近くに付く錠で、鎌は戸が滑る向きに出て戸枠の受座に掛かり、1枚の引き戸の錠と同じ働きをします。戸先錠（とさきじょう）とも呼びます。',
    slide: 'まっすぐなデッドボルトでも鎌デッドボルトでも、戸は滑りません。',
    apart: 'まっすぐなデッドボルトは受座から抜け、鎌デッドボルトは受座の裏に引っかかって抜けません。',
    pry: ['扉は閉まっていて、2本とも受座に入っています。',
      // The hook column opens a little (one step) before it stops.
      '鎌は少し動いて受座の裏で止まり、まっすぐなデッドボルトもまだ受座に入っています。',
      '隙間がボルトの出ている長さを超え、まっすぐなデッドボルトだけが受座から抜けました。']
  },
  compare: {
    pull: ['ボルトが出る向きと戸が滑る向きが同じなので、まっすぐな棒は戸を開ける動きだけで抜けます。1枚の引き戸では、鎌が受座の裏に掛かって初めて施錠になります。',
      '引き戸でも、サムターンや鍵で戸を留められます。', '戸や戸枠がゆがむと、鎌が受座に掛からなくなることがあります。'],
    slide: ['召合錠のボルトは戸が滑る向きと直角に交わる向きに出ているので、滑らせる力はボルトを抜く向きに働きません。', '', ''],
    apart: ['召合錠のボルトは前後の向きに出ているので、前後に引き離す力は、ボルトを受座から抜く向きに働きます。',
      '2枚の戸を前後に引き離す力がかかっても、離れにくくなります。', '鎌や受座の金具が弱いと、引き離す力で壊されることがあります。'],
    pry: ['まっすぐなデッドボルトは受座に差し込まれているだけなので、隙間が出ている長さを超えると抜けます。鎌デッドボルトは、引き離す力そのものを受け止めます。',
      'こじられても、扉が戸枠から外れにくくなります。', '受座や戸枠が弱いと、受座ごと壊されることがあります（対策は座学17）。']
  },
  // The curl of the hook, which cannot be seen from above, is drawn laid on
  // its side into the plan (it may turn in another plane), in plain words:
  // in card 3 only (cards 4 and 5 send the reader there).
  note: '本当の鎌は上下に回り、この例では曲がりが下を向いています（下の左の図）。上からは見えないその曲がりを、この図では横に倒して描いています（下の右の図）。錠を付ける戸と鎌が出る向き、鎌が回る面は、製品によって違います。',
  // Under the table of the names of the locks: the lock goes with the kind
  // of sliding door; a single sliding door has the same edge lock.
  locksLine: '玄関の引き戸に付く錠は、戸の形で変わります。引違い戸には召合錠や引手錠が、召し合わせのない1枚の引き戸には引手錠が付きます。',
  table: {
    summary: '3つの場面を比べる（表）',
    head: ['場面', 'ボルトを抜く向きにかかる力', 'まっすぐなデッドボルト', '鎌デッドボルト'],
    rows: [['1枚の引き戸', '戸を開ける、ふだんの動きそのもの', '抜けて施錠にならない', '止まる'],
      ['召合錠（引違い戸）', '2枚の戸を前後に引き離す力（左右に滑らせる力はボルトと直角に交わる）', '滑りは止めるが、引き離すと抜ける', 'どちらも止まる'],
      ['開き戸', 'こじって引き離す力', '隙間が出ている長さを超えると抜ける', '止まる']],
    line: '扉や戸がボルトの軸の向きに離れようとすると、まっすぐな棒は抜け、鎌は受座の裏で止まります。'
  },
  // The result of a card before its button is pressed.
  idle: 'ボタンを押すと、ここに結果が出ます。'
};
const CARDS = ['throw', 'pull', 'names', 'slide', 'apart', 'pry'];
const MOVING = ['throw', 'pull', 'slide', 'apart'];
const BOLTS = ['straight', 'hook'];

const open = options => boot(Object.assign({ lang: 'ja', hash: '#hook' }, options));
const figure = (page, card, bolt) => page.need('hook-' + card + '-' + bolt);
const pose = (svg, name) => { const node = svg.querySelector('[data-pose="' + name + '"]'); return node ? node.getAttribute('transform') : null; };
const shown = (svg, name) => { const node = svg.querySelector('[data-pose="' + name + '"]'); return Boolean(node) && node.getAttribute('display') !== 'none'; };
const shift = svg => Number(/translate\(([-\d.]+)/.exec(pose(svg, 'door'))[1]);
const angle = svg => Number(/rotate\(([-\d.]+)/.exec(pose(svg, 'bolt'))[1]);
const slid = svg => Number(/translate\(([-\d.]+)/.exec(pose(svg, 'bolt'))[1]);
const sentences = text => (text.match(/。/g) || []).length;

test('the texts on screen are the words of the specification, and each result is one sentence', () => {
  const page = open();
  const H = page.window.LatchHookTab;
  const T = H.TEXT.cards;
  assert.equal(H.TEXT.guide[0], SPEC.guide);
  const bare = v => v.replace(/[|\ue000\ue001]/g, '');
  assert.deepEqual([H.TEXT.groups.sliding[0], H.TEXT.groups.meeting[0], H.TEXT.groups.swing[0]].map(bare), SPEC.groups);
  assert.deepEqual(CARDS.map(c => bare(T[c].title[0])), SPEC.titles);
  // (A link to a lesson card reads as its words: 座学08, 座学17.)
  const words = page.window.LatchUI.plain;
  const flat = v => words(v).replace(/[|\ue000\ue001]/g, '');
  const leadJa = lead => Array.isArray(lead[0]) ? lead.map(l => l[0]).join('') : lead[0];
  for (const card of CARDS) assert.equal(flat(leadJa(T[card].lead)), SPEC.leads[card], card);
  for (const card of MOVING) {
    assert.equal(T[card].go[0], SPEC.go[card], card);
    assert.equal(T[card].result[0], SPEC.results[card], card);
  }
  assert.equal(flat(T.names.results.meeting[0]), SPEC.results.meeting);
  assert.equal(flat(T.names.results.edge[0]), SPEC.results.edge);
  assert.deepEqual([T.pry.results.shut[0], T.pry.results.holding[0], T.pry.results.out[0]], SPEC.results.pry);
  assert.equal(T.pry.slider[0], '引き離す量');
  for (const [card, [explain, pro, con]] of Object.entries(SPEC.compare)) {
    const set = T[card].compare;
    assert.equal(words(set.explain[0]), explain, card);
    assert.equal(set.pro ? words(set.pro[0]) : '', pro, card);
    assert.equal(set.con ? words(set.con[0]) : '', con, card);
  }
  // K6: the downside leads to the countermeasures in card 17 of 座学.
  assert.ok(T.pry.compare.con[0].includes(page.window.LatchUI.lesson('17', '座学17')));
  // The cards that are not compared: no 結果の説明 at all (K1, K3).
  assert.equal(T.throw.compare, undefined);
  assert.equal(T.names.compare, undefined);
  // Card 3 says how the plan is drawn; cards 4 and 5 draw the same plan
  // and send the reader to that note (a link to card 3).
  assert.equal(T.names.note[0], SPEC.note);
  for (const card of ['slide', 'apart']) {
    assert.equal(words(T[card].foot[0]), '図の見方は、3の最後の注を見てください。', card);
    assert.ok(T[card].foot[0].includes(page.window.LatchUI.scene('hook-names-meeting', '3の最後の注')), card);
  }
  const F = H.TEXT.folds.table;
  assert.equal(F.summary[0], SPEC.table.summary);
  assert.deepEqual(copy(F.head.map(h => bare(h[0]))), SPEC.table.head);
  assert.deepEqual(copy(F.rows.map(r => r.map(c => bare(c[0])))), SPEC.table.rows);
  assert.equal(F.line[0], SPEC.table.line);
  // One sentence each, in both languages. The sentence that adds the
  // other name of the edge lock (戸先錠) is counted apart, as 丁番 and 角芯
  // are; only that result has it, and only in Japanese.
  const results = MOVING.map(c => T[c].result).concat([T.names.results.meeting, T.names.results.edge], Object.values(T.pry.results));
  const otherName = /(?<=。)[\ue000]?戸先錠（とさきじょう）[\ue001]?とも呼びます。$/;
  assert.deepEqual(results.filter(pair => otherName.test(pair[0])).map(pair => pair[0]), [T.names.results.edge[0]]);
  for (const pair of results) {
    assert.equal(sentences(pair[0].replace(otherName, '')), 1, pair[0]);
    assert.ok(pair[0].endsWith('。'), pair[0]);
    assert.ok(pair[1].endsWith('.') && !/\.\s/.test(pair[1]), pair[1]);
  }
  assert.deepEqual(copy(page.errors), []);
});

test('the panel: the guide first, three groups, six cards numbered 1 to 6, one control each, four closed folds', () => {
  const page = open();
  const panel = page.need('panel-hook');
  assert.equal(panel.firstElementChild.className, 'tab-guide');
  assert.equal(panel.firstElementChild.textContent, SPEC.guide);
  assert.deepEqual(panel.querySelectorAll('.group-head .group-title').map(n => n.textContent), SPEC.groups);
  // The headings of the groups carry no number (only the cards do).
  assert.deepEqual(panel.querySelectorAll('.group-num').map(n => n.textContent), []);
  const cards = panel.querySelectorAll('article.card');
  assert.deepEqual(cards.map(c => c.id), CARDS.map(c => 'card-hook-' + c));
  assert.deepEqual(cards.map(c => c.querySelector('.num').textContent), ['1', '2', '3', '4', '5', '6']);
  assert.deepEqual(cards.map(c => c.querySelector('.card-title').textContent), SPEC.titles);
  for (const card of cards) {
    const controls = card.querySelectorAll('button.primary, [role=radiogroup], input[type=range], .names, .btn-row');
    assert.equal(controls.length, 1, card.id);
  }
  // The comparisons (結果の説明・よい点・困る点) only on K2, K4 (説明 only), K5, K6.
  assert.deepEqual(cards.filter(c => c.querySelector('.compare')).map(c => c.id), ['card-hook-pull', 'card-hook-slide', 'card-hook-apart', 'card-hook-pry']);
  // Two figures, the straight deadbolt first. The title of each is the
  // heading above it; the figure only reads it aloud (no title drawn in it).
  for (const card of ['throw', 'pull', 'slide', 'apart', 'pry']) {
    const pair = page.need('card-hook-' + card).querySelector('.pair');
    assert.deepEqual(pair.querySelectorAll('.pair-title').map(n => n.textContent), ['まっすぐなデッドボルト', '鎌デッドボルト'], card);
    assert.deepEqual(pair.querySelectorAll('svg').map(s => s.id), BOLTS.map(b => 'hook-' + card + '-' + b));
    for (const bolt of BOLTS) {
      const svg = figure(page, card, bolt), title = bolt === 'hook' ? '鎌デッドボルト' : 'まっすぐなデッドボルト';
      assert.equal(svg.querySelector('[data-part="title"]'), null, card + ' ' + bolt);
      assert.equal(svg.querySelectorAll('text').some(t => t.textContent === title), false, card + ' ' + bolt);
      assert.ok(svg.querySelector('title').textContent.includes(title), card + ' ' + bolt);
    }
  }
  const folds = panel.querySelectorAll('details.fold-box');
  assert.deepEqual(folds.map(f => f.id), ['hook-table', 'hook-locks', 'hook-legend', 'hook-simple']);
  assert.deepEqual(folds.map(f => f.open), [false, false, false, false]);
  assert.deepEqual(folds.map(f => page.text(f.id + '-summary')), [SPEC.table.summary, '引き戸の錠の名前', '図の見方（線と模様）', 'この図で簡単にした所']);
  assert.equal(page.visible('hook-table'), true);
  assert.equal(page.need('hook-table').querySelector('table').querySelectorAll('tbody tr').length, 3);
  assert.equal(page.need('hook-table').querySelector('.hook-fold-line').textContent, SPEC.table.line);
  assert.match(page.need('hook-locks').textContent, /合掌錠/);
  assert.equal(page.need('hook-locks').querySelector('.hook-fold-line').textContent, SPEC.locksLine);
  assert.equal(page.need('card-hook-names').querySelector('.small').textContent, SPEC.note);
  assert.deepEqual(copy(page.errors), []);
});

test('the start: both bolts in the case (K1), locked (K2, K4-K6), 召合錠 chosen (K3), nothing in the results of the buttons', () => {
  const page = open();
  for (const bolt of BOLTS) {
    assert.equal(figure(page, 'throw', bolt).getAttribute('aria-describedby'), 'hook-throw-' + bolt + '-desc');
    for (const card of ['pull', 'pry']) assert.equal(shift(figure(page, card, bolt)), 0, card + ' ' + bolt);
  }
  assert.equal(angle(figure(page, 'throw', 'hook')), -90);
  assert.equal(slid(figure(page, 'throw', 'straight')), 0);
  assert.equal(angle(figure(page, 'pull', 'hook')), 0);
  for (const card of MOVING) {
    assert.equal(page.text('hook-' + card + '-go'), SPEC.go[card]);
    assert.equal(page.text('hook-' + card + '-result-text'), SPEC.idle);
  }
  // The comparisons wait with one short line and keep no room.
  for (const card of ['pull', 'slide', 'apart', 'pry']) assert.ok(page.need('hook-' + card + '-compare').classList.contains('is-idle'), card);
  assert.equal(page.text('hook-slide-compare-idle'), '結果の説明は、操作したあとに出ます。');
  // The slider shows its value beside its name.
  assert.equal(page.text('hook-pry-k-out'), '0／6（隙間はボルトの出ている長さより狭い）');
  assert.equal(page.attr('hook-lock-meeting', 'aria-checked'), 'true');
  assert.equal(page.text('hook-names-result-text'), SPEC.results.meeting);
  assert.equal(page.text('hook-pry-result-text'), SPEC.results.pry[0]);
  assert.equal(page.need('hook-pry-compare-explain-row').hidden, true);
  assert.equal(page.attr('hook-pry-k', 'aria-valuetext'), '引き離す量0。隙間はボルトの出ている長さより狭い');
  assert.deepEqual(copy(page.errors), []);
});

test('K1: one press turns the thumbturn in both columns at once; the hook turns on its pivot; then the button says サムターンを逆に回す', () => {
  const page = open();
  page.click('hook-throw-go');
  assert.equal(page.attr('hook-throw-go', 'aria-disabled'), 'true');
  assert.equal(page.text('hook-throw-go-why'), '動いている間は押せません。');
  page.tick(16 * 30);
  const straight = figure(page, 'throw', 'straight'), hook = figure(page, 'throw', 'hook');
  const p = slid(straight) / (C.HOOK.P * 50 + 6), q = (angle(hook) + 90) / 90;
  assert.ok(p > 0.1 && p < 0.9, String(p));
  assert.ok(Math.abs(p - q) < 0.02, p + ' ' + q);
  // Pressing while it moves does nothing.
  page.click('hook-throw-go');
  page.settle();
  assert.equal(angle(hook), 0);
  assert.equal(page.text('hook-throw-result-text'), SPEC.results.throw);
  // Not 最初に戻す: the thumbturn is turned back (what that does:
  // tests/latch-hook-reverse.test.cjs).
  assert.equal(page.text('hook-throw-go'), 'サムターンを逆に回す');
  assert.equal(page.attr('hook-throw-go', 'aria-disabled'), null);
  // Where the hook started and the way it turned, in fine dots.
  assert.equal(hook.querySelector('[data-part="hook-before"]') !== null, true);
  assert.equal(hook.querySelector('[data-part="hook-turn"] path').getAttribute('stroke-dasharray'), '2 3');
  assert.deepEqual(copy(page.errors), []);
});

test('K2: the same pull on both; the hook stops at c and the movement waits 0.4s there; the straight bolt slides out', () => {
  const page = open();
  const straight = figure(page, 'pull', 'straight'), hook = figure(page, 'pull', 'hook');
  const c = -C.HOOK.c * 50, full = -C.HOOK.pull * 50;
  page.click('hook-pull-go');
  page.tick(16 * 18);
  // In the wait: both doors moved by c, the hook shows ここで止まる.
  assert.equal(shift(straight), c);
  assert.equal(shift(hook), c);
  assert.equal(shown(hook, 'stop'), true);
  assert.equal(shown(straight, 'out'), false);
  page.tick(16 * 12);
  assert.equal(shift(straight), c, 'still waiting');
  page.settle();
  assert.equal(shift(straight), full);
  assert.equal(shift(hook), c);
  assert.equal(shown(straight, 'out'), true);
  assert.equal(shown(hook, 'stop'), true);
  assert.equal(shown(straight, 'force'), true);
  assert.equal(page.text('hook-pull-result-text'), SPEC.results.pull);
  assert.deepEqual(['explain', 'pro', 'con'].map(n => page.text('hook-pull-compare-' + n)), SPEC.compare.pull);
  assert.equal(straight.querySelector('[data-part="stop-mark"]'), null);
  assert.equal(hook.querySelector('[data-part="stop-mark"] circle').getAttribute('fill'), 'none');
  assert.equal(page.need('hook-pull-result-tag').hidden, true);
  page.click('hook-pull-go');
  assert.equal(shift(figure(page, 'pull', 'straight')), 0);
  assert.equal(page.need('hook-pull-compare-explain-row').hidden, true);
  assert.deepEqual(copy(page.errors), []);
});

test('K3: the locks not chosen are drawn pale, their names in a softer gray; the chosen name has a thick line; nothing is pale with no lock chosen', () => {
  const page = open();
  const plan = () => page.need('hook-names-plan');
  const parts = which => plan().querySelectorAll('[data-lock="' + which + '"]');
  const faded = el => el.getAttribute('data-faded') === 'true';
  // 召合錠 chosen: the edge locks (case, strike box, strikes, hooks) are pale, the meeting-stile lock is not.
  assert.equal(plan().getAttribute('data-lock'), 'meeting');
  assert.ok(parts('edge').length >= 10);
  for (const el of parts('edge')) {
    assert.ok(faded(el), el.getAttribute('data-part'));
    assert.equal(el.getAttribute('fill-opacity'), String(D.LINE.faded.fillOpacity));
    assert.equal(el.getAttribute('stroke'), D.LINE.faded.stroke);
  }
  for (const el of parts('meeting')) assert.ok(!faded(el) && el.getAttribute('fill-opacity') === null, el.getAttribute('data-part'));
  assert.deepEqual(['lock-case', 'strike-box', 'strike', 'faceplate', 'hook'].filter(p => [...parts('meeting')].some(el => el.getAttribute('data-part') === p)), ['lock-case', 'strike-box', 'strike', 'faceplate', 'hook']);
  // The names of the locks not chosen: a softer gray (about 6:1 on white), not bold; still the same size.
  for (const part of ['edge-lock-label', 'edge-lock-left-label']) {
    const t = plan().querySelector('[data-part="' + part + '"] text');
    assert.equal(t.getAttribute('fill'), '#56646b', part);
    assert.equal(t.getAttribute('font-weight'), '400', part);
    assert.ok(Number(t.getAttribute('font-size')) >= 20, part);
  }
  assert.ok(D.luma('#56646b') <= 105);
  // The chosen name: white on black, with a thick line edged in white.
  assert.equal(plan().querySelector('[data-part="meeting-lock-label"] rect').getAttribute('fill'), '#222a30');
  assert.equal(plan().querySelector('[data-part="meeting-lock-leader"]').getAttribute('stroke-width'), '2.8');
  assert.equal(plan().querySelector('[data-part="meeting-lock-leader-edge"]').getAttribute('stroke'), '#ffffff');
  // The names of parts (錠箱, 受座, 鎌, 戸枠, the doors) keep their dark bold words.
  for (const part of ['lock-case-label', 'strike-label', 'hook-name-label', 'frame-label']) assert.equal(plan().querySelector('[data-part="' + part + '"] text').getAttribute('font-weight'), '700', part);
  // 引手錠 chosen: the meeting-stile lock turns pale, the edge locks come back.
  page.click('hook-lock-edge');
  for (const el of parts('meeting')) assert.ok(faded(el), el.getAttribute('data-part'));
  for (const el of parts('edge')) assert.ok(!faded(el), el.getAttribute('data-part'));
  assert.equal(plan().querySelector('[data-part="meeting-lock-label"] text').getAttribute('fill'), '#56646b');
  for (const part of ['edge-lock-leader', 'edge-lock-left-leader']) assert.equal(plan().querySelector('[data-part="' + part + '"]').getAttribute('stroke-width'), '2.8', part);
  // No lock chosen (座学08): nothing pale, every name dark.
  const none = fresh();
  H.drawPlan(none, { view: 'whole', lock: null });
  assert.equal(none.querySelectorAll('[data-faded]').length, 0);
  assert.equal(none.querySelector('[data-part="edge-lock-label"] text').getAttribute('fill'), '#222a30');
  // The legend says what the pale fill is.
  assert.ok(H.TEXT.folds.legend.some(item => item.swatch === 'faded' && item.text[0] === '薄い塗り：3の図で、選んでいない錠' && item.text[1] === 'Pale fill: in card 3, the lock not chosen'));
  assert.deepEqual(copy(page.errors), []);
});

test('K3: 召合錠 and 引手錠 with a click or the arrow keys; the chosen lock is ringed and its name white on black', () => {
  const page = open();
  const plan = () => page.need('hook-names-plan');
  assert.equal(plan().getAttribute('data-lock'), 'meeting');
  assert.equal(plan().querySelectorAll('[data-part="lock-ring"]').length, 1);
  page.click('hook-lock-edge');
  assert.equal(page.text('hook-names-result-text'), SPEC.results.edge);
  assert.equal(plan().getAttribute('data-lock'), 'edge');
  assert.equal(plan().querySelectorAll('[data-part="lock-ring"]').length, 2);
  // Both edge locks carry the chosen name (white on black).
  for (const part of ['edge-lock-label', 'edge-lock-left-label']) assert.equal(plan().querySelector('[data-part="' + part + '"] rect').getAttribute('fill'), '#222a30', part);
  page.key('hook-lock-edge', 'ArrowLeft');
  assert.equal(page.attr('hook-lock-meeting', 'aria-checked'), 'true');
  assert.equal(page.text('hook-names-result-text'), SPEC.results.meeting);
  assert.equal(page.active.id, 'hook-lock-meeting');
  assert.deepEqual(copy(page.errors), []);
});

// 引手錠 has another name, 戸先錠: shown as the other name of the same lock,
// never as a second lock. Two names and two readings do not fit on the
// button or in the drawing, so they keep 引手錠, and the result of card 3
// and the table of lock names add 戸先錠. English keeps its own name.
test('K3 and the table of lock names: 引手錠 stays on the button and in the drawing, and 戸先錠 is added as its other name', () => {
  for (const lang of ['ja', 'en']) {
    const page = open({ lang });
    const plan = () => page.need('hook-names-plan');
    const labels = () => ['edge-lock-label', 'edge-lock-left-label'].map(part => plan().querySelector('[data-part="' + part + '"] text').textContent);
    for (const step of ['meeting', 'edge']) {
      if (step === 'edge') page.click('hook-lock-edge');
      assert.equal(page.text('hook-lock-edge'), lang === 'ja' ? '引手錠（ひきてじょう）' : 'Edge lock near the pull', lang + ' ' + step);
      assert.deepEqual(copy(labels()), lang === 'ja' ? ['引手錠', '引手錠'] : ['Edge lock', 'Edge lock'], lang + ' ' + step);
    }
    const result = page.need('hook-names-result-text');
    if (lang === 'ja') {
      assert.equal(result.textContent, SPEC.results.edge);
      // The other name and its reading never break apart.
      assert.equal(result.querySelectorAll('.nowrap').some(n => n.textContent === '戸先錠（とさきじょう）'), true);
    } else {
      assert.equal(result.textContent, 'A lock at the end of a door near the pull: the hook comes out in the direction the door slides and catches on the strike in the frame, working like the lock of a single sliding door.');
    }
    // The table of lock names: the other name in brackets after the name.
    const table = page.need('hook-locks');
    assert.deepEqual(copy(table.querySelectorAll('tbody th').map(th => th.textContent)), lang === 'ja'
      ? ['召合錠', '引手錠（戸先錠とも呼ぶ）', '合掌錠（がっしょうじょう）']
      : ['Meeting-stile lock', 'Edge lock near the pull', 'Center lock for four-panel doors']);
    assert.equal(table.querySelector('.hook-fold-line').textContent, lang === 'ja' ? SPEC.locksLine
      : 'Which lock a sliding front door has depends on the kind of door. Bypass sliding doors take a meeting-stile lock or edge locks near the pulls; a single sliding door, which has no meeting stiles, takes an edge lock near the pull.');
    // Never two locks side by side; no made-up English name, and no
    // Japanese name in Latin letters.
    const words = page.need('panel-hook').textContent;
    assert.equal(/戸先錠や|や戸先錠|戸先錠と引手錠|引手錠と戸先錠/.test(words), false, lang);
    if (lang === 'en') assert.equal(/戸先|tosaki/i.test(words), false);
    assert.deepEqual(copy(page.errors), []);
  }
  // Card 08 of 座学 draws the same plan with no lock chosen: the same names.
  const none = fresh();
  H.drawPlan(none, { view: 'whole', lock: null });
  assert.deepEqual(copy(['edge-lock-label', 'edge-lock-left-label'].map(part => none.querySelector('[data-part="' + part + '"] text').textContent)), ['引手錠', '引手錠']);
});

test('K4: a sideways force stops on both bolts; only 結果の説明 is shown', () => {
  const page = open();
  page.click('hook-slide-go');
  page.tick(16 * 40);
  for (const bolt of BOLTS) assert.equal(shown(figure(page, 'slide', bolt), 'slide'), true);
  page.settle();
  for (const bolt of BOLTS) {
    const svg = figure(page, 'slide', bolt);
    assert.equal(shown(svg, 'stop'), true, bolt);
    assert.equal(shown(svg, 'out'), false, bolt);
    assert.equal(pose(svg, 'outer'), 'translate(0 0)');
  }
  assert.equal(page.text('hook-slide-result-text'), SPEC.results.slide);
  assert.equal(page.text('hook-slide-compare-explain'), SPEC.compare.slide[0]);
  assert.equal(page.need('hook-slide-compare-pro-row').hidden, true);
  assert.equal(page.need('hook-slide-compare-con-row').hidden, true);
  assert.deepEqual(copy(page.errors), []);
});

test('K5: pulled apart front and back, the straight bolt leaves the strike and the hook stops at c', () => {
  const page = open();
  page.click('hook-apart-go');
  page.settle();
  const straight = figure(page, 'apart', 'straight'), hook = figure(page, 'apart', 'hook');
  const half = v => 'translate(0 ' + v + ')';
  assert.equal(pose(straight, 'outer'), half(-C.HOOK.pull * 20 / 2));
  assert.equal(pose(straight, 'inner'), half(C.HOOK.pull * 20 / 2));
  assert.equal(pose(hook, 'outer'), half(-C.HOOK.c * 20 / 2));
  assert.equal(shown(straight, 'out'), true);
  assert.equal(shown(hook, 'stop'), true);
  assert.equal(page.text('hook-apart-result-text'), SPEC.results.apart);
  assert.deepEqual(['explain', 'pro', 'con'].map(n => page.text('hook-apart-compare-' + n)), SPEC.compare.apart);
  assert.equal(page.need('card-hook-apart').querySelector('.small').textContent, '図の見方は、3の最後の注を見てください。');
  assert.deepEqual(copy(page.errors), []);
});

test('K6: the slider moves both columns with the same value; the results, the brackets and the words read aloud', () => {
  const page = open();
  // At 3 of 6 the gap (0.9) is about as wide as the bolt sticks out (1):
  // the words say so, as the two brackets look the same length.
  const words = ['より狭い', 'より狭い', 'より狭い', 'とほぼ同じ', 'より広い', 'より広い', 'より広い'];
  for (let k = 0; k <= 6; k++) {
    page.input('hook-pry-k', k);
    const straight = figure(page, 'pry', 'straight'), hook = figure(page, 'pry', 'hook');
    assert.equal(page.text('hook-pry-result-text'), SPEC.results.pry[k === 0 ? 0 : k <= 3 ? 1 : 2], 'k=' + k);
    assert.equal(page.attr('hook-pry-k', 'aria-valuetext'), '引き離す量' + k + '。隙間はボルトの出ている長さ' + words[k]);
    assert.equal(page.text('hook-pry-k-out'), k + '／6（隙間はボルトの出ている長さ' + words[k] + '）');
    assert.equal(shift(straight), -C.pry(k) * 50 || 0, 'k=' + k);
    // The hook column opens with the first step, as the straight one does,
    // and stays there (its play is one step).
    assert.equal(shift(hook), -Math.min(C.pry(k), C.HOOK.pryPlay) * 50 || 0, 'k=' + k);
    assert.equal(shown(straight, 'out'), k >= 4);
    assert.equal(shown(hook, 'stop'), k >= 1);
    assert.equal(page.need('hook-pry-compare-explain-row').hidden, k === 0);
    // The brackets on the straight column only; the gap gets its bracket
    // and its name once it is wide enough to read (two steps and up).
    assert.ok(straight.querySelector('[data-part="reach-bracket"]'));
    assert.equal(Boolean(straight.querySelector('[data-part="gap-bracket"]')), k >= 2, 'k=' + k);
    assert.equal(Boolean(straight.querySelector('[data-part="gap-label"]')), k >= 2, 'k=' + k);
    assert.equal(hook.querySelector('[data-part="reach-bracket"]'), null);
    assert.equal(straight.getAttribute('data-door'), 'swing');
  }
  assert.equal(figure(page, 'pry', 'straight').querySelector('[data-part="door-label"] text').textContent, '扉');
  assert.equal(figure(page, 'pull', 'straight').querySelector('[data-part="door-label"] text').textContent, '戸');
  assert.deepEqual(['explain', 'pro', 'con'].map(n => page.text('hook-pry-compare-' + n)), SPEC.compare.pry);
  assert.deepEqual(copy(page.errors), []);
});

test('K6 in English: the bracket of the straight bolt reads Sticks out, as the text says, and stays clear of the words of the force', () => {
  const page = open({ lang: 'en' });
  const D = page.window.LatchDiagrams;
  for (let k = 0; k <= 6; k++) {
    page.input('hook-pry-k', k);
    const svg = figure(page, 'pry', 'straight');
    const reach = svg.querySelector('[data-part="reach-label"] text');
    assert.equal(reach.textContent, 'Sticks out', 'k=' + k);
    const x = Number(reach.getAttribute('x')), size = Number(reach.getAttribute('font-size'));
    assert.ok(x + D.measure(reach.textContent, size) <= 450 - 8 + 1e-6, 'k=' + k);
    const force = svg.querySelector('[data-part="force-label"]');
    if (force.parentNode.getAttribute('display') !== 'none') {
      assert.ok(x >= Number(force.getAttribute('x')) + D.measure(force.textContent, size) + 12, 'k=' + k);
    }
  }
  assert.match(page.text('hook-pry-k-out'), /than how far the bolt sticks out/);
  assert.deepEqual(copy(page.errors), []);
});

test('the two figures of a pair stand one above the other at every width (here and on card 07 of 座学)', () => {
  const css = read('css/base.css');
  // One column, and no rule for wider screens gives a pair two.
  assert.match(css, /\.pair\{display:grid;[^}]*grid-template-columns:minmax\(0,1fr\)\}/);
  const wide = css.match(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})+\s*\}/g) || [];
  assert.ok(wide.length > 0);
  for (const block of wide) assert.doesNotMatch(block, /\.pair[^-\w]/, block);
  // The pair is held to the width of one large figure, in the middle.
  assert.match(css, /\.card>\.pair\{width:100%;max-width:520px;justify-self:center\}/);
  // The title over each figure is bold and as large as the heading of a
  // card (16 to 18px), so that it reads before the names in the figure.
  const title = /\.pair-title\{([^}]*)\}/.exec(css)[1];
  const size = Number(/font-size:([\d.]+)rem/.exec(title)[1]) * 16;
  assert.ok(size >= 16 && size <= 18, String(size));
  assert.match(title, /font-weight:700/);
  // The whole view of the bypass sliding doors is as wide as a pair.
  assert.match(read('css/hook.css'), /#panel-hook \.card>\.hook-plan\{width:100%;max-width:520px;justify-self:center\}/);
  // Card 07 of 座学 draws the same two figures, without a title in them.
  const page = boot({ lang: 'ja', hash: '#theory-07' });
  for (const id of ['learn-07-straight', 'learn-07-hook']) {
    const svg = page.need(id);
    assert.equal(svg.closest('.pair') !== null, true, id);
    assert.ok(svg.querySelectorAll('text').some(t => t.textContent === '戸枠'), id);
    assert.equal(svg.querySelector('[data-part="title"]'), null, id);
    assert.equal(svg.querySelectorAll('text').some(t => /^(まっすぐなデッドボルト|鎌デッドボルト)$/.test(t.textContent)), false, id);
  }
  assert.deepEqual(copy(page.errors), []);
});

test('K6: while the slider moves the result is not read aloud; it is read once 300ms after the last change', () => {
  const page = open();
  page.input('hook-pry-k', 2);
  assert.equal(page.attr('hook-pry-result-live', 'aria-live'), 'off');
  page.tick(200);
  page.input('hook-pry-k', 3);
  page.tick(200);
  assert.equal(page.attr('hook-pry-result-live', 'aria-live'), 'off');
  page.tick(200);
  assert.equal(page.attr('hook-pry-result-live', 'aria-live'), 'polite');
  assert.equal(page.text('hook-pry-result-text'), SPEC.results.pry[1]);
  assert.deepEqual(copy(page.errors), []);
});

test('reduced motion: each button jumps to the end at once, with no frame in between', () => {
  const page = open({ reduce: true });
  for (const card of MOVING) {
    const before = page.pending.frames;
    page.click('hook-' + card + '-go');
    assert.equal(page.pending.frames, before, card);
    assert.equal(page.text('hook-' + card + '-result-text'), SPEC.results[card], card);
    // K1 turns the thumbturn back; the others start over.
    assert.equal(page.text('hook-' + card + '-go'), card === 'throw' ? 'サムターンを逆に回す' : '最初に戻す', card);
  }
  assert.equal(angle(figure(page, 'throw', 'hook')), 0);
  assert.equal(shift(figure(page, 'pull', 'straight')), -C.HOOK.pull * 50);
  assert.deepEqual(copy(page.errors), []);
});

test('the cards do not depend on each other', () => {
  const page = open({ reduce: true });
  page.click('hook-throw-go');
  assert.equal(page.text('hook-pull-result-text'), SPEC.idle);
  page.input('hook-pry-k', 5);
  page.click('hook-lock-edge');
  assert.equal(page.text('hook-throw-result-text'), SPEC.results.throw);
  assert.equal(page.text('hook-apart-result-text'), SPEC.idle);
  assert.deepEqual(copy(page.errors), []);
});

test('leaving the tab ends a movement at its end; leaving the window does not stop it', () => {
  const page = open();
  page.click('hook-pull-go');
  page.tick(100);
  page.winEvent('blur');
  assert.equal(page.attr('hook-pull-go', 'aria-disabled'), 'true');
  page.click('tab-door');
  assert.equal(page.text('hook-pull-result-text'), SPEC.results.pull);
  assert.equal(page.text('hook-pull-go'), '最初に戻す');
  assert.equal(shift(figure(page, 'pull', 'straight')), -C.HOOK.pull * 50);
  page.click('tab-hook');
  assert.equal(page.attr('hook-pull-go', 'aria-disabled'), null);
  assert.deepEqual(copy(page.errors), []);
});

test('a change of language keeps every card and fold as it was', () => {
  const page = open({ reduce: true });
  page.click('hook-throw-go');
  page.click('hook-lock-edge');
  page.input('hook-pry-k', 4);
  page.click('hook-table-summary');
  page.click('language');
  assert.equal(page.document.documentElement.lang, 'en');
  const H = page.window.LatchHookTab.TEXT.cards;
  assert.equal(page.text('hook-throw-result-text'), H.throw.result[1]);
  assert.equal(page.text('hook-throw-go'), 'Turn the thumbturn back');
  assert.equal(page.attr('hook-lock-edge', 'aria-checked'), 'true');
  assert.equal(page.text('hook-names-result-text'), H.names.results.edge[1]);
  assert.equal(page.need('hook-pry-k').value, '4');
  assert.equal(page.text('hook-pry-result-text'), H.pry.results.out[1]);
  assert.equal(page.attr('hook-pry-k', 'aria-valuetext'), 'Pried apart: 4. The gap is greater than how far the bolt sticks out');
  assert.equal(page.need('hook-table').open, true);
  assert.equal(angle(figure(page, 'throw', 'hook')), 0);
  // The figures speak English too.
  for (const svg of page.need('panel-hook').querySelectorAll('svg.figure')) assert.doesNotMatch(svg.textContent, /[ぁ-んァ-ヶ一-龠]/, svg.id);
  assert.deepEqual(copy(page.writes), [['latch-and-deadbolt-lang', 'en']]);
  assert.deepEqual(copy(page.errors), []);
});

test('nothing is saved by using the tab', () => {
  const page = open();
  for (const card of MOVING) page.click('hook-' + card + '-go');
  page.settle();
  page.input('hook-pry-k', 6);
  page.click('hook-lock-edge');
  page.click('hook-legend-summary');
  page.settle();
  assert.deepEqual(copy(page.writes), []);
  assert.deepEqual(copy(page.errors), []);
});

// The nine scenes and the state each one stops in.
const SCENES = {
  'hook-throw': page => {
    assert.equal(angle(figure(page, 'throw', 'hook')), 0);
    assert.equal(slid(figure(page, 'throw', 'straight')), C.HOOK.P * 50 + 6);
    assert.equal(page.text('hook-throw-result-text'), SPEC.results.throw);
    assert.equal(page.text('hook-throw-go'), 'サムターンを逆に回す');
    return 'card-hook-throw';
  },
  'hook-sliding-pull': page => {
    assert.equal(shift(figure(page, 'pull', 'straight')), -C.HOOK.pull * 50);
    assert.equal(shift(figure(page, 'pull', 'hook')), -C.HOOK.c * 50);
    assert.equal(shown(figure(page, 'pull', 'hook'), 'stop'), true);
    assert.equal(page.text('hook-pull-result-text'), SPEC.results.pull);
    return 'card-hook-pull';
  },
  'hook-names-meeting': page => {
    assert.equal(page.attr('hook-lock-meeting', 'aria-checked'), 'true');
    assert.equal(page.need('hook-names-plan').getAttribute('data-lock'), 'meeting');
    assert.equal(page.text('hook-names-result-text'), SPEC.results.meeting);
    return 'card-hook-names';
  },
  'hook-names-edge': page => {
    assert.equal(page.attr('hook-lock-edge', 'aria-checked'), 'true');
    assert.equal(page.need('hook-names-plan').getAttribute('data-lock'), 'edge');
    assert.equal(page.text('hook-names-result-text'), SPEC.results.edge);
    return 'card-hook-names';
  },
  'hook-meeting-slide': page => {
    for (const bolt of BOLTS) assert.equal(shown(figure(page, 'slide', bolt), 'stop'), true);
    assert.equal(page.text('hook-slide-result-text'), SPEC.results.slide);
    return 'card-hook-slide';
  },
  'hook-meeting-pull-apart': page => {
    assert.equal(shown(figure(page, 'apart', 'straight'), 'out'), true);
    assert.equal(shown(figure(page, 'apart', 'hook'), 'stop'), true);
    assert.equal(page.text('hook-apart-result-text'), SPEC.results.apart);
    return 'card-hook-apart';
  },
  'hook-pry-holding': page => {
    assert.equal(page.need('hook-pry-k').value, '3');
    assert.equal(page.text('hook-pry-result-text'), SPEC.results.pry[1]);
    assert.equal(shown(figure(page, 'pry', 'straight'), 'out'), false);
    assert.equal(shown(figure(page, 'pry', 'hook'), 'stop'), true);
    assert.equal(page.attr('hook-pry-result-live', 'aria-live'), 'polite');
    return 'card-hook-pry';
  },
  'hook-pry-out': page => {
    assert.equal(page.need('hook-pry-k').value, '4');
    assert.equal(page.text('hook-pry-result-text'), SPEC.results.pry[2]);
    assert.equal(shown(figure(page, 'pry', 'straight'), 'out'), true);
    return 'card-hook-pry';
  },
  'hook-compare-table': page => {
    assert.equal(page.need('hook-table').open, true);
    assert.equal(page.visible('hook-table-summary'), true);
    assert.equal(page.active.id, 'hook-table-summary');
    return 'hook-table';
  }
};
// The first states (the links of the round numbers): as the page opens.
for (const card of ['throw', 'pull', 'slide', 'apart']) {
  SCENES['hook-' + card + '-start'] = page => {
    assert.equal(page.text('hook-' + card + '-result-text'), SPEC.idle);
    assert.equal(page.text('hook-' + card + '-go'), SPEC.go[card]);
    return 'card-hook-' + card;
  };
}
SCENES['hook-pry-start'] = page => {
  assert.equal(page.need('hook-pry-k').value, '0');
  assert.equal(page.text('hook-pry-result-text'), SPEC.results.pry[0]);
  assert.ok(page.need('hook-pry-compare').classList.contains('is-idle'));
  return 'card-hook-pry';
};

test('the scenes: each opens this tab and shows its card in the state it stops in, without moving', () => {
  // The fold of the legend is opened by the page (cardlink.test.cjs).
  assert.deepEqual(Object.keys(SCENES).sort(), C.SCENES.hook.filter(n => !C.legendFold(n)).sort());
  for (const [name, check] of Object.entries(SCENES)) {
    const page = boot({ lang: 'ja', hash: '#' + name });
    assert.equal(page.attr('tab-hook', 'aria-selected'), 'true', name);
    assert.equal(page.visible('panel-hook'), true, name);
    const card = check(page);
    assert.equal(page.scrolled.at(-1).id, card, name);
    if (card.startsWith('card-')) assert.equal(page.active.id, card + '-head', name);
    assert.equal(page.pending.frames, 0, name);
    assert.deepEqual(copy(page.errors), [], name);
  }
  // From another tab, and while a movement runs.
  const page = boot({ lang: 'ja' });
  page.click('tab-hook');
  page.click('hook-apart-go');
  page.tick(50);
  page.hash('#hook-sliding-pull');
  assert.equal(page.attr('tab-hook', 'aria-selected'), 'true');
  assert.equal(page.text('hook-apart-result-text'), SPEC.results.apart);
  assert.equal(page.text('hook-pull-result-text'), SPEC.results.pull);
  assert.deepEqual(copy(page.errors), []);
});

// ---- The figures on their own (as the tab 座学 draws them).

const win = load(['core.js', 'draw.js', 'ui.js', 'hook.js']);
const H = win.LatchHookTab, D = win.LatchDiagrams, S = H.SIDE;
let count = 0;
const fresh = () => svgIn(win, 'test-hook-' + (++count));
const texts = svg => svg.querySelectorAll('text').filter(t => !t.closest('[display="none"]'));
const box = node => ({ x: Number(node.getAttribute('x')), y: Number(node.getAttribute('y')), w: Number(node.getAttribute('width')), h: Number(node.getAttribute('height')) });
const RAD = Math.PI / 180;
const turn = (p, a) => [p[0] * Math.cos(a * RAD) - p[1] * Math.sin(a * RAD), p[0] * Math.sin(a * RAD) + p[1] * Math.cos(a * RAD)];

test('F2: the parts, each with its name and a leader; the door and the frame in different patterns; no marker', () => {
  for (const bolt of BOLTS) {
    for (const lang of ['ja', 'en']) {
      const svg = fresh();
      H.drawSide(svg, { lang, bolt, door: 'sliding', thrown: 1, gap: 0 });
      assert.equal(svg.getAttribute('viewBox'), '0 0 ' + S.w + ' ' + S.h);
      const parts = ['frame', 'strike', 'strike-box', 'door', 'lock-case', 'faceplate'].concat(bolt === 'hook' ? ['hook', 'pivot'] : ['deadbolt']);
      for (const part of parts) {
        assert.ok(svg.querySelector('[data-part="' + part + '"]'), bolt + ' ' + part);
        const name = svg.querySelector('[data-part="' + part + '-label"]');
        assert.ok(name, bolt + ' name of ' + part);
        assert.equal(name.querySelectorAll('line').length, 2, bolt + ' leader of ' + part);
      }
      assert.match(svg.querySelector('[data-part="door"]').getAttribute('fill'), /pattern-wood/);
      assert.match(svg.querySelector('[data-part="frame"]').getAttribute('fill'), /pattern-hatch/);
      assert.equal(svg.querySelectorAll('marker').length, 0);
      assert.equal(svg.querySelector('[data-part="lock-case"]').getAttribute('stroke-dasharray'), D.LINE.case.dash);
      // The figure tells where it is seen from, on screen and read aloud.
      assert.match(svg.querySelector('title').textContent, lang === 'ja' ? /室内側から見た断面/ : /seen from the room side/);
      // On a white card of its own (no leader), so that it does not read as
      // the name of a part.
      const view = svg.querySelector('[data-part="view-label"]');
      assert.equal(view.textContent, lang === 'ja' ? '室内側から見た図' : 'From theroom side');
      assert.equal(view.querySelector('rect').getAttribute('fill'), D.PAPER);
      assert.equal(view.querySelectorAll('line').length, 0);
      // Every text at least 22 units (11px when the column is 225px wide).
      for (const t of texts(svg)) assert.ok(Number(t.getAttribute('font-size')) >= 22, t.textContent);
      assert.ok(D.pxFor(22, S.w, 239) >= D.MIN_PX);
    }
  }
});

test('F2: the hook turns inside the lock case, its slots follow the turn, and its tip waits c behind the strike', () => {
  const G = H.sideGeometry();
  const faceIn = S.edge - S.face, strikeBack = S.edge + S.gap + S.plate;
  // Thrown, the tip is c (and a hairline) behind the back of the strike.
  assert.ok(Math.abs(G.pivot[0] + G.tip[0] - strikeBack - (C.HOOK.c * S.unit + S.clear)) < 1e-9);
  // It meets the solid strike below the slot.
  assert.ok(G.pivot[1] + G.tip[1] > G.strikeSlot[1] + 4);
  // In the case (-90 degrees) the whole hook stays inside the lock case.
  const caseX = faceIn - S.lockCase.depth;
  for (const p of G.pts) {
    const q = turn(p, -90), x = G.pivot[0] + q[0], y = G.pivot[1] + q[1];
    assert.ok(x < faceIn && x > caseX && y > S.yc - S.lockCase.up && y < S.yc + S.lockCase.down, x + ',' + y);
  }
  // At every step of the turn, what crosses a plate is within its slot.
  const strips = [[faceIn, S.edge, G.faceSlot], [S.edge + S.gap, strikeBack, G.strikeSlot]];
  for (let a = -90; a <= 0; a += 1) {
    for (const p of G.pts) {
      const q = turn(p, a), x = G.pivot[0] + q[0], y = G.pivot[1] + q[1];
      for (const [x0, x1, slot] of strips) if (x >= x0 && x <= x1) assert.ok(y > slot[0] && y < slot[1], a + ': ' + y);
    }
  }
  // The slots are long (縦長) for the hook, and as tall as the straight bolt
  // (with a little room above and below it) for the straight one.
  const svg = fresh();
  H.drawSide(svg, { bolt: 'straight' });
  for (const part of ['faceplate', 'strike']) {
    const rects = svg.querySelector('[data-part="' + part + '"]').querySelectorAll('rect').map(box);
    const straightSlot = rects[1].y - (rects[0].y + rects[0].h);
    assert.equal(straightSlot, S.bolt.height + 2 * S.bolt.room, part);
    assert.ok(G.faceSlot[1] - G.faceSlot[0] > straightSlot * 1.3, part);
    assert.ok(G.strikeSlot[1] - G.strikeSlot[0] > straightSlot * 1.3, part);
  }
});

// How far the thrown hook reaches up and down at x (the outline cut by a
// vertical line).
function hookSpan(G, x) {
  let lo = Infinity, hi = -Infinity;
  G.pts.forEach((p, i) => {
    const q = G.pts[(i + 1) % G.pts.length], x0 = G.pivot[0] + p[0], x1 = G.pivot[0] + q[0];
    if ((x0 - x) * (x1 - x) > 0 || x0 === x1) return;
    const y = G.pivot[1] + p[1] + (q[1] - p[1]) * (x - x0) / (x1 - x0);
    lo = Math.min(lo, y); hi = Math.max(hi, y);
  });
  return hi - lo;
}

test('F2: seen from the room side, the straight deadbolt shows its height, about as tall as the band of the hook looks; the two differ in the end', () => {
  const G = H.sideGeometry();
  // The band of the hook where it crosses the faceplate and the strike, and
  // the room it takes up and down where it bends at the pivot and where it
  // curls behind the strike.
  const band = G.bottom - G.top, bend = hookSpan(G, G.pivot[0]), curl = hookSpan(G, G.strikeBack + 15);
  assert.equal(band, S.hook.band);
  assert.ok(hookSpan(G, S.edge + S.gap + S.plate / 2) - band < 0.5, 'the band crosses the strike level');
  // Not a thin rod: taller than the band where it crosses the plates (by
  // half or more), and not taller than the hook where it bends or curls.
  assert.ok(S.bolt.height >= band * 1.5, String(S.bolt.height));
  assert.ok(S.bolt.height < Math.min(bend, curl), bend + ' ' + curl);
  for (const lang of ['ja', 'en']) {
    for (const [gap, out] of [[0, false], [0.3, false], [0.6, false], [0.9, false], [1.2, true], [1.5, true], [1.8, true]]) {
      const svg = fresh();
      H.drawSide(svg, { lang, bolt: 'straight', door: 'swing', gap, brackets: true });
      const bolt = box(svg.querySelector('[data-part="deadbolt"]'));
      // As tall as given, in the middle of the slots (the room above and below kept).
      assert.equal(bolt.h, S.bolt.height);
      assert.equal(bolt.y + bolt.h / 2, S.yc);
      // Where its end is: still in the strike below a pull of P, clear of it from P on.
      const end = bolt.x + bolt.w + slid(svg) + shift(svg);
      if (out) assert.ok(end <= S.edge + S.gap + 1e-9, gap + ': ' + end);
      else assert.ok(end > S.edge + S.gap + S.plate / 2, gap + ': ' + end);
      assert.equal(shown(svg, 'out'), out, 'k ' + gap);
      // The brackets (with their white edging) stay off the bolt.
      for (const name of ['reach-bracket', 'gap-bracket']) {
        const node = svg.querySelector('[data-part="' + name + '"]');
        if (!node) continue;
        // M x0 y-7 V y+7 M x0 y H x1 M x1 y-7 V y+7
        const nums = node.querySelector('path').getAttribute('d').match(/-?[\d.]+/g).map(Number);
        const edge = Number(node.querySelector('path').getAttribute('stroke-width')) / 2;
        const top = nums[1] - edge, bottom = nums[2] + edge;
        assert.ok(top > bolt.y + bolt.h || bottom < bolt.y, name + ' ' + gap + ': ' + top + '..' + bottom);
      }
      // 抜けた sits clear of the bolt that left the strike.
      if (out) {
        const tag = svg.querySelector('[data-part="out-tag"] rect');
        if (tag) assert.ok(Number(tag.getAttribute('x')) > end + 4, 'out tag ' + gap);
      }
    }
  }
});

test('F2: one value for both columns; the straight bolt goes with it, the hook stops at its play', () => {
  for (const [gap, out] of [[0.6, false], [1.2, true], [1.5, true]]) {
    const a = fresh(), b = fresh();
    H.drawSide(a, { bolt: 'straight', door: 'swing', gap });
    H.drawSide(b, { bolt: 'hook', door: 'swing', gap });
    assert.equal(shift(a), -gap * S.unit);
    assert.equal(shift(b), -C.HOOK.pryPlay * S.unit);
    assert.equal(shown(a, 'out'), out);
    assert.equal(shown(b, 'stop'), true);
    assert.equal(shown(a, 'force'), true);
    assert.match(b.querySelector('desc').textContent, /扉は少し動いたところで、鎌が受座の裏に引っかかって止まっています。/);
  }
  const shut = fresh();
  H.drawSide(shut, { bolt: 'hook', thrown: 0 });
  assert.equal(angle(shut), -90);
  assert.equal(shown(shut, 'force'), false);
  assert.equal(shut.querySelector('desc').textContent, '鎌は錠箱の中に引っ込んでいます。');
  // The stop mark is a circle with ここで止まる, the way out a tag 抜けた (words, not colors).
  const held = fresh();
  H.drawSide(held, { bolt: 'hook', gap: 1.5, lang: 'ja' });
  assert.match(held.querySelector('[data-part="stop-label"]').textContent, /ここで止まる/);
  const out = fresh();
  H.drawSide(out, { bolt: 'straight', gap: 1.5, lang: 'ja' });
  assert.equal(out.querySelector('[data-part="out-tag"]').textContent, '抜けた');
});

test('F3: the meeting stiles from above, the outside up; the whole view with both kinds of lock', () => {
  const P = H.PLAN;
  for (const lang of ['ja', 'en']) {
    for (const bolt of BOLTS) {
      const svg = fresh();
      H.drawPlan(svg, { lang, view: 'meeting', bolt, apart: C.HOOK.pull });
      assert.equal(svg.getAttribute('viewBox'), '0 0 ' + P.meeting.w + ' ' + P.meeting.h);
      const up = svg.querySelector('[data-side="outside"]'), down = svg.querySelector('[data-side="room"]');
      assert.ok(Number(up.getAttribute('y')) < Number(down.getAttribute('y')));
      assert.equal(up.textContent, lang === 'ja' ? '室外' : 'Outside');
      assert.ok(svg.querySelector('[data-part="' + (bolt === 'hook' ? 'hook' : 'deadbolt') + '"]'));
      for (const t of texts(svg)) assert.ok(Number(t.getAttribute('font-size')) >= 22, t.textContent);
      assert.equal(svg.querySelectorAll('marker').length, 0);
    }
    const whole = fresh();
    H.drawPlan(whole, { lang, view: 'whole', lock: null });
    assert.equal(whole.querySelectorAll('[data-part="hook"]').length, 3);
    assert.equal(whole.querySelectorAll('[data-part="lock-ring"]').length, 0);
    for (const part of ['frame-label', 'outer-door-label', 'inner-door-label', 'meeting-label', 'meeting-lock-label', 'edge-lock-label', 'edge-lock-left-label', 'strike-label', 'lock-case-label', 'hook-name-label', 'outside-label', 'room-label']) {
      assert.ok(whole.querySelector('[data-part="' + part + '"]'), part);
    }
    for (const t of texts(whole)) assert.ok(Number(t.getAttribute('font-size')) >= 20, t.textContent);
    assert.ok(D.pxFor(20, P.whole.w, 278) >= D.MIN_PX);
  }
  // Sliding sideways moves nothing; both bolts hold.
  const slide = fresh();
  H.drawPlan(slide, { view: 'meeting', bolt: 'straight', slide: 1 });
  assert.equal(pose(slide, 'outer'), 'translate(0 0)');
  assert.equal(shown(slide, 'stop'), true);
  assert.equal(slide.querySelector('[data-pose="slide"]').querySelectorAll('polygon').length, 2);
});

test('F2 and F3 in black and white: the fills that meet differ by 40 or more in gray, and the lines differ', () => {
  const M = D.MATERIALS, L = name => D.luma(M[name].fill);
  // The bolt and the hook sit in white (the strike box, the lock case) and
  // never touch the dark plates (a hairline is left where they meet).
  for (const [a, b] of [['deadbolt', 'linkage'], ['plate', 'linkage'], ['deadbolt', 'door'], ['plate', 'door']]) assert.ok(Math.abs(L(a) - L(b)) >= 40, a + '/' + b);
  assert.ok(S.clear > 0 && H.PLAN.meeting.clear > 0);
  assert.notEqual(D.LINE.case.dash, D.LINE.before.dash);
  // No gradients in these printed figures.
  const svg = fresh();
  H.drawSide(svg, { bolt: 'hook', thrown: 1, turn: true });
  assert.equal(svg.querySelectorAll('linearGradient').length, 0);
  const plan = fresh();
  H.drawPlan(plan, { view: 'whole', lock: 'edge' });
  assert.equal(plan.querySelectorAll('linearGradient').length, 0);
  // The legend names every line and pattern the figures use, with no names of colors.
  const legend = H.TEXT.folds.legend.map(item => item.text[0]).join('');
  for (const w of ['斜線：戸枠', '破線の四角：錠箱', '細かい点線：動く前の位置', '細い平行線', '実線の箱：箱受', '黒い丸：支点']) assert.ok(legend.includes(w), w);
  assert.doesNotMatch(legend, /赤|青|緑|橙|オレンジ|金色|黄色|紫|真鍮/);
});

// ---- Where the lock is seen; plain notes; 3 of 6.

test('the tab starts with where a hook bolt is seen; card 3 says its drawing puts examples together; the notes say the hook is drawn turned, in plain words', () => {
  const page = boot({ lang: 'ja', hash: '#hook' });
  const guide = page.need('panel-hook').firstElementChild.textContent;
  assert.match(guide, /^先が鎌の形をしたデッドボルトは、玄関の引き戸のように、戸を横に滑らせて開ける扉の錠に使われます。/);
  // Card 3: the line about the drawing comes right before the figure.
  const card = page.need('card-hook-names');
  const leads = card.querySelectorAll('.lead');
  assert.equal(leads.length, 2);
  assert.equal(leads[1].textContent, '錠が付く場所の例を、1つの図にまとめて描いています。錠の名前の説明は、座学08にあります。');
  assert.ok(leads[1].nextElementSibling.classList.contains('stage') || leads[1].nextElementSibling.querySelector('svg'), 'the figure follows the line');
  // The notes (K3 and 座学08; K4 and K5 send the reader to K3) say it the
  // plain way: the hook as it really is first (it turns up and down, its
  // curl points down), then that the curl, which cannot be seen from above,
  // is laid on its side, each with the frame below that shows it.
  // Neither the older words (laid into the plane of the plan; turned so
  // that it shows) are left.
  const all = page.need('panel-hook').textContent + page.need('panel-learn').textContent;
  assert.doesNotMatch(all, /面に倒して描|見えるように向きを変えて描/);
  assert.equal((all.match(/本当の鎌は上下に回り、この例では曲がりが下を向いています（下の左の図）。上からは見えないその曲がりを、この図では横に倒して描いています（下の右の図）。/g) || []).length, 2);
  const en = boot({ lang: 'en', hash: '#hook' });
  assert.match(en.need('panel-hook').firstElementChild.textContent, /^A deadbolt whose tip is shaped like a sickle is used in the locks of doors that slide sideways, such as a sliding front door\./);
  const enAll = en.need('panel-hook').textContent + en.need('panel-learn').textContent;
  assert.doesNotMatch(enAll, /laid flat|is drawn turned so that it shows/);
  assert.equal((enAll.match(/A real hook turns up and down; in this example its curl points down \(the left frame below\)\. The curl cannot be seen from above, so this drawing shows it laid on its side \(the right frame below\)\./g) || []).length, 2);
  assert.deepEqual(copy(page.errors.concat(en.errors)), []);
});

test('card 6 at 3 of 6 (the scene hook-pry-holding): the gap is about as wide as the bolt sticks out, and the bolt is still in', () => {
  const page = boot({ lang: 'ja', hash: '#hook-pry-holding' });
  assert.equal(page.text('hook-pry-k-out'), '3／6（隙間はボルトの出ている長さとほぼ同じ）');
  assert.equal(page.text('hook-pry-result-text'), '鎌は少し動いて受座の裏で止まり、まっすぐなデッドボルトもまだ受座に入っています。');
  // Only one step is said to be about the same: just below how far the bolt sticks out.
  const near = [0, 1, 2, 3, 4, 5, 6].filter(k => C.pry(k) < C.HOOK.P && C.pry(k) >= 0.85 * C.HOOK.P);
  assert.deepEqual(near, [3]);
  const en = boot({ lang: 'en', hash: '#hook-pry-holding' });
  assert.equal(en.text('hook-pry-k-out'), '3 of 6 (the gap is about equal to how far the bolt sticks out)');
  en.input('hook-pry-k', 4);
  assert.equal(en.attr('hook-pry-k', 'aria-valuetext'), 'Pried apart: 4. The gap is greater than how far the bolt sticks out');
  assert.deepEqual(copy(page.errors.concat(en.errors)), []);
});
