'use strict';
// The stand-in browser of tests/harness.cjs, checked on its own so that
// the tests of every tab can rely on it.
const test = require('node:test');
const assert = require('node:assert/strict');
const { load, parse, serialize, textOf, idsIn, copy } = require('./harness.cjs');

const win = load([]);
const doc = win.document;
const box = markup => { const div = doc.createElement('div'); div.innerHTML = markup; doc.body.appendChild(div); return div; };

test('markup is parsed into a tree and written back', () => {
  const div = box('<p id="a" class="x y">扉&amp;<b>戸枠</b><wbr>です</p><svg id="s" viewBox="0 0 10 10"><rect x="1" y="2" width="3" height="4"/><text>室内側</text></svg><input id="r" type="range" value="5"><details id="d"><summary id="d-summary">欄</summary><p id="inside">中</p></details>');
  assert.equal(doc.getElementById('a').textContent, '扉&戸枠です');
  assert.equal(doc.getElementById('a').querySelectorAll('wbr').length, 1);
  assert.equal(doc.getElementById('s').namespaceURI, 'http://www.w3.org/2000/svg');
  assert.equal(doc.getElementById('s').querySelector('rect').getAttribute('height'), '4');
  assert.equal(doc.getElementById('r').value, '5');
  assert.equal(serialize(doc.getElementById('a')), '<p id="a" class="x y">扉&amp;<b>戸枠</b><wbr>です</p>');
  assert.equal(parse(doc, '<i>a</i>b', 'http://www.w3.org/1999/xhtml').length, 2);
  assert.equal(textOf('<p>扉&amp;<b>戸枠</b></p>'), '扉& 戸枠');
  assert.deepEqual(idsIn('<a id="x"><b id="y">'), ['x', 'y']);
  div.remove();
  assert.equal(doc.getElementById('a'), null);
});

test('selectors: tags, ids, classes, attributes, :not, descendants and children', () => {
  const div = box('<section id="sec"><div class="card one" data-part="door"><span class="t">a</span></div><div class="card"><p><span class="t" data-side="room">b</span></p></div></section>');
  const sec = doc.getElementById('sec');
  assert.equal(sec.querySelectorAll('.card').length, 2);
  assert.equal(sec.querySelectorAll('.card.one').length, 1);
  assert.equal(sec.querySelectorAll('[data-part="door"] .t').length, 1);
  assert.equal(sec.querySelectorAll('.card > .t').length, 1);
  assert.equal(sec.querySelectorAll('.card .t').length, 2);
  assert.equal(sec.querySelectorAll('span:not([data-side])').length, 1);
  assert.equal(sec.querySelectorAll('[data-side^="ro"], .one').length, 2);
  assert.equal(sec.querySelector(':scope > div').className, 'card one');
  assert.equal(sec.querySelector('.t').closest('.card').className, 'card one');
  assert.equal(sec.querySelector('.t').dataset.side, undefined);
  sec.querySelector('.card').dataset.chosenPart = 'bevel';
  assert.equal(sec.querySelector('.card').getAttribute('data-chosen-part'), 'bevel');
  div.remove();
});

test('events bubble; a summary opens its details; a dialog reports closing; a # link changes the address', () => {
  const div = box('<div id="outer"><button id="inner" type="button">押す</button></div><details id="d"><summary id="s">欄</summary></details><dialog id="g"></dialog><a id="l" href="#door">扉</a>');
  const seen = [];
  doc.getElementById('outer').addEventListener('click', e => seen.push('outer:' + e.target.id));
  doc.getElementById('inner').addEventListener('click', () => seen.push('inner'));
  doc.getElementById('inner').click();
  assert.deepEqual(copy(seen), ['inner', 'outer:inner']);
  doc.getElementById('d').addEventListener('toggle', () => seen.push('toggle'));
  doc.getElementById('s').click();
  assert.equal(doc.getElementById('d').open, true);
  doc.getElementById('g').addEventListener('close', () => seen.push('close'));
  doc.getElementById('g').showModal();
  doc.getElementById('g').close();
  assert.deepEqual(copy(seen.slice(-2)), ['toggle', 'close']);
  const hashes = [];
  win.addEventListener('hashchange', () => hashes.push(win.location.hash));
  doc.getElementById('l').click();
  assert.deepEqual(hashes, ['#door']);
  // The focus moves with focus().
  doc.getElementById('inner').focus();
  assert.equal(doc.activeElement.id, 'inner');
  div.remove();
});

test('time: animation frames and timers run on one clock', () => {
  const w = load([]);
  const log = [];
  w.requestAnimationFrame(t => log.push('frame ' + t));
  w.setTimeout(() => log.push('timer'), 40);
  w._time.tick(16);
  assert.deepEqual(copy(log), ['frame 1016']);
  w._time.tick(32);
  assert.deepEqual(copy(log), ['frame 1016', 'timer']);
  const id = w.requestAnimationFrame(() => log.push('cancelled'));
  w.cancelAnimationFrame(id);
  assert.equal(w._time.settle(), true);
  assert.equal(log.includes('cancelled'), false);
});

test('media queries follow the width, motion and color scheme given', () => {
  const w = load([], { width: 320, reduce: true, dark: true });
  assert.equal(w.matchMedia('(max-width: 539px)').matches, true);
  assert.equal(w.matchMedia('(min-width: 540px)').matches, false);
  assert.equal(w.matchMedia('(prefers-reduced-motion: reduce)').matches, true);
  assert.equal(w.matchMedia('(prefers-color-scheme: dark)').matches, true);
  w._record.env.width = 1280;
  assert.equal(w.matchMedia('(min-width: 540px)').matches, true);
  assert.equal(load([], { width: 1280 }).matchMedia('(prefers-reduced-motion: reduce)').matches, false);
});
