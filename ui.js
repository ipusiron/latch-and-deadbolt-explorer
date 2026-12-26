(function (root, factory) {
  'use strict';

  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.LatchUI = api;
}(typeof globalThis === 'object' ? globalThis : this, function (root) {
  'use strict';

  // Building blocks of the cards, shared by every tab.
  //
  // A text is a pair [Japanese, English] or a plain string. Inside a text:
  //   |              a place where a Japanese line may break (<wbr>)
  //   nw('1〜4')     a range that never breaks (<span class="nowrap">)
  //   lesson('11', '座学11')  a link to a lesson card of 座学 (it never
  //                  breaks; the app opens the card, with a way back)
  //   {name}         a value put in with fill()
  // The builders return markup (the app puts the whole page in #app at
  // once); after that, texts change only through setText, setRich and
  // the setters below, never through markup.

  const NW = '\ue000', WN = '\ue001';
  // A link to a lesson card: LK + the number of the card + LT + the words +
  // LE. A link to a scene (a card of a tab, in a given state; URL #<name>)
  // has the name of the scene in place of the number.
  const LK = '\ue002', LT = '\ue003', LE = '\ue004';
  const LINKS = /\ue002([a-z0-9-]+)\ue003([^\ue004]*)\ue004/g;
  const LESSON = /^\d{2}$/;
  const MARKS = /[|\ue000\ue001]/g;

  function deepFreeze(value) {
    if (value && typeof value === 'object' && !Object.isFrozen(value)) {
      Object.freeze(value);
      Object.keys(value).forEach(function (k) { deepFreeze(value[k]); });
    }
    return value;
  }

  // Words used by every tab.
  const WORDS = deepFreeze({
    again: ['最初に戻す', 'Start over'],
    wait: ['動いている間は押せません。', 'You can’t press this while it is moving.'],
    // The result of a card before its button is pressed.
    idle: ['ボタンを押すと、ここに結果が出ます。', 'Press a button to see the result here.'],
    // The same place while the card moves from there (not read aloud).
    moving: ['動いています。止まると、ここに結果が出ます。', 'Moving. The result appears here when it stops.'],
    // The comparison of a card before anything is chosen (its room is
    // not kept until then).
    compareIdle: ['結果の説明・よい点・困る点は、操作したあとに出ます。', 'The reason, the upside and the downside appear here after you try it.'],
    explainIdle: ['結果の説明は、操作したあとに出ます。', 'The reason appears here after you try it.'],
    // The same place while the card moves (its room kept): quiet words in
    // the middle of the room, so that it does not read as an empty box.
    compareMoving: ['動きが止まると、ここに結果の説明・よい点・困る点が出ます。', 'When it stops, the reason, the upside and the downside appear here.'],
    explainMoving: ['動きが止まると、ここに結果の説明が出ます。', 'When it stops, the reason appears here.'],
    explain: ['結果の説明', 'Why'],
    pro: ['よい点', 'Upside'],
    con: ['困る点', 'Downside'],
    // The fold of the lines and patterns: plain words (凡例 is hard to read).
    legend: ['図の見方（線と模様）', 'Legend (lines and patterns)'],
    simplified: ['この図で簡単にした所', 'What the drawings simplify'],
    newTab: ['（新しいタブで開く）', ' (opens in a new tab)'],
    // The name read aloud of the round number of a card (a link to the card
    // in its first state).
    cardLink: ['カード{N}のリンク', 'Link to card {N}'],
    wip: ['準備中', 'In preparation']
  });

  function tr(ctx, value) {
    if (Array.isArray(value)) return String(value[ctx && ctx.lang === 'en' ? 1 : 0]);
    return value === undefined || value === null ? '' : String(value);
  }
  function nw(value) { return NW + value + WN; }
  function lesson(card, label) {
    if (!LESSON.test(String(card))) throw new RangeError('A lesson card has two digits: ' + card);
    return LK + card + LT + label + LE;
  }
  // A link to a scene: the card it names opens in that state, with a way
  // back (app.js). The name is checked against the list of scenes there.
  function scene(name, label) {
    if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)+$/.test(String(name))) throw new RangeError('A scene has a name of words with hyphens: ' + name);
    return LK + name + LT + label + LE;
  }
  // The markup of a link of the text: to a lesson card or to a scene.
  function linkTag(part) {
    const words = esc(plain(part.text));
    if (LESSON.test(part.card)) return '<a href="#theory-' + part.card + '" class="lesson-link nowrap" data-lesson="' + part.card + '">' + words + '</a>';
    return '<a href="#' + part.card + '" class="lesson-link scene-link nowrap" data-scene="' + part.card + '">' + words + '</a>';
  }
  function esc(value) {
    return String(value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function plain(value) { return String(value === undefined || value === null ? '' : value).replace(LINKS, '$2').replace(MARKS, ''); }
  function fill(template, values) {
    return String(template).replace(/\{([^{}]+)\}/g, function (all, k) {
      return values && Object.prototype.hasOwnProperty.call(values, k) ? String(values[k]) : all;
    });
  }
  // Split a text into plain pieces and never-breaking ranges.
  function pieces(value) {
    const s = String(value), out = [];
    let i = 0;
    while (i < s.length) {
      const a = s.indexOf(NW, i);
      if (a < 0) { out.push({ text: s.slice(i) }); break; }
      if (a > i) out.push({ text: s.slice(i, a) });
      const b = s.indexOf(WN, a + 1);
      out.push({ text: (b < 0 ? s.slice(a + 1) : s.slice(a + 1, b)).replace(/\|/g, ''), keep: true });
      i = b < 0 ? s.length : b + 1;
    }
    return out;
  }
  // Escaped markup of a text, with <wbr>, never-breaking ranges and links
  // to lesson cards.
  function html(value) {
    return links(String(value === undefined || value === null ? '' : value)).map(function (part) {
      if (part.card) return linkTag(part);
      return pieces(part.text).map(function (p) {
        return p.keep ? '<span class="nowrap">' + esc(p.text) + '</span>' : p.text.split('|').map(esc).join('<wbr>');
      }).join('').replace(/\ue000|\ue001/g, '');
    }).join('');
  }
  // Split a text into its links to lesson cards ({ card, text }) and the
  // text between them ({ text }).
  function links(s) {
    const out = [];
    let at = 0;
    s.replace(LINKS, function (all, card, text, offset) {
      if (offset > at) out.push({ text: s.slice(at, offset) });
      out.push({ card: card, text: text });
      at = offset + all.length;
      return all;
    });
    if (at < s.length || !out.length) out.push({ text: s.slice(at) });
    return out;
  }
  function attr(value) { return esc(plain(value)); }
  function lines(value) {
    if (!value) return [];
    return Array.isArray(value) && Array.isArray(value[0]) ? value : [value];
  }
  function checkId(id, what) {
    if (!/^[a-z][a-z0-9-]*$/.test(String(id))) throw new RangeError(what + ' needs an id of lowercase letters, digits and hyphens: ' + id);
    return id;
  }

  // ---- The parts of a panel.

  // The one-line guide at the top of a tab.
  function guide(text, ctx) { return '<p class="tab-guide">' + html(tr(ctx, text)) + '</p>'; }

  // A group of cards under a heading ("1 部品の名前"). spec: { id, num,
  // title, body }.
  function group(spec, ctx) {
    checkId(spec.id, 'A group');
    return '<section class="group" id="' + spec.id + '" aria-labelledby="' + spec.id + '-head">' +
      '<h2 class="group-head" id="' + spec.id + '-head">' + (spec.num ? '<span class="group-num" aria-hidden="true">' + esc(spec.num) + '</span>' : '') +
      '<span class="group-title">' + html(tr(ctx, spec.title)) + '</span></h2>' +
      '<div class="cards">' + (spec.body || '') + '</div></section>';
  }

  // A card: the numbered heading, one or two sentences, the figure, the
  // control, the result, fixed lines under the result, the comparison,
  // and small notes. order 'result-first' puts the result right under the
  // figure (cards whose names you press, and the 3D views). after: fixed
  // lines under the control (a card whose names you press keeps its names
  // right under its result, and these lines under the names).
  // spec: { id ('card-…'), num, title, lead, leadIds (an id for each
  //         paragraph of the lead that changes later, or null), figure,
  //         control, result, notes, after, compare, foot, order, cls }
  // A card of the five tabs that move has its first state as a scene
  // (LatchCore.CARD_START): its round number is a link to that scene
  // (app.js opens it and names it in the address, without a new entry in
  // the history), so that the address of the card can be passed on. The
  // link is 44px square round the number, which keeps its look.
  function startOf(id) {
    const C = root.LatchCore;
    return C && typeof C.cardStart === 'function' ? C.cardStart(id) : null;
  }
  function numMark(spec, ctx) {
    if (!spec.num) return '';
    const dot = '<span class="num" aria-hidden="true">' + esc(spec.num) + '</span>';
    const start = startOf(spec.id);
    if (!start) return dot;
    return '<a class="num-link" href="#' + esc(start) + '" data-card-scene="' + esc(start) + '" aria-label="' + attr(fill(tr(ctx, WORDS.cardLink), { N: spec.num })) + '">' + dot + '</a>';
  }
  function card(spec, ctx) {
    if (!/^card-[a-z0-9-]+$/.test(String(spec.id))) throw new RangeError('A card id starts with card-: ' + spec.id);
    const head = '<h3 class="card-head" id="' + spec.id + '-head" tabindex="-1">' + numMark(spec, ctx) +
      '<span class="card-title">' + html(tr(ctx, spec.title)) + '</span></h3>';
    const leadIds = spec.leadIds || [];
    const lead = lines(spec.lead).map(function (p, i) {
      return '<p class="lead"' + (leadIds[i] ? ' id="' + checkId(leadIds[i], 'A paragraph') + '"' : '') + '>' + html(tr(ctx, p)) + '</p>';
    }).join('');
    const note = function (p) { return '<p class="note">' + html(tr(ctx, p)) + '</p>'; };
    const notes = lines(spec.notes).map(note).join(''), after = lines(spec.after).map(note).join('');
    const foot = lines(spec.foot).map(function (p) { return '<p class="small">' + html(tr(ctx, p)) + '</p>'; }).join('');
    const figure = spec.figure || '', control = spec.control || '', result = spec.result || '', compare = spec.compare || '';
    const body = spec.order === 'result-first'
      ? figure + result + notes + control + after + compare + foot
      : figure + control + result + notes + after + compare + foot;
    return '<article class="card' + (spec.cls ? ' ' + esc(spec.cls) : '') + '" id="' + spec.id + '" aria-labelledby="' + spec.id + '-head">' + head + lead + body + '</article>';
  }

  // The frame of one figure (an empty SVG drawn later with LatchDiagrams).
  // spec: { id, figure ('fig-…', the name used to save it), cls, over
  // (markup after the SVG, inside the frame: a button that the CSS of the
  // tab lays on the figure, such as もう一度回す of card 4 of ドアまわり) }
  function stage(spec) {
    checkId(spec.id, 'A figure');
    if (!/^fig-[a-z0-9-]+$/.test(String(spec.figure))) throw new RangeError('A figure name starts with fig-: ' + spec.figure);
    return '<div class="stage' + (spec.cls ? ' ' + esc(spec.cls) : '') + '"><svg id="' + spec.id + '" class="figure" data-figure="' + spec.figure + '" role="img" focusable="false"></svg>' + (spec.over || '') + '</div>';
  }
  // Several figures in a grid (two columns from 540px, one below).
  function stageGrid(stages, cls) { return '<div class="stage-grid' + (cls ? ' ' + esc(cls) : '') + '">' + stages.join('') + '</div>'; }
  // Two figures compared, one above the other at every width, each under
  // its title (the figures do not draw it). items: [{ title, stage }]
  function pair(items, ctx, cls) {
    return '<div class="pair' + (cls ? ' ' + esc(cls) : '') + '">' + items.map(function (item) {
      return '<figure class="pair-item"><figcaption class="pair-title">' + html(tr(ctx, item.title)) + '</figcaption>' + item.stage + '</figure>';
    }).join('') + '</div>';
  }

  // ---- Controls. One card has one control: a set of buttons, a set of
  // radio buttons, a set of names, a slider, or a main button.

  function why(id) { return '<p class="why" id="' + checkId(id, 'A reason line') + '"></p>'; }
  // A button whose words change with the state of its card (…を回す and
  // …を逆に回す, 扉を開ける and 扉を閉める): words holds the sets of words by
  // name, shown names the set shown now. Every set lies in one place, the
  // ones not used now hidden from sight and from the reader (aria-hidden;
  // base.css .word-sets), so that the button keeps the height of the
  // longest set when the words change and nothing under it moves; the name
  // read aloud is the words shown. setWords shows another set.
  function wordSets(ctx, words, shown) {
    if (!Object.prototype.hasOwnProperty.call(words, shown)) throw new RangeError('No set of words named ' + shown);
    return ' data-words="' + esc(shown) + '"><span class="word-sets">' + Object.keys(words).map(function (name) {
      return '<span data-set="' + esc(name) + '"' + (name === shown ? '' : ' aria-hidden="true"') + '>' + html(tr(ctx, words[name])) + '</span>';
    }).join('') + '</span>';
  }
  function setWords(ctx, id, shown) {
    const node = ctx.$(id), sets = Array.prototype.slice.call(node.querySelectorAll('.word-sets>[data-set]'));
    if (!sets.some(function (set) { return set.getAttribute('data-set') === shown; })) throw new RangeError('No set of words named ' + shown + ' on ' + id);
    node.setAttribute('data-words', shown);
    sets.forEach(function (set) {
      if (set.getAttribute('data-set') === shown) set.removeAttribute('aria-hidden');
      else set.setAttribute('aria-hidden', 'true');
    });
  }
  // The words of a button: one label, or sets of words (words, shown).
  function inside(ctx, spec) { return spec.words ? wordSets(ctx, spec.words, spec.shown) : '>' + html(tr(ctx, spec.label)); }
  // The main button. It becomes 最初に戻す when the movement ends; while
  // it moves it cannot be pressed, and the line under it says why.
  // spec: { id, label, why } (why: false for a button that can always be
  // pressed, such as a switch: no reason line is made), or words and shown
  // in place of label (a button that says what it does now; see wordSets).
  function primary(spec, ctx) {
    checkId(spec.id, 'A button');
    const reason = spec.why === false ? '' : spec.id + '-why';
    return '<div class="controls"><button type="button" id="' + spec.id + '" class="primary"' + (reason ? ' aria-describedby="' + reason + '"' : '') + inside(ctx, spec) + '</button></div>' + (reason ? why(reason) : '');
  }
  // A set of buttons. pressed: true marks the last one pressed
  // (aria-pressed). spec: { id, label, items: [{ id, label }], pressed, now,
  // why } (why: false for buttons that can always be pressed). An item can
  // hold words and shown in place of label (see wordSets), but not in a set
  // marked as pressed: such words turn to the next step once the button is
  // pressed, so the mark (and the name read aloud with it, …, pressed)
  // would sit on what has not been done. A toggle keeps its name.
  function buttons(spec, ctx) {
    checkId(spec.id, 'A set of buttons');
    if (spec.pressed && spec.items.some(function (item) { return item.words; })) throw new RangeError('A set marked as pressed holds no button whose words change: ' + spec.id);
    const reason = spec.why === false ? '' : spec.id + '-why';
    return '<div class="btn-row" role="group" id="' + spec.id + '" aria-label="' + attr(tr(ctx, spec.label)) + '">' + spec.items.map(function (item) {
      return '<button type="button" id="' + checkId(item.id, 'A button') + '"' + (reason ? ' aria-describedby="' + reason + '"' : '') +
        (spec.pressed ? ' aria-pressed="' + (item.id === spec.now ? 'true' : 'false') + '"' : '') + inside(ctx, item) + '</button>';
    }).join('') + '</div>' + (reason ? why(reason) : '');
  }
  // Radio buttons: one stop for the Tab key, the arrow keys move.
  // spec: { id, label, items: [{ id, label }], now }
  function radios(spec, ctx) {
    checkId(spec.id, 'A radio group');
    const focus = spec.items.some(function (i) { return i.id === spec.now; }) ? spec.now : spec.items[0].id;
    return '<div class="radio-row" role="radiogroup" id="' + spec.id + '" aria-label="' + attr(tr(ctx, spec.label)) + '">' + spec.items.map(function (item) {
      return '<button type="button" role="radio" id="' + checkId(item.id, 'A radio button') + '" aria-checked="' + (item.id === spec.now ? 'true' : 'false') + '" tabindex="' + (item.id === focus ? 0 : -1) + '">' + html(tr(ctx, item.label)) + '</button>';
    }).join('') + '</div>';
  }
  // A name never breaks inside its brackets (a reading such as
  // （ちょうつがい）, a note such as （中は省略））: the line may break only
  // before them (at |), never inside, so that no line starts with the
  // closing bracket alone. A text that already marks its own range (nw) is
  // left as it is.
  function keepBrackets(value) {
    const s = String(value);
    if (s.indexOf(NW) >= 0) return s;
    return s.replace(/（[^（）]*）/g, function (part) { return NW + part.replace(/\|/g, '') + WN; });
  }
  // Names of parts: press to choose (aria-pressed), press again to clear.
  // spec: { id, label, items: [{ id, label, num, swatch }], now }
  function names(spec, ctx) {
    checkId(spec.id, 'A set of names');
    return '<div class="names" role="group" id="' + spec.id + '" aria-label="' + attr(tr(ctx, spec.label)) + '">' + spec.items.map(function (item) {
      return '<button type="button" class="name-button" id="' + checkId(item.id, 'A name') + '" aria-pressed="' + (item.id === spec.now ? 'true' : 'false') + '">' +
        (item.num ? '<span class="name-num">' + esc(item.num) + '</span>' : '') + (item.swatch ? swatch(item.swatch) : '') +
        '<span class="name-text">' + html(keepBrackets(tr(ctx, item.label))) + '</span></button>';
    }).join('') + '</div>';
  }
  // A slider with its label and the value shown. spec: { id, label, min,
  // max, step, value, output, valuetext }. Without output (or with an
  // empty one) no value is shown next to the label.
  function slider(spec, ctx) {
    checkId(spec.id, 'A slider');
    const shown = spec.output === undefined || spec.output === null ? '' : tr(ctx, spec.output);
    return '<div class="slider"><label for="' + spec.id + '" id="' + spec.id + '-label">' + html(tr(ctx, spec.label)) + '</label>' +
      (shown !== '' ? '<output id="' + spec.id + '-out" for="' + spec.id + '">' + esc(plain(shown)) + '</output>' : '') +
      '<input type="range" id="' + spec.id + '" min="' + Number(spec.min) + '" max="' + Number(spec.max) + '" step="' + Number(spec.step || 1) + '" value="' + Number(spec.value) + '"' +
      (spec.valuetext ? ' aria-valuetext="' + attr(tr(ctx, spec.valuetext)) + '"' : '') + '></div>';
  }

  // ---- The result. Its height never changes: every text it can show is
  // laid in the same place, hidden, and the live text sits over them.
  // spec: { id, variants: [{ text, tag }], now: { text, tag, wait } }
  // wait: the text only asks for a press (a card whose names you press
  // shows such a sentence before a name is chosen); it is shown as idle()
  // is, in the quieter color in the middle of the room.
  // A card whose result starts empty shows idle() until its button is
  // pressed (the text WORDS.idle, in a quieter color).
  function idle(tag) { return tag ? { text: WORDS.idle, tag: tag } : { text: WORDS.idle }; }
  function isIdle(ctx, text) { return Boolean(text) && plain(tr(ctx, text)) === plain(tr(ctx, WORDS.idle)); }
  // A result that only waits for a press: idle(), or a value marked wait.
  function isWaiting(ctx, value) { return Boolean(value) && (Boolean(value.wait) || isIdle(ctx, value.text)); }
  function result(spec, ctx) {
    checkId(spec.id, 'A result');
    const now = spec.now || null;
    const variant = function (v) {
      return '<div class="result-variant"><p class="result-text">' + html(tr(ctx, v.text)) + '</p>' +
        (v.tag ? '<p class="tag">' + html(tr(ctx, v.tag)) + '</p>' : '') + '</div>';
    };
    // A start before the button (idle) shows WORDS.moving while the card
    // moves from it: the box keeps room for that too.
    const sizes = (spec.variants || []).slice();
    sizes.filter(function (v) { return isIdle(ctx, v.text); }).forEach(function (v) { sizes.push({ text: WORDS.moving, tag: v.tag }); });
    // While it only asks for the button (idle), the words stand in the middle
    // of the room kept for the longest result (base.css), so that the empty
    // room reads as the place of the result.
    const waiting = isWaiting(ctx, now);
    return '<div class="result' + (waiting ? ' is-waiting' : '') + '" id="' + spec.id + '">' +
      '<div class="result-sizer" aria-hidden="true">' + sizes.map(variant).join('') + '</div>' +
      '<div class="result-live" id="' + spec.id + '-live" role="status" aria-atomic="true">' +
      '<p class="result-text' + (waiting ? ' is-idle' : '') + '" id="' + spec.id + '-text">' + (now ? html(tr(ctx, now.text)) : '') + '</p>' +
      '<p class="tag" id="' + spec.id + '-tag"' + (now && now.tag ? '' : ' hidden') + '>' + (now && now.tag ? html(tr(ctx, now.tag)) : '') + '</p>' +
      '</div></div>';
  }
  // 結果の説明・よい点・困る点, with the height of the longest set.
  // spec: { id, variants: [{ explain, pro, con }], now }
  function compare(spec, ctx) {
    checkId(spec.id, 'A comparison');
    const rows = function (v, ids) {
      const id = function (name) { return ids ? ' id="' + spec.id + '-' + name + '-row"' : ''; };
      const span = function (name, value) { return '<span' + (ids ? ' id="' + spec.id + '-' + name + '"' : '') + '>' + (value ? html(tr(ctx, value)) : '') + '</span>'; };
      const hide = function (value) { return ids && !value ? ' hidden' : ''; };
      return '<p class="explain"' + id('explain') + hide(v.explain) + '><b>' + html(tr(ctx, WORDS.explain)) + '</b>' + span('explain', v.explain) + '</p>' +
        '<div class="pros-cons"><p class="pro"' + id('pro') + hide(v.pro) + '><b>' + html(tr(ctx, WORDS.pro)) + '</b>' + span('pro', v.pro) + '</p>' +
        '<p class="con"' + id('con') + hide(v.con) + '><b>' + html(tr(ctx, WORDS.con)) + '</b>' + span('con', v.con) + '</p></div>';
    };
    const sized = (spec.variants || []).map(function (v) {
      return '<div class="compare-variant">' + rows({ explain: v.explain, pro: v.pro, con: v.con }, false).replace(/<p class="(pro|con)"><b>[^<]*<\/b><span><\/span><\/p>/g, '') + '</div>';
    }).join('');
    const waiting = !hasCompare(spec.now);
    const full = (spec.variants || []).some(function (v) { return v.pro || v.con; });
    const idleText = full ? WORDS.compareIdle : WORDS.explainIdle;
    return '<div class="compare' + (waiting ? ' is-idle' : '') + '" id="' + spec.id + '"><div class="compare-sizer" aria-hidden="true">' + sized + '</div>' +
      '<div class="compare-live" id="' + spec.id + '-live"><p class="compare-idle" id="' + spec.id + '-idle"' + (waiting ? '' : ' hidden') + '>' + html(tr(ctx, idleText)) + '</p>' +
      '<p class="compare-moving" id="' + spec.id + '-moving" hidden>' + html(tr(ctx, full ? WORDS.compareMoving : WORDS.explainMoving)) + '</p>' +
      rows(spec.now || {}, true) + '</div></div>';
  }
  function hasCompare(v) { return Boolean(v && (v.explain || v.pro || v.con)); }

  // ---- Folds, legends, lists and tables.

  // A fold (details), closed at first. spec: { id, summary, open, body }
  function fold(spec, ctx) {
    checkId(spec.id, 'A fold');
    return '<details class="fold-box" id="' + spec.id + '"' + (spec.open ? ' open' : '') + '><summary id="' + spec.id + '-summary">' + html(tr(ctx, spec.summary)) + '</summary><div class="fold">' + (spec.body || '') + '</div></details>';
  }
  function folds(list) { return '<div class="folds">' + list.join('') + '</div>'; }

  // Small samples of the lines and patterns (the same as in the figures).
  const INK = '#222a30', MARK = '#cf222e';
  const SWATCHES = {
    wall: '<rect x="1" y="1" width="26" height="16" fill="#a5abaf" stroke="' + INK + '" stroke-width="1.4"/>',
    hatch: '<rect x="1" y="1" width="26" height="16" fill="#fff" stroke="' + INK + '" stroke-width="1.4"/><path d="M1 9 L9 1 M1 17 L17 1 M9 17 L25 1 M17 17 L27 7" stroke="#4f5b62" stroke-width="1.1"/>',
    // The door stop: closer, darker 45-degree lines (draw.js 'stop').
    'door-stop': '<rect x="1" y="1" width="26" height="16" fill="#fff" stroke="' + INK + '" stroke-width="1.4"/><path d="M1 5 L5 1 M1 9 L9 1 M1 13 L13 1 M1 17 L17 1 M5 17 L21 1 M9 17 L25 1 M13 17 L27 3 M17 17 L27 7 M21 17 L27 11 M25 17 L27 15" stroke="#2b353b" stroke-width="1.25"/>',
    wood: '<rect x="1" y="1" width="26" height="16" fill="#fff" stroke="' + INK + '" stroke-width="1.4"/><path d="M2 5.5 H26 M2 9 H26 M2 12.5 H26" stroke="#8d969b" stroke-width="0.8"/>',
    // The face of a door seen from the front (upright grain).
    grain: '<rect x="1" y="1" width="26" height="16" fill="#fff" stroke="' + INK + '" stroke-width="1.4"/><path d="M7 2 V16 M12 2 V16 M17 2 V16 M22 2 V16" stroke="#8d969b" stroke-width="0.8"/>',
    // Words in a box (the indicator of a toilet lock).
    sign: '<rect x="2" y="3" width="24" height="12" rx="3" fill="#fff" stroke="' + INK + '" stroke-width="1.6"/><path d="M7 9 H21" stroke="' + INK + '" stroke-width="2.2" stroke-linecap="round"/>',
    'door-plan': '<rect x="2" y="4" width="24" height="10" fill="#fff" stroke="' + INK + '" stroke-width="2.4"/><path d="M5 7.5 H23 M5 10.5 H23" stroke="#8d969b" stroke-width="0.8"/>',
    hinge: '<circle cx="14" cy="9" r="5" fill="' + INK + '"/>',
    arc: '<path d="M3 17 A 11 11 0 0 1 15 6" fill="none" stroke="' + INK + '" stroke-width="1.2" stroke-dasharray="2 3"/><polygon points="23,6 15,2.4 15,9.6" fill="' + INK + '"/>',
    before: '<rect x="3" y="3" width="22" height="12" fill="none" stroke="' + INK + '" stroke-width="1.2" stroke-dasharray="2 3"/>',
    drag: '<circle cx="14" cy="9" r="6.5" fill="none" stroke="' + INK + '" stroke-width="1"/><circle cx="14" cy="9" r="3.6" fill="' + INK + '"/>',
    // The marks (draw.js MARK and ring/stopMark): the red line on its white
    // edge, as heavy as in the figures (the thick ring, then the circle).
    hit: '<circle cx="14" cy="9" r="6.5" fill="none" stroke="#fff" stroke-width="7.2"/><circle cx="14" cy="9" r="6.5" fill="none" stroke="' + MARK + '" stroke-width="4"/>',
    stop: '<circle cx="14" cy="9" r="6.5" fill="none" stroke="#fff" stroke-width="6"/><circle cx="14" cy="9" r="6.5" fill="none" stroke="' + MARK + '" stroke-width="2.8"/>',
    // The figure of a person (draw.js viewer): the shoulders, the head above.
    viewer: '<path d="M4.7 17 V14.3 C4.7 12 8 10.3 14 10.3 C20 10.3 23.3 12 23.3 14.3 V17 Z" fill="#fff" stroke="' + INK + '" stroke-width="1.5"/><circle cx="14" cy="5" r="4" fill="#fff" stroke="' + INK + '" stroke-width="1.5"/>',
    case: '<rect x="3" y="3" width="22" height="12" fill="none" stroke="' + INK + '" stroke-width="1.8" stroke-dasharray="8 5"/>',
    dots: '<rect x="1" y="1" width="26" height="16" fill="#e2c071" stroke="#6b5020" stroke-width="1.2"/><g fill="' + INK + '"><circle cx="5" cy="5" r="1.4"/><circle cx="13" cy="5" r="1.4"/><circle cx="21" cy="5" r="1.4"/><circle cx="9" cy="12" r="1.4"/><circle cx="17" cy="12" r="1.4"/><circle cx="25" cy="12" r="1.4"/></g>',
    box: '<rect x="3" y="3" width="22" height="12" fill="#fff" stroke="' + INK + '" stroke-width="1.2"/>',
    axis: '<path d="M1 9 H27" stroke="' + INK + '" stroke-width="1" stroke-dasharray="12 3 2 3"/>',
    force: '<polygon points="2,7 15,7 15,3 26,9 15,15 15,11 2,11" fill="#111"/>',
    link: '<path d="M4 9 H24" stroke="' + INK + '" stroke-width="1.6" stroke-linecap="round"/><circle cx="4" cy="9" r="2.6" fill="' + INK + '"/><circle cx="24" cy="9" r="2.6" fill="' + INK + '"/>',
    move: '<rect x="1" y="3" width="26" height="12" fill="#e2c071" stroke="#6b5020" stroke-width="1"/><polygon points="24,7.6 11,7.6 11,4.8 4,9 11,13.2 11,10.4 24,10.4" fill="' + INK + '" stroke="#fff" stroke-width="1" paint-order="stroke"/>',
    // A number of the 3D view with a dashed leader: the part is out of sight.
    'leader-hidden': '<path d="M9 10.6 L22.4 6" stroke="' + INK + '" stroke-width="1.2" stroke-dasharray="4 3"/><circle cx="5" cy="12" r="4" fill="#fff" stroke="' + INK + '" stroke-width="1.2"/><circle cx="24" cy="5.4" r="2.2" fill="' + INK + '"/>',
    // The arrows by the key in the strip: in toward the keyhole, and round its head.
    'key-move': '<polygon points="13.68,13.16 7.34,9.93 8.2,8.24 2.2,9 5.11,14.3 5.97,12.61 12.32,15.84" fill="' + INK + '"/><path d="M19.13 4.58 A 5 5 0 0 1 25 9.5" fill="none" stroke="' + INK + '" stroke-width="1.6"/><polygon points="25,13 22.4,8.5 27.6,8.5" fill="' + INK + '"/>',
    pin: '<rect x="5" y="6.5" width="18" height="5" fill="#535f66" stroke="' + INK + '" stroke-width="1"/>',
    plate: '<path d="M3 9 H25" stroke="#2b3439" stroke-width="5"/>',
    // The thin plate that pushes on the bevel (draw.js MATERIALS.push): a
    // long thin strip in its bright fill, with its darker edge.
    push: '<rect x="1.5" y="7" width="25" height="4" fill="#f0368f" stroke="#7a1245" stroke-width="1"/>',
    latch: '<rect x="2" y="4" width="24" height="10" fill="#e2c071" stroke="#6b5020" stroke-width="1.2"/>',
    deadbolt: '<rect x="2" y="4" width="24" height="10" fill="#56636b" stroke="#1f272c" stroke-width="1.2"/>',
    // The hub: a pale gray box in the sections, a short cylinder with a
    // square hole in the 3D view (draw.js MATERIALS.hub).
    hub: '<rect x="3" y="3" width="22" height="12" fill="#c6cdd1" stroke="' + INK + '" stroke-width="1.1"/>',
    'hub-solid': '<path d="M7 5.5 V12.5 A7 2.6 0 0 0 21 12.5 V5.5" fill="#b4bcc1" stroke="' + INK + '" stroke-width="1.1"/><ellipse cx="14" cy="5.5" rx="7" ry="2.6" fill="#dde1e3" stroke="' + INK + '" stroke-width="1.1"/><rect x="12.5" y="4.4" width="3" height="2.2" fill="' + INK + '"/>',
    mesh: '<rect x="1" y="1" width="26" height="16" fill="#fff" stroke="' + INK + '" stroke-width="1.2"/><path d="M1 1 L17 17 M9 1 L25 17 M17 1 L27 11 M1 9 L9 17 M27 1 L11 17 M19 1 L3 17 M11 1 L1 11 M27 9 L19 17" stroke="#56636b" stroke-width="0.6"/>',
    faded: '<rect x="2" y="4" width="24" height="10" fill="#9aa3a8" fill-opacity="0.3" stroke="#9aa3a8" stroke-width="0.8"/>'
  };
  function swatch(kind) {
    if (!Object.prototype.hasOwnProperty.call(SWATCHES, kind)) throw new RangeError('Unknown swatch: ' + kind);
    return '<svg class="swatch" viewBox="0 0 28 18" width="28" height="18" aria-hidden="true" focusable="false">' + SWATCHES[kind] + '</svg>';
  }
  // The legend: items [{ swatch, text }] (text like 「斜線：戸枠」).
  function legend(items, ctx) {
    return '<ul class="legend">' + items.map(function (item) {
      return '<li>' + (item.swatch ? swatch(item.swatch) : '') + '<span>' + html(tr(ctx, item.text)) + '</span></li>';
    }).join('') + '</ul>';
  }
  function list(items, ctx, cls) {
    return '<ul class="plain-list' + (cls ? ' ' + esc(cls) : '') + '">' + items.map(function (item) { return '<li>' + html(tr(ctx, item)) + '</li>'; }).join('') + '</ul>';
  }
  // A table: { caption, head: [cells], rows: [[row head, cells...]] }.
  function table(spec, ctx) {
    const cell = function (v) { return html(tr(ctx, v)); };
    return '<div class="table-wrap"><table class="card-table">' + (spec.caption ? '<caption>' + cell(spec.caption) + '</caption>' : '') +
      (spec.head ? '<thead><tr>' + spec.head.map(function (h) { return '<th scope="col">' + cell(h) + '</th>'; }).join('') + '</tr></thead>' : '') +
      '<tbody>' + spec.rows.map(function (row) {
        return '<tr><th scope="row">' + cell(row[0]) + '</th>' + row.slice(1).map(function (c) { return '<td>' + cell(c) + '</td>'; }).join('') + '</tr>';
      }).join('') + '</tbody></table></div>';
  }
  // A link to another site: always a new tab, without the referrer.
  // opts.cite: the label is the title of a work, quoted as it is (<cite>).
  // opts.cls: one more class (a link shown as a button).
  function external(url, label, ctx, opts) {
    if (!/^https:\/\//.test(String(url))) throw new RangeError('Only https links: ' + url);
    const text = html(tr(ctx, label));
    const cls = opts && opts.cls ? ' ' + esc(opts.cls) : '';
    return '<a class="external' + cls + '" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + (opts && opts.cite ? '<cite>' + text + '</cite>' : text) +
      '<svg class="new-tab" width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M8 4H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4M11 2h7v7M18 2 9 11"/></svg>' +
      '<span class="sr-only">' + esc(tr(ctx, WORDS.newTab)) + '</span></a>';
  }

  // ---- Changing the page after it is built.

  function setText(node, value) {
    const s = plain(value);
    if (node.textContent !== s) node.textContent = s;
  }
  // Like setText, but keeps <wbr>, never-breaking ranges and links.
  function setRich(node, value) {
    const s = String(value === undefined || value === null ? '' : value);
    if (!/[|\ue000-\ue004]/.test(s)) { if (node.textContent !== s) node.textContent = s; return; }
    const doc = root.document, out = [];
    links(s).forEach(function (part) {
      if (!part.card) { out.push.apply(out, richPieces(doc, part.text)); return; }
      const a = doc.createElement('a'), lessonCard = LESSON.test(part.card);
      a.setAttribute('href', '#' + (lessonCard ? 'theory-' : '') + part.card);
      a.className = lessonCard ? 'lesson-link nowrap' : 'lesson-link scene-link nowrap';
      a.setAttribute(lessonCard ? 'data-lesson' : 'data-scene', part.card);
      a.textContent = plain(part.text);
      out.push(a);
    });
    node.replaceChildren.apply(node, out);
  }
  function richPieces(doc, s) {
    const out = [];
    pieces(s).forEach(function (p) {
      if (p.keep) {
        const span = doc.createElement('span');
        span.className = 'nowrap'; span.textContent = p.text; out.push(span);
        return;
      }
      p.text.split('|').forEach(function (part, i) {
        if (i) out.push(doc.createElement('wbr'));
        if (part) out.push(doc.createTextNode(part));
      });
    });
    return out;
  }
  // value: { text, tag } (pairs or strings). A missing tag hides the tag.
  function setResult(ctx, id, value) {
    const v = value || {};
    const textNode = ctx.$(id + '-text');
    setRich(textNode, tr(ctx, v.text));
    textNode.classList.toggle('is-idle', isWaiting(ctx, v));
    ctx.$(id).classList.toggle('is-waiting', isWaiting(ctx, v));
    const t = tr(ctx, v.tag), tagNode = ctx.$(id + '-tag');
    setRich(tagNode, t);
    tagNode.hidden = !t;
  }
  // Pause reading the result aloud while dragging (on = false).
  function live(ctx, id, on) { ctx.$(id + '-live').setAttribute('aria-live', on ? 'polite' : 'off'); }
  // While a card moves, its result keeps showing the state the movement
  // starts from (its tag, and its words; never an empty box), and is not
  // read aloud, so that the reader hears only the end, once. Words that
  // only asked for the button (WORDS.idle) give way to WORDS.moving, in the
  // same quiet color, so that the press shows at once. from: the start to
  // show when the card starts again from another state (a set of buttons
  // pressed again); without it the result stays as it is. endResult() puts
  // in the end and reads it.
  function holdResult(ctx, id, from) {
    live(ctx, id, false);
    if (from) setResult(ctx, id, from);
    const textNode = ctx.$(id + '-text');
    if (textNode.classList.contains('is-idle')) setRich(textNode, tr(ctx, WORDS.moving));
  }
  function endResult(ctx, id, value) {
    live(ctx, id, true);
    setResult(ctx, id, value);
  }
  // value: { explain, pro, con } or null (all hidden, the room is kept).
  // value 'idle': nothing chosen yet (a short line, no room kept); null:
  // while something moves (the room is kept, with the quiet words
  // compareMoving in its middle; the result above is the one read aloud).
  function setCompare(ctx, id, value) {
    const waiting = value === 'idle', moving = value === null || value === undefined;
    const v = value && !waiting ? value : {};
    ['explain', 'pro', 'con'].forEach(function (name) {
      const t = tr(ctx, v[name]);
      setRich(ctx.$(id + '-' + name), t);
      ctx.$(id + '-' + name + '-row').hidden = !t;
    });
    ctx.$(id).classList.toggle('is-idle', waiting);
    ctx.$(id).classList.toggle('is-moving', moving);
    ctx.$(id + '-idle').hidden = !waiting;
    ctx.$(id + '-moving').hidden = !moving;
  }

  function isBusy(node) { return node.getAttribute('aria-disabled') === 'true'; }
  // Run fn on a click, unless the button cannot be pressed now.
  function onPress(ctx, id, fn) {
    ctx.$(id).addEventListener('click', function (event) { if (!isBusy(ctx.$(id))) fn(event); });
  }
  // The main button: 'ready' (shows label), 'busy' (cannot be pressed; the
  // line under it says why) or 'done' (shows 最初に戻す).
  function setPrimary(ctx, id, mode, label) {
    const node = ctx.$(id);
    setBusy(ctx, [id], mode === 'busy', id + '-why');
    if (mode === 'done') setText(node, tr(ctx, WORDS.again));
    else if (label) setRich(node, tr(ctx, label));
  }
  // Buttons that cannot be pressed while something moves.
  function setBusy(ctx, ids, busy, whyId) {
    ids.forEach(function (id) {
      if (busy) ctx.$(id).setAttribute('aria-disabled', 'true');
      else ctx.$(id).removeAttribute('aria-disabled');
    });
    const line = whyId ? ctx.$(whyId) : null;
    if (line) setText(line, busy ? tr(ctx, WORDS.wait) : '');
  }
  // Radio buttons: a click or an arrow key chooses; Home and End go to the
  // ends. choose(id) changes the state and calls setChecked.
  function bindRadios(ctx, ids, choose) {
    ids.forEach(function (id, i) {
      const node = ctx.$(id);
      node.addEventListener('click', function () { if (!isBusy(node)) choose(id); });
      node.addEventListener('keydown', function (event) {
        const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0;
        const target = event.key === 'Home' ? 0 : event.key === 'End' ? ids.length - 1 : step ? (i + step + ids.length) % ids.length : null;
        if (target === null) return;
        event.preventDefault();
        const next = ctx.$(ids[target]);
        if (next.disabled || isBusy(next)) return;
        choose(ids[target]);
        next.focus();
      });
    });
  }
  function setChecked(ctx, ids, now) {
    const focus = ids.indexOf(now) >= 0 ? now : ids[0];
    ids.forEach(function (id) {
      const node = ctx.$(id);
      node.setAttribute('aria-checked', id === now ? 'true' : 'false');
      node.tabIndex = id === focus ? 0 : -1;
    });
  }
  // Names: a press chooses, a press on the chosen one clears (choose(null)).
  function bindNames(ctx, ids, choose) {
    ids.forEach(function (id) {
      const node = ctx.$(id);
      node.addEventListener('click', function () { choose(node.getAttribute('aria-pressed') === 'true' ? null : id); });
    });
  }
  function setPressed(ctx, ids, now) {
    ids.forEach(function (id) { ctx.$(id).setAttribute('aria-pressed', id === now ? 'true' : 'false'); });
  }
  function trackFold(ctx, id, onToggle) {
    const node = ctx.$(id);
    node.addEventListener('toggle', function () { onToggle(Boolean(node.open)); });
  }

  // ---- Movement.

  // ゆっくり (the switch at the top of the page, ctx.slow()): every movement
  // takes this many times as long, its parts and pauses alike. This is the
  // only place where the time of a movement is stretched; the cards keep
  // their own times, and the order and the share of each part stay.
  const SLOW = 3;
  // The movements going now. When the last one ends (or stops), the
  // functions given to onIdle run, after the card has put in its end (the
  // app then shows the result of a card that was pressed).
  let active = 0;
  const idleFns = [];
  function onIdle(fn) { if (typeof fn === 'function' && idleFns.indexOf(fn) < 0) idleFns.push(fn); }
  function playing() { return active; }

  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  // Play movements one after another. parts: [{ ms, step(p) }, { wait: ms }]
  // where p goes from 0 to 1 (eased; linear: true keeps it even). With
  // reduced motion every step jumps to 1 at once and done runs. Returns
  // { stop(toEnd), running }: stop() jumps to the end and runs done;
  // stop(false) leaves things where they are. With ゆっくり on when it
  // starts, every part lasts SLOW times as long (the same pictures on the
  // way, at three times the time); turning it on or off later does not
  // change a movement under way.
  function play(ctx, parts, done) {
    const list = (parts || []).filter(Boolean);
    const factor = ctx && typeof ctx.slow === 'function' && ctx.slow() ? SLOW : 1;
    let i = 0, t0 = null, raf = 0, running = true, counted = false;
    const release = function () {
      if (!counted) return;
      counted = false;
      active -= 1;
      if (!active) idleFns.slice().forEach(function (fn) { fn(); });
    };
    const end = function () { running = false; raf = 0; try { if (done) done(); } finally { release(); } };
    const finish = function () {
      if (!running) return;
      if (raf) root.cancelAnimationFrame(raf);
      for (; i < list.length; i += 1) if (list[i].step) list[i].step(1);
      end();
    };
    const handle = {
      stop: function (toEnd) {
        if (!running) return;
        if (toEnd === false) { if (raf) root.cancelAnimationFrame(raf); running = false; raf = 0; release(); return; }
        finish();
      },
      get running() { return running; }
    };
    if ((ctx && ctx.reduced && ctx.reduced()) || !list.length) { finish(); return handle; }
    counted = true;
    active += 1;
    const frame = function (now) {
      raf = 0;
      if (!running) return;
      if (t0 === null) t0 = now;
      while (i < list.length) {
        const part = list[i], length = (part.ms || part.wait || 0) * factor;
        const p = length ? Math.min(1, Math.max(0, (now - t0) / length)) : 1;
        if (part.step) part.step(part.linear ? p : ease(p));
        if (p < 1) break;
        t0 += length;
        i += 1;
      }
      if (i >= list.length) end(); else raf = root.requestAnimationFrame(frame);
    };
    raf = root.requestAnimationFrame(frame);
    return handle;
  }
  // Run fn once after ms, unless cancelled (to read a result aloud once
  // after a run of key presses).
  function later(fn, ms) {
    let id = root.setTimeout(function () { id = 0; fn(); }, ms);
    return { cancel: function () { if (id) root.clearTimeout(id); id = 0; } };
  }

  return Object.freeze({
    WORDS: WORDS, NW: NW, WN: WN,
    tr: tr, nw: nw, lesson: lesson, scene: scene, esc: esc, plain: plain, fill: fill, html: html,
    guide: guide, group: group, card: card, stage: stage, stageGrid: stageGrid, pair: pair,
    why: why, primary: primary, buttons: buttons, radios: radios, names: names, slider: slider,
    result: result, idle: idle, compare: compare, fold: fold, folds: folds,
    swatch: swatch, SWATCHES: Object.freeze(Object.keys(SWATCHES)), legend: legend, list: list, table: table, external: external,
    setText: setText, setRich: setRich, setResult: setResult, live: live, holdResult: holdResult, endResult: endResult, setCompare: setCompare,
    isBusy: isBusy, onPress: onPress, setPrimary: setPrimary, setBusy: setBusy, setWords: setWords,
    bindRadios: bindRadios, setChecked: setChecked, bindNames: bindNames, setPressed: setPressed, trackFold: trackFold,
    SLOW: SLOW, ease: ease, play: play, playing: playing, onIdle: onIdle, later: later
  });
}));
