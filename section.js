(function (root, factory) {
  'use strict';

  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.LatchSection = api;
}(typeof globalThis === 'object' ? globalThis : this, function (root) {
  'use strict';
  const C = root.LatchCore, D = root.LatchDiagrams;

  // The edge of the door and the frame cut level and seen from above (F1
  // with two rows, F1' with one, F6 with the door open), and the strip of
  // the controls seen from the front (F8). Used by the tabs ドアまわり (M6),
  // ラッチボルト, デッドボルト, トイレのドア and 座学. Door on the left, frame
  // on the right, the outside up, the room down. Sizes from C.MODEL.
  //
  // draw(svg, opts)
  //   opts.lang         'ja' | 'en'
  //   opts.title        the name read aloud; opts.desc the state in words
  //   opts.view         'case'  the lock case with the spindles and the linkage (L3, L4, D3-D6;
  //                             still, with travel 0: the four cases of 座学12, see stillCase)
  //                     'edge'  the whole edge of the door and the door stop (M6, L5, L6, 座学02・05・15)
  //                     'latch' close round the latch bolt, the door stop left out (T2, T4-T6, 座学10・14)
  //   opts.frame        false: the door is open and the frame is not drawn (F6: 座学11, and
  //                     the two cases of 座学12 with the guard pin not held in)
  //   opts.names        'all' | 'picked' | 'none' | 'pin'  (names drawn in the figure;
  //                     'pin': the guard pin alone; with 'none' and 'pin' the plate
  //                     of a push is drawn without its name)
  //   opts.pick         the part chosen with the name buttons (M6), or null:
  //                     'edge' 'faceplate' 'case' 'latch' 'deadbolt' 'strike' 'lip' 'strike-box' 'door-stop'
  //   opts.travel       how far the door may stand open in this figure. Room is
  //                     kept for it, so the figure keeps its shape while the door
  //                     moves. By default 0.9 for 'case' and 'latch', 1 for 'edge'
  //                     rows with the closing arrow, 0 otherwise.
  //   opts.whole        true: the room kept for the open door takes in its whole
  //                     thickness in two rows of the lock case too (D6: the face
  //                     of the open door shows), at a smaller scale. By default
  //                     two rows of the lock case keep only the bolts in sight.
  //   opts.rows         one or two rows, each:
  //     { title, cut: 'latch'|'deadbolt', swing: 'out'|'in', mount: 'correct'|'reversed',
  //       gap (how far the door still has to close; 0 = shut), latch (0..1 out),
  //       deadbolt (0..1 out), pin: 'none'|'pressed'|'free', strike: 'fit'|'large'|'offset',
  //       pinMoves (the guard pin goes in with the latch bolt),
  //       marks: { hit: 'strike'|'frame'|null, closing (arrow),
  //                force: 'side'|null (a flat plate in the gap, against the edge of the
  //                  door, its end on the bevel; named 板, with a leader and a dot),
  //                insert (0..1, with force: how far the plate has come in; 1 when not given),
  //                link: { from: 'spindle'|'thumbturn'|'key', active, move: 'in'|'out' },
  //                held (a deadbolt row: the bolt stays in the strike, ここで止まったまま),
  //                privacy: [ja, en], viewer (座学15), tags: [{ text, at: 'latch' }]
  //                  (with tone: 'safe', the words of that tag in the blue of
  //                  D.SAFE and data-tone="safe" on it: a result that says the
  //                  latch bolt holds; the box of the tag does not change),
  //                cause (a still figure: what is wrong with the strike opening, 座学14,
  //                  a tag at the left of the first tag, in the line under the row),
  //                opened (the door has opened: where it was shut, in fine dots),
  //                beforeTag (with opened, once the door has stopped: the words
  //                  that name those fine dots, 開く前の扉の位置) } }
  //     Texts given (title, tags, beforeTag) are drawn as they are. A title
  //     on a line of its own that is too long for one line is broken after
  //     its × (two lines, the letters as large).
  //   opts.titleSet     the titles of the rows of the figures shown together
  //                     with this one (a grid): when one of them takes two
  //                     lines, this figure keeps room for two lines too and
  //                     breaks its own title after its ×.
  //   opts.sides        the words for the two sides, { outside, room } (by
  //                     default 室外側 and 室内側; the toilet says 外側 and 内側)
  // drawStrip(svg, opts)  F8
  //   opts: { lang, title, desc, active: ['cylinder'|'lever'|'thumbturn'], lever (0..1),
  //           thumbturn (0..1), key: 'none'|'correct'|'wrong', keyIn (0..1, 1 when not
  //           given), keyTurn (-1..1, the key that fits), keyTry (0..1, a wrong key), tag,
  //           keyDir, keyTurning, keyOut }
  //   keyIn: 0 = the key in front of the keyhole, 1 = all the way in. keyTurn
  //   turns the key and the plug a quarter turn per unit, clockwise as seen
  //   from the outside (the way that takes the deadbolt back), and the other
  //   way below 0 (the way that throws it, 「デッドボルト」3); keyTry moves a
  //   wrong key a few degrees and back, and the plug stays. The curved
  //   arrow round the head goes the way the key turns now (keyDir: 1
  //   clockwise, -1 the other way; by default the way of keyTurn), as far
  //   as that turn has gone (keyTurning 0..1; by default the size of
  //   keyTurn). keyOut: the key is being drawn out, with no straight arrow
  //   (that arrow shows the way in).
  //   The lever handle on the outside is drawn pale: no card operates it,
  //   but it turns with the one on the room side (lever), on the same spindle.
  //
  // Every part carries data-part (and data-side for the parts whose side is
  // checked: the bevel, the flat side, the door stop, the lip, the guard
  // pin); every name is a group with data-part "<part>-label". A push from
  // the side is a flat plate in the gap, against the edge of the door, with
  // its end on the bevel (drawMarks). The figures that show it leave the
  // door stop out, and nothing is drawn of a way round a door stop.

  const M = C.MODEL;
  const freeze = C.deepFreeze;
  const LIP_A = M.lip.angle * Math.PI / 180;
  // Teaching values in units of the thickness of the door. y runs across
  // the door from its face on the side it closes toward (0) to its other
  // face (1); x from the face of the faceplate toward the frame. The lock
  // case and the spindles have the values of the 3D view.
  const BOLT_Y0 = (M.door - M.latchThick) / 2, BOLT_Y1 = (M.door + M.latchThick) / 2;
  const G = freeze({
    face: { x0: -M.faceplate, y0: 0.19, y1: 0.81 },
    lock: { x0: -1.56, x1: -M.faceplate, y0: 0.25, y1: 0.75 },
    hub: { x0: -1.41, x1: -0.89, y0: 0.25, y1: 0.75, cx: -1.15 },
    spindle: { x0: -1.22, x1: -1.08, out: 0.06 },
    turn: { x0: -1.27, x1: -1.03 },
    cylinder: { x0: -1.37, x1: -0.93, out: 0.04 },
    linkage: { x0: -0.86, x1: -0.62, y0: 0.32, y1: 0.68 },
    bolt: { y0: BOLT_Y0, y1: BOLT_Y1 },
    latchBack: -0.15, tail: 0.09, tailEnd: -0.74, springSeat: -0.62,
    deadBack: -0.60,
    clear: 0.015,
    strike: { face: M.gap, back: M.gap + M.strikePlate, box: M.gap + M.strikeBox, wall: 0.03 },
    // The openings of the strike: the latch bolt with room on the side of the
    // bevel (fit), too large or moved toward the lip; the deadbolt's.
    opening: {
      fit: [BOLT_Y0 - M.strikeOpening.room, BOLT_Y1],
      large: [BOLT_Y0 - M.strikeOpening.room, BOLT_Y1 + M.strikeOpening.large],
      offset: [BOLT_Y0 - M.strikeOpening.room + M.strikeOpening.offset, BOLT_Y1 + M.strikeOpening.offset],
      deadbolt: [BOLT_Y0 - 0.03, BOLT_Y1 + 0.03]
    },
    lip: { x: M.gap + M.lip.length * Math.sin(LIP_A), y: M.door + M.lip.length * Math.cos(LIP_A), thick: 0.07 },
    stop: { x0: M.gap - M.stop.reach, x1: M.gap, y0: -M.stop.thick, y1: 0 },
    pin: { y0: BOLT_Y1 + M.pin.fromLatch, y1: BOLT_Y1 + M.pin.fromLatch + M.pin.thick, back: -0.42 }
  });
  // The plate of a push from the side, in the same units: how thick it is
  // drawn (it lies against the face of the faceplate, x 0 to thick, inside
  // the gap), how far back it stands before it has gone in (marks.insert
  // 0), and how long it is drawn (its outer end runs out of the row).
  const PLATE = freeze({ thick: 0.045, reach: 0.62, length: 1.4 });
  // The point a leader to the lip touches: on its middle line, a little in
  // from its outer end.
  const LIP_END = freeze([G.lip.x + G.lip.thick / 2 * Math.cos(LIP_A) - 0.03 * Math.sin(LIP_A),
    G.lip.y - G.lip.thick / 2 * Math.sin(LIP_A) - 0.03 * Math.cos(LIP_A)]);

  const WORDS = freeze({
    door: ['扉', 'Door'],
    edge: ['木口', 'Door edge'],
    faceplate: ['フロント', 'Faceplate'],
    case: ['錠箱', 'Lock case'],
    latch: ['ラッチボルト', 'Latch bolt'],
    bevel: ['斜面', 'Bevel'],
    flat: ['平らな面', 'Flat side'],
    deadbolt: ['デッドボルト', 'Deadbolt'],
    strike: ['受座', 'Strike'],
    lip: ['受座の舌', 'Strike lip'],
    'strike-box': ['箱受', 'Strike box'],
    'door-stop': ['戸当たり', 'Door stop'],
    frame: ['戸枠', 'Door frame'],
    spindle: ['レバーハンドルの軸', 'Lever handle spindle'],
    thumbturn: ['サムターンの軸', 'Thumbturn spindle'],
    cylinder: ['シリンダー', 'Cylinder'],
    linkage: ['連動部（中は省略）', 'Linkage (inside not shown)'],
    pin: ['ガードピン', 'Guard pin'],
    outside: ['室外側', 'Outside'],
    room: ['室内側', 'Room side'],
    // The plate of a push from the side: the only word for it.
    plate: ['板', 'Thin plate'],
    // The deadbolt held in the strike does not move (ここで止まる is the place
    // where a moving bolt stops, 「鎌デッドボルト」); | : the line may break.
    held: ['ここで|止まったまま', 'Still held here'],
    hit: ['ここで当たる', 'It hits here'],
    privacy: ['外側の表示：', 'Indicator outside: '],
    viewer: ['見る人', 'Viewer']
  });
  const tr = (lang, pair) => Array.isArray(pair) ? String(pair[lang === 'en' ? 1 : 0]) : String(pair);
  const n = D.n;
  // The width of a word as it is drawn (bold), for the white card behind
  // it: closer than D.measure, which keeps room for the widest letters.
  function wordWidth(content, size) {
    let w = 0;
    for (const ch of String(content)) {
      // Full-width letters are 1em; Latin letters by their kind, with a
      // little to spare for bold.
      w += /[\u3000-\u9fff\uff00-\uffef]/.test(ch) ? 1 : 1.05 * (/[ilIjtfr.,:;'’()[\] ]/.test(ch) ? 0.3 : /[mwMW]/.test(ch) ? 0.85 : /[A-Z0-9]/.test(ch) ? 0.65 : 0.55);
    }
    return w * (size || 16);
  }

  // ---- The options, checked and filled in.

  const VIEWS = ['case', 'edge', 'latch'];
  function check(value, list, name) {
    if (list.indexOf(value) < 0) throw new RangeError(name + ' must be one of: ' + list.join(', ') + '.');
    return value;
  }
  function num(value, name, fallback) {
    const v = value === undefined || value === null ? fallback : Number(value);
    if (!Number.isFinite(v)) throw new RangeError(name + ' must be a number.');
    return v;
  }
  function rowOf(given) {
    const o = Object.assign({ cut: 'latch', swing: 'out', mount: 'correct', pin: 'none', strike: 'fit', pinMoves: false }, given || {});
    check(o.cut, ['latch', 'deadbolt'], 'cut'); check(o.swing, C.SWINGS, 'swing'); check(o.mount, C.MOUNTS, 'mount');
    check(o.pin, ['none', 'pressed', 'free'], 'pin'); check(o.strike, C.STRIKES, 'strike');
    o.gap = Math.max(0, num(o.gap, 'gap', 0));
    o.latch = D.clamp(num(o.latch, 'latch', 1), 0, 1);
    o.deadbolt = D.clamp(num(o.deadbolt, 'deadbolt', 0), 0, 1);
    o.marks = Object.assign({}, o.marks || {});
    o.side = C.arrangement(o.swing, o.mount);
    o.title = o.title ? String(o.title) : '';
    // The pose the names are laid out for (a door that moves keeps its names
    // where they stand at the end of the movement; only the leaders follow).
    o.nameAt = o.nameAt && typeof o.nameAt === 'object'
      ? { gap: Math.max(0, num(o.nameAt.gap, 'nameAt.gap', 0)), latch: D.clamp(num(o.nameAt.latch, 'nameAt.latch', 1), 0, 1) } : null;
    return o;
  }
  function optionsOf(opts) {
    const o = Object.assign({ lang: 'ja', view: 'edge', frame: true, names: 'all', pick: null }, opts || {});
    o.lang = o.lang === 'en' ? 'en' : 'ja';
    const sides = o.sides && typeof o.sides === 'object' ? o.sides : {};
    o.sideWords = { outside: sides.outside ? String(sides.outside) : tr(o.lang, WORDS.outside), room: sides.room ? String(sides.room) : tr(o.lang, WORDS.room) };
    check(o.view, VIEWS, 'view'); check(o.names, ['all', 'picked', 'none', 'pin'], 'names');
    o.frame = o.frame !== false;
    o.whole = o.whole === true;
    o.rows = (Array.isArray(o.rows) && o.rows.length ? o.rows.slice(0, 2) : [{}]).map(rowOf);
    o.titleSet = (Array.isArray(o.titleSet) ? o.titleSet : []).filter(Boolean).map(String);
    const fallback = !o.frame ? 0 : o.view === 'edge' ? (o.rows.some(r => r.marks.closing) ? 1 : 0) : 0.9;
    o.travel = Math.max(num(o.travel, 'travel', fallback), Math.max.apply(null, o.rows.map(r => r.gap)));
    return o;
  }

  // ---- Where everything goes: the size of the figure, and for each row
  // its scale, its origin and the bands for the names above and below it.

  const BAND = 30, TITLE = 26, TAG = 44, LINE2 = 24;
  // The title of a row on a line of its own starts TITLE_LEFT from the left
  // edge and may run to TITLE_LEFT short of the right edge, by D.measure
  // (which keeps room for the widest letters, so that the title fits with
  // the fonts of every system). A title too long for that, with a × in it
  // (the four cases of 座学12: the state of the guard pin × what is done),
  // goes on two lines, broken after the ×: the letters keep their size.
  // TITLE_STEP: from the first line down to the second. The figures shown
  // together (a grid) pass the titles of them all (opts.titleSet): when one
  // of them takes two lines, every figure of the set keeps room for two and
  // breaks its own title after its ×, so that the figures stay level and
  // read alike.
  const TITLE_LEFT = 6, TITLE_SIZE = 16, TITLE_STEP = 20;
  // The two lines of a title broken after its × (their texts, joined, are
  // the title as given), or null where it has no × with words on both sides.
  function titleParts(title) {
    const text = String(title || ''), at = text.indexOf('×');
    if (at < 1) return null;
    const rest = text.slice(at + 1), second = rest.replace(/^\s+/, '');
    if (!second) return null;
    return [text.slice(0, at + 1) + rest.slice(0, rest.length - second.length), second];
  }
  // The two lines of a title that does not fit on one line of a figure w
  // wide, or null: it fits, or it cannot be broken so that both lines fit.
  function titleSplit(title, w) {
    const room = w - 2 * TITLE_LEFT;
    if (D.measure(title, TITLE_SIZE) <= room) return null;
    const parts = titleParts(title);
    return parts && parts.every(p => D.measure(p.trim(), TITLE_SIZE) <= room) ? parts : null;
  }
  // Whether a row has a name on the second line of the band above it.
  function secondLineAbove(o, i) {
    const r = o.rows[i], up = r.swing === 'in' ? 'near' : 'far';
    return namePlan(o).some(p => p[0] === i && p[2] === up && (p[3] || 0) === 1);
  }
  // The rings of a hit (the lip is a small place: a larger ring) and of
  // the deadbolt held in the strike.
  const HIT_R = freeze({ strike: 16, frame: 12 });
  const HELD_R = 20;
  // The frames of 「ラッチボルト」「デッドボルト」 (group 2) have one shape: the
  // strip of the controls (STRIP, F8) over a section CASE_H high, or, in a
  // card without the strip, a section as high as both.
  const CASE_H = 400;
  // A still figure of the lock case with the door shut in its frame (two of
  // the four cases of 座学12, where the face of the strike holds the guard
  // pin in): the scale, the left edge, the size of the words and the room
  // above the door of the open door of the same grid (no frame), so that
  // the four figures match; no fixed height, no door stop (left out as in
  // the figures round the latch bolt).
  function stillCase(o) { return o.view === 'case' && o.frame && o.travel === 0; }
  // The smallest text: 11px when a figure 360 wide is shown 280px wide, and
  // 12.9px at 292px for the figures saved in a grid.
  function sizeOf(o) { return o.view === 'latch' || !o.frame || stillCase(o) ? 16 : 15; }
  function extent(o) {
    const viewer = o.rows.some(r => r.marks.viewer);
    const near = viewer ? -1.05 : !o.frame || stillCase(o) ? -0.12 : o.view === 'latch' ? -0.08 : G.stop.y0 - 0.07;
    // Room for the door standing open: the whole thickness of the door (so
    // that its far face and the lock case show), except in the two rows of
    // the lock case, which keep their scale and show the bolts (unless the
    // figure asks for the whole door: opts.whole, D6).
    const whole = o.whole || o.view !== 'case' || o.rows.length === 1;
    const reach = o.travel > 0 ? o.travel + (whole ? M.door + 0.05 : G.bolt.y1 + 0.07) : 0;
    const far = Math.max(o.frame ? G.lip.y + 0.07 : 1.1, M.door + 0.1, reach);
    return { near: near, far: far };
  }
  function layout(o) {
    const size = sizeOf(o), ext = extent(o), span = ext.far - ext.near, count = o.rows.length;
    // A row title on a line of its own where the bands are busy or the title is long.
    const ownTitle = o.rows.some(r => r.title) && (o.view === 'latch' || !o.frame || count === 1);
    // Two lines for the title where one of the titles (those of the rows,
    // and those of the figures shown beside this one, opts.titleSet) is too
    // long for one line and can be broken after its ×.
    const w = 360;
    const twoLines = ownTitle && o.rows.map(r => r.title).concat(o.titleSet).some(t => titleSplit(t, w) !== null);
    const titleH = ownTitle ? TITLE + (twoLines ? TITLE_STEP : 0) : 0;
    // Tags under the row (still figures), or in the free room by the bolt;
    // the indicator of a privacy lock always has a line of its own there.
    const tagH = (o.travel === 0 && o.rows.some(r => (r.marks.tags || []).length)) || o.rows.some(r => r.marks.privacy) ? TAG : 0;
    const still = stillCase(o);
    const fixed = o.view === 'case' && o.frame && !still ? CASE_H : o.view === 'edge' && count === 2 && o.travel > 0 ? CASE_H + STRIP.h : 0;
    const most = { case: count === 2 ? 80 : 108, edge: count === 2 ? (o.travel > 0 ? 94 : 78) : 92, latch: 116 }[o.view];
    let s = o.frame && !still ? most : 118;
    if (fixed) s = Math.min(s, (fixed / count - 2 * BAND - titleH - tagH) / span);
    const need = span * s + 2 * BAND + titleH + tagH;
    const rowH = fixed ? fixed / count : need;
    // A row with a name on a second line of its band above (its first line
    // is full) gets that line, when the figure has no fixed height.
    const extra = o.rows.map(function (r, i) { return !fixed && secondLineAbove(o, i) ? LINE2 : 0; });
    const h = fixed || Math.ceil(rowH * count + extra.reduce((a, b) => a + b, 0) + 4);
    // The door is cut off at the left: far enough to show the lock case and
    // the arrow on the door.
    const leftMost = o.view === 'latch' ? 1.5 : !o.frame || still ? 1.62 : 1.95;
    const x0 = n(6 + leftMost * s);
    let below = 0;
    const rows = o.rows.map(function (r, i) {
      const top = below;
      below += rowH + extra[i];
      const spare = Math.max(0, (rowH - need) / 2);
      const titleTop = top + spare + extra[i];
      const boxTop = titleTop + titleH + BAND, boxBottom = boxTop + span * s;
      const dir = r.swing === 'in' ? 1 : -1;
      // y = 0 maps to Yc; the far side is up for a door that opens outward.
      const Yc = dir < 0 ? boxTop + s * ext.far : boxTop - s * ext.near;
      const R = {
        index: i, r: r, s: s, X0: x0, dir: dir, Yc: Yc, size: size, w: w, frame: o.frame, still: still,
        near: ext.near, far: ext.far, top: top, bottom: top + rowH + extra[i], spare: spare,
        title: r.title, titleY: ownTitle && r.title ? titleTop + 18 : null,
        titleLines: twoLines ? titleParts(r.title) || [r.title] : [r.title],
        box: [boxTop, boxBottom],
        bands: { top: [boxTop - BAND, boxTop], bottom: [boxBottom, boxBottom + BAND] },
        tagY: tagH ? boxBottom + BAND + TAG / 2 : null,
        X: x => x0 + s * x,
        Y: y => Yc + dir * s * y,
        left: -x0 / s - 0.2, right: (w - x0) / s + 0.2,
        nearBand: dir < 0 ? 'bottom' : 'top', farBand: dir < 0 ? 'top' : 'bottom'
      };
      R.Yg = y => R.Y(y + r.gap);
      return R;
    });
    return { w: w, h: h, rows: rows, size: size, s: s };
  }

  // ---- Small shapes in the units of a row (moving: with the door).

  function rectIn(R, x0, y0, x1, y1, moving) {
    const Y = moving ? R.Yg : R.Y;
    const ya = Y(y0), yb = Y(y1), xa = R.X(x0), xb = R.X(x1);
    return { x: Math.min(xa, xb), y: Math.min(ya, yb), width: Math.abs(xb - xa), height: Math.abs(yb - ya) };
  }
  function rectD(R, x0, y0, x1, y1, moving) {
    const b = rectIn(R, x0, y0, x1, y1, moving);
    return 'M ' + n(b.x) + ' ' + n(b.y) + ' H ' + n(b.x + b.width) + ' V ' + n(b.y + b.height) + ' H ' + n(b.x) + ' Z';
  }
  function poly(R, list, moving) {
    const Y = moving ? R.Yg : R.Y;
    return list.map(p => [R.X(p[0]), Y(p[1])]);
  }
  function polyD(points) { return 'M ' + points.map(p => n(p[0]) + ' ' + n(p[1])).join(' L ') + ' Z'; }
  function box(parent, R, x0, y0, x1, y1, moving, attrs) {
    const b = rectIn(R, x0, y0, x1, y1, moving);
    return D.rect(parent, b.x, b.y, b.width, b.height, attrs);
  }
  // An arrow with a white edge, so that it reads over hatching and metal.
  function haloArrow(parent, x1, y1, x2, y2, opt) {
    const node = D.arrow(parent, x1, y1, x2, y2, Object.assign({ stroke: D.PAPER }, opt));
    node.setAttribute('stroke-width', opt && opt.edge ? opt.edge : 3);
    node.setAttribute('paint-order', 'stroke');
    return node;
  }

  // The shapes of the bolts. The latch bolt has its bevel on the closing
  // side when fitted correctly (the sharp corner of the tip is on the flat
  // side); the deadbolt has a square tip.
  function latchShape(r) {
    const dx = -(1 - r.latch) * M.latchOut, tip = M.latchOut + dx, back = G.latchBack + dx, y0 = G.bolt.y0, y1 = G.bolt.y1;
    const start = tip - M.bevel;
    if (r.mount === 'correct') {
      return { tip: tip, back: back, outline: [[back, y0], [start, y0], [tip, y1], [back, y1]], bevel: [[start, y0], [tip, y1], [start, y1]],
        bevelFace: [[start, y0], [tip, y1]], flatFace: [[Math.max(back, -0.02), y1], [tip, y1]] };
    }
    return { tip: tip, back: back, outline: [[back, y0], [tip, y0], [start, y1], [back, y1]], bevel: [[start, y0], [tip, y0], [start, y1]],
      bevelFace: [[tip, y0], [start, y1]], flatFace: [[Math.max(back, -0.02), y0], [tip, y0]] };
  }
  function deadShape(r) {
    const dx = -(1 - r.deadbolt) * M.deadboltOut;
    return { tip: M.deadboltOut + dx, back: G.deadBack + dx };
  }
  // The arrow on the latch bolt (the way it moves): from MOVE.from to
  // MOVE.to, measured from the back end of the bolt, along its middle line.
  // The part of the bolt past the faceplate is all bevel, so the arrow lies
  // on the body where the middle line is inside the bolt (the slope crosses
  // that line 0.325 from the back end), out or pulled in.
  const MOVE = freeze({ from: 0.29, to: 0.05 });
  // Where the line from the linkage to the latch bolt ends, from the back
  // end of the bolt (on the tail, right behind the body).
  const LINK_END = -0.03;
  function opening(r) { return r.cut === 'deadbolt' ? G.opening.deadbolt : G.opening[r.strike]; }
  function pinBase(r) { return r.pin === 'pressed' ? M.pin.pressed : M.pin.free; }
  function pinTip(r) { return r.pinMoves ? pinBase(r) * r.latch : pinBase(r); }
  function lipPoints() {
    const L = G.lip, t = L.thick, nx = Math.cos(LIP_A), ny = -Math.sin(LIP_A);
    return [[G.strike.face, M.door], [L.x, L.y], [L.x + t * nx, L.y + t * ny], [G.strike.face + t * nx, M.door + t * ny]];
  }

  // ---- One row: the frame, the door, the marks.

  function drawRow(svg, R, o, P, parent) {
    const r = R.r;
    const base = (svg.getAttribute('id') || 'section') + '-row' + R.index;
    const clip = D.el(D.defs(svg), 'clipPath', { id: base + '-clip' });
    D.rect(clip, -10, R.box[0], R.w + 20, R.box[1] - R.box[0], { fill: D.PAPER, stroke: 'none' });
    const row = D.g(parent, { 'data-part': 'row', 'data-row': R.index, 'data-swing': r.swing, 'data-cut': r.cut, 'data-mount': r.mount });
    const scene = D.g(row, { 'clip-path': 'url(#' + base + '-clip)' });
    const side = r.side, open = opening(r);

    // The frame: the jamb, the door stop, the strike box behind the opening,
    // the strike plate and its lip.
    if (o.frame) {
      // Round the latch bolt, and in a still figure of the lock case, the
      // door stop is left out: the frame and the strike run to the edge.
      const bare = o.view === 'latch' || R.still;
      const from = bare ? R.near - 0.5 : G.stop.y0;
      box(scene, R, G.strike.face, from, R.right, M.door, false, { fill: P.hatch, stroke: D.INK, 'stroke-width': 1.4, 'data-part': 'frame' });
      if (!bare) {
        box(scene, R, G.stop.x0, G.stop.y0, G.stop.x1, G.stop.y1, false,
          { fill: P.stop, stroke: D.INK, 'stroke-width': 1.4, 'data-part': 'door-stop', 'data-side': side.stop });
      }
      const by0 = open[0] - G.strike.wall, by1 = open[1] + G.strike.wall;
      const strikeBox = D.g(scene, { 'data-part': 'strike-box' });
      // The opening through the plate and the box behind it are empty.
      box(strikeBox, R, G.strike.face, open[0], G.strike.back + 0.01, open[1], false, { fill: D.PAPER, stroke: 'none' });
      box(strikeBox, R, G.strike.back, by0, G.strike.box, by1, false, { fill: D.PAPER, stroke: 'none' });
      D.path(strikeBox, 'M ' + n(R.X(G.strike.back)) + ' ' + n(R.Y(by0)) + ' H ' + n(R.X(G.strike.box)) + ' V ' + n(R.Y(by1)) + ' H ' + n(R.X(G.strike.back)),
        { stroke: D.INK, 'stroke-width': 1.3 });
      const plate = D.g(scene, { 'data-part': 'strike' });
      const start = bare ? R.near - 0.5 : G.stop.y1;
      box(plate, R, G.strike.face, start, G.strike.back, open[0], false, { fill: D.MATERIALS.plate.fill, stroke: D.INK, 'stroke-width': 1 });
      box(plate, R, G.strike.face, open[1], G.strike.back, M.door, false, { fill: D.MATERIALS.plate.fill, stroke: D.INK, 'stroke-width': 1 });
      // The lip (the row of the latch bolt only), bent away from the door.
      if (r.cut === 'latch') {
        D.path(scene, polyD(poly(R, lipPoints(), false)), { fill: D.MATERIALS.plate.fill, stroke: D.INK, 'stroke-width': 1, 'stroke-linejoin': 'round', 'data-part': 'lip', 'data-side': side.lip });
      }
    }

    // Where the shut door was, once it has opened (marks.opened): the
    // outline in fine dots, under the door that has moved.
    if (r.marks.opened && r.gap > 0.02) {
      box(scene, R, R.left - 0.3, 0, 0, M.door, false,
        { fill: 'none', stroke: D.INK, 'stroke-width': D.LINE.before.width, 'stroke-dasharray': D.LINE.before.dash, 'data-part': 'door-before' });
    }
    // The door (it moves by gap): the wood, the lock case, the bolt, the
    // guard pin, the faceplate with its holes, the edge beside it.
    const door = D.g(scene, { 'data-part': 'door-group' });
    box(door, R, R.left - 0.3, 0, 0, M.door, true, { fill: P.wood, stroke: D.INK, 'stroke-width': 1.6, 'data-part': 'door' });
    box(door, R, G.lock.x0, G.lock.y0, G.lock.x1, G.lock.y1, true, { fill: D.PAPER, stroke: 'none', 'data-part': 'case-inside' });
    if (o.view === 'case') drawInside(door, R);
    if (r.cut === 'latch') drawLatch(door, R, P); else drawDeadbolt(door, R);
    if (r.cut === 'latch' && r.pin !== 'none') drawPin(door, R, o.frame);
    if (o.view === 'case') drawHub(door, R, P);
    const cuts = [[G.bolt.y0 - G.clear, G.bolt.y1 + G.clear]];
    if (r.cut === 'latch' && r.pin !== 'none') cuts.push([G.pin.y0 - G.clear, G.pin.y1 + G.clear]);
    const face = D.g(door, { 'data-part': 'faceplate' });
    let y = G.face.y0;
    cuts.concat([[G.face.y1, G.face.y1]]).forEach(function (c) {
      if (c[0] - y > 0.004) box(face, R, G.face.x0, y, 0, c[0], true, { fill: D.MATERIALS.plate.fill, stroke: D.INK, 'stroke-width': 1 });
      y = c[1];
    });
    box(door, R, G.lock.x0, G.lock.y0, G.lock.x1, G.lock.y1, true,
      { fill: 'none', stroke: D.INK, 'stroke-width': D.LINE.case.width, 'stroke-dasharray': D.LINE.case.dash, 'data-part': 'case' });
    const edge = D.g(door, { 'data-part': 'edge' });
    [[0, G.face.y0], [G.face.y1, M.door]].forEach(function (seg) {
      D.line(edge, R.X(0), R.Yg(seg[0]), R.X(0), R.Yg(seg[1]), { 'stroke-width': 2.2 });
    });
    drawMarks(scene, R, o);
    return row;
  }

  // Inside the lock case (view 'case'): the tail of the latch bolt and its
  // spring, the linkage (a box, the inside not drawn).
  function drawInside(parent, R) {
    const r = R.r;
    if (r.cut === 'latch') {
      const L = latchShape(r);
      box(parent, R, G.tailEnd + (L.tip - M.latchOut), 0.5 - G.tail, L.back, 0.5 + G.tail, true,
        { fill: D.MATERIALS.latch.fill, stroke: D.MATERIALS.latch.edge, 'stroke-width': 1, 'data-part': 'latch-tail' });
      const y = R.Yg(0.5);
      // Four coils: pulled all the way in, the bolt leaves the spring a
      // quarter of its length, and more coils would close up into stripes.
      D.spring(parent, R.X(G.springSeat), y, R.X(Math.max(L.back, G.springSeat + 0.04)), y, { coils: 4, half: R.s * 0.13, width: 1.4, part: 'spring' });
    }
  }
  // The linkage, the part with the spindle hole, the spindles and the
  // cylinder, over the tail of the bolt.
  function drawHub(parent, R, P) {
    const r = R.r, roomNear = r.side.closing === 'room';
    box(parent, R, G.linkage.x0, G.linkage.y0, G.linkage.x1, G.linkage.y1, true, { fill: D.PAPER, stroke: D.INK, 'stroke-width': 1.2, 'data-part': 'linkage' });
    box(parent, R, G.hub.x0, G.hub.y0, G.hub.x1, G.hub.y1, true, { fill: D.MATERIALS.hub.fill, stroke: D.INK, 'stroke-width': 1.1, 'data-part': 'hub' });
    if (r.cut === 'latch') {
      // The spindle of the lever handle crosses the door and sticks out a little.
      box(parent, R, G.spindle.x0, -G.spindle.out, G.spindle.x1, M.door + G.spindle.out, true,
        { fill: P.mesh, stroke: D.INK, 'stroke-width': 1.3, 'data-part': 'spindle' });
      return;
    }
    // The thumbturn spindle on the room side, the cylinder on the outside.
    const t0 = roomNear ? -G.spindle.out : G.hub.y0 + 0.1, t1 = roomNear ? G.hub.y1 - 0.1 : M.door + G.spindle.out;
    box(parent, R, G.turn.x0, t0, G.turn.x1, t1, true, { fill: P.mesh, stroke: D.INK, 'stroke-width': 1.3, 'data-part': 'thumbturn', 'data-side': 'room' });
    const c0 = roomNear ? G.hub.y1 : -G.cylinder.out, c1 = roomNear ? M.door + G.cylinder.out : G.hub.y0;
    const cyl = D.g(parent, { 'data-part': 'cylinder', 'data-side': 'outside' });
    box(cyl, R, G.cylinder.x0, c0, G.cylinder.x1, c1, true, { fill: D.MATERIALS.cylinder.fill, stroke: D.INK, 'stroke-width': 1.3 });
    box(cyl, R, G.hub.cx - 0.1, c0, G.hub.cx + 0.1, c1, true, { fill: 'none', stroke: D.INK, 'stroke-width': 0.8 });
  }
  function drawLatch(parent, R, P) {
    const r = R.r, L = latchShape(r);
    // Where the latch bolt rests when nothing pushes it, while it is in.
    if (r.latch < 0.98) {
      const rest = latchShape(Object.assign({}, r, { latch: 1 }));
      D.path(parent, polyD(poly(R, rest.outline.map(p => [Math.max(p[0], 0.004), p[1]]), true)),
        { stroke: D.INK, 'stroke-width': D.LINE.before.width, 'stroke-dasharray': D.LINE.before.dash, fill: 'none', 'data-part': 'latch-before' });
    }
    const g = D.g(parent, { 'data-part': 'latch' });
    D.path(g, polyD(poly(R, L.outline, true)), { fill: D.MATERIALS.latch.fill, stroke: 'none' });
    D.path(g, polyD(poly(R, L.bevel, true)), { fill: P.dots, stroke: 'none', 'data-part': 'bevel', 'data-side': r.side.bevel });
    D.path(g, polyD(poly(R, L.outline, true)), { fill: 'none', stroke: D.MATERIALS.latch.edge, 'stroke-width': 1.6, 'stroke-linejoin': 'round' });
    const bf = poly(R, L.bevelFace, true), ff = poly(R, L.flatFace, true);
    D.line(g, bf[0][0], bf[0][1], bf[1][0], bf[1][1], { stroke: D.MATERIALS.latch.edge, 'stroke-width': 2.2, 'data-part': 'bevel-face', 'data-side': r.side.bevel });
    D.line(g, ff[0][0], ff[0][1], ff[1][0], ff[1][1], { stroke: D.MATERIALS.latch.edge, 'stroke-width': 2.2, 'data-part': 'flat', 'data-side': r.side.flat });
  }
  function drawDeadbolt(parent, R) {
    const B = deadShape(R.r);
    const g = D.g(parent, { 'data-part': 'deadbolt' });
    box(g, R, B.back, G.bolt.y0, B.tip, G.bolt.y1, true, { fill: D.MATERIALS.deadbolt.fill, stroke: D.MATERIALS.deadbolt.edge, 'stroke-width': 1.6 });
    // A thin light line on the metal (the printed figures use no gradients).
    const y = R.Yg(G.bolt.y0 + 0.07);
    D.line(g, R.X(B.back + 0.08), y, R.X(B.tip - 0.05), y, { stroke: '#8b979e', 'stroke-width': 1 });
  }
  function drawPin(parent, R, frame) {
    const r = R.r;
    if (r.pinMoves && r.latch < 0.98) {
      box(parent, R, 0.004, G.pin.y0, pinBase(r), G.pin.y1, true,
        { fill: 'none', stroke: D.INK, 'stroke-width': D.LINE.before.width, 'stroke-dasharray': D.LINE.before.dash, 'data-part': 'pin-before' });
    }
    // Pressed against the strike, a hairline of white keeps the two dark
    // parts apart in black and white.
    const tip = pinTip(r) - (frame && r.pin === 'pressed' && r.gap === 0 ? 0.012 : 0);
    box(parent, R, G.pin.back, G.pin.y0, tip, G.pin.y1, true,
      { fill: D.MATERIALS.pin.fill, stroke: D.INK, 'stroke-width': 1.1, 'data-part': 'pin', 'data-side': r.side.pin });
  }

  // ---- Marks: the closing arrow, the links, a push, the tip of the guard
  // pin, where something hits, the indicator, the viewer.

  // The words beside the ring of a guard pin held in by the strike: how
  // far under the wall of the strike box their white card starts.
  const NOTE_UNDER = 1.5;
  function drawMarks(scene, R, o) {
    const r = R.r, mk = r.marks, lang = o.lang, size = R.size;
    const marks = D.g(scene, { 'data-part': 'marks' });
    // The way the door closes: a thick arrow on the door (it moves with it).
    // Around the latch bolt it goes left of the name of the latch bolt
    // (written inside the lock case), so that it never runs over the words.
    if (mk.closing) {
      const x = o.view === 'latch' ? -1.25 : -1.78;
      haloArrow(marks, R.X(x), R.Yg(0.78), R.X(x), R.Yg(0.2), { width: 6, head: 14, headWidth: 17, part: 'closing' });
    }
    // From the spindle (or the cylinder) to the linkage and on to the bolt:
    // lines without heads, the one operated thicker, a dot at each end.
    // The way the bolt moves is a separate arrow on the bolt (move).
    if (mk.link && o.view === 'case') {
      const roomNear = r.side.closing === 'room', from = mk.link.from || 'spindle', active = Boolean(mk.link.active);
      const width = active ? 3.6 : 1.6;
      const link = D.g(marks, { 'data-part': 'link', 'data-from': from, 'data-active': active ? 'true' : 'false' });
      const outsideY = roomNear ? 0.9 : 0.1, roomY = roomNear ? 0.08 : 0.92;
      const start = from === 'thumbturn' ? [G.hub.cx, roomY] : from === 'key' ? [G.hub.cx, outsideY] : [G.hub.cx + 0.04, 0.5];
      const mid = [G.linkage.x0 - 0.01, from === 'spindle' ? 0.5 : start[1] < 0.5 ? 0.42 : 0.58];
      // The line to the latch bolt ends just behind its body, on the tail
      // (LINK_END from the back end): the body inside the door is short, and
      // the name of the latch bolt points at it where it passes the
      // faceplate, so an end on the body would sit against that point.
      const end = r.cut === 'latch' ? latchShape(r).back + LINK_END : deadShape(r).back + 0.5;
      const pts = [[R.X(start[0]), R.Yg(start[1])], [R.X(mid[0]), R.Yg(mid[1])], [R.X(G.linkage.x1 + 0.01), R.Yg(0.5)], [R.X(Math.max(end, G.linkage.x1 + 0.2)), R.Yg(0.5)]];
      const d = 'M ' + n(pts[0][0]) + ' ' + n(pts[0][1]) + ' L ' + n(pts[1][0]) + ' ' + n(pts[1][1]) + ' M ' + n(pts[2][0]) + ' ' + n(pts[2][1]) + ' L ' + n(pts[3][0]) + ' ' + n(pts[3][1]);
      D.path(link, d, { stroke: D.PAPER, 'stroke-width': width + 3, 'stroke-linecap': 'round', fill: 'none' });
      D.path(link, d, { stroke: D.INK, 'stroke-width': width, 'stroke-linecap': 'round', fill: 'none', 'data-part': 'link-line' });
      [pts[0], pts[3]].forEach(function (p) { D.circle(link, p[0], p[1], active ? 3.6 : 2.8, { fill: D.INK, stroke: D.PAPER, 'stroke-width': 1.2 }); });
      // While the chain is operated, an arrow on the bolt shows the way it
      // moves: into the door (in) or out toward the frame (out).
      if (active && (mk.link.move === 'in' || mk.link.move === 'out')) {
        const tip = r.cut === 'latch' ? latchShape(r).back + MOVE.from : deadShape(r).tip - 0.08;
        const tail = tip - (MOVE.from - MOVE.to), y = R.Yg(0.5);
        const a = mk.link.move === 'in' ? [tip, tail] : [tail, tip];
        const move = D.g(marks, { 'data-part': 'move', 'data-move': mk.link.move, 'data-cut': r.cut });
        haloArrow(move, R.X(a[0]), y, R.X(a[1]), y, { width: 4, head: 11, headWidth: 13, fill: D.INK, edge: 3 });
      }
    }
    // A push on the bevel from the outside (marks.force 'side'): a rigid
    // flat plate in the gap, lying against the edge of the door (the face of
    // the faceplate, x 0 to PLATE), its square end toward the latch bolt.
    // Slid in along the door edge, the corner of its end meets the bevel
    // where the slope crosses the face of the faceplate and rides down it,
    // and the latch bolt goes back as far as the slope asks. So the end of
    // the plate is always drawn where the bevel of this row's latch bolt
    // crosses x 0: at the outer edge of a latch bolt that is all the way
    // out, at its far edge once it is all the way in. On a side that is not
    // the bevel (a latch bolt fitted backward, a door that opens outward),
    // the end stops on the flat side. marks.insert (0..1, 1 by default)
    // draws the plate back out the way it came, for the cards that show it
    // going in. Nothing is said or drawn about the plate itself (no size,
    // material or maker), and the door stop is left out of these figures:
    // how a plate gets past a door stop is not drawn. Once the door has
    // opened (marks.opened), the push is over: the plate stays where it was
    // just before the door moved, in fine dots. It stays there from the
    // first frame of the opening (while the door has barely moved it is
    // still drawn solid, like the door, which gets its dotted outline at
    // the same moment): the plate never rides away with the door. The
    // plate is the one part in a bright color (D.MATERIALS.push), on a
    // white edge: a thing that does not belong to the lock.
    if (mk.force === 'side' && r.cut === 'latch') {
      const over = Boolean(mk.opened) && r.gap > 0.02;
      const Y = mk.opened ? R.Y : R.Yg;
      const shape = latchShape(r);
      const out = r.side.closing === 'outside' ? -1 : 1;
      const edgeOut = out < 0 ? G.bolt.y0 : G.bolt.y1, edgeFar = out < 0 ? G.bolt.y1 : G.bolt.y0;
      const start = shape.tip - M.bevel;
      // Where the side of the latch bolt that faces the outside crosses x 0.
      let meet = edgeFar;
      if (shape.tip > 0) {
        meet = r.side.bevel === 'outside' && start <= 0
          ? edgeOut + (edgeFar - edgeOut) * (0 - start) / (shape.tip - start) : edgeOut;
      }
      const ins = mk.insert === undefined ? 1 : D.clamp(Number(mk.insert), 0, 1);
      const end = meet + out * (1 - ins) * PLATE.reach, base = end + out * PLATE.length;
      const force = D.g(marks, { 'data-part': 'force', 'data-force': 'side', 'data-from': 'outside', 'data-over': over ? 'true' : 'false' });
      const d = 'M ' + [[0, base], [0, end], [PLATE.thick, end], [PLATE.thick, base]].map(p => n(R.X(p[0])) + ' ' + n(Y(p[1]))).join(' L ') + ' Z';
      if (over) {
        // In the color of the edge of the plate, so that the fine dots read
        // as where the plate was (the dots of the door beside them are dark).
        D.path(force, d, { fill: 'none', stroke: D.MATERIALS.push.edge, 'stroke-width': D.LINE.before.width, 'stroke-dasharray': D.LINE.before.dash, 'data-part': 'force-before' });
      } else {
        D.path(force, d, { fill: D.PAPER, stroke: D.PAPER, 'stroke-width': 3, 'stroke-linejoin': 'round' });
        D.path(force, d, { fill: D.MATERIALS.push.fill, stroke: D.MATERIALS.push.edge, 'stroke-width': 1.2, 'stroke-linejoin': 'round', 'data-part': 'force-plate' });
      }
      // The name of the plate (板), with a leader and a dot on the plate
      // like every other name (placeForceWords draws it once the names are
      // drawn). It is anchored to where the plate meets a latch bolt that
      // is all the way out, so that it stays put while the plate and the
      // latch bolt move. Not while the plate is still on its way in, and
      // like the other names not with names 'none' or 'pin' (the later
      // figures of 座学12 and 座学14: the first one names the plate).
      if (o.names !== 'pin' && o.names !== 'none' && ins >= 1) {
        const word = tr(lang, WORDS.plate);
        // x: the middle of the plate; tip: where it meets a latch bolt that
        // is out; face: the face of the door the plate comes in past;
        // inward: the way down the figure (1) or up (-1) from that face
        // into the door.
        R.force = { word: word, x: R.X(PLATE.thick / 2), tip: Y(edgeOut), w: wordWidth(word, size), face: Y(out < 0 ? 0 : M.door), inward: -out * R.dir };
      }
    }
    // Where the tip of the guard pin is with the door shut (座学14): a thick
    // ring round it, and beside it the words given (marks.pinNote), on
    // the side of the frame. A free pin in the opening reaches as far as
    // the latch bolt, nearer the right edge: words too long for the room
    // left there (by their width as drawn) go on two lines (English),
    // level with the ring. A pin held in by the face of the strike has its
    // ring just under the opening of the strike: there the white card of
    // one line of words starts NOTE_UNDER under the wall of the strike box
    // (a little lower than level with the ring), so that it hides neither
    // that edge of the opening nor the tip of the latch bolt in it.
    if (mk.pinNote && r.cut === 'latch' && r.pin !== 'none') {
      const cx = R.X(pinTip(r)), cy = R.Yg((G.pin.y0 + G.pin.y1) / 2), rr = 11;
      const note = D.g(marks, { 'data-part': 'pin-note', 'data-pin': r.pin, 'data-strike': r.strike });
      D.ring(note, cx, cy, rr, { 'data-part': 'pin-ring' });
      // On a white card of its own: the words stand on the hatching of the
      // frame, whose lines would run into the letters.
      const said = String(mk.pinNote), x = cx + rr + 5;
      const lines = wordWidth(said, size) <= R.w - 6 - x ? [said] : splitWords(said);
      const level = cy + size * 0.35 - (lines.length - 1) * size * 0.6, step = size * 1.2;
      const under = R.frame && r.pin === 'pressed' && r.gap === 0 && R.dir > 0 && lines.length === 1
        ? R.Y(opening(r)[1] + G.strike.wall) + NOTE_UNDER : -Infinity;
      const first = Math.max(level, under + size * 0.92 + 2);
      const w = Math.max.apply(null, lines.map(l => D.measure(l, size)));
      D.rect(note, x - 3, first - size * 0.92 - 2, w + 6, size + 5 + (lines.length - 1) * step, { fill: D.PAPER, stroke: 'none', 'data-part': 'pin-note-card' });
      lines.forEach(function (line, i) {
        D.haloText(note, x, first + i * step, line, { 'font-size': size, 'text-anchor': 'start', 'data-part': 'pin-note-text' });
      });
    }
    // The way the latch bolt is about to move (marks.move 'in': a push
    // pulls it in, 座学14): the arrow on the bolt of the cards that operate it.
    if (mk.move === 'in' && r.cut === 'latch' && !mk.link) {
      const back = latchShape(r).back, y = R.Yg(0.5);
      const move = D.g(marks, { 'data-part': 'move', 'data-move': 'in', 'data-cut': r.cut });
      haloArrow(move, R.X(back + MOVE.from), y, R.X(back + MOVE.to), y, { width: 4, head: 11, headWidth: 13, fill: D.INK, edge: 3 });
    }
    // Where something hits: the flat side on the lip, or the square tip on
    // the frame. The flat side of a backward latch bolt meets the lip in a
    // small place: its ring is larger (HIT_R.strike), so that it is seen.
    if (mk.hit === 'strike' || mk.hit === 'frame') {
      const at = mk.hit === 'strike' ? [G.lip.x, G.lip.y] : [G.strike.face, M.door];
      D.ring(marks, R.X(at[0]), R.Y(at[1]), HIT_R[mk.hit], { 'data-part': 'hit', 'data-hit': mk.hit });
      // The square tip of a deadbolt on the frame (D6): ここで当たる beside
      // the ring, as on the door stop of 「ドアまわり」 3. The words stand on
      // a white card on the hatching of the frame, right of the strike box,
      // and their leader comes up from there to the ring (it ends on the
      // ring without a dot of its own). The name of the deadbolt then points
      // into the door (see pointOf), so that the two leaders do not cross.
      if (mk.hit === 'frame' && r.cut === 'deadbolt') {
        const hit = D.g(marks, { 'data-part': 'hit-words' });
        const cx = R.X(at[0]), cy = R.Y(at[1]), rr = HIT_R.frame;
        const word = tr(lang, WORDS.hit), w = wordWidth(word, size);
        const x = Math.max(R.X(G.strike.box) + 12, R.w - 8 - w), level = cy + rr + size * 1.3, y = level + size * 0.35;
        const from = [x - 4, level], a = Math.atan2(from[1] - cy, from[0] - cx);
        D.rect(hit, x - 3, y - size * 0.9, w + 6, size * 1.16, { rx: 3, fill: D.PAPER, stroke: 'none', 'data-part': 'hit-card' });
        D.label(hit, { x: x, y: y, text: word, size: size, from: from, to: [cx + rr * Math.cos(a), cy + rr * Math.sin(a)], dot: false });
      }
    }
    // The deadbolt that stays in the strike (D4, marks.held): a circle round
    // it where it passes the strike plate, and ここで止まったまま, drawn as
    // ここで止まる on the hook bolt of 「鎌デッドボルト」 (the leader ends on the
    // circle without a dot of its own). The words stand on a white card on
    // the hatching of the frame, right of the strike box, level with the
    // bolt; wider than the room there, they go on two lines (at |).
    if (mk.held && r.cut === 'deadbolt') {
      const held = D.g(marks, { 'data-part': 'held' });
      const cx = R.X((G.strike.face + G.strike.back) / 2), cy = R.Yg(0.5);
      // The circle is a mark (draw.js MARK): red on a white edge, which
      // runs over the dark bolt and plate.
      D.stopMark(held, cx, cy, HELD_R, { 'data-part': 'held-ring' });
      const said = tr(lang, WORDS.held), whole = said.replace(/\|/g, ''), left = R.X(G.strike.box) + 12;
      const lines = wordWidth(whole, size) <= R.w - 8 - left ? [whole] : said.split('|'), step = size * 1.2;
      const w = Math.max.apply(null, lines.map(line => wordWidth(line, size)));
      const x = Math.max(left, R.w - 8 - w), y = cy + size * 0.35 - (lines.length - 1) * step / 2;
      const from = [x - 4, cy];
      D.rect(held, x - 3, y - size * 0.9, w + 6, size * 1.16 + (lines.length - 1) * step, { rx: 3, fill: D.PAPER, stroke: 'none', 'data-part': 'held-card' });
      const label = D.label(held, { x: x, y: y, text: lines[0], size: size, from: from, to: [cx + HELD_R, cy], part: 'held', dot: false });
      // The next line in the same text, under the first.
      const text = label.querySelector('text');
      lines.slice(1).forEach(line => D.el(text, 'tspan', { x: n(x), dy: n(step) }, line));
    }
    // The viewer on the outside, and the line of sight the door stop stops.
    if (mk.viewer && o.frame) {
      const outsideNear = r.side.closing === 'outside';
      const toward = outsideNear ? 1 : -1;
      // The viewer looks toward the gap at the latch bolt; the line meets
      // the door stop first.
      const ex = -0.2, ey = outsideNear ? R.near + 0.3 : R.far - 0.3;
      const target = [(0 + G.strike.face) / 2, 0.3], stopY = outsideNear ? G.stop.y0 : M.door;
      const k = (stopY - ey) / (target[1] - ey), hx = ex + (target[0] - ex) * k;
      const view = D.g(marks, { 'data-part': 'viewer', 'data-side': 'outside' });
      const facing = Math.atan2(R.Y(target[1]) - R.Y(ey), R.X(target[0]) - R.X(ex)) * 180 / Math.PI;
      D.viewer(view, R.X(ex), R.Y(ey), { facing: facing, scale: 1.15 });
      const start = [ex + (target[0] - ex) * 0.22 / (target[1] - ey) * toward, ey + 0.22 * toward];
      D.line(view, R.X(start[0]), R.Y(start[1]), R.X(hx), R.Y(stopY - toward * 0.012), { 'stroke-width': 1.5, 'stroke-dasharray': '5 4', 'data-part': 'sight' });
      const a = Math.atan2(R.Y(target[1]) - R.Y(ey), R.X(target[0]) - R.X(ex)) + Math.PI / 2;
      const cx = R.X(hx), cy = R.Y(stopY - toward * 0.012);
      D.line(view, cx - 10 * Math.cos(a), cy - 10 * Math.sin(a), cx + 10 * Math.cos(a), cy + 10 * Math.sin(a), { 'stroke-width': 3.2, 'data-part': 'sight-stop' });
      D.haloText(view, R.X(ex) - 26, R.Y(ey) + 6, tr(lang, WORDS.viewer), { 'font-size': size, 'text-anchor': 'end', 'data-part': 'viewer-text' });
    }
  }

  // Two lines of about the same length, broken at a space (English).
  function splitWords(text) {
    const words = text.split(' ');
    if (words.length < 2) return [text];
    let best = [text], diff = Infinity;
    for (let i = 1; i < words.length; i += 1) {
      const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
      if (Math.abs(a.length - b.length) < diff) { diff = Math.abs(a.length - b.length); best = [a, b]; }
    }
    return best;
  }

  // ---- Names: placed in the bands above and below a row, side by side,
  // each with a leader to its part.

  // Which names each figure carries: [row, part, band ('near'|'far'), line,
  // center, way]. The near band is on the side the door closes toward (the
  // door never moves into it); each name appears once in a figure. line: 1
  // for a second line, further out; center: where the name stands, in units
  // of the door (instead of over its part); way, how the leader gets to a
  // part that the frame closes in (no leader runs over the strike, the lip,
  // the door stop, the hatching of the frame or another leader):
  //   'door'   the latch bolt of a shut door, named under the door left of
  //            the door stop: the leader goes up through the door to the
  //            bolt where it passes the faceplate.
  //   'gap'    the bevel of a shut door that opens inward, named on the far
  //            side, which is the room: the leader comes up the gap between
  //            the door and the strike from the room (on that side the lip
  //            bends away from the door) and into the bolt under the end of
  //            the strike plate (GATE).
  //   'beside' the bevel of a door standing open, right of its part (clear
  //            of the leader of a tag over the bolt).
  // No leader comes from the outside into the gap between a shut door and
  // the frame, the strike or the door stop: apart from the plate of a push
  // (a part, drawMarks), nothing is drawn as a way in through that gap.
  // The far side of a door that opens outward is the outside, and
  // there a leader to the bevel of the shut door could only come down that
  // gap or run over the lip, the door stop or the hatching: so the bevel of
  // a shut door that opens outward is shown by its dots alone (the legend
  // says so). In any pose, drawNames leaves out a name whose leader would
  // still come into that gap (intoGap).
  function namePlan(o) {
    const rows = o.rows, v = o.view, two = rows.length === 2;
    if (!o.frame) {
      // The open door of 座学11 and of two of the four cases of 座学12 (the
      // guard pin not held in): the names keep one order and one place in
      // every figure (STILL), whether the latch bolt is out or pulled in,
      // and no two leaders cross.
      const list = [[0, 'latch', 'near'], [0, 'faceplate', 'near'], [0, 'bevel', 'near']];
      if (rows[0].pin !== 'none') list.push([0, 'pin', 'far']);
      return list;
    }
    if (stillCase(o)) {
      // The shut door of the other two cases of 座学12 (the face of the
      // strike holds the guard pin in). The same order: the latch bolt and
      // the faceplate on the outside, left of the gap (their leaders come
      // down through the door, never into the gap: STILL_SHUT), the bevel
      // inside the strike box while the bolt is in it (pulled in, it lies
      // behind the faceplate, where no leader reaches it clear of the gap,
      // and its dots show it), the guard pin and the strike on the room
      // side.
      return [[0, 'latch', 'near'], [0, 'faceplate', 'near'], rows[0].latch > 0.98 ? [0, 'bevel', 'box'] : null,
        [0, 'pin', 'far'], [0, 'strike', 'far']].filter(Boolean);
    }
    if (v === 'edge' && two && rows[1].cut === 'deadbolt') {
      // The door and the frame are named too (the door stop, part of the
      // frame, has its own closer hatching). The door edge, the door stop
      // and the latch bolt all lie by the edge of the door, so that their
      // leaders would meet there: the latch bolt is named inside the lock
      // case (a short level leader to its back end), the door edge under
      // the door, left of the door stop (its leader passes left of the stop,
      // which lies right under the edge: the fifth value is where the name
      // stands, in units of the door), and the door stop right under it.
      // The faceplate is named on a second line above the row of the
      // deadbolt, right over it (the first line holds the title of the row):
      // its leader comes straight down into the door, left of the gap
      // between the door and the strike. The strike is named on the frame
      // beside it (STRIKE_HIGH, over the strike box of the deadbolt).
      return [[0, 'door', 'near'], [0, 'frame', 'far'], [0, 'lip', 'far'], [0, 'edge', 'near', 0, -0.9], [0, 'door-stop', 'near'], [0, 'latch', 'case'],
        [1, 'faceplate', 'far', 1], [1, 'strike', 'in', 0, STRIKE_HIGH], [1, 'case', 'near'], [1, 'deadbolt', 'near'], [1, 'strike-box', 'near']];
    }
    if (v === 'edge' && two) {
      // Two doors (L5, L6, 座学05). The bevel is named on the far side: over
      // it while the door stands open; once the door has shut, by the gap
      // from the room if the door opens inward, and not at all if it opens
      // outward (its far side is the outside; the dots show it).
      // The latch bolt is named over it while the door stands open, and
      // under the door, left of the door stop, once it has shut. A row with
      // nameAt keeps the names of that pose (the start of its movement) all
      // the way, so that no name jumps while the door moves. The lip is
      // named beside it, on the side of the frame that the door never reaches.
      const list = [];
      const open = r => (r.nameAt ? r.nameAt.gap : r.gap) > 0.5;
      rows.forEach(function (r, i) {
        if (r.mount !== 'correct' || open(r)) list.push([i, 'bevel', 'far']);
        else if (r.swing === 'in') list.push([i, 'bevel', 'far', 0, undefined, 'gap']);
        if (r.mount === 'reversed') list.push([i, 'flat', 'far']);
        else list.push([i, 'lip', 'in'], [i, 'door-stop', 'near']);
      });
      // The latch bolt once, in the row whose near band is at the bottom.
      const at = rows[1].swing === 'out' && rows[1].mount === 'correct' ? 1 : 0;
      list.push(open(rows[at]) ? [at, 'latch', 'far'] : [at, 'latch', 'near', 0, DOOR_SIDE.edge, 'door']);
      return list;
    }
    // One door with its door stop (座学15): the latch bolt is named from the
    // far side, up the gap to its flat side ('gap'; on the room side of a
    // door that opens inward, where the lip bends away from the door).
    if (v === 'edge') return [[0, 'door', 'near'], [0, 'door-stop', 'near'], [0, 'latch', 'far', 0, undefined, 'gap'], [0, 'lip', 'far']];
    if (v === 'case' && two) {
      return [[0, 'spindle', 'far'], [0, 'linkage', 'near'], [0, 'latch', 'near'],
        [1, 'cylinder', 'far'], [1, 'thumbturn', 'near'], [1, 'deadbolt', 'near']];
    }
    // One row (L3, L4; the door swings through the band above the frame):
    // the names of the frame sit beside it, the linkage on a second line.
    // The latch bolt is named under the door, left of the door stop, open or
    // shut (the room over the bolt stays free for the tag of L4). The bevel
    // is named on the far side: beside it while the door stands open. Once
    // the door has shut, it is named on a second line by the gap only if
    // the door opens inward (from the room; clear of the name of the
    // spindle); a shut door that opens outward shows it by the dots alone.
    // nameAt keeps the names of the start of a movement.
    if (v === 'case') {
      const r = rows[0], open = (r.nameAt ? r.nameAt.gap : r.gap) > 0.5;
      const bevel = open ? [0, 'bevel', 'far', 0, undefined, 'beside'] : r.swing === 'in' ? [0, 'bevel', 'far', 1, undefined, 'gap'] : null;
      return [[0, 'spindle', 'far'], [0, 'latch', 'near', 0, DOOR_SIDE.case, 'door'], bevel,
        [0, 'linkage', 'near', 1], [0, 'lip', 'in'], [0, 'strike', 'in']].filter(Boolean);
    }
    // 'latch': the area round the latch bolt. The strike and its lip are
    // named beside them on the frame (as in the lock case view), and the
    // latch bolt and its bevel on the side where the bolt is (the far side
    // while the door stands open), so that no leader crosses the door or
    // another name, open or shut.
    // Still figures (no room for an open door) keep the names of the frame
    // under it, where the room is.
    // The latch bolt is named inside the lock case, at its back end, with
    // a short leader: the room above the bolt stays free for the plate of a
    // push and its word.
    const bolt = (rows[0].nameAt ? rows[0].nameAt.gap : rows[0].gap) > 0.5 ? 'far' : 'near', frame = o.travel > 0 ? 'in' : 'far';
    // A shut door that opens inward, with no guard pin in the gap (座学10
    // and the section of the toilet door): the bevel is named from the room
    // by the gap, as in the lock case view, so that its leader does not run
    // over the hatching of the frame from the outside.
    const r0 = rows[0];
    // With the guard pin in that gap (座学14, still figures), the bevel is
    // named inside the strike box, right of the plate of the push, with a
    // short leader ('box').
    const shutIn = bolt === 'near' && r0.swing === 'in' && r0.mount === 'correct';
    const byGap = shutIn && r0.pin === 'none';
    const inBox = shutIn && r0.pin !== 'none' && !(o.travel > 0);
    const bevel = byGap ? [0, 'bevel', 'far', 0, undefined, 'gap-latch'] : inBox ? [0, 'bevel', 'box'] : [0, 'bevel', bolt];
    // With the bevel named under the gap, the band under the frame holds
    // that name and the lip: the strike is named on the frame beside it (as
    // in the section of the toilet door), so that the name of the bevel
    // stays under the gap and its leader does not lean across the door.
    const list = [[0, 'door', 'near'], [0, 'latch', 'case'], bevel, [0, 'strike', byGap ? 'in' : frame], [0, 'lip', frame]];
    if (rows[0].pin !== 'none') list.push([0, 'pin', 'far']);
    return list;
  }
  // The point on a part that its leader touches (in the units of the row).
  // way: as in namePlan.
  function anchorOf(R, part, band, way) {
    const r = R.r, near = band === 'near';
    const pick = (a, b) => near ? a : b;
    const roomNear = r.side.closing === 'room';
    switch (part) {
      case 'door': return { at: [Math.max(R.left + 0.45, -1.75), pick(0.08, 0.92)], moving: true };
      // On the edge between the face of the door and the faceplate, high
      // enough that the leader from the left passes clear of the door stop.
      case 'edge': return { at: [0, pick(0.14, 0.86)], moving: true };
      case 'faceplate': return { at: [G.face.x0 / 2, pick(0.25, 0.75)], moving: true };
      case 'case': return { at: [-1.3, pick(G.lock.y0, G.lock.y1)], moving: true };
      // Named under the door: where the bolt passes the faceplate (it moves
      // with the bolt).
      // In a still figure of the lock case with the frame (座学12), never in
      // the gap: a bolt in the strike is named where it passes the faceplate.
      // Otherwise the point is in the door, behind the start of the bevel
      // (past the faceplate the bolt is all bevel, and that name points
      // there). 'gap': the bolt of a shut door named from the room (座学15),
      // on its flat side where it crosses the gap, LATCH_GAP back from the tip.
      case 'latch': {
        if (way === 'door') return { at: [latchShape(r).back + DOOR_SIDE.at, pick(G.bolt.y0 + 0.05, G.bolt.y1 - 0.05)], moving: true };
        const shape = latchShape(r), behind = shape.tip - M.bevel - 0.07;
        const x = R.still ? Math.min(behind, G.face.x0 / 2) : way === 'gap' && !near ? shape.tip - LATCH_GAP : behind;
        return { at: [x, pick(G.bolt.y0 + 0.05, G.bolt.y1 - 0.05)], moving: true };
      }
      case 'bevel': {
        // By the gap: in the dots of the bevel where the bolt crosses the
        // gap (GATE), reached from the room up the gap. Only a shut door has
        // its bevel there; on the way the leader goes to the bevel as usual.
        if (way === 'gap' && r.mount === 'correct' && r.gap < 1e-6 && r.latch > 0.999) {
          return { at: gatePoint(r).at, moving: true, gate: GATE };
        }
        // 'gap-latch': the same place in the gap in every pose, so that
        // while the latch bolt goes in and the door opens into the room the
        // leader stays in the gap, left of the strike, and never runs over
        // the strike plate. Once the bolt has gone in too far to have its
        // dots there (lost), the name is not drawn.
        // A door that stands open has no gap: there the point rides on the
        // bolt (the same point as in the gap of the shut door with the bolt
        // all the way out).
        if (way === 'gap-latch' && r.mount === 'correct') {
          if (r.gap > NEARLY_SHUT) return { at: [latchShape(r).tip - M.bevel + GATE.x, G.bolt.y1 - GATE.up], moving: true, gate: GATE };
          const g = gatePoint(r);
          return { at: g.at, moving: true, gate: GATE, lost: g.lost };
        }
        const f = latchShape(r).bevelFace;
        // With the plate of a push at the start of the bevel, the name
        // points nearer the tip (its leader passes clear of the plate).
        if (r.marks.force === 'side') {
          const k = 0.75;
          return { at: [f[0][0] + (f[1][0] - f[0][0]) * k - 0.03, f[0][1] + (f[1][1] - f[0][1]) * k + (r.mount === 'correct' ? 0.03 : -0.03)], moving: true };
        }
        return { at: [(f[0][0] + f[1][0]) / 2 - 0.04, (f[0][1] + f[1][1]) / 2 + (r.mount === 'correct' ? 0.03 : -0.03)], moving: true };
      }
      case 'flat': {
        // Near the door (FLAT_AT from where the flat side leaves it): the
        // bolt past the faceplate is short, and the leader keeps clear of
        // the point of the bevel.
        const f = latchShape(r).flatFace;
        return { at: [Math.min(f[0][0] + FLAT_AT, (f[0][0] + f[1][0]) / 2), f[0][1]], moving: true };
      }
      // On the frame (D6, ここで当たる), the name points at the bolt inside
      // the door, left of the ring and of the leader of those words.
      case 'deadbolt': return { at: [r.marks.hit === 'frame' ? Math.min(deadShape(r).tip - 0.22, -0.3) : deadShape(r).tip - 0.22, pick(G.bolt.y0 + 0.05, G.bolt.y1 - 0.05)], moving: true };
      // With the frame, a free pin reaches into the strike: its leader, from
      // the room side, ends where the pin crosses the gap (not over the
      // strike plate or the lip).
      case 'pin': {
        const x = pinTip(r) > 0.08 ? pinTip(r) - 0.06 : -0.3;
        return { at: [R.frame ? Math.min(x, G.strike.face / 2) : x, (G.pin.y0 + G.pin.y1) / 2], moving: true };
      }
      case 'strike': {
        const open = opening(r);
        // Named under the frame (the still figures round the latch bolt):
        // at the corner of the strike plate by the frame, right of the lip,
        // so that the leader passes right of the lip and its name (which
        // stands left of it) and never crosses the leader of the lip.
        if (!near) return { at: [G.strike.back - 0.015, M.door - 0.015], moving: false, rightOfLip: true };
        return { at: [(G.strike.face + G.strike.back) / 2, open[0] / 2], moving: false };
      }
      // The dot sits at the outer end of the lip (it would cut the narrow
      // plate in two at its middle), as for the name written beside it.
      case 'lip': return { at: LIP_END, moving: false };
      case 'strike-box': {
        const open = opening(r);
        return { at: [G.strike.box - 0.12, near ? open[0] - G.strike.wall : open[1] + G.strike.wall], moving: false };
      }
      case 'door-stop': return { at: [G.stop.x1 - 0.05, (G.stop.y0 + G.stop.y1) / 2], moving: false };
      case 'frame': return { at: [Math.min(R.right - 0.6, 1.1), near ? -0.1 : 0.9], moving: false };
      case 'spindle': return { at: [(G.spindle.x0 + G.spindle.x1) / 2, near ? -G.spindle.out + 0.02 : M.door + G.spindle.out - 0.02], moving: true };
      case 'thumbturn': return { at: [(G.turn.x0 + G.turn.x1) / 2, roomNear ? -G.spindle.out + 0.02 : M.door + G.spindle.out - 0.02], moving: true };
      case 'cylinder': return { at: [G.cylinder.x0 + 0.07, roomNear ? M.door + G.cylinder.out - 0.02 : -G.cylinder.out + 0.02], moving: true };
      case 'linkage': return { at: [(G.linkage.x0 + G.linkage.x1) / 2, pick(G.linkage.y0 + 0.03, G.linkage.y1 - 0.03)], moving: true };
      default: return null;
    }
  }
  // Lay out texts of the given widths in [lo, hi], each as near its wanted
  // center as it can be, in order, with a gap between them; no center goes
  // past cmax (a leader never starts under the words in the corner).
  function pack(items, lo, hi, gap, cmax) {
    // A free name may reach under the words in the corner by up to its half
    // width (it starts left of them, a line lower).
    const capOf = it => it.free ? Math.min(hi - it.w / 2, cmax + 8 + it.w / 2 - 1) : cmax;
    const left = items.map(it => Math.min(it.want, capOf(it)) - it.w / 2);
    const forward = function () {
      for (let i = 0; i < left.length; i += 1) {
        const min = i ? left[i - 1] + items[i - 1].w + gap : lo;
        if (left[i] < min) left[i] = min;
      }
    };
    forward();
    for (let i = left.length - 1; i >= 0; i -= 1) {
      const max = Math.min(i < left.length - 1 ? left[i + 1] - gap - items[i].w : hi - items[i].w, capOf(items[i]) - items[i].w / 2);
      if (left[i] > max) left[i] = max;
    }
    forward();
    return left;
  }
  // Names written beside their part inside the figure, at a place of the
  // frame that the door never reaches: [x, y] of the start of the text and
  // [x, y] of the point on the part.
  const INSIDE = freeze({
    lip: { text: [0.5, 1.12], at: LIP_END },
    strike: { text: [0.42, 0.79], at: [G.strike.back - 0.02, 0.84] }
  });
  // The strike named on the frame above the strike box of a deadbolt, which
  // reaches higher than that of the latch bolt (ドアまわり6 and 座学02).
  const STRIKE_HIGH = freeze({ text: [0.42, 0.865], at: [G.strike.back - 0.02, 0.9] });
  // Where the names of a figure without the frame stand (the centers, as
  // shares of the width): the latch bolt left of the faceplate, the bevel
  // right of it, the guard pin under the door. A pulled-in latch bolt and
  // its bevel sit left of the faceplate's point, a thrown one right of it:
  // with the latch bolt named far to the left, its leader passes left of
  // the point of the faceplate either way, so the leaders never cross.
  const STILL = freeze({ latch: 0.3, faceplate: 0.6, bevel: 0.81, pin: 0.51 });
  // The shut door of 座学12 (stillCase): the leaders from the outside come
  // down through the door, left of the mouth of the gap. The faceplate is
  // named right over its point (a straight leader down), the latch bolt
  // left of it with SHUT_GAP units between the two names (a little more
  // than pack keeps, so that pack never moves the faceplate to the right);
  // the guard pin as in STILL, the strike right of the lip.
  const SHUT_GAP = 12;
  function shutWant(R, part, lang, size, want) {
    const face = R.X(G.face.x0 / 2);
    if (part === 'faceplate') return face;
    if (part === 'latch') return face - (D.measure(tr(lang, WORDS.faceplate), size) + D.measure(tr(lang, WORDS.latch), size)) / 2 - SHUT_GAP;
    if (part === 'pin') return R.w * STILL.pin;
    return want;
  }
  // The leader of a bevel by the gap ('gap', 'gap-latch'). The bevel starts
  // at the face of the faceplate, so in the gap between the door and the
  // strike the bolt is all dots, from its slope to its flat side. The
  // leader comes up that gap from the room and ends in those dots: at x
  // (between the edge of the door and the face of the strike), up from the
  // flat side, and at least `least` under the slope there. It leans by
  // slope (across per along), toward the door going down, so that it reads
  // as a leader between the two upright edges and still clears the corner
  // of the door where the gap opens out. With the bolt so far in that the
  // dots there are thinner than `low` over the flat side, there is no place
  // for the point (lost).
  const GATE = freeze({ x: 0.082, up: 0.11, least: 0.05, low: 0.035, slope: 0.09 });
  function gatePoint(r) {
    const start = latchShape(r).tip - M.bevel;
    const slope = G.bolt.y0 + (GATE.x - start) * M.latchThick / M.bevel;
    const y = Math.max(G.bolt.y1 - GATE.up, slope + GATE.least);
    return { at: [GATE.x, Math.min(y, G.bolt.y1 - GATE.low)], lost: y > G.bolt.y1 - GATE.low };
  }
  // A latch bolt named from the room by the gap ('gap'): how far back from
  // the tip its leader ends (in the gap when the bolt is out).
  const LATCH_GAP = 0.27;
  // The flat side of a latch bolt fitted backward: where its leader ends,
  // from the start of the flat side drawn (just inside the faceplate).
  const FLAT_AT = 0.06;
  // A latch bolt named under the door ('door'): where the name stands (in
  // units of the door: in the lock case view of one row and in the two
  // doors of the edge view), and how far in from the back of the bolt its
  // leader ends (in the middle of the faceplate when the bolt is out).
  const DOOR_SIDE = freeze({ case: -0.22, edge: -1.0, at: 0.095 });

  // The gap between the edge of a shut door and the strike, in the figure:
  // the column between them, from its outside end (up: the outside face of
  // the door, or the end of the strike, whichever is lower) to its room
  // end. A door open by more than NEARLY_SHUT (a quarter of its thickness)
  // has no such gap: there the column is the way the door opens.
  const NEARLY_SHUT = 0.25;
  function gapOf(R, o) {
    const r = R.r;
    if (!o.frame || r.gap > NEARLY_SHUT) return null;
    const out = r.swing === 'in' ? 0 : M.door, room = M.door - out;
    const bodies = [];
    if (r.cut === 'latch') bodies.push(poly(R, latchShape(r).outline, true));
    else { const B = deadShape(r); bodies.push(poly(R, [[B.back, G.bolt.y0], [B.tip, G.bolt.y0], [B.tip, G.bolt.y1], [B.back, G.bolt.y1]], true)); }
    if (r.cut === 'latch' && r.pin !== 'none') bodies.push(poly(R, [[G.pin.back, G.pin.y0], [pinTip(r), G.pin.y0], [pinTip(r), G.pin.y1], [G.pin.back, G.pin.y1]], true));
    return { x0: R.X(0), x1: R.X(G.strike.face), back: R.X(G.strike.box), top: Math.max(R.Yg(out), R.Y(out)), bottom: Math.max(R.Yg(room), R.Y(room)), bodies: bodies };
  }
  function inside(p, list) {
    let c = false;
    for (let i = 0, j = list.length - 1; i < list.length; j = i++) {
      const a = list[i], b = list[j];
      if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  }
  // Is p above (on the outside of) a bolt that crosses the column there?
  function overBolt(p, bodies) {
    return bodies.some(function (list) {
      for (let i = 0, j = list.length - 1; i < list.length; j = i++) {
        const a = list[i], b = list[j];
        if ((a[0] - p[0]) * (b[0] - p[0]) > 0 || a[0] === b[0]) continue;
        if (a[1] + (b[1] - a[1]) * (p[0] - a[0]) / (b[0] - a[0]) > p[1]) return true;
      }
      return false;
    });
  }
  // Would a leader from 'from' to 'to' come from the outside into the gap
  // of a (nearly) shut door? When it starts above the outside end of the
  // gap: if it passes that end between the door and the strike (with the
  // white edge of the line, MOUTH units on each side), if it ends below
  // that end between the edge of the door and the back of the strike box
  // (it has come down over the lip or the strike plate to a bolt in the
  // strike: a name kept from the start of a movement, nameAt, as the door
  // shuts), or if it has a point in the column outside the bolts. When it
  // starts on the room side: if it has a point in the column above a bolt
  // there.
  const MOUTH = 2.5;
  function intoGap(L, o, from, to) {
    return L.rows.some(function (R) {
      const g = gapOf(R, o);
      if (!g) return false;
      const outside = from[1] < g.top;
      if (outside && (to[1] - g.top) * (from[1] - g.top) < 0) {
        const x = from[0] + (to[0] - from[0]) * (g.top - from[1]) / (to[1] - from[1]);
        if (x > g.x0 - MOUTH && x < g.x1 + MOUTH) return true;
      }
      if (outside && to[1] > g.top + 0.8 && to[0] > g.x0 - MOUTH && to[0] < g.back) return true;
      for (let k = 0; k <= 64; k += 1) {
        const p = [from[0] + (to[0] - from[0]) * k / 64, from[1] + (to[1] - from[1]) * k / 64];
        if (p[0] <= g.x0 + 0.8 || p[0] >= g.x1 - 0.8 || p[1] <= g.top + 0.8 || p[1] >= g.bottom - 0.8) continue;
        if (g.bodies.some(b => inside(p, b))) continue;
        if (outside || overBolt(p, g.bodies)) return true;
      }
      return false;
    });
  }
  function drawNames(L, o, parent) {
    if (o.names === 'none') return;
    const lang = o.lang, size = L.size;
    // 'pin': only the guard pin is named (座学12 names the parts in the first
    // of its four figures and keeps only the guard pin, the theme, in the rest).
    const only = o.names === 'pin' ? 'pin' : null;
    const plan = namePlan(o).filter(p => p[0] < L.rows.length && (!only || p[1] === only));
    // Inside the lock case, left of the back end of the bolt (on the white
    // of the case), with a short level leader.
    plan.filter(p => p[2] === 'case').forEach(function (p) {
      const R = L.rows[p[0]], text = tr(lang, WORDS[p[1]]);
      if (o.names === 'picked' && o.pick !== p[1]) return;
      const shape = latchShape(R.r), back = R.X(shape.back), y = R.Yg(0.5);
      const end = back - 14, w = wordWidth(text, size);
      if (intoGap(L, o, [end + 3, y], [back + 4, y])) return;
      const g = nameTag(parent, { part: p[1], text: text, x: end - w / 2, y: y + size * 0.35, size: size, to: [back + 4, y], from: [end + 3, y], picked: o.pick === p[1] });
      g.setAttribute('data-place', 'case');
    });
    // Inside the strike box (the bevel in 座学14): the name stands at the
    // far end of the box, a little above the tip of the bevel, and its
    // leader goes down to the bevel, clear of the plate of the push.
    plan.filter(p => p[2] === 'box').forEach(function (p) {
      const R = L.rows[p[0]], text = tr(lang, WORDS[p[1]]);
      if (o.names === 'picked' && o.pick !== p[1]) return;
      const a = anchorOf(R, p[1], 'near');
      const to = [R.X(a.at[0]), R.Yg(a.at[1])];
      const w = D.measure(text, size), left = R.X(G.strike.box) - 4 - w;
      const y = to[1] - 6;
      if (intoGap(L, o, [left - 3, y - size * 0.35], to)) return;
      const g = nameTag(parent, { part: p[1], text: text, x: left + w / 2, y: y, size: size, to: to, from: [left - 3, y - size * 0.35], picked: o.pick === p[1] });
      g.setAttribute('data-place', 'box');
    });
    plan.filter(p => p[2] === 'in').forEach(function (p) {
      const R = L.rows[p[0]], place = p[4] || INSIDE[p[1]], text = tr(lang, WORDS[p[1]]);
      if (o.names === 'picked' && o.pick !== p[1]) return;
      const x = R.X(place.text[0]), y = R.Y(place.text[1]) + size * 0.35;
      const to = [R.X(place.at[0]), R.Y(place.at[1])];
      if (intoGap(L, o, [x - 3, R.Y(place.text[1])], to)) return;
      const g = nameTag(parent, { part: p[1], text: text, x: x + D.measure(text, size) / 2, y: y, size: size, to: to, from: [x - 3, R.Y(place.text[1])], picked: o.pick === p[1] });
      g.setAttribute('data-place', 'inside');
    });
    L.rows.forEach(function (R) {
      [['top', 0], ['top', 1], ['bottom', 0], ['bottom', 1]].forEach(function (slot) {
        const band = slot[0], line = slot[1];
        const mine = plan.filter(p => p[0] === R.index && p[2] !== 'in' && p[2] !== 'case' && p[2] !== 'box' && (p[2] === 'near' ? R.nearBand : R.farBand) === band && (p[3] || 0) === line);
        if (!mine.length) return;
        // A row with nameAt lays its names out for that pose (they stay put
        // while the door moves); the leaders end on the parts where they are now.
        const at = R.r.nameAt, still = at ? Object.assign({}, R, { r: Object.assign({}, R.r, { gap: at.gap, latch: at.latch }) }) : R;
        if (at) still.Yg = y => R.Y(y + at.gap);
        const step = (line ? LINE2 : 0) * (band === 'top' ? -1 : 1);
        const baseline = (band === 'top' ? R.bands.top[1] - 9 : R.bands.bottom[0] + size + 5) + step;
        // Where a leader starts: at the foot of a name above the row, at the
        // head of one below it.
        const fromY = band === 'top' ? baseline + 4 : baseline - size + 1;
        const items = mine.map(function (p) {
          const a = anchorOf(R, p[1], p[2], p[5]), place = at ? anchorOf(still, p[1], p[2], p[5]) : a;
          // A point that the open door carries out of the figure stays on its edge.
          const point = [R.X(a.at[0]), D.clamp((a.moving ? R.Yg : R.Y)(a.at[1]), R.box[0] + 4, R.box[1] - 4)];
          const text = tr(lang, WORDS[p[1]]);
          // The name of the bevel stands off to the right of the plate of a
          // push (so that its leader does not run along the plate), or of the
          // leader of a tag over a bolt standing open ('beside').
          const off = p[1] === 'bevel' ? (R.r.marks.force === 'side' ? 30 : p[5] === 'beside' ? 25 : 0) : 0;
          let want = !o.frame && STILL[p[1]] ? L.w * STILL[p[1]] : p[4] !== undefined ? R.X(p[4]) : R.X(place.at[0]) + off;
          if (R.still) want = shutWant(R, p[1], lang, size, want);
          if (place.rightOfLip) want = R.X(LIP_END[0]) + 40;
          // By the gap: where the line that leans down from the point
          // (GATE.slope) meets the line the leader starts from (the shut
          // door does not move).
          if (place.gate) want = R.X(place.at[0]) - place.gate.slope * Math.abs(fromY - R.Y(place.at[1]));
          // A name by the gap of the toilet door stands below the gap even
          // where the words of the side are near (they sit a line higher):
          // held back left of them, its leader would cut across the door.
          return { part: p[1], text: text, point: point, want: want, w: D.measure(text, size), free: p[5] === 'gap-latch' && o.travel > 0, lost: Boolean(a.lost) };
        });
        // The plate of a push in the still lock case with the door shut
        // (the first figure of 座学12) is named in this line too, last:
        // see plateAbove. The faceplate and the latch bolt move left to
        // make room for it (the three names by their widths as drawn, so
        // that the English names fit the line; the faceplate never moves
        // right of its point).
        const above = band === 'top' && line === 0 ? plateAbove(R, o) : null;
        if (above) {
          const wide = t => wordWidth(t, size);
          const w = wide(above.word), leftOf = above.from - Math.min(w / 2, PLATE_NAME.lean);
          const face = items.find(it => it.part === 'faceplate'), latch = items.find(it => it.part === 'latch');
          let next = leftOf;
          if (face) {
            face.w = wide(face.text);
            face.want = Math.min(R.X(G.face.x0 / 2), next - 10 - face.w / 2);
            next = face.want - face.w / 2;
          }
          if (latch) {
            latch.w = wide(latch.text);
            latch.want = next - SHUT_GAP - latch.w / 2;
          }
          items.push({ part: 'plate', text: above.word, point: above.to, want: leftOf + w / 2, w: w, free: false, lost: false, plate: above });
        }
        items.sort((a, b) => a.want - b.want);
        // Right of the title of the row (its width as drawn: Latin letters
        // are narrower than D.measure allows for).
        const lo = band === 'top' && line === 0 && R.title && R.titleY === null ? 6 + wordWidth(R.title, 16) + 12 : 6;
        const corner = L.w - 6 - D.measure(band === 'top' ? o.sideWords.outside : o.sideWords.room, size);
        const left = pack(items, lo, L.w - 6, 10, line === 0 ? corner - 8 : L.w);
        items.forEach(function (it, i) {
          const picked = o.pick === it.part;
          if (o.names === 'picked' && !picked) return;
          const cx = left[i] + it.w / 2;
          // The plate: placeForceWords draws it (over the leaders of the names).
          if (it.plate) {
            R.force.above = { left: left[i], w: it.w, baseline: baseline, from: [D.clamp(it.plate.from, left[i] + 4, left[i] + it.w - 4), fromY], to: it.point };
            return;
          }
          if (it.lost || intoGap(L, o, [cx, fromY], it.point)) return;
          nameTag(parent, { part: it.part, text: it.text, x: cx, y: baseline, size: size, to: it.point, from: [cx, fromY], picked: picked });
        });
      });
    });
  }
  // Where the leader of the strike comes up from under the frame (the
  // still figures round the latch bolt), it would cut through the lip: the
  // lip is drawn again over it, under the name of the lip, so that it reads
  // as one bent plate as in every other figure.
  function lipOver(svg, words, o) {
    if (o.pick || !words.querySelector('[data-part="strike-label"]')) return;
    svg.querySelectorAll('[data-part="lip"]').forEach(function (lip) {
      const copy = D.path(null, lip.getAttribute('d'), { fill: D.MATERIALS.plate.fill, stroke: D.INK, 'stroke-width': 1, 'stroke-linejoin': 'round', 'data-part': 'lip-over' });
      const name = words.querySelector('[data-part="lip-label"]');
      if (name) words.insertBefore(copy, name); else words.appendChild(copy);
    });
  }
  // A name: a leader (white edging under a dark line, a dot on the part)
  // and the text with a white halo on a white card (no outline: over the
  // hatching of the frame or the grain of the door, their lines stop clear
  // of the letters); a chosen name is white on black.
  function nameTag(parent, o) {
    const group = D.g(parent, { 'data-part': o.part + '-label', 'data-name': o.part, class: o.picked ? 'is-picked' : undefined });
    D.line(group, o.from[0], o.from[1], o.to[0], o.to[1], { stroke: D.PAPER, 'stroke-width': 4, 'stroke-linecap': 'round' });
    D.line(group, o.from[0], o.from[1], o.to[0], o.to[1], { stroke: D.INK, 'stroke-width': 1.6, 'stroke-linecap': 'round' });
    D.circle(group, o.to[0], o.to[1], 3, { fill: D.INK, stroke: D.PAPER, 'stroke-width': 1.2 });
    if (o.picked) {
      const w = D.measure(o.text, o.size) + 10;
      D.rect(group, o.x - w / 2, o.y - o.size * 0.92 - 3, w, o.size + 7, { rx: 4, fill: D.INK, stroke: D.INK, 'stroke-width': 1.5 });
      D.text(group, o.x, o.y, o.text, { 'font-size': o.size, 'text-anchor': 'middle', fill: D.PAPER });
    } else {
      const w = D.measure(o.text, o.size) + 6;
      D.rect(group, o.x - w / 2, o.y - o.size * 0.92 - 1, w, o.size + 4, { fill: D.PAPER, stroke: 'none', 'data-part': 'name-card' });
      D.haloText(group, o.x, o.y, o.text, { 'font-size': o.size, 'text-anchor': 'middle' });
    }
    return group;
  }

  // The thick outline of the chosen part (M6): white edging under a dark line.
  function outline(parent, d) {
    D.path(parent, d, { stroke: D.PAPER, 'stroke-width': 6.5, fill: 'none', 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
    D.path(parent, d, { stroke: D.INK, 'stroke-width': 3, fill: 'none', 'stroke-linejoin': 'round', 'stroke-linecap': 'round', 'data-part': 'pick-line' });
  }
  function pickPaths(R, part) {
    const r = R.r, open = opening(r);
    switch (part) {
      case 'edge': return ['M ' + n(R.X(0)) + ' ' + n(R.Yg(0)) + ' V ' + n(R.Yg(G.face.y0)), 'M ' + n(R.X(0)) + ' ' + n(R.Yg(G.face.y1)) + ' V ' + n(R.Yg(M.door))];
      case 'faceplate': return [rectD(R, G.face.x0, G.face.y0, 0, G.face.y1, true)];
      case 'case': return [rectD(R, G.lock.x0, G.lock.y0, G.lock.x1, G.lock.y1, true)];
      case 'latch': return r.cut === 'latch' ? [polyD(poly(R, latchShape(r).outline, true))] : [];
      case 'deadbolt': {
        if (r.cut !== 'deadbolt') return [];
        const B = deadShape(r);
        return [rectD(R, B.back, G.bolt.y0, B.tip, G.bolt.y1, true)];
      }
      case 'strike': return [rectD(R, G.strike.face, G.stop.y1, G.strike.back, open[0], false), rectD(R, G.strike.face, open[1], G.strike.back, M.door, false)];
      case 'lip': return r.cut === 'latch' ? [polyD(poly(R, lipPoints(), false))] : [];
      case 'strike-box': {
        const y0 = open[0] - G.strike.wall, y1 = open[1] + G.strike.wall;
        return ['M ' + n(R.X(G.strike.back)) + ' ' + n(R.Y(y0)) + ' H ' + n(R.X(G.strike.box)) + ' V ' + n(R.Y(y1)) + ' H ' + n(R.X(G.strike.back))];
      }
      case 'door-stop': return [rectD(R, G.stop.x0, G.stop.y0, G.stop.x1, G.stop.y1, false)];
      default: return [];
    }
  }

  // ---- Tags (札) in a figure, broken into two lines when too long.

  // widthOf: how a line is measured (D.measure by default, which keeps room
  // for the widest letters; the strip uses the closer wordWidth).
  function tagLines(text, size, room, widthOf) {
    const width = widthOf || D.measure;
    if (width(text, size) <= room) return [text];
    for (const mark of ['（', '、', ' (', ', ']) {
      const i = text.indexOf(mark);
      if (i > 0) {
        const cut = mark === '、' || mark === ', ' ? i + mark.length : i;
        const a = text.slice(0, cut).trim(), b = text.slice(cut).trim();
        if (width(a, size) <= room && width(b, size) <= room) return [a, b];
      }
    }
    return splitWords(text);
  }
  // The width of a tag as drawTag draws it.
  function tagWidth(text, size, room, widthOf) {
    const width = widthOf || D.measure;
    return Math.max.apply(null, tagLines(text, size, room, width).map(l => width(l, size))) + 14;
  }
  // tone 'safe': the words in the blue of D.SAFE (a result that says the
  // part holds), and data-tone="safe" on the tag. The box of the tag (white,
  // a dark line) and the weight and the size of the words stay the same.
  // Without a tone the tag is drawn as ever.
  const TONES = ['safe'];
  function toneOf(spec) {
    const tone = spec && typeof spec === 'object' ? spec.tone : null;
    return tone === undefined || tone === null || tone === false || tone === '' ? null : check(tone, TONES, 'tone');
  }
  function drawTag(parent, x, y, text, size, room, anchor, widthOf, tone) {
    const width = widthOf || D.measure;
    const lines = tagLines(text, size, room, width), pad = 7, step = size * 1.3;
    const w = Math.max.apply(null, lines.map(l => width(l, size))) + pad * 2, h = step * lines.length + pad;
    const left = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
    const group = D.g(parent, { 'data-part': 'tag', 'data-tag': 'true', 'data-tone': tone === 'safe' ? 'safe' : undefined });
    D.rect(group, left, y - h / 2, w, h, { rx: 5, fill: D.PAPER, stroke: D.INK, 'stroke-width': 1.6 });
    lines.forEach(function (line, i) {
      D.text(group, left + w / 2, y - h / 2 + pad / 2 + step * i + size * 1.02, line,
        Object.assign({ 'font-size': size, 'text-anchor': 'middle' }, tone === 'safe' ? { fill: D.SAFE } : null));
    });
    return { group: group, left: left, w: w, h: h, top: y - h / 2, bottom: y + h / 2 };
  }
  // The leftmost point, right of x0, where a leader of a name passes
  // between the heights y0 and y1 (Infinity if none does).
  function leaderLeft(parent, y0, y1, x0) {
    let most = Infinity;
    parent.querySelectorAll('[data-part$="-label"]').forEach(function (g) {
      const l = g.querySelectorAll('line')[1];
      if (!l) return;
      const a = [Number(l.getAttribute('x1')), Number(l.getAttribute('y1'))], b = [Number(l.getAttribute('x2')), Number(l.getAttribute('y2'))];
      const lo = Math.max(Math.min(a[1], b[1]), y0), hi = Math.min(Math.max(a[1], b[1]), y1);
      if (lo > hi) return;
      const at = function (y) { return a[1] === b[1] ? Math.min(a[0], b[0]) : a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); };
      const x = Math.min(at(lo), at(hi));
      if (x > x0 && x < most) most = x;
    });
    return most;
  }
  function leader(group, from, to) {
    const lead = D.g(null, { 'data-part': 'tag-leader' });
    group.insertBefore(lead, group.firstChild);
    D.line(lead, from[0], from[1], to[0], to[1], { stroke: D.PAPER, 'stroke-width': 4 });
    D.line(lead, from[0], from[1], to[0], to[1], { stroke: D.INK, 'stroke-width': 1.4 });
    D.circle(lead, to[0], to[1], 3, { fill: D.INK, stroke: D.PAPER, 'stroke-width': 1.2 });
  }
  // Where the leader of a tag over a latch bolt that is out ends: this far
  // from the edge of the door.
  const TAG_ROOT = 0.055;
  function drawTags(L, o, parent) {
    L.rows.forEach(function (R) {
      // A door that has opened (marks.openedTag: the words, given as they
      // are): a tag in the free room the door opened into, at the left,
      // under the door and clear of the words of the side in the corner.
      const said = R.r.marks.openedTag;
      if (said && R.r.gap > 0.02) {
        const edge = R.dir > 0 ? R.Yg(M.door) : R.Yg(0), end = R.dir > 0 ? R.box[1] : R.box[0];
        const cx = R.X(-0.8), cy = (edge + end) / 2, text = String(said);
        // Clear of the leaders that come down past it (the name of the bevel
        // below the row, in English): where the tag would reach the nearest
        // one, it moves to the left edge of the figure and ends 6 units short
        // of the leader.
        const limit = leaderLeft(parent, cy - L.size, cy + L.size, cx) - 6, w = wordWidth(text, L.size) + 14;
        const left = cx + w / 2 > limit;
        const t = drawTag(parent, left ? 6 : cx, cy, text, L.size, left ? Math.min(R.X(0) - 12, limit - 20) : R.X(0) - 12, left ? 'start' : 'middle', wordWidth);
        t.group.setAttribute('data-part', 'opened-tag');
      }
      const tags = R.r.marks.tags || [];
      const bolt = R.r.cut === 'latch' ? latchShape(R.r) : deadShape(R.r);
      tags.forEach(function (spec, i) {
        const text = String(spec && typeof spec === 'object' ? spec.text : spec);
        const size = L.size, tone = toneOf(spec);
        if (!text) return;
        // The point on the bolt the tag belongs to.
        const to = [R.X(bolt.tip - 0.12), R.Yg(0.5)];
        const cause = i === 0 && R.r.marks.cause ? String(R.r.marks.cause) : '';
        if (R.tagY !== null && cause) {
          // A still figure with a cause (座学14: what is wrong with the strike
          // opening): the cause at the left of the result, the two together
          // in the middle of the line (穴が広い, 引き込まれる). No leader: the
          // opening is closed in by names and their leaders.
          const room = L.w - 24, gap = 16, wc = tagWidth(cause, size, room, wordWidth), wt = tagWidth(text, size, room, wordWidth);
          const x = (L.w - wc - gap - wt) / 2;
          const c = drawTag(parent, x, R.tagY, cause, size, room, 'start', wordWidth);
          c.group.setAttribute('data-part', 'cause-tag');
          c.group.setAttribute('data-strike', R.r.strike);
          drawTag(parent, x + wc + gap, R.tagY, text, size, room, 'start', wordWidth, tone);
        } else if (R.tagY !== null) {
          // Still figures: a line of its own under the row (the result of
          // the whole figure, so without a leader).
          drawTag(parent, L.w / 2, R.tagY + i * 40, text, size, L.w - 24, 'middle', null, tone);
        } else if (R.spare >= TAG) {
          // A row with room to spare: over the names on the far side. Its
          // leader comes down to the bolt where it leaves the door, so that
          // the name of the bevel, right of it, keeps its leader clear.
          const y = R.dir < 0 ? R.top + R.spare / 2 : R.bottom - R.spare / 2;
          const t = drawTag(parent, L.w / 2, y + i * 40, text, size, L.w - 24, 'middle', null, tone);
          // (A latch bolt past the faceplate is all bevel: the leader ends
          // nearer the door there, clear of the point of that name.)
          const root = R.X(Math.min(bolt.tip - 0.12, R.r.cut === 'latch' ? TAG_ROOT : G.strike.face - 0.02));
          leader(t.group, [D.clamp(root, t.left + 14, t.left + t.w - 14), R.dir < 0 ? t.bottom : t.top], [root, R.Yg(R.dir < 0 ? G.bolt.y1 : G.bolt.y0)]);
        } else {
          // Otherwise in the free room beyond the frame on the far side, under
          // the words of the side in the corner.
          const x = R.X(0.5), y = R.dir < 0 ? R.box[0] + 50 + i * 40 : R.box[1] - 50 - i * 40;
          drawTag(parent, x, y, text, size, L.w - x - 8, 'start', null, tone);
        }
      });
    });
  }

  // ---- Where the door was before it opened (marks.beforeTag, the words
  // given as they are: the end of cards 5 and 6 of 「トイレのドア」). The
  // fine dots of the shut door (marks.opened) are named like a part: the
  // words stand in the band on the side the door closes toward (the door
  // has moved away from that side), right of the names there, and a short
  // leader goes straight to the dotted face of the shut door, BEFORE_IN in
  // from its corner by the edge of the door. There it passes clear of the
  // name of the door (far to the left), of the word of a push (left of
  // the plate) and of the dotted plate (right of the edge), and it never
  // comes near the strike. Not drawn while the door moves (the words are
  // given at the end only), nor for a door that has not moved.
  const BEFORE_IN = 6;
  function drawBefore(L, o, parent) {
    if (!o.frame || o.names === 'none' || o.names === 'pin') return;
    L.rows.forEach(function (R) {
      const mk = R.r.marks, said = mk.beforeTag;
      if (!said || !mk.opened || !(R.r.gap > 0.02)) return;
      const size = L.size, text = String(said), top = R.nearBand === 'top';
      const baseline = top ? R.bands.top[1] - 9 : R.bands.bottom[0] + size + 5;
      const fromY = top ? baseline + 4 : baseline - size + 1;
      const to = [R.X(0) - BEFORE_IN, R.Y(0)];
      // Right of the names on that line (their white cards are 3 units
      // wider than the words on each side; 10 units between words, as in pack).
      let lo = 6;
      parent.querySelectorAll('[data-part="name-card"]').forEach(function (card) {
        const y = Number(card.getAttribute('y')) + size * 0.92 + 1;
        if (Math.abs(y - baseline) < 1) lo = Math.max(lo, Number(card.getAttribute('x')) + Number(card.getAttribute('width')) - 3 + 10);
      });
      const w = D.measure(text, size);
      const cx = D.clamp(to[0], lo + w / 2, L.w - 6 - w / 2);
      if (Math.abs(cx - to[0]) > w / 2 - 4) return;
      if (intoGap(L, o, [to[0], fromY], to)) return;
      const g = nameTag(parent, { part: 'door-before', text: text, x: cx, y: baseline, size: size, to: to, from: [to[0], fromY], picked: false });
      g.setAttribute('data-place', 'before');
    });
  }

  // ---- The name of the plate of a push (板), drawn once the names are
  // drawn so that no leader of a name crosses it. Like every other name
  // it has a leader and a dot on its part, and it stands on the side of
  // the door, up and left of the plate, in every figure:
  //   - around the latch bolt (the 'latch' view) on the door, just inside
  //     the face the plate comes in past, with a short level leader to the
  //     plate (the latch bolt is named inside the lock case there, so no
  //     leader comes down), clear of the name of the dotted door
  //     (drawBefore: its leader ends BEFORE_IN left of the edge of the door);
  //   - in the still lock case with the door shut (the first figure of
  //     座学12) in the line of names over the door, right of the faceplate
  //     (whose leader comes down the door just left of the plate, so that a
  //     level leader from the door would cross it): its leader leans down
  //     from over the door to the part of the plate that stands out above
  //     the door (plateAbove; drawNames makes room for it). Never inside
  //     the opening of the strike, where the word would read as its name;
  //   - with the door open (no frame) beside the end of the plate, under
  //     the leader of the bevel.
  // The group keeps data-part "force-text-card" (the leader "force-lead",
  // the dot "force-dot", the word "force-text").
  const FORCE_OFF = 12;
  // lean: how far left of the plate the leader of the name over the door
  // starts; least: the least room over the door for the dot.
  const PLATE_NAME = freeze({ lean: 8, least: 9 });
  function plateAbove(R, o) {
    const F = R.force;
    if (!F || !R.still || !o.frame) return null;
    const room = Math.abs(F.face - R.box[0]);
    if (room < PLATE_NAME.least) return null;
    return { word: F.word, from: F.x - PLATE_NAME.lean, to: [F.x, (F.face + R.box[0]) / 2] };
  }
  function plateName(parent, R, p) {
    const g = D.g(parent, { 'data-part': 'force-text-card', 'data-name': 'plate', 'data-row': R.index });
    D.line(g, p.from[0], p.from[1], p.to[0], p.to[1], { stroke: D.PAPER, 'stroke-width': 4, 'stroke-linecap': 'round' });
    D.line(g, p.from[0], p.from[1], p.to[0], p.to[1], { stroke: D.INK, 'stroke-width': 1.6, 'stroke-linecap': 'round', 'data-part': 'force-lead' });
    D.circle(g, p.to[0], p.to[1], 3, { fill: D.INK, stroke: D.PAPER, 'stroke-width': 1.2, 'data-part': 'force-dot' });
    D.rect(g, p.card[0], p.card[1], p.card[2], p.card[3], { rx: 3, fill: D.PAPER, stroke: 'none' });
    D.text(g, p.text[0], p.text[1], p.word, { 'font-size': p.size, 'text-anchor': p.anchor || 'start', 'data-part': 'force-text' });
    return g;
  }
  function placeForceWords(L, o, words) {
    L.rows.forEach(function (R) {
      const F = R.force;
      if (!F) return;
      // A little room round the words, so that the cut lines of the door
      // under the card stop clear of the letters.
      const size = L.size, w = F.w + 10, h = size * 1.44;
      if (F.above) {
        // In the line of names over the door, as the names there are.
        const A = F.above;
        plateName(words, R, { word: F.word, size: size, from: A.from, to: A.to, anchor: 'middle',
          card: [A.left - 3, A.baseline - size * 0.92 - 1, A.w + 6, size + 4], text: [A.left + A.w / 2, A.baseline] });
        return;
      }
      let left, top, from;
      if (o.view === 'latch' && o.frame) {
        // On the wood of the door, just inside the face the plate comes in
        // past (between that face and the lock case), FORCE_OFF left of the
        // edge of the door: the plate lies right of that edge.
        left = R.X(0) - FORCE_OFF - w;
        top = F.inward > 0 ? F.face + 3 : F.face - 3 - h;
        from = left + w;
      } else if (!o.frame && F.x + 12 + F.w <= L.w - 4) {
        left = F.x + 9;
        top = F.tip - h * 0.75;
        // Right of the leader of the bevel where it passes the words.
        const lead = words.querySelectorAll('[data-part="bevel-label"] line')[1];
        if (lead) {
          const a = [Number(lead.getAttribute('x1')), Number(lead.getAttribute('y1'))], b = [Number(lead.getAttribute('x2')), Number(lead.getAttribute('y2'))];
          const at = y => a[1] === b[1] ? Math.max(a[0], b[0]) : a[0] + (b[0] - a[0]) * D.clamp((y - a[1]) / (b[1] - a[1]), 0, 1);
          const most = Math.max(at(top), at(top + h));
          if (most + 4 > left && most + 4 + w <= L.w - 2) left = most + 4;
        }
        from = left;
      } else return;
      // A level leader from the card to the middle of the plate.
      const y = top + h / 2;
      plateName(words, R, { word: F.word, size: size, from: [from, y], to: [F.x, y],
        card: [left, top, w, h], text: [left + 5, top + size * 1.02] });
    });
  }

  // ---- The figure.

  function draw(svg, opts) {
    const o = optionsOf(opts);
    const L = layout(o);
    D.reset(svg, { w: L.w, h: L.h, title: o.title || (o.lang === 'en' ? 'Section of the door edge' : '扉の端の断面'), desc: o.desc });
    svg.setAttribute('data-view', o.view);
    const P = { wood: D.pattern(svg, 'wood'), hatch: D.pattern(svg, 'hatch'), stop: D.pattern(svg, 'stop'), dots: D.pattern(svg, 'dots'), mesh: D.pattern(svg, 'mesh') };
    const parts = D.g(svg, { 'data-part': 'section' });
    L.rows.forEach(function (R) { drawRow(svg, R, o, P, parts); });
    // Two rows are two figures (two doors, or two heights of one door): a
    // thin line across the figure keeps their names apart.
    if (L.rows.length === 2) D.line(svg, 0, L.rows[1].top, L.w, L.rows[1].top, { stroke: '#7d8a91', 'stroke-width': 1.2, 'data-part': 'row-divider' });
    // The chosen part, outlined over the drawing.
    if (o.pick) {
      const picked = D.g(svg, { 'data-part': 'picked', 'data-name': o.pick });
      L.rows.forEach(function (R) { pickPaths(R, o.pick).forEach(d => outline(picked, d)); });
    }
    const words = D.g(svg, { 'data-part': 'words' });
    L.rows.forEach(function (R) {
      if (!R.title) return;
      const y = R.titleY !== null ? R.titleY : R.bands.top[1] - 9;
      if (R.titleY === null || R.titleLines.length < 2) {
        D.text(words, TITLE_LEFT, y, R.title, { 'font-size': TITLE_SIZE, 'data-part': 'row-title' });
        return;
      }
      // Two lines (layout): one text, each line a tspan, so that the text
      // of the element stays the title as given.
      const title = D.text(words, TITLE_LEFT, y, null, { 'font-size': TITLE_SIZE, 'data-part': 'row-title', 'data-lines': R.titleLines.length });
      R.titleLines.forEach(function (part, i) { D.el(title, 'tspan', { x: TITLE_LEFT, y: n(y + i * TITLE_STEP) }, part); });
    });
    drawNames(L, o, words);
    lipOver(svg, words, o);
    drawTags(L, o, words);
    drawBefore(L, o, words);
    // The indicator of a privacy lock (it is on the outside face of the
    // door): a line of its own under the row, not a part in the section.
    L.rows.forEach(function (R) {
      if (!R.r.marks.privacy || R.tagY === null) return;
      const size = L.size, head = tr(o.lang, WORDS.privacy), word = tr(o.lang, R.r.marks.privacy);
      const pad = 10, w = wordWidth(head + word, size) + pad * 2, h = size * 1.3 + 8;
      const left = L.w / 2 - w / 2;
      const ind = D.g(words, { 'data-part': 'privacy' });
      D.rect(ind, left, R.tagY - h / 2, w, h, { rx: 5, fill: D.PAPER, stroke: D.INK, 'stroke-width': 1.6 });
      // One line of text, laid out by the browser: the word follows the
      // head with no gap, whatever the font.
      const line = D.text(ind, L.w / 2, R.tagY + size * 0.36, null, { 'font-size': size, 'text-anchor': 'middle', 'data-part': 'privacy-text' });
      D.el(line, 'tspan', { 'data-part': 'privacy-head' }, head);
      D.el(line, 'tspan', { 'data-part': 'privacy-word' }, word);
    });
    // The name of the plate of a push stays on top of the leaders of the names.
    placeForceWords(L, o, words);
    // Which side is which: the outside up, the room down, at the right of
    // each row on white (the names keep their leaders clear of these words).
    // The white runs on to the right edge of the figure, so that no end of
    // the hatching of the frame shows after the words.
    L.rows.forEach(function (R) {
      const x = L.w - 6, size = L.size;
      [['outside', R.box[0] + size + 3], ['room', R.box[1] - 6]].forEach(function (place) {
        const word = o.sideWords[place[0]], w = wordWidth(word, size);
        const g = D.g(words, { 'data-part': 'side-text', 'data-side': place[0] });
        D.rect(g, x - w - 4, place[1] - size - 1, L.w + 2 - (x - w - 4), size + 6, { fill: D.PAPER, stroke: 'none' });
        D.text(g, x, place[1], word, { 'font-size': size, 'text-anchor': 'end' });
      });
    });
    return svg;
  }

  // ---- F8: the controls seen from the front, laid out as on the door
  // (E1): from the outside (the left half), the lever handle with the
  // cylinder right under its rose; from the room side (the right half), the
  // mirror image, with the thumbturn under the rose. Each lever handle
  // points toward the hinge side (right outside, left on the room side).
  // The parts the card does not move are drawn pale (the lever handle on
  // the outside always: the cards operate the one on the room side, and
  // the one outside pulls the latch bolt in the same way). One spindle runs
  // through the hub to both lever handles (as in the 3D view and the
  // sections), so the pale one outside turns as far as the one operated:
  // seen from each side, the free end of each lever goes down. (The
  // privacy lock of 「トイレのドア」 is the other way: it stops the handle
  // outside alone.)
  //
  // The key is the only part not drawn straight from the front. It goes
  // into the door along its own axis, at right angles to the face of the
  // door, and turns about that axis, so it is drawn as seen a little from
  // the upper left: one unit toward the viewer is drawn as KEY.view, down
  // and to the right, while the face of the door keeps its shapes. Seen
  // so, its head never shows edge on while it turns a quarter turn
  // clockwise. The nearer a part of the key is, the larger it is drawn
  // (KEY.near), so that the key gets a little smaller as it goes in. Only
  // the outline of the head and of the blade is drawn (no cuts), and
  // nothing of the key behind the face of the plug.

  // As on the front of the door (E1), the rose of each lever handle is as
  // large as the rose of the cylinder (and larger than the thumbturn's),
  // between the words over the half and the cylinder or thumbturn.
  const STRIP = freeze({ w: 360, h: 130, split: 180, labelY: 15,
    outLever: { x: 36, y: 36.5, r: 17, len: 60, half: 5 }, cyl: { x: 36, y: 79, r: 17 },
    lever: { x: 324, y: 36.5, r: 17, len: 60, half: 5 }, turn: { x: 324, y: 79, r: 15 } });
  // The key, in units of the strip. blade: how far the blade goes into the
  // plug; half: half its width (the keyway is longer, so that its ends show
  // beside the blade); thick: its thickness; neck: the part of the blade
  // left out of the plug when the key is all the way in; head: the radius
  // of the head; hole: the radius of the hole in the head, holeAt from its
  // middle, away from the door; gap: how far in front of the face of the
  // plug the tip is before the key goes in; view: one unit toward the
  // viewer, as drawn; near: how much larger the head is drawn before the
  // key goes in than all the way in; tryMax: how far (degrees) a wrong key
  // gives at most, twice, before it comes back (enough to be seen on a
  // phone; the end of its blade stays on the keyway). push: the straight
  // arrow while the key goes in, beside the blade on its lower left (aside
  // from the axis), from the depth from to the depth to, its tip just off
  // the cylinder; it fades from keyIn fade and is gone at until, before the
  // head comes over it. arc: the curved arrow round the head while the key
  // turns (gap outside the head; from and to in degrees, clockwise); it
  // grows dark over the first part (fade) of the turn.
  const KEY = freeze({ blade: 16, half: 5, thick: 2.8, neck: 13, head: 14, hole: 3.6, holeAt: 5.8, gap: 24,
    view: [0.88, 0.45], near: 0.06, tryMax: 9,
    push: { from: 36, to: 13, aside: 16.5, fade: 0.55, until: 0.72 }, arc: { gap: 9, from: -95, to: -5, fade: 0.1 } });
  // The words over each half: from which side the door is seen (the
  // sections have the outside up and the room side down).
  const STRIP_WORDS = freeze({
    outside: ['室外側から見た扉', 'From outside'],
    room: ['室内側から見た扉', 'From the room side']
  });
  function pale(on, attrs) { return on ? attrs : Object.assign({}, attrs, { 'fill-opacity': D.LINE.faded.fillOpacity, stroke: D.LINE.faded.stroke }); }
  // A lever handle seen from the front: the rose, and the lever pointing
  // along dir (1 right, -1 left), turned by deg (degrees) about the rose.
  function stripLever(parent, L, dir, deg, on, attrs) {
    const group = D.g(parent, attrs);
    D.circle(group, L.x, L.y, L.r, pale(on, { fill: D.MATERIALS.faceplate.fill, stroke: D.INK, 'stroke-width': 1.4 }));
    const arm = D.g(group, { transform: 'rotate(' + n(deg) + ' ' + L.x + ' ' + L.y + ')' });
    const h = L.half, end = L.x + dir * L.len;
    D.path(arm, 'M ' + L.x + ' ' + (L.y - h) + ' H ' + (end - dir * h) + ' Q ' + end + ' ' + (L.y - h) + ' ' + end + ' ' + L.y +
      ' Q ' + end + ' ' + (L.y + h) + ' ' + (end - dir * h) + ' ' + (L.y + h) + ' H ' + L.x + ' Z',
    pale(on, { fill: D.MATERIALS.hub.fill, stroke: D.INK, 'stroke-width': 1.4 }));
    D.circle(arm, L.x, L.y, h + 0.5, pale(on, { fill: D.MATERIALS.hub.fill, stroke: D.INK, 'stroke-width': 1.2 }));
    return group;
  }
  // The ellipse a circle of the key becomes in the slanted view: p and q
  // are the drawn halves of two of its diameters at right angles.
  function ellipseOf(parent, x, y, p, q, attrs) {
    const a = p[0] * p[0] + q[0] * q[0], b = p[0] * p[1] + q[0] * q[1], d = p[1] * p[1] + q[1] * q[1];
    const mid = (a + d) / 2, spread = Math.hypot((a - d) / 2, b);
    const angle = Math.atan2(2 * b, a - d) / 2 * 180 / Math.PI;
    return D.el(parent, 'ellipse', Object.assign({ cx: n(x), cy: n(y), rx: n(Math.sqrt(mid + spread)), ry: n(Math.sqrt(Math.max(0, mid - spread))),
      transform: 'rotate(' + n(angle) + ' ' + n(x) + ' ' + n(y) + ')' }, attrs));
  }
  // Where the key is: keyIn (0 in front of the keyhole, 1 all the way in)
  // and turn (degrees, clockwise as seen from the outside; 0 = upright, in
  // line with the keyway). at(z, s, t) is the drawn point of the key at the
  // depth z (toward the viewer from the face of the plug), s across the
  // blade and t through it.
  function keyPose(c, keyIn, turn) {
    const K = KEY, V = K.view, a = turn * Math.PI / 180;
    const u = [Math.sin(a), -Math.cos(a)], v = [Math.cos(a), Math.sin(a)];
    const tip = K.gap - (K.gap + K.blade) * keyIn;
    // Drawn at its size where the head is once the key is all the way in.
    const rest = K.neck + K.head, travel = K.gap + K.blade;
    const scale = function (z) { return 1 + K.near * (z - rest) / travel; };
    const at = function (z, s, t) {
      const m = scale(z);
      return [c.x + V[0] * z + m * (u[0] * s + v[0] * t), c.y + V[1] * z + m * (u[1] * s + v[1] * t)];
    };
    return { u: u, v: v, tip: tip, headZ: tip + K.blade + K.neck + K.head, scale: scale, at: at };
  }
  // The key: the blade from its tip (or from the face of the plug, once the
  // tip is in) a little into the head, and the head, a round plate with a
  // hole. White with dark lines; the far face first, then the near face
  // (the viewer is at the upper left), so that the edge of the far face
  // shows the thickness. Returns the middle of the head, its radius and
  // its rightmost point as drawn.
  function drawKey(parent, c, kind, keyIn, turn) {
    const K = KEY, V = K.view, P = keyPose(c, keyIn, turn);
    const key = D.g(parent, { 'data-part': 'key', 'data-key': kind, 'data-key-in': n(keyIn), 'data-turn': n(turn) });
    const z0 = Math.max(P.tip, 0), z1 = P.tip + K.blade + K.neck + 2;
    const r = K.head * P.scale(P.headZ);
    const head = function (t, attrs) {
      const h = P.at(P.headZ, 0, t);
      return ellipseOf(key, h[0], h[1], [V[0] * r, V[1] * r], [P.u[0] * r, P.u[1] * r], attrs);
    };
    [[K.thick / 2, 'key-blade-back', 'key-head-back'], [-K.thick / 2, 'key-blade', 'key-head']].forEach(function (face) {
      const t = face[0], corners = [P.at(z0, K.half, t), P.at(z1, K.half, t), P.at(z1, -K.half, t), P.at(z0, -K.half, t)];
      D.path(key, 'M ' + corners.map(q => n(q[0]) + ' ' + n(q[1])).join(' L ') + ' Z', { fill: D.PAPER, stroke: D.INK, 'stroke-width': 1.5, 'data-part': face[1] });
      head(t, { fill: D.PAPER, stroke: D.INK, 'stroke-width': 1.6, 'data-part': face[2] });
    });
    const h = P.at(P.headZ, 0, -K.thick / 2), hr = K.hole * r / K.head, off = K.holeAt * r / K.head;
    ellipseOf(key, h[0] + V[0] * off, h[1] + V[1] * off, [V[0] * hr, V[1] * hr], [P.u[0] * hr, P.u[1] * hr],
      { fill: D.PAPER, stroke: D.INK, 'stroke-width': 1.2, 'data-part': 'key-hole' });
    // The rightmost point of the head as drawn (with its far face and the line).
    const reach = Math.hypot(V[0] * r, P.u[0] * r) + Math.abs(P.v[0]) * K.thick / 2 * r / K.head + 0.8;
    return { head: P.at(P.headZ, 0, 0), r: r, right: P.at(P.headZ, 0, 0)[0] + reach };
  }
  // The arrows while the key moves: a straight one beside the blade toward
  // the keyhole as the key goes in (it fades out before the head comes over
  // it), and a curved one round its head, clockwise, as it turns: turning
  // is how far the turn has gone (0 = not turning), and the arrow grows
  // dark over its first part (it stays once a key that fits has turned).
  // Fading is the opacity attribute of the arrow (no style).
  function drawKeyArrows(parent, c, drawn, keyIn, turning, dir, out) {
    const K = KEY, V = K.view, A = K.push;
    if (keyIn < 1) {
      if (out || keyIn >= A.until) return;
      const len = Math.hypot(V[0], V[1]), side = [-V[1] / len * A.aside, V[0] / len * A.aside];
      const arrow = haloArrow(parent, c.x + V[0] * A.from + side[0], c.y + V[1] * A.from + side[1], c.x + V[0] * A.to + side[0], c.y + V[1] * A.to + side[1],
        { width: 3.6, head: 10, headWidth: 12, fill: D.INK, edge: 2.5, part: 'key-in-arrow' });
      if (keyIn > A.fade) arrow.setAttribute('opacity', n((A.until - keyIn) / (A.until - A.fade)));
    } else if (turning > 0) {
      // The other way round (dir -1): the same arc turned over the line
      // through the middle of the head, right of the head as the clockwise
      // one is (clear of the cylinder at its upper left).
      const s = dir < 0 ? -1 : 1;
      const arc = D.arcArrow(parent, drawn.head[0], drawn.head[1], drawn.r + K.arc.gap, s * K.arc.from, s * K.arc.to, { part: 'key-turn-arrow', width: 2.6, headLength: 10, headWidth: 11 });
      if (turning < K.arc.fade) arc.setAttribute('opacity', n(turning / K.arc.fade));
    }
  }
  // Once a key that fits has turned, the outline of its head as it was
  // before the turn (upright), in fine dots like every place a part was
  // before it moved: the still figure then reads as a key that went in
  // upright and was turned. Drawn before the key, which covers it.
  function drawHeadBefore(parent, c) {
    const K = KEY, V = K.view, P = keyPose(c, 1, 0), r = K.head * P.scale(P.headZ), h = P.at(P.headZ, 0, -K.thick / 2);
    return ellipseOf(parent, h[0], h[1], [V[0] * r, V[1] * r], [P.u[0] * r, P.u[1] * r],
      { fill: 'none', stroke: D.INK, 'stroke-width': D.LINE.before.width, 'stroke-dasharray': D.LINE.before.dash, 'data-part': 'key-before' });
  }
  function drawStrip(svg, opts) {
    const o = Object.assign({ lang: 'ja', active: [], lever: 0, thumbturn: 0, key: 'none', keyIn: 1, keyTurn: 0, keyTry: 0, tag: null }, opts || {});
    const lang = o.lang === 'en' ? 'en' : 'ja', S = STRIP, act = new Set(o.active || []), size = 15;
    check(o.key, ['none', 'correct', 'wrong'], 'key');
    const unit = value => D.clamp(Number(value) || 0, 0, 1);
    D.reset(svg, { w: S.w, h: S.h, title: o.title || tr(lang, ['操作部', 'The controls']), desc: o.desc });
    svg.setAttribute('data-view', 'strip');
    D.text(svg, S.split / 2, S.labelY, tr(lang, STRIP_WORDS.outside), { 'font-size': size, 'text-anchor': 'middle', 'data-part': 'side-text', 'data-side': 'outside' });
    D.text(svg, (S.split + S.w) / 2, S.labelY, tr(lang, STRIP_WORDS.room), { 'font-size': size, 'text-anchor': 'middle', 'data-part': 'side-text', 'data-side': 'room' });
    D.line(svg, S.split, 8, S.split, S.h - 8, { stroke: '#9aa3a8', 'stroke-width': 1, 'data-part': 'divider' });
    // From the outside: the lever handle, and under its rose the cylinder:
    // the rose, the plug and the keyway, which turn with a key that fits (a
    // wrong key gives a little and comes back; the plug does not turn).
    stripLever(svg, S.outLever, 1, 32 * unit(o.lever), false, { 'data-part': 'lever-outside', 'data-active': 'false', 'data-side': 'outside' });
    const c = S.cyl, cylOn = act.has('cylinder');
    const keyIn = o.key === 'none' ? 0 : unit(o.keyIn);
    const turn = o.key === 'correct' ? D.clamp(Number(o.keyTurn) || 0, -1, 1) : 0;
    const dir = o.keyDir === -1 || o.keyDir === 1 ? o.keyDir : turn < 0 ? -1 : 1;
    const turning = o.keyTurning === undefined || o.keyTurning === null ? Math.abs(turn) : unit(o.keyTurning);
    const tried = o.key === 'wrong' ? unit(o.keyTry) : 0;
    const cyl = D.g(svg, { 'data-part': 'cylinder', 'data-active': cylOn ? 'true' : 'false', 'data-side': 'outside' });
    D.circle(cyl, c.x, c.y, c.r, pale(cylOn, { fill: D.MATERIALS.faceplate.fill, stroke: D.INK, 'stroke-width': 1.4 }));
    const plug = D.g(cyl, { 'data-part': 'plug', transform: 'rotate(' + n(90 * turn) + ' ' + c.x + ' ' + c.y + ')' });
    D.circle(plug, c.x, c.y, c.r * 0.6, pale(cylOn, { fill: D.MATERIALS.cylinder.fill, stroke: D.INK, 'stroke-width': 1.1 }));
    D.rect(plug, c.x - 1.7, c.y - c.r * 0.55, 3.4, c.r * 1.1, pale(cylOn, { rx: 1.7, fill: D.INK, stroke: 'none', 'data-part': 'keyway' }));
    // A tag, such as 回らない for a key that does not fit: right of the head
    // of the key, under the lever handle.
    let tagAt = [c.x + c.r + 8, c.y];
    if (o.key !== 'none') {
      // A wrong key gives a little twice and comes back upright (the plug stays).
      const tryDeg = KEY.tryMax * Math.pow(Math.sin(2 * Math.PI * tried), 2);
      const deg = o.key === 'correct' ? 90 * turn : tryDeg;
      if (o.key === 'correct' && keyIn >= 1 && Math.abs(turn) >= 1) drawHeadBefore(svg, c);
      const drawn = drawKey(svg, c, o.key, keyIn, deg);
      // The curved arrow of a wrong key stays until its tag shows.
      drawKeyArrows(svg, c, drawn, keyIn, o.key === 'correct' ? turning : o.tag ? 0 : tried, o.key === 'correct' ? dir : 1, o.keyOut === true);
      tagAt = [drawn.right + 7, drawn.head[1]];
    }
    // From the room side: the lever handle, pointing toward the hinge side
    // (left), turns down when operated; under its rose the thumbturn,
    // upright when unlocked and across when locked.
    const leverOn = act.has('lever');
    stripLever(svg, S.lever, -1, -32 * unit(o.lever), leverOn, { 'data-part': 'lever', 'data-active': leverOn ? 'true' : 'false', 'data-side': 'room' });
    const t = S.turn, turnOn = act.has('thumbturn');
    const knob = D.g(svg, { 'data-part': 'thumbturn', 'data-active': turnOn ? 'true' : 'false', 'data-side': 'room' });
    D.circle(knob, t.x, t.y, t.r, pale(turnOn, { fill: D.MATERIALS.faceplate.fill, stroke: D.INK, 'stroke-width': 1.4 }));
    const bar = D.g(knob, { transform: 'rotate(' + n(90 * unit(o.thumbturn)) + ' ' + t.x + ' ' + t.y + ')' });
    D.rect(bar, t.x - 5.5, t.y - t.r - 5, 11, (t.r + 5) * 2, pale(turnOn, { rx: 4, fill: D.MATERIALS.hub.fill, stroke: D.INK, 'stroke-width': 1.4 }));
    if (o.tag) drawTag(svg, tagAt[0], tagAt[1], String(o.tag), size, S.split - 4 - tagAt[0], 'start', wordWidth);
    return svg;
  }

  return Object.freeze({
    MODEL: C.MODEL, GEOMETRY: G, PLATE: PLATE, WORDS: WORDS, STRIP: STRIP, KEY: KEY, STRIP_WORDS: STRIP_WORDS,
    draw: draw, drawStrip: drawStrip, wordWidth: wordWidth,
    layout: function (opts) { return layout(optionsOf(opts)); },
    // The names the figure carries (with names 'pin', the guard pin alone).
    namePlan: function (opts) { const o = optionsOf(opts); return namePlan(o).filter(p => o.names !== 'pin' || p[1] === 'pin'); }
  });
}));
