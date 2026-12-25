(function (root, factory) {
  'use strict';

  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.LatchDoorTab = api;
}(typeof globalThis === 'object' ? globalThis : this, function (root) {
  'use strict';
  const C = root.LatchCore, UI = root.LatchUI, D = root.LatchDiagrams;

  // The tab 「ドアまわり」.
  //   group 1  card 1  the parts of a front door from the front (figure E1)
  //   group 2  card 2  choose the swing (the plan E2, moved automatically)
  //            card 3  open and close the door (E2, dragged or set with the slider)
  //   group 3  card 4  the side of the hinges (the plan of the handing E3; an
  //                    outswing door turns half round from the way up of
  //                    cards 2 and 3 the first time it comes into sight, and
  //                    again at each press of もう一度回す on the plan)
  //            card 5  look from the other side (E3 turned half round)
  //   group 4  card 6  the edge of the door from above (drawn by LatchSection)
  //   folds    the four combinations (E3 x 4), the legend, what is simplified
  // Cards 3-5 use the swing chosen in card 2, and card 5 the hinges of
  // card 4; a new choice there sets the later cards back to their start.
  // drawHanding (E3) is shared with the tab 座学 (card 03).
  // The state lives here: nothing is saved, and a change of language keeps it.

  const TEXT = {
    guide: ['扉と戸枠のまわりの部品の名前を確かめ、扉をドラッグで開け閉めして、外開きと内開き、右勝手と左勝手の違いを見ます。',
      'Check the names of the parts around a door and its frame, drag the door open and shut, and see how outward and inward opening, and right-hand and left-hand doors, differ.'],
    // What this tool calls a bolt (閂), under the guide, then in one short
    // sentence how the glossaries of lock makers and crime-prevention guides
    // use the word (for the deadbolt), in the words of the help, which says
    // more under 閂. In English it is the Japanese word kannuki (the English
    // word bolt is never said to mean the deadbolt).
    bolt: ['扉と戸枠の境界をまたいで扉を留める棒を、閂' + UI.nw('（かんぬき）') + 'と呼びます。このツールでは説明のために、ラッチボルトとデッドボルトの2本をまとめて閂と呼び、先の形の違いと動きを見ていきます。錠のメーカーの用語集や防犯の案内では、デッドボルトを' + UI.nw('「かんぬき」') + 'と書いています。くわしくは、画面の上の「?」で開くヘルプの' + UI.nw('「言葉」') + 'にまとめています。',
      'A bar that reaches from a door into its frame to hold the door shut is a bolt. This tool looks at two such bolts together, the latch bolt and the deadbolt, and shows how their tips differ and how they move. In Japanese, this tool calls both of them kannuki, while Japanese lock makers’ glossaries and crime-prevention guides use kannuki for the deadbolt alone. There is more under Words in the help (the ? button at the top).'],
    boltLink: ['門と玄関の閂の図（座学01）', 'A gate bolt and a door bolt (card 01 in the Learn tab)'],
    groups: [['部品の名前', 'Names of the parts'], ['外開きと内開き', 'Opening outward and inward'],
      ['右勝手と左勝手', 'Right-hand and left-hand doors'], ['扉の端の断面', 'A section of the door edge']],
    // Sides, as the result sentences use them.
    side: { outside: ['室外側', 'the outside'], room: ['室内側', 'the room side'] },
    place: { outside: ['室外側', 'outside'], room: ['室内側', 'room side'] },
    space: { outside: ['室外', 'Outside'], room: ['室内', 'Room'] },
    lr: { right: ['右', 'right'], left: ['左', 'left'] },
    swing: { out: ['外開き', 'Opens outward'], in: ['内開き', 'Opens inward'] },
    hand: { right: ['右勝手', 'Right-hand (seen from the pull side)'], left: ['左勝手', 'Left-hand (seen from the pull side)'] },
    names: ['部品の名前', 'Names of the parts'],
    pickStart: ['部品の名前を押すと、ここに説明が出ます。', 'Press the name of a part to read about it here.'],
    m1: {
      title: ['正面から見た|扉の部品', 'The parts of a door, seen from the front'],
      lead: ['住宅の玄関の扉を、室外側（家の外）と室内側（家の中）から見た図です。部品の名前を押すと、図のその部品が太い線で示されます。',
        'A front door of a home, seen from outside (out of the house) and from the room side (inside the house). Press the name of a part, and the part is shown with a thick line in the drawing.'],
      parts: [
        { id: 'door', name: ['扉', 'Door'], text: ['開け閉めする板で、蝶番で戸枠に取り付けます。', 'The panel you open and close, fixed to the door frame with hinges.'] },
        { id: 'frame', name: ['戸枠', 'Door frame'], text: ['壁にあけた出入り口のまわりを囲む部分で、閉めた扉はこの中に納まります。', 'The part round the doorway in the wall; the closed door sits inside it.'] },
        // The other name (丁番) is a sentence of its own, outside the brackets.
        { id: 'hinge', name: ['蝶番|（ちょうつがい）', 'Hinge'], text: ['扉と戸枠をつなぐ金具です。扉は蝶番の軸を中心に回って開け閉めします。この扉では室外側に見えます。扉や窓などの' + UI.nw('建具（たてぐ）') + 'の資料では、' + UI.nw('丁番（ちょうばん）') + 'とも呼びます。', 'The metal fittings that join the door to the frame. The door turns on their pins to open and close. On this door, they show on the outside.'] },
        { id: 'hinge-side', name: ['吊元|（つりもと）', 'Hinge side'], text: ['扉の左右の縁のうち、蝶番のある側です。', 'Of the two side edges of the door, the one with the hinges.'] },
        { id: 'lock-side', name: ['戸先|（とさき）', 'Lock side'], text: ['扉の左右の縁のうち、錠のある側です。', 'Of the two side edges of the door, the one with the lock.'] },
        { id: 'handle', name: ['ハンドル', 'Handle'], text: ['扉を開け閉めするときに持つ取っ手で、図の形はレバーハンドルです（丸いノブの形もあります）。', 'The grip you hold to open and close the door; drawn as a lever handle (some are round knobs).'] },
        { id: 'cylinder', name: ['シリンダー', 'Cylinder'], text: ['室外側から鍵を差し込む部品で、鍵穴は中で回る筒（内筒）にあり、合う鍵を回すと施錠' + UI.nw('（せじょう）') + 'と開錠' + UI.nw('（かいじょう）') + 'ができます。', 'The part you put a key into from outside: the keyway is in the turning part inside (the plug), and turning the correct key locks and unlocks the door.'] },
        { id: 'thumbturn', name: ['サムターン', 'Thumbturn'], text: ['室内側のつまみで、鍵を使わずに施錠' + UI.nw('（せじょう）') + 'と開錠' + UI.nw('（かいじょう）') + 'ができます。', 'The knob on the room side that locks and unlocks the door without a key.'] }
      ],
      figTitle: ['玄関の扉を室外側と室内側から見た図', 'A front door seen from outside and from the room side'],
      figDesc: ['左は室外側から、右は室内側から見た同じ扉です。', 'On the left, the door from outside; on the right, the same door from the room side.'],
      caption: { outside: ['室外側から', 'From outside'], room: ['室内側から', 'From the room side'] }
    },
    m2: {
      title: ['開きを|選ぶ', 'Choose the swing'],
      lead: [['室内から見て、外へ開く扉を外開き、室内へ開く扉を内開きと呼びます。日本の住宅の玄関は、外開きが多いといわれます。',
        'Seen from the room, a door that swings away from the room is said to open outward, and one that swings into the room is said to open inward. In Japan, the front doors of homes are said to open outward more often than inward.'],
        ['図は、扉と壁を真上から見たところです。灰色の面は壁、斜線は戸枠、濃い斜線は戸当たりです。',
          'The drawing shows the door and the wall from above. The gray areas are the wall, the hatching is the door frame, and the dark hatching is the door stop.']],
      // Right under the figure (read after it): why the plan shows the door
      // stop twice. It runs along three sides of the frame, and seen from
      // above only the two side pieces show. 上枠 and 縦枠 are named as
      // parts of 戸枠, here only.
      stops: ['戸当たりは、戸枠の' + UI.nw('上枠（うわわく）') + 'と左右の' + UI.nw('縦枠') + 'の' + UI.nw('3方') + 'にあります。真上から見たこの図では、左右の' + UI.nw('2か所') + 'に見えます。',
        'The door stop runs along the top and both sides of the frame. Seen from above, it shows on both sides.'],
      label: ['開き', 'Swing'],
      result: { out: ['扉は室外側へ開きます。', 'The door opens to the outside.'], in: ['扉は室内側へ開きます。', 'The door opens into the room.'] },
      compare: {
        out: {
          explain: ['蝶番が室外側に、戸当たりが室内側にあるので、扉は室外側にしか開きません。', 'The hinges are on the outside and the door stop is on the room side, so the door opens only to the outside.'],
          pro: ['扉が室内側に開かないので、脱いだ靴を玄関に置いたままにできます。', 'The door does not swing into the room, so shoes taken off can stay in the entrance.'],
          con: ['扉を開けるときは、室外側に扉が回るだけの空きが要ります。', 'Opening the door needs room outside for it to swing.']
        },
        in: {
          explain: ['蝶番が室内側に、戸当たりが室外側にあるので、扉は室内側にしか開きません。', 'The hinges are on the room side and the door stop is on the outside, so the door opens only into the room.'],
          pro: ['扉を開けても、室外側の通り道をふさぎません。', 'Opening the door does not block the way outside.'],
          con: ['扉が回る所には物を置けず、玄関なら脱いだ靴に扉が当たります。', 'Nothing can be left where the door swings, and at a front door, the door hits the shoes people have taken off.']
        }
      },
      // Under the card: the upsides and downsides above are about daily
      // life; how the two differ in guarding the door is in 座学15.
      foot: ['守りの面での違いは、' + UI.lesson('15', '座学15') + 'で見ます。', 'For how the two differ in guarding the door, see ' + UI.lesson('15', 'card 15 in the Learn tab') + '.']
    },
    m3: {
      title: ['扉を|開け閉めする', 'Open and close the door'],
      lead: ['戸先にある丸い印をドラッグして、扉を開け閉めします。閉めた扉を、反対の向きにも動かしてみてください。',
        'Drag the round mark at the lock side to open and close the door. Try moving the closed door the other way as well.'],
      slider: ['扉を開いた角度', 'Opening angle'],
      zero: ['0度（閉まっている）', '0 degrees (shut)'],
      degrees: ['{θ}度', '{D}'],
      shutText: ['閉まっている', 'shut'],
      openText: ['{S}へ{θ}度開いている', 'open {D} toward {S}'],
      closed: ['扉は閉まっていて、戸当たりに当たっています。', 'The door is shut, resting against the door stop.'],
      open: ['扉は{S}へ{θ}度開いています。', 'The door is open {D} toward {S}.'],
      blocked: ["扉は戸当たりに当たって、{S'}へは開きません。", "The door meets the door stop and does not open toward {S'}."],
      shut: ['閉まっている', 'Shut'],
      opened: ['開いている', 'Open'],
      note: ['閉めた扉を戸枠に留めておく棒は、「ラッチボルト」タブで見ます。', 'The bolt that holds a closed door to its frame is shown in the Latch bolt tab.']
    },
    m4: {
      title: ['蝶番の側を|選ぶ', 'Choose the side of the hinges'],
      // The second line sits right above the drawing. It says who stands at
      // the bottom (the person who pulls the door open), where that person
      // stands for the swing chosen in card 2, and how the drawing then
      // stands to the one of cards 2 and 3, in two sentences (the tag over
      // the plan shows the half turn, and the plan of an outswing door
      // turns from the way up of cards 2 and 3 the first time it comes into
      // sight): for a door that opens outward, the
      // person stands outside, so the drawing is the one of cards 2 and 3
      // turned 180 degrees, the room at the top (top and bottom, and left
      // and right, change places); for one that opens inward, the person
      // stands in the room, so it is the same way up, the outside at the
      // top. It changes with the swing (view[swing]).
      lead: [['勝手' + UI.nw('（かって）') + 'は、蝶番が右と左のどちらにあるかで扉を分ける呼び方です。このツールでは、扉を手前に引いて開ける側から見て決めます。',
        'The handing of a door tells whether its hinges are on the right or the left. In this tool, it is named from the side where you pull the door toward you to open it.'],
        ['図は、扉を手前に引いて開ける人を下に置いて描いています。外開きではその人が室外に立つので、2と3の図を180度回した向き（上が室内）になり、上下も左右も入れ替わります。',
          'The drawing puts the person who pulls the door open at the bottom. For a door that opens outward, that person stands outside, so this is the drawing of cards 2 and 3 turned 180 degrees (the room at the top): top and bottom, and left and right, change places.']],
      view: {
        out: ['図は、扉を手前に引いて開ける人を下に置いて描いています。外開きではその人が室外に立つので、2と3の図を180度回した向き（上が室内）になり、上下も左右も入れ替わります。',
          'The drawing puts the person who pulls the door open at the bottom. For a door that opens outward, that person stands outside, so this is the drawing of cards 2 and 3 turned 180 degrees (the room at the top): top and bottom, and left and right, change places.'],
        in: ['図は、扉を手前に引いて開ける人を下に置いて描いています。内開きではその人が室内に立つので、2と3の図と同じ向き（上が室外）です。',
          'The drawing puts the person who pulls the door open at the bottom. For a door that opens inward, that person stands in the room, so this is the same way up as the drawing of cards 2 and 3 (the outside at the top).']
      },
      label: ['蝶番の側', 'Side of the hinges'],
      right: ['蝶番を右に付ける', 'Hinges on the right'],
      left: ['蝶番を左に付ける', 'Hinges on the left'],
      result: ['引いて開ける側（{P}）から見て蝶番が{H}にあるので、この扉は{H}勝手です。', 'Seen from the pull side ({P}), the hinges are on the {H}, so this is a {H}-hand door.'],
      // Two lines shown when a new swing in card 2 has set this card back to
      // its start (the hinges go back to where they are in the plan of card
      // 2), both hidden again once a button of this card is pressed.
      // reason, right under the buttons, where the eye goes from a button
      // that changed by itself: why this door is the one chosen now ({S}:
      // the swing chosen in card 2; {B}: the side of the hinges, from
      // fitted). The result keeps its height and its place under it.
      reason: ['2で{S}を選んだので、{B}扉から始めます。', 'You chose “{S}” in card 2, so this card starts with the hinges on the {B}.'],
      fitted: { right: ['蝶番を右に付けた', 'right'], left: ['蝶番を左に付けた', 'left'] },
      // Under the result: why the handing follows. changed: the button
      // changed by itself; kept: it was already chosen (the hinges still
      // moved). {R}: for a door that opens outward, the line that this
      // drawing is the drawing of card 2 turned 180 degrees (empty for one
      // that opens inward).
      changed: ['{R}蝶番の場所は2の図と同じですが、引いて開ける側が{P}に変わったので、{H}勝手になります。',
        '{R}The hinges are where they are in the drawing of card 2, but the pull side is now {P}, so the door is {H}-hand.'],
      kept: ['ボタンは「{B}」のままですが、蝶番は2の図と同じ場所に戻りました。{R}引いて開ける側が{P}に変わったので、{H}勝手になります。',
        '“{B}” stays chosen, but the hinges went back to where they are in the drawing of card 2. {R}The pull side is now {P}, so the door is {H}-hand.'],
      turned: ['この図は、2の図を180度回した向きです。', 'This drawing is the drawing of card 2 turned 180 degrees. '],
      // The button on the plan (a door that opens outward): the half turn
      // from the way up of cards 2 and 3 once more. The words shown are
      // short; the name read aloud holds them and says what turns, from
      // where.
      replay: { label: ['もう一度回す', 'Replay'], name: ['2・3の図の向きから、図をもう一度回す', 'Replay the turn from the way up of cards 2 and 3'] }
    },
    m5: {
      title: ['見る側を|変える', 'Change the side you look from'],
      lead: ['同じ扉を、反対側から見ます。勝手を言うときは、どちら側から見ているかも確かめます。',
        'Look at the same door from the other side. When you name the handing, also check which side you are looking from.'],
      toOther: ['反対側から見る', 'Look from the other side'],
      toPull: ['引いて開ける側から見る', 'Look from the pull side'],
      pull: ['引いて開ける側（{P}）から見ると蝶番は{H}にあり、この扉は{H}勝手です。', 'Seen from the pull side ({P}), the hinges are on the {H}, and this is a {H}-hand door.'],
      other: ["反対側（{O}）から見ると、蝶番のある側は{H'}になります。", "Seen from the other side ({O}), the side with the hinges is on the {H'}."],
      still: ['{H}勝手のまま', 'Still {H}-hand (seen from the pull side)'],
      note: ['勝手をどちら側から見て決めるかは、メーカーや扉の種類によって違うことがあります。', 'Which side the handing is named from can differ between makers and kinds of doors.']
    },
    m6: {
      title: ['真上から見た|扉の端', 'The door edge seen from above'],
      lead: ['閉めた外開きの扉の端と戸枠を、錠の高さで水平に切って真上から見た図です（2で内開きを選んでも、この図は外開きのままです）。上の段はラッチボルト、下の段はデッドボルトの高さで切っていて、どちらの段も室内側を下にしています。',
        'The edge of a closed door that opens outward and the frame, cut level at the height of the lock and seen from above (it stays an outward-opening door even if you choose inward in card 2). The upper row is cut at the height of the latch bolt and the lower row at the height of the deadbolt; in both rows the room side is at the bottom.'],
      parts: [
        { id: 'edge', name: ['木口|（こぐち）', 'Door edge'], text: ['扉の厚みの側にある細い面で、戸先の木口にフロントが付きます。', 'The narrow face along the thickness of the door; the faceplate is fixed to the door edge on the lock side.'] },
        { id: 'faceplate', swatch: 'plate', name: ['フロント', 'Faceplate'], text: ['木口に見える金属の板で、ラッチボルトとデッドボルトはここから出入りします。', 'The metal plate you see on the door edge; the latch bolt and the deadbolt come out and go in through it.'] },
        { id: 'case', swatch: 'case', name: ['錠箱|（じょうばこ）', 'Lock case'], text: ['扉の中に埋め込まれた箱で、ハンドル・サムターン・シリンダー（鍵）の動きを、中の仕組み（図では省略）で棒に伝えます。', 'The box set into the door; the parts inside it (not drawn) pass the movement of the handle, the thumbturn and the cylinder (the key) on to the bolts.'] },
        { id: 'latch', swatch: 'latch', name: ['ラッチボルト', 'Latch bolt'], text: ['扉を閉めるだけで受座の穴に入る棒で、先の片側が斜めになっています（「ラッチボルト」タブ）。', 'The bolt that goes into the strike opening when you just close the door, with one side of its tip slanted (the Latch bolt tab).'] },
        { id: 'deadbolt', swatch: 'deadbolt', name: ['デッドボルト', 'Deadbolt'], text: ['鍵かサムターンで出し入れする、先が四角い棒です（「デッドボルト」タブ）。', 'The bolt with a square tip that a key or the thumbturn moves in and out (the Deadbolt tab).'] },
        { id: 'strike', swatch: 'plate', name: ['受座|（うけざ）', 'Strike'], text: ['戸枠に付く金具（ストライク）で、棒が入る穴があります。', 'The metal plate on the door frame, with an opening for the bolts.'] },
        { id: 'lip', name: ['受座の舌', 'Strike lip'], text: ['受座の縁の曲がった所で、閉まってくるラッチボルトの斜面がここを滑ります。', 'The curved edge of the strike; the bevel of a closing latch bolt slides along it.'] },
        { id: 'strike-box', swatch: 'box', name: ['箱受|（はこうけ）', 'Strike box'], text: ['受座の裏で穴の奥を覆う箱で、穴に入った棒の先はこの中に納まります（トロヨケとも呼びます）。', 'The box behind the strike that closes off the back of the opening; the tip of a bolt in the opening sits inside it.'] },
        { id: 'door-stop', swatch: 'hatch', name: ['戸当たり', 'Door stop'], text: ['戸枠から張り出した所で、閉めた扉はここに当たって止まります（この扉では室内側）。', 'The part that sticks out from the frame; the closed door rests against it (on the room side for this door).'] }
      ],
      rows: { latch: ['ラッチボルトの高さ', 'At the latch bolt'], deadbolt: ['デッドボルトの高さ', 'At the deadbolt'] },
      figTitle: ['閉めた扉の端と戸枠を真上から見た断面図', 'A section of the edge of a closed door and the frame, seen from above'],
      figDesc: ['上の段はラッチボルト、下の段はデッドボルトの高さで切った図で、どちらの段も室内側が下です。', 'The upper row is cut at the height of the latch bolt and the lower row at the height of the deadbolt; in both rows the room side is at the bottom.'],
      // Right after the lead, before the nine names: the two to tell apart
      // first.
      first: ['まずは、上の段のラッチボルトと下の段のデッドボルトを見分けられれば十分です。', 'First, it is enough to tell the latch bolt (upper row) from the deadbolt (lower row).'],
      // Under the names: where the rest come back.
      note: [['この向きの断面図と部品の名前は、ほかのタブでも使います。', 'Sections drawn this way, and the names of the parts, are used in the other tabs too.']]
    },
    // The plans (E2).
    plan: {
      title: { out: ['外開きの扉と戸枠を真上から見た図', 'A door that opens outward and its frame, seen from above'], in: ['内開きの扉と戸枠を真上から見た図', 'A door that opens inward and its frame, seen from above'] },
      hinge: ['蝶番', 'Hinge'], stop: ['戸当たり', 'Door stop'], frame: ['戸枠', 'Door frame'], hit: ['ここで当たる', 'It hits here']
    },
    // The plans of the handing (E3).
    hand3: {
      short: { out: ['外開き', 'Outward'], in: ['内開き', 'Inward'] },
      handName: { right: ['右勝手', 'right-hand'], left: ['左勝手', 'left-hand'] },
      join: ['・', ', '],
      hingePull: ['蝶番：{H}', 'Hinges: {H}'],
      hingeOther: ['蝶番のある側：{H}', 'Side with the hinges: {H}'],
      viewerSide: { left: ['左', 'Left'], right: ['右', 'Right'] },
      // Under the viewer: which side, and the space the viewer stands in
      // ({P}: 室外 or 室内), so that who looks from where is read at once.
      view: { pull: ['引いて開ける側（{P}）から見る', 'Seen from the pull side ({P})'], other: ['反対側（{P}）から見る', 'Seen from the other side ({P})'] },
      at: { outside: ['室外', 'outside'], room: ['室内', 'the room'] },
      desc: { pull: ['引いて開ける側を下にして描いた図です。', 'Drawn with the pull side at the bottom.'], other: ['反対側を下にして描いた図です。', 'Drawn with the other side at the bottom.'] },
      // Cards 4 and 5: the tag at the top edge, how the drawing stands to
      // the plans of cards 2 and 3 (the room at the top: turned 180
      // degrees, after a small drawing of the half turn, on two lines
      // split at |; the outside at the top: the same way up, on one line).
      orient: { turned: ['2・3の図を|180度回した向き', 'Cards 2 and 3 |turned 180 degrees'], same: ['2・3の図と同じ向き', 'Same way up as cards 2 and 3'] },
      // The words in the two small boxes of that drawing: the spaces above
      // and below the wall, named as at the edges of the plan (in English
      // Out, short for Outside, so that the boxes and the two lines fit).
      mini: { outside: ['室外', 'Out'], room: ['室内', 'Room'] }
    },
    four: {
      summary: ['開きと勝手の4通り（図）', 'The four combinations of swing and handing (figures)'],
      example: ['（このツールの玄関の例）', ' (the front door of this tool)'],
      notes: [['どの図も、引いて開ける側を下にして描きました。', 'Every drawing has the pull side at the bottom.'],
        ['勝手をどちら側から見て決めるかは、メーカーや扉の種類によって違うことがあります。', 'Which side the handing is named from can differ between makers and kinds of doors.']]
    },
    legend: [
      { swatch: 'wall', text: ['灰色の面：壁の切り口', 'Gray area: the cut wall'] },
      { swatch: 'hatch', text: ['斜線：戸枠', 'Hatching: door frame'] },
      { swatch: 'door-stop', text: ['濃い斜線：戸当たり', 'Dark hatching: door stop'] },
      { swatch: 'door-plan', text: ['白い板と太い輪郭：扉', 'White board with a thick outline: door'] },
      { swatch: 'hinge', text: ['黒い丸：蝶番の軸', 'Black dot: the pin of the hinges'] },
      { swatch: 'arc', text: ['細かい点線の弧：戸先が通る道筋', 'Fine dotted arc: the path of the lock side'] },
      { swatch: 'before', text: ['細かい点線の四角：閉まっていたときの扉の位置', 'Fine dotted rectangle: where the closed door was'] },
      { swatch: 'drag', text: ['中を塗った丸と細い輪：ドラッグできる所', 'Filled dot in a thin ring: where you can drag'] },
      { swatch: 'hit', text: ['太い輪と「ここで当たる」：戸当たりに当たった所', 'Thick ring and “It hits here”: where the door meets the door stop'] },
      { swatch: 'viewer', text: ['人の形：見る人', 'Figure of a person: the viewer'] },
      { swatch: 'case', text: ['（断面図）破線の四角：錠箱', '(Sections) Dashed box: lock case'] },
      { swatch: 'dots', text: ['（断面図）点々の模様：ラッチボルトの斜面', '(Sections) Dots: the bevel of the latch bolt'] },
      { swatch: 'box', text: ['（断面図）実線の箱：箱受', '(Sections) Box with a solid line: strike box'] }
    ],
    simple: [
      ['平面図の扉にはハンドルと錠を描いていない（扉を留める棒は「ラッチボルト」タブで見る）', 'The plans show no handle or lock on the door (the bolt that holds the door is shown in the Latch bolt tab).'],
      ['扉の厚み・戸当たり・蝶番は見やすいように大きく描いた', 'The thickness of the door, the door stop and the hinges are drawn larger to be easy to see.'],
      ['扉は90度まで開く形にした（実際に開く角度は扉によって違う）', 'The door opens up to 90 degrees (how far a real door opens differs from door to door).'],
      ['開けた扉を自動で閉める装置は描いていない。手を離すと、扉はその角度で止まる', 'No door closer (a device that shuts an open door by itself) is drawn. When you let go, the door stays at that angle.'],
      ['蝶番の数・形・位置は製品によって違う', 'The number, shape and position of the hinges differ between products.'],
      ['寸法と比は教材のために決めた値', 'The sizes and ratios are values chosen for teaching.']
    ]
  };

  const tr = (lang, pair) => UI.tr({ lang: lang }, pair);
  const n = D.n;
  const SWINGS = ['out', 'in'], HINGES = ['right', 'left'], VIEWS = ['pull', 'other'];
  function check(value, list, name) {
    if (list.indexOf(value) < 0) throw new RangeError(name + ' must be one of: ' + list.join(', ') + '.');
    return value;
  }
  function degrees(lang, value) { return lang === 'en' ? value + (value === 1 ? ' degree' : ' degrees') : value + '度'; }

  // ---- The state (not saved; kept across a change of language).

  const state = {
    pickFront: null,                    // card 1: the part chosen, or null
    swing: 'out',                       // card 2: the swing chosen (cards 3-5 use it)
    shown: { swing: 'out', angle: 90 }, // card 2: what its plan shows (it moves to the choice)
    move: { angle: 0, blocked: false }, // card 3
    hinge: C.startHinge('out'),         // card 4 (seen from the pull side)
    swingChanged: false,                // card 4 was set back by a new swing in card 2 (a line under its result says why)
    hingeBefore: null,                  // card 4: the side of the hinges chosen before that
    view: { side: 'pull', turn: 0 },    // card 5: the side chosen, and the turn drawn (0..1)
    pickEdge: null,                     // card 6
    open: { four: false, legend: false, simple: false }
  };
  const runs = { swing: null, view: null, hinge: null };
  let ctx = null, drag = null, frame = 0, speak = null, escBound = false, introBound = false;

  const FRONT_IDS = TEXT.m1.parts.map(p => 'door-m1-' + p.id);
  const EDGE_IDS = TEXT.m6.parts.map(p => 'door-m6-' + p.id);
  const SWING_IDS = ['door-m2-out', 'door-m2-in'];
  const HINGE_IDS = ['door-m4-right', 'door-m4-left'];
  const REPLAY_ID = 'door-m4-replay';

  // ---- Small shapes.

  function rectPath(x0, y0, x1, y1) { return 'M ' + n(x0) + ' ' + n(y0) + ' H ' + n(x1) + ' V ' + n(y1) + ' H ' + n(x0) + ' Z'; }
  function roundPath(x0, y0, x1, y1, r) {
    return 'M ' + n(x0 + r) + ' ' + n(y0) + ' H ' + n(x1 - r) + ' A ' + r + ' ' + r + ' 0 0 1 ' + n(x1) + ' ' + n(y0 + r) +
      ' V ' + n(y1 - r) + ' A ' + r + ' ' + r + ' 0 0 1 ' + n(x1 - r) + ' ' + n(y1) + ' H ' + n(x0 + r) +
      ' A ' + r + ' ' + r + ' 0 0 1 ' + n(x0) + ' ' + n(y1 - r) + ' V ' + n(y0 + r) + ' A ' + r + ' ' + r + ' 0 0 1 ' + n(x0 + r) + ' ' + n(y0) + ' Z';
  }
  function ringPath(x, y, r) {
    return 'M ' + n(x - r) + ' ' + n(y) + ' A ' + r + ' ' + r + ' 0 1 0 ' + n(x + r) + ' ' + n(y) + ' A ' + r + ' ' + r + ' 0 1 0 ' + n(x - r) + ' ' + n(y) + ' Z';
  }
  // A name in a figure: a leader (white edging under a dark line, a dot on
  // the part) and one or more lines of text with a white halo. A chosen
  // name is white on black. o: { part, lines, x, y, anchor, to, from, via
  // (points the leader bends at), size, fit (the length a line is drawn
  // at: textLength, so that it fits its room in any font), picked, cls,
  // side, span (the stretch [left, right] the dark card of a chosen name
  // stays in; by default the figure less 1 unit at each edge) }
  function nameTag(parent, o) {
    const size = o.size || 16, step = size * 1.15, anchor = o.anchor || 'start';
    const group = D.g(parent, { 'data-part': o.part + '-label', 'data-name': o.part, 'data-side': o.side, class: o.cls });
    if (o.to) {
      const from = o.from || [o.x, o.y - size * 0.35];
      const d = 'M ' + [from].concat(o.via || [], [o.to]).map(p => n(p[0]) + ' ' + n(p[1])).join(' L ');
      D.path(group, d, { stroke: D.PAPER, 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none' });
      D.path(group, d, { stroke: D.INK, 'stroke-width': 1.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none' });
      D.circle(group, o.to[0], o.to[1], 3, { fill: D.INK, stroke: D.PAPER, 'stroke-width': 1.2 });
    }
    const fit = o.fit ? { textLength: o.fit, lengthAdjust: 'spacingAndGlyphs' } : {};
    const texts = o.lines.map(function (line, i) {
      if (o.picked) return D.text(group, o.x, o.y + i * step, line, Object.assign({ 'font-size': size, 'text-anchor': anchor, fill: D.PAPER }, fit));
      return D.haloText(group, o.x, o.y + i * step, line, Object.assign({ 'font-size': size, 'text-anchor': anchor }, fit));
    });
    if (o.picked) {
      // The dark card fits the words as the page draws them (kana are
      // narrower in some fonts); an estimate where the figure is not shown.
      const w = Math.max.apply(null, o.lines.map(function (line, i) {
        const t = texts[i], shown = t && typeof t.getComputedTextLength === 'function' ? t.getComputedTextLength() : 0;
        return o.fit || (shown > 0 ? shown : width(line, size));
      })) + 10;
      // Past the end of its span the card is cut short, not moved inward
      // (moved, it reached over the frame beside a long name).
      const span = o.span || [1, FRONT.w - 1];
      const at = anchor === 'start' ? o.x - 5 : anchor === 'end' ? o.x - w + 5 : o.x - w / 2;
      const left = Math.max(span[0], at), right = Math.min(span[1], at + w);
      group.insertBefore(D.rect(null, left, o.y - size * 0.92 - 3, right - left, step * (o.lines.length - 1) + size + 7, { rx: 4, fill: D.INK, stroke: D.INK, 'stroke-width': 1.5 }), texts[0]);
    }
    return group;
  }
  // The thick outline of a chosen part (white edging under a dark line).
  function outline(parent, d) {
    D.path(parent, d, { stroke: D.PAPER, 'stroke-width': 6.5, fill: 'none', 'stroke-linecap': 'round' });
    D.path(parent, d, { stroke: D.INK, 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round' });
  }

  // ---- E1: the front of the door, from outside (left) and from the room
  // side (right). The room view is the mirror image of the outside view.
  // No wall is drawn round the frame: the card names the parts of the door,
  // the wall has no name button, and as a dark band round the frame it read
  // as a part of its own. The frame keeps its outline.

  // The two views stand apart (48 units between the frames), so that the
  // brackets and names under each door, and its caption, belong to it at a
  // glance: the outer edges of the frames stay at 88 and 272 (the names
  // beside them fill the figure to its edges at 16 units), and the doors
  // are narrower toward their hinge sides. FRONT_W: the width of the door.
  const FRONT_W = 56;
  const FRONT = C.deepFreeze({
    w: 360, h: 300, floor: 220,
    frame: [88, 58, 100 + FRONT_W, 220], door: [94, 64, 94 + FRONT_W, 220],
    // The floor line runs past the frame: 12 units on the outer side, and
    // only 4 toward the other view.
    run: { outer: 12, inner: 4 },
    rose: { x: 106, y: 136, r: 7.5 }, lever: 30, cylinder: { x: 106, y: 164, r: 6 },
    hinges: [78, 142, 206], hingeX: [91 + FRONT_W, 97 + FRONT_W], band: 3,
    // The short brackets under the door (their top and bottom), each the
    // last 12 units of the door at its edge.
    bracket: [225, 231], edge: 12
  });
  const mirror = x => FRONT.w - x;
  // The names under the doors: 吊元 in the middle of its bracket; 戸先 a
  // little outward of the middle of its bracket (toward the outer side of
  // its view, where nothing else stands under the floor), so that it keeps
  // its room from 吊元 on the narrower door: 2 units in Japanese, 5 in
  // English (Lock and Hinge are wider than two kanji).
  const LOCK_OUT = { ja: 2, en: 5 };
  const FRONT_NAMES = C.deepFreeze((function () {
    const F = FRONT, lock = F.door[0], hinge = F.door[2], e = F.edge, mid = (F.door[0] + F.door[2]) / 2;
    const rose = F.rose.x - F.rose.r, lockAt = lock + e / 2;
    return [
      { part: 'frame', side: 'outside', ja: ['戸枠'], en: ['Door', 'frame'], x: 74, y: 82, anchor: 'end', to: [F.frame[0] + 3, 96] },
      { part: 'handle', side: 'outside', ja: ['ハンドル'], en: ['Handle'], x: 74, y: 142, anchor: 'end', to: [rose, 136.5] },
      { part: 'door', side: 'outside', ja: ['扉'], en: ['Door'], x: 74, y: 213, anchor: 'end', to: [mid, 198] },
      // The cylinder is under the handle (as on the 3D view): its name sits
      // at its left under the name of the handle, left of the frame (as far
      // in as サムターン on the other side), so that neither the name nor its
      // dark card (when chosen) covers the cylinder.
      { part: 'cylinder', side: 'outside', ja: ['シリンダー'], en: ['Cylinder'], x: 84, xEn: 74, y: 176, anchor: 'end', to: [100.5, 164.5] },
      // Over the middle of the space between the two views, its leader down
      // to the top hinge of the outside view.
      { part: 'hinge', side: 'outside', ja: ['蝶番'], en: ['Hinge'], x: 164, y: 34, anchor: 'start', from: [170, 40], to: [F.hingeX[1], 76] },
      // On the room side the names start right of the frame (8 units clear
      // of it), as those on the outside end left of it. In English they
      // start 2 units further out, and the thumbturn is one word in one
      // line, fitted to the room left up to the edge of the figure (fitEn:
      // the length it is drawn at, a little narrower than its letters in
      // most fonts).
      { part: 'handle', side: 'room', ja: ['ハンドル'], en: ['Handle'], x: 280, xEn: 282, y: 142, anchor: 'start', to: [mirror(rose), 136.5] },
      { part: 'thumbturn', side: 'room', ja: ['サムターン'], en: ['Thumbturn'], x: 280, xEn: 282, y: 170, anchor: 'start', to: [mirror(rose), 164], fitEn: 76 },
      { part: 'lock-side', side: 'outside', ja: ['戸先'], en: ['Lock', 'side'], x: lockAt - LOCK_OUT.ja, xEn: lockAt - LOCK_OUT.en, y: 249, anchor: 'middle', bracket: [lock, lock + e] },
      { part: 'hinge-side', side: 'outside', ja: ['吊元'], en: ['Hinge', 'side'], x: hinge - e / 2, y: 249, anchor: 'middle', bracket: [hinge - e, hinge] },
      { part: 'hinge-side', side: 'room', ja: ['吊元'], en: ['Hinge', 'side'], x: mirror(hinge - e / 2), y: 249, anchor: 'middle', bracket: [mirror(hinge), mirror(hinge - e)] },
      { part: 'lock-side', side: 'room', ja: ['戸先'], en: ['Lock', 'side'], x: mirror(lockAt - LOCK_OUT.ja), xEn: mirror(lockAt - LOCK_OUT.en), y: 249, anchor: 'middle', bracket: [mirror(lock + e), mirror(lock)] }
    ];
  }()));

  // Where a chosen part is outlined (both views for the hinge side, the
  // lock side and the handle).
  function frontPicks(part) {
    const F = FRONT, r = F.rose;
    const lever = function (side) {
      const x = side === 'room' ? mirror(r.x) : r.x, dir = side === 'room' ? -1 : 1, end = x + dir * (F.lever + 3);
      return roundPath(Math.min(x - dir * 9.5, end), r.y - 9.5, Math.max(x - dir * 9.5, end), r.y + 9.5, 9.5);
    };
    // The door and the frame are outlined in both views as well.
    const both = function (b) { return [rectPath(b[0], b[1], b[2], b[3]), rectPath(mirror(b[2]), b[1], mirror(b[0]), b[3])]; };
    switch (part) {
      case 'door': return both(F.door);
      case 'frame': {
        const outer = both(F.frame), inner = both(F.door);
        return [outer[0] + ' ' + inner[0], outer[1] + ' ' + inner[1]];
      }
      case 'hinge': return F.hinges.map(y => rectPath(F.hingeX[0] - 1.5, y - 8.5, F.hingeX[1] + 1.5, y + 8.5));
      case 'hinge-side': return ['M ' + F.door[2] + ' ' + F.door[1] + ' V ' + F.door[3], 'M ' + mirror(F.door[2]) + ' ' + F.door[1] + ' V ' + F.door[3]];
      case 'lock-side': return ['M ' + F.door[0] + ' ' + F.door[1] + ' V ' + F.door[3], 'M ' + mirror(F.door[0]) + ' ' + F.door[1] + ' V ' + F.door[3]];
      case 'handle': return [lever('outside'), lever('room')];
      case 'cylinder': return [ringPath(F.cylinder.x, F.cylinder.y, F.cylinder.r + 2.5)];
      case 'thumbturn': return [ringPath(mirror(F.cylinder.x), F.cylinder.y, 10)];
      default: return [];
    }
  }

  // opts: { lang, pick (a part of card 1, or null) }
  function drawFront(svg, opts) {
    const o = Object.assign({ lang: 'ja', pick: null }, opts || {});
    const F = FRONT, lang = o.lang, en = lang === 'en';
    D.reset(svg, { w: F.w, h: F.h, title: tr(lang, TEXT.m1.figTitle), desc: tr(lang, TEXT.m1.figDesc) });
    const hatch = D.pattern(svg, 'hatch'), stopHatch = D.pattern(svg, 'stop'), grain = D.pattern(svg, 'grain'), fin = D.finishes(svg);
    const parts = D.g(svg, { 'data-part': 'front-parts' });
    ['outside', 'room'].forEach(function (side) {
      const room = side === 'room', X = room ? mirror : (x => x), dir = room ? -1 : 1;
      const box = b => [Math.min(X(b[0]), X(b[2])), b[1], Math.abs(X(b[2]) - X(b[0])), b[3] - b[1]];
      const view = D.g(parts, { 'data-view': side });
      const fr = box(F.frame), door = box(F.door);
      D.rect(view, fr[0], fr[1], fr[2], fr[3], { fill: hatch, stroke: D.INK, 'stroke-width': 1.4, 'data-part': 'frame', 'data-side': side });
      D.rect(view, door[0], door[1], door[2], door[3], { fill: grain, stroke: D.INK, 'stroke-width': 1.8, 'data-part': 'door', 'data-side': side });
      // From the room side, the door stop shows as a thin band round the door.
      if (room) {
        const b = F.band, x0 = door[0], x1 = door[0] + door[2], y0 = door[1];
        D.path(view, rectPath(x0, y0, x0 + b, F.floor) + ' ' + rectPath(x1 - b, y0, x1, F.floor) + ' ' + rectPath(x0, y0, x1, y0 + b),
          { fill: stopHatch, stroke: D.INK, 'stroke-width': 0.8, 'data-part': 'door-stop', 'data-side': side });
      }
      // The floor: past the frame on the outer side, and only a little
      // toward the other view (the space between the views stays open).
      D.line(view, X(F.frame[0] - F.run.outer), F.floor, X(F.frame[2] + F.run.inner), F.floor, { 'stroke-width': 2.6, 'data-part': 'floor', 'data-side': side });
      // The hinges, seen only from outside on this door.
      if (!room) {
        const hinges = D.g(view, { 'data-part': 'hinge', 'data-side': side });
        F.hinges.forEach(function (y) {
          D.metalPath(hinges, roundPath(F.hingeX[0], y - 7, F.hingeX[1], y + 7, 1.5), fin.steel, D.INK, 1.1);
          D.line(hinges, (F.hingeX[0] + F.hingeX[1]) / 2, y - 7, (F.hingeX[0] + F.hingeX[1]) / 2, y + 7, { 'stroke-width': 0.8 });
          D.shine(hinges, 'M ' + (F.hingeX[0] + 1.3) + ' ' + (y - 5) + ' V ' + (y + 5), D.PAPER, 0.9);
        });
      }
      // The lever handle: the rose (with its thickness) and the lever,
      // pointing toward the hinge side.
      const r = F.rose, x = X(r.x), end = x + dir * F.lever, h = 2.6;
      const lever = D.g(view, { 'data-part': 'handle', 'data-side': side });
      D.circle(lever, x + 1.2, r.y + 1.5, r.r, { fill: '#5d6a71', stroke: 'none' });
      D.circle(lever, x, r.y, r.r, { fill: fin.face, stroke: D.INK, 'stroke-width': 1.3 });
      D.metalPath(lever, 'M ' + n(x) + ' ' + n(r.y - h) + ' L ' + n(end - dir * h) + ' ' + n(r.y - h) + ' Q ' + n(end) + ' ' + n(r.y - h) + ' ' + n(end) + ' ' + n(r.y) +
        ' Q ' + n(end) + ' ' + n(r.y + h) + ' ' + n(end - dir * h) + ' ' + n(r.y + h) + ' L ' + n(x) + ' ' + n(r.y + h) + ' Z', fin.steel, D.INK, 1.2);
      D.shine(lever, 'M ' + n(x + dir * 5) + ' ' + n(r.y - 1.1) + ' L ' + n(end - dir * 4) + ' ' + n(r.y - 1.1), D.PAPER, 0.9);
      D.circle(lever, x, r.y, 3.2, { fill: fin.steel, stroke: D.INK, 'stroke-width': 1 });
      // The cylinder outside, the thumbturn on the room side (the same
      // height, under the handle: the deadbolt they move is under the latch
      // bolt, as in the 3D view).
      const c = F.cylinder, cx = X(c.x);
      if (!room) {
        const cyl = D.g(view, { 'data-part': 'cylinder', 'data-side': side });
        D.circle(cyl, cx + 1, c.y + 1.3, c.r, { fill: '#5d6a71', stroke: 'none' });
        D.circle(cyl, cx, c.y, c.r, { fill: fin.face, stroke: D.INK, 'stroke-width': 1.3 });
        D.circle(cyl, cx, c.y, 3.8, { fill: fin.brass, stroke: D.INK, 'stroke-width': 1 });
        D.rect(cyl, cx - 0.8, c.y - 2.9, 1.6, 5.8, { rx: 0.8, fill: D.INK, stroke: 'none' });
      } else {
        const turn = D.g(view, { 'data-part': 'thumbturn', 'data-side': side });
        D.circle(turn, cx + 1.2, c.y + 1.5, 7.5, { fill: '#5d6a71', stroke: 'none' });
        D.circle(turn, cx, c.y, 7.5, { fill: fin.face, stroke: D.INK, 'stroke-width': 1.3 });
        D.metalPath(turn, roundPath(cx - 2.3, c.y - 6.6, cx + 2.3, c.y + 6.6, 2), fin.steel, D.INK, 1.1);
        D.shine(turn, 'M ' + n(cx - 0.9) + ' ' + n(c.y - 4.8) + ' V ' + n(c.y + 4.8), D.PAPER, 0.9);
      }
      // Under each door, its caption ends at the inner edge of its frame and
      // runs outward (the English captions are long), so that the space
      // between the two frames stays open down to the bottom.
      D.text(view, X(F.frame[2]), 292, tr(lang, TEXT.m1.caption[side]), { 'font-size': 16, 'text-anchor': room ? 'start' : 'end', 'data-part': 'caption', 'data-side': side });
    });
    // The chosen part: a thick outline over the drawing.
    if (o.pick) {
      const picked = D.g(svg, { 'data-part': 'picked', 'data-name': o.pick });
      frontPicks(o.pick).forEach(d => outline(picked, d));
    }
    // Names (all of them on wide screens and in print; on narrow screens
    // the style sheet shows only the chosen one, and numbers for the rest).
    const names = D.g(svg, { 'data-part': 'front-names' });
    FRONT_NAMES.forEach(function (item) {
      const picked = item.part === o.pick, lines = en ? item.en : item.ja;
      const x = en && item.xEn !== undefined ? item.xEn : item.x;
      const group = nameTag(names, { part: item.part, side: item.side, lines: lines, x: x, y: item.y, anchor: item.anchor,
        to: item.to, from: item.from, via: item.via, picked: picked, cls: 'door-name' + (picked ? ' is-picked' : ''),
        fit: en && item.fitEn ? item.fitEn : undefined, span: cardSpan(item) });
      if (item.bracket) bracket(group, item, group.firstChild);
    });
    // Numbers in place of the names (narrow screens: the style sheet shows
    // these and hides the names, except the name of the chosen part). The
    // name buttons carry the same numbers.
    const nums = D.g(svg, { 'data-part': 'front-nums' });
    FRONT_NAMES.forEach(function (item) {
      const picked = item.part === o.pick, num = FRONT_NUMS[item.part];
      const at = numPlace(item);
      const group = D.g(nums, { 'data-part': item.part + '-num', 'data-name': item.part, 'data-side': item.side, class: 'door-num' + (picked ? ' is-picked' : '') });
      if (item.bracket) bracket(group, item, null);
      if (item.to) {
        const dx = item.to[0] - at[0], dy = item.to[1] - at[1], len = Math.hypot(dx, dy) || 1;
        const from = [at[0] + dx / len * NUM_R, at[1] + dy / len * NUM_R];
        const d = 'M ' + n(from[0]) + ' ' + n(from[1]) + ' L ' + n(item.to[0]) + ' ' + n(item.to[1]);
        D.path(group, d, { stroke: D.PAPER, 'stroke-width': 4, 'stroke-linecap': 'round', fill: 'none' });
        D.path(group, d, { stroke: D.INK, 'stroke-width': 1.6, 'stroke-linecap': 'round', fill: 'none' });
        D.circle(group, item.to[0], item.to[1], 3, { fill: D.INK, stroke: D.PAPER, 'stroke-width': 1.2 });
      }
      D.circle(group, at[0], at[1], NUM_R, { fill: D.PAPER, stroke: D.INK, 'stroke-width': 1.6, 'data-part': 'num-circle' });
      D.text(group, at[0], at[1] + 5.6, String(num), { 'font-size': 16, 'text-anchor': 'middle' });
    });
    return svg;
  }
  // The number of each part (the order of the name buttons), and where a
  // number sits: at the end of its name nearest the part; under a door, in
  // the middle of its bracket (a number is narrow: unlike the name 戸先, it
  // needs no shift outward).
  const FRONT_NUMS = Object.freeze(TEXT.m1.parts.reduce(function (all, p, i) { all[p.id] = i + 1; return all; }, {}));
  const NUM_R = 12;
  // The span of the dark card of a chosen name beside the doors: it ends 2
  // units short of the outer edge of the frame next to it (the line of the
  // frame stays whole beside シリンダー, a long name).
  function cardSpan(item) {
    const F = FRONT, side = F.frame[0] - 2;
    if (item.anchor === 'end') return [1, side];
    if (item.anchor === 'start' && item.side === 'room') return [mirror(side), F.w - 1];
    return null;
  }
  function numPlace(item) {
    if (item.bracket) return [(item.bracket[0] + item.bracket[1]) / 2, item.y - 3];
    if (item.anchor === 'end') return [Math.min(item.x, 74) - NUM_R, item.y - 5.6];
    return [item.x + NUM_R, item.y - 5.6];
  }
  // The short bracket under the door for 吊元 and 戸先.
  function bracket(group, item, before) {
    const F = FRONT, d = 'M ' + item.bracket[0] + ' ' + F.bracket[0] + ' V ' + F.bracket[1] + ' H ' + item.bracket[1] + ' V ' + F.bracket[0];
    group.insertBefore(D.path(null, d, { stroke: D.PAPER, 'stroke-width': 4.5 }), before);
    group.insertBefore(D.path(null, d, { stroke: D.INK, 'stroke-width': 1.8, 'data-part': 'bracket' }), before);
  }

  // ---- E2: the plan of the swing. Seen from above: the outside up, the
  // room down, the hinges on the left jamb for both swings (an outward
  // door opens up, an inward door down).

  const PLAN = C.deepFreeze({ w: 360, h: 300, wall: 150, hx: 120, jamb: 14, clear: 1, ends: [12, 348] });
  function planGeometry(swing) {
    check(swing, SWINGS, 'swing');
    const M = C.MODEL.plan, U = M.unit;
    const depth = M.wall * U, T = M.thick * U, reach = M.stopReach * U, stopDepth = M.stopDepth * U;
    const top = PLAN.wall - depth / 2, bottom = PLAN.wall + depth / 2;
    const out = swing === 'out';
    const stop = out ? [bottom - stopDepth, bottom] : [top, top + stopDepth];
    const door = out ? [stop[0] - T, stop[0]] : [stop[1], stop[1] + T];
    const hx = PLAN.hx, lock = hx + U;
    return {
      U: U, T: T, top: top, bottom: bottom, stop: stop, door: door, hx: hx, hy: out ? door[0] : door[1], lock: lock, reach: reach,
      // The face of the stop the door rests on, and the turn that opens the door (SVG degrees).
      face: out ? stop[0] : stop[1], sign: out ? -1 : 1,
      jambL: [hx - PLAN.jamb, hx], jambR: [lock + PLAN.clear, lock + PLAN.clear + PLAN.jamb],
      open: C.openSide(swing), stopSide: C.stopSide(swing), hingeR: M.hinge * U, mark: M.mark * U, hit: M.hit
    };
  }
  // opts: { lang, swing, angle (0..90), blocked, drag (card 3: the drag
  // mark), title, desc }
  function drawPlan(svg, opts) {
    const o = Object.assign({ lang: 'ja', swing: 'out', angle: 0, blocked: false, drag: false }, opts || {});
    const g = planGeometry(o.swing), lang = o.lang, out = o.swing === 'out';
    D.reset(svg, { w: PLAN.w, h: PLAN.h, title: o.title || tr(lang, TEXT.plan.title[o.swing]), desc: o.desc });
    const hatch = D.pattern(svg, 'hatch'), stopHatch = D.pattern(svg, 'stop');
    const wallFill = { fill: D.MATERIALS.wall.fill, stroke: D.INK, 'stroke-width': 1.4, 'data-part': 'wall' };
    D.rect(svg, PLAN.ends[0], g.top, g.jambL[0] - PLAN.ends[0], g.bottom - g.top, wallFill);
    D.rect(svg, g.jambR[1], g.top, PLAN.ends[1] - g.jambR[1], g.bottom - g.top, wallFill);
    [g.jambL, g.jambR].forEach(j => D.rect(svg, j[0], g.top, j[1] - j[0], g.bottom - g.top, { fill: hatch, stroke: D.INK, 'stroke-width': 1.4, 'data-part': 'frame' }));
    const stops = D.g(svg, { 'data-part': 'door-stop', 'data-side': g.stopSide });
    D.rect(stops, g.hx, g.stop[0], g.reach, g.stop[1] - g.stop[0], { fill: stopHatch, stroke: D.INK, 'stroke-width': 1.4 });
    D.rect(stops, g.jambR[0] - g.reach, g.stop[0], g.reach, g.stop[1] - g.stop[0], { fill: stopHatch, stroke: D.INK, 'stroke-width': 1.4, 'data-stop': 'lock' });
    // Where the closed door was (shown while the door is open), and the
    // path of the lock side up to 90 degrees.
    D.rect(svg, g.hx, g.door[0], g.U, g.T, { fill: 'none', stroke: D.INK, 'stroke-width': D.LINE.before.width, 'stroke-dasharray': D.LINE.before.dash,
      'data-part': 'closed-position', class: o.angle > 0 ? null : 'door-off' });
    D.arcArrow(svg, g.hx, g.hy, g.U, 0, g.sign * 90, { dotted: true, part: 'swing-arc' });
    // The door, turned round the pin of the hinges.
    const leaf = D.g(svg, { 'data-part': 'door-leaf', transform: 'rotate(' + n(g.sign * o.angle) + ' ' + n(g.hx) + ' ' + n(g.hy) + ')' });
    D.rect(leaf, g.hx, g.door[0], g.U, g.T, { fill: D.PAPER, stroke: D.INK, 'stroke-width': D.LINE.thick, 'data-part': 'door', class: 'door-board' });
    [1, 2].forEach(i => D.line(leaf, g.hx + 3, g.door[0] + g.T * i / 3, g.lock - 3, g.door[0] + g.T * i / 3, { stroke: '#8d969b', 'stroke-width': 0.8 }));
    if (o.drag) {
      // The band round the board is 44px tall or more on a phone (60 units).
      D.rect(leaf, g.hx + C.DOOR.near * g.U + 2, g.door[0] - 26, g.U * (1 - C.DOOR.near) + 4, g.T + 52,
        { fill: 'transparent', stroke: 'none', 'pointer-events': 'all', 'data-door-drag': 'true', 'data-part': 'drag-band' });
      const mark = D.dragMark(leaf, g.lock - 18, (g.door[0] + g.door[1]) / 2, { r: g.mark, hit: g.hit, part: 'drag-mark' });
      mark.setAttribute('data-door-drag', 'true');
      mark.setAttribute('class', 'door-grip');
      mark.querySelector('[data-hit="true"]').setAttribute('id', svg.getAttribute('id') + '-grip');
      // While the ring of the hit is shown, the thin ring of the mark is
      // hidden (the dot stays): two rings and the stop would crowd into
      // one place.
      if (o.blocked) mark.querySelector('[data-part="drag-ring"]').setAttribute('class', 'door-off');
    }
    D.circle(svg, g.hx, g.hy, g.hingeR, { fill: D.INK, stroke: D.INK, 'stroke-width': 1, 'data-part': 'hinge', 'data-side': g.open });
    // Where the door hits the stop (shown when it is pushed the other way).
    const hitAt = [g.jambR[0] - g.reach / 2 - 0.5, g.face];
    const hitMark = D.g(svg, { 'data-part': 'hit-mark', class: o.blocked ? null : 'door-off' });
    // Larger than the drag mark (its ring is 11.2 units). The words stand
    // right of the jamb, a row further out than the name of the door stop
    // (below it for a door that opens outward, above it for one that opens
    // inward), so that the two names do not read as one line; the leader
    // ends on the ring itself, on its side toward them.
    D.ring(hitMark, hitAt[0], hitAt[1], 14, { class: 'door-hit', 'data-part': 'hit' });
    // The dot of the drag mark stays in sight over the ring and its white
    // edge (the ring shows only while the door is shut, so the dot is at its
    // place in the shut door). It takes no pointer: a press goes to the mark.
    if (o.drag) D.circle(hitMark, g.lock - 18, (g.door[0] + g.door[1]) / 2, g.mark, { fill: D.INK, stroke: 'none', 'pointer-events': 'none', class: 'door-grip-dot', 'data-part': 'drag-dot' });
    const toward = (out ? 55 : -55) * Math.PI / 180;
    D.label(hitMark, { x: 258, y: out ? 236 : 78, text: tr(lang, TEXT.plan.hit), to: [hitAt[0] + 14 * Math.cos(toward), hitAt[1] + 14 * Math.sin(toward)], part: 'hit' });
    // Names: the hinges on the left, the frame on the right, on the sides
    // away from the swing; the spaces at the left. The door stop is on both
    // jambs: its name sits between them, with a leader to each.
    D.label(svg, { x: 96, y: out ? 114 : 196, anchor: 'end', text: tr(lang, TEXT.plan.hinge), to: [g.hx - 3, g.hy + (out ? -2 : 2)], part: 'hinge' });
    stopLabel(svg, g, tr(lang, TEXT.plan.stop), out);
    D.label(svg, { x: 262, y: out ? 112 : 200, text: tr(lang, TEXT.plan.frame), to: [(g.jambR[0] + g.jambR[1]) / 2, out ? g.top + 4 : g.bottom - 4], part: 'frame' });
    // The names of the spaces at the top and the bottom edge (as in E3),
    // larger and heavier than the other names, from the left end.
    D.haloText(svg, PLAN.ends[0], SPACE_Y.top, tr(lang, TEXT.space.outside), Object.assign({ 'text-anchor': 'start', 'data-part': 'space-name', 'data-place': 'top', 'data-side': 'outside' }, SPACE_FONT));
    D.haloText(svg, PLAN.ends[0], SPACE_Y.bottom, tr(lang, TEXT.space.room), Object.assign({ 'text-anchor': 'start', 'data-part': 'space-name', 'data-place': 'bottom', 'data-side': 'room' }, SPACE_FONT));
    return svg;
  }
  // The name of the door stop between the two jambs, on the side of the
  // stop, with a leader (white edging under a dark line, a dot) to the
  // stop on each jamb. The dot sits at the edge of the stop nearer the
  // name, so that the dark hatching of the stop and the face the door
  // rests on stay in sight. On the jamb of the lock side it sits near the
  // end of the stop toward the name: the ring of ここで当たる (card 3) is
  // round that stop, and its leader ends on the ring on the other side, so
  // the two leaders keep apart.
  function stopLabel(svg, g, text, out) {
    const size = 16, cx = (g.hx + g.jambR[0]) / 2, w = width(text, size);
    const y = out ? 206 : 110, mid = out ? g.stop[1] - 3 : g.stop[0] + 3;
    const fromY = out ? y - size * 0.95 : y + 5;
    const group = D.g(svg, { 'data-part': 'door-stop-label', 'data-name': 'door-stop' });
    [[cx - w / 2 + 6, g.hx + g.reach / 2], [cx + w / 2 - 6, g.jambR[0] - g.reach + 3.5]].forEach(function (pair) {
      const from = [pair[0], fromY], to = [pair[1], mid];
      D.line(group, from[0], from[1], to[0], to[1], { stroke: D.PAPER, 'stroke-width': 4, 'stroke-linecap': 'round' });
      D.line(group, from[0], from[1], to[0], to[1], { stroke: D.INK, 'stroke-width': 1.6, 'stroke-linecap': 'round' });
      D.circle(group, to[0], to[1], 3, { fill: D.INK, stroke: D.PAPER, 'stroke-width': 1.2 });
    });
    D.haloText(group, cx, y, text, { 'font-size': size, 'text-anchor': 'middle', fill: D.INK, 'font-weight': 700 });
    return group;
  }
  // Move a drawn plan without drawing it again (while dragging or moving).
  function setPlan(svg, swing, angle, blocked) {
    const g = planGeometry(swing);
    const leaf = svg.querySelector('[data-part="door-leaf"]');
    if (leaf) leaf.setAttribute('transform', 'rotate(' + n(g.sign * angle) + ' ' + n(g.hx) + ' ' + n(g.hy) + ')');
    const before = svg.querySelector('[data-part="closed-position"]');
    if (before) before.classList.toggle('door-off', !(angle > 0));
    const hit = svg.querySelector('[data-part="hit-mark"]');
    if (hit) hit.classList.toggle('door-off', !blocked);
    const ring = svg.querySelector('[data-part="drag-ring"]');
    if (ring) ring.classList.toggle('door-off', Boolean(blocked));
  }

  // ---- E3: the plan of the handing. The pull side is at the bottom, with
  // the viewer under the door; from the other side everything but the
  // viewer and the texts is turned half round the center of the figure.

  // viewer: the middle of the figure of the person (D.viewer, 30 units
  // high at the scale of 1.25 used here), clear of the door swung open
  // above it and of the line of words under it.
  const HAND = C.deepFreeze({ w: 360, h: 300, cx: 180, cy: 150, wall: 100, door: [125, 235], jamb: 14, clear: 1, ends: [12, 348], viewer: 256 });
  function handGeometry(hinge) {
    check(hinge, HINGES, 'hinge');
    const M = C.MODEL.plan, U = M.unit;
    const depth = M.wall * U, T = M.thick * U, reach = M.stopReach * U, stopDepth = M.stopDepth * U;
    const top = HAND.wall - depth / 2, bottom = HAND.wall + depth / 2;
    const stop = [top, top + stopDepth], door = [stop[1], stop[1] + T];
    const right = hinge === 'right';
    return {
      U: U, T: T, top: top, bottom: bottom, stop: stop, door: door, reach: reach, left: HAND.door[0], right: HAND.door[1],
      hx: right ? HAND.door[1] : HAND.door[0], hy: door[1], sign: right ? -1 : 1, hingeR: M.hinge * U,
      jambL: [HAND.door[0] - HAND.clear - HAND.jamb, HAND.door[0] - HAND.clear], jambR: [HAND.door[1] + HAND.clear, HAND.door[1] + HAND.clear + HAND.jamb]
    };
  }
  function handTitle(lang, swing, hinge) {
    return tr(lang, TEXT.hand3.short[swing]) + tr(lang, TEXT.hand3.join) + tr(lang, TEXT.hand3.handName[hinge]);
  }
  // A caption too long for one line breaks before a bracket or after a
  // comma (the first place where both lines fit). Latin letters of a bold
  // caption take about 0.5em (0.55 to be safe), full-width ones 1em.
  function width(s, size) {
    let w = 0;
    for (const ch of String(s)) w += /[\u3000-\u9fff\uff00-\uffef]/.test(ch) ? 1 : 0.55;
    return w * size;
  }
  function titleLines(title, size, room) {
    if (width(title, size) <= room) return [title];
    const places = [];
    [' (', '（'].forEach(mark => { const i = title.lastIndexOf(mark); if (i > 0) places.push([title.slice(0, i), title.slice(i).trim()]); });
    const comma = title.indexOf(', ');
    if (comma > 0) places.push([title.slice(0, comma + 1), title.slice(comma + 2)]);
    const fits = places.find(p => p.every(line => width(line, size) <= room));
    return fits || places[0] || [title];
  }
  // opts: { lang, swing: 'out'|'in', hinge: 'right'|'left' (seen from the
  // pull side), view: 'pull'|'other', turn (0..1: the half turn drawn;
  // by default 0 for 'pull' and 1 for 'other'), title (the caption drawn
  // in the figure, by default like 外開き・右勝手), desc, say (the side
  // named in the name read aloud, by default the view drawn: the plan of
  // card 4 drawn the way up of cards 2 and 3 before its half turn is still
  // read as the plan of card 4) }
  function viewpointText(lang, swing, view) {
    const pull = C.pullSide(swing), other = C.otherSide(pull);
    return UI.fill(tr(lang, TEXT.hand3.view[view]), { P: tr(lang, TEXT.hand3.at[view === 'pull' ? pull : other]) });
  }
  function drawHanding(svg, opts) {
    const o = Object.assign({ lang: 'ja', swing: 'out', hinge: 'right', view: 'pull' }, opts || {});
    check(o.swing, SWINGS, 'swing'); check(o.view, VIEWS, 'view');
    const say = o.say ? check(o.say, VIEWS, 'say') : o.view;
    const g = handGeometry(o.hinge), lang = o.lang === 'en' ? 'en' : 'ja';
    const turn = typeof o.turn === 'number' && o.turn >= 0 && o.turn <= 1 ? o.turn : (o.view === 'other' ? 1 : 0);
    const title = o.title || handTitle(lang, o.swing, o.hinge);
    const pull = C.pullSide(o.swing), other = C.otherSide(pull);
    // The viewer stands on the pull side, or on the other side.
    const viewpoint = viewpointText(lang, o.swing, o.view);
    D.reset(svg, { w: HAND.w, h: HAND.h, title: title + tr(lang, ['、', ', ']) + viewpointText(lang, o.swing, say).toLowerCase(),
      desc: o.desc || tr(lang, TEXT.hand3.desc[say]) });
    const hatch = D.pattern(svg, 'hatch'), stopHatch = D.pattern(svg, 'stop');
    const turned = D.g(svg, { 'data-part': 'handing-turn', transform: 'rotate(' + n(180 * turn) + ' ' + HAND.cx + ' ' + HAND.cy + ')' });
    const wallFill = { fill: D.MATERIALS.wall.fill, stroke: D.INK, 'stroke-width': 1.4, 'data-part': 'wall' };
    D.rect(turned, HAND.ends[0], g.top, g.jambL[0] - HAND.ends[0], g.bottom - g.top, wallFill);
    D.rect(turned, g.jambR[1], g.top, HAND.ends[1] - g.jambR[1], g.bottom - g.top, wallFill);
    [g.jambL, g.jambR].forEach(j => D.rect(turned, j[0], g.top, j[1] - j[0], g.bottom - g.top, { fill: hatch, stroke: D.INK, 'stroke-width': 1.4, 'data-part': 'frame' }));
    const stops = D.g(turned, { 'data-part': 'door-stop' });
    D.rect(stops, g.jambL[1], g.stop[0], g.reach, g.stop[1] - g.stop[0], { fill: stopHatch, stroke: D.INK, 'stroke-width': 1.4 });
    D.rect(stops, g.jambR[0] - g.reach, g.stop[0], g.reach, g.stop[1] - g.stop[0], { fill: stopHatch, stroke: D.INK, 'stroke-width': 1.4 });
    D.rect(turned, g.left, g.door[0], g.U, g.T, { fill: 'none', stroke: D.INK, 'stroke-width': D.LINE.before.width, 'stroke-dasharray': D.LINE.before.dash, 'data-part': 'closed-position' });
    D.arcArrow(turned, g.hx, g.hy, g.U, o.hinge === 'right' ? 180 : 0, 90, { dotted: true, part: 'swing-arc' });
    const leaf = D.g(turned, { 'data-part': 'door-leaf', transform: 'rotate(' + n(g.sign * 90) + ' ' + n(g.hx) + ' ' + n(g.hy) + ')' });
    D.rect(leaf, g.left, g.door[0], g.U, g.T, { fill: D.PAPER, stroke: D.INK, 'stroke-width': D.LINE.thick, 'data-part': 'door', class: 'door-board' });
    [1, 2].forEach(i => D.line(leaf, g.left + 3, g.door[0] + g.T * i / 3, g.right - 3, g.door[0] + g.T * i / 3, { stroke: '#8d969b', 'stroke-width': 0.8 }));
    D.circle(turned, g.hx, g.hy, g.hingeR, { fill: D.INK, stroke: D.INK, 'stroke-width': 1, 'data-part': 'hinge', 'data-hinge': o.hinge });
    // The texts and the viewer stay upright and in place.
    const words = D.g(svg, { 'data-part': 'handing-texts', class: 'door-fade' });
    const put = (x, y, s, extra) => D.haloText(words, x, y, s, Object.assign({ 'font-size': 17 }, extra));
    const lines = titleLines(title, 18, 336);
    lines.forEach((line, i) => put(12, 26 + i * 21, line, { 'font-size': 18, 'data-part': 'handing-title' }));
    put(12, 50 + (lines.length - 1) * 21, UI.fill(tr(lang, o.view === 'pull' ? TEXT.hand3.hingePull : TEXT.hand3.hingeOther), { H: tr(lang, TEXT.lr[C.hingeSeen(o.hinge, o.view)]) }), { 'data-part': 'hinge-text' });
    // The names of the spaces stand at the top and the bottom edge of the
    // figure, as in the plans of cards 2 and 3 (SPACE_Y, SPACE_FONT), on
    // the right (the title is on the left): they stay in the same place
    // whichever side the viewer is on.
    const top = o.view === 'pull' ? other : pull, bottom = o.view === 'pull' ? pull : other;
    put(HAND.ends[1], SPACE_Y.top, tr(lang, TEXT.space[top]), Object.assign({ 'text-anchor': 'end', 'data-part': 'space-name', 'data-place': 'top', 'data-side': top }, SPACE_FONT));
    put(HAND.ends[1], SPACE_Y.bottom, tr(lang, TEXT.space[bottom]), Object.assign({ 'text-anchor': 'end', 'data-part': 'space-name', 'data-place': 'bottom', 'data-side': bottom }, SPACE_FONT));
    // The person, with 左 and 右 at the height of the shoulders.
    D.viewer(words, HAND.cx, HAND.viewer, { scale: 1.25 });
    put(HAND.cx - 32, HAND.viewer + 12, tr(lang, TEXT.hand3.viewerSide.left), { 'text-anchor': 'end', 'data-part': 'viewer-left' });
    put(HAND.cx + 32, HAND.viewer + 12, tr(lang, TEXT.hand3.viewerSide.right), { 'text-anchor': 'start', 'data-part': 'viewer-right' });
    put(HAND.cx, 293, viewpoint, { 'text-anchor': 'middle', 'data-part': 'viewpoint' });
    if (o.orient) orientBand(svg, words, lang, top === 'room');
    return svg;
  }
  // Where the names of the spaces stand in the plans (E2 and E3), and how
  // they are drawn: a size larger (22 units, the other names 16 to 18) and
  // heavier, so that a figure turned 180 degrees (cards 4 and 5) shows at a
  // glance which space is at the top (not by color: by size and weight).
  const SPACE_Y = Object.freeze({ top: 26, bottom: 266 });
  const SPACE_FONT = Object.freeze({ 'font-size': 22, 'font-weight': 900 });
  // Cards 4 and 5: a band over the plan (ORIENT units; the figure keeps
  // the same height whichever way it stands) with a tag at the top edge.
  // turned (the room at the top): the tag starts with a small drawing of
  // the half turn (halfTurn), then 「2・3の図を180度回した向き」 on two
  // lines beside it, as the two rows of its boxes; otherwise
  // 「2・3の図と同じ向き」 alone, on one line.
  const ORIENT = 54;
  function orientBand(svg, words, lang, turned) {
    svg.setAttribute('viewBox', '0 ' + (-ORIENT) + ' ' + HAND.w + ' ' + (HAND.h + ORIENT));
    const paper = svg.querySelector('[data-part="paper"]');
    if (paper) { paper.setAttribute('y', -ORIENT); paper.setAttribute('height', HAND.h + ORIENT); }
    const words2 = tr(lang, TEXT.hand3.orient[turned ? 'turned' : 'same']);
    const size = 17, pad = 8, mid = -ORIENT / 2;
    const group = D.g(words, { 'data-part': 'orient', 'data-turned': turned ? 'true' : 'false' });
    // The tag: one line in a box 28 high, or, with the drawing, a box as
    // high as the band leaves (2 units above and below).
    const tall = turned ? ORIENT - 4 : 28;
    const box = D.rect(group, 8, mid - tall / 2, 0, tall, { rx: 5, fill: D.PAPER, stroke: D.INK, 'stroke-width': 1.5 });
    const x = turned ? halfTurn(group, lang, 8 + pad, mid) + pad : 8 + pad;
    const t = D.text(group, x, mid + size * 0.36, turned ? '' : words2, { 'font-size': size, 'data-part': 'orient-text' });
    // With the drawing, the words go on two lines, one under the other (an
    // English first line keeps the space at its end, so that the text
    // reads as one).
    const w = !turned ? textLength(t, words2, size) : Math.max.apply(null, words2.split('|').map(function (line, i) {
      return textLength(D.el(t, 'tspan', { x: D.n(x), y: D.n(mid + size * 0.36 + (i ? 10 : -10)) }, line), line.trim(), size);
    }));
    // The box fits the words as the page draws them.
    box.setAttribute('width', D.n(Math.min(HAND.w - 16, x + w + pad - 8)));
  }
  // The length of a text as the page draws it; an estimate where the figure
  // is not shown (a panel not open yet).
  function textLength(node, s, size) {
    const shown = typeof node.getComputedTextLength === 'function' ? node.getComputedTextLength() : 0;
    return shown > 0 ? shown : width(s, size);
  }
  // The small drawing of the half turn at the start of the tag (cards 4
  // and 5, the room at the top), from x = left, round the line y = mid:
  // a small box for the plans of cards 2 and 3 (室外 above a gray bar for
  // the wall, 室内 under it), the mark of the half turn (an arc with a head
  // drawn as a polygon, turning the way the figure of card 5 turns) and
  // the same box turned (室内 above, 室外 under), as this plan stands. The
  // words stay upright, as the names of the spaces in the plan do. Each
  // box is 44 units high; the words are 17 units, as the smallest text of
  // these plans. Returns the x where the drawing ends.
  const TURN = Object.freeze({ h: 44, pad: 5, gap: 30, wall: 3 });
  function halfTurn(group, lang, left, mid) {
    const size = 17, picture = D.g(group, { 'data-part': 'orient-picture' });
    const boxes = [['outside', 'room'], ['room', 'outside']].map(function (order, i) {
      const one = D.g(picture, { 'data-part': 'orient-box', 'data-box': i ? 'this' : 'cards-2-3', 'data-top': order[0] });
      const frame = D.rect(one, left, mid - TURN.h / 2, 0, TURN.h, { rx: 3, fill: D.PAPER, stroke: D.INK, 'stroke-width': 1.4 });
      const wall = D.rect(one, left, mid - TURN.wall / 2, 0, TURN.wall, { fill: D.MATERIALS.wall.fill, stroke: D.INK, 'stroke-width': 1, 'data-part': 'orient-wall' });
      // Above the bar and under it, each in the middle of its half.
      const texts = order.map(function (side, k) {
        const s = tr(lang, TEXT.hand3.mini[side]);
        return D.text(one, left, k ? mid + 17.5 : mid - 4.5, s, { 'font-size': size, 'text-anchor': 'middle', 'data-side': side, 'data-part': 'orient-word' });
      });
      return { frame: frame, wall: wall, texts: texts };
    });
    const w = Math.max.apply(null, boxes[0].texts.map(function (t) { return textLength(t, t.textContent, size); })) + TURN.pad * 2;
    boxes.forEach(function (b, i) {
      const x0 = left + i * (w + TURN.gap);
      [b.frame, b.wall].forEach(function (r) { r.setAttribute('x', D.n(x0)); r.setAttribute('width', D.n(w)); });
      b.texts.forEach(function (t) { t.setAttribute('x', D.n(x0 + w / 2)); });
    });
    // The arc stands in the middle of the gap: the head ends at the right
    // end of the circle (its tip) and leans in along the arc, so the mark
    // reaches about as far right as left and keeps clear of both boxes.
    D.arcArrow(picture, left + w + TURN.gap / 2, mid + 3, 9, 180, 360, { part: 'orient-mark', width: 2.2, headLength: 7, headWidth: 9 });
    return left + w * 2 + TURN.gap;
  }
  function setTurn(svg, turn) {
    const group = svg.querySelector('[data-part="handing-turn"]');
    if (group) group.setAttribute('transform', 'rotate(' + n(180 * turn) + ' ' + HAND.cx + ' ' + HAND.cy + ')');
  }

  // ---- Texts of the results.

  // Before a name is chosen, the result only asks for one (wait).
  function frontResult(c) {
    const p = TEXT.m1.parts.find(x => x.id === state.pickFront);
    return { text: c.t(p ? p.text : TEXT.pickStart), wait: !p };
  }
  function edgeResult(c) {
    const p = TEXT.m6.parts.find(x => x.id === state.pickEdge);
    return { text: c.t(p ? p.text : TEXT.pickStart), wait: !p };
  }
  function swingResult(c, swing) { return { text: c.t(TEXT.m2.result[swing]), tag: c.t(TEXT.swing[swing]) }; }
  function moveResult(c, swing, angle, blocked) {
    if (blocked) return { text: UI.fill(c.t(TEXT.m3.blocked), { "S'": c.t(TEXT.side[C.stopSide(swing)]) }), tag: c.t(TEXT.m3.shut) };
    if (!(angle > 0)) return { text: c.t(TEXT.m3.closed), tag: c.t(TEXT.m3.shut) };
    return { text: UI.fill(c.t(TEXT.m3.open), { S: c.t(TEXT.side[C.openSide(swing)]), θ: angle, D: degrees(c.lang, angle) }), tag: c.t(TEXT.m3.opened) };
  }
  function moveOutput(c, angle) { return angle > 0 ? UI.fill(c.t(TEXT.m3.degrees), { θ: angle, D: degrees(c.lang, angle) }) : c.t(TEXT.m3.zero); }
  function moveValueText(c, swing, angle) {
    return angle > 0 ? UI.fill(c.t(TEXT.m3.openText), { S: c.t(TEXT.side[C.openSide(swing)]), θ: angle, D: degrees(c.lang, angle) }) : c.t(TEXT.m3.shutText);
  }
  function hingeResult(c, swing, hinge) {
    return { text: UI.fill(c.t(TEXT.m4.result), { P: c.t(TEXT.place[C.pullSide(swing)]), H: c.t(TEXT.lr[hinge]) }), tag: c.t(TEXT.hand[hinge]) };
  }
  // The line under the buttons of card 4 after a new swing in card 2: why
  // this door (the side of its hinges) is the one it starts with.
  function hingeReason(c, swing, hinge) {
    return UI.fill(c.t(TEXT.m4.reason), { S: UI.plain(c.t(TEXT.swing[swing])), B: c.t(TEXT.m4.fitted[hinge]) });
  }
  // The line under the result of card 4 after a new swing in card 2: the
  // button changed by itself, or it was already the one chosen.
  function hingeChanged(c, swing, hinge, before) {
    const line = before === hinge ? TEXT.m4.kept : TEXT.m4.changed;
    return UI.fill(c.t(line), { S: UI.plain(c.t(TEXT.swing[swing])), B: UI.plain(c.t(TEXT.m4[hinge])), P: c.t(TEXT.side[C.pullSide(swing)]), H: c.t(TEXT.lr[hinge]),
      R: swing === 'out' ? c.t(TEXT.m4.turned) : '' });
  }
  function viewResult(c, swing, hinge, side) {
    if (side === 'pull') return { text: UI.fill(c.t(TEXT.m5.pull), { P: c.t(TEXT.place[C.pullSide(swing)]), H: c.t(TEXT.lr[hinge]) }), tag: c.t(TEXT.hand[hinge]) };
    return {
      text: UI.fill(c.t(TEXT.m5.other), { O: c.t(TEXT.place[C.otherSide(C.pullSide(swing))]), "H'": c.t(TEXT.lr[C.hingeSeen(hinge, 'other')]) }),
      tag: UI.fill(c.t(TEXT.m5.still), { H: c.t(TEXT.lr[hinge]) })
    };
  }
  // Every text a result can show (the box keeps the height of the longest).
  function moveVariants(c) {
    const list = [moveResult(c, 'out', 0, false)];
    SWINGS.forEach(s => { list.push(moveResult(c, s, 90, false), moveResult(c, s, 0, true)); });
    return list;
  }
  function hingeVariants(c) {
    return [].concat.apply([], SWINGS.map(s => HINGES.map(h => hingeResult(c, s, h))));
  }
  function viewVariants(c) { return [].concat.apply([], SWINGS.map(s => [].concat.apply([], HINGES.map(h => VIEWS.map(v => viewResult(c, s, h, v)))))); }

  // ---- The panel.

  function panel(c) {
    const G = TEXT.groups;
    // Under the guide: what a bolt (閂) is, with a link to card 01 of 座学
    // (its scene opens the card).
    // (the app opens the card with a way back to this tab: data-lesson)
    const bolt = '<p class="door-bolt-note">' + UI.html(c.t(TEXT.bolt)) + '<a class="door-bolt-link" id="door-bolt-link" href="#theory-01" data-lesson="01">' + UI.esc(c.t(TEXT.boltLink)) + '</a></p>';
    return UI.guide(TEXT.guide, c) + bolt +
      UI.group({ id: 'door-g1', title: G[0], body: cardFront(c) }, c) +
      UI.group({ id: 'door-g2', title: G[1], body: cardSwing(c) + cardMove(c) }, c) +
      UI.group({ id: 'door-g3', title: G[2], body: cardHinge(c) + cardView(c) }, c) +
      UI.group({ id: 'door-g4', title: G[3], body: cardEdge(c) }, c) +
      UI.folds([foldFour(c), foldLegend(c), foldSimple(c)]);
  }
  function cardFront(c) {
    return UI.card({
      id: 'card-door-front', num: 1, title: TEXT.m1.title, lead: TEXT.m1.lead, order: 'result-first',
      figure: UI.stage({ id: 'door-front-view', figure: 'fig-door-front', cls: 'door-front-stage' }),
      result: UI.result({ id: 'door-m1-result', variants: [{ text: c.t(TEXT.pickStart) }].concat(TEXT.m1.parts.map(p => ({ text: c.t(p.text) }))), now: frontResult(c) }, c),
      control: UI.names({ id: 'door-m1-names', label: TEXT.names, items: TEXT.m1.parts.map((p, i) => ({ id: 'door-m1-' + p.id, label: p.name, num: String(i + 1) })),
        now: state.pickFront ? 'door-m1-' + state.pickFront : null }, c)
    }, c);
  }
  // The note on the door stop sits right under the frame of the figure
  // (outside it, so that it is read after the figure and the figure saved
  // for print stays as it was), as narrow as the figure.
  function cardSwing(c) {
    return UI.card({
      id: 'card-door-swing', num: 2, title: TEXT.m2.title, lead: TEXT.m2.lead,
      figure: UI.stage({ id: 'door-swing-plan', figure: 'fig-door-swing', cls: 'door-plan-stage' }) +
        '<p class="note door-m2-stops" id="door-m2-stops">' + UI.html(c.t(TEXT.m2.stops)) + '</p>',
      control: UI.radios({ id: 'door-m2-swing', label: TEXT.m2.label, items: [{ id: SWING_IDS[0], label: TEXT.swing.out }, { id: SWING_IDS[1], label: TEXT.swing.in }], now: 'door-m2-' + state.swing }, c),
      result: UI.result({ id: 'door-m2-result', variants: SWINGS.map(s => swingResult(c, s)), now: swingResult(c, state.swing) }, c),
      compare: UI.compare({ id: 'door-m2-compare', variants: SWINGS.map(s => TEXT.m2.compare[s]), now: TEXT.m2.compare[state.swing] }, c),
      foot: TEXT.m2.foot
    }, c);
  }
  function cardMove(c) {
    const m = state.move;
    return UI.card({
      id: 'card-door-move', num: 3, title: TEXT.m3.title, lead: TEXT.m3.lead,
      figure: UI.stage({ id: 'door-plan', figure: 'fig-door-plan', cls: 'door-plan-stage door-drag-stage' }),
      control: UI.slider({ id: 'door-m3-angle', label: TEXT.m3.slider, min: 0, max: C.DOOR.max, step: 1, value: m.angle,
        output: moveOutput(c, m.angle), valuetext: moveValueText(c, state.swing, m.angle) }, c),
      result: UI.result({ id: 'door-m3-result', variants: moveVariants(c), now: moveResult(c, state.swing, m.angle, m.blocked) }, c),
      notes: TEXT.m3.note
    }, c);
  }
  // The button もう一度回す, laid on the plan of card 4 (css/door.css puts it
  // under the band of the tag, between the caption and the name of the
  // space at the top right, so that the card keeps its height). It is not
  // the control of the card (that stays the two radio buttons): it changes
  // nothing but shows the half turn again (replayTurn), so the app brings
  // no result into sight after it (data-replay). Hidden for a door that
  // opens inward (it does not turn); the CSS leaves it out with reduced
  // motion and in print.
  function replayButton(c) {
    return '<button type="button" id="' + REPLAY_ID + '" class="door-replay" data-replay="" aria-label="' + UI.esc(UI.plain(c.t(TEXT.m4.replay.name))) + '"' +
      (state.swing === 'out' ? '' : ' hidden') + '>' + UI.html(c.t(TEXT.m4.replay.label)) + '</button>';
  }
  function cardHinge(c) {
    return UI.card({
      id: 'card-door-hinge', num: 4, title: TEXT.m4.title, lead: [TEXT.m4.lead[0], TEXT.m4.view[state.swing]], leadIds: [null, 'door-m4-lead-view'],
      figure: UI.stage({ id: 'door-hinge-plan', figure: 'fig-door-hinge', cls: 'door-plan-stage', over: replayButton(c) }),
      control: UI.radios({ id: 'door-m4-hinge', label: TEXT.m4.label, items: [{ id: HINGE_IDS[0], label: TEXT.m4.right }, { id: HINGE_IDS[1], label: TEXT.m4.left }], now: 'door-m4-' + state.hinge }, c) +
        '<p class="note door-m4-reason" id="door-m4-reason"' + (state.swingChanged ? '' : ' hidden') + '>' +
        (state.swingChanged ? UI.html(hingeReason(c, state.swing, state.hinge)) : '') + '</p>',
      result: UI.result({ id: 'door-m4-result', variants: hingeVariants(c), now: hingeResult(c, state.swing, state.hinge) }, c) +
        '<p class="note door-m4-changed" id="door-m4-changed"' + (state.swingChanged ? '' : ' hidden') + '>' +
        (state.swingChanged ? UI.html(hingeChanged(c, state.swing, state.hinge, state.hingeBefore)) : '') + '</p>'
    }, c);
  }
  function cardView(c) {
    return UI.card({
      id: 'card-door-view', num: 5, title: TEXT.m5.title, lead: TEXT.m5.lead,
      figure: UI.stage({ id: 'door-view-plan', figure: 'fig-door-view', cls: 'door-plan-stage' }),
      control: UI.primary({ id: 'door-m5-toggle', label: state.view.side === 'pull' ? TEXT.m5.toOther : TEXT.m5.toPull, why: false }, c),
      result: UI.result({ id: 'door-m5-result', variants: viewVariants(c), now: viewResult(c, state.swing, state.hinge, state.view.side) }, c),
      notes: TEXT.m5.note
    }, c);
  }
  function cardEdge(c) {
    return UI.card({
      id: 'card-door-edge', num: 6, title: TEXT.m6.title, lead: [TEXT.m6.lead, TEXT.m6.first], order: 'result-first',
      figure: UI.stage({ id: 'door-edge-view', figure: 'fig-door-edge', cls: 'door-edge-stage' }),
      result: UI.result({ id: 'door-m6-result', variants: [{ text: c.t(TEXT.pickStart) }].concat(TEXT.m6.parts.map(p => ({ text: c.t(p.text) }))), now: edgeResult(c) }, c),
      // Under the names: the names come right under the result, so that the
      // figure, its result and the name pressed fit on one phone screen.
      after: TEXT.m6.note,
      control: UI.names({ id: 'door-m6-names', label: TEXT.names, items: TEXT.m6.parts.map(p => ({ id: 'door-m6-' + p.id, label: p.name, swatch: p.swatch })),
        now: state.pickEdge ? 'door-m6-' + state.pickEdge : null }, c)
    }, c);
  }
  const FOUR = C.deepFreeze([['out', 'right'], ['out', 'left'], ['in', 'right'], ['in', 'left']]);
  function fourTitle(lang, swing, hinge) {
    return handTitle(lang, swing, hinge) + (swing === 'out' && hinge === 'right' ? tr(lang, TEXT.four.example) : '');
  }
  function foldFour(c) {
    const grid = UI.stageGrid(FOUR.map(f => UI.stage({ id: 'door-four-' + f[0] + '-' + f[1], figure: 'fig-door-four-' + f[0] + '-' + f[1] })), 'door-four-grid');
    return UI.fold({
      id: 'door-four', summary: TEXT.four.summary, open: state.open.four,
      body: '<div class="door-four" id="door-four-grid">' + grid + '</div>' + TEXT.four.notes.map(p => '<p class="note">' + UI.html(c.t(p)) + '</p>').join('')
    }, c);
  }
  function foldLegend(c) { return UI.fold({ id: 'door-legend', summary: UI.WORDS.legend, open: state.open.legend, body: UI.legend(TEXT.legend, c) }, c); }
  function foldSimple(c) { return UI.fold({ id: 'door-simple', summary: UI.WORDS.simplified, open: state.open.simple, body: UI.list(TEXT.simple, c) }, c); }

  // ---- Drawing the figures of the panel from the state.

  function paintFront() {
    const svg = ctx.$('door-front-view');
    if (svg) drawFront(svg, { lang: ctx.lang, pick: state.pickFront });
  }
  function paintSwing() {
    const svg = ctx.$('door-swing-plan'), s = state.shown, angle = Math.round(s.angle);
    if (svg) drawPlan(svg, { lang: ctx.lang, swing: s.swing, angle: angle, desc: moveResult(ctx, s.swing, angle, false).text });
  }
  function drawMove() {
    const svg = ctx.$('door-plan'), m = state.move;
    if (svg) drawPlan(svg, { lang: ctx.lang, swing: state.swing, angle: m.angle, blocked: m.blocked, drag: true, desc: moveResult(ctx, state.swing, m.angle, m.blocked).text });
  }
  // Card 3 after a change of the angle: the door, the slider and the result
  // (the figure is not drawn again).
  function paintMove() {
    const svg = ctx.$('door-plan'), m = state.move, sw = state.swing;
    if (!svg) return;
    const result = moveResult(ctx, sw, m.angle, m.blocked);
    setPlan(svg, sw, m.angle, m.blocked);
    D.describe(svg, ctx.t(TEXT.plan.title[sw]), result.text);
    const input = ctx.$('door-m3-angle');
    if (input) {
      if (String(input.value) !== String(m.angle)) input.value = String(m.angle);
      input.setAttribute('aria-valuetext', moveValueText(ctx, sw, m.angle));
    }
    const out = ctx.$('door-m3-angle-out');
    if (out) UI.setText(out, moveOutput(ctx, m.angle));
    UI.setResult(ctx, 'door-m3-result', result);
  }
  // The plans of cards 4 and 5 alone, from the state. A half turn of card
  // 4 under way ends first (its end draws the plan of card 4); before the
  // turn, while the plan comes into sight, card 4 stands the way up of
  // cards 2 and 3 (intro.shown), read aloud all the same as card 4.
  function drawHinge() {
    if (runs.hinge) { runs.hinge.stop(); return; }
    const svg = ctx.$('door-hinge-plan');
    if (!svg) return;
    if (intro.shown && introAllowed()) { drawUpright(svg); return; }
    intro.shown = false;
    svg.classList.remove('door-intro', 'door-turning');
    drawHanding(svg, { lang: ctx.lang, swing: state.swing, hinge: state.hinge, view: 'pull', orient: true, desc: hingeResult(ctx, state.swing, state.hinge).text });
  }
  // The plan of card 4 drawn the way up of cards 2 and 3, where a half turn
  // starts (the first one, or one of the button もう一度回す): the outside at
  // the top, with its tag; the person, the side and the hinges hidden (the
  // class door-intro). Its name and description read aloud stay those of
  // card 4 (say pull).
  function drawUpright(svg) {
    svg.classList.remove('door-turning');
    drawHanding(svg, { lang: ctx.lang, swing: state.swing, hinge: state.hinge, view: 'other', turn: 1, say: 'pull', orient: true, desc: hingeResult(ctx, state.swing, state.hinge).text });
    svg.classList.add('door-intro');
  }
  // Card 4, a door that opens outward: the half turn the first time its
  // plan comes into sight. From the moment the plan starts to come into
  // sight it stands the way up of cards 2 and 3 (the outside at the top,
  // with the tag 「2・3の図と同じ向き」; the person, the side and the hinges
  // are not shown yet: the class door-intro); once about 0.6 of it is in
  // sight (farIn: in a window too short for 0.6, once it fills the window)
  // it holds (0.7 s) and turns half round clockwise (0.9 s) to its own way up,
  // the words fading out during the turn as in card 5. Once only by itself
  // (the button もう一度回す shows it again as often as it is pressed:
  // replayTurn). It runs
  // through UI.play (three times as long with ゆっくり, counted while it
  // goes), changes no state, moves no focus, and adds nothing read aloud:
  // the name, the description and the result stay those of card 4. Not for
  // a door that opens inward (already the way up of cards 2 and 3), with
  // reduced motion, in print, or without IntersectionObserver: then the
  // plan of card 4 at once. stopIntro ends it.
  // fill and step: see farIn and STEPS.
  const INTRO = Object.freeze({ hold: 700, turn: 900, ratio: 0.6, fill: 0.9, step: 0.01 });
  // The thresholds of the observer: 0 and every hundredth up to 0.6, so
  // that the page hears the plan come further in also in a window too low
  // to show 0.6 of it (a laptop zoomed to 300 or 400 %, a low window).
  const STEPS = Object.freeze(Array.from({ length: Math.round(INTRO.ratio / INTRO.step) + 1 }, (_, i) => i / Math.round(1 / INTRO.step)));
  // due: not shown yet; shown: the way up of cards 2 and 3 is drawn (in
  // sight, before the turn); seen: the plan is in sight, by the observer.
  const intro = { due: true, shown: false, seen: false, watch: null };
  function printing() {
    try { return Boolean(root.matchMedia && root.matchMedia('print').matches); } catch (_) { return false; }
  }
  function introAllowed() {
    return intro.due && state.swing === 'out' && Boolean(ctx) && !ctx.reduced() && typeof root.IntersectionObserver === 'function' && !printing();
  }
  function watchHinge() {
    if (intro.watch) { intro.watch.disconnect(); intro.watch = null; }
    intro.seen = false;
    intro.shown = false;
    const svg = ctx.$('door-hinge-plan'), IO = root.IntersectionObserver;
    if (!svg || typeof IO !== 'function') return;
    try {
      intro.watch = new IO(sight, { threshold: STEPS.slice() });
      intro.watch.observe(svg);
    } catch (_) { intro.watch = null; }
  }
  function sight(entries) {
    const svg = ctx && ctx.$('door-hinge-plan');
    const mine = svg ? [].concat(entries || []).filter(e => e && (!e.target || e.target === svg)) : [];
    const e = mine[mine.length - 1];
    if (!e) return;
    intro.seen = Boolean(e.isIntersecting);
    if (runs.hinge) return;
    if (!intro.seen || !introAllowed()) {
      // Out of sight again, or nothing to turn: the plan of card 4.
      if (intro.shown) { intro.shown = false; drawHinge(); }
      return;
    }
    if (!intro.shown) { intro.shown = true; drawHinge(); }
    if (farIn(e)) turnIntro(svg);
  }
  // Far enough in sight for the half turn: 0.6 of the plan, or, in a window
  // too low for that, the plan over 0.9 of the window's height. The height
  // asked for is at most the window less one step of STEPS: the last
  // threshold the plan passes as it fills the window is then heard with at
  // least that much in sight, however low the window. The window is the
  // root of the observer (window.innerHeight when the browser gives no
  // root). Without the sizes (an older browser): 0.6 of the plan.
  function farIn(e) {
    if (e.intersectionRatio >= INTRO.ratio) return true;
    const plan = e.boundingClientRect, seen = e.intersectionRect;
    const view = e.rootBounds ? e.rootBounds.height : root.innerHeight;
    if (!plan || !seen || !(plan.height > 0) || !(view > 0)) return false;
    const need = Math.min(INTRO.ratio * plan.height, INTRO.fill * view, view - INTRO.step * plan.height);
    // Half a pixel for the rounding of the sizes.
    return seen.height + 0.5 >= need;
  }
  function turnIntro(svg) {
    intro.due = false;
    intro.shown = false;
    svg.classList.add('door-intro');
    turnHalf(svg);
  }
  // The half turn itself, from the way up of cards 2 and 3 already drawn:
  // it holds (0.7 s), then turns half round (0.9 s) to the plan of card 4.
  // The same for the first half turn and for the button もう一度回す.
  function turnHalf(svg) {
    runs.hinge = UI.play(ctx, [
      { wait: INTRO.hold },
      { ms: 0, step: () => svg.classList.add('door-turning') },
      // Clockwise (180 to 360 degrees), as the mark on the tag and the plan
      // of card 5 turn; drawHinge then draws it at 0.
      { ms: INTRO.turn, step: p => setTurn(svg, 1 + p) }
    ], function () {
      runs.hinge = null;
      drawHinge();
    });
  }
  // The button もう一度回す on the plan: the half turn again, as often as it
  // is pressed, with the pictures and the times of the first one (through
  // UI.play: three times as long with ゆっくり). Pressed before or during a
  // half turn (the first one or its own), it starts again from the way up
  // of cards 2 and 3; the first half turn is then given up for good (never
  // two at once, and none by itself after the button). It changes no state,
  // no result and nothing read aloud, and the focus stays on the button.
  // Only for a door that opens outward, and not with reduced motion or in
  // print (the button is not shown there). It does not need
  // IntersectionObserver. Anything else pressed or changed while it turns
  // ends it as it ends the first one (stopIntro).
  function replayTurn() {
    if (!ctx || state.swing !== 'out' || ctx.reduced() || printing()) return;
    const svg = ctx.$('door-hinge-plan');
    if (!svg) return;
    intro.due = false;
    intro.shown = false;
    if (runs.hinge) { runs.hinge.stop(false); runs.hinge = null; }
    drawUpright(svg);
    turnHalf(svg);
  }
  // A press on a control, a scene, another tab, a change of language or
  // theme, print, reduced motion or a new width of the window: a half turn
  // under way ends at once with the plan of card 4 (no plan half turned is
  // left), and one not started is given up when the plan is in sight.
  function stopIntro() {
    if (!ctx) return;
    if (runs.hinge) { runs.hinge.stop(); return; }
    if (intro.seen) intro.due = false;
    if (intro.shown) { intro.shown = false; drawHinge(); }
  }
  // Once for the page: a press anywhere (heard before the control does its
  // work; a press on もう一度回す starts its half turn again instead), a new
  // width of the window (not a new height alone: a phone hides its address
  // bar as the page scrolls), print, reduced motion.
  function bindIntroStops() {
    if (introBound || !root.document || !root.document.addEventListener) return;
    introBound = true;
    root.document.addEventListener('click', function (event) {
      const t = event.target;
      if (!t || !t.closest || t.closest('#' + REPLAY_ID)) return;
      if (t.closest('button, a, summary, input, select, label')) stopIntro();
    }, true);
    if (typeof root.addEventListener === 'function') {
      let width = root.innerWidth;
      root.addEventListener('resize', function () {
        if (root.innerWidth === width) return;
        width = root.innerWidth;
        stopIntro();
      });
      root.addEventListener('beforeprint', stopIntro);
    }
    ['print', '(prefers-reduced-motion: reduce)'].forEach(function (query) {
      const list = typeof root.matchMedia === 'function' ? root.matchMedia(query) : null;
      const heard = function (event) { if (event && event.matches) stopIntro(); };
      if (list && typeof list.addEventListener === 'function') list.addEventListener('change', heard);
      else if (list && typeof list.addListener === 'function') list.addListener(heard);
    });
  }
  function drawView() {
    const svg = ctx.$('door-view-plan'), v = state.view;
    if (svg) drawHanding(svg, { lang: ctx.lang, swing: state.swing, hinge: state.hinge, view: v.side, turn: v.turn, orient: true, desc: viewResult(ctx, state.swing, state.hinge, v.side).text });
  }
  function paintHinge() {
    const result = hingeResult(ctx, state.swing, state.hinge);
    drawHinge();
    UI.setResult(ctx, 'door-m4-result', result);
    // もう一度回す: only for a door that opens outward (an inward door does
    // not turn).
    const replay = ctx.$(REPLAY_ID);
    if (replay) replay.hidden = state.swing !== 'out';
    // The line over the drawing follows the swing chosen in card 2.
    const lead = ctx.$('door-m4-lead-view');
    if (lead) UI.setRich(lead, ctx.t(TEXT.m4.view[state.swing]));
    const line = ctx.$('door-m4-changed');
    if (line) {
      UI.setText(line, state.swingChanged ? hingeChanged(ctx, state.swing, state.hinge, state.hingeBefore) : '');
      line.hidden = !state.swingChanged;
    }
    const reason = ctx.$('door-m4-reason');
    if (reason) {
      UI.setText(reason, state.swingChanged ? hingeReason(ctx, state.swing, state.hinge) : '');
      reason.hidden = !state.swingChanged;
    }
  }
  function paintView() {
    const v = state.view;
    const result = viewResult(ctx, state.swing, state.hinge, v.side);
    drawView();
    UI.setResult(ctx, 'door-m5-result', result);
    UI.setPrimary(ctx, 'door-m5-toggle', 'ready', v.side === 'pull' ? TEXT.m5.toOther : TEXT.m5.toPull);
  }
  function paintEdge() {
    const svg = ctx.$('door-edge-view');
    if (!svg) return;
    const row = (cut, title) => ({ title: ctx.t(title), cut: cut, swing: 'out', mount: 'correct', gap: 0, latch: 1, deadbolt: 1, pin: 'none', strike: 'fit', marks: {} });
    root.LatchSection.draw(svg, {
      lang: ctx.lang, title: ctx.t(TEXT.m6.figTitle), desc: ctx.t(TEXT.m6.figDesc), view: 'edge', frame: true, names: 'all', pick: state.pickEdge,
      rows: [row('latch', TEXT.m6.rows.latch), row('deadbolt', TEXT.m6.rows.deadbolt)]
    });
  }
  function paintFour() {
    FOUR.forEach(function (f) {
      const svg = ctx.$('door-four-' + f[0] + '-' + f[1]);
      if (svg) drawHanding(svg, { lang: ctx.lang, swing: f[0], hinge: f[1], view: 'pull', title: fourTitle(ctx.lang, f[0], f[1]) });
    });
  }

  // ---- Choices.

  function pickFront(part) {
    state.pickFront = part;
    UI.setPressed(ctx, FRONT_IDS, part ? 'door-m1-' + part : null);
    UI.setResult(ctx, 'door-m1-result', frontResult(ctx));
    paintFront();
  }
  function pickEdge(part) {
    state.pickEdge = part;
    UI.setPressed(ctx, EDGE_IDS, part ? 'door-m6-' + part : null);
    UI.setResult(ctx, 'door-m6-result', edgeResult(ctx));
    paintEdge();
  }

  // Card 2. The plan closes the door (0.4 s) and waits a moment; the
  // hinges and the stop then fade in on the other side (0.3 s), with the
  // door shut, so that the door is never seen to pass through the frame;
  // after a moment it opens again (0.8 s). Pressed again while it moves, it
  // goes on from where it is.
  function chooseSwing(swing) {
    // (A press, as with the arrow keys, ends the half turn of card 4.)
    stopIntro();
    if (swing === state.swing) return;
    // Card 4 goes back to the same door as in the plan: its result says why
    // the side of the hinges (and the handing) changed.
    state.swingChanged = true;
    state.hingeBefore = state.hinge;
    setSwing(swing);
    moveSwing();
  }
  function setSwing(swing) {
    state.swing = swing;
    UI.setChecked(ctx, SWING_IDS, 'door-m2-' + swing);
    UI.setResult(ctx, 'door-m2-result', swingResult(ctx, swing));
    UI.setCompare(ctx, 'door-m2-compare', TEXT.m2.compare[swing]);
    restartAfterSwing();
  }
  function moveSwing() {
    if (runs.swing) runs.swing.stop(false);
    const s = state.shown, target = state.swing, svg = ctx.$('door-swing-plan'), parts = [];
    const turn = () => { if (svg) setPlan(svg, s.swing, s.angle, false); };
    if (s.swing !== target) {
      const from = s.angle;
      parts.push({ ms: Math.round(400 * from / 90), step: p => { s.angle = from * (1 - p); turn(); } });
      parts.push({ wait: SWAP.before });
      parts.push({ ms: 0, step: () => { s.swing = target; s.angle = 0; paintSwing(); fadeSwap(svg, 0); } });
      parts.push({ ms: SWAP.fade, linear: true, step: p => fadeSwap(svg, p) });
      parts.push({ wait: SWAP.after });
      parts.push({ ms: 800, step: p => { s.angle = 90 * p; turn(); } });
    } else {
      const from = s.angle;
      parts.push({ ms: Math.round(800 * (90 - from) / 90), step: p => { s.angle = from + (90 - from) * p; turn(); } });
    }
    runs.swing = UI.play(ctx, parts, () => { runs.swing = null; s.swing = target; s.angle = 90; paintSwing(); });
  }
  // The pauses and the fade of card 2 (ms).
  const SWAP = Object.freeze({ before: 200, fade: 300, after: 150 });
  // The hinges and the stops of the plan of card 2 fade in (0..1).
  function fadeSwap(svg, p) {
    if (!svg) return;
    svg.querySelectorAll('[data-part="hinge"], [data-part="door-stop"]').forEach(function (node) {
      if (p >= 1) node.removeAttribute('opacity'); else node.setAttribute('opacity', n(p));
    });
  }
  // A new swing sets cards 3-5 back to their start.
  function restartAfterSwing() {
    endDrag();
    hush();
    state.move = { angle: 0, blocked: false };
    drawMove();
    paintMove();
    setHinge(C.startHinge(state.swing));
  }
  // Card 4. A new side of the hinges sets card 5 back to its start.
  function chooseHinge(hinge) {
    stopIntro();
    const changed = state.swingChanged;
    state.swingChanged = false;
    if (hinge === state.hinge) { if (changed) paintHinge(); return; }
    setHinge(hinge);
  }
  function setHinge(hinge) {
    state.hinge = hinge;
    UI.setChecked(ctx, HINGE_IDS, 'door-m4-' + hinge);
    paintHinge();
    restartView();
  }
  function restartView() {
    if (runs.view) { runs.view.stop(false); runs.view = null; }
    state.view = { side: 'pull', turn: 0 };
    const svg = ctx.$('door-view-plan');
    if (svg) svg.classList.remove('door-turning');
    paintView();
  }
  // Card 5: half a turn (0.6 s). The viewer and the texts fade out first
  // and come back in their new places when the turn ends.
  function toggleView() {
    const v = state.view, svg = ctx.$('door-view-plan');
    v.side = v.side === 'pull' ? 'other' : 'pull';
    UI.setResult(ctx, 'door-m5-result', viewResult(ctx, state.swing, state.hinge, v.side));
    UI.setPrimary(ctx, 'door-m5-toggle', 'ready', v.side === 'pull' ? TEXT.m5.toOther : TEXT.m5.toPull);
    if (runs.view) runs.view.stop(false);
    const from = v.turn, to = v.side === 'other' ? 1 : 0;
    if (svg && !ctx.reduced()) svg.classList.add('door-turning');
    runs.view = UI.play(ctx, [{ ms: Math.round(600 * Math.abs(to - from)), step: p => { v.turn = from + (to - from) * p; if (svg) setTurn(svg, v.turn); } }], function () {
      runs.view = null;
      v.turn = to;
      paintView();
      if (svg) svg.classList.remove('door-turning');
    });
  }

  // ---- Card 3: the drag, the slider and reading the result aloud.

  function svgPoint(svg, event) {
    const matrix = svg.getScreenCTM ? svg.getScreenCTM() : null;
    if (!matrix || typeof root.DOMPoint !== 'function') return null;
    return new root.DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
  }
  // The angle of the pointer round the pin of the hinges, from the line of
  // the closed door (hinge to lock side), positive on the opening side.
  function pointerAngle(g, p) {
    const a = Math.atan2(p.y - g.hy, p.x - g.hx) * 180 / Math.PI;
    return g.sign === -1 ? -a : a;
  }
  const wrap = a => ((a % 360) + 540) % 360 - 180;
  const onGrip = target => Boolean(target && target.closest && target.closest('[data-door-drag]'));
  function bindDrag() {
    const svg = ctx.$('door-plan');
    if (!svg) return;
    // A touch on the door is a drag, not a scroll of the page.
    svg.addEventListener('touchstart', function (event) {
      if (event.cancelable && event.touches && event.touches.length === 1 && onGrip(event.target)) event.preventDefault();
    }, { passive: false });
    svg.addEventListener('pointerdown', function (event) {
      if (drag || event.isPrimary === false) return;
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      if (!onGrip(event.target)) return;
      const p = svgPoint(svg, event);
      if (!p) return;
      event.preventDefault();
      const g = planGeometry(state.swing), m = state.move;
      drag = { id: event.pointerId, svg: svg, x: event.clientX, y: event.clientY, moved: false, start: { angle: m.angle, blocked: m.blocked }, free: m.angle, last: pointerAngle(g, p) };
      try { svg.setPointerCapture(event.pointerId); } catch (_) { /* a pointer the browser no longer knows */ }
      svg.classList.add('is-dragging');
      hush();
      UI.live(ctx, 'door-m3-result', false);
    });
    svg.addEventListener('pointermove', function (event) {
      if (!drag || event.pointerId !== drag.id) return;
      if (!drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < C.DOOR.startPx) return;
      const p = svgPoint(svg, event);
      if (!p) return;
      event.preventDefault();
      drag.moved = true;
      const g = planGeometry(state.swing), at = pointerAngle(g, p);
      // Close to the hinges the angle is not reliable: the door stays.
      if (Math.hypot(p.x - g.hx, p.y - g.hy) < C.DOOR.near * g.U) { drag.last = at; return; }
      const delta = wrap(at - drag.last);
      drag.last = at;
      // The angle as dragged (past an end it starts again from the end, so
      // that turning back moves the door at once); the door snaps near 0 and 90.
      const result = C.dragDoor(drag.free, delta, at);
      drag.free = Math.max(0, Math.min(C.DOOR.max, drag.free + delta));
      state.move.angle = result.angle;
      state.move.blocked = result.blocked;
      if (!frame) frame = root.requestAnimationFrame(function () { frame = 0; paintMove(); });
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (type) {
      svg.addEventListener(type, function (event) {
        if (!drag || event.pointerId !== drag.id) return;
        // The browser took the touch for a scroll: back to the start.
        if (type === 'pointercancel') { state.move.angle = drag.start.angle; state.move.blocked = drag.start.blocked; }
        endDrag();
      });
    });
  }
  // End a drag; the angle stays where it is. The result is read once.
  function endDrag() {
    if (!drag) return;
    const d = drag;
    drag = null;
    try { if (d.svg.hasPointerCapture && d.svg.hasPointerCapture(d.id)) d.svg.releasePointerCapture(d.id); } catch (_) { /* already released */ }
    d.svg.classList.remove('is-dragging');
    if (frame) { root.cancelAnimationFrame(frame); frame = 0; }
    paintMove();
    readOut();
  }
  function bindSlider() {
    const input = ctx.$('door-m3-angle');
    if (!input) return;
    input.addEventListener('input', function () {
      const value = C.sliderDoor(Number(input.value));
      if (value.angle === state.move.angle && !state.move.blocked) return;
      state.move.angle = value.angle;
      state.move.blocked = false;
      paintMove();
      readSoon();
    });
    // At 0, a key that would close the door further pushes it on the stop.
    input.addEventListener('keydown', function (event) {
      if (!C.sliderBlocked(state.move.angle, event.key)) return;
      state.move.blocked = true;
      paintMove();
      readSoon();
    });
  }
  function bindEsc() {
    if (escBound || !root.document || !root.document.addEventListener) return;
    escBound = true;
    root.document.addEventListener('keydown', function (event) { if (event.key === 'Escape' && drag) endDrag(); });
  }
  // The result of card 3 is read once: after a drag, and 300 ms after the
  // last change made with the slider. The text is cleared and put back on
  // the next frame, so that the change is announced.
  function readSoon() {
    if (speak) speak.cancel();
    UI.live(ctx, 'door-m3-result', false);
    speak = UI.later(function () { speak = null; readOut(); }, 300);
  }
  function readOut() {
    if (!ctx || !ctx.$('door-m3-result-text')) return;
    UI.live(ctx, 'door-m3-result', true);
    const node = ctx.$('door-m3-result-text'), c = ctx;
    UI.setText(node, '');
    root.requestAnimationFrame(function () {
      if (c === ctx && ctx.$('door-m3-result-text') === node) UI.setResult(ctx, 'door-m3-result', moveResult(ctx, state.swing, state.move.angle, state.move.blocked));
    });
  }
  function hush() {
    if (!speak) return;
    speak.cancel();
    speak = null;
    if (ctx && ctx.$('door-m3-result-live')) {
      UI.live(ctx, 'door-m3-result', true);
      UI.setResult(ctx, 'door-m3-result', moveResult(ctx, state.swing, state.move.angle, state.move.blocked));
    }
  }

  // ---- The module.

  function bind(c) {
    ctx = c;
    drag = null;
    frame = 0;
    // A new page (a change of language): no half turn is under way (stop
    // ended it before the page was built again).
    if (runs.hinge) { runs.hinge.stop(false); runs.hinge = null; }
    intro.shown = false;
    intro.seen = false;
    bindEsc();
    bindIntroStops();
    UI.bindNames(c, FRONT_IDS, id => pickFront(id ? id.slice('door-m1-'.length) : null));
    UI.bindRadios(c, SWING_IDS, id => chooseSwing(id === SWING_IDS[0] ? 'out' : 'in'));
    bindDrag();
    bindSlider();
    UI.bindRadios(c, HINGE_IDS, id => chooseHinge(id === HINGE_IDS[0] ? 'right' : 'left'));
    UI.onPress(c, REPLAY_ID, replayTurn);
    UI.onPress(c, 'door-m5-toggle', toggleView);
    UI.bindNames(c, EDGE_IDS, id => pickEdge(id ? id.slice('door-m6-'.length) : null));
    UI.trackFold(c, 'door-four', open => { state.open.four = open; });
    UI.trackFold(c, 'door-legend', open => { state.open.legend = open; });
    UI.trackFold(c, 'door-simple', open => { state.open.simple = open; });
    paintFront();
    paintSwing();
    drawMove();
    paintHinge();
    paintView();
    paintFour();
    // Last: the section comes from another file.
    paintEdge();
    // Card 4 watches its plan come into sight (the half turn).
    watchHinge();
  }
  // The tab is shown: the plans of cards 4 and 5 are drawn again, so that
  // the tag at their top edge fits its words as the page draws them (in a
  // panel not shown yet the words are only estimated). The results and
  // everything else stay as they are; a turn under way is left alone.
  function show(c) {
    ctx = c || ctx;
    if (!ctx || runs.view) return;
    if (!runs.hinge) drawHinge();
    drawView();
  }
  // why: 'tab', 'lang', 'help', 'scene' or 'blur'. Leaving the window ends a
  // drag only; anything else also ends the movements and the waiting.
  function stop(c, why) {
    endDrag();
    if (why === 'blur') return;
    stopIntro();
    if (runs.swing) runs.swing.stop();
    if (runs.view) runs.view.stop();
    hush();
  }

  // ---- Scenes (#name): the state at once, without movement.

  function scene(name, c) {
    ctx = c;
    stop(c, 'scene');
    // A scene of card 4 or 5 opens them as they are: no half turn after it.
    if (/^handing-/.test(name) || name === 'door-view-start') intro.due = false;
    state.swingChanged = false;
    const swingOf = name.match(/^(?:swing|swing-stop|handing)-(out|in)(?:-|$)/);
    if (swingOf) {
      setSwing(swingOf[1]);
      state.shown = { swing: swingOf[1], angle: 90 };
      paintSwing();
    }
    if (name === 'door-front') {
      pickFront(null);
      return { card: 'card-door-front', target: 'door-front-view' };
    }
    if (name === 'swing-out' || name === 'swing-in') return { card: 'card-door-swing', target: 'door-swing-plan' };
    // The first states of cards 3 and 5, as the page opens: an outswing
    // door, shut (card 3) and seen from the pull side (card 5). A new swing
    // sets cards 3-5 back to their start.
    if (name === 'door-move-start' || name === 'door-view-start') {
      setSwing('out');
      state.shown = { swing: 'out', angle: 90 };
      paintSwing();
      return name === 'door-move-start' ? { card: 'card-door-move', target: 'door-plan' } : { card: 'card-door-view', target: 'door-view-plan' };
    }
    if (name === 'swing-stop-out' || name === 'swing-stop-in') {
      state.move = { angle: 0, blocked: true };
      paintMove();
      return { card: 'card-door-move', target: 'door-plan' };
    }
    const hand = name.match(/^handing-(out|in)-(right|left)(-other-side)?$/);
    if (hand) {
      setHinge(hand[2]);
      if (!hand[3]) return { card: 'card-door-hinge', target: 'door-hinge-plan' };
      state.view = { side: 'other', turn: 1 };
      paintView();
      return { card: 'card-door-view', target: 'door-view-plan' };
    }
    if (name === 'handing-four') {
      state.open.four = true;
      const fold = c.$('door-four');
      if (fold) fold.open = true;
      return { card: 'door-four', target: 'door-four-grid' };
    }
    if (name === 'door-edge') {
      pickEdge(null);
      return { card: 'card-door-edge', target: 'door-edge-view' };
    }
    return null;
  }

  return Object.freeze(C.register({
    id: 'door', TEXT: TEXT, panel: panel, bind: bind, show: show, stop: stop, scene: scene,
    drawHanding: drawHanding, drawFront: drawFront, drawPlan: drawPlan, setPlan: setPlan,
    planGeometry: planGeometry, handGeometry: handGeometry, FRONT: FRONT, PLAN: PLAN, HAND: HAND
  }));
}));
