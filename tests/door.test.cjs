'use strict';
// The tab 「ドアまわり」: texts, controls, the plans E2 and E3, the front view
// E1, the drag and the slider of card 3, the movements of cards 2 and 5,
// the scenes, and the options given to the section of card 6.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { boot, load, svgIn, copy, makeMatrix, read, ROOT } = require('./harness.cjs');
const C = require('../core.js');

const CARDS = ['card-door-front', 'card-door-swing', 'card-door-move', 'card-door-hinge', 'card-door-view', 'card-door-edge'];
const text = (page, id) => page.text(id);
const leafAngle = (page, svgId) => {
  const t = page.$(svgId).querySelector('[data-part="door-leaf"]').getAttribute('transform');
  return Number(/rotate\((-?[\d.]+)/.exec(t)[1]);
};
const turnAngle = (page, svgId) => Number(/rotate\((-?[\d.]+)/.exec(page.$(svgId).querySelector('[data-part="handing-turn"]').getAttribute('transform'))[1]);
const off = (node) => node.classList.contains('door-off');
const fonts = svg => svg.querySelectorAll('text').map(t => Number(t.getAttribute('font-size')));
const num = (node, name) => Number(node.getAttribute(name));

// ---- The texts of the specification (results, notes), word for word.
// Card 4 after outward is chosen in card 2: its drawing is the one of
// card 2 turned 180 degrees, and the line under the result says so.
const SPEC_TURNED = S => S === '外開き' ? 'この図は、2の図を180度回した向きです。' : '';
const SPEC = {
  start: '部品の名前を押すと、ここに説明が出ます。',
  m1: {
    door: '開け閉めする板で、蝶番で戸枠に取り付けます。',
    frame: '壁にあけた出入り口のまわりを囲む部分で、閉めた扉はこの中に納まります。',
    // The other name of the hinge (丁番) is a sentence of its own, so that
    // no brackets stand inside brackets.
    hinge: '扉と戸枠をつなぐ金具です。扉は蝶番の軸を中心に回って開け閉めします。この扉では室外側に見えます。扉や窓などの建具（たてぐ）の資料では、丁番（ちょうばん）とも呼びます。',
    'hinge-side': '扉の左右の縁のうち、蝶番のある側です。',
    'lock-side': '扉の左右の縁のうち、錠のある側です。',
    handle: '扉を開け閉めするときに持つ取っ手で、図の形はレバーハンドルです（丸いノブの形もあります）。',
    cylinder: '室外側から鍵を差し込む部品で、鍵穴は中で回る筒（内筒）にあり、合う鍵を回すと施錠（せじょう）と開錠（かいじょう）ができます。',
    thumbturn: '室内側のつまみで、鍵を使わずに施錠（せじょう）と開錠（かいじょう）ができます。'
  },
  m2: {
    out: ['扉は室外側へ開きます。', '外開き', '蝶番が室外側に、戸当たりが室内側にあるので、扉は室外側にしか開きません。',
      '扉が室内側に開かないので、脱いだ靴を玄関に置いたままにできます。', '扉を開けるときは、室外側に扉が回るだけの空きが要ります。'],
    in: ['扉は室内側へ開きます。', '内開き', '蝶番が室内側に、戸当たりが室外側にあるので、扉は室内側にしか開きません。',
      '扉を開けても、室外側の通り道をふさぎません。', '扉が回る所には物を置けず、玄関なら脱いだ靴に扉が当たります。']
  },
  m3: {
    closed: '扉は閉まっていて、戸当たりに当たっています。',
    open: (S, a) => '扉は' + S + 'へ' + a + '度開いています。',
    blocked: S => '扉は戸当たりに当たって、' + S + 'へは開きません。',
    note: '閉めた扉を戸枠に留めておく棒は、「ラッチボルト」タブで見ます。'
  },
  m4: (P, H) => '引いて開ける側（' + P + '）から見て蝶番が' + H + 'にあるので、この扉は' + H + '勝手です。',
  // After a new swing in card 2 has set card 4 back: the line right under
  // its buttons, why it starts with this door (m4reason: S the swing, D
  // the side of the hinges, 蝶番を右に付けた or 蝶番を左に付けた), and the
  // line under the result, why the handing follows (m4kept: the button
  // chosen before is the one of the start, and only the hinges went back
  // to where they are in the plan of card 2). For a door that opens
  // outward, a sentence says that this drawing is the one of card 2 turned
  // 180 degrees (the hinges look to be on the other side).
  m4reason: (S, D) => '2で' + S + 'を選んだので、' + D + '扉から始めます。',
  m4changed: (S, B, P, H) => SPEC_TURNED(S) + '蝶番の場所は2の図と同じですが、引いて開ける側が' + P + 'に変わったので、' + H + '勝手になります。',
  m4kept: (S, B, P, H) => 'ボタンは「' + B + '」のままですが、蝶番は2の図と同じ場所に戻りました。' + SPEC_TURNED(S) + '引いて開ける側が' + P + 'に変わったので、' + H + '勝手になります。',
  // Who stands at the bottom (the person who pulls the door open) and where
  // that person stands for an outswing door (outside: the room is at the top).
  // Two sentences: who stands at the bottom, then where that person stands
  // and how the plan stands to the one of cards 2 and 3.
  m4lead: '図は、扉を手前に引いて開ける人を下に置いて描いています。外開きではその人が室外に立つので、2と3の図を180度回した向き（上が室内）になり、上下も左右も入れ替わります。',
  m5: {
    pull: (P, H) => '引いて開ける側（' + P + '）から見ると蝶番は' + H + 'にあり、この扉は' + H + '勝手です。',
    other: (O, H) => '反対側（' + O + '）から見ると、蝶番のある側は' + H + 'になります。',
    note: '勝手をどちら側から見て決めるかは、メーカーや扉の種類によって違うことがあります。'
  },
  m6: {
    edge: '扉の厚みの側にある細い面で、戸先の木口にフロントが付きます。',
    faceplate: '木口に見える金属の板で、ラッチボルトとデッドボルトはここから出入りします。',
    case: '扉の中に埋め込まれた箱で、ハンドル・サムターン・シリンダー（鍵）の動きを、中の仕組み（図では省略）で棒に伝えます。',
    latch: '扉を閉めるだけで受座の穴に入る棒で、先の片側が斜めになっています（「ラッチボルト」タブ）。',
    deadbolt: '鍵かサムターンで出し入れする、先が四角い棒です（「デッドボルト」タブ）。',
    strike: '戸枠に付く金具（ストライク）で、棒が入る穴があります。',
    lip: '受座の縁の曲がった所で、閉まってくるラッチボルトの斜面がここを滑ります。',
    'strike-box': '受座の裏で穴の奥を覆う箱で、穴に入った棒の先はこの中に納まります（トロヨケとも呼びます）。',
    'door-stop': '戸枠から張り出した所で、閉めた扉はここに当たって止まります（この扉では室内側）。',
    // The two names to tell apart first come right after the lead.
    first: 'まずは、上の段のラッチボルトと下の段のデッドボルトを見分けられれば十分です。',
    notes: ['この向きの断面図と部品の名前は、ほかのタブでも使います。']
  },
  guide: '扉と戸枠のまわりの部品の名前を確かめ、扉をドラッグで開け閉めして、外開きと内開き、右勝手と左勝手の違いを見ます。',
  // This tool's own use (both bolts), then in one sentence the use of the
  // trade (the deadbolt), with where the help says more (under 閂).
  bolt: '扉と戸枠の境界をまたいで扉を留める棒を、閂（かんぬき）と呼びます。このツールでは説明のために、ラッチボルトとデッドボルトの2本をまとめて閂と呼び、先の形の違いと動きを見ていきます。錠のメーカーの用語集や防犯の案内では、デッドボルトを「かんぬき」と書いています。くわしくは、画面の上の「?」で開くヘルプの「言葉」にまとめています。',
  boltLink: '門と玄関の閂の図（座学01）',
  groups: ['部品の名前', '外開きと内開き', '右勝手と左勝手', '扉の端の断面'],
  four: ['外開き・右勝手（このツールの玄関の例）', '外開き・左勝手', '内開き・右勝手', '内開き・左勝手'],
  fourNotes: ['どの図も、引いて開ける側を下にして描きました。', '勝手をどちら側から見て決めるかは、メーカーや扉の種類によって違うことがあります。']
};
const sentences = s => (s.match(/。/g) || []).length;

test('the panel: the guide first, four groups, six cards numbered 1-6, the folds', () => {
  const page = boot({ lang: 'ja' });
  assert.deepEqual(copy(page.errors), []);
  const panel = page.need('panel-door');
  assert.equal(panel.firstElementChild.className, 'tab-guide');
  assert.equal(panel.firstElementChild.textContent, SPEC.guide);
  // Under the guide: what a bolt (閂) is, with a link that opens card 01 of 座学.
  const bolt = panel.children[1];
  assert.equal(bolt.className, 'door-bolt-note');
  assert.equal(bolt.textContent, SPEC.bolt + SPEC.boltLink);
  assert.equal(page.attr('door-bolt-link', 'href'), '#theory-01');
  assert.deepEqual(panel.querySelectorAll('.group-title').map(n => n.textContent), SPEC.groups);
  // The headings of the groups carry no number (only the cards do).
  assert.equal(panel.querySelectorAll('.group-num').length, 0);
  assert.deepEqual(panel.querySelectorAll('article.card').map(n => n.id), CARDS);
  assert.deepEqual(panel.querySelectorAll('article.card .num').map(n => n.textContent), ['1', '2', '3', '4', '5', '6']);
  assert.deepEqual(panel.querySelectorAll('details').map(d => [d.id, d.open]), [['door-four', false], ['door-legend', false], ['door-simple', false]]);
  // Every id of the tab starts with its name.
  for (const node of panel.all()) if (node.id) assert.match(node.id, /^(door-|card-door-)/, node.id);
});

test('the line on the bolt says what this tool calls a bolt, then in one sentence how the trade uses the word, in the words of the help, which says more', () => {
  const page = boot({ lang: 'en' });
  const bolt = page.need('panel-door').children[1].textContent;
  // In English, bolt is the plain word for both: the line names the two
  // bolts the tool looks at, without calling them “bolts” as a name.
  assert.match(bolt, /to hold the door shut is a bolt\. This tool looks at two such bolts together, the latch bolt and the deadbolt, /);
  assert.doesNotMatch(bolt, /are called “bolts”|is called a “bolt”/);
  // After what this tool calls it: the use of the trade, as the Japanese
  // word kannuki (never as if the English word bolt meant the deadbolt),
  // and where the help says more.
  assert.match(bolt, /and how they move\. In Japanese, this tool calls both of them kannuki, while Japanese lock makers’ glossaries and crime-prevention guides use kannuki for the deadbolt alone\. There is more under Words in the help \(the \? button at the top\)\.A gate bolt/);
  assert.doesNotMatch(bolt, /“bolt” means the deadbolt|deadbolt bolts|the English word/);
  page.click('help-open');
  const help = page.need('help').textContent;
  // The help tells the Japanese word, kannuki, that the tool uses for both, in the same words.
  assert.match(help, /This tool uses the Japanese word for it, kannuki, for both the latch bolt and the deadbolt\. Japanese lock makers’ glossaries and crime-prevention guides use kannuki for the deadbolt alone\./);
  assert.doesNotMatch(help, /“bolt” means the deadbolt/);
  assert.ok(page.need('help').querySelectorAll('h3').map(h => h.textContent).includes('Words'));
  const ja = boot({ lang: 'ja' });
  const line = ja.need('panel-door').children[1];
  // The sentence of the trade comes right after what this tool calls a bolt (and before the link).
  assert.equal(line.textContent, SPEC.bolt + SPEC.boltLink);
  const trade = '錠のメーカーの用語集や防犯の案内では、デッドボルトを「かんぬき」と書いています。';
  assert.ok(line.textContent.indexOf('このツールでは説明のために') < line.textContent.indexOf(trade));
  // 「かんぬき」 and 「言葉」 do not break inside.
  assert.deepEqual(line.querySelectorAll('.nowrap').map(n => n.textContent), ['（かんぬき）', '「かんぬき」', '「言葉」']);
  ja.click('help-open');
  assert.ok(ja.need('help').textContent.includes(trade));
  assert.ok(ja.need('help').querySelectorAll('h3').map(h => h.textContent).includes('言葉'));
  assert.deepEqual(copy(page.errors.concat(ja.errors)), []);
});

test('one control in each card (card 3: the slider and the drag together)', () => {
  const page = boot({ lang: 'ja' });
  for (const id of CARDS) {
    const card = page.need(id);
    const controls = card.querySelectorAll('.radio-row, .names, .btn-row, .slider, .controls');
    assert.equal(controls.length, 1, id);
  }
  // The drag needs no control of its own: it is on the figure of card 3 only.
  assert.ok(page.$('door-plan').querySelector('[data-door-drag]'));
  for (const id of ['door-swing-plan', 'door-hinge-plan', 'door-view-plan', 'door-front-view']) assert.equal(page.$(id).querySelector('[data-door-drag]'), null, id);
  // Cards 1 and 6 put the result right under the figure.
  for (const id of ['card-door-front', 'card-door-edge']) {
    const kids = page.need(id).children.map(n => n.className.split(' ')[0]);
    assert.ok(kids.indexOf('result') === kids.indexOf('stage') + 1, id + ' ' + kids.join(','));
  }
  // Card 6: its names right under the result, and its fixed line under
  // the names (the two names to tell apart first stand above the figure), so that the figure, the result and a name pressed fit on
  // one phone screen. The names take three columns from 24rem on phones.
  const edge = page.need('card-door-edge').children.map(n => n.className.split(' ')[0]);
  assert.deepEqual(edge.slice(edge.indexOf('stage')), ['stage', 'result', 'names', 'note']);
  assert.match(read('css/door.css'), /@media screen and \(min-width:24rem\) and \(max-width:599\.98px\)\{\s*#door-m6-names\{grid-template-columns:repeat\(3,minmax\(0,1fr\)\)\}/);
});

test('card 1: every name gives the text of the specification, in one sentence (the hinge: with its other name)', () => {
  const page = boot({ lang: 'ja' });
  assert.equal(text(page, 'door-m1-result-text'), SPEC.start);
  for (const [part, expected] of Object.entries(SPEC.m1)) {
    page.click('door-m1-' + part);
    assert.equal(text(page, 'door-m1-result-text'), expected, part);
    assert.equal(sentences(expected), part === 'hinge' ? 4 : 1, part);
    assert.doesNotMatch(expected, /（[^）]*（/, part);
    assert.equal(page.attr('door-m1-' + part, 'aria-pressed'), 'true');
    // The chosen part has a thick outline, and only its names are marked.
    const svg = page.$('door-front-view');
    assert.equal(svg.querySelector('[data-part="picked"]').getAttribute('data-name'), part);
    const picked = svg.querySelectorAll('.door-name.is-picked').map(n => n.getAttribute('data-name'));
    assert.ok(picked.length >= 1 && picked.every(n => n === part), part + ' ' + picked);
  }
  // Pressed again: nothing chosen.
  page.click('door-m1-thumbturn');
  assert.equal(text(page, 'door-m1-result-text'), SPEC.start);
  assert.equal(page.$('door-front-view').querySelector('[data-part="picked"]'), null);
  assert.equal(page.$('door-front-view').querySelectorAll('.is-picked').length, 0);
  // The hinge side, the lock side and the handle are named in both views.
  page.click('door-m1-hinge-side');
  for (const part of ['hinge-side', 'lock-side', 'handle']) {
    const sides = page.$('door-front-view').querySelectorAll('[data-name="' + part + '"].door-name').map(n => n.getAttribute('data-side')).sort();
    assert.deepEqual(sides, ['outside', 'room'], part);
  }
  assert.deepEqual(copy(page.errors), []);
});

test('card 1: on narrow screens only the chosen name is drawn, numbers stand for the rest; wide screens and print show all names', () => {
  const css = read('css/door.css');
  const block = /@media screen and \(max-width:539\.98px\)\{([^@]*)\}/.exec(css);
  assert.ok(block, 'a screen-only rule below 540px');
  assert.match(block[1], /#door-front-view \.door-name:not\(\.is-picked\)\{display:none\}/);
  assert.match(block[1], /#door-front-view \.door-num:not\(\.is-picked\)\{display:inline\}/);
  // The numbers are hidden everywhere else (wide screens, print); the
  // numbers of the name buttons only show on narrow screens.
  assert.match(css, /#door-front-view \.door-num\{display:none\}/);
  assert.match(css, /@media screen and \(min-width:540px\)\{#door-m1-names \.name-num\{display:none\}\}/);
  assert.match(css, /@media print\{#door-m1-names \.name-num\{display:none\}\}/);
  // The section of card 6 keeps all its names at every width.
  assert.doesNotMatch(css, /#door-edge-view[^{]*\{display:none\}/);
  // The rule is for screens only, so print keeps every name.
  assert.doesNotMatch(css.replace(/@media screen[^{]*\{(?:[^{}]*\{[^}]*\})*[^{}]*\}/g, ''), /door-name:not/);
  const page = boot({ lang: 'en' });
  const svg = page.$('door-front-view');
  const names = svg.querySelectorAll('.door-name'), nums = svg.querySelectorAll('.door-num');
  assert.equal(names.length, 11);
  assert.equal(nums.length, 11);
  assert.ok(names.every(n => !n.classList.contains('is-picked')));
  const order = ['door', 'frame', 'hinge', 'hinge-side', 'lock-side', 'handle', 'cylinder', 'thumbturn'];
  for (const part of order) {
    assert.ok(svg.querySelector('[data-name="' + part + '"].door-name'), part);
    // The number in the figure is the number on its name button.
    const n = String(order.indexOf(part) + 1);
    for (const g of svg.querySelectorAll('[data-name="' + part + '"].door-num')) assert.equal(g.querySelector('text').textContent, n, part);
    assert.equal(page.$('door-m1-' + part).querySelector('.name-num').textContent, n, part);
  }
  // The number of the chosen part gives way to its name.
  page.click('door-m1-cylinder');
  assert.ok(page.$('door-front-view').querySelector('.door-num[data-name="cylinder"]').classList.contains('is-picked'));
  assert.ok(page.$('door-front-view').querySelector('.door-name[data-name="cylinder"]').classList.contains('is-picked'));
  assert.deepEqual(copy(page.errors), []);
});

test('card 2: the swing, its result, and 結果の説明・よい点・困る点', () => {
  const page = boot({ lang: 'ja' });
  const check = swing => {
    const [result, tag, explain, pro, con] = SPEC.m2[swing];
    assert.equal(text(page, 'door-m2-result-text'), result);
    assert.equal(text(page, 'door-m2-result-tag'), tag);
    assert.deepEqual(['explain', 'pro', 'con'].map(n => text(page, 'door-m2-compare-' + n)), [explain, pro, con]);
    for (const s of [result, explain, pro, con]) assert.equal(sentences(s), 1, s);
  };
  // At the start: outward, open 90 degrees, not moving.
  check('out');
  assert.equal(page.attr('door-m2-out', 'aria-checked'), 'true');
  assert.equal(leafAngle(page, 'door-swing-plan'), -90);
  assert.equal(page.pending.frames, 0);
  page.click('door-m2-in');
  check('in');
  page.settle();
  assert.equal(leafAngle(page, 'door-swing-plan'), 90);
  // The same choice again does not move anything.
  page.click('door-m2-in');
  assert.equal(page.pending.frames, 0);
  // The arrow keys choose as well.
  page.key('door-m2-in', 'ArrowLeft');
  check('out');
  page.settle();
  assert.equal(leafAngle(page, 'door-swing-plan'), -90);
  // Under the card: the upsides and downsides are about daily life; the
  // guard is in 座学15 (a link to the lesson card).
  const kids = page.need('card-door-swing').children, foot = kids[kids.length - 1];
  assert.equal(foot.className, 'small');
  assert.equal(foot.textContent, '守りの面での違いは、座学15で見ます。');
  assert.equal(foot.querySelector('a[data-lesson]').getAttribute('data-lesson'), '15');
  assert.deepEqual(copy(page.errors), []);
});

// Card 2: why its plan shows the door stop on both jambs. The stop runs
// along three sides of the frame (上枠 and the two 縦枠, named as parts of
// 戸枠); seen from above, only the two side pieces show.
const STOPS = {
  ja: '戸当たりは、戸枠の上枠（うわわく）と左右の縦枠の3方にあります。真上から見たこの図では、左右の2か所に見えます。',
  en: 'The door stop runs along the top and both sides of the frame. Seen from above, it shows on both sides.'
};
test('card 2: right under the frame of its plan, outside it, the note that the door stop is on three sides of the frame and shows on both sides from above', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang });
    const card = page.need('card-door-swing'), note = page.need('door-m2-stops');
    // In the flow of the card: right after the frame of the figure (read
    // after it), before the radio buttons; not inside the frame nor the
    // figure (the figure saved for print stays as it was).
    const kids = card.children.map(n => n.id || n.className.split(' ')[0]);
    assert.deepEqual(kids.slice(kids.indexOf('stage'), kids.indexOf('stage') + 3), ['stage', 'door-m2-stops', 'door-m2-swing'], lang + ' ' + kids.join(','));
    assert.equal(note.localName, 'p', lang);
    assert.equal(note.className, 'note door-m2-stops', lang);
    assert.equal(note.closest('.stage') === null, true, lang);
    assert.equal(note.textContent, STOPS[lang], lang);
    // The figure says nothing more than before.
    assert.equal(page.$('door-swing-plan').textContent.includes(lang === 'ja' ? '3方' : 'three sides'), false, lang);
    assert.equal(page.$('door-swing-plan').textContent.includes(lang === 'ja' ? '上枠' : 'both sides of the frame'), false, lang);
    // The plan does show the stop on both jambs, as the note says: one on
    // the jamb of the hinges, one on the jamb of the lock.
    const stops = page.$('door-swing-plan').querySelectorAll('[data-part="door-stop"] rect');
    assert.equal(stops.length, 2, lang);
    const xs = stops.map(r => Number(r.getAttribute('x'))).sort((a, b) => a - b);
    const jambs = page.$('door-swing-plan').querySelectorAll('[data-part="frame"]').map(r => Number(r.getAttribute('x'))).sort((a, b) => a - b);
    assert.equal(xs[0] < 180 && xs[1] > 180 && jambs.length === 2 && jambs[0] < 180 && jambs[1] > 180, true, lang + ' ' + xs + ' ' + jambs);
    assert.deepEqual(copy(page.errors), [], lang);
  }
  const ja = boot({ lang: 'ja' }), note = ja.need('door-m2-stops');
  // The words of the tool: 戸当たり, 戸枠 (上枠 and 縦枠 named as its parts,
  // with the reading of 上枠), 扉 (no ドア), two sentences of one comma each,
  // no brackets in brackets, and the reading and the counts never broken.
  assert.equal(STOPS.ja.split('。').filter(Boolean).length, 2);
  assert.equal(STOPS.ja.split('。').filter(Boolean).every(s => (s.match(/、/g) || []).length <= 1), true);
  assert.equal(/（[^）]*（/.test(STOPS.ja), false);
  assert.equal(/ドア|戸当り|境目/.test(STOPS.ja), false);
  assert.equal(STOPS.ja.replace('戸枠の上枠（うわわく）と左右の縦枠', '').replace(/戸枠/g, '').includes('枠'), false);
  assert.deepEqual(note.querySelectorAll('.nowrap').map(n => n.textContent), ['上枠（うわわく）', '縦枠', '3方', '2か所']);
  // In English, the word of the tool (door stop), and no Japanese.
  assert.equal(STOPS.en.includes('door stop'), true);
  assert.equal(/[ぁ-んァ-ヶ一-龠、。（）]/.test(STOPS.en), false);
  // A fact about the frame only: nothing on the gap round the stop, tools,
  // ways in or makers (the things the tool does not show).
  for (const t of [STOPS.ja, STOPS.en]) assert.equal(/隙間|差し込|道具|届|すり抜|gap|tool|insert|reach|slip/i.test(t), false, t);
  // As wide as the figure, right under its frame, in the quieter color.
  const css = read('css/door.css');
  assert.equal(/#panel-door \.card>\.door-plan-stage\{max-width:440px\}/.test(css), true);
  assert.equal(/#panel-door \.door-m2-stops\{width:100%;max-width:440px;justify-self:center;margin-top:-\.3rem;color:var\(--muted\)\}/.test(css), true);
  assert.deepEqual(copy(ja.errors), []);
});

// Names in brackets: the reading of a name (蝶番（ちょうつがい）) never
// breaks inside its brackets, and the line breaks only before them (no
// line starts with the closing bracket). Card 1 numbers its names on narrow
// screens: there the number stands at the start of the first line and a
// second line starts under it, so that the longest reading, （ちょうつがい）
// (8 full-width characters, 104px at 13px), has the whole width of the
// button at 320px (it had 95px right of the number).
test('names: a reading in brackets never breaks inside, the line breaks only before it; card 1 on narrow screens gives the reading the whole button', () => {
  const page = boot({ lang: 'ja' });
  for (const id of C.TAB_IDS) page.click('tab-' + id);
  let readings = 0;
  for (const button of page.document.getElementById('app').querySelectorAll('.name-button')) {
    const textNode = button.querySelector('.name-text'), words = textNode.textContent;
    for (const m of words.matchAll(/（[^（）]*）/g)) {
      readings += 1;
      const kept = textNode.querySelectorAll('.nowrap').map(n => n.textContent);
      assert.equal(kept.includes(m[0]), true, button.id + ' ' + m[0]);
      // A place to break right before the brackets (the <wbr> of |).
      const html = textNode.innerHTML, at = html.indexOf('<span class="nowrap">' + m[0] + '</span>');
      assert.equal(at > 0 && html.slice(0, at).endsWith('<wbr>'), true, button.id + ' ' + html);
    }
  }
  // 蝶番・吊元・戸先 (card 1), 木口・錠箱・受座・箱受 (card 6), 連動部 twice (card 2 of the bolt tabs).
  assert.equal(readings, 9);
  assert.equal(page.need('door-m1-hinge').querySelector('.name-text').innerHTML, '蝶番<wbr><span class="nowrap">（ちょうつがい）</span>');
  assert.equal(page.need('door-m1-hinge-side').querySelector('.name-text').innerHTML, '吊元<wbr><span class="nowrap">（つりもと）</span>');
  // Card 1, where its names carry numbers (screens under 540px): one grid
  // cell for the number and the words, the number at the start of the first
  // line (as tall as the line), the words 1.6rem in (the width of the
  // number and the gap of the button), a second line from the left.
  const base = read('css/base.css'), css = read('css/door.css');
  const width = /\.name-num\{[^}]*width:([\d.]+)rem/.exec(base), gap = /\.name-button\{[^}]*gap:([\d.]+)rem/.exec(base);
  const font = /\.name-text\{[^}]*font-size:([\d.]+)rem;line-height:([\d.]+)/.exec(base);
  assert.deepEqual([width && width[1], gap && gap[1], font && font[1], font && font[2]], ['1.25', '.35', '.8125', '1.3']);
  const narrow = css.split('@media screen and (max-width:539.98px){').slice(1).map(s => s.slice(0, s.indexOf('\n}'))).find(s => s.includes('#door-m1-names')) || '';
  assert.equal(narrow.includes('#door-m1-names .name-button{display:grid;grid-template-columns:minmax(0,1fr);align-content:center}'), true);
  assert.equal(narrow.includes('#door-m1-names .name-num,#door-m1-names .name-text{grid-area:1 / 1}'), true);
  assert.equal(narrow.includes('#door-m1-names .name-num{align-self:start;justify-self:start;margin-block:calc((.8125rem * 1.3 - 1.25rem) / 2)}'), true);
  assert.equal(narrow.includes('#door-m1-names .name-text{text-indent:1.6rem}'), true);
  assert.equal(Math.abs(Number(width[1]) + Number(gap[1]) - 1.6) < 1e-9, true);
  // The browser check of the layout looks for such breaks in every tab
  // (scripts/capture-panels.py: breaks), and the READMEs and CLAUDE.md say so.
  const panels = read('scripts/capture-panels.py');
  assert.equal(['  breaks ', 'out.breaks.push', "result['breaks']", "'breaks', 'errors'"].every(s => panels.includes(s)), true);
  assert.equal(read('README.md').includes('括弧の中で折れ'), true);
  assert.equal(read('README.en.md').includes('break inside the brackets'), true);
  assert.equal(read('CLAUDE.md').includes('`breaks`'), true);
  assert.deepEqual(copy(page.errors), []);
});

test('card 2 moves: closes (0.4 s), the hinges and the stop fade in on the other side with the door shut, opens (0.8 s); pressed again it goes on from there', () => {
  const page = boot({ lang: 'ja' });
  page.click('door-m2-in');
  page.tick(200);
  const mid = leafAngle(page, 'door-swing-plan');
  assert.ok(mid < -10 && mid > -80, 'closing: ' + mid);
  // The hinges are still on the outside while it closes.
  assert.equal(page.$('door-swing-plan').querySelector('[data-part="hinge"]').getAttribute('data-side'), 'outside');
  // Shut, it waits; then the hinges and the stop come on the room side,
  // fading in while the door stays shut (it never passes through the frame).
  page.tick(300);
  assert.equal(leafAngle(page, 'door-swing-plan'), 0);
  page.tick(150);
  const plan = page.$('door-swing-plan');
  assert.equal(leafAngle(page, 'door-swing-plan'), 0);
  assert.equal(plan.querySelector('[data-part="hinge"]').getAttribute('data-side'), 'room');
  const fading = Number(plan.querySelector('[data-part="hinge"]').getAttribute('opacity'));
  assert.ok(fading > 0 && fading < 1, 'fading in: ' + fading);
  assert.equal(plan.querySelector('[data-part="door-stop"]').getAttribute('opacity'), plan.querySelector('[data-part="hinge"]').getAttribute('opacity'));
  page.tick(600);
  assert.equal(plan.querySelector('[data-part="hinge"]').getAttribute('opacity'), null);
  const opening = leafAngle(page, 'door-swing-plan');
  assert.ok(opening > 0 && opening < 90, 'opening inward: ' + opening);
  assert.equal(page.$('door-swing-plan').querySelector('[data-part="hinge"]').getAttribute('data-side'), 'room');
  // Back to outward while it opens inward: it closes from where it is.
  page.click('door-m2-out');
  page.tick(32);
  const back = leafAngle(page, 'door-swing-plan');
  assert.ok(back > 0 && back <= opening, 'closing again from ' + opening + ': ' + back);
  page.settle();
  assert.equal(leafAngle(page, 'door-swing-plan'), -90);
  assert.equal(page.$('door-swing-plan').querySelector('[data-part="hinge"]').getAttribute('data-side'), 'outside');
  assert.deepEqual(copy(page.errors), []);
});

test('reduced motion: cards 2 and 5 show the end at once, with no frames in between', () => {
  const page = boot({ lang: 'ja', reduce: true });
  page.click('door-m2-in');
  assert.equal(leafAngle(page, 'door-swing-plan'), 90);
  assert.equal(page.pending.frames, 0);
  page.click('door-m5-toggle');
  assert.equal(turnAngle(page, 'door-view-plan'), 180);
  assert.equal(page.$('door-view-plan').classList.contains('door-turning'), false);
  assert.equal(page.pending.frames, 0);
  // The drag and the slider still work (the user moves them).
  page.input('door-m3-angle', 40);
  assert.equal(leafAngle(page, 'door-plan'), 40);
  assert.deepEqual(copy(page.errors), []);
});

test('card 3: the results of the specification for closed, open and pushed the other way', () => {
  const page = boot({ lang: 'ja' });
  assert.equal(text(page, 'door-m3-result-text'), SPEC.m3.closed);
  assert.equal(text(page, 'door-m3-result-tag'), '閉まっている');
  assert.equal(page.attr('door-m3-angle', 'aria-valuetext'), '閉まっている');
  assert.equal(text(page, 'door-m3-angle-out'), '0度（閉まっている）');
  assert.equal(page.need('card-door-move').querySelector('.note').textContent, SPEC.m3.note);
  for (const [swing, open, other] of [['out', '室外側', '室内側'], ['in', '室内側', '室外側']]) {
    page.click('door-m2-' + swing);
    page.settle();
    page.input('door-m3-angle', 30);
    page.settle();
    assert.equal(text(page, 'door-m3-result-text'), SPEC.m3.open(open, 30));
    assert.equal(text(page, 'door-m3-result-tag'), '開いている');
    assert.equal(page.attr('door-m3-angle', 'aria-valuetext'), open + 'へ30度開いている');
    assert.equal(text(page, 'door-m3-angle-out'), '30度');
    page.input('door-m3-angle', 0);
    page.key('door-m3-angle', 'ArrowLeft');
    page.settle();
    assert.equal(text(page, 'door-m3-result-text'), SPEC.m3.blocked(other), swing);
    assert.equal(text(page, 'door-m3-result-tag'), '閉まっている');
    assert.equal(off(page.$('door-plan').querySelector('[data-part="hit-mark"]')), false);
    // A change of the value takes the mark away.
    page.input('door-m3-angle', 1);
    page.settle();
    assert.equal(off(page.$('door-plan').querySelector('[data-part="hit-mark"]')), true);
    for (const s of [SPEC.m3.open(open, 30), SPEC.m3.blocked(other), SPEC.m3.closed]) assert.equal(sentences(s), 1);
  }
  // Home, ArrowDown and PageDown at 0 also push the door on the stop; ArrowRight does not.
  for (const key of ['Home', 'ArrowDown', 'PageDown']) {
    page.input('door-m3-angle', 0);
    page.settle();
    page.key('door-m3-angle', key);
    page.settle();
    assert.equal(text(page, 'door-m3-result-text'), SPEC.m3.blocked('室外側'), key);
  }
  page.input('door-m3-angle', 0);
  page.settle();
  page.key('door-m3-angle', 'ArrowRight');
  page.settle();
  assert.equal(text(page, 'door-m3-result-text'), SPEC.m3.closed);
  assert.deepEqual(copy(page.errors), []);
});

test('card 3: the slider is read once, 300 ms after the last change', () => {
  const page = boot({ lang: 'ja' });
  page.input('door-m3-angle', 10);
  assert.equal(page.attr('door-m3-result-live', 'aria-live'), 'off');
  page.tick(160);
  page.input('door-m3-angle', 20);
  page.tick(200);
  assert.equal(page.attr('door-m3-result-live', 'aria-live'), 'off');
  page.tick(150);
  assert.equal(page.attr('door-m3-result-live', 'aria-live'), 'polite');
  page.tick(32);
  assert.equal(text(page, 'door-m3-result-text'), SPEC.m3.open('室外側', 20));
  // The figure shows the same value as the slider.
  assert.equal(leafAngle(page, 'door-plan'), -20);
  assert.equal(page.$('door-plan').querySelector('desc').textContent, SPEC.m3.open('室外側', 20));
});

// ---- The drag of card 3. The figure maps to the screen as x * 0.8 + 10, y * 0.8 + 20.
const CTM = node => node.id === 'door-plan' ? makeMatrix(0.8, 0, 0, 0.8, 10, 20) : null;
const screenAt = ([x, y]) => ({ clientX: 0.8 * x + 10, clientY: 0.8 * y + 20 });
function gripPoint(page) {
  const grip = page.need('door-plan-grip');
  return [Number(grip.getAttribute('cx')), Number(grip.getAttribute('cy'))];
}
// A point at the angle a (degrees, positive on the opening side) round the hinges.
function around(page, swing, a, r = 80) {
  const g = page.window.LatchDoorTab.planGeometry(swing);
  const rad = a * Math.PI / 180 * g.sign * -1;
  return [g.hx + r * Math.cos(rad), g.hy - r * Math.sin(rad)];
}
function angleOf(page, swing, point) {
  const g = page.window.LatchDoorTab.planGeometry(swing);
  const a = Math.atan2(point[1] - g.hy, point[0] - g.hx) * 180 / Math.PI;
  return g.sign === -1 ? -a : a;
}

test('the drag: the mark turns the door round the hinges; the result is quiet while dragging and read once after', () => {
  const page = boot({ lang: 'ja', ctm: CTM });
  const start = gripPoint(page);
  const leaf = page.$('door-plan').querySelector('[data-part="door-leaf"]');
  page.pointer('door-plan-grip', 'pointerdown', screenAt(start));
  assert.equal(page.need('door-plan').hasPointerCapture(1), true);
  assert.equal(page.need('door-plan').classList.contains('is-dragging'), true);
  assert.equal(page.attr('door-m3-result-live', 'aria-live'), 'off');
  const target = around(page, 'out', 45);
  page.pointer('door-plan', 'pointermove', screenAt(target));
  page.tick(16);
  const expected = Math.round(45 - angleOf(page, 'out', start));
  assert.equal(Number(page.need('door-m3-angle').value), expected);
  assert.equal(leafAngle(page, 'door-plan'), -expected);
  assert.equal(page.attr('door-m3-result-live', 'aria-live'), 'off');
  // While dragging only attributes change: the same door is turned.
  assert.equal(page.$('door-plan').querySelector('[data-part="door-leaf"]'), leaf);
  assert.equal(off(page.$('door-plan').querySelector('[data-part="closed-position"]')), false);
  page.pointer('door-plan', 'pointerup', screenAt(target));
  assert.equal(page.attr('door-m3-result-live', 'aria-live'), 'polite');
  assert.equal(page.need('door-plan').hasPointerCapture(1), false);
  page.tick(16);
  assert.equal(text(page, 'door-m3-result-text'), SPEC.m3.open('室外側', expected));
  // Let go: the door stays at that angle.
  page.settle();
  assert.equal(Number(page.need('door-m3-angle').value), expected);
  assert.deepEqual(copy(page.errors), []);
});

test('the drag: a press alone, moves near the hinges and other buttons do not move the door', () => {
  const page = boot({ lang: 'ja', ctm: CTM });
  const start = gripPoint(page), s = screenAt(start);
  page.pointer('door-plan-grip', 'pointerdown', s);
  // Less than 3px: still a press.
  page.pointer('door-plan', 'pointermove', { clientX: s.clientX + 2, clientY: s.clientY - 1 });
  page.tick(16);
  assert.equal(page.need('door-m3-angle').value, '0');
  // Close to the hinges (within a quarter of the width): the door stays.
  const g = page.window.LatchDoorTab.planGeometry('out');
  page.pointer('door-plan', 'pointermove', screenAt([g.hx + 15, g.hy - 15]));
  page.tick(16);
  assert.equal(page.need('door-m3-angle').value, '0');
  // Out again from there: it follows from the last place, without a jump.
  page.pointer('door-plan', 'pointermove', screenAt(around(page, 'out', 60)));
  page.tick(16);
  const after = Number(page.need('door-m3-angle').value);
  assert.ok(after > 0 && after <= 60, String(after));
  page.pointer('door-plan', 'pointerup', {});
  // The right button of a mouse, or a second finger, does not start a drag.
  const before = page.need('door-m3-angle').value;
  page.pointer('door-plan-grip', 'pointerdown', Object.assign({ button: 2 }, screenAt(gripPoint(page))));
  page.pointer('door-plan', 'pointermove', screenAt(around(page, 'out', 10)));
  page.tick(16);
  assert.equal(page.need('door-m3-angle').value, before);
  page.pointer('door-plan-grip', 'pointerdown', Object.assign({ isPrimary: false, pointerType: 'touch', pointerId: 7 }, screenAt(gripPoint(page))));
  page.pointer('door-plan', 'pointermove', Object.assign({ pointerId: 7 }, screenAt(around(page, 'out', 10))));
  page.tick(16);
  assert.equal(page.need('door-m3-angle').value, before);
  // A press on the figure away from the door is not a drag.
  page.pointer('door-plan', 'pointerdown', screenAt([30, 280]));
  assert.equal(page.need('door-plan').classList.contains('is-dragging'), false);
  assert.deepEqual(copy(page.errors), []);
});

test('the drag: pushed the other way at 0 it is blocked, with the ring; turning back moves it at once', () => {
  for (const [swing, other] of [['out', '室内側'], ['in', '室外側']]) {
    const page = boot({ lang: 'ja', ctm: CTM, hash: swing === 'in' ? '#swing-in' : '#door' });
    page.pointer('door-plan-grip', 'pointerdown', screenAt(gripPoint(page)));
    page.pointer('door-plan', 'pointermove', screenAt(around(page, swing, -30)));
    page.tick(16);
    assert.equal(page.need('door-m3-angle').value, '0');
    assert.equal(off(page.$('door-plan').querySelector('[data-part="hit-mark"]')), false, swing);
    assert.equal(text(page, 'door-m3-result-text'), SPEC.m3.blocked(other));
    // Further the wrong way, then back: the door opens as soon as the pointer turns back.
    page.pointer('door-plan', 'pointermove', screenAt(around(page, swing, -60)));
    page.pointer('door-plan', 'pointermove', screenAt(around(page, swing, -40)));
    page.tick(16);
    assert.equal(page.need('door-m3-angle').value, '20', swing);
    assert.equal(off(page.$('door-plan').querySelector('[data-part="hit-mark"]')), true);
    page.pointer('door-plan', 'pointerup', {});
    assert.deepEqual(copy(page.errors), []);
  }
});

test('the drag: snaps near 0 and 90 but adds up small steps; never past 90', () => {
  const page = boot({ lang: 'ja', ctm: CTM });
  const start = gripPoint(page), a0 = angleOf(page, 'out', start);
  page.pointer('door-plan-grip', 'pointerdown', screenAt(start));
  // Small steps of one degree: the door stays shut up to 3 degrees, then follows.
  const seen = [];
  for (let a = 1; a <= 6; a += 1) {
    page.pointer('door-plan', 'pointermove', screenAt(around(page, 'out', a0 + a)));
    page.tick(16);
    seen.push(Number(page.need('door-m3-angle').value));
  }
  assert.deepEqual(seen, [0, 0, 3, 4, 5, 6]);
  page.pointer('door-plan', 'pointermove', screenAt(around(page, 'out', 88.5)));
  page.tick(16);
  assert.equal(page.need('door-m3-angle').value, '90');
  page.pointer('door-plan', 'pointermove', screenAt(around(page, 'out', 150)));
  page.tick(16);
  assert.equal(page.need('door-m3-angle').value, '90');
  // Turning back from past the end moves the door at once.
  page.pointer('door-plan', 'pointermove', screenAt(around(page, 'out', 140)));
  page.tick(16);
  assert.equal(page.need('door-m3-angle').value, '80');
  page.pointer('door-plan', 'pointerup', {});
  assert.deepEqual(copy(page.errors), []);
});

test('the drag ends with pointercancel (back to the start), lostpointercapture, Esc, leaving the window (kept)', () => {
  const page = boot({ lang: 'ja', ctm: CTM });
  page.input('door-m3-angle', 30);
  page.settle();
  const grab = () => {
    const g = page.window.LatchDoorTab.planGeometry('out');
    // The mark turns with the door.
    const [x, y] = gripPoint(page), a = -Number(page.need('door-m3-angle').value) * Math.PI / 180;
    const p = [g.hx + (x - g.hx) * Math.cos(a) - (y - g.hy) * Math.sin(a), g.hy + (x - g.hx) * Math.sin(a) + (y - g.hy) * Math.cos(a)];
    page.pointer('door-plan-grip', 'pointerdown', screenAt(p));
    page.pointer('door-plan', 'pointermove', screenAt(around(page, 'out', 70)));
    page.tick(16);
  };
  grab();
  assert.ok(Number(page.need('door-m3-angle').value) > 60);
  page.pointer('door-plan', 'pointercancel', {});
  assert.equal(page.need('door-m3-angle').value, '30');
  assert.equal(leafAngle(page, 'door-plan'), -30);
  assert.equal(page.attr('door-m3-result-live', 'aria-live'), 'polite');
  for (const end of [() => page.pointer('door-plan', 'lostpointercapture', {}), () => page.key('card-door-move', 'Escape'), () => page.winEvent('blur')]) {
    page.input('door-m3-angle', 30);
    page.settle();
    grab();
    const now = page.need('door-m3-angle').value;
    end();
    assert.equal(page.need('door-plan').classList.contains('is-dragging'), false);
    page.pointer('door-plan', 'pointermove', screenAt(around(page, 'out', 10)));
    page.tick(16);
    assert.equal(page.need('door-m3-angle').value, now);
  }
  assert.deepEqual(copy(page.errors), []);
});

test('the drag on touch: the door takes the touch (not passive), the rest of the figure scrolls the page', () => {
  const page = boot({ lang: 'ja' });
  assert.equal(page.fire('door-plan-grip', 'touchstart', { cancelable: true, touches: [{}] }), false);
  assert.equal(page.fire('door-plan', 'touchstart', { cancelable: true, touches: [{}] }), true);
  assert.equal(page.fire('door-plan-grip', 'touchstart', { cancelable: true, touches: [{}, {}] }), true);
  const css = read('css/door.css');
  assert.match(css, /#door-plan\{touch-action:pan-y pinch-zoom/);
  assert.match(css, /#door-plan \[data-door-drag\],#door-plan \[data-door-drag\] \*\{touch-action:none;cursor:grab\}/);
  assert.match(css, /#door-plan\.is-dragging[^{]*\{cursor:grabbing\}/);
  // The mark takes the pointer in a circle of 30 units (22px or more in a
  // figure 280px wide, more than 44px across); the band follows the board.
  const hit = page.need('door-plan-grip');
  assert.equal(hit.getAttribute('r'), '30');
  assert.ok(Number(hit.getAttribute('r')) * 280 / 360 >= 22);
  assert.ok(page.$('door-plan').querySelectorAll('[data-door-drag]').length >= 2);
  // On a phone the figure is about 280px wide: the band is 44px tall or more.
  const band = page.$('door-plan').querySelector('[data-part="drag-band"]');
  assert.ok(Number(band.getAttribute('height')) * 280 / 360 >= 44);
  // The ring where the door hits is larger than the drag mark.
  const ring = Number(page.$('door-plan').querySelector('.door-hit').getAttribute('r'));
  const mark = Math.max(...page.$('door-plan').querySelectorAll('[data-part="drag-mark"] circle:not([data-hit])').map(c => Number(c.getAttribute('r'))));
  assert.ok(ring > mark, ring + ' ' + mark);
});

test('cards 3-5 start again when card 2 changes; card 5 when card 4 changes', () => {
  const page = boot({ lang: 'ja' });
  // Card 4 starts with the hinges of the plan of card 2: right for outward, left for inward.
  assert.equal(page.attr('door-m4-right', 'aria-checked'), 'true');
  // The two lines of a new swing take no room before it.
  assert.deepEqual([page.visible('door-m4-reason'), page.visible('door-m4-changed')], [false, false]);
  page.input('door-m3-angle', 40);
  page.click('door-m4-left');
  page.click('door-m5-toggle');
  page.settle();
  assert.equal(text(page, 'door-m5-toggle'), '引いて開ける側から見る');
  page.click('door-m2-in');
  assert.equal(page.need('door-m3-angle').value, '0');
  assert.equal(text(page, 'door-m3-result-text'), SPEC.m3.closed);
  assert.equal(page.attr('door-m4-left', 'aria-checked'), 'true');
  // Card 4 keeps its result, and a line under it says what changed and why
  // the handing follows: the pull side changed. Left was chosen and is also
  // the start for inward: the button stays, but the hinges went back to
  // where they are in the plan of card 2 (the line says so, and does not
  // say that the button changed).
  assert.equal(text(page, 'door-m4-result-text'), SPEC.m4('室内側', '左'));
  assert.equal(text(page, 'door-m4-result-tag'), '左勝手');
  assert.equal(page.visible('door-m4-changed'), true);
  assert.equal(text(page, 'door-m4-changed'), SPEC.m4kept('内開き', '蝶番を左に付ける', '室内側', '左'));
  assert.equal(sentences(text(page, 'door-m4-result-text')), 1);
  // Right under the buttons, where the eye goes from them: why the card
  // starts with this door. The result keeps its place and its height (its
  // room is kept for its own texts only).
  assert.equal(page.visible('door-m4-reason'), true);
  assert.equal(text(page, 'door-m4-reason'), SPEC.m4reason('内開き', '蝶番を左に付けた'));
  assert.equal(sentences(text(page, 'door-m4-reason')), 1);
  const order = page.need('card-door-hinge').children.map(n => n.id);
  assert.deepEqual(order.slice(order.indexOf('door-m4-hinge')), ['door-m4-hinge', 'door-m4-reason', 'door-m4-result', 'door-m4-changed']);
  assert.equal(page.need('door-m4-result').textContent.includes('始めます'), false);
  assert.equal(text(page, 'door-m5-toggle'), '反対側から見る');
  assert.equal(text(page, 'door-m5-result-text'), SPEC.m5.pull('室内側', '左'));
  assert.equal(turnAngle(page, 'door-view-plan'), 0);
  // Card 4 changes while card 5 turns: card 5 stops and starts again.
  page.click('door-m5-toggle');
  page.tick(200);
  page.click('door-m4-right');
  // A press in card 4 itself takes the lines away.
  assert.equal(page.visible('door-m4-changed'), false);
  assert.equal(text(page, 'door-m4-changed'), '');
  assert.equal(page.visible('door-m4-reason'), false);
  assert.equal(text(page, 'door-m4-reason'), '');
  assert.equal(turnAngle(page, 'door-view-plan'), 0);
  assert.equal(page.$('door-view-plan').classList.contains('door-turning'), false);
  assert.equal(text(page, 'door-m5-result-text'), SPEC.m5.pull('室内側', '右'));
  page.settle();
  assert.equal(turnAngle(page, 'door-view-plan'), 0);
  // Card 3 dragged when card 2 changes: the drag ends and the door is shut.
  const drag = boot({ lang: 'ja', ctm: CTM });
  drag.pointer('door-plan-grip', 'pointerdown', screenAt(gripPoint(drag)));
  drag.pointer('door-plan', 'pointermove', screenAt(around(drag, 'out', 50)));
  drag.tick(16);
  drag.click('door-m2-in');
  assert.equal(drag.need('door-plan').classList.contains('is-dragging'), false);
  assert.equal(drag.need('door-m3-angle').value, '0');
  // From the start (right, outward) to inward, the button changes by itself.
  const fresh = boot({ lang: 'ja' });
  fresh.click('door-m2-in');
  assert.equal(fresh.attr('door-m4-left', 'aria-checked'), 'true');
  assert.equal(text(fresh, 'door-m4-changed'), SPEC.m4changed('内開き', '蝶番を左に付ける', '室内側', '左'));
  assert.equal(text(fresh, 'door-m4-reason'), SPEC.m4reason('内開き', '蝶番を左に付けた'));
  assert.deepEqual(copy(fresh.errors), []);
  // The line in English, back to outward (the line keeps through a change of language).
  const en = boot({ lang: 'en' });
  en.click('door-m2-in');
  en.click('door-m2-out');
  en.settle();
  assert.equal(en.text('door-m4-reason'), 'You chose “Opens outward” in card 2, so this card starts with the hinges on the right.');
  assert.equal(en.text('door-m4-changed'), 'This drawing is the drawing of card 2 turned 180 degrees. The hinges are where they are in the drawing of card 2, but the pull side is now the outside, so the door is right-hand.');
  en.click('language');
  assert.equal(en.visible('door-m4-changed'), true);
  assert.equal(en.text('door-m4-changed'), SPEC.m4changed('外開き', '蝶番を右に付ける', '室外側', '右'));
  assert.equal(en.visible('door-m4-reason'), true);
  assert.equal(en.text('door-m4-reason'), SPEC.m4reason('外開き', '蝶番を右に付けた'));
  assert.deepEqual(copy(page.errors.concat(drag.errors, en.errors)), []);
});

test('cards 4 and 5: the results of the specification for every swing and side', () => {
  const page = boot({ lang: 'ja' });
  for (const [swing, P, O] of [['out', '室外側', '室内側'], ['in', '室内側', '室外側']]) {
    page.click('door-m2-' + swing);
    for (const [hinge, H, H2] of [['right', '右', '左'], ['left', '左', '右']]) {
      page.click('door-m4-' + hinge);
      assert.equal(text(page, 'door-m4-result-text'), SPEC.m4(P, H));
      assert.equal(text(page, 'door-m4-result-tag'), H + '勝手');
      assert.equal(text(page, 'door-m5-result-text'), SPEC.m5.pull(P, H));
      assert.equal(text(page, 'door-m5-result-tag'), H + '勝手');
      page.click('door-m5-toggle');
      assert.equal(text(page, 'door-m5-result-text'), SPEC.m5.other(O, H2));
      assert.equal(text(page, 'door-m5-result-tag'), H + '勝手のまま');
      assert.equal(text(page, 'door-m5-toggle'), '引いて開ける側から見る');
      page.settle();
      page.click('door-m5-toggle');
      assert.equal(text(page, 'door-m5-toggle'), '反対側から見る');
      page.settle();
      for (const s of [SPEC.m4(P, H), SPEC.m5.pull(P, H), SPEC.m5.other(O, H2)]) assert.equal(sentences(s), 1);
    }
  }
  assert.equal(page.need('card-door-view').querySelector('.note').textContent, SPEC.m5.note);
  // The toggle can be pressed while the figure turns (it never waits).
  page.click('door-m5-toggle');
  page.tick(100);
  assert.equal(page.attr('door-m5-toggle', 'aria-disabled'), null);
  page.click('door-m5-toggle');
  page.settle();
  assert.equal(turnAngle(page, 'door-view-plan'), 0);
  assert.deepEqual(copy(page.errors), []);
});

test('card 5 turns half round (0.6 s) with the viewer and the texts hidden, then puts them back', () => {
  const page = boot({ lang: 'ja' });
  page.click('door-m5-toggle');
  const svg = page.$('door-view-plan');
  assert.equal(svg.classList.contains('door-turning'), true);
  assert.equal(svg.querySelector('[data-part="handing-texts"]').classList.contains('door-fade'), true);
  page.tick(300);
  const mid = turnAngle(page, 'door-view-plan');
  assert.ok(mid > 20 && mid < 160, String(mid));
  page.tick(400);
  assert.equal(turnAngle(page, 'door-view-plan'), 180);
  assert.equal(page.$('door-view-plan').classList.contains('door-turning'), false);
  assert.equal(page.$('door-view-plan').querySelector('[data-part="viewpoint"]').textContent, '反対側（室内）から見る');
  assert.equal(page.$('door-view-plan').querySelector('[data-part="hinge-text"]').textContent, '蝶番のある側：左');
  // Leaving the tab ends a turn at its end.
  page.click('door-m5-toggle');
  page.tick(100);
  page.click('tab-latch');
  assert.equal(turnAngle(page, 'door-view-plan'), 0);
  assert.equal(page.pending.frames, 0);
  assert.deepEqual(copy(page.errors), []);
});

test('card 6: every name gives the text of the specification; the section gets the options of the card', () => {
  const calls = [];
  const page = boot({
    lang: 'ja',
    inject: win => {
      const real = win.LatchSection;
      win.LatchSection = Object.freeze(Object.assign({}, real, { draw(svg, o) { calls.push({ id: svg.id, o: JSON.parse(JSON.stringify(o)) }); return real.draw(svg, o); } }));
    }
  });
  assert.deepEqual(copy(page.errors), []);
  const first = calls.find(c => c.id === 'door-edge-view');
  assert.ok(first);
  assert.equal(first.o.view, 'edge');
  assert.equal(first.o.names, 'all');
  assert.equal(first.o.frame, true);
  assert.equal(first.o.pick, null);
  assert.deepEqual(first.o.rows.map(r => [r.title, r.cut, r.swing, r.mount, r.gap, r.latch, r.deadbolt, r.pin, r.strike]),
    [['ラッチボルトの高さ', 'latch', 'out', 'correct', 0, 1, 1, 'none', 'fit'], ['デッドボルトの高さ', 'deadbolt', 'out', 'correct', 0, 1, 1, 'none', 'fit']]);
  assert.equal(text(page, 'door-m6-result-text'), SPEC.start);
  for (const [part, expected] of Object.entries(SPEC.m6)) {
    if (part === 'notes' || part === 'first') continue;
    page.click('door-m6-' + part);
    assert.equal(text(page, 'door-m6-result-text'), expected, part);
    assert.equal(sentences(expected), 1);
    assert.equal(calls.at(-1).o.pick, part);
  }
  page.click('door-m6-door-stop');
  assert.equal(calls.at(-1).o.pick, null);
  assert.deepEqual(page.need('card-door-edge').querySelectorAll('.note').map(n => n.textContent), SPEC.m6.notes);
  // The two names to tell apart first: right after the lead, above the
  // figure and the nine names.
  const card = page.need('card-door-edge');
  const leads = card.querySelectorAll(':scope > .lead');
  assert.equal(leads.length, 2);
  assert.equal(leads[1].textContent, SPEC.m6.first);
  assert.ok(leads[1].nextElementSibling.querySelector('svg') !== null || leads[1].nextElementSibling.classList.contains('stage') || /stage|figure/.test(leads[1].nextElementSibling.className), leads[1].nextElementSibling.className);
});

test('E2: the door touches the stop when shut; hinges on the opening side, stop on the other', () => {
  for (const swing of ['out', 'in']) {
    const page = boot({ lang: 'ja', hash: swing === 'in' ? '#swing-in' : '#door' });
    const svg = page.$('door-plan');
    const g = page.window.LatchDoorTab.planGeometry(swing);
    const board = svg.querySelector('[data-part="door-leaf"] [data-part="door"]');
    const x = Number(board.getAttribute('x')), y = Number(board.getAttribute('y')), w = Number(board.getAttribute('width')), h = Number(board.getAttribute('height'));
    assert.equal(leafAngle(page, 'door-plan'), 0);
    // The corner of the lock side on the side of the stop.
    const corner = [x + w, swing === 'out' ? y + h : y];
    const stop = svg.querySelector('[data-stop="lock"]');
    const sx = Number(stop.getAttribute('x')), sy = Number(stop.getAttribute('y')), sw = Number(stop.getAttribute('width')), sh = Number(stop.getAttribute('height'));
    const dx = Math.max(sx - corner[0], 0, corner[0] - (sx + sw)), dy = Math.max(sy - corner[1], 0, corner[1] - (sy + sh));
    assert.ok(Math.hypot(dx, dy) <= 0.5, swing + ' ' + Math.hypot(dx, dy));
    const hinge = svg.querySelector('[data-part="hinge"]'), stops = svg.querySelector('[data-part="door-stop"]');
    assert.equal(hinge.getAttribute('data-side'), C.openSide(swing));
    assert.equal(stops.getAttribute('data-side'), C.stopSide(swing));
    const wall = 150, up = Number(hinge.getAttribute('cy')) < wall;
    assert.equal(up, swing === 'out');
    for (const r of stops.querySelectorAll('rect')) assert.equal(Number(r.getAttribute('y')) + Number(r.getAttribute('height')) / 2 < wall, swing === 'in');
    // The end of the arc at 90 degrees is on the opening side: the tip of
    // its head is where the lock side of the door is at 90 degrees (across
    // from the pin of the hinges), and the arc stops at the base of the
    // head, on the circle round the pin.
    const d = svg.querySelector('[data-part="swing-arc"] path').getAttribute('d').trim().split(/\s+/);
    const tip = svg.querySelector('[data-part="swing-arc"] polygon').getAttribute('points').trim().split(/\s+/)[0].split(',').map(Number);
    const endX = Number(d.at(-2)), endY = Number(d.at(-1));
    assert.equal(endY < wall, swing === 'out');
    assert.equal(tip[1] < wall, swing === 'out');
    assert.ok(Math.abs(tip[0] - g.hx) < 0.01);
    assert.ok(Math.abs(tip[1] - (g.hy + g.sign * g.U)) < 0.01);
    assert.ok(Math.abs(Math.hypot(endX - g.hx, endY - g.hy) - g.U) < 0.02);
    assert.ok(endX > g.hx + 5, 'the arc stops before the tip');
    // The place of the closed door shows only while the door is open; the ring only when blocked.
    assert.equal(off(svg.querySelector('[data-part="closed-position"]')), true);
    assert.equal(off(svg.querySelector('[data-part="hit-mark"]')), true);
    page.input('door-m3-angle', 15);
    assert.equal(off(svg.querySelector('[data-part="closed-position"]')), false);
    assert.equal(off(svg.querySelector('[data-part="hit-mark"]')), true);
    // The spaces are named: 室外 up, 室内 down.
    const spaces = svg.querySelectorAll('[data-part="space-name"]').map(t => [t.textContent, t.getAttribute('data-side'), Number(t.getAttribute('y')) < wall]);
    assert.deepEqual(spaces, [['室外', 'outside', true], ['室内', 'room', false]]);
    assert.deepEqual(copy(page.errors), []);
  }
});

test('E2 in card 2 has no drag mark; E2 and E3 use flat fills, no gradients, no markers', () => {
  const page = boot({ lang: 'ja' });
  for (const id of ['door-swing-plan', 'door-plan', 'door-hinge-plan', 'door-view-plan', 'door-four-out-right']) {
    const svg = page.$(id);
    assert.equal(svg.querySelectorAll('marker').length, 0, id);
    assert.equal(svg.querySelectorAll('linearGradient, radialGradient').length, 0, id);
    for (const n of svg.all()) assert.doesNotMatch(String(n.getAttribute('fill')), /finish/, id);
  }
  assert.equal(page.$('door-swing-plan').querySelector('[data-part="drag-mark"]'), null);
  assert.ok(page.$('door-plan').querySelector('[data-part="drag-mark"]'));
  assert.equal(page.$('door-front-view').querySelectorAll('marker').length, 0);
});

test('black and white: the wall, the door and the frame differ by fill or pattern; the dotted lines differ from the lock case', () => {
  const page = boot({ lang: 'ja' });
  const D = page.window.LatchDiagrams;
  for (const id of ['door-plan', 'door-hinge-plan']) {
    const svg = page.$(id);
    const fillOf = part => svg.querySelector('[data-part="' + part + '"]').getAttribute('fill');
    const wall = fillOf('wall'), door = fillOf('door'), frame = fillOf('frame');
    assert.equal(new Set([wall, door, frame]).size, 3, id);
    assert.match(frame, /pattern-hatch\)$/, id);
    assert.equal(wall, D.MATERIALS.wall.fill);
    if (/^#/.test(door)) assert.ok(Math.abs(D.luma(door) - D.luma(wall)) >= 40, id);
    else assert.match(door, /pattern-grain\)$/);
  }
  // The front view of card 1 has no wall (see the tests of E1): its door
  // and its frame differ by pattern.
  const front = page.$('door-front-view');
  assert.match(front.querySelector('[data-part="door"]').getAttribute('fill'), /pattern-grain\)$/);
  assert.match(front.querySelector('[data-part="frame"]').getAttribute('fill'), /pattern-hatch\)$/);
  const svg = page.$('door-plan');
  assert.equal(svg.querySelector('[data-part="swing-arc"] path').getAttribute('stroke-dasharray'), D.LINE.before.dash);
  assert.equal(svg.querySelector('[data-part="closed-position"]').getAttribute('stroke-dasharray'), D.LINE.before.dash);
  assert.notEqual(D.LINE.before.dash, D.LINE.case.dash);
  assert.equal(svg.querySelector('[data-part="hinge"]').getAttribute('fill'), D.INK);
});

test('sizes of text: 16 units or more in E1 and E2 (11px at 250px), 17 or more in E3', () => {
  const page = boot({ lang: 'en' });
  const D = page.window.LatchDiagrams;
  for (const id of ['door-front-view', 'door-swing-plan', 'door-plan']) {
    const min = Math.min(...fonts(page.$(id)));
    assert.ok(min >= 16, id + ' ' + min);
    assert.ok(D.pxFor(min, 360, 250) >= D.MIN_PX);
    // In print, a column of 600px holds two figures of 292px.
    assert.ok(min >= 12.9 * 360 / 292 - 0.1);
  }
  for (const id of ['door-hinge-plan', 'door-view-plan', 'door-four-out-right', 'door-four-in-left']) assert.ok(Math.min(...fonts(page.$(id))) >= 17, id);
  for (const id of ['door-front-view', 'door-swing-plan', 'door-plan']) assert.equal(page.$(id).getAttribute('viewBox'), '0 0 360 300', id);
  // Cards 4 and 5: the same plan with the band of the tag over it (54
  // units: the small drawing of the half turn has two lines of words).
  for (const id of ['door-hinge-plan', 'door-view-plan']) assert.equal(page.$(id).getAttribute('viewBox'), '0 -54 360 354', id);
});

test('E3: the hinges right of the middle for right-hand seen from the pull side, left from the other side; texts upright', () => {
  const page = boot({ lang: 'ja', hash: '#handing-out-right' });
  const hingeX = svg => {
    const c = svg.querySelector('[data-part="hinge"]'), turn = Number(/rotate\((-?[\d.]+)/.exec(svg.querySelector('[data-part="handing-turn"]').getAttribute('transform'))[1]);
    const x = Number(c.getAttribute('cx'));
    return turn === 180 ? 360 - x : x;
  };
  assert.ok(hingeX(page.$('door-hinge-plan')) > 180);
  page.hash('#handing-out-right-other-side');
  assert.ok(hingeX(page.$('door-view-plan')) < 180);
  page.hash('#handing-in-left');
  assert.ok(hingeX(page.$('door-hinge-plan')) < 180);
  for (const id of ['door-hinge-plan', 'door-view-plan', 'door-four-out-right', 'door-four-in-right']) {
    for (const t of page.$(id).querySelectorAll('text')) {
      for (let n = t; n && n.localName !== 'svg'; n = n.parentNode) {
        const m = /rotate\((-?[\d.]+)/.exec(n.getAttribute('transform') || '');
        assert.ok(!m || Number(m[1]) === 0, id + ': ' + t.textContent);
      }
    }
  }
  assert.deepEqual(copy(page.errors), []);
});

test('E3: the space at the bottom is the side the viewer stands on; the texts name the view', () => {
  const page = boot({ lang: 'ja' });
  const spaces = id => Object.fromEntries(page.$(id).querySelectorAll('[data-part="space-name"]').map(t => [t.getAttribute('data-place'), [t.textContent, t.getAttribute('data-side')]]));
  // Outward: pulled from outside, so 室外 is at the bottom.
  assert.deepEqual(spaces('door-hinge-plan'), { top: ['室内', 'room'], bottom: ['室外', 'outside'] });
  // The words under the viewer name the space the viewer stands in.
  assert.equal(page.$('door-hinge-plan').querySelector('[data-part="viewpoint"]').textContent, '引いて開ける側（室外）から見る');
  assert.equal(page.$('door-hinge-plan').querySelector('[data-part="hinge-text"]').textContent, '蝶番：右');
  assert.equal(page.$('door-hinge-plan').querySelector('[data-part="handing-title"]').textContent, '外開き・右勝手');
  page.click('door-m2-in');
  page.settle();
  assert.deepEqual(spaces('door-hinge-plan'), { top: ['室外', 'outside'], bottom: ['室内', 'room'] });
  page.click('door-m5-toggle');
  page.settle();
  assert.deepEqual(spaces('door-view-plan'), { top: ['室内', 'room'], bottom: ['室外', 'outside'] });
  assert.equal(page.$('door-view-plan').querySelector('[data-part="handing-title"]').textContent, '内開き・左勝手');
  // The viewer, with 左 and 右 at the sides, stays upright under the door.
  const words = page.$('door-view-plan').querySelector('[data-part="handing-texts"]');
  assert.ok(words.querySelector('[data-part="viewer"]'));
  assert.deepEqual([words.querySelector('[data-part="viewer-left"]').textContent, words.querySelector('[data-part="viewer-right"]').textContent], ['左', '右']);
});

test('the four combinations: four figures, titles in order, the front door example on outward right-hand', () => {
  const page = boot({ lang: 'ja' });
  const grid = page.need('door-four-grid');
  const svgs = grid.querySelectorAll('svg');
  assert.equal(svgs.length, 4);
  assert.ok(grid.querySelector('.stage-grid'));
  // A caption may take two lines (the example breaks before its bracket).
  assert.deepEqual(svgs.map(s => s.querySelectorAll('[data-part="handing-title"]').map(t => t.textContent).join('')), SPEC.four);
  assert.deepEqual(svgs.map(s => s.getAttribute('data-figure')), ['fig-door-four-out-right', 'fig-door-four-out-left', 'fig-door-four-in-right', 'fig-door-four-in-left']);
  assert.deepEqual(svgs.map(s => s.querySelector('[data-part="viewpoint"]').textContent), ['引いて開ける側（室外）から見る', '引いて開ける側（室外）から見る', '引いて開ける側（室内）から見る', '引いて開ける側（室内）から見る']);
  assert.deepEqual(page.need('door-four').querySelectorAll('.fold > .note').map(n => n.textContent), SPEC.fourNotes);
  const en = boot({ lang: 'en' });
  const first = en.need('door-four-grid').querySelector('svg');
  assert.match(first.querySelectorAll('[data-part="handing-title"]').map(t => t.textContent).join(' '), /^Outward, right-hand \(the front door of this tool\)$/);
});

test('E3: a caption too long for one line breaks in two, and the line of the hinges moves down', () => {
  const win = load(['core.js', 'draw.js', 'ui.js', 'solid.js', 'section.js', 'door.js']);
  const svg = svgIn(win, 'learn-test-caption');
  win.LatchDoorTab.drawHanding(svg, { lang: 'en', swing: 'out', hinge: 'right', title: 'Opens outward, right-hand (a front door)' });
  const lines = svg.querySelectorAll('[data-part="handing-title"]');
  assert.deepEqual(lines.map(t => t.textContent), ['Opens outward, right-hand', '(a front door)']);
  const hinge = svg.querySelector('[data-part="hinge-text"]');
  assert.ok(Number(hinge.getAttribute('y')) > Number(lines[1].getAttribute('y')));
  // Above the wall (which starts at 89) and clear of the space named at the top right.
  assert.ok(Number(hinge.getAttribute('y')) < 89 - 10);
  win.LatchDoorTab.drawHanding(svg, { lang: 'ja', swing: 'out', hinge: 'right', title: '外開き・右勝手（玄関の例）' });
  assert.equal(svg.querySelectorAll('[data-part="handing-title"]').length, 1);
});

test('every scene of the tab opens it with the card and the state of the specification', () => {
  const expect = {
    'door-front': p => { assert.equal(text(p, 'door-m1-result-text'), SPEC.start); assert.equal(p.$('door-m1-names').querySelectorAll('[aria-pressed="true"]').length, 0); },
    'swing-out': p => { assert.equal(p.attr('door-m2-out', 'aria-checked'), 'true'); assert.equal(leafAngle(p, 'door-swing-plan'), -90); },
    'swing-in': p => { assert.equal(p.attr('door-m2-in', 'aria-checked'), 'true'); assert.equal(leafAngle(p, 'door-swing-plan'), 90); },
    // The first states of cards 3 and 5 (the links of their round numbers):
    // an outswing door, shut without the ring, and seen from the pull side.
    'door-move-start': p => {
      assert.equal(text(p, 'door-m3-result-text'), SPEC.m3.closed); assert.equal(p.attr('door-m2-out', 'aria-checked'), 'true');
      assert.equal(off(p.$('door-plan').querySelector('[data-part="hit-mark"]')), true); assert.equal(p.need('door-m3-angle').value, '0');
    },
    'door-view-start': p => {
      assert.equal(text(p, 'door-m5-result-text'), SPEC.m5.pull('室外側', '右')); assert.equal(turnAngle(p, 'door-view-plan'), 0);
      assert.equal(p.attr('door-m4-right', 'aria-checked'), 'true'); assert.equal(p.attr('door-m2-out', 'aria-checked'), 'true');
    },
    'swing-stop-out': p => { assert.equal(text(p, 'door-m3-result-text'), SPEC.m3.blocked('室内側')); assert.equal(off(p.$('door-plan').querySelector('[data-part="hit-mark"]')), false); assert.equal(p.need('door-m3-angle').value, '0'); },
    'swing-stop-in': p => { assert.equal(text(p, 'door-m3-result-text'), SPEC.m3.blocked('室外側')); assert.equal(p.attr('door-m2-in', 'aria-checked'), 'true'); },
    'handing-out-right': p => assert.equal(text(p, 'door-m4-result-text'), SPEC.m4('室外側', '右')),
    'handing-out-left': p => assert.equal(text(p, 'door-m4-result-text'), SPEC.m4('室外側', '左')),
    'handing-in-right': p => assert.equal(text(p, 'door-m4-result-text'), SPEC.m4('室内側', '右')),
    'handing-in-left': p => assert.equal(text(p, 'door-m4-result-text'), SPEC.m4('室内側', '左')),
    'handing-out-right-other-side': p => { assert.equal(text(p, 'door-m5-result-text'), SPEC.m5.other('室内側', '左')); assert.equal(turnAngle(p, 'door-view-plan'), 180); assert.equal(text(p, 'door-m5-result-tag'), '右勝手のまま'); },
    'handing-in-right-other-side': p => { assert.equal(text(p, 'door-m5-result-text'), SPEC.m5.other('室外側', '左')); assert.equal(turnAngle(p, 'door-view-plan'), 180); },
    'handing-four': p => assert.equal(p.need('door-four').open, true),
    'door-edge': p => { assert.equal(text(p, 'door-m6-result-text'), SPEC.start); assert.equal(p.$('door-m6-names').querySelectorAll('[aria-pressed="true"]').length, 0); }
  };
  const cards = {
    'door-front': 'card-door-front', 'swing-out': 'card-door-swing', 'swing-in': 'card-door-swing', 'swing-stop-out': 'card-door-move', 'swing-stop-in': 'card-door-move',
    'door-move-start': 'card-door-move', 'door-view-start': 'card-door-view',
    'handing-out-right': 'card-door-hinge', 'handing-out-left': 'card-door-hinge', 'handing-in-right': 'card-door-hinge', 'handing-in-left': 'card-door-hinge',
    'handing-out-right-other-side': 'card-door-view', 'handing-in-right-other-side': 'card-door-view', 'handing-four': 'door-four', 'door-edge': 'card-door-edge'
  };
  // The fold of the legend is opened by the page (cardlink.test.cjs).
  const own = C.SCENES.door.filter(n => !C.legendFold(n));
  assert.deepEqual(Object.keys(expect).sort(), own.slice().sort());
  for (const name of own) {
    // Opened by the address, and by a change of the address from another tab.
    for (const how of ['load', 'hash']) {
      const page = how === 'load' ? boot({ lang: 'ja', hash: '#' + name, reduce: true }) : boot({ lang: 'ja', hash: '#quiz' });
      if (how === 'hash') {
        page.click('door-m1-door');
        page.input('door-m3-angle', 50);
        page.hash('#' + name);
      }
      assert.equal(page.attr('tab-door', 'aria-selected'), 'true', name);
      assert.equal(page.scrolled.at(-1).id, cards[name], name);
      assert.equal(page.active.id, cards[name] === 'door-four' ? 'door-four-summary' : cards[name] + '-head', name);
      expect[name](page);
      const marked = page.document.querySelectorAll('.is-scene-target');
      assert.equal(marked.length, 1, name);
      assert.ok(page.need(cards[name]).contains(marked[0]), name);
      assert.equal(page.pending.frames, 0, name + ' moves nothing');
      assert.deepEqual(copy(page.errors), [], name);
    }
  }
});

test('nothing is saved; the state stays through a change of language', () => {
  const page = boot({ lang: 'ja' });
  page.click('door-m1-cylinder');
  page.click('door-m2-in');
  page.input('door-m3-angle', 40);
  page.click('door-m4-right');
  page.click('door-m5-toggle');
  page.click('door-m6-latch');
  page.toggle('door-four', true);
  page.toggle('door-legend', true);
  assert.deepEqual(copy(page.writes), []);
  page.click('language');
  assert.deepEqual(copy(page.writes), [['latch-and-deadbolt-lang', 'en']]);
  assert.equal(page.attr('door-m1-cylinder', 'aria-pressed'), 'true');
  assert.equal(text(page, 'door-m1-result-text'), 'The part you put a key into from outside: the keyway is in the turning part inside (the plug), and turning the correct key locks and unlocks the door.');
  assert.equal(page.attr('door-m2-in', 'aria-checked'), 'true');
  assert.equal(page.need('door-m3-angle').value, '40');
  assert.equal(text(page, 'door-m3-result-text'), 'The door is open 40 degrees toward the room side.');
  assert.equal(page.attr('door-m4-right', 'aria-checked'), 'true');
  assert.equal(text(page, 'door-m5-toggle'), 'Look from the pull side');
  assert.equal(turnAngle(page, 'door-view-plan'), 180);
  assert.equal(page.attr('door-m6-latch', 'aria-pressed'), 'true');
  assert.equal(page.need('door-four').open, true);
  assert.equal(page.need('door-legend').open, true);
  assert.equal(page.need('door-simple').open, false);
  assert.equal(page.pending.frames + page.pending.timers, 0);
  assert.deepEqual(copy(page.errors), []);
});

test('English: the results read as sentences, with one degree and many', () => {
  const page = boot({ lang: 'en' });
  assert.equal(text(page, 'door-m3-result-text'), 'The door is shut, resting against the door stop.');
  page.input('door-m3-angle', 1);
  assert.equal(text(page, 'door-m3-result-text'), 'The door is open 1 degree toward the outside.');
  assert.equal(page.attr('door-m3-angle', 'aria-valuetext'), 'open 1 degree toward the outside');
  page.input('door-m3-angle', 0);
  page.key('door-m3-angle', 'ArrowLeft');
  assert.equal(text(page, 'door-m3-result-text'), 'The door meets the door stop and does not open toward the room side.');
  assert.equal(text(page, 'door-m4-result-text'), 'Seen from the pull side (outside), the hinges are on the right, so this is a right-hand door.');
  assert.equal(text(page, 'door-m4-result-tag'), 'Right-hand (seen from the pull side)');
  page.click('door-m5-toggle');
  assert.equal(text(page, 'door-m5-result-text'), 'Seen from the other side (room side), the side with the hinges is on the left.');
  assert.equal(text(page, 'door-m5-result-tag'), 'Still right-hand (seen from the pull side)');
  // Every English text of the tab is one sentence (a full stop at the end only).
  const T = page.window.LatchDoorTab.TEXT;
  const flat = [];
  const walk = v => { if (Array.isArray(v) && typeof v[0] === 'string' && v.length === 2 && typeof v[1] === 'string') flat.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
  walk(T);
  for (const [ja, en] of flat) {
    // Leads have two sentences; names and list items have none.
    if (!/。$/.test(ja) || [T.m1.lead, T.m2.lead, T.m3.lead, T.m4.lead, T.m5.lead, T.m6.lead].some(pair => pair[0] === ja) || /^[^。]*。[^。]+/.test(ja)) continue;
    assert.equal((en.match(/\.(\s|$)/g) || []).length, 1, en);
  }
});

test('drawHanding for the tab 座学: the four combinations in any figure, unknown values refused', () => {
  const win = load(['core.js', 'draw.js', 'ui.js', 'solid.js', 'section.js', 'door.js']);
  const T = win.LatchDoorTab;
  for (const swing of ['out', 'in']) {
    for (const hinge of ['right', 'left']) {
      for (const view of ['pull', 'other']) {
        const svg = svgIn(win, 'learn-test-' + swing + '-' + hinge + '-' + view);
        T.drawHanding(svg, { lang: 'en', swing, hinge, view });
        assert.equal(svg.getAttribute('viewBox'), '0 0 360 300');
        assert.equal(svg.getAttribute('role'), 'img');
        assert.ok(svg.querySelector('title').textContent.length > 0);
        assert.equal(svg.querySelectorAll('[data-part="hinge"]').length, 1);
        assert.equal(turnAngleOf(svg), view === 'other' ? 180 : 0);
        // Ids made inside the figure start with the id of the figure.
        for (const n of svg.all()) if (n.id) assert.ok(n.id.startsWith(svg.id), n.id);
      }
    }
  }
  const svg = svgIn(win, 'learn-test-turn');
  T.drawHanding(svg, { lang: 'ja', swing: 'out', hinge: 'right', view: 'other', turn: 0.5, title: '題' });
  assert.equal(turnAngleOf(svg), 90);
  assert.equal(svg.querySelector('[data-part="handing-title"]').textContent, '題');
  assert.throws(() => T.drawHanding(svg, { swing: 'sideways' }), { name: 'RangeError' });
  assert.throws(() => T.drawHanding(svg, { hinge: 'middle' }), { name: 'RangeError' });
  assert.throws(() => T.drawHanding(svg, { view: 'above' }), { name: 'RangeError' });
});
function turnAngleOf(svg) { return Number(/rotate\((-?[\d.]+)/.exec(svg.querySelector('[data-part="handing-turn"]').getAttribute('transform'))[1]); }

test('the source of the tab keeps the rules of the series', () => {
  const source = read('door.js'), css = read('css/door.css');
  assert.doesNotMatch(source, /\.style\b|'style'|"style"|innerHTML|localStorage|Math\.random|setInterval\(/);
  // Invisible characters are written as escapes, never as they are.
  for (const [name, s] of [['door.js', source], ['door.css', css], ['door.test.cjs', fs.readFileSync(path.join(ROOT, 'tests', 'door.test.cjs'), 'utf8')]]) {
    assert.doesNotMatch(s, /[\u00a0\u00ad\u3000\ue000-\uf8ff]/, name);
  }
  // The style sheet of the tab only styles the tab.
  for (const rule of css.replace(/\/\*[\s\S]*?\*\//g, '').split('}')) {
    const selector = rule.split('{').slice(-2, -1)[0];
    if (!selector || /^\s*@/.test(selector)) continue;
    for (const one of selector.split(',')) assert.match(one.trim(), /^(#panel-door|#door-|\.door-)/, one);
  }
});

test('E1: the cylinder and the thumbturn are under the handle, as the deadbolt is under the latch bolt in the 3D view', () => {
  const page = boot({ lang: 'ja' });
  const F = page.window.LatchDoorTab.FRONT;
  assert.ok(F.cylinder.y > F.rose.y + F.rose.r + F.cylinder.r);
  const P = page.window.LatchSolid.pieces({ card: 'D1', yaw: 30, pitch: 30 });
  const mid = id => { const b = P.find(q => q.id === id).bbox; return (b.min[1] + b.max[1]) / 2; };
  assert.ok(mid('spindle-lever-room') > mid('spindle-thumbturn'), 'in 3D (y up) the lever spindle is above the thumbturn');
  // The name シリンダー sits at the left of the cylinder, under the name of
  // the handle; its leader is short and never crosses the handle.
  const svg = page.$('door-front-view');
  const name = svg.querySelector('.door-name[data-name="cylinder"]');
  assert.deepEqual(name.querySelectorAll('text').map(t => t.textContent), ['シリンダー']);
  const handleY = Number(svg.querySelector('.door-name[data-name="handle"][data-side="outside"] text').getAttribute('y'));
  for (const t of name.querySelectorAll('text')) {
    assert.ok(Number(t.getAttribute('x')) < F.cylinder.x, 'left of the cylinder');
    assert.ok(Number(t.getAttribute('y')) > handleY, 'under the name of the handle');
  }
  const d = name.querySelector('path').getAttribute('d');
  const pts = d.replace(/[ML]/g, ' ').trim().split(/\s+/).map(Number).reduce((list, v, i, all) => (i % 2 ? list : list.concat([[v, all[i + 1]]])), []);
  assert.ok(pts.length >= 2);
  assert.ok(Math.hypot(pts.at(-1)[0] - pts[0][0], pts.at(-1)[1] - pts[0][1]) < 45, 'a short leader');
  const near = (p, a, b) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(a[0] + t * dx - p[0], a[1] + t * dy - p[1]);
  };
  for (let i = 1; i < pts.length; i += 1) {
    const a = pts[i - 1], b = pts[i];
    assert.ok(near([F.rose.x, F.rose.y], a, b) > F.rose.r + 4, 'clear of the rose');
    // The lever runs from the rose toward the hinge side at the height of the rose.
    for (let x = F.rose.x; x <= F.rose.x + F.lever; x += 2) assert.ok(near([x, F.rose.y], a, b) > 5, 'clear of the lever at ' + x);
  }
  assert.ok(Math.hypot(pts.at(-1)[0] - F.cylinder.x, pts.at(-1)[1] - F.cylinder.y) <= F.cylinder.r + 1, 'it ends on the cylinder');
  // The names on the room side start right of the frame, as those on the
  // outside end left of it: with their white edging (2 units), clear of the
  // line of the frame (0.7 units each way) by 3 units or more. In English
  // they start 2 units further out, and the thumbturn is one word in one
  // line, fitted to the room up to the edge of the figure.
  const frameOf = (s, side) => s.querySelector('[data-part="frame"][data-side="' + side + '"]');
  const roomFrame = frameOf(svg, 'room'), outFrame = frameOf(svg, 'outside');
  const frameRight = num(roomFrame, 'x') + num(roomFrame, 'width'), frameLeft = num(outFrame, 'x');
  for (const part of ['handle', 'thumbturn']) {
    for (const t of svg.querySelectorAll('.door-name[data-name="' + part + '"][data-side="room"] text')) assert.ok(num(t, 'x') - 2 >= frameRight + 0.7 + 3, part);
  }
  for (const t of svg.querySelectorAll('.door-name[data-side="outside"] text[text-anchor="end"]')) assert.ok(num(t, 'x') + 2 <= frameLeft - 0.7 - 1, t.textContent + ' ends left of the frame');
  const en = boot({ lang: 'en' });
  const enTurn = en.$('door-front-view').querySelectorAll('.door-name[data-name="thumbturn"][data-side="room"] text');
  assert.deepEqual(enTurn.map(t => t.textContent), ['Thumbturn']);
  assert.equal(enTurn[0].getAttribute('lengthAdjust'), 'spacingAndGlyphs');
  assert.equal(Number(enTurn[0].getAttribute('font-size')), 16);
  for (const t of en.$('door-front-view').querySelectorAll('.door-name[data-side="room"][data-name="handle"] text, .door-name[data-side="room"][data-name="thumbturn"] text')) {
    const x = num(t, 'x'), w = num(t, 'textLength') || en.window.LatchDiagrams.measure(t.textContent, 16);
    assert.ok(x - 2 >= frameRight + 0.7 + 3, t.textContent + ' clear of the frame');
    assert.ok(x + w + 2 <= 360, t.textContent + ' with its white edging inside the figure');
  }
  // Every name stays inside the figure.
  for (const t of svg.querySelectorAll('.door-name text')) {
    const x = Number(t.getAttribute('x')), anchor = t.getAttribute('text-anchor') || 'start', w = page.window.LatchDiagrams.measure(t.textContent, 16);
    const left = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
    assert.ok(left >= 0 && left + w <= 360 + 0.5, t.textContent);
  }
  assert.deepEqual(copy(page.errors), []);
});

test('E1: the dark card of a chosen name never covers the chosen part (both languages, every part)', () => {
  // The box round the points of the outline of a part (rings: their
  // centers and radius).
  const box = d => {
    const nums = d.match(/-?\d+(\.\d+)?/g).map(Number);
    const out = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    const add = (x, y) => { out.x0 = Math.min(out.x0, x); out.x1 = Math.max(out.x1, x); out.y0 = Math.min(out.y0, y); out.y1 = Math.max(out.y1, y); };
    const ring = /^M (\S+) (\S+) A (\S+) /.exec(d);
    if (ring) { const r = Number(ring[3]), cx = Number(ring[1]) + r, cy = Number(ring[2]); add(cx - r, cy - r); add(cx + r, cy + r); return out; }
    let x = 0, y = 0;
    for (const m of d.matchAll(/([MLHVAQ])\s*([^MLHVAQZ]*)/g)) {
      const v = m[2].trim().split(/\s+/).filter(Boolean).map(Number);
      if (m[1] === 'H') x = v[0]; else if (m[1] === 'V') y = v[0]; else { x = v[v.length - 2]; y = v[v.length - 1]; }
      add(x, y);
    }
    void nums;
    return out;
  };
  const meets = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang });
    for (const part of ['door', 'frame', 'hinge', 'hinge-side', 'lock-side', 'handle', 'cylinder', 'thumbturn']) {
      page.click('door-m1-' + part);
      const svg = page.$('door-front-view');
      // The parts themselves: the area inside the outline (the frame: its band).
      const picked = svg.querySelectorAll('[data-part="picked"] path').filter((p, i) => i % 2 === 1).map(p => box(p.getAttribute('d')));
      assert.ok(picked.length, part);
      const areas = part === 'frame' ? picked.flatMap(b => [{ x0: b.x0, x1: b.x0 + 6, y0: b.y0, y1: b.y1 }, { x0: b.x1 - 6, x1: b.x1, y0: b.y0, y1: b.y1 }, { x0: b.x0, x1: b.x1, y0: b.y0, y1: b.y0 + 6 }]) : picked;
      // Nor does it reach either frame (its line, 0.7 units each way, and the
      // card's own line, 0.75): beside a long name (シリンダー, サムターン with
      // full-width kana) the card is cut short, not moved over the frame.
      const frames = svg.querySelectorAll('[data-part="frame"]').map(f => {
        const x0 = Number(f.getAttribute('x')), y0 = Number(f.getAttribute('y'));
        return { x0: x0 - 1.45, y0: y0 - 1.45, x1: x0 + Number(f.getAttribute('width')) + 1.45, y1: y0 + Number(f.getAttribute('height')) + 1.45 };
      });
      assert.equal(frames.length, 2);
      for (const card of svg.querySelectorAll('.door-name.is-picked rect')) {
        const r = { x0: Number(card.getAttribute('x')), y0: Number(card.getAttribute('y')) };
        r.x1 = r.x0 + Number(card.getAttribute('width')); r.y1 = r.y0 + Number(card.getAttribute('height'));
        for (const a of areas) assert.ok(!meets(r, a), lang + ' ' + part + ': the dark card is clear of the part');
        for (const f of frames) assert.ok(!meets(r, f), lang + ' ' + part + ': the dark card is clear of the frame');
        assert.ok(r.x0 >= 1 && r.x1 <= 359, lang + ' ' + part + ': inside the figure');
      }
      page.click('door-m1-' + part);
    }
    assert.deepEqual(copy(page.errors), []);
  }
});

// ---- E1, the two views apart (no wall round the frame).
// The box of a rect (x0, y0, x1, y1), the points of each piece of a path
// (M, L, H, V, A and Q: the end points), the ends of a line.
const rectBox = el => [num(el, 'x'), num(el, 'y'), num(el, 'x') + num(el, 'width'), num(el, 'y') + num(el, 'height')];
function pathPieces(d) {
  const pieces = [];
  let x = 0, y = 0, now = null;
  for (const m of d.matchAll(/([MLHVAQZ])\s*([^MLHVAQZ]*)/g)) {
    const v = m[2].trim().split(/\s+/).filter(Boolean).map(Number);
    if (m[1] === 'Z') continue;
    if (m[1] === 'M') { now = []; pieces.push(now); }
    if (m[1] === 'H') x = v[0]; else if (m[1] === 'V') y = v[0]; else { x = v[v.length - 2]; y = v[v.length - 1]; }
    now.push([x, y]);
  }
  return pieces;
}
const boxOf = pts => [Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1]))];
const sameBox = (a, b, tol = 0.01) => a.every((v, i) => Math.abs(v - b[i]) <= tol);
// The two segments cross (each has an end on either side of the other).
const crossing = (a, b, c, d) => {
  const s = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return s(a, b, c) * s(a, b, d) < 0 && s(c, d, a) * s(c, d, b) < 0;
};
// The segment meets the box (an end inside, or it crosses a side).
const throughBox = (p, q, b) => {
  const inside = r => r[0] > b[0] && r[0] < b[2] && r[1] > b[1] && r[1] < b[3];
  if (inside(p) || inside(q)) return true;
  const c = [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]];
  return c.some((r, i) => crossing(p, q, r, c[(i + 1) % 4]));
};
// How far a point is from a segment.
const fromSegment = (pt, a, b) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((pt[0] - a[0]) * dx + (pt[1] - a[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(a[0] + t * dx - pt[0], a[1] + t * dy - pt[1]);
};

test('E1: no wall round the frame (nor its gray), the frame keeps its outline, and the floor line runs only a little toward the other view', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang });
    const D = page.window.LatchDiagrams;
    const svg = page.$('door-front-view');
    assert.equal(svg.querySelectorAll('[data-part="wall"]').length, 0, lang);
    assert.equal(svg.all().filter(n => n.getAttribute && String(n.getAttribute('fill')).toLowerCase() === D.MATERIALS.wall.fill).length, 0, lang + ': no gray of the wall');
    for (const side of ['outside', 'room']) {
      const frame = svg.querySelector('[data-part="frame"][data-side="' + side + '"]');
      // The outline of the frame: a thin dark line all round.
      assert.equal(frame.getAttribute('stroke'), D.INK, side);
      assert.ok(num(frame, 'stroke-width') >= 1 && num(frame, 'stroke-width') <= 1.6, side);
      const [x0, , x1] = rectBox(frame);
      const l = svg.querySelector('[data-part="floor"][data-side="' + side + '"]');
      const ends = [num(l, 'x1'), num(l, 'x2')].sort((a, b) => a - b);
      const outer = side === 'outside' ? x0 - ends[0] : ends[1] - x1, inner = side === 'outside' ? ends[1] - x1 : x0 - ends[0];
      assert.ok(Math.abs(outer - 12) < 0.01, lang + ' ' + side + ': 12 units past the outer edge of the frame');
      assert.ok(inner > 0 && inner <= 6, lang + ' ' + side + ': a little past the inner edge (' + inner + ')');
      assert.equal(num(l, 'y1'), num(frame, 'y') + num(frame, 'height'), side + ': at the foot of the frame');
    }
    assert.deepEqual(copy(page.errors), []);
  }
});

test('E1: the two views stand apart, so that the names under each door and its caption belong to it at a glance', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang });
    const D = page.window.LatchDiagrams;
    const svg = page.$('door-front-view');
    const of = (part, side) => svg.querySelector('[data-part="' + part + '"][data-side="' + side + '"]');
    const fo = rectBox(of('frame', 'outside')), fr = rectBox(of('frame', 'room'));
    const dO = rectBox(of('door', 'outside')), dR = rectBox(of('door', 'room'));
    // The room view is the mirror image of the outside view.
    assert.ok(sameBox([360 - fr[2], fr[1], 360 - fr[0], fr[3]], fo) && sameBox([360 - dR[2], dR[1], 360 - dR[0], dR[3]], dO), lang + ': mirror images');
    // The outer edges of the frames stay where they were (88 and 272: the
    // names beside them fill the figure at 16 units); the space between the
    // frames is 40 units or more (it was 32, all of it the band of the wall,
    // and 8 units between the two walls).
    assert.equal(fo[0], 88);
    const gap = fr[0] - fo[2];
    assert.ok(gap >= 40, lang + ': the frames ' + gap + ' apart');
    // The floor lines: 32 units or more apart (they were 4).
    const ends = side => { const l = of('floor', side); return [Math.min(num(l, 'x1'), num(l, 'x2')), Math.max(num(l, 'x1'), num(l, 'x2'))]; };
    assert.ok(ends('room')[0] - ends('outside')[1] >= 32, lang + ': the floor lines');
    // Still the shape of a front door: a little narrower than before (64
    // units), more than a third of its height.
    const wide = dO[2] - dO[0], high = dO[3] - dO[1];
    assert.ok(wide < 64 && wide / high > 1 / 3, lang + ': the door ' + wide + ' x ' + high);
    // The names under the doors, by their estimated width (D.measure, a
    // little wide for Latin letters). 吊元 is in the middle of its bracket,
    // 戸先 at most 6 units outward from the middle of its bracket; within a
    // view, 6 units or more between the two names; between the views, the
    // two names of 吊元 are at least twice as far apart (before, 24 units
    // against 20 in Japanese).
    const tag = (part, side) => svg.querySelector('.door-name[data-name="' + part + '"][data-side="' + side + '"]');
    const span = g => {
      const texts = g.querySelectorAll('text'), w = Math.max(...texts.map(t => D.measure(t.textContent, 16))), x = num(texts[0], 'x');
      assert.ok(texts.every(t => t.getAttribute('text-anchor') === 'middle' && num(t, 'font-size') === 16));
      return [x - w / 2, x + w / 2, x];
    };
    const middle = g => { const b = boxOf(pathPieces(g.querySelector('[data-part="bracket"]').getAttribute('d'))[0]); return (b[0] + b[2]) / 2; };
    const names = side => ({ lock: span(tag('lock-side', side)), hinge: span(tag('hinge-side', side)) });
    const o = names('outside'), r = names('room');
    for (const [side, set] of [['outside', o], ['room', r]]) {
      assert.ok(Math.abs(set.hinge[2] - middle(tag('hinge-side', side))) < 0.01, lang + ' ' + side + ': 吊元 in the middle of its bracket');
      const out = side === 'outside' ? middle(tag('lock-side', side)) - set.lock[2] : set.lock[2] - middle(tag('lock-side', side));
      assert.ok(out >= 0 && out <= 6, lang + ' ' + side + ': 戸先 a little outward (' + out + ')');
    }
    const within = Math.min(o.hinge[0] - o.lock[1], r.lock[0] - r.hinge[1]), between = r.hinge[0] - o.hinge[1];
    assert.ok(within >= 6, lang + ': within a view ' + within);
    assert.ok(between >= 2 * within, lang + ': between the views ' + between + ' against ' + within);
    assert.ok(o.hinge[1] < 180 && r.hinge[0] > 180, lang);
    // The numbers in place of these names (narrow screens) stand in the
    // middle of their brackets.
    for (const side of ['outside', 'room']) {
      for (const name of ['lock-side', 'hinge-side']) {
        const g = svg.querySelector('.door-num[data-name="' + name + '"][data-side="' + side + '"]');
        assert.ok(Math.abs(num(g.querySelector('[data-part="num-circle"]'), 'cx') - middle(g)) < 0.01, lang + ' ' + side + ' ' + name + ': the number');
      }
    }
    // The captions: the one from outside ends at the inner edge of its frame,
    // the one from the room side starts at the inner edge of its frame, so
    // that the space between the frames stays open down to the bottom; both
    // fit in the figure. (The English caption from the room side is drawn
    // 142 to 148 units wide in Chromium, Firefox and WebKit; D.measure
    // takes it much wider.)
    const cap = side => svg.querySelector('[data-part="caption"][data-side="' + side + '"]');
    assert.equal(cap('outside').getAttribute('text-anchor'), 'end');
    assert.equal(num(cap('outside'), 'x'), fo[2]);
    assert.equal(cap('room').getAttribute('text-anchor'), 'start');
    assert.equal(num(cap('room'), 'x'), fr[0]);
    for (const side of ['outside', 'room']) assert.equal(num(cap(side), 'font-size'), 16);
    if (lang === 'ja') {
      assert.ok(fo[2] - D.measure(cap('outside').textContent, 16) >= 2 && fr[0] + D.measure(cap('room').textContent, 16) <= 358, lang);
    } else {
      assert.ok(fo[2] - D.measure(cap('outside').textContent, 16) >= 2, lang);
      assert.ok(358 - fr[0] >= 150, lang + ': space for the caption from the room side');
    }
    assert.deepEqual(copy(page.errors), []);
  }
});

test('E1: the thick line of each name button outlines its part where the part is drawn, in both views', () => {
  const page = boot({ lang: 'ja' });
  const svg = () => page.$('door-front-view');
  const outlines = () => svg().querySelectorAll('[data-part="picked"] path').filter(p => p.getAttribute('stroke-width') === '3').map(p => pathPieces(p.getAttribute('d')));
  const rectOf = (part, side) => rectBox(svg().querySelector('[data-part="' + part + '"][data-side="' + side + '"]'));
  const pick = part => { if (page.attr('door-m1-' + part, 'aria-pressed') !== 'true') page.click('door-m1-' + part); return outlines(); };
  const doors = { outside: rectOf('door', 'outside'), room: rectOf('door', 'room') };
  // The door, and the frame (its outer edge and the door's edge) in each view.
  let lines = pick('door');
  assert.equal(lines.length, 2);
  for (const side of ['outside', 'room']) assert.ok(lines.some(l => l.length === 1 && sameBox(boxOf(l[0]), doors[side])), 'door ' + side);
  lines = pick('frame');
  for (const side of ['outside', 'room']) {
    assert.ok(lines.some(l => l.length === 2 && sameBox(boxOf(l[0]), rectOf('frame', side)) && sameBox(boxOf(l[1]), doors[side])), 'frame ' + side);
  }
  // Each hinge (seen from outside only): a box round it, 3 units or less wider.
  const hinges = svg().querySelectorAll('[data-part="hinge"] path').filter(p => p.getAttribute('fill') !== 'none').map(p => boxOf(pathPieces(p.getAttribute('d'))[0]));
  assert.equal(hinges.length, 3);
  lines = pick('hinge');
  assert.equal(lines.length, 3);
  for (const h of hinges) {
    assert.ok(lines.some(l => { const b = boxOf(l[0]); return b[0] <= h[0] && b[1] <= h[1] && b[2] >= h[2] && b[3] >= h[3] && b[0] >= h[0] - 3 && b[2] <= h[2] + 3; }), 'hinge at ' + h);
  }
  // The hinge side and the lock side: a line along that edge of each door,
  // top to bottom (the hinge side is right from outside, left from the room).
  const edgeAt = (lns, x, door) => lns.some(l => { const b = boxOf(l[0]); return Math.abs(b[0] - x) < 0.01 && Math.abs(b[2] - x) < 0.01 && Math.abs(b[1] - door[1]) < 0.01 && Math.abs(b[3] - door[3]) < 0.01; });
  lines = pick('hinge-side');
  assert.ok(edgeAt(lines, doors.outside[2], doors.outside) && edgeAt(lines, doors.room[0], doors.room), 'hinge side');
  // The hinges are on that edge, and its brackets end on it.
  for (const h of hinges) assert.ok(h[0] < doors.outside[2] && h[2] > doors.outside[2]);
  lines = pick('lock-side');
  assert.ok(edgeAt(lines, doors.outside[0], doors.outside) && edgeAt(lines, doors.room[2], doors.room), 'lock side');
  for (const [part, side, edge] of [['hinge-side', 'outside', doors.outside[2]], ['hinge-side', 'room', doors.room[0]], ['lock-side', 'outside', doors.outside[0]], ['lock-side', 'room', doors.room[2]]]) {
    const b = boxOf(pathPieces(svg().querySelector('.door-name[data-name="' + part + '"][data-side="' + side + '"] [data-part="bracket"]').getAttribute('d'))[0]);
    assert.ok((Math.abs(b[0] - edge) < 0.01 || Math.abs(b[2] - edge) < 0.01) && Math.abs(b[2] - b[0] - 12) < 0.01, part + ' ' + side + ': its bracket ends on the edge');
    assert.ok(b[0] >= Math.min(doors[side][0], doors[side][2]) - 0.01 && b[2] <= Math.max(doors[side][0], doors[side][2]) + 0.01, part + ' ' + side + ': under the door');
  }
  // The handle (both views): round the rose and the lever.
  lines = pick('handle');
  assert.equal(lines.length, 2);
  for (const side of ['outside', 'room']) {
    const g = svg().querySelector('[data-part="handle"][data-side="' + side + '"]');
    const lever = boxOf(pathPieces(g.querySelectorAll('path').find(p => p.getAttribute('fill') !== 'none').getAttribute('d'))[0]);
    const rose = g.querySelectorAll('circle')[1], rb = [num(rose, 'cx') - num(rose, 'r'), num(rose, 'cy') - num(rose, 'r'), num(rose, 'cx') + num(rose, 'r'), num(rose, 'cy') + num(rose, 'r')];
    assert.ok(lines.some(l => { const b = boxOf(l[0]); return [lever, rb].every(p => b[0] <= p[0] + 0.01 && b[1] <= p[1] + 0.01 && b[2] >= p[2] - 0.01 && b[3] >= p[3] - 0.01); }), 'handle ' + side);
  }
  // The cylinder and the thumbturn: a ring round each, on its middle.
  for (const part of ['cylinder', 'thumbturn']) {
    lines = pick(part);
    assert.equal(lines.length, 1, part);
    const c = svg().querySelector('[data-part="' + part + '"]').querySelectorAll('circle')[1];
    const b = boxOf(lines[0][0]), r = (b[2] - b[0]) / 2;
    assert.ok(Math.abs((b[0] + b[2]) / 2 - num(c, 'cx')) < 0.01 && r > num(c, 'r') && r <= num(c, 'r') + 3, part);
  }
  assert.deepEqual(copy(page.errors), []);
});

test('E1: no leader or bracket crosses another, and none runs through a name or a number (names and numbers, both languages, every part chosen)', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang });
    const D = page.window.LatchDiagrams;
    for (const part of [null, 'door', 'frame', 'hinge', 'hinge-side', 'lock-side', 'handle', 'cylinder', 'thumbturn']) {
      if (part) page.click('door-m1-' + part);
      const svg = page.$('door-front-view');
      for (const kind of ['door-name', 'door-num']) {
        const groups = svg.querySelectorAll('.' + kind);
        const segs = [], boxes = [];
        groups.forEach((g, i) => {
          for (const p of g.querySelectorAll('path')) {
            if (p.getAttribute('stroke') !== D.INK) continue;
            pathPieces(p.getAttribute('d')).forEach(pts => { for (let k = 1; k < pts.length; k += 1) segs.push({ owner: i, what: g.getAttribute('data-part') + ' ' + g.getAttribute('data-side'), a: pts[k - 1], b: pts[k] }); });
          }
          // The words of a name (12 units up, 3 down from the line), or the circle of a number.
          for (const t of g.querySelectorAll('text')) {
            if (kind === 'door-num') continue;
            const w = num(t, 'textLength') || D.measure(t.textContent, 16), x = num(t, 'x'), anchor = t.getAttribute('text-anchor') || 'start';
            const left = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
            boxes.push({ owner: i, what: t.textContent, b: [left, num(t, 'y') - 12, left + w, num(t, 'y') + 3] });
          }
          for (const c of g.querySelectorAll('[data-part="num-circle"]')) boxes.push({ owner: i, what: 'number ' + g.getAttribute('data-part'), circle: [num(c, 'cx'), num(c, 'cy'), num(c, 'r')] });
        });
        assert.ok(segs.length >= 9, kind);
        const where = lang + ' ' + (part || 'none') + ' ' + kind + ': ';
        for (let i = 0; i < segs.length; i += 1) {
          for (let j = i + 1; j < segs.length; j += 1) {
            if (segs[i].owner === segs[j].owner) continue;
            assert.ok(!crossing(segs[i].a, segs[i].b, segs[j].a, segs[j].b), where + segs[i].what + ' / ' + segs[j].what);
          }
          for (const box of boxes) {
            if (box.owner === segs[i].owner) continue;
            if (box.circle) assert.ok(fromSegment(box.circle, segs[i].a, segs[i].b) > box.circle[2] + 2, where + segs[i].what + ' near ' + box.what);
            else assert.ok(!throughBox(segs[i].a, segs[i].b, box.b), where + segs[i].what + ' through ' + box.what);
          }
        }
      }
      if (part) page.click('door-m1-' + part);
    }
    assert.deepEqual(copy(page.errors), []);
  }
});

test('E2: the name 戸当たり points at the door stop on both jambs; E1: the door and the frame are outlined in both views', () => {
  for (const swing of ['out', 'in']) {
    const page = boot({ lang: 'ja', hash: swing === 'in' ? '#swing-stop-in' : '#swing-stop-out' });
    const svg = page.$('door-plan');
    const label = svg.querySelector('[data-part="door-stop-label"]');
    assert.equal(label.querySelector('text').textContent, '戸当たり');
    const dots = label.querySelectorAll('circle').map(c => [num(c, 'cx'), num(c, 'cy')]);
    assert.equal(dots.length, 2, swing);
    // Each dot is on a stop (the one by the hinges, and the one the closed door hits).
    const stops = svg.querySelectorAll('[data-part="door-stop"] rect').map(r => [num(r, 'x'), num(r, 'y'), num(r, 'width'), num(r, 'height')]);
    for (const [x, y] of dots) assert.ok(stops.some(s => x >= s[0] - 0.5 && x <= s[0] + s[2] + 0.5 && y >= s[1] - 0.5 && y <= s[1] + s[3] + 0.5), swing + ' ' + x + ',' + y);
    assert.notEqual(Math.round(dots[0][0]), Math.round(dots[1][0]));
    assert.deepEqual(copy(page.errors), []);
  }
  const page = boot({ lang: 'ja' });
  for (const part of ['door', 'frame']) {
    page.click('door-m1-' + part);
    const paths = page.$('door-front-view').querySelectorAll('[data-part="picked"] path').filter(p => p.getAttribute('stroke-width') === '3');
    const xs = paths.map(p => Number(/^M (-?[\d.]+)/.exec(p.getAttribute('d'))[1]));
    // One outline in the view from outside (left half), one from the room side (right half).
    assert.ok(xs.some(x => x < 180) && xs.some(x => x > 180), part + ' ' + xs);
    page.click('door-m1-' + part);
  }
});

test('the door stop stands out in the plans: its own darker hatching, sticking out of the frame, its name pointing at its edge', () => {
  const page = boot({ lang: 'ja' });
  for (const id of ['door-swing-plan', 'door-plan', 'door-hinge-plan', 'door-view-plan', 'door-four-out-right', 'door-four-in-left']) {
    const svg = page.$(id);
    const stops = svg.querySelectorAll('[data-part="door-stop"] rect');
    assert.equal(stops.length, 2, id);
    for (const r of stops) {
      assert.match(r.getAttribute('fill'), /pattern-stop\)$/, id);
      // 0.13 of the width of the door out of the frame, 0.11 deep (110 units = 1).
      assert.ok(Math.abs(num(r, 'width') - 14.3) < 0.01 && Math.abs(num(r, 'height') - 12.1) < 0.01, id);
    }
    assert.match(svg.querySelector('[data-part="frame"]').getAttribute('fill'), /pattern-hatch\)$/, id);
  }
  // The dots of the name 戸当たり sit at the edge of each stop nearer the name (the face the door rests on stays in sight).
  for (const swing of ['out', 'in']) {
    const p = boot({ lang: 'ja', hash: swing === 'in' ? '#swing-stop-in' : '#swing-stop-out' });
    const svg = p.$('door-plan');
    const dots = svg.querySelector('[data-part="door-stop-label"]').querySelectorAll('circle').map(c => num(c, 'cy'));
    const rect = svg.querySelector('[data-part="door-stop"] rect'), y0 = num(rect, 'y'), y1 = y0 + num(rect, 'height');
    for (const y of dots) assert.ok(swing === 'out' ? Math.abs(y - (y1 - 3)) < 0.01 : Math.abs(y - (y0 + 3)) < 0.01, swing + ' ' + y);
  }
  // The front view of card 1: the band of the door stop has the same hatching.
  assert.match(page.$('door-front-view').querySelector('[data-part="door-stop"]').getAttribute('fill'), /pattern-stop\)$/);
  // The legend and the words of card 2 tell the two hatchings apart.
  const legend = page.need('door-legend').querySelectorAll('li').map(li => li.textContent);
  assert.ok(legend.includes('斜線：戸枠') && legend.includes('濃い斜線：戸当たり'), legend.join(' / '));
  assert.ok(page.need('card-door-swing').textContent.includes('灰色の面は壁、斜線は戸枠、濃い斜線は戸当たりです。'));
  assert.deepEqual(copy(page.errors), []);
});

test('card 4 says that the plan of an outswing door is the plan of cards 2 and 3 turned 180 degrees', () => {
  // The lead over the drawing, in both languages, and the line under the
  // result after outward is chosen again in card 2 (the hinges look to be
  // on the other side, so the line says that the drawing is turned).
  const page = boot({ lang: 'ja' });
  const lead = page.$('card-door-hinge').textContent;
  assert.ok(lead.includes(SPEC.m4lead), lead);
  assert.doesNotMatch(lead, /上下が逆/);
  page.click('door-m2-in');
  page.click('door-m4-right');
  page.click('door-m2-out');
  page.settle();
  assert.equal(page.attr('door-m4-right', 'aria-checked'), 'true');
  assert.equal(text(page, 'door-m4-changed'), SPEC.m4kept('外開き', '蝶番を右に付ける', '室外側', '右'));
  const en = boot({ lang: 'en' });
  assert.ok(en.$('card-door-hinge').textContent.includes('The drawing puts the person who pulls the door open at the bottom. For a door that opens outward, that person stands outside, so this is the drawing of cards 2 and 3 turned 180 degrees (the room at the top): top and bottom, and left and right, change places.'));
  assert.deepEqual(copy(page.errors.concat(en.errors)), []);
});

// ---- Card 3: the ring of the hit and the drag mark.

test('card 3: pushed the other way, the thin ring of the drag mark is hidden; the words of the hit stand right of the jamb, their leader ending on the ring', () => {
  for (const swing of ['out', 'in']) {
    const page = boot({ lang: 'ja', hash: swing === 'in' ? '#swing-stop-in' : '#swing-stop-out' });
    const svg = page.$('door-plan');
    const ring = svg.querySelector('[data-part="drag-mark"] [data-part="drag-ring"]');
    assert.ok(ring && off(ring), swing + ': the ring of the mark is hidden while the door is blocked');
    // The dot and the hit area of the mark stay.
    assert.equal(svg.querySelectorAll('[data-part="drag-mark"] circle:not(.door-off)').length, 2);
    const hit = svg.querySelector('[data-part="hit"]'), label = svg.querySelector('[data-part="hit-label"]');
    const cx = num(hit, 'cx'), cy = num(hit, 'cy'), r = num(hit, 'r');
    const dot = label.querySelector('circle');
    assert.ok(Math.abs(Math.hypot(num(dot, 'cx') - cx, num(dot, 'cy') - cy) - r) < 0.01, swing + ': the leader ends on the ring');
    // Right of the jamb, away from the name of the door stop.
    const jamb = svg.querySelectorAll('[data-part="frame"]').map(f => num(f, 'x') + num(f, 'width'));
    const words = label.querySelector('text');
    assert.ok(num(words, 'x') > Math.max(...jamb), swing + ' ' + num(words, 'x'));
    const stopWords = svg.querySelector('[data-part="door-stop-label"] text');
    assert.ok(num(words, 'x') - num(stopWords, 'x') > 60, swing);
    // A row further out than the name of the door stop (below it for
    // outward, above it for inward): the two names do not read as one line.
    const rowGap = (num(words, 'y') - num(stopWords, 'y')) * (swing === 'out' ? 1 : -1);
    assert.ok(rowGap >= 24, swing + ' ' + rowGap);
    // The leader stays off the wall (it reaches the ring from outside the wall).
    const leader = label.querySelectorAll('line')[1];
    const wall = svg.querySelectorAll('[data-part="wall"]').map(w => [num(w, 'x'), num(w, 'y'), num(w, 'x') + num(w, 'width'), num(w, 'y') + num(w, 'height')]);
    const [x1, y1, x2, y2] = ['x1', 'y1', 'x2', 'y2'].map(k => num(leader, k));
    for (let k = 0; k <= 20; k += 1) {
      const px = x1 + (x2 - x1) * k / 20, py = y1 + (y2 - y1) * k / 20;
      assert.ok(!wall.some(b => px > b[0] && px < b[2] && py > b[1] && py < b[3]), swing + ': the leader over the wall');
    }
    // The leader of 戸当たり to the stop of the lock side (inside the ring)
    // keeps apart from the leader of the hit: it ends near the end of that
    // stop toward its name, the other on the far side of the ring, and the
    // two never cross.
    const stopLines = svg.querySelectorAll('[data-part="door-stop-label"] line').filter(l => l.getAttribute('stroke') !== page.window.LatchDiagrams.PAPER);
    const lockSide = stopLines.reduce((a, b) => (num(b, 'x2') > num(a, 'x2') ? b : a));
    const stopDot = [num(lockSide, 'x2'), num(lockSide, 'y2')];
    assert.ok(Math.hypot(stopDot[0] - num(dot, 'cx'), stopDot[1] - num(dot, 'cy')) >= 10, swing + ': the two leaders end apart');
    const side = (p, q, s) => Math.sign((q[0] - p[0]) * (s[1] - p[1]) - (q[1] - p[1]) * (s[0] - p[0]));
    const a = [[x1, y1], [x2, y2]], b = [[num(lockSide, 'x1'), num(lockSide, 'y1')], stopDot];
    assert.ok(!(side(a[0], a[1], b[0]) * side(a[0], a[1], b[1]) < 0 && side(b[0], b[1], a[0]) * side(b[0], b[1], a[1]) < 0), swing + ': the two leaders cross');
    // Opened, the ring of the mark comes back (and the hit goes).
    page.input('door-m3-angle', 30);
    page.settle();
    assert.equal(off(ring), false, swing);
    assert.equal(off(svg.querySelector('[data-part="hit-mark"]')), true, swing);
    assert.deepEqual(copy(page.errors), []);
  }
});

// ---- Cards 2-5: which space is at the top.

test('the plans name their spaces at the top and the bottom edge, in the same way in cards 2-5 and the four combinations', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#handing-four' });
    const ids = ['door-swing-plan', 'door-plan', 'door-hinge-plan', 'door-view-plan', 'door-four-out-right', 'door-four-out-left', 'door-four-in-right', 'door-four-in-left'];
    const check = (id, top, bottom) => {
      const svg = page.$(id);
      const names = svg.querySelectorAll('[data-part="space-name"]');
      assert.equal(names.length, 2, id);
      const at = Object.fromEntries(names.map(t => [t.getAttribute('data-place'), t]));
      // The top name at the top edge, the bottom name at the bottom edge,
      // both 22 units and heavier than the other names (in every plan,
      // whichever side the viewer is on), so that a plan turned 180 degrees
      // shows at a glance which space is at the top (by size and weight,
      // not by color).
      assert.equal(num(at.top, 'y'), 26, id);
      assert.equal(num(at.bottom, 'y'), 266, id);
      for (const t of names) {
        assert.equal(num(t, 'font-size'), 22, id);
        assert.equal(t.getAttribute('font-weight'), '900', id);
        assert.equal(t.getAttribute('fill'), '#222a30', id);
      }
      const others = svg.querySelectorAll('text').filter(t => t.getAttribute('data-part') !== 'space-name' && t.textContent.trim());
      assert.ok(others.length > 0 && others.every(t => num(t, 'font-size') < 22), id);
      assert.deepEqual([at.top.getAttribute('data-side'), at.bottom.getAttribute('data-side')], [top, bottom], id);
      // E3 keeps them on the right (its title is on the left), E2 on the
      // left, from the end of the wall (12 units in, so that the longer
      // English names stay inside the figure).
      if (/hinge|view|four/.test(id)) for (const t of names) { assert.equal(num(t, 'x'), 348, id); assert.equal(t.getAttribute('text-anchor'), 'end', id); }
      else for (const t of names) { assert.equal(num(t, 'x'), 12, id); assert.equal(t.getAttribute('text-anchor'), 'start', id); }
    };
    check('door-swing-plan', 'outside', 'room');
    check('door-plan', 'outside', 'room');
    check('door-hinge-plan', 'room', 'outside');
    check('door-view-plan', 'room', 'outside');
    check('door-four-out-right', 'room', 'outside');
    check('door-four-out-left', 'room', 'outside');
    check('door-four-in-right', 'outside', 'room');
    check('door-four-in-left', 'outside', 'room');
    // Turned to the other side, card 5 keeps the names where they were.
    page.click('door-m5-toggle');
    page.settle();
    check('door-view-plan', 'outside', 'room');
    assert.ok(ids.every(id => page.$(id)));
    assert.deepEqual(copy(page.errors), []);
  }
});

test('cards 4 and 5: a tag at the top edge says whether the plan is the one of cards 2 and 3 turned 180 degrees, with a mark of the half turn', () => {
  const page = boot({ lang: 'ja' });
  const tagOf = id => page.$(id).querySelector('[data-part="orient"]');
  const words = id => tagOf(id).querySelector('[data-part="orient-text"]').textContent;
  const mark = id => tagOf(id).querySelector('[data-part="orient-mark"]');
  // Outward, seen from the pull side: the room is at the top.
  for (const id of ['door-hinge-plan', 'door-view-plan']) {
    assert.equal(tagOf(id).getAttribute('data-turned'), 'true', id);
    assert.equal(words(id), '2・3の図を180度回した向き', id);
    // The mark: an arc with a head drawn as a polygon (no marker).
    assert.ok(mark(id).querySelector('path'), id);
    assert.equal(mark(id).querySelectorAll('polygon').length, 1, id);
    assert.equal(page.$(id).querySelectorAll('marker').length, 0, id);
    // In the band over the plan (above y = 0), in a box, 17 units.
    const box = tagOf(id).querySelector('rect');
    assert.ok(num(box, 'y') < 0 && num(box, 'y') + num(box, 'height') <= 0, id);
    assert.ok(num(tagOf(id).querySelector('text'), 'font-size') >= 17, id);
    // It fades with the other words while card 5 turns.
    assert.ok(tagOf(id).parentNode.classList.contains('door-fade'), id);
  }
  // Card 5 turned to the other side (the room): the outside is at the top,
  // the same way up as cards 2 and 3, without the mark.
  page.click('door-m5-toggle');
  page.settle();
  assert.equal(tagOf('door-view-plan').getAttribute('data-turned'), 'false');
  assert.equal(words('door-view-plan'), '2・3の図と同じ向き');
  assert.equal(mark('door-view-plan'), null);
  // Inward: the other way round.
  page.click('door-m2-in');
  page.settle();
  assert.equal(words('door-hinge-plan'), '2・3の図と同じ向き');
  assert.equal(mark('door-hinge-plan'), null);
  page.click('door-m5-toggle');
  page.settle();
  assert.equal(words('door-view-plan'), '2・3の図を180度回した向き');
  assert.ok(mark('door-view-plan'));
  // The figures keep their height whichever way they stand.
  for (const id of ['door-hinge-plan', 'door-view-plan']) assert.equal(page.$(id).getAttribute('viewBox'), '0 -54 360 354', id);
  // The plans of cards 2 and 3, the four combinations and 座学03 have no tag.
  for (const id of ['door-swing-plan', 'door-plan', 'door-four-out-right']) assert.equal(page.$(id).querySelector('[data-part="orient"]'), null, id);
  const en = boot({ lang: 'en' });
  assert.equal(en.$('door-hinge-plan').querySelector('[data-part="orient-text"]').textContent, 'Cards 2 and 3 turned 180 degrees');
  en.click('door-m2-in');
  en.settle();
  assert.equal(en.$('door-hinge-plan').querySelector('[data-part="orient-text"]').textContent, 'Same way up as cards 2 and 3');
  assert.deepEqual(copy(page.errors.concat(en.errors)), []);
});

test('card 4: the line over the plan follows the swing chosen in card 2 (inward: the outside at the top, as in cards 2 and 3)', () => {
  const inward = '図は、扉を手前に引いて開ける人を下に置いて描いています。内開きではその人が室内に立つので、2と3の図と同じ向き（上が室外）です。';
  const page = boot({ lang: 'ja' });
  const line = () => page.need('door-m4-lead-view').textContent;
  assert.equal(line(), SPEC.m4lead);
  page.click('door-m2-in');
  page.settle();
  assert.equal(line(), inward);
  assert.doesNotMatch(line(), /180度/);
  page.click('door-m2-out');
  page.settle();
  assert.equal(line(), SPEC.m4lead);
  // The scene of an inward door opens with the inward line; the language
  // can change and the line stays with the swing.
  const scene = boot({ lang: 'ja', hash: '#handing-in-right' });
  assert.equal(scene.need('door-m4-lead-view').textContent, inward);
  scene.click('language');
  scene.settle();
  assert.equal(scene.need('door-m4-lead-view').textContent, 'The drawing puts the person who pulls the door open at the bottom. For a door that opens inward, that person stands in the room, so this is the same way up as the drawing of cards 2 and 3 (the outside at the top).');
  assert.deepEqual(copy(page.errors.concat(scene.errors)), []);
});
