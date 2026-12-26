'use strict';
// The name of the plate of a push from the side (板, Thin plate) is drawn
// like every other name: a white card, a leader and a dot on the plate.
// It stands on the side of the door, up and left of the plate, in every
// figure: on the door around the latch bolt (座学10, the first figure of
// 座学14, 「トイレのドア」5・6), and in the line of names over the door in
// the still lock case (the first figure of 座学12), never in the opening
// of the strike. A figure that names no part, or only the guard pin, draws
// the plate without its name. Also here: the words beside the ring of
// 座学14 that no longer hide the edge of the opening, and the words that
// were put right with it (the description of a door still shut with its
// latch bolt in, the plate called a strip in English, and a few
// sentences). Checked on the figures as the page draws them.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { load, svgIn, boot, copy } = require('./harness.cjs');

const win = load(['core.js', 'draw.js', 'section.js']);
const C = win.LatchCore, S = win.LatchSection, M = C.MODEL;
const num = (node, name) => Number(node.getAttribute(name));
const pointsOf = d => [...String(d).matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(m => [Number(m[1]), Number(m[2])]);
const boxOf = pts => ({ x0: Math.min(...pts.map(p => p[0])), y0: Math.min(...pts.map(p => p[1])), x1: Math.max(...pts.map(p => p[0])), y1: Math.max(...pts.map(p => p[1])) });
const rectOf = r => ({ x0: num(r, 'x'), y0: num(r, 'y'), x1: num(r, 'x') + num(r, 'width'), y1: num(r, 'y') + num(r, 'height') });
const meets = (a, b) => a.x0 < b.x1 - 0.05 && b.x0 < a.x1 - 0.05 && a.y0 < b.y1 - 0.05 && b.y0 < a.y1 - 0.05;
const side = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
const cross = (a, b) => side(a[0], a[1], b[0]) * side(a[0], a[1], b[1]) < 0 && side(b[0], b[1], a[0]) * side(b[0], b[1], a[1]) < 0;
function inPoly(p, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}
// What a figure shows of the plate and of its name.
function look(svg) {
  const force = svg.querySelector('[data-part="force"][data-force="side"]');
  const solid = force && force.querySelector('[data-part="force-plate"]'), dots = force && force.querySelector('[data-part="force-before"]');
  const clip = rectOf(svg.querySelector('clipPath rect'));
  const raw = force ? boxOf(pointsOf((solid || dots).getAttribute('d'))) : null;
  const names = svg.querySelectorAll('[data-part="force-text-card"]');
  const name = names[0] || null;
  const lead = name && name.querySelector('[data-part="force-lead"]'), dot = name && name.querySelector('[data-part="force-dot"]');
  const row = svg.querySelector('[data-part="row"]');
  return {
    force, clip, names: names.length, name,
    // The plate as far as the row shows it.
    plate: raw && { x0: raw.x0, y0: Math.max(raw.y0, clip.y0), x1: raw.x1, y1: raw.y1 },
    card: name && rectOf(name.querySelector('rect')),
    word: name && name.querySelector('[data-part="force-text"]'),
    lead: lead && [[num(lead, 'x1'), num(lead, 'y1')], [num(lead, 'x2'), num(lead, 'y2')]],
    dot: dot && { x: num(dot, 'cx'), y: num(dot, 'cy'), r: num(dot, 'r') },
    door: rectOf(row.querySelector('[data-part="door"]')),
    row
  };
}
const leadersOf = svg => svg.querySelectorAll('[data-part$="-label"]').map(g => {
  const l = g.querySelectorAll('line')[1];
  return l ? { part: g.getAttribute('data-name'), line: [[num(l, 'x1'), num(l, 'y1')], [num(l, 'x2'), num(l, 'y2')]] } : null;
}).filter(Boolean);
// The figures of the page that name the plate: [scene, id of the figure, 'door' | 'above'].
const NAMED = [
  ['theory-10', 'learn-10-push', 'door'],
  ['theory-12', 'learn-12-pressed-side', 'above'],
  ['theory-14', 'learn-14-fit', 'door'],
  ['push-inswing-retracted', 'toilet-push-fig', 'door'],
  ['push-inswing', 'toilet-push-fig', 'door'],
  ['two-ways-push', 'toilet-ways-fig', 'door']
];

test('the plate is named like any other part: a white card, a leader from it and a dot on the plate, from the side of the door (座学10・12・14, 「トイレのドア」5・6)', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, reduce: true });
    for (const [scene, id, place] of NAMED) {
      page.hash('#' + scene);
      const svg = page.need(id), v = look(svg), at = lang + ' #' + scene;
      assert.equal(v.names, 1, at);
      assert.equal(v.word.textContent, lang === 'ja' ? '板' : 'Thin plate', at);
      // A leader (white edging under a dark line), a dot, a card, the word: as a name is drawn.
      assert.deepEqual(v.name.children.map(c => c.localName), ['line', 'line', 'circle', 'rect', 'text'], at);
      assert.equal(v.name.getAttribute('data-name'), 'plate', at);
      const label = svg.querySelector('[data-part="door-label"], [data-part="latch-label"]');
      const theirs = label.querySelectorAll('line')[1], theirDot = label.querySelector('circle');
      assert.equal(v.name.querySelector('[data-part="force-lead"]').getAttribute('stroke-width'), theirs.getAttribute('stroke-width'), at);
      assert.equal(v.dot.r, num(theirDot, 'r'), at);
      // The dot is on the plate (solid or, once the door has opened, in fine dots), inside the row.
      assert.ok(v.dot.x > v.plate.x0 && v.dot.x < v.plate.x1, at + ': the dot on the plate ' + v.dot.x + ' / ' + v.plate.x0 + '–' + v.plate.x1);
      assert.ok(v.dot.y - v.dot.r > v.plate.y0 - 0.05 && v.dot.y + v.dot.r < v.plate.y1, at + ': the dot on the part of the plate that shows');
      // The leader ends at the dot and starts at the edge of the card.
      assert.deepEqual(v.lead[1], [v.dot.x, v.dot.y], at);
      const [a, b] = v.lead;
      assert.ok(a[0] >= v.card.x0 - 0.01 && a[0] <= v.card.x1 + 0.01 && a[1] >= v.card.y0 - 0.01 && a[1] <= v.card.y1 + 0.51, at + ': from the card');
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      assert.ok(length >= 10 && length <= 0.25 * (v.door.y1 - v.door.y0), at + ': a short leader ' + length);
      // From the side of the door: it starts left of the plate, and never comes over the frame.
      assert.ok(a[0] < v.plate.x0 - 3, at + ': from the side of the door');
      assert.ok(Math.max(a[0], b[0]) < v.plate.x1, at);
      // The card: inside the figure; not over the plate, the strike (its plate, its box and
      // the opening in it), the lip or the latch bolt.
      assert.ok(v.card.x0 >= 0 && v.card.x1 <= 360 && v.card.y0 >= 0, at);
      assert.ok(!meets(v.card, v.plate), at + ': over the plate');
      for (const r of v.row.querySelectorAll('[data-part="strike"] rect, [data-part="strike-box"] rect')) {
        const s = rectOf(r);
        assert.ok(!meets(v.card, { x0: s.x0, y0: Math.max(s.y0, v.clip.y0), x1: s.x1, y1: s.y1 }), at + ': over the strike');
      }
      assert.ok(!meets(v.card, boxOf(pointsOf(v.row.querySelector('[data-part="lip"]').getAttribute('d')))), at + ': over the lip');
      const bolt = pointsOf(v.row.querySelector('[data-part="latch"] > path').getAttribute('d'));
      for (const p of [[v.card.x0, v.card.y0], [v.card.x1, v.card.y0], [v.card.x0, v.card.y1], [v.card.x1, v.card.y1]]) assert.ok(!inPoly(p, bolt), at + ': over the latch bolt');
      // No leader of a name crosses its leader or runs through its card; its card meets no name.
      for (const l of leadersOf(svg)) {
        assert.ok(!cross(v.lead, l.line), at + ': crosses the leader of ' + l.part);
        for (let k = 0; k <= 60; k += 1) {
          const x = l.line[0][0] + (l.line[1][0] - l.line[0][0]) * k / 60, y = l.line[0][1] + (l.line[1][1] - l.line[0][1]) * k / 60;
          assert.ok(!(x > v.card.x0 && x < v.card.x1 && y > v.card.y0 && y < v.card.y1), at + ': the leader of ' + l.part + ' through the card');
        }
      }
      for (const other of svg.querySelectorAll('[data-part="name-card"], [data-part="pin-note-card"], [data-part="side-text"] rect')) assert.ok(!meets(v.card, rectOf(other)), at + ': over other words');
      if (place === 'door') {
        // On the door (or, once it has opened, where it was), just inside the face the
        // plate comes in past; a level leader.
        assert.equal(a[1], b[1], at + ': a level leader');
        assert.ok(v.card.x1 < v.plate.x0 && v.card.y0 >= v.clip.y0, at + ': left of the plate (the opening of the strike is right of it)');
        // (The face of the shut door: 0.08 of the thickness of the door under the top of the row.)
        const s = (v.door.y1 - v.door.y0) / M.door, face = v.clip.y0 + 0.08 * s;
        if (scene !== 'push-inswing' && scene !== 'two-ways-push') assert.ok(Math.abs(face - v.door.y0) < 0.01, at);
        assert.ok(v.card.y0 > face && v.card.y1 < face + S.GEOMETRY.lock.y0 * s + 0.5, at + ': between the face of the door and the lock case');
      } else {
        // The first figure of 座学12: in the line of the names over the door, right of
        // the faceplate; the dot on the part of the plate that stands out above the
        // door (the leader does not come into the gap).
        const face = svg.querySelector('[data-part="faceplate-label"]'), latch = svg.querySelector('[data-part="latch-label"]');
        assert.equal(num(v.word, 'y'), num(face.querySelector('text'), 'y'), at + ': on the line of the names');
        assert.ok(v.card.y1 <= v.clip.y0, at + ': over the row');
        assert.ok(num(latch.querySelector('text'), 'x') < num(face.querySelector('text'), 'x') && num(face.querySelector('text'), 'x') < num(v.word, 'x'), at + ': latch bolt, faceplate, plate');
        assert.ok(v.dot.y + v.dot.r < v.door.y0 - 1, at + ': the dot above the face of the door ' + v.dot.y + ' / ' + v.door.y0);
        assert.ok(!meets(v.card, rectOf(face.querySelector('[data-part="name-card"]'))), at);
        // The words of the faceplate and of the latch bolt are inside the figure.
        for (const g of [face, latch]) {
          const t = g.querySelector('text'), w = S.wordWidth(t.textContent, num(t, 'font-size'));
          assert.ok(num(t, 'x') - w / 2 >= 2 && num(t, 'x') + w / 2 <= 358, at + ' ' + t.textContent);
        }
      }
    }
    assert.deepEqual(copy(page.errors), [], lang);
  }
});

test('a figure that names no part, or only the guard pin, draws the plate without its name (座学14 the second and third figures, 座学12 the third); the notes say so', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, reduce: true });
    page.hash('#theory-14');
    for (const id of ['learn-14-large', 'learn-14-offset']) {
      const v = look(page.need(id));
      assert.ok(v.force && v.plate, lang + ' ' + id);
      assert.equal(v.names, 0, lang + ' ' + id);
      assert.equal(page.need(id).querySelectorAll('[data-part="force-text"], [data-part$="-label"]').length, 0, lang + ' ' + id);
    }
    assert.ok(page.need('card-theory-14').textContent.includes(lang === 'ja' ? '部品の名前は、「合っている穴」の図にだけ書いています。' : 'The parts are named only in the drawing of the opening that fits.'), lang);
    page.hash('#theory-12');
    const third = look(page.need('learn-12-free-side'));
    assert.ok(third.plate && third.names === 0, lang);
    assert.ok(page.need('card-theory-12').textContent.includes(lang === 'ja' ? '部品の名前は最初の図にだけ書き、ガードピンの名前はどの図にも書いています。' : 'The parts are named in the first drawing only, and the guard pin in all four.'), lang);
    assert.deepEqual(copy(page.errors), [], lang);
  }
  // By the options: 'all' names it, 'none' and 'pin' do not.
  const count = names => {
    const svg = svgIn(win, 'plate-name-' + names);
    S.draw(svg, { lang: 'ja', view: 'latch', names, rows: [{ cut: 'latch', swing: 'in', mount: 'correct', gap: 0, latch: 1, deadbolt: 0, pin: 'none', strike: 'fit', marks: { force: 'side' } }] });
    return svg.querySelectorAll('[data-part="force-text-card"]').length;
  };
  assert.deepEqual([count('all'), count('none'), count('pin')], [1, 0, 0]);
});

test('座学14, the opening that fits: the words beside the ring start under the wall of the strike box, and hide neither that edge nor the tip of the latch bolt', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, reduce: true });
    page.hash('#theory-14');
    const fit = page.need('learn-14-fit');
    const card = rectOf(fit.querySelector('[data-part="pin-note-card"]')), ring = fit.querySelector('[data-part="pin-ring"]');
    // The wall of the strike box on the side of the guard pin (down in the figure).
    const wall = Math.max(...fit.querySelectorAll('[data-part="strike-box"] rect').map(r => rectOf(r).y1));
    assert.ok(card.y0 >= wall + 1 && card.y0 <= wall + 3, lang + ': under the wall of the strike box ' + card.y0 + ' / ' + wall);
    // The tip of the latch bolt and its flat side are clear of the card.
    const bolt = pointsOf(fit.querySelector('[data-part="latch"] > path').getAttribute('d'));
    const tip = bolt.reduce((a, b) => (b[0] > a[0] ? b : a));
    assert.ok(tip[1] < card.y0 - 1, lang + ': the tip ' + tip + ' / ' + card.y0);
    // Still beside the ring: the words start right of it and overlap its height.
    const cy = num(ring, 'cy'), r = num(ring, 'r');
    assert.ok(card.x0 > num(ring, 'cx') + r && card.y0 < cy && card.y1 > cy, lang);
    // The other two (the pin in the opening): level with the ring, as before.
    for (const id of ['learn-14-large', 'learn-14-offset']) {
      const svg = page.need(id), texts = svg.querySelectorAll('[data-part="pin-note-text"]');
      const rr = svg.querySelector('[data-part="pin-ring"]'), size = num(texts[0], 'font-size');
      const middle = (num(texts[0], 'y') + num(texts.at(-1), 'y')) / 2 - size * 0.35;
      assert.ok(Math.abs(middle - num(rr, 'cy')) < 0.01, lang + ' ' + id);
    }
    assert.deepEqual(copy(page.errors), [], lang);
  }
});

test('「トイレのドア」5・6: while the door is still shut with its latch bolt in, the figure is read as shut (not as starting to open)', () => {
  const READ = {
    // Pushed at the bevel by the plate, the latch bolt is pushed in; the
    // handle (after the emergency release) pulls it in.
    ja: { push: { retracted: '扉は閉まったまま、ラッチボルトが押し込まれています。', opening: 'ラッチボルトが押し込まれ、扉が開き始めています。' },
      handle: { retracted: '扉は閉まったまま、ラッチボルトが引き込まれています。', opening: 'ラッチボルトが引き込まれ、扉が開き始めています。' },
      during: '斜面が押されてラッチボルトが押し込まれ、扉はまだ閉まっています。' },
    en: { push: { retracted: 'The door is still shut, and the latch bolt is pushed in.', opening: 'The latch bolt is pushed in, and the door is starting to open.' },
      handle: { retracted: 'The door is still shut, and the latch bolt is pulled in.', opening: 'The latch bolt is pulled in, and the door is starting to open.' },
      during: 'The force on the bevel has pushed the latch bolt in, and the door is still shut.' }
  };
  for (const lang of ['ja', 'en']) {
    // The scene between: the same as the result under the figure says.
    const between = boot({ lang, hash: '#push-inswing-retracted', reduce: true });
    const desc = between.need('toilet-push-fig').querySelector('desc').textContent;
    assert.equal(desc.startsWith(READ[lang].push.retracted), true, lang + ' ' + desc);
    assert.equal(desc.includes(READ[lang].push.opening), false, lang);
    assert.equal(between.need('card-toilet-push').textContent.includes(READ[lang].during), true, lang);
    // While it moves: shut for as long as the door has not moved, opening once it has.
    for (const [start, go, id] of [['toilet-push-start', 'toilet-push-go', 'toilet-push-fig'], ['toilet-ways-start', 'toilet-ways-push', 'toilet-ways-fig'], ['toilet-ways-start', 'toilet-ways-release', 'toilet-ways-fig']]) {
      const page = boot({ lang, hash: '#' + start, reduce: false });
      const shutAt = rectOf(page.need(id).querySelector('[data-part="door"]')).y0;
      page.click(go);
      const T = READ[lang][go === 'toilet-ways-release' ? 'handle' : 'push'], other = READ[lang][go === 'toilet-ways-release' ? 'push' : 'handle'];
      const seen = { retracted: 0, opening: 0, other: 0 };
      for (let t = 0; t < 4000 && (page.pending.frames || page.pending.timers); t += 16) {
        page.tick(16);
        const svg = page.need(id), words = svg.querySelector('desc').textContent;
        const moved = Math.abs(rectOf(svg.querySelector('[data-part="door"]')).y0 - shutAt) > 0.01;
        if (words.startsWith(T.retracted)) { seen.retracted += 1; assert.equal(moved, false, lang + ' ' + go + ' at ' + t); }
        if (words.startsWith(T.opening)) { seen.opening += 1; assert.equal(moved, true, lang + ' ' + go + ' at ' + t); }
        if (words.startsWith(other.retracted) || words.startsWith(other.opening)) seen.other += 1;
      }
      assert.ok(seen.retracted > 5 && seen.opening > 5 && seen.other === 0, lang + ' ' + go + ' ' + JSON.stringify(seen));
      assert.deepEqual(copy(page.errors), [], lang + ' ' + go);
    }
  }
});

test('words put right: the plate is a strip in English (a bar is a bolt); the figures of 座学14 are read with the plate; 座学21 lists 座学12; the guards are those of front doors', () => {
  const ja = boot({ lang: 'ja', reduce: true }), en = boot({ lang: 'en', reduce: true });
  // English: “bar” is kept for the bolts.
  en.hash('#toilet');
  en.toggle('toilet-legend', true);
  const legend = en.need('toilet-legend').querySelectorAll('li').map(li => li.textContent);
  assert.ok(legend.includes('Long bright strip: the thin plate that pushes the latch bolt in along its bevel'), legend.join(' / '));
  assert.ok(legend.includes('Light bar: latch bolt'));
  for (const [scene, card] of [['theory-12', 'card-theory-12'], ['theory-14', 'card-theory-14']]) {
    en.hash('#' + scene);
    const text = en.need(card).textContent;
    assert.match(text, /long bright strip along the door edge is the thin plate that pushes the bevel/i, card);
    assert.doesNotMatch(text, /long bar/i, card);
  }
  assert.doesNotMatch(en.need('app').textContent, /(long|gray) bar/i);
  // 座学14: each figure is read with what pushes.
  for (const [page, words] of [[ja, '内開きの扉を閉めた状態です。扉の端に沿った板が、斜面を押しています。結果：'], [en, 'A closed inswing door. A thin plate along the door edge pushes the bevel. Result: ']]) {
    page.hash('#theory-14');
    for (const id of ['learn-14-fit', 'learn-14-large', 'learn-14-offset']) {
      const desc = page.need(id).querySelector('desc').textContent;
      assert.equal(desc.startsWith(words), true, id + ' ' + desc);
      assert.ok(desc.length > words.length, id);
    }
  }
  // 座学21: the closed figures of 座学12 leave the door stop out too.
  ja.hash('#theory-21');
  en.hash('#theory-21');
  assert.ok(ja.need('card-theory-21').textContent.includes('板が斜面を押す図（座学10・座学14、「トイレのドア」タブの5・6）は、ラッチボルトのまわりだけを拡大し、戸当たりを省いた。座学12の、扉を閉めた2枚の図も戸当たりを省いた（戸当たりは座学15）'));
  assert.ok(en.need('card-theory-21').textContent.includes('The drawings of a thin plate pushing the bevel (card 10, card 14, and cards 5 and 6 of the Toilet door tab) show only the area around the latch bolt, enlarged, and leave out the door stop. The two drawings of card 12 with the door closed leave out the door stop too (see card 15)'));
  // The deadlatch is a guard of front doors and the like (a toilet lock has none).
  ja.hash('#theory-10');
  en.hash('#theory-10');
  assert.ok(ja.need('card-theory-10').textContent.includes('守り方は、玄関などの錠に使われるデッドラッチ（座学11〜14）と、戸当たり（座学15）で見ます。'));
  assert.ok(en.need('card-theory-10').textContent.includes('The deadlatch, used in locks of front doors and the like (cards 11 to 14), and the door stop (card 15) show how to guard it.'));
  ja.hash('#toilet');
  en.hash('#toilet');
  assert.ok(ja.need('card-toilet-push').textContent.includes('開く向きだけでは守れません（玄関などの扉の守り方は座学11〜15）。'));
  assert.ok(en.need('card-toilet-push').textContent.includes('(for ways to protect a front door or the like, see cards 11–15 in the Learn tab).'));
  // Card 5 of the toilet door: what goes in is the latch bolt; the plate comes once the button is pressed.
  const lead = ja.need('card-toilet-push').querySelectorAll(':scope > .lead').map(p => p.textContent).join('');
  assert.ok(lead.startsWith('ラッチボルトの斜面は、扉を閉めるときに受座の舌に押される面です。内開きの扉では外側を向いています。'), lead);
  assert.ok(lead.endsWith('「斜面に沿って押し込む」のボタンを押すと、図の隙間に薄い板が入ってきて、この斜面を押します。'), lead);
  assert.ok(ja.need('toilet-push-go').textContent.includes('斜面に沿って押し込む'));
  assert.ok(en.need('card-toilet-push').querySelectorAll(':scope > .lead').map(p => p.textContent).join('').endsWith('When you press “Push in along the bevel”, a thin plate comes into the gap in the drawing and pushes this bevel.'));
  assert.ok(en.need('toilet-push-go').textContent.includes('Push in along the bevel'));
  // What the drawing of the opened door keeps simple: the latch bolt stays where it was pushed in to.
  ja.toggle('toilet-simplified', true);
  assert.ok(ja.need('toilet-simplified').textContent.includes('斜面に沿って押し込まれたラッチボルトは、扉が開いたあとも押し込まれた位置のまま描いた（実際は、押されなくなるとバネで出てくる）'));
  // The notes of the repository use the words of the figures as they are now.
  const notes = fs.readFileSync(path.join(__dirname, '..', 'CLAUDE.md'), 'utf8');
  assert.doesNotMatch(notes, /押す力と結果の札/);
  assert.deepEqual(copy(ja.errors).concat(copy(en.errors)), []);
});
