'use strict';
// Plain and exact words: what a latch bolt does not do, where a guard pin
// stops working, the two words read かいじょう, what the page keeps and
// sends, the order of the toilet card and of the door edge card, the
// toilet doors of a row of cubicles, the report from abroad and the key
// points of the tab 座学.
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot, copy, textOf, read } = require('./harness.cjs');

const plain = s => s.replace(/\|/g, '');
const SOURCES = ['app.js', 'core.js', 'door.js', 'latch.js', 'deadbolt.js', 'hook.js', 'toilet.js', 'learn.js', 'quiz.js', 'ui.js', 'draw.js', 'section.js', 'solid.js'];

test('card 13: the latch bolt has no locking job (latched); the key point and question 17 say what catches by itself, then which of the two a push does not open', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#theory-13' });
    const card = page.need('card-theory-13');
    const words = textOf(card.innerHTML);
    const point = textOf(card.querySelector('.learn-point').innerHTML).replace(/^(要点|Key point)\s*/, '');
    if (lang === 'ja') {
      // Its own row: the latch bolt and the deadlatch do not lock.
      assert.match(words, /施錠の働き ない（仮締まり）/);
      assert.match(words, /施錠の働き ない（ハンドルからはいつでも開く）/);
      assert.equal(point, '閉めるだけで掛かるのは、ラッチボルトとデッドラッチです。そのうち斜面を押されても開かないのは、受座の穴が合っていてガードピンが受座の面で押し込まれたデッドラッチです。');
      // The latch bolt is not said to be free of 掛け忘れ as an upside.
      assert.doesNotMatch(words, /掛け忘れが起きないのは/);
    } else {
      assert.match(words, /Locking None \(the door is only latched\)/);
      assert.match(words, /Locking None \(the handle always opens it\)/);
      assert.doesNotMatch(point, /forget/);
    }
    assert.deepEqual(copy(page.errors), []);
  }
  const page = boot({ lang: 'en' });
  const q = copy(page.window.LatchQuizTab.QUESTIONS)[16];
  assert.equal(q.card, '13');
  assert.equal(q.correct, 1);
  assert.equal(q.q[1], 'Which catches when you just close the door, and is not opened by a push on the bevel?');
  assert.deepEqual(q.choices.map(c => c[1]), ['The latch bolt', 'The deadlatch', 'The deadbolt']);
  assert.doesNotMatch(q.q[1] + q.why[1] + q.hints.map(h => h[1]).join(''), /forget/);
  assert.equal(plain(q.q[0]), '扉を閉めるだけで掛かり、斜面を押されても開かないのはどれ？');
  assert.match(q.why[0], /^閉めるだけで掛かるのは、ラッチボルトとデッドラッチです。そのうち斜面を押されても開かないのは、/);
  // The hint names the row of the table on card 13 in the words of the table.
  assert.equal(q.hints[0][0], '座学13の表で「締まり方」と「斜面を押されると」の行を見比べましょう。');
  assert.equal(q.hints[0][1], 'Compare the rows “How it catches” and “When the bevel is pushed” in the table on card 13.');
  // The README says the latch bolt does not lock.
  assert.ok(/閉めるだけで掛かるラッチボルトには、施錠の働きはありません。/.test(read('README.md')));
  assert.ok(/A latch bolt catches when you just close the door, but it does not lock\./.test(read('README.en.md')));
});

test('card 14 and the README: the guard pin beside the flat side stops working when the gap is too wide for it to reach the strike, or when it comes to the opening; a sagging door only as what brings it there', () => {
  const page = boot({ lang: 'ja', hash: '#theory-14' });
  const words = textOf(page.need('card-theory-14').innerHTML);
  assert.match(words, /扉と戸枠の隙間が広すぎるときも、デッドラッチは働きません。ガードピンが受座の面に届かず、押し込まれないためです。/);
  assert.match(words, /扉が下がったり戸枠がゆがんだりして、ガードピンが受座の穴の位置に来たときは、ガードピンが穴に入って働きません。/);
  for (const s of [words, read('README.md')]) assert.equal(/扉が下がって受座とずれたときも/.test(s), false);
  assert.equal(/sagged out of line with the strike/.test(read('README.en.md')), false);
  assert.ok(/ガードピンが受座の穴の位置に来たときも、ガードピンが穴に入って働きません。/.test(read('README.md')));
  const en = boot({ lang: 'en', hash: '#theory-14' });
  assert.match(textOf(en.need('card-theory-14').innerHTML), /brings the guard pin to where the strike opening is/);
  assert.deepEqual(copy(page.errors.concat(en.errors)), []);
});

test('開錠と解錠: at the head of the note in the help, 座学06 and 「デッドボルト」, how others write the words, a law name the other way (not named), then that the split is this tool’s own', () => {
  const HEAD = 'メーカーの説明書などには、合う鍵で外すことも「解錠」と書いたものがあります。法律の名前には、合う鍵によらずに外す側に「開錠」を使う例もあります。次の書き分けは、このツールの中だけの約束です。';
  const page = boot({ lang: 'ja', hash: '#lock-states' });
  const paras = [];
  paras.push(page.need('deadbolt-states').querySelectorAll('p').map(p => p.textContent).find(t => t.includes('どちらも「かいじょう」') && t.includes('約束')));
  paras.push(page.need('card-theory-06').querySelectorAll('p').map(p => p.textContent.replace(/\s+/g, '')).find(t => t.includes('どちらも「かいじょう」') && t.includes('約束')));
  page.click('help-open');
  paras.push(page.need('help').querySelectorAll('p, dd, li').map(p => p.textContent).find(t => t.includes('どちらも「かいじょう」') && t.includes('約束')));
  for (const p of paras) {
    assert.equal(typeof p, 'string');
    assert.ok(p.startsWith(HEAD), p);
  }
  for (const name of SOURCES.concat(['README.md', 'README.en.md', 'index.html'])) {
    assert.equal(/特殊開錠用具|Special Unlocking Tools|書くことが多く|manuals often/.test(read(name)), false, name);
  }
  for (const lang of ['en']) {
    const en = boot({ lang, hash: '#lock-states' });
    assert.match(en.need('deadbolt-states').textContent, /the name of a law uses the first word for opening without the correct key\. Keeping the two apart is a rule of this tool only/);
    assert.deepEqual(copy(en.errors), []);
  }
  assert.deepEqual(copy(page.errors), []);
});

test('the help ends 扱わないこと with what the page sends and keeps, and the code agrees: no network calls, connect-src none, two saved settings', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang });
    page.click('help-open');
    const sections = page.need('help').querySelectorAll('.help-sections > section');
    const last = sections.find(s => s.textContent.includes(lang === 'ja' ? '扱わないこと' : 'What this tool leaves out'));
    const ps = last.querySelectorAll('p').map(p => p.textContent);
    assert.equal(ps.at(-1), lang === 'ja' ? 'このツールは通信しません。ブラウザーに残すのは、言語と明暗の設定だけです。'
      : 'This tool does not communicate over the network. The only things it keeps in the browser are the language and the light or dark setting.');
    assert.deepEqual(copy(page.errors), []);
  }
  const code = SOURCES.map(read).join('\n');
  // (Compared as true or false: the whole code is never printed.)
  assert.equal(/\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource|sessionStorage|indexedDB|document\.cookie/.test(code), false);
  assert.equal((code.match(/localStorage\.(setItem|getItem)/g) || []).length, 2);
  assert.ok(/const PREF_VALUES = Object\.freeze\(\{ lang: LANGS, theme: THEMES \}\);/.test(read('core.js')));
  assert.ok(/connect-src 'none'/.test(read('index.html')));
});

test('toilet card 1: above the figure only the lock and the door of this tab; the other type and the other places right above the fold of how toilet doors open, not folded', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#toilet' });
    const card = page.need('card-toilet-sides');
    const kids = card.children;
    const fig = kids.findIndex(k => k.querySelector('svg') !== null || /stage/.test(k.className));
    const leads = kids.filter(k => k.classList.contains('lead'));
    assert.equal(leads.length, 2);
    assert.ok(kids.indexOf(leads[1]) < fig);
    const fold = page.need('toilet-swings');
    const before = kids[kids.indexOf(fold) - 1], before2 = kids[kids.indexOf(fold) - 2];
    assert.equal(before.className, 'note');
    assert.match(before.textContent, lang === 'ja' ? /^家庭のトイレでは外開きが、/ : /^Doors that open outward are recommended for toilets at home/);
    assert.match(before2.textContent, lang === 'ja' ? /^個室が並んだトイレには、ラッチボルトがなく、/ : /^Toilets with a row of cubicles also have privacy locks with no latch bolt/);
    // Both after the result.
    assert.ok(kids.indexOf(before2) > kids.indexOf(page.need('toilet-sides-result')));
    assert.equal(fold.contains(before), false);
    assert.deepEqual(copy(page.errors), []);
  }
});

test('the doors of a row of cubicles: why, in the words of the source (people walking past); doors that can also open outward in an emergency, without how', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#toilet' });
    const all = textOf(page.need('toilet-swings').innerHTML);
    assert.match(all, lang === 'ja' ? /外へ開くと、通り道を歩く人に扉が当たる。/ : /A door that opened outward would hit people walking past\./);
    const learn = boot({ lang, hash: '#theory-09' });
    const fold = textOf(learn.need('learn-more-09').innerHTML);
    assert.match(fold, lang === 'ja' ? /病院・福祉施設・小学校などでは、中で人が倒れたときに助け出せるように、非常のときに外へも開けられる扉を使うことがあります。/
      : /In hospitals, care facilities, primary schools and the like, doors that can also be opened outward in an emergency are sometimes used/);
    for (const s of [all, fold]) assert.doesNotMatch(s, /待っている人|待つ人|or waiting/);
    // Nothing on how such a door is opened.
    assert.doesNotMatch(fold, /外し方|開け方|ピン|工具|hinge pin|how to open/);
    assert.deepEqual(copy(page.errors.concat(learn.errors)), []);
  }
});

test('door card 6: the two names to tell apart first come right after the lead, before the figure and the nine names', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#door' });
    const card = page.need('card-door-edge');
    const kids = card.children;
    const leads = kids.filter(k => k.classList.contains('lead'));
    assert.equal(leads[1].textContent, lang === 'ja' ? 'まずは、上の段のラッチボルトと下の段のデッドボルトを見分けられれば十分です。' : 'First, it is enough to tell the latch bolt (upper row) from the deadbolt (lower row).');
    assert.ok(kids.indexOf(leads[1]) < kids.indexOf(page.need('door-m6-result')));
    assert.ok(kids.indexOf(leads[1]) < kids.findIndex(k => k.querySelector('svg') !== null));
    assert.equal(card.querySelectorAll('.note').some(n => n.textContent === leads[1].textContent), false);
    assert.deepEqual(copy(page.errors), []);
  }
});

test('card 14, the report from abroad: the cause as the report names it, then a link to the checks of card 19', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#theory-14' });
    const more = page.need('card-theory-14').querySelector('details');
    const ps = more.querySelectorAll('p.lead');
    const words = ps.map(p => textOf(p.innerHTML));
    assert.match(words[0], lang === 'ja' ? /報告は、受座の種類や大きさが合わず、ガードピンが働いていなかったことを原因に挙げています/ : /a strike of the wrong type or size kept the guard pin from working/);
    assert.ok(ps.at(-1).querySelector('a[data-lesson="19"]') !== null);
    assert.deepEqual(copy(page.errors), []);
  }
});

test('座学: right above the fold of the key points, a line that points to it (without saying the key points alone answer the quiz)', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#learn' });
    const hint = page.need('learn-points-hint');
    assert.ok(hint.nextElementSibling === page.need('learn-points'));
    assert.match(hint.textContent, lang === 'ja' ? /「要点だけを先に読む」/ : /“Read only the key points first”/);
    assert.doesNotMatch(hint.textContent, /解けます|is enough to answer|answers the quiz/);
    assert.deepEqual(copy(page.errors), []);
  }
});
