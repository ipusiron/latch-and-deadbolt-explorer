'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot, copy, textOf, read } = require('./harness.cjs');
const C = require('../core.js');

const pad = n => String(n).padStart(2, '0');
const NUMBERS = Array.from({ length: 21 }, (_, i) => pad(i + 1));
// The titles of the 21 cards and the chapters, as the specification names them.
const TITLES = ['扉と戸枠をまたぐ棒', '扉まわりの部品の名前', '外開き・内開きと開き勝手', 'ラッチボルトとデッドボルト', '斜面の向きと内開き・外開き',
  '仮締まり・本締まりと3つの状態', '鎌デッドボルトの3つの場面', '引き戸の錠の名前', 'トイレの錠と非常解錠', '斜面に沿って押し込まれる理由',
  'デッドラッチの仕組みと呼び名', 'デッドラッチの4通り', 'ラッチボルト・デッドラッチ・デッドボルトを比べる', '受座の穴に左右される守りと点検', '戸当たりと隙間の覆い',
  '鍵とサムターンと、玄関の錠を狙う手口', '防犯建物部品と鎌デッドボルト', '自動で施錠する錠と閉め出し', '自宅の扉で目で見る点', '玄関の錠のシリンダーと関連ツール', 'この図と参考資料'];
const CHAPTERS = [['扉と戸枠', 3], ['ラッチボルトとデッドボルト', 3], ['鎌デッドボルトと引き戸', 2], ['トイレの扉', 2], ['デッドラッチと取り付けの守り', 5], ['玄関の錠と自宅の扉', 6]];
const FIGURE_SCENES = { 'deadlatch-four': ['12', 'learn-grid-12'], 'deadlatch-pressed-push': ['12', 'learn-12-pressed-side'], 'strike-three': ['14', 'learn-grid-14'],
  'strike-fit-push': ['14', 'learn-14-fit'], 'strike-large-push': ['14', 'learn-14-large'], 'strike-offset-push': ['14', 'learn-14-offset'], 'door-stop': ['15', 'learn-15-stop'] };

// The figures drawn by other modules are recorded instead (with a frame
// drawn in their place), so these tests do not depend on those drawings.
function recorder(calls) {
  return win => {
    const D = win.LatchDiagrams;
    const stand = (owner, name) => (svg, opts) => { calls.push({ owner, name, id: svg.getAttribute('id'), opts: JSON.parse(JSON.stringify(opts)) }); D.placeholder(svg, { lang: opts.lang, title: opts.title }); };
    win.LatchSection = Object.assign({}, win.LatchSection, { draw: stand('section', 'draw') });
    win.LatchDoorTab = Object.assign({}, win.LatchDoorTab, { drawHanding: stand('door', 'drawHanding') });
    win.LatchDeadboltTab = Object.assign({}, win.LatchDeadboltTab, { drawStates: stand('deadbolt', 'drawStates') });
    win.LatchHookTab = Object.assign({}, win.LatchHookTab, { drawSide: stand('hook', 'drawSide'), drawPlan: stand('hook', 'drawPlan') });
    win.LatchToiletTab = Object.assign({}, win.LatchToiletTab, { drawFaces: stand('toilet', 'drawFaces') });
  };
}
function learnPage(lang, extra) {
  const calls = [];
  const page = boot(Object.assign({ lang, inject: recorder(calls) }, extra || {}));
  page.calls = calls;
  return page;
}
const visibleBacks = page => NUMBERS.filter(n => page.visible('card-theory-' + n + '-back'));

for (const lang of ['ja', 'en']) {
  test('座学: 21 cards in 6 chapters, numbered 01 to 21, each with a hidden way back (' + lang + ')', () => {
    const page = learnPage(lang);
    page.click('tab-learn');
    assert.deepEqual(copy(page.errors), []);
    const doc = page.document;
    const panel = page.need('panel-learn');
    assert.equal(panel.firstElementChild.className, 'tab-guide');
    assert.equal(panel.firstElementChild.textContent, lang === 'ja' ? '21枚のカードで、扉と錠の仕組みを順に確かめます。' : 'Go through how doors and locks work in 21 cards.');
    const cards = doc.querySelectorAll('#panel-learn article.card');
    assert.deepEqual(cards.map(c => c.id), NUMBERS.map(n => 'card-theory-' + n));
    cards.forEach((card, i) => {
      assert.equal(card.querySelector('.num').textContent, NUMBERS[i]);
      // Hidden, it points to the tab; shown, to where it goes back.
      const back = page.need('card-theory-' + NUMBERS[i] + '-back');
      assert.equal(back.getAttribute('href'), '#learn');
      assert.equal(page.visible(back.id), false);
      // The way back sits right under the heading.
      assert.equal(back.previousSibling.id, card.id + '-head');
    });
    const groups = doc.querySelectorAll('#panel-learn section.group');
    assert.deepEqual(groups.map(g => g.id), CHAPTERS.map((_, i) => 'learn-g' + (i + 1)));
    assert.deepEqual(groups.map(g => g.querySelectorAll('article.card').length), CHAPTERS.map(c => c[1]));
    if (lang === 'ja') {
      assert.deepEqual(cards.map(c => c.querySelector('.card-title').textContent), TITLES);
      assert.deepEqual(groups.map(g => g.querySelector('.group-title').textContent), CHAPTERS.map(c => c[0]));
    }
    // The Japanese headings break only at the marked places.
    if (lang === 'ja') assert.ok(cards.every(c => c.querySelector('.card-title').querySelectorAll('wbr').length >= 1));
    assert.deepEqual(copy(page.writes), []);
  });
}

test('the figures are drawn when the tab is first shown, again after a change of language, each with its own name', () => {
  const page = learnPage('ja');
  const L = page.window.LatchLearnTab;
  const all = Object.keys(L.FIGURES).flatMap(n => L.FIGURES[n].map(f => [n, f]));
  assert.equal(all.length, 23);
  // Not drawn while another tab is shown.
  for (const [, f] of all) assert.equal(page.need(f.id).childNodes.length, 0, f.id);
  page.click('tab-learn');
  const names = [];
  for (const [n, f] of all) {
    const svg = page.need(f.id);
    assert.equal(svg.getAttribute('data-figure'), f.name);
    assert.ok(svg.closest('#card-theory-' + n), f.id + ' is in card ' + n);
    assert.ok(svg.querySelector('title').textContent, f.id);
    names.push(f.name);
  }
  assert.equal(new Set(names).size, names.length);
  assert.equal(page.need('learn-01-gate').querySelector('title').textContent, '門の閂');
  page.click('language');
  assert.equal(page.need('learn-01-gate').querySelector('title').textContent, 'A gate bolt');
  assert.equal(page.need('learn-01-door').querySelector('title').textContent, 'A front door bolt (from above)');
  assert.deepEqual(copy(page.errors), []);
});

test('grids and pairs: card 01 two figures, 03 four, 07 two columns, 12 four and 14 three', () => {
  const page = learnPage('ja');
  page.click('tab-learn');
  const stages = id => page.need(id).querySelectorAll('svg.figure').length;
  assert.equal(stages('learn-grid-01'), 2);
  assert.equal(stages('learn-grid-03'), 4);
  assert.equal(stages('learn-grid-12'), 4);
  assert.equal(stages('learn-grid-14'), 3);
  for (const id of ['learn-grid-01', 'learn-grid-03', 'learn-grid-12', 'learn-grid-14']) assert.ok(page.need(id).querySelector('.stage-grid'), id);
  const pair = page.need('card-theory-07').querySelectorAll('.pair-item');
  assert.deepEqual(pair.map(p => p.querySelector('.pair-title').textContent), ['まっすぐなデッドボルト', '鎌デッドボルト']);
  assert.deepEqual(pair.map(p => p.querySelector('svg').id), ['learn-07-straight', 'learn-07-hook']);
});

test('card 01: the gate and the door, drawn here, named in the figure, no marker, text of 16 units or more', () => {
  for (const lang of ['ja', 'en']) {
    const page = learnPage(lang);
    page.click('tab-learn');
    for (const id of ['learn-01-gate', 'learn-01-door']) {
      const svg = page.need(id);
      assert.equal(svg.getAttribute('viewBox'), '0 0 360 290');
      assert.equal(svg.querySelector('marker'), null);
      // Printed in a grid at 292px, 7pt needs 12.9 × 360 / 292 = 15.9 units.
      for (const t of svg.querySelectorAll('text')) assert.ok(Number(t.getAttribute('font-size')) >= 16, id + ': ' + t.textContent);
      // Every name sits on a white edging, so it reads over the patterns.
      for (const t of svg.querySelectorAll('[data-name] text')) assert.equal(t.getAttribute('stroke'), '#ffffff');
    }
    const parts = id => page.need(id).querySelectorAll('[data-part]').map(n => n.getAttribute('data-part'));
    for (const part of ['gate', 'post', 'bolt', 'bracket', 'ground', 'gate-label', 'post-label', 'bolt-label', 'boundary-label']) assert.ok(parts('learn-01-gate').includes(part), part);
    for (const part of ['door', 'frame', 'door-stop', 'faceplate', 'strike', 'bolt', 'door-label', 'frame-label', 'strike-label', 'bolt-label', 'boundary-label']) assert.ok(parts('learn-01-door').includes(part), part);
    // The door figure says which side is outside and which is the room.
    const door = page.need('learn-01-door');
    assert.equal(door.querySelector('[data-side="outside"]').textContent, lang === 'ja' ? '室外側' : 'Outside');
    assert.equal(door.querySelector('[data-side="room"]').textContent, lang === 'ja' ? '室内側' : 'Room side');
    // The door (wood) and the frame (hatch) are told apart by their patterns.
    const fill = sel => door.querySelector(sel).getAttribute('fill');
    assert.match(fill('[data-part="door"]'), /pattern-wood/);
    assert.match(fill('[data-part="frame"]'), /pattern-hatch/);
    // The bolt crosses the boundary: it starts in the door and ends in the frame.
    const bolt = door.querySelector('[data-part="bolt"]');
    const x = Number(bolt.getAttribute('x')), w = Number(bolt.getAttribute('width'));
    assert.ok(x < 206 && x + w > 218);
  }
});

test('the figures of other modules get the states of the specification (LatchCore decides cards 12 and 14)', () => {
  const page = learnPage('ja');
  page.click('tab-learn');
  assert.deepEqual(copy(page.errors), []);
  const calls = page.calls;
  const by = id => calls.filter(c => c.id === id);
  const one = id => { const list = by(id); assert.equal(list.length, 1, id); return list[0]; };
  // 02: the two rows of an outswing door, every name.
  const edge = one('learn-02-edge');
  assert.equal(edge.owner, 'section');
  assert.equal(edge.opts.view, 'edge');
  assert.equal(edge.opts.names, 'all');
  assert.deepEqual(edge.opts.rows.map(r => [r.cut, r.swing]), [['latch', 'out'], ['deadbolt', 'out']]);
  // 03: the four plans from the pull side; only the front door example says so.
  const plans = ['out-right', 'out-left', 'in-right', 'in-left'].map(k => one('learn-03-' + k));
  assert.deepEqual(plans.map(c => [c.name, c.opts.swing, c.opts.hinge, c.opts.view]),
    [['drawHanding', 'out', 'right', 'pull'], ['drawHanding', 'out', 'left', 'pull'], ['drawHanding', 'in', 'right', 'pull'], ['drawHanding', 'in', 'left', 'pull']]);
  assert.deepEqual(plans.map(c => c.opts.title), ['外開き・右勝手（このツールの玄関の例）', '外開き・左勝手', '内開き・右勝手', '内開き・左勝手']);
  // 05: inswing above, outswing below, both with the closing arrow.
  const bevel = one('learn-05-swing');
  assert.deepEqual(bevel.opts.rows.map(r => [r.swing, r.cut, r.mount, r.marks.closing]), [['in', 'latch', 'correct', true], ['out', 'latch', 'correct', true]]);
  // 06: the state diagram without a current state.
  const states = one('learn-06-states');
  assert.equal(states.name, 'drawStates');
  assert.equal(states.opts.current, null);
  // 07: the same pull on both columns of a single sliding door.
  const sides = ['straight', 'hook'].map(b => one('learn-07-' + b));
  assert.deepEqual(sides.map(c => [c.name, c.opts.bolt, c.opts.door, c.opts.thrown, c.opts.gap]), [['drawSide', 'straight', 'sliding', 1, C.HOOK.pull], ['drawSide', 'hook', 'sliding', 1, C.HOOK.pull]]);
  assert.deepEqual(sides.map(c => c.opts.title), ['まっすぐなデッドボルト', '鎌デッドボルト']);
  assert.ok(C.hookBolt('straight', 'sliding', C.HOOK.pull).out && C.hookBolt('hook', 'sliding', C.HOOK.pull).stopped);
  // 08 and 09.
  assert.deepEqual([one('learn-08-plan').name, one('learn-08-plan').opts.view], ['drawPlan', 'whole']);
  assert.deepEqual([one('learn-09-faces').name, one('learn-09-faces').opts.side, one('learn-09-faces').opts.release], ['drawFaces', 'both', 'both']);
  // 10: the bevel of a shut inswing door, pushed by the plate.
  const push = one('learn-10-push');
  assert.equal(push.opts.title, '斜面に力がかかる（内開きの扉）');
  assert.equal(push.opts.view, 'latch');
  assert.deepEqual([push.opts.rows[0].swing, push.opts.rows[0].gap, push.opts.rows[0].marks.force], ['in', 0, 'side']);
  // 11: the door open (no frame), so the guard pin is free (out), and no force.
  const open = one('learn-11-pin');
  assert.equal(open.opts.frame, false);
  assert.deepEqual([open.opts.rows[0].pin, open.opts.rows[0].latch, open.opts.rows[0].marks.force], ['free', 1, undefined]);
  // 12: four cases; the latch bolt stays put only when the face of the strike holds the pin in and the force is on the bevel.
  // A guard pin not held in goes in with the latch bolt, from a push and from the handle alike:
  // pushed at the bevel it is pushed in (押し込まれる), from the handle it is pulled in (引き込まれる).
  const tags = { 'pressed-side': '動かない', 'pressed-handle': '引き込まれる（ハンドルからはいつでも開く）', 'free-side': 'ガードピンといっしょに押し込まれる', 'free-handle': 'ガードピンといっしょに引き込まれる' };
  let still = 0;
  for (const [pin, force] of [['pressed', 'side'], ['pressed', 'handle'], ['free', 'side'], ['free', 'handle']]) {
    const call = one('learn-12-' + pin + '-' + force), r = call.opts.rows[0], rule = C.deadlatch(pin, force);
    // Held in: the door shut in its frame (a still figure, travel 0); not held in: the door open.
    assert.equal(call.opts.frame, pin === 'pressed');
    assert.deepEqual([call.opts.view, call.opts.travel], ['case', 0]);
    assert.equal(r.swing, 'in');
    assert.equal(r.pin, pin);
    assert.equal(r.latch, rule.latchMoves ? 0 : 1);
    assert.equal(Boolean(r.pinMoves), rule.pinMoves);
    assert.equal(r.marks.tags[0].text, tags[pin + '-' + force]);
    if (force === 'side') assert.equal(r.marks.force, 'side'); else assert.deepEqual(r.marks.link, { from: 'spindle', active: true, move: 'in' });
    assert.equal(Boolean(r.pinMoves), pin === 'free');
    if (!rule.latchMoves) still += 1;
  }
  assert.equal(still, 1);
  // 14: the three openings of the strike, shut, pushed at the bevel.
  for (const strike of C.STRIKES) {
    const call = one('learn-14-' + strike), r = call.opts.rows[0], rule = C.strikeTest(strike);
    assert.deepEqual([r.strike, r.pin, r.swing, r.gap, r.marks.force], [strike, C.strikePin(strike), 'in', 0, 'side']);
    assert.equal(r.marks.tags[0].text, rule.latchMoves ? '押し込まれる' : '動かない');
  }
  assert.equal(one('learn-14-fit').opts.rows[0].marks.tags[0].text, '動かない');
  // 15: the viewer outside and the door stop; no force at all.
  const stop = one('learn-15-stop');
  assert.equal(stop.opts.view, 'edge');
  assert.equal(stop.opts.rows[0].marks.viewer, true);
  assert.equal(stop.opts.rows[0].marks.force, undefined);
});

test('nothing of how a plate is made or brought past a door stop: the only force is a push at the bevel, drawn as a flat plate against the door edge (the face of the strike holds the guard pin in, never a finger)', () => {
  const page = learnPage('en');
  page.click('tab-learn');
  const MARKS = ['hit', 'closing', 'force', 'link', 'privacy', 'viewer', 'tags', 'pinNote', 'move', 'cause'];
  // (The other tabs draw their own sections as well: only this tab's are read.)
  for (const call of page.calls.filter(c => c.owner === 'section' && /^learn-/.test(c.id))) {
    for (const r of call.opts.rows) {
      for (const key of Object.keys(r.marks)) assert.ok(MARKS.includes(key), call.id + ': ' + key);
      if (r.marks.force !== undefined) assert.equal(r.marks.force, 'side', call.id);
      // Card 14 only: words by the tip of the guard pin, and the arrow on a
      // latch bolt that a push pulls in (no other arrow, no path). The
      // figures of the lessons are still: the plate is never drawn on its way in.
      assert.equal(r.marks.insert, undefined, call.id);
      if (r.marks.pinNote !== undefined || r.marks.move !== undefined) assert.match(call.id, /^learn-14-/);
      if (r.marks.move !== undefined) assert.ok(r.marks.move === null || r.marks.move === 'in', call.id);
      // The words of what is wrong with the opening: the two wrong openings of card 14 only.
      if (r.marks.cause) assert.match(call.id, /^learn-14-(large|offset)$/);
      assert.deepEqual(Object.keys(r).filter(k => /shim|plate|path|tool|card/i.test(k)), [], call.id);
    }
  }
  // Cards 10, 12, 14 and 15 draw no more than the plate of a push from the
  // side (15 none at all); the lesson gives it no place to go in, no size
  // and no way round a door stop (marks carry force alone, never insert).
  const forces = page.calls.filter(c => /^learn-(10|12|14|15)-/.test(c.id)).map(c => c.opts.rows[0].marks.force || 'none');
  assert.deepEqual([...new Set(forces)].sort(), ['none', 'side']);
  // No handcuffs, no shims, no crowbars anywhere in the lessons.
  const text = textOf(page.need('panel-learn').innerHTML);
  assert.doesNotMatch(text, /手錠|handcuff|シム|\bshim|バール|crowbar|型紙/i);
});

test('every lesson scene opens its card; the figure scenes mark their figure (and only it)', () => {
  const page = learnPage('ja');
  assert.deepEqual(copy(C.SCENES.learn), NUMBERS.map(n => 'theory-' + n).concat(Object.keys(FIGURE_SCENES)));
  for (const name of C.SCENES.learn) {
    page.hash('#' + name);
    assert.equal(page.attr('tab-learn', 'aria-selected'), 'true', name);
    const [card, target] = FIGURE_SCENES[name] || [name.slice(-2), null];
    assert.equal(page.scrolled.at(-1).id, 'card-theory-' + card, name);
    // A scene of one figure gives that figure the focus (its frame shows
    // which one it is); a scene of a grid of figures, the heading.
    const one = target && !/grid/.test(target);
    assert.equal(page.active.id, one ? target : 'card-theory-' + card + '-head', name);
    if (one) assert.equal(page.attr(target, 'tabindex'), '-1', name);
    const marked = page.document.querySelectorAll('.is-scene-target').map(n => n.id);
    assert.deepEqual(marked, target ? [target] : [], name);
    if (target) assert.ok(page.need(target).closest('#card-theory-' + card), name);
  }
  // A scene opened by the address when the page loads.
  const loaded = learnPage('en', { hash: '#strike-large-push' });
  assert.equal(loaded.attr('tab-learn', 'aria-selected'), 'true');
  assert.deepEqual(loaded.document.querySelectorAll('.is-scene-target').map(n => n.id), ['learn-14-large']);
  assert.ok(loaded.need('learn-14-large').querySelector('title'));
  assert.equal(loaded.need('learn-grid-14').querySelectorAll('svg.figure').length, 3);
  // Another scene: the figure marked before is no longer marked or focusable.
  page.hash('#strike-fit-push');
  page.hash('#theory-03');
  assert.equal(page.need('learn-14-fit').getAttribute('tabindex'), null);
  assert.equal(page.need('learn-14-fit').classList.contains('is-scene-target'), false);
  assert.deepEqual(copy(page.errors), []);
  assert.deepEqual(copy(loaded.errors), []);
});

test('a scene of a figure lower in its card puts that figure under the tabs (#strike-large-push on a phone)', () => {
  // The figures of card 14 lie below the bottom of the screen once the
  // card is at the top: the scene then shows the figure itself.
  const rect = node => node.id && /^learn-(14|12|15)-|^learn-grid-/.test(node.id)
    ? { left: 0, top: 900, right: 390, bottom: 1200, width: 390, height: 300, x: 0, y: 900 } : null;
  for (const [name, target] of [['strike-large-push', 'learn-14-large'], ['strike-three', 'learn-grid-14'], ['door-stop', 'learn-15-stop']]) {
    const page = learnPage('ja', { hash: '#' + name, width: 390, height: 844, rect });
    assert.equal(page.scrolled.at(-2).id, 'card-theory-' + FIGURE_SCENES[name][0], name);
    // The grid itself, or the frame (.stage) of the single figure.
    const node = page.need(target), frame = /grid/.test(target) ? node : node.parentNode;
    assert.equal(page.scrolled.at(-1).node, frame, name);
    if (!/grid/.test(target)) assert.ok(frame.classList.contains('stage'), name);
    assert.equal(page.active.id, /grid/.test(target) ? 'card-theory-14-head' : target, name);
    assert.deepEqual(copy(page.errors), [], name);
  }
  // A scene of a whole card (no figure named) does not move past its heading.
  const page = learnPage('ja', { hash: '#theory-14', width: 390, height: 844, rect });
  assert.equal(page.scrolled.at(-1).id, 'card-theory-14');
  assert.equal(page.active.id, 'card-theory-14-head');
  // The frame of the figure that has the focus shows it (base.css).
  assert.match(read('css/base.css'), /\.stage svg\.is-scene-target:focus\{outline:3px solid var\(--focus\)/);
});

test('a lesson opened from the quiz shows its way back on that card only, and the way back returns to the question', () => {
  const page = learnPage('ja');
  page.click('tab-quiz');
  page.click('quiz-opt-01-1');
  page.click('quiz-review-01');
  assert.equal(page.attr('tab-learn', 'aria-selected'), 'true');
  // The address names the card (it opens the same card when passed on).
  assert.equal(page.location.hash, '#theory-04');
  assert.deepEqual(visibleBacks(page), ['04']);
  assert.equal(page.text('card-theory-04-back'), '← 問1に戻る');
  assert.equal(page.attr('card-theory-04-back', 'href'), '#quiz');
  assert.equal(page.active.id, 'card-theory-04-head');
  assert.equal(page.scrolled.at(-1).id, 'card-theory-04');
  // The way back survives a change of language (in the other language).
  page.click('language');
  assert.deepEqual(visibleBacks(page), ['04']);
  assert.equal(page.text('card-theory-04-back'), '← Back to question 1');
  page.click('card-theory-04-back');
  assert.equal(page.attr('tab-quiz', 'aria-selected'), 'true');
  assert.equal(page.location.hash, '#quiz');
  assert.equal(page.visible('card-quiz-01'), true);
  assert.equal(page.active.id, 'card-quiz-01-head');
  assert.deepEqual(visibleBacks(page), []);
  // A scene drops the way back.
  page.click('quiz-review-01');
  assert.deepEqual(visibleBacks(page), ['04']);
  page.hash('#theory-09');
  assert.deepEqual(visibleBacks(page), []);
  assert.deepEqual(copy(page.errors), []);
  assert.deepEqual(copy(page.writes), [['latch-and-deadbolt-lang', 'en']]);
});

test('the menu of chapters, and the link to the quiz at the end of the tab', () => {
  for (const lang of ['ja', 'en']) {
    const page = learnPage(lang);
    page.click('tab-learn');
    // Under the guide, the menu only: no link to the quiz there (its tab is
    // in sight), and the line under it names no such link.
    assert.equal(page.$('learn-quiz-link'), null);
    assert.equal(page.need('learn-nav').querySelectorAll('a').length, 0);
    assert.doesNotMatch(page.text('learn-points-hint'), /確認問題20問へ|20-question quiz/);
    const options = page.need('learn-menu').querySelectorAll('option');
    assert.equal(options[0].getAttribute('disabled'), '');
    assert.deepEqual(options.slice(1).map(o => o.textContent), lang === 'ja'
      ? ['01〜03：扉と戸枠', '04〜06：ラッチボルトとデッドボルト', '07〜08：鎌デッドボルトと引き戸', '09〜10：トイレの扉', '11〜15：デッドラッチと取り付けの守り', '16〜21：玄関の錠と自宅の扉']
      : ['01–03: Doors and frames', '04–06: Latch bolts and deadbolts', '07–08: Hook bolts and sliding doors', '09–10: Toilet doors', '11–15: Deadlatches and how they are fitted', '16–21: Front door locks and your own door']);
    // The chapters under the names of the two parts.
    const groups = page.need('learn-menu').querySelectorAll('optgroup');
    assert.deepEqual(groups.map(g => g.getAttribute('label')), lang === 'ja' ? ['まず読む（座学01〜10）', 'もっと知りたい人へ（座学11〜21）'] : ['Read first (cards 01–10)', 'To learn more (cards 11–21)']);
    assert.deepEqual(groups.map(g => g.querySelectorAll('option').map(o => o.getAttribute('value'))), [['1', '2', '3', '4'], ['5', '6']]);
    // Choosing moves nothing (the arrow keys on a closed menu change the
    // choice); 移動 goes there, as a link does.
    const before = page.active, steps = page.window.history.length;
    page.input('learn-menu', '5');
    assert.equal(page.active, before);
    assert.equal(page.window.history.length, steps);
    assert.equal(page.text('learn-menu-go'), lang === 'ja' ? '移動' : 'Go');
    page.click('learn-menu-go');
    assert.equal(page.active.id, 'learn-g5-head');
    assert.equal(page.attr('learn-g5-head', 'tabindex'), '-1');
    assert.equal(page.scrolled.at(-1).id, 'learn-g5');
    page.click('learn-quiz-next');
    assert.equal(page.attr('tab-quiz', 'aria-selected'), 'true');
    assert.equal(page.location.hash, '#quiz');
    assert.equal(page.active.id, 'card-quiz-01-head');
    assert.deepEqual(copy(page.errors), []);
  }
});

test('links to related tools and references open in a new tab; the book is named by its full title', () => {
  for (const lang of ['ja', 'en']) {
    const page = learnPage(lang);
    page.click('tab-learn');
    const links = page.need('panel-learn').querySelectorAll('a[href^="http"]');
    for (const a of links) {
      assert.equal(a.getAttribute('target') + ' ' + a.getAttribute('rel'), '_blank noopener noreferrer');
      assert.ok(a.querySelector('.new-tab'));
      assert.equal(a.querySelector('.sr-only').textContent, lang === 'ja' ? '（新しいタブで開く）' : ' (opens in a new tab)');
    }
    const hrefs = id => page.need(id).querySelectorAll('a[href^="http"]').map(a => a.getAttribute('href'));
    // The tools of the series open in the language of this page.
    const q = '?lang=' + lang;
    assert.deepEqual(hrefs('card-theory-01'), ['https://ipusiron.github.io/pin-tumbler-explorer/' + q]);
    assert.deepEqual(hrefs('card-theory-19'), []);
    assert.deepEqual(hrefs('card-theory-20'), ['https://ipusiron.github.io/pin-tumbler-explorer/' + q, 'https://ipusiron.github.io/wafer-tumbler-explorer/' + q,
      'https://ipusiron.github.io/rotary-disc-tumbler-explorer/' + q, 'https://ipusiron.github.io/disc-detainer-explorer/' + q, 'https://ipusiron.github.io/master-keying-explorer/' + q]);
    const refs = hrefs('card-theory-21');
    assert.equal(refs.length, 13);
    for (const part of ['nbsspecialpublication480-22.pdf', 'latch-protection-and-security-strikes', '10374064', 'US11946285B2', 'kisha04/07/070401/02.pdf',
      'door_textbook/type', 'door_words.html', 'column_08.html', 'JP4222684B2', 'JPH1018663A', 'Crimeprevention', 'b_c_3_main.html', 'b_b_1_main.html']) {
      assert.ok(refs.some(h => h.includes(part)), part);
    }
    const book = page.need('card-theory-21').querySelector('.learn-book').textContent;
    assert.match(book, lang === 'ja' ? /^IPUSIRON『ハッカーの学校 鍵開けの教科書』データハウス、2016年/ : /^IPUSIRON: Hacker no Gakko: Kagiake no Kyokasho/);
  }
});

// Card 20: a front door lock is the bolts and the cylinder; the kinds of
// cylinder by the shape of their keys, each with the tool of the series
// that shows it. No figure, no key drawn, no word on how easy a lock is
// to open; the words of the related tools for the same parts in one line.
test('card 20: the bolts and the cylinder, five kinds by the shape of the key, each with its tool in a new tab', () => {
  const KINDS = [
    ['day133', 'ピンタンブラー錠', 'https://ipusiron.github.io/pin-tumbler-explorer/', 'Day133 Pin Tumbler Explorerで確かめる', 'Try it in Day133 Pin Tumbler Explorer'],
    ['day135', 'ディスクタンブラー錠', 'https://ipusiron.github.io/wafer-tumbler-explorer/', 'Day135 Wafer Tumbler Explorerで確かめる', 'Try it in Day135 Wafer Tumbler Explorer'],
    ['day139', 'ロータリーディスクタンブラー錠', 'https://ipusiron.github.io/rotary-disc-tumbler-explorer/', 'Day139 Rotary Disc Tumbler Explorerで確かめる', 'Try it in Day139 Rotary Disc Tumbler Explorer'],
    ['day134', 'ディスクディテイナー錠', 'https://ipusiron.github.io/disc-detainer-explorer/', 'Day134 Disc Detainer Explorerで確かめる', 'Try it in Day134 Disc Detainer Explorer'],
    ['day136', 'マスターキー（建物の鍵の仕組み）', 'https://ipusiron.github.io/master-keying-explorer/', 'Day136 Master Keying Explorerで確かめる', 'Try it in Day136 Master Keying Explorer']
  ];
  for (const lang of ['ja', 'en']) {
    const page = learnPage(lang);
    page.click('tab-learn');
    const card = page.need('card-theory-20');
    assert.equal(card.querySelector('.learn-point').textContent.replace(lang === 'ja' ? '要点' : 'Key point', ''), lang === 'ja'
      ? '玄関の錠は、扉を留める棒と鍵を差すシリンダーでできていて、シリンダーの中の仕組みは錠によって違います。'
      : 'A front door lock is made of the bolts that hold the door and the cylinder that takes the key; what is inside the cylinder differs from lock to lock.');
    // No figure (the only drawings are the marks of the links to new tabs).
    assert.equal(card.querySelectorAll('svg.figure, .stage').length, 0);
    const blocks = card.querySelectorAll('.learn-locks > li.learn-lock');
    assert.deepEqual(blocks.map(b => b.id), KINDS.map(k => 'learn-lock-' + k[0]));
    blocks.forEach((block, i) => {
      const [, name, base, ja, en] = KINDS[i];
      if (lang === 'ja') assert.equal(block.querySelector('.learn-lock-name').textContent, name);
      // The disc tumbler lock adds its names (wafer in English; flat plates, not round discs).
      const facts = lang === 'ja' ? ['鍵の形の目安', '中の仕組み'] : ['What the key looks like', 'What happens inside'];
      assert.deepEqual(block.querySelectorAll('dt').map(dt => dt.textContent), block.id === 'learn-lock-day135' ? facts.concat(lang === 'ja' ? ['呼び名'] : ['Names']) : facts);
      assert.ok(block.querySelectorAll('dd').every(dd => dd.textContent.length > 8), name);
      const links = block.querySelectorAll('a');
      assert.equal(links.length, 1);
      const a = links[0];
      assert.equal(a.getAttribute('href'), base + '?lang=' + lang);
      assert.equal(a.getAttribute('target') + ' ' + a.getAttribute('rel'), '_blank noopener noreferrer');
      assert.ok(a.classList.contains('learn-lock-link') && a.classList.contains('external'));
      // The words, the mark of a new tab, and the same read aloud.
      assert.equal(a.textContent.replace(a.querySelector('.sr-only').textContent, ''), lang === 'ja' ? ja : en);
      assert.ok(a.querySelector('svg.new-tab'));
      assert.equal(a.querySelector('.sr-only').textContent, lang === 'ja' ? '（新しいタブで開く）' : ' (opens in a new tab)');
      // In Japanese, the last word of the name and で確かめる never break apart.
      if (lang === 'ja') assert.equal(a.querySelector('.nowrap').textContent, ja.slice(ja.lastIndexOf(' ') + 1));
    });
    const text = textOf(card.innerHTML);
    if (lang === 'ja') {
      // The dimple key lock is named as a kind of pin tumbler lock.
      assert.match(text, /ディンプルキーの錠も、ピンタンブラー錠の仲間/);
      // The words of the related tools (Day139 and others) for the same parts.
      assert.match(text, /関連ツールの一部では、扉を留める棒を「かんぬき」、受座を「受け金具」、錠箱を「錠ケース」と書いています。/);
      // No claim of what is common or easy to open, no sizes.
      assert.doesNotMatch(text, /多い|代表的|開けやす|開けにく|ピッキング|mm|ミリ/);
    } else {
      assert.match(text, /Some of the related tools use other words for the same parts, such as “strike plate” for the strike\./);
      assert.doesNotMatch(text, /most |common|easy to open|hard to open|pick|mm\b/i);
    }
    assert.deepEqual(copy(page.errors), []);
  }
  // The rules of the style sheet: a block each, the link as a button 44px high.
  const css = read('css/learn.css');
  assert.match(css, /\.learn-lock\{[^}]*border:1px solid var\(--border\)/);
  assert.match(css, /\.learn-lock-link\{[^}]*border:1px solid var\(--accent\)/);
  assert.match(read('css/base.css'), /\.external\{[^}]*min-height:44px/);
});

test('the fixed lines and the points the quiz asks about are in the lessons', () => {
  const page = learnPage('ja');
  page.click('tab-learn');
  const card = n => textOf(page.need('card-theory-' + n).innerHTML);
  assert.match(card('06'), /仮締まりは空締まり ?（からじまり） ?とも呼びます。/);
  // 09: what 閉じ込め is (the handle inside always opens the door), as in card 3 of 「トイレのドア」,
  // with no example of who.
  assert.match(card('09'), /中で人が倒れたときや、中の人が自分で開けられなくなったとき（閉じ込め）に使います。/);
  assert.doesNotMatch(card('09'), /子ども/);
  // 20: the reading of 切り欠き, and plain words for the sidebar.
  assert.match(card('20'), /円盤（ディスク）の縁の切り欠き ?（きりかき） ?が合う鍵で一列にそろうと/);
  assert.match(card('20'), /棒（サイドバー）が内側へ移って内筒が回る/);
  assert.doesNotMatch(card('20'), /退いて|退く/);
  // 06: the front door lock of this tool (some locks lock with the latch bolt alone).
  assert.match(card('06'), /このツールの玄関錠では、ロック状態にあたるのは本締まりだけです。/);
  assert.match(card('04'), /本締まりの扉でハンドルを操作すると、ラッチボルトだけが引き込まれ、扉は開きません。/);
  assert.match(card('05'), /逆向きに付けると、平らな面が受座に突き当たり、扉は閉まりません。/);
  assert.match(card('07'), /ボルトが出る向きと戸が滑る向きが同じです。/);
  assert.match(card('09'), /外からハンドルを操作しても、ラッチボルトは引き込まれません。/);
  assert.match(card('10'), /ラッチボルトが斜面に沿って押し込まれて扉が開いた場合は、表示が「使用中」のまま残ります。/);
  assert.match(card('10'), /ロイディング（loiding）/);
  assert.match(card('12'), /4通りのうち、ラッチボルトが動かないのは1つだけです。/);
  // From a push and from the handle alike: 引っ込む, the word for both.
  assert.match(card('12'), /この図の錠では、押されていないガードピンは、ラッチボルトといっしょに引っ込みます。ガードピンの動きは、錠の作りによって違うことがあります。/);
  assert.match(card('14'), /錠の守りは、製品を選んだときだけでなく、取り付けたときにも決まります。/);
  assert.match(card('15'), /戸当たりがあっても、わずかな隙間は残るので、戸当たりだけで守れるわけではありません（デッドラッチやデッドボルトと組み合わせます）。/);
  assert.match(card('15'), /室外側からは隙間もラッチボルトも見えにくくなります。/);
  // 14 and 19: the opening is compared with the door open (a shut door hides the pin).
  assert.match(card('14'), /扉を開けたまま受座の穴の位置と大きさをガードピンの位置と見比べ/);
  assert.match(card('14'), /判断できないときは、管理者や、錠を取り付けた業者に相談します。/);
  assert.match(card('19'), /扉を開けたまま受座の穴とガードピンの位置を見比べて/);
  assert.doesNotMatch(card('14') + card('19'), /扉を閉めて、ガードピンが受座の面に当たっているか/);
  // Not only the opening: a gap grown between the door and the frame, or a
  // door that has sagged, leaves the guard pin out as well (14, its key
  // point, 13 and a check of 19 on the gap; no figure).
  assert.match(card('14'), /穴のほかに、扉と戸枠の隙間が広すぎるときも、デッドラッチは働きません。ガードピンが受座の面に届かず、押し込まれないためです。扉が下がったり戸枠がゆがんだりして、ガードピンが受座の穴の位置に来たときは、ガードピンが穴に入って働きません。/);
  assert.match(textOf(page.need('card-theory-14').querySelector('.learn-point').innerHTML), /受座の穴が大きすぎたりずれていたり、扉と戸枠の隙間が広がったりすると、デッドラッチは働きません。/);
  assert.equal(page.need('card-theory-14').querySelectorAll('svg.figure').length, 3);
  assert.match(card('13'), /受座の穴の大きさや位置が合わないと、ガードピンが穴に入って働かない。扉と戸枠の隙間が広すぎても、ガードピンが受座の面で押し込まれず働かない/);
  assert.match(card('13'), /受座の穴の大きさや位置、扉と戸枠の隙間しだいで働かなくなり、取り付けの出来にいちばん左右される/);
  // A shut door hides the guard pin: the check of 19 looks at the gap.
  assert.match(card('19'), /閉めたとき、扉と戸枠の隙間が広すぎないか（広すぎると、ガードピンが受座の面で押し込まれない。 ?座学14 ?）/);
  assert.doesNotMatch(card('19'), /閉めたとき、ガードピンが受座の面に当たっているか/);
  assert.ok(page.need('card-theory-19').querySelector('.learn-list a[data-lesson="14"]'));
  // 04: only this tool's lock keeps the deadbolt apart from the handle.
  assert.match(card('04'), /室内側のハンドルで、デッドボルトもいっしょに引き込む錠もあります。/);
  // 06: 合鍵 reads as a copied key; the lesson does not use it.
  assert.doesNotMatch(card('06'), /合鍵/);
  // 17: the tests are not only these two attacks.
  assert.match(card('17'), /こじ破り、受座を壊す手口など（このツールの棒に関わるもの）/);
  assert.match(card('16'), /室内側からは鍵がなくてもサムターンで開けられるように作られています。/);
  // 16: how the lock is made, not a promise (the table names attacks).
  assert.match(card('16'), /玄関の錠は、室外側からは合う鍵でしか開けられず、室内側からは鍵がなくてもサムターンで開けられるように作られています。/);
  assert.doesNotMatch(card('16'), /錠の作りの上では/);
  assert.doesNotMatch(card('16'), /鍵を持たない人は入れません|鍵を持たない人を外で止め/);
  // 13 and 14: a deadlatch holds only when the strike opening fits and the
  // face of the strike holds the guard pin in; the opening does not decide
  // it alone.
  assert.match(card('13'), /受座の穴が合っていてガードピンが受座の面で押し込まれたデッドラッチです。/);
  assert.match(card('13'), /閉めるだけで、ガードピンの守りも掛かる。受座の穴が合っていて、扉を閉めるとガードピンが受座の面で押し込まれれば、斜面を押されても開かない/);
  assert.match(card('14'), /デッドラッチが働くかどうかは、戸枠に付けた受座の穴に大きく左右されます。穴の大きさと位置が合っていて、扉を閉めたときにガードピンが受座の面で押し込まれていれば、斜面を押されてもラッチボルトは動きません。/);
  assert.doesNotMatch(card('13') + card('14'), /受座の穴で決まります|掛け忘れが起きず、(横から|斜面を)押されても開かない/);
  // A latch bolt that does not move is never said to be 押し込んでも動かない
  // (pushed in and yet not moving).
  assert.doesNotMatch(['10', '11', '12', '13', '14'].map(card).join(''), /押し込んでも(動か|開か)|押し込まれても(動か|開か)/);
  assert.match(card('14'), /調べた建物では毎回/);
  // 19: what each guard brings with it (effort and problems, not losses).
  assert.match(card('19'), /守りを強くすると、そのぶん増える手間や困ることもあります。/);
  assert.deepEqual(page.need('card-theory-19').querySelectorAll('thead th').map(th => th.textContent), ['錠', '増える手間や困ること']);
  assert.equal(page.need('card-theory-19').querySelector('caption').textContent, '守りと引き換えに増える手間や困ること');
  assert.doesNotMatch(card('19'), /失うもの/);
  assert.match(card('19'), /使っている扉に道具を差し込まないでください。気になる点は、管理者や、錠を取り付けた業者に相談します。/);
  // The Japanese text without the spaces between the pieces of markup.
  const flat = n => card(n).replace(/\s+(?=[^A-Za-z])|(?<=[^A-Za-z])\s+/g, '');
  // 19: why the thumbturn should turn all the way (the pry of the hook bolt tab).
  assert.match(flat('19'), /サムターンが最後まで回らず、デッドボルトが途中で止まっていると、受座に入っている長さが短くなります。こじって引き離されたときに、狭い隙間で受座から抜けてしまいます（「鎌デッドボルト」タブの6）。途中で止まっていると、作りによっては支えが掛からず、先を押されると戻ることもあります。/);
  // 17: the hook bolt by its name; a weak strike, and what else is named against prying.
  assert.match(flat('17'), /鎌デッドボルトは、扉をこじって開けようとする力に強いと、メーカーも説明しています。/);
  assert.doesNotMatch(card('17'), /鎌付き/);
  assert.match(flat('17'), /ただし、鎌デッドボルトでも、受座や戸枠が弱いと受座ごと壊されることがあります。防犯建物部品の錠では、受座をこじ破る手口に耐えるように、デッドボルトと受座にも工夫がされています。/);
  assert.match(flat('17'), /こじ破りの対策としては、ワンドア・ツーロック（座学16）や、扉と戸枠の隙間を覆うガードプレート（座学15）も挙げられています。/);
  // 12: the two choices one sentence each, then the four cases.
  assert.match(flat('12'), /ガードピンの状態は、受座の面で押されている（扉を閉めた状態）か、押されていない（扉を開けた状態）かの2通りです。ラッチボルトにかかる力は、斜面に沿って押し込む力か、ハンドルを操作して引き込む力かの2通りです。この2つを組み合わせると、4通りになります。/);
  // ...in the words of the head of its table.
  assert.deepEqual(page.need('card-theory-12').querySelectorAll('thead th').map(th => th.textContent), ['ガードピン', '斜面に沿って押し込む', 'ハンドルを操作する']);
  // 10 and 14: the door stop is left out of the drawings, not out of real doors.
  for (const n of ['10', '14']) assert.match(flat(n), /戸当たりは省いています（戸当たりは座学15で見ます）。実際の内開きの扉では、戸当たりが室外側から扉の端の隙間を覆っています。/, n);
  // Plain words for the readers.
  assert.match(flat('15'), /ガードプレートという金属の板で覆う方法があります。/);
  assert.match(flat('16'), /シリンダーのまわりを覆う金具を付ける/);
  assert.match(flat('08'), /本当の鎌は上下に回り、この例では曲がりが下を向いています（下の左の図）。/);
  // 16: the attacks by name and countermeasure only (two columns).
  const attacks = page.need('card-theory-16').querySelector('table');
  assert.deepEqual(attacks.querySelectorAll('thead th').map(th => th.textContent), ['手口の名前', '主な対策']);
  assert.deepEqual(attacks.querySelectorAll('tbody th').map(th => th.textContent), ['サムターン回し', 'スコープ解錠', 'カム送り解錠']);
  // 17: the only numbers are 5 minutes and about 7 in 10 (the number of
  // the card aside, and the numbers of the cards it links to).
  const body17 = textOf(page.need('card-theory-17').querySelectorAll('.lead, table').map(n => n.innerHTML.replace(/<a [^>]*data-lesson[^>]*>[^<]*<\/a>/g, '')).join(' '));
  assert.deepEqual([...new Set(body17.match(/\d+/g))].sort(), ['5', '7']);
  // 13 compares the three locks on the same nine points: group by group
  // on a phone, and on a wide screen one point per row, one lock per column.
  const POINTS = ['締まり方', '斜面を押されると', '施錠の働き', '掛け忘れ', '取り付けの影響', 'こじって引き離されると', '役割', 'よい点', '困る点'];
  const groups = page.need('card-theory-13').querySelectorAll('.learn-compare-stack tbody');
  assert.deepEqual(groups.map(g => g.querySelector('th[scope="rowgroup"]').textContent), ['ラッチボルト', 'デッドラッチ', 'デッドボルト']);
  for (const g of groups) assert.deepEqual(g.querySelectorAll('th[scope="row"]').map(th => th.textContent), POINTS);
  const grid = page.need('card-theory-13').querySelector('.learn-compare-wide table');
  assert.deepEqual(grid.querySelectorAll('thead th[scope="col"]').map(th => th.textContent), ['ラッチボルト', 'デッドラッチ', 'デッドボルト']);
  assert.deepEqual(grid.querySelectorAll('tbody th[scope="row"]').map(th => th.textContent), POINTS);
  // The same words in both forms: the cell of a lock and a point.
  // Whether it locks, then whether it can be forgotten: neither the latch
  // bolt nor the deadlatch locks the door.
  const locking = grid.querySelectorAll('tbody tr')[2].querySelectorAll('td').map(td => td.textContent);
  assert.deepEqual(locking, ['ない（仮締まり）', 'ない（ハンドルからはいつでも開く）', 'ある（本締まり）']);
  const forget = grid.querySelectorAll('tbody tr')[3].querySelectorAll('td').map(td => td.textContent);
  assert.deepEqual(forget, ['起きない（閉めるだけで掛かる）', '起きない（閉めるだけで、ガードピンの守りも掛かる）', '起きる']);
  const css = read('css/learn.css');
  assert.match(css, /\.learn-compare-wide\{display:none\}/);
  assert.match(css, /@media\(min-width:720px\)\{\s*\.learn-compare-stack\{display:none\}\s*\.learn-compare-wide\{display:block\}/);
});

test('each card from 01 to 20 opens with its key point in one bold line; other names and a report are folded', () => {
  for (const lang of ['ja', 'en']) {
    const page = learnPage(lang);
    page.click('tab-learn');
    for (const n of NUMBERS) {
      const card = page.need('card-theory-' + n), p = card.querySelector('.learn-point');
      if (n === '21') { assert.equal(p, null); continue; }
      assert.ok(p, n);
      // Right under the way back, before the text; one sentence after its
      // label (card 13 compares two points: one sentence each).
      assert.equal(p.previousSibling.id, 'card-theory-' + n + '-back', n);
      assert.equal(p.querySelector('.learn-point-label').textContent, lang === 'ja' ? '要点' : 'Key point');
      const words = textOf(p.innerHTML).replace(lang === 'ja' ? '要点' : 'Key point', '');
      const count = n === '13' ? 2 : 1;
      if (lang === 'ja') assert.equal((words.match(/。/g) || []).length, count, n + ': ' + words);
      else assert.equal((words.match(/\.(\s|$)/g) || []).length, count, n + ': ' + words);
    }
    // 03: the US names of the hand; 06: the other names of the states and
    // the locks, and the word 解錠; 09: how toilet doors open; 10: the
    // English name of the attack; 11: the other names of the guard pin,
    // and other parts with the same name; 14: the report from abroad with
    // its source. Closed at first.
    for (const n of ['03', '06', '09', '10', '11', '14']) {
      const fold = page.need('learn-more-' + n);
      assert.equal(fold.localName, 'details');
      assert.equal(fold.open, false);
      assert.ok(page.need('card-theory-' + n).contains(fold));
    }
    if (lang === 'ja') {
      assert.match(textOf(page.need('learn-more-11').innerHTML), /デッドラッチボタンやデッドロッキングプランジャー/);
      assert.match(textOf(page.need('learn-more-11').innerHTML), /トリガーが押されてボルトが出る錠も「デッドラッチ」と呼ぶ/);
      assert.match(textOf(page.need('learn-more-14').innerHTML).replace(/\s+(?=[^A-Za-z])|(?<=[^A-Za-z])\s+/g, ''), /海外の報告もあります。報告は、受座の種類や大きさが合わず、ガードピンが働いていなかったことを原因に挙げています（出典は座学21の参考資料「The Deadlocking Plunger Weakness」）。/);
      assert.ok(page.need('learn-more-14').querySelector('a[data-lesson="21"]'));
      // The text itself no longer carries them.
      const lead = n => page.need('card-theory-' + n).querySelectorAll(':scope > .lead').map(x => textOf(x.innerHTML)).join('');
      assert.doesNotMatch(lead('11'), /デッドロッキングプランジャー/);
      assert.doesNotMatch(lead('14'), /海外の報告/);
      assert.doesNotMatch(lead('03'), /RHR/);
      assert.doesNotMatch(lead('10'), /ロイディング/);
      // 06: the text keeps to the states and 開錠 (no new words beyond them).
      assert.doesNotMatch(lead('06'), /空締まり|空錠|本締錠|解錠/);
      assert.match(textOf(page.need('learn-more-06').innerHTML), /仮締まりは空締まり ?（からじまり） ?とも呼びます。/);
      assert.match(textOf(page.need('learn-more-06').innerHTML), /本締錠 ?（ほんじめじょう） ?と呼びます。/);
      assert.equal(page.text('learn-more-06-summary'), 'ほかの呼び名と、開錠・解錠の書き分け');
      assert.match(textOf(page.need('learn-more-03').innerHTML).replace(/\s+(?=[^A-Za-z])|(?<=[^A-Za-z])\s+/g, ''), /内開きの扉をRH・LH、外開きの扉をRHR・LHR（Rはリバース）と呼びます。/);
      assert.match(textOf(page.need('learn-more-10').innerHTML), /英語でロイディング（loiding）と呼ばれます。/);
      // ...and the guards, so that a search in English finds them too.
      assert.equal(page.text('learn-more-10-summary'), 'この手口と守りの英語での呼び名');
      assert.match(textOf(page.need('learn-more-10').innerHTML), /守りの側の英語の呼び名は、デッドラッチがdeadlatchかdeadlocking latch、外開きの扉の隙間を覆うガードプレートがlatch guardです。/);
    }
    // A fold keeps its state through a change of language (nothing saved).
    page.toggle('learn-more-11', true);
    page.click('language');
    assert.equal(page.need('learn-more-11').open, true);
    assert.equal(page.need('learn-more-14').open, false);
    assert.deepEqual(copy(page.writes), [['latch-and-deadbolt-lang', lang === 'ja' ? 'en' : 'ja']]);
    assert.deepEqual(copy(page.errors), []);
  }
});

test('the key points of cards 01 to 20, folded under the menu, each with a link that brings its card', () => {
  for (const lang of ['ja', 'en']) {
    const page = learnPage(lang);
    page.click('tab-learn');
    const fold = page.need('learn-points');
    assert.equal(fold.localName, 'details');
    assert.equal(fold.open, false);
    // After the menu and the line that points to it,
    // before the chapters.
    const kids = page.need('panel-learn').children;
    assert.equal(kids.indexOf(page.need('learn-points-hint')), kids.indexOf(page.need('learn-nav')) + 1);
    assert.equal(kids.indexOf(fold), kids.indexOf(page.need('learn-nav')) + 2);
    assert.equal(page.text('learn-points-summary'), lang === 'ja' ? '要点だけを先に読む（座学01〜20）' : 'Read only the key points first (cards 01–20)');
    const items = fold.querySelectorAll('.learn-points-list > li');
    assert.equal(items.length, 20);
    // In two lists under the names of the parts: read first (01 to 10) and
    // to learn more (11 to 20).
    const lists = fold.querySelectorAll('ol.learn-points-list');
    assert.deepEqual(lists.map(l => l.querySelectorAll('li').length), [10, 10]);
    assert.equal(lists[1].getAttribute('start'), '11');
    assert.deepEqual(fold.querySelectorAll('.learn-points-part').map(p => p.textContent), lang === 'ja'
      ? ['まず読む（座学01〜10）', 'もっと知りたい人へ（座学11〜20）'] : ['Read first (cards 01–10)', 'To learn more (cards 11–20)']);
    const L = page.window.LatchLearnTab;
    items.forEach((li, i) => {
      const n = NUMBERS[i], card = L.CARDS[i];
      const link = li.querySelector('a.learn-points-link');
      assert.equal(link.getAttribute('href'), '#theory-' + n);
      assert.equal(link.textContent, (lang === 'ja' ? '座学' : 'Card ') + n + card.title[lang === 'ja' ? 0 : 1].replace(/\|/g, ''));
      const squeeze = t => t.replace(/\s+(?=[^A-Za-z])|(?<=[^A-Za-z])\s+/g, '').trim();
      assert.equal(squeeze(textOf(li.querySelector('.learn-points-text').innerHTML)),
        squeeze(textOf(page.need('card-theory-' + n).querySelector('.learn-point').innerHTML).replace(lang === 'ja' ? '要点' : 'Key point', '')));
    });
    // A link brings its card under the tabs and gives its heading the focus,
    // with a step in the history (checked in the test of the way back).
    const steps = page.window.history.length;
    page.click('learn-points-15');
    assert.equal(page.scrolled.at(-1).id, 'card-theory-15');
    assert.equal(page.active.id, 'card-theory-15-head');
    assert.equal(page.window.history.length, steps + 1);
    // Its state stays through a change of language (nothing saved).
    page.toggle('learn-points', true);
    page.click('language');
    assert.equal(page.need('learn-points').open, true);
    assert.deepEqual(copy(page.writes), [['latch-and-deadbolt-lang', lang === 'ja' ? 'en' : 'ja']]);
    assert.deepEqual(copy(page.errors), []);
  }
  const css = read('css/learn.css');
  assert.match(css, /\.learn-points-link\{[^}]*min-height:44px/);
});

test('lessons: 開錠 and 解錠 are read the same; card 19 adds the strike and the hinge pins; card 03 names the US hands', () => {
  const page = learnPage('ja');
  page.click('tab-learn');
  // Japanese text without the spaces between the pieces of markup.
  const card = n => textOf(page.need('card-theory-' + n).innerHTML).replace(/\s+(?=[^A-Za-z])|(?<=[^A-Za-z])\s+/g, '');
  // 06: the text names 開錠 only; the fold says that 解錠 is read the same
  // and is any way other than the correct key from outside or the thumbturn
  // from the room side (so 「サムターン回し」 is 解錠, as its name says).
  assert.match(card('06'), /室外側からの合う鍵か室内側からのサムターンで本締まりを外すことを、開錠（かいじょう）と書きます。/);
  assert.match(card('06'), /開錠と解錠は、どちらも「かいじょう」と読みます。このツールでは、室外側からの合う鍵と室内側からのサムターンのほかの方法で外すことを解錠と書いて、開錠と分けています。/);
  assert.match(card('06'), /点線の解錠は、ふだんの開け方（室外側からの合う鍵、室内側からのサムターン）によらずに外すことです。このツールでは名前だけを示し、そのやり方は扱いません。/);
  assert.doesNotMatch(card('06'), /サムターンも使わずに/);
  assert.match(card('19'), /受座がしっかり留まっているか（ねじがゆるんでいないか）/);
  assert.match(card('19'), /外開きなら、室外側に出た蝶番の軸が、外から抜けない作りになっているか（座学15）/);
  // ...and card 15 says why the pins of the hinges matter (no way to take them out).
  assert.match(card('15'), /室外側に出た蝶番は、軸が外から抜ける作りだと、錠が掛かっていても吊元の側から扉を外されるおそれがあります。そのため、軸が抜けない作りの蝶番を使います。/);
  // 19: the thumbturn turns all the way (the deadbolt comes all the way out).
  assert.match(card('19'), /扉を閉めてサムターンを回したとき、途中で止まらずに最後まで回るか（デッドボルトが最後まで出ているか。「デッドボルト」タブの3）/);
  // 10: the key point says where the latch bolt goes (into the door); the
  // text says why a force across its way moves it (the face is slanted)
  // and that it goes straight in. 11: the key point has one subject (the
  // guard pin) and one 押し込まれ. 12: each force with what it does to the
  // latch bolt (what is pushed in is the latch bolt, not the plate).
  assert.match(card('10'), /要点閉まった扉でも、斜面に力がかかると、ラッチボルトは斜面に沿って扉の中へ押し込まれます。/);
  assert.match(card('10'), /の力です。面が斜めなので、この力を受けたラッチボルトは、扉の中へまっすぐ押し込まれます。/);
  assert.match(card('11'), /要点受座の面で押されたガードピンが、ラッチボルトを止めて、斜面に沿って押し込まれないようにします。/);
  assert.doesNotMatch(card('11'), /ガードピンが、ラッチボルトが/);
  assert.match(card('12'), /ラッチボルトにかかる力は、斜面に沿って押し込む力か、ハンドルを操作して引き込む力かの2通りです。/);
  assert.doesNotMatch(card('12'), /力のかけ方/);
  // 10: which way the force on the bevel goes.
  assert.match(card('10'), /閉まった扉でも、斜面に力がかかれば、同じ動きでラッチボルトは扉の中へ押し込まれます。この力は、ラッチボルトが出入りする向きと直角に交わる向き（図では室外側から室内側へ）の力です。/);
  assert.match(card('03'), /米国の資料では室外側から見て決め、内開きの扉をRH・LH、外開きの扉をRHR・LHR（Rはリバース）と呼びます。/);
  // 01: the pins in the cylinder of a pin tumbler lock in plain words, the tool below for more.
  assert.match(card('01'), /ピンタンブラー錠のシリンダーの中にも、同じように境界をまたぐ小さな棒（ピン）があります。ピンは、合う鍵を差すまで中の筒が回らないように止めています。/);
  assert.doesNotMatch(card('01'), /シアライン|外筒/);
  const en = learnPage('en');
  en.click('tab-learn');
  assert.match(textOf(en.need('card-theory-03').innerHTML), /US sources name the hand from the outside: RH or LH for a door that opens inward, and RHR or LHR \(R for reverse\) for one that opens outward\./);
  assert.deepEqual(copy(page.errors.concat(en.errors)), []);
});

test('the English lessons have no Japanese, and every text exists in both languages', () => {
  const page = learnPage('en');
  page.click('tab-learn');
  assert.doesNotMatch(textOf(page.need('panel-learn').innerHTML), /[ぁ-んァ-ヶ一-龠々ー、。「」（）]/);
  const L = page.window.LatchLearnTab;
  const pairs = [];
  const walk = v => { if (Array.isArray(v) && v.length === 2 && v.every(s => typeof s === 'string')) pairs.push(v); else if (v && typeof v === 'object') Object.keys(v).forEach(k => walk(v[k])); };
  walk(copy(L.CARDS)); walk(copy(L.TEXT)); walk(copy(L.TOOLS)); walk(copy(L.SOURCES)); walk(copy(L.BOOK));
  assert.ok(pairs.length > 250);
  for (const [ja, en] of pairs) {
    assert.ok(ja && en, ja + ' / ' + en);
    assert.doesNotMatch(en, /[ぁ-んァ-ヶ一-龠々]/, en);
  }
});

test('with the figures of the other modules: the tab builds without errors in both languages', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#learn' });
    assert.deepEqual(copy(page.errors).filter(e => /\[learn\]/.test(e)), []);
    const L = page.window.LatchLearnTab;
    for (const n of Object.keys(L.FIGURES)) for (const f of L.FIGURES[n]) assert.ok(page.need(f.id).querySelector('title'), f.id);
    // Nothing on the screen of this tab is saved.
    page.input('learn-menu', '2');
    assert.deepEqual(copy(page.writes), []);
  }
});

test('each chapter ends with 「↑ 目次へ戻る」, which brings back the menu of chapters and gives it the focus', () => {
  const page = learnPage('ja');
  page.click('tab-learn');
  for (let n = 1; n <= 6; n += 1) {
    const link = page.need('learn-top-' + n);
    assert.equal(link.textContent, '↑ 目次へ戻る');
    // The last thing in its chapter.
    const cards = page.need('learn-g' + n).querySelector('.cards');
    assert.equal(cards.children.at(-1).id, 'learn-top-' + n);
    page.click('learn-top-' + n);
    assert.equal(page.active.id, 'learn-menu');
    assert.equal(page.scrolled.at(-1).id, 'learn-nav');
  }
  assert.deepEqual(copy(page.errors), []);
  const css = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'css', 'learn.css'), 'utf8');
  assert.match(css, /\.learn-top\{[^}]*min-height:44px/);
  assert.match(css, /\.learn-nav\{scroll-margin-top:/);
});

test('a link to a lesson card in the text of a tab opens the card with a way back to that tab', () => {
  const page = boot({ lang: 'ja', hash: '#toilet' });
  page.window.scrollTo(0, 1234);
  // 「（玄関などの扉の守り方は座学11〜15）」 under card 5 of 「トイレのドア」.
  const link = page.need('card-toilet-push').querySelector('a[data-lesson="11"]');
  assert.equal(link.textContent, '座学11〜15');
  assert.equal(link.getAttribute('href'), '#theory-11');
  page.document._fire(link, 'click', { button: 0 });
  assert.equal(page.attr('tab-learn', 'aria-selected'), 'true');
  assert.equal(page.active.id, 'card-theory-11-head');
  assert.deepEqual(visibleBacks(page), ['11']);
  assert.equal(page.text('card-theory-11-back'), '← トイレのドアに戻る');
  // Its address is the tab it goes back to (opened in a new tab or copied).
  assert.equal(page.attr('card-theory-11-back', 'href'), '#toilet');
  // The way back returns to the tab, where the page was, with the card of
  // the link focused.
  page.click('card-theory-11-back');
  assert.equal(page.attr('tab-toilet', 'aria-selected'), 'true');
  assert.equal(page.location.hash, '#toilet');
  assert.equal(page.window.scrollY, 1234);
  assert.equal(page.active.id, 'card-toilet-push-head');
  assert.deepEqual(visibleBacks(page), []);
  // In English, and from the link above card 1 of 「ドアまわり」.
  const en = boot({ lang: 'en' });
  en.click('door-bolt-link');
  assert.equal(en.attr('tab-learn', 'aria-selected'), 'true');
  assert.equal(en.text('card-theory-01-back'), '← Back to Door and frame');
  assert.equal(en.attr('card-theory-01-back', 'href'), '#door');
  // The browser's back button does the same, and forward opens the card again.
  en.back();
  assert.equal(en.attr('tab-door', 'aria-selected'), 'true');
  // The address is the one the page had (opened without a #).
  assert.equal(en.location.hash, '');
  en.forward();
  assert.equal(en.attr('tab-learn', 'aria-selected'), 'true');
  assert.equal(en.active.id, 'card-theory-01-head');
  assert.deepEqual(visibleBacks(en), ['01']);
  assert.deepEqual(copy(page.errors.concat(en.errors)), []);
});

test('a card number in a lesson is a link too: it opens that card with a way back to the lesson card', () => {
  const page = boot({ lang: 'ja', hash: '#learn' });
  // Every card number written in the lessons is a link (cards 10, 13, 19).
  for (const [card, to] of [['10', '11'], ['10', '15'], ['13', '07'], ['14', '15'], ['14', '21'], ['17', '15'], ['17', '16'], ['19', '15'], ['19', '18'], ['21', '10'], ['21', '14'], ['21', '15']]) {
    assert.ok(page.need('card-theory-' + card).querySelector('a[data-lesson="' + to + '"]'), card + ' -> ' + to);
  }
  page.window.scrollTo(0, 4321);
  const link = page.need('card-theory-19').querySelector('a[data-lesson="18"]');
  assert.equal(link.textContent, '座学18');
  page.document._fire(link, 'click', { button: 0 });
  assert.equal(page.attr('tab-learn', 'aria-selected'), 'true');
  assert.equal(page.active.id, 'card-theory-18-head');
  assert.deepEqual(visibleBacks(page), ['18']);
  assert.equal(page.text('card-theory-18-back'), '← 座学19に戻る');
  // The way back returns to where the page was, with card 19 focused.
  page.click('card-theory-18-back');
  assert.equal(page.window.scrollY, 4321);
  assert.equal(page.active.id, 'card-theory-19-head');
  assert.deepEqual(visibleBacks(page), []);
  // In English.
  const en = boot({ lang: 'en', hash: '#learn' });
  en.document._fire(en.need('card-theory-13').querySelector('a[data-lesson="07"]'), 'click', { button: 0 });
  assert.equal(en.text('card-theory-07-back'), '← Back to card 13');
  assert.deepEqual(copy(page.errors.concat(en.errors)), []);
});

test('the browser’s back button from a lesson opened by a quiz hint returns to the same question, with the answers kept', () => {
  const page = learnPage('ja');
  page.click('tab-quiz');
  page.input('quiz-index', '6');
  page.click('quiz-opt-07-0');
  page.click('quiz-review-07');
  assert.equal(page.attr('tab-learn', 'aria-selected'), 'true');
  assert.deepEqual(visibleBacks(page), ['05']);
  page.back();
  assert.equal(page.attr('tab-quiz', 'aria-selected'), 'true');
  assert.equal(page.location.hash, '#quiz');
  assert.equal(page.visible('card-quiz-07'), true);
  assert.equal(page.active.id, 'card-quiz-07-head');
  // The wrong answer is still marked, and the hint is still there.
  assert.equal(page.attr('quiz-opt-07-0', 'data-mark'), 'wrong');
  assert.deepEqual(visibleBacks(page), []);
  // The way back on the card goes back in the history as well.
  page.click('quiz-review-07');
  const before = page.window.history.length;
  page.click('card-theory-05-back');
  assert.equal(page.attr('tab-quiz', 'aria-selected'), 'true');
  assert.equal(page.window.history.length, before);
  page.forward();
  assert.equal(page.attr('tab-learn', 'aria-selected'), 'true');
  assert.deepEqual(copy(page.errors), []);
});

test('where the history cannot be written (some file:// pages), the links and the ways back still work', () => {
  const page = boot({ lang: 'ja', hash: '#toilet', historyThrows: true });
  page.document._fire(page.need('card-toilet-push').querySelector('a[data-lesson="11"]'), 'click', { button: 0 });
  assert.equal(page.attr('tab-learn', 'aria-selected'), 'true');
  assert.equal(page.text('card-theory-11-back'), '← トイレのドアに戻る');
  page.click('card-theory-11-back');
  assert.equal(page.attr('tab-toilet', 'aria-selected'), 'true');
  assert.deepEqual(copy(page.errors), []);
});

// ---- Links between what is read and what is moved (scenes).

const sceneLinks = node => node.querySelectorAll('a[data-scene]');
const sceneOf = node => node.getAttribute('data-scene');

test('cards 03 to 10 end their text with 動かして確かめる: links to the cards of the tabs that show the same', () => {
  const TRY = {
    '03': ['handing-out-right', 'handing-out-right-other-side'], '04': ['latch-closed', 'deadbolted-handle'], '05': ['swing-compare', 'latch-reversed'],
    '06': ['thumbturn-deadbolted', 'key-correct'], '07': ['hook-sliding-pull', 'hook-meeting-pull-apart', 'hook-pry-out'], '08': ['hook-names-meeting'],
    '09': ['privacy-locked', 'emergency-groove'], '10': ['push-inswing', 'two-ways-push']
  };
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#learn' }), probe = boot({ lang });
    for (const n of NUMBERS) {
      const line = page.need('card-theory-' + n).querySelector('.learn-try');
      if (!TRY[n]) { assert.equal(line, null, n); continue; }
      assert.ok(line.textContent.startsWith(lang === 'ja' ? '動かして確かめる：' : 'Try it: '), n);
      const links = sceneLinks(line);
      assert.deepEqual(links.map(sceneOf), TRY[n], n);
      for (const link of links) {
        const name = sceneOf(link), tab = C.sceneTab(name);
        assert.ok(tab && tab !== 'learn', name);
        assert.equal(link.getAttribute('href'), '#' + name);
        assert.match(link.className, /lesson-link/);
        // The words name the tab and the number of the card the scene opens
        // (opened here through the address, as a link would).
        probe.hash('#' + name);
        const card = probe.active.closest('.card');
        const num = card.querySelector('.num').textContent, title = C.TABS.find(t => t.id === tab);
        assert.equal(link.textContent, lang === 'ja' ? '「' + title.ja.replace(/\|/g, '') + '」タブの' + num : 'card ' + num + ' of the ' + title.en + ' tab', name);
      }
    }
    assert.deepEqual(copy(page.errors.concat(probe.errors)), []);
  }
});

test('a link to a scene opens that card of its tab, with a way back to the lesson card (and the browser’s back button)', () => {
  const page = boot({ lang: 'ja', hash: '#theory-05' });
  page.window.scrollTo(0, 2345);
  const steps = page.window.history.length;
  const link = sceneLinks(page.need('card-theory-05')).find(a => sceneOf(a) === 'swing-compare');
  page.document._fire(link, 'click', { button: 0 });
  assert.equal(page.attr('tab-latch', 'aria-selected'), 'true');
  assert.equal(page.location.hash, '#swing-compare');
  assert.equal(page.window.history.length, steps + 1);
  assert.equal(page.active.id, 'card-latch-swing-head');
  // The way back sits right under the heading of the card.
  const back = page.need('scene-back');
  assert.equal(back.textContent, '← 座学05に戻る');
  assert.equal(back.getAttribute('href'), '#theory-05');
  assert.equal(back.previousSibling.id, 'card-latch-swing-head');
  page.click('scene-back');
  assert.equal(page.attr('tab-learn', 'aria-selected'), 'true');
  assert.equal(page.window.scrollY, 2345);
  assert.equal(page.active.id, 'card-theory-05-head');
  assert.equal(page.$('scene-back'), null);
  // Forward again: the same card with its way back; the browser's back button.
  page.forward();
  assert.equal(page.attr('tab-latch', 'aria-selected'), 'true');
  assert.equal(page.text('scene-back'), '← 座学05に戻る');
  page.back();
  assert.equal(page.attr('tab-learn', 'aria-selected'), 'true');
  assert.equal(page.$('scene-back'), null);
  // A press on another tab takes the way back away.
  page.forward();
  page.click('tab-door');
  assert.equal(page.$('scene-back'), null);
  // The way back keeps through a change of language.
  const en = boot({ lang: 'en', hash: '#theory-10' });
  en.document._fire(sceneLinks(en.need('card-theory-10')).find(a => sceneOf(a) === 'two-ways-push'), 'click', { button: 0 });
  assert.equal(en.text('scene-back'), '← Back to card 10');
  en.click('language');
  assert.equal(en.text('scene-back'), '← 座学10に戻る');
  assert.deepEqual(copy(page.errors.concat(en.errors)), []);
});

test('card 19: the points to look at open the same state on screen; a figure of another lesson card shows the way back to 19', () => {
  const page = boot({ lang: 'ja', hash: '#theory-19' });
  const links = sceneLinks(page.need('card-theory-19')).map(sceneOf);
  assert.deepEqual(links, ['swing-compare', 'door-edge', 'strike-three', 'door-stop', 'thumbturn-deadbolted', 'hook-pry-out']);
  assert.ok(page.need('card-theory-19').querySelector('a[data-lesson="11"]'));
  // 「「鎌デッドボルト」タブの6」 in the text under the list is a link.
  const pry = sceneLinks(page.need('card-theory-19')).find(a => sceneOf(a) === 'hook-pry-out');
  assert.equal(pry.textContent, '「鎌デッドボルト」タブの6');
  const strike = sceneLinks(page.need('card-theory-19')).find(a => sceneOf(a) === 'strike-three');
  page.document._fire(strike, 'click', { button: 0 });
  assert.equal(page.location.hash, '#strike-three');
  assert.deepEqual(visibleBacks(page), ['14']);
  assert.equal(page.text('card-theory-14-back'), '← 座学19に戻る');
  assert.equal(page.attr('card-theory-14-back', 'href'), '#theory-19');
  assert.equal(page.$('scene-back'), null);
  page.click('card-theory-14-back');
  assert.equal(page.active.id, 'card-theory-19-head');
  assert.deepEqual(copy(page.errors), []);
});

test('card 19 lists the guards of cards 16 and 17 as things to look at, each with a link; card 17 names the CP mark', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#theory-19' });
    const items = page.need('card-theory-19').querySelectorAll('.learn-list li').map(li => li.textContent);
    const want = lang === 'ja'
      ? ['閉めたとき、扉と戸枠の隙間が広すぎないか（広すぎると、ガードピンが受座の面で押し込まれない。座学14）',
        'サムターンにカバーや、押しながらでないと回らない作りがあるか（座学16）',
        'のぞき穴があるなら、室内側にカバーが付いているか（座学16）',
        '1つの扉に錠が2つ付いているか（ワンドア・ツーロック。座学16）',
        '扉や錠に、防犯建物部品の印（CPマーク）があるか（座学17）']
      : ['With the door shut, whether the gap between the door and the frame is too wide (if it is, the face of the strike does not press the guard pin in; card 14)',
        'Whether the thumbturn has a cover, or turns only while it is pressed (card 16)',
        'If there is a peephole, whether it has a cover on the room side (card 16)',
        'Whether the door has two locks (“one door, two locks”; card 16)',
        'Whether the door or the lock carries the mark of crime-prevention building parts (the CP mark; card 17)'];
    for (const w of want) assert.ok(items.includes(w), lang + ': ' + w + '\n' + items.join('\n'));
    assert.equal(items.length, 15, lang);
    // The guards come before the check of the thumbturn, which the text under the list explains.
    const at = w => items.indexOf(w);
    assert.ok(at(want[4]) < items.findIndex(t => /最後まで回るか|turns all the way/.test(t)), lang);
    assert.ok(items.findIndex(t => /最後まで回るか|turns all the way/.test(t)) === items.length - 2, lang);
    // Each new point opens its card (and comes back to 19).
    const list = page.need('card-theory-19').querySelector('.learn-list');
    assert.equal(list.querySelectorAll('a[data-lesson="16"]').length, 3, lang);
    assert.equal(list.querySelectorAll('a[data-lesson="17"]').length, 1, lang);
    page.document._fire(list.querySelector('a[data-lesson="17"]'), 'click', { button: 0 });
    assert.equal(page.active.id, 'card-theory-17-head', lang);
    assert.equal(page.text('card-theory-17-back'), lang === 'ja' ? '← 座学19に戻る' : '← Back to card 19');
    // Card 17: the mark that 19 asks to look for; card 16 has the same guards.
    const c17 = textOf(page.need('card-theory-17').innerHTML);
    assert.ok(c17.includes(lang === 'ja' ? '防犯建物部品には、CPマークという印が貼られたり刻まれたりしています。' : 'Crime-prevention building parts carry a mark called the CP mark, on a label or stamped into the part.'), lang);
    const c16 = textOf(page.need('card-theory-16').innerHTML);
    for (const w of lang === 'ja' ? ['サムターンにカバーを付ける', '押しながらでないと回らない型', 'のぞき穴にカバーを付ける', 'ワンドア・ツーロック'] : ['Fit a cover over the thumbturn', 'turns only while pressed', 'Fit a cover over the peephole', 'one door, two locks']) assert.ok(c16.includes(w), lang + ': ' + w);
    // Still checks by eye, with no tools.
    assert.ok(textOf(page.need('card-theory-19').innerHTML).includes(lang === 'ja' ? '使っている扉に道具を差し込まないでください。' : 'Do not put tools into a door you use.'), lang);
    assert.deepEqual(copy(page.errors), []);
  }
});

test('card 15 says what takes a push from outside: the door stop of an outswing door, the bolts and the strike of an inswing door (no figure added)', () => {
  const want = {
    ja: '外から扉を押す力を戸先の側で受け止める物も、開く向きで違います。外開きの扉は、外から押されると室内側の戸当たりに押し付けられるので、戸当たりと戸枠が力を受け止めます。内開きの扉では、外から押す向きが扉の開く向きなので、ラッチボルトやデッドボルトと受座が力を受け止めます。そのため内開きの扉では、受座をしっかり留めることと戸枠の強さが、そのまま守りになります（座学14・座学17）。',
    en: 'What takes a push from outside at the lock side also depends on which way the door opens. An outswing door pushed from outside is pressed against the door stop on the room side, so the door stop and the frame take the force. On an inswing door, a push from outside is in the direction the door opens, so the latch bolt or the deadbolt and the strike take the force. That is why, on an inswing door, a firmly fixed strike and a strong frame directly help guard the door (card 14 and card 17).'
  };
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#theory-15' });
    const card = page.need('card-theory-15');
    const paras = card.querySelectorAll('p').map(p => p.textContent);
    assert.ok(paras.includes(want[lang]), lang + '\n' + paras.join('\n'));
    // After the hinges, before the fixed line under the text; one figure, no arrow of force.
    assert.equal(card.querySelectorAll('svg.figure').length, 1, lang);
    const p = card.querySelectorAll('p').find(x => x.textContent === want[lang]);
    assert.ok(p.querySelector('a[data-lesson="14"]') && p.querySelector('a[data-lesson="17"]'), lang);
    // Card 2 of 「ドアまわり」 still sends the reader here for the guard.
    page.click('tab-door');
    const link = page.need('panel-door').querySelector('a[data-lesson="15"]');
    page.document._fire(link, 'click', { button: 0 });
    assert.equal(page.active.id, 'card-theory-15-head', lang);
    assert.deepEqual(copy(page.errors), []);
  }
});

test('the explanation of a right answer links to a card of a tab; its way back returns to the question', () => {
  const page = boot({ lang: 'ja', hash: '#quiz' });
  const Q = page.window.LatchQuizTab.QUESTIONS;
  // Every link names a known scene of a tab; questions on what only the
  // lessons show have none.
  const linked = copy(Q.map((q, i) => q.tryIt ? i + 1 : null).filter(Boolean));
  assert.deepEqual(linked, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 19, 20]);
  for (const q of Q) if (q.tryIt) assert.equal(C.sceneTab(q.tryIt[0]), q.tryIt[1], q.tryIt[0]);
  page.input('quiz-index', '6');
  const right = Q[6].correct;
  page.click('quiz-opt-07-' + right);
  const line = page.need('card-quiz-07').querySelector('.quiz-try');
  assert.equal(line.textContent, '動かして確かめる：「ラッチボルト」タブの5');
  page.document._fire(line.querySelector('a[data-scene]'), 'click', { button: 0 });
  assert.equal(page.attr('tab-latch', 'aria-selected'), 'true');
  assert.equal(page.location.hash, '#swing-compare');
  assert.equal(page.text('scene-back'), '← 問7に戻る');
  assert.equal(page.attr('scene-back', 'href'), '#quiz');
  page.click('scene-back');
  assert.equal(page.attr('tab-quiz', 'aria-selected'), 'true');
  assert.equal(page.visible('card-quiz-07'), true);
  assert.equal(page.attr('quiz-opt-07-' + right, 'data-mark'), 'correct');
  assert.deepEqual(copy(page.errors), []);
});

test('the Latch bolt tab links to cards 04, 05 and 06; where the history cannot be written, a scene still opens and goes back', () => {
  const page = boot({ lang: 'ja', hash: '#latch' });
  const foot = page.need('card-latch-reversed');
  assert.deepEqual(foot.querySelectorAll('a[data-lesson]').map(a => a.getAttribute('data-lesson')), ['04', '05', '06']);
  assert.match(foot.textContent, /読んで確かめる：座学04、座学05、座学06/);
  page.document._fire(foot.querySelector('a[data-lesson="05"]'), 'click', { button: 0 });
  assert.equal(page.text('card-theory-05-back'), '← ラッチボルトに戻る');
  assert.equal(page.attr('card-theory-05-back', 'href'), '#latch');
  const file = boot({ lang: 'ja', hash: '#theory-07', historyThrows: true });
  file.document._fire(sceneLinks(file.need('card-theory-07')).find(a => sceneOf(a) === 'hook-pry-out'), 'click', { button: 0 });
  assert.equal(file.attr('tab-hook', 'aria-selected'), 'true');
  assert.equal(file.text('scene-back'), '← 座学07に戻る');
  file.click('scene-back');
  assert.equal(file.attr('tab-learn', 'aria-selected'), 'true');
  assert.equal(file.active.id, 'card-theory-07-head');
  assert.deepEqual(copy(page.errors.concat(file.errors)), []);
});

test('a lesson card opened by a link, the help, the list of key points or the menu has its own name in the address', () => {
  // From the text of a tab (a step in the history) and from the help.
  const page = boot({ lang: 'ja', hash: '#toilet' });
  page.document._fire(page.need('card-toilet-push').querySelector('a[data-lesson="11"]'), 'click', { button: 0 });
  assert.equal(page.location.hash, '#theory-11');
  page.click('help-open');
  page.document._fire(page.need('help').querySelector('a[data-lesson="20"]'), 'click', { button: 0 });
  assert.equal(page.location.hash, '#theory-20');
  // The list of key points and the menu: a step in the history each, as a
  // link (「↑ 目次へ戻る」 at the end of a chapter takes none).
  const steps = page.window.history.length;
  page.click('learn-points-14');
  assert.equal(page.location.hash, '#theory-14');
  page.input('learn-menu', '5');
  page.click('learn-menu-go');
  assert.equal(page.location.hash, '#theory-11');
  assert.equal(page.window.history.length, steps + 2);
  page.click('learn-top-5');
  assert.equal(page.location.hash, '#learn');
  assert.equal(page.window.history.length, steps + 2);
  // Opened again from the address, the card is the same.
  const again = boot({ lang: 'ja', hash: '#theory-14' });
  assert.equal(again.active.id, 'card-theory-14-head');
  assert.deepEqual(copy(page.errors.concat(again.errors)), []);
});

// ---- The deadbolt is held only once it is all the way out.

test('the deadbolt is said to be held inside the lock case only once it is all the way out (D2, 座学04, 座学19, help, READMEs)', () => {
  const page = boot({ lang: 'ja' });
  const flatText = node => node.textContent.replace(/\s+(?=[^A-Za-z])|(?<=[^A-Za-z])\s+/g, '');
  // 座学04: the cell of the table says when.
  const table04 = flatText(page.need('card-theory-04').querySelector('table'));
  assert.ok(table04.includes('引っ込まない（最後まで出ると、錠箱の中で支えられる）'), table04);
  // 座学19: the reason under the check of the thumbturn, said with 作りによっては.
  assert.ok(flatText(page.need('card-theory-19')).includes('途中で止まっていると、作りによっては支えが掛からず、先を押されると戻ることもあります。'));
  // Nowhere does a text say that a deadbolt that is merely out is held.
  const T = page.window;
  const all = [read('solid.js'), read('learn.js'), read('app.js'), read('deadbolt.js'), read('quiz.js'), read('README.md')].join('\n');
  assert.doesNotMatch(all, /出ている間は(錠箱の中で支えられ|押されても引っ込みません)/);
  assert.doesNotMatch(read('README.en.md') + read('app.js') + read('solid.js'), /while (it|the bolt) is out(,| it is held)/);
  assert.match(read('app.js'), /最後まで出ると錠箱の中で支えられて、押されても引っ込みません。/);
  const en = boot({ lang: 'en' });
  assert.ok(en.need('card-theory-19').textContent.includes('Depending on how the lock is made, a deadbolt stopped partway may not be held, and can go back when its tip is pushed.'));
  assert.ok(T && en.need('card-theory-04').querySelector('table').textContent.includes('Does not go in (once all the way out, it is held inside the lock case)'));
  assert.deepEqual(copy(page.errors.concat(en.errors)), []);
});

// ---- Plain words and readings.

test('plain words: 図の見方（線と模様） and 点々の模様 in place of 凡例 and 網点, 薄い灰色で塗った for 網掛け; 座学13 says that the deadbolt has no bevel and is not pushed in', () => {
  const page = boot({ lang: 'ja' });
  const all = ['door', 'latch', 'deadbolt', 'hook', 'toilet', 'learn', 'quiz'].map(t => page.need('panel-' + t).textContent).join('');
  page.click('help-open');
  const text = all + page.need('help').textContent;
  for (const w of ['凡例', '網点', '網掛け']) assert.equal(text.includes(w), false, w);
  assert.ok(text.includes('図の見方（線と模様）'));
  assert.ok(text.includes('点々の模様：ラッチボルトの斜面'));
  assert.ok(page.need('deadbolt-states').textContent.includes('太い線で囲んで薄い灰色で塗った状態は、このタブで直前に動かしたカードの状態です。'));
  // 座学13: a deadbolt has no bevel, so nothing pushes it in.
  const table13 = page.need('card-theory-13').querySelector('table').textContent;
  assert.ok(table13.includes('斜面がなく、押し込まれない'));
  assert.ok(table13.includes('斜面がないので押し込まれず、ラッチボルトより強い力に耐える'));
  assert.doesNotMatch(table13, /戻らない|戻らず/);
  assert.deepEqual(copy(page.errors), []);
});

test('座学20: the disc tumbler lock says its English name (wafer) and that its discs are flat plates, not the round discs of the next two locks', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#theory-20' });
    const lock = page.need('learn-lock-day135');
    const facts = lock.querySelectorAll('.learn-lock-facts dt').map(d => d.textContent);
    assert.deepEqual(facts, lang === 'ja' ? ['鍵の形の目安', '中の仕組み', '呼び名'] : ['What the key looks like', 'What happens inside', 'Names']);
    const names = lock.querySelectorAll('.learn-lock-facts dd').at(-1).textContent;
    if (lang === 'ja') {
      assert.equal(names, '英語ではwafer（ウエハー）と呼ぶ。この錠のディスクは薄い板で、次の2つの錠の円盤のディスクとは形が違う');
      // The button that opens Wafer Tumbler Explorer follows.
      assert.match(lock.querySelector('.learn-lock-link').textContent, /Wafer/);
    } else assert.match(names, /wafers/);
    // The other locks keep two facts.
    for (const id of ['learn-lock-day133', 'learn-lock-day139', 'learn-lock-day134', 'learn-lock-day136']) assert.equal(page.need(id).querySelectorAll('.learn-lock-facts dt').length, 2, id);
    assert.deepEqual(copy(page.errors), []);
  }
});

test('help: the tab names say ドア and the subtitle ラッチ, the same as 扉 and ラッチボルト in the text', () => {
  const page = boot({ lang: 'ja' });
  page.click('help-open');
  const terms = page.need('help').querySelectorAll('.terms dt').map(d => d.textContent);
  assert.equal(terms[0], 'タブの名前と副題の言葉');
  assert.ok(page.need('help').textContent.includes('画面の文では、開け閉めする板を「扉」と書きます。タブの名前「ドアまわり」「トイレのドア」も、扉のことです。副題の「ラッチ」は、ラッチボルトのことです。'));
  const en = boot({ lang: 'en' });
  en.click('help-open');
  assert.ok(en.need('help').textContent.includes('The “latches” in the subtitle are the latch bolts of this tool.'));
  assert.deepEqual(copy(page.errors.concat(en.errors)), []);
});

test('card 09: a fold of how toilet doors open, place by place with the three points of the table, ends with a link that opens the table itself (and back)', () => {
  const JA = [
    '家庭のトイレでは、外開きがすすめられています。中に置いたスリッパなどに扉が当たらず、中で人が倒れても外へ開けやすいためです。',
    '駅などにある、個室が並んだトイレでは、内開きの扉が多く使われています。外へ開くと、通り道を歩く人に扉が当たるためです。中で人が扉にもたれて倒れても、仕切りの上が開いた作りなので、助け出す方法が残ります。病院・福祉施設・小学校などでは、中で人が倒れたときに助け出せるように、非常のときに外へも開けられる扉を使うことがあります。',
    '多目的トイレでは、車いすのまま出入りしやすい引き戸がすすめられています。'
  ];
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#theory-09' });
    const fold = page.need('learn-more-09');
    assert.equal(fold.open, false);
    assert.equal(page.text('learn-more-09-summary'), lang === 'ja' ? 'トイレの扉の開き方' : 'How toilet doors open');
    const paras = fold.querySelectorAll('.learn-more-body > p.lead').map(p => textOf(p.innerHTML));
    if (lang === 'ja') {
      // The same three points as the table (slippers, the people in the
      // way outside and what still helps, the wheelchair), one short
      // paragraph a place.
      assert.deepEqual(paras, JA);
      // 多く only for a row of cubicles (a maker of toilet cubicles says so).
      assert.deepEqual(paras.map(p => /多い|多く/.test(p)), [false, true, false]);
      assert.doesNotMatch(textOf(fold.innerHTML), /手立て|駅などの、|個室が並ぶ/);
    } else {
      assert.equal(paras.length, 3);
      assert.match(paras[0], /^Doors that open outward are recommended for toilets at home\. They do not hit slippers/);
      assert.match(paras[1], /^In toilets with a row of cubicles, such as at a station, doors that open inward are common, because a door that opened outward would hit people walking past\./);
      assert.match(paras[2], /wheelchair/);
    }
    // Nothing on getting over, or looking over, the partitions.
    assert.doesNotMatch(textOf(page.need('card-theory-09').innerHTML), /乗り越|よじ登|のぞ|覗|climb|look over|peer over|over the top/i);
    // The line at its end is built as 動かして確かめる: a link to the scene
    // of the fold of card 1 of the Toilet door tab (the table itself),
    // named by its tab and number.
    const line = fold.querySelector('.learn-see');
    assert.ok(line.textContent.startsWith(lang === 'ja' ? '表で確かめる：' : 'See the table: '));
    const links = sceneLinks(line);
    assert.deepEqual(links.map(sceneOf), ['toilet-swings-table']);
    assert.equal(links[0].textContent, lang === 'ja' ? '「トイレのドア」タブの1' : 'card 1 of the Toilet door tab');
    assert.equal(links[0].getAttribute('href'), '#toilet-swings-table');
    // The line of 動かして確かめる stays as it was (cards 2 and 3).
    assert.deepEqual(sceneLinks(page.need('card-theory-09').querySelector('.learn-try')).map(sceneOf), ['privacy-locked', 'emergency-groove']);
    // The link opens the fold of the table, open and under the tabs, with
    // its summary in focus and a way back to card 09 under it.
    page.toggle('learn-more-09', true);
    const steps = page.window.history.length;
    page.document._fire(links[0], 'click', { button: 0 });
    assert.equal(page.attr('tab-toilet', 'aria-selected'), 'true');
    assert.equal(page.location.hash, '#toilet-swings-table');
    assert.equal(page.window.history.length, steps + 1);
    assert.equal(page.need('toilet-swings').open, true);
    assert.equal(page.scrolled.at(-1).id, 'toilet-swings');
    assert.equal(page.active.id, 'toilet-swings-summary');
    const back = page.need('scene-back');
    assert.equal(back.textContent, lang === 'ja' ? '← 座学09に戻る' : '← Back to card 09');
    assert.equal(back.parentNode.id, 'toilet-swings');
    const kids = back.parentNode.children;
    assert.equal(kids[kids.indexOf(back) - 1].id, 'toilet-swings-summary');
    page.click('scene-back');
    assert.equal(page.attr('tab-learn', 'aria-selected'), 'true');
    assert.equal(page.active.id, 'card-theory-09-head');
    assert.deepEqual(copy(page.errors), []);
  }
});

test('card 09: the lock of this tool, a privacy lock that keeps no one out, and who does what when someone is shut in; the release is the lock manufacturer’s', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#theory-09' });
    const card = page.need('card-theory-09');
    const paras = card.querySelectorAll(':scope > p.lead').map(p => textOf(p.innerHTML));
    if (lang === 'ja') {
      assert.match(paras[0], /^このツールのトイレの錠には、/);
      assert.equal(page.need('card-theory-09').querySelector('.learn-point').textContent, '要点非常解錠は、外から表示錠を外せるように、錠のメーカーが用意した仕組みです。');
      assert.match(paras[2], /錠のメーカーが、外から表示錠を外せるように用意した仕組みです。/);
      assert.equal(paras[3], '硬貨などがあれば外から外せるので、表示錠は防犯のための錠ではありません。中の人が閉じ込められたときは、外にいる人が非常解錠を使います。非常解錠がなければ、自分で開けようとせずに、施設の人など周りに知らせて助けを呼びます。');
      assert.doesNotMatch(textOf(card.innerHTML), /錠を作った|作った人/);
    } else {
      assert.match(paras[0], /^The toilet lock of this tool has /);
      assert.match(page.need('card-theory-09').querySelector('.learn-point').textContent, /provided by the lock manufacturer/);
      assert.match(paras[3], /^A privacy lock can be released from outside with something like a coin, so it is not a security lock\. If the person inside is shut in, someone outside uses the emergency release\./);
      assert.doesNotMatch(textOf(card.innerHTML), /maker of the lock/);
    }
    assert.deepEqual(copy(page.errors), []);
  }
});

test('card 14: the two wrong openings carry a short tag of what is wrong, left of the result, in the line under the figure (no dotted line, no brackets, no leader)', () => {
  const CAUSE = { ja: { large: '穴が広い', offset: 'ガードピンの側へずれた' }, en: { large: 'Wide opening', offset: 'Moved toward the pin' } };
  const num = (node, name) => Number(node.getAttribute(name));
  const mid = r => num(r, 'y') + num(r, 'height') / 2;
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#strike-three' });
    const D = page.window.LatchDiagrams;
    // The opening that fits has its result alone, in the middle.
    assert.equal(page.need('learn-14-fit').querySelector('[data-part="cause-tag"]'), null);
    const fitTag = page.need('learn-14-fit').querySelector('[data-part="tag"] rect');
    assert.ok(Math.abs(num(fitTag, 'x') + num(fitTag, 'width') / 2 - 180) < 0.5);
    for (const strike of ['large', 'offset']) {
      const svg = page.need('learn-14-' + strike);
      const cause = svg.querySelector('[data-part="cause-tag"]');
      assert.ok(cause, strike);
      assert.equal(cause.textContent, CAUSE[lang][strike]);
      assert.equal(cause.getAttribute('data-strike'), strike);
      assert.doesNotMatch(cause.textContent, /[（）()「」[\]]/);
      // A tag: no leader, no dotted line (fine dots mean where a part was).
      assert.equal(cause.querySelectorAll('line, path, circle').length, 0);
      assert.equal(svg.querySelectorAll('[stroke-dasharray]').length, page.need('learn-14-fit').querySelectorAll('[stroke-dasharray]').length, strike);
      // On the line of the result, at its left; both inside the figure.
      const results = svg.querySelectorAll('[data-part="tag"]');
      assert.equal(results.length, 1);
      const a = cause.querySelector('rect'), b = results[0].querySelector('rect');
      assert.ok(Math.abs(mid(a) - mid(b)) < 0.5, strike);
      assert.ok(num(a, 'x') + num(a, 'width') + 8 <= num(b, 'x'), strike);
      assert.ok(num(a, 'x') >= 6 && num(b, 'x') + num(b, 'width') <= 354, strike);
      // Below every name, its leader and the words of the ring: nothing crosses.
      for (const card of svg.querySelectorAll('[data-part="name-card"], [data-part="pin-note-card"]')) assert.ok(num(card, 'y') + num(card, 'height') <= num(a, 'y'), strike);
      for (const line of svg.querySelectorAll('[data-part$="-label"] line')) assert.ok(Math.max(num(line, 'y1'), num(line, 'y2')) <= num(a, 'y'), strike);
      // At least 11px where the figure is 280px wide.
      const text = cause.querySelector('text');
      assert.ok(D.pxFor(num(text, 'font-size'), 360, 280) >= D.MIN_PX - 1e-9, strike);
    }
    assert.deepEqual(copy(page.errors), []);
  }
});

test('card 21 and the READMEs: one lock in the drawings, and some front doors have two (how many is not said)', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#theory-21' });
    const words = textOf(page.need('card-theory-21').innerHTML);
    assert.match(words, lang === 'ja' ? /錠は1つにした（玄関の扉には、錠が2つ付いたものもある）/ : /Each door has one lock \(some front doors have two\)/);
    assert.doesNotMatch(words, /錠が2つのことが多い|often have two/);
    assert.deepEqual(copy(page.errors), []);
  }
  assert.match(read('README.md'), /- 錠は1つにした。玄関の扉には、錠が2つ付いたものもある\n/);
  assert.match(read('README.en.md'), /- Each door has one lock\. Some front doors have two\n/);
  assert.doesNotMatch(read('README.md') + read('README.en.md'), /錠が2つのことが多い|often have two/);
  // The same in what the drawings of 「ラッチボルト」 and 「デッドボルト」 leave out.
  for (const lang of ['ja', 'en']) {
    for (const tab of ['latch', 'deadbolt']) {
      const page = boot({ lang, hash: '#' + tab });
      const words = textOf(page.need(tab + '-simplified').innerHTML);
      assert.match(words, lang === 'ja' ? /錠は1つにした（玄関の扉には、錠が2つ付いたものもある）/ : /The door has one lock \(some front doors have two\)/, tab);
      assert.doesNotMatch(words, /2つのことが多い|often has two/, tab);
      assert.deepEqual(copy(page.errors), []);
    }
  }
});
