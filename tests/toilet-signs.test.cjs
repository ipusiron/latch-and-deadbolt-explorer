'use strict';
// The indicator of the toilet door says 使用中 or 空き (never 在室). The
// words always say which; a color is added under them as a stronger mark:
// 使用中 red and 空き blue, in every figure and tag of the tab that says
// the indicator, and red on the tag 動かない of the handle outside once the
// privacy lock is set. The words on a color are white and bold, at 4.5:1
// or more, also in gray (a print in black and white), and the two colors
// stay apart for every kind of color vision. No name of a color on screen.
// (Nodes are never given to assert: they are compared as strings, numbers
// or true and false.)
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot, load, svgIn, read, copy } = require('./harness.cjs');

const RED = '#cf222e', BLUE = '#1d5bc4', WHITE = '#ffffff';
const TONES = { occupied: RED, vacant: BLUE };

// WCAG 2 contrast, gray as Pillow's convert('L'), and the colors as seen with
// a deficiency of color vision (Machado, Oliveira and Fernandes 2009,
// severity 1, on linear RGB), compared in CIELAB (ΔE 1976).
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lin = c => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const lum = c => { const [r, g, b] = c.map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const gray = c => Math.round(0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]);
const MACHADO = {
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]],
  tritan: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.303900]]
};
const seen = (c, kind) => { const v = c.map(lin); return MACHADO[kind].map(row => Math.min(1, Math.max(0, row[0] * v[0] + row[1] * v[1] + row[2] * v[2]))); };
function lab(v) {
  const x = (0.4124 * v[0] + 0.3576 * v[1] + 0.1805 * v[2]) / 0.95047, y = 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2], z = (0.0193 * v[0] + 0.1192 * v[1] + 0.9505 * v[2]) / 1.08883;
  const f = t => t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116;
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}
const apart = (a, b) => { const p = lab(a), q = lab(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };

// The fill of a node, and its words, as strings.
const fillOf = node => node === null ? 'none found' : String(node.getAttribute('fill')).toLowerCase();
const signs = svg => svg.querySelectorAll('[data-tone]').map(g => ({ part: g.getAttribute('data-part'), tone: g.getAttribute('data-tone'), words: g.textContent }));
// The indicator under a section: its box, its words and their color.
function cutSign(page, id) {
  const box = page.need(id).querySelector('[data-part="privacy"]');
  if (box === null) return null;
  return { tone: box.getAttribute('data-tone'), box: fillOf(box.querySelector('rect')), words: box.querySelector('[data-part="privacy-text"]').textContent,
    ink: fillOf(box.querySelector('[data-part="privacy-text"]')) };
}
// The window of a front view: its face, its word and the color of the word.
const windows = (page, id) => page.need(id).querySelectorAll('[data-part="window"]').map(w => ({ tone: w.getAttribute('data-tone'),
  face: fillOf(w.querySelector('[data-part="window-face"]')), word: w.querySelector('[data-part="window-word"]').textContent, ink: fillOf(w.querySelector('[data-part="window-word"]')) }));
const tagTone = (page, id) => {
  const tag = page.need(id + '-tag');
  return tag.classList.contains('toilet-sign-occupied') ? 'occupied' : tag.classList.contains('toilet-sign-vacant') ? 'vacant' : 'none';
};

test('the two colors: white bold words read at 4.5:1 or more on each, also in gray, and the two stay apart for every kind of color vision', () => {
  for (const color of [RED, BLUE]) {
    const c = rgb(color);
    assert.ok(contrast(rgb(WHITE), c) >= 4.5, color + ' ' + contrast(rgb(WHITE), c).toFixed(2));
    // In black and white both are a dark gray under white words.
    const g = gray(c);
    assert.ok(contrast(rgb(WHITE), [g, g, g]) >= 4.5, color + ' gray ' + g);
  }
  // A red with almost no blue (a red with blue in it turns to a blue for some
  // readers), a deep blue; far apart as they are, and for each kind of
  // color vision deficiency.
  assert.ok(rgb(RED)[2] < 0x40 && rgb(RED)[0] > 0xa0, RED);
  assert.ok(rgb(BLUE)[2] > 0xa0 && rgb(BLUE)[0] < 0x40, BLUE);
  assert.ok(apart(rgb(RED).map(lin), rgb(BLUE).map(lin)) >= 40);
  for (const kind of Object.keys(MACHADO)) {
    const d = apart(seen(rgb(RED), kind), seen(rgb(BLUE), kind));
    assert.ok(d >= 40, kind + ' ' + d.toFixed(1));
  }
  // 使用中 is the red of the marks of the figures (draw.js MARK): one red on
  // the screen, in toilet.js, css/toilet.css and draw.js alike.
  const win = load(['core.js', 'draw.js']);
  assert.equal(win.LatchDiagrams.MARK.color, RED);
  assert.equal(/const TONE = Object\.freeze\(\{ occupied: '#cf222e', vacant: '#1d5bc4' \}\);/.test(read('toilet.js')), true, 'TONE');
  // The style sheet gives the tags of the results the same two colors.
  const css = read('css/toilet.css');
  assert.equal(/#panel-toilet \.tag\.toilet-sign-occupied\{background:#cf222e;border-color:#cf222e;color:#fff;/.test(css), true, 'occupied');
  assert.equal(/#panel-toilet \.tag\.toilet-sign-vacant\{background:#1d5bc4;border-color:#1d5bc4;color:#fff;/.test(css), true, 'vacant');
  // Printed with their color (white words would vanish without it), and in
  // forced colors the system colors with the border of every tag.
  assert.equal((css.match(/-webkit-print-color-adjust:exact;print-color-adjust:exact\}/g) || []).length, 2, 'print');
  assert.equal(/@media\(forced-colors:active\)\{\s*#panel-toilet \.tag\.toilet-sign-occupied,#panel-toilet \.tag\.toilet-sign-vacant\{background:Canvas;border-color:CanvasText;color:CanvasText\}\s*\}/.test(css), true, 'forced colors');
});

test('the front views (F5): the window says 使用中 on red and 空き on blue, in white words; the same in 座学09', () => {
  const win = load(['core.js', 'draw.js', 'ui.js', 'solid.js', 'section.js', 'toilet.js']);
  const T = win.LatchToiletTab;
  let count = 0;
  for (const lang of ['ja', 'en']) {
    for (const privacy of ['occupied', 'vacant']) {
      for (const o of [{ side: 'outside' }, { side: 'both' }, { side: 'outside', close: true }, { side: 'outside', close: true, release: 'groove', step: 1, act: 0.5 }]) {
        const svg = T.drawFaces(svgIn(win, 'sign-face-' + (++count)), Object.assign({ lang, privacy }, o));
        const list = svg.querySelectorAll('[data-part="window"]');
        assert.ok(list.length >= 1, lang + ' ' + privacy);
        for (const w of list) {
          const word = w.querySelector('[data-part="window-word"]');
          assert.equal(w.getAttribute('data-tone'), privacy);
          assert.equal(fillOf(w.querySelector('[data-part="window-face"]')), TONES[privacy]);
          assert.equal(fillOf(word), WHITE);
          assert.equal(word.textContent, { ja: { occupied: '使用中', vacant: '空き' }, en: { occupied: 'Occupied', vacant: 'Vacant' } }[lang][privacy]);
          assert.equal(word.getAttribute('font-weight'), '700');
        }
      }
    }
  }
  // 座学09 draws the same front view, the privacy lock set.
  const page = boot({ lang: 'ja', hash: '#theory-09', reduce: true });
  assert.deepEqual(copy(windows(page, 'learn-09-faces')), [{ tone: 'occupied', face: RED, word: '使用中', ink: WHITE }]);
  assert.deepEqual(copy(page.errors), []);
});

test('every card of the tab: the indicator in its color as the state changes, the words white; 動かない red only while the privacy lock is set; the tags of the results too', () => {
  for (const lang of ['ja', 'en']) {
    const W = lang === 'ja' ? { occupied: '使用中', vacant: '空き', head: '外側の表示：', still: '動かない' } : { occupied: 'Occupied', vacant: 'Vacant', head: 'Indicator outside: ', still: 'Won’t move' };
    const expect = tone => ({ tone, box: TONES[tone], words: W.head + W[tone], ink: WHITE });
    const page = boot({ lang, hash: '#toilet' });
    // Card 1: the outside shows 空き on blue.
    page.click('toilet-sides-out');
    assert.deepEqual(copy(windows(page, 'toilet-sides-fig')), [{ tone: 'vacant', face: BLUE, word: W.vacant, ink: WHITE }]);
    // Card 2: 空き on blue, then the knob: 使用中 on red, and 動かない on red.
    assert.deepEqual(copy(cutSign(page, 'toilet-privacy-fig')), expect('vacant'));
    assert.equal(page.need('toilet-privacy-strip').querySelector('[data-part="handle-still"]') === null, true);
    assert.equal(tagTone(page, 'toilet-privacy-result'), 'none');
    page.click('toilet-privacy-go');
    page.settle();
    assert.deepEqual(copy(cutSign(page, 'toilet-privacy-fig')), expect('occupied'));
    const still = page.need('toilet-privacy-strip').querySelector('[data-part="handle-still"]');
    assert.deepEqual(copy([still.getAttribute('data-tone'), fillOf(still.querySelector('rect')), still.querySelector('text').textContent, fillOf(still.querySelector('text'))]),
      ['occupied', RED, W.still, WHITE]);
    assert.equal(tagTone(page, 'toilet-privacy-result'), 'occupied');
    // Turned back: 空き on blue again, no 動かない, and the tag 空き blue.
    page.click('toilet-privacy-go');
    page.settle();
    assert.deepEqual(copy(cutSign(page, 'toilet-privacy-fig')), expect('vacant'));
    assert.equal(page.need('toilet-privacy-strip').querySelector('[data-part="handle-still"]') === null, true);
    assert.equal(tagTone(page, 'toilet-privacy-result'), 'vacant');
    assert.equal(page.text('toilet-privacy-result-tag'), W.vacant);
    // Card 3: both windows 使用中 on red; the release turns them to 空き on blue.
    assert.deepEqual(copy(windows(page, 'toilet-release-fig').map(w => [w.tone, w.face, w.word, w.ink])), [['occupied', RED, W.occupied, WHITE], ['occupied', RED, W.occupied, WHITE]]);
    page.click('toilet-release-groove');
    page.tick(400);
    assert.deepEqual(copy(windows(page, 'toilet-release-fig').map(w => [w.tone, w.word])), [['occupied', W.occupied]]);
    page.settle();
    assert.deepEqual(copy(windows(page, 'toilet-release-fig')), [{ tone: 'vacant', face: BLUE, word: W.vacant, ink: WHITE }]);
    assert.equal(tagTone(page, 'toilet-release-result'), 'vacant');
    // The other type starts again from 使用中 (its result as before a press).
    page.click('toilet-release-button');
    assert.deepEqual(copy(windows(page, 'toilet-release-fig').map(w => w.tone)), ['occupied']);
    assert.equal(tagTone(page, 'toilet-release-result'), 'none');
    page.settle();
    assert.equal(tagTone(page, 'toilet-release-result'), 'vacant');
    // Cards 4 and 5 keep 使用中 on red from the start to the end.
    for (const [go, fig] of [['toilet-empty-go', 'toilet-empty-fig'], ['toilet-push-go', 'toilet-push-fig']]) {
      assert.deepEqual(copy(cutSign(page, fig)), expect('occupied'), fig);
      page.click(go);
      page.tick(300);
      assert.deepEqual(copy(cutSign(page, fig)), expect('occupied'), fig);
      page.settle();
      assert.deepEqual(copy(cutSign(page, fig)), expect('occupied'), fig);
    }
    // Card 6: the release ends on 空き blue, a push stays 使用中 red.
    assert.deepEqual(copy(cutSign(page, 'toilet-ways-fig')), expect('occupied'));
    page.click('toilet-ways-release');
    page.settle();
    assert.deepEqual(copy(cutSign(page, 'toilet-ways-fig')), expect('vacant'));
    page.click('toilet-ways-push');
    page.settle();
    assert.deepEqual(copy(cutSign(page, 'toilet-ways-fig')), expect('occupied'));
    // Every colored sign of the tab carries its words (never a color alone).
    for (const svg of page.need('panel-toilet').querySelectorAll('svg.figure')) {
      for (const s of signs(svg)) assert.ok(s.words.trim().length >= 2, lang + ' ' + svg.id + ' ' + s.part);
    }
    // The tags of the results of other tabs keep their look.
    assert.equal(page.document.querySelectorAll('.toilet-sign-occupied, .toilet-sign-vacant').filter(n => n.closest('#panel-toilet') === null).length, 0);
    assert.deepEqual(copy(page.errors), []);
  }
});

test('the scenes show the colors of their state, and the tags of the results keep theirs through a change of language', () => {
  const STATE = {
    'privacy-locked': ['toilet-privacy-fig', 'occupied'], 'toilet-privacy-start': ['toilet-privacy-fig', 'vacant'],
    'locked-empty': ['toilet-empty-fig', 'occupied'], 'push-inswing': ['toilet-push-fig', 'occupied'], 'push-inswing-retracted': ['toilet-push-fig', 'occupied'],
    'two-ways-emergency': ['toilet-ways-fig', 'vacant'], 'two-ways-push': ['toilet-ways-fig', 'occupied']
  };
  for (const [name, [fig, tone]] of Object.entries(STATE)) {
    const page = boot({ lang: 'ja', hash: '#' + name });
    assert.deepEqual(copy(cutSign(page, fig)), { tone, box: TONES[tone], words: '外側の表示：' + (tone === 'occupied' ? '使用中' : '空き'), ink: WHITE }, name);
    assert.deepEqual(copy(page.errors), [], name);
  }
  for (const name of ['emergency-groove', 'emergency-button']) {
    const page = boot({ lang: 'en', hash: '#' + name });
    assert.deepEqual(copy(windows(page, 'toilet-release-fig')), [{ tone: 'vacant', face: BLUE, word: 'Vacant', ink: WHITE }], name);
    assert.equal(tagTone(page, 'toilet-release-result'), 'vacant', name);
  }
  // privacy-locked: the tag 動かない and the tag of the result, red.
  const page = boot({ lang: 'ja', hash: '#privacy-locked' });
  assert.equal(page.need('toilet-privacy-strip').querySelector('[data-part="handle-still"]').getAttribute('data-tone'), 'occupied');
  assert.equal(tagTone(page, 'toilet-privacy-result'), 'occupied');
  page.click('language');
  assert.equal(page.text('toilet-privacy-result-tag'), 'Privacy lock set (Occupied)');
  assert.equal(tagTone(page, 'toilet-privacy-result'), 'occupied');
  assert.deepEqual(copy(cutSign(page, 'toilet-privacy-fig')), { tone: 'occupied', box: RED, words: 'Indicator outside: Occupied', ink: WHITE });
  assert.deepEqual(copy(page.errors), []);
});

// (That 在室 and the names of colors are on no screen: tests/wording.test.cjs.)
test('the word is 使用中, never 在室: in the toilet tab, 座学09 and 10, question 14, the sources, the READMEs and CLAUDE.md; the list of what the drawings simplify says the color is added', () => {
  const page = boot({ lang: 'ja' });
  for (const id of ['door', 'latch', 'deadbolt', 'hook', 'toilet', 'learn', 'quiz']) page.click('tab-' + id);
  page.click('help-open');
  // The toilet tab, 座学09 and 10, and question 14 say 使用中.
  for (const id of ['panel-toilet', 'card-theory-09', 'card-theory-10', 'panel-quiz']) assert.equal(page.need(id).textContent.includes('使用中'), true, id);
  assert.equal(page.text('toilet-privacy-result').includes('表示錠で施錠（使用中）'), true);
  for (const name of ['README.md', 'README.en.md', 'index.html', 'app.js', 'quiz.js', 'learn.js', 'toilet.js']) assert.equal(read(name).includes('在室'), false, name);
  // CLAUDE.md names the words of the indicator (and the one it does not use).
  assert.equal(read('CLAUDE.md').includes('表示錠・使用中・空き'), true);
  // What the drawings simplify: the words, and the color as well, with no
  // name of a color (the words read in black and white).
  page.toggle('toilet-simplified', true);
  const last = page.need('toilet-simplified').querySelectorAll('li').map(li => li.textContent).at(-1);
  assert.equal(last, '外側の表示は「使用中」「空き」の文字で示し、札の色でも分けた（実物の表示には、色だけで示すものや、別の言葉を使うものもある）');
  const en = boot({ lang: 'en', hash: '#toilet' });
  en.toggle('toilet-simplified', true);
  assert.equal(en.need('toilet-simplified').querySelectorAll('li').map(li => li.textContent).at(-1),
    'The indicator outside shows the words Occupied and Vacant, and each has a color of its own as well (real indicators may show only a color, or other words)');
  assert.deepEqual(copy(page.errors.concat(en.errors)), []);
});
