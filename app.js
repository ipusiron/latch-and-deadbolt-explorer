(function () {
  'use strict';
  const C = globalThis.LatchCore, UI = globalThis.LatchUI;
  const $ = id => document.getElementById(id);
  const TITLE = 'Latch and Deadbolt Explorer';
  const SUBTITLE = ['閂（かんぬき）の|先の形で|わかる|ラッチと|デッドボルトの|仕組み', "How the shape of a bolt's tip explains latches and deadbolts"];
  const DESCRIPTION = ['玄関やトイレのドアを戸枠に留める棒（閂）の動きを、図を動かして確かめるシミュレーターです。扉をドラッグして開きと勝手を見分け、ラッチボルトとデッドボルトを立体の図で回して形を見てから、レバーハンドル・サムターン・鍵で動かします。鎌錠に使う鎌デッドボルトとまっすぐなデッドボルトを引き戸と開き戸で並べて比べ、トイレの扉の表示錠と非常解錠の手順もたどれます。座学では、デッドラッチ・受座・戸当たりによる防犯の仕組みと、シリンダーの仕組みを扱う関連ツールを紹介します。20問の確認問題もあります。',
    "A simulator for seeing how the bolts that hold a front door or a toilet door shut move. Drag a door to tell how it swings and which hand it is, turn the latch bolt and the deadbolt in 3D to see their shapes, then move them with a lever handle, a thumbturn and a key. Compare a hook bolt with a straight deadbolt on sliding and hinged doors, and follow the steps of a toilet door's privacy lock and emergency release. The lessons cover how a deadlatch, the strike and the door stop guard a door, and point to related tools on lock cylinders. It also has a 20-question quiz."];
  const HUB = 'https://hackinglab.online/';
  const REPO = 'https://github.com/ipusiron/latch-and-deadbolt-explorer';

  // The help: four sections.
  const HELP = [
    { title: ['このツールでわかること', 'What this tool shows'], paragraphs: [
      ['扉を戸枠に留めている棒を、閂' + UI.nw('（かんぬき）') + 'と呼びます。このツールでは、玄関やトイレの扉の閂がどう動くかを、図を動かして確かめます。',
        'A bolt holds a door to its frame. In this tool, you move the drawings to see how the bolts in a front door and a toilet door work.'],
      ['棒の先の形と、棒にかかる力の向きで、扉が開くか閉まったままかが決まることがわかります。',
        "You will see how the shape of a bolt's tip and the direction of a force decide whether the door opens or stays shut."],
      ['タブは左から' + ['「ドアまわり」', '「ラッチボルト」', '「デッドボルト」', '「鎌デッドボルト」', '「トイレのドア」', '「座学」', '「確認問題」'].map(UI.nw).join('') + 'の順に並んでいます。扉の部品の名前から始めて、2本の棒の動き、鎌デッドボルトとトイレの扉を見たあと、座学と確認問題で復習します。',
        'The tabs run from left to right: Door and frame, Latch bolt, Deadbolt, Hook bolt, Toilet door, Learn and Quiz. Start with the names of the parts of a door, see how the two bolts move, look at the hook bolt and the toilet door, then review with the lessons and the quiz.']
    ] },
    { title: ['言葉', 'Words'], terms: [
      // The tab names say ドア and the subtitle ラッチ: the same as 扉 and
      // ラッチボルト in the text (the names themselves stay).
      ['タブの名前と副題の言葉', 'Words in the tab names and the subtitle', '画面の文では、開け閉めする板を「扉」と書きます。タブの名前「ドアまわり」「トイレのドア」も、扉のことです。副題の「ラッチ」は、ラッチボルトのことです。', 'The “latches” in the subtitle are the latch bolts of this tool.'],
      ['閂' + UI.nw('（かんぬき）'), 'Bolt', '扉と戸枠の境界をまたいで、扉を留める棒をまとめた呼び名です。このツールでは説明のために、ラッチボルトとデッドボルトの2本を閂と呼びます。錠のメーカーの用語集や防犯の案内では、デッドボルトを「かんぬき」と書いています。', 'Any bar that crosses from a door into its frame to hold the door shut. This tool uses the Japanese word for it, kannuki, for both the latch bolt and the deadbolt. Japanese lock makers’ glossaries and crime-prevention guides use kannuki for the deadbolt alone.'],
      ['吊元' + UI.nw('（つりもと）') + '・戸先' + UI.nw('（とさき）'), 'Hinge side and lock side', '扉の左右の縁のうち、蝶番のある側が吊元、錠のある側が戸先です。', 'Of the two side edges of a door, the hinge side has the hinges and the lock side has the lock.'],
      ['蝶番' + UI.nw('（ちょうつがい）'), 'Hinge', '扉と戸枠をつなぐ金具です。扉は蝶番の軸を中心に回って開け閉めします。扉や窓などの' + UI.nw('建具（たてぐ）') + 'の資料では、' + UI.nw('丁番（ちょうばん）') + 'とも呼びます。', 'The fitting that joins a door to its frame. The door turns on the pin of its hinges to open and close.'],
      ['勝手（右勝手・左勝手）', 'Handing (right-hand and left-hand)', 'このツールでは、扉を手前に引いて開ける側から見て、蝶番が右にあれば右勝手、左にあれば左勝手とします。どちら側から見て決めるかは、メーカーや扉の種類によって違うことがあります。', 'In this tool, seen from the side where you pull the door toward you to open it, a door with its hinges on the right is right-hand, and one with its hinges on the left is left-hand. Which side to look from can differ between makers and kinds of doors.'],
      ['木口' + UI.nw('（こぐち）'), 'Door edge', '扉の厚みの側にある細い面です。戸先の木口にフロントが付きます。', 'The narrow face along the thickness of a door. The faceplate is fixed to the door edge on the lock side.'],
      ['錠箱' + UI.nw('（じょうばこ）'), 'Lock case', '扉の中に埋め込まれた錠の本体の箱です。2本の棒と、それを動かす仕組みが入っています。', 'The box of the lock, set into the door. It holds the two bolts and the parts that move them.'],
      ['シリンダーと鍵穴', 'Cylinder and keyway', 'シリンダーは、室外側から鍵を差し込む部品です。鍵穴は、シリンダーの中で回る筒（内筒）にある、鍵の差し込み口です。', 'The cylinder is the part you put a key into from outside. The keyway is the slot for the key in the turning part inside the cylinder (the plug).'],
      ['ラッチボルト', 'Latch bolt', '先の片側が斜面、反対側が平らな棒です。バネで押し出されていて、扉を閉めるだけで受座の穴に入ります。', 'A bolt with a bevel on one side of its tip and a flat side on the other. A spring pushes it out, and it goes into the strike opening when you just close the door.'],
      ['斜面', 'Bevel', 'ラッチボルトの先の斜めの面です。扉が閉まるときに進む側を向いています。', 'The slanted face at the tip of a latch bolt. It faces the way the door moves as it closes.'],
      ['デッドボルト', 'Deadbolt', '先が四角い棒です。鍵かサムターンで出し入れし、最後まで出ると錠箱の中で支えられて、押されても引っ込みません。', 'A bolt with a square tip. A key or a thumbturn moves it in and out; once it is all the way out, it is held inside the lock case, and pushing on it does not move it back.'],
      ['鎌デッドボルト', 'Hook bolt', '先が鎌のように曲がったデッドボルトです。支点を軸に回って出入りし、受座の裏に掛かります。', 'A deadbolt whose tip curves like a sickle. It turns on a pivot to come out and catches behind the strike.'],
      ['こじる・こじ破り', 'Prying', 'こじるは、扉などにむりやり力をかけて、戸枠から引き離そうとすることです。こじって扉を戸枠から引き離し、ボルトを受座から外す手口を、こじ破りと呼びます。', 'To pry is to force a door away from its frame. Prying the door far enough to take the bolt out of the strike is a known attack.'],
      ['引違い戸' + UI.nw('（ひきちがいど）') + '・召し合わせ' + UI.nw('（めしあわせ）') + '・召合錠' + UI.nw('（めしあわせじょう）'), 'Bypass sliding doors, meeting stiles and the meeting-stile lock', '2枚の戸が前後に重なって左右に滑る戸が引違い戸で、閉めたときに2枚が重なる部分が召し合わせです。召し合わせに付く錠を召合錠と呼びます。', 'Bypass sliding doors are two doors that overlap front and back and slide sideways. The edges where the two overlap when shut are the meeting stiles, and the lock there is the meeting-stile lock.'],
      ['デッドラッチ', 'Deadlatch', 'ラッチボルトが斜面に沿って押し込まれないように、小さな棒（ガードピン）で止める錠です。ガードピンは、扉を閉めると受座の面で押し込まれます。', 'A lock that uses a small pin (the guard pin) to hold the latch bolt so that it cannot be pushed in along its bevel. The face of the strike presses the guard pin in when the door closes.'],
      ['ガードピン', 'Guard pin', '扉を閉めると受座の面で押し込まれ、ラッチボルトが斜面に沿って押し込まれないようにする小さな棒です。デッドラッチボタンやデッドロッキングプランジャーとも呼びます。シリンダーの部品にも、同じ名前のものがあります。', 'A small pin that the face of the strike presses in when the door closes. It holds the latch bolt so that it cannot be pushed in along its bevel. It is also called a deadlatch button or a deadlocking plunger. A part of some cylinders has the same name.'],
      ['受座' + UI.nw('（うけざ）') + 'と受座の舌', 'Strike and strike lip', '受座は戸枠に付く金具で、棒が入る穴があります。ストライクとも呼びます。受座の舌は受座の縁の曲がった所で、閉まってくるラッチボルトの斜面がここを滑ります。', 'The strike is the metal plate on the frame, with an opening for the bolts. The strike lip is its curved edge: the bevel of a closing latch bolt slides along it.'],
      ['箱受' + UI.nw('（はこうけ）'), 'Strike box', '受座の裏で穴の奥を覆う箱で、トロヨケとも呼びます。穴に入った棒の先は、この中に納まります。', 'The box behind the strike that closes off the back of the opening. The tip of a bolt in the opening sits inside it.'],
      ['戸当たり' + UI.nw('（とあたり）'), 'Door stop', '閉めた扉が当たって止まる所です。', 'Where a closed door rests against the frame.'],
      ['レバーハンドル', 'Lever handle', 'レバーの形をした取っ手です。操作すると、錠箱の中の仕組みがラッチボルトを引き込みます。レバーハンドルの軸は、' + UI.nw('建具（たてぐ）') + 'の資料では' + UI.nw('角芯（かくしん）') + 'とも呼びます。', 'A handle shaped like a lever. Operating it makes the parts in the lock case pull the latch bolt in.'],
      ['ハブ', 'Hub', '錠箱の中で、レバーハンドルの軸やサムターンの軸を受ける丸い部品です。軸はハブの四角い穴に差し込まれていて、ハブは軸といっしょに回ります。図では淡い灰色で描いています。', 'The round part in the lock case that takes the lever handle spindle or the thumbturn spindle. The spindle fits into its square hole, and the hub turns with the spindle. The drawings show it in pale gray.'],
      ['連動部', 'Linkage', 'ハンドルやサムターンの軸と、シリンダーの動きを棒に伝える部分です。図では中を省いて箱で描いています。', 'The parts that carry the movement of a handle or thumbturn spindle, or of the cylinder, to a bolt. The drawings show them as an empty box.'],
      ['仮締まり' + UI.nw('（かりじまり）') + '・本締まり' + UI.nw('（ほんじまり）'), 'Latched and deadbolted', 'ラッチボルトだけが受座に入って扉が閉じている状態が仮締まり（アンロック状態）、デッドボルトも受座に入った状態が本締まり（ロック状態）です。仮締まりは空締まり' + UI.nw('（からじまり）') + 'とも呼びます。', 'Latched means only the latch bolt is in the strike (unlocked). Deadbolted means the deadbolt is in the strike as well (locked).'],
      ['合う鍵・合わない鍵', 'Correct key and wrong key', '合う鍵は、その錠に合う正しい鍵です。合わない鍵は、鍵穴に入っても中の筒（内筒）が回りません。', 'The correct key is the key that fits the lock. A wrong key goes into the keyhole, but the plug inside does not turn.'],
      ['開錠と解錠', 'Unlocking and opening without the key', 'メーカーの説明書などには、合う鍵で外すことも「解錠」と書いたものがあります。法律の名前には、合う鍵によらずに外す側に「開錠」を使う例もあります。次の書き分けは、このツールの中だけの約束です。このツールでは、室外側からの合う鍵か室内側からのサムターンで外すことを開錠、それ以外の方法で外すことを解錠と書き分けています（どちらも「かいじょう」と読みます）。', 'In Japanese the two words sound the same. Some makers’ manuals use the second word for unlocking with the correct key too, and the name of a law uses the first word for opening without the correct key. Keeping the two apart is a rule of this tool only: unlocking means moving the bolt back with the correct key from outside or the thumbturn from the room side, and opening without the key means getting the bolt back any other way.'],
      // The names used in English sources (the README lists them in both
      // languages), in the same form as 英語ではwafer tumbler lockと呼びます.
      ['英語の資料で調べるとき', 'Searching in English', '英語の資料では、受座をstrike plate、受座の裏の箱をstrike boxと呼びます。ガードピンはdeadlocking plunger、外開きの扉の隙間を覆う金具はlatch guard、鎌デッドボルトはhookboltと呼びます（hook boltと2語でも書きます）。召合錠には、決まった英語の呼び名が見つかっていません。日英の呼び名の一覧はREADMEにあります。',
        'English sources call the strike a strike plate, and the box behind it a strike box. The guard pin is called a deadlocking plunger, and the metal that covers the gap of an outswing door a latch guard. The hook bolt is also written as one word, hookbolt. For the meeting-stile lock, no settled English name was found. The README lists the names in both languages.'],
      // The kinds of lock named in card 20 of 座学 (a link opens the card).
      ['ピンタンブラー錠', 'Pin tumbler lock', '合う鍵でシリンダーの中のピンの切れ目がそろうと、内筒が回る錠です。平らな面に小さなくぼみが並ぶディンプルキーの錠も、この仲間です（' + UI.lesson('20', '座学20') + '）。', 'A lock in which the correct key lines up the breaks in the pins of the cylinder, so that the plug turns. Locks with dimple keys, which have small dimples on their flat faces, are of this kind too (' + UI.lesson('20', 'card 20 in the Learn tab') + ').'],
      ['ディンプルキー', 'Dimple key', '平らな面に、小さなくぼみ（ディンプル）が並ぶ鍵です。ピンタンブラー錠の仲間の錠に使います（' + UI.lesson('20', '座学20') + '）。', 'A key with small dimples on its flat faces. It is used with a kind of pin tumbler lock (' + UI.lesson('20', 'card 20 in the Learn tab') + ').'],
      ['ディスクタンブラー錠', 'Wafer tumbler lock', 'バネで押された薄い板（ディスク）が、合う鍵で内筒の中に収まると、内筒が回る錠です（' + UI.lesson('20', '座学20') + '）。英語ではwafer tumbler lockと呼びます。', 'A lock in which thin plates pushed by springs (the wafers) all sit inside the plug with the correct key, so that the plug turns (' + UI.lesson('20', 'card 20 in the Learn tab') + '). In Japanese it is called a disc tumbler lock.'],
      ['ロータリーディスクタンブラー錠', 'Rotary disc tumbler lock', '左右に振れる円盤（ディスク）の縁の切り欠き' + UI.nw('（きりかき）') + 'が合う鍵で一列にそろうと、棒（ロッキングバー）が入って内筒が回る錠です（' + UI.lesson('20', '座学20') + '）。', 'A lock in which the correct key lines up the notches of discs that swing left and right, so that a bar (the locking bar) goes into them and the plug turns (' + UI.lesson('20', 'card 20 in the Learn tab') + ').'],
      ['ディスクディテイナー錠', 'Disc detainer lock', '鍵で回される円盤（ディスク）の縁の切り欠き' + UI.nw('（きりかき）') + 'がそろうと、棒（サイドバー）が内側へ移って内筒が回る錠です（' + UI.lesson('20', '座学20') + '）。', 'A lock in which the key turns discs until the notches on their rims line up, so that a bar (the sidebar) moves in and the plug turns (' + UI.lesson('20', 'card 20 in the Learn tab') + ').'],
      ['マスターキー', 'Master key', '1本で、決まった範囲の何枚もの扉を開けられる鍵です。錠のピンに切れ目を足すと、1つの錠を何本かの決まった鍵で開けられるようになります（' + UI.lesson('20', '座学20') + '）。', 'A key that opens a chosen group of doors. Extra breaks added to the pins of a lock let it open with several chosen keys (' + UI.lesson('20', 'card 20 in the Learn tab') + ').']
    ] },
    { title: ['動かし方', 'How to use'], items: [
      ['カードを上から順に読み、ボタンを押します。多くのカードでは、主なボタンが動き終わると「最初に戻す」に変わります。サムターン・鍵・つまみを回すカードでは「…を逆に回す」、レバーハンドルで扉を開けるカードでは「扉を閉める」に変わり、押すと元の状態に戻ります。',
        'Read the cards from the top and press the buttons. In many cards, the main button changes to “Start over” when the movement ends. In the cards that turn a thumbturn or a key, it changes to “Turn … back”, and in the card that opens the door with the lever handle, to “Close the door”; pressing it then takes the card back to where it started.'],
      ['画面の上の「ゆっくり」を押すと、カードの動きが3倍の時間をかけて進み、途中の様子を見やすくなります。もう一度押すか、ページを開き直すと、ふつうの速さに戻ります。押したときは、タブの並びのすぐ下に数秒だけ、変わったことを知らせる文が出ます。',
        'Press Slow at the top of the page to make the movements of the cards take three times as long, so that you can follow each step. Press it again, or open the page again, to go back to the usual speed. Each press shows a short note just under the row of tabs for a few seconds, saying what has changed.'],
      ['スライダーは、左右の矢印キーでも動きます。', 'A slider also moves with the left and right arrow keys.'],
      ['扉はドラッグかスライダーで開け閉めできます（矢印キー・Home・Endでも動きます）。', 'You can open and close the door by dragging it or with the slider (the arrow keys, Home and End also move it).'],
      ['立体の図は、ドラッグか向きのボタンで回せます（矢印キーでも回り、Homeキーで最初の向き「斜め上から」に戻ります）。部品の名前のカードの図も、ドラッグと矢印キーで回せます。「真上から」「フロント側から」などの向きのボタンでは、見下ろす角度も変わります。', 'You can turn a 3D view by dragging it or with the view buttons (the arrow keys also turn it, and Home returns to the first view, “Angled”). The 3D views in the cards with part names also turn by dragging and with the arrow keys. View buttons such as From above and Faceplate side also change how steeply you look down on it.'],
      ['立体の図は、矢印キーで15度ずつ、Shiftキーを押しながら矢印キーを押すと5度ずつ回ります。', 'The arrow keys turn a 3D view by 15 degrees at a time, or by 5 degrees with the Shift key held down.'],
      ['確認問題でまちがえたときは、ヒントを読んで選び直すか、そのまま次の問題へ進めます。ヒントのリンクで開いた座学のカードからは、同じ問題に戻れます。', 'If you get a quiz question wrong, read the hint and choose again, or go on to the next question. A lesson card opened from the link in a hint has a link back to the same question.'],
      ['カードの文の中の「座学11」のような下線の付いた番号を押すと、その座学のカードが開きます。カードの「← 〜に戻る」か、ブラウザーの「戻る」で元の場所に戻れます。', 'Underlined card numbers in the text, such as “card 11 in the Learn tab”, open that lesson card. Its “← Back to …” link, or the browser’s back button, returns you to where you were.'],
      ['URLの#のあとに状態の名前を付けると、その状態の画面を直接開けます（例：#latch-closed）。名前の一覧はREADMEにあります。#のついたURLは、そのカードをいつも同じ状態で開きます。座学のカードや、文の中のリンクで開いたカードでは、アドレスの#がそのカードの名前になります。そのURLを人に渡すと、同じカードを同じ状態で開けます。',
        'Add the name of a state after # in the URL to open that state directly (for example, #latch-closed). The list of names is in the README. A URL with # opens that card in the same state every time. For a lesson card, or a card opened through a link in the text, the address after # becomes the name of that card. Pass that URL on, and it opens the same card in the same state.'],
      ['タブのカードの番号の丸を押すと、そのカードが最初の状態に戻り、アドレスの#がそのカードの名前になります。そのURLを人に渡すと、同じカードを開けます。',
        'Press the round number of a card in a tab to set that card back to its first state; the address after # becomes the name of that card. Pass that URL on, and it opens the same card.'],
      ['畳んだ欄には、図の見方（線と模様）や、この図で簡単にした所、比べる表などがあります。座学09の「表で確かめる」のリンクや、' + UI.nw('URLの#') + '（例：#lock-states）で開いたときは、その欄が開いた状態で出ます。',
        'The folded sections hold the legend (lines and patterns), what the drawings simplify, tables to compare and more. The link “See the table” on card 09 and a URL with # (for example, #lock-states) open their section already unfolded.']
    ] },
    { title: ['扱わないこと', 'What this tool leaves out'], paragraphs: [
      ['実在する製品の名前・型番・寸法は扱いません。画面の扉と錠は架空のもので、大きさは教材のために決めた値です。',
        'This tool does not deal with the names, model numbers or dimensions of real products. The doors and locks on screen are made up, and their sizes are values chosen for teaching.'],
      // The drawings of a latch bolt pushed in along its bevel (the toilet
      // door, cards 10, 12 and 14 of the lessons): the principle, up to the
      // plate on the bevel and the latch bolt going in; nothing of the plate
      // itself, of how one is put in, or of a way past a door stop.
      ['ラッチボルトを斜面に沿って押し込む図は、防犯と緊急時の知識のために、原理だけを示す図です。隙間に入った板が斜面を押して、ラッチボルトが扉の中へ押し込まれる所までを見せます。板の作り方や寸法、差し込み方、戸当たりのよけ方は扱いません。使っている扉の隙間に物を差し込んで試さないでください。',
        'The drawings of a latch bolt pushed in along its bevel show only the principle, as knowledge for security and for emergencies. They go as far as a thin plate in the gap pushing the bevel and the latch bolt being pushed into the door. This tool does not deal with how to make such a plate or its sizes, how to put one in, or how to get past a door stop. Do not try slipping anything into the gaps of a door you use.'],
      ['本や資料の図版と文章は転載していません。参考資料は、題とリンクだけを載せています。',
        'No drawings or text are copied from books or other sources. The references are listed by title and link only.'],
      // True of the code: no network call anywhere, connect-src 'none' in
      // the CSP, and the storage holds the language and the theme only
      // (core.js savePref).
      ['このツールは通信しません。ブラウザーに残すのは、言語と明暗の設定だけです。',
        'This tool does not communicate over the network. The only things it keeps in the browser are the language and the light or dark setting.']
    ] }
  ];

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const state = {
    lang: C.initialLang(location.search),
    theme: C.initialTheme(matchMedia('(prefers-color-scheme: dark)').matches),
    tab: C.TAB_IDS[0],
    // ゆっくり: the movements take three times as long (UI.play). Kept in
    // memory only (through a change of language), never saved: the page
    // opens at the usual speed.
    slow: false
  };
  let ctx = null, marked = null;
  // A link to a lesson card in the help closes the help first; the focus
  // then stays on the card the link opens.
  let fromHelp = false;

  // A module that fails must not take the rest of the page with it; the
  // error is still reported in the console.
  function guard(id, fn) {
    try { return fn(); } catch (error) { console.error('[' + id + ']', error); return null; }
  }
  // What a module receives (a new one after each change of language).
  function makeCtx() {
    const lang = state.lang;
    return Object.freeze({
      lang: lang, en: lang === 'en',
      t: value => UI.tr({ lang: lang }, value),
      U: (ja, en) => lang === 'en' ? en : ja,
      $: $,
      reduced: () => reducedMotion.matches,
      // With reduced motion nothing moves, so ゆっくり has nothing to slow.
      slow: () => state.slow && !reducedMotion.matches,
      go: (target, opts) => go(target, opts),
      // A link between tabs that the browser's back button undoes; spot:
      // what takes the focus again when the reader comes back ({ id }).
      follow: (target, opts, spot) => follow(target, opts, null, spot || null),
      // The way back of such a link (back in history when it came from one).
      back: (target, opts) => back(target, opts),
      // Name the place in the address without a step in the history (the
      // tab 座学 when 「↑ 目次へ戻る」 brings back the menu of chapters).
      mark: name => { if (C.hashTarget('#' + name)) writeHash('#' + name); },
      get tab() { return state.tab; }
    });
  }
  const t = value => UI.tr(ctx, value);
  const themeLabel = () => state.theme === 'dark'
    ? t(['ライトモードに切り替える', 'Switch to light mode'])
    : t(['ダークモードに切り替える', 'Switch to dark mode']);

  // ゆっくり sits with the language and the theme: one switch for every tab
  // (a card keeps its one control). Its name read aloud holds the words
  // shown; aria-pressed tells whether it is on. A press shows, just under
  // the row of tabs for a few seconds, what has changed (on and off), read
  // once (base.css places it there, over the page).
  const SLOW = { label: ['ゆっくり', 'Slow'], name: ['動きをゆっくり見る', 'Slow motion'],
    on: ['カードの動きを、3倍の時間で見せます。', 'The movements of the cards now take three times as long.'],
    off: ['ふつうの速さに戻しました。', 'Back to the usual speed.'], ms: 4000 };
  let slowNote = null;
  function header() {
    const ja = state.lang === 'ja';
    return '<header><div class="header-inner"><div class="header-copy"><h1>' + TITLE + '</h1><p class="subtitle">' + UI.html(t(SUBTITLE)) + '</p></div>' +
      '<div class="header-actions">' +
      '<button type="button" id="slow" class="slow-button" aria-pressed="' + state.slow + '" aria-label="' + UI.esc(t(SLOW.name)) + '">' + UI.esc(t(SLOW.label)) + '</button>' +
      '<button type="button" id="language" lang="' + (ja ? 'en' : 'ja') + '" aria-label="' + (ja ? 'Switch to English' : '日本語に切り替える') + '">' + (ja ? 'EN' : 'JA') + '</button>' +
      '<button type="button" id="theme" class="icon-button" aria-label="' + UI.esc(themeLabel()) + '">' + (state.theme === 'dark' ? '☀' : '☾') + '</button>' +
      '<button type="button" id="help-open" class="icon-button" aria-haspopup="dialog" aria-label="' + UI.esc(t(['ヘルプを開く', 'Open help'])) + '">?</button>' +
      '</div><p id="slow-note" class="slow-note" role="status" aria-live="polite" aria-atomic="true"></p></div></header>';
  }
  function tabs() {
    return '<nav class="tabs" role="tablist" aria-label="' + UI.esc(t(['学習内容', 'Explore'])) + '">' + C.TABS.map(tab => {
      const on = tab.id === state.tab, full = t([tab.ja, tab.en]), short = t([tab.shortJa, tab.shortEn]);
      return '<button type="button" role="tab" id="tab-' + tab.id + '" aria-controls="panel-' + tab.id + '" aria-selected="' + on + '" tabindex="' + (on ? 0 : -1) + '" aria-label="' + UI.esc(UI.plain(full)) + '">' +
        '<span class="tab-long" aria-hidden="true">' + UI.html(full) + '</span><span class="tab-short" aria-hidden="true">' +
        UI.html(short).replace(/\{([^{}]*)\}/g, '<span class="tab-mid">$1</span>').replace(/\[([^[\]]*)\]/g, '<span class="tab-wide">$1</span>')
          .replace(/\^/g, '<span class="tab-br"></span>') + '</span></button>';
    }).join('') + '</nav>';
  }
  // The way on at the end of a tab: 次は「◯◯」タブへ. It changes the tab
  // as the row of tabs does. 座学 ends with its own link to the quiz, and
  // the quiz, the last tab, with nothing.
  const NEXT = ['次は「{T}」タブへ', 'Next: the {T} tab'];
  function nextTab(id) {
    const next = C.TABS[C.TAB_IDS.indexOf(id) + 1];
    if (!next || id === 'learn') return '';
    return '<div class="next-tab"><button type="button" class="next-tab-button" id="' + id + '-next" data-next="' + next.id + '">' +
      UI.html(UI.fill(t(NEXT), { T: t([next.ja, next.en]) })) + '</button></div>';
  }
  function panels() {
    return C.TABS.map(tab => {
      const m = C.tabModule(tab.id);
      const body = (m && guard(tab.id, () => m.panel(ctx))) || UI.guide(UI.WORDS.wip, ctx);
      return '<section id="panel-' + tab.id + '" class="panel panel-' + tab.id + '" role="tabpanel" aria-labelledby="tab-' + tab.id + '"' + (tab.id === state.tab ? '' : ' hidden') + '>' + body + nextTab(tab.id) + '</section>';
    }).join('');
  }
  function footer() {
    return '<footer><p>© 2026 IPUSIRON</p><div class="footer-links">' +
      '<a href="' + HUB + '" target="_blank" rel="noopener noreferrer">' + UI.esc(t(['ハッキング・ラボ・オンライン', 'Hacking Lab Online'])) + '</a>' +
      '<span class="footer-separator" aria-hidden="true"></span>' +
      '<a href="' + REPO + '" target="_blank" rel="noopener noreferrer">GitHub</a></div></footer>';
  }
  function help() {
    const sections = HELP.map(section => {
      let body = '';
      if (section.paragraphs) body += section.paragraphs.map(p => '<p>' + UI.html(t(p)) + '</p>').join('');
      if (section.terms) body += '<dl class="terms">' + section.terms.map(term => '<div><dt>' + UI.html(t([term[0], term[1]])) + '</dt><dd>' + UI.html(t([term[2], term[3]])) + '</dd></div>').join('') + '</dl>';
      if (section.items) body += '<ul>' + section.items.map(item => '<li>' + UI.html(t(item)) + '</li>').join('') + '</ul>';
      return '<section><h3>' + UI.html(t(section.title)) + '</h3>' + body + '</section>';
    }).join('');
    return '<dialog id="help" aria-labelledby="help-title"><div class="dialog-head"><h2 id="help-title">' + UI.esc(t(['使い方', 'Help'])) + '</h2>' +
      '<button id="help-close" type="button" class="icon-button" aria-label="' + UI.esc(t(['ヘルプを閉じる', 'Close help'])) + '">×</button></div>' +
      '<div class="help-sections">' + sections + '</div></dialog>';
  }

  // Build the page (again after a change of language). The page goes in
  // at once; after that, modules change it only through the DOM.
  function shell() {
    stopAll('lang');
    ctx = makeCtx();
    document.documentElement.lang = state.lang;
    document.documentElement.dataset.theme = state.theme;
    document.title = TITLE + ' — ' + UI.plain(t(SUBTITLE));
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', t(DESCRIPTION));
    marked = null;
    $('app').innerHTML = header() + '<main>' + tabs() + panels() + '</main>' + footer() + help();
    bindShell();
    C.tabModules().forEach(m => { if (m.bind) guard(m.id, () => m.bind(ctx)); });
    const current = C.tabModule(state.tab);
    if (current && current.show) guard(current.id, () => current.show(ctx));
    if (sceneBack) putSceneBack();
  }

  function bindShell() {
    $('language').addEventListener('click', () => {
      state.lang = state.lang === 'ja' ? 'en' : 'ja';
      C.savePref('lang', state.lang);
      syncUrlLang();
      shell();
      $('language').focus();
    });
    // Not saved; a movement under way keeps its speed, the next one takes
    // the new one.
    $('slow').addEventListener('click', () => {
      state.slow = !state.slow;
      $('slow').setAttribute('aria-pressed', String(state.slow));
      // What changed, for a few seconds (the note stands over the page, so
      // nothing below it moves; emptied, it is not read again).
      if (slowNote) slowNote.cancel();
      $('slow-note').textContent = t(state.slow ? SLOW.on : SLOW.off);
      slowNote = UI.later(() => { slowNote = null; const note = $('slow-note'); if (note) note.textContent = ''; }, SLOW.ms);
    });
    $('theme').addEventListener('click', () => {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      C.savePref('theme', state.theme);
      document.documentElement.dataset.theme = state.theme;
      $('theme').textContent = state.theme === 'dark' ? '☀' : '☾';
      $('theme').setAttribute('aria-label', themeLabel());
    });
    $('help-open').addEventListener('click', () => { stopAll('help'); $('help').showModal(); $('help-close').focus(); });
    $('help-close').addEventListener('click', () => $('help').close());
    $('help').addEventListener('close', () => {
      if (fromHelp) { fromHelp = false; return; }
      $('help-open').focus();
    });
    // A press on the dimmed page around the help closes it as well.
    $('help').addEventListener('click', event => {
      if (event.target !== $('help')) return;
      const box = $('help').getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) $('help').close();
    });
    const ids = C.TAB_IDS;
    // The way on at the end of a tab: as a press on the next tab (the
    // address is rewritten, the tab shows from its top, and its button in
    // the row takes the focus).
    ids.forEach(id => {
      const next = $(id + '-next');
      if (next) next.addEventListener('click', () => switchTab(next.getAttribute('data-next'), { focus: true }));
    });
    ids.forEach((id, i) => {
      $('tab-' + id).addEventListener('click', () => switchTab(id));
      $('tab-' + id).addEventListener('keydown', event => {
        const target = event.key === 'ArrowRight' ? ids[(i + 1) % ids.length]
          : event.key === 'ArrowLeft' ? ids[(i + ids.length - 1) % ids.length]
            : event.key === 'Home' ? ids[0] : event.key === 'End' ? ids[ids.length - 1] : null;
        if (!target) return;
        event.preventDefault();
        switchTab(target, { focus: true });
      });
    });
  }

  function stopAll(reason) {
    // A change of tab, language or scene, the help or leaving the window:
    // the result of a press waiting for its movement is not brought into
    // sight any more.
    dropPress();
    if (!ctx) return;
    C.tabModules().forEach(m => { if (m.stop) guard(m.id, () => m.stop(ctx, reason)); });
  }
  function setTab(id) {
    state.tab = id;
    C.TAB_IDS.forEach(tab => {
      const on = tab === id, button = $('tab-' + tab);
      button.setAttribute('aria-selected', on ? 'true' : 'false');
      button.tabIndex = on ? 0 : -1;
      $('panel-' + tab).hidden = !on;
    });
    const m = C.tabModule(id);
    if (m && m.show) guard(id, () => m.show(ctx));
  }
  // The address follows the tab (#<tab>); some browsers refuse this on
  // file://, and the page goes on without it.
  function writeHash(hash) {
    try { if (location.hash !== hash) history.replaceState(history.state, '', hash); } catch (_) {}
  }
  function syncUrlLang() {
    const next = C.langUrl(location.href, state.lang);
    if (!next) return;
    try { history.replaceState(history.state, '', next); } catch (_) {}
  }
  // After a change of tab, start reading from the top of the panel. The
  // tabs stay at the top, so only a page scrolled past the header moves.
  function showPanelTop() {
    const top = document.querySelector('header').offsetHeight;
    if (window.scrollY > top) { ownScroll(); window.scrollTo(0, top); }
  }
  function switchTab(id, opts) {
    const o = opts || {};
    if (C.TAB_IDS.indexOf(id) < 0) return;
    if (id !== state.tab) { stopAll('tab'); clearTarget(); setTab(id); }
    if (!o.keepHash) writeHash('#' + id);
    showPanelTop();
    if (o.focus) $('tab-' + id).focus({ preventScroll: true });
  }
  function clearTarget() {
    const node = marked ? $(marked) : null;
    if (node) {
      node.classList.remove('is-scene-target');
      if (node.hasAttribute('data-scene-focus')) { node.removeAttribute('data-scene-focus'); node.removeAttribute('tabindex'); }
    }
    marked = null;
    sceneBack = null;
    dropSceneBack();
  }
  // Show what a module points to: { card, focus, target, figure }. card is
  // put under the tabs and its heading (or focus) takes the focus; target
  // is a figure marked for a scene. figure: the scene points to that
  // figure among others (座学): when the card alone leaves part of it out
  // of sight, the figure is put under the tabs, and a single figure takes
  // the focus (its name is read, and its frame shows which one it is).
  function reveal(place) {
    clearTarget();
    if (!place) { showPanelTop(); return; }
    const target = place.target ? $(place.target) : null;
    if (target) { target.classList.add('is-scene-target'); marked = place.target; }
    const card = place.card ? $(place.card) : null;
    if (!card) { showPanelTop(); return; }
    ownScroll();
    card.scrollIntoView({ block: 'start' });
    if (target && place.figure) {
      // The frame of a single figure is scrolled (its margin keeps it clear
      // of two rows of tabs; an SVG does not take one in every browser).
      const frame = target.localName === 'svg' && target.parentNode ? target.parentNode : target;
      if (target.getBoundingClientRect().bottom > window.innerHeight) frame.scrollIntoView({ block: 'start' });
      if (target.localName === 'svg') {
        target.setAttribute('tabindex', '-1');
        target.setAttribute('data-scene-focus', 'true');
        target.focus({ preventScroll: true });
        return;
      }
    }
    const focus = (place.focus && $(place.focus)) || $(place.card + '-head') || $(place.card + '-summary') || card;
    focus.focus({ preventScroll: true });
  }
  // from: where a link to the scene was ({ lesson } or { question,
  // results }); 座学 shows the way back on its own card.
  function openScene(name, from) {
    const tab = C.sceneTab(name);
    if (!tab) return null;
    stopAll('scene');
    if (tab !== state.tab) setTab(tab);
    const m = C.tabModule(tab);
    const legend = C.legendFold(name);
    const place = legend ? openFold(legend) : m && m.scene ? guard(tab, () => m.scene(name, ctx, from || null)) : null;
    reveal(place);
    return place;
  }
  // The fold 図の見方（線と模様） of a tab, opened by its -legend-fold scene
  // (its module hears the toggle and keeps it open).
  function openFold(id) {
    const fold = $(id);
    if (!fold) return null;
    fold.open = true;
    return { card: id };
  }
  // In print, the folds 図の見方（線と模様） are printed open (the figures
  // printed with them need their legend); those opened for it close after.
  let openedForPrint = [];
  window.addEventListener('beforeprint', function () {
    openedForPrint = Object.keys(C.LEGEND_FOLDS).map(k => $(C.LEGEND_FOLDS[k])).filter(d => d && !d.open);
    openedForPrint.forEach(d => { d.open = true; });
  });
  window.addEventListener('afterprint', function () {
    openedForPrint.forEach(d => { if (d.isConnected !== false) d.open = false; });
    openedForPrint = [];
  });
  // Open a tab (with options for its module's reveal) or a scene. For
  // links between tabs, such as a quiz question and its lesson card.
  // push: a new entry in the history (see follow).
  function go(target, opts, push) {
    if (C.TAB_IDS.indexOf(target) >= 0) {
      if (target !== state.tab) { stopAll('tab'); setTab(target); }
      const m = C.tabModule(target);
      const place = m && m.reveal ? guard(target, () => m.reveal(opts || {}, ctx)) : opts && opts.card ? { card: opts.card } : null;
      // A lesson card opened by a link has its own name in the address
      // (#theory-05), so the address opens the same card when passed on.
      const hash = '#' + (place && place.hash && C.hashTarget('#' + place.hash) ? place.hash : target);
      if (push) pushHash(hash, { tab: target, opts: opts || null, pushed: true });
      else writeHash(hash);
      reveal(place);
      return;
    }
    if (C.sceneTab(target)) { writeHash('#' + target); openScene(target); }
  }

  // ---- The history of the links between tabs. Changing tabs only
  // rewrites the address; a link to another tab (a lesson card from a
  // tab or from a quiz question) adds an entry, so that the browser's back
  // button, or the way back on the lesson card, returns to where the link
  // was. Entries keep { tab, y, card, opts } in history.state.latch.
  let skipHash = null;
  function pushHash(hash, entry) {
    try { history.pushState({ latch: entry }, '', hash); } catch (_) { writeHash(hash); }
  }
  // Where the page is: the tab, how far it is scrolled, the card that
  // holds the link, what its module needs to show the same again, and
  // (for a link outside a card) the spot that takes the focus again.
  function here(card, spot) {
    const m = C.tabModule(state.tab);
    const opts = m && m.place ? guard(state.tab, () => m.place(ctx)) : null;
    return { tab: state.tab, y: Math.round(window.scrollY || 0), card: card || null, opts: opts || null, spot: spot || null };
  }
  function follow(target, opts, card, spot) {
    try { history.replaceState({ latch: here(card, spot) }, '', location.href); } catch (_) {}
    go(target, opts, true);
  }
  // A link outside a card (in the guide of a tab, in a fold at its end, or
  // in the help) is found again by a spot kept in the history: the id of
  // the link, or the id of the nearest element around it with the place
  // of the link among the links in it. A link in the help gives the focus
  // back to the button that opens the help (the help is closed).
  const LINKS = 'a[data-lesson], a[data-scene]';
  function spotOf(link) {
    if (!link) return null;
    if (link.closest('#help')) return { id: 'help-open' };
    if (link.id) return { id: link.id };
    for (let n = link.parentNode; n && n.nodeType === 1; n = n.parentNode) {
      if (n.id) return { id: n.id, link: Array.prototype.indexOf.call(n.querySelectorAll(LINKS), link) };
    }
    return null;
  }
  // The element a spot names now (the page may have been built again for
  // a change of language); a link in a closed fold gives its summary.
  function spotNode(spot) {
    const base = spot && spot.id ? $(spot.id) : null;
    if (!base || typeof spot.link !== 'number' || spot.link < 0) return base;
    const link = base.querySelectorAll(LINKS)[spot.link] || null;
    const fold = link && link.closest('details');
    if (fold && !fold.open) return fold.querySelector('summary');
    return link;
  }
  function back(target, opts) {
    const s = history.state && history.state.latch;
    if (s && s.pushed) { history.back(); return; }
    go(target, opts);
  }
  // Back (or forward) to an entry this page made.
  function restore(s) {
    if (C.TAB_IDS.indexOf(s.tab) < 0) return;
    if (s.scene && C.sceneTab(s.scene)) { syncUrlLang(); showScene(s.scene, s.from || null); return; }
    stopAll('tab');
    if (s.tab !== state.tab) setTab(s.tab);
    syncUrlLang();
    const m = C.tabModule(s.tab);
    if (s.opts && m && m.reveal) { reveal(guard(s.tab, () => m.reveal(s.opts, ctx))); return; }
    clearTarget();
    // The heading of the card that held the link, or the link itself (or
    // what holds it) when it was not in a card.
    const head = s.card ? $(s.card + '-head') : null;
    const focus = head || spotNode(s.spot);
    if (focus) focus.focus({ preventScroll: true });
    ownScroll();
    window.scrollTo(0, s.y || 0);
  }
  window.addEventListener('popstate', event => {
    const s = event.state && event.state.latch;
    if (!s) return;
    // The hashchange of the same step has nothing more to do.
    skipHash = location.href;
    restore(s);
  });
  // ---- Links to scenes (UI.scene): from a lesson card, or from the
  // explanation of a quiz question, to a card of another tab in the state
  // the text is about. Like a link to a lesson card, it adds an entry to
  // the history; the card it opens shows the way back (← 座学05に戻る,
  // ← 問3に戻る), which goes back in the history (or to that place).
  const SCENE_BACK = {
    lesson: ['← 座学{N}に戻る', '← Back to card {N}'],
    card: ['← {N}に戻る', '← Back to {N}'],
    question: ['← 問{N}に戻る', '← Back to question {N}'],
    results: ['← 結果に戻る', '← Back to the results']
  };
  // { card, from }: the card that shows the way back, and where to.
  let sceneBack = null;
  function dropSceneBack() {
    const link = $('scene-back');
    if (link) link.remove();
  }
  function putSceneBack() {
    dropSceneBack();
    const head = sceneBack ? $(sceneBack.card + '-head') || $(sceneBack.card + '-summary') : null;
    if (!head) return;
    const from = sceneBack.from, link = document.createElement('a');
    link.id = 'scene-back';
    link.className = 'scene-back';
    link.setAttribute('href', from.lesson ? '#theory-' + from.lesson : from.card ? '#' + (C.cardStart(from.card) || C.sceneTab(from.card) || state.tab) : '#quiz');
    link.textContent = UI.fill(t(from.lesson ? SCENE_BACK.lesson : from.card ? SCENE_BACK.card : from.results ? SCENE_BACK.results : SCENE_BACK.question), { N: from.lesson || from.num || from.question });
    link.addEventListener('click', event => {
      event.preventDefault();
      const s = history.state && history.state.latch;
      sceneBack = null;
      dropSceneBack();
      if (s && s.pushed && s.scene) { history.back(); return; }
      if (from.lesson) go('learn', { card: from.lesson });
      else if (from.card) backToCard(from.card);
      else go('quiz', { question: from.question, results: from.results });
    });
    head.parentNode.insertBefore(link, head.nextSibling);
  }
  // Open a scene from a link (or again, forward in the history).
  function showScene(name, from) {
    const place = openScene(name, from);
    if (!from || C.sceneTab(name) === 'learn' || !place || !place.card) return;
    sceneBack = { card: place.card, from: from };
    putSceneBack();
  }
  // Back to the card of a tab that held the link (when the history has no
  // entry to go back to): the card under the tabs, its heading focused.
  function backToCard(id) {
    const card = $(id), head = $(id + '-head');
    if (!card) return;
    ownScroll();
    card.scrollIntoView({ block: 'start' });
    (head || card).focus({ preventScroll: true });
  }
  // Where a link to a scene is: a lesson card, a card of a tab (with its
  // number), or a quiz question (with the results when they show).
  function linkPlace(card) {
    const lesson = card && /^card-theory-(\d\d)$/.exec(card.id);
    if (lesson) return { lesson: lesson[1] };
    if (card && C.cardStart(card.id)) {
      const num = card.querySelector('.card-head .num');
      return { card: card.id, num: num ? num.textContent.trim() : '' };
    }
    if (state.tab === 'quiz') {
      const m = C.tabModule('quiz'), p = m && m.place ? guard('quiz', () => m.place(ctx)) : null;
      if (p) return { question: p.question, results: Boolean(p.results) };
    }
    return null;
  }
  function followScene(name, card, spot) {
    if (!C.sceneTab(name)) return;
    const from = linkPlace(card), at = card && /^card-/.test(card.id) ? card.id : null;
    try { history.replaceState({ latch: here(at, at ? null : spot || null) }, '', location.href); } catch (_) {}
    pushHash('#' + name, { tab: C.sceneTab(name), scene: name, from: from, pushed: true });
    showScene(name, from);
  }

  // A link to a lesson card in the text of a tab (links made with
  // UI.lesson): the card opens with a way back to the tab (or to the
  // lesson card that holds the link). A link in the help closes the help.
  // A link to a scene (UI.scene) opens that card of its tab.
  $('app').addEventListener('click', event => {
    // The round number of a card: the card in its first state, named in
    // the address without a new entry in the history (as a change of tab),
    // so that the address can be passed on.
    const num = event.target && event.target.closest ? event.target.closest('a[data-card-scene]') : null;
    // With a key held (a new tab or window), the browser opens the address.
    if (num && (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) return;
    if (num && !event.defaultPrevented) {
      const name = num.getAttribute('data-card-scene');
      event.preventDefault();
      if (!C.sceneTab(name)) return;
      writeHash('#' + name);
      openScene(name);
      return;
    }
    const link = event.target && event.target.closest ? event.target.closest('a[data-lesson], a[data-scene]') : null;
    if (!link || event.defaultPrevented) return;
    event.preventDefault();
    const dialog = $('help');
    if (dialog && dialog.open && link.closest('#help')) { fromHelp = true; dialog.close(); }
    const card = link.closest('.card'), at = card && /^card-/.test(card.id) ? card.id : null;
    const spot = at ? null : spotOf(link);
    if (link.hasAttribute('data-scene')) { followScene(link.getAttribute('data-scene'), card, spot); return; }
    follow('learn', { card: link.getAttribute('data-lesson'), from: state.tab, at: at }, at, spot);
  });

  // ---- The result of a press, brought into sight. After a press on a
  // button of a card in the five tabs that move, once the movement it
  // started has ended (at once for a card that does not move, and at the
  // end of the longer movement with ゆっくり), the page scrolls only when
  // the result box is wholly out of sight, and only as far as brings it in
  // (block: nearest; at once with reduced motion, smoothly otherwise). For a
  // name of a part (the cards with names: the parts of the door from the
  // front, the edge from above, and the 3D views of the parts), what must
  // be seen is the part drawn with thick lines: when it is out of sight,
  // the page moves the figure into sight, as far as the button pressed
  // stays on the screen. The focus never moves. Nothing scrolls while the
  // reader drags, scrolls or touches the page, for half a second after
  // that, or when the reader has done so since the press (the reader has
  // taken over); a scene, the browser's back and forward and a change of
  // language never scroll for this (stopAll drops the press).
  const PRESS_TABS = ['door', 'latch', 'deadbolt', 'hook', 'toilet'];
  const QUIET = 500, OWN = 1000;
  let press = null, movedAt = -Infinity, touching = 0, ownUntil = -Infinity, down = null, idleTimer = 0;
  const clock = () => performance.now();
  // The page scrolled by this app (a scene, a tab, the way back, a result)
  // is not the reader scrolling.
  function ownScroll() { ownUntil = clock() + OWN; }
  function dropPress() {
    press = null;
    if (idleTimer) { clearTimeout(idleTimer); idleTimer = 0; }
  }
  function moved() { movedAt = clock(); }
  window.addEventListener('wheel', moved, { passive: true });
  window.addEventListener('touchmove', moved, { passive: true });
  window.addEventListener('scroll', () => { if (clock() > ownUntil) moved(); }, { passive: true });
  window.addEventListener('touchstart', event => { touching = event.touches ? event.touches.length : 1; }, { passive: true });
  ['touchend', 'touchcancel'].forEach(type => window.addEventListener(type, event => {
    touching = event.touches ? event.touches.length : 0;
    if (type === 'touchcancel') moved();
  }, { passive: true }));
  // A drag: the pointer moved more than a few pixels while held down (not
  // the small slip of a press), or the browser took the touch to scroll.
  window.addEventListener('pointerdown', event => { down = { x: event.clientX, y: event.clientY }; }, { passive: true });
  window.addEventListener('pointermove', event => {
    if (down && event.buttons && Math.hypot(event.clientX - down.x, event.clientY - down.y) > 8) moved();
  }, { passive: true });
  window.addEventListener('pointerup', () => { down = null; }, { passive: true });
  window.addEventListener('pointercancel', () => { down = null; moved(); }, { passive: true });
  // The keys that scroll the page, outside the controls, fields and
  // figures that use them (Space on a button presses it, and scrolls nothing).
  window.addEventListener('keydown', event => {
    const target = event.target && event.target.closest ? event.target.closest('button, a, summary, input, select, textarea, svg, [role=tab], [role=radio]') : null;
    if (!target && ['PageUp', 'PageDown', 'Home', 'End', ' ', 'ArrowUp', 'ArrowDown'].indexOf(event.key) >= 0) moved();
  });
  // After the press (its button has done its work): wait for the movement,
  // or show the result now.
  $('app').addEventListener('click', event => {
    const button = event.target && event.target.closest ? event.target.closest('button') : null;
    const card = button ? button.closest('.card') : null;
    const panel = card ? card.closest('.panel') : null;
    if (!card || !panel || PRESS_TABS.indexOf(panel.id.slice('panel-'.length)) < 0) return;
    // (A button of a moving card cannot be pressed; the press then only
    // waits for the end of that movement, as the first one did.)
    dropPress();
    // A button that only plays the movement of a figure again (data-replay:
    // もう一度回す of card 4 of ドアまわり) changes no result: nothing is
    // brought into sight after it, and the reader keeps watching the figure.
    if (button.hasAttribute('data-replay')) return;
    press = { card: card, button: button, at: clock(), names: Boolean(button.closest('.names')) };
    if (UI.playing()) press.wait = true;
    else showPressed();
  });
  // When the last movement has ended (after its card has put in its end),
  // once the press that started it is over: a new movement may start in
  // the same press, and then it is waited for as well.
  UI.onIdle(() => {
    if (!press || !press.wait || idleTimer) return;
    idleTimer = setTimeout(() => {
      idleTimer = 0;
      if (press && press.wait && !UI.playing()) showPressed();
    }, 0);
  });
  // The sticky tabs cover the top of the page: what is under them is out of sight.
  function sightTop() { const tabs = document.querySelector('.tabs'); return tabs ? tabs.getBoundingClientRect().bottom : 0; }
  function showPressed() {
    const p = press;
    dropPress();
    if (!p || !p.card.isConnected || p.card.closest('[hidden]')) return;
    const dialog = $('help');
    if (dialog && dialog.open) return;
    if (touching || movedAt > p.at || clock() - movedAt < QUIET) return;
    const top = sightTop(), bottom = window.innerHeight;
    const behavior = reducedMotion.matches ? 'auto' : 'smooth';
    if (p.names) {
      // The part drawn with thick lines (none when the name was cleared).
      const marks = p.card.querySelectorAll('.stage [data-part="picked"], .stage .pick-line');
      if (!marks.length || !p.button.isConnected) return;
      const boxes = Array.from(marks, m => m.getBoundingClientRect());
      const partTop = Math.min.apply(null, boxes.map(b => b.top)), partBottom = Math.max.apply(null, boxes.map(b => b.bottom));
      if (partTop >= top && partBottom <= bottom) return;
      const stage = p.card.querySelector('.stage');
      // Up as far as the top of the figure meets the tabs (8px under them),
      // no farther than keeps the button on the screen.
      const lift = Math.min(top + 8 - stage.getBoundingClientRect().top, bottom - p.button.getBoundingClientRect().bottom - 4);
      if (lift <= 0) return;
      ownScroll();
      window.scrollTo({ top: Math.max(0, window.scrollY - lift), behavior: behavior });
      return;
    }
    const result = p.card.querySelector('.result');
    if (!result) return;
    const box = result.getBoundingClientRect();
    if (box.bottom > top && box.top < bottom) return;
    ownScroll();
    result.scrollIntoView({ block: 'nearest', behavior: behavior });
  }

  function applyHash() {
    if (skipHash !== null) {
      const same = skipHash === location.href;
      skipHash = null;
      if (same) return;
    }
    const found = C.hashTarget(location.hash);
    if (!found) return;
    if (found.scene) openScene(found.scene);
    else switchTab(found.tab, { keepHash: true });
  }

  const first = C.hashTarget(location.hash);
  if (first) state.tab = first.tab;
  shell();
  if (first && first.scene) openScene(first.scene);
  window.addEventListener('hashchange', applyHash);
  // Leaving the window ends a drag (the value stays where it is).
  window.addEventListener('blur', () => stopAll('blur'));
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopAll('blur'); });
}());
