(function (root, factory) {
  'use strict';

  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.LatchToiletTab = api;
}(typeof globalThis === 'object' ? globalThis : this, function (root) {
  'use strict';
  const C = root.LatchCore, UI = root.LatchUI, D = root.LatchDiagrams;

  // The tab 「トイレのドア」: the outside and the inside of a toilet lock
  // (card 1), the privacy lock and its emergency release (cards 2-4), and
  // what a push on the bevel of the latch bolt does (cards 5-6). The door
  // opens inward on every card. The push is a thin plate in the gap,
  // against the edge of the door, with its end on the bevel (drawn by
  // LatchSection, with the word 板): cards 5 and 6 show it coming into the
  // gap, meeting the bevel and moving the latch bolt in. Only the
  // principle: nothing is said of the plate itself (no size, material or
  // maker), and the door stop is left out of these figures, so no way
  // round a door stop is drawn.
  //
  // F5 (drawFaces) is drawn here and also by the tab 座学 (card 09). The
  // sections (cards 2, 4, 5, 6) come from LatchSection.draw (section.js),
  // looked up when they are drawn.

  // Marks of a range that never breaks (the same characters as UI.nw).
  const NW = '\ue000', WN = '\ue001';
  const nw = function (s) { return NW + s + WN; };
  // A link to a lesson card of 座学 (UI.lesson): the app opens the card with
  // a way back to this tab.
  const lesson = function (card, label) { return UI.lesson(card, label); };

  const TEXT = {
    guide: ['トイレの扉の錠を例に、外と内から見比べ、表示錠' + UI.nw('（ひょうじじょう）') + 'を掛けてから非常解錠' + UI.nw('（ひじょうかいじょう）') + 'で外すまでの手順をたどります。ラッチボルトの斜面が押されると何が起きるかも確かめます。',
      'Using the lock of a toilet door, compare the outside and the inside, and follow the steps from setting the privacy lock to releasing it from outside. Also see what happens when the bevel of the latch bolt is pushed.'],
    groups: [
      ['外と内から見比べる', 'Compare the outside and the inside'],
      ['表示錠と非常解錠', 'The privacy lock and the emergency release'],
      ['斜面に沿って押し込む', 'Push in along the bevel']
    ],
    sides: {
      title: ['外側と内側', 'The outside and the inside'],
      // The door of this tab, told in two parts: the lock it is drawn with
      // (a privacy lock with a handle and a latch bolt), then the way it
      // opens (inward, as in a toilet with a row of cubicles, such as at a
      // station). Only these two stand above the figure; the other type of
      // privacy lock and the other places come under the result (places).
      lead: [['このタブのトイレの錠には、扉を閉めるだけで掛かるラッチボルトと、内側のつまみで掛ける表示錠が付いています。この表示錠は、つまみで外側のハンドルを動かなくする型です。',
        'The toilet lock in this tab has a latch bolt that catches when you just close the door, and a privacy lock that you set with the thumbturn on the inside. This privacy lock stops the handle on the outside from moving.'],
      ['このタブの扉は、個室の中へ開く内開きです。駅などにある、個室が並んだトイレに見られる開き方です。',
        'The door in this tab opens inward, into the cubicle. Doors open this way in toilets with a row of cubicles, such as at a station.']],
      // Under the result, right above the fold of how toilet doors open:
      // the other type of privacy lock, then the other places and the table.
      // The push is named by its card (5): this card comes before any push.
      // Why this tab draws the type with a latch bolt: to show how the latch
      // bolt moves (not because it is the type such toilets have).
      places: [['個室が並んだトイレには、ラッチボルトがなく、つまみで小さなデッドボルトを出す型の表示錠もあります。5のように押されても、この型ではデッドボルトに斜面がないので押し込まれず、扉は開きません（6で比べます）。このタブでは、ラッチボルトの動きを見るために、ハンドルとラッチボルトの付いた型を描いています。',
        'Toilets with a row of cubicles also have privacy locks with no latch bolt, whose thumbturn throws a small deadbolt. With that type, the deadbolt has no bevel, so it is not pushed in and the door does not open when pushed as in card 5 (compared in card 6). This tab draws the type with a handle and a latch bolt, to show how the latch bolt moves.'],
      ['家庭のトイレでは外開きが、多目的トイレでは引き戸がすすめられています。場所による違いは、下の' + UI.nw('「トイレの扉の開き方」') + 'の表で比べられます。',
        'Doors that open outward are recommended for toilets at home, and sliding doors for multipurpose toilets. The table “How toilet doors open” below compares the places.']],
      // Under the result: what the rose (座) in the drawing is.
      // The thumbturn of the privacy lock is the same kind of part as the
      // thumbturn of a front door (both are 「つまみ」 to turn by hand).
      note: [['図の「座」は、ハンドルの根元にある丸い部品です。', 'The rose in the drawing is the round part at the base of the handle.'],
        ['表示錠のつまみは、玄関の錠のサムターン（「デッドボルト」タブ）と同じ種類の部品です。', 'The thumbturn of the privacy lock is the same kind of part as the thumbturn of a front door lock (the Deadbolt tab).']],
      // The fold at the end of the card: how toilet doors open, by place,
      // and why. What is recommended is said so (a guide of a prefecture
      // for homes, guides for buildings for a toilet used in a wheelchair);
      // the doors of a row of cubicles mostly open inward (a maker of
      // toilet cubicles says so), first for why (an outward door would hit
      // the people in the way outside), then what still helps if someone
      // collapses against it. The top of the partitions is named only as
      // what leaves a way to get someone out, never as a way in.
      swings: {
        summary: ['トイレの扉の開き方', 'How toilet doors open'],
        head: [['場所', 'Place'], ['開き方', 'How it opens'], ['理由', 'Why']],
        // The place and how the door opens break only at | (short cells);
        // why is a sentence.
        rows: [
          [['家庭の|トイレ', 'A toilet at home'], ['外開きが|すすめられる', 'Opening outward is recommended'],
            ['中に置いたスリッパなどに扉が当たらない。中で人が倒れても、扉を外へ開けやすい', 'The door does not hit slippers or anything else kept inside. Even if someone collapses inside, the door is easy to open outward']],
          [['駅などにある、|個室が並んだ|トイレ', 'A toilet with a row of cubicles, such as at a station'], ['内開きが|多い', 'Opening inward is common'],
            ['外へ開くと、通り道を歩く人に扉が当たる。中で人が扉にもたれて倒れても、仕切りの上が開いた作りなので、助け出す方法が残る',
              'A door that opened outward would hit people walking past. Even if someone collapses against the door inside, the partitions are open at the top, which still leaves a way to get them out']],
          [['多目的|トイレ', 'A multipurpose toilet'], ['引き戸が|すすめられる', 'A sliding door is recommended'],
            ['車いすのまま出入りしやすい', 'It is easy to go in and out in a wheelchair']]
        ],
        // Which place the door of this tab opens like, by the name of the
        // place (on a phone the table is read place by place, not by rows).
        // Only the way it opens: the lock it is drawn with is told above.
        note: ['このタブの扉の開き方は、表の' + UI.nw('「駅などにある、個室が並んだトイレ」') + 'と同じ内開きです。',
          'The door in this tab opens inward, as in “A toilet with a row of cubicles, such as at a station” in the table.']
      },
      label: ['見る側', 'Side to look at'],
      inside: ['内側を見る', 'Look at the inside'],
      outside: ['外側を見る', 'Look at the outside'],
      results: {
        inside: ['内側には、ハンドルと、表示錠を掛けるつまみがあります。',
          'The inside has a handle and a thumbturn that sets the privacy lock.'],
        outside: ['外側には、ハンドルと、使用中か空きかを示す表示と、非常解錠の溝かボタンがあります。',
          'The outside has a handle, an indicator that shows “Occupied” or “Vacant”, and a slot or a button for the emergency release.']
      }
    },
    privacy: {
      title: ['表示錠を|掛ける', 'Set the privacy lock'],
      lead: ['表示錠は、内側のつまみで掛ける錠です。閉まった扉で、つまみを回します。',
        'The privacy lock is a lock you set with the thumbturn on the inside. With the door shut, turn the thumbturn.'],
      button: ['つまみを回す', 'Turn the thumbturn'],
      result: ['表示が「使用中」に変わり、外からハンドルを操作しても、ラッチボルトは引き込まれなくなりました。',
        'The indicator changed to “Occupied”, and operating the handle from outside no longer pulls the latch bolt in.'],
      tag: ['表示錠で施錠（使用中）', 'Privacy lock set (Occupied)'],
      // Once the knob is turned, the button turns it back (as the thumbturn
      // and the key of the deadbolt tab): the knob comes back upright over
      // the same time, and the indicator says 空き again.
      back: {
        button: ['つまみを逆に回す', 'Turn the thumbturn back'],
        result: ['表示が「空き」に戻り、外からハンドルを操作すると、ラッチボルトが引き込まれるようになりました。',
          'The indicator went back to “Vacant”, and operating the handle from outside pulls the latch bolt in again.'],
        tag: ['空き', 'Vacant']
      },
      // Under the result: the person inside can always get out.
      note: ['表示錠を掛けていても内側のハンドルは動くので、中からは開けられます。', 'Even with the privacy lock set, the handle on the inside still moves, so the door can be opened from inside.']
    },
    release: {
      title: ['非常解錠の|手順を|たどる', 'Follow the steps of the emergency release'],
      // What 閉じ込め is (the handle inside always opens the door, card 2):
      // the person inside cannot open it by themselves (no example of who).
      // A door that opens inward, as here, can be blocked by a person who
      // has collapsed inside. The second paragraph, right above the
      // buttons, tells how each type is worked.
      lead: [['外側の非常解錠の溝やボタンは、外から表示錠を外すためのものです。中で人が倒れたときや、中の人が自分で開けられなくなったとき（閉じ込め）に使います。内開きの扉は、中で倒れた人に当たって開きにくいことがあります。',
        'The slot or button of the emergency release on the outside is for taking the privacy lock off from outside. It is used when someone has collapsed inside, or when the person inside cannot open the door by themselves (when they are shut in). A door that opens inward can be hard to open when it hits a person who has collapsed inside.'],
      ['溝の型は硬貨などで回し、ボタンの型は細い物で押します。', 'You turn the slot type with something like a coin, and press the button type with a thin object.']],
      label: ['使う非常解錠', 'Emergency release to use'],
      // In English the two names fit on one row at 320px, so that the
      // figure and the result fit on a 320 x 568 screen together.
      groove: ['溝の型の|非常解錠を使う', 'Slot type'],
      button: ['ボタンの型の|非常解錠を使う', 'Button type'],
      results: {
        groove: ['硬貨で溝を回すと表示が「空き」に戻り、ハンドルを操作すると扉が開きました。',
          'Turning the slot with a coin set the indicator back to “Vacant”, and operating the handle opened the door.'],
        button: ['細い物でボタンを押すと表示が「空き」に戻り、ハンドルを操作すると扉が開きました。',
          'Pressing the button with a thin object set the indicator back to “Vacant”, and operating the handle opened the door.']
      },
      tag: ['空き', 'Vacant']
    },
    empty: {
      title: ['開けたまま|表示錠を掛けて|閉める', 'Set the privacy lock with the door open, then close it'],
      lead: ['扉を開けたまま内側のつまみを回し、表示を「使用中」にしてあります。この扉を閉めます。',
        'With the door open, the thumbturn on the inside has been turned, so the indicator shows “Occupied”. Now close this door.'],
      button: ['扉を閉める', 'Close the door'],
      result: ['ラッチボルトは閉めるだけで受座に入るので、中に誰もいないのに外から開けられない扉になりました。',
        'The latch bolt goes into the strike just by closing the door, so the door can no longer be opened from outside even though no one is inside.'],
      note: ['外側の非常解錠で元に戻せます。', 'The emergency release on the outside can undo this.']
    },
    push: {
      title: ['斜面に沿って|押し込む', 'Push in along the bevel'],
      // What the bevel is and which way it faces, then which way it is
      // pushed (from the outside toward the inside; card 10 of the Learn tab
      // tells the direction in full), then what pushes in the figure once
      // the button is pressed: a thin plate in the gap (the figure has no
      // plate before that). Short, so that the figure, the button and the
      // result stay on one screen.
      lead: ['ラッチボルトの斜面は、扉を閉めるときに受座の舌に押される面です。内開きの扉では外側を向いています。この斜面が外側から内側へ押されると、ラッチボルトは斜面に沿って扉の中へ押し込まれます。「斜面に沿って押し込む」のボタンを押すと、図の隙間に薄い板が入ってきて、この斜面を押します。',
        'The bevel of the latch bolt is the face that the strike lip pushes when the door closes. On a door that opens inward, it faces the outside. When this bevel is pushed from the outside toward the inside, the latch bolt is pushed in along its bevel, into the door. When you press “Push in along the bevel”, a thin plate comes into the gap in the drawing and pushes this bevel.'],
      button: ['斜面に沿って押し込む', 'Push in along the bevel'],
      result: ['斜面が押されてラッチボルトが押し込まれ、表示は「使用中」のままでも扉は開きます。',
        'The force on the bevel pushes the latch bolt in, so the door opens even though the indicator still shows “Occupied”.'],
      // The frame between (the scene push-inswing-retracted): the latch bolt
      // is in, and the door has not moved yet.
      during: ['斜面が押されてラッチボルトが押し込まれ、扉はまだ閉まっています。',
        'The force on the bevel has pushed the latch bolt in, and the door is still shut.'],
      // Under the result: first that a privacy lock of the other type (a
      // small deadbolt, named in card 1) has no bevel to push, so that
      // this card is not read as true of every toilet cubicle; then that
      // the way a door opens does not guard it either (the guards of the
      // lessons are those of front doors and the like: a toilet lock has
      // no deadlatch); then why this
      // card shows the principle (for guarding a door, and for an
      // emergency), with the way the lock manufacturer provides (card 3).
      note: [['つまみで小さなデッドボルトを出す型の表示錠では、デッドボルトに斜面がないので押し込まれず、扉は開きません（6で比べます）。',
        'With a privacy lock whose thumbturn throws a small deadbolt, the deadbolt has no bevel, so it is not pushed in and the door does not open (compared in card 6).'],
      ['外開きの扉でも、斜面に力がかかればラッチボルトは同じように押し込まれるので、開く向きだけでは守れません（玄関などの扉の守り方は' + lesson('11', '座学11〜15') + '）。',
        'On a door that opens outward too, a force on the bevel pushes the latch bolt in the same way, so the direction a door opens cannot protect it by itself (for ways to protect a front door or the like, see ' + lesson('11', 'cards 11–15 in the Learn tab') + ').'],
      ['このカードでは、防犯（ラッチボルトだけでは錠にならないこと）と緊急時（中の人を助け出すとき）の知識として、この原理を確かめます。外から開けるために錠のメーカーが用意した方法は、非常解錠です（3でたどります）。',
        'This card shows the principle as knowledge for security (a latch bolt alone does not make a lock) and for emergencies (when someone inside has to be rescued). The way the lock manufacturer provides for opening the door from outside is the emergency release (followed in card 3).']],
      // Under the card: what the drawing leaves out, and that a real door
      // that opens inward has its door stop over the gap (cards 5 and 6).
      foot: ['図はラッチボルトのまわりだけを拡大し、戸当たりは省いています（戸当たりは' + lesson('15', '座学15') + '）。実際の内開きの扉では、戸当たりが外側から扉の端の隙間を覆っています。',
        'The drawing shows only the area around the latch bolt, enlarged, and leaves out the door stop (the door stop is in ' + lesson('15', 'card 15 in the Learn tab') + '). On a real door that opens inward, the door stop covers the gap at the door edge from the outside.']
    },
    ways: {
      title: ['非常解錠と、|斜面に沿って|押し込まれた場合を|比べる', 'Compare the emergency release with a latch bolt pushed in along its bevel'],
      lead: ['「使用中」の扉を、非常解錠で開けた場合と、ラッチボルトが斜面に沿って押し込まれた場合で比べます。',
        'Compare an “Occupied” door opened with the emergency release and one whose latch bolt was pushed in along its bevel.'],
      label: ['比べる場合', 'Case to compare'],
      release: ['非常解錠で|開けた場合', 'Opened with the emergency release'],
      push: ['斜面に沿って|押し込まれた場合', 'Pushed in along the bevel'],
      results: {
        release: ['扉が開き、表示は「空き」に戻りました。', 'The door opened, and the indicator went back to “Vacant”.'],
        push: ['扉は開きましたが、表示は「使用中」のままです。', 'The door opened, but the indicator still shows “Occupied”.']
      },
      compare: {
        release: {
          explain: ['錠のメーカーが、外から開けるために用意した方法です。', 'This is the way the lock manufacturer provides for opening it from outside.'],
          pro: ['表示錠も外れるので、閉め直しても、外から開けられない扉に戻りません。', 'The privacy lock comes off as well, so closing the door again does not make it a door that cannot be opened from outside.'],
          // Then what the release means for guarding the door (座学09 says
          // the same): it shows that the room is in use, and keeps no one out.
          con: ['非常解錠の仕組みがない錠や、壊れた錠では使えません。硬貨などがあれば外から外せるので、表示錠は防犯のための錠ではありません。',
            'It cannot be used on a lock that has no emergency release, or on a broken lock. A privacy lock can be released from outside with something like a coin, so it is not a security lock.']
        },
        push: {
          explain: ['錠のメーカーが用意した開け方ではなく、表示錠は外れずに、ラッチボルトだけが押し込まれました。', 'This is not a way the lock manufacturer provides: the privacy lock stayed on, and only the latch bolt was pushed in.'],
          // A sentence, as in the other rows (the row stays, so that the
          // three rows keep the same form): nothing good, said once.
          pro: ['この開き方には、よい点はありません。', 'This way of opening has no upside.'],
          // First what goes wrong (the door opened though the lock was set),
          // then why it stays a problem.
          con: ['表示錠を掛けていても、扉が開いてしまいます。表示錠は掛かったままで表示も「使用中」のままなので、閉め直すと、また外から開けられない扉に戻ります。',
            'The door opens even though the privacy lock is set. The lock stays on and the indicator still shows “Occupied”, so once the door is closed again, it cannot be opened from outside again.']
        }
      },
      // Under 結果の説明・よい点・困る点 (they do not split the result from
      // them): what a push on a bevel does not open. First the toilet lock
      // that has no bevel to push (the small deadbolt of the other type of
      // privacy lock, named in cards 1 and 5, in the same words); then the locks of front doors
      // and the like, said to be those: the deadbolt and the deadlatch. A
      // deadlatch guards a front door; it is not a part of a toilet lock,
      // and has nothing to do with the emergency release. Then what to do
      // when someone is shut in: who does what, as 座学09 says it (the
      // link goes there).
      note: ['つまみで小さなデッドボルトを出す型の表示錠では、デッドボルトに斜面がないので押し込まれず、扉は開きません。玄関などの錠でも、デッドボルトで閉まった扉は、同じ理由で開きません。玄関などの錠には、ラッチボルトが斜面に沿って押し込まれないようにガードピンで止めるデッドラッチ（' + lesson('11', '座学11') + '・' + lesson('14', '座学14') + '）もあります。デッドラッチで閉まった扉は、受座の穴が合っていてガードピンが受座の面で押し込まれていれば、斜面を押されても開きません。',
        'With a privacy lock whose thumbturn throws a small deadbolt, the deadbolt has no bevel, so it is not pushed in and the door does not open. On a front door or the like, too, a door held shut by a deadbolt does not open, for the same reason. Some locks of front doors and the like are deadlatches (see ' + lesson('11', 'card 11') + ' and ' + lesson('14', 'card 14') + ' in the Learn tab), which use a guard pin so that the latch bolt cannot be pushed in along its bevel. A door held by a deadlatch does not open when the bevel is pushed, if its strike opening fits and the face of the strike holds the guard pin in.'],
      shutIn: ['中の人が閉じ込められたときは、外にいる人が非常解錠を使います。非常解錠がなければ、自分で開けようとせずに、施設の人など周りに知らせて助けを呼びます（' + lesson('09', '座学09') + '）。',
        'If the person inside is shut in, someone outside uses the emergency release. If there is none, do not try to open the door yourself; tell the people around, such as the staff of the building, and call for help (' + lesson('09', 'card 09 in the Learn tab') + ').']
    },
    // Words in the figures. \n splits a name into lines.
    fig: {
      outside: ['外側', 'Outside'],
      inside: ['内側（個室の中）', 'Inside (in the cubicle)'],
      window: ['表示窓', 'Indicator\nwindow'],
      release: ['非常解錠', 'Emergency\nrelease'],
      groove: ['溝の型', 'Slot\ntype'],
      button: ['ボタンの型', 'Button\ntype'],
      rose: ['座', 'Rose'],
      handle: ['ハンドル', 'Handle'],
      knob: ['つまみ', 'Thumbturn'],
      coin: ['硬貨', 'Coin'],
      thin: ['細い物', 'Thin\nobject'],
      vacant: ['空き', 'Vacant'],
      occupied: ['使用中', 'Occupied'],
      step1: ['手順1', 'Step 1'],
      step2: ['手順2', 'Step 2'],
      opens: ['扉が開く', 'Door opens'],
      // On the section once the door has opened (cards 5 and 6, at the end).
      // (Short in English: the tag stands left of the leader of the bevel.)
      opened: ['扉が開いた', 'Door opened'],
      // The name of the fine dots where the door was shut (cards 5 and 6, at
      // the end; also after the emergency release, so not 押す前).
      before: ['開く前の扉の位置', 'Where the door was'],
      // On the handle outside once the privacy lock is set (card 2).
      still: ['動かない', 'Won’t move']
    },
    // Names and descriptions read aloud (the <title> and <desc> of a figure).
    read: {
      outside: ['トイレの錠を外側から見た図', 'A toilet lock seen from the outside'],
      inside: ['トイレの錠を内側から見た図', 'A toilet lock seen from the inside'],
      both: ['トイレの錠の外側と内側', 'The outside and the inside of a toilet lock'],
      close: ['外側の表示窓と非常解錠', 'The indicator window and the emergency release on the outside'],
      section: ['ラッチボルトのまわりを真上から見た断面（内開きの扉）', 'The area around the latch bolt, cut level and seen from above (a door that opens inward)'],
      shows: { vacant: ['表示は「空き」です。', 'The indicator shows “Vacant”.'], occupied: ['表示は「使用中」です。', 'The indicator shows “Occupied”.'] },
      kinds: { both: ['非常解錠には、溝の型とボタンの型があります。', 'An emergency release can be a slot or a button.'],
        groove: ['非常解錠は溝の型です。', 'The emergency release is the slot type.'], button: ['非常解錠はボタンの型です。', 'The emergency release is the button type.'] },
      turned: { groove: ['硬貨で溝を回しました。', 'A coin has turned the slot.'], button: ['細い物でボタンを押しました。', 'A thin object has pressed the button.'] },
      // The close view of card 3 once the handle has opened the door (its
      // own key: the section below has an `opened` of its own).
      handleOpened: ['ハンドルを操作して、扉が開きました。', 'The handle was operated, and the door opened.'],
      strip: ['外側のハンドルと内側のつまみ（正面から見た図）', 'The handle outside and the thumbturn inside, seen from the front'],
      stripOpen: ['つまみは縦で、外側のハンドルは動きます。', 'The thumbturn stands upright, and the handle outside moves.'],
      stripLocked: ['つまみは横に回り、外側のハンドルは動きません。', 'The thumbturn has turned across, and the handle outside does not move.'],
      shut: ['扉は閉まっていて、ラッチボルトが受座の穴に入っています。', 'The door is shut, with the latch bolt in the strike opening.'],
      open: ['扉は開いています。', 'The door is open.'],
      closing: ['扉が閉まる途中で、ラッチボルトは受座に押されて引っ込んでいます。', 'The door is closing, and the strike pushes the latch bolt in.'],
      // The latch bolt in, and the door has not moved yet (the frame
      // between: the result under the figure says the same). Two sets of
      // words, by what moved the latch bolt in: the handle pulls it in
      // (引き込まれる; card 6 after the emergency release), a push on the
      // bevel pushes it in (押し込まれる; cards 5 and 6 with the plate).
      retracted: ['扉は閉まったまま、ラッチボルトが引き込まれています。', 'The door is still shut, and the latch bolt is pulled in.'],
      opening: ['ラッチボルトが引き込まれ、扉が開き始めています。', 'The latch bolt is pulled in, and the door is starting to open.'],
      opened: ['ラッチボルトが引き込まれ、扉が開きました。', 'The latch bolt was pulled in, and the door opened.'],
      pushedIn: ['扉は閉まったまま、ラッチボルトが押し込まれています。', 'The door is still shut, and the latch bolt is pushed in.'],
      pushedOpening: ['ラッチボルトが押し込まれ、扉が開き始めています。', 'The latch bolt is pushed in, and the door is starting to open.'],
      pushedOpened: ['ラッチボルトが押し込まれ、扉が開きました。', 'The latch bolt was pushed in, and the door opened.'],
      // The plate of cards 5 and 6: on its way in, pushing, and (once the
      // door has opened) left in fine dots where it was.
      entering: ['外側から、板が隙間に入ってきます。', 'A thin plate comes into the gap from the outside.'],
      force: ['隙間に入った板が、ラッチボルトの斜面を押しています。', 'A thin plate in the gap pushes the bevel of the latch bolt.'],
      plateBefore: ['斜面を押した板は、扉が開く前の位置に細かい点線で残しています。', 'The thin plate that pushed the bevel stays in fine dots where it was before the door opened.'],
      before: ['細かい点線で囲んだ所は、開く前の扉の位置です。', 'The area outlined in fine dots is where the door was before it opened.']
    },
    legend: [
      { swatch: 'hatch', text: ['斜線：戸枠', 'Hatching: door frame'] },
      { swatch: 'wood', text: ['細い平行線：扉の切り口', 'Fine parallel lines: the door, cut through'] },
      { swatch: 'latch', text: ['淡い塗りの棒：ラッチボルト', 'Light bar: latch bolt'] },
      { swatch: 'dots', text: ['点々の模様：ラッチボルトの斜面', 'Dots: bevel of the latch bolt'] },
      // Pushed in while the door is still shut, the bevel is not named (see
      // section.js: no leader comes from the outside into the gap).
      { swatch: 'dots', text: ['名前のない点々の模様：ラッチボルトの斜面（扉が閉まったままラッチボルトが引っ込んだ図では、斜面の名前を出さずに、この模様だけで示す）',
        'Dots with no name: the bevel of the latch bolt (in a drawing where the latch bolt has gone in while the door is still shut, the bevel is not named, and these dots alone show it)'] },
      { swatch: 'plate', text: ['厚い濃い線：フロント・受座', 'Thick dark line: faceplate and strike'] },
      { swatch: 'box', text: ['実線の箱：箱受', 'Box with a solid line: strike box'] },
      { swatch: 'push', text: ['明るい色の細長い帯：斜面に沿ってラッチボルトを押し込む板', 'Long bright strip: the thin plate that pushes the latch bolt in along its bevel'] },
      { swatch: 'force', text: ['太い黒の矢印：扉が閉まる向き', 'Thick black arrow: the way the door closes'] },
      { swatch: 'before', text: ['細かい点線：動く前の位置', 'Fine dots: where a part was before it moved'] },
      { swatch: 'grain', text: ['縦の細い線：扉の面（正面から見た図）', 'Fine upright lines: face of the door (front views)'] },
      { swatch: 'sign', text: ['四角の中の文字：外側の表示（使用中・空き）と、扉が開いたこと', 'Words in a box: the indicator on the outside (Occupied or Vacant), and that the door has opened'] }
    ],
    simplified: [
      ['表示錠の中の仕組みは省いた', 'The parts inside the privacy lock are left out'],
      ['トイレの錠の作りは製品によって違う', 'How a toilet lock is made differs from product to product'],
      ['真上から見た断面図（2・4〜6）は、ラッチボルトのまわりだけを拡大し、戸当たりは省いた（戸当たりは' + lesson('15', '座学15') + 'で見る）', 'The sections seen from above (cards 2 and 4 to 6) show only the area around the latch bolt, enlarged, and leave out the door stop (the door stop is in ' + lesson('15', 'card 15 in the Learn tab') + ')'],
      ['扉が開いたあとの図では、閉まっていたときの扉の位置を細かい点線で示した。板も、扉が動く前の位置に細かい点線で残した（押し続けているのではない）。斜面に沿って押し込まれたラッチボルトは、扉が開いたあとも押し込まれた位置のまま描いた（実際は、押されなくなるとバネで出てくる）', 'Once a door has opened, fine dots show where it was when shut. The thin plate stays in fine dots where it was before the door moved (it is no longer pushing). A latch bolt pushed in along its bevel is drawn where it was pushed in to, even after the door has opened (in fact its spring pushes it out again once nothing pushes it)'],
      // The plate stands for what pushes: a shape only (nothing of how
      // one is made or used).
      ['板は、斜面を押す物を示す形だけを描いた', 'The thin plate is drawn only as a shape that stands for what pushes the bevel'],
      // The words say which; the color of the tag only adds to them (no
      // name of a color on screen: a print in black and white reads the words).
      ['外側の表示は「使用中」「空き」の文字で示し、札の色でも分けた（実物の表示には、色だけで示すものや、別の言葉を使うものもある）', 'The indicator outside shows the words Occupied and Vacant, and each has a color of its own as well (real indicators may show only a color, or other words)']
    ]
  };

  // ---- State (not saved; kept across a change of language).

  const state = {
    side: 'inside',        // card 1: 'inside' | 'outside'
    privacy: false,        // card 2: the knob has been turned (true), or turned
                           // back ('back': 空き again, with its own result)
    release: null,         // card 3: 'groove' | 'button' (the last one used)
    empty: false,          // card 4: the door has been closed
    push: false,           // card 5: the latch bolt pushed in (true), or 'retracted':
                           // the latch bolt in, the door still shut (its scene)
    ways: null,            // card 6: 'release' | 'push'
    // The folds: how toilet doors open (card 1), and those after the cards.
    open: { swings: false, legend: false, simplified: false }
  };
  const runs = {};
  let ctx = null;
  const t = function (pair) { return UI.tr(ctx, pair); };

  // How the section shows the door (in units of the thickness of the door,
  // C.MODEL): open (out of reach of the strike), opening (just moved off;
  // card 4 stops there while the lip pushes the latch bolt in), opened
  // (where the door of cards 5 and 6 ends, far enough to be seen apart
  // from where it was shut), and the latch bolt pulled in far enough to
  // pass the face of the strike.
  // PULLED: how far out the latch bolt is once a push on the bevel has
  // moved it back (just enough for the door to pass); the handle draws it
  // all the way in (0, its tip at the face of the faceplate).
  const OPEN = 0.9, OPENING = 0.35, OPENED = 0.55, PULLED = 0.3, DRAWN = 0;

  // ---- The section (LatchSection.draw). fig: { gap, latch, privacy,
  // force, insert, closing }. force: the plate that pushes the bevel;
  // insert (0..1, 1 when not given): how far the plate has come into the
  // gap (1: its end on the bevel).

  function inserted(fig) { return fig.insert === undefined ? 1 : fig.insert; }
  function cutDesc(fig) {
    // What moved the latch bolt in: the plate on the bevel (pushed in), or
    // the handle (pulled in).
    const R = TEXT.read, pushed = Boolean(fig.force);
    const door = fig.gap === 0 && fig.latch === 1 ? R.shut : fig.gap >= OPEN ? R.open : fig.closing ? R.closing
      : fig.openedTag ? (pushed ? R.pushedOpened : R.opened) : fig.gap === 0 ? (pushed ? R.pushedIn : R.retracted) : (pushed ? R.pushedOpening : R.opening);
    const parts = [door, TEXT.read.shows[fig.privacy]];
    // The plate: on its way in, pushing the bevel, or (the door open) left
    // in fine dots where it was.
    if (fig.force) parts.push(fig.opened ? TEXT.read.plateBefore : inserted(fig) < 1 ? TEXT.read.entering : TEXT.read.force);
    if (fig.openedTag) parts.push(TEXT.read.before);
    return parts.map(t).join(ctx.en ? ' ' : '');
  }
  function cutOpts(fig) {
    return {
      lang: ctx.lang, title: t(TEXT.read.section), desc: cutDesc(fig),
      view: 'latch', frame: true, names: 'all', pick: null,
      // This tab says 外側 and 内側 (個室の中) for the two sides.
      sides: { outside: t(TEXT.fig.outside), room: t(TEXT.fig.inside) },
      rows: [{
        cut: 'latch', swing: 'in', mount: 'correct', gap: fig.gap, latch: fig.latch, deadbolt: 0, pin: 'none', strike: 'fit',
        nameAt: fig.nameAt || null,
        marks: { privacy: TEXT.fig[fig.privacy].slice(), force: fig.force ? 'side' : null, insert: fig.force ? inserted(fig) : null,
          closing: Boolean(fig.closing), opened: Boolean(fig.opened),
          // The end of cards 5 and 6: the tag 扉が開いた, and the name of the
          // fine dots where the door was (not while the door moves).
          openedTag: fig.openedTag ? t(TEXT.fig.opened) : null,
          beforeTag: fig.openedTag ? t(TEXT.fig.before) : null }
      }]
    };
  }
  function drawCut(id, fig) {
    const svg = ctx.$(id);
    root.LatchSection.draw(svg, cutOpts(fig));
    paintSign(svg, fig.privacy);
  }
  // The indicator under the section (LatchSection draws it as words in a
  // white box): filled with the color of what it says (TONE), its words
  // white, as the window of the front views.
  function paintSign(svg, tone) {
    const box = svg.querySelector('[data-part="privacy"]');
    if (!box || !TONE[tone]) return;
    box.setAttribute('data-tone', tone);
    const frame = box.querySelector('rect'), words = box.querySelector('[data-part="privacy-text"]');
    if (frame) { frame.setAttribute('fill', TONE[tone]); frame.setAttribute('stroke', TONE[tone]); }
    if (words) words.setAttribute('fill', D.PAPER);
  }

  // While the door closes, the bevel slides over the lip and the corner of
  // the strike and the latch bolt goes in just as far as it must. From the
  // shared values (C.MODEL): the bolt is centered in the thickness of the
  // door with the bevel on the outside, the face of the strike is
  // MODEL.gap from the faceplate, and the lip leaves the corner of the
  // strike on the room side, bent away from the door. gap: how far the
  // door still has to go; returns how far the bolt is out (0..1).
  function latchAt(gap) {
    const M = C.MODEL, out = M.latchOut, thick = M.latchThick, bevel = M.bevel;
    if (gap <= 0) return 1;
    const top = 0.5 - thick / 2 + gap, bottom = top + thick;
    const a = M.lip.angle * Math.PI / 180;
    // The face of the strike from the edge of the opening to its corner,
    // then the lip. The bevel is a straight line, so the most it must go in
    // is at an end of a piece of this line within the height of the bolt.
    const edge = [[M.gap, 0.5 + thick / 2], [M.gap, 1], [M.gap + M.lip.length * Math.sin(a), 1 + M.lip.length * Math.cos(a)]];
    let need = 0;
    for (let i = 0; i < edge.length - 1; i += 1) {
      const p = edge[i], q = edge[i + 1];
      const lo = Math.max(top, Math.min(p[1], q[1])), hi = Math.min(bottom, Math.max(p[1], q[1]));
      if (lo > hi) continue;
      [lo, hi].forEach(function (y) {
        const s = q[1] === p[1] ? 0 : (y - p[1]) / (q[1] - p[1]);
        need = Math.max(need, out - bevel + (y - top) * bevel / thick - (p[0] + s * (q[0] - p[0])));
      });
    }
    return Math.max(0, Math.min(1, 1 - Math.min(need, out) / out));
  }

  // ---- F5: a toilet lock seen from the front.
  //
  // drawFaces(svg, opts)
  //   opts.lang      'ja' | 'en'
  //   opts.side      'outside' | 'inside' | 'both' (outside above inside)
  //   opts.privacy   'vacant' | 'occupied' (the indicator window, the knob)
  //   opts.release   'groove' | 'button' | 'both' (the two types side by side)
  //   opts.close     true: the indicator and the emergency release drawn
  //                  large (outside only; with release 'both', the two types)
  //   opts.title, opts.desc   the name and the description read aloud
  // Added for the steps of card 3 (close, one type):
  //   opts.step      0 | 1 | 2 (the tags 手順1 and 手順2 shown so far)
  //   opts.act       0..1 the coin turning the groove, or the thin object
  //                  pressing the button
  //   opts.lever     0..1 the outside handle being operated
  //   opts.opened    true: the tag 扉が開く
  const FACE = Object.freeze({ w: 360, h: 320 });
  const NAME = 16, SMALL = 15;
  const SIDES = ['outside', 'inside', 'both'], KINDS = ['groove', 'button', 'both'], SHOWS = ['vacant', 'occupied'];

  // The colors of the indicator: 使用中 (and the tag 動かない of the handle
  // outside, once the privacy lock is set) red, 空き blue, with the words in
  // white and bold on them. The words say which; the color only adds to
  // them (the figures stay readable in black and white, where both are a
  // dark gray under white words). The red of the marks of the figures
  // (draw.js), with little blue in it, and a deep blue: the two stay apart
  // for every kind of color vision, and white words on either are 5.3:1 or
  // more. The same values are in css/toilet.css for the tags of the results.
  const TONE = Object.freeze({ occupied: '#cf222e', vacant: '#1d5bc4' });

  function n(v) { return D.n(v); }
  function lerp(a, b, p) { return a + (b - a) * p; }

  // A tag filled with the color of the indicator (TONE), its words white:
  // as D.tag, with the color in place of the white box.
  function sign(p, x, y, content, tone, o) {
    const opt = Object.assign({ size: SMALL, anchor: 'middle', pad: 6 }, o || {});
    const w = D.measure(content, opt.size) + opt.pad * 2, h = opt.size + opt.pad * 1.4;
    const left = opt.anchor === 'start' ? x : opt.anchor === 'end' ? x - w : x - w / 2;
    const group = D.g(p, { 'data-part': opt.part, 'data-tag': 'true', 'data-tone': tone });
    D.rect(group, left, y - h / 2, w, h, { rx: 4, fill: TONE[tone], stroke: TONE[tone], 'stroke-width': 1.5 });
    D.text(group, left + w / 2, y + opt.size * 0.36, content, { 'font-size': opt.size, 'text-anchor': 'middle', fill: D.PAPER });
    return group;
  }

  // A name with a leader line, in one or more lines (\n).
  function name(p, o) {
    const size = o.size || NAME;
    const group = D.g(p, { 'data-part': o.part + '-label', 'data-name': o.part });
    if (o.to) {
      D.line(group, o.from[0], o.from[1], o.to[0], o.to[1], { stroke: D.PAPER, 'stroke-width': 4, 'stroke-linecap': 'round' });
      D.line(group, o.from[0], o.from[1], o.to[0], o.to[1], { stroke: D.INK, 'stroke-width': 1.6, 'stroke-linecap': 'round' });
      D.circle(group, o.to[0], o.to[1], 3, { fill: D.INK, stroke: D.PAPER, 'stroke-width': 1.2 });
    }
    String(o.text).split('\n').forEach(function (row, i) {
      D.haloText(group, o.x, o.y + i * size * 1.1, row, { 'font-size': size, 'text-anchor': o.anchor || 'start' });
    });
    return group;
  }
  // A soft shadow on the door under a round part.
  function shadow(p, x, y, r) {
    for (let i = 0; i < 4; i += 1) D.el(p, 'ellipse', { cx: n(x + 2), cy: n(y + 4), rx: n(r + 4 - i * 2), ry: n(r + 4 - i * 2), fill: '#18262e', opacity: 0.05 });
  }
  // A round rose (座): its side (the thickness), a chamfered rim and the face.
  function rose(p, f, x, y, r, part) {
    const group = D.g(p, { 'data-part': part });
    shadow(group, x, y, r);
    D.circle(group, x, y + 3, r, { fill: '#5d6c75', stroke: D.INK, 'stroke-width': 1.3 });
    D.circle(group, x, y, r, { fill: f.steel, stroke: D.INK, 'stroke-width': 1.4 });
    D.circle(group, x, y, r - Math.max(4, r * 0.11), { fill: f.face, stroke: '#4f5f68', 'stroke-width': 0.9 });
    D.shine(group, D.arcPath(x, y, r - 2, 200, 252), D.PAPER, 1.6);
    D.shine(group, D.arcPath(x, y, r - Math.max(4, r * 0.11) - 2, 30, 70), '#8a9aa2', 1.2);
    return group;
  }
  // A lever handle on its rose. dir 1 points right, -1 left; turn 0..1 is
  // how far it is operated (the free end goes down).
  function lever(p, f, x, y, length, dir, turn) {
    const group = D.g(p, { 'data-part': 'handle', 'data-turn': n(turn), transform: 'rotate(' + n(dir * 20 * turn) + ' ' + n(x) + ' ' + n(y) + ')' });
    const end = x + dir * length;
    const arm = 'M ' + n(x) + ' ' + n(y - 10) + ' L ' + n(end - dir * 8) + ' ' + n(y - 8) +
      ' Q ' + n(end + dir * 5) + ' ' + n(y - 8) + ' ' + n(end + dir * 5) + ' ' + n(y + 1) +
      ' Q ' + n(end + dir * 5) + ' ' + n(y + 9) + ' ' + n(end - dir * 8) + ' ' + n(y + 9) + ' L ' + n(x) + ' ' + n(y + 10) + ' Z';
    D.path(group, arm, { fill: '#18262e', stroke: 'none', opacity: 0.12, transform: 'translate(2 5)' });
    D.metalPath(group, arm, f.steel);
    D.shine(group, 'M ' + n(x + dir * 18) + ' ' + n(y - 5.5) + ' L ' + n(end - dir * 9) + ' ' + n(y - 4.5), D.PAPER, 1.6);
    D.circle(group, x, y, 14, { fill: f.face, stroke: D.INK, 'stroke-width': 1.4 });
    D.shine(group, D.arcPath(x, y, 10.5, 200, 262), D.PAPER, 1.3);
    return group;
  }
  // The window of the indicator, with its word (空き or 使用中), white on
  // the color of what it says (TONE).
  function windowBox(p, x, y, w, h, word, size, tone) {
    const group = D.g(p, { 'data-part': 'window', 'data-tone': tone });
    D.rect(group, x - w / 2 - 3, y - h / 2 - 3, w + 6, h + 6, { rx: 7, fill: '#2b3940', stroke: D.INK, 'stroke-width': 1 });
    D.rect(group, x - w / 2, y - h / 2, w, h, { rx: 5, fill: TONE[tone], stroke: D.INK, 'stroke-width': 1.2, 'data-part': 'window-face' });
    D.text(group, x, y + size * 0.36, word, { 'font-size': size, 'text-anchor': 'middle', fill: D.PAPER, 'data-part': 'window-word' });
    return group;
  }
  // The groove type: a round boss with a slot (angle in degrees; level =
  // occupied, upright = vacant).
  function groove(p, f, x, y, r, angle) {
    const group = D.g(p, { 'data-part': 'release-groove' });
    D.circle(group, x, y + 1.5, r, { fill: '#5d6c75', stroke: D.INK, 'stroke-width': 1 });
    D.circle(group, x, y, r, { fill: f.steel, stroke: D.INK, 'stroke-width': 1.2 });
    D.circle(group, x, y, r * 0.8, { fill: f.face, stroke: '#4f5f68', 'stroke-width': 0.8 });
    const slot = D.g(group, { 'data-part': 'slot', transform: 'rotate(' + n(angle) + ' ' + n(x) + ' ' + n(y) + ')' });
    D.rect(slot, x - r * 0.72, y - r * 0.16, r * 1.44, r * 0.32, { rx: r * 0.16, fill: f.hollow, stroke: D.INK, 'stroke-width': 1 });
    return group;
  }
  // The button type: a small button in a round hole (pressed: sunk in).
  function button(p, f, x, y, r, pressed) {
    const group = D.g(p, { 'data-part': 'release-button', 'data-pressed': pressed ? 'true' : 'false' });
    D.circle(group, x, y, r, { fill: f.hollow, stroke: D.INK, 'stroke-width': 1.2 });
    const b = r * (pressed ? 0.48 : 0.62);
    D.circle(group, x, y, b, { fill: pressed ? '#6f7b82' : f.face, stroke: D.INK, 'stroke-width': 1.1 });
    if (!pressed) D.shine(group, D.arcPath(x, y, b - 1.6, 200, 262), D.PAPER, 1.1);
    return group;
  }
  // The place of the release when its type is not decided (both types).
  function spot(p, f, x, y, r) {
    const group = D.g(p, { 'data-part': 'release-spot' });
    D.circle(group, x, y, r * 0.62, { fill: f.hollow, stroke: D.INK, 'stroke-width': 1 });
    D.circle(group, x, y, r, { fill: 'none', stroke: D.INK, 'stroke-width': D.LINE.before.width, 'stroke-dasharray': D.LINE.before.dash });
    return group;
  }
  // The indicator on the outside: a rose with the window above and the
  // emergency release below.
  function indicator(p, f, o, k) {
    const group = D.g(p, { 'data-part': 'indicator' });
    rose(group, f, k.x, k.y, k.r, 'indicator-rose');
    windowBox(group, k.x, k.wy, k.ww, k.wh, k.word, k.size, k.tone);
    if (o.release === 'groove') groove(group, f, k.x, k.ry, k.rr, k.slot);
    else if (o.release === 'button') button(group, f, k.x, k.ry, k.rr, k.pressed);
    else spot(group, f, k.x, k.ry, k.rr);
    return group;
  }
  // The knob on the inside (upright = vacant, level = occupied).
  function knob(p, f, x, y, length, angle) {
    const group = D.g(p, { 'data-part': 'knob', transform: 'rotate(' + n(angle) + ' ' + n(x) + ' ' + n(y) + ')' });
    const w = length * 0.3;
    D.rect(group, x - w / 2 + 2, y - length / 2 + 4, w, length, { rx: w / 2, fill: '#18262e', stroke: 'none', opacity: 0.14 });
    D.rect(group, x - w / 2, y - length / 2, w, length, { rx: w / 2, fill: f.face, stroke: D.INK, 'stroke-width': 1.4 });
    D.shine(group, 'M ' + n(x - w / 2 + 3.5) + ' ' + n(y - length / 2 + 8) + ' V ' + n(y + length / 2 - 8), D.PAPER, 1.5);
    D.circle(group, x, y, w * 0.34, { fill: f.steel, stroke: D.INK, 'stroke-width': 1 });
    return group;
  }
  // The background: the face of the door with its upright grain, and the
  // strip of the frame on the side of the lock (frameAt: its left edge, or
  // null for none).
  function door(p, svg, frameAt) {
    D.rect(p, 0, 0, FACE.w, FACE.h, { fill: D.pattern(svg, 'grain'), stroke: 'none', 'data-part': 'door' });
    if (frameAt === null) return;
    D.rect(p, frameAt, 0, 20, FACE.h, { fill: D.pattern(svg, 'hatch'), stroke: 'none', 'data-part': 'frame' });
    const edge = frameAt === 0 ? 20 : frameAt;
    D.line(p, edge, 0, edge, FACE.h, { 'stroke-width': 2 });
  }

  // The outside, as in card 1: the indicator, the handle and, with both
  // types, the two kinds of release in small boxes.
  function outsideView(p, svg, f, o, say) {
    const group = D.g(p, { 'data-side': 'outside', 'data-part': 'face-outside' });
    door(group, svg, 0);
    D.tag(group, 30, 24, say(TEXT.fig.outside), { anchor: 'start', size: SMALL, part: 'side-name' });
    const k = { x: 92, y: 114, r: 54, wy: 99, ww: 76, wh: 26, size: SMALL, ry: 140, rr: 12,
      word: say(TEXT.fig[o.privacy]), tone: o.privacy, slot: o.privacy === 'vacant' ? 90 : 0, pressed: false };
    indicator(group, f, o, k);
    rose(group, f, 92, 268, 30, 'rose');
    lever(group, f, 92, 268, 128, 1, 0);
    name(group, { part: 'window', text: say(TEXT.fig.window), x: 164, y: 84, from: [160, 80], to: [130, 99] });
    name(group, { part: 'release', text: say(TEXT.fig.release), x: 164, y: 146, from: [160, 141], to: [k.x + k.rr + 2, k.ry] });
    if (o.release === 'both') {
      [['groove', 164], ['button', 264]].forEach(function (b) {
        const box = D.g(group, { 'data-part': 'release-type', 'data-kind': b[0] });
        D.rect(box, b[1], 170, 92, 82, { rx: 8, fill: D.PAPER, stroke: D.MUTED, 'stroke-width': 1.2 });
        const cx = b[1] + 46;
        if (b[0] === 'groove') groove(box, f, cx, 196, 15, o.privacy === 'vacant' ? 90 : 0);
        else button(box, f, cx, 196, 13, false);
        String(say(TEXT.fig[b[0]])).split('\n').forEach(function (row, i, all) {
          D.text(box, cx, (all.length > 1 ? 228 : 236) + i * 16, row, { 'font-size': SMALL, 'text-anchor': 'middle' });
        });
      });
    }
    name(group, { part: 'handle', text: say(TEXT.fig.handle), x: 150, y: 312, from: [170, 298], to: [176, 277] });
    name(group, { part: 'rose', text: say(TEXT.fig.rose), x: 30, y: 312, from: [44, 300], to: [70, 290] });
    return group;
  }
  // The inside, as in card 1: the knob of the privacy lock and the handle.
  function insideView(p, svg, f, o, say) {
    const group = D.g(p, { 'data-side': 'room', 'data-part': 'face-inside' });
    door(group, svg, 340);
    D.tag(group, 12, 24, say(TEXT.fig.inside), { anchor: 'start', size: SMALL, part: 'side-name' });
    rose(group, f, 268, 118, 44, 'knob-rose');
    knob(group, f, 268, 118, 64, o.privacy === 'vacant' ? 0 : 90);
    rose(group, f, 268, 268, 30, 'rose');
    lever(group, f, 268, 268, 128, -1, 0);
    name(group, { part: 'knob', text: say(TEXT.fig.knob), x: 206, y: 112, anchor: 'end', from: [210, 107], to: [o.privacy === 'vacant' ? 256 : 238, o.privacy === 'vacant' ? 104 : 116] });
    name(group, { part: 'handle', text: say(TEXT.fig.handle), x: 96, y: 312, from: [140, 298], to: [160, 277] });
    name(group, { part: 'rose', text: say(TEXT.fig.rose), x: 296, y: 312, from: [300, 299], to: [287, 290] });
    return group;
  }

  // The outside drawn large for card 3: one type with the coin or the thin
  // object, the handle and the tags of the steps; or both types side by side.
  function closeView(p, svg, f, o, say) {
    const group = D.g(p, { 'data-side': 'outside', 'data-part': 'face-outside' });
    if (o.release === 'both') {
      // The two types side by side, each named above; the names of the
      // parts sit between them with a leader to each side.
      door(group, svg, null);
      D.tag(group, 12, 24, say(TEXT.fig.outside), { anchor: 'start', size: SMALL, part: 'side-name' });
      [['groove', 80], ['button', 280]].forEach(function (b) {
        const one = D.g(group, { 'data-part': 'release-type', 'data-kind': b[0] });
        const k = { x: b[1], y: 184, r: 58, wy: 166, ww: 80, wh: 28, size: SMALL, ry: 206, rr: b[0] === 'groove' ? 17 : 15,
          word: say(TEXT.fig[o.privacy]), tone: o.privacy, slot: o.privacy === 'vacant' ? 90 : 0, pressed: false };
        indicator(one, f, { release: b[0] }, k);
        D.haloText(one, b[1], 100, say(TEXT.fig[b[0]]).replace('\n', ' '), { 'font-size': NAME, 'text-anchor': 'middle', 'data-part': 'type-name' });
      });
      const pairName = function (part, text, y, targets) {
        const group2 = D.g(group, { 'data-part': part + '-label', 'data-name': part });
        const rows = String(text).split('\n');
        const half = Math.max.apply(null, rows.map(function (r) { return D.measure(r, SMALL); })) / 2;
        targets.forEach(function (to, i) {
          const from = [180 + (i ? half + 3 : -half - 3), y - 5];
          D.line(group2, from[0], from[1], to[0], to[1], { stroke: D.PAPER, 'stroke-width': 4, 'stroke-linecap': 'round' });
          D.line(group2, from[0], from[1], to[0], to[1], { stroke: D.INK, 'stroke-width': 1.6, 'stroke-linecap': 'round' });
          D.circle(group2, to[0], to[1], 3, { fill: D.INK, stroke: D.PAPER, 'stroke-width': 1.2 });
        });
        rows.forEach(function (row, i) { D.haloText(group2, 180, y + i * SMALL * 1.1, row, { 'font-size': SMALL, 'text-anchor': 'middle' }); });
      };
      pairName('window', say(TEXT.fig.window), 160, [[122, 166], [238, 166]]);
      pairName('release', say(TEXT.fig.release), 214, [[99, 206], [263, 206]]);
      return group;
    }
    door(group, svg, 0);
    D.tag(group, 30, 24, say(TEXT.fig.outside), { anchor: 'start', size: SMALL, part: 'side-name' });
    const act = D.clamp(o.act, 0, 1);
    const k = { x: 112, y: 120, r: 84, wy: 90, ww: 112, wh: 36, size: 22, ry: 156, rr: o.release === 'groove' ? 24 : 20,
      word: say(TEXT.fig[o.privacy]), tone: o.privacy, slot: o.privacy === 'vacant' && act === 0 ? 90 : 90 * act, pressed: act > 0.6 };
    indicator(group, f, o, k);
    const turn = D.clamp(o.lever, 0, 1), swing = 20 * turn * Math.PI / 180;
    rose(group, f, 100, 268, 28, 'rose');
    lever(group, f, 100, 268, 112, 1, turn);
    name(group, { part: 'window', text: say(TEXT.fig.window), x: 214, y: 82, from: [210, 77], to: [168, 88] });
    name(group, { part: 'release', text: say(TEXT.fig.release), x: 214, y: 150, from: [210, 145], to: [k.x + k.rr + 2, k.ry - 6] });
    if (o.step >= 1 && o.release === 'groove') {
      // A coin stood in the slot, turned with it (seen a little from the side).
      const angle = 90 * act;
      const coin = D.g(group, { 'data-part': 'coin', transform: 'rotate(' + n(angle) + ' ' + n(k.x) + ' ' + n(k.ry) + ')' });
      D.oval(coin, k.x + 1.5, k.ry + 3, 35, 11, '#18262e', 'none');
      D.oval(coin, k.x, k.ry, 35, 11, f.face, D.INK, 1.4);
      D.oval(coin, k.x, k.ry, 29, 8, 'none', '#56656d', 1);
      D.shine(coin, 'M ' + n(k.x - 24) + ' ' + n(k.ry - 5) + ' Q ' + n(k.x) + ' ' + n(k.ry - 10) + ' ' + n(k.x + 22) + ' ' + n(k.ry - 6), D.PAPER, 1.4);
      D.arcArrow(group, k.x, k.ry, 47, -40, 30, { part: 'turn' });
      const rad = angle * Math.PI / 180;
      name(group, { part: 'coin', text: say(TEXT.fig.coin), x: 214, y: 204, from: [210, 199], to: [k.x + 30 * Math.cos(rad), k.ry + 30 * Math.sin(rad)] });
    }
    if (o.step >= 1 && o.release === 'button') {
      // A thin object coming in at a slant, its tip on the button.
      const reach = 34 * (1 - act);
      const a = 28, rad = a * Math.PI / 180;
      const tip = [k.x + reach * Math.cos(rad), k.ry + reach * Math.sin(rad)];
      const body = 'M ' + n(tip[0] + 10) + ' ' + n(tip[1] - 3.5) + ' H ' + n(tip[0] + 128) + ' Q ' + n(tip[0] + 133) + ' ' + n(tip[1]) + ' ' + n(tip[0] + 128) + ' ' + n(tip[1] + 3.5) + ' H ' + n(tip[0] + 10) + ' Z';
      const rod = D.g(group, { 'data-part': 'thin-object', transform: 'rotate(' + a + ' ' + n(tip[0]) + ' ' + n(tip[1]) + ')' });
      D.path(rod, body, { fill: '#18262e', stroke: 'none', opacity: 0.14, transform: 'translate(2 5)' });
      D.metalPath(rod, body, f.steel, D.INK, 1.2);
      D.metalPath(rod, 'M ' + n(tip[0]) + ' ' + n(tip[1]) + ' L ' + n(tip[0] + 10) + ' ' + n(tip[1] - 3.5) + ' V ' + n(tip[1] + 3.5) + ' Z', '#3b4850', D.INK, 1);
      D.shine(rod, 'M ' + n(tip[0] + 16) + ' ' + n(tip[1] - 1.5) + ' H ' + n(tip[0] + 122), D.PAPER, 1.1);
      name(group, { part: 'thin-object', text: say(TEXT.fig.thin), x: 262, y: 214, from: [258, 209], to: [tip[0] + 96 * Math.cos(rad), tip[1] + 96 * Math.sin(rad)] });
    }
    // The name of the handle sits above it and follows the arm as it turns.
    name(group, { part: 'handle', text: say(TEXT.fig.handle), x: 140, y: 238, from: [158, 243], to: [100 + 70 * Math.cos(swing), 268 + 70 * Math.sin(swing) - 9] });
    // Each step is tagged beside the name of its part. Step 1 follows the
    // last line of the name of the release (a name of two lines gets the tag
    // a little lower and further on, clear of its first line); step 2 stands
    // before the name of the handle, above the rose (the thin object and its
    // name take the room after it).
    if (o.step >= 1) {
      const rows = say(TEXT.fig.release).split('\n'), two = rows.length > 1;
      const x = 214 + D.measure(rows[rows.length - 1], NAME) + (two ? 14 : 10);
      const y = 150 + (rows.length - 1) * NAME * 1.1 - NAME * 0.36 + (two ? 2 : 0);
      D.tag(group, x, y, say(TEXT.fig.step1), { size: SMALL, anchor: 'start', part: 'step-1' });
    }
    if (o.step >= 2) D.tag(group, 132, 226, say(TEXT.fig.step2), { size: SMALL, anchor: 'end', part: 'step-2' });
    if (o.opened) D.tag(group, 352, 304, say(TEXT.fig.opens), { size: SMALL, anchor: 'end', part: 'opened' });
    return group;
  }

  // ---- The strip of card 2: the handle outside and the knob inside, seen
  // from the front, small, above the section. turn 0..1: the knob from
  // upright (vacant) to across (occupied); locked: the tag 動かない on the
  // handle outside, in the color of 使用中 (TONE). The inside of the privacy
  // lock is not drawn.
  const STRIP = Object.freeze({ w: 360, h: 96, split: 180, scale: 0.5 });
  function drawStrip(svg, opts) {
    const o = Object.assign({ lang: 'ja', turn: 0, locked: false }, opts || {});
    const en = o.lang === 'en';
    const say = function (pair) { return pair[en ? 1 : 0]; };
    const S = STRIP, k = S.scale, turn = D.clamp(Number(o.turn) || 0, 0, 1);
    D.reset(svg, { w: S.w, h: S.h, title: say(TEXT.read.strip), desc: say(o.locked ? TEXT.read.stripLocked : TEXT.read.stripOpen) });
    svg.setAttribute('data-view', 'strip');
    svg.setAttribute('data-locked', o.locked ? 'true' : 'false');
    const f = D.finishes(svg);
    // Drawn at the size of F5 and scaled down round a point.
    const small = function (x, y) { return D.g(svg, { transform: 'translate(' + n(x) + ' ' + n(y) + ') scale(' + k + ') translate(' + n(-x) + ' ' + n(-y) + ')' }); };
    D.text(svg, 10, 22, say(TEXT.fig.outside), { 'font-size': SMALL, 'data-part': 'side-text', 'data-side': 'outside' });
    D.text(svg, S.split + 10, 22, say(TEXT.fig.inside), { 'font-size': SMALL, 'data-part': 'side-text', 'data-side': 'room' });
    D.line(svg, S.split, 8, S.split, S.h - 8, { stroke: '#9aa3a8', 'stroke-width': 1, 'data-part': 'divider' });
    // Outside: the handle on its rose, pointing toward the hinge side.
    const hx = 46, hy = 64;
    const out = small(hx, hy);
    out.setAttribute('data-part', 'strip-handle');
    out.setAttribute('data-side', 'outside');
    rose(out, f, hx, hy, 30, 'rose');
    lever(out, f, hx, hy, 128, 1, 0);
    if (o.locked) sign(svg, S.split - 8, 41, say(TEXT.fig.still), 'occupied', { anchor: 'end', part: 'handle-still' });
    // Inside: the knob on its rose (upright: vacant; across: occupied).
    const kx = 304, ky = 58;
    const inside = small(kx, ky);
    inside.setAttribute('data-part', 'strip-knob');
    inside.setAttribute('data-side', 'room');
    rose(inside, f, kx, ky, 44, 'knob-rose');
    knob(inside, f, kx, ky, 64, 90 * turn);
    name(svg, { part: 'knob', text: say(TEXT.fig.knob), x: 262, y: 70, anchor: 'end', size: SMALL, from: [265, 64], to: [kx - 12, ky + 2] });
    return svg;
  }

  function facesTitle(o) { return o.close ? TEXT.read.close : TEXT.read[o.side]; }
  function facesDesc(o) {
    const list = [];
    if (o.side !== 'inside' || o.close) list.push(TEXT.read.kinds[o.release]);
    if (o.close && o.release !== 'both' && o.step >= 1 && o.act >= 1) list.push(TEXT.read.turned[o.release]);
    list.push(TEXT.read.shows[o.privacy]);
    if (o.close && o.opened) list.push(TEXT.read.handleOpened);
    return list;
  }

  function drawFaces(svg, opts) {
    const o = Object.assign({ lang: 'ja', side: 'both', privacy: 'vacant', release: 'both', close: false, step: 0, act: 0, lever: 0, opened: false }, opts || {});
    if (SIDES.indexOf(o.side) < 0) throw new RangeError('side must be outside, inside or both.');
    if (KINDS.indexOf(o.release) < 0) throw new RangeError('release must be groove, button or both.');
    if (SHOWS.indexOf(o.privacy) < 0) throw new RangeError('privacy must be vacant or occupied.');
    const en = o.lang === 'en';
    const say = function (pair) { return pair[en ? 1 : 0]; };
    const both = !o.close && o.side === 'both';
    D.reset(svg, {
      w: FACE.w, h: both ? FACE.h * 2 : FACE.h,
      title: o.title || say(facesTitle(o)),
      desc: o.desc || facesDesc(o).map(say).join(en ? ' ' : '')
    });
    svg.setAttribute('data-view', o.close ? 'close' : o.side);
    const f = D.finishes(svg);
    if (o.close) closeView(svg, svg, f, o, say);
    else if (o.side === 'outside') outsideView(svg, svg, f, o, say);
    else if (o.side === 'inside') insideView(svg, svg, f, o, say);
    else {
      outsideView(svg, svg, f, o, say);
      insideView(D.g(svg, { transform: 'translate(0 ' + FACE.h + ')' }), svg, f, o, say);
      D.line(svg, 0, FACE.h, FACE.w, FACE.h, { 'stroke-width': 2 });
    }
    return svg;
  }

  // ---- The cards.

  const IDS = {
    sides: ['toilet-sides-in', 'toilet-sides-out'],
    release: ['toilet-release-groove', 'toilet-release-button'],
    ways: ['toilet-ways-release', 'toilet-ways-push']
  };
  const KIND_OF = { 'toilet-release-groove': 'groove', 'toilet-release-button': 'button', 'toilet-ways-release': 'release', 'toilet-ways-push': 'push' };
  const idOf = function (list, kind) { return list.filter(function (id) { return KIND_OF[id] === kind; })[0] || null; };

  // The figures of each card at the start and at the end.
  const FIGS = {
    privacy: function (done) { return { gap: 0, latch: 1, privacy: done ? 'occupied' : 'vacant' }; },
    empty: function (done) { return done ? { gap: 0, latch: 1, privacy: 'occupied' } : { gap: OPEN, latch: 1, privacy: 'occupied', closing: true }; },
    // 'retracted': the frame of the movement where the push has moved the
    // latch bolt in and the door has not moved yet, drawn as it is while it
    // moves (the names where they were at the start: nameAt).
    push: function (done) {
      if (done === 'retracted') return { gap: 0, latch: PULLED, privacy: 'occupied', force: true, nameAt: { gap: 0, latch: 1 } };
      return done ? { gap: OPENED, latch: PULLED, privacy: 'occupied', force: true, opened: true, openedTag: true } : { gap: 0, latch: 1, privacy: 'occupied' };
    },
    ways: function (kind) {
      if (kind === 'release') return { gap: OPENED, latch: DRAWN, privacy: 'vacant', opened: true, openedTag: true };
      if (kind === 'push') return { gap: OPENED, latch: PULLED, privacy: 'occupied', force: true, opened: true, openedTag: true };
      return { gap: 0, latch: 1, privacy: 'occupied' };
    }
  };
  // While the door moves, the names stay where they were when it started
  // (nameAt: that pose); they take their places for the end once it stops.
  function moving(fig) { fig.nameAt = { gap: fig.gap, latch: fig.latch }; return fig; }
  function releaseFig(kind) {
    if (!kind) return { side: 'outside', close: true, release: 'both', privacy: 'occupied' };
    return { side: 'outside', close: true, release: kind, privacy: 'vacant', step: 2, act: 1, lever: 1, opened: true };
  }
  function faces(id, fig) { drawFaces(ctx.$(id), Object.assign({ lang: ctx.lang }, fig)); }

  // The rules of the lock (C) decide what each card ends with. Cards 3, 5
  // and 6 start from a shut door with the privacy lock on.
  function locked() { return C.lockState({ swing: 'in', door: 'closed', privacy: 'occupied', handleLocked: true }); }

  // The fold of card 1: a small table of how toilet doors open (place,
  // how, why), and which row the door of this tab is. The table comes in
  // two forms, of which the style sheet shows one: on a phone it is read
  // place by place (a heading row for each place, then how and why); from
  // 600px each place is a row, so that the places compare on one line.
  function swingsFold(c) {
    const S = TEXT.sides.swings, cell = function (v) { return UI.html(UI.tr(c, v)); };
    const stack = '<div class="table-wrap toilet-swings-stack"><table class="card-table toilet-swings-table">' + S.rows.map(function (r) {
      return '<tbody><tr><th colspan="2" scope="rowgroup">' + cell(r[0]) + '</th></tr>' +
        '<tr><th scope="row">' + cell(S.head[1]) + '</th><td class="toilet-swings-how">' + cell(r[1]) + '</td></tr>' +
        '<tr><th scope="row">' + cell(S.head[2]) + '</th><td>' + cell(r[2]) + '</td></tr></tbody>';
    }).join('') + '</table></div>';
    const wide = '<div class="table-wrap toilet-swings-wide"><table class="card-table toilet-swings-table"><thead><tr>' +
      S.head.map(function (h) { return '<th scope="col">' + cell(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + S.rows.map(function (r) {
        return '<tr><th scope="row">' + cell(r[0]) + '</th><td class="toilet-swings-how">' + cell(r[1]) + '</td><td>' + cell(r[2]) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    return UI.fold({ id: 'toilet-swings', summary: S.summary, open: state.open.swings,
      body: stack + wide + '<p class="note">' + cell(S.note) + '</p>' }, c);
  }

  function panel(c) {
    ctx = c;
    const card1 = UI.card({
      id: 'card-toilet-sides', num: 1, title: TEXT.sides.title, lead: TEXT.sides.lead,
      figure: UI.stage({ id: 'toilet-sides-fig', figure: 'fig-toilet-sides', cls: 'toilet-face' }),
      control: UI.radios({ id: 'toilet-sides-pick', label: TEXT.sides.label, now: state.side === 'outside' ? IDS.sides[1] : IDS.sides[0],
        items: [{ id: IDS.sides[0], label: TEXT.sides.inside }, { id: IDS.sides[1], label: TEXT.sides.outside }] }, c),
      result: UI.result({ id: 'toilet-sides-result', variants: [{ text: TEXT.sides.results.inside }, { text: TEXT.sides.results.outside }],
        now: { text: TEXT.sides.results[state.side] } }, c),
      notes: TEXT.sides.note,
      // Then the other type and the other places, right above the fold of
      // how toilet doors open (the lead above the figure tells this tab's
      // lock and door only).
      after: TEXT.sides.places,
      compare: swingsFold(c)
    }, c);
    // Card 2: the knob and the handle from the front above the section, in
    // one frame (the knob turns, and the handle outside stops).
    const card2 = UI.card({
      id: 'card-toilet-privacy', num: 2, title: TEXT.privacy.title, lead: TEXT.privacy.lead,
      figure: '<div class="toilet-rig">' + UI.stage({ id: 'toilet-privacy-strip', figure: 'fig-toilet-privacy-strip', cls: 'toilet-strip' }) +
        UI.stage({ id: 'toilet-privacy-fig', figure: 'fig-toilet-privacy', cls: 'toilet-cut' }) + '</div>',
      control: UI.primary({ id: 'toilet-privacy-go', label: state.privacy === true ? TEXT.privacy.back.button : TEXT.privacy.button }, c),
      result: UI.result({ id: 'toilet-privacy-result',
        variants: [UI.idle(), { text: TEXT.privacy.result, tag: TEXT.privacy.tag }, { text: TEXT.privacy.back.result, tag: TEXT.privacy.back.tag }],
        now: privacyResult() }, c),
      notes: TEXT.privacy.note
    }, c);
    const card3 = UI.card({
      id: 'card-toilet-release', num: 3, title: TEXT.release.title, lead: TEXT.release.lead,
      figure: UI.stage({ id: 'toilet-release-fig', figure: 'fig-toilet-release', cls: 'toilet-face' }),
      control: UI.buttons({ id: 'toilet-release-pick', label: TEXT.release.label, pressed: true, now: idOf(IDS.release, state.release),
        items: [{ id: IDS.release[0], label: TEXT.release.groove }, { id: IDS.release[1], label: TEXT.release.button }] }, c),
      result: UI.result({ id: 'toilet-release-result',
        variants: [UI.idle(), { text: TEXT.release.results.groove, tag: TEXT.release.tag }, { text: TEXT.release.results.button, tag: TEXT.release.tag }],
        now: state.release ? { text: TEXT.release.results[state.release], tag: TEXT.release.tag } : UI.idle() }, c)
    }, c);
    const card4 = UI.card({
      id: 'card-toilet-empty', num: 4, title: TEXT.empty.title, lead: TEXT.empty.lead,
      figure: UI.stage({ id: 'toilet-empty-fig', figure: 'fig-toilet-empty', cls: 'toilet-cut' }),
      control: UI.primary({ id: 'toilet-empty-go', label: state.empty ? UI.WORDS.again : TEXT.empty.button }, c),
      result: UI.result({ id: 'toilet-empty-result', variants: [UI.idle(), { text: TEXT.empty.result }], now: state.empty ? { text: TEXT.empty.result } : UI.idle() }, c),
      notes: TEXT.empty.note
    }, c);
    const card5 = UI.card({
      id: 'card-toilet-push', num: 5, title: TEXT.push.title, lead: TEXT.push.lead,
      figure: UI.stage({ id: 'toilet-push-fig', figure: 'fig-toilet-push', cls: 'toilet-cut' }),
      control: UI.primary({ id: 'toilet-push-go', label: state.push ? UI.WORDS.again : TEXT.push.button }, c),
      result: UI.result({ id: 'toilet-push-result', variants: [UI.idle(), { text: TEXT.push.during }, { text: TEXT.push.result }], now: pushResult() }, c),
      notes: TEXT.push.note,
      foot: TEXT.push.foot
    }, c);
    const card6 = UI.card({
      id: 'card-toilet-ways', num: 6, title: TEXT.ways.title, lead: TEXT.ways.lead,
      figure: UI.stage({ id: 'toilet-ways-fig', figure: 'fig-toilet-ways', cls: 'toilet-cut' }),
      control: UI.buttons({ id: 'toilet-ways-pick', label: TEXT.ways.label, pressed: true, now: idOf(IDS.ways, state.ways),
        items: [{ id: IDS.ways[0], label: TEXT.ways.release }, { id: IDS.ways[1], label: TEXT.ways.push }] }, c),
      result: UI.result({ id: 'toilet-ways-result', variants: [UI.idle(), { text: TEXT.ways.results.release }, { text: TEXT.ways.results.push }],
        now: state.ways ? { text: TEXT.ways.results[state.ways] } : UI.idle() }, c),
      compare: UI.compare({ id: 'toilet-ways-compare', variants: [TEXT.ways.compare.release, TEXT.ways.compare.push],
        now: state.ways ? TEXT.ways.compare[state.ways] : null }, c) +
        '<p class="note">' + UI.html(UI.tr(c, TEXT.ways.note)) + '</p>' +
        '<p class="note">' + UI.html(UI.tr(c, TEXT.ways.shutIn)) + '</p>',
      foot: TEXT.push.foot
    }, c);
    return UI.guide(TEXT.guide, c) +
      UI.group({ id: 'toilet-g1', title: TEXT.groups[0], body: card1 }, c) +
      UI.group({ id: 'toilet-g2', title: TEXT.groups[1], body: card2 + card3 + card4 }, c) +
      UI.group({ id: 'toilet-g3', title: TEXT.groups[2], body: card5 + card6 }, c) +
      UI.folds([
        UI.fold({ id: 'toilet-legend', summary: UI.WORDS.legend, open: state.open.legend, body: UI.legend(TEXT.legend, c) }, c),
        UI.fold({ id: 'toilet-simplified', summary: UI.WORDS.simplified, open: state.open.simplified, body: UI.list(TEXT.simplified, c) }, c)
      ]);
  }

  // Play a movement, or (reduced motion) go straight to the end.
  function start(key, parts, finish) {
    if (runs[key] && runs[key].running) runs[key].stop(false);
    runs[key] = null;
    if (ctx.reduced()) { finish(); return; }
    runs[key] = UI.play(ctx, parts, function () { runs[key] = null; finish(); });
  }

  // The tag of a result that says the indicator (表示錠で施錠（使用中）, 空き)
  // takes its color as the figures do (TONE; css/toilet.css), or none.
  function toneTag(id, tone) {
    const tag = ctx.$(id + '-tag');
    tag.classList.toggle('toilet-sign-occupied', tone === 'occupied');
    tag.classList.toggle('toilet-sign-vacant', tone === 'vacant');
  }

  // Card 1.
  function renderSides() {
    UI.setChecked(ctx, IDS.sides, state.side === 'outside' ? IDS.sides[1] : IDS.sides[0]);
    faces('toilet-sides-fig', { side: state.side, privacy: 'vacant', release: 'both' });
    UI.setResult(ctx, 'toilet-sides-result', { text: TEXT.sides.results[state.side] });
  }
  // Card 2: before the knob (false), the privacy lock set (true), or the
  // knob turned back ('back').
  function strip(fig) { drawStrip(ctx.$('toilet-privacy-strip'), Object.assign({ lang: ctx.lang }, fig)); }
  function privacyResult() {
    if (state.privacy === 'back') return { text: TEXT.privacy.back.result, tag: TEXT.privacy.back.tag };
    return state.privacy ? { text: TEXT.privacy.result, tag: TEXT.privacy.tag } : UI.idle();
  }
  function renderPrivacy() {
    const set = state.privacy === true;
    strip({ turn: set ? 1 : 0, locked: set });
    drawCut('toilet-privacy-fig', FIGS.privacy(set));
    UI.setPrimary(ctx, 'toilet-privacy-go', 'ready', set ? TEXT.privacy.back.button : TEXT.privacy.button);
    UI.endResult(ctx, 'toilet-privacy-result', privacyResult());
    toneTag('toilet-privacy-result', set ? 'occupied' : state.privacy === 'back' ? 'vacant' : null);
  }
  // The knob turns (0.6 s); then the indicator says 使用中 and the handle
  // outside stops (動かない). Pressed again, the button turns the knob back
  // over the same drawings the other way, in the same time: the knob comes
  // back upright, then the handle moves again and the indicator says 空き.
  // While it turns, the tag 動かない and the indicator stay as they were
  // (the lock changes when the knob reaches its end), and so does the result.
  function pressPrivacy() {
    const back = state.privacy === true;
    const shut = C.lockState({ swing: 'in', door: 'closed', privacy: 'vacant' });
    // Turned back, the lock is as before the knob: 空き, and the handle moves.
    const s = back ? shut : C.turnKnob(shut);
    UI.setPrimary(ctx, 'toilet-privacy-go', 'busy');
    UI.holdResult(ctx, 'toilet-privacy-result');
    const fig = { turn: back ? 1 : 0, locked: back };
    start('privacy', [
      { ms: 600, step: function (p) { fig.turn = back ? 1 - p : p; strip(fig); } },
      { wait: 150 }
    ], function () {
      if (back) state.privacy = s.privacy === 'vacant' && !s.handleLocked ? 'back' : true;
      else state.privacy = s.privacy === 'occupied' && s.handleLocked;
      renderPrivacy();
    });
  }
  // Card 3.
  function renderRelease() {
    UI.setPressed(ctx, IDS.release, idOf(IDS.release, state.release));
    faces('toilet-release-fig', releaseFig(state.release));
    UI.endResult(ctx, 'toilet-release-result', state.release ? { text: TEXT.release.results[state.release], tag: TEXT.release.tag } : UI.idle());
    toneTag('toilet-release-result', state.release ? 'vacant' : null);
  }
  function pressRelease(kind) {
    const freed = C.emergency(locked(), kind);
    const opened = C.handle(freed).opened;
    state.release = kind;
    UI.setPressed(ctx, IDS.release, idOf(IDS.release, kind));
    // Both kinds start from 使用中: the result shows that start (as before
    // the first press) until the end, which is read once.
    UI.holdResult(ctx, 'toilet-release-result', UI.idle());
    toneTag('toilet-release-result', null);
    UI.setBusy(ctx, IDS.release, true, 'toilet-release-pick-why');
    const fig = { side: 'outside', close: true, release: kind, privacy: 'occupied', step: 1, act: 0, lever: 0, opened: false };
    const show = function () { faces('toilet-release-fig', fig); };
    if (!ctx.reduced()) show();
    start('release', [
      { ms: 900, step: function (p) { fig.act = p; if (p >= 1) fig.privacy = freed.privacy; show(); } },
      { wait: 350 },
      { ms: 650, step: function (p) { fig.step = 2; fig.lever = p; show(); } }
    ], function () {
      UI.setBusy(ctx, IDS.release, false, 'toilet-release-pick-why');
      faces('toilet-release-fig', Object.assign(releaseFig(kind), { opened: opened }));
      UI.endResult(ctx, 'toilet-release-result', { text: TEXT.release.results[kind], tag: TEXT.release.tag });
      toneTag('toilet-release-result', 'vacant');
    });
  }
  // Card 4.
  function renderEmpty() {
    drawCut('toilet-empty-fig', FIGS.empty(state.empty));
    UI.setPrimary(ctx, 'toilet-empty-go', state.empty ? 'done' : 'ready', TEXT.empty.button);
    UI.endResult(ctx, 'toilet-empty-result', state.empty ? { text: TEXT.empty.result } : UI.idle());
  }
  function pressEmpty() {
    if (state.empty) { state.empty = false; renderEmpty(); return; }
    const shut = C.close(C.lockState({ swing: 'in', door: 'open', privacy: 'occupied', handleLocked: true }));
    UI.setPrimary(ctx, 'toilet-empty-go', 'busy');
    UI.holdResult(ctx, 'toilet-empty-result');
    const fig = moving(FIGS.empty(false));
    const show = function () { drawCut('toilet-empty-fig', fig); };
    const held = latchAt(OPENING);
    start('empty', [
      // The door comes in; the lip pushes the latch bolt in.
      { ms: 800, linear: true, step: function (p) { fig.gap = lerp(OPEN, OPENING, p); fig.latch = latchAt(fig.gap); show(); } },
      { wait: 350 },
      // It slides along the face of the strike...
      { ms: 450, linear: true, step: function (p) { fig.gap = lerp(OPENING, 0, p); fig.latch = held; show(); } },
      // ...and the spring pushes it out into the opening.
      { ms: 160, step: function (p) { fig.gap = 0; fig.latch = lerp(held, 1, p); show(); } }
    ], function () {
      state.empty = shut.state.door === 'closed' && shut.state.privacy === 'occupied';
      renderEmpty();
    });
  }
  // Card 5. Stopped where the latch bolt is in (its scene), the button
  // goes on from there.
  function pushResult() {
    if (state.push === 'retracted') return { text: TEXT.push.during };
    return state.push ? { text: TEXT.push.result } : UI.idle();
  }
  function renderPush() {
    drawCut('toilet-push-fig', FIGS.push(state.push));
    UI.setPrimary(ctx, 'toilet-push-go', state.push === true ? 'done' : 'ready', TEXT.push.button);
    UI.endResult(ctx, 'toilet-push-result', pushResult());
  }
  // The latch bolt moved in (by a push on the bevel, as far as the door
  // needs; or by the handle, all the way: to), then the door moving off
  // the strike (where it was shut stays in fine dots).
  function opening(fig, show, first, to) {
    const end = to === undefined ? PULLED : to;
    return [first,
      { ms: 550, step: function (p) { fig.latch = lerp(1, end, p); show(); } },
      { ms: 650, step: function (p) { fig.opened = true; fig.gap = lerp(0, OPENED, p); show(); } }];
  }
  // The first part of a push on the bevel (cards 5 and 6): the plate
  // comes into the gap from the outside, along the edge of the door, until
  // its end meets the bevel (insert 0 to 1). In the part after it (opening)
  // the plate goes on and the latch bolt goes in: LatchSection draws the end
  // of the plate where the bevel crosses the face of the faceplate, so it
  // follows the latch bolt.
  function plateIn(fig, show) {
    return { ms: 700, step: function (p) { fig.force = true; fig.insert = p; show(); } };
  }
  function pressPush() {
    if (state.push === true) { state.push = false; renderPush(); return; }
    const pushed = C.pushSide(locked());
    UI.setPrimary(ctx, 'toilet-push-go', 'busy');
    UI.holdResult(ctx, 'toilet-push-result');
    // From the frame of its scene, the door goes on opening; else the
    // whole movement from the shut door.
    const fig = state.push === 'retracted' ? FIGS.push('retracted') : moving(FIGS.push(false));
    const show = function () { drawCut('toilet-push-fig', fig); };
    const parts = opening(fig, show, plateIn(fig, show));
    start('push', state.push === 'retracted' ? parts.slice(2) : parts, function () {
      state.push = pushed.result === 'bevel' && pushed.opened && pushed.state.privacy === 'occupied';
      renderPush();
    });
  }
  // Card 6.
  function renderWays() {
    UI.setPressed(ctx, IDS.ways, idOf(IDS.ways, state.ways));
    drawCut('toilet-ways-fig', FIGS.ways(state.ways));
    UI.endResult(ctx, 'toilet-ways-result', state.ways ? { text: TEXT.ways.results[state.ways] } : UI.idle());
    UI.setCompare(ctx, 'toilet-ways-compare', state.ways ? TEXT.ways.compare[state.ways] : 'idle');
  }
  function pressWays(kind) {
    // Both ways start from the same 「使用中」 door; only the release takes
    // the privacy lock off.
    const after = kind === 'release' ? C.handle(C.emergency(locked(), 'groove')) : C.pushSide(locked());
    state.ways = kind;
    UI.setPressed(ctx, IDS.ways, idOf(IDS.ways, kind));
    // Both ways start from the same 「使用中」 door: the result shows that
    // start until the end, which is read once.
    UI.holdResult(ctx, 'toilet-ways-result', UI.idle());
    UI.setCompare(ctx, 'toilet-ways-compare', null);
    UI.setBusy(ctx, IDS.ways, true, 'toilet-ways-pick-why');
    const fig = moving(FIGS.ways(null));
    const show = function () { drawCut('toilet-ways-fig', fig); };
    if (!ctx.reduced()) show();
    const first = kind === 'release'
      ? { ms: 400, step: function (p) { if (p >= 1) fig.privacy = after.state.privacy; show(); } }
      : plateIn(fig, show);
    start('ways', opening(fig, show, first, kind === 'release' ? DRAWN : PULLED), function () {
      UI.setBusy(ctx, IDS.ways, false, 'toilet-ways-pick-why');
      renderWays();
    });
  }

  function render() { renderSides(); renderPrivacy(); renderRelease(); renderEmpty(); renderPush(); renderWays(); }

  function bind(c) {
    ctx = c;
    UI.bindRadios(c, IDS.sides, function (id) { state.side = id === IDS.sides[1] ? 'outside' : 'inside'; renderSides(); });
    UI.onPress(c, 'toilet-privacy-go', pressPrivacy);
    IDS.release.forEach(function (id) { UI.onPress(c, id, function () { pressRelease(KIND_OF[id]); }); });
    UI.onPress(c, 'toilet-empty-go', pressEmpty);
    UI.onPress(c, 'toilet-push-go', pressPush);
    IDS.ways.forEach(function (id) { UI.onPress(c, id, function () { pressWays(KIND_OF[id]); }); });
    UI.trackFold(c, 'toilet-swings', function (open) { state.open.swings = open; });
    UI.trackFold(c, 'toilet-legend', function (open) { state.open.legend = open; });
    UI.trackFold(c, 'toilet-simplified', function (open) { state.open.simplified = open; });
    render();
  }

  // End every movement at its last state. Nothing here is dragged, so
  // leaving the window changes nothing.
  function stop(c, why) {
    if (why === 'blur') return;
    Object.keys(runs).forEach(function (key) { const run = runs[key]; if (run && run.running) run.stop(); });
  }

  // Each scene: the card in the state it stops in, drawn at once.
  // The names ending in -start: a card as the page opens (before its
  // buttons), for the link of its round number.
  const SCENE = {
    'toilet-privacy-start': function () { state.privacy = false; renderPrivacy(); return 'privacy'; },
    'toilet-release-start': function () { state.release = null; renderRelease(); return 'release'; },
    'toilet-empty-start': function () { state.empty = false; renderEmpty(); return 'empty'; },
    'toilet-push-start': function () { state.push = false; renderPush(); return 'push'; },
    'toilet-ways-start': function () { state.ways = null; renderWays(); return 'ways'; },
    'toilet-inside': function () { state.side = 'inside'; renderSides(); return 'sides'; },
    'toilet-outside': function () { state.side = 'outside'; renderSides(); return 'sides'; },
    // The fold of card 1 (how toilet doors open), open, at the top: the
    // table itself, for the line 表で確かめる of 座学09.
    'toilet-swings-table': function () {
      state.open.swings = true;
      const fold = ctx.$('toilet-swings');
      if (fold) fold.open = true;
      return { card: 'toilet-swings' };
    },
    'privacy-locked': function () { state.privacy = true; renderPrivacy(); return 'privacy'; },
    'emergency-groove': function () { state.release = 'groove'; renderRelease(); return 'release'; },
    'emergency-button': function () { state.release = 'button'; renderRelease(); return 'release'; },
    'locked-empty': function () { state.empty = true; renderEmpty(); return 'empty'; },
    'push-inswing': function () { state.push = true; renderPush(); return 'push'; },
    'push-inswing-retracted': function () { state.push = 'retracted'; renderPush(); return 'push'; },
    'two-ways-emergency': function () { state.ways = 'release'; renderWays(); return 'ways'; },
    'two-ways-push': function () { state.ways = 'push'; renderWays(); return 'ways'; }
  };
  function scene(sceneName, c) {
    ctx = c;
    if (!Object.prototype.hasOwnProperty.call(SCENE, sceneName)) return null;
    stop(c, 'scene');
    const card = SCENE[sceneName]();
    // A fold names its own place (its summary takes the focus).
    if (typeof card !== 'string') return card;
    return { card: 'card-toilet-' + card, target: 'toilet-' + card + '-fig' };
  }

  return Object.freeze(C.register({
    id: 'toilet', TEXT: TEXT, panel: panel, bind: bind, stop: stop, scene: scene, drawFaces: drawFaces, drawStrip: drawStrip, latchAt: latchAt
  }));
}));
