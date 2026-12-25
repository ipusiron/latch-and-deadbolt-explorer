'use strict';
// 「鎌デッドボルト」, the fold 引き戸の錠の名前: on a phone the names in the
// first column break only at their marked places, and the column keeps room
// for the longest piece between two of them (（がっしょう, six characters),
// so that the reading of 合掌錠 never breaks inside a word (left to itself,
// a narrow table gave that column less in WebKit).
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot, read, copy } = require('./harness.cjs');

test('the names of the locks break only at marked places, and no piece between two of them is longer than six characters', () => {
  const page = boot({ lang: 'ja', hash: '#hook', reduce: true });
  const rows = copy(page.window.LatchHookTab.TEXT.folds.locks.rows);
  const cells = page.need('hook-locks').querySelectorAll('tbody tr').map(tr => tr.children[0]);
  assert.deepEqual(cells.map(c => c.textContent), ['召合錠', '引手錠（戸先錠とも呼ぶ）', '合掌錠（がっしょうじょう）']);
  rows.forEach((row, n) => {
    const pieces = row[0][0].split('|');
    assert.ok(pieces.every(piece => [...piece].length <= 6), pieces.join(' / '));
    assert.equal(cells[n].querySelectorAll('wbr').length, pieces.length - 1, row[0][0]);
  });
  // The reading of 合掌錠 breaks between がっしょう and じょう only.
  assert.equal(rows[2][0][0], '合掌錠|（がっしょう|じょう）');
  assert.deepEqual(copy(page.errors), []);
});

test('on phones the table has fixed columns, the first one wide enough for six characters and its padding', () => {
  const css = read('css/hook.css');
  const phone = /@media\(max-width:599\.98px\)\{\s*#hook-locks \.card-table\{table-layout:fixed\}\s*#hook-locks \.card-table th:first-child\{width:calc\(([\d.]+)em \+ ([\d.]+)rem\)\}\s*#hook-locks \.card-table th:nth-child\(3\)\{width:(\d+)%\}\s*\}/.exec(css);
  assert.ok(phone, 'the rule for phones');
  // Six characters of the cell (its em), and the padding of both sides
  // (0.4rem each in base.css) with the lines of the table.
  assert.ok(Number(phone[1]) >= 6 && Number(phone[1]) <= 7, phone[1]);
  assert.match(read('css/base.css'), /\.card-table th,\.card-table td\{border:1px solid var\(--border\);padding:\.3rem \.4rem;/);
  assert.ok(Number(phone[2]) >= 0.8 + 0.125, phone[2]);
  assert.ok(Number(phone[3]) >= 24 && Number(phone[3]) <= 30, phone[3]);
  // The words in the cells still break only at marked places.
  assert.match(css, /#panel-hook \.card-table th,#panel-hook \.card-table td\{word-break:keep-all;overflow-wrap:anywhere\}/);
});
