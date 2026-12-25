'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { load, copy } = require('./harness.cjs');

// A window with the shared parts, and a ctx like the one the app gives.
function setup(lang = 'ja', options = {}) {
  const win = load(['core.js', 'draw.js', 'ui.js'], options);
  const UI = win.LatchUI;
  const ctx = { lang, en: lang === 'en', t: v => UI.tr({ lang }, v), $: id => win.document.getElementById(id), reduced: () => Boolean(options.reduce) };
  const mount = markup => { const box = win.document.createElement('div'); box.innerHTML = markup; win.document.body.appendChild(box); return box; };
  return { win, UI, ctx, mount, doc: win.document };
}
const order = (markup, needles) => needles.map(n => markup.indexOf(n));
const increasing = list => list.every((v, i) => v >= 0 && (i === 0 || v > list[i - 1]));

test('texts: escaped, | becomes <wbr>, nw() never breaks, {name} is filled', () => {
  const { UI } = setup();
  assert.equal(UI.html('扉の|開き方'), '扉の<wbr>開き方');
  assert.equal(UI.html('<b>&"\''), '&lt;b&gt;&amp;&quot;&#39;');
  assert.equal(UI.html('座学' + UI.nw('11〜15') + 'で'), '座学<span class="nowrap">11〜15</span>で');
  assert.equal(UI.html(UI.nw('右|勝手')), '<span class="nowrap">右勝手</span>');
  assert.equal(UI.plain('扉の|開き' + UI.nw('方')), '扉の開き方');
  assert.equal(UI.fill('扉は{S}へ{θ}度開いています。', { S: '室外側', θ: 30 }), '扉は室外側へ30度開いています。');
  assert.equal(UI.fill('{x} stays', {}), '{x} stays');
  assert.equal(UI.tr({ lang: 'en' }, ['日本語', 'English']), 'English');
  assert.equal(UI.tr({ lang: 'ja' }, 'plain'), 'plain');
  assert.equal(UI.tr({ lang: 'ja' }, null), '');
});

test('a card: heading, lead, figure, control, result, notes, comparison, small notes', () => {
  const { UI, ctx } = setup();
  const spec = {
    id: 'card-test-one', num: 3, title: ['扉を|閉める', 'Close the door'], lead: [['一文目。', 'One.'], ['二文目。', 'Two.']],
    figure: UI.stage({ id: 'test-fig', figure: 'fig-test' }), control: UI.primary({ id: 'test-go', label: ['扉を閉める', 'Close the door'] }, ctx),
    result: UI.result({ id: 'test-result', variants: [{ text: ['A。', 'A.'] }] }, ctx), notes: ['固定の1行。', 'A fixed line.'],
    compare: UI.compare({ id: 'test-cmp', variants: [{ explain: ['理由。', 'Why.'], pro: ['よい。', 'Good.'], con: ['困る。', 'Bad.'] }] }, ctx),
    foot: ['小さな注。', 'Small.']
  };
  const html = UI.card(spec, ctx);
  assert.match(html, /^<article class="card" id="card-test-one" aria-labelledby="card-test-one-head">/);
  assert.match(html, /<h3 class="card-head" id="card-test-one-head" tabindex="-1"><span class="num" aria-hidden="true">3<\/span><span class="card-title">扉を<wbr>閉める<\/span><\/h3>/);
  assert.equal((html.match(/class="lead"/g) || []).length, 2);
  assert.ok(increasing(order(html, ['class="card-head"', 'class="lead"', 'class="stage"', 'id="test-go"', 'class="result"', 'class="note"', 'class="compare', 'class="small"'])));
  // The cards whose names you press: the result right under the figure.
  const first = UI.card(Object.assign({}, spec, { order: 'result-first' }), ctx);
  assert.ok(increasing(order(first, ['class="stage"', 'class="result"', 'class="note"', 'id="test-go"', 'class="compare'])));
  assert.throws(() => UI.card({ id: 'test-one', title: 'x' }, ctx), /card-/);
  assert.match(UI.card({ id: 'card-x', title: ['x', 'x'] }, { lang: 'en' }), /class="card-title">x</);
});

test('groups, guides, figures, grids and pairs', () => {
  const { UI, ctx } = setup('en');
  const g = UI.group({ id: 'door-g1', num: 1, title: ['部品の名前', 'Part names'], body: '<p>x</p>' }, ctx);
  assert.match(g, /^<section class="group" id="door-g1" aria-labelledby="door-g1-head"><h2 class="group-head" id="door-g1-head"><span class="group-num" aria-hidden="true">1<\/span><span class="group-title">Part names<\/span><\/h2><div class="cards"><p>x<\/p><\/div><\/section>$/);
  assert.equal(UI.guide(['案内', 'Guide'], ctx), '<p class="tab-guide">Guide</p>');
  assert.equal(UI.stage({ id: 'door-plan', figure: 'fig-door-plan', cls: 'door-stage' }), '<div class="stage door-stage"><svg id="door-plan" class="figure" data-figure="fig-door-plan" role="img" focusable="false"></svg></div>');
  assert.throws(() => UI.stage({ id: 'door-plan', figure: 'door-plan' }), /fig-/);
  assert.throws(() => UI.stage({ id: 'Door Plan', figure: 'fig-x' }), /id/);
  assert.match(UI.stageGrid(['<a></a>', '<b></b>'], 'door-four'), /^<div class="stage-grid door-four"><a><\/a><b><\/b><\/div>$/);
  const pair = UI.pair([{ title: ['まっすぐ', 'Straight'], stage: '<i></i>' }, { title: ['鎌', 'Hook'], stage: '<u></u>' }], ctx);
  assert.equal((pair.match(/<figure class="pair-item"><figcaption class="pair-title">/g) || []).length, 2);
  assert.match(pair, /Straight<\/figcaption><i><\/i>/);
});

test('controls: buttons, radio buttons, names, a slider and the main button', () => {
  const { UI, ctx, mount } = setup();
  const radios = UI.radios({ id: 'test-swing', label: ['開き', 'Swing'], items: [{ id: 'test-out', label: ['外開き', 'Out'] }, { id: 'test-in', label: ['内開き', 'In'] }], now: 'test-in' }, ctx);
  assert.match(radios, /role="radiogroup" id="test-swing" aria-label="開き"/);
  assert.match(radios, /id="test-out" aria-checked="false" tabindex="-1"/);
  assert.match(radios, /id="test-in" aria-checked="true" tabindex="0"/);
  // With nothing chosen, the first is the stop for the Tab key.
  assert.match(UI.radios({ id: 'r', label: 'r', items: [{ id: 'r-a', label: 'a' }, { id: 'r-b', label: 'b' }] }, ctx), /id="r-a" aria-checked="false" tabindex="0"/);
  const names = UI.names({ id: 'test-names', label: ['部品', 'Parts'], items: [{ id: 'test-n1', label: ['錠箱', 'Lock case'], num: 1, swatch: 'case' }, { id: 'test-n2', label: ['フロント', 'Faceplate'], num: 2 }], now: 'test-n2' }, ctx);
  assert.match(names, /class="name-button" id="test-n1" aria-pressed="false"><span class="name-num">1<\/span><svg class="swatch"/);
  assert.match(names, /id="test-n2" aria-pressed="true"/);
  const buttons = UI.buttons({ id: 'test-keys', label: ['開け方', 'How to open'], pressed: true, items: [{ id: 'test-k1', label: ['合う鍵', 'Correct key'] }, { id: 'test-k2', label: ['合わない鍵', 'Wrong key'] }] }, ctx);
  assert.match(buttons, /role="group" id="test-keys" aria-label="開け方"/);
  assert.match(buttons, /id="test-k1" aria-describedby="test-keys-why" aria-pressed="false"/);
  assert.match(buttons, /<p class="why" id="test-keys-why"><\/p>$/);
  const slider = UI.slider({ id: 'test-angle', label: ['扉を開いた角度', 'Opening angle'], min: 0, max: 90, step: 1, value: 0, output: ['0度（閉まっている）', '0 degrees (shut)'], valuetext: ['閉まっている', 'shut'] }, ctx);
  assert.match(slider, /<label for="test-angle" id="test-angle-label">扉を開いた角度<\/label><output id="test-angle-out" for="test-angle">0度（閉まっている）<\/output><input type="range" id="test-angle" min="0" max="90" step="1" value="0" aria-valuetext="閉まっている">/);
  const primary = UI.primary({ id: 'test-close', label: ['扉を閉める', 'Close the door'] }, ctx);
  assert.equal(primary, '<div class="controls"><button type="button" id="test-close" class="primary" aria-describedby="test-close-why">扉を閉める</button></div><p class="why" id="test-close-why"></p>');
  const box = mount(radios + names + buttons + slider + primary);
  assert.equal(box.querySelectorAll('button').length, 7);
});

// A button whose words change with its card (…を回す and …を逆に回す, 扉を
// 開ける and 扉を閉める): every set of words in one place, the ones not used
// now hidden from sight and from the reader, so the button keeps the height
// of the longest set. One way for the main button and for a set of buttons.
test('sets of words: a button holds every set in one place, shows one, and setWords shows another; the style keeps the room of the longest', () => {
  const { UI, ctx, mount, win } = setup();
  const words = { open: ['レバーハンドルを|操作して|扉を開ける', 'Operate the lever handle and open the door'], shut: ['扉を閉める', 'Close the door'] };
  const primary = UI.primary({ id: 'test-handle', words, shown: 'open' }, ctx);
  assert.equal(primary, '<div class="controls"><button type="button" id="test-handle" class="primary" aria-describedby="test-handle-why" data-words="open"><span class="word-sets">' +
    '<span data-set="open">レバーハンドルを<wbr>操作して<wbr>扉を開ける</span><span data-set="shut" aria-hidden="true">扉を閉める</span></span></button></div><p class="why" id="test-handle-why"></p>');
  const items = [
    { id: 'test-turn', words: { out: ['サムターンを回す', 'Turn the thumbturn'], back: ['サムターンを逆に回す', 'Turn the thumbturn back'] }, shown: 'back' },
    { id: 'test-plain', label: ['ふつうのボタン', 'A plain button'] }];
  const set = UI.buttons({ id: 'test-ways', label: ['回す部品', 'What you turn'], items }, { lang: 'en' });
  assert.ok(set.includes('<button type="button" id="test-turn" aria-describedby="test-ways-why" data-words="back"><span class="word-sets"><span data-set="out" aria-hidden="true">Turn the thumbturn</span><span data-set="back">Turn the thumbturn back</span></span></button>'));
  assert.ok(set.includes('<button type="button" id="test-plain" aria-describedby="test-ways-why">A plain button</button>'));
  // Never the mark of the one pressed with words that change: they turn to
  // the next step, and the mark would sit on what has not been done.
  assert.equal(set.includes('aria-pressed'), false);
  assert.throws(() => UI.buttons({ id: 'test-marked', label: ['回す部品', 'What you turn'], pressed: true, now: null, items }, ctx), { name: 'RangeError' });
  assert.throws(() => UI.primary({ id: 'test-none', words, shown: 'gone' }, ctx), { name: 'RangeError' });
  mount(primary);
  const node = win.document.getElementById('test-handle');
  const look = () => [node.getAttribute('data-words')].concat(node.querySelectorAll('.word-sets>span').map(s => s.getAttribute('data-set') + ':' + s.getAttribute('aria-hidden')));
  UI.setWords(ctx, 'test-handle', 'shut');
  assert.deepEqual(look(), ['shut', 'open:true', 'shut:null']);
  UI.setWords(ctx, 'test-handle', 'open');
  assert.deepEqual(look(), ['open', 'open:null', 'shut:true']);
  assert.throws(() => UI.setWords(ctx, 'test-handle', 'gone'), { name: 'RangeError' });
  assert.deepEqual(look(), ['open', 'open:null', 'shut:true']);
  // The style: one cell of a grid for every set, the hidden ones keep their room.
  const css = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'css', 'base.css'), 'utf8');
  for (const rule of ['.word-sets{display:grid;min-width:0}', '.word-sets>span{grid-area:1 / 1;align-self:center}', '.word-sets>[aria-hidden=true]{visibility:hidden}']) assert.equal(css.includes(rule), true, rule);
});

test('names: the words in brackets (a reading, a note) never break inside; the line may break only before them', () => {
  const { UI, ctx } = setup();
  const names = UI.names({ id: 'test-names', label: ['部品', 'Parts'], items: [
    { id: 'test-n1', label: ['蝶番|（ちょうつがい）', 'Hinge'], num: 3 },
    { id: 'test-n2', label: ['連動部|（中は|省略）', 'Linkage (inside not shown)'] },
    { id: 'test-n3', label: ['錠箱' + UI.nw('（じょうばこ）'), 'Lock case'] },
    { id: 'test-n4', label: ['フロント', 'Faceplate'] }] }, ctx);
  assert.equal(names.includes('<span class="name-text">蝶番<wbr><span class="nowrap">（ちょうつがい）</span></span>'), true);
  // A | inside the brackets is no place to break.
  assert.equal(names.includes('<span class="name-text">連動部<wbr><span class="nowrap">（中は省略）</span></span>'), true);
  // A name that marks its own range is left as it is (no range in a range).
  assert.equal(names.includes('<span class="name-text">錠箱<span class="nowrap">（じょうばこ）</span></span>'), true);
  assert.equal(names.includes('<span class="name-text">フロント</span>'), true);
  // English names keep their own breaks.
  assert.equal(UI.names({ id: 'test-en', label: 'x', items: [{ id: 'test-e1', label: ['連動部|（中は省略）', 'Linkage (inside not shown)'] }] }, { lang: 'en' })
    .includes('<span class="name-text">Linkage (inside not shown)</span>'), true);
});

test('the result keeps the height of its longest text: every text lies hidden in the sizer', () => {
  const { UI, ctx, mount } = setup();
  const html = UI.result({ id: 'test-res', variants: [{ text: ['扉は閉まっています。', 'Shut.'], tag: ['閉まっている', 'Shut'] }, { text: ['扉は室外側へ90度開いています。', 'Open 90.'], tag: ['開いている', 'Open'] }], now: { text: ['扉は閉まっています。', 'Shut.'], tag: ['閉まっている', 'Shut'] } }, ctx);
  const box = mount(html);
  const sizer = box.querySelector('.result-sizer');
  assert.equal(sizer.getAttribute('aria-hidden'), 'true');
  assert.equal(sizer.querySelectorAll('.result-variant').length, 2);
  const live = box.querySelector('#test-res-live');
  assert.equal(live.getAttribute('role'), 'status');
  assert.equal(live.getAttribute('aria-atomic'), 'true');
  assert.equal(ctx.$('test-res-text').textContent, '扉は閉まっています。');
  UI.setResult(ctx, 'test-res', { text: ['扉は室外側へ90度開いています。', 'Open 90.'], tag: null });
  assert.equal(ctx.$('test-res-text').textContent, '扉は室外側へ90度開いています。');
  assert.equal(ctx.$('test-res-tag').hidden, true);
  UI.setResult(ctx, 'test-res', { text: '座学' + UI.nw('11〜15') + 'を見ます。', tag: ['開いている', 'Open'] });
  assert.equal(ctx.$('test-res-text').textContent, '座学11〜15を見ます。');
  assert.equal(ctx.$('test-res-text').querySelector('.nowrap').textContent, '11〜15');
  assert.equal(ctx.$('test-res-tag').hidden, false);
  UI.live(ctx, 'test-res', false);
  assert.equal(live.getAttribute('aria-live'), 'off');
  UI.live(ctx, 'test-res', true);
  assert.equal(live.getAttribute('aria-live'), 'polite');
});

test('結果の説明・よい点・困る点 keep the height of the longest set; missing rows are hidden', () => {
  const { UI, ctx, mount } = setup();
  const sets = [{ explain: ['説明A。', 'A.'], pro: ['よいA。', 'A+'], con: ['困るA。', 'A-'] }, { explain: ['説明だけ。', 'Only.'] }];
  const box = mount(UI.compare({ id: 'test-cmp', variants: sets, now: null }, ctx));
  assert.equal(box.querySelectorAll('.compare-sizer .compare-variant').length, 2);
  assert.equal(box.querySelectorAll('.compare-sizer .compare-variant')[1].querySelectorAll('.pro,.con').length, 0);
  for (const name of ['explain', 'pro', 'con']) assert.equal(ctx.$('test-cmp-' + name + '-row').hidden, true);
  assert.deepEqual([...box.querySelectorAll('.compare-live b')].map(b => b.textContent), ['結果の説明', 'よい点', '困る点']);
  UI.setCompare(ctx, 'test-cmp', sets[0]);
  assert.deepEqual(['explain', 'pro', 'con'].map(n => [ctx.$('test-cmp-' + n).textContent, ctx.$('test-cmp-' + n + '-row').hidden]), [['説明A。', false], ['よいA。', false], ['困るA。', false]]);
  UI.setCompare(ctx, 'test-cmp', sets[1]);
  assert.equal(ctx.$('test-cmp-pro-row').hidden, true);
  const en = setup('en');
  assert.match(en.UI.compare({ id: 'c', variants: sets }, en.ctx), /<b>Why<\/b>.*<b>Upside<\/b>.*<b>Downside<\/b>/);
});

test('before anything is pressed: the result asks for the button; the comparison is one short line, with no room kept', () => {
  const { UI, ctx, mount, win } = setup();
  const open = ['扉が開いた状態', 'Door open'];
  mount(UI.result({ id: 'test-wait', variants: [UI.idle(open), { text: ['A。', 'A.'] }], now: UI.idle(open) }, ctx));
  assert.equal(ctx.$('test-wait-text').textContent, 'ボタンを押すと、ここに結果が出ます。');
  assert.ok(ctx.$('test-wait-text').classList.contains('is-idle'));
  assert.equal(ctx.$('test-wait-tag').textContent, '扉が開いた状態');
  UI.setResult(ctx, 'test-wait', { text: ['A。', 'A.'] });
  assert.equal(ctx.$('test-wait-text').classList.contains('is-idle'), false);
  UI.setResult(ctx, 'test-wait', UI.idle());
  assert.ok(ctx.$('test-wait-text').classList.contains('is-idle'));
  assert.equal(ctx.$('test-wait-tag').hidden, true);
  const sets = [{ explain: ['説明。', 'Why.'], pro: ['よい。', 'Good.'], con: ['困る。', 'Bad.'] }];
  mount(UI.compare({ id: 'test-wait-cmp', variants: sets, now: null }, ctx));
  assert.ok(ctx.$('test-wait-cmp').classList.contains('is-idle'));
  assert.equal(ctx.$('test-wait-cmp-idle').textContent, '結果の説明・よい点・困る点は、操作したあとに出ます。');
  assert.equal(ctx.$('test-wait-cmp-idle').hidden, false);
  // While something moves: the room is kept, with quiet words in its middle
  // (not an empty box); the rows stay hidden.
  assert.equal(ctx.$('test-wait-cmp-moving').hidden, true);
  UI.setCompare(ctx, 'test-wait-cmp', null);
  assert.equal(ctx.$('test-wait-cmp').classList.contains('is-idle'), false);
  assert.equal(ctx.$('test-wait-cmp').classList.contains('is-moving'), true);
  assert.equal(ctx.$('test-wait-cmp-idle').hidden, true);
  assert.equal(ctx.$('test-wait-cmp-moving').hidden, false);
  assert.equal(ctx.$('test-wait-cmp-moving').textContent, '動きが止まると、ここに結果の説明・よい点・困る点が出ます。');
  for (const name of ['explain', 'pro', 'con']) assert.equal(ctx.$('test-wait-cmp-' + name + '-row').hidden, true, name);
  UI.setCompare(ctx, 'test-wait-cmp', sets[0]);
  assert.equal(ctx.$('test-wait-cmp-explain').textContent, '説明。');
  assert.equal(ctx.$('test-wait-cmp').classList.contains('is-moving'), false);
  assert.equal(ctx.$('test-wait-cmp-moving').hidden, true);
  UI.setCompare(ctx, 'test-wait-cmp', 'idle');
  assert.ok(ctx.$('test-wait-cmp').classList.contains('is-idle'));
  assert.equal(ctx.$('test-wait-cmp-explain-row').hidden, true);
  // A comparison with only 結果の説明 says so.
  mount(UI.compare({ id: 'test-wait-only', variants: [{ explain: ['説明。', 'Why.'] }] }, ctx));
  assert.equal(ctx.$('test-wait-only-idle').textContent, '結果の説明は、操作したあとに出ます。');
  assert.equal(ctx.$('test-wait-only-moving').textContent, '動きが止まると、ここに結果の説明が出ます。');
  const en = setup('en');
  assert.match(en.UI.compare({ id: 'c', variants: sets }, en.ctx), /<p class="compare-moving" id="c-moving" hidden>When it stops, the reason, the upside and the downside appear here\.<\/p>/);
  assert.match(en.UI.compare({ id: 'c', variants: [{ explain: ['説明。', 'Why.'] }] }, en.ctx), /<p class="compare-moving" id="c-moving" hidden>When it stops, the reason appears here\.<\/p>/);
  assert.match(en.UI.result({ id: 'r', variants: [en.UI.idle()], now: en.UI.idle() }, en.ctx), /class="result-text is-idle" id="r-text">Press a button to see the result here\.</);
  const css = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'css', 'base.css'), 'utf8');
  assert.match(css, /\.compare\.is-idle>\.compare-sizer\{display:none\}/);
  assert.match(css, /\.result-text\.is-idle\{color:var\(--muted\)\}/);
  // The words while it moves: as quiet as those before, at the top of the
  // kept room, where the reason will come (the sizer keeps its height:
  // only the live rows hide).
  assert.match(css, /\.compare-idle,\.compare-moving\{font-size:\.875rem;line-height:1\.55;color:var\(--muted\)\}/);
  assert.match(css, /\.compare\.is-moving>\.compare-live\{align-content:start\}/);
  assert.match(css, /\.compare\.is-moving>\.compare-live>\.pros-cons\{display:none\}/);
  assert.doesNotMatch(css, /\.compare\.is-moving \.pros-cons/);
  assert.ok(win);
});

test('folds, legends, lists, tables and links to other sites', () => {
  const { UI, ctx } = setup();
  assert.equal(UI.fold({ id: 'door-legend', summary: UI.WORDS.legend, body: '<p>x</p>' }, ctx), '<details class="fold-box" id="door-legend"><summary id="door-legend-summary">図の見方（線と模様）</summary><div class="fold"><p>x</p></div></details>');
  assert.match(UI.fold({ id: 'f', summary: 's', open: true }, ctx), /<details class="fold-box" id="f" open>/);
  assert.match(UI.folds(['<a></a>']), /^<div class="folds"><a><\/a><\/div>$/);
  const legend = UI.legend([{ swatch: 'hatch', text: ['斜線：戸枠', 'Hatching: door frame'] }, { swatch: 'case', text: ['破線の四角：錠箱', 'Dashed box: lock case'] }], ctx);
  assert.equal((legend.match(/<li><svg class="swatch"/g) || []).length, 2);
  assert.match(legend, /stroke-dasharray="8 5"/);
  for (const kind of UI.SWATCHES) assert.match(UI.swatch(kind), /^<svg class="swatch" viewBox="0 0 28 18" width="28" height="18" aria-hidden="true" focusable="false">/);
  assert.doesNotMatch(UI.SWATCHES.map(UI.swatch).join(''), /marker|style=/);
  assert.match(UI.swatch('before'), /stroke-dasharray="2 3"/);
  assert.match(UI.swatch('axis'), /stroke-dasharray="12 3 2 3"/);
  assert.throws(() => UI.swatch('rainbow'), /swatch/);
  assert.equal(UI.list([['一つ目', 'One'], ['二つ目', 'Two']], ctx), '<ul class="plain-list"><li>一つ目</li><li>二つ目</li></ul>');
  const table = UI.table({ caption: ['表', 'Table'], head: ['', 'ラッチボルト'], rows: [['先の形', '斜面']] }, ctx);
  assert.match(table, /<caption>表<\/caption><thead><tr><th scope="col"><\/th><th scope="col">ラッチボルト<\/th><\/tr><\/thead><tbody><tr><th scope="row">先の形<\/th><td>斜面<\/td><\/tr><\/tbody>/);
  const link = UI.external('https://example.org/a?b=1&c=2', ['資料', 'Source'], ctx);
  assert.match(link, /^<a class="external" href="https:\/\/example.org\/a\?b=1&amp;c=2" target="_blank" rel="noopener noreferrer">資料<svg/);
  assert.match(link, /<span class="sr-only">（新しいタブで開く）<\/span><\/a>$/);
  assert.match(UI.external('https://example.org/', 'Source', { lang: 'en' }), /<span class="sr-only"> \(opens in a new tab\)<\/span>/);
  assert.throws(() => UI.external('http://example.org/', 'x', ctx), /https/);
});

test('radio buttons, names and the main button behave as the series does', () => {
  const { UI, ctx, mount, win } = setup();
  mount(UI.radios({ id: 'g', label: 'g', items: ['a', 'b', 'c'].map(x => ({ id: 'g-' + x, label: x })), now: 'g-a' }, ctx) +
    UI.names({ id: 'n', label: 'n', items: ['a', 'b'].map(x => ({ id: 'n-' + x, label: x })) }, ctx) +
    UI.primary({ id: 'go', label: ['扉を閉める', 'Close'] }, ctx));
  const ids = ['g-a', 'g-b', 'g-c'];
  const chosen = [];
  UI.bindRadios(ctx, ids, id => { chosen.push(id); UI.setChecked(ctx, ids, id); });
  const key = (id, k) => win.document._fire(ctx.$(id), 'keydown', { key: k });
  key('g-a', 'ArrowRight'); key('g-b', 'ArrowDown'); key('g-c', 'ArrowRight'); key('g-a', 'End'); key('g-c', 'Home'); key('g-a', 'ArrowLeft');
  assert.deepEqual(copy(chosen), ['g-b', 'g-c', 'g-a', 'g-c', 'g-a', 'g-c']);
  assert.equal(win.document.activeElement.id, 'g-c');
  assert.deepEqual(ids.map(id => [ctx.$(id).getAttribute('aria-checked'), ctx.$(id).tabIndex]), [['false', -1], ['false', -1], ['true', 0]]);
  ctx.$('g-b').click();
  assert.equal(chosen.at(-1), 'g-b');
  const picks = [];
  UI.bindNames(ctx, ['n-a', 'n-b'], id => { picks.push(id); UI.setPressed(ctx, ['n-a', 'n-b'], id); });
  ctx.$('n-a').click(); ctx.$('n-a').click(); ctx.$('n-b').click();
  assert.deepEqual(copy(picks), ['n-a', null, 'n-b']);
  assert.equal(ctx.$('n-b').getAttribute('aria-pressed'), 'true');
  let pressed = 0;
  UI.onPress(ctx, 'go', () => { pressed += 1; });
  UI.setPrimary(ctx, 'go', 'busy');
  ctx.$('go').click();
  assert.equal(pressed, 0);
  assert.equal(ctx.$('go').getAttribute('aria-disabled'), 'true');
  assert.equal(ctx.$('go-why').textContent, '動いている間は押せません。');
  UI.setPrimary(ctx, 'go', 'done');
  assert.equal(ctx.$('go').textContent, '最初に戻す');
  assert.equal(ctx.$('go').getAttribute('aria-disabled'), null);
  assert.equal(ctx.$('go-why').textContent, '');
  ctx.$('go').click();
  assert.equal(pressed, 1);
  UI.setPrimary(ctx, 'go', 'ready', ['扉を|閉める', 'Close']);
  assert.equal(ctx.$('go').textContent, '扉を閉める');
  // The line of the reason keeps a short room, pulled toward the button and
  // the result (about half the room of a line and two gaps of the card).
  const css = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'css', 'base.css'), 'utf8');
  assert.match(css, /\.why\{min-height:1\.3em;margin-block:-\.55rem -\.45rem;font-size:\.8125rem;line-height:1\.3;/);
  // A busy radio button is not chosen by a click.
  UI.setBusy(ctx, ['g-a'], true);
  ctx.$('g-a').click();
  assert.equal(chosen.at(-1), 'g-b');
});

test('a fold reports opening and closing', () => {
  const { UI, ctx, mount, win } = setup();
  mount(UI.fold({ id: 'door-four', summary: ['4通り', 'Four'], body: '' }, ctx));
  const seen = [];
  UI.trackFold(ctx, 'door-four', open => seen.push(open));
  ctx.$('door-four-summary').click();
  ctx.$('door-four-summary').click();
  assert.deepEqual(seen, [true, false]);
  assert.equal(win.document.getElementById('door-four').open, false);
});

test('movements: eased steps over time, jump to the end with reduced motion, stop', () => {
  const { UI, ctx, win } = setup();
  const seen = [];
  let done = 0;
  const run = UI.play(ctx, [{ ms: 400, step: p => seen.push(['close', p]) }, { wait: 400 }, { ms: 800, step: p => seen.push(['open', p]) }], () => { done += 1; });
  assert.equal(run.running, true);
  win._time.tick(200);
  assert.ok(seen.some(([n, p]) => n === 'close' && p > 0 && p < 1));
  win._time.tick(500);
  assert.ok(seen.some(([n, p]) => n === 'close' && p === 1));
  assert.equal(seen.some(([n]) => n === 'open'), false);
  win._time.tick(1200);
  assert.equal(seen.at(-1)[1], 1);
  assert.equal(done, 1);
  assert.equal(run.running, false);
  // stop(): to the end at once (done runs); stop(false): left where it is.
  const ends = [];
  const a = UI.play(ctx, [{ ms: 1000, step: p => ends.push(p) }], () => ends.push('done'));
  win._time.tick(100);
  a.stop();
  assert.deepEqual(copy(ends.slice(-2)), [1, 'done']);
  const left = [];
  const b = UI.play(ctx, [{ ms: 1000, step: p => left.push(p) }], () => left.push('done'));
  win._time.tick(300);
  b.stop(false);
  win._time.tick(2000);
  assert.ok(left.at(-1) < 1 && !left.includes('done'));
  // Reduced motion: every step at 1 at once.
  const r = setup('ja', { reduce: true });
  const quick = [];
  const c = r.UI.play(r.ctx, [{ ms: 400, step: p => quick.push('a' + p) }, { wait: 300 }, { ms: 800, step: p => quick.push('b' + p) }], () => quick.push('done'));
  assert.deepEqual(copy(quick), ['a1', 'b1', 'done']);
  assert.equal(c.running, false);
  assert.equal(r.win._time.pending.frames, 0);
  // linear keeps the steps even.
  const lin = [];
  UI.play(ctx, [{ ms: 160, linear: true, step: p => lin.push(p) }]);
  win._time.tick(80);
  assert.ok(Math.abs(lin.at(-1) - 0.4) < 0.11);
});

test('later() runs once after the delay unless cancelled', () => {
  const { UI, win } = setup();
  let n = 0;
  UI.later(() => { n += 1; }, 300);
  const c = UI.later(() => { n += 10; }, 300);
  c.cancel();
  win._time.tick(200);
  assert.equal(n, 0);
  win._time.tick(200);
  assert.equal(n, 1);
});
