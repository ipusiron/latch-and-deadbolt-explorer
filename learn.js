(function (root, factory) {
  'use strict';

  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.LatchLearnTab = api;
}(typeof globalThis === 'object' ? globalThis : this, function (root) {
  'use strict';
  const C = root.LatchCore, UI = root.LatchUI, D = root.LatchDiagrams;

  // The tab 「座学」: 21 lesson cards in 6 chapters (card-theory-01 to
  // card-theory-21). The figures are still drawings. Most of them come from
  // the modules that own them (sections and the open door edge from
  // LatchSection, the handing plans from LatchDoorTab, the state diagram
  // from LatchDeadboltTab, the hook bolt from LatchHookTab, the toilet lock
  // from LatchToiletTab); this file draws the two figures of card 01.
  // Those modules are read when the figures are drawn, never at load time.
  //
  // The quiz opens a card with ctx.go('learn', { card: 'theory-05', back: 3 })
  // (with results: true when the quiz shows its results). reveal() then
  // shows 「← 問3に戻る」 on that card only, and the link calls
  // ctx.go('quiz', { question: 3, results }). The figures are drawn the
  // first time the tab is shown (and again after a change of language).

  const nw = value => UI.NW + value + UI.WN;
  const pad = n => String(n).padStart(2, '0');

  const TEXT = {
    guide: ['21枚のカードで、扉と錠の仕組みを順に確かめます。', 'Go through how doors and locks work in 21 cards.'],
    quizLink: ['確認問題20問へ', 'Take the 20-question quiz'],
    menu: ['目次から選ぶ', 'Jump to a chapter'],
    // Beside the menu: choosing a chapter moves nothing (arrow keys on a
    // closed menu change the choice); this button, or Enter, goes there.
    menuGo: ['移動', 'Go'],
    // The two parts of the cards, in the menu, in the list of key points
    // and over the chapters: what to read first (chapters 1 to 4), and the
    // rest for readers who want to know more.
    parts: {
      first: ['まず読む（座学01〜10）', 'Read first (cards 01–10)'],
      more: ['もっと知りたい人へ（座学11〜21）', 'To learn more (cards 11–21)'],
      // The list of key points ends at card 20 (card 21 has none).
      morePoints: ['もっと知りたい人へ（座学11〜20）', 'To learn more (cards 11–20)']
    },
    // At the end of each chapter: back to the menu of chapters.
    toMenu: ['↑ 目次へ戻る', '↑ Back to the chapter menu'],
    back: ['← 問{N}に戻る', '← Back to question {N}'],
    backResults: ['← 結果に戻る', '← Back to the results'],
    // Opened from a link in the text of another tab, or of another card.
    backTab: ['← {T}に戻る', '← Back to {T}'],
    backLesson: ['← 座学{N}に戻る', '← Back to card {N}'],
    // Opened from the list of key points, or from the menu of chapters.
    backPoints: ['← 要点の一覧に戻る', '← Back to the key points'],
    backMenu: ['← 目次に戻る', '← Back to the chapter menu'],
    chapters: [
      { title: ['扉と戸枠', 'Doors and frames'], cards: 3, part: 'first' },
      { title: ['ラッチボルトと|デッドボルト', 'Latch bolts and deadbolts'], cards: 3, part: 'first' },
      { title: ['鎌デッドボルトと|引き戸', 'Hook bolts and sliding doors'], cards: 2, part: 'first' },
      { title: ['トイレの扉', 'Toilet doors'], cards: 2, part: 'first' },
      { title: ['デッドラッチと|取り付けの守り', 'Deadlatches and how they are fitted'], cards: 5, part: 'more' },
      { title: ['玄関の錠と|自宅の扉', 'Front door locks and your own door'], cards: 6, part: 'more' }
    ],
    // The label of the one-line key point at the top of a card.
    point: ['要点', 'Key point'],
    // Under the text of cards 03 to 10: the cards of the tabs where the
    // same thing can be moved (links to their scenes).
    tryIt: ['動かして確かめる：', 'Try it: '],
    tryJoin: ['、', ', '],
    // In a fold under the text (card 09): the card of a tab with the table
    // of the same (a link to its scene, built as 動かして確かめる).
    seeIt: ['表で確かめる：', 'See the table: '],
    tabCard: ['「{T}」タブの{N}', 'card {N} of the {T} tab'],
    // Under the menu: the key points of cards 01 to 20 in one list, folded,
    // each with a link to its card (to read the points first).
    points: ['要点だけを先に読む（座学01〜20）', 'Read only the key points first (cards 01–20)'],
    // Right above the fold of the key points, so that it is found. Not that
    // the key points alone answer the quiz: some questions need the text.
    // Where to stop first: cards 01 to 10, the rest for readers who want
    // to know more (the menu and the list of key points mark the two).
    pointsHint: ['まず読むのは座学01〜10で、座学11〜21は、もっと知りたい人に向けたカードです。時間がないときは、下の' + UI.nw('「要点だけを先に読む」') + 'で、20枚の要点をまとめて読みます。確認問題でまちがえたら、その問題が示す座学のカードを読みます。',
      'Read cards 01 to 10 first; cards 11 to 21 are for readers who want to know more. If you are short of time, read the 20 key points together under “Read only the key points first” below. If you get a quiz question wrong, read the card it points to.'],
    pointsCard: ['座学', 'Card '],
    simplifiedHead: ['図で簡単にした所', 'What the drawings simplify'],
    sourcesHead: ['参考資料', 'References'],
    // Card 20: what each kind of lock is like, and the tool that shows it.
    lockKey: ['鍵の形の目安', 'What the key looks like'],
    lockInside: ['中の仕組み', 'What happens inside'],
    lockNames: ['呼び名', 'Names'],
    lockOpen: ['{T}で確かめる', 'Try it in {T}'],
    pair: [['まっすぐな|デッドボルト', 'Straight deadbolt'], ['鎌デッドボルト', 'Hook bolt']],
    // Words drawn in the two figures of card 01.
    gate: {
      title: ['門の閂', 'A gate bolt'],
      desc: ['門の扉と門柱の境界をまたいで、閂が金具に通されています。', 'A bolt runs through brackets across the boundary between the gate and the gatepost.'],
      door: ['扉', 'Gate'], post: ['門柱', 'Gatepost'], bolt: ['閂（かんぬき）', 'Bolt'], boundary: ['境界', 'Boundary']
    },
    doorBolt: {
      title: ['玄関の扉の閂（真上から）', 'A front door bolt (from above)'],
      desc: ['扉の端から出たデッドボルトが、扉と戸枠の境界をまたいで受座に入っています。', 'A deadbolt from the edge of the door crosses the boundary between the door and the frame and goes into the strike.'],
      door: ['扉', 'Door'], frame: ['戸枠', 'Frame'], bolt: ['デッドボルト', 'Deadbolt'], strike: ['受座', 'Strike'],
      boundary: ['境界', 'Boundary'], outside: ['室外側', 'Outside'], room: ['室内側', 'Room side']
    }
  };

  // The lessons. point: the key point in one line, at the top; paras: the
  // text, a paragraph each; more: what adds to the text (other names, a
  // report), folded under it; list, after (more text), table, compare (a
  // table read group by group), warning, notes (fixed lines under the
  // figure), foot (small notes), links (a related tool), locks (card 20:
  // kinds of lock, each with the tool that shows it), simplified and
  // sources (card 21).
  const CARDS = [
    { n: '01', title: ['扉と戸枠を|またぐ棒', 'A bar across the door and the frame'],
      point: ['扉が開かないのは、扉と戸枠の境界を棒（閂）がまたいでいるからです。', 'A door stays shut because a bar (a bolt) crosses the boundary between the door and its frame.'],
      paras: [
        ['閉めた扉と戸枠（門なら柱）の境界をまたぐように棒を渡すと、扉は開かなくなります。この棒を閂' + UI.nw('（かんぬき）') + 'と呼びます。',
          'Put a bar across the boundary between a closed door and its frame (or a gatepost), and the door can no longer open. Such a bar is called a bolt.'],
        ['門の閂は、手で滑らせる太い棒です。玄関の扉では、錠の中の棒が扉の端から出て、戸枠の受座に入ります。',
          'On a gate, the bolt is a thick bar that you slide by hand. On a front door, a bolt inside the lock comes out of the edge of the door and goes into the strike on the frame.'],
        ['ピンタンブラー錠のシリンダーの中にも、同じように境界をまたぐ小さな棒（ピン）があります。ピンは、合う鍵を差すまで中の筒が回らないように止めています。くわしくは、下のリンクのツールで確かめられます。',
          'Inside the cylinder of a pin tumbler lock, small bars (pins) also cross a boundary. They keep the turning part inside from turning until the correct key is in. The tool linked below shows more.']
      ],
      links: ['day133'] },
    { n: '02', title: ['扉まわりの|部品の名前', 'Names of the parts around a door'],
      point: ['扉の端の錠箱から出た棒が、戸枠の受座の穴に入って扉を留めます。', 'A bolt from the lock case in the edge of the door goes into the opening of the strike on the frame and holds the door.'],
      paras: [
        ['扉は蝶番' + UI.nw('（ちょうつがい）') + 'で戸枠に取り付けます。蝶番のある縁を吊元' + UI.nw('（つりもと）') + '、錠のある縁を戸先' + UI.nw('（とさき）') + 'と呼びます。',
          'A door is hung on its frame with hinges. The edge with the hinges is the hinge side, and the edge with the lock is the lock side.'],
        ['扉の面には、ハンドル（レバーハンドルか丸いノブ）、室外側のシリンダー（鍵穴のある部品）、室内側のサムターンが付きます。錠の本体は錠箱' + UI.nw('（じょうばこ）') + 'で、扉に彫り込んで埋める型のほか、扉の面に付ける型もあります。',
          'On the faces of the door are a handle (a lever handle or a round knob), a cylinder (the part with the keyway) on the outside and a thumbturn on the room side. The body of the lock is the lock case. It is set into a pocket cut in the door, or, on some locks, fixed to the face of the door.'],
        ['扉の厚みの側にある細い面を木口' + UI.nw('（こぐち）') + 'と呼びます。戸先の木口に見える金属の板がフロントで、2本の棒（ラッチボルトとデッドボルト）はここから出入りします。',
          'The narrow face along the thickness of the door is the door edge. The metal plate on the door edge on the lock side is the faceplate, and the two bolts (the latch bolt and the deadbolt) come in and out through it.'],
        ['戸枠には、棒が入る穴のある受座' + UI.nw('（うけざ）') + 'が付いています。受座の縁の曲がった所を受座の舌、受座の裏で穴の奥を覆う箱を箱受' + UI.nw('（はこうけ）') + 'と呼びます。閉めた扉は、戸枠から張り出した戸当たりに当たって止まります。',
          'On the frame is the strike, with openings for the bolts; its curved edge is the strike lip. The box behind the strike that closes off the back of the opening is the strike box. A closed door rests against the door stop, which juts out from the frame.']
      ],
      // Other names of the strike and the strike box: folded, under the text
      // (the cards to read first carry fewer new words).
      more: { summary: ['別の呼び名', 'Other names'], paras: [
        ['受座はストライク、箱受はトロヨケとも呼びます。', 'The strike is also called a strike plate.']
      ] },
      foot: [['図は外開きの扉で、どちらの段も室内側を下にしています。上の段はラッチボルト、下の段はデッドボルトの高さで切っています。',
        'The drawing shows an outswing door; in both rows the room side is at the bottom. The upper row is cut at the latch bolt, the lower row at the deadbolt.']] },
    { n: '03', title: ['外開き・内開きと|開き勝手', 'Opening outward or inward, and handing'],
      point: ['蝶番は扉が開く側、戸当たりは反対の側にあり、勝手の左右は見る側によって変わります。', 'The hinges are on the side the door opens to and the door stop on the other side; which hand a door is depends on the side you look from.'],
      paras: [
        ['室内から見て、外へ開く扉を外開き、室内へ開く扉を内開きと呼びます。蝶番は扉が開く側に、戸当たりはその反対の側にあるので、扉は一方にしか開きません。',
          'Seen from the room, a door that opens outward swings away from the room, and a door that opens inward swings into it. The hinges are on the side the door opens to and the door stop is on the other side, so a door opens only one way.'],
        ['右勝手・左勝手は、このツールでは、扉を手前に引いて開ける側から見て、蝶番が右にあるか左にあるかで決めます。',
          'In this tool, a door is right-hand or left-hand by whether its hinges are on your right or your left as you stand on the side where you pull the door toward you to open it.'],
        ['どちら側から見て決めるかは、メーカーや扉の種類によって違います。玄関の扉は室外側から、室内の扉は引いて開ける側から見る、とする資料もあります。内開きの玄関の扉は室外側から押して開けるので、2つの決め方では右と左が逆になります。',
          'Which side to look from differs between makers and kinds of doors. Some sources look at a front door from the outside and at a room door from the pull side. An inswing front door is pushed open from the outside, so the two rules give opposite hands.']
      ],
      // Other names (the US ones): folded, under the text.
      more: { summary: ['米国の資料での呼び方', 'The names in US sources'], paras: [
        ['米国の資料では室外側から見て決め、内開きの扉を' + UI.nw('RH・LH') + '、外開きの扉を' + UI.nw('RHR・LHR') + '（Rはリバース）と呼びます。',
          'US sources name the hand from the outside: RH or LH for a door that opens inward, and RHR or LHR (R for reverse) for one that opens outward.']
      ] },
      notes: [['どの図も、引いて開ける側を下にして描きました。', 'Each plan is drawn with the pull side at the bottom.']] },
    { n: '04', title: ['ラッチボルトと|デッドボルト', 'The latch bolt and the deadbolt'],
      point: ['ラッチボルトは扉を閉めるだけで掛かり、デッドボルトは鍵かサムターンで出したときだけ掛かります。', 'The latch bolt catches when you just close the door; the deadbolt catches only when a key or the thumbturn throws it.'],
      paras: [
        ['玄関の錠の多くは、扉の端から出る2本の棒を持っています。2本は先の形も、動かす部品も違います。',
          'Most front door locks have two bolts that come out of the edge of the door. They differ in the shape of the tip and in what moves them.']
      ],
      table: { caption: ['2本の棒を比べる', 'The two bolts'],
        head: [['比べる点', 'Point'], ['ラッチボルト', 'Latch bolt'], ['デッドボルト', 'Deadbolt']],
        rows: [
          [['先の形', 'Tip'], ['片側が斜面、反対側が平らな面', 'A bevel on one side, a flat side on the other'], ['四角い（斜面がない）', 'Square (no bevel)']],
          [['締まり方', 'How it catches'], ['扉を閉めるだけで受座に入る（バネで押し出されている）', 'Goes into the strike when you just close the door (a spring pushes it out)'], ['鍵かサムターンで出したときだけ受座に入る', 'Goes into the strike only when a key or the thumbturn throws it']],
          [['動かす部品', 'What moves it'], ['ハンドル（操作している間だけ引き込まれる）', 'The handle (pulled in only while you operate it)'], ['室外側の鍵と室内側のサムターン', 'The key outside and the thumbturn on the room side']],
          [['先を|押されると', 'When the tip is pushed'], ['斜面を押されると引っ込む', 'Goes in when the bevel is pushed'], ['引っ込まない（最後まで出ると、錠箱の中で支えられる）', 'Does not go in (once all the way out, it is held inside the lock case)']],
          [['役割', 'Job'], ['閉めた扉を留める（仮締まり）', 'Holds the closed door (latched)'], ['扉を施錠する（本締まり）', 'Locks the door (deadbolted)']]
        ] },
      notes: [['このツールの錠では、デッドボルトはハンドルとつながっていません。本締まりの扉でハンドルを操作すると、ラッチボルトだけが引き込まれ、扉は開きません。室内側のハンドルで、デッドボルトもいっしょに引き込む錠もあります。',
        'In the lock of this tool, the deadbolt is not connected to the handle. On a deadbolted door, operating the handle pulls in only the latch bolt, and the door stays shut. On some locks, the handle on the room side pulls the deadbolt in as well.']] },
    { n: '05', title: ['斜面の向きと|内開き・外開き', 'The bevel and the way a door opens'],
      point: ['ラッチボルトの斜面は、扉が閉まるときに進む側を向いています。', 'The bevel of a latch bolt faces the way the door moves as it closes.'],
      paras: [
        ['ラッチボルトの斜面は、扉が閉まるときに進む側に向けて付けます。扉を閉めると、斜面が受座の舌に当たって押し込まれ、穴の位置でバネの力で飛び出します。',
          'The bevel of a latch bolt faces the way the door moves as it closes. As the door closes, the bevel meets the strike lip and is pushed in; at the opening, the spring pushes the bolt back out.'],
        ['内開きの扉では斜面が室外側を、外開きの扉では室内側を向きます。日本の住宅の玄関は外開きが多く、いちばん大きな理由は玄関で靴を脱ぐ習慣で、雨やほこりが入りにくいことも挙げられます。',
          'On an inswing door the bevel faces the outside, and on an outswing door it faces the room side. Many front doors of Japanese homes open outward. The main reason is the custom of taking off shoes in the entrance, and keeping out rain and dust is also given.'],
        ['ラッチボルトを逆向きに付けると、平らな面が受座に突き当たり、扉は閉まりません。',
          'If the latch bolt is fitted the wrong way round, its flat side meets the strike and the door does not close.']
      ],
      foot: [['上は内開き、下は外開きの扉です。矢印は、扉が閉まる向きです。点々の模様が、ラッチボルトの斜面です。', 'The upper door opens inward and the lower door opens outward. The arrows show the way each door moves as it closes. The dots show the bevel of the latch bolt.']] },
    { n: '06', title: ['仮締まり・本締まりと|3つの状態', 'Latched, deadbolted and the three states'],
      point: ['このツールの玄関錠では、ロック状態にあたるのは本締まりだけで、仮締まりの扉はハンドルで開きます。', 'In the front door lock of this tool, only a deadbolted door is locked; a latched door opens with the handle.'],
      // The text keeps to the three states, locked and unlocked, and the
      // one word 開錠; the other names and the word 解錠 (read the same)
      // are folded under it, and the note under the diagram says what the
      // dotted 解錠 is.
      paras: [
        ['玄関の扉は、扉が開いた状態・仮締まり・本締まりの3つの状態を行き来します。ラッチボルトだけが受座に入って扉が閉じている状態が仮締まり、デッドボルトも受座に入った状態が本締まりです。',
          'A front door moves among three states: door open, latched and deadbolted. Latched means only the latch bolt is in the strike while the door is shut. Deadbolted means the deadbolt is in the strike as well.'],
        ['仮締まりの扉はハンドルで開くので、アンロック状態に含まれます。このツールの玄関錠では、ロック状態にあたるのは本締まりだけです。',
          'A latched door opens with the handle, so it counts as unlocked. In the front door lock of this tool, only the deadbolted state is locked.'],
        ['このツールでは、室外側からの合う鍵か室内側からのサムターンで本締まりを外すことを、開錠' + UI.nw('（かいじょう）') + 'と書きます。',
          'In this tool, taking the deadbolt back with the correct key from outside or with the thumbturn from the room side is called unlocking.']
      ],
      more: { summary: ['ほかの呼び名と、開錠・解錠の書き分け', 'Other names, and unlocking versus opening without the key'], paras: [
        ['仮締まりは空締まり' + UI.nw('（からじまり）') + 'とも呼びます。ラッチボルトだけの錠を空錠' + UI.nw('（からじょう）') + '、デッドボルトだけの錠を本締錠' + UI.nw('（ほんじめじょう）') + 'と呼びます。',
          'A lock with only a latch bolt is called a latch set, and a lock with only a deadbolt a deadlock.'],
        // Not 「合う鍵もサムターンも使わずに」: turning the thumbturn from
        // outside (座学16) is not the way the lock is worked.
        ['メーカーの説明書などには、合う鍵で外すことも「解錠」と書いたものがあります。法律の名前には、合う鍵によらずに外す側に「開錠」を使う例もあります。次の書き分けは、このツールの中だけの約束です。開錠と解錠は、どちらも「かいじょう」と読みます。このツールでは、室外側からの合う鍵と室内側からのサムターンのほかの方法で外すことを解錠と書いて、開錠と分けています。',
          'In Japanese, the words for unlocking and for opening without the key sound the same. Some makers’ manuals use the second word for unlocking with the correct key too, and the name of a law uses the first word for opening without the correct key. Keeping the two apart is a rule of this tool only: it uses the second word for taking the bolt back in any way other than the correct key from outside or the thumbturn from the room side.']
      ] },
      foot: [['点線の解錠は、ふだんの開け方（室外側からの合う鍵、室内側からのサムターン）によらずに外すことです。このツールでは名前だけを示し、そのやり方は扱いません。',
        'The dotted line, opening without the key, means taking the bolt back without the usual ways (the correct key from outside, the thumbturn from the room side). This tool only names it and does not show how it is done.']] },
    { n: '07', title: ['鎌デッドボルトの|3つの場面', 'The hook bolt in three cases'],
      point: ['ボルトの軸の向きに引き離されると、まっすぐなデッドボルトは抜け、鎌デッドボルトは受座の裏で止まります。', 'Pulled away along the bolt, a straight deadbolt comes out, but a hook bolt stops behind the strike.'],
      paras: [
        ['鎌デッドボルトは、先が鎌のように曲がったデッドボルトです。錠箱の中の支点を軸に回って出入りし、先が受座の裏に回り込みます。鎌が回る面は、製品によって違います。',
          'A hook bolt is a deadbolt whose tip curves like a sickle. It turns on a pivot in the lock case to come out, and its tip reaches behind the strike. The plane in which the hook turns differs between products.'],
        ['まっすぐなデッドボルトは、受座に差し込まれているだけです。ボルトの軸の向きに扉や戸が引き離されると抜けますが、鎌は受座の裏に引っかかり、引き離す力そのものを受け止めます。',
          'A straight deadbolt only sits in the strike. It comes out when the door is pulled away along the bolt, but a hook catches behind the strike and holds against the pulling force itself.'],
        ['1枚の引き戸では、ボルトが出る向きと戸が滑る向きが同じです。戸を開けるふだんの動きだけで、まっすぐなボルトは抜けてしまいます。',
          'On a single sliding door, the bolt comes out in the same direction as the door slides. Just opening the door the usual way pulls a straight bolt out.']
      ],
      compare: { caption: ['3つの場面を比べる', 'The three cases'],
        groups: [
          { name: ['1枚の引き戸', 'A single sliding door'], rows: [
            [['ボルトを|抜く向きに|かかる力', 'Force along the bolt'], ['戸を開ける、ふだんの動きそのもの', 'Opening the door, the usual movement itself']],
            [['まっすぐな|デッドボルト', 'Straight deadbolt'], ['抜けて施錠にならない', 'Comes out, so the door is not locked']],
            [['鎌デッドボルト', 'Hook bolt'], ['止まる', 'Stops']]] },
          { name: ['召合錠|（引違い戸）', 'Meeting-stile lock (bypass sliding doors)'], rows: [
            [['ボルトを|抜く向きに|かかる力', 'Force along the bolt'], ['2枚の戸を前後に引き離す力（左右に滑らせる力はボルトと直角に交わる）', 'Pulling the two panels apart front and back (sliding them sideways is across the bolt)']],
            [['まっすぐな|デッドボルト', 'Straight deadbolt'], ['滑りは止めるが、引き離すと抜ける', 'Stops the sliding, but comes out when pulled apart']],
            [['鎌デッドボルト', 'Hook bolt'], ['どちらも止まる', 'Stops both']]] },
          { name: ['開き戸', 'A hinged door'], rows: [
            [['ボルトを|抜く向きに|かかる力', 'Force along the bolt'], ['こじって引き離す力', 'Prying the door away']],
            [['まっすぐな|デッドボルト', 'Straight deadbolt'], ['隙間が出ている長さを超えると抜ける', 'Comes out once the gap is greater than how far it sticks out']],
            [['鎌デッドボルト', 'Hook bolt'], ['止まる', 'Stops']]] }
        ] },
      notes: [['扉や戸がボルトの軸の向きに離れようとすると、まっすぐな棒は抜け、鎌は受座の裏で止まります。',
        'When a door moves away along the bolt, a straight bolt comes out and a hook stops behind the strike.']],
      foot: [['図は1枚の引き戸を室内側から見たもので、戸を開ける向きに引いたところです。', 'The drawings show a single sliding door seen from the room side, pulled the way it opens.']] },
    // 引手錠 and its other name 戸先錠 (with its reading) where the edge lock
    // is first named: in the key point and in the text (not only folded).
    // Not in English: no settled English name was found, and none is made up.
    { n: '08', title: ['引き戸の|錠の名前', 'Names of the locks of sliding doors'],
      point: ['引違い戸の中央に付く錠が召合錠' + nw('（めしあわせじょう）') + '、戸の端の引手の近くに付く錠が引手錠' + nw('（ひきてじょう）') + 'で、' + nw('戸先錠（とさきじょう）') + 'とも呼びます。', 'The lock in the middle of bypass sliding doors is the meeting-stile lock; the lock at the end of a door near the pull is the edge lock.'],
      paras: [
        ['引違い戸' + UI.nw('（ひきちがいど）') + 'は、閉めると2枚の戸が中央で前後に重なります。重なる部分を召し合わせ' + UI.nw('（めしあわせ）') + 'と呼び、ここに付く錠が召合錠' + UI.nw('（めしあわせじょう）') + 'です。図の召合錠では、鎌は室内側の戸から出て、室外側の戸の受座に掛かります。',
          'When bypass sliding doors are shut, the two panels overlap front and back in the middle. These overlapping edges are the meeting stiles, and the lock there is the meeting-stile lock. In the drawing, its hook comes out of the panel on the room side and catches in the strike on the panel on the outside.'],
        ['戸の端の引手の近くに付く錠は、引手錠' + UI.nw('（ひきてじょう）') + 'です。' + UI.nw('戸先錠（とさきじょう）') + 'とも呼びます。',
          'A lock at the edge of a panel near the pull is an edge lock near the pull.'],
        ['召合錠には、戸を閉めないと操作できない安全装置の付いたものもあります。',
          'Some meeting-stile locks have a safety catch, so they cannot be worked until the doors are shut.']
      ],
      // The locks of other sliding doors: folded, under the text. A single
      // sliding door has the same edge lock (not a lock of another name).
      more: { summary: ['ほかの引き戸の錠の名前', 'Locks of other sliding doors'], paras: [
        ['2枚の戸が中央で合わさる所（4枚の引き戸の中央の2枚など）に付く錠は合掌錠' + UI.nw('（がっしょうじょう）') + 'です。1枚の引き戸の戸先に付く錠も、引手錠と呼びます。',
          'A lock where two panels meet edge to edge in the middle (such as the middle two of a four-panel door) is a center lock. The lock on the leading edge of a single sliding door is an edge lock too.']
      ] },
      foot: [['本当の鎌は上下に回り、この例では曲がりが下を向いています（下の左の図）。上からは見えないその曲がりを、この図では横に倒して描いています（下の右の図）。錠を付ける戸と鎌が出る向き、鎌が回る面は、製品によって違います。', 'A real hook turns up and down; in this example its curl points down (the left frame below). The curl cannot be seen from above, so this drawing shows it laid on its side (the right frame below). Which panel carries the lock, which way the hook comes out and the plane in which it turns differ between products.']] },
    { n: '09', title: ['トイレの錠と|非常解錠', 'The toilet lock and the emergency release'],
      point: ['非常解錠は、外から表示錠を外せるように、錠のメーカーが用意した仕組みです。', 'The emergency release is provided by the lock manufacturer so that the privacy lock can be taken off from outside.'],
      paras: [
        // The lock of this tool (as in card 1 of 「トイレのドア」), not every
        // toilet lock.
        ['このツールのトイレの錠には、扉を閉めるだけで掛かるラッチボルトと、内側（個室の中）のつまみで掛ける表示錠が付いています。',
          'The toilet lock of this tool has a latch bolt that catches when you just close the door, and a privacy lock that you set with the thumbturn on the inside (in the cubicle).'],
        // The privacy lock of this tool; the other type (a small deadbolt)
        // as in card 1 of 「トイレのドア」.
        ['表示錠を掛けると、外側の表示が「使用中」に変わります。このツールの表示錠（外側のハンドルを動かなくする型）では、外からハンドルを操作しても、ラッチボルトは引き込まれません。表示錠には、つまみで小さなデッドボルトを出す型もあります。このツールでは、ラッチボルトの動きを見るために、ハンドルとラッチボルトの付いた型を描いています。',
          'Once the privacy lock is set, the indicator outside shows Occupied. With the privacy lock of this tool (the kind that stops the handle outside from moving), operating the handle from outside does not pull the latch bolt in. Some privacy locks throw a small deadbolt with the thumbturn instead. This tool draws the type with a handle and a latch bolt, to show how the latch bolt moves.'],
        ['外側には、非常解錠の溝かボタンがあります。錠のメーカーが、外から表示錠を外せるように用意した仕組みです。中で人が倒れたときや、中の人が自分で開けられなくなったとき（閉じ込め）に使います。溝の型は硬貨などで回し、ボタンの型は細い物で押します。',
          'On the outside is an emergency release, a slot or a button. The lock manufacturer provides it so that the privacy lock can be taken off from outside. It is used when someone collapses inside, or when the person inside cannot open the door by themselves (when they are shut in). A slot type is turned with something like a coin, and a button type is pressed with a thin object.'],
        // What the release means: the privacy lock keeps no one out (as in
        // card 6 of 「トイレのドア」), and who does what when someone is shut
        // in (the line under card 6 links here).
        ['硬貨などがあれば外から外せるので、表示錠は防犯のための錠ではありません。中の人が閉じ込められたときは、外にいる人が非常解錠を使います。非常解錠がなければ、自分で開けようとせずに、施設の人など周りに知らせて助けを呼びます。',
          'A privacy lock can be released from outside with something like a coin, so it is not a security lock. If the person inside is shut in, someone outside uses the emergency release. If there is none, do not try to open the door yourself; tell the people around, such as the staff of the building, and call for help.']
      ],
      // How toilet doors open, in short, place by place, with the same three
      // points as the table in card 1 of 「トイレのドア」 (the line at the end
      // opens that table): folded, under the text. The top of the
      // partitions is named only as what leaves a way to get someone out.
      more: { summary: ['トイレの扉の開き方', 'How toilet doors open'], paras: [
        ['家庭のトイレでは、外開きがすすめられています。中に置いたスリッパなどに扉が当たらず、中で人が倒れても外へ開けやすいためです。',
          'Doors that open outward are recommended for toilets at home. They do not hit slippers or anything else kept inside, and if someone collapses inside, the door is still easy to open outward.'],
        ['駅などにある、個室が並んだトイレでは、内開きの扉が多く使われています。外へ開くと、通り道を歩く人に扉が当たるためです。中で人が扉にもたれて倒れても、仕切りの上が開いた作りなので、助け出す方法が残ります。病院・福祉施設・小学校などでは、中で人が倒れたときに助け出せるように、非常のときに外へも開けられる扉を使うことがあります。',
          'In toilets with a row of cubicles, such as at a station, doors that open inward are common, because a door that opened outward would hit people walking past. Even if someone collapses against the door inside, the partitions are open at the top, which still leaves a way to get them out. In hospitals, care facilities, primary schools and the like, doors that can also be opened outward in an emergency are sometimes used, so that someone who collapses inside can be helped out.'],
        ['多目的トイレでは、車いすのまま出入りしやすい引き戸がすすめられています。',
          'Sliding doors, which are easy to pass through in a wheelchair, are recommended for multipurpose toilets.']
      ], see: [['toilet-swings-table', 'toilet', 1]] } },
    { n: '10', title: ['斜面に沿って|押し込まれる理由', 'Why the latch bolt can be pushed in along its bevel'],
      point: ['閉まった扉でも、斜面に力がかかると、ラッチボルトは斜面に沿って扉の中へ押し込まれます。', 'Even on a closed door, a force on the bevel pushes the latch bolt in along its bevel, into the door.'],
      paras: [
        ['扉を閉めるとき、受座の舌に押された斜面は、ラッチボルトを扉の中へ押し込みます。閉まった扉でも、斜面に力がかかれば、同じ動きでラッチボルトは扉の中へ押し込まれます。',
          'As a door closes, the strike lip pushes on the bevel and drives the latch bolt into the door. On a closed door, a force on the bevel pushes the latch bolt into the door in the same way.'],
        // Which way the force goes, without the word 横: across the way the
        // latch bolt moves. Then why it moves the latch bolt all the same
        // (the face is slanted), and that the latch bolt goes straight in
        // (斜面に沿って does not say that it moves aslant).
        ['この力は、ラッチボルトが出入りする向きと直角に交わる向き（図では室外側から室内側へ）の力です。面が斜めなので、この力を受けたラッチボルトは、扉の中へまっすぐ押し込まれます。',
          'This force is at right angles to the way the latch bolt moves in and out (in the drawing, from the outside toward the room side). Because the face is slanted, this force pushes the latch bolt straight into the door.'],
        ['非常解錠で開けると表示錠も外れますが、ラッチボルトが斜面に沿って押し込まれて扉が開いた場合は、表示が「使用中」のまま残ります。',
          'Opening with the emergency release also takes off the privacy lock, but when the door opens because the latch bolt was pushed in along its bevel, the indicator stays at Occupied.'],
        ['ラッチボルトだけで閉まっている扉は、開く向きにかかわらず、斜面に力がかかれば開きます。守り方は、玄関などの錠に使われるデッドラッチ（' + UI.lesson('11', '座学11〜14') + '）と、戸当たり（' + UI.lesson('15', '座学15') + '）で見ます。',
          'A door held only by its latch bolt opens when a force reaches the bevel, whichever way it swings. The deadlatch, used in locks of front doors and the like (' + UI.lesson('11', 'cards 11 to 14') + '), and the door stop (' + UI.lesson('15', 'card 15') + ') show how to guard it.']
      ],
      // The names in English, of the attack and of its guards (so that a
      // search in English finds the guards too): folded, under the text.
      more: { summary: ['この手口と守りの英語での呼び名', 'What the attack and its guards are called'], paras: [
        ['斜面に力をかけてラッチボルトを押し込む手口は、英語でロイディング（loiding）と呼ばれます。',
          'Pushing a latch bolt in by forcing its bevel is called loiding.'],
        ['守りの側の英語の呼び名は、デッドラッチがdeadlatchかdeadlocking latch、外開きの扉の隙間を覆うガードプレートがlatch guardです。',
          'On the side of the guards, a deadlatch is also called a deadlocking latch, and the guard plate that covers the gap of an outswing door is called a latch guard.']
      ] },
      // What pushes in the drawing is a flat plate against the door edge
      // (LatchSection, marks.force): the principle only. Why the drawing is
      // here, and what is left out, in one paragraph. The door stop is left
      // out of the drawing, not out of real doors.
      foot: [['図の「板」は、扉の端に沿って隙間にある、まっすぐな薄い板です。板の端が斜面を押すと、ラッチボルトは扉の中へ押し込まれます。',
        'The “Thin plate” in the drawing is a straight thin plate in the gap, lying along the door edge. When its end pushes on the bevel, the latch bolt is pushed into the door.'],
        ['この図が示すのは原理だけです。防犯と、緊急時に中の人を助け出すための知識として載せています。板の作り方や使い方は扱いません。',
          'This drawing shows only the principle. It is here as knowledge for security and for emergencies, when someone inside has to be rescued. It does not deal with how to make or use such a plate.'],
        ['図はラッチボルトのまわりだけを拡大したもので、戸当たりは省いています（戸当たりは' + UI.lesson('15', '座学15') + 'で見ます）。実際の内開きの扉では、戸当たりが室外側から扉の端の隙間を覆っています。',
          'The drawing shows only the area around the latch bolt, enlarged, and leaves out the door stop (' + UI.lesson('15', 'card 15') + ' shows the door stop). On a real inswing door, the door stop covers the gap at the door edge from the outside.']] },
    { n: '11', title: ['デッドラッチの|仕組みと呼び名', 'How a deadlatch works, and its names'],
      point: ['受座の面で押されたガードピンが、ラッチボルトを止めて、斜面に沿って押し込まれないようにします。', 'A guard pin pressed in by the face of the strike holds the latch bolt so that it cannot be pushed in along its bevel.'],
      paras: [
        // Named by what it does, not by where the pin sits (beside the
        // latch bolt in the drawings; above or below it on some locks).
        ['デッドラッチは、ラッチボルトが斜面に沿って押し込まれないように、小さな棒（ガードピン）で止める錠です。ガードピンは扉を閉めると受座の面で押し込まれ、押し込まれている間はラッチボルトを止めます。ハンドルを操作すれば、ラッチボルトはいつでも引き込まれます。',
          'A deadlatch uses a small pin (the guard pin) to hold the latch bolt so that it cannot be pushed in along its bevel. When the door closes, the face of the strike presses the guard pin in, and while it is pressed in, it holds the latch bolt. Operating the handle pulls the latch bolt in at any time.'],
        // It guards against a push, and does not lock by itself: whether the
        // door is locked is decided by what can pull the latch bolt in from
        // outside (card 13 says the same under its table).
        ['そのため、デッドラッチだけでは施錠になりません。施錠になるかどうかは、室外側からハンドルなどでラッチボルトを引き込めるかどうかで決まります。',
          'So a deadlatch alone does not lock the door. Whether the door is locked depends on whether the latch bolt can be pulled in from outside, for example with a handle.'],
        // What the drawing shows (the door open), and what closing it does
        // (card 12 shows the door shut too).
        ['扉を開けているときは、ガードピンは出ていて、先端はラッチボルトの先端の位置にあります。扉を閉めると、受座の面でガードピンが押し込まれます（' + UI.lesson('12', '座学12') + '）。',
          'While the door is open, the guard pin is out, and its tip is level with the tip of the latch bolt. When the door closes, the face of the strike presses the guard pin in (' + UI.lesson('12', 'card 12') + ').']
      ],
      // Other names: folded, under the text.
      more: { summary: ['別の呼び名と、同じ名前の別の部品', 'Other names, and other parts with the same name'], paras: [
        ['ガードピンは、デッドラッチボタンやデッドロッキングプランジャーとも呼ばれ、英語ではguardboltと書く資料もあります。シリンダーのドリル対策のピンにも「ガードピン」という名前が使われるので、どちらの部品のことかを確かめます。',
          'The guard pin is also called a deadlatch button or a deadlocking plunger, and some English sources call it a guardbolt. The name guard pin is also used for a hardened pin in some cylinders that resists drilling, so check which part is meant.'],
        ['国内では、扉が閉まるとトリガーが押されてボルトが出る錠も「デッドラッチ」と呼ぶことがあります。',
          'In Japan, a lock whose bolt comes out when the closing door presses a trigger is also sometimes called a deadlatch.']
      ] },
      // An inswing door, so the bevel faces the outside (up): the tabs show
      // an outswing front door, whose bevel faces the room.
      foot: [['図は内開きの扉を開けた状態で、斜面は室外側（上）を向いています。戸枠は描いていません。図ではガードピンをラッチボルトの平らな側の脇に置きましたが、脇にあるか上下にあるかは、製品によって違います。',
        'The drawing shows an inswing door, open, with the bevel facing the outside (up); the frame is not drawn. The drawing puts the guard pin beside the flat side of the latch bolt; whether it sits beside the latch bolt or above or below it differs between products.']] },
    { n: '12', title: ['デッドラッチの|4通り', 'Four cases of a deadlatch'],
      // The two states of the guard pin are the door shut (the face of the
      // strike holds it in) and the door open (nothing holds it in).
      point: ['ラッチボルトが動かないのは、ガードピンが受座の面で押されたまま、斜面を押されたときだけです。', 'The latch bolt stays put only when the bevel is pushed while the face of the strike holds the guard pin in.'],
      paras: [
        // Two choices, one sentence each (the two forces in the words of
        // the head of the table, each with what it does to the latch bolt:
        // pushes it in, pulls it in), then the four cases.
        ['ガードピンの状態は、受座の面で押されている（扉を閉めた状態）か、押されていない（扉を開けた状態）かの2通りです。ラッチボルトにかかる力は、斜面に沿って押し込む力か、ハンドルを操作して引き込む力かの2通りです。この2つを組み合わせると、4通りになります。',
          'The guard pin is either held in by the face of the strike (the door shut) or not held in (the door open). The force on the latch bolt is either a push in along the bevel or the pull of the handle when it is operated. Together they make four cases.'],
        ['4通りのうち、ラッチボルトが動かないのは1つだけです。ガードピンが受座の面で押されたまま、斜面を押されたときです。',
          'In only one of the four does the latch bolt stay put: the bevel is pushed while the face of the strike holds the guard pin in.']
      ],
      // Pushed at the bevel, the latch bolt is pushed in (押し込まれる); from
      // the handle, it is pulled in (引き込まれる).
      table: { caption: ['デッドラッチの4通り', 'Four cases of a deadlatch'],
        head: [['ガードピン', 'Guard pin'], ['斜面に沿って|押し込む', 'Push in along the bevel'], ['ハンドルを|操作する', 'Operate the handle']],
        rows: [
          [['受座の面で|押されている|（扉を閉めた|状態）', 'Held in by the strike (door shut)'], ['動かない', 'Does not move'], ['引き込まれる（ハンドルからはいつでも開く）', 'Pulled in (the handle always opens it)']],
          [['押されて|いない|（扉を開けた|状態）', 'Not held in (door open)'], ['ガードピンといっしょに押し込まれる', 'Pushed in with the guard pin'], ['ガードピンといっしょに引き込まれる', 'Pulled in with the guard pin']]
        ] },
      notes: [['この図の錠では、押されていないガードピンは、ラッチボルトといっしょに引っ込みます。ガードピンの動きは、錠の作りによって違うことがあります。',
        'In the lock of these drawings, a guard pin that is not held in goes in together with the latch bolt. How the guard pin moves can differ with the design of the lock.']],
      // The two figures of the shut door leave the door stop out, as the
      // figures round the latch bolt do (card 15 shows it).
      foot: [['図はどれも内開きの扉で、斜面は室外側（上）を向いています。「受座の面で押されている」2枚は扉を閉めた状態で、戸当たりは省いています（戸当たりは' + UI.lesson('15', '座学15') + 'で見ます）。「押されていない」2枚は扉を開けた状態で、戸枠は描いていません。',
        'Each drawing shows an inswing door, with the bevel facing the outside (up). In the two drawings “held in by the strike”, the door is shut and the door stop is left out (' + UI.lesson('15', 'card 15') + ' shows the door stop). In the two “not held in”, the door is open and the frame is not drawn.'],
        // The plate of the two pushes (named 板 in the first figure), the
        // arrows of the two handles, and where the names are.
        ['「斜面に沿って押し込む」の2枚で扉の端に沿っている、明るい色の細長い帯は、斜面を押す板です。「ハンドル」の2枚の矢印は、ラッチボルトが引き込まれる向きです。部品の名前は最初の図にだけ書き、ガードピンの名前はどの図にも書いています。',
          'In the two “push in along the bevel” drawings, the long bright strip along the door edge is the thin plate that pushes the bevel. In the two “handle” drawings, the arrow shows the way the latch bolt is pulled in. The parts are named in the first drawing only, and the guard pin in all four.']] },
    { n: '13', title: ['ラッチボルト・|デッドラッチ・|デッドボルトを|比べる', 'Comparing the latch bolt, the deadlatch and the deadbolt'],
      // Two points compared, one sentence each (the only key point in two).
      // What catches by itself first (no lock to forget, and the latch bolt
      // alone does not lock), then which of the two holds against a push.
      point: ['閉めるだけで掛かるのは、ラッチボルトとデッドラッチです。そのうち斜面を押されても開かないのは、受座の穴が合っていてガードピンが受座の面で押し込まれたデッドラッチです。',
        'The latch bolt and the deadlatch catch when you just close the door. Of the two, a push on the bevel does not open the deadlatch, as long as its strike opening fits and the face of the strike holds its guard pin in.'],
      paras: [
        ['扉を閉めるだけで掛かるラッチボルトとデッドラッチ、鍵かサムターンで掛けるデッドボルトを、同じ項目で比べます。',
          'The latch bolt and the deadlatch catch when you just close the door; the deadbolt is thrown with a key or the thumbturn. Here they are side by side on the same points.']
      ],
      compare: { caption: ['3つの締まり方を比べる', 'Three ways to hold a door'],
        groups: [
          { name: ['ラッチボルト', 'Latch bolt'], rows: [
            [['締まり方', 'How it catches'], ['扉を閉めるだけで掛かる', 'Catches when you just close the door']],
            // The row of a push at the bevel: the latch bolt is pushed in
            // along it, a deadlatch whose guard pin is held in does not
            // move, and a deadbolt has no bevel to push.
            [['斜面を|押されると', 'When the bevel is pushed'], ['斜面に沿って押し込まれる', 'Is pushed in along its bevel']],
            // Whether it locks, apart from whether it can be forgotten: the
            // latch bolt and the deadlatch catch by themselves, and neither
            // locks the door.
            [['施錠の働き', 'Locking'], ['ない（仮締まり）', 'None (the door is only latched)']],
            [['掛け忘れ', 'Forgetting to set it'], ['起きない（閉めるだけで掛かる）', 'Cannot happen (it catches when you just close the door)']],
            [['取り付けの|影響', 'Effect of fitting'], ['斜面の向きを逆に付けると閉まらない', 'Does not close if fitted the wrong way round']],
            [['こじって|引き離されると', 'When pried away'], ['受座から抜けることがある', 'Can come out of the strike']],
            [['役割', 'Job'], ['閉めた扉を留める', 'Holds the closed door']],
            [['よい点', 'Upside'], ['閉めるだけで扉が留まる', 'Closing the door is enough to hold it shut']],
            [['困る点', 'Downside'], ['斜面に沿って押し込まれると、扉が開く。施錠の働きはない', 'When it is pushed in along its bevel, the door opens. It does not lock']]] },
          { name: ['デッドラッチ', 'Deadlatch'], rows: [
            [['締まり方', 'How it catches'], ['扉を閉めるだけで掛かる（ガードピンも受座の面で押し込まれる）', 'Catches when you just close the door (the strike also presses the guard pin in)']],
            [['斜面を|押されると', 'When the bevel is pushed'], ['ガードピンが押し込まれていれば動かない', 'Does not move while the guard pin is held in']],
            [['施錠の働き', 'Locking'], ['ない（ハンドルからはいつでも開く）', 'None (the handle always opens it)']],
            [['掛け忘れ', 'Forgetting to set it'], ['起きない（閉めるだけで、ガードピンの守りも掛かる）', 'Cannot happen (just closing the door sets the guard pin too)']],
            [['取り付けの|影響', 'Effect of fitting'], ['受座の穴の大きさや位置が合わないと、ガードピンが穴に入って働かない。扉と戸枠の隙間が広すぎても、ガードピンが受座の面で押し込まれず働かない', 'If the strike opening is the wrong size or in the wrong place, the guard pin goes into it and the deadlatch does not work. If the gap between the door and the frame is too wide, the face of the strike does not hold the guard pin in, and the deadlatch does not work either']],
            [['こじって|引き離されると', 'When pried away'], ['受座から抜けることがある', 'Can come out of the strike']],
            [['役割', 'Job'], ['閉めた扉を、斜面を押されても開かないように留める', 'Holds the closed door so that a push on the bevel does not open it']],
            [['よい点', 'Upside'], ['閉めるだけで、ガードピンの守りも掛かる。受座の穴が合っていて、扉を閉めるとガードピンが受座の面で押し込まれれば、斜面を押されても開かない', 'Just closing the door sets the guard pin too. If the strike opening fits and the face of the strike presses the guard pin in when the door is shut, a push on the bevel does not open it']],
            [['困る点', 'Downside'], ['施錠の働きはない。受座の穴の大きさや位置、扉と戸枠の隙間しだいで働かなくなり、取り付けの出来にいちばん左右される', 'It does not lock. It stops working if the strike opening is the wrong size or in the wrong place, or if the gap between the door and the frame is too wide, so it depends most on how well it is fitted']]] },
          { name: ['デッドボルト', 'Deadbolt'], rows: [
            [['締まり方', 'How it catches'], ['鍵かサムターンで出したときだけ掛かる', 'Catches only when a key or the thumbturn throws it']],
            [['斜面を|押されると', 'When the bevel is pushed'], ['斜面がなく、押し込まれない', 'Has no bevel, so it is not pushed in']],
            [['施錠の働き', 'Locking'], ['ある（本締まり）', 'Yes (the door is deadbolted)']],
            [['掛け忘れ', 'Forgetting to set it'], ['起きる', 'Can happen']],
            [['取り付けの|影響', 'Effect of fitting'], ['受座の穴の位置や深さが合わないと、受座に入らないか、最後まで出ない', 'If the opening is in the wrong place or too shallow, it does not go into the strike, or does not come all the way out']],
            [['こじって|引き離されると', 'When pried away'], ['受座から抜けることがある（' + UI.lesson('07', '座学07') + '）', 'Can come out of the strike (' + UI.lesson('07', 'card 07') + ')']],
            [['役割', 'Job'], ['扉を施錠する', 'Locks the door']],
            [['よい点', 'Upside'], ['斜面がないので押し込まれず、ラッチボルトより強い力に耐える', 'Has no bevel, so it is not pushed in, and it holds against stronger forces than a latch bolt']],
            [['困る点', 'Downside'], ['掛ける手間があり、掛け忘れが起きる。こじって扉を引き離されると、受座から抜けることがある（' + UI.lesson('07', '座学07') + '）', 'It takes an effort to throw, so you can forget it. If the door is pried away, it can come out of the strike (' + UI.lesson('07', 'card 07') + ')']]] }
        ] },
      // Right under the table: the deadlatch does not lock by itself (not
      // a lock that locks when the door is shut, as on card 18).
      notes: [['デッドラッチだけでは、施錠になりません。室外側のハンドルが動く扉では、閉めた扉もハンドルで開きます（' + UI.lesson('11', '座学11') + '）。',
        'A deadlatch alone does not lock the door. On a door whose outside handle turns, the handle opens the closed door (' + UI.lesson('11', 'card 11') + ').']] },
    { n: '14', title: ['受座の穴に|左右される|守りと点検', 'How the strike opening affects the guard, and what to check'],
      // The strike opening, and the gap between the door and the frame.
      point: ['受座の穴が大きすぎたりずれていたり、扉と戸枠の隙間が広がったりすると、デッドラッチは働きません。', 'If the strike opening is too large or out of place, or the gap between the door and the frame has grown, a deadlatch does not work.'],
      paras: [
        ['デッドラッチが働くかどうかは、戸枠に付けた受座の穴に大きく左右されます。穴の大きさと位置が合っていて、扉を閉めたときにガードピンが受座の面で押し込まれていれば、斜面を押されてもラッチボルトは動きません。',
          'Whether a deadlatch works depends largely on the opening of the strike on the frame. If the opening is the right size and in the right place, and the face of the strike holds the guard pin in when the door is shut, a push on the bevel does not move the latch bolt.'],
        ['穴が大きすぎたり、ガードピンの側へずれていたりすると、ガードピンも穴に入って出たままになります。このとき斜面を押されると、ラッチボルトはふつうのラッチボルトと同じように、斜面に沿って押し込まれます。',
          'If the opening is too large or has moved toward the guard pin, the guard pin also goes into the opening and stays out. When the bevel is then pushed, the latch bolt is pushed in along its bevel, just as an ordinary latch bolt is.'],
        // Not only the opening: a gap too wide for the guard pin to reach the
        // face of the strike. The guard pin sits beside the flat side of the
        // latch bolt, so a sagging door or a warped frame matters only when it
        // brings the pin to the opening (no figure).
        ['穴のほかに、扉と戸枠の隙間が広すぎるときも、デッドラッチは働きません。ガードピンが受座の面に届かず、押し込まれないためです。扉が下がったり戸枠がゆがんだりして、ガードピンが受座の穴の位置に来たときは、ガードピンが穴に入って働きません。',
          'Apart from the opening, the deadlatch also does not work when the gap between the door and the frame is too wide: the guard pin does not reach the face of the strike, so it is not held in. When a sagging door or a warped frame brings the guard pin to where the strike opening is, the pin goes into the opening and the deadlatch does not work.'],
        ['点検は2つです。扉を開けてガードピンを押し込み、ラッチボルトを押しても動かないかを見ます。次に、扉を開けたまま受座の穴の位置と大きさをガードピンの位置と見比べ、閉めたときにガードピンが受座の面に当たるか（穴に入らないか）を確かめます。判断できないときは、管理者や、錠を取り付けた業者に相談します。',
          'There are two checks. Open the door, press the guard pin in, and see that pushing the latch bolt does not move it. Then, with the door still open, compare the place and size of the strike opening with where the guard pin is, to see that the pin will rest against the face of the strike (not go into the opening) when the door is shut. If you cannot tell, ask the building manager or the installer.']
      ],
      // A report from abroad, with its source: folded, under the text.
      more: { summary: ['海外の報告', 'A report from abroad'], paras: [
        // The cause, as far as the report itself says it (a strike of the
        // wrong type or size kept the guard pin from working), then where to
        // look at one's own door.
        ['調べた建物では毎回、少なくとも1枚の扉が数秒で開いた、という海外の報告もあります。報告は、受座の種類や大きさが合わず、ガードピンが働いていなかったことを原因に挙げています（出典は' + UI.lesson('21', '座学21') + 'の参考資料「The Deadlocking Plunger Weakness」）。',
          'One report from abroad says that in every building inspected, at least one door opened within seconds. The report names the cause: a strike of the wrong type or size kept the guard pin from working (the source is “The Deadlocking Plunger Weakness” in the references of ' + UI.lesson('21', 'card 21') + ').'],
        ['自宅の扉で、道具を使わずに目で見られる点検は、' + UI.lesson('19', '座学19') + 'にまとめています。',
          'What you can check on your own door by eye, without tools, is listed on ' + UI.lesson('19', 'card 19') + '.']
      ] },
      notes: [['錠の守りは、製品を選んだときだけでなく、取り付けたときにも決まります。', 'How well a lock guards a door is decided not only when the product is chosen but also when it is fitted.']],
      foot: [['図はどれも、内開きの扉を閉めた状態です。扉の端に沿った、明るい色の細長い帯は、斜面を押す板です。ラッチボルトの上の矢印は、押し込まれる向きです。太い輪は、扉を閉めたときにガードピンの先がある所です。',
        'Each drawing shows a closed inswing door. The long bright strip along the door edge is the thin plate that pushes the bevel. The arrow on the latch bolt shows the way it is pushed in. The thick ring shows where the tip of the guard pin is with the door shut.'],
        // A guard pin in the opening is free (as with the door open, card
        // 11). The names of the parts are in the first figure only, so that
        // the other two show only what differs.
        ['穴に入ったガードピンは押されないので、先端はラッチボルトの先端の位置まで出ています。部品の名前は、「合っている穴」の図にだけ書いています。',
          'A guard pin in the opening is not held in, so its tip comes out as far as the tip of the latch bolt. The parts are named only in the drawing of the opening that fits.'],
        ['どの図もラッチボルトのまわりだけを拡大したもので、戸当たりは省いています（戸当たりは' + UI.lesson('15', '座学15') + 'で見ます）。実際の内開きの扉では、戸当たりが室外側から扉の端の隙間を覆っています。',
          'Each drawing shows only the area around the latch bolt, enlarged, and leaves out the door stop (' + UI.lesson('15', 'card 15') + ' shows the door stop). On a real inswing door, the door stop covers the gap at the door edge from the outside.']] },
    { n: '15', title: ['戸当たりと|隙間の覆い', 'The door stop and covering the gap'],
      point: ['内開きの扉では、戸当たりが室外側から扉の端の隙間を隠します。', 'On an inswing door, the door stop hides the gap at the door edge from the outside.'],
      paras: [
        ['内開きの扉は、閉めると室外側の戸当たりに当たって止まります。戸当たりが扉の端と戸枠の隙間を覆うので、室外側からは隙間もラッチボルトも見えにくくなります。',
          'An inswing door stops against the door stop on the outside when it closes. The door stop covers the gap between the door edge and the frame, so from the outside the gap and the latch bolt are hard to see.'],
        ['外開きの扉では、戸当たりは室内側にあり、蝶番が室外側に出ます。室外側から錠の部分の隙間が見えるので、ガードプレートという金属の板で覆う方法があります。',
          'On an outswing door, the door stop is on the room side and the hinges show on the outside. The gap at the lock can be seen from the outside, so it can be covered with a metal plate called a guard plate.'],
        ['室外側に出た蝶番は、軸が外から抜ける作りだと、錠が掛かっていても吊元の側から扉を外されるおそれがあります。そのため、軸が抜けない作りの蝶番を使います。',
          'If the pins of hinges on the outside could be taken out from outside, the door could be taken off at the hinge side even while it is locked. Hinges whose pins cannot be taken out are used for that reason.'],
        // What takes a push from outside at the lock side (no figure, no
        // arrow): the door stop, or the bolts and the strike.
        ['外から扉を押す力を戸先の側で受け止める物も、開く向きで違います。外開きの扉は、外から押されると室内側の戸当たりに押し付けられるので、戸当たりと戸枠が力を受け止めます。内開きの扉では、外から押す向きが扉の開く向きなので、ラッチボルトやデッドボルトと受座が力を受け止めます。そのため内開きの扉では、受座をしっかり留めることと戸枠の強さが、そのまま守りになります（' + UI.lesson('14', '座学14') + '・' + UI.lesson('17', '座学17') + '）。',
          'What takes a push from outside at the lock side also depends on which way the door opens. An outswing door pushed from outside is pressed against the door stop on the room side, so the door stop and the frame take the force. On an inswing door, a push from outside is in the direction the door opens, so the latch bolt or the deadbolt and the strike take the force. That is why, on an inswing door, a firmly fixed strike and a strong frame directly help guard the door (' + UI.lesson('14', 'card 14') + ' and ' + UI.lesson('17', 'card 17') + ').']
      ],
      notes: [['戸当たりがあっても、わずかな隙間は残るので、戸当たりだけで守れるわけではありません（デッドラッチやデッドボルトと組み合わせます）。',
        'Even with a door stop, a small gap remains, so a door stop alone cannot guard a door (it is used together with a deadlatch or a deadbolt).']],
      foot: [['図は内開きの扉を閉めた状態です。室外側に立つ人の視線は、戸当たりでさえぎられます。', 'The drawing shows a closed inswing door. The door stop blocks the line of sight of a person standing outside.']] },
    { n: '16', title: ['鍵とサムターンと、|玄関の錠を|狙う手口', 'Keys, thumbturns and attacks on front door locks'],
      point: ['室外側は合う鍵、室内側はサムターンで開ける作りで、鍵を持たない人を入れずに中の人が外へ出られるようにしています。', 'The lock is made to open with the correct key from outside and with the thumbturn from the room side, so as to keep out people without the key while letting people inside get out.'],
      paras: [
        // What the lock is made for, not a promise (the table names attacks).
        ['玄関の錠は、室外側からは合う鍵でしか開けられず、室内側からは鍵がなくてもサムターンで開けられるように作られています。鍵を持たない人が入れないようにしながら、中にいる人は鍵がなくても外へ出られるようにしてあります。避難のしやすさと、侵入を防ぐことの両方を満たす作りです。',
          'A front door lock is made so that only the correct key opens it from the outside, while the thumbturn opens it from the room side without a key. It is made to keep out people without the key, while people inside can get out without one. The design serves both escape and keeping intruders out.'],
        ['閉じ込められると危ない場所では、中から開けられるかどうかを確かめておきます。閉じ込められたら、まず周りに知らせて助けを呼びます。',
          'Where being shut in is dangerous, check beforehand that the door can be opened from inside. If you are shut in, first let people around you know and call for help.'],
        ['玄関の錠を狙う手口には、名前が付いています。ここでは名前と主な対策だけを挙げ、やり方は扱いません。',
          'Attacks on front door locks have names. Only the names and the main countermeasures are listed here, not how the attacks are done.']
      ],
      table: { caption: ['手口の名前と主な対策', 'Names of attacks and the main countermeasures'],
        head: [['手口の名前', 'Attack'], ['主な対策', 'Main countermeasures']],
        rows: [
          [['サムターン回し', 'Thumbturn manipulation'], ['サムターンにカバーを付ける。押しながらでないと回らない型や、つまみを外せる型のサムターンにする', 'Fit a cover over the thumbturn. Use a thumbturn that turns only while pressed, or one whose knob can be taken off']],
          [['スコープ解錠', 'Peephole attack'], ['室内側からのぞき穴にカバーを付ける。外から外しにくいのぞき穴にする', 'Fit a cover over the peephole on the room side. Use a peephole that is hard to remove from outside']],
          [['カム送り解錠', 'Cam manipulation'], ['対策をした錠に替える。シリンダーのまわりを覆う金具を付ける', 'Change to a lock designed against it. Fit a metal guard around the cylinder']]
        ] },
      notes: [['1つの扉に錠を2つ付ける「ワンドア・ツーロック」にすると、開けるまでにかかる時間を延ばせます。', 'Fitting two locks to one door (“one door, two locks”) makes getting in take longer.']] },
    { n: '17', title: ['防犯建物部品と|鎌デッドボルト', 'Crime-prevention building parts and hook bolts'],
      point: ['防犯建物部品（CP部品）は、侵入を5分以上防ぐことを試験で確かめた扉や錠などです。', 'Crime-prevention building parts (CP parts) are doors, locks and other parts tested to keep an intruder out for 5 minutes or more.'],
      paras: [
        ['侵入を5分以上防ぐことを試験で確かめた扉や錠などを、防犯建物部品（CP部品）と呼びます。侵入に5分以上かかると約7割の侵入者があきらめる、という調査がもとになっています。',
          'Doors, locks and other parts tested to keep an intruder out for 5 minutes or more are called crime-prevention building parts (CP parts). The 5 minutes come from a survey saying that about 7 in 10 intruders give up if getting in takes 5 minutes or more.'],
        // The mark that 座学19 asks to look for.
        ['防犯建物部品には、CPマークという印が貼られたり刻まれたりしています。',
          'Crime-prevention building parts carry a mark called the CP mark, on a label or stamped into the part.'],
        ['錠の試験には、むりやり力をかけて扉を戸枠から引き離す手口（こじ破り）や、受座を壊す手口などが含まれます。',
          'The lock tests include forcing the door away from the frame (prying), breaking the strike, and other attacks.'],
        ['CP部品の錠は、デッドボルトか鎌デッドボルトを持つ錠で、ラッチボルトだけの錠は対象になりません。鎌デッドボルトは、扉をこじって開けようとする力に強いと、メーカーも説明しています。',
          'CP locks have a deadbolt or a hook bolt; a lock with only a latch bolt is not covered. Makers also say that a hook bolt holds well when someone pries at the door to open it.'],
        // A hook alone is not the whole guard: the strike, and what else is
        // named against prying.
        ['ただし、鎌デッドボルトでも、受座や戸枠が弱いと受座ごと壊されることがあります。防犯建物部品の錠では、受座をこじ破る手口に耐えるように、デッドボルトと受座にも工夫がされています。',
          'Even a hook bolt, though, can have the whole strike broken off if the strike or the frame is weak. In crime-prevention building parts, the deadbolt and the strike are also made to hold against attacks that pry the strike off.'],
        ['こじ破りの対策としては、' + UI.nw('ワンドア・ツーロック') + '（' + UI.lesson('16', '座学16') + '）や、扉と戸枠の隙間を覆うガードプレート（' + UI.lesson('15', '座学15') + '）も挙げられています。',
          'Two locks on one door (' + UI.lesson('16', 'card 16') + ') and a guard plate that covers the gap between the door and the frame (' + UI.lesson('15', 'card 15') + ') are also given as guards against prying.']
      ],
      table: { caption: ['防犯建物部品の要点', 'Crime-prevention building parts in brief'],
        rows: [
          [['目安', 'Benchmark'], ['侵入まで5分以上', 'At least 5 minutes before getting in']],
          [['5分のわけ', 'Why 5 minutes'], ['5分耐えると約7割があきらめるという調査', 'A survey: about 7 in 10 give up if a lock holds for 5 minutes']],
          [['錠の試験に|入る手口', 'Attacks in the lock tests'], ['こじ破り、受座を壊す手口など（このツールの棒に関わるもの）', 'Prying the door away, breaking the strike, and others (those that concern the bolts of this tool)']],
          [['対象になる錠', 'Locks covered'], ['デッドボルトか鎌デッドボルトを持つ錠（ラッチボルトだけの錠は対象外）', 'Locks with a deadbolt or a hook bolt (not locks with only a latch bolt)']]
        ] } },
    { n: '18', title: ['自動で施錠する錠と|閉め出し', 'Self-locking locks and getting locked out'],
      point: ['自動で施錠する錠は掛け忘れを防げますが、鍵を持たずに出ると閉め出されます。', 'A self-locking lock prevents forgetting to lock, but you are locked out if you go out without the key.'],
      paras: [
        ['扉を閉めると、自動でデッドボルトが出て施錠される錠があります。掛け忘れは防げますが、鍵を持たずに外へ出ると、閉め出されてしまいます。',
          'Some locks throw the deadbolt by themselves when the door closes. They prevent forgetting to lock, but if you go out without the key, you are locked out.'],
        ['ここでいう自動で施錠する錠は、1つの扉に付いた錠の話です。集合住宅の入口の「オートロック」とは別のものです。',
          'This is about the lock on one door. It is not the same as the shared entrance system of an apartment building, which is also called an auto lock in Japan.']
      ] },
    { n: '19', title: ['自宅の扉で|目で見る点', 'What to look at on your own door'],
      point: ['自宅の扉は道具を使わずに目で見て確かめ、気になる点は管理者や、錠を取り付けた業者に相談します。', 'Check your own door by eye, without tools, and ask the building manager or the installer about anything that worries you.'],
      paras: [['道具を使わずに、目で見て確かめられる点です。', 'Points you can check by eye, without tools:']],
      list: [
        ['扉の開く向き（ラッチボルトの斜面の向きでもわかる。' + UI.scene('swing-compare', '「ラッチボルト」タブの5') + '）', 'Which way the door opens (the bevel of the latch bolt also tells you; ' + UI.scene('swing-compare', 'card 5 of the Latch bolt tab') + ')'],
        ['ラッチボルトとデッドボルトの位置（' + UI.scene('door-edge', '「ドアまわり」タブの6') + '）', 'Where the latch bolt and the deadbolt are (' + UI.scene('door-edge', 'card 6 of the Door and frame tab') + ')'],
        ['ガードピンがあるか（扉を開けて木口を見る。' + UI.lesson('11', '座学11') + '）', 'Whether there is a guard pin (open the door and look at the door edge; ' + UI.lesson('11', 'card 11') + ')'],
        ['扉を開けたまま受座の穴とガードピンの位置を見比べて、閉めたときにガードピンが受座の面に当たるか（穴に入らないか。' + UI.scene('strike-three', '座学14の図') + '）', 'With the door open, whether the guard pin will rest against the face of the strike when the door is shut (not go into the opening), by comparing the strike opening with where the pin is (' + UI.scene('strike-three', 'the drawings on card 14') + ')'],
        // The gap between the door and the frame (座学14). A shut door hides
        // the guard pin, so the gap is what can be seen.
        ['閉めたとき、扉と戸枠の隙間が広すぎないか（広すぎると、ガードピンが受座の面で押し込まれない。' + UI.lesson('14', '座学14') + '）', 'With the door shut, whether the gap between the door and the frame is too wide (if it is, the face of the strike does not press the guard pin in; ' + UI.lesson('14', 'card 14') + ')'],
        ['受座がしっかり留まっているか（ねじがゆるんでいないか）', 'Whether the strike is fixed firmly (its screws are not loose)'],
        ['内開きなら、戸当たりが隙間を隠しているか（' + UI.scene('door-stop', '座学15の図') + '）', 'On an inswing door, whether the door stop hides the gap (' + UI.scene('door-stop', 'the drawing on card 15') + ')'],
        ['外開きなら、錠の部分の隙間が覆われているか（' + UI.lesson('15', '座学15') + '）', 'On an outswing door, whether the gap at the lock is covered (' + UI.lesson('15', 'card 15') + ')'],
        ['外開きなら、室外側に出た蝶番の軸が、外から抜けない作りになっているか（' + UI.lesson('15', '座学15') + '）', 'On an outswing door, whether the pins of the hinges, which show on the outside, are made so that they cannot be taken out from outside (' + UI.lesson('15', 'card 15') + ')'],
        // The guards of cards 16 and 17, as things to look at (how many doors
        // have two locks is not said).
        ['サムターンにカバーや、押しながらでないと回らない作りがあるか（' + UI.lesson('16', '座学16') + '）', 'Whether the thumbturn has a cover, or turns only while it is pressed (' + UI.lesson('16', 'card 16') + ')'],
        ['のぞき穴があるなら、室内側にカバーが付いているか（' + UI.lesson('16', '座学16') + '）', 'If there is a peephole, whether it has a cover on the room side (' + UI.lesson('16', 'card 16') + ')'],
        ['1つの扉に錠が2つ付いているか（' + UI.nw('ワンドア・ツーロック') + '。' + UI.lesson('16', '座学16') + '）', 'Whether the door has two locks (“one door, two locks”; ' + UI.lesson('16', 'card 16') + ')'],
        ['扉や錠に、防犯建物部品の印（CPマーク）があるか（' + UI.lesson('17', '座学17') + '）', 'Whether the door or the lock carries the mark of crime-prevention building parts (the CP mark; ' + UI.lesson('17', 'card 17') + ')'],
        ['扉を閉めてサムターンを回したとき、途中で止まらずに最後まで回るか（デッドボルトが最後まで出ているか。' + UI.scene('thumbturn-deadbolted', '「デッドボルト」タブの3') + '）', 'With the door shut, whether the thumbturn turns all the way without stopping (whether the deadbolt comes all the way out; ' + UI.scene('thumbturn-deadbolted', 'card 3 of the Deadbolt tab') + ')'],
        ['デッドボルトを掛け忘れていないか', 'Whether you have forgotten to throw the deadbolt']
      ],
      // Why the thumbturn should turn all the way (the pry of card 6 of
      // 「鎌デッドボルト」), then the line before the table.
      after: [['サムターンが最後まで回らず、デッドボルトが途中で止まっていると、受座に入っている長さが短くなります。こじって引き離されたときに、狭い隙間で受座から抜けてしまいます（' + UI.scene('hook-pry-out', '「鎌デッドボルト」タブの6') + '）。途中で止まっていると、作りによっては支えが掛からず、先を押されると戻ることもあります。',
        'If the thumbturn does not turn all the way and the deadbolt stops partway, less of it is in the strike. When the door is pried away, it then comes out of the strike at a narrower gap (' + UI.scene('hook-pry-out', 'card 6 of the Hook bolt tab') + '). Depending on how the lock is made, a deadbolt stopped partway may not be held, and can go back when its tip is pushed.'],
        ['守りを強くすると、そのぶん増える手間や困ることもあります。', 'A stronger guard can also bring extra effort or problems.']],
      table: { caption: ['守りと引き換えに増える手間や困ること', 'The extra effort or problems that come with each guard'],
        head: [['錠', 'Lock'], ['増える手間や|困ること', 'Extra effort or problems']],
        rows: [
          [['デッドボルト', 'Deadbolt'], ['掛ける手間と掛け忘れ', 'The effort of throwing it, and forgetting to']],
          [['デッドラッチ', 'Deadlatch'], ['取り付けしだいで働かない', 'It may not work, depending on how it is fitted']],
          [['鎌デッドボルト', 'Hook bolt'], ['受座の位置合わせ', 'The strike must be lined up with the hook']],
          [['自動で|施錠する錠', 'Self-locking lock'], ['閉め出し（' + UI.lesson('18', '座学18') + '）', 'Getting locked out (' + UI.lesson('18', 'card 18') + ')']]
        ] },
      warning: ['使っている扉に道具を差し込まないでください。気になる点は、管理者や、錠を取り付けた業者に相談します。',
        'Do not put tools into a door you use. If something worries you, ask the building manager or the installer.'] },
    // Card 20: what a front door lock is made of, kinds of cylinder by the
    // shape of their keys, and the tools of the series that show them. No
    // figure: no key is drawn, and nothing is said of how hard a lock is to
    // open.
    { n: '20', title: ['玄関の錠の|シリンダーと|関連ツール', 'Front door lock cylinders and related tools'],
      point: ['玄関の錠は、扉を留める棒と鍵を差すシリンダーでできていて、シリンダーの中の仕組みは錠によって違います。',
        'A front door lock is made of the bolts that hold the door and the cylinder that takes the key; what is inside the cylinder differs from lock to lock.'],
      paras: [
        ['玄関の錠を大きく分けると、扉を留める棒（このツールで見たラッチボルトとデッドボルト）と、室外側から鍵を差すシリンダーになります。合う鍵を差して回すと、シリンダーの中の筒（内筒）が回り、錠箱の中の仕組みを通ってデッドボルトが動きます。',
          'Broadly, a front door lock has two parts: the bolts that hold the door (the latch bolt and the deadbolt of this tool) and the cylinder that takes the key from outside. When you put in the correct key and turn it, the plug (the turning part inside the cylinder) turns, and the parts in the lock case move the deadbolt.'],
        ['このツールで見てきたのは、内筒が回ったあとに動く棒の側です。合う鍵のときだけ内筒が回る仕組みはシリンダーの中にあり、錠によって違います。',
          'This tool has shown the side of the bolts, which move after the plug turns. What lets only the correct key turn the plug is inside the cylinder, and it differs from lock to lock.'],
        ['錠のシリンダーの中の仕組みには、たとえば次のようなものがあります。どの仕組みかは、鍵の形が手がかりになります。それぞれのボタンを押すと、その仕組みを動かして確かめられるツールが新しいタブで開きます。',
          'Inside lock cylinders you find, for example, the mechanisms below, and the shape of the key gives a clue to which one a lock uses. Each button opens, in a new tab, a tool in which you can move that mechanism yourself.']
      ],
      locks: [
        { tool: 'day133', name: ['ピン|タンブラー錠', 'Pin tumbler lock'],
          key: ['鍵の片側の縁に、山と谷（鍵山）が並ぶ。平らな面に小さなくぼみが並ぶディンプルキーの錠も、ピンタンブラー錠の仲間', 'One edge of the key has peaks and valleys (the cuts). A lock whose key has small dimples on its flat faces (a dimple key) is a kind of pin tumbler lock too'],
          inside: ['合う鍵がピンを押し上げ、上下に分かれたピンの切れ目がそろうと、内筒が回る', 'The correct key lifts the pins, and when the breaks between their upper and lower parts line up, the plug turns'] },
        { tool: 'day135', name: ['ディスク|タンブラー錠', 'Wafer tumbler lock'],
          key: ['鍵の上と下の両方の縁に刻みがある（裏返しても差せる鍵もある）', 'Both edges of the key are cut (some keys go in either way up)'],
          inside: ['バネで押された薄い板（ディスク）が合う鍵で引き込まれ、内筒の中に収まると、内筒が回る', 'The correct key draws in thin plates pushed by springs (the wafers); when they all sit inside the plug, the plug turns'],
          // The name: the button opens Wafer Tumbler Explorer, and these
          // ディスク are flat plates, not the round discs of the next two locks.
          names: ['英語ではwafer（ウエハー）と呼ぶ。この錠のディスクは薄い板で、次の2つの錠の円盤のディスクとは形が違う', 'Its thin plates are called wafers. In Japanese they are called “discs”, but they are flat plates, not round like the discs of the next two locks'] },
        { tool: 'day139', name: ['ロータリー|ディスク|タンブラー錠', 'Rotary disc tumbler lock'],
          key: ['鍵の両方の縁に刻みがある（形だけでは、ディスクタンブラー錠の鍵と見分けにくいことがある）', 'Both edges of the key are cut (by its shape alone, it can be hard to tell from a wafer tumbler key)'],
          inside: ['左右に振れる円盤（ディスク）の縁の切り欠き' + UI.nw('（きりかき）') + 'が合う鍵で一列にそろうと、棒（ロッキングバー）が入り、内筒が回る', 'With the correct key, the notches of discs that swing left and right line up; a bar (the locking bar) goes into them, and the plug turns'] },
        { tool: 'day134', name: ['ディスク|ディテイナー錠', 'Disc detainer lock'],
          key: ['断面が半円に近い軸のような鍵に、角度の違う切り込みが並ぶ', 'A key like a half-round rod, with cuts at different angles along it'],
          inside: ['鍵を回すと円盤（ディスク）も回り、縁の切り欠きがそろうと、棒（サイドバー）が内側へ移って内筒が回る', 'Turning the key turns the discs; when the notches on their rims line up, a bar (the sidebar) moves in, and the plug turns'] },
        { tool: 'day136', name: ['マスターキー|（建物の|鍵の仕組み）', 'Master keys (a key system for a building)'],
          key: ['1本ずつは、ふつうの鍵と同じ形で、見た目では区別しにくい', 'Each key has the shape of an ordinary key, and you can hardly tell them apart by looking'],
          inside: ['錠のピンに切れ目を足して、1つの錠が決まった何本かの鍵で開くようにする。1本の鍵で、決まった範囲の扉を開けられる', 'Extra breaks in the pins let one lock open with a set of chosen keys, so that one key opens a chosen group of doors'] }
      ],
      // The words of the related tools for the same parts.
      notes: [['関連ツールの一部では、扉を留める棒を「かんぬき」、受座を「受け金具」、錠箱を「錠ケース」と書いています。',
        'Some of the related tools use other words for the same parts, such as “strike plate” for the strike.']] },
    { n: '21', title: ['この図と|参考資料', 'These drawings and the references'],
      paras: [['画面の扉と錠は架空のもので、寸法と比は教材のために決めた値です。実在する製品の名前・型番・寸法は扱いません。',
        'The doors and locks on screen are made up, and their sizes and proportions are values chosen for teaching. This tool does not deal with the names, model numbers or dimensions of real products.']],
      simplified: [
        ['扉の端の動きは、閉まる直前の動きとして平行移動で描いた（回転は省いた）', 'The edge of the door moves in a straight line, as just before it shuts (the turn is left out)'],
        ['連動部の中の仕組みは描かず、箱で示した', 'The linkage is drawn as an empty box'],
        ['ガードピンはラッチボルトの平らな側の脇に置いた（脇か上下かは製品によって違う）', 'The guard pin sits beside the flat side of the latch bolt (beside it or above or below it, depending on the product)'],
        ['鎌の形・支点の位置・回る面は製品によって違う', 'The shape of the hook, the place of its pivot and the plane it turns in differ between products'],
        // How many front doors have two locks is not said (no source).
        ['錠は1つにした（玄関の扉には、錠が2つ付いたものもある）', 'Each door has one lock (some front doors have two)'],
        ['トイレの表示錠の中の仕組みは省いた', 'The parts inside the privacy lock of the toilet are left out'],
        ['板が斜面を押す図（' + UI.lesson('10', '座学10') + '・' + UI.lesson('14', '座学14') + '、' + UI.nw('「トイレのドア」タブ') + 'の5・6）は、ラッチボルトのまわりだけを拡大し、戸当たりを省いた。' + UI.lesson('12', '座学12') + 'の、扉を閉めた2枚の図も戸当たりを省いた（戸当たりは' + UI.lesson('15', '座学15') + '）', 'The drawings of a thin plate pushing the bevel (' + UI.lesson('10', 'card 10') + ', ' + UI.lesson('14', 'card 14') + ', and cards 5 and 6 of the Toilet door tab) show only the area around the latch bolt, enlarged, and leave out the door stop. The two drawings of ' + UI.lesson('12', 'card 12') + ' with the door closed leave out the door stop too (see ' + UI.lesson('15', 'card 15') + ')']
      ],
      sources: true }
  ];

  // Related tools (they open in a new tab, in the language of this page:
  // each takes ?lang=ja|en). url, the label of a link in the text, and the
  // name of the tool (on the buttons of card 20).
  const TOOLS = {
    day133: { url: 'https://ipusiron.github.io/pin-tumbler-explorer/', name: 'Day133 Pin Tumbler Explorer', label: ['Day133 Pin Tumbler Explorer（ピンタンブラー錠）', 'Day133 Pin Tumbler Explorer (pin tumbler locks)'] },
    day134: { url: 'https://ipusiron.github.io/disc-detainer-explorer/', name: 'Day134 Disc Detainer Explorer', label: ['Day134 Disc Detainer Explorer（ディスクディテイナー錠）', 'Day134 Disc Detainer Explorer (disc detainer locks)'] },
    day135: { url: 'https://ipusiron.github.io/wafer-tumbler-explorer/', name: 'Day135 Wafer Tumbler Explorer', label: ['Day135 Wafer Tumbler Explorer（ディスクタンブラー錠）', 'Day135 Wafer Tumbler Explorer (wafer tumbler locks)'] },
    day136: { url: 'https://ipusiron.github.io/master-keying-explorer/', name: 'Day136 Master Keying Explorer', label: ['Day136 Master Keying Explorer（マスターキー）', 'Day136 Master Keying Explorer (master keys)'] },
    day139: { url: 'https://ipusiron.github.io/rotary-disc-tumbler-explorer/', name: 'Day139 Rotary Disc Tumbler Explorer', label: ['Day139 Rotary Disc Tumbler Explorer（ロータリーディスクタンブラー錠）', 'Day139 Rotary Disc Tumbler Explorer (rotary disc tumbler locks)'] }
  };
  const toolUrl = (id, c) => TOOLS[id].url + '?lang=' + (c.lang === 'en' ? 'en' : 'ja');
  // The references on card 21: the book, then the sources with links.
  const BOOK = ['IPUSIRON『ハッカーの学校 鍵開けの教科書』データハウス、2016年（扉の部品の名前、開き勝手、締まり機構、デッドラッチ、引き戸の錠）',
    'IPUSIRON: Hacker no Gakko: Kagiake no Kyokasho (a book on lock picking, Data House, 2016, in Japanese): names of door parts, handing, latching, deadlatches and sliding door locks'];
  const SOURCES = [
    ['https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nbsspecialpublication480-22.pdf', ['NBS Special Publication 480-22: Terms and Definitions for Door and Window Security（1977）', 'NBS Special Publication 480-22: Terms and Definitions for Door and Window Security (1977)']],
    ['https://www.locksmithledger.com/home/article/10228419/latch-protection-and-security-strikes', ['Locksmith Ledger: Latch Protection and Security Strikes（2010）', 'Locksmith Ledger: Latch Protection and Security Strikes (2010)']],
    ['https://www.securityinfowatch.com/home/article/10374064/the-deadlocking-plunger-weakness', ['Ray Bernard: The Deadlocking Plunger Weakness（Security Info Watch, 2011）', 'Ray Bernard: The Deadlocking Plunger Weakness (Security Info Watch, 2011)']],
    ['https://patents.google.com/patent/US11946285B2/en', ['US11946285B2: Dead locking latch assembly（2024）', 'US11946285B2: Dead locking latch assembly (2024)']],
    ['https://www.mlit.go.jp/kisha/kisha04/07/070401/02.pdf', ['官民合同会議：防犯性能の高い建物部品の開発・普及の今後の在り方（2004）', 'Public-private joint council: The future development and spread of building parts with high crime-prevention performance (2004, in Japanese)']],
    ['https://www.ykkap.co.jp/consumer/door_textbook/type', ['YKK AP：ドアの教科書「開き方」', 'YKK AP: Door textbook, “How doors open” (in Japanese)']],
    ['https://shinnikkei.lixil.co.jp/sumai/door_words.html', ['LIXIL：玄関ドア用語集', 'LIXIL: Glossary of front doors (in Japanese)']],
    ['https://shinnikkei.lixil.co.jp/sumai/column/column_08.html', ['LIXIL：玄関のドアはなぜ外向きに開くのか', 'LIXIL: Why does a front door open outward? (in Japanese)']],
    ['https://patents.google.com/patent/JP4222684B2/ja', ['JP4222684B2：引戸用施錠機構', 'JP4222684B2: Locking mechanism for sliding doors (in Japanese)']],
    ['https://patents.google.com/patent/JPH1018663A/ja', ['JPH1018663A：錠前（1998）', 'JPH1018663A: Lock (1998, in Japanese)']],
    ['https://www.jsma.or.jp/Portals/0/images/useful/houreikijun/04_Crimeprevention(1207).pdf', ['日本サッシ協会：防犯建物部品', 'Japan Sash Manufacturers Association: Crime-prevention building parts (in Japanese)']],
    ['https://www.npa.go.jp/safetylife/seianki26/theme_b/b_c_3_main.html', ['警察庁：住まいる防犯110番（CPの基準）', 'National Police Agency of Japan: Sumairu Bohan 110, the CP standards (in Japanese)']],
    ['https://www.npa.go.jp/safetylife/seianki26/theme_b/b_b_1_main.html', ['警察庁：住まいる防犯110番（指定建物錠）', 'National Police Agency of Japan: Sumairu Bohan 110, designated building locks (in Japanese)']]
  ];

  // ---- The figures. Each has the id of its SVG, its name for saving
  // (data-figure) and the way to draw it. Texts passed to other modules
  // are already in the language of the page.

  // Cards 12 and 14: the states come from the rules in LatchCore
  // (deadlatch, strikeTest).
  const PINS = [['pressed', 'side'], ['pressed', 'handle'], ['free', 'side'], ['free', 'handle']];
  // The guard pin pressed: the door shut, the face of the strike holds it
  // in (the frame is drawn); free: the door open, nothing holds it in.
  // The tags: pushed at the bevel, the latch bolt is pushed in (押し込まれ
  // る); from the handle, it is pulled in (引き込まれる).
  const PIN_TEXT = {
    'pressed-side': { title: ['受座の面で押されている×斜面に沿って押し込む', 'Held in by the strike × push in along the bevel'], tag: ['動かない', 'Does not move'] },
    'pressed-handle': { title: ['受座の面で押されている×ハンドル', 'Held in by the strike × handle'], tag: ['引き込まれる（ハンドルからはいつでも開く）', 'Pulled in (the handle always opens it)'] },
    'free-side': { title: ['押されていない×斜面に沿って押し込む', 'Not held in × push in along the bevel'], tag: ['ガードピンといっしょに押し込まれる', 'Pushed in with the guard pin'] },
    'free-handle': { title: ['押されていない×ハンドル', 'Not held in × handle'], tag: ['ガードピンといっしょに引き込まれる', 'Pulled in with the guard pin'] }
  };
  const PIN_STATE = {
    pressed: ['扉を閉めた状態で、ガードピンは受座の面で押されています。', 'The door is shut, and the face of the strike holds the guard pin in. '],
    free: ['扉を開けた状態で、ガードピンは押されていません。', 'The door is open, and the guard pin is not held in. ']
  };
  const STRIKE_TEXT = {
    fit: ['合っている穴', 'Opening that fits'],
    large: ['大きすぎる穴', 'Opening too large'],
    offset: ['ずれている穴', 'Opening moved']
  };
  // The tags of card 14 (a push at the bevel): the bolt stays, or it is
  // pushed in.
  const MOVES = { still: ['動かない', 'Does not move'], moves: ['押し込まれる', 'Pushed in'] };
  // The tag on the latch bolt of a figure of cards 12 and 14. held: the
  // bevel is pushed and the latch bolt does not move (the one result that
  // the guard pin is for). Only that tag takes the tone that LatchSection
  // writes in the blue of LatchDiagrams.SAFE; its words say the result too.
  const latchTag = (text, held) => (held ? { text: text, at: 'latch', tone: 'safe' } : { text: text, at: 'latch' });
  // Beside the ring round the tip of the guard pin in card 14: the face of
  // the strike holds it in, or it has gone into the opening.
  const PIN_NOTE = { face: ['受座の面で止まる', 'At the strike face'], hole: ['穴に入った', 'In the opening'] };
  // In the line under the two figures of card 14 whose opening is wrong,
  // left of the result: what is wrong with it (so that the two differ on a
  // phone, where the edge of the opening hides under the ring).
  const CAUSE = { large: ['穴が広い', 'Wide opening'], offset: ['ガードピンの側へずれた', 'Moved toward the pin'] };

  // The lessons show still figures: no room is kept for an open door.
  function section(svg, c, o) {
    root.LatchSection.draw(svg, Object.assign({ lang: c.lang, frame: true, names: 'all', pick: null, travel: 0 }, o));
  }
  // One row of a section (an inswing door, shut, at the latch bolt), with
  // what is given changed.
  function row(o) {
    return Object.assign({ cut: 'latch', swing: 'in', mount: 'correct', gap: 0, latch: 1, deadbolt: 0, pin: 'none', strike: 'fit', marks: {} }, o);
  }
  function handingTitle(swing, hinge) {
    const example = swing === 'out' && hinge === 'right';
    return [(swing === 'out' ? '外開き' : '内開き') + '・' + (hinge === 'right' ? '右勝手' : '左勝手') + (example ? '（このツールの玄関の例）' : ''),
      (swing === 'out' ? 'Outward' : 'Inward') + ', ' + (hinge === 'right' ? 'right-hand' : 'left-hand') + (example ? ' (the front door of this tool)' : '')];
  }

  const FIGURES = {
    '01': [
      { id: 'learn-01-gate', name: 'fig-learn-01-gate', draw: (svg, c) => drawGate(svg, c) },
      { id: 'learn-01-door', name: 'fig-learn-01-door', draw: (svg, c) => drawDoorBolt(svg, c) }
    ],
    '02': [{ id: 'learn-02-edge', name: 'fig-learn-02-names', draw: (svg, c) => section(svg, c, {
      title: c.t(['扉の端と戸枠の断面（真上から）', 'The door edge and the frame, cut and seen from above']),
      desc: c.t(['外開きの扉を閉めた状態です。上の段はラッチボルト、下の段はデッドボルトの高さで切っています。', 'A closed outswing door. The upper row is cut at the latch bolt, the lower row at the deadbolt.']),
      view: 'edge',
      rows: [
        row({ title: c.t(['ラッチボルトの高さ', 'At the latch bolt']), cut: 'latch', swing: 'out', deadbolt: 1 }),
        row({ title: c.t(['デッドボルトの高さ', 'At the deadbolt']), cut: 'deadbolt', swing: 'out', deadbolt: 1 })
      ] }) }],
    '03': [['out', 'right'], ['out', 'left'], ['in', 'right'], ['in', 'left']].map(([swing, hinge]) => ({
      id: 'learn-03-' + swing + '-' + hinge, name: 'fig-learn-03-' + swing + '-' + hinge,
      draw: (svg, c) => root.LatchDoorTab.drawHanding(svg, {
        lang: c.lang, swing: swing, hinge: hinge, view: 'pull', turn: 0,
        title: c.t(handingTitle(swing, hinge)),
        desc: c.t(['引いて開ける側を下にした平面図です。', 'A plan with the pull side at the bottom.'])
      })
    })),
    '05': [{ id: 'learn-05-swing', name: 'fig-learn-05-bevel', draw: (svg, c) => section(svg, c, {
      title: c.t(['斜面の向き（上が内開き、下が外開き）', 'Which way the bevel faces (inswing above, outswing below)']),
      desc: c.t(['どちらの扉も、斜面は扉が閉まるときに進む側を向いています。', 'On both doors the bevel faces the way the door moves as it closes.']),
      view: 'edge',
      rows: [
        row({ title: c.t(['内開き', 'Opens inward']), swing: 'in', marks: { closing: true } }),
        row({ title: c.t(['外開き', 'Opens outward']), swing: 'out', marks: { closing: true } })
      ] }) }],
    '06': [{ id: 'learn-06-states', name: 'fig-learn-06-states', draw: (svg, c) => root.LatchDeadboltTab.drawStates(svg, {
      lang: c.lang, current: null,
      title: c.t(['玄関錠の3つの状態', 'Three states of a front door lock']),
      desc: c.t(['扉が開いた状態・仮締まり・本締まりと、その間の操作を示す状態図です。', 'A state diagram of door open, latched and deadbolted, with the operations between them.'])
    }) }],
    // The title of each figure is the heading above it; the figure only
    // reads it aloud.
    '07': ['straight', 'hook'].map((bolt, i) => ({
      id: 'learn-07-' + bolt, name: 'fig-learn-07-' + bolt,
      // As card 2 of 「鎌デッドボルト」 after the pull: the door, the frame and
      // the strike are named (the names of the parts in the door would meet
      // the words of the pull).
      draw: (svg, c) => root.LatchHookTab.drawSide(svg, {
        lang: c.lang, bolt: bolt, door: 'sliding', thrown: 1, gap: C.HOOK.pull, names: 'few',
        title: UI.plain(c.t(TEXT.pair[i])),
        desc: c.t(bolt === 'hook' ? ['戸を開ける向きに引くと、鎌は受座の裏に引っかかり、戸が止まります。', 'Pulled the way it opens, the door stops: the hook catches behind the strike.'] : ['戸を開ける向きに引くと、まっすぐなボルトは受座から抜けます。', 'Pulled the way it opens, the door takes the straight bolt out of the strike.'])
      })
    })),
    '08': [{ id: 'learn-08-plan', name: 'fig-learn-08-sliding', draw: (svg, c) => root.LatchHookTab.drawPlan(svg, {
      lang: c.lang, view: 'whole', bolt: 'hook', lock: null, slide: 0, apart: 0,
      title: c.t(['引違い戸を上から見た図', 'Bypass sliding doors seen from above']),
      desc: c.t(['召し合わせの召合錠と、両端の引手錠の場所を示します。', 'Shows where the meeting-stile lock and the edge locks near the pulls are.'])
    }) }],
    '09': [{ id: 'learn-09-faces', name: 'fig-learn-09-toilet', draw: (svg, c) => root.LatchToiletTab.drawFaces(svg, {
      lang: c.lang, side: 'both', privacy: 'occupied', release: 'both', close: false,
      title: c.t(['トイレの錠の外側と内側', 'The outside and the inside of a toilet lock']),
      desc: c.t(['外側にはハンドル、表示、非常解錠の溝とボタン、内側にはハンドルと表示錠のつまみがあります。', 'Outside: the handle, the indicator and the emergency release (a slot and a button). Inside: the handle and the thumbturn of the privacy lock.'])
    }) }],
    '10': [{ id: 'learn-10-push', name: 'fig-learn-10-push', draw: (svg, c) => section(svg, c, {
      title: c.t(['斜面に力がかかる（内開きの扉）', 'A force on the bevel (inswing door)']),
      desc: c.t(['閉まった内開きの扉です。扉の端に沿って隙間にある板の端が、室外側を向いた斜面に当たっています。', 'A closed inswing door. A thin plate in the gap lies along the door edge, and its end rests on the bevel, which faces the outside.']),
      view: 'latch',
      rows: [row({ title: c.t(['内開きの扉（閉めた状態）', 'Inswing door (closed)']), marks: { force: 'side' } })]
    }) }],
    // 11: the door open, so nothing holds the guard pin in: it is out, its
    // tip level with the tip of the latch bolt.
    '11': [{ id: 'learn-11-pin', name: 'fig-learn-11-guard-pin', draw: (svg, c) => section(svg, c, {
      title: c.t(['デッドラッチのガードピン（内開きの扉を開けた状態）', 'The guard pin of a deadlatch (inswing door, open)']),
      desc: c.t(['内開きの扉を開けた状態です。ラッチボルトの平らな側の脇にガードピンがあります。ガードピンは出ていて、先端はラッチボルトの先端の位置にあります。斜面は室外側を向いています。', 'An inswing door, open. The guard pin is beside the flat side of the latch bolt; it is out, and its tip is level with the tip of the latch bolt. The bevel faces the outside.']),
      view: 'case', frame: false,
      rows: [row({ title: c.t(['内開きの扉を開けた状態', 'Inswing door, open']), pin: 'free' })]
    }) }],
    // 12: held in, the door is shut in its frame (the latch bolt in the
    // opening of the strike, the face of the strike against the guard pin);
    // not held in, the door is open (no frame).
    '12': PINS.map(([pin, force], idx) => ({
      id: 'learn-12-' + pin + '-' + force, name: 'fig-learn-12-' + pin + '-' + force,
      draw: (svg, c) => {
        const text = PIN_TEXT[pin + '-' + force], result = C.deadlatch(pin, force);
        section(svg, c, {
          title: c.t(text.title),
          desc: c.t(['デッドラッチの4通りの1つです。', 'One of the four cases of a deadlatch. ']) + c.t(PIN_STATE[pin]) +
            (force === 'side' ? c.t(['扉の端に沿った板が、斜面を押しています。', 'A thin plate along the door edge pushes the bevel. ']) : '') + c.t(['結果：', 'Result: ']) + c.t(text.tag),
          // The parts are named in the first figure only; the guard pin, the
          // theme, stays named in all four.
          view: 'case', frame: pin === 'pressed', names: idx === 0 ? 'all' : 'pin',
          // The titles of all four: where one is too long for one line, the
          // four figures break theirs after the × alike and stay level.
          titleSet: PINS.map(p => c.t(PIN_TEXT[p[0] + '-' + p[1]].title)),
          rows: [row({
            title: c.t(text.title), pin: pin, latch: result.latchMoves ? 0 : 1, pinMoves: result.pinMoves,
            marks: Object.assign(force === 'side' ? { force: 'side' } : { link: { from: 'spindle', active: true, move: 'in' } },
              // The one case that holds against the push: its tag in blue.
              { tags: [latchTag(c.t(text.tag), force === 'side' && !result.latchMoves)] })
          })]
        });
      }
    })),
    '14': C.STRIKES.map(strike => ({
      id: 'learn-14-' + strike, name: 'fig-learn-14-' + strike,
      draw: (svg, c) => {
        const test = C.strikeTest(strike);
        const tag = c.t(test.latchMoves ? MOVES.moves : MOVES.still);
        section(svg, c, {
          title: c.t(STRIKE_TEXT[strike]),
          desc: c.t(['内開きの扉を閉めた状態です。扉の端に沿った板が、斜面を押しています。結果：', 'A closed inswing door. A thin plate along the door edge pushes the bevel. Result: ']) + tag,
          view: 'latch',
          // The names of the parts in the first figure only: the other two
          // keep what differs (the ring and its words, the arrows, the tags).
          names: strike === 'fit' ? 'all' : 'none',
          rows: [row({ title: c.t(STRIKE_TEXT[strike]), pin: test.pin, strike: strike, marks: { force: 'side',
            pinNote: c.t(test.pin === 'pressed' ? PIN_NOTE.face : PIN_NOTE.hole), move: test.latchMoves ? 'in' : null, tags: [latchTag(tag, !test.latchMoves)],
            cause: CAUSE[strike] ? c.t(CAUSE[strike]) : null } })]
        });
      }
    })),
    '15': [{ id: 'learn-15-stop', name: 'fig-learn-15-door-stop', draw: (svg, c) => section(svg, c, {
      title: c.t(['戸当たりが隙間を覆う（内開きの扉）', 'The door stop covers the gap (inswing door)']),
      desc: c.t(['室外側に立つ人の視線は戸当たりでさえぎられ、扉の端の隙間とラッチボルトは見えにくくなります。', 'The door stop blocks the view of a person outside, so the gap at the door edge and the latch bolt are hard to see.']),
      view: 'edge',
      rows: [row({ title: c.t(['内開きの扉（閉めた状態）', 'Inswing door (closed)']), marks: { viewer: true } })]
    }) }]
  };
  // Cards with several figures put them in a grid with this id.
  const GRIDS = { '01': 'learn-grid-01', '03': 'learn-grid-03', '12': 'learn-grid-12', '14': 'learn-grid-14' };

  // The scenes of this tab: theory-01 to theory-21 open a card; these open
  // a card and mark one of its figures, or its grid of figures.
  const SCENES = {
    'deadlatch-four': { card: '12', target: 'learn-grid-12' },
    'deadlatch-pressed-push': { card: '12', target: 'learn-12-pressed-side' },
    'strike-three': { card: '14', target: 'learn-grid-14' },
    'strike-fit-push': { card: '14', target: 'learn-14-fit' },
    'strike-large-push': { card: '14', target: 'learn-14-large' },
    'strike-offset-push': { card: '14', target: 'learn-14-offset' },
    'door-stop': { card: '15', target: 'learn-15-stop' }
  };

  // The cards of the tabs that show what a lesson card says, by their
  // scenes: [scene, tab, number of the card in its tab]. A line under the
  // text of the lesson card links to them (動かして確かめる), and the card
  // that opens shows the way back to the lesson card.
  const TRY = {
    '03': [['handing-out-right', 'door', 4], ['handing-out-right-other-side', 'door', 5]],
    '04': [['latch-closed', 'latch', 3], ['deadbolted-handle', 'deadbolt', 4]],
    '05': [['swing-compare', 'latch', 5], ['latch-reversed', 'latch', 6]],
    '06': [['thumbturn-deadbolted', 'deadbolt', 3], ['key-correct', 'deadbolt', 5]],
    '07': [['hook-sliding-pull', 'hook', 2], ['hook-meeting-pull-apart', 'hook', 5], ['hook-pry-out', 'hook', 6]],
    '08': [['hook-names-meeting', 'hook', 3]],
    '09': [['privacy-locked', 'toilet', 2], ['emergency-groove', 'toilet', 3]],
    '10': [['push-inswing', 'toilet', 5], ['two-ways-push', 'toilet', 6]]
  };
  function tabCardLink(item, c) {
    const tab = C.TABS.find(t => t.id === item[1]);
    return UI.scene(item[0], UI.fill(c.t(TEXT.tabCard), { T: UI.plain(c.t([tab.ja, tab.en])), N: item[2] }));
  }

  // ---- State, not saved. back: the card that shows the way back to the
  // quiz ({ card, question, results }), to another tab ({ card, tab }),
  // to another lesson card ({ card, lesson }) or to the list of key points
  // or the menu ({ card, list: 'points'|'menu' }), or null. more: the folds
  // of the cards that are open, points: the fold of the key points (both
  // kept through a change of language).
  const state = { back: null, more: {}, points: false };
  let ctx = null, drawn = false;

  // ---- Markup.

  const para = (value, c, cls) => '<p class="' + (cls || 'lead') + '">' + UI.html(c.t(value)) + '</p>';
  const head4 = (value, c) => '<h4 class="learn-sub">' + UI.html(c.t(value)) + '</h4>';
  function backLabel(c) {
    if (!state.back) return '';
    if (state.back.list) return c.t(state.back.list === 'menu' ? TEXT.backMenu : TEXT.backPoints);
    if (state.back.lesson) return UI.fill(c.t(TEXT.backLesson), { N: state.back.lesson });
    if (state.back.tab) {
      const tab = C.TABS.find(t => t.id === state.back.tab);
      return UI.fill(c.t(TEXT.backTab), { T: UI.plain(c.t([tab.ja, tab.en])) });
    }
    return state.back.results ? c.t(TEXT.backResults) : UI.fill(c.t(TEXT.back), { N: state.back.question });
  }
  // Where the way back goes, as the name after # in the address (it
  // opens the same place when opened in a new tab or copied): the lesson
  // card, the tab or the quiz.
  function backTarget() {
    if (!state.back || state.back.list) return 'learn';
    if (state.back.lesson) return 'theory-' + state.back.lesson;
    if (state.back.tab) return state.back.tab;
    return 'quiz';
  }
  function backLink(card, c) {
    const on = Boolean(state.back && state.back.card === card.n);
    return '<a href="#' + (on ? backTarget() : 'learn') + '" class="learn-back" id="card-theory-' + card.n + '-back"' + (on ? '' : ' hidden') + '>' + UI.esc(on ? backLabel(c) : '') + '</a>';
  }
  // The line under the text that links to the cards of the tabs (TRY).
  function tryLine(card, c) {
    const list = TRY[card.n];
    if (!list) return '';
    return '<p class="learn-try">' + UI.html(c.t(TEXT.tryIt) + list.map(item => tabCardLink(item, c)).join(c.t(TEXT.tryJoin))) + '</p>';
  }
  function figures(card, c) {
    const list = FIGURES[card.n];
    if (!list) return '';
    if (card.n === '07') {
      return UI.pair(list.map((f, i) => ({ title: TEXT.pair[i], stage: UI.stage({ id: f.id, figure: f.name }) })), c, 'learn-pair');
    }
    // Card 09 draws the outside above the inside (a tall figure).
    const stages = list.map(f => UI.stage({ id: f.id, figure: f.name, cls: card.n === '09' ? 'learn-stage learn-stage-tall' : 'learn-stage' }));
    if (stages.length === 1) return stages[0];
    return '<div class="learn-grid learn-grid-' + stages.length + '" id="' + GRIDS[card.n] + '">' + UI.stageGrid(stages) + '</div>';
  }
  // A table that compares groups (locks, cases) on the same points, in two
  // forms of which the style sheet shows one: on a phone it is read group
  // by group (a heading row for each group, then its points); on a wide
  // screen the points are the rows and the groups the columns, so that one
  // point can be compared across the groups on one line.
  function compareTable(spec, c) {
    const stack = '<div class="table-wrap learn-compare-stack"><table class="card-table learn-compare"><caption>' + UI.html(c.t(spec.caption)) + '</caption>' +
      spec.groups.map(group => '<tbody><tr><th colspan="2" scope="rowgroup">' + UI.html(c.t(group.name)) + '</th></tr>' +
        group.rows.map(r => '<tr><th scope="row">' + UI.html(c.t(r[0])) + '</th><td>' + UI.html(c.t(r[1])) + '</td></tr>').join('') + '</tbody>').join('') +
      '</table></div>';
    const wide = '<div class="table-wrap learn-compare-wide"><table class="card-table learn-compare-grid"><caption>' + UI.html(c.t(spec.caption)) + '</caption>' +
      '<thead><tr><td></td>' + spec.groups.map(group => '<th scope="col">' + UI.html(c.t(group.name)) + '</th>').join('') + '</tr></thead><tbody>' +
      spec.groups[0].rows.map((r, i) => '<tr><th scope="row">' + UI.html(c.t(r[0])) + '</th>' +
        spec.groups.map(group => '<td>' + UI.html(c.t(group.rows[i][1])) + '</td>').join('') + '</tr>').join('') +
      '</tbody></table></div>';
    return stack + wide;
  }
  function plainTable(spec, c) {
    return UI.table({
      caption: c.t(spec.caption),
      head: spec.head ? spec.head.map(h => c.t(h)) : null,
      rows: spec.rows.map(r => r.map(cell => c.t(cell)))
    }, c);
  }
  function links(ids, c) {
    return '<ul class="learn-links">' + ids.map(id => '<li>' + UI.external(toolUrl(id, c), TOOLS[id].label, c) + '</li>').join('') + '</ul>';
  }
  // Card 20: one small block for each kind of lock (its name, the shape
  // of its key, what happens inside), with the tool that shows it.
  function locks(list, c) {
    return '<ul class="learn-locks">' + list.map(lock =>
      '<li class="learn-lock" id="learn-lock-' + lock.tool + '"><h4 class="learn-lock-name">' + UI.html(c.t(lock.name)) + '</h4>' +
      '<dl class="learn-lock-facts"><div><dt>' + UI.html(c.t(TEXT.lockKey)) + '</dt><dd>' + UI.html(c.t(lock.key)) + '</dd></div>' +
      '<div><dt>' + UI.html(c.t(TEXT.lockInside)) + '</dt><dd>' + UI.html(c.t(lock.inside)) + '</dd></div>' +
      (lock.names ? '<div><dt>' + UI.html(c.t(TEXT.lockNames)) + '</dt><dd>' + UI.html(c.t(lock.names)) + '</dd></div>' : '') + '</dl>' +
      UI.external(toolUrl(lock.tool, c), lockLabel(lock.tool, c), c, { cls: 'learn-lock-link' }) + '</li>').join('') + '</ul>';
  }
  // The words of a button of card 20 (「Day135 Wafer Tumbler Explorerで確か
  // める」): in Japanese the last word of the name and で確かめる never break
  // apart, so that a narrow button breaks between the words of the name.
  function lockLabel(tool, c) {
    const name = TOOLS[tool].name;
    if (c.en) return UI.fill(c.t(TEXT.lockOpen), { T: name });
    const cut = name.lastIndexOf(' ');
    return name.slice(0, cut + 1) + UI.nw(UI.fill(c.t(TEXT.lockOpen), { T: name.slice(cut + 1) }));
  }
  function sources(c) {
    return head4(TEXT.sourcesHead, c) + '<ul class="learn-refs"><li><span class="learn-book">' + UI.html(c.t(BOOK)) + '</span></li>' +
      SOURCES.map(s => '<li>' + UI.external(s[0], s[1], c, { cite: true }) + '</li>').join('') + '</ul>';
  }
  // The key point of a card, in one bold line.
  function point(card, c) {
    return card.point ? '<p class="learn-point"><b class="learn-point-label">' + UI.esc(c.t(TEXT.point)) + '</b>' + UI.html(c.t(card.point)) + '</p>' : '';
  }
  // What adds to the text, folded (closed at first). see: the cards of the
  // tabs with a table of the same, as a line at its end (表で確かめる).
  function more(card, c) {
    if (!card.more) return '';
    const id = 'learn-more-' + card.n;
    const see = card.more.see ? '<p class="learn-see">' + UI.html(c.t(TEXT.seeIt) + card.more.see.map(item => tabCardLink(item, c)).join(c.t(TEXT.tryJoin))) + '</p>' : '';
    return '<details class="learn-more" id="' + id + '"' + (state.more[card.n] ? ' open' : '') + '><summary id="' + id + '-summary">' + UI.html(c.t(card.more.summary)) + '</summary>' +
      '<div class="learn-more-body">' + card.more.paras.map(v => para(v, c)).join('') + see + '</div></details>';
  }
  function body(card, c) {
    let out = backLink(card, c) + point(card, c) + card.paras.map(v => para(v, c)).join('') + more(card, c) + tryLine(card, c);
    if (card.list) out += UI.list(card.list.map(v => c.t(v)), c, 'learn-list');
    if (card.after) out += card.after.map(v => para(v, c)).join('');
    out += figures(card, c);
    if (card.table) out += plainTable(card.table, c);
    if (card.compare) out += compareTable(card.compare, c);
    if (card.warning) out += '<p class="learn-warning">' + UI.html(c.t(card.warning)) + '</p>';
    if (card.locks) out += locks(card.locks, c);
    if (card.simplified) out += head4(TEXT.simplifiedHead, c) + UI.list(card.simplified.map(v => c.t(v)), c, 'learn-list');
    if (card.links) out += links(card.links, c);
    if (card.sources) out += sources(c);
    return out;
  }
  function cardMarkup(card, c) {
    const markup = UI.card({ id: 'card-theory-' + card.n, num: card.n, title: card.title, figure: body(card, c), notes: card.notes, foot: card.foot, cls: 'learn-card' }, c);
    // Card 08: under its note on how the hook is drawn from above, the two
    // small frames of card 3 of 「鎌デッドボルト」 (as it really is, as drawn
    // here). Not a .stage: the figure of the scenes of card 08 stays the
    // plan of the doors.
    return card.n === '08' ? markup.replace(/<\/article>$/, TURNED_FIG + '</article>') : markup;
  }
  const TURNED_FIG = '<div class="hook-turned-fig"><svg id="learn-08-turned" class="figure" data-figure="fig-learn-08-turned" role="img" focusable="false"></svg></div>';
  // The chapters with their cards.
  function chapters() {
    let first = 0;
    return TEXT.chapters.map((chapter, i) => {
      const cards = CARDS.slice(first, first + chapter.cards);
      first += chapter.cards;
      return { id: 'learn-g' + (i + 1), num: i + 1, title: chapter.title, part: chapter.part, cards: cards };
    });
  }
  // 「01〜03：扉と戸枠」, or one number for a chapter of one card.
  function menuLabel(chapter, c) {
    const a = chapter.cards[0].n, b = chapter.cards[chapter.cards.length - 1].n;
    return (a === b ? a : a + c.t(['〜', '–']) + b) + c.t(['：', ': ']) + UI.plain(c.t(chapter.title));
  }

  // The key points of cards 01 to 20, folded under the menu: each line is
  // the number and the title of a card (a link to it) and its key point.
  // In two lists under the names of the parts: read first (01 to 10),
  // and to learn more (11 to 20).
  function pointsFold(c) {
    const item = card =>
      '<li><a href="#theory-' + card.n + '" class="learn-points-link" id="learn-points-' + card.n + '" data-card="' + card.n + '">' +
      '<span class="learn-points-num">' + UI.esc(c.t(TEXT.pointsCard)) + card.n + '</span><span class="learn-points-title">' + UI.html(c.t(card.title)) + '</span></a>' +
      '<p class="learn-points-text">' + UI.html(c.t(card.point)) + '</p></li>';
    const all = CARDS.filter(card => card.point), first = all.filter(card => partOf(card.n) === 'first'), more = all.filter(card => partOf(card.n) === 'more');
    return '<details class="learn-points" id="learn-points"' + (state.points ? ' open' : '') + '><summary id="learn-points-summary">' + UI.html(c.t(TEXT.points)) + '</summary>' +
      '<p class="learn-points-part" id="learn-points-first">' + UI.html(c.t(TEXT.parts.first)) + '</p><ol class="learn-points-list">' + first.map(item).join('') + '</ol>' +
      '<p class="learn-points-part" id="learn-points-more">' + UI.html(c.t(TEXT.parts.morePoints)) + '</p><ol class="learn-points-list" start="' + Number(more[0].n) + '">' + more.map(item).join('') + '</ol></details>';
  }
  // The part a card is in, by the chapter that holds it.
  function partOf(n) {
    const chapter = chapters().find(ch => ch.cards.some(card => card.n === n));
    return chapter ? chapter.part : null;
  }

  function panel(c) {
    const list = chapters();
    // The chapters in the menu under the names of the two parts.
    const options = part => '<optgroup label="' + UI.esc(UI.plain(c.t(TEXT.parts[part]))) + '">' +
      list.filter(chapter => chapter.part === part).map(chapter => '<option value="' + chapter.num + '">' + UI.esc(menuLabel(chapter, c)) + '</option>').join('') + '</optgroup>';
    // Under the guide, the menu of chapters only (the tab of the quiz is in
    // sight above; the way on to it ends the tab).
    const nav = '<div class="learn-nav" id="learn-nav">' +
      '<span class="learn-menu-row"><select id="learn-menu" class="learn-menu" aria-label="' + UI.esc(c.t(TEXT.menu)) + '"><option value="" disabled selected>' + UI.esc(c.t(TEXT.menu)) + '</option>' +
      options('first') + options('more') + '</select>' +
      '<button type="button" id="learn-menu-go" class="learn-menu-go">' + UI.esc(c.t(TEXT.menuGo)) + '</button></span></div>';
    // Over the first chapter of each part, the name of the part.
    const partLine = chapter => list.find(ch => ch.part === chapter.part) === chapter
      ? '<p class="learn-part" id="learn-part-' + chapter.part + '">' + UI.html(c.t(TEXT.parts[chapter.part])) + '</p>' : '';
    // The tab ends with the way on to the quiz.
    const next = '<div class="learn-next"><a href="#quiz" class="learn-quiz-link" id="learn-quiz-next">' + UI.html(c.t(TEXT.quizLink)) + '</a></div>';
    return UI.guide(TEXT.guide, c) + nav + '<p class="note learn-points-hint" id="learn-points-hint">' + UI.html(c.t(TEXT.pointsHint)) + '</p>' + pointsFold(c) +
      list.map(chapter => partLine(chapter) + UI.group({ id: chapter.id, num: chapter.num, title: chapter.title,
        body: chapter.cards.map(card => cardMarkup(card, c)).join('') + '<a href="#learn" class="learn-top" id="learn-top-' + chapter.num + '">' + UI.esc(c.t(TEXT.toMenu)) + '</a>' }, c)).join('') + next;
  }

  function bind(c) {
    ctx = c;
    drawn = false;
    // The menu moves the focus to the heading of a chapter.
    chapters().forEach(chapter => c.$(chapter.id + '-head').setAttribute('tabindex', '-1'));
    c.$('learn-quiz-next').addEventListener('click', event => { event.preventDefault(); ctx.go('quiz'); });
    // The menu: choosing a chapter moves nothing (on a closed menu, the
    // arrow keys change the choice, and each change would move the focus).
    // 移動, or Enter on the menu, then brings the heading of the chapter
    // under the tabs as a link does: a step in the history (the browser's
    // back button returns to the menu), the address names the first card
    // of the chapter, and that card shows 「← 目次に戻る」.
    const goChapter = () => {
      const num = Number(ctx.$('learn-menu').value);
      if (!(num >= 1 && num <= TEXT.chapters.length)) { ctx.$('learn-menu').focus(); return; }
      ctx.follow('learn', { chapter: num, list: 'menu' }, { id: 'learn-menu' });
    };
    c.$('learn-menu-go').addEventListener('click', goChapter);
    c.$('learn-menu').addEventListener('keydown', event => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      goChapter();
    });
    // 「目次へ戻る」 at the end of a chapter: the menu comes back into view
    // and takes the focus.
    chapters().forEach(chapter => c.$('learn-top-' + chapter.num).addEventListener('click', event => {
      event.preventDefault();
      ctx.$('learn-nav').scrollIntoView({ block: 'start' });
      ctx.$('learn-menu').focus({ preventScroll: true });
      ctx.mark('learn');
    }));
    CARDS.filter(card => card.more).forEach(card => UI.trackFold(c, 'learn-more-' + card.n, open => { state.more[card.n] = open; }));
    // The list of key points: a link brings its card under the tabs and
    // gives its heading the focus, with a step in the history as a link in
    // the text (the card shows 「← 要点の一覧に戻る」; going back gives the
    // focus to the link again). With a key held, the browser opens it.
    UI.trackFold(c, 'learn-points', open => { state.points = open; });
    CARDS.filter(card => card.point).forEach(card => c.$('learn-points-' + card.n).addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      ctx.follow('learn', { card: card.n, list: 'points' }, { id: 'learn-points-' + card.n });
    }));
    CARDS.forEach(card => {
      c.$('card-theory-' + card.n + '-back').addEventListener('click', event => {
        event.preventDefault();
        const back = state.back;
        state.back = null;
        renderBack();
        // Back in the history when the card was opened by the link (the
        // page returns to where the link was), else to the tab.
        if (back && back.lesson) ctx.back('learn', { card: back.lesson });
        else if (back && back.list) ctx.back('learn', { toList: back.list, card: back.card });
        else if (back && back.tab) ctx.back(back.tab, {});
        else ctx.back('quiz', back ? { question: back.question, results: back.results } : {});
      });
    });
  }
  // Draw every figure (once after each build of the page). A figure that
  // fails is reported and left as a frame; the others are still drawn.
  function draw(c) {
    Object.keys(FIGURES).forEach(n => FIGURES[n].forEach(f => {
      const svg = c.$(f.id);
      if (!svg) return;
      try { f.draw(svg, c); } catch (error) {
        root.console.error('[learn] ' + f.id, error);
        D.placeholder(svg, { lang: c.lang });
      }
    }));
    // The two small frames under the note of card 08 (drawn by the tab of
    // the hook bolt, as in its card 3).
    const turned = c.$('learn-08-turned');
    if (turned) {
      try { root.LatchHookTab.drawTurned(turned, { lang: c.lang }); } catch (error) {
        root.console.error('[learn] learn-08-turned', error);
        D.placeholder(turned, { lang: c.lang });
      }
    }
  }
  function show(c) {
    ctx = c || ctx;
    if (drawn || !ctx) return;
    drawn = true;
    draw(ctx);
  }
  function stop() {}

  function renderBack() {
    if (!ctx) return;
    CARDS.forEach(card => {
      const link = ctx.$('card-theory-' + card.n + '-back');
      if (!link) return;
      const on = Boolean(state.back && state.back.card === card.n);
      link.hidden = !on;
      link.setAttribute('href', '#' + (on ? backTarget() : 'learn'));
      UI.setText(link, on ? backLabel(ctx) : '');
    });
  }
  // The number of a card from 'theory-05', 'card-theory-05' or '05'.
  function cardNumber(value) {
    const m = String(value || '').match(/(\d{1,2})$/);
    if (!m) return null;
    const n = pad(Number(m[1]));
    return CARDS.some(card => card.n === n) ? n : null;
  }
  // ctx.follow('learn', { card, back, results }) from the quiz, or
  // { card, from } from a link in the text of another tab ({ card, from:
  // 'learn', at: the card with the link } from another lesson card).
  // { chapter, list: 'menu' } from the menu (the heading of the chapter
  // under the tabs), { card, list: 'points' } from the list of key points,
  // and { toList, card } to go back to either list without a step in the
  // history to go back to (the address opened the card).
  function reveal(opts, c) {
    ctx = c || ctx;
    show(ctx);
    const o = opts || {};
    const chapter = Number(o.chapter), byChapter = Number.isInteger(chapter) && chapter >= 1 && chapter <= TEXT.chapters.length;
    const n = byChapter ? chapters()[chapter - 1].cards[0].n : cardNumber(o.card);
    if (o.toList === 'menu' || o.toList === 'points') return toList(o.toList, n);
    if (!n) return null;
    const question = Number(o.back);
    if (Number.isInteger(question) && question >= 1) state.back = { card: n, question: question, results: Boolean(o.results) };
    else if (o.list === 'menu' || o.list === 'points') state.back = { card: n, list: o.list };
    else if (C.TAB_IDS.indexOf(o.from) >= 0 && o.from !== 'learn') state.back = { card: n, tab: o.from };
    else if (o.from === 'learn' && cardNumber(o.at) && cardNumber(o.at) !== n) state.back = { card: n, lesson: cardNumber(o.at) };
    else state.back = null;
    renderBack();
    if (byChapter) return { card: 'learn-g' + chapter, focus: 'learn-g' + chapter + '-head', hash: 'theory-' + n };
    return { card: 'card-theory-' + n, hash: 'theory-' + n };
  }
  // Back to the menu (it takes the focus) or to the list of key points
  // (opened, the link of the card taking the focus).
  function toList(list, n) {
    if (list === 'menu') return { card: 'learn-nav', focus: 'learn-menu', hash: 'learn' };
    state.points = true;
    const fold = ctx.$('learn-points');
    if (fold) fold.open = true;
    return { card: 'learn-points', focus: n && ctx.$('learn-points-' + n) ? 'learn-points-' + n : 'learn-points-summary', hash: 'learn' };
  }
  // Open a scene: a card, and for the figure scenes also the figure.
  // from: { lesson } when a link on another lesson card opened the scene
  // (the card then shows 「← 座学NNに戻る」).
  function scene(name, c, from) {
    ctx = c || ctx;
    show(ctx);
    clearBack();
    const known = Object.prototype.hasOwnProperty.call(SCENES, name);
    const n = known ? SCENES[name].card : /^theory-\d\d$/.test(String(name)) ? cardNumber(name) : null;
    if (!n) return null;
    const lesson = from && cardNumber(from.lesson);
    if (lesson && lesson !== n) { state.back = { card: n, lesson: lesson }; renderBack(); }
    // The figure itself is put in sight (and a single one takes the focus).
    return known ? { card: 'card-theory-' + n, target: SCENES[name].target, figure: true } : { card: 'card-theory-' + n };
  }
  // The quiz clears the way back when it moves on to another question.
  function clearBack() {
    if (!state.back) return;
    state.back = null;
    renderBack();
  }

  // ---- The two figures of card 01, drawn here.

  const INK = D.INK, M = D.MATERIALS, SIZE = 16;
  // A name with a leader line that starts at the end of the text nearest
  // to the part (side: 'right' or 'left' of the text, or 'below').
  function name(parent, o) {
    const w = D.measure(o.text, SIZE);
    const left = o.anchor === 'end' ? o.x - w : o.anchor === 'middle' ? o.x - w / 2 : o.x;
    const from = o.side === 'right' ? [left + w + 4, o.y - SIZE * 0.35]
      : o.side === 'left' ? [left - 4, o.y - SIZE * 0.35]
        : o.side === 'top' ? [left + w / 2, o.y - SIZE - 2] : null;
    return D.label(parent, { x: o.x, y: o.y, text: o.text, anchor: o.anchor, size: SIZE, from: from, to: from ? o.to : null, part: o.part });
  }
  // A gate and its post from the front; the bolt slides through brackets
  // across the boundary between them.
  function drawGate(svg, c) {
    const T = TEXT.gate;
    D.reset(svg, { w: 360, h: 290, title: c.t(T.title), desc: c.t(T.desc) });
    const grain = D.pattern(svg, 'grain'), hatch = D.pattern(svg, 'hatch');
    D.text(svg, 16, 30, c.t(T.title), { 'font-size': 18, 'data-part': 'title' });
    D.line(svg, 12, 252, 348, 252, { 'stroke-width': 2, 'data-part': 'ground' });
    const gate = D.g(svg, { 'data-part': 'gate' });
    D.rect(gate, 30, 62, 204, 186, { fill: grain });
    [81, 132, 183].forEach(x => D.line(gate, x, 62, x, 248, { stroke: '#8d969b', 'stroke-width': 1 }));
    D.rect(svg, 244, 42, 48, 210, { fill: hatch, 'data-part': 'post' });
    D.rect(svg, 140, 143, 146, 20, { fill: M.deadbolt.fill, stroke: M.deadbolt.edge, 'data-part': 'bolt' });
    [150, 198, 258].forEach(x => D.rect(svg, x, 135, 16, 36, { fill: M.faceplate.fill, stroke: INK, rx: 2, 'data-part': 'bracket' }));
    name(svg, { x: 48, y: 110, text: c.t(T.door), part: 'gate' });
    name(svg, { x: 268, y: 34, text: c.t(T.post), anchor: 'middle', part: 'post' });
    name(svg, { x: 40, y: 220, text: c.t(T.bolt), side: 'right', to: [182, 163], part: 'bolt' });
    name(svg, { x: 239, y: 280, text: c.t(T.boundary), anchor: 'middle', side: 'top', to: [239, 200], part: 'boundary' });
    return svg;
  }
  // The edge of a front door and the frame, cut and seen from above (an
  // outswing door, shut): a deadbolt crosses the boundary into the strike.
  function drawDoorBolt(svg, c) {
    const T = TEXT.doorBolt;
    D.reset(svg, { w: 360, h: 290, title: c.t(T.title), desc: c.t(T.desc) });
    const wood = D.pattern(svg, 'wood'), hatch = D.pattern(svg, 'hatch'), stop = D.pattern(svg, 'stop');
    D.text(svg, 16, 30, c.t(T.title), { 'font-size': 17, 'data-part': 'title' });
    D.text(svg, 16, 62, c.t(T.outside), { 'font-size': SIZE, 'data-part': 'outside', 'data-side': 'outside' });
    D.text(svg, 16, 276, c.t(T.room), { 'font-size': SIZE, 'data-part': 'room', 'data-side': 'room' });
    D.path(svg, 'M 218 88 H 340 V 188 H 218 V 150 H 262 V 126 H 218 Z', { fill: hatch, 'data-part': 'frame' });
    D.rect(svg, 196, 168, 22, 20, { fill: stop, 'data-part': 'door-stop', 'data-side': 'room' });
    D.rect(svg, 24, 108, 182, 60, { fill: wood, 'data-part': 'door' });
    D.line(svg, 206, 110, 206, 166, { stroke: M.plate.fill, 'stroke-width': 5, 'data-part': 'faceplate' });
    D.line(svg, 221, 96, 221, 126, { stroke: M.plate.fill, 'stroke-width': 5, 'data-part': 'strike' });
    D.line(svg, 221, 150, 221, 180, { stroke: M.plate.fill, 'stroke-width': 5, 'data-part': 'strike' });
    D.rect(svg, 150, 128, 104, 20, { fill: M.deadbolt.fill, stroke: M.deadbolt.edge, 'data-part': 'bolt' });
    name(svg, { x: 52, y: 144, text: c.t(T.door), part: 'door' });
    name(svg, { x: 300, y: 80, text: c.t(T.frame), anchor: 'middle', part: 'frame' });
    name(svg, { x: 168, y: 76, text: c.t(T.strike), anchor: 'end', side: 'right', to: [221, 104], part: 'strike' });
    name(svg, { x: 40, y: 232, text: c.t(T.bolt), side: 'right', to: [186, 148], part: 'bolt' });
    name(svg, { x: 266, y: 236, text: c.t(T.boundary), side: 'left', to: [212, 158], part: 'boundary' });
    return svg;
  }

  return Object.freeze(C.register({
    id: 'learn', TEXT: TEXT, CARDS: CARDS, FIGURES: FIGURES, SCENES: SCENES, TOOLS: TOOLS, SOURCES: SOURCES, BOOK: BOOK,
    panel: panel, bind: bind, show: show, stop: stop, scene: scene, reveal: reveal, clearBack: clearBack,
    drawGate: drawGate, drawDoorBolt: drawDoorBolt
  }));
}));
