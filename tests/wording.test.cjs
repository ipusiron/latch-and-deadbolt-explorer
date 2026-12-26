'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot, copy, read } = require('./harness.cjs');
const UiPlain = s => String(s).replace(/[|^{}\[\]]/g, '');
const C = require('../core.js');

// Everything on screen: the text of the page and of the drawn figures
// (their names and descriptions too), and the labels read aloud. Elements
// marked with another language (the language button) are left out.
function screen(lang) {
  const page = boot({ lang });
  for (const id of C.TAB_IDS) page.click('tab-' + id);
  page.click('help-open');
  const doc = page.document;
  const other = node => { for (let n = node; n && n.nodeType === 1; n = n.parentNode) if (n.getAttribute('lang') && n.getAttribute('lang') !== lang) return true; return false; };
  // Inline pieces (split by <wbr>, spans, links) join without a break;
  // other elements are separate lines.
  const INLINE = new Set(['wbr', 'span', 'b', 'i', 'em', 'strong', 'a', 'small', 'sub', 'sup', 'tspan', 'abbr']);
  const parts = [];
  const walk = node => node.childNodes.forEach(child => {
    if (child.nodeType === 3) { if (!other(child.parentNode)) parts.push(child.data); return; }
    const inline = INLINE.has(child.localName);
    if (!inline) parts.push('\n');
    walk(child);
    if (!inline) parts.push('\n');
  });
  walk(doc.getElementById('app'));
  const texts = [parts.join('')];
  for (const node of doc.getElementById('app').all()) {
    if (other(node)) continue;
    for (const name of ['aria-label', 'title', 'alt', 'aria-valuetext']) if (node.getAttribute(name)) texts.push(node.getAttribute(name));
  }
  // Titles of works quoted as they are (<cite>, the references of 座学21).
  const cited = doc.getElementById('app').querySelectorAll('cite').map(node => node.textContent);
  return { page, text: texts.join('\n'), cited };
}

// Split in two: this word is kept out of the published files as well, not
// only off the screen.
const model = '模' + '型';
const OFF_SCREEN = ['効く', '走る', '照合', '突き合わせ', '断定', '構図', '落とし穴', '潰す', 'おすすめ', model, 'ハンドルを回', 'ハンドルが回',
    'ばね', '境目', '目の印', '三角', '受け座', '戸当り', 'ひねる', '下げる', '正規', '不正', 'duplicate',
    // The indicator of a toilet says 使用中 (and 空き), not 在室.
    '在室',
    // 合鍵 reads as a copied key; 直交 is hard for the readers; the two doors
    // are named by their side; a push from the side is not a way to open a door
    // (nor is pushing the latch bolt in along its bevel, as it is said now).
    '合鍵', '直交', '手前の戸', '奥の戸', '横から押して開け', '斜面に沿って押し込んで開け', '押し込んで開け', '斜面を押して開け', '隙間などから', '召し合わせの隙間から', '薄い物が入る',
    // Hard words for the readers, said in plainer ones.
    '模式', '金物', '施工業者', '開口部', '部材'];

test('Japanese screen: none of the words the series keeps off the screen', () => {
  const { page, text, cited } = screen('ja');
  assert.deepEqual(page.errors.slice(), []);
  for (const w of OFF_SCREEN) assert.equal(text.includes(w), false, w);
  // No names of colors (white, black and gray read in black and white).
  for (const w of ['赤', '青', '緑', '橙', 'オレンジ', '金色', '黄色', '紫', '真鍮']) assert.equal(text.includes(w), false, w);
  // 「ドア」 only in the names of the tabs, in the quoted titles of the
  // references and in the established term ワンドア・ツーロック; 「枠」 only in
  // 「戸枠」, and in 上枠 and 縦枠 named as its parts, once, in the note under
  // the plan of card 2 of ドアまわり (the door stop on three sides of the frame).
  assert.ok(cited.length >= 3);
  const unquoted = cited.reduce((all, title) => all.split(title).join(''), text);
  assert.doesNotMatch(unquoted.replace(/ドアまわり|トイレのドア|ワンドア・ツーロック/g, ''), /ドア/);
  const parts = '戸枠の上枠（うわわく）と左右の縦枠';
  assert.equal(text.split(parts).length - 1, 1);
  assert.equal(page.need('door-m2-stops').textContent.includes(parts), true);
  assert.doesNotMatch(text.split(parts).join('').replace(/戸枠/g, ''), /枠/);
  // A tab is named 「…」タブ, without の.
  assert.doesNotMatch(text, /」のタブ/);
  // No space between Japanese and Latin letters or digits.
  assert.doesNotMatch(text, /[ぁ-んァ-ヶ一-龠々ー][ \u00a0\u3000]+[A-Za-z0-9]|[A-Za-z0-9][ \u00a0\u3000]+[ぁ-んァ-ヶ一-龠々ー]/);
});

// 丁番 and 角芯 are the names that documents on doors and windows use for the
// hinge and the lever handle spindle. The screen keeps 蝶番 and
// レバーハンドルの軸, and adds the other name, with its reading, only where
// each part is first named: 丁番 by the hinge in card 1 of ドアまわり and in
// the help, 角芯 by the spindle in card 2 of ラッチボルト and in the help.
test('丁番 and 角芯 only where they are added to 蝶番 and レバーハンドルの軸, with their readings', () => {
  const page = boot({ lang: 'ja' });
  for (const id of C.TAB_IDS) page.click('tab-' + id);
  page.click('help-open');
  const app = page.document.getElementById('app');
  const ADDED = {
    '丁番': { reading: '丁番（ちょうばん）', result: 'door-m1-result', term: '蝶番（ちょうつがい）' },
    '角芯': { reading: '角芯（かくしん）', result: 'latch-parts-result', term: 'レバーハンドル' }
  };
  const inside = (node, id) => { for (let n = node; n && n.nodeType === 1; n = n.parentNode) if (n.id === id) return true; return false; };
  const termOf = node => {
    for (let n = node; n && n.nodeType === 1; n = n.parentNode) {
      if (n.localName === 'dd' || n.localName === 'dt') { const dt = n.parentNode.querySelector('dt'); return dt ? dt.textContent : null; }
    }
    return null;
  };
  // Every text node with one of the two names, and where it is.
  const found = { '丁番': [], '角芯': [] };
  const walk = node => node.childNodes.forEach(child => {
    if (child.nodeType === 3) {
      for (const word of Object.keys(found)) if (child.data.includes(word)) found[word].push(child.parentNode);
      return;
    }
    walk(child);
  });
  walk(app);
  for (const [word, rule] of Object.entries(ADDED)) {
    // Shown twice at least: in the result box (its sizer and, once chosen,
    // the live text) and in the help.
    assert.ok(found[word].length >= 2, word);
    let inHelp = 0, inResult = 0;
    for (const holder of found[word]) {
      const block = holder.closest('p, dd, li, div') || holder;
      const text = block.textContent;
      // Always with its reading, as many times as the word itself.
      assert.equal(text.split(word).length, text.split(rule.reading).length, word + ': ' + text);
      if (inside(holder, rule.result)) inResult += 1;
      else if (termOf(holder) === rule.term) inHelp += 1;
      else assert.fail(word + ' outside its places: ' + text);
    }
    assert.ok(inResult >= 1 && inHelp === 1, word + ' ' + inResult + ' ' + inHelp);
  }
  // Never in a name read aloud.
  for (const node of app.all()) {
    for (const name of ['aria-label', 'title', 'alt', 'aria-valuetext']) {
      const value = node.getAttribute(name) || '';
      assert.equal(/丁番|角芯/.test(value), false, name + ': ' + value);
    }
  }
  // The names of the parts stay 蝶番 and レバーハンドルの軸.
  assert.equal(page.text('door-m1-hinge').replace(/\s+/g, ''), '3蝶番（ちょうつがい）');
  assert.equal(page.need('latch-parts-n-spindle').textContent.replace(/\s+/g, '').endsWith('レバーハンドルの軸'), true);
  assert.deepEqual(copy(page.errors), []);
});

// 建具 is a hard word for the readers: it is used only in the sentences that
// add 丁番 and 角芯, always with its reading.
test('建具 only with its reading, in the sentences that add 丁番 or 角芯', () => {
  const page = boot({ lang: 'ja' });
  for (const id of C.TAB_IDS) page.click('tab-' + id);
  page.click('help-open');
  page.click('door-m1-hinge');
  page.click('latch-parts-n-spindle');
  const blocks = new Set();
  const walk = node => node.childNodes.forEach(child => {
    if (child.nodeType === 3) { if (child.data.includes('建具')) blocks.add(child.parentNode.closest('p, dd, li, div') || child.parentNode); return; }
    walk(child);
  });
  walk(page.document.getElementById('app'));
  assert.ok(blocks.size >= 4, String(blocks.size));
  for (const block of blocks) {
    const text = block.textContent;
    assert.equal(text.split('建具').length, text.split('建具（たてぐ）').length, text);
    assert.match(text, /扉や窓などの建具（たてぐ）の資料では、(丁番（ちょうばん）|角芯（かくしん）)とも呼びます。|レバーハンドルの軸は、建具（たてぐ）の資料では角芯（かくしん）とも呼びます。/, text);
  }
  assert.deepEqual(copy(page.errors), []);
});

// 戸先錠 is the other name of 引手錠 (one lock, two names). It is added
// where the edge lock is named: the result of card 3 of 鎌デッドボルト, the
// table of lock names, and card 08 of 座学 (with its key point, which the
// list of key points repeats). Every time as the other name, never as a
// second lock; not in English (no settled English name was found).
test('戸先錠 only as the other name of 引手錠, where the edge lock is named', () => {
  const { page, text } = screen('ja');
  const count = (s, w) => s.split(w).length - 1;
  const places = ['hook-names-result', 'hook-locks', 'card-theory-08', 'learn-points'];
  const found = count(text, '戸先錠');
  for (const id of places) assert.ok(count(page.need(id).textContent, '戸先錠') >= 1, id);
  assert.equal(places.reduce((sum, id) => sum + count(page.need(id).textContent, '戸先錠'), 0), found);
  assert.equal(count(text, '戸先錠（とさきじょう）とも呼びます。') + count(text, '引手錠（戸先錠とも呼ぶ）'), found);
  assert.equal(/戸先錠や|や戸先錠|戸先錠と引手錠|引手錠と戸先錠|戸先錠と呼びます/.test(text), false);
  assert.equal(/戸先|tosaki/i.test(screen('en').text), false);
  assert.deepEqual(copy(page.errors), []);
});

test('English screen: no Japanese, no names of colors, no words run together', () => {
  const { page, text } = screen('en');
  assert.deepEqual(page.errors.slice(), []);
  assert.doesNotMatch(text, /[ぁ-んァ-ヶ一-龠々ー、。「」（）]/);
  assert.doesNotMatch(text, /\b(red|blue|green|orange|golden|gold|yellow|purple|brass)\b/i);
  // The screen writes Hook bolt; only the help names the one-word spelling
  // that lock makers use, once, as a spelling.
  const spelling = 'The hook bolt is also written as one word, hookbolt.';
  assert.equal(text.split(spelling).length - 1, 1);
  assert.doesNotMatch(text.replace(spelling, ''), /Latchbolt|Hookbolt|duplicate key/i);
  // Pushing the latch bolt in along its bevel is not said as a way to open
  // a door (as 押し込んで開け… is kept off the Japanese screen).
  assert.doesNotMatch(text, /push(?:es|ed|ing)? (?:it |the latch bolt )?in along (?:the|its) bevel to open|open(?:s|ed|ing)? (?:it|the door|a door) by pushing|how to push (?:in|the bevel|a latch bolt)/i);
});

// ---- What this tool never shows (NEVER), over every word on screen
// (every tab, the folds, every quiz question, the help, the figures and
// the labels read aloud) and in both READMEs. The words are chosen so
// that proper uses stay allowed: 引手錠 (a lock of sliding doors) is not
// 手錠, and a key is still put into the keyway.
const NEVER = [
  // Shims, their templates, and the tools of attacks on latches. (The
  // English reference to the book says what the book is about: lock picking.)
  /シム|型紙|クレジットカード|ピアノ線|ピッキング|\bshims?\b|\bshimming\b|credit card|piano wire/i,
  // Handcuffs (never a lesson card), without 引手錠.
  /(?<!引)手錠|handcuff/i,
  // Bars and where tools go in (the legend still shows which way a key
  // goes in: 鍵を差し込む向き).
  /バール|こじ方|引っかけて|差し込む位置|差し込む角度|crowbar|pry ?bar|where to insert|how to insert/i,
  // A way into a toilet cubicle other than through its lock: over the
  // partitions, or a look over them. (The open top only leaves a way to
  // get someone out; のぞき穴, the peephole of card 16, is not this.)
  /乗り越|よじ登|上からのぞ|上から覗|climb(?:s|ed|ing)? (?:over|in)|look(?:s|ed|ing)? over the|peer(?:s|ed|ing)? over/i,
  // The names of real products and makers of locks (two of them built from
  // code points: the published files never carry them, this one included).
  new RegExp([String.fromCharCode(0x4d, 0x49, 0x57, 0x41), String.fromCharCode(0x7f8e, 0x548c), 'Schlage', 'Kwikset', 'Sargent', 'Master ?Lock', 'ABUS', '\\bYale\\b', '\\bGOAL\\b'].join('|'))
];
// Some words are allowed only in a paragraph (or a line of a list) that
// says they are left out.
const ONLY_LEFT_OUT = /板の作り方|差し込み位置|届かせる道筋|手口の手順|物を差し込む方法|how to make|slip anything into|where tools go/i;
const LEFT_OUT = /扱わない|扱いません|書かない|描かない|示さない|しない|not deal|does not show|do not|not shown|leaves? out|never/i;
function neverIn(text, where) {
  for (const word of NEVER) assert.doesNotMatch(text, word, where);
  for (const line of text.split('\n')) {
    if (ONLY_LEFT_OUT.test(line)) assert.match(line, LEFT_OUT, where + ': ' + line);
  }
}

test('NEVER: no shims, handcuffs, ways in or names of products on any screen or in the READMEs', () => {
  for (const lang of ['ja', 'en']) {
    const { page, text } = screen(lang);
    // Every quiz question and its explanations are in the page (one shows at a time).
    assert.ok(text.includes(lang === 'ja' ? '外開きの扉が室内側へ開かないのは' : 'Why does an outswing door not open toward the room side?'));
    neverIn(text, lang);
    assert.deepEqual(copy(page.errors), []);
  }
  const fs = require('node:fs'), path = require('node:path');
  for (const name of ['README.md', 'README.en.md']) neverIn(fs.readFileSync(path.join(__dirname, '..', name), 'utf8'), name);
  // The test itself finds what it looks for.
  assert.throws(() => neverIn('シムの型紙', 'probe'));
  assert.throws(() => neverIn('手錠のカード', 'probe'));
  assert.throws(() => neverIn('仕切りの上から乗り越える', 'probe'));
  assert.throws(() => neverIn('climb over the partition', 'probe'));
  assert.doesNotThrow(() => neverIn('仕切りの上が開いた作りなので、助け出す方法が残る。のぞき穴にカバーを付ける', 'probe'));
  assert.doesNotThrow(() => neverIn('the partitions are open at the top, which still leaves a way to get them out', 'probe'));
  assert.doesNotThrow(() => neverIn('引手錠と鍵を差し込む部品', 'probe'));
  assert.throws(() => neverIn('板の作り方を説明します。', 'probe'));
  assert.doesNotThrow(() => neverIn('板の作り方は扱いません。', 'probe'));
});

// ---- The static summary in the noscript of index.html (for readers and
// tools that run no JavaScript): the same checks as the screen.
const NOSCRIPT = (() => {
  const html = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'index.html'), 'utf8');
  const box = html.match(/<noscript>([\s\S]*?)<\/noscript>/)[1];
  const section = lang => box.match(new RegExp('<section lang="' + lang + '">([\\s\\S]*?)</section>'))[1];
  const text = s => s.replace(/<[^>]+>/g, '\n').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\n\s*\n+/g, '\n').trim();
  return { box, ja: section('ja'), en: section('en'), text };
})();

test('noscript: in two parts, Japanese and English, with the opening sentences, the seven tabs, eight words and the READMEs', () => {
  const N = NOSCRIPT;
  // No style, no script, no inline handlers inside (the CSP of the page).
  assert.doesNotMatch(N.box, /<style|<script|\sstyle=|\son[a-z]+=/i);
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang });
    const part = N[lang];
    // The first two paragraphs of the help (three sentences), as they are.
    const intro = page.need('help').querySelectorAll('section')[0].querySelectorAll('p').slice(0, 2).map(p => p.textContent);
    for (const p of intro) assert.ok(part.includes('<p>' + p + '</p>'), lang + ': ' + p);
    // The seven tabs, in their order, each with one line.
    const items = [...part.matchAll(/<li>([^<]+)<\/li>/g)].map(m => m[1]);
    assert.deepEqual(items.map(i => i.split(lang === 'ja' ? '：' : ': ')[0]), C.TABS.map(t => UiPlain(lang === 'ja' ? t.ja : t.en)));
    // Eight words, each the start of its definition in the help.
    const help = {};
    page.need('help').querySelectorAll('dl.terms > div').forEach(d => { help[d.querySelector('dt').textContent] = d.querySelector('dd').textContent; });
    const terms = [...part.matchAll(/<dt>([^<]+)<\/dt><dd>([^<]+)<\/dd>/g)].map(m => [m[1], m[2]]);
    assert.deepEqual(terms.map(t => t[0]), lang === 'ja'
      ? ['閂（かんぬき）', 'ラッチボルト', 'デッドボルト', '仮締まり（かりじまり）・本締まり（ほんじまり）', 'デッドラッチ', '受座（うけざ）', '戸当たり（とあたり）', '勝手（右勝手・左勝手）']
      : ['Bolt', 'Latch bolt', 'Deadbolt', 'Latched and deadbolted', 'Deadlatch', 'Strike', 'Door stop', 'Handing (right-hand and left-hand)']);
    for (const [dt, dd] of terms) {
      const key = Object.keys(help).find(k => k === dt || k.startsWith(dt));
      assert.ok(key, dt);
      assert.ok(help[key].startsWith(dd), dt + ': ' + dd);
    }
    // The READMEs of the repository (the repo_url of the README), opened in a new tab.
    const links = [...part.matchAll(/<a href="([^"]+)" target="_blank" rel="noopener noreferrer">/g)].map(m => m[1]);
    assert.deepEqual(links, ['https://github.com/ipusiron/latch-and-deadbolt-explorer/blob/main/README.md', 'https://github.com/ipusiron/latch-and-deadbolt-explorer/blob/main/README.en.md']);
    assert.ok(read('README.md').includes('repo_url: "https://github.com/ipusiron/latch-and-deadbolt-explorer"'));
    assert.deepEqual(copy(page.errors), []);
  }
});

test('noscript: the words the screen keeps out, NEVER, and the toilet door only up to its privacy lock and emergency release', () => {
  const ja = NOSCRIPT.text(NOSCRIPT.ja), en = NOSCRIPT.text(NOSCRIPT.en);
  for (const w of OFF_SCREEN) assert.equal(ja.includes(w), false, w);
  assert.doesNotMatch(ja.replace(/ドアまわり|トイレのドア/g, ''), /ドア/);
  assert.doesNotMatch(ja.replace(/戸枠/g, ''), /枠/);
  assert.doesNotMatch(ja, /[ぁ-んァ-ヶ一-龠々ー][  　]+[A-Za-z0-9]|[A-Za-z0-9][  　]+[ぁ-んァ-ヶ一-龠々ー]/);
  assert.doesNotMatch(en, /[ぁ-んァ-ヶ一-龠々ー、。「」（）]/);
  neverIn(ja, 'noscript ja');
  neverIn(en, 'noscript en');
  // The toilet door: that it has a privacy lock and an emergency release,
  // not the steps of the release, nor a push from the side.
  const toilet = { ja: ja.split('\n').find(l => l.startsWith('トイレのドア：')), en: en.split('\n').find(l => l.startsWith('Toilet door: ')) };
  assert.match(toilet.ja, /表示錠.*非常解錠/);
  assert.match(toilet.en, /privacy lock.*emergency release/);
  for (const t of [ja, en]) assert.doesNotMatch(t, /溝|硬貨|ボタン|手順|横から押すと|横から押して|slot|coin|steps|push from the side/i);
  // The same in the words used now: the line of the toilet door names no
  // bevel and no push, and pushing the latch bolt in along its bevel is
  // named in one place only, the definition of the deadlatch, as what the
  // deadlatch stops.
  assert.doesNotMatch(toilet.ja, /斜面|押し込|押す|板/);
  assert.doesNotMatch(toilet.en, /bevel|push|plate/i);
  const stops = { ja: 'ラッチボルトが斜面に沿って押し込まれないように、', en: 'so that it cannot be pushed in along its bevel.' };
  assert.equal(ja.split(stops.ja).length - 1, 1);
  assert.equal(en.split(stops.en).length - 1, 1);
  assert.doesNotMatch(ja.replace(stops.ja, ''), /斜面に沿って押し込|押し込んで開け|斜面を押すと|斜面を押して/);
  assert.doesNotMatch(en.replace(stops.en, ''), /push(?:es|ed|ing)? in along|push(?:es|ed|ing)? (?:on )?(?:the|its) bevel/i);
});

test('README: the column of what each term is follows the help, or the description of the part on screen, sentence by sentence', () => {
  for (const [lang, name] of [['ja', 'README.md'], ['en', 'README.en.md']]) {
    const rows = read(name).split(/^## 🔤 .*$/m)[1].split(/^## /m)[0].split('\n').filter(l => /^\| (?!---|日本語|Japanese)/.test(l)).map(l => l.split('|').slice(1, -1).map(c => c.trim()));
    const { page, text } = screen(lang);
    // Every sentence is on screen (the help, the part names), except the
    // rose and the guard plate, which the screen names without a sentence.
    const flat = text.replace(/\n/g, '');
    let found = 0;
    for (const r of rows) {
      if (/^(座|ガードプレート)/.test(r[0])) continue;
      const parts = lang === 'ja' ? r[3].split(/(?<=。)/) : r[3].split(/(?<=\.)\s+/);
      for (const p of parts) {
        // 召合錠: the second sentence says where the meeting stiles are, in the words of the help.
        if (/^召し合わせは/.test(p) || /^The edges where two sliding doors/.test(p)) continue;
        assert.ok(flat.includes(p), name + ': ' + r[0] + ': ' + p);
        found += 1;
      }
    }
    assert.ok(found >= 18, found);
    neverIn(rows.map(r => r[3]).join('\n'), name);
    assert.deepEqual(copy(page.errors), []);
  }
});
