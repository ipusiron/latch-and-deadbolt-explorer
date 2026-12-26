'use strict';
// What the lessons say, and where to start reading them. Card 13 keeps
// apart whether a lock locks and whether it can be forgotten (the latch
// bolt and the deadlatch catch by themselves, and neither locks), card 11
// says what decides locking, and the README says the same. Cards 11 and 12
// say that their drawings are of an inswing door (the bevel faces the
// outside). The menu, the list of key points and the chapters name the two
// parts: what to read first (01 to 10) and the rest; the other names of
// cards 02 and 08 are folded under their text.
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot, copy, textOf, read } = require('./harness.cjs');

const flat = node => textOf(node.innerHTML).replace(/\s+(?=[^A-Za-z])|(?<=[^A-Za-z])\s+/g, '');

test('card 13: a row of its own says that only the deadbolt locks; 掛け忘れ says what catches by itself; a line under the table says a deadlatch alone does not lock', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#theory-13' });
    const card = page.need('card-theory-13');
    const grid = card.querySelector('.learn-compare-wide table');
    const rows = grid.querySelectorAll('tbody tr');
    const cells = i => rows[i].querySelectorAll('td').map(td => td.textContent);
    const head = i => rows[i].querySelector('th').textContent;
    if (lang === 'ja') {
      assert.equal(head(2), '施錠の働き');
      assert.deepEqual(cells(2), ['ない（仮締まり）', 'ない（ハンドルからはいつでも開く）', 'ある（本締まり）']);
      assert.equal(head(3), '掛け忘れ');
      assert.deepEqual(cells(3), ['起きない（閉めるだけで掛かる）', '起きない（閉めるだけで、ガードピンの守りも掛かる）', '起きる']);
      // The upside of the deadlatch says what catches (the guard pin), not
      // that nothing can be forgotten; its downside, that it does not lock.
      const up = cells(rows.findIndex(r => r.querySelector('th').textContent === 'よい点'));
      assert.match(up[1], /^閉めるだけで、ガードピンの守りも掛かる。/);
      assert.doesNotMatch(card.textContent, /掛け忘れが起きない|起きない。/);
      const down = cells(rows.findIndex(r => r.querySelector('th').textContent === '困る点'));
      assert.match(down[1], /^施錠の働きはない。/);
      assert.match(down[0], /施錠の働きはない$/);
    } else {
      assert.equal(head(2), 'Locking');
      assert.deepEqual(cells(2), ['None (the door is only latched)', 'None (the handle always opens it)', 'Yes (the door is deadbolted)']);
      assert.equal(head(3), 'Forgetting to set it');
      assert.deepEqual(cells(3), ['Cannot happen (it catches when you just close the door)', 'Cannot happen (just closing the door sets the guard pin too)', 'Can happen']);
      assert.doesNotMatch(card.textContent, /You cannot forget it|Forgetting to lock/);
    }
    // The same rows on a phone (group by group).
    const stack = card.querySelectorAll('.learn-compare-stack tbody');
    for (const g of stack) assert.equal(g.querySelectorAll('th[scope="row"]')[2].textContent, lang === 'ja' ? '施錠の働き' : 'Locking');
    // Under the table, with a link to card 11.
    const note = card.querySelectorAll('p.note').find(p => p.querySelector('a[data-lesson="11"]'));
    assert.equal(Boolean(note), true);
    assert.equal(note.textContent, lang === 'ja'
      ? 'デッドラッチだけでは、施錠になりません。室外側のハンドルが動く扉では、閉めた扉もハンドルで開きます（座学11）。'
      : 'A deadlatch alone does not lock the door. On a door whose outside handle turns, the handle opens the closed door (card 11).');
    // Right after the table.
    const kids = card.children;
    assert.equal(kids.indexOf(note) > kids.indexOf(card.querySelector('.learn-compare-wide')), true);
    assert.deepEqual(copy(page.errors), []);
  }
});

test('card 11 says that a deadlatch alone does not lock and what decides it; the README says the same', () => {
  const page = boot({ lang: 'ja', hash: '#theory-11' });
  assert.match(flat(page.need('card-theory-11')), /そのため、デッドラッチだけでは施錠になりません。施錠になるかどうかは、室外側からハンドルなどでラッチボルトを引き込めるかどうかで決まります。/);
  const en = boot({ lang: 'en', hash: '#theory-11' });
  assert.ok(en.need('card-theory-11').textContent.includes('So a deadlatch alone does not lock the door. Whether the door is locked depends on whether the latch bolt can be pulled in from outside, for example with a handle.'));
  assert.ok(read('README.md').includes('デッドラッチも、ラッチボルトが斜面に沿って押し込まれるのを防ぐだけで、施錠の働きはありません（室外側のハンドルが動く扉では、ハンドルで開きます）。'));
  assert.ok(read('README.en.md').includes('A deadlatch only stops the latch bolt being pushed in along its bevel; it does not lock either (on a door whose outside handle turns, the handle opens it).'));
  assert.deepEqual(copy(page.errors.concat(en.errors)), []);
});

test('cards 11 and 12: the notes under the drawings say that the door opens inward and that the bevel faces the outside; the tag of card 11 says so too', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#theory-11' });
    // 11 shows the door open; 12 has two figures of the door shut and two of it open.
    const words = { '11': lang === 'ja' ? '内開きの扉を開けた状態で、斜面は室外側（上）を向いています。' : 'inswing door, open, with the bevel facing the outside (up)',
      '12': lang === 'ja' ? '内開きの扉で、斜面は室外側（上）を向いています。' : 'an inswing door, with the bevel facing the outside (up)' };
    for (const n of ['11', '12']) {
      const foot = page.need('card-theory-' + n).querySelectorAll('p.small').map(p => p.textContent).join(' ');
      assert.ok(foot.includes(words[n]), n + ' ' + lang);
    }
    const tag = page.need('learn-11-pin').querySelectorAll('text').map(t => t.textContent);
    assert.ok(tag.includes(lang === 'ja' ? '内開きの扉を開けた状態' : 'Inswing door, open'), lang);
    assert.deepEqual(copy(page.errors), []);
  }
});

test('where to start: the menu, the list of key points and the chapters name the two parts (01 to 10 first, the rest to learn more)', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#learn' });
    const first = lang === 'ja' ? 'まず読む（座学01〜10）' : 'Read first (cards 01–10)';
    const more = lang === 'ja' ? 'もっと知りたい人へ（座学11〜21）' : 'To learn more (cards 11–21)';
    // Over the first chapter of each part.
    assert.equal(page.text('learn-part-first'), first);
    assert.equal(page.text('learn-part-more'), more);
    assert.equal(page.need('learn-part-first').nextElementSibling.id, 'learn-g1');
    assert.equal(page.need('learn-part-more').nextElementSibling.id, 'learn-g5');
    // The line over the list says it first.
    assert.match(page.text('learn-points-hint'), lang === 'ja' ? /^まず読むのは座学01〜10で、座学11〜21は、もっと知りたい人に向けたカードです。/ : /^Read cards 01 to 10 first; cards 11 to 21 are for readers who want to know more\./);
    assert.deepEqual(copy(page.errors), []);
  }
  // The part of each chapter: chapters 1 to 4 hold cards 01 to 10.
  const page = boot({ lang: 'ja', hash: '#learn' });
  const L = page.window.LatchLearnTab;
  let first = 0;
  const parts = L.TEXT.chapters.map(ch => { const from = first; first += ch.cards; return [ch.part, L.CARDS[from].n, L.CARDS[first - 1].n]; });
  assert.deepEqual(copy(parts), [['first', '01', '03'], ['first', '04', '06'], ['first', '07', '08'], ['first', '09', '10'], ['more', '11', '15'], ['more', '16', '21']]);
});

test('cards 02 and 08: the other names are folded under the text (ストライク and トロヨケ; 合掌錠)', () => {
  const page = boot({ lang: 'ja', hash: '#learn' });
  for (const [n, words, summary] of [['02', ['ストライク', 'トロヨケ'], '別の呼び名'], ['08', ['合掌錠'], 'ほかの引き戸の錠の名前']]) {
    const card = page.need('card-theory-' + n);
    const text = card.children.filter(p => p.classList.contains('lead')).map(p => p.textContent).join('');
    assert.ok(text.length > 40, n);
    const fold = page.need('learn-more-' + n);
    assert.equal(fold.open, false, n);
    assert.equal(page.text('learn-more-' + n + '-summary'), summary);
    for (const w of words) {
      assert.equal(text.includes(w), false, n + ' ' + w);
      assert.equal(fold.textContent.includes(w), true, n + ' ' + w);
    }
  }
  // The edge lock stays in the text of card 08 (the hook tab names it).
  assert.match(page.need('card-theory-08').textContent, /戸の端の引手の近くに付く錠は、引手錠（ひきてじょう）です。/);
  assert.deepEqual(copy(page.errors), []);
});

// 戸先錠 is the other name of 引手錠 (one lock, two names): it stands with
// 引手錠 where card 08 first names it, in the key point and in the text,
// with its reading kept whole; the fold says that a single sliding door
// has the same lock, and does not give 戸先錠 to it as a name of its own.
// English keeps the one name (no settled English name was found).
test('card 08: 戸先錠 stands with 引手錠, as its other name, in the key point and in the text', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#learn' });
    const card = page.need('card-theory-08');
    const point = card.querySelector('.learn-point').textContent.replace(lang === 'ja' ? '要点' : 'Key point', '');
    const leads = card.children.filter(p => p.classList.contains('lead')).map(p => p.textContent);
    const fold = page.need('learn-more-08').textContent;
    if (lang === 'ja') {
      assert.equal(point, '引違い戸の中央に付く錠が召合錠（めしあわせじょう）、戸の端の引手の近くに付く錠が引手錠（ひきてじょう）で、戸先錠（とさきじょう）とも呼びます。');
      assert.equal(leads.filter(p => p.includes('戸先錠')).length, 1);
      assert.ok(leads.includes('戸の端の引手の近くに付く錠は、引手錠（ひきてじょう）です。戸先錠（とさきじょう）とも呼びます。'));
      // The name and its reading never break apart (in the point and in the text).
      for (const where of [card.querySelector('.learn-point')].concat(card.children.filter(p => p.classList.contains('lead')))) {
        if (!where.textContent.includes('戸先錠')) continue;
        assert.equal(where.querySelectorAll('.nowrap').some(n => n.textContent === '戸先錠（とさきじょう）'), true);
      }
      assert.ok(fold.includes('1枚の引き戸の戸先に付く錠も、引手錠と呼びます。'));
      assert.equal(fold.includes('戸先錠'), false);
      // Never two locks side by side.
      assert.equal(/戸先錠や|や戸先錠|戸先錠と引手錠|引手錠と戸先錠|戸先錠と呼びます/.test(card.textContent), false);
    } else {
      assert.equal(point, 'The lock in the middle of bypass sliding doors is the meeting-stile lock; the lock at the end of a door near the pull is the edge lock.');
      assert.ok(leads.includes('A lock at the edge of a panel near the pull is an edge lock near the pull.'));
      assert.ok(fold.includes('The lock on the leading edge of a single sliding door is an edge lock too.'));
      assert.equal(/戸先|tosaki/i.test(card.textContent), false);
    }
    assert.deepEqual(copy(page.errors), []);
  }
});
