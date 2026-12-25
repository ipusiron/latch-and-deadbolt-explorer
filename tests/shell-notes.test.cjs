'use strict';
// Small parts shared by the page: the note of ゆっくり under the row of tabs,
// the fixed line under the result of the 3D views, the quiet words while a
// comparison waits for a movement, the boxes of the quiz messages, and the
// unnamed bevel of card 3 of 「ラッチボルト」.
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot, read, copy } = require('./harness.cjs');

const REM = 16;
const noComments = css => css.replace(/\/\*[\s\S]*?\*\//g, '');
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// The body of the first rule with exactly this selector (in a block, too).
function body(css, selector) {
  const m = new RegExp('(?:^|[{}\\s])' + esc(selector) + '\\{([^{}]*)\\}').exec(css);
  assert.equal(Boolean(m), true, 'a rule for ' + selector);
  return m[1];
}
function prop(rule, name) {
  const m = new RegExp('(?:^|;)' + esc(name) + ':([^;]+)').exec(rule);
  return m ? m[1].trim() : null;
}
function px(value) {
  const s = String(value).trim();
  if (s === '0') return 0;
  if (/^-?[\d.]+rem$/.test(s)) return parseFloat(s) * REM;
  if (/^-?[\d.]+px$/.test(s)) return parseFloat(s);
  throw new Error('Not a length in rem or px: ' + s);
}
// The block of a container query, up to its closing brace.
function block(css, head) {
  const at = css.indexOf(head);
  assert.equal(at >= 0, true, head);
  let depth = 0;
  for (let i = css.indexOf('{', at); i < css.length; i += 1) {
    if (css[i] === '{') depth += 1;
    if (css[i] === '}') { depth -= 1; if (depth === 0) return css.slice(at, i + 1); }
  }
  throw new Error('An open block: ' + head);
}

test('ゆっくり: its note stands just under the row of tabs at 320, 390 and 1280px (and under the two rows below 19.8rem), never over a tab', () => {
  const css = noComments(read('css/base.css'));
  // From the bottom of .header-inner down to the row of tabs: the bottom
  // padding and the border of the header, then the top padding of main.
  const header = body(css, 'header'), main = body(css, 'main');
  const padBottom = px(prop(header, 'padding').split(/\s+/)[0]);
  const border = px(prop(header, 'border-bottom').split(/\s+/)[0]);
  const mainTop = px(prop(main, 'padding').split(/\s+/)[0]);
  // One row of tabs: buttons 44px tall in 4px of padding (--tabs-h); two
  // rows of 44px with a gap of 2px below 19.8rem.
  const tabs = body(css, '.tabs'), tab = body(css, '.tabs [role=tab]');
  assert.equal(prop(tabs, 'margin').split(/\s+/)[0], '0');
  const pad = px(prop(tabs, 'padding')), button = px(prop(tab, 'min-height'));
  const tabsH = px(/--tabs-h:([^;}]+)/.exec(body(css, ':root'))[1]);
  assert.equal(tabsH, button + 2 * pad);
  const narrow = block(css, '@container (max-width:19.8rem)');
  const gap = px(prop(body(narrow, '.tabs'), 'gap'));
  const twoRows = 2 * button + gap + 2 * pad;
  // The note: over the page (absolute, no pointer events), under the row
  // of tabs in the stacking order, and placed from the bottom of
  // .header-inner by the same lengths plus the row of tabs and a gap.
  const note = body(css, '.slow-note');
  assert.equal(prop(note, 'position'), 'absolute');
  assert.equal(prop(note, 'pointer-events'), 'none');
  assert.equal(Number(prop(note, 'z-index')) < Number(prop(tabs, 'z-index')), true, 'the row of tabs stays on top');
  assert.equal(prop(note, '--note-tabs'), 'var(--tabs-h)');
  const top = /^calc\(100% \+ (.+)\)$/.exec(prop(note, 'top'));
  assert.equal(Boolean(top), true, prop(note, 'top'));
  const terms = top[1].split(' + ');
  assert.equal(terms.filter(t => t === 'var(--note-tabs)').length, 1, top[1]);
  const fixed = terms.filter(t => t !== 'var(--note-tabs)').reduce((sum, t) => sum + px(t), 0);
  const rowsAt = /--note-tabs:([^;}]+)/.exec(body(narrow, '.slow-note'));
  assert.equal(Boolean(rowsAt), true, 'two rows below 19.8rem');
  assert.equal(px(rowsAt[1]), twoRows);
  for (const width of [300, 320, 390, 1280]) {
    const rows = width <= 19.8 * REM ? twoRows : tabsH;
    const tabsTop = padBottom + border + mainTop, tabsBottom = tabsTop + rows;
    const noteTop = fixed + rows;
    assert.equal(noteTop - tabsBottom >= 4, true, width + 'px: the note starts ' + (noteTop - tabsBottom) + 'px under the tabs');
    // It does not start far below them either (it belongs to the button).
    assert.equal(noteTop - tabsBottom <= 12, true, width + 'px');
  }
  // Below 37.5rem it stands in the middle; empty, it has no box; not printed.
  assert.match(css, /@container \(max-width:37\.49rem\)\{\s*\.slow-note\{left:0;margin-inline:auto;width:fit-content\}/);
  assert.match(css, /\.slow-note:empty\{padding:0;border:0;box-shadow:none\}/);
  assert.match(css, /@media print\{[\s\S]*\.tabs,\.header-actions,\.slow-note,/);
  // The help says where it shows, in both languages.
  for (const [lang, words] of [['ja', '押したときは、タブの並びのすぐ下に数秒だけ、変わったことを知らせる文が出ます。'], ['en', 'Each press shows a short note just under the row of tabs for a few seconds, saying what has changed.']]) {
    const page = boot({ lang });
    assert.equal(page.need('help').textContent.includes(words), true, lang);
    // Still one element of the header, outside the four buttons.
    assert.equal(page.need('slow-note').parentNode === page.document.querySelector('.header-inner'), true, lang);
  }
});

test('cards 1 of 「ラッチボルト」 and 「デッドボルト」: the line on 「真上から」 and the sections shows in every view, while turning and dragging too (no empty band under the result)', () => {
  const words = {
    ja: '「真上から」の向きは、3〜6の断面図と同じ向きです（上が室外側）。3の断面図を見る',
    en: '“From above” is the same view as the sections in cards 3 to 6 (with the outside at the top). See the section in card 3'
  };
  for (const lang of ['ja', 'en']) {
    for (const tab of ['latch', 'deadbolt']) {
      const page = boot({ lang, hash: '#' + tab + '-solid', reduce: false });
      const id = tab + '-solid-top-note';
      const check = when => {
        const note = page.need(id);
        assert.equal(note.textContent, words[lang], lang + ' ' + tab + ' ' + when);
        assert.equal(note.className, 'note solid-top-note', lang + ' ' + tab + ' ' + when);
        assert.equal(page.need(tab + '-solid-result').nextElementSibling === note, true, lang + ' ' + tab + ' ' + when);
      };
      check('first view');
      // While a view button turns the figure, and at its end.
      page.click(tab + '-solid-btn-faceplate');
      page.tick(100);
      check('turning');
      page.settle();
      check('faceplate');
      page.click(tab + '-solid-btn-top');
      page.settle();
      check('top');
      // While the figure is dragged.
      const svg = tab + '-solid-view';
      page.pointer(svg, 'pointerdown', { clientX: 100, clientY: 100 });
      page.pointer(svg, 'pointermove', { clientX: 160, clientY: 100 });
      check('dragging');
      page.pointer(svg, 'pointerup', { clientX: 160, clientY: 100, buttons: 0 });
      page.settle();
      check('after the drag');
      assert.deepEqual(copy(page.errors), []);
    }
  }
  // Nothing hides it: its rule only pulls it up a little under the result.
  const solid = noComments(read('css/solid.css'));
  assert.equal(body(solid, '.solid-top-note'), 'margin-top:-.2rem');
  assert.doesNotMatch(solid, /\.solid-top-note[^{]*\{[^}]*visibility/);
  assert.doesNotMatch(read('solid.js'), /is-shown/);
});

test('a comparison that keeps its room while a card moves shows its quiet words at the top of the room (「デッドボルト」5 and 「トイレのドア」6)', () => {
  const css = noComments(read('css/base.css'));
  assert.equal(body(css, '.compare.is-moving>.compare-live'), 'align-content:start');
  assert.equal(body(css, '.compare.is-moving>.compare-live>.pros-cons'), 'display:none');
  // The words come first among what the room shows (the rows of the
  // reason are hidden while it moves).
  for (const [hash, press, cmp] of [['#deadbolt', 'deadbolt-keys-correct', 'deadbolt-keys-compare'], ['#toilet', 'toilet-ways-release', 'toilet-ways-compare']]) {
    for (const lang of ['ja', 'en']) {
      const page = boot({ lang, hash, reduce: false });
      page.click(press);
      page.tick(200);
      const box = page.need(cmp);
      assert.equal(box.classList.contains('is-moving'), true, lang + ' ' + cmp);
      const shown = page.need(cmp + '-live').children.filter(n => !n.hidden && !n.classList.contains('pros-cons'));
      assert.equal(shown.length >= 1 && shown[0].id === cmp + '-moving', true, lang + ' ' + cmp + ': ' + shown.map(n => n.id).join(','));
      page.settle();
      assert.equal(box.classList.contains('is-moving'), false, lang + ' ' + cmp);
      assert.deepEqual(copy(page.errors), []);
    }
  }
});

test('確認問題: the box of the message shown is as tall as its words; the place keeps the height of the longest message, so nothing under it moves', () => {
  const css = noComments(read('css/quiz.css'));
  // The place: one cell for the four messages, with no box of its own.
  const place = body(css, '.quiz-result');
  assert.equal(prop(place, 'display'), 'grid');
  for (const name of ['background', 'padding', 'border-inline-start', 'border-radius']) assert.equal(prop(place, name), null, name);
  // Each message: in the same cell (hidden ones still take their room),
  // at the top of it, with the box (not stretched to the place).
  const message = body(css, '.quiz-result>*');
  assert.equal(prop(message, 'grid-area'), '1 / 1');
  assert.equal(prop(message, 'visibility'), 'hidden');
  assert.equal(prop(message, 'align-self'), 'start');
  assert.equal(prop(message, 'background'), 'var(--soft)');
  assert.equal(prop(message, 'border-inline-start'), '4px solid transparent');
  assert.ok(prop(message, 'padding'));
  assert.doesNotMatch(css, /\.quiz-result>\*\{[^}]*display:none/);
  // The colors of the verdict go on the box of the message, not the place.
  assert.match(css, /\.quiz-card:not\(\[data-result=none\]\) \.quiz-result>\*\{background:var\(--wash\);color:var\(--verdict\);border-inline-start-color:var\(--verdict\)\}/);
  assert.doesNotMatch(css, /\.quiz-card:not\(\[data-result=none\]\) \.quiz-result\{/);
  assert.match(css, /@media\(forced-colors:active\)\{[\s\S]*\.quiz-card:not\(\[data-result=none\]\) \.quiz-result>\*\{border-inline-start-color:CanvasText\}/);
  // The four messages stay in the page as the answers change; the link to
  // the lesson follows the place.
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#quiz', reduce: true });
    const kids = () => page.need('quiz-result-01').children.map(n => n.className).join(',');
    assert.equal(kids(), 'quiz-wait,quiz-right,quiz-wrong,quiz-again');
    // Choose the choices in turn until the right one (wrong ones first,
    // whichever they are).
    const seen = [];
    for (const j of [0, 1, 2]) {
      page.click('quiz-opt-01-' + j);
      seen.push(page.attr('card-quiz-01', 'data-result'));
      assert.equal(kids(), 'quiz-wait,quiz-right,quiz-wrong,quiz-again', lang + ' ' + j);
      assert.equal(page.need('quiz-result-01').nextElementSibling.id, 'quiz-review-01');
      if (seen.at(-1) === 'right') break;
    }
    assert.equal(seen.at(-1), 'right', lang + ' ' + seen.join(','));
    assert.deepEqual(copy(page.errors), []);
  }
});

test('「ラッチボルト」3: under its result, a line says that the shut door shows the bevel with the dots alone; the legend says it in plain words', () => {
  const said = {
    ja: ['仮締まりの扉はレバーハンドルで開くので、鍵が掛かっていない状態（アンロック状態）です。', '扉を閉めたあとの図では、斜面の名前を出さずに、点々の模様だけで示しています。'],
    en: ['A latched door opens with the lever handle, so it is not locked (it counts as unlocked).', 'Once the door is shut, the drawing does not name the bevel; the dots alone show it.']
  };
  const legend = {
    ja: '名前のない点々の模様：ラッチボルトの斜面（外開きの扉を閉めた図では、斜面の名前を出さずに、この模様だけで示す）',
    en: 'Dots with no name: the bevel of the latch bolt (in a drawing of a shut door that opens outward, the bevel is not named, and these dots alone show it)'
  };
  for (const lang of ['ja', 'en']) {
    for (const hash of ['#latch-close-start', '#latch-closed']) {
      const page = boot({ lang, hash, reduce: true });
      const card = page.need('card-latch-close');
      // The two fixed lines, right under the result.
      const kids = card.children;
      const at = kids.findIndex(n => n.id === 'latch-close-result');
      assert.deepEqual(kids.slice(at + 1, at + 3).map(n => n.className + ':' + n.textContent), said[lang].map(s => 'note:' + s), lang + ' ' + hash);
      // Only card 3 has the second one.
      for (const other of ['handle', 'swing', 'reversed']) {
        assert.equal(page.need('card-latch-' + other).textContent.includes(said[lang][1]), false, other);
      }
      // What it says is true of the figure: shut, the bevel has dots and no name.
      const svg = page.need('latch-close-section');
      const shut = hash === '#latch-closed';
      assert.equal(svg.querySelector('[data-part="bevel"]') !== null, true, hash);
      assert.equal(svg.querySelector('[data-part="bevel-label"]') === null, shut, hash);
      const lines = page.need('latch-legend').querySelectorAll('li').map(li => li.textContent);
      assert.equal(lines.includes(legend[lang]), true, lang + ': ' + lines.join(' / '));
      assert.deepEqual(copy(page.errors), []);
    }
  }
});
