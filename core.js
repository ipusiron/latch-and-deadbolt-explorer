(function (root, factory) {
  'use strict';

  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.LatchCore = api;
}(typeof globalThis === 'object' ? globalThis : this, function (root) {
  'use strict';

  // ---- The tool, its tabs and the names of its scenes.

  const SLUG = 'latch-and-deadbolt-explorer';
  // Only the language and the theme are saved, under this prefix.
  const PREFIX = 'latch-and-deadbolt-';
  const LANGS = Object.freeze(['ja', 'en']);
  const THEMES = Object.freeze(['light', 'dark']);

  function deepFreeze(value) {
    if (value && typeof value === 'object' && !Object.isFrozen(value)) {
      Object.freeze(value);
      Object.keys(value).forEach(function (key) { deepFreeze(value[key]); });
    }
    return value;
  }

  // The seven tabs, in order. ja and en are the full names; | marks where a
  // Japanese name may break (<wbr>), and \u00ad is a soft hyphen. The full
  // name is always the name read aloud; the short name is shown on narrow
  // screens. {…} in a short name is left out where the tabs are narrowest
  // (one row of seven, below 24rem): 鎌デッドボルト shows as 鎌 there.
  // Below 600px (where the names are 12px), […] is left out (トイレのドア
  // shows as トイレ) and ^ breaks the line (確認問題 in two lines).
  const TABS = deepFreeze([
    { id: 'door', ja: 'ドアまわり', en: 'Door and frame', shortJa: 'ドア|まわり', shortEn: 'Door' },
    { id: 'latch', ja: 'ラッチボルト', en: 'Latch bolt', shortJa: 'ラッチ|ボルト', shortEn: 'Latch bolt' },
    { id: 'deadbolt', ja: 'デッドボルト', en: 'Deadbolt', shortJa: 'デッド|ボルト', shortEn: 'Dead\u00adbolt' },
    { id: 'hook', ja: '鎌デッド|ボルト', en: 'Hook bolt', shortJa: '鎌{デッド|ボルト}', shortEn: 'Hook bolt' },
    { id: 'toilet', ja: 'トイレの|ドア', en: 'Toilet door', shortJa: 'トイレ[|のドア]', shortEn: 'Toilet door' },
    { id: 'learn', ja: '座学', en: 'Learn', shortJa: '座学', shortEn: 'Learn' },
    { id: 'quiz', ja: '確認問題', en: 'Quiz', shortJa: '確認|^問題', shortEn: 'Quiz' }
  ]);
  const TAB_IDS = Object.freeze(TABS.map(function (tab) { return tab.id; }));
  // Kept for a later stage: no tab and no scene uses these names yet.
  const RESERVED = Object.freeze({ tab: 'padlock', prefix: 'padlock-' });

  // Every scene (a card and the state it stops in) that a URL can open
  // with #<name>, by the tab that shows it. A scene opens the tab of this
  // table, never one guessed from its name. Names printed on paper never
  // change.
  // The names ending in -start (2026-12-24) open a card in its first state,
  // before any press: the number of the card links to them (CARD_START).
  // toilet-swings-table (added after them) opens the fold of the table of
  // how toilet doors open (the line 表で確かめる of 座学09 links to it).
  // The names ending in -legend-fold open the fold 図の見方（線と模様） of
  // their tab (LEGEND_FOLDS), so that it can be captured. key-deadbolted
  // (added 2026-12-25, next to thumbturn-deadbolted) is card 3 of
  // 「デッドボルト」 deadbolted with the correct key from the outside.
  const SCENES = deepFreeze({
    door: ['door-front', 'swing-out', 'swing-in', 'door-move-start', 'swing-stop-out', 'swing-stop-in',
      'handing-out-right', 'handing-out-left', 'handing-in-right', 'handing-in-left',
      'door-view-start', 'handing-out-right-other-side', 'handing-in-right-other-side', 'handing-four', 'door-edge', 'door-legend-fold'],
    latch: ['latch-solid', 'latch-solid-faceplate', 'latch-solid-top', 'latch-solid-room-side',
      'latch-parts', 'latch-parts-bevel', 'latch-parts-flat', 'latch-parts-spring', 'latch-parts-spindle',
      'latch-close-start', 'latch-closing', 'latch-closed', 'latch-handle-start', 'handle-open',
      'latch-swing-start', 'swing-compare', 'latch-reversed-start', 'latch-reversed', 'latch-legend-fold'],
    deadbolt: ['deadbolt-solid', 'deadbolt-solid-faceplate', 'deadbolt-solid-top', 'deadbolt-solid-room-side',
      'deadbolt-parts', 'deadbolt-parts-tip', 'deadbolt-parts-thumbturn', 'deadbolt-parts-cylinder',
      'deadbolt-thumbturn-start', 'thumbturn-deadbolted', 'key-deadbolted', 'deadbolt-handle-start', 'deadbolted-handle',
      'deadbolt-keys-start', 'key-correct', 'key-wrong', 'thumbturn-inside',
      'deadbolt-thrown-start', 'deadbolt-thrown-close', 'lock-states', 'deadbolt-legend-fold'],
    hook: ['hook-throw-start', 'hook-throw', 'hook-pull-start', 'hook-sliding-pull', 'hook-names-meeting', 'hook-names-edge',
      'hook-slide-start', 'hook-meeting-slide', 'hook-apart-start', 'hook-meeting-pull-apart',
      'hook-pry-start', 'hook-pry-holding', 'hook-pry-out', 'hook-compare-table', 'hook-legend-fold'],
    toilet: ['toilet-inside', 'toilet-outside', 'toilet-swings-table', 'toilet-privacy-start', 'privacy-locked',
      'toilet-release-start', 'emergency-groove', 'emergency-button', 'toilet-empty-start', 'locked-empty',
      'toilet-push-start', 'push-inswing', 'push-inswing-retracted', 'toilet-ways-start', 'two-ways-emergency', 'two-ways-push', 'toilet-legend-fold'],
    learn: Array.from({ length: 21 }, function (_, i) { return 'theory-' + String(i + 1).padStart(2, '0'); })
      .concat(['deadlatch-four', 'deadlatch-pressed-push', 'strike-three', 'strike-fit-push',
        'strike-large-push', 'strike-offset-push', 'door-stop'])
  });
  const SCENE_TAB = new Map();
  Object.keys(SCENES).forEach(function (tab) {
    SCENES[tab].forEach(function (name) { SCENE_TAB.set(name, tab); });
  });
  const SCENE_NAMES = Object.freeze(Array.from(SCENE_TAB.keys()));
  function sceneTab(name) { return SCENE_TAB.has(name) ? SCENE_TAB.get(name) : null; }
  // The fold of the legend each -legend-fold scene opens (the page opens
  // it, as no card of the tab is concerned), by the scene name.
  const LEGEND_FOLDS = deepFreeze({
    'door-legend-fold': 'door-legend', 'latch-legend-fold': 'latch-legend', 'deadbolt-legend-fold': 'deadbolt-legend',
    'hook-legend-fold': 'hook-legend', 'toilet-legend-fold': 'toilet-legend'
  });
  function legendFold(name) { return Object.prototype.hasOwnProperty.call(LEGEND_FOLDS, name) ? LEGEND_FOLDS[name] : null; }
  // The first state of each card of the five tabs that move, by the id of
  // the card: the round number of the card is a link to this scene, so
  // that the address of a card can be passed on. A card whose first state
  // already had a name keeps it.
  const CARD_START = deepFreeze({
    'card-door-front': 'door-front', 'card-door-swing': 'swing-out', 'card-door-move': 'door-move-start',
    'card-door-hinge': 'handing-out-right', 'card-door-view': 'door-view-start', 'card-door-edge': 'door-edge',
    'card-latch-solid': 'latch-solid', 'card-latch-parts': 'latch-parts', 'card-latch-close': 'latch-close-start',
    'card-latch-handle': 'latch-handle-start', 'card-latch-swing': 'latch-swing-start', 'card-latch-reversed': 'latch-reversed-start',
    'card-deadbolt-solid': 'deadbolt-solid', 'card-deadbolt-parts': 'deadbolt-parts', 'card-deadbolt-thumbturn': 'deadbolt-thumbturn-start',
    'card-deadbolt-handle': 'deadbolt-handle-start', 'card-deadbolt-keys': 'deadbolt-keys-start', 'card-deadbolt-thrown': 'deadbolt-thrown-start',
    'card-hook-throw': 'hook-throw-start', 'card-hook-pull': 'hook-pull-start', 'card-hook-names': 'hook-names-meeting',
    'card-hook-slide': 'hook-slide-start', 'card-hook-apart': 'hook-apart-start', 'card-hook-pry': 'hook-pry-start',
    'card-toilet-sides': 'toilet-inside', 'card-toilet-privacy': 'toilet-privacy-start', 'card-toilet-release': 'toilet-release-start',
    'card-toilet-empty': 'toilet-empty-start', 'card-toilet-push': 'toilet-push-start', 'card-toilet-ways': 'toilet-ways-start'
  });
  function cardStart(cardId) { return Object.prototype.hasOwnProperty.call(CARD_START, cardId) ? CARD_START[cardId] : null; }

  // The target of a #fragment: a tab, a scene, or nothing. Only names from
  // the two tables count; anything else is ignored and never shown.
  function hashTarget(hash) {
    if (typeof hash !== 'string' || !hash || hash === '#') return null;
    let name = hash.charAt(0) === '#' ? hash.slice(1) : hash;
    try { name = decodeURIComponent(name); } catch (_) { return null; }
    if (TAB_IDS.indexOf(name) >= 0) return { tab: name, scene: null };
    const tab = sceneTab(name);
    return tab ? { tab: tab, scene: name } : null;
  }

  // ---- Saved settings: the language and the theme only. Every read and
  // write is guarded, and only allowed values are read or written.

  function readPref(name, allowed, fallback) {
    try {
      const value = root.localStorage.getItem(PREFIX + name);
      return allowed.indexOf(value) >= 0 ? value : fallback;
    } catch (_) { return fallback; }
  }
  const PREF_VALUES = Object.freeze({ lang: LANGS, theme: THEMES });
  function savePref(name, value) {
    if (!Object.prototype.hasOwnProperty.call(PREF_VALUES, name) || PREF_VALUES[name].indexOf(value) < 0) return false;
    try { root.localStorage.setItem(PREFIX + name, value); return true; } catch (_) { return false; }
  }
  // ?lang=ja|en, then the saved language, then Japanese. The language of
  // the browser is not used.
  function initialLang(search) {
    let query = null;
    try { query = new URLSearchParams(search || '').get('lang'); } catch (_) { query = null; }
    return LANGS.indexOf(query) >= 0 ? query : readPref('lang', LANGS, 'ja');
  }
  // The saved theme, then the color scheme of the system.
  function initialTheme(prefersDark) {
    return readPref('theme', THEMES, prefersDark ? 'dark' : 'light');
  }
  // When the address names a language, the address follows a switch of
  // the language: the new address, or null when nothing changes.
  function langUrl(href, lang) {
    try {
      const url = new URL(href);
      if (!url.searchParams.has('lang') || url.searchParams.get('lang') === lang) return null;
      url.searchParams.set('lang', lang);
      return url.href;
    } catch (_) { return null; }
  }

  // ---- The modules of the tabs. Each tab file registers one object; the
  // app builds the page from them (see the contract in each tab file).

  const registry = new Map();
  // place(ctx): where the tab is, as options its reveal() can show again
  // (for the way back from a lesson card).
  const HOOKS = Object.freeze(['bind', 'show', 'stop', 'scene', 'reveal', 'place']);
  function register(def) {
    if (!def || typeof def !== 'object') throw new TypeError('A module must be an object.');
    if (TAB_IDS.indexOf(def.id) < 0) throw new RangeError('Unknown tab: ' + def.id);
    if (registry.has(def.id)) throw new Error('The tab ' + def.id + ' is registered twice.');
    if (typeof def.panel !== 'function') throw new TypeError('The module ' + def.id + ' needs panel(ctx).');
    HOOKS.forEach(function (name) {
      if (def[name] !== undefined && typeof def[name] !== 'function') throw new TypeError(def.id + '.' + name + ' must be a function.');
    });
    registry.set(def.id, def);
    return def;
  }
  function tabModule(id) { return registry.has(id) ? registry.get(id) : null; }
  function tabModules() { return TAB_IDS.map(tabModule).filter(Boolean); }

  // ---- Values shared by the 2D drawings and the 3D view. Teaching values,
  // not the dimensions of any product: the thickness of the door is 1.

  const MODEL = deepFreeze({
    door: 1,
    deadboltOut: 0.70, deadboltThick: 0.30,
    latchOut: 0.35, latchThick: 0.30,
    // The bevel runs from the tip back 0.35, across the whole thickness: all
    // of the latch bolt that stands out past the faceplate is the triangle of
    // the bevel (the side of the bevel has no flat part past the faceplate).
    // The slope shows in the gap, so that a flat plate slid along the door
    // edge meets it and pushes the latch bolt in.
    bevel: 0.35,
    faceplate: 0.11, strikePlate: 0.10, strikeBox: 0.69,
    // From the face of the faceplate to the face of the strike.
    gap: 0.14,
    // The guard pin: free (nothing presses it, as with the door open, or in
    // an opening of the strike), its tip is level with the tip of the latch
    // bolt; pressed in by the face of the strike, level with that face.
    pin: { thick: 0.08, free: 0.35, pressed: 0.14, fromLatch: 0.04 },
    stop: { reach: 0.22, thick: 0.18 },
    lip: { length: 0.25, angle: 30 },
    // The opening of the strike: the latch bolt plus room on the side of
    // the bevel; too large (toward the lip) and moved (toward the lip).
    strikeOpening: { room: 0.14, large: 0.16, offset: 0.14 },
    // The plans of the door (the width of the door is 1, drawn 110 units).
    // hit: the radius in units round the drag mark that takes the pointer
    // (about 23px on a 320px screen, 29px at 390px).
    plan: { width: 1, unit: 110, wall: 0.26, thick: 0.07, stopReach: 0.13, stopDepth: 0.11, hinge: 0.04, mark: 0.06, hit: 30 }
  });

  // ---- The states of the lock (teaching rules). The figures are drawn
  // with the door on the left, the frame on the right, the outside up and
  // the room down. A side is 'outside' (室外側) or 'room' (室内側).

  const SWINGS = Object.freeze(['out', 'in']);
  const MOUNTS = Object.freeze(['correct', 'reversed']);
  function check(value, list, name) {
    if (list.indexOf(value) < 0) throw new RangeError(name + ' must be one of: ' + list.join(', ') + '.');
    return value;
  }
  function otherSide(side) { return check(side, ['outside', 'room'], 'side') === 'outside' ? 'room' : 'outside'; }

  // Where each part sits. The door stop and the bevel are on the side the
  // door moves toward as it closes; the flat side, the lip of the strike
  // and the guard pin on the other. A latch bolt fitted the wrong way
  // round swaps only the bevel and the flat side.
  function arrangement(swing, mount) {
    check(swing, SWINGS, 'swing');
    const m = mount === undefined ? 'correct' : check(mount, MOUNTS, 'mount');
    const closing = swing === 'in' ? 'outside' : 'room';
    const back = otherSide(closing);
    return Object.freeze({
      closing: closing, stop: closing,
      bevel: m === 'correct' ? closing : back, flat: m === 'correct' ? back : closing,
      lip: back, pin: back
    });
  }

  const DOORS = Object.freeze(['open', 'closing', 'closed']);
  const LATCHES = Object.freeze(['out', 'pushedIn', 'retracted']);
  const BOLTS = Object.freeze(['in', 'out']);
  const PRIVACY = Object.freeze(['vacant', 'occupied']);
  const PINS = Object.freeze(['none', 'pressed', 'free']);
  const LOCK_START = Object.freeze({ swing: 'out', mount: 'correct', door: 'open', latch: 'out', deadbolt: 'in', privacy: 'vacant', handleLocked: false, pin: 'none' });
  // A state of the lock, with the start values for what is not given.
  function lockState(over) {
    const s = Object.assign({}, LOCK_START, over || {});
    check(s.swing, SWINGS, 'swing'); check(s.mount, MOUNTS, 'mount'); check(s.door, DOORS, 'door');
    check(s.latch, LATCHES, 'latch'); check(s.deadbolt, BOLTS, 'deadbolt'); check(s.privacy, PRIVACY, 'privacy');
    check(s.pin, PINS, 'pin');
    if (typeof s.handleLocked !== 'boolean') throw new TypeError('handleLocked must be true or false.');
    return s;
  }
  const with_ = function (s, over) { return Object.assign({}, s, over); };
  // The name of the state of a front door: 'open' (扉が開いた状態),
  // 'latched' (仮締まり・アンロック状態) or 'deadbolted' (本締まり・ロック状態).
  function stateName(state) {
    const s = lockState(state);
    if (s.door !== 'closed') return 'open';
    return s.deadbolt === 'out' ? 'deadbolted' : 'latched';
  }
  function locked(state) { return stateName(state) === 'deadbolted'; }

  // Close the door. steps lists the states on the way (the latch bolt
  // pushed in by the lip, then out in the opening); blocked says what
  // stopped the door: 'frame' (the deadbolt is out) or 'strike' (the flat
  // side of a reversed latch bolt meets the lip).
  function close(state) {
    const s = lockState(state);
    if (s.door === 'closed') return { state: s, steps: [], blocked: null };
    if (s.deadbolt === 'out') return { state: with_(s, { door: 'open' }), steps: [], blocked: 'frame' };
    if (s.mount === 'reversed') return { state: with_(s, { door: 'open' }), steps: [], blocked: 'strike' };
    const pushed = with_(s, { door: 'closing', latch: 'pushedIn' });
    const done = with_(s, { door: 'closed', latch: 'out' });
    return { state: done, steps: [pushed, done], blocked: null };
  }

  // Operate the handle and let go: steps is [while held, after letting go].
  // With the privacy lock on, the handle does not move.
  function handle(state) {
    const s = lockState(state);
    if (s.handleLocked) return { state: s, steps: [], moved: false, opened: false };
    const opened = s.door === 'closed' && s.deadbolt === 'in';
    const held = with_(s, { latch: 'retracted', door: opened ? 'open' : s.door });
    const after = with_(held, { latch: 'out' });
    return { state: after, steps: [held, after], moved: true, opened: opened };
  }

  // The thumbturn and the correct key move the deadbolt in or out; a key
  // that does not fit changes nothing.
  function turn(state) {
    const s = lockState(state);
    return with_(s, { deadbolt: s.deadbolt === 'in' ? 'out' : 'in' });
  }
  function key(state) { return turn(state); }
  function wrongKey(state) { return lockState(state); }

  // Push from the side: a force from the outside toward the room, on the
  // face of the latch bolt that faces the outside. result is 'bevel'
  // (pulled in), 'flatFace' (the flat side faces the outside: nothing
  // moves; not shown on screen), 'pinned' (a pressed guard pin holds it)
  // or 'notClosed' (the door is open).
  function pushSide(state) {
    const s = lockState(state);
    if (s.door !== 'closed') return { state: s, steps: [], result: 'notClosed', latchMoves: false, pinMoves: false, opened: false };
    const face = arrangement(s.swing, s.mount).bevel === 'outside' ? 'bevel' : 'flat';
    if (face === 'flat') return { state: s, steps: [], result: 'flatFace', latchMoves: false, pinMoves: false, opened: false };
    if (s.pin === 'pressed') return { state: s, steps: [], result: 'pinned', latchMoves: false, pinMoves: false, opened: false };
    const opened = s.deadbolt === 'in';
    const held = with_(s, { latch: 'retracted', door: opened ? 'open' : 'closed' });
    const after = with_(held, { latch: 'out' });
    return { state: after, steps: [held, after], result: 'bevel', latchMoves: true, pinMoves: s.pin === 'free', opened: opened };
  }

  // The toilet: the knob inside sets the privacy lock (the handle stops);
  // the emergency release outside (a groove or a button) takes it off.
  function turnKnob(state) {
    const s = lockState(state);
    if (s.privacy === 'occupied') return s;
    return with_(s, { privacy: 'occupied', handleLocked: true });
  }
  function emergency(state, kind) {
    check(kind, ['groove', 'button'], 'kind');
    return with_(lockState(state), { privacy: 'vacant', handleLocked: false });
  }

  // A deadlatch: the guard pin pressed (as when the door is shut) or free
  // (as when it is open), and a force from the side or from the handle.
  // In this lock a free guard pin goes in with the latch bolt, whichever
  // force moves the bolt (how the pin moves differs between locks).
  function deadlatch(pin, force) {
    check(pin, ['pressed', 'free'], 'pin'); check(force, ['side', 'handle'], 'force');
    return { latchMoves: !(pin === 'pressed' && force === 'side'), pinMoves: pin === 'free' };
  }
  // The opening of the strike decides where the guard pin ends up when the
  // door is shut: pressed by the face of the strike (fit), or free in the
  // opening (too large, or moved toward the lip).
  const STRIKES = Object.freeze(['fit', 'large', 'offset']);
  function strikePin(strike) { return check(strike, STRIKES, 'strike') === 'fit' ? 'pressed' : 'free'; }
  // Shut the door with this strike and push the latch bolt from the side.
  function strikeTest(strike) {
    const pin = strikePin(strike);
    return Object.assign({ pin: pin }, deadlatch(pin, 'side'));
  }

  // The hook bolt and the straight deadbolt. P is how far a bolt reaches
  // into the strike, c the play before the hook meets the back of the
  // strike. The force runs along the bolt, or across it (the meeting
  // stiles slid sideways). pryPlay: the play of the hook of the hinged door
  // (card 6), one step of its slider, so that the door is seen to open a
  // little before the hook meets the back of the strike (with c, less than
  // a step, it seemed not to move at all).
  const HOOK = deepFreeze({ P: 1, c: 0.15, pull: 1.5, pryStep: 0.3, pryMax: 6, pryPlay: 0.3,
    axis: { sliding: 'along', meetingSlide: 'across', meetingApart: 'along', swingPry: 'along' } });
  function pry(k) {
    if (!Number.isInteger(k) || k < 0 || k > HOOK.pryMax) throw new RangeError('k must be a whole number from 0 to ' + HOOK.pryMax + '.');
    return Math.round(k * HOOK.pryStep * 10) / 10;
  }
  // move: how far the door moves; out: the bolt left the strike; stopped:
  // the hook caught on the back of the strike.
  function hookBolt(bolt, scene, a) {
    check(bolt, ['straight', 'hook'], 'bolt');
    check(scene, Object.keys(HOOK.axis), 'scene');
    if (HOOK.axis[scene] === 'across') return { move: 0, out: false, stopped: false, axis: 'across' };
    if (typeof a !== 'number' || !(a >= 0)) throw new RangeError('a must be a number of 0 or more.');
    if (bolt === 'straight') return { move: a, out: a >= HOOK.P, stopped: false, axis: 'along' };
    const play = scene === 'swingPry' ? HOOK.pryPlay : HOOK.c;
    return { move: Math.min(a, play), out: false, stopped: a >= play, axis: 'along' };
  }

  // ---- The door tab. A side is 'outside' or 'room'; the side of the
  // hinge is 'right' or 'left' as seen from the side where you pull the
  // door open (view 'pull') or from the other side (view 'other').

  const DOOR = deepFreeze({ max: 90, snap: 3, near: 0.25, startPx: 3, blockedFrom: -90, blockedTo: -3,
    lowerKeys: ['ArrowLeft', 'ArrowDown', 'Home', 'PageDown'] });
  function openSide(swing) { return check(swing, SWINGS, 'swing') === 'out' ? 'outside' : 'room'; }
  function stopSide(swing) { return otherSide(openSide(swing)); }
  function pullSide(swing) { return openSide(swing); }
  function hingeAxisSide(swing) { return openSide(swing); }
  // The hinge in the first plan of the door tab is on the left jamb, so
  // seen from the pull side it is on the right (out) or the left (in).
  function startHinge(swing) { return check(swing, SWINGS, 'swing') === 'out' ? 'right' : 'left'; }
  function hingeSeen(hinge, view) {
    check(hinge, ['right', 'left'], 'hinge'); check(view, ['pull', 'other'], 'view');
    if (view === 'pull') return hinge;
    return hinge === 'right' ? 'left' : 'right';
  }
  // The handing is named from the pull side: 'right' (右勝手) or 'left'.
  function handing(hinge) { return check(hinge, ['right', 'left'], 'hinge'); }
  // One step of a drag: add delta to the angle, keep it in 0..90, snap to
  // 0 and 90 near the ends (only while dragging). pointerAngle is measured
  // round the hinge from the closed door, positive on the opening side;
  // pushing a closed door toward the other side is blocked. raw is the
  // angle after snapping and angle the whole degrees to show. A drag adds
  // up its steps before snapping (a slow drag makes steps under 3 degrees,
  // which snap back to 0), so the caller keeps that sum itself.
  function dragDoor(angle, delta, pointerAngle) {
    if (![angle, delta, pointerAngle].every(Number.isFinite)) throw new TypeError('The angles must be numbers.');
    let raw = Math.max(0, Math.min(DOOR.max, angle + delta));
    if (raw < DOOR.snap) raw = 0;
    else if (raw > DOOR.max - DOOR.snap) raw = DOOR.max;
    const blocked = raw === 0 && pointerAngle >= DOOR.blockedFrom && pointerAngle <= DOOR.blockedTo;
    return { raw: raw, angle: Math.round(raw), blocked: blocked };
  }
  // The slider sets the angle as it is (no snapping). At 0, a key that
  // would lower it more is blocked.
  function sliderDoor(value) {
    if (!Number.isFinite(value)) throw new TypeError('The value must be a number.');
    return { angle: Math.max(0, Math.min(DOOR.max, Math.round(value))), blocked: false };
  }
  function sliderBlocked(angle, keyName) { return angle === 0 && DOOR.lowerKeys.indexOf(keyName) >= 0; }

  return Object.freeze({
    SLUG: SLUG, PREFIX: PREFIX, LANGS: LANGS, THEMES: THEMES,
    TABS: TABS, TAB_IDS: TAB_IDS, RESERVED: RESERVED, SCENES: SCENES, SCENE_NAMES: SCENE_NAMES, CARD_START: CARD_START,
    sceneTab: sceneTab, hashTarget: hashTarget, cardStart: cardStart, LEGEND_FOLDS: LEGEND_FOLDS, legendFold: legendFold,
    readPref: readPref, savePref: savePref, initialLang: initialLang, initialTheme: initialTheme, langUrl: langUrl,
    register: register, tabModule: tabModule, tabModules: tabModules,
    MODEL: MODEL, SWINGS: SWINGS, MOUNTS: MOUNTS, STRIKES: STRIKES, HOOK: HOOK, DOOR: DOOR,
    otherSide: otherSide, arrangement: arrangement, lockState: lockState, stateName: stateName, locked: locked,
    close: close, handle: handle, turn: turn, key: key, wrongKey: wrongKey, pushSide: pushSide,
    turnKnob: turnKnob, emergency: emergency, deadlatch: deadlatch, strikePin: strikePin, strikeTest: strikeTest,
    pry: pry, hookBolt: hookBolt,
    openSide: openSide, stopSide: stopSide, pullSide: pullSide, hingeAxisSide: hingeAxisSide,
    startHinge: startHinge, hingeSeen: hingeSeen, handing: handing,
    dragDoor: dragDoor, sliderDoor: sliderDoor, sliderBlocked: sliderBlocked,
    deepFreeze: deepFreeze
  });
}));
