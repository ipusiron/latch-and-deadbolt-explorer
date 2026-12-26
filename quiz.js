(function (root, factory) {
  'use strict';

  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.LatchQuizTab = api;
}(typeof globalThis === 'object' ? globalThis : this, function (root) {
  'use strict';
  const C = root.LatchCore, UI = root.LatchUI;

  // The tab 「確認問題」: 20 questions with three choices, one at a time, in
  // four sections. A wrong answer shows a hint (a second, different hint
  // after the second miss) and the answer can be chosen again, or the quiz
  // goes on. Each question links to its lesson card: the link calls
  // ctx.go('learn', { card, back, results }), and the card's way back calls
  // ctx.go('quiz', { question, results }), which comes here as reveal().
  // Answers live in memory only.

  const pad = n => String(n).padStart(2, '0');

  // A question: q (| marks where a line may break), choices in the order
  // shown, correct (0-2), card (the lesson to review), tryIt (a card of a
  // tab that shows the same: [scene, tab, number of the card]; its link is
  // under the explanation), why (after a correct answer), hints (first
  // where to look, then the point of the lesson in one sentence). The places of the right answers are fixed:
  // 7, 7 and 6 questions, never three in a row, and pressing the choices
  // in a repeated order of the three (1, 2, 3, 1, 2, 3, ... or any of the
  // six such orders) gets at most 8 of the 20 right.
  const QUESTIONS = [
    { q: ['扉を閉めるだけで|掛かる棒は|どれ？', 'Which bolt catches when you just close the door?'],
      choices: [['ラッチボルト', 'Latch bolt'], ['デッドボルト', 'Deadbolt'], ['鎌デッドボルト', 'Hook bolt']], correct: 0, card: '04', tryIt: ['latch-closed', 'latch', 3],
      why: ['ラッチボルトはバネで押し出されている棒で、扉を閉めると斜面が受座の舌に押されて引っ込み、穴の位置で飛び出して受座に入ります。',
        'A spring pushes the latch bolt out. As the door closes, the strike lip pushes its bevel in, and at the opening it springs out into the strike.'],
      hints: [['座学04の表で「締まり方」の行を見てください。', 'Look at the row “How it catches” in the table on card 04.'],
        ['鍵もサムターンも使わずに受座に入るのは、バネで押し出されたままの棒です。', 'The bolt that goes into the strike without a key or the thumbturn is the one a spring keeps pushed out.']] },
    { q: ['ラッチボルトだけが|受座に入って|扉が閉じている|状態の名前は？', 'What is the state called when only the latch bolt is in the strike and the door is shut?'],
      choices: [['本締まり', 'Deadbolted'], ['扉が開いた状態', 'Door open'], ['仮締まり', 'Latched']], correct: 2, card: '06', tryIt: ['latch-closed', 'latch', 3],
      why: ['ラッチボルトだけが受座に入った状態は仮締まりで、ハンドルで開くのでアンロック状態に含まれます。',
        'With only the latch bolt in the strike, the door is latched. It opens with the handle, so it counts as unlocked.'],
      hints: [['座学06の状態図で、扉が閉じていて、デッドボルトが出ていない状態を探しましょう。', 'In the state diagram on card 06, find the state where the door is shut but the deadbolt is not thrown.'],
        ['デッドボルトも受座に入ると本締まりになるので、その手前の状態の名前です。', 'Once the deadbolt is in the strike as well, the door is deadbolted; this is the state just before that.']] },
    { q: ['デッドボルトを|出し入れできる|部品は？', 'Which parts move the deadbolt in and out?'],
      choices: [['レバー|ハンドル', 'The lever handle'], ['受座の舌と|バネ', 'The strike lip and the spring'], ['鍵とサムターン', 'The key and the thumbturn']], correct: 2, card: '04', tryIt: ['key-correct', 'deadbolt', 5],
      why: ['デッドボルトは、室外側の合う鍵か室内側のサムターンを回したときだけ出入りします。このツールの錠では、ハンドルとはつながっていません。',
        'The deadbolt moves only when you turn the correct key outside or the thumbturn on the room side. In the lock of this tool, it is not connected to the handle.'],
      hints: [['座学04の表で「動かす部品」の行を見てください。', 'Look at the row “What moves it” in the table on card 04.'],
        ['レバーハンドルが引き込むのはラッチボルトだけで、受座の舌とバネも、ラッチボルトに働く部品です。', 'The lever handle pulls in only the latch bolt, and the strike lip and the spring also work on the latch bolt.']] },
    // About the lock of this tool, from the outside: on some locks the
    // handle on the room side pulls the deadbolt in as well.
    { q: ['このツールの錠で、|本締まりの扉の|ハンドルを|室外側から|操作すると？', 'In the lock of this tool, what happens when you operate the handle of a deadbolted door from the outside?'],
      choices: [['デッドボルトも|引き込まれて、|扉が開く', 'The deadbolt is pulled in too, and the door opens'], ['ラッチボルトだけ|引き込まれ、|扉は開かない', 'Only the latch bolt is pulled in, and the door stays shut'], ['ハンドルが|動かず、|どちらの棒も|引き込まれない', 'The handle does not move, and neither bolt is pulled in']], correct: 1, card: '04', tryIt: ['deadbolted-handle', 'deadbolt', 4],
      why: ['このツールの錠では、室外側のハンドルも室内側と同じく、ラッチボルトだけを引き込みます。デッドボルトが受座に入ったままなので、扉は開きません。',
        'In the lock of this tool, the handle on the outside, like the one on the room side, pulls in only the latch bolt. The deadbolt stays in the strike, so the door does not open.'],
      hints: [['座学04の表のすぐ下の文を読み、ハンドルとつながっている棒を確かめましょう。', 'Read the sentences just under the table on card 04 and check which bolt the handle is connected to.'],
        ['このツールの錠では、デッドボルトはハンドルとつながっていないので、受座に入ったまま残ります。', 'In the lock of this tool, the deadbolt is not connected to the handle, so it stays in the strike.']] },
    { q: ['受座の裏に|ある箱の|名前は？', 'What is the box behind the strike called?'],
      choices: [['箱受', 'The strike box'], ['錠箱', 'The lock case'], ['フロント', 'The faceplate']], correct: 0, card: '02', tryIt: ['door-edge', 'door', 6],
      why: ['受座の裏で穴の奥を覆う箱は箱受（トロヨケとも呼びます）で、穴に入った棒の先はこの中に納まります。錠箱は扉の中にある箱です。',
        'The box behind the strike that closes off the back of the opening is the strike box; the tip of a bolt in the opening sits inside it. The lock case is the box inside the door.'],
      hints: [['座学02の図で、戸枠の側にある部品の名前を見てください。', 'In the drawing on card 02, look at the names of the parts on the frame side.'],
        ['錠箱とフロントは扉の側の部品で、戸枠の側の受座の裏には別の箱があります。', 'The lock case and the faceplate are on the door; behind the strike on the frame there is another box.']] },
    { q: ['ロック状態に|あたるのは|どれ？', 'Which state counts as locked?'],
      choices: [['本締まりだけ', 'Only deadbolted'], ['仮締まりと本締まり', 'Latched and deadbolted'], ['扉が開いた状態', 'Door open']], correct: 0, card: '06', tryIt: ['thumbturn-deadbolted', 'deadbolt', 3],
      why: ['仮締まりはハンドルで開くので、アンロック状態に含まれます。このツールの玄関錠では、ロック状態にあたるのは本締まりだけです。',
        'A latched door opens with the handle, so it counts as unlocked. In the front door lock of this tool, only the deadbolted state is locked.'],
      hints: [['座学06の状態図で、ハンドルを操作すると開く状態を除いてみましょう。', 'In the state diagram on card 06, leave out the states in which the handle opens the door.'],
        ['仮締まりの扉はハンドルを操作すれば開くので、施錠した状態とはいえません。', 'A latched door opens when you operate the handle, so it is not locked.']] },
    { q: ['ラッチボルトの|斜面が|室外側を|向いている扉は？', 'On which door does the bevel of the latch bolt face the outside?'],
      choices: [['外開き', 'An outswing door'], ['斜面の向きでは|決まらない', 'You cannot tell from the bevel'], ['内開き', 'An inswing door']], correct: 2, card: '05', tryIt: ['swing-compare', 'latch', 5],
      why: ['斜面は、扉が閉まるときに進む側を向きます。内開きの扉は室外側へ向かって閉まるので、斜面は室外側を向きます。',
        'The bevel faces the way the door moves as it closes. An inswing door closes toward the outside, so its bevel faces the outside.'],
      hints: [['座学05の図で、扉が閉まる向きの矢印と斜面の向きを比べましょう。', 'In the drawing on card 05, compare the arrows that show how each door closes with the way each bevel faces.'],
        ['斜面は、扉が閉まるときに進む側に向けて付けます。', 'The bevel is fitted to face the way the door moves as it closes.']] },
    { q: ['ラッチボルトを|逆向きに付けて|扉を閉めると？', 'What happens when you close a door whose latch bolt is fitted the wrong way round?'],
      choices: [['デッドボルトも|出て、|本締まりになる', 'The deadbolt comes out too, and the door is deadbolted'], ['平らな面が|受座に当たって|閉まらない', 'Its flat side meets the strike and it does not close'], ['斜面が|受座の舌を滑り、|ふだんどおり閉まる', 'The bevel slides along the strike lip, and it closes as usual']], correct: 1, card: '05', tryIt: ['latch-reversed', 'latch', 6],
      why: ['逆向きに付けると、受座の舌に当たるのが平らな面になります。平らな面は押されても引っ込まないので、扉は閉まりません。',
        'Fitted the wrong way round, the flat side meets the strike lip. The flat side does not go in when pushed, so the door does not close.'],
      hints: [['座学05の最後の段落を読んでください。', 'Read the last paragraph of card 05.'],
        ['受座の舌に押されて引っ込むのは斜面だけで、平らな面は引っ込みません。', 'Only the bevel goes in when the strike lip pushes it; the flat side does not.']] },
    { q: ['右勝手か|左勝手かを|決めるとき、|まず|確かめることは？', 'To tell a right-hand door from a left-hand one, what do you check first?'],
      choices: [['扉が|何でできているか', 'Which material the door is made of'], ['扉に錠が|いくつあるか', 'How many locks the door has'], ['どちら側から|見ているか', 'Which side you are looking from']], correct: 2, card: '03', tryIt: ['handing-out-right-other-side', 'door', 5],
      why: ['同じ扉でも、見る側を変えると蝶番の左右が入れ替わります。勝手を言うときは、どちら側から見ているかを先に確かめます。',
        'On the same door, the hinges change sides when you look from the other side. Before naming the hand, check which side you are looking from.'],
      hints: [['座学03で、見る側の決め方を書いた段落を読みましょう。', 'On card 03, read the paragraph about which side to look from.'],
        ['勝手は蝶番が右か左かで決まりますが、その左右は見る側によって変わります。', 'The hand depends on whether the hinges are on the right or the left, and that depends on the side you look from.']] },
    { q: ['1枚の引き戸で、|まっすぐな|デッドボルトが|施錠に|ならないのは|なぜ？', 'On a single sliding door, why does a straight deadbolt not lock it?'],
      choices: [['ボルトが短く、|受座の奥まで|届かないから', 'The bolt is too short to reach deep into the strike'], ['引き戸には|戸当たりがなく、|戸が止まらないから', 'A sliding door has no door stop, so nothing stops it'], ['ボルトが出る向きと|戸が滑る向きが|同じだから', 'The bolt comes out the same way the door slides']], correct: 2, card: '07', tryIt: ['hook-sliding-pull', 'hook', 2],
      why: ['1枚の引き戸では、ボルトは戸が滑る向きに出ています。戸を開ける動きがそのままボルトを抜く向きになるので、まっすぐな棒は抜けてしまいます。',
        'On a single sliding door, the bolt comes out the way the door slides. Opening the door pulls along the bolt, so a straight bar comes out.'],
      hints: [['座学07の表で「1枚の引き戸」を見てください。', 'Look at “A single sliding door” in the table on card 07.'],
        ['戸を開けるふだんの動きが、ボルトを受座から抜く向きと同じになっています。', 'Opening the door the usual way moves it in the same direction that pulls the bolt out of the strike.']] },
    { q: ['召合錠で、|まっすぐな|デッドボルトでは|受け止められず、|鎌デッドボルトなら|受け止められる|力は？', 'With a meeting-stile lock, which force does a hook bolt hold but a straight deadbolt does not?'],
      choices: [['2枚の戸を|前後に|引き離す力', 'Pulling the two panels apart front and back'], ['2枚の戸を|左右に|滑らせる力', 'Sliding the two panels sideways on their rails'], ['2枚の戸を|閉める向きに|押す力', 'Pushing the two panels the way they close']], correct: 0, card: '07', tryIt: ['hook-meeting-pull-apart', 'hook', 5],
      why: ['召合錠のボルトは前後の向きに出ています。前後に引き離す力はボルトを抜く向きに働くので、まっすぐな棒は抜け、鎌は受座の裏で止まります。',
        'The bolt of a meeting-stile lock comes out front to back. Pulling the panels apart front and back pulls along the bolt, so a straight bar comes out and a hook stops behind the strike.'],
      hints: [['座学07の表で「召合錠（引違い戸）」を見てください。', 'Look at “Meeting-stile lock (bypass sliding doors)” in the table on card 07.'],
        ['左右に滑らせる力はボルトと直角に交わるので、どちらのボルトでも戸は滑りません。', 'Sliding sideways is across the bolt, so neither bolt lets the panels slide.']] },
    { q: ['開き戸で、|まっすぐな|デッドボルトが|受座から|抜けるのは|いつ？', 'On a hinged door, when does a straight deadbolt come out of the strike?'],
      choices: [['扉を|閉める向きに|強く押したとき', 'When the door is pushed hard the way it closes'], ['隙間が|ボルトの出ている長さより|広がったとき', 'When the gap becomes greater than how far the bolt sticks out'], ['隙間が|ボルトの出ている長さより|狭いうち', 'While the gap is still less than how far the bolt sticks out']], correct: 1, card: '07', tryIt: ['hook-pry-out', 'hook', 6],
      why: ['まっすぐなデッドボルトは受座に差し込まれているだけです。こじられて扉と戸枠の隙間がボルトの出ている長さより広がると、受座から抜けます。',
        'A straight deadbolt only sits in the strike. When prying widens the gap between the door and the frame beyond how far the bolt sticks out, it comes out.'],
      hints: [['座学07の表で「開き戸」を見てください。', 'Look at “A hinged door” in the table on card 07.'],
        ['まっすぐな棒は受座に差し込まれているだけなので、隙間の広さと、ボルトの出ている長さを比べます。', 'A straight bar only sits in the strike, so compare the width of the gap with how far the bolt sticks out.']] },
    // About the privacy lock of this tool (it stops the handle outside):
    // the question names the toilet door of this tool, in short; the type
    // is said in the explanation and the hint (another type throws a small
    // deadbolt, card 1 of 「トイレのドア」).
    { q: ['このツールの|トイレの扉で、|表示錠を掛けて|外からハンドルを|操作すると？', 'On the toilet door of this tool, what happens when you set the privacy lock and operate the handle from outside?'],
      choices: [['ラッチボルトが|引き込まれて開く', 'The latch bolt is pulled in and the door opens'], ['ラッチボルトは|引き込まれない', 'The latch bolt is not pulled in'], ['表示が|「空き」に変わる', 'The indicator changes to Vacant']], correct: 1, card: '09', tryIt: ['privacy-locked', 'toilet', 2],
      why: ['このツールの表示錠（外側のハンドルを動かなくする型）を掛けると、外からハンドルを操作しても、ラッチボルトは引き込まれません。外から開けるには非常解錠を使います。表示錠には、つまみで小さなデッドボルトを出す型もあります。',
        'Once the privacy lock of this tool (the kind that stops the handle outside from moving) is set, operating the handle from outside does not pull the latch bolt in. To open the door from outside, use the emergency release. Some privacy locks throw a small deadbolt with the thumbturn instead.'],
      hints: [['座学09の、要点の下の2つ目の段落を読みましょう。', 'Read the second paragraph under the key point of card 09.'],
        ['このツールの表示錠（外側のハンドルを動かなくする型）は、外からハンドルでラッチボルトを引き込めないようにします。', 'The privacy lock of this tool (the kind that stops the handle outside from moving) keeps the handle outside from pulling the latch bolt in.']] },
    { q: ['ラッチボルトが|斜面に沿って|押し込まれて、|「使用中」の扉が|開いたとき、|表示は|どうなる？', 'When a door showing Occupied opens because its latch bolt was pushed in along its bevel, what does the indicator show?'],
      choices: [['「使用中」のまま', 'Still Occupied'], ['「空き」に変わる', 'It changes to Vacant'], ['表示が消える', 'It goes blank']], correct: 0, card: '10', tryIt: ['two-ways-push', 'toilet', 6],
      why: ['斜面を押されると、表示錠は外れないまま、ラッチボルトだけが押し込まれます。表示は「使用中」のままです。',
        'When the bevel is pushed, only the latch bolt is pushed in, and the privacy lock stays on. The indicator still shows Occupied.'],
      hints: [['座学10で、非常解錠で開けた場合と、ラッチボルトが斜面に沿って押し込まれた場合の違いを読みましょう。', 'On card 10, read how opening with the emergency release differs from the latch bolt being pushed in along its bevel.'],
        ['非常解錠は表示錠も外しますが、斜面を押されたときは、表示錠に何も起きません。', 'The emergency release takes off the privacy lock as well, but a push on the bevel does not touch it.']] },
    { q: ['デッドラッチで、|ラッチボルトが|動かないのは|どの組み合わせ？', 'On a deadlatch, in which case does the latch bolt stay put?'],
      // The guard pin in the words of the titles of the figures of card 12
      // (受座の面で押されている: the door shut; 押されていない: the door open).
      // The force is named by its cause only (斜面を押されたとき): a choice
      // does not say whether the latch bolt goes in.
      choices: [['ガードピンが|押されていない|状態|（出たまま）で、|斜面を|押されたとき', 'The guard pin is not held in (it is out), and the bevel is pushed'], ['ガードピンが|受座の面で|押されていて、|斜面を|押されたとき', 'The guard pin is held in by the strike, and the bevel is pushed'], ['ガードピンが|受座の面で|押されていて、|ハンドルを|操作したとき', 'The guard pin is held in by the strike, and the handle is operated']], correct: 1, card: '12',
      why: ['ガードピンが受座の面で押されていると、斜面を押されてもラッチボルトは動きません。ハンドルを操作すれば、いつでも引き込まれます。',
        'While the face of the strike holds the guard pin in, a push on the bevel does not move the latch bolt. The handle still pulls it in at any time.'],
      hints: [['座学12の4つの図の札を見比べましょう。', 'Compare the tags on the four drawings on card 12.'],
        ['4通りのうち、ラッチボルトが動かないのは1つだけで、ハンドルを操作したときはいつでも引き込まれます。', 'The latch bolt stays put in only one of the four cases, and the handle always pulls it in.']] },
    { q: ['ガードピンが|受座の穴に|入ってしまうと？', 'What happens if the guard pin goes into the strike opening?'],
      choices: [['扉が|戸枠に当たって|閉まらなくなる', 'The door hits the frame and no longer closes'], ['ハンドルを|操作しても|引き込まれなくなる', 'Operating the handle no longer pulls it in'], ['ふつうの|ラッチボルトと|同じになる', 'It works like an ordinary latch bolt']], correct: 2, card: '14',
      why: ['穴に入ったガードピンは、受座の面で押し込まれずに出たままです。斜面を押されると、ラッチボルトはガードピンといっしょに押し込まれます。',
        'A guard pin in the opening is not pressed in by the face of the strike and stays out. When the bevel is then pushed, the latch bolt is pushed in together with the pin.'],
      hints: [['座学14の3つの図で、「押し込まれる」の札が付いた図を見てください。', 'Among the three drawings on card 14, look at the ones tagged “Pushed in”.'],
        ['ガードピンが働くのは、受座の面に当たって押し込まれているときだけです。', 'The guard pin works only while the face of the strike holds it in.']] },
    // 17: what catches by itself (the latch bolt and the deadlatch), and of
    // those two, which a push on the bevel does not open (the deadlatch).
    // The latch bolt alone does not lock (latched, card 06).
    { q: ['扉を閉めるだけで|掛かり、|斜面を押されても|開かないのは|どれ？', 'Which catches when you just close the door, and is not opened by a push on the bevel?'],
      choices: [['ラッチボルト', 'The latch bolt'], ['デッドラッチ', 'The deadlatch'], ['デッドボルト', 'The deadbolt']], correct: 1, card: '13',
      why: ['閉めるだけで掛かるのは、ラッチボルトとデッドラッチです。そのうち斜面を押されても開かないのは、ガードピンが受座の面で押し込まれたデッドラッチです。デッドボルトは、鍵かサムターンで出したときだけ掛かります。',
        'The latch bolt and the deadlatch catch when you just close the door. Of the two, a push on the bevel does not open the deadlatch, whose guard pin is held in by the face of the strike. The deadbolt catches only when a key or the thumbturn throws it.'],
      hints: [['座学13の表で「締まり方」と「斜面を押されると」の行を見比べましょう。', 'Compare the rows “How it catches” and “When the bevel is pushed” in the table on card 13.'],
        ['閉めるだけで掛かる2つのうち、ガードピンが付いているほうです。', 'Of the two that catch when you close the door, it is the one with a guard pin.']] },
    { q: ['内開きの扉で、|室外側から|扉の端の隙間が|見えにくいのは|なぜ？', 'On an inswing door, why is the gap at the door edge hard to see from the outside?'],
      choices: [['戸当たりが|室外側から|隙間を覆うから', 'The door stop covers the gap from the outside'], ['受座の舌が|室外側に曲がり、|隙間をふさぐから', 'The strike lip bends to the outside and closes the gap'], ['ラッチボルトが|長く、|隙間を|内側から|ふさぐから', 'The latch bolt is long and fills the gap from inside']], correct: 0, card: '15',
      why: ['内開きの扉は、室外側の戸当たりに当たって止まります。戸当たりが隙間を覆うので、室外側からは隙間もラッチボルトも見えにくくなります。',
        'An inswing door stops against the door stop on the outside. The door stop covers the gap, so from the outside you can hardly see the gap or the latch bolt.'],
      hints: [['座学15の図で、見る人の視線がどこでさえぎられるかを見ましょう。', 'In the drawing on card 15, see where the view of the person outside is blocked.'],
        ['内開きの扉では、戸当たりが室外側にあります。', 'On an inswing door, the door stop is on the outside.']] },
    { q: ['鍵を|持っていない人でも、|室内側からは|本締まりを|外せるのは|なぜ？', 'Why can someone without a key take off the deadbolt from the room side?'],
      choices: [['室内側の|サムターンで|動かせるから', 'The thumbturn on the room side moves it'], ['室内側からは、|バネで|デッドボルトが|戻るから', 'From the room side, a spring pulls the deadbolt back'], ['室内側の|鍵穴には、|どの鍵でも|入るから', 'Any key fits the keyhole on the room side']], correct: 0, card: '16', tryIt: ['thumbturn-inside', 'deadbolt', 5],
      why: ['室内側にはサムターンがあり、鍵がなくてもデッドボルトを動かせます。中にいる人が、鍵がなくても外へ出られるようにするためです。',
        'The room side has a thumbturn that moves the deadbolt without a key. It lets people inside get out without one.'],
      hints: [['座学16の、要点の下の最初の段落を読みましょう。', 'Read the first paragraph under the key point of card 16.'],
        ['室外側からは合う鍵で動かす作りの錠も、室内側からは別の部品で動かせます。', 'A lock made to be moved with the correct key from the outside has another part that moves it from the room side.']] },
    { q: ['外開きの扉が|室内側へ|開かないのは|なぜ？', 'Why does an outswing door not open toward the room side?'],
      choices: [['ラッチボルトが|受座に掛かって、|扉を止めるから', 'The latch bolt catches in the strike and keeps the door from moving'], ['戸当たりが|室内側にあり、|扉が当たって|止まるから', 'The door stop is on the room side and the door stops against it'], ['蝶番が|室内側にあり、|扉を|引き止めるから', 'The hinges are on the room side and hold the door back']], correct: 1, card: '03', tryIt: ['swing-stop-out', 'door', 3],
      why: ['外開きの扉では、蝶番が室外側に、戸当たりが室内側にあります。扉は戸当たりに当たって止まるので、室内側へは開きません。',
        'On an outswing door, the hinges are on the outside and the door stop is on the room side. The door stops against the door stop, so it does not open toward the room.'],
      hints: [['座学03の、要点の下の最初の段落を読みましょう。「ドアまわり」タブで、閉めた扉を反対の向きに動かしたときも思い出してください。', 'Read the first paragraph under the key point of card 03. Also recall what happened in the Door and frame tab when you moved a closed door the other way.'],
        ['蝶番は扉が開く側に、戸当たりはその反対の側にあります。', 'The hinges are on the side the door opens to, and the door stop is on the other side.']] }
  ];
  // Two questions show a small figure between the question and the
  // choices, drawn with LatchSection as in the tabs (no new way of
  // drawing). A figure shows what the question is about, never the right
  // answer: question 7 has the section of card 5 of 「ラッチボルト」 (cut at
  // the latch bolt) for its door whose bevel faces the outside, shut, close
  // round the latch bolt so that the bevel is named, without the name of
  // its swing and without the arrow of its closing; question 16 has the
  // opening that is too large of card 14, the door shut and still (no
  // push, no tag of what happens). caption: the line under the figure;
  // title: its name read aloud.
  const FIGURES = {
    7: {
      title: ['斜面が室外側を向いたラッチボルト（真上から見た断面）', 'A latch bolt whose bevel faces the outside (cut and seen from above)'],
      caption: ['図：扉を閉めた状態を真上から見た断面です。ラッチボルトの斜面が、室外側（上）を向いています。', 'Drawing: a closed door seen from above, cut at the latch bolt. The bevel of the latch bolt faces the outside (up).'],
      opts: { view: 'latch', rows: [{ cut: 'latch', swing: 'in', mount: 'correct', gap: 0, latch: 1, deadbolt: 0, pin: 'none', strike: 'fit', marks: {} }] }
    },
    16: {
      title: ['ガードピンが受座の穴に入った扉（真上から見た断面）', 'A guard pin that has gone into the strike opening (cut and seen from above)'],
      caption: ['図：扉を閉めた状態を真上から見た断面です。受座の穴が大きすぎて、ガードピンが穴に入っています。', 'Drawing: a closed door seen from above, cut at the latch bolt. The strike opening is too large, and the guard pin has gone into it.'],
      opts: lang => ({ view: 'latch', rows: [{ title: lang === 'en' ? 'Opening too large' : '大きすぎる穴', cut: 'latch', swing: 'in', mount: 'correct', gap: 0, latch: 1, deadbolt: 0,
        pin: C.strikePin('large'), strike: 'large', marks: { pinNote: lang === 'en' ? 'In the opening' : '穴に入った' } }] })
    }
  };
  const figureId = (n, print) => 'quiz-' + (print ? 'print-' : '') + 'fig-' + pad(n);

  // The sections: their titles and how many questions each holds.
  const SECTIONS = [
    { title: ['2本の棒と|3つの状態', 'Two bolts and three states'], count: 8 },
    { title: ['勝手と|鎌デッドボルト', 'Handing and hook bolts'], count: 4 },
    { title: ['トイレの扉と|デッドラッチ', 'Toilet doors and deadlatches'], count: 5 },
    { title: ['戸当たりと|玄関の錠', 'Door stops and front door locks'], count: 3 }
  ];

  const TEXT = {
    guide: ['20問の3択で、タブと座学の要点を確かめます。', 'Check the main points of the tabs and the lessons with 20 questions of three choices.'],
    intro: ['答えを1つ選んでください。まちがえても、解き直すか次の問題に進めます。', 'Choose one answer. If you get it wrong, try again or move on.'],
    picker: ['問題', 'Question'],
    // Read once after a number is chosen: the question changed, and the
    // focus stays on the menu (so that the arrow keys can go on choosing).
    shown: ['問{N}を表示しています。', 'Showing question {N}.'],
    progress: ['正解数', 'Solved'],
    solved: ['{N}問正解', '{N} solved'],
    number: ['問{N}：', 'Question {N}: '],
    wait: ['答えを選ぶと、ここに結果が出ます。', 'Choose an answer to see the result here.'],
    right: ['正解です。', 'Correct. '],
    wrong: ['ちがいます。', 'Incorrect. '],
    noteRight: ['（正解）', ' (correct)'],
    noteWrong: ['（まちがい）', ' (incorrect)'],
    review: ['座学{C}を読む', 'Read card {C}'],
    // Under the explanation of a right answer: the card of a tab where the
    // same thing can be moved (a link to its scene).
    tryIt: ['動かして確かめる：', 'Try it: '],
    tabCard: ['「{T}」タブの{N}', 'card {N} of the {T} tab'],
    prev: ['← 前の問題へ', '← Previous'],
    next: ['次の問題へ →', 'Next question →'],
    // Under the buttons while the next one cannot be pressed yet.
    nextWhy: ['答えを選ぶと押せます。答えずにほかの問題へ移るときは、上の' + UI.nw('「問題」') + 'の欄で番号を選びます。', 'You can press it after choosing an answer. To go to another question without answering, choose its number under Question at the top.'],
    later: ['あとで答える', 'Answer later'],
    results: ['結果を見る', 'See results'],
    backResults: ['結果に戻る', 'Back to results'],
    skipBack: ['保留して結果に戻る', 'Skip and return to results'],
    nextMissed: ['次のまちがえた問題へ（問{N}）', 'Next missed question (Q{N})'],
    skipTo: ['保留して問{N}へ', 'Skip to Q{N}'],
    nextPending: ['次の未回答へ（問{N}）', 'Next unanswered (Q{N})'],
    reviewing: ['復習中\u3000残り{N}問（問{L}）', 'Review · {N} left ({L})'],
    reviewDone: ['復習完了', 'Review complete'],
    resultsTitle: ['解答結果', 'Results'],
    // 全問正解 only when every question was right on the first try; with
    // retries, the line says that they are counted.
    allSolved: ['全問正解です。', 'All solved. '],
    allRetried: ['解き直しを含めて、{N}問すべてに正解しました。', 'All {N} solved, counting retries. '],
    // Each count keeps together on a narrow screen (a line breaks between
    // the two, never inside one).
    score: [UI.nw('初回で正解：{F}問') + '\u3000' + UI.nw('解き直して正解：{R}問'), 'Correct on the first try: {F}. After a retry: {R}.'],
    missed: ['まちがえた問題（{N}問）：問{L}', 'Incorrect ({N}): {L}'],
    pending: ['未回答（{N}問）：問{L}', 'Unanswered ({N}): {L}'],
    retried: ['解き直して正解（{N}問）：問{L}', 'Correct after a retry ({N}): {L}'],
    perfect: ['20問とも初回で正解しました。', 'You answered all 20 questions correctly on the first try.'],
    // Under the lines of numbers: for each question missed at least once
    // (still missed, or solved after a retry), the places it already has
    // (its lesson card, and the card of a tab where the same can be moved).
    // The cards opened from here show 「← 結果に戻る」.
    reviewLead: ['一度でもまちがえた問題は、次の所で確かめられます。', 'Where to go over the questions you got wrong at least once:'],
    reviewNum: ['問{N}：', 'Q{N}: '],
    reviewTry: ['動かして確かめる', 'Try it out'],
    reviewWhere: ['（' + UI.nw('「{T}」タブの{N}') + '）', ' (card {N} of the {T} tab)'],
    reviewSep: ['／', ' / '],
    // Always in the results, all right or not: where to go after the quiz.
    nextStep: ['次に：' + UI.lesson('19', '座学19') + 'で自宅の扉を目で見る／' + UI.lesson('20', '座学20') + 'の関連ツールでシリンダーの中を見る',
      'Next: check your own door by eye with ' + UI.lesson('19', 'card 19') + ', and look inside a cylinder with the related tools on ' + UI.lesson('20', 'card 20') + '.'],
    retry: ['問{N}を解き直す', 'Retry question {N}'],
    goTo: ['問{N}に進む', 'Go to question {N}'],
    storage: ['ページを読み込み直すと、解答と得点は消えます。', 'Reloading the page clears your answers and score.'],
    reset: ['最初からやり直す', 'Restart quiz'],
    undo: ['やり直しを取り消す', 'Undo restart'],
    range: ['〜', '–'],
    join: ['・', ', '],
    // The sheet printed in place of the quiz: the 20 questions with their
    // choices, and the answers on a page of their own.
    print: {
      title: ['確認問題（20問）', 'Quiz (20 questions)'],
      lead: ['各問の答えを1つ選んでください。答えと短い説明は、最後のページにあります。', 'Choose one answer for each question. The answers, with short explanations, are on the last page.'],
      question: ['問{N}：', 'Question {N}: '],
      answers: ['答え', 'Answers'],
      review: ['（復習：座学{C}）', ' (Review: card {C} in the Learn tab)']
    },
    questions: QUESTIONS,
    sections: SECTIONS
  };

  // ---- State, in memory only (never saved). records: per question, the
  // wrong choices, whether it is solved and whether on the first try.
  // mode: 'all' (in order), 'review' (the missed ones), 'pending' (the
  // unanswered ones) or 'results'. back: where the quiz was when a lesson
  // card was opened. beforeReset: one restart can be undone until the
  // next answer.
  const fresh = () => QUESTIONS.map(() => ({ wrong: [], right: false, first: false }));
  const state = { records: fresh(), q: 0, mode: 'all', back: null, beforeReset: null };
  let ctx = null, nodes = new Map();
  // The elements of the panel, looked up once after each build of the page.
  const $ = id => {
    if (!nodes.has(id)) nodes.set(id, ctx.$(id));
    return nodes.get(id);
  };

  const cardId = i => 'card-quiz-' + pad(i + 1);
  const optionId = (i, j) => 'quiz-opt-' + pad(i + 1) + '-' + j;
  const sectionOf = i => {
    let end = 0;
    for (let s = 0; s < SECTIONS.length; s += 1) { end += SECTIONS[s].count; if (i < end) return s; }
    return SECTIONS.length - 1;
  };

  // ---- Markup.

  // The line under the explanation that opens a card of a tab (UI.scene).
  function tryLine(Q, c) {
    if (!Q.tryIt) return '';
    const tab = C.TABS.find(t => t.id === Q.tryIt[1]);
    const words = UI.fill(c.t(TEXT.tabCard), { T: UI.plain(c.t([tab.ja, tab.en])), N: Q.tryIt[2] });
    return '<span class="quiz-try">' + UI.html(c.t(TEXT.tryIt) + UI.scene(Q.tryIt[0], words)) + '</span>';
  }
  // The small figure of a question (FIGURES), under the question: an empty
  // frame drawn in bind(), and its line.
  function figure(i, c, print) {
    const F = FIGURES[i + 1];
    if (!F) return '';
    return '<figure class="quiz-figure">' + UI.stage({ id: figureId(i + 1, print), figure: 'fig-quiz-' + (print ? 'print-' : '') + pad(i + 1), cls: 'quiz-stage' }) +
      '<figcaption class="note quiz-figure-note">' + UI.html(c.t(F.caption)) + '</figcaption></figure>';
  }
  function drawFigures(c) {
    const S = root.LatchSection;
    Object.keys(FIGURES).forEach(k => {
      const F = FIGURES[k], opts = typeof F.opts === 'function' ? F.opts(c.lang) : F.opts;
      [false, true].forEach(print => {
        const svg = c.$(figureId(Number(k), print));
        if (!svg || !S || typeof S.draw !== 'function') return;
        S.draw(svg, Object.assign({ lang: c.lang, frame: true, names: 'all', pick: null, travel: 0, title: c.t(F.title), desc: UI.plain(c.t(F.caption)) }, opts));
      });
    });
  }
  function question(Q, i, c) {
    const n = pad(i + 1);
    return '<article class="card quiz-card" id="card-quiz-' + n + '" aria-labelledby="card-quiz-' + n + '-head" data-result="none"' + (i === state.q ? '' : ' hidden') + '>' +
      '<h3 class="card-head" id="card-quiz-' + n + '-head" tabindex="-1"><span class="num" aria-hidden="true">' + (i + 1) + '</span>' +
      '<span class="card-title"><span class="sr-only">' + UI.esc(UI.fill(c.t(TEXT.number), { N: i + 1 })) + '</span>' + UI.html(c.t(Q.q)) + '</span></h3>' +
      figure(i, c, false) +
      '<div class="quiz-options" role="group" aria-labelledby="card-quiz-' + n + '-head">' + Q.choices.map((choice, j) =>
        '<button type="button" class="quiz-option" id="quiz-opt-' + n + '-' + j + '" aria-pressed="false" data-mark="none">' +
        '<span class="quiz-mark" id="quiz-mark-' + n + '-' + j + '" aria-hidden="true">' + (j + 1) + '</span>' +
        '<span class="quiz-choice">' + UI.html(c.t(choice)) + '</span><span class="sr-only" id="quiz-note-' + n + '-' + j + '"></span></button>').join('') + '</div>' +
      // The four messages share one place, so the review link never moves.
      '<div class="quiz-result" id="quiz-result-' + n + '">' +
      '<p class="quiz-wait">' + UI.html(c.t(TEXT.wait)) + '</p>' +
      '<p class="quiz-right"><b>' + UI.esc(c.t(TEXT.right)) + '</b>' + UI.html(c.t(Q.why)) + tryLine(Q, c) + '</p>' +
      '<p class="quiz-wrong"><b>' + UI.esc(c.t(TEXT.wrong)) + '</b>' + UI.html(c.t(Q.hints[0])) + '</p>' +
      '<p class="quiz-again"><b>' + UI.esc(c.t(TEXT.wrong)) + '</b>' + UI.html(c.t(Q.hints[1])) + '</p></div>' +
      '<a href="#theory-' + Q.card + '" class="quiz-review" id="quiz-review-' + n + '">' + UI.esc(UI.fill(c.t(TEXT.review), { C: Q.card })) + '</a>' +
      '<p class="sr-only" id="quiz-feedback-' + n + '" role="status" aria-live="polite" aria-atomic="true"></p>' +
      '</article>';
  }

  // The sheet that prints in place of the quiz (hidden on screen, quiz.css):
  // the four sections with the 20 questions and their choices, numbered as
  // on screen, then the answers on a page of their own (the number and the
  // words of the right choice, the explanation and the lesson card). Built
  // from the same questions, in the language of the page.
  function printSheet(c) {
    const P = TEXT.print;
    let first = 0;
    const sections = SECTIONS.map(section => {
      const items = QUESTIONS.slice(first, first + section.count).map((Q, k) => {
        const i = first + k;
        return '<li class="quiz-print-q" id="quiz-print-q-' + pad(i + 1) + '"><p class="quiz-print-text"><b>' + UI.esc(UI.fill(c.t(P.question), { N: i + 1 })) + '</b>' + UI.html(c.t(Q.q)) + '</p>' +
          figure(i, c, true) +
          '<ol class="quiz-print-choices">' + Q.choices.map((choice, j) => '<li><span class="quiz-print-mark">' + (j + 1) + '</span>' + UI.html(c.t(choice)) + '</li>').join('') + '</ol></li>';
      }).join('');
      first += section.count;
      return '<h3 class="quiz-print-section">' + UI.html(c.t(section.title)) + '</h3><ol class="quiz-print-list">' + items + '</ol>';
    }).join('');
    const answers = QUESTIONS.map((Q, i) => '<li class="quiz-print-a" id="quiz-print-a-' + pad(i + 1) + '"><p><b>' +
      UI.esc(UI.fill(c.t(P.question), { N: i + 1 })) + '<span class="quiz-print-mark">' + (Q.correct + 1) + '</span>' + UI.esc(UI.plain(c.t(Q.choices[Q.correct]))) + '</b></p>' +
      '<p class="quiz-print-why">' + UI.esc(UI.plain(c.t(Q.why))) + UI.esc(UI.fill(c.t(P.review), { C: Q.card })) + '</p></li>').join('');
    return '<section class="quiz-print" id="quiz-print" aria-labelledby="quiz-print-title">' +
      '<h2 class="quiz-print-title" id="quiz-print-title">' + UI.esc(c.t(P.title)) + '</h2><p class="quiz-print-lead">' + UI.esc(c.t(P.lead)) + '</p>' + sections +
      '<section class="quiz-print-answers" id="quiz-print-answers" aria-labelledby="quiz-print-answers-title"><h2 class="quiz-print-title" id="quiz-print-answers-title">' + UI.esc(c.t(P.answers)) + '</h2>' +
      '<ol class="quiz-print-list">' + answers + '</ol></section></section>';
  }

  function panel(c) {
    const total = QUESTIONS.length;
    const nav = '<div class="quiz-nav" id="quiz-nav">' +
      '<span class="quiz-picker" id="quiz-picker"><label for="quiz-index" id="quiz-index-label">' + UI.esc(c.t(TEXT.picker)) + '</label>' +
      '<select id="quiz-index">' + QUESTIONS.map((_, i) => '<option value="' + i + '"' + (i === state.q ? ' selected' : '') + '>' + (i + 1) + ' / ' + total + '</option>').join('') + '</select>' +
      '<span class="sr-only" id="quiz-index-status" role="status" aria-live="polite" aria-atomic="true"></span></span>' +
      '<span class="quiz-remaining" id="quiz-remaining" role="status" hidden></span>' +
      '<progress id="quiz-progress" max="' + total + '" value="0" aria-label="' + UI.esc(c.t(TEXT.progress)) + '"></progress>' +
      '<span class="quiz-progress-text" id="quiz-progress-text"></span></div>';
    let first = 0;
    const sections = SECTIONS.map((section, s) => {
      const body = QUESTIONS.slice(first, first + section.count).map((Q, k) => question(Q, first + k, c)).join('');
      first += section.count;
      return UI.group({ id: 'quiz-g' + (s + 1), title: section.title, body: body }, c);
    }).join('');
    return UI.guide(TEXT.guide, c) + nav +
      '<p class="quiz-intro" id="quiz-title" tabindex="-1">' + UI.html(c.t(TEXT.intro)) + '</p>' + sections +
      '<div class="quiz-actions" id="quiz-actions"><button type="button" id="quiz-prev"></button><button type="button" class="primary" id="quiz-next" aria-describedby="quiz-next-why"></button></div>' +
      '<p class="small quiz-next-why" id="quiz-next-why" hidden>' + UI.html(c.t(TEXT.nextWhy)) + '</p>' +
      '<div class="card quiz-end" id="quiz-end"><div class="quiz-summary" id="quiz-summary">' +
      '<h2 class="quiz-results-title" id="quiz-results-title" hidden>' + UI.esc(c.t(TEXT.resultsTitle)) + '</h2>' +
      '<p class="quiz-score" id="quiz-score" role="status" tabindex="-1"></p><p class="quiz-recap small" id="quiz-recap" hidden></p>' +
      '<div class="quiz-review-box" id="quiz-review-box" hidden><p class="small quiz-review-lead">' + UI.html(c.t(TEXT.reviewLead)) + '</p>' +
      '<ul class="quiz-review-list small" id="quiz-review-list"></ul></div>' +
      '<p class="small quiz-next-step" id="quiz-next-step" hidden>' + UI.html(c.t(TEXT.nextStep)) + '</p>' +
      '<button type="button" class="primary" id="quiz-resume" hidden></button>' +
      '<p class="small" id="quiz-storage" hidden>' + UI.esc(c.t(TEXT.storage)) + '</p></div>' +
      '<button type="button" id="quiz-reset">' + UI.esc(c.t(TEXT.reset)) + '</button></div>' + printSheet(c);
  }

  // ---- What the state looks like on screen.

  function summary() {
    const missed = [], pending = [], retried = [];
    state.records.forEach((r, i) => {
      if (!r.right) (r.wrong.length ? missed : pending).push(i + 1);
      else if (!r.first) retried.push(i + 1);
    });
    // Skipped questions stay in the results for another pass.
    return { missed, pending, retried, next: missed.find(n => n > state.q + 1), nextPending: pending.find(n => n > state.q + 1) };
  }
  // 「1〜3・5」: runs of three or more as a range.
  function numbers(list) {
    const out = [];
    for (let i = 0; i < list.length; i += 1) {
      const start = list[i];
      while (list[i + 1] === list[i] + 1) i += 1;
      const end = list[i];
      if (end === start) out.push(start);
      else if (end === start + 1) out.push(start, end);
      else out.push(start + ctx.t(TEXT.range) + end);
    }
    return out.join(ctx.t(TEXT.join));
  }

  // One line of the list of places to review: 「問16：座学14を読む」, and
  // 「／動かして確かめる（「…」タブのN）」 when the question has such a card.
  function reviewLine(n) {
    const t = ctx.t, Q = QUESTIONS[n - 1];
    let s = UI.fill(t(TEXT.reviewNum), { N: n }) + UI.lesson(Q.card, UI.fill(t(TEXT.review), { C: Q.card }));
    if (Q.tryIt) {
      const tab = C.TABS.find(x => x.id === Q.tryIt[1]);
      s += t(TEXT.reviewSep) + UI.scene(Q.tryIt[0], t(TEXT.reviewTry)) + UI.fill(t(TEXT.reviewWhere), { T: UI.plain(t([tab.ja, tab.en])), N: Q.tryIt[2] });
    }
    return s;
  }
  function renderReview(s, recap) {
    const list = recap ? s.missed.concat(s.retried).sort((a, b) => a - b) : [];
    $('quiz-review-box').hidden = !list.length;
    $('quiz-next-step').hidden = !recap;
    const box = $('quiz-review-list'), key = list.join(',');
    if (box.getAttribute('data-list') === key) return;
    box.setAttribute('data-list', key);
    const doc = root.document;
    box.replaceChildren.apply(box, list.map(n => {
      const li = doc.createElement('li');
      li.className = 'quiz-review-item';
      li.id = 'quiz-review-item-' + pad(n);
      UI.setRich(li, reviewLine(n));
      return li;
    }));
  }

  function render() {
    if (!ctx) return;
    const t = ctx.t, set = (id, s) => UI.setText($(id), s);
    const records = state.records, total = records.length, q = state.q;
    const solved = records.filter(r => r.right).length, first = records.filter(r => r.first).length;
    const review = state.mode === 'review', recap = state.mode === 'results', filling = state.mode === 'pending';
    const s = summary();
    $('quiz-index').value = String(q);
    $('quiz-picker').hidden = review;
    $('quiz-remaining').hidden = !review;
    if (review) set('quiz-remaining', s.missed.length ? UI.fill(t(TEXT.reviewing), { N: s.missed.length, L: numbers(s.missed) }) : t(TEXT.reviewDone));
    $('quiz-title').hidden = q !== 0 || review || filling || recap;
    $('quiz-actions').hidden = recap;
    $('quiz-results-title').hidden = !recap;
    $('quiz-storage').hidden = !recap;
    $('quiz-progress').setAttribute('value', String(solved));
    set('quiz-progress-text', UI.fill(t(TEXT.solved), { N: solved }));
    SECTIONS.forEach((_, k) => { $('quiz-g' + (k + 1)).hidden = k !== sectionOf(q); });
    records.forEach((r, i) => {
      const Q = QUESTIONS[i], n = pad(i + 1), box = $(cardId(i));
      box.hidden = i !== q;
      box.setAttribute('data-result', r.right ? 'right' : r.wrong.length > 1 ? 'again' : r.wrong.length ? 'wrong' : 'none');
      set('quiz-feedback-' + n, r.right ? t(TEXT.right) + t(Q.why)
        : r.wrong.length > 1 ? t(TEXT.wrong) + t(Q.hints[1]) : r.wrong.length ? t(TEXT.wrong) + t(Q.hints[0]) : '');
      for (let j = 0; j < 3; j += 1) {
        const wrong = r.wrong.indexOf(j) >= 0, correct = r.right && j === Q.correct, option = $(optionId(i, j));
        option.setAttribute('data-mark', wrong ? 'wrong' : correct ? 'correct' : 'none');
        option.setAttribute('aria-disabled', String(wrong || r.right));
        option.setAttribute('aria-pressed', String(correct));
        set('quiz-mark-' + n + '-' + j, wrong ? '×' : correct ? '✓' : String(j + 1));
        set('quiz-note-' + n + '-' + j, wrong ? t(TEXT.noteWrong) : correct ? t(TEXT.noteRight) : '');
      }
    });
    const answered = records[q].right || records[q].wrong.length > 0;
    $('quiz-prev').hidden = (review && !s.next) || (filling && !s.nextPending && answered);
    $('quiz-prev').disabled = !review && !filling && q === 0;
    set('quiz-prev', filling && !answered ? t(TEXT.later) : review || filling ? t(TEXT.backResults) : t(TEXT.prev));
    $('quiz-next').disabled = !answered;
    $('quiz-next-why').hidden = answered || state.mode !== 'all';
    const resultsLabel = t(TEXT.results);
    if (filling) set('quiz-next', s.nextPending ? UI.fill(t(TEXT.nextPending), { N: s.nextPending }) : resultsLabel);
    else if (!review) set('quiz-next', q < total - 1 && solved < total ? t(TEXT.next) : resultsLabel);
    else if (!s.next) set('quiz-next', records[q].right ? t(TEXT.backResults) : t(TEXT.skipBack));
    else set('quiz-next', UI.fill(t(records[q].right ? TEXT.nextMissed : TEXT.skipTo), { N: s.next }));
    const done = solved === total;
    const head = !done ? '' : first === total ? t(TEXT.allSolved) : UI.fill(t(TEXT.allRetried), { N: total });
    UI.setRich($('quiz-score'), head + UI.fill(t(TEXT.score), { F: first, R: solved - first }));
    $('quiz-recap').hidden = !recap;
    $('quiz-resume').hidden = !recap || done;
    if (recap) {
      const lines = [];
      const add = (list, key) => { if (list.length) lines.push(UI.fill(t(TEXT[key]), { N: list.length, L: numbers(list) })); };
      add(s.missed, 'missed');
      add(s.pending, 'pending');
      add(s.retried, 'retried');
      set('quiz-recap', lines.join('\n') || t(TEXT.perfect));
      if (!done) set('quiz-resume', UI.fill(t(s.missed.length ? TEXT.retry : TEXT.goTo), { N: s.missed[0] || s.pending[0] }));
    }
    renderReview(s, recap);
    set('quiz-reset', state.beforeReset ? t(TEXT.undo) : t(TEXT.reset));
    $('quiz-reset').disabled = !state.beforeReset && !records.some(r => r.right || r.wrong.length);
  }

  // The lesson cards drop their way back once the quiz moves on.
  function clearLearnBack() {
    const learn = root.LatchLearnTab;
    if (learn && learn.clearBack) learn.clearBack();
  }
  // Start reading from the top of the panel (the tabs stay at the top).
  function showPanelTop() {
    const doc = root.document, header = doc && doc.querySelector('header');
    if (!header) return;
    const top = header.offsetHeight;
    if (root.scrollY > top) root.scrollTo(0, top);
  }
  // stay: the number was chosen in the menu, which keeps the focus (on a
  // closed menu the arrow keys change the choice, one question at a time);
  // the change is read once instead.
  function showQuestion(index, mode, stay) {
    state.q = Math.max(0, Math.min(QUESTIONS.length - 1, index));
    state.mode = mode || 'all';
    state.back = null;
    clearLearnBack();
    render();
    if (state.mode === 'results') {
      $('quiz-score').focus({ preventScroll: true });
      $('quiz-summary').scrollIntoView({ block: 'nearest' });
      return;
    }
    showPanelTop();
    UI.setText($('quiz-index-status'), stay ? UI.fill(ctx.t(TEXT.shown), { N: state.q + 1 }) : '');
    if (stay) return;
    $(cardId(state.q) + '-head').focus({ preventScroll: true });
  }
  function choose(i, j) {
    const record = state.records[i];
    if (record.right || record.wrong.indexOf(j) >= 0) return;
    state.beforeReset = null;
    if (j === QUESTIONS[i].correct) { record.right = true; record.first = record.wrong.length === 0; }
    else record.wrong.push(j);
    render();
    // Keep the result and the button to go on in view.
    $('quiz-actions').scrollIntoView({ block: 'nearest' });
  }

  function bind(c) {
    ctx = c;
    nodes = new Map();
    drawFigures(c);
    $('quiz-index').addEventListener('change', event => showQuestion(Number(event.target.value), null, true));
    $('quiz-prev').addEventListener('click', () => {
      if (state.mode === 'review' || state.mode === 'pending') showQuestion(state.q, 'results');
      else if (state.q > 0) showQuestion(state.q - 1);
    });
    $('quiz-next').addEventListener('click', () => {
      const record = state.records[state.q];
      if (!record.right && !record.wrong.length) return;
      const s = summary();
      if (state.mode === 'review') { if (s.next) return showQuestion(s.next - 1, 'review'); }
      else if (state.mode === 'pending') { if (s.nextPending) return showQuestion(s.nextPending - 1, 'pending'); }
      else if (state.q < QUESTIONS.length - 1 && !state.records.every(r => r.right)) return showQuestion(state.q + 1);
      return showQuestion(state.q, 'results');
    });
    $('quiz-resume').addEventListener('click', () => {
      const s = summary();
      if (s.missed.length) showQuestion(s.missed[0] - 1, 'review');
      else if (s.pending.length) showQuestion(s.pending[0] - 1, 'pending');
    });
    $('quiz-reset').addEventListener('click', () => {
      if (state.beforeReset) {
        const saved = state.beforeReset;
        state.beforeReset = null;
        state.records = saved.records;
        showQuestion(saved.q, saved.mode);
        return;
      }
      state.beforeReset = { records: state.records, q: state.q, mode: state.mode };
      state.records = fresh();
      showQuestion(0);
    });
    // A lesson card opened from the results (the list of places to review,
    // or the next step) shows 「← 結果に戻る」 and comes back to the results.
    // The links to the cards of the tabs are scenes (app.js gives them the
    // same way back).
    $('quiz-end').addEventListener('click', event => {
      const link = event.target && event.target.closest ? event.target.closest('a[data-lesson]') : null;
      if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      state.back = { q: state.q, mode: state.mode };
      ctx.follow('learn', { card: 'theory-' + link.getAttribute('data-lesson'), back: state.q + 1, results: state.mode === 'results' });
    });
    QUESTIONS.forEach((Q, i) => {
      for (let j = 0; j < 3; j += 1) $(optionId(i, j)).addEventListener('click', () => choose(i, j));
      $('quiz-review-' + pad(i + 1)).addEventListener('click', event => {
        event.preventDefault();
        state.back = { q: i, mode: state.mode };
        ctx.follow('learn', { card: 'theory-' + Q.card, back: i + 1, results: state.mode === 'results' });
      });
    });
    render();
  }

  // ctx.go('quiz', { question, results }): back from a lesson card (or from
  // the link at the top of 「座学」 without a question).
  function reveal(opts, c) {
    ctx = c || ctx;
    const o = opts || {};
    const n = Number(o.question);
    if (Number.isInteger(n) && n >= 1 && n <= QUESTIONS.length) {
      const index = n - 1;
      const mode = state.back && state.back.q === index ? state.back.mode : o.results ? 'results' : 'all';
      state.back = null;
      state.q = index;
      state.mode = mode;
      clearLearnBack();
      render();
    }
    if (state.mode === 'results') return { card: 'quiz-end', focus: 'quiz-score' };
    return { card: cardId(state.q) };
  }
  function stop() {}
  // Where the quiz is, for the way back from a lesson card (reveal() shows
  // it again).
  function place() { return { question: state.q + 1, results: state.mode === 'results' }; }

  return Object.freeze(C.register({ id: 'quiz', TEXT: TEXT, QUESTIONS: QUESTIONS, SECTIONS: SECTIONS, FIGURES: FIGURES, panel: panel, bind: bind, stop: stop, reveal: reveal, place: place }));
}));
