(function (root, factory) {
  'use strict';

  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.LatchSolid = api;
}(typeof globalThis === 'object' ? globalThis : this, function (root) {
  'use strict';
  const C = root.LatchCore, UI = root.LatchUI, D = root.LatchDiagrams;
  // Local names for the built-ins used in the loops of the drawing (fewer
  // lookups of globals, which matters when the page runs in a sandbox).
  const math = Math, INF = Infinity, assign = Object.assign, finite = Number.isFinite, isArray = Array.isArray;

  // The 3D view (figure S) of the lock case, the faceplate and the two
  // bolts, and the first group 「1 形を見る」 (cards 1 and 2) of the tabs
  // 「ラッチボルト」 and 「デッドボルト」.
  //
  // For the tab modules (latch.js, deadbolt.js), with tab 'latch' | 'deadbolt':
  //   group(tab, ctx)       the markup of the group and its two cards
  //   bind(tab, ctx)        after the page is built: listeners and figures
  //   show(tab, ctx)        the tab became visible: measure and redraw
  //   stop(tab, ctx, why)   end drags; except on 'blur', also end turns and timers
  //   scene(name, ctx)      a name of SCENES: that view at once; returns { card }
  //   LEGEND, SIMPLIFIED    lines for the folds of the two tabs
  //
  // The drawing, without the page:
  //   build(state)          what to draw (a pure function; scene(state) with
  //                         an object is the same)
  //   paint(svg, built)     puts it into an SVG, reusing the elements
  //   pieces(state), order(pieces, angles), basis(angles), project(point, angles),
  //   normalize(angles), snap(angles), presetName(angles), classify(angles),
  //   bestView(part, tab), visible(part, state)
  //
  // The solid is made of convex pieces (boxes, prisms, cylinders). Their
  // vertices are turned and projected without perspective, and their faces
  // are drawn as polygons from the back to the front. Units: the thickness
  // of the door is 1. x runs from the face of the faceplate toward the
  // frame (the way the bolts come out), y up, z toward the room. The origin
  // is on the face of the faceplate, halfway between the two bolts, in the
  // middle of the thickness of the door. These are teaching values, not
  // the dimensions of any product.

  function freeze(value) {
    if (value && typeof value === 'object' && !Object.isFrozen(value)) {
      Object.freeze(value);
      Object.keys(value).forEach(function (key) { freeze(value[key]); });
    }
    return value;
  }

  const SCENES = freeze({
    latch: ['latch-solid', 'latch-solid-faceplate', 'latch-solid-top', 'latch-solid-room-side',
      'latch-parts', 'latch-parts-bevel', 'latch-parts-flat', 'latch-parts-spring', 'latch-parts-spindle'],
    deadbolt: ['deadbolt-solid', 'deadbolt-solid-faceplate', 'deadbolt-solid-top', 'deadbolt-solid-room-side',
      'deadbolt-parts', 'deadbolt-parts-tip', 'deadbolt-parts-thumbturn', 'deadbolt-parts-cylinder']
  });
  // The size of the view: 480 x 600 (4:5), the same in both tabs.
  const VIEW = freeze({ w: 480, h: 600 });
  // Where the solid sits in the view: its center, the scale (the thickness
  // of the door, 1, is 150 units), the columns of numbers on the left and
  // the right (44 units each), the band of the direction mark at the bottom
  // (52 units), and the room between two numbers in a column. The scale is
  // the same in every view (the solid never grows or shrinks as it turns):
  // the largest that keeps every vertex in its room in the view where the
  // solid needs the most room (about 158 there, at yaw 80 and pitch 40),
  // less a little for the thick lines of a chosen part.
  const FRAME = freeze({ cx: 240, cy: 274, scale: 150, column: 44, band: 52, gap: 44 });
  // The one exception to the same scale: cards 1 (no numbers in their
  // columns) seen straight from above, the view 「真上から」 (yaw 0, pitch
  // 90), where the solid is long and low and would sit small in a large
  // empty frame. There it is drawn 1.3 times as large (195 units), which
  // still keeps it 12 units or more inside the left and right edges. The
  // change of size takes the time of the turn to that view (and 200ms when
  // a drag or a key leaves it or comes back to it); every other view, and
  // cards 2 in every view, keep the scale of 150.
  const ZOOM = freeze({ top: 1.3, ms: 200, edge: 12, rim: 4 });
  // The box round the whole solid, and its center (the point the view turns round).
  const BOUNDS = freeze({ min: [-1.56, -1.5, -0.5], max: [0.7, 1.5, 0.5] });
  const CENTER = freeze([-0.43, 0, 0]);
  const PITCH = freeze([-30, 90]);
  // The four fixed views. Each lies on the grid of 15 degrees, so the arrow
  // keys reach it.
  const PRESET_IDS = freeze(['oblique', 'faceplate', 'top', 'room']);
  const PRESETS = freeze({
    oblique: { yaw: 30, pitch: 30 },   // from the room side, the faceplate side and above
    faceplate: { yaw: 90, pitch: 0 },  // toward the faceplate (+x); the room side on the left
    top: { yaw: 0, pitch: 90 },        // from above; the faceplate on the right, the room down
    room: { yaw: 0, pitch: 0 }         // from the room side (+z); the faceplate on the right
  });
  // Turning: a turn by a button takes 450ms; a view within 6 degrees of a
  // fixed one is set to it when a drag ends; a drag starts after 4px (mouse)
  // or 10px (touch, pen); 0.5 degree of yaw and 0.4 of pitch for each px;
  // a key turns 15 degrees (5 with Shift); while dragging, a number moves to
  // the other column only 30 units past the middle; a key's result is read
  // after 300ms.
  const TURN = freeze({ ms: 450, snap: 6, mouse: 4, touch: 10, yawPerPx: 0.5, pitchPerPx: 0.4, key: 15, fine: 5, keep: 30, speak: 300 });

  // ---- The words of the two cards (the result texts are those of the
  // specification, one sentence each).
  const TEXT = {
    group: ['形を見る', 'See the shape'],
    title: {
      latch: { solid: ['錠箱を透かして見る', 'See through the lock case'], parts: ['ラッチボルトの部品と特徴', 'The parts of the latch bolt'] },
      deadbolt: { solid: ['錠箱を透かして見る', 'See through the lock case'], parts: ['デッドボルトの部品と特徴', 'The parts of the deadbolt'] }
    },
    lead: {
      // How to turn it comes before the drawing, starting with a sideways
      // drag (a drag that starts up or down scrolls the page on a phone),
      // then the view that shows the tip best (「真上から」: the bevel and the
      // flat side of the latch bolt; the square tip of the deadbolt).
      latch: ['透かして描いた箱が錠箱' + UI.nw('（じょうばこ）') + 'で、上の棒がラッチボルト、下の棒がデッドボルトです。まず図を左右にドラッグして回してください（ボタンや矢印キーでも向きを変えられます）。「真上から」を押すと、斜面と平らな面がはっきり見えます。',
        'The see-through box is the lock case: the upper bolt is the latch bolt, and the lower one is the deadbolt. First, drag the drawing sideways to turn it (the buttons and the arrow keys also change the view). Press “From above” to see the bevel and the flat side clearly.'],
      deadbolt: ['透かして描いた箱が錠箱' + UI.nw('（じょうばこ）') + 'で、下の棒がデッドボルト、上の棒がラッチボルトです。まず図を左右にドラッグして回してください（ボタンや矢印キーでも向きを変えられます）。「真上から」を押すと、四角い先に斜面がないことがはっきり見えます。',
        'The see-through box is the lock case: the lower bolt is the deadbolt, and the upper one is the latch bolt. First, drag the drawing sideways to turn it (the buttons and the arrow keys also change the view). Press “From above” to see clearly that the square tip has no bevel.'],
      parts: ['名前を押すと、図のその部分を太い線で示し、見える向きに回します（もう一度押すと、太い線が消えます）。図は、ドラッグや矢印キーでも回せます。',
        'Press a name to mark that part of the drawing with a thick line and turn the drawing so that you can see it (press it again to take the line away). The drawing also turns by dragging and with the arrow keys.']
    },
    // Why the drag starts sideways (the lead above the drawing says so; on
    // a touch screen only: touch), then which door the lock is for and how
    // the room side is shown in every view (door: an arrow under the
    // drawing, or the words 手前が室内側 when seen from the room side). The
    // sizes are in the fold of what the drawings simplify, and what the
    // buttons change is in the help. (The English sentence on the finger
    // ends with the space before the next one: it is hidden as a whole.)
    note: {
      touch: ['スマホでは、指を上下に動かし始めると、図は回らずにページが動きます。', 'On a phone, if your finger starts moving up or down, the page scrolls and the drawing does not turn. '],
      door: ['図の錠は外開きの扉のものです。図の下の矢印か文字で、室内側を示しています。', 'The lock is for a door that opens outward. The arrow or the words under the drawing show the room side.']
    },
    // A fixed line under the result of cards 1, shown in every view (it
    // names the view it is about, so it is true in each; kept hidden at the
    // other views, its room was an empty band under the result): the view
    // 「真上から」 is that of the sections of cards 3 to 6, with a link to the
    // first state of 3.
    top: {
      latch: [UI.nw('「真上から」') + 'の向きは、3〜6の断面図と同じ向きです' + UI.nw('（上が室外側）') + '。' + UI.scene('latch-close-start', '3の断面図を見る'),
        '“From above” is the same view as the sections in cards 3 to 6 (with the outside at the top). ' + UI.scene('latch-close-start', 'See the section in card 3')],
      deadbolt: [UI.nw('「真上から」') + 'の向きは、3〜6の断面図と同じ向きです' + UI.nw('（上が室外側）') + '。' + UI.scene('deadbolt-thumbturn-start', '3の断面図を見る'),
        '“From above” is the same view as the sections in cards 3 to 6 (with the outside at the top). ' + UI.scene('deadbolt-thumbturn-start', 'See the section in card 3')]
    },
    // The result of cards 1 while a view button turns the figure (not read
    // aloud): the sentence of the old view would not match the drawing.
    turning: ['回っています。止まると、ここに説明が出ます。', 'Turning. The description appears here when it stops.'],
    // The same while the figure of cards 1 is being dragged (a finger or a
    // mouse button): no view button is pressed until it is let go.
    dragging: ['回しています。離すと、ここにいまの向きの説明が出ます。', 'Turning. Let go, and the description of this view appears here.'],
    // For readers that speak the page: what the figure is, and its keys.
    roledesc: ['回せる立体の図', '3D view you can turn'],
    keys: ['ドラッグか矢印キーで回せます（Shiftキーを押しながらだと小さく回ります）。Homeキーで最初の向き「斜め上から」に戻ります。',
      'Turn it by dragging or with the arrow keys (hold Shift to turn in smaller steps). Home goes back to the first view, Angled.'],
    views: {
      label: ['どこから見るか', 'Where to look from'],
      oblique: ['斜め上|から', 'Angled'],
      faceplate: ['フロント|側から', 'Faceplate side'],
      top: ['真上|から', 'From above'],
      room: ['室内側|から', 'Room side']
    },
    names: ['部品の名前', 'Names of the parts'],
    prompt: ['名前を1つ押してください。', 'Press one of the names.'],
    result: {
      latch: {
        oblique: ['室内側の斜め上から見ると、ラッチボルトの先は、室内側の面だけが斜めに削られています。',
          'Seen at an angle from above on the room side, only the room-side face of the tip of the latch bolt is cut at a slant.'],
        faceplate: ['フロントの側から見ると、上にラッチボルト、下にデッドボルトの先が並んでいます。',
          'Seen from the faceplate side, the tip of the latch bolt is above and the tip of the deadbolt is below.'],
        top: ['真上から見ると、ラッチボルトの先は、片側が斜面、反対側が平らな面です。',
          'Seen from straight above, the tip of the latch bolt has a bevel on one side and a flat side on the other.'],
        room: ['室内側から見ると、ラッチボルトはレバーハンドルの軸と同じ高さにあり、間を連動部がつないでいます。',
          'Seen from the room side, the latch bolt is at the same height as the lever handle spindle, and the linkage joins the two.']
      },
      deadbolt: {
        oblique: ['室内側の斜め上から見ると、デッドボルトの先には斜めの面がなく、四角い形をしています。',
          'Seen at an angle from above on the room side, the tip of the deadbolt has no slanted face and is square.'],
        faceplate: ['フロントの側から見ると、ラッチボルトの下に、デッドボルトの四角い先があります。',
          'Seen from the faceplate side, the square tip of the deadbolt is below the latch bolt.'],
        top: ['真上から見ても、デッドボルトの先は四角いままで、斜面はありません。',
          'Even seen from straight above, the tip of the deadbolt is still square, with no bevel.'],
        room: ['室内側から見ると、デッドボルトはサムターンの軸と同じ高さにあり、間を連動部がつないでいます。',
          'Seen from the room side, the deadbolt is at the same height as the thumbturn spindle, and the linkage joins the two.']
      }
    },
    // Views that are not one of the four: eight directions round the
    // solid (from atan2(v.x, v.z)) and the height of the eye.
    dir: [
      ['室内側', 'the room side'],
      ['室内側とフロントの間', 'between the room side and the faceplate'],
      ['フロント', 'the faceplate'],
      ['フロントと室外側の間', 'between the faceplate and the outside'],
      ['室外側', 'the outside'],
      ['室外側と錠箱の後ろ（フロントと反対の側）の間', 'between the outside and the back of the case (opposite the faceplate)'],
      ['錠箱の後ろ（フロントと反対の側）', 'the back of the case (opposite the faceplate)'],
      ['錠箱の後ろ（フロントと反対の側）と室内側の間', 'between the back of the case (opposite the faceplate) and the room side']
    ],
    seen: {
      top: ['いまは真上から見下ろしています。', 'You are looking straight down from above.'],
      high: ['いまは{D}から、真上に近い角度で見下ろしています。', 'You are looking almost straight down from {D}.'],
      down: ['いまは{D}から、斜めに見下ろしています。', 'You are looking down at an angle from {D}.'],
      level: ['いまは{D}から、ほぼ水平に見ています。', 'You are looking from {D}, almost level.'],
      up: ['いまは{D}から、斜めに見上げています。', 'You are looking up at an angle from {D}.']
    },
    // The names read aloud.
    figure: {
      latch: {
        solid: ['錠箱と2本の棒の立体の図（ラッチボルトを強調）', 'A 3D view of the lock case and the two bolts (the latch bolt stands out)'],
        parts: ['ラッチボルトの部品に番号を付けた立体の図', 'A 3D view with numbers on the parts of the latch bolt']
      },
      deadbolt: {
        solid: ['錠箱と2本の棒の立体の図（デッドボルトを強調）', 'A 3D view of the lock case and the two bolts (the deadbolt stands out)'],
        parts: ['デッドボルトの部品に番号を付けた立体の図', 'A 3D view with numbers on the parts of the deadbolt']
      }
    },
    // The direction mark under the solid.
    band: {
      outside: ['室外側', 'Outside'],
      room: ['室内側', 'Room side'],
      near: ['手前が室内側', 'Room side toward you'],
      far: ['奥が室内側', 'Room side away from you']
    },
    parts: {
      latch: {
        case: { name: ['錠箱', 'Lock case'], text: ['扉の中に埋め込まれた箱で、2本の棒と、それを動かす仕組みが入っています。', 'A box set into the door that holds the two bolts and the parts that move them.'] },
        faceplate: { name: ['フロント', 'Faceplate'], text: ['扉の木口に見える金属の板で、2本の棒はここから出入りします。', 'The metal plate you see on the door edge, through which the two bolts move in and out.'] },
        latch: { name: ['ラッチボルト', 'Latch bolt'], text: ['先の片側が斜めになった棒で、扉を閉めるだけで受座の穴に入ります。', 'A bolt with one side of its tip slanted, which goes into the strike opening when you just close the door.'] },
        bevel: { name: ['斜面', 'Bevel'], text: ['扉が閉まるときに進む側（外開きの扉では室内側）を向いた面で、受座の舌に押されるとラッチボルトが引っ込みます。', 'The face that points the way the door moves as it closes (the room side on a door that opens outward); when the strike lip pushes on it, the latch bolt goes in.'] },
        flat: { name: ['平らな面', 'Flat side'], text: ['斜面の反対側にある平らな面で、受座の穴の縁に掛かって、扉が開かないように留めます。', 'The flat face on the other side from the bevel, which catches on the edge of the strike opening and keeps the door from opening.'] },
        spring: { name: ['バネ', 'Spring'], text: ['ラッチボルトを外へ押し出しているバネで、引っ込んだラッチボルトは、このバネの力で元の位置に戻ります。', 'The spring that pushes the latch bolt out; when the latch bolt has been pushed in, this spring brings it back to its place.'] },
        // The other name (角芯) is a sentence of its own, outside the brackets.
        spindle: { name: ['レバー|ハンドルの|軸', 'Lever handle spindle'], text: ['レバーハンドルとつながる四角い軸で、レバーハンドルを操作すると、連動部を通してラッチボルトが引き込まれます。扉や窓などの' + UI.nw('建具（たてぐ）') + 'の資料では、' + UI.nw('角芯（かくしん）') + 'とも呼びます。', 'The square spindle joined to the lever handle; when you operate the lever handle, it pulls the latch bolt in through the linkage.'] },
        linkage: { name: ['連動部|（中は省略）', 'Linkage (inside not shown)'], text: ['軸の動きを棒に伝える部分で、この図では中を省いて箱で描いています。', 'The part that carries the movement of a spindle to a bolt, drawn here as a box without its inside.'] }
      },
      deadbolt: {
        case: { name: ['錠箱', 'Lock case'], text: ['扉の中に埋め込まれた箱で、2本の棒と、それを動かす仕組みが入っています。', 'A box set into the door that holds the two bolts and the parts that move them.'] },
        faceplate: { name: ['フロント', 'Faceplate'], text: ['扉の木口に見える金属の板で、2本の棒はここから出入りします。', 'The metal plate you see on the door edge, through which the two bolts move in and out.'] },
        deadbolt: { name: ['デッドボルト', 'Deadbolt'], text: ['先が四角い棒で、鍵かサムターンで出し入れします。', 'A bolt with a square tip, which a key or the thumbturn moves in and out.'] },
        tip: { name: ['四角い先', 'Square tip'], text: ['斜めの面がなく、最後まで出ると錠箱の中で支えられて、先を押されても引っ込みません。', 'There is no slanted face, and once the bolt is all the way out it is held inside the lock case, so pushing on the tip does not move it back in.'] },
        thumbturn: { name: ['サムターンの|軸', 'Thumbturn spindle'], text: ['サムターンとつながる平たい軸で、サムターンを回すと、連動部を通してデッドボルトが出入りします。', 'The flat spindle joined to the thumbturn; when you turn the thumbturn, it moves the deadbolt in or out through the linkage.'] },
        cylinder: { name: ['シリンダー', 'Cylinder'], text: ['室外側から鍵を差し込む部品で、合う鍵を回すと、サムターンと同じようにデッドボルトが出入りします。', 'The part you put a key into from the outside; turning the correct key moves the deadbolt in or out, just as the thumbturn does.'] },
        linkage: { name: ['連動部|（中は省略）', 'Linkage (inside not shown)'], text: ['軸の動きを棒に伝える部分で、この図では中を省いて箱で描いています。', 'The part that carries the movement of a spindle to a bolt, drawn here as a box without its inside.'] }
      }
    }
  };
  // Lines for the folds of the two tabs (図の見方 and この図で簡単にした所).
  const LEGEND = freeze([
    { swatch: 'case', text: ['破線の四角：錠箱', 'Dashed box: lock case'] },
    { swatch: 'dots', text: ['点々の模様：ラッチボルトの斜面', 'Dots: bevel of the latch bolt'] },
    { swatch: 'axis', text: ['一点鎖線：軸の中心線', 'Chain line: center line of a spindle'] },
    // The hub: not one of the names of cards 2 (the spindle is), so the
    // legend says what the round part round each spindle is.
    { swatch: 'hub-solid', text: ['淡い灰色の丸い筒：軸を受ける部品（ハブ）', 'Pale gray cylinder: the hub, which takes a spindle'] },
    { swatch: 'box', text: ['白い箱：連動部（中は省略）', 'White box: linkage (inside not shown)'] },
    // Seen from nearly straight above the pale parts are left out (FADE).
    { swatch: 'faded', text: ['薄い塗り：もう一方の棒の組（真上に近い向きでは描かない）', 'Pale fill: the parts of the other bolt (left out when seen from nearly straight above)'] },
    // The leader of a number turns dashed when its point is hidden (behind
    // the solid, or behind another part): see badges().
    { swatch: 'leader-hidden', text: ['破線の引き出し線：向こう側にあって見えない所', 'Dashed leader line: a place out of sight, on the far side'] }
  ]);
  const SIMPLIFIED = freeze([
    ['立体の図は外開きの扉の錠で、レバーハンドルとサムターンのつまみの形は描いていない', 'The 3D view shows the lock of a door that opens outward, without the shapes of the lever handle and the thumbturn knob']
  ]);

  // ---- Small helpers.
  const DEG = math.PI / 180, EPS = 1e-9, TOL = 1e-6;
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function unit(a) { const l = math.hypot(a[0], a[1], a[2]); return l > EPS ? [a[0] / l, a[1] / l, a[2] / l] : [0, 0, 0]; }
  function clamp(v, lo, hi) { return math.max(lo, math.min(hi, v)); }
  function r2(v) { return math.round(v * 100) / 100 + 0; }
  function tidy(v) { return math.round(v * 1e9) / 1e9 + 0; }
  function num(v, fallback) { const n = Number(v); return v !== null && v !== undefined && v !== '' && finite(n) ? n : fallback; }

  // ---- Angles: yaw turns round and round (0..360), pitch stays within
  // -30..90 so that up stays up.
  function normalize(angles) {
    const a = angles || {};
    let yaw = num(a.yaw, PRESETS.oblique.yaw);
    const pitch = num(a.pitch, PRESETS.oblique.pitch);
    yaw = tidy(((yaw % 360) + 360) % 360);
    if (yaw >= 360) yaw = 0;
    return { yaw: yaw, pitch: tidy(clamp(pitch, PITCH[0], PITCH[1])) };
  }
  // The shortest turn from one yaw to another, in -180..180.
  function yawDiff(to, from) { return ((((to - from) % 360) + 540) % 360) - 180; }
  // After a drag: a view within 6 degrees (yaw and pitch) of a fixed one becomes it.
  function snap(angles) {
    const a = normalize(angles);
    for (const name of PRESET_IDS) {
      const p = PRESETS[name];
      if (math.abs(yawDiff(a.yaw, p.yaw)) <= TURN.snap && math.abs(a.pitch - p.pitch) <= TURN.snap) return { yaw: p.yaw, pitch: p.pitch };
    }
    return a;
  }
  function presetName(angles) {
    const a = normalize(angles);
    for (const name of PRESET_IDS) {
      const p = PRESETS[name];
      if (math.abs(yawDiff(a.yaw, p.yaw)) < TOL && math.abs(a.pitch - p.pitch) < TOL) return name;
    }
    return 'custom';
  }
  // Any other view: one of eight directions round the solid and the height
  // of the eye ('top' straight above; 'high' 60..90; 'down' 15..60;
  // 'level' -15..15; 'up' -15 and below). For pitch below 90,
  // atan2(v.x, v.z) is the yaw itself.
  function classify(angles) {
    const a = normalize(angles);
    if (a.pitch >= PITCH[1] - TOL) return { dir: null, level: 'top' };
    const dir = math.floor(((a.yaw + 22.5) % 360) / 45) % 8;
    const level = a.pitch >= 60 ? 'high' : a.pitch >= 15 ? 'down' : a.pitch > -15 ? 'level' : 'up';
    return { dir: dir, level: level };
  }

  // The view: v points from the solid to the viewer, r to the right of the
  // screen, u up the screen (r, u, v orthonormal, r x u = v).
  function basis(angles) {
    const a = normalize(angles), y = a.yaw * DEG, p = a.pitch * DEG;
    const sy = math.sin(y), cy = math.cos(y), sp = math.sin(p), cp = math.cos(p);
    return { r: [cy, 0, -sy], u: [-sy * sp, cp, -cy * sp], v: [sy * cp, sp, cy * cp] };
  }
  // A point of the model on the view: [X, Y, depth] (a larger depth is nearer).
  function project(point, angles) {
    const b = angles && angles.r ? angles : basis(angles);
    const q = [point[0] - CENTER[0], point[1] - CENTER[1], point[2] - CENTER[2]];
    return [FRAME.cx + FRAME.scale * dot(q, b.r), FRAME.cy - FRAME.scale * dot(q, b.u), dot(q, b.v)];
  }

  // ---- The shapes (teaching values). The values shared with the 2D
  // figures (how far the bolts come out, their thickness, the faceplate)
  // come from LatchCore.MODEL.
  const CASE = freeze({ min: [-1.56, -1.30, -0.25], max: [-0.11, 1.30, 0.25] });
  const SHAPE = freeze({
    faceplate: { y: 1.5, z: 0.31 },
    screws: { y: [1.40, -1.40], r: 0.06, sides: 12 },
    // The heights of the two bolts (2026-12-24): the deadbolt about a fifth
    // of the height of the case (0.52 of 2.60), so that it reads as a plate
    // and not as a tall square bar, and the latch bolt a little lower
    // still (0.46). How far they come out, their thickness (all that is
    // seen from straight above) and the centers at the heights of the
    // spindles stay as they were.
    latch: { y: [0.37, 0.83] },
    tail: { min: [-0.60, 0.51, -0.09], max: [-0.11, 0.69, 0.09] },
    spring: { x: [-0.58, -0.15], y: 0.60, r: 0.14, turns: 5, steps: 16 },
    linkUp: { min: [-0.86, 0.36, -0.18], max: [-0.62, 0.84, 0.18] },
    linkDown: { min: [-0.86, -0.84, -0.18], max: [-0.62, -0.36, 0.18] },
    hub: { x: -1.15, r: 0.26, z: [-0.25, 0.25], sides: 20 },
    lever: { y: 0.60, hole: 0.16, size: 0.14, z: 0.50 },
    thumbturn: { y: -0.60, slot: [0.26, 0.08], size: [0.24, 0.07], z: 0.50 },
    deadbolt: { y: [-0.86, -0.34], inner: -0.60 },
    cylinder: { r: 0.22, z: [-0.50, -0.25], sides: 16, keyway: [0.04, 0.22] },
    axis: 0.62
  });
  // The pieces in a fixed order (it settles ties in the order of drawing).
  const PIECE_IDS = freeze(['case-back', 'case-outside', 'case-bottom', 'case-top', 'case-room', 'faceplate',
    'latch-bolt', 'latch-tail', 'link-latch', 'hub-lever', 'spindle-lever-out', 'spindle-lever-room',
    'deadbolt', 'deadbolt-inner', 'link-deadbolt', 'hub-thumbturn', 'spindle-thumbturn', 'cylinder']);
  // The materials with a metal finish (five gradients each).
  const METALS = freeze(['latch', 'deadbolt', 'faceplate', 'hub', 'spindle', 'cylinder']);

  function face(name, points, normal, extra) { return assign({ name: name, points: points, normal: normal }, extra || {}); }
  function boxFaces(min, max, omit, rename) {
    const x0 = min[0], y0 = min[1], z0 = min[2], x1 = max[0], y1 = max[1], z1 = max[2];
    const all = [
      face('px', [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], [1, 0, 0]),
      face('nx', [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0]),
      face('py', [[x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]], [0, 1, 0]),
      face('ny', [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0]),
      face('pz', [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1]),
      face('nz', [[x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0]], [0, 0, -1])
    ];
    return all.filter(function (f) { return (omit || []).indexOf(f.name) < 0; }).map(function (f) {
      if (rename && rename[f.name]) f.name = rename[f.name];
      return f;
    });
  }
  // A prism along y from a section in (x, z); each vertex carries the name
  // of the side that starts at it. Sides named in omit are left out (they
  // lie flat against the faceplate).
  function prismY(section, y0, y1, omit) {
    const cx = section.reduce(function (s, p) { return s + p.x; }, 0) / section.length;
    const cz = section.reduce(function (s, p) { return s + p.z; }, 0) / section.length;
    const faces = [
      face('py', section.map(function (p) { return [p.x, y1, p.z]; }), [0, 1, 0]),
      face('ny', section.map(function (p) { return [p.x, y0, p.z]; }).reverse(), [0, -1, 0])
    ];
    section.forEach(function (a, i) {
      if ((omit || []).indexOf(a.name) >= 0) return;
      const b = section[(i + 1) % section.length];
      let nx = b.z - a.z, nz = -(b.x - a.x);
      if (nx * ((a.x + b.x) / 2 - cx) + nz * ((a.z + b.z) / 2 - cz) < 0) { nx = -nx; nz = -nz; }
      faces.push(face(a.name, [[a.x, y0, a.z], [b.x, y0, b.z], [b.x, y1, b.z], [a.x, y1, a.z]], unit([nx, 0, nz])));
    });
    return faces;
  }
  // Keep the part of a section with x >= minX (one edge of a convex polygon).
  function clipX(section, minX) {
    const out = [];
    section.forEach(function (a, i) {
      const b = section[(i + 1) % section.length], ina = a.x >= minX - EPS, inb = b.x >= minX - EPS;
      if (ina) out.push(a);
      if (ina !== inb) {
        const t = (minX - a.x) / (b.x - a.x);
        out.push({ x: minX, z: a.z + (b.z - a.z) * t, name: ina ? 'back' : a.name });
      }
    });
    return out;
  }
  // A section without sides of no length (two corners at one place): such a
  // side would be a face of no area, with no way to say which way it faces.
  // The corner that starts the side is the one left out, so the side after
  // it keeps its name.
  function trim(section) {
    return section.filter(function (a, i) {
      const b = section[(i + 1) % section.length];
      return math.abs(b.x - a.x) > EPS || math.abs(b.z - a.z) > EPS;
    });
  }
  // A rectangle (w across, h up) round a point, turned by degrees: its
  // corners counterclockwise, starting at the lower right.
  function rect2(at, w, h, degrees) {
    const c = math.cos(degrees * DEG), s = math.sin(degrees * DEG);
    return [[w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2], [-w / 2, -h / 2]].map(function (p) {
      return [at[0] + p[0] * c - p[1] * s, at[1] + p[0] * s + p[1] * c];
    });
  }
  // A prism along z from a rectangle: the sides px, py, nx, ny (before the
  // turn) and the ends pz, nz.
  function prismZ(section, degrees, z0, z1) {
    const c = math.cos(degrees * DEG), s = math.sin(degrees * DEG);
    const names = ['px', 'py', 'nx', 'ny'], normals = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    const faces = section.map(function (p, k) {
      const q = section[(k + 1) % section.length], n = normals[k];
      return face(names[k], [[p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [p[0], p[1], z1]], [tidy(n[0] * c - n[1] * s), tidy(n[0] * s + n[1] * c), 0]);
    });
    faces.push(face('pz', section.map(function (p) { return [p[0], p[1], z1]; }), [0, 0, 1]));
    faces.push(face('nz', section.map(function (p) { return [p[0], p[1], z0]; }).reverse(), [0, 0, -1]));
    return faces;
  }
  // A cylinder along z: the walls of its hole first (their faces turned into
  // the hole), then its outer walls, then its two ends (with the hole open).
  function cylinderFaces(at, r, sides, z0, z1, hole) {
    const ring = [];
    for (let k = 0; k < sides; k += 1) {
      const a = 2 * math.PI * k / sides;
      ring.push([at[0] + r * math.cos(a), at[1] + r * math.sin(a)]);
    }
    const faces = [];
    if (hole) {
      const hx = hole.reduce(function (s, p) { return s + p[0]; }, 0) / hole.length, hy = hole.reduce(function (s, p) { return s + p[1]; }, 0) / hole.length;
      hole.forEach(function (p, k) {
        const q = hole[(k + 1) % hole.length];
        let nx = q[1] - p[1], ny = -(q[0] - p[0]);
        if (nx * (hx - (p[0] + q[0]) / 2) + ny * (hy - (p[1] + q[1]) / 2) < 0) { nx = -nx; ny = -ny; }
        faces.push(face('hole-' + k, [[p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [p[0], p[1], z1]], unit([nx, ny, 0]), { role: 'hole' }));
      });
    }
    ring.forEach(function (p, k) {
      const q = ring[(k + 1) % sides], m = 2 * math.PI * (k + 0.5) / sides;
      faces.push(face('wall-' + k, [[p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [p[0], p[1], z1]], [math.cos(m), math.sin(m), 0], { role: 'wall', k: k }));
    });
    const holes = function (z) { return hole ? [hole.map(function (p) { return [p[0], p[1], z]; })] : []; };
    faces.push(face('cap-nz', ring.map(function (p) { return [p[0], p[1], z0]; }), [0, 0, -1], { role: 'cap', holes: holes(z0) }));
    faces.push(face('cap-pz', ring.map(function (p) { return [p[0], p[1], z1]; }), [0, 0, 1], { role: 'cap', holes: holes(z1) }));
    return faces;
  }
  function bounds(points) {
    const min = [INF, INF, INF], max = [-INF, -INF, -INF];
    points.forEach(function (p) { for (let k = 0; k < 3; k += 1) { if (p[k] < min[k]) min[k] = p[k]; if (p[k] > max[k]) max[k] = p[k]; } });
    return { min: min.map(tidy), max: max.map(tidy) };
  }
  function uniquePoints(faces) {
    const seen = new Set(), out = [];
    faces.forEach(function (f) {
      f.points.forEach(function (p) {
        const key = p.map(r2).join(',');
        if (!seen.has(key)) { seen.add(key); out.push(p); }
      });
    });
    return out;
  }
  // group: 'latch' (the latch bolt and what moves it), 'deadbolt', or
  // 'common' (the case, the faceplate, its screws and the center lines).
  function makePiece(id, group, material, faces, extra) {
    const x = extra || {};
    // A cylinder's outline comes from its two rims (the hole lies inside).
    const verts = x.verts || uniquePoints(x.kind === 'cylinder' ? faces.filter(function (f) { return f.role === 'cap'; }) : faces);
    return assign({ id: id, group: group, material: material, kind: 'solid', faces: faces, verts: verts, bbox: bounds(verts) }, x);
  }

  const PIECE_CACHE = new Map();
  // Every piece of the solid. state: swing ('out' as drawn; 'in' turns the
  // bevel and the flat side the other way in z), latchOut and deadboltOut
  // (0..1, how far the bolts are out; 1 as drawn), lever and thumbturn (the
  // turn of the two spindles, in degrees; 0 as drawn). The later part of
  // the tabs uses the 2D figures, so only the first values are drawn there.
  function pieces(state) {
    const s = state || {};
    const swing = s.swing === 'in' ? 'in' : 'out';
    const latchOut = clamp(num(s.latchOut, 1), 0, 1), deadboltOut = clamp(num(s.deadboltOut, 1), 0, 1);
    const lever = num(s.lever, 0), thumb = num(s.thumbturn, 0);
    const key = [swing, latchOut, deadboltOut, lever, thumb].join('|');
    if (PIECE_CACHE.has(key)) return PIECE_CACHE.get(key);
    const M = C.MODEL, list = [];
    const fp = M.faceplate;
    // The case: five faces without thickness (the faceplate closes the sixth).
    const c0 = CASE.min, c1 = CASE.max;
    const wall = function (id, points, normal) { list.push(makePiece(id, 'common', 'case', [face('wall', points, normal)], { kind: 'case', side: normal[2] > 0 ? 'room' : normal[2] < 0 ? 'outside' : undefined })); };
    wall('case-back', [[c0[0], c0[1], c0[2]], [c0[0], c0[1], c1[2]], [c0[0], c1[1], c1[2]], [c0[0], c1[1], c0[2]]], [-1, 0, 0]);
    wall('case-outside', [[c0[0], c0[1], c0[2]], [c0[0], c1[1], c0[2]], [c1[0], c1[1], c0[2]], [c1[0], c0[1], c0[2]]], [0, 0, -1]);
    wall('case-bottom', [[c0[0], c0[1], c0[2]], [c1[0], c0[1], c0[2]], [c1[0], c0[1], c1[2]], [c0[0], c0[1], c1[2]]], [0, -1, 0]);
    wall('case-top', [[c0[0], c1[1], c0[2]], [c0[0], c1[1], c1[2]], [c1[0], c1[1], c1[2]], [c1[0], c1[1], c0[2]]], [0, 1, 0]);
    wall('case-room', [[c0[0], c0[1], c1[2]], [c1[0], c0[1], c1[2]], [c1[0], c1[1], c1[2]], [c0[0], c1[1], c1[2]]], [0, 0, 1]);
    list.push(makePiece('faceplate', 'common', 'faceplate', boxFaces([-fp, -SHAPE.faceplate.y, -SHAPE.faceplate.z], [0, SHAPE.faceplate.y, SHAPE.faceplate.z])));
    // The latch bolt outside the faceplate: a section in (x, z) whose tip is
    // cut at a slant across the whole thickness on the side the door closes
    // toward (the room for a door that opens outward). The flat side is the
    // other one. The bevel starts at the face of the faceplate (MODEL.bevel
    // is as long as MODEL.latchOut), so the section is a triangle: the flat
    // side, the bevel, and the back that lies against the faceplate. (Were
    // the bevel shorter, a fourth side named 'side' would run from the
    // faceplate to where the bevel starts; trim() leaves it out at no
    // length.) The part inside the faceplate is not drawn.
    const sign = swing === 'in' ? -1 : 1, t = M.latchThick / 2, out = M.latchOut;
    let section = trim([{ x: 0, z: -sign * t, name: 'flat' }, { x: out, z: -sign * t, name: 'bevel' }, { x: out - M.bevel, z: sign * t, name: 'side' }, { x: 0, z: sign * t, name: 'back' }]);
    const pulled = out * (1 - latchOut);
    if (pulled > 0) section = trim(clipX(section.map(function (p) { return { x: p.x - pulled, z: p.z, name: p.name }; }), 0));
    if (section.length >= 3) list.push(makePiece('latch-bolt', 'latch', 'latch', prismY(section, SHAPE.latch.y[0], SHAPE.latch.y[1], ['back'])));
    // The tail of the latch bolt with its spring (one piece: the coil is
    // drawn in two halves, behind and in front of the tail).
    const sp = SHAPE.spring, right = sp.x[1] - 0.25 * (1 - latchOut), coil = [];
    const steps = sp.turns * sp.steps;
    for (let i = 0; i <= steps; i += 1) {
      const a = 2 * math.PI * i / sp.steps;
      coil.push([sp.x[0] + (right - sp.x[0]) * i / steps, sp.y + sp.r * math.cos(a), sp.r * math.sin(a)]);
    }
    const tailFaces = boxFaces(SHAPE.tail.min, SHAPE.tail.max, ['px']);
    const shell = [];
    for (let k = 0; k < 12; k += 1) {
      const a = 2 * math.PI * k / 12;
      [sp.x[0], right].forEach(function (x) { shell.push([x, sp.y + sp.r * math.cos(a), sp.r * math.sin(a)]); });
    }
    list.push(makePiece('latch-tail', 'latch', 'latch', tailFaces, { kind: 'spring', coil: coil, axis: [sp.y, 0], verts: uniquePoints(tailFaces).concat(shell) }));
    list.push(makePiece('link-latch', 'latch', 'linkage', boxFaces(SHAPE.linkUp.min, SHAPE.linkUp.max)));
    // The part with the square hole of the lever handle spindle, and the
    // spindle on both faces of the case (to the faces of the door).
    const hub = SHAPE.hub, lv = SHAPE.lever;
    list.push(makePiece('hub-lever', 'latch', 'hub', cylinderFaces([hub.x, lv.y], hub.r, hub.sides, hub.z[0], hub.z[1], rect2([hub.x, lv.y], lv.hole, lv.hole, lever)), { kind: 'cylinder' }));
    const leverSection = rect2([hub.x, lv.y], lv.size, lv.size, lever);
    list.push(makePiece('spindle-lever-out', 'latch', 'spindle', prismZ(leverSection, lever, -lv.z, hub.z[0]), { side: 'outside' }));
    list.push(makePiece('spindle-lever-room', 'latch', 'spindle', prismZ(leverSection, lever, hub.z[1], lv.z), { side: 'room' }));
    // The deadbolt: square at the tip, outside and inside the faceplate.
    const db = SHAPE.deadbolt, dt = M.deadboltThick / 2;
    if (deadboltOut > 0) list.push(makePiece('deadbolt', 'deadbolt', 'deadbolt', boxFaces([0, db.y[0], -dt], [M.deadboltOut * deadboltOut, db.y[1], dt], ['nx'], { px: 'tip' })));
    list.push(makePiece('deadbolt-inner', 'deadbolt', 'deadbolt', boxFaces([db.inner, db.y[0], -dt], [-fp, db.y[1], dt], ['px'])));
    list.push(makePiece('link-deadbolt', 'deadbolt', 'linkage', boxFaces(SHAPE.linkDown.min, SHAPE.linkDown.max)));
    // The part with the long hole of the thumbturn spindle, the flat
    // spindle on the room side, and the cylinder on the outside.
    const tt = SHAPE.thumbturn;
    list.push(makePiece('hub-thumbturn', 'deadbolt', 'hub', cylinderFaces([hub.x, tt.y], hub.r, hub.sides, hub.z[0], hub.z[1], rect2([hub.x, tt.y], tt.slot[0], tt.slot[1], thumb)), { kind: 'cylinder' }));
    list.push(makePiece('spindle-thumbturn', 'deadbolt', 'spindle', prismZ(rect2([hub.x, tt.y], tt.size[0], tt.size[1], thumb), thumb, hub.z[1], tt.z), { side: 'room' }));
    const cy = SHAPE.cylinder;
    list.push(makePiece('cylinder', 'deadbolt', 'cylinder', cylinderFaces([hub.x, tt.y], cy.r, cy.sides, cy.z[0], cy.z[1], null), { kind: 'cylinder', side: 'outside' }));
    const sorted = freeze(PIECE_IDS.map(function (id) { return list.find(function (p) { return p.id === id; }); }).filter(Boolean));
    PIECE_CACHE.set(key, sorted);
    return sorted;
  }

  // The twelve edges of the case, each with the faces it belongs to (null:
  // the side the faceplate closes, which faces +x).
  const CASE_EDGES = (function () {
    const x0 = CASE.min[0], y0 = CASE.min[1], z0 = CASE.min[2], x1 = CASE.max[0], y1 = CASE.max[1], z1 = CASE.max[2];
    const list = [];
    [[y1, z1, 'case-top', 'case-room'], [y1, z0, 'case-top', 'case-outside'], [y0, z1, 'case-bottom', 'case-room'], [y0, z0, 'case-bottom', 'case-outside']]
      .forEach(function (e) { list.push({ a: [x0, e[0], e[1]], b: [x1, e[0], e[1]], walls: [e[2], e[3]] }); });
    [[x0, z1, 'case-back', 'case-room'], [x0, z0, 'case-back', 'case-outside'], [x1, z1, null, 'case-room'], [x1, z0, null, 'case-outside']]
      .forEach(function (e) { list.push({ a: [e[0], y0, e[1]], b: [e[0], y1, e[1]], walls: [e[2], e[3]] }); });
    [[x0, y1, 'case-back', 'case-top'], [x0, y0, 'case-back', 'case-bottom'], [x1, y1, null, 'case-top'], [x1, y0, null, 'case-bottom']]
      .forEach(function (e) { list.push({ a: [e[0], e[1], z0], b: [e[0], e[1], z1], walls: [e[2], e[3]] }); });
    return freeze(list);
  }());
  const WALL_NORMAL = freeze({ 'case-back': [-1, 0, 0], 'case-outside': [0, 0, -1], 'case-bottom': [0, -1, 0], 'case-top': [0, 1, 0], 'case-room': [0, 0, 1] });

  // ---- The order of drawing. Two pieces whose outlines on the screen
  // overlap are told apart by a plane between their boxes (x, y or z; the
  // one most across the view); the piece on the viewer's side of it is
  // drawn later. A sort over these pairs gives the order (ties by the
  // fixed order); a cycle is an error.
  function hull2(points) {
    const p = points.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    if (p.length < 3) return p;
    const turn = function (o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); };
    const lower = [], upper = [];
    p.forEach(function (q) { while (lower.length >= 2 && turn(lower[lower.length - 2], lower[lower.length - 1], q) <= 1e-12) lower.pop(); lower.push(q); });
    for (let i = p.length - 1; i >= 0; i -= 1) { const q = p[i]; while (upper.length >= 2 && turn(upper[upper.length - 2], upper[upper.length - 1], q) <= 1e-12) upper.pop(); upper.push(q); }
    lower.pop(); upper.pop();
    return lower.concat(upper);
  }
  function box2(points) {
    let x0 = INF, y0 = INF, x1 = -INF, y1 = -INF;
    points.forEach(function (p) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; });
    return [x0, y0, x1, y1];
  }
  // A convex outline on the screen with the normals of its edges and its
  // own extent along each, so that a test of two outlines projects only
  // the other one.
  function outline2(points) {
    const h = hull2(points);
    return { pts: h, axes: null, box: box2(h) };
  }
  function axesOf(o) {
    if (o.axes) return o.axes;
    const h = o.pts, n = h.length, axes = [];
    for (let i = 0; i < n; i += 1) {
      const p = h[i], q = h[(i + 1) % n];
      let nx = q[1] - p[1], ny = p[0] - q[0];
      const l = math.hypot(nx, ny);
      if (l < 1e-12) continue;
      nx /= l; ny /= l;
      let lo = INF, hi = -INF;
      for (const s of h) { const d = s[0] * nx + s[1] * ny; if (d < lo) lo = d; if (d > hi) hi = d; }
      axes.push([nx, ny, lo, hi]);
    }
    o.axes = axes;
    return axes;
  }
  function apart(a, b) {
    for (const ax of axesOf(a)) {
      let lo = INF, hi = -INF;
      for (const s of b.pts) { const d = s[0] * ax[0] + s[1] * ax[1]; if (d < lo) lo = d; if (d > hi) hi = d; }
      if (ax[3] <= lo + TOL || hi <= ax[2] + TOL) return true;
    }
    return false;
  }
  // Two convex outlines (lists of points, or outlines) overlap; touching
  // along an edge does not count.
  function overlap2(a, b) {
    const p = isArray(a) ? outline2(a) : a, q = isArray(b) ? outline2(b) : b;
    return !(apart(p, q) || apart(q, p));
  }
  // 1: a is drawn first (b is nearer), -1: b first, 0: no rule (seen edge on).
  function nearer(a, b, v, ids) {
    let best = -1, size = -1, bPlus = false;
    for (let k = 0; k < 3; k += 1) {
      let side = 0;
      if (a.max[k] <= b.min[k] + EPS) side = 1;
      else if (b.max[k] <= a.min[k] + EPS) side = -1;
      if (!side) continue;
      if (math.abs(v[k]) > size) { size = math.abs(v[k]); best = k; bPlus = side === 1; }
    }
    if (best < 0) throw new Error('No plane parts the pieces ' + ids + '.');
    if (size < 1e-12) return 0;
    return bPlus === (v[best] > 0) ? 1 : -1;
  }
  function order(list, angles) {
    const b = angles && angles.r ? angles : basis(angles), n = list.length;
    const shapes = list.map(function (p) {
      const r = b.r, u = b.u;
      return outline2(p.verts.map(function (q) { return [q[0] * r[0] + q[1] * r[1] + q[2] * r[2], -(q[0] * u[0] + q[1] * u[1] + q[2] * u[2])]; }));
    });
    const after = list.map(function () { return []; }), indeg = list.map(function () { return 0; });
    // The far faces of the case go before every piece inside it and the
    // near faces after, whether or not they overlap on the screen.
    const inside = list.map(function (p) {
      return p.kind !== 'case' && p.bbox.min.every(function (v, k) { return v >= CASE.min[k] - EPS; }) && p.bbox.max.every(function (v, k) { return v <= CASE.max[k] + EPS; });
    });
    list.forEach(function (w, i) {
      if (w.kind !== 'case') return;
      const nv = dot(w.faces[0].normal, b.v);
      if (math.abs(nv) <= EPS) return;
      list.forEach(function (p, j) {
        if (!inside[j]) return;
        const x = nv < 0 ? i : j, y = nv < 0 ? j : i;
        after[x].push(y); indeg[y] += 1;
      });
    });
    for (let i = 0; i < n; i += 1) {
      for (let j = i + 1; j < n; j += 1) {
        const p = shapes[i].box, q = shapes[j].box;
        if (p[2] <= q[0] + TOL || q[2] <= p[0] + TOL || p[3] <= q[1] + TOL || q[3] <= p[1] + TOL) continue;
        if (!overlap2(shapes[i], shapes[j])) continue;
        const first = nearer(list[i].bbox, list[j].bbox, b.v, list[i].id + ' and ' + list[j].id);
        if (!first) continue;
        const x = first > 0 ? i : j, y = first > 0 ? j : i;
        after[x].push(y); indeg[y] += 1;
      }
    }
    const done = list.map(function () { return false; }), out = [];
    for (let k = 0; k < n; k += 1) {
      let pick = -1;
      for (let i = 0; i < n; i += 1) if (!done[i] && indeg[i] === 0) { pick = i; break; }
      if (pick < 0) throw new Error('The pieces form a cycle and cannot be ordered.');
      done[pick] = true; out.push(list[pick]);
      after[pick].forEach(function (j) { indeg[j] -= 1; });
    }
    return out;
  }

  // ---- The parts named in the cards 2. pieces: the pieces it marks (faces:
  // only these faces of them); view: the view that shows it best; key: the
  // face it is seen on (with points on it, or the middle of the face) and
  // more: other places for the end of its leader line. clear: the small
  // end of a spindle, which the leaders of the other parts keep off (a
  // line that runs over it reads as pointing at it).
  // A point on the bevel of the latch bolt as drawn (swing 'out'), at a
  // height y: part 0 is where the bevel starts (at the faceplate, on the
  // room side), 1 is the tip (on the flat side). From MODEL, so that the
  // marks stay on the face when the shape of the latch bolt changes.
  function onBevel(part, y) {
    const M = C.MODEL, t = M.latchThick / 2;
    return [tidy(M.latchOut - M.bevel * (1 - part)), y, tidy(t - 2 * t * part)];
  }
  const PARTS = freeze({
    latch: [
      { id: 'case', num: 1, view: [30, 30], edges: true,
        key: [{ piece: 'case-room', face: 'wall', at: [-1.40, 1.10, 0.25] }, { piece: 'case-room', face: 'wall', at: [-1.40, -1.10, 0.25] }],
        more: [{ piece: 'case-top', face: 'wall', at: [-0.95, 1.30, 0] }, { piece: 'case-outside', face: 'wall', at: [-1.40, 1.10, -0.25] }, { piece: 'case-back', face: 'wall', at: [-1.56, 1.05, 0] }, { piece: 'case-bottom', face: 'wall', at: [-0.95, -1.30, 0] }] },
      { id: 'faceplate', num: 2, view: [60, 20], pieces: ['faceplate'],
        key: [{ piece: 'faceplate', face: 'px', at: [0, 1.22, 0.16] }, { piece: 'faceplate', face: 'px', at: [0, -1.22, -0.16] }],
        more: [{ piece: 'faceplate', face: 'pz', at: [-0.055, 1.20, 0.31] }, { piece: 'faceplate', face: 'nz', at: [-0.055, 1.20, -0.31] }, { piece: 'faceplate', face: 'py', at: [-0.055, 1.50, 0] }, { piece: 'faceplate', face: 'nx', at: [-0.11, 1.20, 0] }] },
      // Seen level from the room side, the bevel is the one face of the latch
      // bolt that shows (the top is edge on, the flat side is turned away):
      // the line of the latch bolt then ends on the bevel, lower than the
      // point of the bevel itself. Its points on the flat side and on the
      // bevel are nearer the tip than the faceplate, which hides the half
      // next to it when seen from the side of the lock case.
      { id: 'latch', num: 3, view: [30, 30], pieces: ['latch-bolt', 'latch-tail'],
        key: [{ piece: 'latch-bolt', face: 'py' }],
        more: [{ piece: 'latch-bolt', face: 'flat', at: [tidy(C.MODEL.latchOut * 0.65), 0.60, tidy(-C.MODEL.latchThick / 2)] }, { piece: 'latch-bolt', face: 'bevel', at: onBevel(0.65, 0.60) }, { piece: 'latch-bolt', face: 'ny' }] },
      // The bevel is marked high on its face and the flat side low on its
      // face, so that their numbers run 4, 5 down the column (each in the
      // middle of its face, between the faceplate and the tip). Seen from
      // the side of the lock case, the faceplate hides the half of the latch
      // bolt next to it: the line then ends near the tip, which still shows.
      { id: 'bevel', num: 4, view: [30, 30], pieces: ['latch-bolt'], faces: ['bevel'],
        key: [{ piece: 'latch-bolt', face: 'bevel', at: onBevel(0.5, 0.76) }], more: [{ piece: 'latch-bolt', face: 'bevel', at: onBevel(0.9, 0.76) }] },
      { id: 'flat', num: 5, view: [150, 25], pieces: ['latch-bolt'], faces: ['flat'],
        key: [{ piece: 'latch-bolt', face: 'flat', at: [tidy(C.MODEL.latchOut * 0.5), 0.42, tidy(-C.MODEL.latchThick / 2)] }],
        more: [{ piece: 'latch-bolt', face: 'flat', at: [tidy(C.MODEL.latchOut * 0.9), 0.42, tidy(-C.MODEL.latchThick / 2)] }] },
      { id: 'spring', num: 6, view: [0, 15], coil: true, key: [{ piece: 'latch-tail', face: 'coil' }] },
      // The spindle alone is marked, not the hub it goes through (the round
      // part in the lock case, named in the legend): a learner would take
      // the large cylinder for the spindle. A leader may still end at the
      // middle of a cap of the hub, where the spindle goes in.
      { id: 'spindle', num: 7, view: [-30, 20], pieces: ['spindle-lever-room', 'spindle-lever-out'], clear: ['spindle-lever-room', 'spindle-lever-out'],
        key: [{ piece: 'spindle-lever-room', face: 'pz' }],
        more: [{ piece: 'spindle-lever-out', face: 'nz' }, { piece: 'hub-lever', face: 'cap-pz', at: [-1.15, 0.82, 0.25] }, { piece: 'hub-lever', face: 'cap-nz', at: [-1.15, 0.82, -0.25] }, { piece: 'spindle-lever-room', face: 'py' }, { piece: 'spindle-lever-out', face: 'py' }] },
      { id: 'linkage', num: 8, view: [0, 15], pieces: ['link-latch'],
        key: [{ piece: 'link-latch', face: 'pz' }], more: [{ piece: 'link-latch', face: 'py' }, { piece: 'link-latch', face: 'nz' }, { piece: 'link-latch', face: 'nx' }, { piece: 'link-latch', face: 'ny' }] }
    ],
    deadbolt: [
      { id: 'case', num: 1, view: [30, 30], edges: true,
        key: [{ piece: 'case-room', face: 'wall', at: [-1.40, 1.10, 0.25] }, { piece: 'case-room', face: 'wall', at: [-1.40, -1.10, 0.25] }],
        more: [{ piece: 'case-top', face: 'wall', at: [-0.95, 1.30, 0] }, { piece: 'case-outside', face: 'wall', at: [-1.40, 1.10, -0.25] }, { piece: 'case-back', face: 'wall', at: [-1.56, 1.05, 0] }, { piece: 'case-bottom', face: 'wall', at: [-0.95, -1.30, 0] }] },
      { id: 'faceplate', num: 2, view: [60, 20], pieces: ['faceplate'],
        key: [{ piece: 'faceplate', face: 'px', at: [0, 1.22, 0.16] }, { piece: 'faceplate', face: 'px', at: [0, -1.22, -0.16] }],
        more: [{ piece: 'faceplate', face: 'pz', at: [-0.055, 1.20, 0.31] }, { piece: 'faceplate', face: 'nz', at: [-0.055, 1.20, -0.31] }, { piece: 'faceplate', face: 'py', at: [-0.055, 1.50, 0] }, { piece: 'faceplate', face: 'nx', at: [-0.11, 1.20, 0] }] },
      { id: 'deadbolt', num: 3, view: [30, 30], pieces: ['deadbolt', 'deadbolt-inner'],
        key: [{ piece: 'deadbolt', face: 'py' }], more: [{ piece: 'deadbolt', face: 'pz' }, { piece: 'deadbolt', face: 'nz' }, { piece: 'deadbolt', face: 'ny' }, { piece: 'deadbolt', face: 'tip' }] },
      { id: 'tip', num: 4, view: [60, 20], pieces: ['deadbolt'], faces: ['tip'], key: [{ piece: 'deadbolt', face: 'tip' }] },
      { id: 'thumbturn', num: 5, view: [-30, 20], pieces: ['spindle-thumbturn'], clear: ['spindle-thumbturn'],
        key: [{ piece: 'spindle-thumbturn', face: 'pz' }],
        more: [{ piece: 'hub-thumbturn', face: 'cap-pz', at: [-1.15, -0.84, 0.25] }, { piece: 'hub-thumbturn', face: 'cap-nz', at: [-1.15, -0.84, -0.25] }, { piece: 'spindle-thumbturn', face: 'py' }, { piece: 'spindle-thumbturn', face: 'px' }] },
      { id: 'cylinder', num: 6, view: [210, 20], pieces: ['cylinder'],
        key: [{ piece: 'cylinder', face: 'cap-nz', at: [-1.15, -0.44, -0.50] }],
        more: [{ piece: 'cylinder', face: 'wall-4' }, { piece: 'cylinder', face: 'wall-3' }, { piece: 'cylinder', face: 'wall-12' }, { piece: 'cylinder', face: 'wall-0' }, { piece: 'cylinder', face: 'wall-8' }] },
      { id: 'linkage', num: 7, view: [0, 15], pieces: ['link-deadbolt'],
        key: [{ piece: 'link-deadbolt', face: 'pz' }], more: [{ piece: 'link-deadbolt', face: 'ny' }, { piece: 'link-deadbolt', face: 'nz' }, { piece: 'link-deadbolt', face: 'nx' }, { piece: 'link-deadbolt', face: 'py' }] }
    ]
  });
  function partSpec(tab, part) { return (PARTS[tab] || []).find(function (p) { return p.id === part; }) || null; }
  function bestView(part, tab) {
    const spec = partSpec(tab === 'deadbolt' ? 'deadbolt' : 'latch', part);
    if (!spec) throw new RangeError('Unknown part: ' + part);
    return normalize({ yaw: spec.view[0], pitch: spec.view[1] });
  }

  // ---- What a card draws, from its state.
  const CARDS = freeze({ L1: ['latch', 'solid'], L2: ['latch', 'parts'], D1: ['deadbolt', 'solid'], D2: ['deadbolt', 'parts'] });
  function settle(state) {
    const s = state || {};
    const card = CARDS[s.card] ? s.card : null;
    const tab = card ? CARDS[card][0] : s.tab === 'deadbolt' ? 'deadbolt' : 'latch';
    const kind = card ? CARDS[card][1] : s.kind === 'parts' ? 'parts' : 'solid';
    const a = normalize(s);
    const width = num(s.width, 0) > 0 ? num(s.width, 0) : 300;
    return {
      card: (tab === 'latch' ? 'L' : 'D') + (kind === 'parts' ? '2' : '1'), tab: tab, kind: kind,
      yaw: a.yaw, pitch: a.pitch,
      pick: kind === 'parts' && s.pick && partSpec(tab, s.pick) ? s.pick : null,
      lang: s.lang === 'en' ? 'en' : 'ja', width: width,
      prefix: typeof s.prefix === 'string' && /^[a-z][a-z0-9-]*$/.test(s.prefix) ? s.prefix : 'solid-figure',
      swing: s.swing === 'in' ? 'in' : 'out', latchOut: s.latchOut, deadboltOut: s.deadboltOut, lever: s.lever, thumbturn: s.thumbturn,
      columns: s.columns && typeof s.columns === 'object' ? s.columns : null, dragging: Boolean(s.dragging),
      // How much larger cards 1 draw the solid (1 to ZOOM.top; see ZOOM).
      zoom: kind === 'solid' ? clamp(num(s.zoom, 1), 1, ZOOM.top) : 1
    };
  }
  // The largest size at which every vertex of the solid (and the center
  // lines) stays 12 units inside the left and right edges of the view, and
  // 4 inside its top and the top of the band: a size on the way to or from
  // 「真上から」 never takes the solid out of its frame, whatever view the
  // turn passes through (never less than the usual size).
  function fitZoom(b, list) {
    let most = Infinity;
    const room = { left: FRAME.cx - ZOOM.edge, right: VIEW.w - ZOOM.edge - FRAME.cx, up: FRAME.cy - ZOOM.rim, down: VIEW.h - FRAME.band - ZOOM.rim - FRAME.cy };
    const fit = function (p) {
      const q0 = p[0] - CENTER[0], q1 = p[1] - CENTER[1], q2 = p[2] - CENTER[2];
      const x = q0 * b.r[0] + q1 * b.r[1] + q2 * b.r[2], y = -(q0 * b.u[0] + q1 * b.u[1] + q2 * b.u[2]);
      if (x > EPS) most = math.min(most, room.right / x); else if (x < -EPS) most = math.min(most, room.left / -x);
      if (y > EPS) most = math.min(most, room.down / y); else if (y < -EPS) most = math.min(most, room.up / -y);
    };
    list.forEach(function (piece) { piece.verts.forEach(fit); if (piece.coil) piece.coil.forEach(fit); });
    [SHAPE.lever.y, SHAPE.thumbturn.y].forEach(function (y) { fit([SHAPE.hub.x, y, -SHAPE.axis]); fit([SHAPE.hub.x, y, SHAPE.axis]); });
    return math.max(1, most / FRAME.scale);
  }
  // The size cards 1 settle at in a view: larger only straight from above.
  function zoomOf(state) {
    const st = settle(state);
    return st.kind === 'solid' && presetName(st) === 'top' ? ZOOM.top : 1;
  }
  function seenPair(c) {
    if (c.level === 'top') return TEXT.seen.top;
    const tpl = TEXT.seen[c.level], dir = TEXT.dir[c.dir];
    return [tpl[0].replace('{D}', dir[0]), tpl[1].replace('{D}', dir[1])];
  }
  // The result of a card: a part's sentence (cards 2), the sentence of a
  // fixed view, or the sentence of any other view (cards 1).
  function resultText(state) {
    const st = settle(state);
    if (st.kind === 'parts') return st.pick ? TEXT.parts[st.tab][st.pick].text : TEXT.prompt;
    const name = presetName(st);
    return name === 'custom' ? seenPair(classify(st)) : TEXT.result[st.tab][name];
  }
  // Every sentence the result of a card can show (the sizer of the result).
  function resultTexts(tab, kind) {
    if (kind === 'parts') return [TEXT.prompt].concat(PARTS[tab].map(function (p) { return TEXT.parts[tab][p.id].text; }));
    const out = PRESET_IDS.map(function (name) { return TEXT.result[tab][name]; });
    out.push(TEXT.turning);
    out.push(TEXT.dragging);
    out.push(TEXT.seen.top);
    ['high', 'down', 'level', 'up'].forEach(function (level) { TEXT.dir.forEach(function (_, dir) { out.push(seenPair({ dir: dir, level: level })); }); });
    return out;
  }

  // Paths and polygons on the screen.
  function ringPath(pts) {
    let d = 'M ' + r2(pts[0][0]) + ' ' + r2(pts[0][1]);
    for (let i = 1; i < pts.length; i += 1) d += ' L ' + r2(pts[i][0]) + ' ' + r2(pts[i][1]);
    return d + ' Z';
  }
  function segPath(a, b) { return 'M ' + r2(a[0]) + ' ' + r2(a[1]) + ' L ' + r2(b[0]) + ' ' + r2(b[1]); }
  function area2(pts) {
    let s = 0;
    for (let i = 0; i < pts.length; i += 1) { const p = pts[i], q = pts[(i + 1) % pts.length]; s += p[0] * q[1] - q[0] * p[1]; }
    return math.abs(s) / 2;
  }
  function inPoly(p, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i, i += 1) {
      const a = pts[i], b = pts[j];
      if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
    }
    return inside;
  }
  function centroid(points) {
    const n = points.length;
    return [0, 1, 2].map(function (k) { return points.reduce(function (s, p) { return s + p[k]; }, 0) / n; });
  }
  // The distance from a point to a segment.
  function segDist(p, a, b) { return segDistXY(p[0], p[1], a[0], a[1], b[0], b[1]); }
  // The same, from the coordinates (no arrays made: the numbers of cards 2
  // ask for it hundreds of times for one view).
  function segDistXY(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
    const t = l > 0 ? clamp(((px - ax) * dx + (py - ay) * dy) / l, 0, 1) : 0;
    return math.hypot(px - ax - t * dx, py - ay - t * dy);
  }
  function crosses(p1, p2, p3, p4) {
    const d = function (a, b, c) { return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); };
    const d1 = d(p3, p4, p1), d2 = d(p3, p4, p2), d3 = d(p1, p2, p3), d4 = d(p1, p2, p4);
    return ((d1 > 1e-9 && d2 < -1e-9) || (d1 < -1e-9 && d2 > 1e-9)) && ((d3 > 1e-9 && d4 < -1e-9) || (d3 < -1e-9 && d4 > 1e-9));
  }
  // Whether the segment a-b runs over a face seen on the screen
  // ({ pts, box }): it ends inside it or crosses one of its edges.
  function overFace(a, b, face) {
    const box = face.box;
    if (math.max(a[0], b[0]) < box[0] || math.min(a[0], b[0]) > box[2] || math.max(a[1], b[1]) < box[1] || math.min(a[1], b[1]) > box[3]) return false;
    if (inPoly(a, face.pts) || inPoly(b, face.pts)) return true;
    const pts = face.pts;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i, i += 1) if (crosses(a, b, pts[j], pts[i])) return true;
    return false;
  }

  // The light is fixed to the viewer (from the upper left, in front). A
  // face's brightness max(0, n.L) falls in one of five steps; each metal
  // has five gradients, from 0.90 to 1.10 of its base color (three stops
  // each, 6% lighter and darker).
  const LIGHT = freeze(unit([-0.45, 0.62, 0.64]));
  const STEPS = freeze([0.90, 0.95, 1.00, 1.05, 1.10]);
  function lightOf(b) { return [0, 1, 2].map(function (k) { return LIGHT[0] * b.r[k] + LIGHT[1] * b.u[k] + LIGHT[2] * b.v[k]; }); }
  function level(x) { return math.min(4, math.floor(math.max(0, x) * 5)); }
  // The other bolt's parts are drawn pale: a flat light gray at 30% with a
  // thin pale edge (light enough to show over the steel of the faceplate).
  const PALE = '#9aa3a8', PALE_FILL = '#c3cacd', FAR_EDGE = '#a3adb2';
  // Seen from nearly straight above, the two bolts lie one over the other:
  // the pale bolt would then draw its outline (the bevel of the latch bolt)
  // across the tab's own bolt, or show as a square end beyond the bevel.
  // So the pale parts fade out from a pitch of 45 degrees and are not drawn
  // from 80 degrees up (the view 「真上から」 is 90).
  const FADE = freeze({ from: 45, to: 80 });
  function fadeOf(pitch) { return clamp((FADE.to - pitch) / (FADE.to - FADE.from), 0, 1); }

  // The faces of the pieces in the order of drawing, with what goes on
  // them, and a record of each face for the test of what hides a point.
  function frame(st) {
    const b = basis(st), list = pieces(st), drawn = order(list, b), lw = lightOf(b);
    const M = D.MATERIALS, INK = D.INK, PAPER = D.PAPER;
    const prefix = st.prefix, faded = st.tab === 'latch' ? 'deadbolt' : 'latch';
    const spec = st.pick ? partSpec(st.tab, st.pick) : null;
    const items = [], records = [], byId = {};
    list.forEach(function (p) { byId[p.id] = p; });
    const scale = FRAME.scale * (st.zoom > 1 ? math.min(st.zoom, fitZoom(b, list)) : 1);
    const P = function (p) {
      const q0 = p[0] - CENTER[0], q1 = p[1] - CENTER[1], q2 = p[2] - CENTER[2];
      return [FRAME.cx + scale * (q0 * b.r[0] + q1 * b.r[1] + q2 * b.r[2]), FRAME.cy - scale * (q0 * b.u[0] + q1 * b.u[1] + q2 * b.u[2])];
    };
    const push = function (key, tag, attrs, text) { items.push(text === undefined ? { key: key, tag: tag, attrs: attrs } : { key: key, tag: tag, attrs: attrs, text: text }); return items.length - 1; };
    const front = function (n) { return dot(n, b.v) > 1e-6; };
    const url = function (name) { return 'url(#' + prefix + '-' + name + ')'; };
    const metal = function (material, n) { return url('g-' + material + '-' + level(dot(n, lw))); };
    const picked = function (piece, f) {
      if (!spec || !spec.pieces || spec.pieces.indexOf(piece.id) < 0) return false;
      return !f || !spec.faces || spec.faces.indexOf(f.name) >= 0;
    };
    const isFaded = function (piece) { return piece.group === faded && !picked(piece); };
    // How much of the pale parts is left at this pitch (FADE): 1 draws them
    // as they are, below 1 adds the opacity, 0 leaves them out.
    const fade = fadeOf(st.pitch);
    const dim = function (a) { if (fade < 1) a.opacity = r2(fade); return a; };
    const record = function (piece, f, index, pts, holes, opaque) {
      records.push({ piece: piece.id, face: f, index: index, opaque: opaque, pts: pts, holes: holes || [], box: pts ? box2(pts) : null });
    };
    const pickLines = function (key, d, part) {
      if (!d) return;
      push('pick:' + key + ':halo', 'path', { d: d, fill: 'none', stroke: PAPER, 'stroke-width': 6, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', 'vector-effect': 'non-scaling-stroke', 'data-part': 'pick-halo', 'data-pick': part });
      push('pick:' + key + ':line', 'path', { d: d, fill: 'none', stroke: INK, 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', 'vector-effect': 'non-scaling-stroke', class: 'pick-line', 'data-part': 'pick-line', 'data-pick': part });
    };
    const faceAttrs = function (piece, f, d, pale, mark) {
      const a = { d: d, 'stroke-linejoin': 'round', 'vector-effect': 'non-scaling-stroke', 'data-part': piece.id, 'data-face': f.name, 'data-group': piece.group, 'data-side': piece.side };
      if (pale) dim(assign(a, { fill: PALE_FILL, 'fill-opacity': D.LINE.faded.fillOpacity, stroke: PALE, 'stroke-width': D.LINE.faded.width, 'data-faded': 'true' }));
      else if (piece.material === 'linkage') assign(a, { fill: M.linkage.fill, stroke: INK, 'stroke-width': 1 });
      else {
        const fill = metal(piece.material, f.normal);
        if (f.role === 'wall' || f.role === 'hole') assign(a, { fill: fill, stroke: fill, 'stroke-width': 0.7 });
        else assign(a, { fill: fill, stroke: M[piece.material].edge, 'stroke-width': 1.2 });
      }
      if (f.holes && f.holes.length) a['fill-rule'] = 'evenodd';
      if (mark) a['data-pick'] = st.pick;
      return a;
    };
    // What lies on a face: the dots of the bevel, the sheen of a large
    // face, the screws of the faceplate, the slot of the keyhole.
    const extras = function (piece, f, d, pts, pale) {
      const key = piece.id + ':' + f.name;
      if (piece.id === 'latch-bolt' && f.name === 'bevel' && !pale) push(key + ':dots', 'path', { d: d, fill: url('pattern-dots'), stroke: 'none', 'pointer-events': 'none', 'data-part': 'bevel-dots' });
      if (!pale && (piece.id === 'faceplate' || piece.id === 'deadbolt') && area2(pts) > 1500) push(key + ':sheen', 'path', { d: d, fill: url('sheen'), stroke: 'none', 'pointer-events': 'none', 'data-part': 'sheen' });
      if (piece.id === 'faceplate' && f.name === 'px') {
        SHAPE.screws.y.forEach(function (y, i) {
          const ring = [];
          for (let k = 0; k < SHAPE.screws.sides; k += 1) { const a = 2 * math.PI * k / SHAPE.screws.sides; ring.push(P([0, y + SHAPE.screws.r * math.cos(a), SHAPE.screws.r * math.sin(a)])); }
          push('screw:' + i, 'path', { d: ringPath(ring), fill: D.shade(M.faceplate.fill, 0.72), stroke: INK, 'stroke-width': 1, 'vector-effect': 'non-scaling-stroke', 'data-part': 'screw' });
          push('screw:' + i + ':slot', 'path', { d: segPath(P([0, y, -0.045]), P([0, y, 0.045])), fill: 'none', stroke: INK, 'stroke-width': 1.2, 'stroke-linecap': 'round', 'vector-effect': 'non-scaling-stroke', 'data-part': 'screw' });
        });
      }
      if (piece.id === 'cylinder' && f.name === 'cap-nz') {
        const k = SHAPE.cylinder.keyway, x = SHAPE.hub.x, y = SHAPE.thumbturn.y, z = SHAPE.cylinder.z[0];
        const slot = [[x - k[0] / 2, y - k[1] / 2, z], [x + k[0] / 2, y - k[1] / 2, z], [x + k[0] / 2, y + k[1] / 2, z], [x - k[0] / 2, y + k[1] / 2, z]].map(P);
        const slotAttrs = { d: ringPath(slot), fill: pale ? PALE : INK, 'fill-opacity': pale ? D.LINE.faded.fillOpacity : undefined, stroke: 'none', 'data-part': 'keyway' };
        push('keyway', 'path', pale ? dim(slotAttrs) : slotAttrs);
      }
    };
    const faceItems = function (piece, f, pale) {
      const pts = f.points.map(P), holes = (f.holes || []).map(function (h) { return h.map(P); });
      let d = ringPath(pts);
      holes.forEach(function (h) { d += ' ' + ringPath(h); });
      const mark = picked(piece, f);
      const index = push(piece.id + ':' + f.name, 'path', faceAttrs(piece, f, d, pale, mark));
      record(piece, f.name, index, pts, holes, !pale && piece.kind !== 'case');
      extras(piece, f, d, pts, pale);
      return mark ? ringPath(pts) + holes.map(function (h) { return ' ' + ringPath(h); }).join('') : '';
    };
    // The outline of a cylinder: the two lines where its side turns away,
    // and the rims of its ends that no end face draws.
    const outline = function (piece) {
      const walls = piece.faces.filter(function (f) { return f.role === 'wall'; }), n = walls.length;
      const seen = walls.map(function (f) { return front(f.normal); });
      const end0 = front([0, 0, -1]), end1 = front([0, 0, 1]);
      let d = '';
      for (let k = 0; k < n; k += 1) {
        const w = walls[k].points;
        if (seen[k] !== seen[(k + n - 1) % n]) d += (d ? ' ' : '') + segPath(P(w[0]), P(w[3]));
        if (seen[k]) {
          if (!end0) d += (d ? ' ' : '') + segPath(P(w[0]), P(w[1]));
          if (!end1) d += (d ? ' ' : '') + segPath(P(w[3]), P(w[2]));
        }
      }
      return d;
    };
    const emit = {
      solid: function (piece) {
        const pale = isFaded(piece);
        if (pale && fade <= 0) return;
        let marks = '';
        piece.faces.forEach(function (f) { if (front(f.normal)) { const m = faceItems(piece, f, pale); if (m) marks += (marks ? ' ' : '') + m; } });
        pickLines(piece.id, marks, st.pick);
      },
      cylinder: function (piece) {
        const pale = isFaded(piece);
        if (pale && fade <= 0) return;
        if (pale) {
          // Pale walls as one shape each (no seams, no doubled shade).
          ['hole', 'wall'].forEach(function (role) {
            const d = piece.faces.filter(function (f) { return f.role === role && front(f.normal); }).map(function (f) { return ringPath(f.points.map(P)); }).join(' ');
            if (d) push(piece.id + ':' + role + 's', 'path', dim({ d: d, fill: PALE_FILL, 'fill-opacity': D.LINE.faded.fillOpacity, stroke: 'none', 'data-part': piece.id, 'data-face': role + 's', 'data-group': piece.group, 'data-faded': 'true' }));
          });
        } else piece.faces.forEach(function (f) { if (f.role !== 'cap' && front(f.normal)) faceItems(piece, f, pale); });
        const line = outline(piece);
        const lineAttrs = { d: line, fill: 'none', stroke: pale ? PALE : M[piece.material].edge, 'stroke-width': pale ? D.LINE.faded.width : 1.2, 'stroke-linecap': 'round', 'vector-effect': 'non-scaling-stroke', 'data-part': piece.id + '-outline' };
        if (line) push(piece.id + ':outline', 'path', pale ? dim(lineAttrs) : lineAttrs);
        let marks = picked(piece) ? line : '';
        piece.faces.forEach(function (f) {
          if (f.role !== 'cap' || !front(f.normal)) return;
          const m = faceItems(piece, f, pale);
          if (m) marks += (marks ? ' ' : '') + m;
        });
        pickLines(piece.id, marks, st.pick);
      },
      spring: function (piece) {
        const pale = isFaded(piece), on = Boolean(spec && spec.coil), sy = piece.axis[0], sz = piece.axis[1];
        if (pale && fade <= 0) return;
        let back = '', ahead = '', lastBack = -2, lastAhead = -2;
        const coil = piece.coil.map(P);
        for (let i = 0; i + 1 < coil.length; i += 1) {
          const a = piece.coil[i], c = piece.coil[i + 1];
          const near = ((a[1] + c[1]) / 2 - sy) * b.v[1] + ((a[2] + c[2]) / 2 - sz) * b.v[2] >= 0;
          const tail = ' L ' + r2(coil[i + 1][0]) + ' ' + r2(coil[i + 1][1]);
          const head = 'M ' + r2(coil[i][0]) + ' ' + r2(coil[i][1]);
          if (near) { ahead += (lastAhead === i - 1 ? '' : (ahead ? ' ' : '') + head) + tail; lastAhead = i; }
          else { back += (lastBack === i - 1 ? '' : (back ? ' ' : '') + head) + tail; lastBack = i; }
        }
        const wire = function (key, d) {
          if (!d) return -1;
          if (on) {
            push('pick:' + key + ':halo', 'path', { d: d, fill: 'none', stroke: PAPER, 'stroke-width': 6, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', 'vector-effect': 'non-scaling-stroke', 'data-part': 'pick-halo', 'data-pick': st.pick });
            return push('latch-tail:' + key, 'path', { d: d, fill: 'none', stroke: INK, 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', 'vector-effect': 'non-scaling-stroke', class: 'pick-line', 'data-part': 'spring', 'data-group': piece.group, 'data-pick': st.pick });
          }
          const wireAttrs = { d: d, fill: 'none', stroke: pale ? PALE : INK, 'stroke-width': pale ? D.LINE.faded.width : 1.6, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', 'vector-effect': 'non-scaling-stroke', 'data-part': 'spring', 'data-group': piece.group, 'data-faded': pale ? 'true' : undefined };
          return push('latch-tail:' + key, 'path', pale ? dim(wireAttrs) : wireAttrs);
        };
        wire('coil-back', back);
        let marks = '';
        piece.faces.forEach(function (f) { if (front(f.normal)) { const m = faceItems(piece, f, pale); if (m) marks += (marks ? ' ' : '') + m; } });
        pickLines(piece.id, marks, st.pick);
        const index = wire('coil-front', ahead);
        record(piece, 'coil', index >= 0 ? index : items.length - 1, null, null, false);
      },
      case: function (piece) {
        const f = piece.faces[0], pts = f.points.map(P);
        const index = push(piece.id + ':wall', 'path', { d: ringPath(pts), fill: M.case.fill, 'fill-opacity': front(f.normal) ? 0.12 : 0.35, stroke: 'none', 'data-part': piece.id, 'data-face': 'wall', 'data-group': 'common', 'data-side': piece.side });
        record(piece, 'wall', index, pts, null, false);
      }
    };
    // The edges of the case follow the later of their faces.
    const at = {};
    drawn.forEach(function (p, i) { at[p.id] = i; });
    const owner = CASE_EDGES.map(function (e) {
      const walls = e.walls.filter(Boolean);
      return walls.reduce(function (best, w) { return at[w] > at[best] ? w : best; }, walls[0]);
    });
    const caseOn = Boolean(spec && spec.edges);
    drawn.forEach(function (piece) {
      emit[piece.kind](piece);
      if (piece.kind !== 'case') return;
      CASE_EDGES.forEach(function (e, i) {
        if (owner[i] !== piece.id) return;
        const near = e.walls.some(function (w) { return front(w ? WALL_NORMAL[w] : [1, 0, 0]); });
        const width = near ? (caseOn ? 3.2 : D.LINE.case.width) : (caseOn ? 2.2 : 1);
        const attrs = { d: segPath(P(e.a), P(e.b)), fill: 'none', stroke: near ? M.case.edge : FAR_EDGE, 'stroke-width': width, 'stroke-dasharray': D.LINE.case.dash, 'stroke-linecap': 'butt', 'vector-effect': 'non-scaling-stroke', 'data-part': 'case-edge', 'data-near': near ? 'true' : 'false' };
        if (caseOn) assign(attrs, { class: 'pick-line', 'data-pick': 'case' });
        push('case:edge:' + i, 'path', attrs);
      });
    });
    return { st: st, b: b, P: P, items: items, records: records, byId: byId, order: drawn.map(function (p) { return p.id; }) };
  }

  // Where a point of a part lies on the screen, whether the face it is on
  // faces the viewer (nv: n.v), and whether a later opaque face hides it.
  function locate(f, c) {
    const piece = f.byId[c.piece];
    if (!piece) return null;
    let point, normal;
    if (c.face === 'coil') {
      const w = unit([0, f.b.v[1], f.b.v[2]]), sp = SHAPE.spring;
      point = [(sp.x[0] + sp.x[1]) / 2, sp.y + sp.r * w[1], sp.r * w[2]];
      normal = w;
    } else {
      const shape = piece.faces.find(function (x) { return x.name === c.face; });
      if (!shape) return null;
      point = c.at || centroid(shape.points);
      normal = shape.normal;
    }
    const nv = dot(normal, f.b.v), p = f.P(point);
    const rec = f.records.find(function (r) { return r.piece === c.piece && r.face === c.face; });
    if (!rec) return { point: p, nv: nv, facing: false, hidden: true };
    let hidden = false;
    for (const r of f.records) {
      if (r.index <= rec.index || !r.opaque || !r.pts) continue;
      if (p[0] < r.box[0] || p[0] > r.box[2] || p[1] < r.box[1] || p[1] > r.box[3]) continue;
      if (inPoly(p, r.pts) && !r.holes.some(function (h) { return inPoly(p, h); })) { hidden = true; break; }
    }
    return { point: p, nv: nv, facing: nv > 1e-6, hidden: hidden };
  }
  // A part can be seen: its face turns toward the viewer (n.v >= 0.35) and
  // a point on it is not hidden by a later opaque face.
  function visible(part, state) {
    const st = settle(assign({ kind: 'parts' }, state || {}));
    const spec = partSpec(st.tab, part);
    if (!spec) throw new RangeError('Unknown part: ' + part);
    const f = frame(assign({}, st, { pick: null }));
    return spec.key.some(function (c) { const e = locate(f, c); return Boolean(e && e.nv >= 0.35 && !e.hidden); });
  }

  // The numbers of the cards 2: a column on each side; a number goes to
  // the side of its point, the numbers of a column follow their points
  // down, at least 44 units apart, and their lines never cross.
  function badges(f, st, items, font) {
    const list = PARTS[st.tab], unitPx = VIEW.w / st.width, r = font;
    const marks = list.map(function (spec) {
      const cands = spec.key.concat(spec.more || []).map(function (c) { return locate(f, c); }).filter(Boolean);
      const goods = cands.filter(function (e) { return e.facing && !e.hidden; });
      const pick = goods[0] || cands.find(function (e) { return e.facing; }) || cands[0];
      // A part none of whose pieces is drawn (a bolt all the way in, which
      // the cards never show) gets no number.
      if (!pick) return null;
      // rank: the place in the order of its column (its point, at first).
      return { part: spec.id, num: spec.num, x: pick.point[0], y: pick.point[1], rank: pick.point[1], hidden: !goods.length, goods: goods };
    }).filter(Boolean);
    // The faces of the ends of the spindles (PARTS: clear) that are seen:
    // the middle of the face is not under a face drawn later.
    const keep = [];
    list.forEach(function (spec) {
      (spec.clear || []).forEach(function (id) {
        f.records.forEach(function (rec) {
          if (rec.piece !== id || !rec.opaque || !rec.pts) return;
          const mid = [(rec.box[0] + rec.box[2]) / 2, (rec.box[1] + rec.box[3]) / 2];
          const under = f.records.some(function (o) {
            return o.index > rec.index && o.opaque && o.pts && mid[0] >= o.box[0] && mid[0] <= o.box[2] && mid[1] >= o.box[1] && mid[1] <= o.box[3] &&
              inPoly(mid, o.pts) && !o.holes.some(function (h) { return inPoly(mid, h); });
          });
          if (!under) keep.push({ part: spec.id, pts: rec.pts, box: rec.box });
        });
      });
    });
    const columns = {};
    marks.forEach(function (m) {
      const was = st.dragging && st.columns ? st.columns[m.part] : null;
      let side = m.x < FRAME.cx ? 'left' : 'right';
      if (was === 'left' && m.x <= FRAME.cx + TURN.keep) side = 'left';
      else if (was === 'right' && m.x >= FRAME.cx - TURN.keep) side = 'right';
      columns[m.part] = side;
      m.side = side;
    });
    // On a narrow figure a number of 12px is wider than its column: the
    // numbers then keep 3 units apart and inside the figure.
    const top = r + 4, bottom = VIEW.h - FRAME.band - r - 4, gap = math.max(FRAME.gap, 2 * r + 3), edge = math.max(FRAME.column / 2, r + 2);
    const place = function () {
      ['left', 'right'].forEach(function (side) {
        const col = marks.filter(function (m) { return m.side === side; }).sort(function (a, c) { return a.rank - c.rank || a.num - c.num; });
        if (!col.length) return;
        const x = side === 'left' ? edge : VIEW.w - edge;
        const ys = col.map(function (m) { return clamp(m.y, top, bottom); });
        for (let i = 1; i < ys.length; i += 1) ys[i] = math.max(ys[i], ys[i - 1] + gap);
        if (ys[ys.length - 1] > bottom) {
          ys[ys.length - 1] = bottom;
          for (let i = ys.length - 2; i >= 0; i -= 1) ys[i] = math.min(ys[i], ys[i + 1] - gap);
        }
        col.forEach(function (m, i) { m.bx = x; m.by = ys[i]; });
        // Swap the places of two numbers whose lines cross.
        for (let pass = 0; pass < 12; pass += 1) {
          let swapped = false;
          for (let i = 0; i < col.length; i += 1) {
            for (let j = i + 1; j < col.length; j += 1) {
              const a = col[i], c = col[j];
              if (crosses([a.bx, a.by], [a.x, a.y], [c.bx, c.by], [c.x, c.y])) { const t = a.by; a.by = c.by; c.by = t; swapped = true; }
            }
          }
          if (!swapped) break;
        }
      });
    };
    // A line that runs over the point of another part, or through another
    // number, is hard to follow; a line over the end of a spindle reads as
    // pointing at it (it counts more).
    const near = math.max(8, 5 * unitPx), through = r + 2;
    const clash = function () {
      let n = 0;
      for (const m of marks) {
        for (const o of marks) {
          if (o === m) continue;
          if (segDistXY(o.x, o.y, m.bx, m.by, m.x, m.y) < near) n += 1;
          if (o.side === m.side && segDistXY(o.bx, o.by, m.bx, m.by, m.x, m.y) < through) n += 1;
        }
        for (const k of keep) if (k.part !== m.part && overFace([m.bx, m.by], [m.x, m.y], k)) n += 3;
      }
      return n;
    };
    place();
    // When the view is still: a number whose point lies near the middle
    // (within 60 units) may go to the other column, a line may end on
    // another face of its part, and two numbers next to each other in a
    // column may change places, each only if that leaves fewer such lines.
    if (!st.dragging) {
      let best = clash();
      // A change that does not help is undone; place() would give the same
      // places again for the same choices, so they are put back as they were.
      const tryIt = function (change, undo) {
        const was = marks.map(function (m) { return [m.bx, m.by]; });
        change();
        place();
        const now = clash();
        if (now < best) { best = now; return true; }
        undo();
        marks.forEach(function (m, i) { m.bx = was[i][0]; m.by = was[i][1]; });
        return false;
      };
      for (let round = 0; round < 3 && best; round += 1) {
        let better = false;
        marks.slice().sort(function (a, c) { return math.abs(a.x - FRAME.cx) - math.abs(c.x - FRAME.cx) || a.num - c.num; }).forEach(function (m) {
          if (!best || math.abs(m.x - FRAME.cx) > 60) return;
          const was = m.side;
          if (tryIt(function () { m.side = was === 'left' ? 'right' : 'left'; }, function () { m.side = was; })) better = true;
        });
        marks.forEach(function (m) {
          m.goods.forEach(function (e) {
            if (!best || (e.point[0] === m.x && e.point[1] === m.y)) return;
            const was = [m.x, m.y, m.rank];
            if (tryIt(function () { m.x = e.point[0]; m.y = e.point[1]; m.rank = e.point[1]; }, function () { m.x = was[0]; m.y = was[1]; m.rank = was[2]; })) better = true;
          });
        });
        ['left', 'right'].forEach(function (side) {
          const col = marks.filter(function (m) { return m.side === side; }).sort(function (a, c) { return a.rank - c.rank || a.num - c.num; });
          for (let i = 0; i + 1 < col.length && best; i += 1) {
            const a = col[i], c = col[i + 1], ra = a.rank, rc = c.rank;
            // c goes just before a in the order.
            if (tryIt(function () { a.rank = rc + 0.001; c.rank = ra - 0.001; }, function () { a.rank = ra; c.rank = rc; })) better = true;
          }
        });
        if (!better) break;
      }
    }
    marks.forEach(function (m) { columns[m.part] = m.side; });
    marks.forEach(function (m) {
      const on = st.pick === m.part, dx = m.x - m.bx, dy = m.y - m.by, l = math.hypot(dx, dy) || 1;
      const from = [m.bx + dx / l * r, m.by + dy / l * r], to = [m.x, m.y], key = 'badge:' + m.part;
      const line = { d: segPath(from, to), fill: 'none', 'stroke-linecap': 'round', 'vector-effect': 'non-scaling-stroke' };
      items.push({ key: key + ':halo', tag: 'path', attrs: assign({}, line, { stroke: D.PAPER, 'stroke-width': 4, 'data-part': 'leader-halo' }) });
      items.push({ key: key + ':line', tag: 'path', attrs: assign({}, line, { stroke: D.INK, 'stroke-width': m.hidden ? 1.2 : 1.6, 'stroke-dasharray': m.hidden ? '4 3' : undefined, 'data-part': 'leader', 'data-name': m.part, 'data-hidden': m.hidden ? 'true' : 'false' }) });
      items.push({ key: key + ':dot', tag: 'circle', attrs: { cx: r2(m.x), cy: r2(m.y), r: r2(3 * unitPx), fill: D.INK, stroke: D.PAPER, 'stroke-width': 1.2, 'vector-effect': 'non-scaling-stroke', 'data-part': 'leader-dot', 'data-name': m.part } });
      items.push({ key: key + ':circle', tag: 'circle', attrs: { cx: r2(m.bx), cy: r2(m.by), r: r2(r), fill: on ? D.INK : D.PAPER, stroke: D.INK, 'stroke-width': 1.6, 'vector-effect': 'non-scaling-stroke', 'data-part': 'badge', 'data-badge': '' + m.num, 'data-name': m.part, 'data-selected': on ? 'true' : 'false', 'data-column': m.side } });
      items.push({ key: key + ':num', tag: 'text', attrs: { x: r2(m.bx), y: r2(m.by + font * 0.36), 'font-size': r2(font), 'font-weight': 700, 'text-anchor': 'middle', fill: on ? D.PAPER : D.INK, 'data-part': 'badge-number', 'data-name': m.part, 'data-selected': on ? 'true' : 'false' }, text: '' + m.num });
    });
    return columns;
  }

  // The direction mark: the z axis as seen, from 「室外側」 to 「室内側」 with
  // a head at the room side; when it shrinks below 35% of its length, words
  // say whether the room side is toward the viewer or away.
  function band(b, st, items, font) {
    const t = function (pair) { return pair[st.lang === 'en' ? 1 : 0]; };
    const cy = VIEW.h - FRAME.band / 2, cx = VIEW.w / 2;
    const dx = b.r[2], dy = -b.u[2], length = math.hypot(dx, dy);
    const words = { fill: D.INK, stroke: D.PAPER, 'stroke-width': 4, 'stroke-linejoin': 'round', 'paint-order': 'stroke', 'font-size': r2(font), 'font-weight': 700, 'data-part': 'direction' };
    if (length < 0.35) {
      items.push({ key: 'band:words', tag: 'text', attrs: assign({ x: cx, y: r2(cy + font * 0.36), 'text-anchor': 'middle' }, words), text: t(b.v[2] > 0 ? TEXT.band.near : TEXT.band.far) });
      return;
    }
    const ux = dx / length, uy = dy / length;
    let half = 90 * length;
    if (math.abs(uy) * half > 14) half = 14 / math.abs(uy);
    const room = [cx + ux * half, cy + uy * half], out = [cx - ux * half, cy - uy * half];
    const head = math.min(12, half), w = 6;
    const base = [room[0] - ux * head, room[1] - uy * head];
    items.push({ key: 'band:line', tag: 'path', attrs: { d: segPath(out, base), fill: 'none', stroke: D.INK, 'stroke-width': 1.8, 'stroke-linecap': 'round', 'vector-effect': 'non-scaling-stroke', 'data-part': 'direction' } });
    items.push({ key: 'band:head', tag: 'path', attrs: { d: ringPath([room, [base[0] - uy * w, base[1] + ux * w], [base[0] + uy * w, base[1] - ux * w]]), fill: D.INK, stroke: 'none', 'data-part': 'direction' } });
    const label = function (key, end, sign, text, side) {
      let x, anchor;
      if (math.abs(ux) >= 0.5) { anchor = sign * ux > 0 ? 'start' : 'end'; x = end[0] + (sign * ux > 0 ? 10 : -10); }
      else { anchor = 'start'; x = math.max(room[0], out[0]) + 12; }
      items.push({ key: 'band:' + key, tag: 'text', attrs: assign({ x: r2(x), y: r2(end[1] + font * 0.36), 'text-anchor': anchor, 'data-side': side }, words), text: t(text) });
    };
    label('room', room, 1, TEXT.band.room, 'room');
    label('outside', out, -1, TEXT.band.outside, 'outside');
  }

  // What a card draws: the faces in order, the center lines, the numbers
  // (cards 2) and the direction mark, with the name and the description
  // read aloud. A pure function: the same state gives the same result.
  // state: { card ('L1'|'L2'|'D1'|'D2') or tab and kind, yaw, pitch, pick,
  //          lang, width (the shown width in px, for the size of text),
  //          prefix (the id of the SVG, for the ids of its gradients),
  //          columns and dragging (the numbers keep their column while
  //          dragging), swing, latchOut, deadboltOut, lever, thumbturn }
  function build(state) {
    const st = settle(state);
    const f = frame(st), b = f.b, items = f.items;
    const font = 12 * VIEW.w / st.width;
    // The center lines of the spindles, over every face.
    [SHAPE.lever.y, SHAPE.thumbturn.y].forEach(function (y, i) {
      const a = f.P([SHAPE.hub.x, y, -SHAPE.axis]), c = f.P([SHAPE.hub.x, y, SHAPE.axis]);
      if (math.hypot(a[0] - c[0], a[1] - c[1]) < 2) return;
      items.push({ key: 'axis:' + i, tag: 'path', attrs: { d: segPath(a, c), fill: 'none', stroke: D.INK, 'stroke-width': D.LINE.axis.width, 'stroke-dasharray': D.LINE.axis.dash, 'vector-effect': 'non-scaling-stroke', 'data-part': 'axis-line' } });
    });
    const columns = st.kind === 'parts' ? badges(f, st, items, font) : null;
    // The words of the direction mark are a little larger (14px), so that
    // which side is the room side is seen at once.
    band(b, st, items, font * 14 / 12);
    const en = st.lang === 'en' ? 1 : 0;
    return {
      prefix: st.prefix, w: VIEW.w, h: VIEW.h, card: st.card, tab: st.tab, kind: st.kind,
      yaw: st.yaw, pitch: st.pitch, pick: st.pick, view: presetName(st), width: st.width, font: r2(font),
      title: TEXT.figure[st.tab][st.kind][en], desc: resultText(st)[en],
      order: f.order, columns: columns, items: items
    };
  }

  // ---- Putting a drawing into an SVG. The gradients and the dots are
  // made once (their ids start with the prefix); the elements are kept by
  // key and reused, moved only when the order changes.
  const PAINTED = new WeakMap();
  function ensureDefs(svg, prefix) {
    if (svg.querySelector('[id="' + prefix + '-sheen"]')) return;
    const defs = D.defs(svg), M = D.MATERIALS;
    METALS.forEach(function (name) {
      STEPS.forEach(function (factor, k) {
        const g = D.el(defs, 'linearGradient', { id: prefix + '-g-' + name + '-' + k, x1: 0, y1: 0, x2: 0, y2: 1, 'data-material': name, 'data-step': k });
        [[0, 1.06], [0.5, 1], [1, 0.94]].forEach(function (s) { D.el(g, 'stop', { offset: s[0], 'stop-color': D.shade(M[name].fill, factor * s[1]) }); });
      });
    });
    const sheen = D.el(defs, 'linearGradient', { id: prefix + '-sheen', x1: 0, y1: 0, x2: 1, y2: 1 });
    [[0, '#ffffff', 0.34], [0.45, '#ffffff', 0.04], [1, '#000000', 0.16]].forEach(function (s) { D.el(sheen, 'stop', { offset: s[0], 'stop-color': s[1], 'stop-opacity': s[2] }); });
    if (!svg.querySelector('[id="' + prefix + '-pattern-dots"]')) {
      // The same dots as the bevel in the 2D figures: 8 apart, radius 1.6.
      const p = D.el(defs, 'pattern', { id: prefix + '-pattern-dots', patternUnits: 'userSpaceOnUse', width: 8, height: 8, 'data-pattern': 'dots' });
      D.el(p, 'circle', { cx: 4, cy: 4, r: 1.6, fill: D.INK });
    }
  }
  function paint(svg, built) {
    let reg = PAINTED.get(svg);
    if (!reg || reg.root.parentNode !== svg) {
      if (!svg.getAttribute('viewBox')) svg.setAttribute('viewBox', '0 0 ' + built.w + ' ' + built.h);
      reg = { root: D.el(svg, 'g', { 'data-part': 'solid' }), nodes: new Map() };
      PAINTED.set(svg, reg);
    }
    ensureDefs(svg, built.prefix);
    const seen = new Set();
    let prev = null, writes = 0;
    built.items.forEach(function (item) {
      let rec = reg.nodes.get(item.key);
      if (!rec || rec.tag !== item.tag) {
        if (rec) rec.node.remove();
        rec = { tag: item.tag, node: root.document.createElementNS(D.NS, item.tag), attrs: {}, text: undefined };
        reg.nodes.set(item.key, rec);
      }
      let changed = false;
      Object.keys(item.attrs).forEach(function (name) {
        const value = item.attrs[name];
        if (value === undefined || value === null) return;
        const s = String(value);
        if (rec.attrs[name] !== s) { rec.node.setAttribute(name, s); rec.attrs[name] = s; changed = true; }
      });
      Object.keys(rec.attrs).forEach(function (name) {
        if (item.attrs[name] === undefined || item.attrs[name] === null) { rec.node.removeAttribute(name); delete rec.attrs[name]; changed = true; }
      });
      if (item.text !== undefined && rec.text !== item.text) { rec.node.textContent = item.text; rec.text = item.text; changed = true; }
      const want = prev ? prev.nextSibling : reg.root.firstChild;
      if (want !== rec.node) { reg.root.insertBefore(rec.node, want); changed = true; }
      if (changed) writes += 1;
      prev = rec.node;
      seen.add(item.key);
    });
    reg.nodes.forEach(function (rec, key) {
      if (seen.has(key)) return;
      rec.node.remove(); reg.nodes.delete(key); writes += 1;
    });
    return writes;
  }

  // ---- The two cards in a tab.
  const STATE = {
    latch: { solid: { yaw: 30, pitch: 30, pick: null }, parts: { yaw: 30, pitch: 30, pick: null } },
    deadbolt: { solid: { yaw: 30, pitch: 30, pick: null }, parts: { yaw: 30, pitch: 30, pick: null } }
  };
  const LIVE = { latch: { solid: null, parts: null }, deadbolt: { solid: null, parts: null } };
  function checkTab(tab) {
    if (tab !== 'latch' && tab !== 'deadbolt') throw new RangeError('The 3D view belongs to the tabs latch and deadbolt: ' + tab);
    return tab;
  }
  function names(tab, kind) {
    const base = tab + '-' + kind;
    return {
      card: 'card-' + base, svg: base + '-view', figure: 'fig-' + base, result: base + '-result',
      views: base + '-views', note: base + '-note', top: base + '-top-note', list: base + '-names', keys: base + '-keys',
      button: function (name) { return base + '-btn-' + name; },
      name: function (part) { return base + '-n-' + part; }
    };
  }
  function solidCard(tab, ctx) {
    const id = names(tab, 'solid'), st = STATE[tab].solid, now = presetName(st);
    return UI.card({
      id: id.card, num: 1, title: TEXT.title[tab].solid, lead: TEXT.lead[tab], order: 'result-first', cls: 'solid-card',
      figure: UI.stage({ id: id.svg, figure: id.figure, cls: 'solid-stage' }),
      result: UI.result({ id: id.result, variants: resultTexts(tab, 'solid').map(function (text) { return { text: text }; }), now: { text: resultText({ tab: tab, kind: 'solid', yaw: st.yaw, pitch: st.pitch }) } }, ctx) +
        '<p class="note solid-top-note" id="' + id.top + '">' + UI.html(UI.tr(ctx, TEXT.top[tab])) + '</p>',
      control: UI.buttons({
        id: id.views, label: TEXT.views.label, pressed: true, now: now === 'custom' ? null : id.button(now),
        items: PRESET_IDS.map(function (name) { return { id: id.button(name), label: TEXT.views[name] }; })
      }, ctx) + '<p class="small solid-note" id="' + id.note + '"><span class="solid-touch">' + UI.html(UI.tr(ctx, TEXT.note.touch)) + '</span>' + UI.html(UI.tr(ctx, TEXT.note.door)) + '</p>' + keysLine(id, ctx)
    }, ctx);
  }
  function partsCard(tab, ctx) {
    const id = names(tab, 'parts'), st = STATE[tab].parts;
    return UI.card({
      id: id.card, num: 2, title: TEXT.title[tab].parts, lead: TEXT.lead.parts, order: 'result-first', cls: 'solid-card solid-names',
      figure: UI.stage({ id: id.svg, figure: id.figure, cls: 'solid-stage' }),
      result: UI.result({ id: id.result, variants: resultTexts(tab, 'parts').map(function (text) { return { text: text }; }), now: { text: resultText({ tab: tab, kind: 'parts', pick: st.pick }), wait: !st.pick } }, ctx),
      control: UI.names({
        id: id.list, label: TEXT.names, now: st.pick ? id.name(st.pick) : null,
        items: PARTS[tab].map(function (p) { return { id: id.name(p.id), num: p.num, label: TEXT.parts[tab][p.id].name }; })
      }, ctx) + keysLine(id, ctx)
    }, ctx);
  }
  // How the figure turns, for those who hear the page (the figure points to it).
  function keysLine(id, ctx) { return '<span class="sr-only" id="' + id.keys + '">' + UI.html(UI.tr(ctx, TEXT.keys)) + '</span>'; }
  // The group 「1 形を見る」 with its two cards.
  function group(tab, ctx) {
    checkTab(tab);
    return UI.group({ id: tab + '-g1', title: TEXT.group, body: solidCard(tab, ctx) + partsCard(tab, ctx) }, ctx);
  }

  function measure(svg) {
    try { const r = svg.getBoundingClientRect(); return r && r.width > 0 ? r.width : 0; } catch (_) { return 0; }
  }
  function guessWidth() { return clamp(num(root.innerWidth, 360) - 40, 240, 520); }
  function stateOf(view) {
    const st = STATE[view.tab][view.kind];
    return { tab: view.tab, kind: view.kind, yaw: st.yaw, pitch: st.pitch, pick: st.pick, lang: view.ctx.lang, width: view.width, prefix: view.id.svg,
      columns: view.columns, dragging: Boolean((view.drag && view.drag.started) || (view.run && view.run.running)), zoom: view.zoom };
  }
  // Cards 1: grow to the size of 「真上から」 or back to the usual size, over
  // ZOOM.ms (at once with reduced motion), when a drag or a key has left
  // that view or come to it. (A turn by a button changes the size along
  // with the turn: see turnTo.)
  // (to: the size to go to; by default, that of the view as it is now.)
  function zoomTo(view, to) {
    if (view.kind !== 'solid') return;
    if (view.zoomRun && view.zoomRun.running) view.zoomRun.stop(false);
    view.zoomRun = null;
    const from = view.zoom;
    if (to === undefined) to = zoomOf(stateOf(view));
    if (math.abs(to - from) < TOL) { view.zoom = to; return; }
    view.zoomRun = UI.play(view.ctx, [{ ms: ZOOM.ms, step: function (p) { view.zoom = from + (to - from) * p; schedule(view); } }], function () {
      view.zoom = to; view.zoomRun = null; schedule(view);
    });
  }
  function draw(view) {
    if (view.dead) return;
    if (view.raf) { root.cancelAnimationFrame(view.raf); view.raf = 0; }
    const built = build(stateOf(view));
    view.columns = built.columns;
    paint(view.svg, built);
  }
  // One redraw in the next frame, however many changes come before it.
  function schedule(view) {
    if (view.raf || view.dead) return;
    view.raf = root.requestAnimationFrame(function () { view.raf = 0; draw(view); });
  }
  // The name and the description read aloud (the description is the
  // result; the card 1 adds its note).
  function describe(view, text) {
    const svg = view.svg, ctx = view.ctx;
    const title = svg.querySelector('title'), desc = svg.querySelector('desc');
    if (title) UI.setText(title, UI.tr(ctx, TEXT.figure[view.tab][view.kind]));
    if (desc) UI.setText(desc, UI.tr(ctx, text));
    svg.setAttribute('aria-describedby', view.id.svg + '-desc' + (view.kind === 'solid' ? ' ' + view.id.note : '') + ' ' + view.id.keys);
    svg.setAttribute('aria-roledescription', UI.plain(UI.tr(ctx, TEXT.roledesc)));
  }
  // While a view button turns the figure of card 1, its result says so in
  // the quiet color and is not read; settleView() puts in the new view's
  // sentence and reads it once.
  function turning(view, text) {
    const ctx = view.ctx, rid = view.id.result;
    UI.live(ctx, rid, false);
    UI.setResult(ctx, rid, { text: text || TEXT.turning });
    ctx.$(rid + '-text').classList.add('solid-turning');
  }
  // A drag of the figure of card 1 has started: the view buttons let go of
  // their mark (the figure leaves their view), and the result says what
  // comes when the drag ends (endDrag -> settleView reads the new view once).
  function dragging(view) {
    UI.setPressed(view.ctx, PRESET_IDS.map(view.id.button), null);
    turning(view, TEXT.dragging);
  }
  // After a turn, a drag or keys: the result, the pressed view button, the description.
  function settleView(view) {
    if (view.dead) return;
    const st = STATE[view.tab][view.kind], ctx = view.ctx;
    const node = ctx.$(view.id.result + '-text');
    if (node && node.classList.contains('solid-turning')) { node.classList.remove('solid-turning'); UI.live(ctx, view.id.result, true); }
    const text = resultText({ tab: view.tab, kind: view.kind, yaw: st.yaw, pitch: st.pitch, pick: st.pick });
    // Cards 2 before a name is chosen only ask for one (wait).
    UI.setResult(ctx, view.id.result, { text: text, wait: view.kind === 'parts' && !st.pick });
    if (view.kind === 'solid') {
      const name = presetName(st);
      UI.setPressed(ctx, PRESET_IDS.map(view.id.button), name === 'custom' ? null : view.id.button(name));
    }
    describe(view, text);
  }
  function halt(view) {
    if (view.run && view.run.running) view.run.stop(false);
    view.run = null;
  }
  // Turn smoothly to a view (450ms; the yaw the short way round; at once
  // with reduced motion).
  function turnTo(view, target) {
    if (view.drag) endDrag(view, 'keep');
    halt(view);
    if (view.later) { view.later.cancel(); view.later = null; }
    if (view.zoomRun && view.zoomRun.running) view.zoomRun.stop(false);
    view.zoomRun = null;
    const st = STATE[view.tab][view.kind], to = normalize(target), from = { yaw: st.yaw, pitch: st.pitch };
    const turn = yawDiff(to.yaw, from.yaw), lift = to.pitch - from.pitch;
    // Cards 1 change their size along with the turn (larger only at 「真上から」).
    const z0 = view.zoom, z1 = zoomOf({ tab: view.tab, kind: view.kind, yaw: to.yaw, pitch: to.pitch });
    const finish = function () {
      st.yaw = to.yaw; st.pitch = to.pitch; view.zoom = z1; view.run = null;
      draw(view); settleView(view);
    };
    if (math.abs(turn) < TOL && math.abs(lift) < TOL && math.abs(z1 - z0) < TOL) { finish(); return; }
    const run = UI.play(view.ctx, [{ ms: TURN.ms, step: function (p) {
      const a = normalize({ yaw: from.yaw + turn * p, pitch: from.pitch + lift * p });
      st.yaw = a.yaw; st.pitch = a.pitch;
      view.zoom = z0 + (z1 - z0) * p;
      if (p < 1) draw(view);
    } }], finish);
    if (run.running) {
      view.run = run;
      if (view.kind === 'solid') turning(view);
    }
  }
  function endDrag(view, mode) {
    const d = view.drag;
    if (!d) return;
    view.drag = null;
    try { if (view.svg.hasPointerCapture && view.svg.hasPointerCapture(d.id)) view.svg.releasePointerCapture(d.id); } catch (_) { /* the pointer is gone */ }
    view.svg.classList.remove('is-dragging');
    if (!d.started) return;
    const st = STATE[view.tab][view.kind];
    if (mode === 'revert') { st.yaw = d.yaw; st.pitch = d.pitch; }
    else if (mode === 'snap') { const a = snap(st); st.yaw = a.yaw; st.pitch = a.pitch; }
    UI.live(view.ctx, view.id.result, true);
    draw(view);
    settleView(view);
    zoomTo(view);
  }
  function choose(view, part) {
    const st = STATE[view.tab].parts;
    halt(view);
    st.pick = part;
    UI.setPressed(view.ctx, PARTS[view.tab].map(function (p) { return view.id.name(p.id); }), part ? view.id.name(part) : null);
    settleView(view);
    if (part && !visible(part, stateOf(view))) turnTo(view, bestView(part, view.tab));
    else draw(view);
  }
  function bindView(tab, kind, ctx) {
    const old = LIVE[tab][kind];
    if (old) {
      old.dead = true;
      if (old.raf) root.cancelAnimationFrame(old.raf);
      halt(old);
      if (old.zoomRun && old.zoomRun.running) old.zoomRun.stop(false);
      if (old.later) old.later.cancel();
      if (old.ro) old.ro.disconnect();
    }
    const id = names(tab, kind), svg = ctx.$(id.svg);
    if (!svg) { LIVE[tab][kind] = null; return; }
    const st = STATE[tab][kind];
    const view = { tab: tab, kind: kind, ctx: ctx, id: id, svg: svg, width: measure(svg) || guessWidth(), raf: 0, run: null, drag: null, later: null, columns: null, ro: null, dead: false,
      zoom: zoomOf({ tab: tab, kind: kind, yaw: st.yaw, pitch: st.pitch }), zoomRun: null };
    LIVE[tab][kind] = view;
    svg.setAttribute('tabindex', '0');
    svg.removeAttribute('focusable');
    const text = resultText({ tab: tab, kind: kind, yaw: st.yaw, pitch: st.pitch, pick: st.pick });
    D.reset(svg, { w: VIEW.w, h: VIEW.h, title: UI.tr(ctx, TEXT.figure[tab][kind]), desc: UI.tr(ctx, text) });
    describe(view, text);
    // Drag: left and right turn the yaw, up and down the pitch. A touch
    // that starts up or down scrolls the page instead (CSS pan-y).
    svg.addEventListener('pointerdown', function (e) {
      if (view.drag) { if (e.pointerId !== view.drag.id) endDrag(view, 'revert'); return; }
      if (e.isPrimary === false) return;
      const type = e.pointerType || 'mouse';
      if (type === 'mouse' && e.button !== undefined && e.button !== 0) return;
      // A turn under way goes on until the drag really starts (a tap leaves it alone).
      view.drag = { id: e.pointerId, type: type, x: e.clientX, y: e.clientY, yaw: st.yaw, pitch: st.pitch, started: false };
      try { svg.setPointerCapture(e.pointerId); } catch (_) { /* not every pointer can be captured */ }
      if (type === 'mouse') { if (e.preventDefault) e.preventDefault(); if (svg.focus) svg.focus({ preventScroll: true }); }
    });
    svg.addEventListener('pointermove', function (e) {
      const d = view.drag;
      if (!d || e.pointerId !== d.id) return;
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (!d.started) {
        if (math.hypot(dx, dy) < (d.type === 'mouse' ? TURN.mouse : TURN.touch)) return;
        if (d.type !== 'mouse' && math.abs(dy) > math.abs(dx)) { endDrag(view, 'keep'); return; }
        // The drag starts here, from the view as it is now (a turn under
        // way stops where it is); pointercancel goes back to this view.
        halt(view);
        if (view.later) { view.later.cancel(); view.later = null; }
        d.started = true;
        d.yaw = st.yaw; d.pitch = st.pitch;
        svg.classList.add('is-dragging');
        UI.live(ctx, id.result, false);
        // A drag leaves the view it starts from: back to the usual size.
        if (kind === 'solid') { dragging(view); zoomTo(view, 1); }
      }
      if (e.cancelable !== false && e.preventDefault) e.preventDefault();
      const a = normalize({ yaw: d.yaw - dx * TURN.yawPerPx, pitch: d.pitch + dy * TURN.pitchPerPx });
      st.yaw = a.yaw; st.pitch = a.pitch;
      schedule(view);
    });
    svg.addEventListener('pointerup', function (e) { if (view.drag && e.pointerId === view.drag.id) endDrag(view, 'snap'); });
    svg.addEventListener('pointercancel', function (e) { if (view.drag && e.pointerId === view.drag.id) endDrag(view, 'revert'); });
    svg.addEventListener('lostpointercapture', function (e) { if (view.drag && e.pointerId === view.drag.id) endDrag(view, 'keep'); });
    svg.addEventListener('touchmove', function (e) { if (view.drag && view.drag.started && e.cancelable !== false && e.preventDefault) e.preventDefault(); }, { passive: false });
    // Keys: the arrows turn by 15 degrees (5 with Shift), Home goes back
    // to 「斜め上から」, Esc ends a drag where it is.
    svg.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { if (view.drag) { e.preventDefault(); endDrag(view, 'keep'); } return; }
      if (e.key === 'Home') { e.preventDefault(); turnTo(view, PRESETS.oblique); return; }
      const step = e.shiftKey ? TURN.fine : TURN.key;
      const move = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
      if (!move) return;
      e.preventDefault();
      if (view.drag) endDrag(view, 'keep');
      halt(view);
      const a = normalize({ yaw: st.yaw + move[0], pitch: st.pitch + move[1] });
      st.yaw = a.yaw; st.pitch = a.pitch;
      schedule(view);
      zoomTo(view);
      if (view.later) view.later.cancel();
      view.later = UI.later(function () { view.later = null; settleView(view); }, TURN.speak);
    });
    if (kind === 'solid') {
      PRESET_IDS.forEach(function (name) {
        UI.onPress(ctx, id.button(name), function () {
          UI.setPressed(ctx, PRESET_IDS.map(id.button), id.button(name));
          turnTo(view, PRESETS[name]);
        });
      });
    } else {
      const ids = PARTS[tab].map(function (p) { return id.name(p.id); });
      UI.bindNames(ctx, ids, function (chosen) { choose(view, chosen ? chosen.slice((tab + '-parts-n-').length) : null); });
    }
    if (typeof root.ResizeObserver === 'function') {
      view.ro = new root.ResizeObserver(function (entries) {
        const box = entries && entries[0] && entries[0].contentRect;
        const w = box && box.width > 0 ? box.width : 0;
        if (w && math.abs(w - view.width) > 0.5) { view.width = w; schedule(view); }
      });
      view.ro.observe(svg);
    }
    draw(view);
  }
  function bind(tab, ctx) {
    checkTab(tab);
    bindView(tab, 'solid', ctx);
    bindView(tab, 'parts', ctx);
  }
  // The tab became visible: the width of the figures may have changed
  // (they had none while hidden).
  function show(tab) {
    checkTab(tab);
    ['solid', 'parts'].forEach(function (kind) {
      const view = LIVE[tab][kind];
      if (!view || view.dead) return;
      const w = measure(view.svg);
      if (w && math.abs(w - view.width) > 0.5) { view.width = w; draw(view); }
    });
  }
  // 'blur' ends a drag where it is; anything else also ends a turn at its
  // end and gives the result a pending key would have given.
  function stop(tab, ctx, why) {
    checkTab(tab);
    ['solid', 'parts'].forEach(function (kind) {
      const view = LIVE[tab][kind];
      if (!view || view.dead) return;
      if (view.drag) endDrag(view, 'keep');
      if (why === 'blur') return;
      if (view.run && view.run.running) view.run.stop();
      view.run = null;
      if (view.zoomRun && view.zoomRun.running) view.zoomRun.stop();
      view.zoomRun = null;
      if (view.later) { view.later.cancel(); view.later = null; settleView(view); }
    });
  }

  // The scenes: a card and its view (and the chosen name), shown at once.
  const SCENE_STATE = freeze({
    'latch-solid': { tab: 'latch', kind: 'solid', view: 'oblique' },
    'latch-solid-faceplate': { tab: 'latch', kind: 'solid', view: 'faceplate' },
    'latch-solid-top': { tab: 'latch', kind: 'solid', view: 'top' },
    'latch-solid-room-side': { tab: 'latch', kind: 'solid', view: 'room' },
    'latch-parts': { tab: 'latch', kind: 'parts', view: 'oblique', pick: null },
    'latch-parts-bevel': { tab: 'latch', kind: 'parts', pick: 'bevel' },
    'latch-parts-flat': { tab: 'latch', kind: 'parts', pick: 'flat' },
    'latch-parts-spring': { tab: 'latch', kind: 'parts', pick: 'spring' },
    'latch-parts-spindle': { tab: 'latch', kind: 'parts', pick: 'spindle' },
    'deadbolt-solid': { tab: 'deadbolt', kind: 'solid', view: 'oblique' },
    'deadbolt-solid-faceplate': { tab: 'deadbolt', kind: 'solid', view: 'faceplate' },
    'deadbolt-solid-top': { tab: 'deadbolt', kind: 'solid', view: 'top' },
    'deadbolt-solid-room-side': { tab: 'deadbolt', kind: 'solid', view: 'room' },
    'deadbolt-parts': { tab: 'deadbolt', kind: 'parts', view: 'oblique', pick: null },
    'deadbolt-parts-tip': { tab: 'deadbolt', kind: 'parts', pick: 'tip' },
    'deadbolt-parts-thumbturn': { tab: 'deadbolt', kind: 'parts', pick: 'thumbturn' },
    'deadbolt-parts-cylinder': { tab: 'deadbolt', kind: 'parts', pick: 'cylinder' }
  });
  // scene(name, ctx): open a scene (see SCENES). scene(state) with an
  // object: the same as build(state).
  function scene(name) {
    if (name && typeof name === 'object') return build(name);
    const def = SCENE_STATE[name];
    if (!def) return null;
    const st = STATE[def.tab][def.kind], view = LIVE[def.tab][def.kind];
    if (view && !view.dead) {
      if (view.drag) endDrag(view, 'keep');
      halt(view);
      if (view.later) { view.later.cancel(); view.later = null; }
    }
    const angles = def.pick ? bestView(def.pick, def.tab) : PRESETS[def.view];
    st.yaw = angles.yaw; st.pitch = angles.pitch;
    if (def.kind === 'parts') st.pick = def.pick || null;
    if (view && !view.dead) {
      if (view.zoomRun && view.zoomRun.running) view.zoomRun.stop(false);
      view.zoomRun = null;
      view.zoom = zoomOf({ tab: def.tab, kind: def.kind, yaw: st.yaw, pitch: st.pitch });
      if (def.kind === 'parts') UI.setPressed(view.ctx, PARTS[def.tab].map(function (p) { return view.id.name(p.id); }), st.pick ? view.id.name(st.pick) : null);
      draw(view);
      settleView(view);
    }
    return { card: 'card-' + def.tab + '-' + def.kind };
  }

  return Object.freeze({
    SCENES: SCENES, VIEW: VIEW, FRAME: FRAME, ZOOM: ZOOM, BOUNDS: BOUNDS, CENTER: CENTER, CASE: CASE, TEXT: TEXT, LEGEND: LEGEND, SIMPLIFIED: SIMPLIFIED,
    PRESETS: PRESETS, PRESET_IDS: PRESET_IDS, PITCH: PITCH, TURN: TURN, PARTS: PARTS, PIECE_IDS: PIECE_IDS, STEPS: STEPS, METALS: METALS,
    group: group, bind: bind, show: show, stop: stop, scene: scene,
    normalize: normalize, snap: snap, presetName: presetName, classify: classify, basis: basis, project: project,
    pieces: pieces, order: order, bestView: bestView, visible: visible, build: build, paint: paint, zoomOf: zoomOf,
    resultText: resultText, resultTexts: resultTexts, hull: hull2, overlap: overlap2
  });
}));
