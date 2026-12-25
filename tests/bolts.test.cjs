'use strict';
// The tabs 「ラッチボルト」 and 「デッドボルト」: group 2 (cards 3-6), the
// folds, the state diagram (F7) and the scenes. Group 1 (the 3D view)
// belongs to solid.js and is only checked for being in place here.
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot, load, svgIn, copy, read } = require('./harness.cjs');
const C = require('../core.js');

// A stand-in for LatchSection that records what the tabs ask it to draw.
function recorder() {
  const calls = [];
  const inject = win => {
    win.LatchSection = Object.freeze({
      MODEL: win.LatchCore.MODEL,
      draw(svg, opts) { calls.push({ fn: 'draw', id: svg.id, opts: JSON.parse(JSON.stringify(opts)) }); },
      drawStrip(svg, opts) { calls.push({ fn: 'drawStrip', id: svg.id, opts: JSON.parse(JSON.stringify(opts)) }); }
    });
  };
  const last = id => { for (let i = calls.length - 1; i >= 0; i -= 1) if (calls[i].id === id) return calls[i].opts; return null; };
  const since = (mark, id) => calls.slice(mark).filter(c => c.id === id).map(c => c.opts);
  return { calls, inject, last, since };
}
function open(options) {
  const rec = recorder();
  const page = boot(Object.assign({ lang: 'ja', reduce: true, inject: rec.inject }, options));
  return { page, rec };
}
// Plain words: no marks of line breaks or ranges, and a link to a lesson
// card (UI.lesson) as its words.
const plain = s => String(s).replace(/\ue002\d{2}\ue003([^\ue004]*)\ue004/g, '$1').replace(/[|\ue000\ue001]/g, '');
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;

// The sentences of the results, as the specification writes them.
const SPEC = {
  latch: {
    guide: '扉を閉めるだけで掛かるラッチボルトの形を立体の図で見たあと、扉を閉めたときとレバーハンドルを操作したときに、ラッチボルトがどう動くかを試します。',
    titles: ['扉を閉めると掛かる', 'レバーハンドルで開ける', '斜面の向きと開く向き', 'ラッチボルトを逆向きに付けた扉'],
    leads: ['ラッチボルトはバネで押し出されたままの棒で、扉を閉めると斜面が受座（うけざ）の舌に当たります。ラッチボルトだけが受座に入って扉が閉じている状態を、仮締まり（かりじまり）と呼びます。空締まり（からじまり）とも呼びます。',
      'レバーハンドルを操作すると、錠箱の中の仕組みがラッチボルトを引き込みます。鍵は要りません。',
      '斜面は、扉が閉まるときに進む側に向けて付けます。上に内開き、下に外開きの扉を並べました。',
      '上は正しい向き、下はラッチボルトを逆向きに付けた外開きの扉です。逆向きの扉は閉まるでしょうか。'],
    buttons: ['扉を閉める', 'レバーハンドルを操作して扉を開ける', '2枚の扉を閉める', '2枚の扉を閉める'],
    during: '斜面が受座の舌に当たり、ラッチボルトが扉の中へ押し込まれています。',
    closed: '穴の位置でラッチボルトがバネの力で飛び出し、受座の穴に入りました。',
    opened: 'ラッチボルトが扉の中に引き込まれて扉が開き、レバーハンドルを離すと、ラッチボルトはバネでまた出ました。',
    swing: 'どちらの扉も斜面から受座の舌に当たり、斜面は内開きでは室外側、外開きでは室内側を向いています。',
    swingNote: '斜面の向きを見れば、その扉が内開きか外開きかがわかります。',
    closeNote: '仮締まりの扉はレバーハンドルで開くので、鍵が掛かっていない状態（アンロック状態）です。',
    // One spindle: the pale lever handle outside moves with the one operated.
    handleNote: 'この図の錠では、レバーハンドルの軸が1本なので、室外側のレバーハンドル（薄く描いています）もいっしょに動きます。室外側のレバーハンドルも、同じようにラッチボルトを引き込みます。',
    reversed: '逆向きの扉は、平らな面が受座に突き当たって閉まりません。'
  },
  deadbolt: {
    guide: '鍵やサムターンで出し入れするデッドボルトの形を立体の図で見たあと、サムターン・合う鍵・レバーハンドルで何が動くかを試します。',
    titles: ['サムターンか鍵で本締まりにする', '本締まりの扉でレバーハンドルを操作する', '鍵とサムターンで外す', 'デッドボルトを出したまま閉める'],
    leads: ['この図の錠のデッドボルトは、室内側のサムターンか室外側の鍵を回したときだけ出入りし、バネでひとりでに出ることはありません（扉を閉めると自動で出る錠は座学18）。デッドボルトが受座（うけざ）に入った状態を本締まり（ほんじまり）と呼びます。',
      'この図の錠では、デッドボルトはレバーハンドルとつながっていません。本締まりの扉で、レバーハンドルを操作します。',
      '本締まりを外すとき、室外側からは鍵、室内側からはサムターンを使います。開け方を選びます。',
      '扉が開いたままサムターンを回すと、デッドボルトは出たままになります。出たままのデッドボルトは、閉めるとどこに当たるでしょうか。'],
    thumbturn: 'デッドボルトが出て受座の穴に入り、本締まりになりました。',
    // Card 3 with the key from the outside (the words of card 5, the other way).
    keyed: 'シリンダーの中の筒（内筒）が回り、錠箱の中の仕組みを通ってデッドボルトが押し出されて受座の穴に入り、室内側のサムターンもいっしょに回りました（施錠）。',
    // The latch bolt goes in and, let go, comes out again: the sentence
    // reads with the moving figure and with its end.
    handle: 'ラッチボルトは引き込まれても（レバーハンドルを離すとまた出ます）、デッドボルトが受座に入ったままなので、扉は開きません。',
    correct: 'シリンダーの中の筒（内筒）が回り、錠箱の中の仕組みを通ってデッドボルトが引き込まれ、室内側のサムターンもいっしょに回りました（開錠）。',
    wrong: '鍵は鍵穴に入っても、中の筒（内筒）が回らないので、デッドボルトは動きません。',
    inside: '室内側からは、鍵がなくてもサムターンでデッドボルトを引き込めます（開錠）。',
    // About how the lock is made (the downside names a way around it).
    explain: 'この錠は、室外側からは合う鍵でしか動かせず、室内側からはサムターンでいつでも動かせるように作られています。',
    pro: '鍵を持たない人が入れないようにしながら、中にいる人は鍵がなくても外へ出られます。',
    con: '室外側からサムターンを回される手口（サムターン回し）があります（対策は座学16）。',
    thrown: 'デッドボルトの四角い先は押されても引っ込まないので、戸枠に当たって扉が閉まりきりません。',
    keys: ['室外側から合う鍵を回す', '室外側から合わない鍵を回す', '室内側からサムターンを回す'],
    // The same sentence as 座学06 and the help on how makers' manuals write it
    // (without 多い: no source says how often).
    notes: ['メーカーの説明書などには、合う鍵で外すことも「解錠」と書いたものがあります。法律の名前には、合う鍵によらずに外す側に「開錠」を使う例もあります。次の書き分けは、このツールの中だけの約束です。開錠と解錠は、どちらも「かいじょう」と読みます。開錠は室外側からの合う鍵か室内側からのサムターンで外すこと、解錠はそれ以外の方法で外すことです。',
      '点線の解錠は名前だけを示し、このツールでは、そのやり方は扱いません。',
      'このツールの玄関錠では、ロック状態にあたるのは本締まりだけです。仮締まりはハンドルで開くので、アンロック状態に含まれます。',
      'デッドボルトを出したまま閉める操作は、この図に入れていません。']
  },
  tags: { open: '扉が開いた状態', latched: '仮締まり（アンロック状態）', deadbolted: '本締まり（ロック状態）', still: '本締まり（ロック状態）のまま' },
  // The result of a card before its button is pressed.
  idle: 'ボタンを押すと、ここに結果が出ます。'
};
const LATCH_CARDS = ['close', 'handle', 'swing', 'reversed'];
const DEAD_CARDS = ['thumbturn', 'handle', 'keys', 'thrown'];

test('the panels: the guide first, group 1 from solid.js, group 2 with cards 3-6, then the folds', () => {
  for (const lang of ['ja', 'en']) {
    const { page } = open({ lang });
    assert.deepEqual(copy(page.errors), []);
    for (const [tab, cards, folds] of [['latch', LATCH_CARDS, ['legend', 'simplified']], ['deadbolt', DEAD_CARDS, ['states', 'table', 'legend', 'simplified']]]) {
      const panel = page.need('panel-' + tab);
      assert.equal(panel.firstElementChild.className, 'tab-guide');
      assert.deepEqual(panel.children.map(n => n.id || n.className), ['tab-guide', tab + '-g1', tab + '-g2', 'folds', 'next-tab']);
      const g2 = page.need(tab + '-g2');
      assert.deepEqual(g2.querySelectorAll('article.card').map(n => n.id), cards.map(k => 'card-' + tab + '-' + k));
      assert.deepEqual(g2.querySelectorAll('.card-head .num').map(n => n.textContent), ['3', '4', '5', '6']);
      // The headings of the groups carry no number (only the cards do).
      assert.equal(page.need(tab + '-g2-head').textContent, lang === 'ja' ? '動かして試す' : 'Try it');
      assert.equal(panel.querySelectorAll('.group-num').length, 0);
      assert.deepEqual(panel.querySelectorAll('.folds > details').map(n => n.id), folds.map(f => tab + '-' + f));
      for (const f of folds) assert.equal(page.need(tab + '-' + f).open, false, f);
      if (lang === 'ja') {
        assert.equal(panel.firstElementChild.textContent, SPEC[tab].guide);
        assert.deepEqual(g2.querySelectorAll('.card-title').map(n => n.textContent), SPEC[tab].titles);
        assert.deepEqual(g2.querySelectorAll('article.card').map(n => n.querySelector('.lead').textContent), SPEC[tab].leads);
      }
    }
  }
});

test('one control per card, and the frame of the figures (strip on top where the card has one)', () => {
  const { page } = open({});
  for (const [tab, cards] of [['latch', LATCH_CARDS], ['deadbolt', DEAD_CARDS]]) {
    for (const key of cards) {
      const card = page.need('card-' + tab + '-' + key);
      const groups = card.querySelectorAll('.controls, .btn-row, .radio-row, .names, .slider');
      assert.equal(groups.length, 1, key);
      assert.equal(card.querySelectorAll('input').length, 0, key);
      const rig = card.querySelector('.' + tab + '-rig');
      assert.ok(rig, key);
      const strip = !(tab === 'latch' && (key === 'swing' || key === 'reversed'));
      assert.deepEqual(rig.querySelectorAll('svg.figure').map(s => s.getAttribute('data-figure')),
        (strip ? ['fig-' + tab + '-' + key + '-strip'] : []).concat(['fig-' + tab + '-' + key + '-section']), key);
      assert.equal(rig.classList.contains('latch-rig-one'), !strip, key);
    }
  }
  assert.equal(page.need('deadbolt-keys-choose').querySelectorAll('button').length, 3);
  assert.deepEqual(page.need('deadbolt-keys-choose').querySelectorAll('button').map(b => b.textContent), SPEC.deadbolt.keys);
  // (Card 4 holds both its words, the ones not used now hidden: the words shown.)
  const said = id => { const now = page.need(id).querySelector('.word-sets>span:not([aria-hidden])'); return now === null ? page.text(id) : now.textContent; };
  assert.deepEqual(['close', 'handle', 'swing', 'reversed'].map(k => said('latch-' + k + '-go')), SPEC.latch.buttons);
});

test('under each frame with the strip: one line says the section below is seen from above, the outside up (the strip is seen from the front)', () => {
  const words = {
    latch: ['図の下の段は、扉の端を真上から見た断面図です（上が室外側）。', 'The lower part of the drawing is a section of the door edge seen from above (the outside is up).'],
    deadbolt: ['図の下の2段は、扉の端を真上から見た断面図です（上が室外側）。', 'The two lower rows of the drawing are sections of the door edge seen from above (the outside is up).']
  };
  for (const [i, lang] of ['ja', 'en'].entries()) {
    const { page } = open({ lang });
    for (const [tab, cards] of [['latch', LATCH_CARDS], ['deadbolt', DEAD_CARDS]]) {
      for (const key of cards) {
        const card = page.need('card-' + tab + '-' + key), note = page.$(tab + '-' + key + '-view');
        const strip = Boolean(card.querySelector('.' + tab + '-strip'));
        assert.equal(Boolean(note), strip, key);
        if (!note) continue;
        // Card 3 adds that its section is the view 「真上から」 of card 1.
        const third = (tab === 'latch' ? 'close' : 'thumbturn') === key;
        const same = [['この断面図は、1の立体の図の「真上から」と同じ向きです。', ' It is the same view as “From above” in the 3D drawing of card 1.']];
        assert.equal(note.textContent, words[tab][i] + (third ? same[0][i] : ''), key);
        // Right under the frame, before the buttons.
        const kids = card.children;
        assert.equal(kids.indexOf(note), kids.indexOf(card.querySelector('.' + tab + '-rig')) + 1, key);
      }
    }
    assert.deepEqual(copy(page.errors), []);
  }
  // In Japanese, one sentence.
  for (const pair of Object.values(words)) assert.equal((pair[0].match(/。/g) || []).length, 1);
});

test('the texts of the results are the sentences of the specification, one sentence each, in both languages', () => {
  const win = load(['core.js', 'draw.js', 'ui.js', 'solid.js', 'section.js', 'door.js', 'latch.js', 'deadbolt.js']);
  const L = win.LatchLatchTab.TEXT, B = win.LatchDeadboltTab.TEXT;
  const pairs = [
    [L.close.during, SPEC.latch.during], [L.close.done, SPEC.latch.closed], [L.handle.done, SPEC.latch.opened],
    [L.swing.done, SPEC.latch.swing], [L.reversed.done, SPEC.latch.reversed],
    [B.thumbturn.turn.done, SPEC.deadbolt.thumbturn], [B.thumbturn.key.done, SPEC.deadbolt.keyed], [B.handle.done, SPEC.deadbolt.handle], [B.keys.correct.done, SPEC.deadbolt.correct],
    [B.keys.wrong.done, SPEC.deadbolt.wrong], [B.keys.thumbturn.done, SPEC.deadbolt.inside], [B.thrown.done, SPEC.deadbolt.thrown],
    [B.keys.explain, SPEC.deadbolt.explain], [B.keys.pro, SPEC.deadbolt.pro], [B.keys.con, SPEC.deadbolt.con]
  ];
  for (const [pair, spec] of pairs) {
    assert.equal(plain(pair[0]), spec);
    assert.equal((plain(pair[0]).match(/。/g) || []).length, 1, spec);
    // English: one sentence, ending with a period.
    assert.match(pair[1], /^[A-Z][^.]*\.$/, pair[1]);
  }
  assert.equal(plain(L.swing.note[0]), SPEC.latch.swingNote);
  assert.equal(plain(L.close.note[0]), SPEC.latch.closeNote);
  assert.equal(plain(L.handle.note[0]), SPEC.latch.handleNote);
  assert.deepEqual([L.tags.open[0], L.tags.latched[0], B.tags.deadbolted[0], B.tags.still[0]], [SPEC.tags.open, SPEC.tags.latched, SPEC.tags.deadbolted, SPEC.tags.still]);
  assert.deepEqual(copy(B.states.notes.map(p => p[0])), SPEC.deadbolt.notes);
  assert.deepEqual([L.close.button[0], plain(L.handle.button[0]), plain(B.thumbturn.turn.button[0]), plain(B.thumbturn.key.button[0]), B.handle.button[0], B.thrown.button[0]],
    ['扉を閉める', 'レバーハンドルを操作して扉を開ける', '室内側からサムターンを回す', '室外側から合う鍵を回す', 'レバーハンドルを操作する', '扉を閉める']);
  assert.equal(L.handle.release[0], 'レバーハンドルを離すと、バネで出る');
  assert.equal(B.keys.noTurn[0], '回らない');
  // 座学16 is a link to the lesson card (it never breaks inside).
  assert.match(B.keys.con[0], /\ue00216\ue003座学16\ue004/);
});

test('on a wide screen the frame of the figures grows with the height of the window (400px up to 520px), the line under it too', () => {
  const css = read('css/bolts.css');
  const block = /@media screen and \(min-width:600px\)\{([\s\S]*?)\n\}/.exec(css);
  assert.ok(block, 'a rule for wide screens');
  for (const unit of ['vh', 'svh']) {
    assert.ok(block[1].includes('.latch-rig,.deadbolt-rig,.latch-view-note,.deadbolt-view-note{max-width:clamp(400px,calc((100' + unit + ' - 260px) * 36 / 53),520px)}'), unit);
  }
  // On a phone the frame keeps its size (the rule above is for 600px and wider only).
  assert.match(css, /\.latch-rig,\.deadbolt-rig\{[^}]*max-width:400px/);
});

test('the result boxes hold every text and tag they can show, so their height never changes', () => {
  const { page } = open({});
  const sized = id => page.need(id).querySelector('.result-sizer').textContent;
  // The words shown while a card moves from before the press (with the tag of that start) are held too.
  const MOVING = '動いています。止まると、ここに結果が出ます。';
  assert.equal(sized('latch-close-result'), SPEC.idle + SPEC.tags.open + SPEC.latch.during + SPEC.tags.open + SPEC.latch.closed + SPEC.tags.latched + MOVING + SPEC.tags.open);
  // Card 4 closes the door again as card 3 does (its words on the way and at the end).
  assert.equal(sized('latch-handle-result'), SPEC.idle + SPEC.tags.latched + SPEC.latch.opened + SPEC.tags.open + SPEC.latch.during + SPEC.tags.open + SPEC.latch.closed + SPEC.tags.latched + MOVING + SPEC.tags.latched);
  assert.equal(sized('latch-swing-result'), SPEC.idle + SPEC.latch.swing + MOVING);
  assert.equal(sized('latch-reversed-result'), SPEC.idle + SPEC.latch.reversed + MOVING);
  assert.equal(sized('deadbolt-keys-result'), SPEC.idle + SPEC.tags.deadbolted + SPEC.deadbolt.correct + SPEC.tags.latched + SPEC.deadbolt.wrong + SPEC.tags.still + SPEC.deadbolt.inside + SPEC.tags.latched + MOVING + SPEC.tags.deadbolted);
  assert.equal(sized('deadbolt-thrown-result'), SPEC.idle + SPEC.tags.open + SPEC.deadbolt.thrown + SPEC.tags.open + MOVING + SPEC.tags.open);
  const cmp = page.need('deadbolt-keys-compare').querySelector('.compare-sizer').textContent;
  assert.equal(cmp, '結果の説明' + SPEC.deadbolt.explain + 'よい点' + SPEC.deadbolt.pro + '困る点' + SPEC.deadbolt.con);
});

test('reduced motion: every card shows its end at once, with no picture in between, and 最初に戻す brings back the start', () => {
  const { page, rec } = open({});
  const cases = [
    ['latch-close', SPEC.latch.closed, SPEC.tags.latched, SPEC.tags.open, o => o.rows[0].gap === 0 && o.rows[0].latch === 1],
    // (Card 4 of 「ラッチボルト」 closes the door it opened in place of
    // 最初に戻す: tests/latch-hook-reverse.test.cjs.)
    ['latch-swing', SPEC.latch.swing, '', '', o => o.rows.every(r => r.gap === 0 && r.latch === 1)],
    ['latch-reversed', SPEC.latch.reversed, '', '', o => o.rows[0].gap === 0 && o.rows[1].gap > 0.5 && o.rows[1].marks.hit === 'strike'],
    // (Cards 3 and 4 of 「デッドボルト」 have no 最初に戻す: card 3 turns the
    // deadbolt back, card 4 starts again: tests/deadbolt-turn-back.test.cjs.)
    ['deadbolt-thrown', SPEC.deadbolt.thrown, SPEC.tags.open, SPEC.tags.open, o => o.rows[1].marks.hit === 'frame']
  ];
  for (const [base, text, tag, startTag, check] of cases) {
    const tab = base.split('-')[0];
    page.click('tab-' + tab);
    // Before the button is pressed, the result asks for it.
    assert.equal(page.text(base + '-result-text'), SPEC.idle, base);
    assert.ok(page.need(base + '-result-text').classList.contains('is-idle'), base);
    assert.equal(page.text(base + '-result-tag'), startTag, base);
    const mark = rec.calls.length;
    page.click(base + '-go');
    assert.equal(page.text(base + '-result-text'), text, base);
    assert.equal(page.text(base + '-result-tag'), tag, base);
    assert.equal(page.need(base + '-result-tag').hidden, !tag, base);
    assert.equal(page.text(base + '-go'), '最初に戻す', base);
    assert.equal(page.attr(base + '-go', 'aria-disabled'), null, base);
    const drawn = rec.since(mark, base + '-section');
    assert.equal(drawn.length, 1, base);
    assert.ok(check(drawn[0]), base + ': ' + JSON.stringify(drawn[0].rows.map(r => [r.gap, r.latch, r.deadbolt])));
    assert.deepEqual(copy(page.window._time.pending), { frames: 0, timers: 0 });
    page.click(base + '-go');
    assert.equal(page.text(base + '-result-text'), SPEC.idle, base);
    assert.equal(page.text(base + '-result-tag'), startTag, base);
    assert.notEqual(page.text(base + '-go'), '最初に戻す', base);
  }
  assert.deepEqual(copy(page.errors), []);
  assert.deepEqual(copy(page.writes), []);
});

test('card 3 (latch): the door closes, stops while the lip pushes the bevel, then the latch bolt springs into the opening', () => {
  const { page, rec } = open({ reduce: false, hash: '#latch' });
  const L = page.window.LatchLatchTab;
  const mark = rec.calls.length;
  page.click('latch-close-go');
  assert.equal(page.attr('latch-close-go', 'aria-disabled'), 'true');
  assert.equal(page.text('latch-close-go-why'), '動いている間は押せません。');
  page.tick(1000);
  assert.equal(page.text('latch-close-result-text'), SPEC.latch.during);
  // The tag of the start stays all the way (the door is not shut yet).
  assert.equal(page.visible('latch-close-result-tag'), true);
  assert.equal(page.text('latch-close-result-tag'), SPEC.tags.open);
  const paused = rec.last('latch-close-section').rows[0];
  assert.ok(near(paused.gap, L.GAP.pause) && paused.latch < 1 && paused.latch > 0.5, JSON.stringify(paused));
  page.settle();
  assert.equal(page.text('latch-close-result-text'), SPEC.latch.closed);
  assert.equal(page.text('latch-close-go'), '最初に戻す');
  assert.equal(page.text('latch-close-go-why'), '');
  const rows = rec.since(mark, 'latch-close-section').map(o => o.rows[0]);
  // The door only moves toward shut; the latch bolt stays out until the
  // bevel meets the lip, goes in, and is all the way out at the end.
  for (let i = 1; i < rows.length; i += 1) assert.ok(rows[i].gap <= rows[i - 1].gap + 1e-9);
  for (const r of rows) if (r.gap >= L.GAP.touch) assert.equal(r.latch, 1);
  // At the most it goes in until its tip is level with the face of the
  // strike: what is left out is the gap (0.14 of 0.35).
  const M = page.window.LatchCore.MODEL;
  assert.ok(near(Math.min(...rows.map(r => r.latch)), M.gap / M.latchOut), String(Math.min(...rows.map(r => r.latch))));
  assert.deepEqual([rows.at(-1).gap, rows.at(-1).latch], [0, 1]);
  assert.ok(rows.every(r => r.cut === 'latch' && r.swing === 'out' && r.mount === 'correct'));
  assert.equal(rec.last('latch-close-section').view, 'case');
  assert.equal(rows[0].marks.closing, true);
  assert.equal(rows.at(-1).marks.closing, false);
  // The strip: nothing on it is used by this card (all pale).
  assert.deepEqual(rec.last('latch-close-strip').active, []);
  assert.deepEqual(copy(page.errors), []);
});

test('the closing door: teaching values from the shared model', () => {
  const win = load(['core.js', 'draw.js', 'ui.js', 'solid.js', 'section.js', 'door.js', 'latch.js', 'deadbolt.js']);
  const L = win.LatchLatchTab, B = win.LatchDeadboltTab, M = win.LatchCore.MODEL;
  const G = L.GAP;
  // The lip leaves the corner of the frame: the bevel meets its end before
  // the flat side of a reversed bolt would, and both are short of the open door.
  assert.ok(G.touch < G.reversed && G.reversed < G.open && G.open < G.apart);
  assert.ok(near(G.touch, 0.6394, 1e-3) && near(G.reversed, 0.8665, 1e-3));
  // The closing stops while the end of the lip is on the bevel: after the
  // first touch, before the tip of the latch bolt comes level with the end
  // of the lip (from there on the tip rides down the lip), with the latch
  // bolt in by a fifth of what stands out.
  const lipEnd = M.door + M.lip.length * Math.cos(M.lip.angle * Math.PI / 180);
  const level = lipEnd - (M.door - M.latchThick) / 2 - M.latchThick;
  assert.ok(near(level, 0.5665, 1e-3) && G.pause < G.touch && G.pause > level, String(G.pause));
  assert.ok(near(G.pause, 0.5811, 1e-3) && near(L.latchAt(G.pause), 0.8057, 1e-3), String(L.latchAt(G.pause)));
  assert.equal(L.latchAt(0), 1);
  assert.equal(L.latchAt(G.touch + 0.01), 1);
  assert.equal(L.latchAt(G.open), 1);
  // Pushed in as far as the face of the strike, and no farther.
  const most = (M.latchOut - M.gap) / M.latchOut;
  assert.ok(near(L.latchAt(0.01), 1 - most) && near(L.latchAt(0.3), 1 - most));
  let before = 1;
  for (let g = G.touch; g > 0.35; g -= 0.01) { const v = L.latchAt(g); assert.ok(v <= before + 1e-9, String(g)); before = v; }
  // The deadbolt meets the frame when its leading face reaches the corner.
  assert.ok(near(B.GAP.frame, (M.door + M.deadboltThick) / 2) && B.GAP.thrown > B.GAP.frame);
});

test('card 4 (latch): the lever handle pulls the latch bolt in, the door opens, and let go the spring pushes it out', () => {
  const { page, rec } = open({ reduce: false, hash: '#latch' });
  const mark = rec.calls.length;
  page.click('latch-handle-go');
  page.settle();
  const rows = rec.since(mark, 'latch-handle-section').map(o => o.rows[0]);
  const strips = rec.since(mark, 'latch-handle-strip');
  assert.ok(strips.every(s => JSON.stringify(s.active) === '["lever"]'));
  assert.equal(Math.max(...strips.map(s => s.lever)), 1);
  assert.equal(strips.at(-1).lever, 0);
  // The link is thick while the handle is held, then thin again.
  assert.ok(rows.some(r => r.marks.link.from === 'spindle' && r.marks.link.active && r.latch === 0));
  // The door opens only with the latch bolt in.
  for (const r of rows) if (r.gap > 0 && r.gap < 0.89) assert.equal(r.latch, 0);
  const end = rows.at(-1);
  assert.equal(end.marks.link.active, false);
  assert.equal(end.latch, 1);
  assert.ok(end.gap > 0.8);
  assert.deepEqual(end.marks.tags.map(t => t.text), ['レバーハンドルを離すと、バネで出る']);
  assert.equal(page.text('latch-handle-result-text'), SPEC.latch.opened);
  assert.equal(page.text('latch-handle-result-tag'), SPEC.tags.open);
  assert.deepEqual(copy(page.errors), []);
});

test('cards 5 and 6 (latch): two doors close at once; the bevel faces the closing side; the reversed one stops at the lip', () => {
  const { page, rec } = open({ reduce: false, hash: '#latch' });
  const L = page.window.LatchLatchTab;
  let mark = rec.calls.length;
  page.click('latch-swing-go');
  page.settle();
  const swing = rec.since(mark, 'latch-swing-section');
  assert.ok(swing.every(o => o.view === 'edge' && o.rows.length === 2));
  assert.deepEqual(swing[0].rows.map(r => [r.title, r.swing, r.mount, r.cut]), [['内開き', 'in', 'correct', 'latch'], ['外開き', 'out', 'correct', 'latch']]);
  assert.ok(swing.every(o => o.rows[0].gap === o.rows[1].gap && o.rows.every(r => r.marks.closing === true)));
  assert.deepEqual(swing.at(-1).rows.map(r => [r.gap, r.latch]), [[0, 1], [0, 1]]);
  assert.equal(page.text('latch-swing-result-text'), SPEC.latch.swing);
  // The strip is not used by cards 5 and 6.
  assert.equal(page.$('latch-swing-strip'), null);
  mark = rec.calls.length;
  page.click('latch-reversed-go');
  page.settle();
  const rev = rec.since(mark, 'latch-reversed-section');
  assert.deepEqual(rev[0].rows.map(r => [r.title, r.swing, r.mount]), [['正しい向き', 'out', 'correct'], ['逆向き', 'out', 'reversed']]);
  // The reversed door never gets closer than the end of the lip, and keeps its latch bolt out.
  assert.ok(rev.every(o => o.rows[1].gap >= L.GAP.reversed - 1e-9 && o.rows[1].latch === 1));
  assert.ok(rev[0].rows[1].gap > L.GAP.reversed + 0.1);
  const end = rev.at(-1);
  assert.deepEqual([end.rows[0].gap, end.rows[0].latch], [0, 1]);
  assert.equal(end.rows[1].marks.hit, 'strike');
  assert.equal(end.rows[0].marks.hit, undefined);
  assert.deepEqual(end.rows[0].marks.tags.map(t => t.text), ['仮締まり']);
  assert.equal(page.text('latch-reversed-result-text'), SPEC.latch.reversed);
  assert.deepEqual(copy(page.errors), []);
});

test('cards 5 and 6 (latch): while the doors move, the names stay where they were at the start; they take their places for the end once the doors stop', () => {
  const { page, rec } = open({ reduce: false, hash: '#latch' });
  const L = page.window.LatchLatchTab;
  for (const [button, id] of [['latch-swing-go', 'latch-swing-section'], ['latch-reversed-go', 'latch-reversed-section']]) {
    const mark = rec.calls.length;
    page.click(button);
    page.settle();
    const frames = rec.since(mark, id);
    const moving = frames.slice(0, -1), end = frames.at(-1);
    assert.ok(moving.length > 3, button);
    // Every picture on the way lays its names out for the pose of the start.
    for (const o of moving) {
      for (const r of o.rows) assert.ok(r.nameAt && near(r.nameAt.gap, L.GAP.apart) && r.nameAt.latch === 1, button + ' ' + JSON.stringify(r.nameAt));
    }
    // The end lays them out for itself.
    assert.ok(end.rows.every(r => r.nameAt === null), button);
  }
  // The start (before the press, and again after 最初に戻す) has no nameAt either.
  page.click('latch-swing-go');
  const back = rec.calls.filter(c => c.id === 'latch-swing-section').at(-1).opts;
  assert.ok(back.rows.every(r => r.nameAt === null) && back.rows[0].gap > 0.5);
  assert.deepEqual(copy(page.errors), []);
});

test('card 3 (deadbolt): the thumbturn turns, the link to the deadbolt thickens, and the deadbolt goes into the strike', () => {
  const { page, rec } = open({ reduce: false, hash: '#deadbolt' });
  const mark = rec.calls.length;
  page.click('deadbolt-thumbturn-turn');
  page.settle();
  const rows = rec.since(mark, 'deadbolt-thumbturn-section');
  const strips = rec.since(mark, 'deadbolt-thumbturn-strip');
  assert.ok(rows.every(o => o.view === 'case' && o.rows.map(r => r.cut).join() === 'latch,deadbolt'));
  assert.deepEqual(rows[0].rows.map(r => r.title), ['ラッチボルトの高さ', 'デッドボルトの高さ']);
  assert.ok(strips.every(s => JSON.stringify(s.active) === '["thumbturn"]'));
  assert.deepEqual([strips[0].thumbturn < 0.5, strips.at(-1).thumbturn], [true, 1]);
  // The deadbolt moves with the second half of the turn (from 45 degrees
  // on), as it does while a real thumbturn turns, and both end together.
  const calls = rec.calls.slice(mark);
  const firstOut = calls.findIndex(c => c.id === 'deadbolt-thumbturn-section' && c.opts.rows[1].deadbolt > 0);
  const turned = calls.slice(0, firstOut).filter(c => c.id === 'deadbolt-thumbturn-strip');
  assert.ok(firstOut > 0 && turned.length > 1, String(firstOut));
  // In the frame where the deadbolt starts, the thumbturn has turned halfway or more.
  const same = calls.slice(firstOut).find(c => c.id === 'deadbolt-thumbturn-strip');
  assert.ok(same.opts.thumbturn >= 0.5 && same.opts.thumbturn < 1, String(same.opts.thumbturn));
  assert.ok(turned.every(c => c.opts.thumbturn <= 0.5 + 1e-9), 'before that, the deadbolt waits');
  const moving = calls.filter(c => c.id === 'deadbolt-thumbturn-section' && c.opts.rows[1].deadbolt > 0 && c.opts.rows[1].deadbolt < 1);
  assert.ok(moving.length > 2, 'the deadbolt moves over several frames');
  const end = rows.at(-1);
  // The deadbolt comes out (move: out); the chain of the latch bolt is not used.
  assert.deepEqual(end.rows[1].marks.link, { from: 'thumbturn', active: true, move: 'out' });
  assert.deepEqual(end.rows[0].marks.link, { from: 'spindle', active: false, move: 'in' });
  assert.deepEqual([end.rows[0].gap, end.rows[1].deadbolt, end.rows[0].latch], [0, 1, 1]);
  assert.equal(page.text('deadbolt-thumbturn-result-tag'), SPEC.tags.deadbolted);
  assert.deepEqual(copy(page.errors), []);
});

test('card 4 (deadbolt): the lever handle pulls the latch bolt in, but the deadbolt holds the door shut', () => {
  const { page, rec } = open({ reduce: false, hash: '#deadbolt' });
  const mark = rec.calls.length;
  page.click('deadbolt-handle-go');
  page.settle();
  const rows = rec.since(mark, 'deadbolt-handle-section');
  assert.ok(rows.every(o => o.rows.every(r => r.gap === 0 && r.deadbolt === 1)));
  assert.ok(rows.some(o => o.rows[0].latch === 0 && o.rows[0].marks.link.active === true && o.rows[1].marks.link.active === false));
  const strips = rec.since(mark, 'deadbolt-handle-strip');
  assert.ok(strips.every(s => JSON.stringify(s.active) === '["lever"]' && s.thumbturn === 1));
  assert.equal(Math.max(...strips.map(s => s.lever)), 1);
  assert.deepEqual([rows.at(-1).rows[0].latch, strips.at(-1).lever, rows.at(-1).rows[0].marks.link.active], [1, 0, false]);
  assert.equal(page.text('deadbolt-handle-result-text'), SPEC.deadbolt.handle);
  assert.equal(page.text('deadbolt-handle-result-tag'), SPEC.tags.still);
  // Under the result, the lever handle outside (as in card 4 of the latch tab
  // and question 4 of the quiz): only the latch bolt goes in.
  assert.equal(page.need('deadbolt-handle-result').nextElementSibling.textContent, '室外側のレバーハンドルを操作しても同じで、ラッチボルトだけが引き込まれ、扉は開きません。');
  const en = open({ reduce: false, hash: '#deadbolt', lang: 'en' }).page;
  assert.equal(en.need('deadbolt-handle-result').nextElementSibling.textContent, 'Operating the lever handle on the outside does the same: only the latch bolt is pulled in, and the door does not open.');
  assert.deepEqual(copy(page.errors.concat(en.errors)), []);
});

test('card 5 (deadbolt): each button starts again from deadbolted; the correct key and the thumbturn pull the deadbolt in, a wrong key does not turn', () => {
  const { page, rec } = open({ reduce: false, hash: '#deadbolt' });
  const ids = ['deadbolt-keys-correct', 'deadbolt-keys-wrong', 'deadbolt-keys-thumbturn'];
  assert.deepEqual(ids.map(id => page.attr(id, 'aria-pressed')), ['false', 'false', 'false']);
  assert.equal(page.need('deadbolt-keys-compare-explain-row').hidden, true);
  // Before a button is pressed, the comparison is one short line and keeps no room.
  assert.ok(page.need('deadbolt-keys-compare').classList.contains('is-idle'));
  assert.equal(page.text('deadbolt-keys-compare-idle'), '結果の説明・よい点・困る点は、操作したあとに出ます。');
  assert.deepEqual(rec.last('deadbolt-keys-strip').active, ['cylinder', 'thumbturn']);
  const expect = {
    'deadbolt-keys-correct': { text: SPEC.deadbolt.correct, tag: SPEC.tags.latched, strip: { active: ['cylinder'], key: 'correct', keyIn: 1, keyTurn: 1, keyTry: 0, thumbturn: 0, tag: null }, link: { from: 'key', active: true, move: 'in' }, deadbolt: 0 },
    'deadbolt-keys-wrong': { text: SPEC.deadbolt.wrong, tag: SPEC.tags.still, strip: { active: ['cylinder'], key: 'wrong', keyIn: 1, keyTurn: 0, keyTry: 1, thumbturn: 1, tag: '回らない' }, link: { from: 'key', active: false, move: 'in' }, deadbolt: 1 },
    'deadbolt-keys-thumbturn': { text: SPEC.deadbolt.inside, tag: SPEC.tags.latched, strip: { active: ['thumbturn'], key: 'none', keyIn: 0, keyTurn: 0, keyTry: 0, thumbturn: 0, tag: null }, link: { from: 'thumbturn', active: true, move: 'in' }, deadbolt: 0 }
  };
  for (const id of ids.concat(['deadbolt-keys-correct'])) {
    const mark = rec.calls.length;
    page.click(id);
    // While it moves, the three buttons wait, and the line under them says why.
    assert.deepEqual(ids.map(i => page.attr(i, 'aria-disabled')), ['true', 'true', 'true']);
    assert.equal(page.text('deadbolt-keys-choose-why'), '動いている間は押せません。');
    page.click(ids.find(i => i !== id));
    assert.equal(page.attr(id, 'aria-pressed'), 'true');
    // Every press starts again from deadbolted.
    page.tick(48);
    const first = rec.since(mark, 'deadbolt-keys-section')[0];
    assert.equal(first.rows[1].deadbolt, 1, id);
    page.settle();
    const e = expect[id];
    assert.equal(page.text('deadbolt-keys-result-text'), e.text);
    assert.equal(page.text('deadbolt-keys-result-tag'), e.tag);
    assert.deepEqual(ids.map(i => page.attr(i, 'aria-pressed')), ids.map(i => String(i === id)));
    assert.deepEqual(ids.map(i => page.attr(i, 'aria-disabled')), [null, null, null]);
    const strip = rec.last('deadbolt-keys-strip');
    assert.deepEqual({ active: strip.active, key: strip.key, keyIn: strip.keyIn, keyTurn: strip.keyTurn, keyTry: strip.keyTry, thumbturn: strip.thumbturn, tag: strip.tag }, e.strip, id);
    const end = rec.last('deadbolt-keys-section');
    assert.deepEqual(end.rows[1].marks.link, e.link, id);
    assert.equal(end.rows[1].deadbolt, e.deadbolt, id);
    for (const name of ['explain', 'pro', 'con']) {
      assert.equal(page.need('deadbolt-keys-compare-' + name + '-row').hidden, false);
      assert.equal(page.text('deadbolt-keys-compare-' + name), SPEC.deadbolt[name]);
    }
  }
  assert.deepEqual(copy(page.errors), []);
});

test('card 5 (deadbolt): the key goes in first, then the one that fits turns and the deadbolt goes in; a wrong key goes in, is tried and stops', () => {
  // Where things are at a time after the press (ms): the strip and the section.
  const timeline = (choice, times) => {
    const { page, rec } = open({ reduce: false, hash: '#deadbolt' });
    page.click('deadbolt-keys-' + choice);
    let now = 0;
    const seen = times.map(function (at) {
      page.tick(at - now);
      now = at;
      const s = rec.last('deadbolt-keys-strip'), o = rec.last('deadbolt-keys-section');
      return { at, key: s.key, keyIn: s.keyIn, keyTurn: s.keyTurn, keyTry: s.keyTry, tag: s.tag, thumbturn: s.thumbturn, deadbolt: o.rows[1].deadbolt, link: o.rows[1].marks.link.active };
    });
    page.settle();
    assert.deepEqual(copy(page.errors), []);
    return seen;
  };
  const T = boot({ lang: 'ja', reduce: true }).window.LatchDeadboltTab.TIME;
  assert.deepEqual([T.hold, T.insert, T.pause, T.turn, T.try, T.wait, T.half], [200, 600, 120, 700, 450, 450, 0.5]);
  // The key that fits: it waits in front of the keyhole (200 ms) so that the
  // eye can come from the buttons, goes in (600 ms), waits (120 ms) and
  // turns (700 ms); from 45 degrees on, the deadbolt goes in and the
  // thumbturn on the room side turns with it.
  const [a0, a, b, c, d, e] = timeline('correct', [100, 500, 850, 1100, 1450, 1700]);
  assert.ok(a0.key === 'correct' && a0.keyIn === 0 && a0.keyTurn === 0, JSON.stringify(a0));
  assert.ok(a.keyIn > 0 && a.keyIn < 1 && a.keyTurn === 0, JSON.stringify(a));
  assert.ok(b.keyIn === 1 && b.keyTurn === 0 && b.deadbolt === 1, JSON.stringify(b));
  assert.ok(c.keyTurn > 0 && c.keyTurn < 0.5 && c.deadbolt === 1 && c.thumbturn === 1 && !c.link, JSON.stringify(c));
  assert.ok(d.keyTurn > 0.5 && d.keyTurn < 1 && d.deadbolt > 0 && d.deadbolt < 1 && d.link && d.thumbturn < 1, JSON.stringify(d));
  assert.ok(Math.abs(d.deadbolt - d.thumbturn) < 1e-9, 'the thumbturn turns with the deadbolt');
  assert.deepEqual([e.keyIn, e.keyTurn, e.deadbolt, e.thumbturn, e.tag], [1, 1, 0, 0, null]);
  // A wrong key: it waits, goes in, waits, is tried twice (450 ms; the
  // plug never turns), then the tag.
  const [w0, w1, w2, w3, w4, w5] = timeline('wrong', [100, 500, 850, 1050, 1420, 1800]);
  assert.ok(w0.key === 'wrong' && w0.keyIn === 0 && w0.keyTry === 0, JSON.stringify(w0));
  assert.ok(w1.keyIn > 0 && w1.keyIn < 1 && w1.keyTry === 0 && w1.tag === null, JSON.stringify(w1));
  assert.ok(w2.keyIn === 1 && w2.keyTry === 0 && w2.tag === null, JSON.stringify(w2));
  assert.ok(w3.keyTry > 0 && w3.keyTry < 1 && w3.tag === null, JSON.stringify(w3));
  assert.ok(w4.keyTry === 1 && w4.tag === '回らない', JSON.stringify(w4));
  for (const w of [w0, w1, w2, w3, w4, w5]) assert.ok(w.keyTurn === 0 && w.deadbolt === 1 && w.thumbturn === 1 && !w.link, JSON.stringify(w));
  assert.equal(w5.tag, '回らない');
  // The thumbturn of card 5 turns back, and from halfway the deadbolt goes in.
  const [t0, t1, t2, t3] = timeline('thumbturn', [100, 400, 750, 1000]);
  assert.ok(t0.thumbturn === 1 && t0.deadbolt === 1, JSON.stringify(t0));
  assert.ok(t1.thumbturn < 1 && t1.thumbturn > 0.5 && t1.deadbolt === 1 && !t1.link, JSON.stringify(t1));
  assert.ok(t2.thumbturn < 0.5 && t2.deadbolt < 1 && t2.deadbolt > 0 && t2.link, JSON.stringify(t2));
  assert.deepEqual([t3.thumbturn, t3.deadbolt], [0, 0]);
});

// The strip draws nothing inside the cylinder: one line under the result
// leads to card 20 of 座学 and its related tools (no link out of the tool).
test('card 5 (deadbolt): under the result, one line leads to card 20 of 座学 for the inside of the cylinder', () => {
  for (const lang of ['ja', 'en']) {
    const { page } = open({ lang, hash: '#deadbolt' });
    const line = page.need('deadbolt-keys-result').nextElementSibling;
    assert.equal(line.className, 'note');
    assert.equal(line.textContent, lang === 'ja'
      ? 'シリンダーの中の、合う鍵のときだけ内筒が回る仕組みは、座学20の関連ツールで確かめられます。'
      : 'The related tools in card 20 in the Learn tab show what inside the cylinder lets only the correct key turn the plug.');
    assert.equal(line.querySelector('a[data-lesson]').getAttribute('data-lesson'), '20');
    assert.equal(page.need('card-deadbolt-keys').querySelectorAll('a[href^="http"]').length, 0);
    // Only card 5 has it.
    for (const key of ['thumbturn', 'handle', 'thrown']) assert.equal(page.need('card-deadbolt-' + key).querySelector('a[data-lesson="20"]'), null, key);
    // The English names the action as on the tags (unlocked).
    if (lang === 'en') assert.equal(page.need('card-deadbolt-keys').querySelector('.card-title').textContent, 'Unlock it with a key or the thumbturn');
    assert.deepEqual(copy(page.errors), []);
  }
});

test('reduced motion: card 5 shows each way to open at its end at once (the key in and turned, or in with its tag)', () => {
  const { page, rec } = open({ hash: '#deadbolt' });
  const ends = {
    correct: { key: 'correct', keyIn: 1, keyTurn: 1, keyTry: 0, tag: null, deadbolt: 0 },
    wrong: { key: 'wrong', keyIn: 1, keyTurn: 0, keyTry: 1, tag: '回らない', deadbolt: 1 },
    thumbturn: { key: 'none', keyIn: 0, keyTurn: 0, keyTry: 0, tag: null, deadbolt: 0 }
  };
  for (const [choice, end] of Object.entries(ends)) {
    const mark = rec.calls.length;
    page.click('deadbolt-keys-' + choice);
    const strips = rec.since(mark, 'deadbolt-keys-strip'), rows = rec.since(mark, 'deadbolt-keys-section');
    assert.equal(strips.length, 1, choice);
    assert.equal(rows.length, 1, choice);
    const s = strips[0];
    assert.deepEqual({ key: s.key, keyIn: s.keyIn, keyTurn: s.keyTurn, keyTry: s.keyTry, tag: s.tag, deadbolt: rows[0].rows[1].deadbolt }, end, choice);
    assert.deepEqual(copy(page.window._time.pending), { frames: 0, timers: 0 });
  }
  assert.deepEqual(copy(page.errors), []);
});

test('card 6 (deadbolt): the door with the deadbolt out stops where the square tip meets the frame', () => {
  const { page, rec } = open({ reduce: false, hash: '#deadbolt' });
  const B = page.window.LatchDeadboltTab;
  assert.equal(page.text('deadbolt-thrown-result-tag'), SPEC.tags.open);
  const strip = rec.last('deadbolt-thrown-strip');
  assert.deepEqual([strip.active, strip.thumbturn, strip.lever, strip.key], [[], 1, 0, 'none']);
  const mark = rec.calls.length;
  page.click('deadbolt-thrown-go');
  page.settle();
  const rows = rec.since(mark, 'deadbolt-thrown-section');
  // The latch bolt goes with the door as in 「ラッチボルト」 (the same rule).
  // The door stops on the deadbolt just before the bevel of the latch bolt
  // reaches the end of the lip, so the latch bolt is still all the way out.
  const L = page.window.LatchLatchTab;
  assert.ok(rows.every(o => o.rows.every(r => r.deadbolt === 1 && r.latch === L.latchAt(r.gap) && r.gap >= B.GAP.frame - 1e-9)));
  assert.ok(B.GAP.frame > L.GAP.touch && B.GAP.frame - L.GAP.touch < 0.02, String(B.GAP.frame - L.GAP.touch));
  assert.equal(rows.at(-1).rows[0].latch, 1);
  assert.ok(rows.every(o => o.rows.every(r => r.marks.link === undefined)));
  assert.ok(rows[0].rows[0].gap > B.GAP.frame + 0.1);
  const end = rows.at(-1);
  assert.ok(near(end.rows[1].gap, B.GAP.frame));
  assert.equal(end.rows[1].marks.hit, 'frame');
  assert.equal(page.text('deadbolt-thrown-result-text'), SPEC.deadbolt.thrown);
  assert.deepEqual(copy(page.errors), []);
});

test('F7: three states, the operations between them, a thick outline on the state now, no marker, large enough text', () => {
  const win = load(['core.js', 'draw.js', 'ui.js', 'solid.js', 'section.js', 'door.js', 'latch.js', 'deadbolt.js']);
  const B = win.LatchDeadboltTab, D = win.LatchDiagrams;
  for (const lang of ['ja', 'en']) {
    for (const current of [null, 'open', 'latched', 'deadbolted']) {
      const svg = svgIn(win, 'test-states-' + lang + '-' + (current || 'none'));
      B.drawStates(svg, { lang, current, title: 'x', desc: 'y' });
      assert.equal(svg.getAttribute('viewBox'), '0 0 ' + B.VIEW.w + ' ' + B.VIEW.h);
      const boxes = svg.querySelectorAll('[data-part="state"]');
      assert.deepEqual(boxes.map(b => b.getAttribute('data-state')), ['open', 'latched', 'deadbolted']);
      for (const box of boxes) {
        const on = box.getAttribute('data-state') === current;
        assert.equal(box.getAttribute('data-current'), String(on));
        const rect = box.querySelector('rect');
        assert.equal(Number(rect.getAttribute('stroke-width')) >= 4, on);
        assert.equal(rect.getAttribute('fill') !== '#ffffff', on);
      }
      for (const part of ['op-close', 'op-handle', 'op-lock', 'op-unlock', 'op-without-key', 'op-wrong-key']) {
        assert.ok(svg.querySelector('[data-part="' + part + '"]'), part);
        assert.ok(svg.querySelector('[data-part="' + part + '-label"]'), part);
      }
      // Opening without the key: a dotted line with its name only.
      assert.equal(svg.querySelector('[data-part="op-without-key"] line').getAttribute('stroke-dasharray'), D.LINE.before.dash);
      assert.equal(svg.querySelectorAll('marker').length, 0);
      // 11px or more at 280px wide (a card of 座学 at 320px; the fold is wider),
      // and 7pt in a print 480px wide.
      for (const t of svg.querySelectorAll('text')) {
        const size = Number(t.getAttribute('font-size'));
        assert.ok(D.pxFor(size, B.VIEW.w, 280) >= D.MIN_PX, t.textContent);
        assert.ok(D.pxFor(size, B.VIEW.w, 480) >= D.PRINT_SHARE * 480, t.textContent);
      }
      const text = svg.querySelectorAll('text').map(t => t.textContent).join(' ');
      if (lang === 'ja') {
        for (const w of ['扉が開いた状態', '仮締まり', '（アンロック状態）', '本締まり', '（ロック状態）', '扉を閉める', 'ハンドルを操作する', '合う鍵か', 'サムターン', '（施錠）', '（開錠）', '解錠', '（ふだんの', '開け方に', 'よらずに', '合わない鍵']) assert.ok(text.includes(w), w);
        // 解錠 is any way other than the usual ones (not 「合う鍵もサムターンも使わずに」:
        // turning the thumbturn from outside is 解錠 too).
        assert.doesNotMatch(text, /使わずに/);
        // 合鍵 reads as a copied key in everyday Japanese: the diagram says 合う鍵.
        assert.doesNotMatch(text, /レバー|枠|ドア|合鍵/);
      } else assert.doesNotMatch(text, /[ぁ-んァ-ヶ一-龠（）]/);
      // The figure never uses color for meaning: fills are white, gray or dark.
      for (const node of svg.querySelectorAll('[fill]')) {
        const fill = node.getAttribute('fill');
        if (/^#/.test(fill)) { const [r, g, b] = D.rgb(fill); assert.ok(Math.max(r, g, b) - Math.min(r, g, b) <= 24, fill); }
      }
    }
  }
});

test('the fold with F7 marks the state of the card moved last; the scene lock-states opens it with none marked', () => {
  const { page } = open({ hash: '#deadbolt' });
  const marked = () => page.need('deadbolt-states-figure').querySelectorAll('[data-current="true"]').map(n => n.getAttribute('data-state'));
  assert.deepEqual(marked(), []);
  page.click('deadbolt-thumbturn-turn');
  assert.deepEqual(marked(), ['deadbolted']);
  page.click('deadbolt-keys-correct');
  assert.deepEqual(marked(), ['latched']);
  page.click('deadbolt-thrown-go');
  assert.deepEqual(marked(), ['open']);
  // Card 3 turned back: latched again.
  page.click('deadbolt-thumbturn-key');
  assert.deepEqual(marked(), ['latched']);
  assert.match(page.need('deadbolt-states-figure').querySelector('desc').textContent, /いまの状態は仮締まり（アンロック状態）です。$/);
  page.hash('#lock-states');
  assert.equal(page.need('deadbolt-states').open, true);
  assert.deepEqual(marked(), []);
  assert.equal(page.active.id, 'deadbolt-states-summary');
  // The notes under the diagram.
  const notes = page.need('deadbolt-states').querySelectorAll('.note').map(n => n.textContent);
  assert.deepEqual(notes.slice(0, 4), SPEC.deadbolt.notes);
  assert.deepEqual(copy(page.errors), []);
});

test('the scenes of both tabs open their tab and card in the state they name; those of group 1 go to solid.js', () => {
  const own = {
    // The first states (the links of the round numbers): as the page opens.
    'latch-close-start': ['card-latch-close', 'latch-close', SPEC.idle, SPEC.tags.open, '扉を閉める'],
    // (Card 4 holds both its words in its button: tests/latch-hook-reverse.test.cjs.)
    'latch-handle-start': ['card-latch-handle', 'latch-handle', SPEC.idle, SPEC.tags.latched, null],
    'latch-swing-start': ['card-latch-swing', 'latch-swing', SPEC.idle, '', '2枚の扉を閉める'],
    'latch-reversed-start': ['card-latch-reversed', 'latch-reversed', SPEC.idle, '', '2枚の扉を閉める'],
    // (Card 3 has a set of two buttons: tests/deadbolt-turn-back.test.cjs.)
    'deadbolt-thumbturn-start': ['card-deadbolt-thumbturn', 'deadbolt-thumbturn', SPEC.idle, SPEC.tags.latched, null],
    'deadbolt-handle-start': ['card-deadbolt-handle', 'deadbolt-handle', SPEC.idle, SPEC.tags.deadbolted, 'レバーハンドルを操作する'],
    'deadbolt-keys-start': ['card-deadbolt-keys', 'deadbolt-keys', SPEC.idle, SPEC.tags.deadbolted, null],
    'deadbolt-thrown-start': ['card-deadbolt-thrown', 'deadbolt-thrown', SPEC.idle, SPEC.tags.open, '扉を閉める'],
    // Stopped on the way, the door is not shut yet: the tag of the start stays.
    'latch-closing': ['card-latch-close', 'latch-close', SPEC.latch.during, SPEC.tags.open, '扉を閉める'],
    'latch-closed': ['card-latch-close', 'latch-close', SPEC.latch.closed, SPEC.tags.latched, '最初に戻す'],
    // The door the lever handle opened: its button closes it again (扉を閉める,
    // tests/latch-hook-reverse.test.cjs).
    'handle-open': ['card-latch-handle', 'latch-handle', SPEC.latch.opened, SPEC.tags.open, null],
    'swing-compare': ['card-latch-swing', 'latch-swing', SPEC.latch.swing, '', '最初に戻す'],
    'latch-reversed': ['card-latch-reversed', 'latch-reversed', SPEC.latch.reversed, '', '最初に戻す'],
    'thumbturn-deadbolted': ['card-deadbolt-thumbturn', 'deadbolt-thumbturn', SPEC.deadbolt.thumbturn, SPEC.tags.deadbolted, null],
    'key-deadbolted': ['card-deadbolt-thumbturn', 'deadbolt-thumbturn', SPEC.deadbolt.keyed, SPEC.tags.deadbolted, null],
    // The lever handle goes back by itself: the button keeps its words.
    'deadbolted-handle': ['card-deadbolt-handle', 'deadbolt-handle', SPEC.deadbolt.handle, SPEC.tags.still, 'レバーハンドルを操作する'],
    'key-correct': ['card-deadbolt-keys', 'deadbolt-keys', SPEC.deadbolt.correct, SPEC.tags.latched, null],
    'key-wrong': ['card-deadbolt-keys', 'deadbolt-keys', SPEC.deadbolt.wrong, SPEC.tags.still, null],
    'thumbturn-inside': ['card-deadbolt-keys', 'deadbolt-keys', SPEC.deadbolt.inside, SPEC.tags.latched, null],
    'deadbolt-thrown-close': ['card-deadbolt-thrown', 'deadbolt-thrown', SPEC.deadbolt.thrown, SPEC.tags.open, '最初に戻す']
  };
  for (const tab of ['latch', 'deadbolt']) {
    for (const name of C.SCENES[tab]) {
      const { page, rec } = open({ hash: '#' + name });
      assert.deepEqual(copy(page.errors), [], name);
      assert.equal(page.attr('tab-' + tab, 'aria-selected'), 'true', name);
      assert.equal(page.location.hash, '#' + name);
      const shown = page.scrolled.at(-1);
      assert.ok(shown && page.$(shown.id), name);
      if (own[name]) {
        const [card, base, text, tag, button] = own[name];
        assert.equal(shown.id, card, name);
        assert.equal(page.active.id, card + '-head', name);
        assert.equal(page.text(base + '-result-text'), text, name);
        assert.equal(page.text(base + '-result-tag'), tag, name);
        if (button) assert.equal(page.text(base + '-go'), button, name);
      } else if (C.legendFold(name)) {
        // The page opens the fold of the legend (app.js), not the module.
        assert.equal(shown.id, tab + '-legend', name);
        assert.equal(page.need(tab + '-legend').open, true, name);
      } else if (name === 'lock-states') {
        assert.equal(shown.id, 'deadbolt-states');
        assert.equal(page.need('deadbolt-states').open, true);
      } else assert.match(shown.id, /^card-(latch|deadbolt)-(solid|parts)$/, name);
      // The states the scenes stop in.
      if (name === 'latch-closing') {
        const r = rec.last('latch-close-section').rows[0];
        assert.ok(near(r.gap, page.window.LatchLatchTab.GAP.pause) && r.latch < 1);
      }
      if (name === 'deadbolted-handle') {
        const o = rec.last('deadbolt-handle-section');
        assert.deepEqual([o.rows[0].latch, o.rows[1].deadbolt, o.rows[0].marks.link.active, rec.last('deadbolt-handle-strip').lever], [0, 1, true, 1]);
      }
      if (name === 'key-wrong') assert.equal(page.attr('deadbolt-keys-wrong', 'aria-pressed'), 'true');
      if (name === 'handle-open') assert.deepEqual(rec.last('latch-handle-section').rows[0].marks.tags.map(t => t.text), ['レバーハンドルを離すと、バネで出る']);
    }
  }
  // The modules answer for exactly the scenes of their tabs (the page
  // answers for the folds of the legends).
  const { page } = open({});
  const W = page.window, mine = tab => C.SCENES[tab].filter(n => !C.legendFold(n)).sort();
  assert.deepEqual(copy(W.LatchLatchTab.SCENES).concat(copy(W.LatchSolid.SCENES.latch)).sort(), mine('latch'));
  assert.deepEqual(copy(W.LatchDeadboltTab.SCENES).concat(copy(W.LatchSolid.SCENES.deadbolt)).sort(), mine('deadbolt'));
});

test('leaving the tab, the language or for a scene ends a movement at once; leaving the window does not', () => {
  const { page } = open({ reduce: false, hash: '#latch' });
  page.click('latch-close-go');
  page.tick(200);
  page.winEvent('blur');
  assert.equal(page.attr('latch-close-go', 'aria-disabled'), 'true');
  page.click('tab-deadbolt');
  assert.equal(page.text('latch-close-result-text'), SPEC.latch.closed);
  assert.equal(page.text('latch-close-go'), '最初に戻す');
  assert.equal(page.attr('latch-close-go', 'aria-disabled'), null);
  page.click('deadbolt-keys-wrong');
  page.tick(100);
  page.click('language');
  // Built again in English, with the card at its end.
  assert.equal(page.text('deadbolt-keys-result-text'), 'The key goes into the keyhole, but the plug (the turning part inside) does not turn, so the deadbolt does not move.');
  assert.equal(page.attr('deadbolt-keys-wrong', 'aria-pressed'), 'true');
  assert.equal(page.need('deadbolt-keys-compare-con-row').hidden, false);
  page.click('tab-latch');
  assert.equal(page.text('latch-close-result-text'), 'At the opening, the spring pushed the latch bolt out, and it went into the strike opening.');
  assert.equal(page.text('latch-close-go'), 'Start over');
  page.settle();
  assert.deepEqual(copy(page.errors), []);
  assert.deepEqual(copy(page.writes), [['latch-and-deadbolt-lang', 'en']]);
});

test('the folds keep their state across a change of language, and nothing is saved', () => {
  const { page } = open({ hash: '#deadbolt' });
  page.click('deadbolt-table-summary');
  page.click('tab-latch');
  page.click('latch-legend-summary');
  page.click('language');
  assert.equal(page.need('deadbolt-table').open, true);
  assert.equal(page.need('latch-legend').open, true);
  assert.equal(page.need('latch-simplified').open, false);
  const heads = page.need('deadbolt-table').querySelectorAll('thead th').map(n => n.textContent);
  assert.deepEqual(heads, ['', 'Latch bolt', 'Deadbolt']);
  assert.equal(page.need('deadbolt-table').querySelectorAll('tbody tr').length, 5);
  assert.deepEqual(copy(page.writes), [['latch-and-deadbolt-lang', 'en']]);
});

test('without solid.js or section.js the tabs still work: an empty group 1 and placeholder figures', () => {
  const page = boot({ lang: 'ja', reduce: true, inject: win => { win.LatchSolid = undefined; win.LatchSection = undefined; } });
  // (Other tabs may report the missing figures; these two do not.)
  const mine = () => copy(page.errors).filter(e => /^\[(latch|deadbolt)\]/.test(e));
  assert.deepEqual(mine(), []);
  assert.deepEqual(page.need('latch-g1').querySelectorAll('article').length, 0);
  assert.ok(page.need('latch-close-section').querySelector('[data-part="placeholder"]'));
  page.click('tab-latch');
  page.click('latch-close-go');
  assert.equal(page.text('latch-close-result-text'), SPEC.latch.closed);
  page.hash('#latch-solid');
  assert.equal(page.attr('tab-latch', 'aria-selected'), 'true');
  page.click('tab-deadbolt');
  page.click('deadbolt-keys-thumbturn');
  assert.equal(page.text('deadbolt-keys-result-text'), SPEC.deadbolt.inside);
  assert.deepEqual(mine(), []);
});

test('the words on these tabs and in what they ask the figures to draw', () => {
  const win = load(['core.js', 'draw.js', 'ui.js', 'solid.js', 'section.js', 'door.js', 'latch.js', 'deadbolt.js']);
  const all = [];
  const walk = v => { if (Array.isArray(v) && v.length === 2 && v.every(x => typeof x === 'string')) all.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
  walk(win.LatchLatchTab.TEXT);
  const B = win.LatchDeadboltTab.TEXT;
  walk(Object.assign({}, B, { diagram: null }));
  // The diagram has lines: [[Japanese lines], [English lines]].
  for (const v of Object.values(B.diagram)) all.push(Array.isArray(v[0]) ? [v[0].join(''), v[1].join(' ')] : v);
  assert.ok(all.length > 80);
  // Split in two: this word is kept out of the published files as well, not
  // only off the screen.
  const model = '模' + '型';
  const banned = ['効く', '走る', '照合', '突き合わせ', '断定', '構図', '落とし穴', '潰す', 'おすすめ', model, 'ハンドルを回', 'ハンドルが回', 'ばね',
    '境目', '丁番', '目の印', '三角', '受け座', '戸当り', 'ひねる', '下げる', '正規', '不正', '在室', 'ドア',
    '赤', '青', '緑', '橙', 'オレンジ', '金色', '黄色', '紫', '真鍮'];
  for (const [ja, en] of all) {
    const j = plain(ja);
    // 「ドア」 only in the name of a tab, written 「…」タブ.
    const untabbed = j.replace(/「(?:ドアまわり|トイレのドア)」タブ/g, '');
    for (const w of banned) assert.equal((w === 'ドア' ? untabbed : j).includes(w), false, w + ' in ' + j);
    assert.doesNotMatch(j.replace(/戸枠/g, ''), /枠/, j);
    // 室内側・室外側 on these tabs (内側 and 外側 belong to the toilet door).
    assert.doesNotMatch(j, /(?<!室)(内側|外側)/, j);
    assert.doesNotMatch(j, /[ぁ-んァ-ヶ一-龠々ー][ \u00a0\u3000]+[A-Za-z0-9]|[A-Za-z0-9][ \u00a0\u3000]+[ぁ-んァ-ヶ一-龠々ー]/, j);
    assert.doesNotMatch(en, /[ぁ-んァ-ヶ一-龠々ー、。「」（）]/, en);
    assert.doesNotMatch(en, /\b(red|blue|green|orange|golden|gold|yellow|purple|brass)\b|Latchbolt|Hookbolt|duplicate key/i, en);
  }
});

test('the folds: the lines of the 3D view (from solid.js) first, then those of the sections, each mark once', () => {
  for (const withSolid of [true, false]) {
    const page = boot({ lang: 'ja', reduce: true, inject: win => { if (!withSolid) win.LatchSolid = undefined; } });
    const S = page.window.LatchSolid;
    for (const tab of ['latch', 'deadbolt']) {
      const lines = page.need(tab + '-legend').querySelectorAll('li').map(li => li.textContent);
      const first = withSolid ? copy(S.LEGEND.map(l => l.text[0])) : [];
      assert.deepEqual(lines.slice(0, first.length), first, tab);
      for (const word of ['錠箱', 'ラッチボルトの斜面', '連動部（中は省略）']) assert.equal(lines.filter(l => l.endsWith('：' + word)).length, 1, tab + ' ' + word);
      for (const word of ['斜線：戸枠', '濃い斜線：戸当たり', '扉の切り口', 'フロントと受座', '実線の白い箱：箱受', '軸の切り口', '当たった所', '扉が閉まる向き']) assert.ok(lines.some(l => l.includes(word)), tab + ' ' + word);
      // The hub: the pale gray box round a spindle in the sections (and,
      // with the 3D view, the round part in it), named in the legend.
      assert.ok(lines.includes('淡い灰色の四角：軸を受ける部品（ハブ）'), tab);
      assert.equal(lines.includes('淡い灰色の丸い筒：軸を受ける部品（ハブ）'), withSolid, tab);
      // The arrows by the key in the strip: only the tab with the key, with a
      // sample of both arrows (not the arrow on a bolt).
      assert.equal(lines.includes('鍵のまわりの矢印：鍵を差し込む向きと回す向き'), tab === 'deadbolt', tab);
      if (tab === 'deadbolt') {
        const line = page.window.LatchDeadboltTab.TEXT.legend.find(l => l.text[0].startsWith('鍵のまわりの矢印'));
        assert.equal(line.swatch, 'key-move');
        assert.ok(page.window.LatchUI.SWATCHES.includes('key-move'));
        assert.match(page.window.LatchUI.swatch('key-move'), /<polygon [^>]+\/><path d="M[^"]+ A [^"]+"/);
      }
      const simple = page.need(tab + '-simplified').querySelectorAll('li').map(li => li.textContent);
      assert.equal(simple.includes('立体の図は外開きの扉の錠で、レバーハンドルとサムターンのつまみの形は描いていない'), withSolid, tab);
      assert.ok(simple.includes('扉が閉まる動きは、蝶番のまわりの回転を省いて平行移動で描いた'), tab);
      // 「デッドボルト」 only: locks that lock with the latch bolt alone (as
      // the privacy lock does), with a link to 座学11; and the key of the
      // strip, drawn at a slant, and what it leaves out.
      const latchOnly = '「トイレのドア」タブの表示錠のように、室外側のハンドルを動かなくして、ラッチボルトだけで施錠する錠もある（守りの話は座学11〜15）';
      // (Card 3 turns its key back with the deadbolt and draws it out.)
      const slant = '操作部の図では、差し込む向きがわかるように鍵だけを左上から見た斜めの形で描き（鍵は扉の面に垂直に差し込む）、回した鍵だけを縦に戻す所（デッドボルトは動かさない）は描いていない';
      assert.equal(simple.includes(latchOnly), tab === 'deadbolt', tab);
      assert.equal(simple.includes(slant), tab === 'deadbolt', tab);
      if (tab === 'deadbolt') {
        const link = page.need('deadbolt-simplified').querySelector('a[data-lesson]');
        assert.equal(link.getAttribute('data-lesson'), '11');
        assert.equal(link.textContent, '座学11〜15');
      }
    }
    assert.deepEqual(copy(page.errors).filter(e => /^\[(latch|deadbolt)\]/.test(e)), []);
  }
});

test('cards 5 and 6 of the Latch bolt tab: the figures say what they show before the button, and after it', () => {
  for (const lang of ['ja', 'en']) {
    const { page, rec } = open({ lang, hash: '#latch' });
    const start = { swing: ['内開きの扉と外開きの扉が、どちらも開いています。', 'The door that opens inward and the door that opens outward both stand open.'],
      reversed: ['ラッチボルトを正しい向きに付けた扉と逆向きに付けた扉が、どちらも開いています。', 'The door with the latch bolt fitted the right way and the door with it fitted backward both stand open.'] };
    for (const key of ['swing', 'reversed']) {
      const figure = rec.last('latch-' + key + '-section');
      assert.equal(figure.desc, start[key][lang === 'ja' ? 0 : 1], lang + ' ' + key);
      page.click('latch-' + key + '-go');
      page.settle();
      const after = rec.last('latch-' + key + '-section').desc;
      assert.ok(after && after !== start[key][lang === 'ja' ? 0 : 1], lang + ' ' + key + ' after');
      assert.equal(after, page.text('latch-' + key + '-result-text'));
    }
    assert.deepEqual(copy(page.errors), []);
  }
});

// ---- Marks in the figures (D4, L6).

test('card 4 (deadbolt): once the latch bolt is in, the deadbolt in the strike gets a circle and ここで止まったまま, which stay to the end', () => {
  const { page, rec } = open({ hash: '#deadbolt', reduce: false });
  const held = o => o.rows.map(r => Boolean(r.marks.held));
  assert.deepEqual(held(rec.last('deadbolt-handle-section')), [false, false]);
  const mark = rec.calls.length;
  page.click('deadbolt-handle-go');
  page.settle();
  const seen = rec.since(mark, 'deadbolt-handle-section');
  // Not while the lever handle goes down; on from the moment the latch bolt is in.
  const first = seen.findIndex(o => o.rows[1].marks.held);
  assert.ok(first > 0, 'the mark comes in during the movement');
  assert.ok(seen.slice(0, first).every(o => o.rows[0].latch > 0), 'not before the latch bolt is in');
  assert.ok(seen.slice(first).every(o => o.rows[1].marks.held && !o.rows[0].marks.held));
  assert.deepEqual(held(rec.last('deadbolt-handle-section')), [false, true]);
  // The scene of the middle of the movement shows it too; the other cards never.
  const scene = open({ hash: '#deadbolted-handle' });
  assert.deepEqual(held(scene.rec.last('deadbolt-handle-section')), [false, true]);
  for (const key of ['thumbturn', 'keys', 'thrown']) assert.deepEqual(held(scene.rec.last('deadbolt-' + key + '-section')), [false, false], key);
  // The legend names the mark. ここで止まる is left to a bolt that moves
  // and stops (the hook of 「鎌デッドボルト」), never said of this deadbolt.
  assert.ok(page.need('deadbolt-legend').textContent.includes('丸と「ここで止まったまま」：受座に入ったまま扉を止め続けているデッドボルト'));
  assert.equal(page.need('panel-deadbolt').textContent.includes('「ここで止まる」'), false);
  assert.equal(page.need('panel-hook').textContent.includes('「ここで止まる」'), true);
  const en = open({ lang: 'en', hash: '#deadbolt' });
  assert.ok(en.page.need('deadbolt-legend').textContent.includes('Circle and “Still held here”: the deadbolt that stays in the strike and keeps holding the door'));
  assert.equal(en.page.need('panel-deadbolt').textContent.includes('“Stops here”'), false);
  assert.equal(en.page.need('panel-hook').textContent.includes('“Stops here”'), true);
  assert.deepEqual(copy(page.errors.concat(scene.page.errors, en.page.errors)), []);
});

test('card 6 (latch): the backward door gets the tag 閉まらない, the pair of 仮締まり on the door fitted the right way', () => {
  const { page, rec } = open({ hash: '#latch-reversed' });
  const o = rec.last('latch-reversed-section');
  assert.deepEqual(o.rows.map(r => (r.marks.tags || []).map(t => t.text)), [['仮締まり'], ['閉まらない']]);
  assert.equal(o.rows[1].marks.hit, 'strike');
  // Before the button: no tags.
  page.click('latch-reversed-go');
  assert.deepEqual(rec.last('latch-reversed-section').rows.map(r => (r.marks.tags || []).length), [0, 0]);
  const en = open({ lang: 'en', hash: '#latch-reversed' });
  assert.deepEqual(en.rec.last('latch-reversed-section').rows.map(r => (r.marks.tags || []).map(t => t.text)), [['Latched'], ['Does not close']]);
  assert.deepEqual(copy(page.errors.concat(en.page.errors)), []);
});

test('F7: on 本締まり, operating the handle loops back to 本締まり (an arc with a polygon head, no marker), named, with the note that the door stays shut; the loops stand off the box as the straight arrows do', () => {
  const win = load(['core.js', 'draw.js', 'ui.js', 'solid.js', 'section.js', 'door.js', 'latch.js', 'deadbolt.js']);
  const B = win.LatchDeadboltTab;
  assert.equal(B.LOOP_GAP, 2);
  for (const lang of ['ja', 'en']) {
    const svg = svgIn(win, 'states-loop-' + lang);
    win.LatchDeadboltTab.drawStates(svg, { lang, current: 'deadbolted' });
    assert.equal(svg.querySelectorAll('marker').length, 0);
    const loop = svg.querySelector('[data-part="op-handle-deadbolted"]');
    assert.ok(loop.querySelector('path') && loop.querySelectorAll('polygon').length === 1);
    // Under 本締まり, as the loop of the wrong key, and left of it.
    const box = svg.querySelector('[data-state="deadbolted"] rect');
    const bottom = Number(box.getAttribute('y')) + Number(box.getAttribute('height'));
    const start = d => d.getAttribute('d').match(/-?[\d.]+/g).map(Number);
    const p = start(loop.querySelector('path')), q = start(svg.querySelector('[data-part="op-wrong-key"] path'));
    // Both start 2 below the box, as the straight arrow into 本締まり stops 2
    // short of it; the tips of their heads too.
    const gap = B.LOOP_GAP;
    assert.ok(Math.abs(p[1] - bottom - gap) < 0.01 && Math.abs(q[1] - bottom - gap) < 0.01);
    const lock = svg.querySelector('polygon[data-part="op-lock"]').getAttribute('points').split(' ').map(t => t.split(',').map(Number));
    assert.ok(Math.abs(Math.max(...lock.map(t => t[1])) - (Number(box.getAttribute('y')) - gap)) < 0.01, JSON.stringify(lock));
    for (const part of ['op-wrong-key', 'op-handle-deadbolted']) {
      const head = svg.querySelector('[data-part="' + part + '"] polygon').getAttribute('points').split(' ').map(t => t.split(',').map(Number));
      assert.ok(Math.abs(Math.min(...head.map(t => t[1])) - (bottom + gap)) < 0.05, part);
    }
    // Their names follow them down (under the loops).
    const y = part => Number(svg.querySelector('[data-part="' + part + '"] text').getAttribute('y'));
    assert.ok(y('op-wrong-key-label') > bottom + gap + 18 && y('op-handle-deadbolted-label') > bottom + gap + 18);
    assert.ok(Math.max(p[0], p.at(-2)) < Math.min(q[0], q.at(-2)), 'the loop of the handle is left of the loop of the wrong key');
    const words = part => svg.querySelectorAll('[data-part="' + part + '"] text').map(t => t.textContent);
    assert.deepEqual(words('op-handle-deadbolted-label'), lang === 'ja' ? ['ハンドルを操作する'] : ['Operate the handle']);
    assert.deepEqual(words('op-handle-deadbolted-note'), lang === 'ja' ? ['ラッチボルトは引き込まれても', '扉は開かない'] : ['The latch bolt goes in,', 'but the door stays shut']);
    // Every text inside the figure, as high as the tab says.
    const h = Number(svg.getAttribute('viewBox').split(' ')[3]);
    assert.equal(h, B.VIEW.h);
    for (const t of svg.querySelectorAll('text')) assert.ok(Number(t.getAttribute('y')) < h - 4, t.textContent);
  }
});

test('開錠と解錠: the help, 座学06 and the fold of 「デッドボルト」 say the same about makers’ manuals, without saying how often', () => {
  const page = boot({ lang: 'ja', hash: '#lock-states' });
  // At the head: how others write it (without 多い: no source says how
  // often), the name of a law (not named), then that this tool's use is its own.
  const sentence = 'メーカーの説明書などには、合う鍵で外すことも「解錠」と書いたものがあります。法律の名前には、合う鍵によらずに外す側に「開錠」を使う例もあります。次の書き分けは、このツールの中だけの約束です。';
  assert.ok(page.need('deadbolt-states').textContent.includes(sentence));
  assert.ok(page.need('card-theory-06').textContent.replace(/\s+/g, '').includes(sentence));
  page.click('help-open');
  assert.ok(page.need('help').textContent.includes(sentence));
  for (const s of [read('app.js'), read('learn.js'), read('deadbolt.js')]) assert.doesNotMatch(s, /書くことが多く|manuals often/);
  assert.deepEqual(copy(page.errors), []);
});

test('deadbolt card 6: under its result, slamming a door with the deadbolt out is said as a risk (おそれ), not as a fact', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, reduce: true, hash: '#deadbolt-thrown-close' });
    // (The first line, under the frame, names the rows of the section.)
    const notes = page.need('card-deadbolt-thrown').querySelectorAll(':scope > .note').map(n => n.textContent);
    assert.equal(notes.length, 2);
    assert.equal(notes[1], lang === 'ja'
      ? 'デッドボルトを出したまま勢いよく閉めると、デッドボルトや受座、戸枠を傷めるおそれがあります。'
      : 'Slamming a door with the deadbolt out could damage the deadbolt, the strike or the door frame.');
    // Right under the result, before nothing else of the card.
    const kids = page.need('card-deadbolt-thrown').children.map(n => n.className.split(' ')[0]);
    assert.equal(kids[kids.indexOf('result') + 1], 'note');
    assert.deepEqual(copy(page.errors), []);
  }
});

test('deadbolt card 6: the ring where the deadbolt hits the frame has ここで当たる, as on the door stop of 「ドアまわり」 3; no leader crosses another', () => {
  const num = (el, a) => Number(el.getAttribute(a));
  const segs = svg => {
    const out = [];
    svg.querySelectorAll('[data-part$="-label"], [data-part="hit-words"]').forEach(g => {
      const l = g.querySelectorAll('line').find(x => x.getAttribute('stroke') !== '#ffffff');
      if (l) out.push([g.getAttribute('data-part'), [num(l, 'x1'), num(l, 'y1')], [num(l, 'x2'), num(l, 'y2')]]);
    });
    return out;
  };
  const cross = (a, b, c, d) => {
    const s = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    return s(a, b, c) * s(a, b, d) < 0 && s(c, d, a) * s(c, d, b) < 0;
  };
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#deadbolt-thrown-close', reduce: true });
    const svg = page.need('deadbolt-thrown-section');
    const ring = svg.querySelector('[data-part="hit"]'), words = svg.querySelector('[data-part="hit-words"]');
    assert.equal(ring.getAttribute('data-hit'), 'frame', lang);
    assert.equal(words.querySelector('text').textContent, lang === 'ja' ? 'ここで当たる' : 'It hits here');
    // Its words have the size of the names, on a white card, right of the
    // ring; its leader ends on the ring.
    const name = svg.querySelector('[data-part="deadbolt-label"] text');
    assert.equal(words.querySelector('text').getAttribute('font-size'), name.getAttribute('font-size'));
    assert.ok(words.querySelector('[data-part="hit-card"]'));
    const [, from, to] = segs(svg).find(s => s[0] === 'hit-words');
    const r = Math.hypot(to[0] - num(ring, 'cx'), to[1] - num(ring, 'cy'));
    assert.ok(Math.abs(r - num(ring, 'r')) < 0.5, lang + ' ' + r);
    assert.ok(from[0] > num(ring, 'cx'), lang);
    // The name of the deadbolt points into the door, left of the ring.
    const dot = svg.querySelector('[data-part="deadbolt-label"] circle');
    assert.ok(num(dot, 'cx') < num(ring, 'cx') - num(ring, 'r'), lang);
    const all = segs(svg);
    for (let i = 0; i < all.length; i += 1) for (let j = i + 1; j < all.length; j += 1) assert.ok(!cross(all[i][1], all[i][2], all[j][1], all[j][2]), lang + ' ' + all[i][0] + ' / ' + all[j][0]);
    // Before the door reaches the frame: no ring, no words.
    page.hash('#deadbolt-thrown-start');
    assert.equal(page.need('deadbolt-thrown-section').querySelector('[data-part="hit-words"]'), null);
    page.hash('#deadbolt');
    assert.ok(page.need('deadbolt-legend').textContent.includes(lang === 'ja' ? '太い輪と「ここで当たる」：デッドボルトが戸枠に当たった所' : 'Thick ring and “It hits here”: where the deadbolt hits the door frame'));
    assert.deepEqual(copy(page.errors), []);
  }
});

test('「真上から」 and the sections: under the result of card 1, a fixed line says the view 「真上から」 is that of cards 3 to 6, with a link to 3, in every view; card 3 links back', () => {
  for (const lang of ['ja', 'en']) {
    for (const [tab, start] of [['latch', 'latch-close-start'], ['deadbolt', 'deadbolt-thumbturn-start']]) {
      const page = boot({ lang, hash: '#' + tab + '-solid-top', reduce: true });
      const note = page.need(tab + '-solid-top-note');
      assert.equal(note.textContent.startsWith(lang === 'ja' ? '「真上から」の向きは、3〜6の断面図と同じ向きです（上が室外側）。' : '“From above” is the same view as the sections in cards 3 to 6 (with the outside at the top). '), true, note.textContent);
      // Right under the result of card 1.
      assert.equal(page.need(tab + '-solid-result').nextElementSibling === note, true, lang + ' ' + tab);
      const link = note.querySelector('a[data-scene]');
      assert.equal(link.getAttribute('data-scene'), start);
      assert.equal(link.textContent, lang === 'ja' ? '3の断面図を見る' : 'See the section in card 3');
      // The same line in the other views (it names the view it is about):
      // nothing marks it as shown or hidden.
      for (const view of ['oblique', 'faceplate', 'room', 'top']) {
        page.click(tab + '-solid-btn-' + view);
        assert.equal(page.need(tab + '-solid-top-note') === note, true, view);
        assert.equal(note.className, 'note solid-top-note', view);
        assert.equal(note.textContent.includes(lang === 'ja' ? '3〜6の断面図と同じ向き' : 'the sections in cards 3 to 6'), true, view);
      }
      // The link opens card 3 in its first state, with the way back to 1.
      page.document._fire(link, 'click', { button: 0 });
      page.settle();
      assert.equal(page.location.hash, '#' + start);
      assert.equal(page.active.id, 'card-' + start.replace(/-start$/, '') + '-head');
      const back = page.need('scene-back');
      assert.equal(back.textContent, lang === 'ja' ? '← 1に戻る' : '← Back to 1');
      assert.equal(page.need('card-' + start.replace(/-start$/, '') + '-head').nextElementSibling === back, true);
      // Card 3 (only) says the same under its frame, with a link to 1.
      const key = start.replace(/^[a-z]+-/, '').replace(/-start$/, '');
      const view = page.need(tab + '-' + key + '-view');
      assert.ok(view.textContent.includes(lang === 'ja' ? 'この断面図は、1の立体の図の「真上から」と同じ向きです。' : 'It is the same view as “From above” in the 3D drawing of card 1.'), view.textContent);
      assert.equal(view.querySelector('a[data-scene]').getAttribute('data-scene'), tab + '-solid-top');
      const other = tab === 'latch' ? 'latch-handle-view' : 'deadbolt-handle-view';
      assert.equal(page.need(other).querySelector('a'), null, other);
      // The way back: the browser goes back to card 1.
      page.document._fire(back, 'click', { button: 0 });
      page.settle();
      assert.equal(page.$('scene-back'), null);
      assert.deepEqual(copy(page.errors), []);
    }
  }
});
