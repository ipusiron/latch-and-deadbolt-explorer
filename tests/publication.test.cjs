'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT, read, load } = require('./harness.cjs');

// Every file that goes public (everything in the repository but .git).
function published(dir = ROOT) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    if (entry.name === '.git' || entry.name === 'node_modules') return [];
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? published(full) : [path.relative(ROOT, full).split(path.sep).join('/')];
  });
}
const textFiles = () => published().filter(name => /\.(js|cjs|css|html|md|json|yml|svg|py|txt)$|^LICENSE$|^\.git(attributes|ignore)$/.test(name));
const word = codes => String.fromCharCode(...codes);
// Words a file must not contain itself, written here as code points: the
// words of the working notes (the same list as the series), the section
// sign, and the two parts of a title in the references.
const NOTES = [[0x55, 0x39], [0x4d, 0x49, 0x57, 0x41], [0x7f8e, 0x548c], [0x6e1a], [0x672c, 0x4eba], [0x8a66, 0x4f5c],
  [0x30d7, 0x30ed, 0x30c8, 0x30bf, 0x30a4, 0x30d7], [0x751f, 0x5f92, 0x5f79]].map(word);
const SECTION = word([0xa7]);
const SCHOOL = word([0x30cf, 0x30c3, 0x30ab, 0x30fc, 0x306e, 0x5b66, 0x6821]);
const TEXTBOOK = word([0x9375, 0x958b, 0x3051, 0x306e, 0x6559, 0x79d1, 0x66f8]);

test('the page names the project, its address and its picture', () => {
  const html = read('index.html');
  const base = 'https://ipusiron.github.io/latch-and-deadbolt-explorer/';
  assert.match(html, new RegExp('<link rel="canonical" href="' + base + '">'));
  assert.match(html, /<meta property="og:type" content="website">/);
  assert.match(html, /<meta property="og:title" content="Latch and Deadbolt Explorer">/);
  assert.match(html, new RegExp('<meta property="og:url" content="' + base + '">'));
  assert.match(html, new RegExp('<meta property="og:image" content="' + base + 'assets/screenshot1.png">'));
  assert.match(html, /<meta name="twitter:card" content="summary_large_image">/);
  assert.match(html, /<link rel="icon" href="favicon.svg" type="image\/svg\+xml">/);
  assert.ok(fs.existsSync(path.join(ROOT, 'favicon.svg')));
  assert.ok(fs.existsSync(path.join(ROOT, '.nojekyll')));
  assert.match(read('app.js'), /https:\/\/github\.com\/ipusiron\/latch-and-deadbolt-explorer/);
});

test('the description and the title in index.html are the Japanese ones the app puts back', () => {
  const html = read('index.html'), app = read('app.js');
  const meta = html.match(/<meta name="description" content="([^"]+)">/)[1];
  assert.equal(html.match(/<meta property="og:description" content="([^"]+)">/)[1], meta);
  assert.ok(app.includes("['" + meta + "',"), meta);
  const title = html.match(/<title>([^<]+)<\/title>/)[1];
  assert.equal(title, 'Latch and Deadbolt Explorer — 閂（かんぬき）の先の形でわかるラッチとデッドボルトの仕組み');
  assert.ok(app.includes("'閂（かんぬき）の|先の形で|わかる|ラッチと|デッドボルトの|仕組み'"));
  assert.match(html, /<noscript><h1>Latch and Deadbolt Explorer<\/h1>/);
});

test('package.json: the slug, the test command, no dependencies', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.name, 'latch-and-deadbolt-explorer');
  assert.equal(pkg.scripts.test, 'node --test tests/*.test.cjs');
  assert.equal(pkg.license, 'MIT');
  assert.equal(pkg.engines.node, '>=22');
  assert.deepEqual(Object.keys(pkg).filter(key => /dependencies/i.test(key)), []);
  assert.match(read('LICENSE'), /^MIT License\n\nCopyright \(c\) 2026 IPUSIRON\n/);
});

// The workflow has the name the series uses (test.yml), so that no second
// copy of it is added when the tool is published.
test('CI: actions pinned by commit, read-only, Node 22', () => {
  assert.deepEqual(fs.readdirSync(path.join(ROOT, '.github', 'workflows')), ['test.yml']);
  const ci = read('.github/workflows/test.yml');
  assert.match(ci, /permissions:\n {2}contents: read/);
  const uses = [...ci.matchAll(/uses: ([^\s]+)/g)].map(m => m[1]);
  assert.deepEqual(uses.map(u => u.split('@')[0]), ['actions/checkout', 'actions/setup-node']);
  for (const u of uses) assert.match(u, /@[0-9a-f]{40}$/);
  assert.match(ci, /node-version: 22/);
  assert.match(ci, /run: npm test/);
});

test('the two READMEs start with the language links and keep the same headings', () => {
  const ja = read('README.md'), en = read('README.en.md');
  assert.ok(ja.includes('[English](README.en.md) · 日本語'));
  assert.ok(en.includes('English · [日本語](README.md)'));
  assert.match(ja, /^# Latch and Deadbolt Explorer - 閂（かんぬき）の先の形でわかるラッチとデッドボルトの仕組み$/m);
  assert.match(en, /^# Latch and Deadbolt Explorer - How the shape of a bolt's tip explains latches and deadbolts$/m);
  assert.ok(ja.includes('**Day141 - 生成AIで作るセキュリティツール200**'));
  const heads = text => [...text.matchAll(/^(#{2,3}) /gm)].map(m => m[1]);
  assert.deepEqual(heads(ja), heads(en));
});

test('no local paths, words of the working notes or names of the earlier tool in the published files', () => {
  const notes = new RegExp(NOTES.join('|'));
  // The earlier tool's names do not come along (split so that this file
  // does not match); a link to that tool's own page is allowed.
  const earlier = new RegExp('Rota' + 'ry(Core|Diagrams|Content|DiscViews)|(?<!ipusiron\\.github\\.io/)rota' + 'ry-disc-');
  const files = textFiles();
  assert.ok(files.length >= 30);
  // Checked as true or false, so that a failure does not print the whole file.
  for (const name of files) {
    const source = read(name);
    assert.equal(/[A-Z]:[\\/](?:Users|try200|Dropbox|ipusiron)/i.test(source), false, name + ': a local path');
    assert.equal(notes.test(source), false, name + ': a word of the working notes');
    assert.equal(earlier.test(source), false, name + ': a name of the earlier tool');
  }
});

test('only the words of the lists in this file are written as code points in the published files', () => {
  // A list of code points ([0x…, …]), or String.fromCharCode or
  // String.fromCodePoint called with code points, builds a word. Every word
  // built so in the published files is one of the lists above; no other word
  // is kept in them in this form. Checked as true or false, so that a
  // failure does not print the word.
  const allowed = new Set(NOTES.concat(SECTION, SCHOOL, TEXTBOOK));
  const hex = '\\s*0x[0-9a-f]{1,6}\\s*', num = '\\s*(?:0x[0-9a-f]{1,6}|\\d{1,7})\\s*';
  const forms = new RegExp('\\[(' + hex + '(?:,' + hex + ')*)\\]|fromC(?:harCode|odePoint)\\((' + num + '(?:,' + num + ')*)\\)', 'gi');
  let built = 0;
  for (const name of textFiles()) {
    for (const m of read(name).matchAll(forms)) {
      built += 1;
      const w = String.fromCodePoint(...(m[1] || m[2]).split(',').map(s => Number(s.trim())));
      assert.equal(allowed.has(w), true, name + ': a word built from code points that is in none of the lists');
    }
  }
  // The scan finds the lists of this file itself.
  assert.equal(built >= NOTES.length + 3, true, String(built));
});

test('the description of the tool: the same in the README, index.html and app.js, in whole sentences, with the number of questions of the quiz', () => {
  const readme = read('README.md'), html = read('index.html'), app = read('app.js');
  const front = key => (readme.match(new RegExp('^' + key + ': "([^"]+)"$', 'm')) || [])[1] || '';
  const ja = front('description_ja'), en = front('description_en');
  const content = re => (html.match(re) || [])[1];
  // The front matter goes to the card of the tool on the hub; index.html
  // has the Japanese one, and app.js puts back the one of the language.
  assert.equal(content(/<meta name="description" content="([^"]+)">/) === ja, true, 'meta description');
  assert.equal(content(/<meta property="og:description" content="([^"]+)">/) === ja, true, 'og:description');
  assert.equal(app.includes("'" + ja + "'"), true, 'app.js: the Japanese one');
  assert.equal(app.includes('"' + en + '"'), true, 'app.js: the English one');
  // Every Japanese sentence ends in です or ます, like the descriptions of
  // the other lock tools of the series on the hub; no English sentence
  // starts with a verb that has no subject (as "Includes a quiz." would).
  const jaSentences = ja.split(/(?<=。)/), enSentences = en.split(/(?<=\.) /);
  assert.equal(jaSentences.length >= 4 && enSentences.length >= 4, true, jaSentences.length + ' / ' + enSentences.length);
  for (const s of jaSentences) assert.equal(/(?:です|ます)。$/.test(s), true, 'Japanese: …' + s.slice(-10));
  for (const s of enSentences) {
    assert.equal(/^[A-Z][^.]*\.$/.test(s) && !/^(?:Includes|Has|Offers|Contains|Comes|Features|Shows|Lets|Provides)\b/.test(s), true, 'English: ' + s.slice(0, 20) + '…');
  }
  // The number of questions, from the quiz itself.
  const n = load(['core.js', 'draw.js', 'ui.js', 'section.js', 'quiz.js']).LatchQuizTab.QUESTIONS.length;
  assert.equal(n, 20);
  assert.equal(ja.endsWith('。' + n + '問の確認問題もあります。'), true, 'Japanese: the quiz');
  assert.equal(en.endsWith('. It also has a ' + n + '-question quiz.'), true, 'English: the quiz');
});

test('no marks of the work on the tool: how many times it was reviewed, the numbers of fixes, sections of a specification', () => {
  // The count of a review or a round of fixes (in English an ordinal before
  // review, in Japanese the count before テスト), the number of a fix (the
  // letter A and a number: the cards and figures of the tool are named with
  // other letters, as F7 or K3), the name of a fixer, and the section sign
  // of a specification that is not published. Checked as true or false, so
  // that a failure does not print the whole file.
  const section = SECTION;
  for (const name of textFiles()) {
    const source = read(name);
    assert.equal(/\b\d+(?:st|nd|rd|th) (?:review|round)\b/i.test(source), false, name + ': the count of a review');
    assert.equal(/\d+回目の(?:テスト|レビュー|直し)/.test(source), false, name + ': the count of a test');
    assert.equal(/\btest\(\s*'A\d+:|\(A\d+\)/.test(source), false, name + ': the number of a fix');
    assert.equal(/\bfix-(?:[a-z]\d?|r\d+)\b/.test(source), false, name + ': the name of a fixer');
    assert.equal(source.includes(section), false, name + ': the section sign');
  }
});

test('the book is named only by its full title', () => {
  const school = SCHOOL;
  const title = school + ' ' + TEXTBOOK;
  for (const name of textFiles()) {
    const source = read(name);
    const all = source.split(school).length - 1, full = source.split(title).length - 1;
    assert.equal(all, full, name);
  }
});

test('the pictures and the scripts the READMEs point to are in the repository', () => {
  // The images of both READMEs and the picture of the page for social media.
  for (const name of ['README.md', 'README.en.md']) {
    const images = [...read(name).matchAll(/!\[[^\]]*\]\((assets\/[^)]+\.png)\)/g)].map(m => m[1]);
    assert.equal(images.length, 6, name);
    for (const image of images) assert.ok(fs.existsSync(path.join(ROOT, image)), name + ': ' + image);
  }
  assert.ok(fs.existsSync(path.join(ROOT, 'assets', 'screenshot1.png')));
  // The scripts named in the READMEs and CLAUDE.md, and each file of the
  // directory tree of both READMEs.
  const scripts = fs.readdirSync(path.join(ROOT, 'scripts')).filter(f => f.endsWith('.py')).sort();
  assert.deepEqual(scripts, ['capture-figures.py', 'capture-panels.py', 'capture-screenshots.py']);
  for (const name of ['README.md', 'README.en.md', 'CLAUDE.md']) {
    const named = [...read(name).matchAll(/scripts\/([\w-]+\.py)/g)].map(m => m[1]);
    assert.deepEqual([...new Set(named)].sort(), scripts, name);
  }
  const listed = fs.readdirSync(ROOT).filter(f => /\.(js|html|svg|json|md)$|^LICENSE$/.test(f))
    .concat(fs.readdirSync(path.join(ROOT, 'css')), scripts);
  for (const name of ['README.md', 'README.en.md']) {
    const tree = read(name).split(/^```text$/m)[1].split(/^```$/m)[0];
    for (const file of listed) assert.ok(tree.includes(file), name + ': ' + file);
  }
});

test('the English README opens the English screen; both READMEs list the same terms in Japanese and English', () => {
  const ja = read('README.md'), en = read('README.en.md');
  const demo = 'https://ipusiron.github.io/latch-and-deadbolt-explorer/';
  // The badge and the line with 👉 in English open ?lang=en.
  assert.ok(en.includes('(' + demo + '?lang=en)'), 'badge');
  assert.ok(en.includes('👉 **[' + demo + '?lang=en](' + demo + '?lang=en)**'), 'demo line');
  assert.ok(!en.includes('](' + demo + ')'), 'no link without ?lang=en');
  // The tables of terms: the same Japanese terms and English screen names,
  // in the same order; no names of attacks.
  const rows = text => text.split(/^## 🔤 .*$/m)[1].split(/^## /m)[0].split('\n').filter(l => /^\| (?!---|日本語|Japanese)/.test(l)).map(l => l.split('|').slice(1, -1).map(c => c.trim()));
  const a = rows(ja), b = rows(en);
  assert.ok(a.length >= 15, a.length);
  assert.deepEqual(a.map(r => r[1]), b.map(r => r[1]));
  const term = r => r[0].replace(/（.*$/, '');
  assert.deepEqual(a.map(term), b.map(term));
  for (const r of a.concat(b)) assert.doesNotMatch(r.join(' '), /loid|shim|bypass|pick|回し|解錠/i, r.join(' '));
  // The hook bolt has an English name in lock makers' descriptions (the
  // same as the screen and the help); the meeting-stile lock has none found.
  assert.equal(a.find(r => r[0] === '鎌デッドボルト')[2], 'hookbolt、hook bolt');
  assert.equal(b.find(r => r[0] === '鎌デッドボルト')[2], 'hookbolt, hook bolt');
  // The thumbturn, as a lock maker writes it in a product description.
  assert.deepEqual(a.find(r => r[0] === 'サムターン').slice(0, 3), ['サムターン', 'Thumbturn', 'thumbturn']);
  assert.deepEqual(b.find(r => r[0] === 'サムターン').slice(0, 3), ['サムターン', 'Thumbturn', 'thumbturn']);
  // A fourth column says what each is, in one or two sentences, short
  // enough to read in the table on GitHub; in Japanese ending in です, ます or ません.
  for (const r of a) { assert.equal(r.length, 4, r[0]); assert.match(r[3], /^[^|]{8,80}(です|ます|ません)。$/, r[0]); }
  for (const r of b) { assert.equal(r.length, 4, r[0]); assert.match(r[3], /^[A-Z][^|]{8,200}\.$/, r[0]); }
  assert.match(a.find(r => r[0] === '召合錠')[2], /決まった呼び名は見つかっていない/);
  assert.match(b.find(r => r[0] === '召合錠')[2], /no settled name found/);
});

test('the READMEs show three moving pictures, each with a still picture for readers who reduce motion; small files, never the toilet door', () => {
  const sizeOf = rel => fs.statSync(path.join(ROOT, rel)).size;
  for (const [name, dir] of [['README.md', 'assets/'], ['README.en.md', 'assets/en/']]) {
    const text = read(name);
    const pictures = [...text.matchAll(/<picture><source media="\(prefers-reduced-motion: reduce\)" srcset="([^"]+)"><img src="([^"]+)" alt="([^"]+)"><\/picture>\n\n\*([^*\n]+)\*/g)];
    assert.equal(pictures.length, 3, name);
    pictures.forEach((m, i) => {
      const [, still, gif, alt, caption] = m;
      assert.equal(gif, dir + 'motion' + (i + 1) + '.gif', name);
      assert.equal(still, dir + 'motion' + (i + 1) + '-still.png', name);
      // A GIF that loops, under 1MB; its still is a PNG.
      const head = fs.readFileSync(path.join(ROOT, gif));
      assert.equal(head.subarray(0, 6).toString('latin1'), 'GIF89a', gif);
      assert.ok(head.includes(Buffer.from('NETSCAPE2.0', 'latin1')), gif + ' loops');
      assert.ok(sizeOf(gif) < 1024 * 1024, gif + ' ' + sizeOf(gif));
      assert.equal(fs.readFileSync(path.join(ROOT, still)).subarray(1, 4).toString('latin1'), 'PNG', still);
      assert.ok(alt.length > 20 && caption.length > 20, name);
    });
    // The cards: 鎌デッドボルト 2, ラッチボルト 3, デッドボルト 5; never the toilet door.
    const alts = pictures.map(m => m[3]).join('\n');
    assert.match(alts, name === 'README.md' ? /「鎌デッドボルト」タブの2[\s\S]*「ラッチボルト」タブの3[\s\S]*「デッドボルト」タブの5/ : /Card 2 of the Hook bolt tab[\s\S]*Card 3 of the Latch bolt tab[\s\S]*Card 5 of the Deadbolt tab/);
    assert.doesNotMatch(alts + pictures.map(m => m[4]).join('\n'), /トイレ|toilet/i);
  }
  // The script that makes them uses no card of the toilet door.
  const script = read('scripts/capture-screenshots.py');
  assert.match(script, /MOTIONS = \(\('hook-pull-start', 'card-hook-pull', 'hook-pull-go'\),\n\s+\('latch-close-start', 'card-latch-close', 'latch-close-go'\),\n\s+\('deadbolt-keys-start', 'card-deadbolt-keys', 'deadbolt-keys-correct'\)\)/);
  assert.doesNotMatch(script.split('MOTIONS = ')[1].split('\n\n')[0], /toilet/);
});

// The pixels of a PNG file: 8 bits for each channel, RGB or RGBA, not
// interlaced (the pictures of the READMEs are of this kind).
function readPng(file) {
  const zlib = require('node:zlib');
  const buf = fs.readFileSync(file);
  const parts = [];
  let width = 0, height = 0, kind = '';
  for (let at = 8; at < buf.length;) {
    const length = buf.readUInt32BE(at), type = buf.toString('latin1', at + 4, at + 8), data = buf.subarray(at + 8, at + 8 + length);
    if (type === 'IHDR') { width = data.readUInt32BE(0); height = data.readUInt32BE(4); kind = data[8] + '/' + data[9] + '/' + data[12]; }
    if (type === 'IDAT') parts.push(data);
    if (type === 'IEND') break;
    at += 12 + length;
  }
  const channels = { '8/2/0': 3, '8/6/0': 4 }[kind] || 0;
  const raw = zlib.inflateSync(Buffer.concat(parts)), stride = width * channels, px = Buffer.alloc(stride * height);
  for (let y = 0; y < height && channels; y++) {
    const filter = raw[y * (stride + 1)], from = y * (stride + 1) + 1;
    for (let i = 0; i < stride; i++) {
      const a = i >= channels ? px[y * stride + i - channels] : 0, b = y ? px[(y - 1) * stride + i] : 0;
      const c = i >= channels && y ? px[(y - 1) * stride + i - channels] : 0;
      const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
      const add = [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][filter];
      px[y * stride + i] = (raw[from + i] + add) & 255;
    }
  }
  return { width, height, channels, at: (x, y) => { const i = (y * width + x) * channels; return [px[i], px[i + 1], px[i + 2]]; } };
}

test('the pictures of the READMEs show whole cards: no rows of one color at the bottom, and the bottom border of the card in the last rows', () => {
  // A card shot past the bottom of the page that the browser drew ends in a
  // band of the color of the page, without its bottom border. The border of
  // the cards, in the light theme of the pictures:
  const hex = (read('css/base.css').match(/:root\{[^}]*--border:#([0-9a-f]{6})/) || [])[1] || '';
  const border = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16));
  assert.equal(border.every(v => v >= 0), true, 'the color of the border');
  const names = ['assets', 'assets/en'].flatMap(dir => fs.readdirSync(path.join(ROOT, dir)).filter(f => f.endsWith('.png')).map(f => dir + '/' + f));
  // screenshot1 to 6 and the stills of motion1 to 3, in both languages.
  assert.equal(names.length, 18, String(names.length));
  for (const name of names) {
    const im = readPng(path.join(ROOT, name));
    assert.equal(im.channels > 0, true, name + ': an 8-bit RGB picture');
    const same = (c, d) => c[0] === d[0] && c[1] === d[1] && c[2] === d[2];
    const corner = im.at(0, im.height - 1);
    let y = im.height - 1;
    const flat = row => { for (let x = 0; x < im.width; x++) if (!same(im.at(x, row), corner)) return false; return true; };
    while (y >= 0 && flat(y)) y -= 1;
    assert.equal(im.height - 1 - y, 0, name + ': rows of one color at the bottom');
    // One of the last four rows is in the color of the border on nine tenths
    // of its width between the rounded corners.
    let edge = false;
    for (let row = y; row > y - 4 && row >= 0 && !edge; row--) {
      let near = 0;
      for (let x = 16; x < im.width - 16; x++) if (im.at(x, row).every((v, k) => Math.abs(v - border[k]) <= 16)) near += 1;
      edge = near * 10 >= (im.width - 32) * 9;
    }
    assert.equal(edge, true, name + ': the bottom border of the card');
  }
  // The script checks the same before it writes a picture, and can check the
  // pictures already in a folder (--check, named in the READMEs and CLAUDE.md).
  const script = read('scripts/capture-screenshots.py');
  assert.equal(/def whole\(/.test(script) && /'--check'/.test(script), true, 'the check of the script');
  for (const name of ['README.md', 'README.en.md', 'CLAUDE.md']) assert.equal(read(name).includes('scripts/capture-screenshots.py --check assets'), true, name);
});

test('the use cases start with the uses of this tool, three or more, each with a state or a value that the tool shows (computed here)', () => {
  const C = require('../core.js');
  const section = text => text.split(/^## 🎯 .*$/m)[1].split(/^## /m)[0];
  const items = text => text.split(/^### .*$/m)[1].split(/\n\n/).find(p => p.trim().startsWith('- ')).trim().split('\n').filter(l => l.startsWith('- '));
  const ja = section(read('README.md')), en = section(read('README.en.md'));
  // First in the section, then the general uses after them.
  assert.match(ja, /^\s*### このツールならではの使い方\n/);
  assert.match(en, /^\s*### What this tool is good for\n/);
  assert.ok(items(ja).length >= 3 && items(ja).length === items(en).length, items(ja).length + ' / ' + items(en).length);
  assert.ok(ja.indexOf('中学生からの物理的セキュリティの入門教材') > ja.indexOf('### このツールならではの使い方'));
  // The values, from the rules of the tool: of the four cases of a
  // deadlatch the latch bolt stays put in one; on card 6 of the hook bolt
  // the hook stops at the first step where it catches, and the straight
  // deadbolt comes out at the first step where the gap is wider than its throw.
  const cases = [['pressed', 'side'], ['pressed', 'handle'], ['free', 'side'], ['free', 'handle']];
  assert.equal(cases.filter(([p, f]) => !C.deadlatch(p, f).latchMoves).length, 1);
  const steps = [...Array(C.HOOK.pryMax + 1).keys()];
  const stops = steps.find(k => C.hookBolt('hook', 'swingPry', C.pry(k)).stopped);
  const out = steps.find(k => C.hookBolt('straight', 'swingPry', C.pry(k)).out);
  assert.deepEqual([stops, out], [1, 4]);
  const jaItems = items(ja).join('\n'), enItems = items(en).join('\n');
  assert.ok(jaItems.includes('ラッチボルトが動かないのは「受座の面で押されている×斜面に沿って押し込む」の1通りだけで、残りの3通りでは引っ込む'));
  assert.ok(enItems.includes('the latch bolt stays put in only one, “held in by the strike × push in along the bevel”; in the other three it goes in'));
  assert.ok(jaItems.includes('鎌は' + stops + 'で受座の裏に掛かって止まり、まっすぐなデッドボルトは' + out + 'で受座から抜ける'));
  assert.ok(enItems.includes('the hook catches behind the strike and stops at ' + stops + ', and the straight deadbolt comes out of the strike at ' + out));
  // The backward latch bolt does not close (the result of card 6).
  assert.ok(jaItems.includes('斜面を逆向きに付けた扉は、平らな面が受座の舌に当たって閉まらない'));
});
