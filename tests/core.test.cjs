'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { load, copy, read } = require('./harness.cjs');
const C = require('../core.js');

test('seven tabs in order, with short names that fit a 44px tab', () => {
  assert.deepEqual(C.TAB_IDS, ['door', 'latch', 'deadbolt', 'hook', 'toilet', 'learn', 'quiz']);
  assert.deepEqual(C.TABS.map(t => t.en), ['Door and frame', 'Latch bolt', 'Deadbolt', 'Hook bolt', 'Toilet door', 'Learn', 'Quiz']);
  assert.deepEqual(C.TABS.map(t => t.ja.replace(/\|/g, '')), ['ドアまわり', 'ラッチボルト', 'デッドボルト', '鎌デッドボルト', 'トイレのドア', '座学', '確認問題']);
  for (const tab of C.TABS) {
    // A line of a Japanese short name is at most three characters where the
    // tabs are narrowest ({…} and […] left out, below 600px), and four where
    // they are wider (^ breaks a line only below 600px).
    for (const line of tab.shortJa.replace(/\{[^{}]*\}|\[[^[\]]*\]/g, '').split(/[|^]/)) assert.ok([...line].length <= 3, tab.shortJa);
    for (const line of tab.shortJa.replace(/[{}[\]^]/g, '').split('|')) assert.ok([...line].length <= 4, tab.shortJa);
    // The short name is the full name, cut only where the tabs are narrowest.
    assert.equal(tab.shortJa.replace(/[{}|[\]^]/g, ''), tab.ja.replace(/\|/g, ''), tab.id);
    // An English short name breaks only at a space or a soft hyphen.
    for (const word of tab.shortEn.split(/[ \u00ad]/)) assert.ok(word.length <= 6, tab.shortEn);
    assert.doesNotMatch(tab.en, /Latchbolt|Hookbolt/);
  }
  assert.equal(C.TABS.find(t => t.id === 'deadbolt').shortEn, 'Dead\u00adbolt');
  // The tabs keep keep-all only for the Japanese names: WebKit does not break a
  // word at its soft hyphen under keep-all (Dead-bolt ran out of its tab).
  const css = read('css/base.css');
  assert.match(css, /\n\.tabs \[role=tab\]\{[^}]*word-break:keep-all/);
  assert.match(css, /\nhtml:lang\(en\) \.tabs \[role=tab\]\{word-break:normal\}\n/);
  // Below 600px: トイレのドア as トイレ, 確認問題 in two lines (the English names stay).
  assert.equal(C.TABS.find(t => t.id === 'toilet').shortJa, 'トイレ[|のドア]');
  assert.equal(C.TABS.find(t => t.id === 'quiz').shortJa, '確認|^問題');
  assert.deepEqual(C.TABS.map(t => t.shortEn).filter(n => /[[\]^]/.test(n)), []);
  assert.equal(C.TAB_IDS.includes(C.RESERVED.tab), false);
});

// The 89 names before the first states of the cards were named: none of
// them changes (they may be printed); the 20 names ending in -start were
// added next to the names of their cards (2026-12-24).
const BEFORE_START = {
  door: ['door-front', 'swing-out', 'swing-in', 'swing-stop-out', 'swing-stop-in', 'handing-out-right', 'handing-out-left', 'handing-in-right', 'handing-in-left',
    'handing-out-right-other-side', 'handing-in-right-other-side', 'handing-four', 'door-edge'],
  latch: ['latch-solid', 'latch-solid-faceplate', 'latch-solid-top', 'latch-solid-room-side', 'latch-parts', 'latch-parts-bevel', 'latch-parts-flat', 'latch-parts-spring',
    'latch-parts-spindle', 'latch-closing', 'latch-closed', 'handle-open', 'swing-compare', 'latch-reversed'],
  deadbolt: ['deadbolt-solid', 'deadbolt-solid-faceplate', 'deadbolt-solid-top', 'deadbolt-solid-room-side', 'deadbolt-parts', 'deadbolt-parts-tip', 'deadbolt-parts-thumbturn',
    'deadbolt-parts-cylinder', 'thumbturn-deadbolted', 'deadbolted-handle', 'key-correct', 'key-wrong', 'thumbturn-inside', 'deadbolt-thrown-close', 'lock-states'],
  hook: ['hook-throw', 'hook-sliding-pull', 'hook-names-meeting', 'hook-names-edge', 'hook-meeting-slide', 'hook-meeting-pull-apart', 'hook-pry-holding', 'hook-pry-out', 'hook-compare-table'],
  toilet: ['toilet-inside', 'toilet-outside', 'privacy-locked', 'emergency-groove', 'emergency-button',
    'locked-empty', 'push-inswing', 'push-inswing-retracted', 'two-ways-emergency', 'two-ways-push']
};
const STARTS = ['door-move-start', 'door-view-start', 'latch-close-start', 'latch-handle-start', 'latch-swing-start', 'latch-reversed-start',
  'deadbolt-thumbturn-start', 'deadbolt-handle-start', 'deadbolt-keys-start', 'deadbolt-thrown-start',
  'hook-throw-start', 'hook-pull-start', 'hook-slide-start', 'hook-apart-start', 'hook-pry-start',
  'toilet-privacy-start', 'toilet-release-start', 'toilet-empty-start', 'toilet-push-start', 'toilet-ways-start'];

// Added after the first states: the fold of the table of how toilet doors
// open (the line 表で確かめる of 座学09 opens it), right after the scenes of
// card 1 whose fold it is.
const FOLDS = ['toilet-swings-table'];
// Added last (2026-12-24): the fold 図の見方（線と模様） of each tab with
// one, at the end of its tab.
const LEGENDS = ['door-legend-fold', 'latch-legend-fold', 'deadbolt-legend-fold', 'hook-legend-fold', 'toilet-legend-fold'];
// Added 2026-12-25: card 3 of 「デッドボルト」 deadbolted with the correct key
// from the outside, right after thumbturn-deadbolted (its end with the thumbturn).
const ENDS = ['key-deadbolted'];

test('the 116 scenes open the tabs of the table, never a tab guessed from the name', () => {
  const counts = Object.fromEntries(Object.entries(C.SCENES).map(([tab, list]) => [tab, list.length]));
  assert.deepEqual(counts, { door: 16, latch: 19, deadbolt: 21, hook: 15, toilet: 17, learn: 28 });
  assert.equal(C.SCENE_NAMES.length, 116);
  assert.equal(new Set(C.SCENE_NAMES).size, 116);
  assert.equal(C.SCENES.deadbolt[C.SCENES.deadbolt.indexOf('thumbturn-deadbolted') + 1], 'key-deadbolted');
  // Names are only added: the 89 before keep their order in each tab, and
  // the added ones are the first states of cards, each ending in -start,
  // and the fold of the toilet table.
  for (const [tab, before] of Object.entries(BEFORE_START)) {
    assert.deepEqual(C.SCENES[tab].filter(n => before.includes(n)), before, tab);
    assert.deepEqual(C.SCENES[tab].filter(n => !before.includes(n) && !FOLDS.includes(n) && !LEGENDS.includes(n) && !ENDS.includes(n)), STARTS.filter(n => C.sceneTab(n) === tab), tab);
    // The legend is the last name of its tab, and opens its fold.
    assert.equal(C.SCENES[tab][C.SCENES[tab].length - 1], tab + '-legend-fold', tab);
    assert.equal(C.legendFold(tab + '-legend-fold'), tab + '-legend', tab);
  }
  assert.deepEqual(Object.keys(C.LEGEND_FOLDS), LEGENDS);
  assert.equal(C.legendFold('toilet-swings-table'), null);
  assert.equal(C.legendFold('constructor'), null);
  assert.deepEqual(C.SCENES.toilet.slice(0, 3), ['toilet-inside', 'toilet-outside', 'toilet-swings-table']);
  for (const name of FOLDS) assert.equal(C.sceneTab(name), 'toilet');
  assert.equal(STARTS.length, 20);
  for (const name of STARTS) assert.match(name, /-start$/);
  for (const name of C.SCENE_NAMES) {
    assert.match(name, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.equal(C.TAB_IDS.includes(name), false, name);
    assert.equal(name.startsWith(C.RESERVED.prefix), false, name);
  }
  assert.equal(C.sceneTab('door-stop'), 'learn');
  assert.equal(C.sceneTab('swing-compare'), 'latch');
  assert.equal(C.sceneTab('lock-states'), 'deadbolt');
  assert.equal(C.sceneTab('theory-20'), 'learn');
  assert.equal(C.sceneTab('theory-21'), 'learn');
  assert.equal(C.sceneTab('theory-22'), null);
  assert.equal(C.sceneTab('padlock-shim'), null);
  assert.deepEqual(C.SCENES.learn.slice(0, 2), ['theory-01', 'theory-02']);
});

test('every card of the five tabs that move has its first state as a scene of its tab (the link of its round number)', () => {
  const cards = Object.keys(C.CARD_START);
  assert.equal(cards.length, 30);
  for (const tab of ['door', 'latch', 'deadbolt', 'hook', 'toilet']) {
    const own = cards.filter(id => id.startsWith('card-' + tab + '-'));
    assert.equal(own.length, 6, tab);
    for (const id of own) assert.equal(C.sceneTab(C.cardStart(id)), tab, id);
  }
  // Each name added is the first state of one card; the other cards keep
  // the name their first state already had.
  assert.deepEqual(Object.values(C.CARD_START).filter(n => /-start$/.test(n)).sort(), STARTS.slice().sort());
  assert.deepEqual(Object.values(C.CARD_START).filter(n => !/-start$/.test(n)),
    ['door-front', 'swing-out', 'handing-out-right', 'door-edge', 'latch-solid', 'latch-parts', 'deadbolt-solid', 'deadbolt-parts', 'hook-names-meeting', 'toilet-inside']);
  assert.equal(C.cardStart('card-theory-01'), null);
  assert.equal(C.cardStart('constructor'), null);
});

test('a #fragment opens a known tab or scene and nothing else', () => {
  assert.deepEqual(C.hashTarget('#door'), { tab: 'door', scene: null });
  assert.deepEqual(C.hashTarget('quiz'), { tab: 'quiz', scene: null });
  assert.deepEqual(C.hashTarget('#swing-compare'), { tab: 'latch', scene: 'swing-compare' });
  assert.deepEqual(C.hashTarget('#door%2Dfront'), { tab: 'door', scene: 'door-front' });
  for (const bad of ['', '#', '#nope', '#__proto__', '#constructor', '#toString', '#%E0%A4%A', '#padlock', '#<img src=x>', null, undefined, 42]) {
    assert.equal(C.hashTarget(bad), null, String(bad));
  }
});

test('only the language and the theme are read and saved, under the prefix, with allowed values', () => {
  const win = load(['core.js'], { storage: { 'latch-and-deadbolt-lang': 'en', 'latch-and-deadbolt-theme': 'blue' } });
  const L = win.LatchCore;
  assert.equal(L.initialLang('?lang=ja'), 'ja');
  assert.equal(L.initialLang('?lang=fr'), 'en');
  assert.equal(L.initialLang(''), 'en');
  assert.equal(L.initialTheme(true), 'dark');
  assert.equal(L.initialTheme(false), 'light');
  assert.equal(L.savePref('lang', 'ja'), true);
  assert.equal(L.savePref('lang', 'fr'), false);
  assert.equal(L.savePref('theme', 'dark'), true);
  assert.equal(L.savePref('tab', 'door'), false);
  assert.deepEqual(win._record.writes, [['latch-and-deadbolt-lang', 'ja'], ['latch-and-deadbolt-theme', 'dark']]);
  const empty = load(['core.js']);
  assert.equal(empty.LatchCore.initialLang(''), 'ja');
  assert.equal(empty.LatchCore.initialTheme(false), 'light');
  // Storage that throws (some browsers on file://) changes nothing.
  const broken = load(['core.js'], { storageThrows: true });
  assert.equal(broken.LatchCore.initialLang(''), 'ja');
  assert.equal(broken.LatchCore.initialTheme(true), 'dark');
  assert.equal(broken.LatchCore.savePref('lang', 'en'), false);
});

test('the address follows a switch of language only when it names one', () => {
  assert.equal(C.langUrl('file:///a/index.html?lang=ja#door', 'en'), 'file:///a/index.html?lang=en#door');
  assert.equal(C.langUrl('file:///a/index.html?lang=en', 'en'), null);
  assert.equal(C.langUrl('file:///a/index.html#door', 'en'), null);
  assert.equal(C.langUrl('not a url', 'en'), null);
});

test('a tab registers once, by a known id, with panel()', () => {
  const win = load(['core.js']);
  const L = win.LatchCore;
  assert.throws(() => L.register({ id: 'padlock', panel() { return ''; } }), /Unknown tab/);
  assert.throws(() => L.register({ id: 'door' }), /panel/);
  assert.throws(() => L.register({ id: 'door', panel() { return ''; }, bind: 1 }), /bind/);
  const def = { id: 'door', panel() { return ''; } };
  assert.equal(L.register(def), def);
  assert.throws(() => L.register({ id: 'door', panel() { return ''; } }), /twice/);
  assert.equal(L.tabModule('door'), def);
  assert.equal(L.tabModule('latch'), null);
  assert.deepEqual(copy(L.tabModules().map(m => m.id)), ['door']);
});

test('the shared teaching values (thickness of the door = 1)', () => {
  const M = C.MODEL;
  assert.deepEqual([M.door, M.deadboltOut, M.deadboltThick, M.faceplate, M.strikePlate, M.strikeBox, M.gap], [1, 0.70, 0.30, 0.11, 0.10, 0.69, 0.14]);
  // The bevel is as long as the latch bolt stands out: past the faceplate
  // the bolt is the triangle of the bevel alone.
  assert.deepEqual([M.latchOut, M.latchThick, M.bevel], [0.35, 0.30, 0.35]);
  assert.deepEqual(M.pin, { thick: 0.08, free: 0.35, pressed: 0.14, fromLatch: 0.04 });
  assert.deepEqual(M.stop, { reach: 0.22, thick: 0.18 });
  assert.deepEqual(M.strikeOpening, { room: 0.14, large: 0.16, offset: 0.14 });
  assert.deepEqual(M.plan, { width: 1, unit: 110, wall: 0.26, thick: 0.07, stopReach: 0.13, stopDepth: 0.11, hinge: 0.04, mark: 0.06, hit: 30 });
  // The latch bolt reaches past the gap and the strike plate into the box.
  assert.ok(M.latchOut > M.gap + M.strikePlate && M.latchOut < M.deadboltOut);
  // A pressed pin ends at the face of the strike; a free one (the door
  // open, or the pin in an opening of the strike) as far out as the latch bolt.
  assert.ok(Math.abs(M.pin.pressed - M.gap) < 1e-9);
  assert.ok(Math.abs(M.pin.free - M.latchOut) < 1e-9);
  assert.ok(Object.isFrozen(M) && Object.isFrozen(M.pin));
});

test('where the parts sit: the stop and the bevel on the closing side, the rest on the other', () => {
  assert.deepEqual({ ...C.arrangement('in') }, { closing: 'outside', stop: 'outside', bevel: 'outside', flat: 'room', lip: 'room', pin: 'room' });
  assert.deepEqual({ ...C.arrangement('out') }, { closing: 'room', stop: 'room', bevel: 'room', flat: 'outside', lip: 'outside', pin: 'outside' });
  // Reversed: only the bevel and the flat side swap.
  assert.deepEqual({ ...C.arrangement('out', 'reversed') }, { closing: 'room', stop: 'room', bevel: 'outside', flat: 'room', lip: 'outside', pin: 'outside' });
  assert.throws(() => C.arrangement('sideways'), RangeError);
});

test('the front door: closing, the handle, the thumbturn and the keys (table of expected values)', () => {
  const open = C.lockState({ swing: 'out', door: 'open' });
  // Closed with the deadbolt in: pushed in by the lip, out in the opening, latched.
  const shut = C.close(open);
  assert.equal(shut.blocked, null);
  assert.deepEqual(shut.steps.map(s => [s.door, s.latch]), [['closing', 'pushedIn'], ['closed', 'out']]);
  assert.equal(C.stateName(shut.state), 'latched');
  // Deadbolt out: it meets the frame, and the door stays open.
  const thrown = C.close(C.turn(open));
  assert.equal(thrown.blocked, 'frame');
  assert.equal(C.stateName(thrown.state), 'open');
  // Reversed: the flat side meets the lip of the strike.
  const reversed = C.close(C.lockState({ mount: 'reversed' }));
  assert.equal(reversed.blocked, 'strike');
  assert.equal(reversed.state.door, 'open');
  // Latched, handle: pulled in while held, the door opens, out again after.
  const latched = shut.state;
  const h = C.handle(latched);
  assert.deepEqual(h.steps.map(s => [s.latch, s.door]), [['retracted', 'open'], ['out', 'open']]);
  assert.equal(h.opened, true);
  assert.equal(C.stateName(h.state), 'open');
  // Latched, thumbturn: deadbolted.
  const deadbolted = C.turn(latched);
  assert.equal(C.stateName(deadbolted), 'deadbolted');
  assert.equal(C.locked(deadbolted), true);
  assert.equal(C.locked(latched), false);
  // Deadbolted, handle: the latch bolt moves only while held; still deadbolted.
  const h2 = C.handle(deadbolted);
  assert.deepEqual(h2.steps.map(s => [s.latch, s.door]), [['retracted', 'closed'], ['out', 'closed']]);
  assert.equal(h2.opened, false);
  assert.equal(C.stateName(h2.state), 'deadbolted');
  // Deadbolted, the correct key or the thumbturn: latched. A wrong key: no change.
  assert.equal(C.stateName(C.key(deadbolted)), 'latched');
  assert.equal(C.stateName(C.turn(deadbolted)), 'latched');
  assert.deepEqual(C.wrongKey(deadbolted), deadbolted);
  // Open door, thumbturn: the deadbolt stays out, the door stays open.
  const outOpen = C.turn(open);
  assert.equal(outOpen.deadbolt, 'out');
  assert.equal(C.stateName(outOpen), 'open');
});

test('pushing from the side: the bevel gives way, the flat side and a pressed pin do not', () => {
  const inShut = C.close(C.lockState({ swing: 'in' })).state;
  const push = C.pushSide(inShut);
  assert.equal(push.result, 'bevel');
  assert.equal(push.steps[0].latch, 'retracted');
  assert.equal(push.opened, true);
  const outShut = C.close(C.lockState({ swing: 'out' })).state;
  assert.equal(C.pushSide(outShut).result, 'flatFace');
  assert.equal(C.pushSide(outShut).latchMoves, false);
  assert.equal(C.pushSide(C.lockState({ swing: 'in' })).result, 'notClosed');
  // A deadbolt does not move: the latch bolt gives way, the door stays shut.
  const bolted = C.pushSide(C.turn(inShut));
  assert.equal(bolted.opened, false);
  assert.equal(bolted.state.door, 'closed');
  // A deadlatch with its pin pressed holds; a free pin goes in with the latch bolt.
  assert.equal(C.pushSide(Object.assign({}, inShut, { pin: 'pressed' })).result, 'pinned');
  assert.equal(C.pushSide(Object.assign({}, inShut, { pin: 'free' })).pinMoves, true);
});

test('the toilet: privacy lock, emergency release, closing an empty locked door, pushing from the side', () => {
  const shut = C.close(C.lockState({ swing: 'in' })).state;
  const occupied = C.turnKnob(shut);
  assert.equal(occupied.privacy, 'occupied');
  assert.equal(C.handle(occupied).moved, false);
  for (const kind of ['groove', 'button']) {
    const freed = C.emergency(occupied, kind);
    assert.equal(freed.privacy, 'vacant');
    assert.equal(C.handle(freed).opened, true);
  }
  assert.throws(() => C.emergency(occupied, 'coin'), RangeError);
  // Open, occupied, closed: shut, and the handle outside does nothing.
  const empty = C.close(C.turnKnob(C.lockState({ swing: 'in', door: 'open' })));
  assert.equal(empty.state.door, 'closed');
  assert.equal(C.handle(empty.state).moved, false);
  // Occupied and shut, pushed from the side: it opens and stays occupied.
  const pushed = C.pushSide(occupied);
  assert.equal(pushed.opened, true);
  assert.equal(pushed.state.privacy, 'occupied');
});

test('the deadlatch, four ways, and the three openings of the strike', () => {
  assert.deepEqual(C.deadlatch('pressed', 'side'), { latchMoves: false, pinMoves: false });
  assert.deepEqual(C.deadlatch('pressed', 'handle'), { latchMoves: true, pinMoves: false });
  assert.deepEqual(C.deadlatch('free', 'side'), { latchMoves: true, pinMoves: true });
  // A free guard pin goes in with the latch bolt, whatever moves the bolt
  // (the drawings of 座学12 show this lock; how the pin moves differs between locks).
  assert.deepEqual(C.deadlatch('free', 'handle'), { latchMoves: true, pinMoves: true });
  assert.deepEqual(C.strikeTest('fit'), { pin: 'pressed', latchMoves: false, pinMoves: false });
  for (const s of ['large', 'offset']) assert.deepEqual(C.strikeTest(s), { pin: 'free', latchMoves: true, pinMoves: true });
});

test('the hook bolt and the straight deadbolt in the three cases', () => {
  assert.equal(C.pry(3), 0.9);
  assert.equal(C.pry(4), 1.2);
  assert.throws(() => C.pry(7), RangeError);
  const pull = C.HOOK.pull;
  for (const scene of ['sliding', 'meetingApart']) {
    assert.equal(C.hookBolt('straight', scene, pull).out, true, scene);
    assert.deepEqual(C.hookBolt('hook', scene, pull), { move: C.HOOK.c, out: false, stopped: true, axis: 'along' });
  }
  for (const bolt of ['straight', 'hook']) assert.equal(C.hookBolt(bolt, 'meetingSlide', pull).move, 0);
  // The hook of the hinged door has one step of the slider as its play: the
  // door opens a little with the first step, as the straight one does, and
  // stops there (card 6).
  assert.equal(C.HOOK.pryPlay, C.HOOK.pryStep);
  for (let k = 0; k <= 6; k++) {
    assert.equal(C.hookBolt('straight', 'swingPry', C.pry(k)).out, k >= 4, 'k=' + k);
    assert.equal(C.hookBolt('hook', 'swingPry', C.pry(k)).move, k === 0 ? 0 : C.HOOK.pryPlay, 'k=' + k);
    assert.equal(C.hookBolt('hook', 'swingPry', C.pry(k)).stopped, k >= 1, 'k=' + k);
    assert.equal(C.hookBolt('hook', 'swingPry', C.pry(k)).out, false);
  }
});

test('the door tab: sides, handing, dragging and the slider (table of expected values)', () => {
  assert.deepEqual(['out', 'in'].map(s => [C.hingeAxisSide(s), C.stopSide(s), C.pullSide(s)]), [['outside', 'room', 'outside'], ['room', 'outside', 'room']]);
  assert.deepEqual([C.hingeSeen('right', 'pull'), C.hingeSeen('right', 'other'), C.hingeSeen('left', 'other')], ['right', 'left', 'right']);
  assert.deepEqual([C.startHinge('out'), C.startHinge('in')], ['right', 'left']);
  assert.deepEqual([C.handing(C.startHinge('out')), C.handing(C.startHinge('in'))], ['right', 'left']);
  assert.deepEqual(C.dragDoor(0, -10, -10), { raw: 0, angle: 0, blocked: true });
  assert.deepEqual([2, 45, 88, 130].map(v => C.dragDoor(0, v, v)), [
    { raw: 0, angle: 0, blocked: false }, { raw: 45, angle: 45, blocked: false },
    { raw: 90, angle: 90, blocked: false }, { raw: 90, angle: 90, blocked: false }]);
  // Small steps add up while dragging.
  let a = 10; for (let i = 0; i < 10; i++) a = C.dragDoor(a, 0.4, 20).raw;
  assert.ok(Math.abs(a - 14) < 1e-9);
  assert.deepEqual(C.sliderDoor(2), { angle: 2, blocked: false });
  assert.equal(C.sliderBlocked(0, 'ArrowLeft'), true);
  assert.equal(C.sliderBlocked(0, 'PageDown'), true);
  assert.equal(C.sliderBlocked(0, 'ArrowRight'), false);
  assert.equal(C.sliderBlocked(5, 'ArrowLeft'), false);
});

test('the same operation gives the same result', () => {
  const run = () => JSON.stringify([C.close(C.lockState()), C.handle(C.turn(C.close(C.lockState()).state)), C.pushSide(C.close(C.lockState({ swing: 'in' })).state), C.hookBolt('hook', 'swingPry', C.pry(5)), C.dragDoor(30, 7, 12)]);
  assert.equal(run(), run());
  assert.throws(() => C.lockState({ door: 'ajar' }), RangeError);
  assert.throws(() => C.lockState({ handleLocked: 'yes' }), TypeError);
});
