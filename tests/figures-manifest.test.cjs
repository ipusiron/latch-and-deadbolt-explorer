'use strict';
// The record of the figures written for print (scripts/capture-figures.py):
// the height of each figure at 115 mm wide, the mark over 140 mm and the
// warnings in manifest.json; and the table of the related tools at the
// head of that section of both READMEs. The script needs Python and
// Playwright, so these tests read its source, as the tests of the other
// scripts do; they never run it. Whole files never go into assert (a
// failure would print them): each check is a true or false with a name.
const test = require('node:test');
const assert = require('node:assert/strict');
const { read } = require('./harness.cjs');

const SCRIPT = 'scripts/capture-figures.py';
const has = (text, part, name) => assert.equal(text.includes(part), true, name || part);
const fits = (text, pattern, name) => assert.equal(pattern.test(text), true, name || String(pattern));
// The body of a top-level Python function (up to the next top-level line).
function pythonFunction(source, name) {
  const start = source.indexOf('\ndef ' + name + '(');
  assert.equal(start >= 0, true, name);
  const rest = source.slice(start + 1);
  const end = rest.search(/\n(?=\S)/);
  return end < 0 ? rest : rest.slice(0, end);
}

test('capture-figures.py: each entry of manifest.json gets the height at 115 mm wide, the mark over 140 mm and the warnings; the figure is drawn as before', () => {
  const source = read(SCRIPT);
  // The width of print and the two limits.
  fits(source, /^PRINT_MM = 115$/m, 'PRINT_MM = 115');
  fits(source, /^TALL_MM = 140$/m, 'TALL_MM = 140');
  fits(source, /^THIN_MM = 0\.1$/m, 'THIN_MM = 0.1');
  const notes = pythonFunction(source, 'print_notes');
  fits(notes, /^def print_notes\(box_width, box_height, thinnest_mm, lang\):/, 'the arguments of print_notes');
  // The height of the figure scaled to 115 mm wide, to one decimal; marked
  // only when it is over 140 mm, and a line only under 0.1 mm warns.
  has(notes, 'height = round(box_height * PRINT_MM / box_width, 1)');
  has(notes, 'tall = height > TALL_MM');
  has(notes, 'thin = thinnest_mm is not None and thinnest_mm < THIN_MM');
  // The warnings, in the language of the capture: the height over 140 mm,
  // and the option that draws the thin lines thicker.
  has(notes, "if lang == 'ja':");
  has(notes, "'版面115mmで高さ%gmm（140mmを超える）' % height");
  has(notes, "'いちばん細い線が版面115mmで%gmm（0.1mm未満）。--min-line 0.1 を使うとよい' % thinnest_mm");
  has(notes, "'At 115 mm wide the figure is %g mm tall (over 140 mm)' % height");
  has(notes, "'The thinnest line is %g mm at 115 mm wide (under 0.1 mm). Use --min-line 0.1' % thinnest_mm");
  has(notes, "return {'height_mm_at_115mm': height, 'taller_than_140mm': tall, 'warnings': warnings}");
  // Nothing in it draws: it only reads numbers.
  assert.equal(/page\.|evaluate|setAttribute|stroke/.test(notes), false, 'print_notes draws nothing');
  // capture() puts the three into the entry, from the box of the figure and
  // the thinnest line at 115 mm wide that the entry already records.
  const capture = pythonFunction(source, 'capture');
  has(capture, "notes = print_notes(box['width'], box['height'], thinnest['mm_at_115mm'] if thinnest else None, args.lang)");
  has(capture, "'height_mm_at_115mm': notes['height_mm_at_115mm'], 'taller_than_140mm': notes['taller_than_140mm'],");
  has(capture, "'warnings': notes['warnings'], 'errors': errors,");
  // The warnings change neither the exit status nor the drawing: the capture
  // fails only on errors, and the lines are thickened only with --min-line,
  // which has no default.
  has(capture, 'return not errors');
  assert.equal(/errors\.(append|extend)\([^)]*notes/.test(capture), false, 'warnings are not errors');
  has(capture, 'lines = page.evaluate(LINES, args.min_line * px_per_mm if args.min_line else 0)');
  const minLine = source.match(/parser\.add_argument\('--min-line'[\s\S]*?\)\n/);
  assert.equal(minLine !== null && !/default=/.test(minLine[0]), true, '--min-line has no default');
  // The help of the script says so.
  const doc = source.split('"""')[1];
  fits(doc, /the height of the figure at 115 mm wide\s+\(mm; taller_than_140mm is true over 140 mm\)/, 'the help: the height');
  fits(doc, /hint to use --min-line 0\.1\. They change neither the figure nor the exit\s+code\./, 'the help: the warnings');
});

test('capture-figures.py: the PNG of the whole card is cut from the whole page at the frame of the card, and a picture without the bottom border of the card is an error', () => {
  const source = read(SCRIPT);
  const capture = pythonFunction(source, 'capture');
  // Not a shot of the element: Playwright draws only the window for an
  // element no taller than it, and the scroll-padding-top of the page keeps
  // the top of the card 60px down, so the bottom of a card 840 to 900px tall
  // was left out of the picture.
  assert.equal(/locator\([^)]*data-capture-holder[^)]*\)\.screenshot/.test(capture), false, 'no shot of the element');
  has(capture, 'holder = page.evaluate(HOLDER)');
  has(capture, "page.screenshot(path=str(card_png), clip=enclose(holder['clip']), full_page=True, caret='initial')");
  // The figure is taken the same way. Both clips are widened to whole CSS
  // pixels: Playwright rounds a clip with fractions, and the frame of a
  // figure or a card lost its bottom line when its edge fell between pixels.
  has(capture, "page.screenshot(path=str(figure_png), clip=enclose(page.evaluate(BOX)), full_page=True, caret='initial')");
  assert.equal(/clip=(?!enclose\()/.test(capture), false, 'every clip goes through enclose()');
  const widen = pythonFunction(source, 'enclose');
  has(widen, "x, y = math.floor(box['x']), math.floor(box['y'])");
  has(widen, "return {'x': x, 'y': y, 'width': math.ceil(box['x'] + box['width']) - x, 'height': math.ceil(box['y'] + box['height']) - y}");
  fits(source, /^import math$/m, 'import math');
  // The box of the card in page coordinates, with the color of its bottom
  // border (none for a fold without one, which is not checked).
  const start = source.indexOf('\nHOLDER = r"""() => {\n');
  assert.equal(start >= 0, true, 'HOLDER');
  const holder = source.slice(start, source.indexOf('}"""', start));
  has(holder, "document.querySelector('[data-capture-holder]')");
  has(holder, 'clip: { x: b.left + window.scrollX, y: b.top + window.scrollY, width: b.width, height: b.height }');
  has(holder, 'border: line ? style.borderBottomColor : null');
  // A cut card is an error of the scene (the exit code is 1), not a warning.
  has(capture, "if holder['border'] and not bottom_border(card_png, holder['border'], holder['corner'], args.scale):");
  has(capture, "errors.append('card: no bottom border of the card in ' + card_png.name)");
  // The check: one of the last rows is in the color of the border (each
  // channel within NEAR) on nine tenths or more of the width between the
  // rounded corners.
  fits(source, /^NEAR = 16$/m, 'NEAR = 16');
  const check = pythonFunction(source, 'bottom_border');
  fits(check, /^def bottom_border\(path, color, corner, scale\):/, 'the arguments of bottom_border');
  has(check, '<= NEAR) * 10 >= len(inner) * 9');
  has(check, 'rows = range(height - 1, max(height - 1 - int(3 * scale), -1), -1)');
  assert.equal(/page\.|evaluate/.test(check), false, 'bottom_border only reads the picture');
  // The help of the script and both READMEs say so.
  const doc = source.split('"""')[1];
  fits(doc, /The whole card is cut from the whole page at the frame of the card,\s+as the figure is/, 'the help: the clip');
  fits(doc, /Both clips are widened to whole pixels/, 'the help: whole pixels');
  fits(doc, /the scene gets an entry in errors and\s+the script ends with exit code 1\./, 'the help: the error');
  const jaLine = read('README.md').split('\n').find(line => line.startsWith('- `capture-figures.py`：')) || '';
  const enLine = read('README.en.md').split('\n').find(line => line.startsWith('- `capture-figures.py`: ')) || '';
  has(jaLine, 'カード全体のPNGは、図と同じくページ全体からカードの枠の位置で切り出すので、画面より低いカードも下の枠まで写ります。図もカードも、切り出す枠を整数のpxまで外へ広げて撮ります（端数のままでは、下の枠の線が欠けることがあるため）。下の端にカードの枠の線がないときは、そのシーンの `errors` に書き、終了コード1で終わります（枠のない畳んだ欄は確かめません）');
  has(enLine, 'The PNG of the whole card is cut from the whole page at the frame of the card, as the figure is, so a card no taller than the screen is taken down to its bottom border. Both clips are widened to whole pixels (with fractions, the bottom line of a frame can be lost). When that border is not in the last rows of the picture, the scene gets an entry in `errors` and the script ends with exit status 1 (a fold without a border is not checked)');
});

test('the READMEs tell what manifest.json keeps of the size of a figure at 115 mm wide, and what the warnings say', () => {
  const jaLine = read('README.md').split('\n').find(line => line.startsWith('- `capture-figures.py`：')) || '';
  const enLine = read('README.en.md').split('\n').find(line => line.startsWith('- `capture-figures.py`: ')) || '';
  has(jaLine, '版面115mmでの図の高さ（mm。140mmを超えるシーンは `taller_than_140mm` が `true`）');
  has(jaLine, '気をつける所は、シーンごとに、撮った言語で `warnings` に書きます（140mmを超える高さと、いちばん細い線が0.1mmより細いときの「--min-line 0.1 を使うとよい」。図の描き方と終了コードは変えません）');
  has(enLine, 'the height of the figure at 115 mm wide (in mm; `taller_than_140mm` is `true` over 140 mm)');
  has(enLine, 'The `warnings` of each scene, in the language of the capture, say what to look at: a height over 140 mm, and a thinnest line under 0.1 mm, with the hint to use `--min-line 0.1` (they change neither the figure nor the exit status)');
});

// The section of the related tools: the lines from its heading to the next.
function relatedTools(text, heading) {
  const start = text.indexOf('\n## ' + heading + '\n');
  assert.equal(start >= 0, true, heading);
  const rest = text.slice(start + 1);
  return rest.slice(0, rest.indexOf('\n## ', 4) + 1);
}
const tableRows = section => section.split('\n').filter(line => line.startsWith('|')).map(line => line.split('|').slice(1, -1).map(cell => cell.trim()));
const links = section => [...section.matchAll(/^- \[([^\]]+)\]\(([^)]+)\)/gm)].map(m => m[1] + ' ' + m[2]);
const TOOLS = [['Pin Tumbler Explorer', 'https://ipusiron.github.io/pin-tumbler-explorer/'],
  ['Disc Detainer Explorer', 'https://ipusiron.github.io/disc-detainer-explorer/'],
  ['Wafer Tumbler Explorer', 'https://ipusiron.github.io/wafer-tumbler-explorer/'],
  ['Master Keying Explorer', 'https://ipusiron.github.io/master-keying-explorer/'],
  ['Rotary Disc Tumbler Explorer', 'https://ipusiron.github.io/rotary-disc-tumbler-explorer/']];

test('README: the related tools start with three parts in order, the cylinder (the other tools), the linkage (no tool draws its inside) and the bolts (this tool); the five links stay', () => {
  const help = read('app.js');
  for (const [name, heading, lang] of [['README.md', '🔗 関連ツール', 'ja'], ['README.en.md', '🔗 Related tools', 'en']]) {
    const section = relatedTools(read(name), heading);
    const rows = tableRows(section);
    // A header, its rule and three parts, before the list of the tools.
    assert.equal(rows.length, 5, name);
    assert.equal(section.indexOf('\n|') > 0 && section.indexOf('\n|') < section.indexOf('\n- ['), true, name + ': the table comes first');
    const [head, rule, cylinder, linkage, bolts] = rows;
    assert.deepEqual(rule, ['---', '---', '---'], name);
    if (lang === 'ja') {
      assert.deepEqual(head, ['部分', '働き', '扱うツール']);
      assert.deepEqual(cylinder, ['シリンダー', '合う鍵のときだけ内筒が回る', 'シリーズのほかの錠前のツール（下の5本）']);
      assert.deepEqual(linkage, ['連動部', 'ハンドルやサムターンの軸と、シリンダーの動きを棒に伝える', 'どのツールも中を描かない（このツールでは、中を省いた箱で示す）']);
      assert.deepEqual(bolts, ['閂（ラッチボルトとデッドボルト）', '扉と戸枠の境界をまたいで、扉を留める', 'このツール']);
      // The linkage is said as the help says it.
      has(help, "'連動部', 'Linkage', '" + linkage[1] + '部分です。', 'the help says the linkage the same way');
      has(section, '\n錠は、鍵を差す側から扉を留める棒まで、3つの部分に分けられます。\nシリーズのツールの受け持ちは、次のとおりです。\n\n|');
    } else {
      assert.deepEqual(head, ['Part', 'What it does', 'Covered by']);
      assert.deepEqual(cylinder, ['Cylinder', 'Lets only the correct key turn the plug', 'The other lock tools of the series (the five below)']);
      assert.deepEqual(linkage, ['Linkage', 'Carries the movement of a handle or thumbturn spindle, or of the cylinder, to a bolt', 'No tool draws its inside (this tool shows it as an empty box)']);
      assert.deepEqual(bolts, ['Bolts (the latch bolt and the deadbolt)', 'Reach from the door into the frame and hold the door shut', 'This tool']);
      has(help, 'The parts that carry the movement of a handle or thumbturn spindle, or of the cylinder, to a bolt.', 'the help says the linkage the same way');
      has(section, '\nFrom where the key goes in to the bolts that hold the door, a lock has three parts.\nThe tools of the series share them as follows.\n\n|');
    }
    // The table names no other source and links nowhere.
    for (const row of rows) assert.equal(/\[|\]\(|https?:|Day\d/.test(row.join(' ')), false, row.join(' '));
    // The five tools, as before, on their own pages (in English with ?lang=en).
    const suffix = lang === 'en' ? '?lang=en' : '';
    assert.deepEqual(links(section), TOOLS.map(([title, url]) => title + ' ' + url + suffix));
  }
});
