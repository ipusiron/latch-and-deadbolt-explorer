(function (root, factory) {
  'use strict';

  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.LatchHookTab = api;
}(typeof globalThis === 'object' ? globalThis : this, function (root) {
  'use strict';
  const C = root.LatchCore, UI = root.LatchUI, D = root.LatchDiagrams;

  // The tab 「鎌デッドボルト」: a straight deadbolt and a hook bolt side by
  // side, with the same force on both, in three cases (a single sliding
  // door, the meeting-stile lock of bypass sliding doors, a hinged door).
  // Also F2 (drawSide) and F3 (drawPlan), which the tab 座学 draws as well.

  // ---- Words on screen. ----

  const TEXT = {
    // Where a reader may have seen such a lock comes first (a sliding front
    // door), then what the tab does.
    guide: ['先が鎌の形をしたデッドボルトは、玄関の引き戸のように、戸を横に滑らせて開ける扉の錠に使われます。まっすぐなデッドボルトと並べて同じ力をかけ、どこで違いが出るかを3つの場面で確かめます。',
      'A deadbolt whose tip is shaped like a sickle is used in the locks of doors that slide sideways, such as a sliding front door. Put it side by side with a straight deadbolt, apply the same force to both, and find where they differ in three cases.'],
    groups: {
      sliding: ['1枚の|引き戸', 'A single sliding door'],
      meeting: ['引違い戸' + UI.nw('（ひきちがいど）') + 'の|召合錠' + UI.nw('（めしあわせじょう）'), 'The meeting-stile lock of bypass sliding doors'],
      swing: ['開き戸', 'A hinged door']
    },
    bolts: {
      straight: ['まっすぐなデッドボルト', 'Straight deadbolt'],
      hook: ['鎌デッドボルト', 'Hook bolt']
    },
    cards: {
      throw: {
        title: ['鎌を出す', 'Throw the hook'],
        lead: ['鎌デッドボルトは、先が鎌のように曲がったデッドボルトです（英語ではフックボルト）。錠箱' + UI.nw('（じょうばこ）') + 'の中の支点を軸に回って出入りします。',
          'A hook bolt is a deadbolt whose tip curves like a sickle. It turns on a pivot inside the lock case to come out and go back in.'],
        go: ['サムターンを回す', 'Turn the thumbturn'],
        result: ['まっすぐなデッドボルトは受座の穴に入り、鎌デッドボルトは支点を軸に回って受座の裏に回り込みました。',
          'The straight deadbolt went into the strike opening, and the hook bolt turned on its pivot and reached round behind the strike.'],
        // Once the bolts are out, the button turns the thumbturn back (not
        // 最初に戻す): both bolts go back into the lock case the way they
        // came, in the same time, and the button turns it again.
        back: ['サムターンを逆に回す', 'Turn the thumbturn back'],
        returned: ['鎌デッドボルトは支点を軸に逆に回り、2本とも錠箱の中に戻りました。',
          'The hook bolt turned back on its pivot, and both bolts went back into the lock case.']
      },
      pull: {
        title: ['1枚の|引き戸を|引く', 'Pull a single sliding door'],
        lead: ['1枚の引き戸では、錠は戸の先に付き、ボルトは戸が滑る向きに出ます。施錠' + UI.nw('（せじょう）') + 'したまま戸を開ける向きに引くと、どちらのボルトが戸を止めるでしょうか。',
          'On a single sliding door, the lock is at the leading edge of the door, and the bolt comes out in the direction the door slides. If you pull the locked door the way it opens, which bolt will stop it?'],
        go: ['戸を開ける向きに引く', 'Pull the door the way it opens'],
        result: ['まっすぐなデッドボルトは受座から抜けて戸が開き、鎌デッドボルトは受座の裏に引っかかって戸が止まりました。',
          'The straight deadbolt slid out of the strike and the door opened, while the hook bolt caught behind the strike and the door stopped.'],
        compare: {
          explain: ['ボルトが出る向きと戸が滑る向きが同じなので、まっすぐな棒は戸を開ける動きだけで抜けます。1枚の引き戸では、鎌が受座の裏に掛かって初めて施錠になります。',
            'The bolt comes out in the same direction the door slides, so a straight bar slides out just by opening the door. On a single sliding door, the door is locked only when the hook catches behind the strike.'],
          pro: ['引き戸でも、サムターンや鍵で戸を留められます。', 'Even a sliding door can be held shut with a thumbturn or a key.'],
          con: ['戸や戸枠がゆがむと、鎌が受座に掛からなくなることがあります。', 'If the door or the frame warps, the hook may no longer catch on the strike.']
        }
      },
      names: {
        title: ['引違い戸の|錠の場所', 'Where the locks of bypass sliding doors are'],
        // Three new words at once (召し合わせ, 召合錠, 引手錠) were too many
        // for a first reading: here they are names only (in the drawing, on
        // the buttons, and in the result of the lock chosen), and what they
        // mean is left to card 08 of 座学. The second line sits right above
        // the drawing: its three locks are examples of places put together,
        // not the locks of one pair of doors.
        lead: [['引違い戸は、閉めると2枚の戸が中央で前後に重なります。錠を選ぶと、その錠が付く場所と鎌が出る向きがわかります。',
          'When bypass sliding doors are shut, the two doors overlap front and back in the middle. Choose a lock to see where it is fitted and which way its hook comes out.'],
          ['錠が付く場所の例を、1つの図にまとめて描いています。錠の名前の説明は、' + UI.lesson('08', '座学08') + 'にあります。',
            'The drawing shows, in one figure, examples of where the locks are fitted. For what their names mean, see ' + UI.lesson('08', 'card 08 in the Learn tab') + '.']],
        label: ['錠の場所を選ぶ', 'Choose a lock'],
        meeting: ['召合錠', 'Meeting-stile lock'],
        edge: ['引手錠|（ひきてじょう）', 'Edge lock near the pull'],
        results: {
          // The reading of 召し合わせ, which the lead no longer gives.
          meeting: ['召し合わせ' + UI.nw('（めしあわせ）') + 'に付く錠で、この図の鎌は室内側の戸から、戸の面と直角に交わる向きに出て、室外側の戸の受座に掛かります。',
            'A lock on the meeting stiles: in this drawing, the hook comes out of the door on the room side at right angles to the face of the door and catches on the strike of the door on the outside.'],
          // The other name of the edge lock (戸先錠) is a sentence of its own,
          // with its reading. The button and the drawing keep the name 引手錠
          // alone (two names and two readings do not fit there), as 箱受,
          // 蝶番 and the spindle keep theirs. Not in English: no settled
          // English name was found, and none is made up.
          edge: ['戸の端の引手の近くに付く錠で、鎌は戸が滑る向きに出て戸枠の受座に掛かり、1枚の引き戸の錠と同じ働きをします。' + UI.nw('戸先錠（とさきじょう）') + 'とも呼びます。',
            'A lock at the end of a door near the pull: the hook comes out in the direction the door slides and catches on the strike in the frame, working like the lock of a single sliding door.']
        },
        // How the hook is drawn from above, said here only (cards 4 and 5
        // send the reader here), with two small frames under it: as it
        // really is (seen from the side, the curl points down) and as these
        // drawings show it (seen from above, the curl laid on its side). It
        // starts with the hook as it really is, then each frame by its place.
        note: ['本当の鎌は上下に回り、この例では曲がりが下を向いています（下の左の図）。上からは見えないその曲がりを、この図では横に倒して描いています（下の右の図）。錠を付ける戸と鎌が出る向き、鎌が回る面は、製品によって違います。',
          'A real hook turns up and down; in this example its curl points down (the left frame below). The curl cannot be seen from above, so this drawing shows it laid on its side (the right frame below). Which door carries the lock, which way the hook comes out and the plane the hook turns in differ between products.']
      },
      slide: {
        title: ['召合錠で|戸を|滑らせる', 'Slide the doors with a meeting-stile lock'],
        lead: ['召合錠のボルトは、戸が滑る向きと直角に交わる向きに出ています。施錠したまま、戸を左右に滑らせます。',
          'The bolt of a meeting-stile lock is at right angles to the direction the doors slide. With the lock on, slide the doors sideways.'],
        go: ['戸を左右に滑らせる', 'Slide the doors sideways'],
        result: ['まっすぐなデッドボルトでも鎌デッドボルトでも、戸は滑りません。',
          'With either the straight deadbolt or the hook bolt, the doors do not slide.'],
        compare: {
          explain: ['召合錠のボルトは戸が滑る向きと直角に交わる向きに出ているので、滑らせる力はボルトを抜く向きに働きません。',
            'The bolt of a meeting-stile lock is at right angles to the direction the doors slide, so a sliding force does not act in the direction that would pull the bolt out.']
        },
        // The same plan as cards 3 and 5: how to read it is said once, in
        // card 3 (the same long note three times was skipped).
        foot: ['図の見方は、' + UI.scene('hook-names-meeting', '3の最後の注') + 'を見てください。',
          'For how to read the drawing, see ' + UI.scene('hook-names-meeting', 'the note at the end of card 3') + '.']
      },
      apart: {
        title: ['召合錠の|2枚を|前後に|引き離す', 'Pull the two doors of a meeting-stile lock apart'],
        lead: ['まっすぐなデッドボルトでも戸は滑らないのに、召合錠の鎌は何を受け止めているのでしょうか。2枚の戸を前後に引き離す力をかけます。',
          'The doors do not slide even with a straight deadbolt, so what does the hook of a meeting-stile lock hold back? Apply a force that pulls the two doors apart, front and back.'],
        go: ['2枚の戸を前後に引き離す', 'Pull the two doors apart'],
        result: ['まっすぐなデッドボルトは受座から抜け、鎌デッドボルトは受座の裏に引っかかって抜けません。',
          'The straight deadbolt slides out of the strike, while the hook bolt catches behind the strike and stays in.'],
        compare: {
          explain: ['召合錠のボルトは前後の向きに出ているので、前後に引き離す力は、ボルトを受座から抜く向きに働きます。',
            'The bolt of a meeting-stile lock points front to back, so a force pulling the doors apart front and back acts in the direction that pulls the bolt out of the strike.'],
          pro: ['2枚の戸を前後に引き離す力がかかっても、離れにくくなります。', 'Even when a force pulls the two doors apart front and back, they are hard to separate.'],
          con: ['鎌や受座の金具が弱いと、引き離す力で壊されることがあります。', 'If the hook or the strike is weak, the pulling force can break it.']
        },
        foot: ['図の見方は、' + UI.scene('hook-names-meeting', '3の最後の注') + 'を見てください。',
          'For how to read the drawing, see ' + UI.scene('hook-names-meeting', 'the note at the end of card 3') + '.']
      },
      pry: {
        title: ['開き戸を|こじる', 'Pry a hinged door'],
        lead: ['扉をこじって（むりやり力をかけて）戸枠から引き離そうとすると、扉と戸枠の隙間が広がります。引き離す量を少しずつ増やすと、どちらのボルトが受座から抜けるでしょうか。',
          'Prying a door (forcing it) to pull it away from its frame widens the gap between the door and the frame. As you increase the pull little by little, which bolt will come out of its strike?'],
        slider: ['引き離す量', 'How far it is pried apart'],
        valuetext: ['引き離す量{k}。隙間はボルトの出ている長さ{W}', 'Pried apart: {k}. The gap is {W} how far the bolt sticks out'],
        // The value shown beside the name of the slider. Just before the
        // straight deadbolt comes out (the gap at NEAR of how far it sticks
        // out, or more), the two brackets look the same length: the words
        // say so (the bolt is still in; it comes out only once the gap is
        // wider).
        shown: ['{k}／6（隙間はボルトの出ている長さ{W}）', '{k} of 6 (the gap is {W} how far the bolt sticks out)'],
        narrow: ['より狭い', 'less than'],
        same: ['とほぼ同じ', 'about equal to'],
        wide: ['より広い', 'greater than'],
        results: {
          shut: ['扉は閉まっていて、2本とも受座に入っています。', 'The door is shut, and both bolts are in their strikes.'],
          // The hook column opens a little before it stops (one step of the
          // slider): the words say so, so that a hook is not taken to keep
          // the door from moving at all.
          holding: ['鎌は少し動いて受座の裏で止まり、まっすぐなデッドボルトもまだ受座に入っています。',
            'The hook moves a little and stops behind the strike, and the straight deadbolt is still in its strike too.'],
          out: ['隙間がボルトの出ている長さを超え、まっすぐなデッドボルトだけが受座から抜けました。',
            'The gap is now greater than how far the bolt sticks out, and only the straight deadbolt has left its strike.']
        },
        // The door and the frame meet flat in these drawings: the door stop
        // of a hinged door is left out, and the note says so.
        foot: [['開き戸の錠には、出たデッドボルトの中から鎌が起き上がる型もあります（図は形を簡単にしています）。',
          'Some locks of hinged doors have a hook that rises out of the thrown deadbolt (the drawing simplifies the shape).'],
        ['図は、開き戸の戸当たりを省いています（戸当たりは' + UI.lesson('15', '座学15') + 'で見ます）。',
          'The drawings leave out the door stop of the hinged door (' + UI.lesson('15', 'card 15 in the Learn tab') + ' shows the door stop).']],
        compare: {
          explain: ['まっすぐなデッドボルトは受座に差し込まれているだけなので、隙間が出ている長さを超えると抜けます。鎌デッドボルトは、引き離す力そのものを受け止めます。',
            'The straight deadbolt is only pushed into the strike, so it comes out once the gap is greater than how far it sticks out. The hook bolt holds against the pulling force itself.'],
          pro: ['こじられても、扉が戸枠から外れにくくなります。', 'Even when pried, the door is hard to pull away from its frame.'],
          con: ['受座や戸枠が弱いと、受座ごと壊されることがあります（対策は' + UI.lesson('17', '座学17') + '）。', 'If the strike or the frame is weak, the whole strike can be broken off (for countermeasures, see ' + UI.lesson('17', 'card 17 in the Learn tab') + ').']
        }
      }
    },
    folds: {
      table: {
        summary: ['3つの場面を比べる（表）', 'The three cases compared (table)'],
        head: [['場面', 'Case'], ['ボルトを|抜く向きに|かかる力', 'Force in the direction that pulls the bolt out'], ['まっすぐな|デッドボルト', 'Straight deadbolt'], ['鎌デッド|ボルト', 'Hook bolt']],
        rows: [
          [['1枚の|引き戸', 'Single sliding door'], ['戸を開ける、|ふだんの|動きそのもの', 'Opening the door: the everyday movement itself'], ['抜けて|施錠に|ならない', 'Slides out; the door is not locked'], ['止まる', 'Stops']],
          [['召合錠|（引違い戸）', 'Meeting-stile lock (bypass sliding doors)'], ['2枚の戸を|前後に|引き離す力|（左右に|滑らせる|力は|ボルトと|直角に交わる）', 'Pulling the two doors apart front and back (a sliding force is at right angles to the bolt)'], ['滑りは|止めるが、|引き離すと|抜ける', 'Stops the sliding, but slides out when the doors are pulled apart'], ['どちらも|止まる', 'Stops both']],
          [['開き戸', 'Hinged door'], ['こじって|引き離す力', 'Prying the door away from the frame'], ['隙間が|出ている|長さを|超えると|抜ける', 'Slides out once the gap is greater than how far it sticks out'], ['止まる', 'Stops']]
        ],
        line: ['扉や戸がボルトの軸の向きに離れようとすると、まっすぐな棒は抜け、鎌は受座の裏で止まります。',
          'When a door moves away along the axis of the bolt, a straight bar slides out, but a hook stops behind the strike.']
      },
      locks: {
        summary: ['引き戸の錠の名前', 'Names of the locks of sliding doors'],
        head: [['名前', 'Name'], ['付く所', 'Where it is'], ['鎌が|出る向き', 'Which way the hook comes out']],
        rows: [
          [['召合錠', 'Meeting-stile lock'], ['引違い戸の|召し合わせ', 'The meeting stiles of bypass sliding doors'], ['戸の面と|直角に|交わる向き', 'At right angles to the face of the door']],
          // 引手錠 and 戸先錠 are two names of one lock: the other name in
          // brackets after the name (not 「・」, which would read as two locks).
          // It may break between とも and 呼ぶ, so that the closing bracket
          // never takes a line alone in the narrow first column.
          [['引手錠|（戸先錠|とも|呼ぶ）', 'Edge lock near the pull'], ['戸の端の|引手の近く', 'The end of a door, near the pull'], ['戸が|滑る向き|（戸枠の|受座へ）', 'The direction the door slides (into the strike in the frame)']],
          // The reading is wider than the first column on a phone: it breaks
          // between がっしょう and じょう where that fits, rather than anywhere
          // (う） alone on a line).
          [['合掌錠|（がっしょう|じょう）', 'Center lock for four-panel doors'], ['2枚の戸が|中央で|合わさる所|（4枚の|引き戸の|中央の2枚など）', 'Where two doors meet edge to edge in the middle (such as the middle two of four sliding doors)'], ['戸が|滑る向き', 'The direction the doors slide']]
        ],
        // Under the table: the lock goes with the kind of sliding door. A
        // single sliding door has the same edge lock (not another lock).
        line: ['玄関の引き戸に付く錠は、戸の形で変わります。引違い戸には召合錠や引手錠が、召し合わせのない1枚の引き戸には引手錠が付きます。',
          'Which lock a sliding front door has depends on the kind of door. Bypass sliding doors take a meeting-stile lock or edge locks near the pulls; a single sliding door, which has no meeting stiles, takes an edge lock near the pull.']
      },
      legend: [
        { swatch: 'wood', text: ['細い平行線：戸・扉', 'Fine parallel lines: door'] },
        { swatch: 'hatch', text: ['斜線：戸枠', 'Hatching: door frame'] },
        { swatch: 'case', text: ['破線の四角：錠箱', 'Dashed box: lock case'] },
        { swatch: 'plate', text: ['厚い濃い線：フロント・受座', 'Thick dark line: faceplate and strike'] },
        { swatch: 'box', text: ['実線の箱：箱受', 'Solid box: strike box'] },
        { swatch: 'deadbolt', text: ['濃い灰色の塗り：デッドボルト・鎌', 'Dark gray fill: deadbolt and hook'] },
        { swatch: 'faded', text: ['薄い塗り：3の図で、選んでいない錠', 'Pale fill: in card 3, the lock not chosen'] },
        { swatch: 'hinge', text: ['黒い丸：支点', 'Black dot: pivot'] },
        { swatch: 'before', text: ['細かい点線：動く前の位置', 'Fine dots: where a part was before it moved'] },
        { swatch: 'arc', text: ['点線の弧：鎌が回る向き', 'Dotted arc: the way the hook turns'] },
        { swatch: 'stop', text: ['丸と「ここで止まる」：鎌が止まった所', 'Circle and “Stops here”: where the hook stopped'] },
        // Card 4: the bolt does not move; it stays in the strike and keeps
        // the doors from sliding (the words of 「デッドボルト」 card 4).
        { swatch: 'stop', text: ['丸と「ここで止まったまま」：受座に入ったまま戸を止め続けているボルト', 'Circle and “Still held here”: the bolt that stays in the strike and keeps holding the doors'] },
        { swatch: 'force', text: ['太い黒の矢印：力の向き', 'Thick black arrow: the direction of the force'] }
      ],
      simplified: [
        ['鎌の形・支点の位置・鎌が回る面は、製品によって違う', 'The shape of the hook, the place of its pivot and the plane it turns in differ between products'],
        ['3〜5の上から見た図では、本当は見えない鎌の曲がりを、横に倒して描いた', 'In the drawings from above (cards 3 to 5), the curl of the hook, which cannot really be seen from above, is drawn laid on its side'],
        ['6の開き戸の図では、戸当たりを省いた', 'In card 6, the drawings of the hinged door leave out the door stop'],
        ['寸法は教材のために決めた値', 'Sizes are values chosen for teaching']
      ]
    },
    // Words drawn in the figures.
    fig: {
      door: { sliding: ['戸', 'Door'], swing: ['扉', 'Door'] },
      frame: ['戸枠', 'Frame'],
      lockCase: ['錠箱', 'Lock case'],
      faceplate: ['フロント', 'Faceplate'],
      strike: ['受座', 'Strike'],
      box: ['箱受', 'Strike box'],
      deadbolt: ['デッドボルト', 'Deadbolt'],
      hook: ['鎌', 'Hook'],
      pivot: ['支点', 'Pivot'],
      stop: ['ここで止まる', 'Stops here'],
      // A bolt that has not moved and keeps holding the doors (card 4), in
      // the words of the deadbolt of 「デッドボルト」 card 4 (| : where that
      // figure breaks them; here the row has room for one line).
      held: ['ここで|止まったまま', 'Still held here'],
      out: ['抜けた', 'Out'],
      // The words of the text (how far the bolt sticks out), short enough
      // to fit beside the words of the force.
      reach: ['出ている長さ', 'Sticks out'],
      gap: ['隙間', 'Gap'],
      force: { sliding: ['戸を開ける向きに引く', 'Pull to open'], swing: ['こじって引き離す', 'Pry apart'] },
      // Where F2 is seen from, in two lines (| splits them), on a card of
      // its own so that it does not read as the name of a part.
      view: ['室内側から|見た図', 'From the|room side'],
      outside: ['室外', 'Outside'],
      room: ['室内', 'Room'],
      outer: ['室外側の戸', 'Outer door'],
      inner: ['室内側の戸', 'Inner door'],
      meeting: ['召し合わせ', 'Meeting stiles'],
      meetingLock: ['召合錠', 'Meeting-stile lock'],
      edgeLock: ['引手錠', 'Edge lock'],
      slide: ['左右に滑らせる', 'Slide sideways'],
      apart: ['前後に引き離す', 'Pull apart'],
      // The two small frames under the note of card 3 (drawTurned).
      turned: {
        real: ['本当の向き', 'As it really is'],
        drawn: ['この図の向き', 'As drawn here'],
        side: ['横から見た図', 'Seen from the side'],
        above: ['上から見た図', 'Seen from above'],
        // Over and under the frame from the side: which way is up there.
        up: ['上', 'Up'],
        down: ['下', 'Down']
      }
    },
    // Names and descriptions of the figures, read aloud.
    aria: {
      side: ['{T}（{D}と戸枠の境界を室内側から見た断面）', '{T} (the boundary of the door and the frame, cut and seen from the room side)'],
      sideDesc: {
        straight: {
          in: ['デッドボルトは錠箱の中に引っ込んでいます。', 'The deadbolt is back in the lock case.'],
          moving: ['デッドボルトが出ていくところです。', 'The deadbolt is moving out.'],
          // On the way back (the thumbturn turned back, card 1).
          back: ['デッドボルトが錠箱の中に戻っていくところです。', 'The deadbolt is moving back into the lock case.'],
          set: ['デッドボルトは受座の穴に入っています。', 'The deadbolt is in the strike opening.'],
          pulled: ['{D}が引き離されても、デッドボルトはまだ受座の穴に入っています。', 'The door is pulled away, but the deadbolt is still in the strike opening.'],
          out: ['{D}が引き離され、デッドボルトは受座から抜けています。', 'The door is pulled away, and the deadbolt has come out of the strike.']
        },
        hook: {
          in: ['鎌は錠箱の中に引っ込んでいます。', 'The hook is back in the lock case.'],
          moving: ['鎌が支点を軸に回っているところです。', 'The hook is turning on its pivot.'],
          back: ['鎌が支点を軸に逆に回り、錠箱の中に戻っていくところです。', 'The hook is turning back on its pivot, into the lock case.'],
          set: ['鎌は支点を軸に回って、受座の裏に回り込んでいます。', 'The hook has turned on its pivot and reached round behind the strike.'],
          // The door moves a little (the play) before the hook meets the
          // back of the strike: it does not stand still.
          stopped: ['{D}は少し動いたところで、鎌が受座の裏に引っかかって止まっています。', 'The door has moved a little and stopped, with the hook caught behind the strike.']
        }
      },
      whole: ['引違い戸を上から見た図', 'Bypass sliding doors seen from above'],
      wholeDesc: {
        none: ['室外が上、室内が下です。室内側の戸と室外側の戸が中央で重なり、召し合わせに召合錠、両端に引手錠があります。',
          'The outside is up and the room is down. The door on the room side and the door on the outside overlap in the middle; the meeting-stile lock is on the meeting stiles, and an edge lock is at each end.'],
        meeting: ['召合錠を示しています。鎌は室内側の戸から上に出て、室外側の戸の受座に掛かっています。',
          'The meeting-stile lock is marked. Its hook comes up out of the door on the room side and catches on the strike of the door on the outside.'],
        edge: ['両端の引手錠を示しています。鎌は戸が滑る向きに出て、戸枠の受座に掛かっています。',
          'The edge locks at both ends are marked. Their hooks come out in the direction the doors slide and catch on the strikes in the frame.']
      },
      meeting: ['{T}（召し合わせのまわりを上から見た図）', '{T} (the meeting stiles seen from above)'],
      meetingDesc: {
        set: ['ボルトは室内側の戸から出て、室外側の戸の受座に入っています。', 'The bolt comes out of the door on the room side into the strike of the door on the outside.'],
        slide: ['戸を左右に滑らせる力がかかっていますが、ボルトが受座の穴の縁に当たって、戸は滑りません。', 'A sideways force is on the doors, but the bolt meets the edge of the strike opening, and the doors do not slide.'],
        pulled: ['2枚の戸が前後に引き離されても、ボルトはまだ受座に入っています。', 'The two doors are pulled apart, but the bolt is still in the strike.'],
        out: ['2枚の戸が前後に引き離され、ボルトは受座から抜けています。', 'The two doors are pulled apart, and the bolt has come out of the strike.'],
        stopped: ['2枚の戸が前後に引き離されても、鎌は受座の裏に引っかかって止まっています。', 'The two doors are pulled apart, but the hook has caught behind the strike and stopped.']
      },
      turned: ['鎌の曲がりの、本当の向きとこの図の向き', 'The curl of the hook: as it really is, and as drawn here'],
      turnedDesc: ['左は横から見た図で、左が室外、右が室内、上が上です。この例では、鎌の曲がりが下を向いています。右は上の図と同じく上から見た図で、上からは見えない曲がりを、横に倒して描いています。',
        'On the left, seen from the side, the outside is on the left, the room on the right and up is up; in this example the curl of the hook points down. On the right, seen from above like the drawing of the doors, the curl, which cannot be seen from above, is drawn laid on its side.']
    }
  };

  // ---- Small geometry. ----

  const RAD = Math.PI / 180;
  function turnPoint(p, degrees) {
    const a = degrees * RAD, c = Math.cos(a), s = Math.sin(a);
    return [p[0] * c - p[1] * s, p[0] * s + p[1] * c];
  }
  // Points on an arc (the first point left out), angles in degrees as SVG
  // draws them (0 = right, 90 = down).
  function arcPts(cx, cy, r, a0, a1, step) {
    const out = [], count = Math.max(2, Math.ceil(Math.abs(a1 - a0) / step));
    for (let i = 1; i <= count; i += 1) {
      const a = (a0 + (a1 - a0) * i / count) * RAD;
      out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
    return out;
  }
  function quadPts(p0, c, p1, count) {
    const out = [];
    for (let i = 1; i <= count; i += 1) {
      const t = i / count, u = 1 - t;
      out.push([u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1]]);
    }
    return out;
  }
  // More points along each edge of a closed outline (for the sweeps below).
  function densify(pts, step) {
    const out = [];
    pts.forEach(function (p, i) {
      const q = pts[(i + 1) % pts.length], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / step));
      for (let k = 0; k < n; k += 1) out.push([p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]);
    });
    return out;
  }
  function outline(pts, dx, dy) {
    return 'M ' + pts.map(function (p) { return D.n(p[0] + (dx || 0)) + ' ' + D.n(p[1] + (dy || 0)); }).join(' L ') + ' Z';
  }
  // Points of a local frame (a along the bolt, b across it) placed in a
  // figure: the origin, the direction of a and the direction of b.
  function place(pts, origin, fa, fb) {
    return pts.map(function (p) { return [origin[0] + p[0] * fa[0] + p[1] * fb[0], origin[1] + p[0] * fa[1] + p[1] * fb[1]]; });
  }
  function show(node, on) {
    if (!node) return;
    if (on) node.removeAttribute('display'); else node.setAttribute('display', 'none');
  }
  // Lay names along a row: each wants its left edge at want; they keep gap
  // between them and stay within min..max.
  function row(items, min, max, gap) {
    const list = items.slice().sort(function (a, b) { return a.want - b.want; });
    let right = min - gap;
    list.forEach(function (it) { it.x = Math.max(it.want, right + gap); right = it.x + it.w; });
    let left = max + gap;
    for (let i = list.length - 1; i >= 0; i -= 1) { list[i].x = Math.min(list[i].x, left - gap - list[i].w); left = list[i].x; }
    return list;
  }
  function word(lang, pair) { return UI.plain(UI.tr({ lang: lang }, pair)); }
  function caption(o, fallback) { return o.title ? UI.plain(UI.tr({ lang: o.lang }, o.title)) : word(o.lang, fallback); }

  // The curled end of a hook (the blade of a sickle) in a local frame: a
  // runs along the bolt, b across it toward the side the end curls to. The
  // edges of the arm are b = t (the far edge) and b = u (the near edge);
  // the outer edge leaves the arm at a = ao and the inner edge at a = ai,
  // and both arcs end at the tip (ta, tb), which points back along -a.
  function curl(t, u, ao, ai, ta, tb, step) {
    const Ro = ((ta - ao) * (ta - ao) + (tb - t) * (tb - t)) / (2 * (tb - t));
    const Ri = ((ta - ai) * (ta - ai) + (tb - u) * (tb - u)) / (2 * (tb - u));
    return {
      outer: [[ao, t]].concat(arcPts(ao, t + Ro, Ro, -90, Math.atan2(tb - t - Ro, ta - ao) / RAD, step)),
      inner: [[ai, u]].concat(arcPts(ai, u + Ri, Ri, -90, Math.atan2(tb - u - Ri, ta - ai) / RAD, step)),
      Ro: Ro, Ri: Ri
    };
  }
  // A hook with a straight stem of width w from its tail (a = 0) and the
  // tip at (ta, tb); the curl starts level with the tip.
  function stemHook(w, ta, tb) {
    const k = curl(-w / 2, w / 2, ta, ta, ta, tb, 15);
    return [[0, -w / 2]].concat(k.outer, k.inner.slice().reverse().slice(1), [[0, w / 2]]);
  }
  // Where a part of a drawing that sits between two straight jaws (a plate
  // with a slot) needs room: the range of y of the points between x0 and x1.
  function spanIn(points, x0, x1) {
    let lo = Infinity, hi = -Infinity;
    points.forEach(function (q) { if (q[0] >= x0 && q[0] <= x1) { lo = Math.min(lo, q[1]); hi = Math.max(hi, q[1]); } });
    return [lo, hi];
  }

  // ---- F2: the boundary of the door and the frame, cut and seen from the
  // room side (a drawing to explain the idea). The door (戸 or 扉) is on the
  // left and the frame (戸枠) on the right, as in the 3D view seen from the
  // room side. The hook is one kind: it turns in a plane parallel to the
  // face of the door. One column per SVG.

  // Teaching values in the units of the figure. unit: one C.HOOK unit (P =
  // 1, how far a bolt reaches into the strike). clear: a hairline left
  // between parts that meet, so that two dark fills never touch.
  // The figure keeps its shape (about 2.4:1), so that two columns and the
  // result still fit on a 320 x 568 screen in both languages.
  // Seen from the room side, a bolt shows its height. The hook is a band
  // of steel (hook.band wide where it crosses the faceplate and the strike)
  // bent round its pivot and curled at its end, so that it takes 50 to 60
  // units up and down there; the straight deadbolt (bolt.height) is drawn
  // about as tall as that band looks, and its slots fit it (2 units of
  // room above and below). The two differ in the shape of the end.
  const SIDE = C.deepFreeze({
    w: 450, h: 190, size: 22, yc: 88,
    edge: 206, face: 8, gap: 6, plate: 8, unit: 50, clear: 1.5,
    bolt: { height: 36, length: 80, room: 2 },
    lockCase: { depth: 84, up: 40, down: 62 },
    plates: { up: 46, down: 64 },
    pivot: { inset: 18, drop: 46, boss: 11 },
    hook: { band: 22, ao: 56, ai: 50, tipDrop: 28 },
    box: { depth: 64 },
    rows: { top: 30, bottom: 181 },
    // The narrowest gap that gets its bracket (two steps of the pull and up).
    minGap: 30
  });
  const sideGeos = {};
  // The play of the hook behind the strike: c for the sliding doors, one
  // step of the slider for the hinged door of card 6 (LatchCore.hookBolt).
  function sidePlay(door) { return door === 'swing' ? C.HOOK.pryPlay : C.HOOK.c; }
  // The outline of the hook, thrown (pointing at the frame), around its
  // pivot; the slots in the faceplate and the strike, and the strike box,
  // that its turn from -90 degrees (in the case) to 0 needs. door: 'swing'
  // gives the hook of the hinged door (card 6), whose arm is longer by its
  // larger play (the curl keeps its shape). Card 6 draws it thrown only,
  // with the slots and the strike box of the other hook: the two columns
  // keep the same strike, and the thrown hook fits them (a hook that long
  // would need taller slots to turn, which card 6 never shows).
  function sideGeometry(door) {
    const key = door === 'swing' ? 'swing' : 'sliding';
    if (sideGeos[key]) return sideGeos[key];
    const S = SIDE, H = S.hook, b = S.pivot.boss, play = sidePlay(key);
    const longer = (play - C.HOOK.c) * S.unit;
    const pivot = [S.edge - S.face - S.pivot.inset, S.yc + S.pivot.drop];
    const strikeX = S.edge + S.gap, strikeBack = strikeX + S.plate;
    const t = -S.pivot.drop - H.band / 2, u = t + H.band;
    // The tip waits the play behind the strike (and a hairline more).
    const tip = [strikeBack - pivot[0] + play * S.unit + S.clear, u + H.tipDrop];
    const k = curl(t, u, H.ao + longer, H.ai + longer, tip[0], tip[1], 10);
    const pts = [[-b, 0]]
      .concat(quadPts([-b, 0], [-b, t], [14, t], 6))
      .concat(k.outer, k.inner.slice().reverse().slice(1), [[24, u]])
      .concat(quadPts([24, u], [b, u], [b, 0], 5))
      .concat(arcPts(0, 0, b, 0, 180, 30));
    let room = null;
    if (key === 'sliding') {
      const swept = [];
      densify(pts, 1.5).forEach(function (p) { for (let a = -90; a <= 0; a += 2) swept.push(turnPoint(p, a)); });
      const span = function (x0, x1) { const r = spanIn(swept, x0 - pivot[0], x1 - pivot[0]); return [pivot[1] + r[0] - 2, pivot[1] + r[1] + 2]; };
      const box = span(strikeBack, strikeBack + S.box.depth);
      room = { faceSlot: span(S.edge - S.face, S.edge), strikeSlot: span(strikeX, strikeBack), box: [box[0] - 3, box[1] + 3] };
    } else {
      const G0 = sideGeometry('sliding');
      room = { faceSlot: G0.faceSlot, strikeSlot: G0.strikeSlot, box: G0.box };
    }
    sideGeos[key] = Object.freeze({
      pivot: pivot, strikeX: strikeX, strikeBack: strikeBack, pts: pts, tip: tip, top: t, bottom: u, ao: H.ao + longer, Ro: k.Ro, play: play,
      faceSlot: room.faceSlot,
      strikeSlot: room.strikeSlot,
      box: room.box
    });
    return sideGeos[key];
  }
  function sideOptions(opts) {
    const o = Object.assign({ lang: 'ja', bolt: 'hook', door: 'sliding', thrown: 1, gap: 0, names: 'all', turn: false, brackets: false, marks: true }, opts || {});
    o.thrown = D.clamp(Number(o.thrown) || 0, 0, 1);
    o.gap = Math.max(0, Number(o.gap) || 0);
    if (o.force === undefined) o.force = o.gap > 0;
    return o;
  }
  // How far the door moves, and whether the hook stopped or the straight
  // bolt came out (LatchCore.hookBolt; both cases pull along the bolt).
  function sideState(o) {
    if (o.thrown < 1) return { move: 0, out: false, stopped: false };
    const r = C.hookBolt(o.bolt, o.door === 'swing' ? 'swingPry' : 'sliding', o.gap);
    return { move: r.move, out: r.out, stopped: r.stopped && o.gap > 0 };
  }
  function sideAngle(thrown) { return -90 * (1 - thrown); }
  // A plate (faceplate or strike) with a slot: thick and dark.
  function slotted(parent, x, w, y0, y1, slot, part) {
    const group = D.g(parent, { 'data-part': part });
    const M = D.MATERIALS.plate;
    if (slot[0] > y0) D.rect(group, x, y0, w, slot[0] - y0, { fill: M.fill, stroke: M.edge, 'stroke-width': 1.2 });
    if (y1 > slot[1]) D.rect(group, x, slot[1], w, y1 - slot[1], { fill: M.fill, stroke: M.edge, 'stroke-width': 1.2 });
    return group;
  }
  function sideDesc(o, st) {
    const A = TEXT.aria.sideDesc[o.bolt];
    let pair;
    if (o.thrown <= 0) pair = A.in;
    else if (o.thrown < 1) pair = o.turn === 'back' ? A.back : A.moving;
    else if (o.bolt === 'straight') pair = st.out ? A.out : st.move > 0 ? A.pulled : A.set;
    else pair = st.stopped ? A.stopped : A.set;
    return UI.fill(word(o.lang, pair), { D: word(o.lang, TEXT.fig.door[o.door]) });
  }
  // A point on the hook for its name, wherever it has turned to.
  function hookTarget(thrown, G) {
    const p = turnPoint([G.ao + G.Ro - 4, G.top + G.Ro], sideAngle(thrown));
    return [G.pivot[0] + p[0], G.pivot[1] + p[1]];
  }
  function stopPoint(G) { return [G.strikeBack + SIDE.clear / 2, G.pivot[1] + G.tip[1] - 3]; }
  // The circle where the hook stops (F2), and the point of a circle that
  // faces a name: its leader ends there.
  const STOP_R = 15;
  function onRing(center, r, toward) {
    const dx = toward[0] - center[0], dy = toward[1] - center[1], len = Math.hypot(dx, dy) || 1;
    return [center[0] + r * dx / len, center[1] + r * dy / len];
  }

  // F2. opts (the contract): lang, bolt ('straight'|'hook'), door ('sliding':
  // the names 戸/戸枠, 'swing': 扉/戸枠), thrown (0..1: 0 = in the lock case,
  // 1 = in the strike), gap (the pull on the door in C.HOOK units; give both
  // columns the same value: a straight bolt goes with it, a hook stops at
  // its play: C.HOOK.c, or C.HOOK.pryPlay for the hinged door), title (the
  // title of the column: read aloud, not drawn, as the heading above the
  // figure says it), desc.
  // Added for this tab, all optional: names ('all' | 'few': the door, the
  // frame and the strike | 'none'), force (the arrow; by default when gap >
  // 0), turn (where the hook started and the way it turned: true out of the
  // lock case, 'back' into it, card 1), brackets (出ている長さ and 隙間, for
  // the straight column), marks (ここで止まる / 抜けた when they apply; true
  // by default).
  function drawSide(svg, opts) {
    const o = sideOptions(opts), st = sideState(o), S = SIDE, G = sideGeometry(o.door);
    const w = function (pair) { return word(o.lang, pair); };
    const F = TEXT.fig, size = S.size, title = caption(o, TEXT.bolts[o.bolt]);
    D.reset(svg, {
      w: S.w, h: S.h,
      title: UI.fill(w(TEXT.aria.side), { T: title, D: w(F.door[o.door]) }),
      desc: o.desc ? UI.plain(UI.tr({ lang: o.lang }, o.desc)) : sideDesc(o, st)
    });
    svg.setAttribute('data-bolt', o.bolt);
    svg.setAttribute('data-door', o.door);
    svg.setAttribute('data-stopped', String(Boolean(o.bolt === 'hook' && o.marks && st.stopped)));
    const wood = D.pattern(svg, 'wood'), hatch = D.pattern(svg, 'hatch');
    const yc = S.yc, hook = o.bolt === 'hook', shift = -st.move * S.unit;
    const half = S.bolt.height / 2;
    const boltSlot = [yc - half - S.bolt.room, yc + half + S.bolt.room];
    const faceSlot = hook ? G.faceSlot : boltSlot, strikeSlot = hook ? G.strikeSlot : boltSlot;

    // The frame, with the strike box in it and the strike on its face.
    D.rect(svg, G.strikeX, -2, S.w - G.strikeX + 4, S.h + 4, { fill: hatch, stroke: 'none', 'data-part': 'frame' });
    D.line(svg, G.strikeX, 0, G.strikeX, S.h, { 'stroke-width': D.LINE.edge });
    D.rect(svg, G.strikeBack, G.box[0], S.box.depth, G.box[1] - G.box[0], { fill: D.PAPER, 'data-part': 'strike-box' });
    slotted(svg, G.strikeX, S.plate, yc - S.plates.up, yc + S.plates.down, strikeSlot, 'strike');

    // The door: everything in it moves with the pull.
    const door = D.g(svg, { 'data-pose': 'door', transform: 'translate(' + D.n(shift) + ' 0)' });
    D.rect(door, -S.w, -2, S.w + S.edge, S.h + 4, { fill: wood, stroke: 'none', 'data-part': 'door' });
    D.line(door, S.edge, 0, S.edge, S.h, { 'stroke-width': D.LINE.edge });
    const caseX = S.edge - S.face - S.lockCase.depth;
    D.rect(door, caseX, yc - S.lockCase.up, S.lockCase.depth, S.lockCase.up + S.lockCase.down,
      { fill: D.PAPER, stroke: D.INK, 'stroke-width': D.LINE.case.width, 'stroke-dasharray': D.LINE.case.dash, 'data-part': 'lock-case' });
    slotted(door, S.edge - S.face, S.face, yc - S.plates.up, yc + S.plates.down, faceSlot, 'faceplate');
    const M = D.MATERIALS.deadbolt;
    if (hook) {
      if (o.turn) {
        // Where the hook was before it turned, and the way it turned (the
        // path of its tip): out of the lock case, or, turned back, from the
        // strike into the case along the same arc the other way.
        const back = o.turn === 'back';
        D.path(door, outline(G.pts.map(function (p) { return turnPoint(p, back ? 0 : -90); }), G.pivot[0], G.pivot[1]),
          { fill: 'none', stroke: D.INK, 'stroke-width': D.LINE.before.width, 'stroke-dasharray': D.LINE.before.dash, 'data-part': 'hook-before', 'data-turn': back ? 'back' : 'out' });
        D.arcArrow(door, G.pivot[0], G.pivot[1], 92, back ? -45 : -110, back ? -110 : -45, { dotted: true, part: 'hook-turn' });
      }
      const turning = D.g(door, { 'data-pose': 'bolt', transform: 'rotate(' + D.n(sideAngle(o.thrown)) + ' ' + G.pivot[0] + ' ' + G.pivot[1] + ')' });
      D.path(turning, outline(G.pts, G.pivot[0], G.pivot[1]), { fill: M.fill, stroke: M.edge, 'stroke-width': 1.4, 'data-part': 'hook' });
      D.circle(door, G.pivot[0], G.pivot[1], 4.2, { fill: D.INK, stroke: D.PAPER, 'stroke-width': 1.2, 'data-part': 'pivot' });
    } else {
      const sliding = D.g(door, { 'data-pose': 'bolt', transform: 'translate(' + D.n(o.thrown * (S.gap + S.unit)) + ' 0)' });
      D.rect(sliding, S.edge - S.bolt.length, yc - half, S.bolt.length, S.bolt.height,
        { fill: M.fill, stroke: M.edge, 'stroke-width': 1.4, 'data-part': 'deadbolt' });
    }

    // The force on the door: a thick arrow and words only.
    const force = D.g(svg, { 'data-pose': 'force', 'data-part': 'force' });
    const fy = S.rows.bottom - size * 0.35;
    D.arrow(force, 98, fy, 14, fy, { part: 'force-arrow' });
    D.haloText(force, 108, S.rows.bottom, w(F.force[o.door]), { 'font-size': size, 'data-part': 'force-label' });
    backing(force, size);
    show(force, o.force);
    const forceRight = o.force ? 108 + D.measure(w(F.force[o.door]), size) : 0;

    // The names along the top row (parts that stay, and the marks) and the
    // bottom row (parts in the door, drawn in the door so that they move
    // with it). Each name has a leader to its part.
    const top = [], bottom = [];
    const item = function (part, pair, to, want, layer) {
      const text = w(pair);
      return { part: part, text: text, w: D.measure(text, size), to: to, want: want, layer: layer || svg };
    };
    if (o.names !== 'none') {
      backing(D.label(svg, { x: 14, y: yc + 8, text: w(F.door[o.door]), size: size, to: [56, yc + 30], from: [24, yc + 13], part: 'door' }), size);
      top.push(item('strike', F.strike, [G.strikeX + S.plate / 2, yc - S.plates.up + 6], G.strikeX - 8));
      top.push(item('frame', F.frame, [S.w - 18, G.box[0] + 4], S.w - 60));
      if (o.names === 'all') {
        // The strike box is named in the top row too (its leader comes down
        // to its top edge), so that its right side stays free.
        top.push(item('strike-box', F.box, [G.strikeBack + S.box.depth - 8, G.box[0] + 1], G.strikeBack + S.box.depth - 30));
        bottom.push(item('lock-case', F.lockCase, [caseX, yc + S.lockCase.down - 14], 40, door));
        bottom.push(item('faceplate', F.faceplate, [S.edge - S.face / 2, yc + S.plates.down - 6], 120, door));
        if (hook) {
          bottom.push(item('pivot', F.pivot, [G.pivot[0], G.pivot[1]], 200, door));
          bottom.push(item('hook', F.hook, hookTarget(o.thrown, G), 290, door));
        } else bottom.push(item('deadbolt', F.deadbolt, [S.edge - 22, yc + half], 220, door));
      }
    }

    // Brackets: how far the straight bolt sticks out, and the gap. While
    // the gap is narrow (a pull of one step or none) its bracket would be a
    // short mark next to the other one: it is left out until it reads.
    if (o.brackets && !hook && o.thrown >= 1) {
      const face = S.edge + shift, tipX = face + S.gap + S.unit;
      const wide = G.strikeX - face >= S.minGap;
      // A bracket with white edging, so that it reads over the dark plates.
      const bracket = function (x0, x1, y, part) {
        const d = 'M ' + D.n(x0) + ' ' + (y - 7) + ' V ' + (y + 7) + ' M ' + D.n(x0) + ' ' + y + ' H ' + D.n(x1) + ' M ' + D.n(x1) + ' ' + (y - 7) + ' V ' + (y + 7);
        const group = D.g(svg, { 'data-part': part });
        D.path(group, d, { stroke: D.PAPER, 'stroke-width': 5.5, 'stroke-linecap': 'round' });
        D.path(group, d, { 'stroke-width': 2.2 });
        return group;
      };
      const above = yc - half - 12, below = yc + half + 12;
      if (wide) bracket(face, G.strikeX, above, 'gap-bracket');
      bracket(face, tipX, below, 'reach-bracket');
      if (wide) top.push(item('gap', F.gap, [(face + G.strikeX) / 2, above], G.strikeX + 30));
      bottom.push(item('reach', F.reach, [(face + tipX) / 2, below], forceRight + 14));
    }

    // Marks: where the hook stopped, and the straight bolt that came out.
    // The name of the stop is put in below, once the card of the view has
    // its place.
    let stop = null;
    const at = hook ? stopPoint(G) : null;
    if (hook) {
      stop = D.g(svg, { 'data-pose': 'stop', 'data-part': 'stop-mark' });
      D.stopMark(stop, at[0], at[1], STOP_R);
      show(stop, o.marks && st.stopped);
    } else {
      // Beside the strike, clear of the plates and of the bolt that left it.
      const out = D.g(svg, { 'data-pose': 'out', 'data-part': 'out-mark' });
      D.tag(out, G.strikeBack + 6, yc + 30, w(F.out), { size: size, part: 'out-tag', anchor: 'start' });
      show(out, o.marks && st.out);
    }

    // Where the figure is seen from: a note on a white card in the lower
    // corner of the frame (not the name of a part, so it has no leader),
    // away from the strike, the strike box and their names.
    const view = D.g(svg, { 'data-part': 'view-label', 'data-side': 'room' });
    const viewLines = UI.tr({ lang: o.lang }, F.view).split('|');
    const viewW = Math.max.apply(null, viewLines.map(function (line) { return D.measure(line, size); })) + 12;
    const viewH = viewLines.length * (size + 3) + 5;
    const viewX = S.w - 8 - viewW;
    const viewTop = S.rows.bottom - size - 12 - viewH;
    D.rect(view, viewX, viewTop, viewW, viewH, { rx: 4, fill: D.PAPER, stroke: D.INK, 'stroke-width': 1 });
    viewLines.forEach(function (line, i) {
      D.text(view, viewX + 6, viewTop + size * 0.86 + 4 + i * (size + 3), line, { 'font-size': size });
    });
    // ここで止まる stands in the free hatching right of the strike box, just
    // above the card of the view, away from 受座 (in the top row the two
    // names ran on as one), and its leader ends on the circle without a dot
    // of its own (the circle stays the one mark where the hook stopped).
    if (stop) {
      const text = w(F.stop), tw = D.measure(text, size), sx = S.w - 10 - tw, sy = viewTop - 14;
      const from = [sx - 3, sy - size * 0.35];
      backing(D.label(stop, { x: sx, y: sy, text: text, size: size, from: from, to: onRing(at, STOP_R, from), part: 'stop', dot: false }), size);
    }
    row(top, 10, S.w - 8, 12).forEach(function (it) {
      backing(D.label(it.layer, { x: it.x, y: S.rows.top, text: it.text, size: size, to: it.to, from: [D.clamp(it.to[0], it.x + 4, it.x + it.w - 4), S.rows.top + 5], part: it.part }), size);
    });
    row(bottom, o.force ? forceRight + 24 : 10, S.w - 8, 12).forEach(function (it) {
      // A name drawn in the door moves with it: its place counts from the door.
      const dx = it.layer === door ? shift : 0;
      backing(D.label(it.layer, { x: it.x - dx, y: S.rows.bottom, text: it.text, size: size, to: it.to, from: [D.clamp(it.to[0] + dx, it.x + 4, it.x + it.w - 4) - dx, S.rows.bottom - size * 0.82], part: it.part }), size);
    });
    return svg;
  }
  // A white card behind the words of a name, so that
  // the hatching of the frame and the grain of the door stay clear of the
  // letters.
  function backing(group, size) {
    const t = group.querySelector('text');
    if (!t) return group;
    const x = Number(t.getAttribute('x')), y = Number(t.getAttribute('y')), anchor = t.getAttribute('text-anchor') || 'start';
    // Latin letters are narrower than D.measure allows for (it keeps room
    // for the widest); the card only has to cover the letters.
    let w = 0;
    for (const ch of String(t.textContent)) w += /[\u3000-\u9fff\uff00-\uffef]/.test(ch) ? 1 : 0.5;
    w *= size;
    const left = anchor === 'end' ? x - w : anchor === 'middle' ? x - w / 2 : x;
    group.insertBefore(D.rect(null, left - 3, y - size * 0.9, w + 6, size * 1.16, { rx: 3, fill: D.PAPER, stroke: 'none', 'data-part': 'name-card' }), t);
    return group;
  }

  // Move what moves in a drawn F2 (for the frames of a movement); draws it
  // anew when the figure is not an F2 of this kind yet.
  function poseSide(svg, opts) {
    const o = sideOptions(opts), st = sideState(o), S = SIDE, G = sideGeometry(o.door);
    const door = svg.querySelector('[data-pose="door"]');
    // A figure whose stop mark comes or goes is drawn anew, and so is a
    // hook whose marks of the turn are missing or show the other way.
    const stopped = String(Boolean(o.bolt === 'hook' && o.marks && st.stopped));
    const before = svg.querySelector('[data-part="hook-before"]'), turn = o.turn === 'back' ? 'back' : 'out';
    if (!door || svg.getAttribute('data-bolt') !== o.bolt || svg.getAttribute('data-door') !== o.door || svg.getAttribute('data-stopped') !== stopped ||
      (o.turn && o.bolt === 'hook' && (!before || before.getAttribute('data-turn') !== turn))) {
      drawSide(svg, opts);
      return;
    }
    door.setAttribute('transform', 'translate(' + D.n(-st.move * S.unit) + ' 0)');
    const moving = svg.querySelector('[data-pose="bolt"]');
    if (o.bolt === 'hook') {
      moving.setAttribute('transform', 'rotate(' + D.n(sideAngle(o.thrown)) + ' ' + G.pivot[0] + ' ' + G.pivot[1] + ')');
      const name = svg.querySelector('[data-part="hook-label"]');
      if (name) {
        const to = hookTarget(o.thrown, G), dot = name.querySelector('circle');
        name.querySelectorAll('line').forEach(function (l) { l.setAttribute('x2', D.n(to[0])); l.setAttribute('y2', D.n(to[1])); });
        if (dot) { dot.setAttribute('cx', D.n(to[0])); dot.setAttribute('cy', D.n(to[1])); }
      }
    } else moving.setAttribute('transform', 'translate(' + D.n(o.thrown * (S.gap + S.unit)) + ' 0)');
    show(svg.querySelector('[data-pose="force"]'), o.force);
    show(svg.querySelector('[data-pose="stop"]'), o.marks && st.stopped);
    show(svg.querySelector('[data-pose="out"]'), o.marks && st.out);
  }

  // ---- F3: bypass sliding doors seen from above, the outside up and the
  // room down. The hook only shows which way it comes out (the plane it
  // turns in differs between products). As in most homes, the door on the
  // room side is the right one seen from the room: the figure is laid out
  // with the room-side door on the left and then turned over left to right
  // (mirrorFigure), its words kept upright and readable.

  // Turn a drawn figure over left to right: everything goes into one group
  // that is mirrored; each text is mirrored back about its own x (so it
  // reads the right way) with its anchor swapped, and the hatching keeps
  // its direction.
  function mirrorFigure(svg, width) {
    const group = D.g(null, { 'data-part': 'mirrored', transform: 'matrix(-1 0 0 1 ' + D.n(width) + ' 0)' });
    Array.prototype.slice.call(svg.childNodes).forEach(function (node) {
      if (node.nodeType === 1 && ['defs', 'title', 'desc'].indexOf(node.localName) < 0) group.appendChild(node);
    });
    svg.appendChild(group);
    group.querySelectorAll('text').forEach(function (t) {
      const x = Number(t.getAttribute('x')) || 0, anchor = t.getAttribute('text-anchor') || 'start';
      t.setAttribute('transform', 'matrix(-1 0 0 1 ' + D.n(2 * x) + ' 0)');
      t.setAttribute('text-anchor', anchor === 'start' ? 'end' : anchor === 'end' ? 'start' : 'middle');
    });
    svg.querySelectorAll('pattern[data-pattern="hatch"]').forEach(function (p) { p.setAttribute('patternTransform', 'matrix(-1 0 0 1 0 0)'); });
    svg.setAttribute('data-mirrored', 'true');
    return svg;
  }

  // The name of a lock that is not chosen in the whole view: a softer gray
  // (about 6:1 on white), so the chosen one stands out without the others
  // getting hard to read.
  const PALE_NAME = '#56646b';
  const PLAN = C.deepFreeze({
    meeting: {
      w: 450, h: 190, size: 22, unit: 20, gap: 12, thick: 36, clear: 1.5,
      outer: { y: 58, x: 150 }, inner: { x: 330 },
      bolt: { x: 241, w: 18, tail: 26 }, slot: 3, tipSide: 23,
      plate: { x0: 214, x1: 292, t: 5 }, box: { x0: 218, x1: 288, top: 5 },
      lockCase: { x0: 222, x1: 300, inset: 4 },
      arrows: { up: 340, down: 200, slideY: 12, length: 64 },
      rows: { top: 30, bottom: 181 }
    },
    whole: {
      w: 450, h: 276, size: 20, play: 3, clear: 1.5, stem: 14, tipSide: 20, slot: 2,
      jamb: { w: 34, y0: 92, y1: 206 },
      outer: { y: 106, x0: 176 }, inner: { y: 156, x1: 274 }, thick: 36,
      lockCase: { w: 48, inset: 4 },
      rows: { top: 24, upper: 56, stile: 86, lower: 230, low: 254, bottom: 270 },
      // The names beside the ring of the meeting-stile lock: the baseline
      // of each, and how far its words stand from the part (the strike) or
      // from the end of the outer door (the hook).
      beside: { strike: { y: 168, off: 45 }, hook: { y: 150, off: 8 } }
    }
  });
  function planOptions(opts) {
    const o = Object.assign({ lang: 'ja', view: 'whole', bolt: 'hook', lock: null, slide: 0, apart: 0, marks: true }, opts || {});
    o.slide = D.clamp(Number(o.slide) || 0, 0, 1);
    o.apart = Math.max(0, Number(o.apart) || 0);
    if (o.force === undefined) o.force = o.slide > 0 || o.apart > 0;
    return o;
  }
  function planState(o) {
    if (o.apart > 0) {
      const r = C.hookBolt(o.bolt, 'meetingApart', o.apart);
      return { move: r.move, out: r.out, stopped: r.stopped, held: false };
    }
    return { move: 0, out: false, stopped: false, held: o.slide >= 1 };
  }

  // F3. opts (the contract): lang, view ('whole' | 'meeting'), bolt
  // ('straight' | 'hook'; the whole view always shows hooks), lock
  // ('meeting' | 'edge' | null: the lock marked in the whole view), slide
  // (0..1: the sideways force on the doors), apart (the pull front and back
  // in C.HOOK units; the same value for both columns), title (read aloud
  // only: the heading above the figure says it), desc. Added for this tab: marks (true by default), force (by
  // default when slide or apart is above 0).
  function drawPlan(svg, opts) {
    const o = planOptions(opts);
    return o.view === 'meeting' ? drawMeeting(svg, o) : drawWhole(svg, o);
  }

  function meetingDesc(o, st) {
    const A = TEXT.aria.meetingDesc;
    if (o.apart > 0) return word(o.lang, o.bolt === 'hook' ? (st.stopped ? A.stopped : A.pulled) : (st.out ? A.out : A.pulled));
    return word(o.lang, o.slide >= 1 ? A.slide : A.set);
  }
  function meetingGeometry() {
    const P = PLAN.meeting, oy = P.outer.y, iy = oy + P.thick + P.gap;
    const plateY = oy + P.thick - P.plate.t, tail = iy + P.bolt.tail, cx = P.bolt.x + P.bolt.w / 2;
    // The tip waits the play c behind the strike (and a hairline more).
    const tipY = plateY - C.HOOK.c * P.unit - P.clear;
    return {
      oy: oy, iy: iy, plateY: plateY, tail: tail, tipY: tipY,
      slot: [P.bolt.x - P.slot, P.bolt.x + P.bolt.w + P.slot],
      hook: place(stemHook(P.bolt.w, tail - tipY, P.tipSide), [cx, tail], [0, -1], [1, 0])
    };
  }
  function meetingStop(o, G) {
    const P = PLAN.meeting;
    return o.bolt === 'hook' && o.apart > 0 ? [P.bolt.x + P.bolt.w / 2 + P.tipSide, G.plateY - P.clear / 2] : [G.slot[1] - 1.5, G.plateY + P.plate.t / 2];
  }
  // The circle a state of the meeting stiles shows: 'stop' (the hook has
  // met the back of the strike), 'held' (the bolt has not moved and keeps
  // the doors from sliding) or 'none'.
  function meetingMark(o, st) { return !o.marks ? 'none' : st.held ? 'held' : st.stopped ? 'stop' : 'none'; }
  function drawMeeting(svg, o) {
    const P = PLAN.meeting, F = TEXT.fig, st = planState(o), size = P.size, hook = o.bolt === 'hook', G = meetingGeometry();
    const w = function (pair) { return word(o.lang, pair); };
    const title = caption(o, TEXT.bolts[o.bolt]);
    D.reset(svg, { w: P.w, h: P.h, title: UI.fill(w(TEXT.aria.meeting), { T: title }), desc: o.desc ? UI.plain(UI.tr({ lang: o.lang }, o.desc)) : meetingDesc(o, st) });
    svg.setAttribute('data-bolt', o.bolt);
    svg.setAttribute('data-view', 'meeting');
    const wood = D.pattern(svg, 'wood');
    const T = P.thick, oy = G.oy, iy = G.iy, half = st.move * P.unit / 2, M = D.MATERIALS;
    const plate = function (parent, y, part) {
      const g = D.g(parent, { 'data-part': part });
      D.rect(g, P.plate.x0, y, G.slot[0] - P.plate.x0, P.plate.t, { fill: M.plate.fill, stroke: M.plate.edge, 'stroke-width': 1 });
      D.rect(g, G.slot[1], y, P.plate.x1 - G.slot[1], P.plate.t, { fill: M.plate.fill, stroke: M.plate.edge, 'stroke-width': 1 });
      return g;
    };

    // The outer door (outside rail), with the strike box and the strike on
    // its face toward the room.
    const outer = D.g(svg, { 'data-pose': 'outer', transform: 'translate(0 ' + D.n(-half) + ')' });
    D.rect(outer, P.outer.x, oy, P.w - P.outer.x + 20, T, { fill: wood, 'data-part': 'outer-door' });
    D.rect(outer, P.box.x0, oy + P.box.top, P.box.x1 - P.box.x0, G.plateY - oy - P.box.top, { fill: D.PAPER, 'data-part': 'strike-box' });
    plate(outer, G.plateY, 'strike');
    D.haloText(outer, P.w - 14, oy + T / 2 + size * 0.36, w(F.outer), { 'font-size': size, 'text-anchor': 'end', 'data-part': 'outer-door-label' });

    // The inner door (room rail): the lock case, the faceplate and the bolt.
    const inner = D.g(svg, { 'data-pose': 'inner', transform: 'translate(0 ' + D.n(half) + ')' });
    D.rect(inner, -20, iy, P.inner.x + 20, T, { fill: wood, 'data-part': 'inner-door' });
    D.rect(inner, P.lockCase.x0, iy + P.lockCase.inset, P.lockCase.x1 - P.lockCase.x0, T - P.lockCase.inset * 2,
      { fill: D.PAPER, stroke: D.INK, 'stroke-width': D.LINE.case.width, 'stroke-dasharray': D.LINE.case.dash, 'data-part': 'lock-case' });
    plate(inner, iy, 'faceplate');
    if (hook) D.path(inner, outline(G.hook), { fill: M.deadbolt.fill, stroke: M.deadbolt.edge, 'stroke-width': 1.4, 'data-part': 'hook' });
    else {
      const tipY = iy - P.gap - P.unit;
      D.rect(inner, P.bolt.x, tipY, P.bolt.w, G.tail - tipY, { fill: M.deadbolt.fill, stroke: M.deadbolt.edge, 'stroke-width': 1.4, 'data-part': 'deadbolt' });
    }
    D.haloText(inner, 14, iy + T / 2 + size * 0.36, w(F.inner), { 'font-size': size, 'data-part': 'inner-door-label' });

    // The forces: sideways (each door the way it opens), or front and back.
    const A = P.arrows, side = D.g(svg, { 'data-pose': 'slide', 'data-part': 'force-slide' });
    slideArrows(side, o.slide, G);
    D.haloText(side, 10, P.rows.bottom, w(F.slide), { 'font-size': size, 'data-part': 'force-label' });
    show(side, o.force && o.slide > 0);
    const apart = D.g(svg, { 'data-pose': 'apart', 'data-part': 'force-apart' });
    D.arrow(D.g(apart, { 'data-pose': 'apart-up', transform: 'translate(0 ' + D.n(-half) + ')' }), A.up, oy - 2, A.up, oy - 26, { part: 'force-arrow' });
    D.arrow(D.g(apart, { 'data-pose': 'apart-down', transform: 'translate(0 ' + D.n(half) + ')' }), A.down, iy + T + 2, A.down, iy + T + 26, { part: 'force-arrow' });
    D.haloText(apart, 10, P.rows.bottom, w(F.apart), { 'font-size': size, 'data-part': 'force-label' });
    show(apart, o.force && o.apart > 0);

    // The two spaces and the marks.
    D.haloText(svg, P.w - 10, P.rows.top, w(F.outside), { 'font-size': size, 'text-anchor': 'end', 'data-part': 'outside-label', 'data-side': 'outside' });
    D.haloText(svg, P.w - 10, P.rows.bottom, w(F.room), { 'font-size': size, 'text-anchor': 'end', 'data-part': 'room-label', 'data-side': 'room' });
    // The circle and its words: ここで止まる where the hook, pulled front and
    // back, has come to a stop (card 5), and ここで止まったまま where the bolt
    // has not moved and keeps the doors from sliding (card 4, both columns).
    const kind = meetingMark(o, st), still = kind === 'held';
    svg.setAttribute('data-stop', kind);
    const stop = D.g(svg, { 'data-pose': 'stop', 'data-part': 'stop-mark' }), at = meetingStop(o, G);
    D.stopMark(stop, at[0], at[1], 12);
    const stopText = w(still ? F.held : F.stop), tw = D.measure(stopText, size);
    const sx = D.clamp(at[0] - tw / 2, 10, A.up - 18 - tw);
    // The leader ends on the circle, without a dot of its own (as in F2).
    const stopFrom = [D.clamp(at[0], sx + 4, sx + tw - 4), P.rows.top + 5];
    D.label(stop, { x: sx, y: P.rows.top, text: stopText, size: size, to: onRing(at, 12, stopFrom), from: stopFrom, part: still ? 'held' : 'stop', dot: false });
    show(stop, kind !== 'none');
    const out = D.g(svg, { 'data-pose': 'out', 'data-part': 'out-mark' });
    D.tag(out, 330, iy - P.gap / 2, w(F.out), { size: size, part: 'out-tag' });
    show(out, o.marks && st.out);
    return mirrorFigure(svg, P.w);
  }
  // The two sideways arrows: the outer door pushed left (above it), the
  // inner door pushed right (below it); grow: 0..1.
  function slideArrows(group, grow, G) {
    const P = PLAN.meeting, A = P.arrows, len = Math.max(A.length * grow, 0.5);
    group.querySelectorAll('[data-part="force-arrow"]').forEach(function (a) { a.remove(); });
    const first = group.firstChild;
    group.insertBefore(D.arrow(null, 300, G.oy - A.slideY, 300 - len, G.oy - A.slideY, { part: 'force-arrow' }), first);
    group.insertBefore(D.arrow(null, 128, G.iy + P.thick + A.slideY, 128 + len, G.iy + P.thick + A.slideY, { part: 'force-arrow' }), first);
  }
  function poseMeeting(svg, opts) {
    const o = planOptions(opts), P = PLAN.meeting, st = planState(o);
    // A figure whose circle comes, goes or changes is drawn anew (the circle
    // sits where this state stops, with the words of this state).
    if (svg.getAttribute('data-view') !== 'meeting' || svg.getAttribute('data-bolt') !== o.bolt || svg.getAttribute('data-stop') !== meetingMark(o, st)) { drawPlan(svg, opts); return; }
    const half = st.move * P.unit / 2;
    const set = function (name, value) { const node = svg.querySelector('[data-pose="' + name + '"]'); if (node) node.setAttribute('transform', value); };
    set('outer', 'translate(0 ' + D.n(-half) + ')');
    set('inner', 'translate(0 ' + D.n(half) + ')');
    set('apart-up', 'translate(0 ' + D.n(-half) + ')');
    set('apart-down', 'translate(0 ' + D.n(half) + ')');
    const side = svg.querySelector('[data-pose="slide"]');
    if (side) { slideArrows(side, o.slide, meetingGeometry()); show(side, o.force && o.slide > 0); }
    show(svg.querySelector('[data-pose="apart"]'), o.force && o.apart > 0);
    show(svg.querySelector('[data-pose="out"]'), o.marks && st.out);
  }

  // The whole view: the two jambs, the outer door (outside rail, up) and
  // the inner door (room rail, down) overlapping in the middle, the
  // meeting-stile lock, and an edge lock at each end.
  function drawWhole(svg, o) {
    const P = PLAN.whole, F = TEXT.fig, size = P.size, M = D.MATERIALS, R = P.rows;
    const w = function (pair) { return word(o.lang, pair); };
    const lock = o.lock === 'meeting' || o.lock === 'edge' ? o.lock : null;
    // A lock that is not the chosen one (when one is chosen) is drawn pale,
    // as the other set of bolts in the 3D views; nothing is pale when none is.
    const pale = function (which, attrs) {
      return lock && lock !== which ? Object.assign({}, attrs, { 'fill-opacity': D.LINE.faded.fillOpacity, stroke: D.LINE.faded.stroke, 'data-faded': 'true' }) : attrs;
    };
    D.reset(svg, {
      w: P.w, h: P.h, title: caption(o, TEXT.aria.whole),
      desc: o.desc ? UI.plain(UI.tr({ lang: o.lang }, o.desc)) : w(TEXT.aria.wholeDesc[lock || 'none'])
    });
    svg.setAttribute('data-view', 'whole');
    svg.setAttribute('data-lock', lock || 'none');
    const wood = D.pattern(svg, 'wood'), hatch = D.pattern(svg, 'hatch');
    const T = P.thick, jw = P.jamb.w, left = 6, right = P.w - 6, x0 = left + jw, x1 = right - jw;
    const oy = P.outer.y, iy = P.inner.y, s = P.stem, side = P.tipSide, plateT = 3, back = P.play + P.clear, gap = s / 2 + P.slot;
    // which: the lock the part belongs to ('meeting' or 'edge').
    const plate = function (x, y, width, height, part, which) { return D.rect(svg, x, y, width, height, pale(which, { fill: M.plate.fill, stroke: M.plate.edge, 'stroke-width': 1, 'data-part': part, 'data-lock': which })); };
    const box = function (x, y, width, height, which) { return D.rect(svg, x, y, width, height, pale(which, { fill: D.PAPER, stroke: D.INK, 'stroke-width': 1.2, 'data-part': 'strike-box', 'data-lock': which })); };
    const lockCase = function (x, y, which) {
      return D.rect(svg, x, y + P.lockCase.inset, P.lockCase.w, T - P.lockCase.inset * 2,
        pale(which, { fill: D.PAPER, stroke: D.INK, 'stroke-width': D.LINE.case.width, 'stroke-dasharray': D.LINE.case.dash, 'data-part': 'lock-case', 'data-lock': which }));
    };
    const hookAt = function (origin, fa, fb, reach, which) {
      return D.path(svg, outline(place(stemHook(s, reach, side), origin, fa, fb)), pale(which, { fill: M.deadbolt.fill, stroke: M.deadbolt.edge, 'stroke-width': 1.2, 'data-part': 'hook', 'data-lock': which }));
    };
    // The jambs (the frame) and the doors.
    D.rect(svg, left, P.jamb.y0, jw, P.jamb.y1 - P.jamb.y0, { fill: hatch, 'data-part': 'frame' });
    D.rect(svg, x1, P.jamb.y0, jw, P.jamb.y1 - P.jamb.y0, { fill: hatch, 'data-part': 'frame' });
    D.rect(svg, P.outer.x0, oy, x1 - P.outer.x0, T, { fill: wood, 'data-part': 'outer-door' });
    D.rect(svg, x0, iy, P.inner.x1 - x0, T, { fill: wood, 'data-part': 'inner-door' });

    // The meeting-stile lock: the case in the inner door, the hook up into
    // the strike on the face of the outer door toward the room.
    const mc = P.inner.x1 - 8 - P.lockCase.w, mx = mc + 20, mTail = iy + T - 8, strikeY = oy + T - plateT;
    lockCase(mc, iy, 'meeting');
    box(mx - gap - 4, oy + 5, gap * 2 + side + 8, strikeY - oy - 5, 'meeting');
    plate(mx - gap - 8, strikeY, 8, plateT, 'strike', 'meeting');
    plate(mx + gap, strikeY, side + 8, plateT, 'strike', 'meeting');
    plate(mx - gap - 8, iy, 8, plateT, 'faceplate', 'meeting');
    plate(mx + gap, iy, side - 4, plateT, 'faceplate', 'meeting');
    hookAt([mx, mTail], [0, -1], [1, 0], mTail - (strikeY - back), 'meeting');
    // The edge lock of the inner door: the hook goes left into the strike
    // of the left jamb and turns toward the outside.
    const ly = iy + T / 2, lTail = x0 + 44;
    lockCase(x0 + 6, iy, 'edge');
    box(left + 6, ly - gap - side - 6, jw - 6 - plateT, gap * 2 + side + 12, 'edge');
    plate(x0 - plateT, ly + gap, plateT, 10, 'strike', 'edge');
    plate(x0 - plateT, ly - gap - side - 6, plateT, side + 6, 'strike', 'edge');
    hookAt([lTail, ly], [-1, 0], [0, -1], lTail - (x0 - plateT - back), 'edge');
    // The edge lock of the outer door: right, into the right jamb, turning
    // toward the room.
    const ry = oy + T / 2, rTail = x1 - 44;
    lockCase(x1 - 6 - P.lockCase.w, oy, 'edge');
    box(x1 + plateT, ry - gap - 6, jw - 6 - plateT, gap * 2 + side + 12, 'edge');
    plate(x1, ry - gap - 10, plateT, 10, 'strike', 'edge');
    plate(x1, ry + gap, plateT, side + 6, 'strike', 'edge');
    hookAt([rTail, ry], [1, 0], [0, 1], (x1 + plateT + back) - rTail, 'edge');
    // The meeting stiles: a bracket over the overlap.
    const ovl = [P.outer.x0, P.inner.x1], by = oy - 14;
    D.path(svg, 'M ' + ovl[0] + ' ' + (by + 8) + ' V ' + by + ' H ' + ovl[1] + ' V ' + (by + 8), { 'stroke-width': 1.6, 'data-part': 'meeting-bracket' });

    // The chosen lock: a thick ring, and its name white on black.
    const rings = { meeting: [[mx + 10, (strikeY + iy) / 2, 32]], edge: [[x0 - 4, ly - 8, 28], [x1 + 4, ry + 8, 28]] };
    if (lock) rings[lock].forEach(function (r) { D.ring(svg, r[0], r[1], r[2], { 'data-part': 'lock-ring' }); });

    // Names.
    const center = function (pair, y, part, sideName) { return D.haloText(svg, P.w / 2, y, w(pair), { 'font-size': size, 'text-anchor': 'middle', 'data-part': part, 'data-side': sideName }); };
    center(F.outside, R.top, 'outside-label', 'outside');
    center(F.room, R.bottom, 'room-label', 'room');
    D.haloText(svg, (ovl[0] + ovl[1]) / 2, R.stile, w(F.meeting), { 'font-size': size, 'text-anchor': 'middle', 'data-part': 'meeting-label' });
    D.haloText(svg, x0 + 6 + P.lockCase.w + 12, ly + size * 0.36, w(F.inner), { 'font-size': size, 'data-part': 'inner-door-label' });
    // which: the lock a name belongs to (the name of a lock not chosen is
    // drawn in a softer gray, still dark enough to read).
    const item = function (part, pair, to, want, chosen, which) {
      const text = w(pair);
      return { part: part, text: text, w: D.measure(text, size) + (chosen ? 12 : 0), to: to, want: want, chosen: chosen, pale: Boolean(which && lock && lock !== which) };
    };
    const put = function (list, y, min, max) {
      row(list, min, max, 12).forEach(function (it) {
        const up = it.to[1] < y, fromX = D.clamp(it.to[0], it.x + 6, it.x + it.w - 6);
        if (it.chosen) {
          // The chosen name: white on black, its line thick, with a white edge.
          const y0 = up ? y - size * 1.05 : y + size * 0.35;
          D.line(svg, fromX, y0, it.to[0], it.to[1], { stroke: D.PAPER, 'stroke-width': 6, 'stroke-linecap': 'round', 'data-part': it.part + '-leader-edge' });
          D.line(svg, fromX, y0, it.to[0], it.to[1], { 'stroke-width': 2.8, 'stroke-linecap': 'round', 'data-part': it.part + '-leader' });
          D.tag(svg, it.x + it.w / 2, y - size * 0.36, it.text, { size: size, inverse: true, part: it.part + '-label' });
        } else {
          D.label(svg, { x: it.x, y: y, text: it.text, size: size, to: it.to, from: [fromX, up ? y - size * 0.82 : y + 5], part: it.part, ink: it.pale ? PALE_NAME : null, weight: it.pale ? 400 : null });
        }
      });
    };
    // The lock case, the strike and the hook are named on the chosen lock,
    // never on one drawn pale. With the meeting-stile lock chosen, its lock
    // case is named in the lower row, from below, and the strike and the
    // hook stand beside its ring: the strike under the outer door, with a
    // short leader to the end of the plate on that door, and the hook above
    // the inner door, its leader through the space between the two doors to
    // the stem. None of these leaders crosses a door. Otherwise (the edge
    // lock, or no lock chosen) the three names are those of the edge locks.
    const atMeeting = lock === 'meeting';
    put([item('frame', F.frame, [left + jw / 2, P.jamb.y0 + 4], 12, false),
      item('outer-door', F.outer, [x1 - 66, oy], 280, false),
      item('edge-lock', F.edgeLock, [x1 - 40, oy + P.lockCase.inset], 330, lock === 'edge', 'edge')]
      .concat(atMeeting ? [] : [item('lock-case', F.lockCase, [x0 + 34, iy + P.lockCase.inset], 82, false)]), R.upper, 10, P.w - 10);
    put([item('meeting-lock', F.meetingLock, [mx + 12, iy + T - 2], 250, atMeeting, 'meeting')].concat(atMeeting
      ? [item('lock-case', F.lockCase, [mc + 6, iy + T - P.lockCase.inset], 196, false)]
      // (The hook is named on its curl, in the band between its two arcs.)
      : [item('strike', F.strike, [x1 + plateT / 2, ry + gap + 10], 360, false),
        item('hook-name', F.hook, [x1 + plateT + back + 8.5, ry + side - 8], 400, false)]), R.lower, 10, P.w - 10);
    if (atMeeting) {
      const B = P.beside, strikeTo = [mx + gap + side + 1, strikeY + plateT / 2], hookTo = [mx - s / 2 + 3, (strikeY + plateT + iy) / 2];
      const strikeX = strikeTo[0] + B.strike.off, hookX = P.outer.x0 - B.hook.off;
      D.label(svg, { x: strikeX, y: B.strike.y, text: w(F.strike), size: size, to: strikeTo, from: [strikeX - 3, B.strike.y - size * 0.35], part: 'strike' });
      // (Its words end at hookX, so that the leader starts right beside them.)
      D.label(svg, { x: hookX, y: B.hook.y, anchor: 'end', text: w(F.hook), size: size, to: hookTo, from: [hookX + 3, B.hook.y - 2], part: 'hook-name' });
    }
    put([item('edge-lock-left', F.edgeLock, [x0 + 20, iy + T - P.lockCase.inset], 12, lock === 'edge', 'edge')], R.low, 10, P.w / 2 - 40);
    return mirrorFigure(svg, P.w);
  }

  // ---- Two small frames under the note of card 3: the curl of the hook
  // of a meeting-stile lock as it really is, and as the drawings from
  // above show it. As it really is (seen from the side, up as up, the
  // outside on the left): the curl points down, so that from above it
  // hides under the arm. As drawn here (seen from above, the outside up, as
  // F3's meeting stiles): the curl laid on its side. The same parts in both,
  // drawn as in F3: the doors (fine lines), the strike and the faceplate
  // (thick dark plates), the strike box (solid), the lock case (dashed) and
  // the hook (dark gray). The frame from the side is the frame from above
  // turned a quarter, its words kept upright: 室外 left of its doors and
  // 室内 right of them, at the same height (so that they read as left and
  // right, not as top and bottom), with 上 over the frame and 下 under it.
  // Static: nothing moves.
  const TURNED = C.deepFreeze({
    w: 360, h: 180, size: 16, small: 15,
    // In the units of the frame from above, its origin the middle of the
    // slot on the face of the strike toward the room.
    thick: 30, gap: 10, plate: 4, band: 12, slot: 8, tail: 32, tipSide: 15, play: 3, clear: 1.2,
    box: [-34, 12], lockCase: [-28, 28], strike: [-38, 22], face: [-30, 34],
    // Where each frame sits, and how far its doors reach (cut off there).
    side: { cx: 100, cy: 112, reach: [-40, 40] },
    above: { cx: 288, cy: 104, reach: [-60, 60] },
    arrow: { x0: 200, x1: 222, y: 112 },
    rows: { title: 20, sub: 39 },
    // The space between the doors of the frame from the side and the names
    // of the spaces beside them (the arrow keeps clear of 室内).
    beside: 5
  });
  // The parts of one frame in the units of the frame from above.
  function turnedParts(group, svg, reach) {
    const T = TURNED, M = D.MATERIALS, wood = D.pattern(svg, 'wood');
    const L = reach[0], R = reach[1];
    // The doors, cut off at the ends of the frame (no line there): the
    // outer door (the outside) and the inner door (the room), each with its
    // two faces.
    [[-T.thick, 'outer-door'], [T.gap, 'inner-door']].forEach(function (d) {
      D.rect(group, L, d[0], R - L, T.thick, { fill: wood, stroke: 'none', 'data-part': d[1] });
      D.line(group, L, d[0], R, d[0], { 'stroke-width': D.LINE.thin });
      D.line(group, L, d[0] + T.thick, R, d[0] + T.thick, { 'stroke-width': D.LINE.thin });
    });
    // The strike box in the outer door, the strike on its face toward the
    // room, the faceplate on the inner door and the lock case in it.
    D.rect(group, T.box[0], -T.thick + 4, T.box[1] - T.box[0], T.thick - 4 - T.plate, { fill: D.PAPER, 'stroke-width': 1.2, 'data-part': 'strike-box' });
    const plate = function (span, y, part) {
      const g = D.g(group, { 'data-part': part });
      D.rect(g, span[0], y, -T.slot - span[0], T.plate, { fill: M.plate.fill, stroke: M.plate.edge, 'stroke-width': 1 });
      D.rect(g, T.slot, y, span[1] - T.slot, T.plate, { fill: M.plate.fill, stroke: M.plate.edge, 'stroke-width': 1 });
    };
    plate(T.strike, -T.plate, 'strike');
    D.rect(group, T.lockCase[0], T.gap + 3, T.lockCase[1] - T.lockCase[0], T.thick - 6,
      { fill: D.PAPER, stroke: D.INK, 'stroke-width': D.LINE.case.width, 'stroke-dasharray': D.LINE.case.dash, 'data-part': 'lock-case' });
    plate(T.face, T.gap, 'faceplate');
    // The hook: up out of the lock case through both slots, its curl over
    // to one side and its tip back toward the strike, the play (and a
    // hairline) behind it.
    const tipY = -T.plate - T.play - T.clear;
    const pts = place(stemHook(T.band, T.tail - tipY, T.tipSide), [0, T.tail], [0, -1], [-1, 0]);
    D.path(group, outline(pts), { fill: M.deadbolt.fill, stroke: M.deadbolt.edge, 'stroke-width': 1.2, 'data-part': 'hook' });
    return group;
  }
  // opts: lang. The words read aloud say what the two frames show.
  function drawTurned(svg, opts) {
    const o = Object.assign({ lang: 'ja' }, opts || {}), T = TURNED, F = TEXT.fig, W = TEXT.fig.turned;
    const w = function (pair) { return word(o.lang, pair); };
    D.reset(svg, { w: T.w, h: T.h, title: w(TEXT.aria.turned), desc: w(TEXT.aria.turnedDesc) });
    svg.setAttribute('data-view', 'turned');
    const side = T.side, above = T.above;
    // As it really is: seen from the side, the frame from above turned a
    // quarter (up becomes the outside on the left; the curl points down).
    turnedParts(D.g(svg, { 'data-part': 'turned-side', transform: 'translate(' + side.cx + ' ' + side.cy + ') rotate(-90)' }), svg, side.reach);
    // As drawn here: seen from above.
    turnedParts(D.g(svg, { 'data-part': 'turned-above', transform: 'translate(' + above.cx + ' ' + above.cy + ')' }), svg, above.reach);
    D.arrow(svg, T.arrow.x0, T.arrow.y, T.arrow.x1, T.arrow.y, { width: 3, head: 10, headWidth: 11, fill: D.INK, part: 'turned-arrow' });
    // The words: upright, with a white edging where they meet a line.
    const say = function (x, y, pair, extra) { return D.haloText(svg, x, y, w(pair), Object.assign({ 'font-size': T.size }, extra)); };
    const left1 = 8, left2 = above.cx + above.reach[0];
    say(left1, T.rows.title, W.real, { 'data-part': 'turned-real' });
    say(left1, T.rows.sub, W.side, { 'font-size': T.small, 'font-weight': 400, 'data-part': 'turned-side-label' });
    say(left2, T.rows.title, W.drawn, { 'data-part': 'turned-drawn' });
    say(left2, T.rows.sub, W.above, { 'font-size': T.small, 'font-weight': 400, 'data-part': 'turned-above-label' });
    // The two spaces: in the frame from the side, the outside left of the
    // outer door and the room right of the inner door, both at the middle
    // of the frame's height, with up over the frame and down under it; in
    // the frame from above, the outside over the doors and the room under
    // them.
    const sideTop = side.cy + side.reach[0], sideBottom = side.cy + side.reach[1], mid = side.cy + T.size * 0.36;
    say(side.cx - T.thick - T.beside, mid, F.outside, { 'text-anchor': 'end', 'data-part': 'outside-label', 'data-side': 'outside' });
    say(side.cx + T.gap + T.thick + T.beside, mid, F.room, { 'data-part': 'room-label', 'data-side': 'room' });
    say(side.cx, sideTop - 7, W.up, { 'text-anchor': 'middle', 'font-size': T.small, 'font-weight': 400, 'data-part': 'turned-up' });
    say(side.cx, sideBottom + 17, W.down, { 'text-anchor': 'middle', 'font-size': T.small, 'font-weight': 400, 'data-part': 'turned-down' });
    say(left2, above.cy - T.thick - 6, F.outside, { 'data-part': 'outside-label', 'data-side': 'outside' });
    say(left2, above.cy + T.gap + T.thick + 18, F.room, { 'data-part': 'room-label', 'data-side': 'room' });
    return svg;
  }

  // ---- The tab. ----

  const BOLTS = ['straight', 'hook'];
  const MOVING = ['throw', 'pull', 'slide', 'apart'];
  const LOCK_IDS = ['hook-lock-meeting', 'hook-lock-edge'];
  const FOLDS = ['table', 'locks', 'legend', 'simple'];
  // Not saved; kept across a change of language. back: card 1 was turned
  // back last (its bolts are in the lock case again, with the result and
  // the marks of the way back).
  const state = { throw: false, pull: false, slide: false, apart: false, lock: 'meeting', pry: 0, back: false,
    open: { table: false, locks: false, legend: false, simple: false } };
  const runs = {};
  let ctx = null, pryLater = null;

  function pryResult(k) {
    const R = TEXT.cards.pry.results;
    return k === 0 ? R.shut : C.hookBolt('straight', 'swingPry', C.pry(k)).out ? R.out : R.holding;
  }
  // How the gap compares with how far the straight deadbolt sticks out.
  const NEAR = 0.85;
  function pryWidth(k) {
    const gap = C.pry(k);
    if (C.hookBolt('straight', 'swingPry', gap).out) return 'wide';
    return gap >= NEAR * C.HOOK.P ? 'same' : 'narrow';
  }
  function pryValuetext(k, form) {
    const P = TEXT.cards.pry, W = P[pryWidth(k)];
    return [0, 1].map(function (i) { return UI.fill(P[form || 'valuetext'][i], { k: k, W: W[i] }); });
  }
  function compareOf(card) { return TEXT.cards[card].compare || null; }
  // The result of a card of the movements: its end once moved; card 1,
  // turned back, says so; before a press, the words that ask for it.
  function resultOf(card) {
    const T = TEXT.cards[card];
    if (state[card]) return { text: T.result };
    return card === 'throw' && state.back ? { text: T.returned } : UI.idle();
  }
  // The word on the main button: 最初に戻す once a card has moved, but card
  // 1 turns the thumbturn back.
  function buttonOf(card) {
    const T = TEXT.cards[card];
    if (!state[card]) return T.go;
    return card === 'throw' ? T.back : UI.WORDS.again;
  }

  function pairFigure(card, c) {
    return UI.pair(BOLTS.map(function (bolt) {
      return { title: TEXT.bolts[bolt], stage: UI.stage({ id: 'hook-' + card + '-' + bolt, figure: 'fig-hook-' + card + '-' + bolt, cls: 'hook-stage' }) };
    }), c, 'hook-pair');
  }
  function movingCard(card, num, c) {
    const T = TEXT.cards[card], cmp = compareOf(card);
    const variants = [UI.idle(), { text: T.result }].concat(T.returned ? [{ text: T.returned }] : []);
    return UI.card({
      id: 'card-hook-' + card, num: num, title: T.title, lead: T.lead, figure: pairFigure(card, c),
      control: UI.primary({ id: 'hook-' + card + '-go', label: buttonOf(card) }, c),
      result: UI.result({ id: 'hook-' + card + '-result', variants: variants, now: resultOf(card) }, c),
      compare: cmp ? UI.compare({ id: 'hook-' + card + '-compare', variants: [cmp], now: state[card] ? cmp : null }, c) : '',
      foot: T.foot
    }, c);
  }
  // The note of card 3 on how the hook is drawn from above, with the two
  // small frames under it (as it really is, as drawn here). Not a .stage:
  // the figure of the scenes of card 3 stays the plan alone.
  function turnedMarkup(c) {
    return '<div class="hook-turned" id="hook-turned"><p class="small" id="hook-turned-note">' + UI.html(UI.tr(c, TEXT.cards.names.note)) + '</p>' +
      '<div class="hook-turned-fig"><svg id="hook-names-turned" class="figure" data-figure="fig-hook-turned" role="img" focusable="false"></svg></div></div>';
  }
  function namesCard(c) {
    const T = TEXT.cards.names;
    return UI.card({
      id: 'card-hook-names', num: 3, title: T.title, lead: T.lead,
      figure: UI.stage({ id: 'hook-names-plan', figure: 'fig-hook-names', cls: 'hook-plan' }),
      control: UI.radios({ id: 'hook-lock', label: T.label, items: [{ id: LOCK_IDS[0], label: T.meeting }, { id: LOCK_IDS[1], label: T.edge }],
        now: state.lock ? 'hook-lock-' + state.lock : null }, c),
      result: UI.result({ id: 'hook-names-result', variants: [{ text: T.results.meeting }, { text: T.results.edge }], now: state.lock ? { text: T.results[state.lock] } : null }, c)
    }, c).replace(/<\/article>$/, turnedMarkup(c) + '</article>');
  }
  function pryCard(c) {
    const T = TEXT.cards.pry, R = T.results;
    return UI.card({
      id: 'card-hook-pry', num: 6, title: T.title, lead: T.lead, figure: pairFigure('pry', c),
      control: UI.slider({ id: 'hook-pry-k', label: T.slider, min: 0, max: C.HOOK.pryMax, step: 1, value: state.pry, output: pryValuetext(state.pry, 'shown'), valuetext: pryValuetext(state.pry) }, c),
      result: UI.result({ id: 'hook-pry-result', variants: [{ text: R.shut }, { text: R.holding }, { text: R.out }], now: { text: pryResult(state.pry) } }, c),
      compare: UI.compare({ id: 'hook-pry-compare', variants: [T.compare], now: state.pry > 0 ? T.compare : null }, c),
      foot: T.foot
    }, c);
  }
  function foldsMarkup(c) {
    const F = TEXT.folds;
    const tableBody = UI.table({ head: F.table.head, rows: F.table.rows }, c) + '<p class="note hook-fold-line">' + UI.html(UI.tr(c, F.table.line)) + '</p>';
    const locksBody = UI.table({ head: F.locks.head, rows: F.locks.rows }, c) + '<p class="note hook-fold-line">' + UI.html(UI.tr(c, F.locks.line)) + '</p>';
    return UI.folds([
      UI.fold({ id: 'hook-table', summary: F.table.summary, open: state.open.table, body: tableBody }, c),
      UI.fold({ id: 'hook-locks', summary: F.locks.summary, open: state.open.locks, body: locksBody }, c),
      UI.fold({ id: 'hook-legend', summary: UI.WORDS.legend, open: state.open.legend, body: UI.legend(F.legend, c) }, c),
      UI.fold({ id: 'hook-simple', summary: UI.WORDS.simplified, open: state.open.simple, body: UI.list(F.simplified, c) }, c)
    ]);
  }

  function panel(c) {
    const G = TEXT.groups;
    return UI.guide(TEXT.guide, c) +
      UI.group({ id: 'hook-g1', title: G.sliding, body: movingCard('throw', 1, c) + movingCard('pull', 2, c) }, c) +
      UI.group({ id: 'hook-g2', title: G.meeting, body: namesCard(c) + movingCard('slide', 4, c) + movingCard('apart', 5, c) }, c) +
      UI.group({ id: 'hook-g3', title: G.swing, body: pryCard(c) }, c) +
      foldsMarkup(c);
  }

  // The options of each figure for the state of its card.
  function figureOptions(card, bolt) {
    const base = { lang: ctx.lang, bolt: bolt, title: TEXT.bolts[bolt] };
    if (card === 'throw') return Object.assign(base, { door: 'sliding', names: 'all', thrown: state.throw ? 1 : 0, turn: state.throw ? true : state.back ? 'back' : false });
    if (card === 'pull') return Object.assign(base, { door: 'sliding', names: 'few', thrown: 1, gap: state.pull ? C.HOOK.pull : 0 });
    if (card === 'pry') return Object.assign(base, { door: 'swing', names: 'few', thrown: 1, gap: C.pry(state.pry), brackets: bolt === 'straight' });
    if (card === 'slide') return Object.assign(base, { view: 'meeting', slide: state.slide ? 1 : 0, apart: 0 });
    return Object.assign(base, { view: 'meeting', slide: 0, apart: state.apart ? C.HOOK.pull : 0 });
  }
  const PLAN_CARDS = ['slide', 'apart'];
  function drawCard(card) {
    if (card === 'names') {
      drawPlan(ctx.$('hook-names-plan'), { lang: ctx.lang, view: 'whole', bolt: 'hook', lock: state.lock });
      const turned = ctx.$('hook-names-turned');
      if (turned) drawTurned(turned, { lang: ctx.lang });
      return;
    }
    BOLTS.forEach(function (bolt) {
      const svg = ctx.$('hook-' + card + '-' + bolt), o = figureOptions(card, bolt);
      if (PLAN_CARDS.indexOf(card) >= 0) drawPlan(svg, o); else drawSide(svg, o);
    });
  }
  function poseCard(card, over) {
    BOLTS.forEach(function (bolt) {
      const svg = ctx.$('hook-' + card + '-' + bolt), o = Object.assign(figureOptions(card, bolt), over);
      if (PLAN_CARDS.indexOf(card) >= 0) poseMeeting(svg, o); else poseSide(svg, o);
    });
  }
  function drawAll() { MOVING.concat(['names', 'pry']).forEach(drawCard); }

  // ---- Movements: both columns at once, on one clock. Where the two
  // differ (the hook meets the back of the strike), they stop for 0.4s.
  // 'back' (card 1 turned back): the turn of card 1 the other way, in the
  // same time, through the same pictures in the reverse order.
  function timeline(card) {
    const c = C.HOOK.c, pull = C.HOOK.pull;
    if (card === 'throw') return [{ ms: 1200, step: function (p) { poseCard('throw', { thrown: p, turn: true }); } }];
    if (card === 'back') return [{ ms: 1200, step: function (p) { poseCard('throw', { thrown: 1 - p, turn: 'back' }); } }];
    if (card === 'slide') return [{ ms: 1200, step: function (p) { poseCard('slide', { slide: p }); } }, { wait: 400 }];
    const key = card === 'pull' ? 'gap' : 'apart';
    const at = function (value) { const over = {}; over[key] = value; return over; };
    return [
      { ms: 200, step: function (p) { poseCard(card, at(c * p)); } },
      { wait: 400 },
      { ms: 1000, step: function (p) { poseCard(card, at(c + (pull - c) * p)); } }
    ];
  }
  function finish(card) {
    runs[card] = null;
    setMoved(card, true);
  }
  // Show a card of the movements at its start (false) or its end (true),
  // without moving. back: card 1 has just been turned back (its start, with
  // the result and the marks of the way back).
  function setMoved(card, done, back) {
    const cmp = compareOf(card);
    state[card] = done;
    if (card === 'throw') state.back = !done && Boolean(back);
    drawCard(card);
    UI.endResult(ctx, 'hook-' + card + '-result', resultOf(card));
    if (cmp) UI.setCompare(ctx, 'hook-' + card + '-compare', done ? cmp : 'idle');
    if (done && card !== 'throw') UI.setPrimary(ctx, 'hook-' + card + '-go', 'done');
    else UI.setPrimary(ctx, 'hook-' + card + '-go', 'ready', buttonOf(card));
  }
  // Play a movement of a card; end: what to show once it has stopped.
  function run(card, parts, end) {
    UI.setPrimary(ctx, 'hook-' + card + '-go', 'busy');
    // The result keeps what it showed until the end, which is read once.
    UI.holdResult(ctx, 'hook-' + card + '-result');
    runs[card] = UI.play(ctx, parts, function () { runs[card] = null; end(); });
  }
  function press(card) {
    if (runs[card] && runs[card].running) return;
    // Card 1: once the bolts are out, the thumbturn is turned back, and
    // both go back into the lock case as they came; as often as you like.
    if (card === 'throw' && state.throw) { run('throw', timeline('back'), function () { setMoved('throw', false, true); }); return; }
    if (state[card]) { setMoved(card, false); return; }
    run(card, timeline(card), function () { finish(card); });
  }
  function stopRuns() {
    MOVING.forEach(function (card) { if (runs[card] && runs[card].running) runs[card].stop(); });
  }

  function chooseLock(lock) {
    state.lock = lock;
    UI.setChecked(ctx, LOCK_IDS, lock ? 'hook-lock-' + lock : null);
    drawCard('names');
    UI.setResult(ctx, 'hook-names-result', lock ? { text: TEXT.cards.names.results[lock] } : null);
  }
  // Read a result aloud once (after a run of key presses on the slider).
  function announce(id, value) {
    UI.live(ctx, id, true);
    UI.setResult(ctx, id, null);
    UI.setResult(ctx, id, value);
  }
  function setPry(k, fromInput) {
    state.pry = D.clamp(Math.round(Number(k) || 0), 0, C.HOOK.pryMax);
    const input = ctx.$('hook-pry-k');
    if (String(input.value) !== String(state.pry)) input.value = String(state.pry);
    input.setAttribute('aria-valuetext', UI.tr(ctx, pryValuetext(state.pry)));
    const shown = ctx.$('hook-pry-k-out');
    if (shown) UI.setText(shown, UI.tr(ctx, pryValuetext(state.pry, 'shown')));
    drawCard('pry');
    const value = { text: pryResult(state.pry) };
    if (pryLater) { pryLater.cancel(); pryLater = null; }
    if (fromInput) {
      UI.live(ctx, 'hook-pry-result', false);
      UI.setResult(ctx, 'hook-pry-result', value);
      pryLater = UI.later(function () { pryLater = null; announce('hook-pry-result', value); }, 300);
    } else {
      UI.live(ctx, 'hook-pry-result', true);
      UI.setResult(ctx, 'hook-pry-result', value);
    }
    UI.setCompare(ctx, 'hook-pry-compare', state.pry > 0 ? TEXT.cards.pry.compare : 'idle');
  }

  function bind(c) {
    ctx = c;
    MOVING.forEach(function (card) { UI.onPress(c, 'hook-' + card + '-go', function () { press(card); }); });
    UI.bindRadios(c, LOCK_IDS, function (id) { chooseLock(id.replace('hook-lock-', '')); });
    const input = c.$('hook-pry-k');
    input.addEventListener('input', function () { setPry(input.value, true); });
    FOLDS.forEach(function (name) { UI.trackFold(c, 'hook-' + name, function (open) { state.open[name] = open; }); });
    drawAll();
  }
  function stop(c, why) {
    if (why === 'blur') return;
    stopRuns();
    if (pryLater) {
      pryLater.cancel();
      pryLater = null;
      if (ctx && ctx.$('hook-pry-result-live')) UI.live(ctx, 'hook-pry-result', true);
    }
  }
  // The scenes of this tab: the card in the state it stops in, at once.
  function scene(name, c) {
    ctx = c || ctx;
    stop(ctx, 'scene');
    switch (name) {
      // The names ending in -start: a card as the page opens (before its
      // button, or the slider at 0), for the link of its round number.
      case 'hook-throw-start': setMoved('throw', false); return { card: 'card-hook-throw' };
      case 'hook-pull-start': setMoved('pull', false); return { card: 'card-hook-pull' };
      case 'hook-slide-start': setMoved('slide', false); return { card: 'card-hook-slide' };
      case 'hook-apart-start': setMoved('apart', false); return { card: 'card-hook-apart' };
      case 'hook-pry-start': setPry(0, false); return { card: 'card-hook-pry' };
      case 'hook-throw': setMoved('throw', true); return { card: 'card-hook-throw' };
      case 'hook-sliding-pull': setMoved('pull', true); return { card: 'card-hook-pull' };
      case 'hook-names-meeting': chooseLock('meeting'); return { card: 'card-hook-names' };
      case 'hook-names-edge': chooseLock('edge'); return { card: 'card-hook-names' };
      case 'hook-meeting-slide': setMoved('slide', true); return { card: 'card-hook-slide' };
      case 'hook-meeting-pull-apart': setMoved('apart', true); return { card: 'card-hook-apart' };
      case 'hook-pry-holding': setPry(3, false); return { card: 'card-hook-pry' };
      case 'hook-pry-out': setPry(4, false); return { card: 'card-hook-pry' };
      case 'hook-compare-table':
        state.open.table = true;
        ctx.$('hook-table').open = true;
        return { card: 'hook-table' };
      default: return null;
    }
  }

  return Object.freeze(C.register({
    id: 'hook', TEXT: TEXT, SIDE: SIDE, PLAN: PLAN, TURNED: TURNED,
    panel: panel, bind: bind, stop: stop, scene: scene,
    drawSide: drawSide, drawPlan: drawPlan, drawTurned: drawTurned, sideGeometry: sideGeometry
  }));
}));
