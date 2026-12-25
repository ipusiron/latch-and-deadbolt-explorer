(function (root, factory) {
  'use strict';

  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.LatchLatchTab = api;
}(typeof globalThis === 'object' ? globalThis : this, function (root) {
  'use strict';
  const C = root.LatchCore, UI = root.LatchUI, D = root.LatchDiagrams;

  // The tab 「ラッチボルト」. Group 1 (cards 1-2, the 3D view) comes from
  // LatchSolid; this file has group 2 (cards 3-6) and the folds. The
  // figures of group 2 are drawn with LatchSection (section.js): the strip
  // of the controls (F8) over the section of the door edge (F1, F1'), in
  // one frame of the same shape in this tab and in 「デッドボルト」.
  // Other modules are reached only while the page runs, never while this
  // file loads; when one is missing, its place stays an empty frame.
  // The cards start from fixed states; nothing is saved.

  const TEXT = {
    guide: ['扉を閉めるだけで掛かるラッチボルトの形を立体の図で見たあと、扉を閉めたときとレバーハンドルを操作したときに、ラッチボルトがどう動くかを試します。',
      'See the shape of the latch bolt, which catches when you just close the door, in a 3D view. Then try how it moves when you close the door and when you operate the lever handle.'],
    see: ['形を見る', 'See the shape'],
    try: ['動かして|試す', 'Try it'],
    tags: {
      open: ['扉が開いた状態', 'Door open'],
      latched: ['仮締まり（アンロック状態）', 'Latched (unlocked)']
    },
    close: {
      title: ['扉を|閉めると|掛かる', 'Close the door and it catches'],
      lead: ['ラッチボルトはバネで押し出されたままの棒で、扉を閉めると斜面が受座' + UI.nw('（うけざ）') + 'の舌に当たります。ラッチボルトだけが受座に入って扉が閉じている状態を、仮締まり' + UI.nw('（かりじまり）') + 'と呼びます。空締まり' + UI.nw('（からじまり）') + 'とも呼びます。',
        'A spring keeps the latch bolt pushed out, and when you close the door, its bevel meets the strike lip. When only the latch bolt is in the strike and the door is shut, the door is latched.'],
      button: ['扉を閉める', 'Close the door'],
      during: ['斜面が受座の舌に当たり、ラッチボルトが扉の中へ押し込まれています。',
        'The bevel meets the strike lip, and the latch bolt is being pushed into the door.'],
      done: ['穴の位置でラッチボルトがバネの力で飛び出し、受座の穴に入りました。',
        'At the opening, the spring pushed the latch bolt out, and it went into the strike opening.'],
      note: ['仮締まりの扉はレバーハンドルで開くので、鍵が掛かっていない状態（アンロック状態）です。',
        'A latched door opens with the lever handle, so it is not locked (it counts as unlocked).'],
      // The name of the bevel goes when the door that opens outward shuts
      // (its leader would come from the outside into the gap; see
      // section.js): the line under the result says where the bevel is.
      dots: ['扉を閉めたあとの図では、斜面の名前を出さずに、点々の模様だけで示しています。',
        'Once the door is shut, the drawing does not name the bevel; the dots alone show it.']
    },
    handle: {
      title: ['レバーハンドルで|開ける', 'Open it with the lever handle'],
      lead: ['レバーハンドルを操作すると、錠箱の中の仕組みがラッチボルトを引き込みます。鍵は要りません。',
        'When you operate the lever handle, the parts in the lock case pull the latch bolt in. No key is needed.'],
      // The button says what it does to the door. Once the door stands
      // open, the same button closes it (shut): the door closes as in card
      // 3, with its words on the way and at the end, and the button opens it
      // again. The lever handle, let go, has already gone back by itself,
      // so 最初に戻す is never shown here.
      button: ['レバーハンドルを|操作して|扉を開ける', 'Operate the lever handle and open the door'],
      shut: ['扉を閉める', 'Close the door'],
      done: ['ラッチボルトが扉の中に引き込まれて扉が開き、レバーハンドルを離すと、ラッチボルトはバネでまた出ました。',
        'The latch bolt was pulled into the door and the door opened; when the lever handle was let go, the spring pushed the latch bolt out again.'],
      // The tag in the figure when the lever handle is let go.
      release: ['レバーハンドルを離すと、バネで出る', 'Let go and the spring pushes it out'],
      // One spindle joins the two lever handles on the lock of the figures:
      // the pale one outside moves with the one operated (unlike the
      // privacy lock of the toilet door, which stops the handle outside).
      note: ['この図の錠では、レバーハンドルの軸が1本なので、室外側のレバーハンドル（薄く描いています）もいっしょに動きます。室外側のレバーハンドルも、同じようにラッチボルトを引き込みます。',
        'In the lock of these drawings, one spindle joins the two lever handles, so the lever handle on the outside (drawn pale) moves with it. The lever handle on the outside pulls the latch bolt in the same way.']
    },
    swing: {
      title: ['斜面の|向きと|開く|向き', 'The bevel and the way the door opens'],
      lead: ['斜面は、扉が閉まるときに進む側に向けて付けます。上に内開き、下に外開きの扉を並べました。',
        'The bevel is fitted facing the way the door moves as it closes. The top door opens inward and the bottom door opens outward.'],
      button: ['2枚の扉を閉める', 'Close both doors'],
      done: ['どちらの扉も斜面から受座の舌に当たり、斜面は内開きでは室外側、外開きでは室内側を向いています。',
        'On both doors the bevel meets the strike lip first, and it faces the outside on the door that opens inward and the room on the door that opens outward.'],
      note: ['斜面の向きを見れば、その扉が内開きか外開きかがわかります。',
        'The way the bevel faces tells you whether a door opens inward or outward.'],
      rows: { in: ['内開き', 'Opens inward'], out: ['外開き', 'Opens outward'] },
      // The figure read aloud before the button: what it shows.
      start: ['内開きの扉と外開きの扉が、どちらも開いています。', 'The door that opens inward and the door that opens outward both stand open.']
    },
    reversed: {
      title: ['ラッチボルトを|逆向きに|付けた扉', 'A door with the latch bolt fitted backward'],
      // The second sentence asks before the press (the result answers it).
      lead: ['上は正しい向き、下はラッチボルトを逆向きに付けた外開きの扉です。逆向きの扉は閉まるでしょうか。',
        'Both doors open outward: the top one has the latch bolt fitted the right way, and the bottom one has it fitted backward. Will the backward door close?'],
      note: ['ラッチボルトを引き出して、向きを変えられる製品もあります。', 'On some products you can pull the latch bolt out and turn it around.'],
      button: ['2枚の扉を閉める', 'Close both doors'],
      done: ['逆向きの扉は、平らな面が受座に突き当たって閉まりません。',
        'On the backward door, the flat side runs into the strike, and the door does not close.'],
      rows: { correct: ['正しい向き', 'Fitted correctly'], reversed: ['逆向き', 'Fitted backward'] },
      // The tags in the figure at the end: the door fitted the right way
      // (仮締まり) and the one fitted backward (閉まらない), as a pair.
      latched: ['仮締まり', 'Latched'],
      notShut: ['閉まらない', 'Does not close'],
      // The figure read aloud before the button: what it shows.
      start: ['ラッチボルトを正しい向きに付けた扉と逆向きに付けた扉が、どちらも開いています。', 'The door with the latch bolt fitted the right way and the door with it fitted backward both stand open.'],
      // At the end of the tab: the lesson cards on what was tried here
      // (the two bolts, the bevel, the three states).
      foot: ['読んで確かめる：' + UI.lesson('04', '座学04') + '、' + UI.lesson('05', '座学05') + '、' + UI.lesson('06', '座学06'),
        'Read about it: ' + UI.lesson('04', 'card 04') + ', ' + UI.lesson('05', 'card 05') + ' and ' + UI.lesson('06', 'card 06') + ' in the Learn tab']
    },
    // Under the frame of cards 3 and 4: the strip of the controls is seen
    // from the front (the outside at the left), the section from above
    // (the outside up).
    // Under the frame of card 3 only: its section is the view 「真上から」
    // of the 3D drawing of card 1 (with a link to it).
    sameView: ['この断面図は、' + UI.scene('latch-solid-top', '1の立体の図の「真上から」') + 'と同じ向きです。',
      ' It is the same view as ' + UI.scene('latch-solid-top', '“From above” in the 3D drawing of card 1') + '.'],
    view: ['図の下の段は、扉の端を真上から見た断面図です' + UI.nw('（上が室外側）') + '。', 'The lower part of the drawing is a section of the door edge seen from above (the outside is up).'],
    // The names of the figures, read aloud.
    figures: {
      strip: ['室外側と室内側から見た操作部', 'The controls seen from the outside and from the room side'],
      latch: ['扉の端と戸枠を真上から見た断面（ラッチボルトの高さ）', 'The door edge and the door frame seen from above, cut at the latch bolt'],
      swing: ['内開きと外開きの扉の端を真上から見た断面（ラッチボルトの高さ）', 'The edges of a door that opens inward and of one that opens outward, seen from above and cut at the latch bolt'],
      reversed: ['ラッチボルトを正しい向きと逆向きに付けた扉の端の断面', 'The edges of two doors, with the latch bolt fitted the right way and fitted backward, seen from above']
    },
    // The lines of the folds. The marks of the 3D view (and its line in
    // simplified) come first, from LatchSolid; shared: a line left out when
    // LatchSolid has one for the same sample.
    legend: [
      { swatch: 'case', shared: true, text: ['破線の四角：錠箱', 'Dashed box: lock case'] },
      { swatch: 'dots', shared: true, text: ['点々の模様：ラッチボルトの斜面', 'Dots: bevel of the latch bolt'] },
      // A shut door that opens outward: the bevel is not named (its leader
      // would come from the outside into the gap; see section.js). The
      // line says what the dots are first, then that the name goes.
      { swatch: 'dots', text: ['名前のない点々の模様：ラッチボルトの斜面（外開きの扉を閉めた図では、斜面の名前を出さずに、この模様だけで示す）',
        'Dots with no name: the bevel of the latch bolt (in a drawing of a shut door that opens outward, the bevel is not named, and these dots alone show it)'] },
      { swatch: 'box', shared: true, text: ['白い箱：連動部（中は省略）', 'White box: linkage (inside not shown)'] },
      { swatch: 'latch', text: ['淡い塗りの棒：ラッチボルト', 'Light bar: latch bolt'] },
      { swatch: 'deadbolt', text: ['濃い塗りの棒：デッドボルト', 'Dark bar: deadbolt'] },
      { swatch: 'hatch', text: ['斜線：戸枠', 'Hatching: door frame'] },
      { swatch: 'door-stop', text: ['濃い斜線：戸当たり', 'Dark hatching: door stop'] },
      { swatch: 'wood', text: ['細い平行線：扉の切り口', 'Fine parallel lines: the door, cut'] },
      { swatch: 'plate', text: ['厚い濃い線：フロントと受座', 'Thick dark line: faceplate and strike'] },
      { swatch: 'box', text: ['実線の白い箱：箱受', 'White box with a line: strike box'] },
      { swatch: 'mesh', text: ['細かい網目：軸の切り口', 'Fine mesh: a spindle, cut'] },
      { swatch: 'hub', text: ['淡い灰色の四角：軸を受ける部品（ハブ）', 'Pale gray box: the hub, which takes a spindle'] },
      { swatch: 'link', text: ['細い線：軸から棒へのつながり（操作したつながりは太い線）', 'Thin line: from a spindle to a bolt (thicker for the one you operate)'] },
      { swatch: 'move', text: ['棒の上の矢印：棒が動く向き', 'Arrow on a bolt: the way the bolt moves'] },
      { swatch: 'before', text: ['細かい点線：動く前の位置', 'Fine dots: where a part was before it moved'] },
      { swatch: 'hit', text: ['太い輪：当たった所', 'Thick ring: where it hits'] },
      { swatch: 'force', text: ['太い矢印：扉が閉まる向き', 'Thick arrow: the way the door closes'] },
      { swatch: 'faded', text: ['薄く描いた操作部：そのカードで操作しない部品', 'Pale controls: the parts the card does not use'] }
    ],
    simplified: [
      ['寸法は教材のために決めた値で、製品の寸法ではない', 'Sizes are values chosen for teaching, not the sizes of any product'],
      ['連動部は箱で描き、中の仕組みは省いた', 'The linkage is drawn as a box, without the parts inside'],
      // How many front doors have two locks is not said (no source).
      ['錠は1つにした（玄関の扉には、錠が2つ付いたものもある）', 'The door has one lock (some front doors have two)'],
      ['扉が閉まる動きは、蝶番のまわりの回転を省いて平行移動で描いた', 'The closing door is drawn moving straight, without its turn on the hinges']
    ]
  };

  // ---- A closing door, in teaching values (the thickness of the door is
  // 1; the sizes come from LatchCore.MODEL, as in section.js). gap is how
  // far the door still has to move to shut; the door moves straight (the
  // turn on the hinges is left out). Across the door, y runs from its face
  // on the side it closes toward (0) to its other face (M.door). Shut, the
  // latch bolt sits in the middle with the bevel leading; the face of the
  // strike is M.gap out from the faceplate and ends at the corner of the
  // frame (y = M.door), where the lip leaves it at 30 degrees, bent away
  // from the door.
  const M = C.MODEL;
  const LIP = (function () {
    const a = M.lip.angle * Math.PI / 180;
    return Object.freeze({ x: M.gap + M.lip.length * Math.sin(a), y: M.door + M.lip.length * Math.cos(a), slope: Math.tan(a) });
  }());
  const RUN = M.bevel / M.latchThick;
  const LEAD = (M.door - M.latchThick) / 2;
  const EPS = 1e-6;
  // How far the strike pushes the latch bolt in at this gap: the end of
  // the lip on the bevel, then the tip on the lip, then the tip on the face
  // of the strike (the most), until the opening lets it out.
  function pushed(gap) {
    const top = LEAD + gap, tip = top + M.latchThick;
    const outline = function (y) { return M.latchOut - M.bevel + (y - top) * RUN; };
    let n = 0;
    if (top <= LIP.y && LIP.y <= tip) n = Math.max(n, outline(LIP.y) - LIP.x);
    if (M.door <= tip && tip <= LIP.y) n = Math.max(n, M.latchOut - M.gap - (tip - M.door) * LIP.slope);
    if (top <= M.door && M.door <= tip) n = Math.max(n, outline(M.door) - M.gap);
    if (tip <= M.door) n = Math.max(n, M.latchOut - M.gap);
    return Math.min(M.latchOut, n);
  }
  // How far the latch bolt is out (1 = all the way) at this gap; in the
  // opening (gap 0) the spring has pushed it out again.
  function latchAt(gap) { return gap > 0 ? 1 - pushed(gap) / M.latchOut : 1; }
  // The bevel first meets the end of the lip. All of the latch bolt past
  // the faceplate is the bevel (M.bevel = M.latchOut), so the end of the lip
  // lands on the slope itself, about three quarters of the way to the tip.
  const TOUCH = LIP.y - LEAD - (LIP.x - M.latchOut + M.bevel) / RUN;
  // The tip of the latch bolt comes level with the end of the lip: until
  // here the end of the lip presses on the bevel, from here on the tip
  // rides down the lip to the face of the strike.
  const LEVEL = LIP.y - LEAD - M.latchThick;
  const GAP = Object.freeze({
    // The door before it closes, and after the lever handle opens it.
    open: 0.9,
    // The same for the two doors of cards 5 and 6 (a little farther, so
    // that the door fitted backward is seen moving before it stops).
    apart: 1,
    touch: TOUCH,
    // Where the closing stops for a moment (and the scene latch-closing):
    // the end of the lip presses on the bevel, four fifths of the way from
    // where it first met the bevel to the tip, and the latch bolt is part
    // way in (a fifth of what stands out). Kept between touch and LEVEL, so
    // that the picture is the bevel on the lip whatever the sizes are.
    pause: TOUCH - (TOUCH - LEVEL) * 0.8,
    // The flat side of a latch bolt fitted backward meets the end of the lip.
    reversed: LIP.y - LEAD
  });
  const lerp = function (a, b, k) { return a + (b - a) * k; };
  const PUSHED = latchAt(EPS);

  // ---- The four cards. Each has a phase, and a pose (the values the
  // figures show) that follows the phase, or the movement while it plays.

  const KEYS = Object.freeze(['close', 'handle', 'swing', 'reversed']);
  // Card 4 has a third phase, closed: shut again with 扉を閉める (the pose of
  // its start, with the result of the closing).
  const POSES = C.deepFreeze({
    close: { start: { gap: GAP.open, latch: 1 }, pause: { gap: GAP.pause, latch: latchAt(GAP.pause) }, end: { gap: 0, latch: 1 } },
    handle: {
      start: { gap: 0, latch: 1, lever: 0, link: false, tag: false, closing: false },
      end: { gap: GAP.open, latch: 1, lever: 0, link: false, tag: true, closing: false },
      closed: { gap: 0, latch: 1, lever: 0, link: false, tag: false, closing: false }
    },
    swing: { start: { gap: GAP.apart, latch: 1 }, end: { gap: 0, latch: 1 } },
    reversed: {
      start: { top: GAP.apart, topLatch: 1, bottom: GAP.apart, hit: false, tag: false },
      end: { top: 0, topLatch: 1, bottom: GAP.reversed, hit: true, tag: true }
    }
  });
  const state = {
    close: { phase: 'start' },
    handle: { phase: 'start' },
    swing: { phase: 'start' },
    reversed: { phase: 'start' },
    open: { legend: false, simplified: false }
  };
  const pose = {};
  const runs = {};
  const drawn = {};
  let ctx = null;

  const id = function (key, part) { return 'latch-' + key + '-' + part; };
  const t = function (value) { return UI.tr(ctx, value); };
  function poseFor(key) { return Object.assign({}, POSES[key][state[key].phase]); }

  // The result of a card in its phase: { text, tag } (pairs).
  function resultOf(key) {
    const phase = state[key].phase;
    if (key === 'close') {
      if (phase === 'end') return { text: TEXT.close.done, tag: TEXT.tags.latched };
      // On the way (and stopped there by its scene), the tag of the start
      // stays: the door has not shut yet.
      if (phase === 'pause') return { text: TEXT.close.during, tag: TEXT.tags.open };
      return UI.idle(TEXT.tags.open);
    }
    if (key === 'handle') {
      if (phase === 'end') return { text: TEXT.handle.done, tag: TEXT.tags.open };
      // Shut again with 扉を閉める: the same closing as card 3, the same end.
      if (phase === 'closed') return { text: TEXT.close.done, tag: TEXT.tags.latched };
      return UI.idle(TEXT.tags.latched);
    }
    return phase === 'end' ? { text: TEXT[key].done } : UI.idle();
  }
  // The words of card 4's button now: open the door (at the start, and once
  // it is shut again), or close it (once it stands open).
  function handleWords() { return state.handle.phase === 'end' ? 'shut' : 'open'; }
  // What the figures read aloud for a phase: the result, or the state
  // (tag) where the result only asks for the button.
  function moving(r) { return r.text === UI.WORDS.idle ? { tag: r.tag } : r; }
  // Every text and tag a result can show (the box keeps the longest).
  const VARIANTS = Object.freeze({
    close: [UI.idle(TEXT.tags.open), { text: TEXT.close.during, tag: TEXT.tags.open }, { text: TEXT.close.done, tag: TEXT.tags.latched }],
    handle: [UI.idle(TEXT.tags.latched), { text: TEXT.handle.done, tag: TEXT.tags.open },
      { text: TEXT.close.during, tag: TEXT.tags.open }, { text: TEXT.close.done, tag: TEXT.tags.latched }],
    swing: [UI.idle(), { text: TEXT.swing.done }],
    reversed: [UI.idle(), { text: TEXT.reversed.done }]
  });

  // ---- What LatchSection draws (see the contract in section.js).

  function row(over) {
    return Object.assign({ cut: 'latch', swing: 'out', mount: 'correct', gap: 0, latch: 1, deadbolt: 0, pin: 'none', strike: 'fit', marks: {} }, over);
  }
  // While a door moves (p.from: the pose it started from), the names stay
  // where they were (nameAt); they take their places for the end once the
  // door stops (cards 3 to 6).
  const nameAt = p => p.from ? { gap: p.from.gap, latch: p.from.latch } : null;
  const FIGURES = {
    close: function (p) {
      return { view: 'case', title: TEXT.figures.latch, rows: [row({ gap: p.gap, latch: p.latch, nameAt: nameAt(p), marks: { closing: p.gap > 0 } })] };
    },
    // While 扉を閉める closes the door, the arrow of the closing door shows,
    // as in card 3 (not on the door that stands open before the press).
    handle: function (p) {
      return { view: 'case', title: TEXT.figures.latch, rows: [row({ gap: p.gap, latch: p.latch, nameAt: nameAt(p),
        marks: { closing: Boolean(p.closing) && p.gap > 0, link: { from: 'spindle', active: p.link, move: 'in' }, tags: p.tag ? [{ text: t(TEXT.handle.release) }] : [] } })] };
    },
    // Cards 5 and 6: the two doors keep their names in the same way.
    swing: function (p) {
      const at = p.from ? { gap: p.from.gap, latch: p.from.latch } : null;
      return { view: 'edge', title: TEXT.figures.swing, rows: [
        row({ title: t(TEXT.swing.rows.in), swing: 'in', gap: p.gap, latch: p.latch, nameAt: at, marks: { closing: true } }),
        row({ title: t(TEXT.swing.rows.out), swing: 'out', gap: p.gap, latch: p.latch, nameAt: at, marks: { closing: true } })
      ] };
    },
    reversed: function (p) {
      const f = p.from;
      return { view: 'edge', title: TEXT.figures.reversed, rows: [
        row({ title: t(TEXT.reversed.rows.correct), gap: p.top, latch: p.topLatch, nameAt: f ? { gap: f.top, latch: f.topLatch } : null, marks: { closing: true, tags: p.tag ? [{ text: t(TEXT.reversed.latched) }] : [] } }),
        row({ title: t(TEXT.reversed.rows.reversed), mount: 'reversed', gap: p.bottom, latch: 1, nameAt: f ? { gap: f.bottom, latch: 1 } : null, marks: { closing: true, hit: p.hit ? 'strike' : null, tags: p.tag ? [{ text: t(TEXT.reversed.notShut) }] : [] } })
      ] };
    }
  };
  // The strip (F8) over the section: cards 3 and 4 only. The card moves
  // the parts named in active; the rest are drawn pale.
  const STRIPS = {
    close: function () { return { active: [], lever: 0, thumbturn: 0, key: 'none', keyTurn: 0 }; },
    handle: function (p) { return { active: ['lever'], lever: p.lever, thumbturn: 0, key: 'none', keyTurn: 0 }; }
  };

  // The frame of the figures: the strip on top (when the card has one)
  // and the section filling the rest.
  function rig(key, c) {
    const strip = Boolean(STRIPS[key]);
    return '<div class="latch-rig' + (strip ? '' : ' latch-rig-one') + '">' +
      (strip ? UI.stage({ id: id(key, 'strip'), figure: 'fig-latch-' + key + '-strip', cls: 'latch-strip' }) : '') +
      UI.stage({ id: id(key, 'section'), figure: 'fig-latch-' + key + '-section', cls: 'latch-section' }) + '</div>' +
      (strip ? '<p class="note latch-view-note" id="' + id(key, 'view') + '">' + UI.html(UI.tr(c, TEXT.view)) + (key === 'close' ? UI.html(UI.tr(c, TEXT.sameView)) : '') + '</p>' : '');
  }
  // The words of the figure read aloud: the result now, or the state
  // (cards 5 and 6 have no tag: what their figures show at the start).
  function described(key) {
    const r = moving(resultOf(key));
    return UI.plain(t(r.text || r.tag || TEXT[key].start || ''));
  }
  // Draw with section.js; a placeholder when it is missing or fails (the
  // error is still reported). The same values are not drawn twice.
  function paint(svgId, fn, opts, size) {
    const svg = ctx.$(svgId);
    if (!svg) return;
    const key = JSON.stringify(opts);
    if (drawn[svgId] === key) return;
    drawn[svgId] = key;
    const S = root.LatchSection;
    try {
      if (S && typeof S[fn] === 'function') { S[fn](svg, opts); return; }
    } catch (error) {
      if (root.console) root.console.error('[latch]', error);
    }
    D.placeholder(svg, { w: size.w, h: size.h, lang: ctx.lang, title: opts.title });
  }
  function draw(key) {
    const p = pose[key], fig = FIGURES[key](p), desc = described(key);
    // The placeholders keep the shapes of the frame: the strip (360x130)
    // over a section 360x400, or a section 360x530 alone.
    paint(id(key, 'section'), 'draw', Object.assign({ lang: ctx.lang, desc: desc, frame: true, names: 'all', pick: null }, fig, { title: t(fig.title) }),
      { w: 360, h: STRIPS[key] ? 400 : 530 });
    if (STRIPS[key]) paint(id(key, 'strip'), 'drawStrip', Object.assign({ lang: ctx.lang, title: t(TEXT.figures.strip), desc: desc }, STRIPS[key](p)), { w: 360, h: 130 });
  }
  function set(key, values) { Object.assign(pose[key], values); draw(key); }

  // ---- Pressing the main button, and the movements.

  function stopRun(key, toEnd) {
    const run = runs[key];
    runs[key] = null;
    if (run && run.running) run.stop(toEnd);
  }
  // Show a card as its phase says: the figures, the result, the button
  // (最初に戻す once a card has moved; card 4 closes the door it opened, and
  // opens it again once it is shut).
  function settle(key) {
    pose[key] = poseFor(key);
    draw(key);
    UI.endResult(ctx, id(key, 'result'), resultOf(key));
    if (key === 'handle') {
      UI.setBusy(ctx, [id(key, 'go')], false, id(key, 'go') + '-why');
      sayHandle();
    } else UI.setPrimary(ctx, id(key, 'go'), state[key].phase === 'end' ? 'done' : 'ready', TEXT[key].button);
  }
  // Card 4: its button holds both its words (open, shut) in one place
  // (UI.primary with words), so that it keeps the height of the longer
  // words (two lines on a narrow phone) when they change and nothing under
  // it moves, as the two buttons of card 3 of 「デッドボルト」. The lever
  // handle, let go, has gone back by itself: no 最初に戻す.
  function handleButton(c) {
    return UI.primary({ id: id('handle', 'go'), words: { open: TEXT.handle.button, shut: TEXT.handle.shut }, shown: handleWords() }, c);
  }
  function sayHandle() { UI.setWords(ctx, id('handle', 'go'), handleWords()); }
  // The door closes from its gap: the lip meets the bevel and pushes the
  // latch bolt in, the door stops there for a moment (the words of the way
  // show then, unread), goes on, and the latch bolt springs into the
  // opening. Card 3, and card 4 once it has opened the door (扉を閉める);
  // over: values set with each step (card 4: the arrow of the closing door,
  // and no tag of the let-go lever handle any more).
  function closing(key, from, over) {
    const at = function (values) { set(key, Object.assign(values, over)); };
    return [
      from > GAP.pause ? { ms: 700, step: function (k) {
        const g = lerp(from, GAP.pause, k);
        at({ gap: g, latch: latchAt(g) });
        if (k >= 1) UI.setResult(ctx, id(key, 'result'), { text: TEXT.close.during, tag: TEXT.tags.open });
      } } : null,
      from > GAP.pause ? { wait: 600 } : null,
      { ms: 450, step: function (k) { const g = lerp(Math.min(from, GAP.pause), 0, k); at({ gap: g, latch: latchAt(Math.max(g, EPS)) }); } },
      { ms: 160, linear: true, step: function (k) { at({ gap: 0, latch: lerp(PUSHED, 1, k) }); } }
    ];
  }
  const MOVES = {
    close: function (p) { return closing('close', p.gap, {}); },
    // Card 4 with the door open: 扉を閉める closes it as card 3 does (the
    // lever handle is not touched).
    shut: function (p) { return closing('handle', p.gap, { tag: false, closing: true }); },
    handle: function () {
      return [
        { ms: 350, step: function (k) { set('handle', { lever: k }); } },
        { ms: 350, step: function (k) { set('handle', { link: true, latch: 1 - k }); } },
        { ms: 600, step: function (k) { set('handle', { gap: GAP.open * k }); } },
        { ms: 350, step: function (k) { set('handle', { lever: 1 - k, latch: k, link: k < 1, tag: k > 0 }); } }
      ];
    },
    swing: function () {
      return [
        { ms: 1100, step: function (k) { const g = lerp(GAP.apart, 0, k); set('swing', { gap: g, latch: latchAt(Math.max(g, EPS)) }); } },
        { ms: 160, linear: true, step: function (k) { set('swing', { gap: 0, latch: lerp(PUSHED, 1, k) }); } }
      ];
    },
    reversed: function () {
      return [
        { ms: 1100, step: function (k) {
          const g = lerp(GAP.apart, 0, k);
          set('reversed', { top: g, topLatch: latchAt(Math.max(g, EPS)), bottom: Math.max(g, GAP.reversed), hit: g <= GAP.reversed });
        } },
        { ms: 160, linear: true, step: function (k) { set('reversed', { top: 0, topLatch: lerp(PUSHED, 1, k) }); } }
      ];
    }
  };
  // Play a movement of a card (moves: one of MOVES) and end in phase.
  function play(key, moves, phase) {
    stopRun(key, false);
    const done = function () { runs[key] = null; state[key].phase = phase; settle(key); };
    // With reduced motion the end shows at once, with no picture between.
    if (ctx.reduced()) { done(); return; }
    UI.setPrimary(ctx, id(key, 'go'), 'busy');
    // The result keeps what it showed (and its tag) until the end, which
    // is read once (the words of a closing door change on the way, unread).
    UI.holdResult(ctx, id(key, 'result'));
    // The pose the movement starts from (the names stay where they are in
    // it until the end).
    pose[key].from = Object.assign({}, pose[key]);
    const run = UI.play(ctx, moves(pose[key]), done);
    if (run.running) runs[key] = run;
  }
  function press(key) {
    // Card 4: the door that the lever handle opened is closed again (as in
    // card 3), and the next press opens it again; as often as you like.
    if (key === 'handle') {
      if (state.handle.phase === 'end') play('handle', MOVES.shut, 'closed');
      else play('handle', MOVES.handle, 'end');
      return;
    }
    if (state[key].phase === 'end') {
      stopRun(key, false);
      state[key].phase = 'start';
      settle(key);
      return;
    }
    play(key, MOVES[key], 'end');
  }

  // ---- The module.

  function solid() { return root.LatchSolid || null; }
  // Group 1 from LatchSolid, or an empty frame while it is missing.
  function front(c) {
    const S = solid();
    if (S && typeof S.group === 'function') return S.group('latch', c);
    return UI.group({ id: 'latch-g1', title: TEXT.see, body: '' }, c);
  }
  function card(key, num, c) {
    const T = TEXT[key];
    return UI.card({
      id: 'card-latch-' + key, num: num, title: T.title, lead: T.lead,
      figure: rig(key, c),
      control: key === 'handle' ? handleButton(c) : UI.primary({ id: id(key, 'go'), label: state[key].phase === 'end' ? UI.WORDS.again : T.button }, c),
      result: UI.result({ id: id(key, 'result'), variants: VARIANTS[key], now: resultOf(key) }, c),
      // Card 3 says, under its result, where the unnamed bevel is.
      notes: T.dots ? [T.note, T.dots] : T.note,
      foot: T.foot
    }, c);
  }
  function panel(c) {
    return UI.guide(TEXT.guide, c) + front(c) +
      UI.group({ id: 'latch-g2', title: TEXT.try, body: KEYS.map(function (key, i) { return card(key, i + 3, c); }).join('') }, c) +
      UI.folds([
        UI.fold({ id: 'latch-legend', summary: UI.WORDS.legend, open: state.open.legend, body: UI.legend(legend(TEXT.legend), c) }, c),
        UI.fold({ id: 'latch-simplified', summary: UI.WORDS.simplified, open: state.open.simplified, body: UI.list(simplified(TEXT.simplified), c) }, c)
      ]);
  }
  // The lines of the folds with those of the 3D view (LatchSolid) first.
  function legend(own) {
    const S = solid(), solidLines = S && Array.isArray(S.LEGEND) ? S.LEGEND : [];
    return solidLines.concat(own.filter(function (line) {
      return !(line.shared && solidLines.some(function (l) { return l.swatch === line.swatch; }));
    }));
  }
  function simplified(own) {
    const S = solid();
    return own.concat(S && Array.isArray(S.SIMPLIFIED) ? S.SIMPLIFIED : []);
  }
  function bind(c) {
    ctx = c;
    Object.keys(drawn).forEach(function (k) { delete drawn[k]; });
    const S = solid();
    if (S && typeof S.bind === 'function') S.bind('latch', c);
    KEYS.forEach(function (key) {
      UI.onPress(c, id(key, 'go'), function () { press(key); });
      pose[key] = poseFor(key);
      draw(key);
    });
    ['legend', 'simplified'].forEach(function (name) {
      UI.trackFold(c, 'latch-' + name, function (open) { state.open[name] = open; });
    });
  }
  function show(c) {
    const S = solid();
    if (S && typeof S.show === 'function') S.show('latch', c);
  }
  // Leaving the tab, the language, the help or a scene: a movement jumps
  // to its end. Leaving the window ends drags only (none in this file).
  function stop(c, why) {
    const S = solid();
    if (S && typeof S.stop === 'function') S.stop('latch', c, why);
    if (why === 'blur') return;
    KEYS.forEach(function (key) { stopRun(key, true); });
  }
  // The scenes of group 2 stop in these phases; the others go to LatchSolid.
  // The names ending in -start show a card as the page opens (before its
  // button), for the link of its round number.
  const OWN = Object.freeze({
    'latch-close-start': ['close', 'start'], 'latch-closing': ['close', 'pause'], 'latch-closed': ['close', 'end'],
    'latch-handle-start': ['handle', 'start'], 'handle-open': ['handle', 'end'],
    'latch-swing-start': ['swing', 'start'], 'swing-compare': ['swing', 'end'],
    'latch-reversed-start': ['reversed', 'start'], 'latch-reversed': ['reversed', 'end']
  });
  function scene(name, c) {
    ctx = c;
    const own = Object.prototype.hasOwnProperty.call(OWN, name) ? OWN[name] : null;
    if (!own) {
      const S = solid();
      if (S && typeof S.scene === 'function') return S.scene(name, c);
      return C.SCENES.latch.indexOf(name) >= 0 ? { card: 'latch-g1' } : null;
    }
    stopRun(own[0], false);
    state[own[0]].phase = own[1];
    settle(own[0]);
    return { card: 'card-latch-' + own[0] };
  }

  return Object.freeze(C.register({
    id: 'latch', TEXT: TEXT, panel: panel, bind: bind, show: show, stop: stop, scene: scene,
    // The closing door (also asked by deadbolt.js while the page runs), and
    // the lines of the folds with those of the 3D view (deadbolt.js too).
    GAP: GAP, latchAt: latchAt, legend: legend, simplified: simplified, SCENES: Object.freeze(Object.keys(OWN))
  }));
}));
