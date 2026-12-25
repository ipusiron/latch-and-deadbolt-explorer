(function (root, factory) {
  'use strict';

  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.LatchDeadboltTab = api;
}(typeof globalThis === 'object' ? globalThis : this, function (root) {
  'use strict';
  const C = root.LatchCore, UI = root.LatchUI, D = root.LatchDiagrams;

  // The tab 「デッドボルト」. Group 1 (cards 1-2, the 3D view) comes from
  // LatchSolid; this file has group 2 (cards 3-6), the folds, and the
  // state diagram of a front door lock (F7, drawStates), which the tab
  // 座学 draws as well. The figures of group 2 are drawn with
  // LatchSection (section.js): the strip of the controls (F8) over the
  // section of the door edge in two rows (top: cut at the latch bolt,
  // bottom: cut at the deadbolt), in the same frame as in 「ラッチボルト」.
  // Other modules are reached only while the page runs. Each card starts
  // from its own fixed state (nothing is shared between tabs or saved).

  const TEXT = {
    guide: ['鍵やサムターンで出し入れするデッドボルトの形を立体の図で見たあと、サムターン・合う鍵・レバーハンドルで何が動くかを試します。',
      'See the shape of the deadbolt, which a key or a thumbturn moves in and out, in a 3D view. Then try what the thumbturn, the correct key and the lever handle move.'],
    see: ['形を見る', 'See the shape'],
    try: ['動かして|試す', 'Try it'],
    tags: {
      open: ['扉が開いた状態', 'Door open'],
      latched: ['仮締まり（アンロック状態）', 'Latched (unlocked)'],
      deadbolted: ['本締まり（ロック状態）', 'Deadbolted (locked)'],
      still: ['本締まり（ロック状態）のまま', 'Still deadbolted (locked)']
    },
    rows: { latch: ['ラッチボルトの高さ', 'At the latch bolt'], deadbolt: ['デッドボルトの高さ', 'At the deadbolt'] },
    // Card 3: two buttons, the thumbturn from the room side and the correct
    // key from the outside. Each throws the deadbolt; once the door is
    // deadbolted, both turn it back (逆に回す), and then both throw it again,
    // as often as you like (no 最初に戻す). Turned back, each says what card 5
    // says of the same movement (keys.thumbturn.done, keys.correct.done).
    thumbturn: {
      // (No break before する: a narrow screen breaks before 本締まりにする.)
      title: ['サムターンか|鍵で|本締まりにする', 'Deadbolt the door with the thumbturn or a key'],
      lead: ['この図の錠のデッドボルトは、室内側のサムターンか室外側の鍵を回したときだけ出入りし、バネでひとりでに出ることはありません（扉を閉めると自動で出る錠は' + UI.lesson('18', '座学18') + '）。デッドボルトが受座' + UI.nw('（うけざ）') + 'に入った状態を本締まり' + UI.nw('（ほんじまり）') + 'と呼びます。',
        'In the lock of these drawings, the deadbolt moves in and out only when you turn the thumbturn on the room side or a key from the outside, and no spring pushes it out by itself (for locks that throw it when the door closes, see ' + UI.lesson('18', 'card 18 in the Learn tab') + '). When the deadbolt is in the strike, the door is deadbolted.'],
      label: ['回す部品', 'What you turn'],
      turn: {
        // The words break before the thing turned, never before 回す alone.
        button: ['室内側から|サムターンを回す', 'Turn the thumbturn from the room side'],
        back: ['室内側から|サムターンを|逆に回す', 'Turn the thumbturn back from the room side'],
        done: ['デッドボルトが出て受座の穴に入り、本締まりになりました。',
          'The deadbolt came out into the strike opening, and the door is now deadbolted.']
      },
      // The key goes in as in card 5 and turns the other way, the way that
      // throws the deadbolt (counterclockwise as seen from outside).
      key: {
        button: ['室外側から|合う鍵を回す', 'Turn the correct key from the outside'],
        back: ['室外側から|合う鍵を|逆に回す', 'Turn the correct key back from the outside'],
        done: ['シリンダーの中の筒（内筒）が回り、錠箱の中の仕組みを通ってデッドボルトが押し出されて受座の穴に入り、室内側のサムターンもいっしょに回りました（施錠）。',
          'The plug (the turning part inside the cylinder) turned, the parts in the lock case pushed the deadbolt out into the strike opening, and the thumbturn on the room side turned with it (locked).']
      }
    },
    handle: {
      title: ['本締まりの扉で|レバーハンドルを|操作する', 'Operate the lever handle on a deadbolted door'],
      lead: ['この図の錠では、デッドボルトはレバーハンドルとつながっていません。本締まりの扉で、レバーハンドルを操作します。',
        'In the lock of these drawings, the deadbolt is not connected to the lever handle. Operate the lever handle on a deadbolted door.'],
      button: ['レバーハンドルを操作する', 'Operate the lever handle'],
      // Read with the moving figure and with the end of it: the latch bolt
      // goes in, and comes out again when the lever handle is let go.
      done: ['ラッチボルトは引き込まれても（レバーハンドルを離すとまた出ます）、デッドボルトが受座に入ったままなので、扉は開きません。',
        'Even when the latch bolt is pulled in (it comes out again when you let go of the lever handle), the deadbolt stays in the strike, so the door does not open.'],
      // Under the result, as in card 4 of 「ラッチボルト」: the strip moves the
      // lever handle on the room side, and the one outside does the same.
      note: ['室外側のレバーハンドルを操作しても同じで、ラッチボルトだけが引き込まれ、扉は開きません。',
        'Operating the lever handle on the outside does the same: only the latch bolt is pulled in, and the door does not open.']
    },
    keys: {
      title: ['鍵と|サムターンで|外す', 'Unlock it with a key or the thumbturn'],
      lead: ['本締まりを外すとき、室外側からは鍵、室内側からはサムターンを使います。開け方を選びます。',
        'To unlock a deadbolted door, you use a key from the outside and the thumbturn from the room side. Choose how to open it.'],
      // Under the result: the strip does not draw the inside of the
      // cylinder; the related tools in card 20 of 座学 show it.
      inside: ['シリンダーの中の、合う鍵のときだけ内筒が回る仕組みは、' + UI.lesson('20', '座学20') + 'の関連ツールで確かめられます。',
        'The related tools in ' + UI.lesson('20', 'card 20 in the Learn tab') + ' show what inside the cylinder lets only the correct key turn the plug.'],
      label: ['開け方', 'How to open'],
      correct: {
        button: ['室外側から合う鍵を回す', 'Turn the correct key from the outside'],
        // The thumbturn drawn pale on the room side turns with it.
        done: ['シリンダーの中の筒（内筒）が回り、錠箱の中の仕組みを通ってデッドボルトが引き込まれ、室内側のサムターンもいっしょに回りました（開錠）。',
          'The plug (the turning part inside the cylinder) turned, the parts in the lock case pulled the deadbolt in, and the thumbturn on the room side turned with it (unlocked).']
      },
      wrong: {
        button: ['室外側から合わない鍵を回す', 'Turn a wrong key from the outside'],
        done: ['鍵は鍵穴に入っても、中の筒（内筒）が回らないので、デッドボルトは動きません。',
          'The key goes into the keyhole, but the plug (the turning part inside) does not turn, so the deadbolt does not move.']
      },
      thumbturn: {
        button: ['室内側からサムターンを回す', 'Turn the thumbturn from the room side'],
        done: ['室内側からは、鍵がなくてもサムターンでデッドボルトを引き込めます（開錠）。',
          'From the room side, the thumbturn pulls the deadbolt in without a key (unlocked).']
      },
      // The same set for the three buttons.
      // What the lock is made for (the downside names a way around it).
      explain: ['この錠は、室外側からは合う鍵でしか動かせず、室内側からはサムターンでいつでも動かせるように作られています。',
        'The lock is made so that only the correct key moves it from the outside, and the thumbturn moves it from the room side at any time.'],
      pro: ['鍵を持たない人が入れないようにしながら、中にいる人は鍵がなくても外へ出られます。',
        'It is made to keep out people without the key, while people inside can get out without a key.'],
      con: ['室外側からサムターンを回される手口（サムターン回し）があります（対策は' + UI.lesson('16', '座学16') + '）。',
        'There is an attack that turns the thumbturn from the outside (thumbturn manipulation; for countermeasures, see ' + UI.lesson('16', 'card 16 in the Learn tab') + ').'],
      // The tag in the strip when a wrong key is in the keyhole.
      noTurn: ['回らない', 'Won’t turn']
    },
    thrown: {
      title: ['デッドボルトを|出したまま|閉める', 'Close the door with the deadbolt out'],
      // The second sentence asks before the press (the result answers it).
      lead: ['扉が開いたままサムターンを回すと、デッドボルトは出たままになります。出たままのデッドボルトは、閉めるとどこに当たるでしょうか。',
        'If you turn the thumbturn while the door is open, the deadbolt stays out. Where will the deadbolt hit when you close the door?'],
      button: ['扉を閉める', 'Close the door'],
      done: ['デッドボルトの四角い先は押されても引っ込まないので、戸枠に当たって扉が閉まりきりません。',
        'The square tip of the deadbolt does not go back when pushed, so it hits the door frame and the door does not close all the way.'],
      // Under the result: what slamming such a door can do. Not found in the
      // papers of lock makers, so said as a risk (おそれ), not as a fact.
      note: ['デッドボルトを出したまま勢いよく閉めると、デッドボルトや受座、戸枠を傷めるおそれがあります。',
        'Slamming a door with the deadbolt out could damage the deadbolt, the strike or the door frame.']
    },
    // Under the frame of every card of group 2: the strip of the controls
    // is seen from the front (the outside at the left), the two rows of
    // the section from above (the outside up).
    // Under the frame of card 3 only: its section is the view 「真上から」
    // of the 3D drawing of card 1 (with a link to it).
    sameView: ['この断面図は、' + UI.scene('deadbolt-solid-top', '1の立体の図の「真上から」') + 'と同じ向きです。',
      ' It is the same view as ' + UI.scene('deadbolt-solid-top', '“From above” in the 3D drawing of card 1') + '.'],
    view: ['図の下の2段は、扉の端を真上から見た断面図です' + UI.nw('（上が室外側）') + '。', 'The two lower rows of the drawing are sections of the door edge seen from above (the outside is up).'],
    figures: {
      strip: ['室外側と室内側から見た操作部', 'The controls seen from the outside and from the room side'],
      section: ['扉の端と戸枠を真上から見た断面（上の段はラッチボルト、下の段はデッドボルトの高さ）',
        'The door edge and the door frame seen from above: the top row is cut at the latch bolt, the bottom row at the deadbolt']
    },
    // The fold with the state diagram (F7).
    states: {
      summary: ['玄関錠の|3つの|状態（図）', 'The three states of a front door lock (diagram)'],
      notes: [
        // 開錠: the ways the lock is worked (the correct key from outside, the
        // thumbturn from the room side); 解錠: any other way, so that turning
        // the thumbturn from outside (座学16) is 解錠, as its name says.
        ['メーカーの説明書などには、合う鍵で外すことも「解錠」と書いたものがあります。法律の名前には、合う鍵によらずに外す側に「開錠」を使う例もあります。次の書き分けは、このツールの中だけの約束です。開錠と解錠は、どちらも「かいじょう」と読みます。開錠は室外側からの合う鍵か室内側からのサムターンで外すこと、解錠はそれ以外の方法で外すことです。',
          'In Japanese, the words for unlocking and for opening without the key sound the same. Some makers’ manuals use the second word for unlocking with the correct key too, and the name of a law uses the first word for opening without the correct key. Keeping the two apart is a rule of this tool only: unlocking means taking the bolt back with the correct key from outside or the thumbturn from the room side, and opening without the key means taking it back any other way.'],
        ['点線の解錠は名前だけを示し、このツールでは、そのやり方は扱いません。',
          'The dotted line of opening without the key only names it; this tool does not show how it is done.'],
        ['このツールの玄関錠では、ロック状態にあたるのは本締まりだけです。仮締まりはハンドルで開くので、アンロック状態に含まれます。',
          'In the front door lock of this tool, only deadbolted counts as locked. A latched door opens with the handle, so it counts as unlocked.'],
        ['デッドボルトを出したまま閉める操作は、この図に入れていません。',
          'Closing the door with the deadbolt out is not in this diagram.']
      ],
      frame: ['太い線で囲んで薄い灰色で塗った状態は、このタブで直前に動かしたカードの状態です。',
        'The state with a thick outline and shading is the state of the card you moved last in this tab.']
    },
    // What F7 draws. Lines are drawn one under another.
    diagram: {
      title: ['玄関錠の3つの状態', 'The three states of a front door lock'],
      desc: ['扉が開いた状態・仮締まり・本締まりと、そのあいだの操作です。', 'The three states (door open, latched and deadbolted) and the operations between them.'],
      now: ['いまの状態は{S}です。', 'The state now is {S}.'],
      open: [['扉が開いた状態'], ['Door open']],
      latched: [['仮締まり', '（アンロック状態）'], ['Latched', '(unlocked)']],
      deadbolted: [['本締まり', '（ロック状態）'], ['Deadbolted', '(locked)']],
      close: [['扉を閉める'], ['Close the', 'door']],
      handle: [['ハンドルを操作する'], ['Operate the handle']],
      // The loop under 本締まり: the handle pulls the latch bolt in, and the
      // door stays deadbolted (card 4), with a short note under its name.
      handleLoop: [['ハンドルを操作する'], ['Operate the handle']],
      handleNote: [['ラッチボルトは引き込まれても', '扉は開かない'], ['The latch bolt goes in,', 'but the door stays shut']],
      lock: [['合う鍵か', 'サムターン', '（施錠）'], ['Correct', 'key or', 'thumbturn', '(lock)']],
      unlock: [['合う鍵か', 'サムターン', '（開錠）'], ['Correct', 'key or', 'thumbturn', '(unlock)']],
      // 解錠: any way other than the usual ones (the correct key from outside,
      // the thumbturn from the room side), as the note under it says.
      without: [['解錠', '（ふだんの', '開け方に', 'よらずに', '外す）'], ['Opened', 'without the', 'usual ways']],
      wrong: [['合わない鍵'], ['Wrong key']]
    },
    table: {
      summary: ['ラッチボルトと|デッドボルト（表）', 'Latch bolt and deadbolt (table)'],
      head: ['', ['ラッチボルト', 'Latch bolt'], ['デッドボルト', 'Deadbolt']],
      // The heads of the rows break only at | (keep-all, see bolts.css).
      rows: [
        [['棒が入った|ときの|締まり', 'When it is in the strike'], ['仮締まり' + UI.nw('（アンロック状態）'), 'Latched (unlocked)'], ['本締まり' + UI.nw('（ロック状態）'), 'Deadbolted (locked)']],
        [['先の形', 'Shape of the tip'], ['片側が斜面、反対側が平らな面', 'A bevel on one side, flat on the other'], ['四角い先' + UI.nw('（斜面なし）'), 'A square tip (no bevel)']],
        [['締まり方', 'How it goes in'], ['扉を閉めるだけで、受座の穴に入る', 'Goes into the strike opening when you just close the door'], ['鍵かサムターンを回したときだけ出入りする', 'Moves in or out only when a key or the thumbturn is turned']],
        [['動かす|部品', 'What moves it'], ['レバーハンドル（扉を閉めるときは、受座の舌が押し込む）', 'The lever handle (as the door closes, the strike lip pushes it in)'], ['室内側のサムターンと、室外側の合う鍵', 'The thumbturn on the room side and the correct key from the outside']],
        [['役割', 'Its job'], ['閉めた扉が開かないように留める', 'Holds a closed door so that it does not swing open'], ['鍵を持たない人が開けられないようにする', 'Keeps people without the key from opening the door']]
      ]
    },
    // The lines of the folds; the marks of the 3D view come first, from
    // LatchSolid (see latch.js: shared lines are left out when it has them).
    legend: [
      { swatch: 'case', shared: true, text: ['破線の四角：錠箱', 'Dashed box: lock case'] },
      { swatch: 'dots', shared: true, text: ['点々の模様：ラッチボルトの斜面', 'Dots: bevel of the latch bolt'] },
      { swatch: 'box', shared: true, text: ['白い箱：連動部（中は省略）', 'White box: linkage (inside not shown)'] },
      { swatch: 'deadbolt', text: ['濃い塗りの棒：デッドボルト', 'Dark bar: deadbolt'] },
      { swatch: 'latch', text: ['淡い塗りの棒：ラッチボルト', 'Light bar: latch bolt'] },
      { swatch: 'hatch', text: ['斜線：戸枠', 'Hatching: door frame'] },
      { swatch: 'door-stop', text: ['濃い斜線：戸当たり', 'Dark hatching: door stop'] },
      { swatch: 'wood', text: ['細い平行線：扉の切り口', 'Fine parallel lines: the door, cut'] },
      { swatch: 'plate', text: ['厚い濃い線：フロントと受座', 'Thick dark line: faceplate and strike'] },
      { swatch: 'box', text: ['実線の白い箱：箱受', 'White box with a line: strike box'] },
      { swatch: 'mesh', text: ['細かい網目：軸の切り口', 'Fine mesh: a spindle, cut'] },
      { swatch: 'hub', text: ['淡い灰色の四角：軸を受ける部品（ハブ）', 'Pale gray box: the hub, which takes a spindle'] },
      { swatch: 'link', text: ['細い線：軸やシリンダーから棒へのつながり（操作したつながりは太い線）', 'Thin line: from a spindle or the cylinder to a bolt (thicker for the one you operate)'] },
      { swatch: 'move', text: ['棒の上の矢印：棒が動く向き', 'Arrow on a bolt: the way the bolt moves'] },
      { swatch: 'key-move', text: ['鍵のまわりの矢印：鍵を差し込む向きと回す向き', 'Arrows by the key: the way it goes in and the way it turns'] },
      { swatch: 'before', text: ['細かい点線：動く前の位置', 'Fine dots: where a part was before it moved'] },
      { swatch: 'hit', text: ['太い輪と「ここで当たる」：デッドボルトが戸枠に当たった所', 'Thick ring and “It hits here”: where the deadbolt hits the door frame'] },
      // Card 4: the deadbolt does not move, it stays in the strike and keeps
      // the door shut (ここで止まる is the place where a moving bolt stops).
      { swatch: 'stop', text: ['丸と「ここで止まったまま」：受座に入ったまま扉を止め続けているデッドボルト', 'Circle and “Still held here”: the deadbolt that stays in the strike and keeps holding the door'] },
      { swatch: 'force', text: ['太い矢印：扉が閉まる向き', 'Thick arrow: the way the door closes'] },
      { swatch: 'faded', text: ['薄く描いた操作部：そのカードで操作しない部品', 'Pale controls: the parts the card does not use'] }
    ],
    simplified: [
      ['寸法は教材のために決めた値で、製品の寸法ではない', 'Sizes are values chosen for teaching, not the sizes of any product'],
      ['連動部は箱で描き、中の仕組みは省いた', 'The linkage is drawn as a box, without the parts inside'],
      // How many front doors have two locks is not said (no source).
      ['錠は1つにした（玄関の扉には、錠が2つ付いたものもある）', 'The door has one lock (some front doors have two)'],
      ['2本の棒の上下の位置は、製品によって違う', 'Which of the two bolts sits higher differs between products'],
      ['室内側のレバーハンドルで、デッドボルトもいっしょに引き込む錠もある', 'On some locks, the lever handle on the room side pulls the deadbolt in as well'],
      ['「トイレのドア」タブの表示錠のように、室外側のハンドルを動かなくして、ラッチボルトだけで施錠する錠もある（守りの話は' + UI.lesson('11', '座学11〜15') + '）',
        'Like the privacy lock in the Toilet door tab, some locks lock with the latch bolt alone, by stopping the handle on the outside from moving (for how such a door is guarded, see ' + UI.lesson('11', 'cards 11–15 in the Learn tab') + ')'],
      // (Card 3 turns its key back with the deadbolt and draws it out; a key
      // turned back alone, the deadbolt left where it is, is never drawn.)
      ['操作部の図では、差し込む向きがわかるように鍵だけを左上から見た斜めの形で描き（鍵は扉の面に垂直に差し込む）、回した鍵だけを縦に戻す所（デッドボルトは動かさない）は描いていない',
        'In the drawing of the controls, only the key is drawn at a slant, as seen from the upper left, to show the way it goes in (a key goes in at right angles to the face of the door); a key turned back upright on its own, with the deadbolt left where it is, is not drawn'],
      // Card 3, deadbolted with the key (left in the keyhole): a press of
      // the thumbturn takes the key out of the drawing before anything
      // moves (turnWay).
      ['3の図では、鍵を鍵穴に残したままサムターンを逆に回すと、鍵が先に消える（鍵を抜く動きは省いた）',
        'In card 3, when you turn the thumbturn back with the key still in the keyhole, the key disappears first (drawing it out is not shown)'],
      ['扉が閉まる動きは、蝶番のまわりの回転を省いて平行移動で描いた', 'The closing door is drawn moving straight, without its turn on the hinges']
    ]
  };

  // ---- Teaching values (the thickness of the door is 1, LatchCore.MODEL).
  // gap is how far the door still has to move to shut. The deadbolt sits in
  // the middle of the thickness of the door; out, it meets the face of the
  // frame (flush with the outer face of the door) when its leading face
  // reaches it.
  const M = C.MODEL;
  const GAP = Object.freeze({
    // The door with the deadbolt out, before it is closed (card 6): open far
    // enough that the deadbolt is clear of the frame by more than a tenth of
    // the door and the lip does not touch the latch bolt yet (it first does
    // at about 0.64, latch.js GAP.touch), and no farther, so that the whole
    // door, with its outside face, stays in the figure (which keeps room for
    // it: whole).
    thrown: 0.8,
    // Where the square tip of the deadbolt meets the door frame.
    frame: (M.door + M.deadboltThick) / 2
  });

  // ---- The four cards: a phase, and a pose (the values the figures
  // show) that follows the phase, or the movement while it plays.

  const KEYS = Object.freeze(['thumbturn', 'handle', 'keys', 'thrown']);
  // Card 3: a set of two buttons, the thumbturn and the correct key.
  const WAYS = Object.freeze(['turn', 'key']);
  const TURN_SET = 'deadbolt-thumbturn-choose', TURN_WHY = TURN_SET + '-why';
  // Card 5: a set of three buttons (the line under it says why they wait).
  const CHOICES = Object.freeze(['correct', 'wrong', 'thumbturn']);
  const SET = 'deadbolt-keys-choose', WHY = SET + '-why';
  // use: the parts of the strip the card moves ('both' before card 3 or 5
  // is pressed: the cylinder and the thumbturn); the rest are drawn pale.
  // key: the key in the strip (keyIn: how far in; keyTurn: the key that
  // fits, a quarter turn per unit, clockwise as seen from the outside, as
  // in card 5, and the other way below 0, as in card 3; keyTry: a wrong
  // key, which gives a little and comes back); noTurn: the tag of a wrong
  // key. keyDir and keyTurning: the way the key turns now and how far
  // that turn has gone, for the curved arrow (null: as keyTurn says);
  // keyOut: the key is drawn out of the keyhole (no arrow of the way in).
  // move: the way the deadbolt moves, for the arrow on it.
  // held: the deadbolt stays in the strike (card 4, once the lever handle
  // has pulled the latch bolt in): a circle and ここで止まったまま on it.
  const BASE = Object.freeze({ gap: 0, latch: 1, deadbolt: 1, lever: 0, thumbturn: 1, key: 'none', keyIn: 0, keyTurn: 0, keyTry: 0,
    keyDir: null, keyTurning: null, keyOut: false,
    from: 'thumbturn', linkTop: false, linkBottom: false, move: 'in', hit: false, held: false, noTurn: false, use: 'none' });
  const at = function (over) { return Object.freeze(Object.assign({}, BASE, over)); };
  const POSES = Object.freeze({
    // Card 3: latched at the start; deadbolted with the thumbturn, or with
    // the key (left in the keyhole, turned the way that throws the bolt);
    // latched again with the thumbturn turned back, with the key turned
    // back and drawn out (unkeyed), or with a key put in and turned as in
    // card 5 once the thumbturn had thrown the bolt (opened).
    thumbturn: {
      start: at({ deadbolt: 0, thumbturn: 0, move: 'out', use: 'both' }),
      turned: at({ linkBottom: true, move: 'out', use: 'thumbturn' }),
      keyed: at({ key: 'correct', keyIn: 1, keyTurn: -1, from: 'key', linkBottom: true, move: 'out', use: 'cylinder' }),
      unturned: at({ deadbolt: 0, thumbturn: 0, linkBottom: true, use: 'thumbturn' }),
      unkeyed: at({ deadbolt: 0, thumbturn: 0, from: 'key', linkBottom: true, use: 'cylinder' }),
      opened: at({ key: 'correct', keyIn: 1, keyTurn: 1, deadbolt: 0, thumbturn: 0, from: 'key', linkBottom: true, use: 'cylinder' })
    },
    handle: { start: at({ use: 'lever' }), mid: at({ lever: 1, latch: 0, linkTop: true, held: true, use: 'lever' }), end: at({ held: true, use: 'lever' }) },
    keys: {
      start: at({ use: 'both' }),
      correct: at({ key: 'correct', keyIn: 1, keyTurn: 1, deadbolt: 0, thumbturn: 0, from: 'key', linkBottom: true, use: 'cylinder' }),
      wrong: at({ key: 'wrong', keyIn: 1, keyTry: 1, from: 'key', noTurn: true, use: 'cylinder' }),
      thumbturn: at({ deadbolt: 0, thumbturn: 0, linkBottom: true, use: 'thumbturn' })
    },
    thrown: { start: at({ gap: GAP.thrown }), end: at({ gap: GAP.frame, hit: true }) }
  });
  // The state of a front door each phase shows (for the state diagram).
  const LOCKS = Object.freeze({
    thumbturn: { start: 'latched', turned: 'deadbolted', keyed: 'deadbolted', unturned: 'latched', unkeyed: 'latched', opened: 'latched' },
    handle: { start: 'deadbolted', mid: 'deadbolted', end: 'deadbolted' },
    keys: { start: 'deadbolted', correct: 'latched', wrong: 'deadbolted', thumbturn: 'latched' },
    thrown: { start: 'open', end: 'open' }
  });
  const state = {
    thumbturn: { phase: 'start' },
    handle: { phase: 'start' },
    keys: { phase: 'start' },
    thrown: { phase: 'start' },
    // The state of the card moved last, marked in the diagram (null: none).
    current: null,
    open: { states: false, table: false, legend: false, simplified: false }
  };
  const pose = {};
  const runs = {};
  const drawn = {};
  let ctx = null;

  const id = function (key, part) { return 'deadbolt-' + key + '-' + part; };
  const t = function (value) { return UI.tr(ctx, value); };
  const lerp = function (a, b, k) { return a + (b - a) * k; };
  // Card 6: how far the latch bolt is out at a gap, as on the closing door
  // of 「ラッチボルト」 (latch.js, asked while the page runs; all the way out
  // when it is missing). The door of card 6 stops (GAP.frame) just before
  // the strike lip reaches the bevel (latch.js GAP.touch), so the latch bolt
  // stays all the way out there; a lip that came first would push it in.
  function latchAt(gap) {
    const L = root.LatchLatchTab;
    return L && typeof L.latchAt === 'function' ? L.latchAt(gap) : 1;
  }
  function poseFor(key) {
    const p = Object.assign({}, POSES[key][state[key].phase]);
    if (key === 'thrown') p.latch = latchAt(p.gap);
    return p;
  }
  function done(key) { return state[key].phase !== 'start'; }
  // Card 3: whether the door stands deadbolted (the two buttons then turn
  // the deadbolt back).
  function thrownBy3() { return LOCKS.thumbturn[state.thumbturn.phase] === 'deadbolted'; }

  function resultOf(key) {
    const phase = state[key].phase;
    if (key === 'keys') {
      if (phase === 'start') return UI.idle(TEXT.tags.deadbolted);
      return { text: TEXT.keys[phase].done, tag: phase === 'wrong' ? TEXT.tags.still : TEXT.tags.latched };
    }
    if (key === 'thumbturn') {
      if (phase === 'turned') return { text: TEXT.thumbturn.turn.done, tag: TEXT.tags.deadbolted };
      if (phase === 'keyed') return { text: TEXT.thumbturn.key.done, tag: TEXT.tags.deadbolted };
      // Turned back: the same movements as in card 5, in the same words.
      if (phase === 'unturned') return { text: TEXT.keys.thumbturn.done, tag: TEXT.tags.latched };
      if (phase === 'unkeyed' || phase === 'opened') return { text: TEXT.keys.correct.done, tag: TEXT.tags.latched };
      return UI.idle(TEXT.tags.latched);
    }
    if (key === 'handle') return phase === 'start' ? UI.idle(TEXT.tags.deadbolted) : { text: TEXT.handle.done, tag: TEXT.tags.still };
    return phase === 'end' ? { text: TEXT.thrown.done, tag: TEXT.tags.open } : UI.idle(TEXT.tags.open);
  }
  // What the figures read aloud for a phase: the result, or the state
  // (tag) where the result only asks for a button.
  function moving(r) { return r.text === UI.WORDS.idle ? { tag: r.tag } : r; }
  const VARIANTS = Object.freeze({
    thumbturn: [UI.idle(TEXT.tags.latched), { text: TEXT.thumbturn.turn.done, tag: TEXT.tags.deadbolted }, { text: TEXT.thumbturn.key.done, tag: TEXT.tags.deadbolted },
      { text: TEXT.keys.thumbturn.done, tag: TEXT.tags.latched }, { text: TEXT.keys.correct.done, tag: TEXT.tags.latched }],
    handle: [UI.idle(TEXT.tags.deadbolted), { text: TEXT.handle.done, tag: TEXT.tags.still }],
    keys: [UI.idle(TEXT.tags.deadbolted), { text: TEXT.keys.correct.done, tag: TEXT.tags.latched },
      { text: TEXT.keys.wrong.done, tag: TEXT.tags.still }, { text: TEXT.keys.thumbturn.done, tag: TEXT.tags.latched }],
    thrown: [UI.idle(TEXT.tags.open), { text: TEXT.thrown.done, tag: TEXT.tags.open }]
  });
  const COMPARE = Object.freeze({ explain: TEXT.keys.explain, pro: TEXT.keys.pro, con: TEXT.keys.con });

  // ---- What LatchSection draws (see the contract in section.js).

  // The links from a spindle (or the cylinder) to a bolt are drawn in cards
  // 3 to 5, the one operated thicker; card 6 has none.
  function rows(key, p) {
    const links = key !== 'thrown';
    const closing = p.gap > 0;
    const base = { swing: 'out', mount: 'correct', gap: p.gap, latch: p.latch, deadbolt: p.deadbolt, pin: 'none', strike: 'fit' };
    return [
      Object.assign({ title: t(TEXT.rows.latch), cut: 'latch' }, base, { marks: Object.assign({ closing: closing },
        links ? { link: { from: 'spindle', active: p.linkTop, move: 'in' } } : {}) }),
      Object.assign({ title: t(TEXT.rows.deadbolt), cut: 'deadbolt' }, base, { marks: Object.assign({ closing: closing, hit: p.hit ? 'frame' : null, held: Boolean(p.held) },
        links ? { link: { from: p.from, active: p.linkBottom, move: p.move } } : {}) })
    ];
  }
  // The parts of the strip (F8) the card moves; the rest are drawn pale.
  function active(p) {
    if (p.use === 'both') return ['cylinder', 'thumbturn'];
    return p.use === 'none' ? [] : [p.use];
  }
  function rig(key, c) {
    return '<div class="deadbolt-rig">' +
      UI.stage({ id: id(key, 'strip'), figure: 'fig-deadbolt-' + key + '-strip', cls: 'deadbolt-strip' }) +
      UI.stage({ id: id(key, 'section'), figure: 'fig-deadbolt-' + key + '-section', cls: 'deadbolt-section' }) + '</div>' +
      '<p class="note deadbolt-view-note" id="' + id(key, 'view') + '">' + UI.html(UI.tr(c, TEXT.view)) + (key === 'thumbturn' ? UI.html(UI.tr(c, TEXT.sameView)) : '') + '</p>';
  }
  function described(key) {
    const r = moving(resultOf(key));
    return UI.plain(t(r.text || r.tag || ''));
  }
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
      if (root.console) root.console.error('[deadbolt]', error);
    }
    D.placeholder(svg, { w: size.w, h: size.h, lang: ctx.lang, title: opts.title });
  }
  function draw(key) {
    const p = pose[key], desc = described(key);
    // Card 6 keeps room for the whole open door (its outside face shows in
    // both rows), as far as it opens; the other cards keep their scale.
    const room = key === 'thrown' ? { travel: GAP.thrown, whole: true } : {};
    paint(id(key, 'section'), 'draw', Object.assign({ lang: ctx.lang, title: t(TEXT.figures.section), desc: desc, view: 'case', frame: true, names: 'all', pick: null, rows: rows(key, p) }, room),
      { w: 360, h: 400 });
    // keyDir, keyTurning and keyOut go only where they are set (card 3).
    const extra = {};
    if (p.keyDir !== null) extra.keyDir = p.keyDir;
    if (p.keyTurning !== null) extra.keyTurning = p.keyTurning;
    if (p.keyOut) extra.keyOut = true;
    paint(id(key, 'strip'), 'drawStrip', Object.assign({ lang: ctx.lang, title: t(TEXT.figures.strip), desc: desc, active: active(p),
      lever: p.lever, thumbturn: p.thumbturn, key: p.key, keyIn: p.keyIn, keyTurn: p.keyTurn, keyTry: p.keyTry, tag: p.noTurn ? t(TEXT.keys.noTurn) : null }, extra),
    { w: 360, h: 130 });
  }
  function set(key, values) { Object.assign(pose[key], values); draw(key); }

  // ---- The state diagram in the fold.

  function drawFold() {
    const svg = ctx.$('deadbolt-states-figure');
    if (!svg) return;
    const now = state.current ? UI.fill(t(TEXT.diagram.now), { S: UI.plain(t(TEXT.tags[state.current])) }) : '';
    const desc = [t(TEXT.diagram.desc), now].filter(Boolean).join(ctx.en ? ' ' : '');
    drawStates(svg, { lang: ctx.lang, current: state.current, title: t(TEXT.diagram.title), desc: desc });
  }

  // ---- Pressing the buttons, and the movements.

  function stopRun(key, toEnd) {
    const run = runs[key];
    runs[key] = null;
    if (run && run.running) run.stop(toEnd);
  }
  // Show a card as its phase says. moved: the card was just moved, so the
  // state diagram marks its state.
  function settle(key, moved) {
    pose[key] = poseFor(key);
    draw(key);
    UI.endResult(ctx, id(key, 'result'), resultOf(key));
    if (key === 'keys') {
      const ids = CHOICES.map(function (c) { return id('keys', c); });
      UI.setBusy(ctx, ids, false, WHY);
      UI.setPressed(ctx, ids, done('keys') ? id('keys', state.keys.phase) : null);
      UI.setCompare(ctx, id('keys', 'compare'), done('keys') ? COMPARE : 'idle');
    } else if (key === 'thumbturn') {
      // The two buttons say what they do now: throw the deadbolt, or turn
      // it back once the door is deadbolted. Neither is marked as pressed
      // (see wayButtons).
      const ids = WAYS.map(function (w) { return id('thumbturn', w); });
      UI.setBusy(ctx, ids, false, TURN_WHY);
      sayWays();
    } else {
      // Card 4 keeps its words: the lever handle, let go, has gone back by
      // itself. Card 6 shows 最初に戻す once the door has met the frame.
      UI.setPrimary(ctx, id(key, 'go'), key === 'thrown' && done(key) ? 'done' : 'ready', TEXT[key].button);
    }
    if (moved) { state.current = LOCKS[key][state[key].phase]; drawFold(); }
  }
  // The timing of the strip (F8). A press first leaves the parts as they
  // are for a moment (hold), so that the eye can come from the button to
  // the strip before anything moves. A key goes in slowly (insert), waits
  // a little (pause) and turns (turn); a thumbturn turns (turn). The bolt
  // moves with the second half of the turn (from 45 degrees on), as it does
  // while you turn a real key or thumbturn, and the thumbturn on the room
  // side turns with a key that fits. A wrong key gives a little twice (try)
  // and its tag waits (wait).
  const TIME = Object.freeze({ hold: 200, insert: 600, pause: 120, turn: 700, try: 450, wait: 450, half: 0.5 });
  // How far the bolt has moved when the turn has gone k (0..1).
  function after(k) { return D.clamp((k - TIME.half) / (1 - TIME.half), 0, 1); }
  const MOVES = {
    // A thumbturn turns (on: it throws the deadbolt; off: it takes it back),
    // and from halfway the deadbolt moves with it. Cards 3 and 5.
    thumbturn: function (card, on) {
      return [
        { wait: TIME.hold },
        { ms: TIME.turn, step: function (k) { const a = after(k); set(card, { thumbturn: on ? k : 1 - k, linkBottom: k >= TIME.half, deadbolt: on ? a : 1 - a }); } }
      ];
    },
    // The correct key waits in front of the keyhole, goes in upright, in
    // line with the keyway, and turns a quarter turn with the plug:
    // clockwise as seen from the outside takes the deadbolt back (card 5,
    // and card 3 once the thumbturn has thrown it), the other way throws it
    // (on, card 3). From 45 degrees on, the deadbolt moves and the
    // thumbturn on the room side turns with it.
    key: function (card, on) {
      return [
        { ms: TIME.hold, step: function () { set(card, { key: 'correct', from: 'key', keyIn: 0, keyTurn: 0 }); } },
        { ms: TIME.insert, step: function (k) { set(card, { keyIn: k }); } },
        { wait: TIME.pause },
        { ms: TIME.turn, step: function (k) { const a = after(k); set(card, { keyTurn: on ? -k : k, linkBottom: k >= TIME.half, deadbolt: on ? a : 1 - a, thumbturn: on ? a : 1 - a }); } }
      ];
    },
    // Card 3: the key that threw the deadbolt, still in the keyhole, turns
    // back upright (clockwise) in the same time; from halfway the deadbolt
    // goes in and the thumbturn turns back. Then the key comes out the way
    // it went in (with no arrow: the straight arrow shows the way in).
    keyBack: function (card) {
      return [
        { wait: TIME.hold },
        { ms: TIME.turn, step: function (k) { const a = after(k); set(card, { keyTurn: k - 1, keyDir: 1, keyTurning: k, linkBottom: k >= TIME.half, deadbolt: 1 - a, thumbturn: 1 - a }); } },
        { wait: TIME.pause },
        { ms: TIME.insert, step: function (k) { set(card, { keyIn: 1 - k, keyOut: true }); } }
      ];
    },
    // Card 4: the lever handle pulls the latch bolt in; the door stays shut;
    // let go, the latch bolt goes back into the strike.
    handle: function () {
      return [
        { ms: 350, step: function (k) { set('handle', { lever: k }); } },
        { ms: 350, step: function (k) { set('handle', { linkTop: true, latch: 1 - k, held: k >= 1 }); } },
        { wait: 500 },
        { ms: 350, step: function (k) { set('handle', { lever: 1 - k, latch: k, linkTop: k < 1 }); } }
      ];
    },
    // Card 5: from deadbolted, the correct key, a wrong key or the thumbturn.
    // The key that fits and the thumbturn take the deadbolt back as above
    // (the same movements as when card 3 turns them back).
    correct: function () { return MOVES.key('keys', false); },
    // A wrong key goes all the way in, gives a little twice when it is
    // turned and comes back (the plug stays); then the tag.
    wrong: function () {
      return [
        { ms: TIME.hold, step: function () { set('keys', { key: 'wrong', from: 'key', keyIn: 0 }); } },
        { ms: TIME.insert, step: function (k) { set('keys', { keyIn: k }); } },
        { wait: TIME.pause },
        { ms: TIME.try, linear: true, step: function (k) { set('keys', { keyTry: k }); } },
        { wait: TIME.wait, step: function () { set('keys', { noTurn: true }); } }
      ];
    },
    // The thumbturn turns back, and from halfway the deadbolt goes in.
    thumbturn2: function () { return MOVES.thumbturn('keys', false); },
    // Card 6: the door closes until the square tip meets the frame.
    thrown: function () {
      return [{ ms: 600, step: function (k) { const g = lerp(GAP.thrown, GAP.frame, k); set('thrown', { gap: g, latch: latchAt(g), hit: k >= 1 }); } }];
    }
  };
  // Run a movement; with reduced motion the end shows at once.
  function run(key, parts, end) {
    stopRun(key, false);
    const finish = function () { runs[key] = null; end(); };
    if (ctx.reduced()) { finish(); return; }
    const handle = UI.play(ctx, parts, finish);
    if (handle.running) runs[key] = handle;
  }
  // Cards 4 and 6 (one main button). Card 6 shows 最初に戻す once the door
  // has met the frame. Card 4 keeps its words, and every press starts again
  // from deadbolted (as the buttons of card 5 do): the lever handle goes
  // down, the latch bolt goes in, and let go, both go back by themselves.
  function press(key) {
    if (key !== 'handle' && done(key)) {
      stopRun(key, false);
      state[key].phase = 'start';
      settle(key, true);
      return;
    }
    const again = done(key);
    if (again) {
      stopRun(key, false);
      state[key].phase = 'start';
      pose[key] = poseFor(key);
      draw(key);
    }
    UI.setPrimary(ctx, id(key, 'go'), 'busy');
    // The result keeps what it showed (and its tag) until the end, read
    // once; pressed again, card 4 shows its start (as before the first
    // press) until then.
    UI.holdResult(ctx, id(key, 'result'), again ? resultOf(key) : undefined);
    run(key, MOVES[key](), function () { state[key].phase = 'end'; settle(key, true); });
  }
  // Card 3: the thumbturn (turn) or the correct key (key) throws the
  // deadbolt, or, once the door is deadbolted, turns it back. Each
  // movement starts where the card stands; the part the button turns is
  // drawn as it is and the other pale. The key left in the keyhole by the
  // key that threw the bolt stays there only for that key to turn it back
  // (a press of the thumbturn takes it away, as a new press of card 5
  // does); with no key in the keyhole, a key goes in and turns as in card 5.
  function turnWay(way) {
    const phase = state.thumbturn.phase, back = thrownBy3();
    const inKey = back && way === 'key' && phase === 'keyed';
    const end = !back ? (way === 'turn' ? 'turned' : 'keyed') : way === 'turn' ? 'unturned' : inKey ? 'unkeyed' : 'opened';
    const moves = way === 'turn' ? MOVES.thumbturn('thumbturn', !back) : inKey ? MOVES.keyBack('thumbturn') : MOVES.key('thumbturn', !back);
    stopRun('thumbturn', false);
    const finish = function () { state.thumbturn.phase = end; settle('thumbturn', true); };
    if (ctx.reduced()) { finish(); return; }
    pose.thumbturn = Object.assign({}, POSES.thumbturn[back ? 'turned' : 'start'], {
      use: way === 'turn' ? 'thumbturn' : 'cylinder', from: way === 'turn' ? 'thumbturn' : 'key', linkBottom: false, move: back ? 'in' : 'out'
    }, inKey ? { key: 'correct', keyIn: 1, keyTurn: -1 } : {});
    const ids = WAYS.map(function (w) { return id('thumbturn', w); });
    // While it moves, every time, the result shows the words of a movement
    // with the tag of the state it starts from (as cards 4 and 5 do when
    // pressed again): the words of the turn before do not stay over a
    // movement that undoes it. The end is read once.
    UI.holdResult(ctx, id('thumbturn', 'result'), UI.idle(back ? TEXT.tags.deadbolted : TEXT.tags.latched));
    UI.setBusy(ctx, ids, true, TURN_WHY);
    draw('thumbturn');
    run('thumbturn', moves, finish);
  }
  // Card 5: every button starts again from deadbolted.
  function choose(choice) {
    stopRun('keys', false);
    const end = function () { state.keys.phase = choice; settle('keys', true); };
    if (ctx.reduced()) { end(); return; }
    state.keys.phase = 'start';
    pose.keys = Object.assign(poseFor('keys'), { use: choice === 'thumbturn' ? 'thumbturn' : 'cylinder' });
    const ids = CHOICES.map(function (c) { return id('keys', c); });
    UI.setPressed(ctx, ids, id('keys', choice));
    // Every press starts again from deadbolted: the result shows that
    // start (as before the first press) until the end, read once.
    UI.holdResult(ctx, id('keys', 'result'), resultOf('keys'));
    UI.setCompare(ctx, id('keys', 'compare'), null);
    UI.setBusy(ctx, ids, true, WHY);
    draw('keys');
    run('keys', MOVES[choice === 'thumbturn' ? 'thumbturn2' : choice](), end);
  }

  // ---- The module.

  function solid() { return root.LatchSolid || null; }
  // The lines of the folds with those of the 3D view first (as latch.js
  // puts them together; on their own when latch.js is missing).
  function legend() {
    const L = root.LatchLatchTab;
    return L && typeof L.legend === 'function' ? L.legend(TEXT.legend) : TEXT.legend;
  }
  function simplified() {
    const L = root.LatchLatchTab;
    return L && typeof L.simplified === 'function' ? L.simplified(TEXT.simplified) : TEXT.simplified;
  }
  function front(c) {
    const S = solid();
    if (S && typeof S.group === 'function') return S.group('deadbolt', c);
    return UI.group({ id: 'deadbolt-g1', title: TEXT.see, body: '' }, c);
  }
  // Card 3: the two buttons, a set (with the line under them that says why
  // they wait), each with both its words (…を回す, out; …を逆に回す, back)
  // in one place (UI.buttons with words), so that the button keeps the
  // height of the longer words when they change and nothing under it moves.
  // Neither is marked as pressed (no aria-pressed, so no check mark and no
  // fill, unlike card 5): the words of the button pressed turn to the next
  // step, so a mark would sit on what has not been done (…を逆に回す just
  // after the turn, …を回す once it is turned back). The state is told by
  // the words on the buttons and by the result and its tag; which part
  // turned, by the strip and the result.
  function waysNow() { return thrownBy3() ? 'back' : 'out'; }
  function wayButtons(c) {
    return UI.buttons({ id: TURN_SET, label: TEXT.thumbturn.label,
      items: WAYS.map(function (w) { return { id: id('thumbturn', w), words: { out: TEXT.thumbturn[w].button, back: TEXT.thumbturn[w].back }, shown: waysNow() }; }) }, c);
  }
  // Show the words for now on the two buttons of card 3.
  function sayWays() { WAYS.forEach(function (w) { UI.setWords(ctx, id('thumbturn', w), waysNow()); }); }
  function card(key, num, c) {
    const T = TEXT[key];
    const control = key === 'keys'
      ? UI.buttons({ id: SET, label: T.label, pressed: true, now: done('keys') ? id('keys', state.keys.phase) : null,
        items: CHOICES.map(function (choice) { return { id: id('keys', choice), label: T[choice].button }; }) }, c)
      : key === 'thumbturn' ? wayButtons(c)
        : UI.primary({ id: id(key, 'go'), label: key === 'thrown' && done(key) ? UI.WORDS.again : T.button }, c);
    return UI.card({
      id: 'card-deadbolt-' + key, num: num, title: T.title, lead: T.lead,
      figure: rig(key, c), control: control,
      result: UI.result({ id: id(key, 'result'), variants: VARIANTS[key], now: resultOf(key) }, c),
      notes: T.inside || T.note,
      compare: key === 'keys' ? UI.compare({ id: id('keys', 'compare'), variants: [COMPARE], now: done('keys') ? COMPARE : null }, c) : ''
    }, c);
  }
  function panel(c) {
    const lines = TEXT.states.notes.concat([TEXT.states.frame]).map(function (line) { return '<p class="note">' + UI.html(UI.tr(c, line)) + '</p>'; }).join('');
    return UI.guide(TEXT.guide, c) + front(c) +
      UI.group({ id: 'deadbolt-g2', title: TEXT.try, body: KEYS.map(function (key, i) { return card(key, i + 3, c); }).join('') }, c) +
      UI.folds([
        UI.fold({ id: 'deadbolt-states', summary: TEXT.states.summary, open: state.open.states,
          body: UI.stage({ id: 'deadbolt-states-figure', figure: 'fig-deadbolt-states', cls: 'deadbolt-states' }) + lines }, c),
        UI.fold({ id: 'deadbolt-table', summary: TEXT.table.summary, open: state.open.table, body: UI.table({ head: TEXT.table.head, rows: TEXT.table.rows }, c) }, c),
        UI.fold({ id: 'deadbolt-legend', summary: UI.WORDS.legend, open: state.open.legend, body: UI.legend(legend(), c) }, c),
        UI.fold({ id: 'deadbolt-simplified', summary: UI.WORDS.simplified, open: state.open.simplified, body: UI.list(simplified(), c) }, c)
      ]);
  }
  function bind(c) {
    ctx = c;
    Object.keys(drawn).forEach(function (k) { delete drawn[k]; });
    const S = solid();
    if (S && typeof S.bind === 'function') S.bind('deadbolt', c);
    KEYS.forEach(function (key) {
      if (key === 'keys') CHOICES.forEach(function (choice) { UI.onPress(c, id('keys', choice), function () { choose(choice); }); });
      else if (key === 'thumbturn') WAYS.forEach(function (way) { UI.onPress(c, id('thumbturn', way), function () { turnWay(way); }); });
      else UI.onPress(c, id(key, 'go'), function () { press(key); });
      pose[key] = poseFor(key);
      draw(key);
    });
    drawFold();
    ['states', 'table', 'legend', 'simplified'].forEach(function (name) {
      UI.trackFold(c, 'deadbolt-' + name, function (open) { state.open[name] = open; });
    });
  }
  function show(c) {
    const S = solid();
    if (S && typeof S.show === 'function') S.show('deadbolt', c);
  }
  function stop(c, why) {
    const S = solid();
    if (S && typeof S.stop === 'function') S.stop('deadbolt', c, why);
    if (why === 'blur') return;
    KEYS.forEach(function (key) { stopRun(key, true); });
  }
  // The names ending in -start show a card as the page opens (before its
  // buttons), for the link of its round number; like the page, they mark
  // no state in the diagram of the fold.
  const OWN = Object.freeze({
    'deadbolt-thumbturn-start': ['thumbturn', 'start'], 'thumbturn-deadbolted': ['thumbturn', 'turned'], 'key-deadbolted': ['thumbturn', 'keyed'],
    'deadbolt-handle-start': ['handle', 'start'], 'deadbolted-handle': ['handle', 'mid'],
    'deadbolt-keys-start': ['keys', 'start'], 'key-correct': ['keys', 'correct'], 'key-wrong': ['keys', 'wrong'], 'thumbturn-inside': ['keys', 'thumbturn'],
    'deadbolt-thrown-start': ['thrown', 'start'], 'deadbolt-thrown-close': ['thrown', 'end'], 'lock-states': null
  });
  function scene(name, c) {
    ctx = c;
    if (!Object.prototype.hasOwnProperty.call(OWN, name)) {
      const S = solid();
      if (S && typeof S.scene === 'function') return S.scene(name, c);
      return C.SCENES.deadbolt.indexOf(name) >= 0 ? { card: 'deadbolt-g1' } : null;
    }
    const own = OWN[name];
    if (!own) {
      // The diagram alone: the fold opens, and no state is marked.
      state.current = null;
      state.open.states = true;
      ctx.$('deadbolt-states').open = true;
      drawFold();
      return { card: 'deadbolt-states' };
    }
    stopRun(own[0], false);
    state[own[0]].phase = own[1];
    const first = own[1] === 'start';
    settle(own[0], !first);
    if (first) { state.current = null; drawFold(); }
    return { card: 'card-deadbolt-' + own[0] };
  }

  // ---- F7: the three states of a front door lock and the operations
  // between them (this tab's fold and 座学06). The state now has a thick
  // outline and a light screen; a wrong key loops back to deadbolted; the
  // line of opening without the key is dotted, with its name only.
  // opts: { lang, current: 'open'|'latched'|'deadbolted'|null, title, desc }
  const STATES = Object.freeze(['open', 'latched', 'deadbolted']);
  // 400 wide: the text (16) stays 11px or more in a card 280px wide (the
  // tab 座学 at a width of 320px). 518 high: the loops under 本締まり stand
  // 2 below its box (LOOP_GAP), with their names under them.
  const VIEW = Object.freeze({ w: 400, h: 518 });
  // How far the ends of a loop stand from the box, as the straight arrows
  // between the boxes do: the tip of a head does not touch the box.
  const LOOP_GAP = 2;
  // Boxes one under another; the operations run in three lanes between them.
  const BOX = Object.freeze({ x: 90, w: 220, open: [20, 48], latched: [168, 64], deadbolted: [352, 64] });
  const LANE = Object.freeze({ down: 130, up: 190, without: 290 });
  const SIZE = 16, LEAD = 20;
  function drawStates(svg, opts) {
    const o = opts || {};
    const en = o.lang === 'en';
    const pick = function (pair) { return pair[en ? 1 : 0]; };
    D.reset(svg, { w: VIEW.w, h: VIEW.h, title: o.title || pick(TEXT.diagram.title), desc: o.desc || pick(TEXT.diagram.desc) });
    const current = STATES.indexOf(o.current) >= 0 ? o.current : null;
    // Lines of text, centered on y.
    const lines = function (parent, x, y, list, anchor, part) {
      const group = D.g(parent, { 'data-part': part });
      const top = y - (list.length - 1) * LEAD / 2 + SIZE * 0.36;
      list.forEach(function (s, i) { D.haloText(group, x, top + i * LEAD, s, { 'font-size': SIZE, 'text-anchor': anchor }); });
      return group;
    };
    const box = function (name) {
      const y = BOX[name][0], h = BOX[name][1], on = name === current;
      const group = D.g(svg, { 'data-part': 'state', 'data-state': name, 'data-current': on ? 'true' : 'false' });
      D.rect(group, BOX.x, y, BOX.w, h, { rx: 10, fill: on ? '#dde3e6' : D.PAPER, 'stroke-width': on ? 4.5 : 1.8 });
      lines(group, BOX.x + BOX.w / 2, y + h / 2, pick(TEXT.diagram[name]), 'middle');
    };
    const bottom = function (name) { return BOX[name][0] + BOX[name][1]; };
    const opArrow = function (x, y1, y2, part) {
      return D.arrow(svg, x, y1, x, y2, { width: 2.6, head: 11, headWidth: 12, fill: D.INK, part: part });
    };
    STATES.forEach(box);
    // Between 扉が開いた状態 and 仮締まり.
    const a1 = bottom('open') + 2, b1 = BOX.latched[0] - 2, m1 = (a1 + b1) / 2;
    opArrow(LANE.down, a1, b1, 'op-close');
    opArrow(LANE.up, b1, a1, 'op-handle');
    lines(svg, LANE.down - 8, m1, pick(TEXT.diagram.close), 'end', 'op-close-label');
    lines(svg, LANE.up + 8, m1, pick(TEXT.diagram.handle), 'start', 'op-handle-label');
    // Between 仮締まり and 本締まり.
    const a2 = bottom('latched') + 2, b2 = BOX.deadbolted[0] - 2, m2 = (a2 + b2) / 2;
    opArrow(LANE.down, a2, b2, 'op-lock');
    opArrow(LANE.up, b2, a2, 'op-unlock');
    lines(svg, LANE.down - 8, m2, pick(TEXT.diagram.lock), 'end', 'op-lock-label');
    lines(svg, LANE.up + 8, m2, pick(TEXT.diagram.unlock), 'start', 'op-unlock-label');
    const without = D.g(svg, { 'data-part': 'op-without-key' });
    D.line(without, LANE.without, b2, LANE.without, a2 + 11, { 'stroke-width': 1.6, 'stroke-dasharray': D.LINE.before.dash });
    D.head(without, LANE.without, a2, 270, { length: 11, width: 11 });
    lines(svg, LANE.without + 8, m2, pick(TEXT.diagram.without), 'start', 'op-without-key-label');
    // A wrong key: a loop under 本締まり, back where it started. The loop
    // starts and ends LOOP_GAP under the box (its names follow it down).
    const c3 = bottom('deadbolted') + LOOP_GAP, loopX = BOX.x + BOX.w / 2;
    D.arcArrow(svg, loopX, c3, 18, 0, 180, { part: 'op-wrong-key', width: 2.2 });
    lines(svg, loopX + 26, c3 + 28, pick(TEXT.diagram.wrong), 'start', 'op-wrong-key-label');
    // The handle on a deadbolted door (card 4): a loop of its own under
    // 本締まり, left of the loop of the wrong key, back where it started;
    // its name under it, and a short note under the name (the latch bolt
    // goes in, the door stays shut).
    const handleX = BOX.x + 30;
    D.arcArrow(svg, handleX, c3, 18, 0, 180, { part: 'op-handle-deadbolted', width: 2.2 });
    lines(svg, handleX + 6, c3 + 46, pick(TEXT.diagram.handleLoop), 'middle', 'op-handle-deadbolted-label');
    lines(svg, handleX + 6, c3 + 80, pick(TEXT.diagram.handleNote), 'middle', 'op-handle-deadbolted-note');
    return svg;
  }

  return Object.freeze(C.register({
    id: 'deadbolt', TEXT: TEXT, panel: panel, bind: bind, show: show, stop: stop, scene: scene, drawStates: drawStates,
    // For the tests: the teaching values and the scenes of group 2.
    GAP: GAP, STATES: STATES, VIEW: VIEW, LOOP_GAP: LOOP_GAP, TIME: TIME, SCENES: Object.freeze(Object.keys(OWN))
  }));
}));
