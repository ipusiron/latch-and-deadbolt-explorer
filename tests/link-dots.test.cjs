'use strict';
// The line from the linkage to the latch bolt (「ラッチボルト」 card 4 and the
// upper row of 「デッドボルト」 cards 3 to 5) ends on the tail, right behind
// the body of the bolt. The name of the latch bolt points at the bolt where
// it passes the faceplate. All of the bolt past the faceplate is the bevel,
// and the body inside the door is short: an end of the line on the body sat
// against the point of the name, and the two dots read as one mark. Here
// they stand apart, in every still figure where the bolt is not being
// operated (while it is, the arrow on the bolt lies over the end of the line).
// Nodes of the page are never given to assert: only numbers and true or false.
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot, copy } = require('./harness.cjs');

const SCENES = [
  ['latch', 'latch-handle-start'], ['latch', 'handle-open'],
  ['deadbolt', 'deadbolt-thumbturn-start'], ['deadbolt', 'thumbturn-deadbolted'], ['deadbolt', 'key-deadbolted'],
  ['deadbolt', 'deadbolt-handle-start'], ['deadbolt', 'deadbolt-keys-start'], ['deadbolt', 'key-correct'], ['deadbolt', 'thumbturn-inside']
];
// Units of the figure (360 wide): the two dots, with their white edges, are
// about 7 across together.
const APART = 10;
const num = (el, a) => Number(el.getAttribute(a));
const xs = d => { const v = (String(d).match(/-?\d+(?:\.\d+)?/g) || []).map(Number), out = []; for (let i = 0; i + 1 < v.length; i += 2) out.push(v[i]); return out; };

test('the end of the line to the latch bolt keeps clear of the point of its name', () => {
  let seen = 0;
  for (const [tab, scene] of SCENES) {
    for (const lang of scene === 'thumbturn-deadbolted' || scene === 'handle-open' ? ['ja', 'en'] : ['ja']) {
      const page = boot({ lang, hash: '#' + scene });
      for (const svg of page.need('panel-' + tab).querySelectorAll('svg')) {
        const row = svg.querySelectorAll('[data-part="row"]').find(r => r.getAttribute('data-cut') === 'latch' && r.querySelector('[data-part="link"]') !== null);
        const name = svg.querySelectorAll('[data-name]').find(g => g.getAttribute('data-name') === 'latch');
        if (!row || !name || row.querySelector('[data-part="move"]') !== null) continue;
        const where = lang + ' #' + scene + ' ' + svg.getAttribute('id');
        const dots = row.querySelector('[data-part="link"]').querySelectorAll('circle');
        const end = dots[dots.length - 1], point = name.querySelector('circle');
        const dx = num(end, 'cx') - num(point, 'cx'), dy = num(end, 'cy') - num(point, 'cy');
        assert.ok(Math.hypot(dx, dy) >= APART, where + ': ' + Math.hypot(dx, dy).toFixed(2));
        // The end is on the tail: not past the back end of the body of the
        // bolt (the leftmost corner of its outline), and close behind it.
        const back = Math.min(...xs(row.querySelector('[data-part="latch"]').querySelector('path').getAttribute('d')));
        assert.ok(num(end, 'cx') <= back && num(end, 'cx') >= back - 6, where + ': ' + num(end, 'cx') + ' ' + back);
        // The line still runs from the linkage to the bolt, left to right.
        assert.ok(num(dots[0], 'cx') < num(end, 'cx'), where);
        seen += 1;
      }
      assert.deepEqual(copy(page.errors), []);
    }
  }
  // The two cards of 「ラッチボルト」 card 4, and the three sections of
  // 「デッドボルト」 in each of its scenes.
  assert.ok(seen >= 20, String(seen));
});
