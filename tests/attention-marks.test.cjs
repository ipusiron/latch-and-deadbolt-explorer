'use strict';
// The marks that point at a place in a figure (draw.js ring and stopMark:
// ここで当たる, ここで止まる, the tip of the guard pin of 座学14 and of
// question 16, the chosen lock of card 3 of 「鎌デッドボルト」): a red line,
// heavier than the lines of the parts, over a white edge on both sides, so
// that it stands out from the dark plates, the bolts and the hatching round
// it, in gray too. The samples of the legends are drawn the same way; with
// forced colors the figures keep it (a system color can be light on their
// white paper); a figure printed in one ink (capture-figures.py --ink)
// draws it black, as heavy. Nodes of the test DOM never go into assert:
// each check compares numbers, strings, or true and false.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { load, boot, svgIn, read } = require('./harness.cjs');

const num = (el, a) => Number(el.getAttribute(a));
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
// The contrast of two colors (#rrggbb), and the brightness in gray (as
// Pillow's convert('L'), which writes the gray copies of the figures).
function ratio(a, b) {
  const lum = hex => {
    const v = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
const gray = hex => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)); return 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]; };

const win = load(['core.js', 'draw.js']);
const D = win.LatchDiagrams;
let count = 0;
const fresh = () => { const svg = svgIn(win, 'mark-test-' + (++count)); D.reset(svg, { w: 200, h: 200, title: 'marks' }); return svg; };

// A mark: the red line (data-mark="attention") of the given weight, and
// just before it its white edge, the same circle, as wide as the line and
// the edge on each side, with none of the names of the mark.
// The samples of the legends are markup: they write white as #fff.
const full = v => /^#[0-9a-f]{3}$/i.test(v || '') ? '#' + v.slice(1).split('').map(x => x + x).join('') : v;
function checkMark(c, weight, where, sample) {
  const K = D.MARK, white = '#ffffff';
  const edge = c.previousSibling;
  if (!sample) assert.equal(c.getAttribute('data-mark'), 'attention', where);
  assert.equal(c.getAttribute('stroke'), K.color, where + ': red');
  assert.equal(num(c, 'stroke-width'), weight, where + ': weight');
  assert.equal(c.getAttribute('fill'), 'none', where);
  assert.equal(Boolean(edge) && edge.localName === 'circle' && (sample || edge.getAttribute('data-mark') === 'edge'), true, where + ': a white edge just before it');
  assert.equal(full(edge.getAttribute('stroke')), white, where + ': edge');
  assert.equal(edge.getAttribute('fill'), 'none', where + ': edge');
  assert.equal(num(edge, 'stroke-width'), +(weight + 2 * K.edge).toFixed(2), where + ': width of the edge');
  for (const a of ['cx', 'cy', 'r']) assert.equal(edge.getAttribute(a), c.getAttribute(a), where + ': ' + a);
  assert.equal(edge.getAttribute('data-part') === null && edge.getAttribute('class') === null, true, where + ': the edge has no name');
  // A mark takes no pointer (a press goes to what is under it).
  if (!sample) assert.equal(c.getAttribute('pointer-events') === 'none' && edge.getAttribute('pointer-events') === 'none', true, where + ': no pointer');
}

test('a mark: a red line on a white edge, heavier than the lines of the parts; the red reads on the white paper, and in gray it stays dark between its white edges', () => {
  const M = D.MARK;
  assert.equal(Object.isFrozen(M), true);
  // A red: far more red than green or blue.
  const c = [1, 3, 5].map(i => parseInt(M.color.slice(i, i + 2), 16));
  assert.equal(c[0] - c[1] >= 120 && c[0] - c[2] >= 120, true, M.color);
  // On the white paper of a figure (white in both themes), as much as text needs.
  assert.equal(ratio(M.color, D.PAPER) >= 4.5, true, ratio(M.color, D.PAPER).toFixed(2));
  // In gray, the line is 120 or more darker than its white edges.
  assert.equal(255 - gray(M.color) >= 120, true, gray(M.color).toFixed(1));
  // Heavier than the lines of the parts (the thick outline of a door is the
  // heaviest), the thick ring heavier than the circle, and a white edge on
  // each side at least as wide as that of a leader (1.2).
  assert.equal(M.ring > M.stop && M.stop > D.LINE.thick, true, M.ring + ' ' + M.stop + ' ' + D.LINE.thick);
  // The thick ring reads as heavier than the circle (as the legends say).
  assert.equal(M.ring / M.stop >= 1.4, true, String(M.ring / M.stop));
  assert.equal(M.edge >= 1.2, true, String(M.edge));
  const svg = fresh();
  // The thick ring and the circle keep the names the figure gives them.
  const hit = D.ring(svg, 50, 60, 12, { 'data-part': 'hit', 'data-hit': 'frame', class: 'door-hit' });
  checkMark(hit, M.ring, 'ring');
  assert.deepEqual([hit.getAttribute('data-part'), hit.getAttribute('data-hit'), hit.getAttribute('class')], ['hit', 'frame', 'door-hit']);
  assert.deepEqual(['cx', 'cy', 'r'].map(a => hit.getAttribute(a)), ['50', '60', '12']);
  const held = D.stopMark(svg, 120, 60, 15, { 'data-part': 'held-ring' });
  checkMark(held, M.stop, 'stopMark');
  assert.equal(held.getAttribute('data-part'), 'held-ring');
  // A figure cannot make a mark lighter, dark or filled; it can make it heavier.
  checkMark(D.ring(svg, 50, 140, 12, { stroke: D.INK, 'stroke-width': 2, fill: D.PAPER }), M.ring, 'a lighter dark ring asked');
  checkMark(D.stopMark(svg, 120, 140, 12, { 'stroke-width': 5 }), 5, 'a heavier circle asked');
  // Each mark is two circles: its white edge, then its line.
  assert.equal(svg.querySelectorAll('[data-mark="edge"]').length, 4);
  assert.equal(svg.querySelectorAll('[data-mark="attention"]').length, 4);
  // The names and the arguments stay those the tabs call.
  assert.equal(/function ring\(parent, x, y, r, o\)/.test(read('draw.js')), true, 'ring(parent, x, y, r, o)');
  assert.equal(/function stopMark\(parent, x, y, r, o\)/.test(read('draw.js')), true, 'stopMark(parent, x, y, r, o)');
});

test('a leader that ends on a ring (dot false): the dark line ends on the ring, and its white edging stops where the white edge of the ring starts, so that it cuts no gap in the red line', () => {
  const svg = fresh(), M = D.MARK, center = [100, 110], r = 15;
  D.stopMark(svg, center[0], center[1], r);
  // The leader of ここで止まる, from the words to the ring, toward them (as onRing does).
  const from = [172, 40], a = Math.atan2(from[1] - center[1], from[0] - center[0]);
  const to = [center[0] + r * Math.cos(a), center[1] + r * Math.sin(a)];
  const lines = D.label(svg, { x: 176, y: 46, text: 'ここで止まる', from: from, to: to, dot: false }).querySelectorAll('line');
  assert.equal(lines.length, 2);
  const [white, dark] = lines, end = l => [num(l, 'x2'), num(l, 'y2')], start = l => [num(l, 'x1'), num(l, 'y1')];
  assert.deepEqual([white.getAttribute('stroke'), dark.getAttribute('stroke')], [D.PAPER, D.INK]);
  assert.equal(dist(end(dark), to) < 0.02, true, 'the dark line ends on the ring');
  assert.equal(dist(start(white), from) < 0.02 && dist(start(dark), from) < 0.02, true, 'both start at the words');
  // The round end of the edging (half of its width, 2) reaches the white
  // edge of the ring and goes no further in.
  const reach = dist(end(white), center) - 2;
  assert.equal(Math.abs(reach - (r + M.ring / 2 + M.edge)) < 0.05, true, String(reach));
  assert.equal(white.getAttribute('stroke-linecap'), 'round');
  // A leader to a part (with its dot) is edged up to its end, as before.
  const plain = D.label(svg, { x: 10, y: 20, text: '扉', to: [60, 80] }).querySelectorAll('line');
  assert.equal(dist(end(plain[0]), [60, 80]) < 0.02 && dist(end(plain[1]), [60, 80]) < 0.02, true);
});

// The parts that name a mark in the figures, and the figures that hold one.
const MARK_PARTS = ['hit', 'pin-ring', 'lock-ring', 'held-ring'];
const HOLDERS = ['door-plan', 'latch-reversed-section', 'deadbolt-handle-section', 'deadbolt-thrown-section', 'hook-names-plan', 'hook-pull-hook',
  'hook-slide-straight', 'hook-slide-hook', 'hook-apart-hook', 'hook-pry-hook', 'learn-07-hook', 'learn-14-fit', 'learn-14-large', 'learn-14-offset',
  'quiz-fig-16', 'quiz-print-fig-16'];
// Check the circles of a figure: every mark is a mark of ring or stopMark,
// every white edge goes under a mark, and no other circle is an open ring
// (no fill, a line of 2 or more). Returns how many marks it holds.
function marksIn(svg, where) {
  let marks = 0;
  for (const c of svg.querySelectorAll('circle')) {
    const kind = c.getAttribute('data-mark');
    if (kind === 'attention') {
      const stop = c.getAttribute('data-part') === 'held-ring' || Boolean(c.closest('[data-part="stop-mark"]'));
      checkMark(c, stop ? D.MARK.stop : D.MARK.ring, where + ' ' + (c.getAttribute('data-part') || 'stop-mark'));
      marks += 1;
    } else if (kind === 'edge') {
      const next = c.nextSibling;
      assert.equal(Boolean(next) && next.getAttribute('data-mark') === 'attention', true, where + ': a white edge goes under a mark');
    } else {
      const open = c.getAttribute('fill') === 'none' && Boolean(c.getAttribute('stroke')) && c.getAttribute('stroke') !== 'none' && num(c, 'stroke-width') >= 2;
      assert.equal(open, false, where + ': an open ring not drawn as a mark (' + (c.getAttribute('data-part') || '') + ')');
      assert.equal(MARK_PARTS.includes(c.getAttribute('data-part')), false, where + ': ' + c.getAttribute('data-part'));
    }
  }
  for (const group of svg.querySelectorAll('[data-part="stop-mark"]')) {
    assert.equal(group.querySelectorAll('[data-mark="attention"]').length, 1, where + ': the circle of ここで止まる is a mark');
  }
  return marks;
}
const figures = root => root.querySelectorAll('svg').filter(v => !(v.getAttribute('class') || '').split(' ').includes('swatch'));

test('every mark in the figures is drawn by ring or stopMark, red on its white edge: in every scene, and in the figures of the quiz (on the screen and on the printed sheet)', () => {
  const page = boot({ lang: 'ja', reduce: true });
  const held = new Set();
  for (const scene of page.window.LatchCore.SCENE_NAMES) {
    page.hash('#' + scene);
    for (const svg of figures(page.need('app'))) {
      const panel = svg.closest('.panel');
      if (!panel || panel.hidden) continue;
      if (marksIn(svg, '#' + scene + ' ' + svg.id) > 0) held.add(svg.id);
    }
  }
  page.hash('#quiz');
  for (const svg of figures(page.need('panel-quiz'))) if (marksIn(svg, '#quiz ' + svg.id) > 0) held.add(svg.id);
  for (const id of HOLDERS) assert.equal(held.has(id), true, id + ' holds its mark');
  assert.deepEqual(page.errors.slice(), []);
});

test('ドアまわり 3, pushed the other way: the dot of the drag mark stays in sight over the ring and its white edge, where the dot of the shut door is, and takes no pointer', () => {
  for (const swing of ['out', 'in']) {
    const page = boot({ lang: 'ja', reduce: true, hash: swing === 'out' ? '#swing-stop-out' : '#swing-stop-in' });
    const svg = page.need('door-plan'), group = svg.querySelector('[data-part="hit-mark"]');
    assert.equal((group.getAttribute('class') || '').includes('door-off'), false, swing + ': the ring shows');
    const ring = group.querySelector('[data-mark="attention"]'), dot = group.querySelector('[data-part="drag-dot"]');
    assert.equal(Boolean(ring) && Boolean(dot), true, swing);
    // After the ring (over it), the same circle as the dot of the drag mark.
    const kids = group.children;
    assert.equal(kids.indexOf(dot) > kids.indexOf(ring), true, swing + ': over the ring');
    const leafDot = svg.querySelector('[data-part="drag-mark"]').querySelectorAll('circle').filter(c => c.getAttribute('data-hit') === null && c.getAttribute('data-part') === null);
    assert.equal(leafDot.length, 1, swing);
    assert.deepEqual(['cx', 'cy', 'r', 'fill'].map(a => dot.getAttribute(a)), ['cx', 'cy', 'r', 'fill'].map(a => leafDot[0].getAttribute(a)), swing);
    assert.equal(svg.querySelector('[data-part="door-leaf"]').getAttribute('transform').startsWith('rotate(0 '), true, swing + ': the door is shut');
    assert.equal(dot.getAttribute('pointer-events'), 'none', swing);
    // At the start of the card (not pushed), the ring and the dot over it are hidden together.
    page.hash('#door-move-start');
    const again = page.need('door-plan').querySelector('[data-part="hit-mark"]');
    assert.equal((again.getAttribute('class') || '').includes('door-off') && Boolean(again.querySelector('[data-part="drag-dot"]')), true, swing);
    assert.deepEqual(page.errors.slice(), []);
  }
  // With forced colors it takes the color of the dot of the mark.
  const forced = forcedRules(read('css/door.css'));
  assert.equal(forced.some(([sel, decl]) => sel === '#panel-door .door-grip-dot' && /fill:Highlight/.test(decl)), true, 'forced colors');
});

// The rules of the blocks @media(forced-colors:active) of a style sheet:
// [selector, declarations], comments taken out.
function forcedRules(css) {
  const out = [], text = css.replace(/\/\*[\s\S]*?\*\//g, '');
  let at = text.indexOf('@media(forced-colors:active)');
  while (at >= 0) {
    let depth = 0, i = text.indexOf('{', at);
    const start = i;
    for (; i < text.length; i += 1) {
      if (text[i] === '{') depth += 1;
      else if (text[i] === '}') { depth -= 1; if (!depth) break; }
    }
    for (const m of text.slice(start + 1, i).matchAll(/([^{}]+)\{([^{}]*)\}/g)) out.push([m[1].trim(), m[2]]);
    at = text.indexOf('@media(forced-colors:active)', i);
  }
  return out;
}

test('with forced colors the figures keep their own colors, and no rule gives a mark a system color (one can be light on the white paper of a figure)', () => {
  const dir = path.join(__dirname, '..', 'css');
  const base = forcedRules(read('css/base.css'));
  assert.equal(base.some(([sel, decl]) => sel === '.stage,.swatch' && /forced-color-adjust:none/.test(decl)), true, 'the figures and the samples keep their colors');
  let rules = 0;
  for (const name of fs.readdirSync(dir).filter(n => n.endsWith('.css'))) {
    for (const [sel, decl] of forcedRules(read('css/' + name))) {
      rules += 1;
      const aimsAtMark = /door-hit|data-mark|\[data-part="?(hit|pin-ring|lock-ring|held-ring|stop-mark)"?\]/.test(sel);
      assert.equal(aimsAtMark && /(^|;)\s*(stroke|fill|stroke-width|opacity)\s*:/.test(decl), false, name + ': ' + sel);
    }
  }
  assert.equal(rules > 10, true, String(rules));
});

test('the legends: the samples of the thick ring and of the circle are drawn as the marks, the red line on its white edge, as heavy', () => {
  const w = load(['core.js', 'draw.js', 'ui.js']);
  const UI = w.LatchUI, M = w.LatchDiagrams.MARK;
  for (const [kind, weight] of [['hit', M.ring], ['stop', M.stop]]) {
    const holder = w.document.createElement('div');
    holder.innerHTML = UI.swatch(kind);
    const circles = holder.querySelectorAll('circle');
    assert.equal(circles.length, 2, kind);
    checkMark(circles[1], weight, 'the sample ' + kind, true);
  }
  // The red of the samples is the red of the marks (ui.js keeps its own
  // copy, as it does for the ink).
  const own = /const INK = '#222a30', MARK = '(#[0-9a-f]{6})';/.exec(read('ui.js'));
  assert.equal(Boolean(own) && own[1] === M.color, true, 'MARK in ui.js');
  // The legends that list them name them by their lines and their words.
  const page = boot({ lang: 'ja', reduce: true });
  for (const [legend, kinds] of [['door-legend', ['hit']], ['latch-legend', ['hit']], ['deadbolt-legend', ['hit', 'stop']], ['hook-legend', ['stop']]]) {
    const node = page.need(legend);
    for (const kind of kinds) {
      const edge = String(+((kind === 'hit' ? M.ring : M.stop) + 2 * M.edge).toFixed(2));
      const item = node.querySelectorAll('li').find(li => li.querySelectorAll('circle').length === 2 && li.querySelector('circle').getAttribute('stroke-width') === edge);
      assert.equal(Boolean(item), true, legend + ' ' + kind);
      assert.equal(/^(太い輪|丸)/.test(item.textContent.trim()), true, legend + ' ' + kind + ': ' + item.textContent.trim());
    }
  }
  assert.deepEqual(page.errors.slice(), []);
});

test('capture-figures.py --ink draws the marks black, as heavy, on their white edge; a transparent paint stays transparent in --ink and in the SVG', () => {
  const source = read('scripts/capture-figures.py');
  // The marks turn black; their width is left as it is.
  const line = source.split('\n').find(l => l.includes('[data-mark="attention"]') && l.includes('querySelectorAll'));
  assert.equal(Boolean(line), true, 'a line turns the marks');
  assert.equal(line.includes("setAttribute('stroke', '#000000')"), true, 'black');
  assert.equal(line.includes('stroke-width'), false, 'as heavy');
  assert.equal(source.indexOf(line) > source.indexOf('if (o.ink) {'), true, 'only with --ink');
  // A paint with no color at all is not read as black (in --ink), nor
  // written #000000 (in the SVG): the band that takes the drag in card 3 of
  // ドアまわり covered the door and its ring with a black box.
  assert.equal(source.includes("return m && !(m[4] !== undefined && +m[4] === 0) ? [+m[1], +m[2], +m[3]] : null;"), true, '--ink keeps transparent paint');
  assert.equal(source.includes("if (m[4] !== undefined && +m[4] === 0) return 'none';"), true, 'the SVG writes transparent paint as none');
  // The help says so.
  assert.equal(/--ink: draw thin gray lines[\s\S]*The marks \(the red rings and circles, data-mark="attention"\) turn black,\nas heavy, on their white edge\./.test(source), true, 'the description of --ink');
  assert.equal(source.includes("help='Draw thin gray lines and the red marks in pure black, for one-colour print.'"), true, 'the help of --ink');
});
