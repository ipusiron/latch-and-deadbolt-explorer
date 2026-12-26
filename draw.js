(function (root, factory) {
  'use strict';

  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.LatchDiagrams = api;
}(typeof globalThis === 'object' ? globalThis : this, function (root) {
  'use strict';

  // Small tools for drawing the figures as SVG. Every figure is built with
  // createElementNS and setAttribute: no markup strings, no CSS variables
  // in fills and strokes (so a figure can be saved as it is), and no
  // <marker> (arrows are polygons).

  const NS = 'http://www.w3.org/2000/svg';
  const FONT = "system-ui, -apple-system, 'Segoe UI', Meiryo, 'Yu Gothic', sans-serif";
  // Figures stay on white paper in both themes.
  const PAPER = '#ffffff';
  const INK = '#222a30';
  const MUTED = '#4b5a62';
  // The smallest text in a figure, in CSS px as displayed (screen), and
  // the share of the width of a printed figure (7pt on a 115mm column).
  const MIN_PX = 11;
  const PRINT_SHARE = 0.0215;

  // The kinds of line (see the legend: 図の見方（線と模様）).
  const LINE = Object.freeze({
    // The lock case: long dashes and gaps 8:5, a little heavier.
    case: Object.freeze({ dash: '8 5', width: 1.8 }),
    // Where a part was before it moved, a part turning, the path of the
    // lock edge of a door, the closed position: fine dots 2:3, thin, no fill.
    before: Object.freeze({ dash: '2 3', width: 1.2 }),
    // The center line of a spindle (3D view): a thin chain line.
    axis: Object.freeze({ dash: '12 3 2 3', width: 1 }),
    edge: 1.6, thin: 1, thick: 2.6,
    // A part drawn pale (another bolt, a part not used by the card).
    faded: Object.freeze({ fillOpacity: 0.3, width: 0.8, stroke: '#9aa3a8' })
  });

  // The marks that point at a place in a figure (ring and stopMark: where
  // something hits or stops, the tip of the guard pin, the chosen lock): a
  // red line, heavier than the lines of the parts, over a white edge on
  // both sides of it, so that it stands out from the dark plates, the bolts
  // and the hatching round it. Red on the white paper of a figure (white in
  // both themes, and with forced colors): 5.36:1. In gray (and in a printed
  // figure of one ink, where capture-figures.py --ink draws it black) the
  // weight and the white edge still set it apart. The words beside a mark
  // say what it is: the color alone never does (no color is named on the
  // screen). ring: the thick ring (ここで当たる), clearly heavier than stop:
  // the circle (ここで止まる), as the legends tell them apart; edge: the white
  // on each side of the line.
  const MARK = Object.freeze({ color: '#cf222e', ring: 4, stop: 2.8, edge: 1.6 });
  // The blue of words that say a part holds (the tag 動かない of a deadlatch
  // whose guard pin is held in): the same blue as the indicator 空き of the
  // toilet lock (toilet.js TONE.vacant). On the white of a tag 6.3:1. The
  // words say the result: the color alone never does, and no color is named
  // on the screen. In a figure of one ink (capture-figures.py --ink) the
  // words are black.
  const SAFE = '#1d5bc4';

  // Materials, shared by the 2D figures and the 3D view. gray is the
  // brightness of the base color in gray (0-255, as Pillow's convert('L')).
  // Parts that touch differ by 40 or more.
  const MATERIALS = Object.freeze({
    latch: Object.freeze({ fill: '#e2c071', edge: '#6b5020' }),     // light brass, about 193
    deadbolt: Object.freeze({ fill: '#56636b', edge: '#1f272c' }),  // dark steel, about 96
    faceplate: Object.freeze({ fill: '#8a969d', edge: INK }),       // steel, about 147
    hub: Object.freeze({ fill: '#c6cdd1', edge: INK }),             // the part with the spindle hole, about 203
    spindle: Object.freeze({ fill: '#7d878d', edge: INK }),         // spindles, about 133
    cylinder: Object.freeze({ fill: '#8f959b', edge: INK }),        // about 148
    linkage: Object.freeze({ fill: '#ffffff', edge: INK }),         // white box, thin line
    case: Object.freeze({ fill: '#ebeeef', edge: '#3c464c' }),      // pale, see-through, about 237
    pin: Object.freeze({ fill: '#535f66', edge: INK }),             // guard pin, about 92
    // The faceplate and the strike as thick dark plates (2D), about 50: 40
    // or more darker than the deadbolt, the guard pin and the latch bolt
    // that pass through them.
    plate: Object.freeze({ fill: '#2b3439', edge: INK }),
    // The thin plate that pushes on the bevel: the one part in a color of
    // its own, a bright red-purple with a darker edge of the same hue, so
    // that it reads at a glance as a thing that does not belong to the
    // lock. It is far from the brass of the latch bolt, the dark plates,
    // the white gap, the red of a mark (MARK) and the blue of SAFE, for
    // every kind of color vision. In gray about 120: 40 or more from the
    // latch bolt it meets (193), the faceplate it lies against (50) and
    // the white gap (255). On white 3.7:1, on the dark plates 3.4:1.
    push: Object.freeze({ fill: '#f0368f', edge: '#7a1245' }),
    wall: Object.freeze({ fill: '#a5abaf', edge: INK }),            // the cut wall, about 170
    door: Object.freeze({ fill: '#ffffff', edge: INK }),
    ink: Object.freeze({ fill: INK, edge: INK })                    // springs, edges, center lines, about 40
  });

  let sequence = 0;
  function n(value) { return Number(Number(value).toFixed(2)) + 0; }
  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
  function el(parent, tag, attrs, content) {
    const node = root.document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (name) {
      const value = attrs[name];
      if (value !== undefined && value !== null && value !== false) node.setAttribute(name, String(value));
    });
    if (content !== undefined && content !== null) node.textContent = String(content);
    if (parent) parent.appendChild(node);
    return node;
  }
  function g(parent, attrs) { return el(parent, 'g', attrs); }
  function points(list) { return list.map(function (p) { return n(p[0]) + ',' + n(p[1]); }).join(' '); }
  function line(parent, x1, y1, x2, y2, extra) {
    return el(parent, 'line', Object.assign({ x1: n(x1), y1: n(y1), x2: n(x2), y2: n(y2), stroke: INK, 'stroke-width': LINE.edge }, extra));
  }
  function rect(parent, x, y, w, h, extra) {
    return el(parent, 'rect', Object.assign({ x: n(x), y: n(y), width: n(w), height: n(h), fill: PAPER, stroke: INK, 'stroke-width': LINE.edge }, extra));
  }
  function path(parent, d, extra) {
    return el(parent, 'path', Object.assign({ d: d, fill: 'none', stroke: INK, 'stroke-width': LINE.edge, 'stroke-linejoin': 'round' }, extra));
  }
  function circle(parent, x, y, r, extra) {
    return el(parent, 'circle', Object.assign({ cx: n(x), cy: n(y), r: n(r), fill: PAPER, stroke: INK, 'stroke-width': LINE.edge }, extra));
  }
  function text(parent, x, y, content, extra) {
    return el(parent, 'text', Object.assign({ x: n(x), y: n(y), fill: INK, 'font-size': 16, 'font-weight': 700 }, extra), content);
  }
  // White edging under a text, so that it reads over lines and patterns.
  function haloText(parent, x, y, content, extra) {
    return text(parent, x, y, content, Object.assign({ stroke: PAPER, 'stroke-width': 4, 'stroke-linejoin': 'round', 'paint-order': 'stroke' }, extra));
  }

  // Start a figure: clear it, set its viewBox, its name and its
  // description (read aloud), and lay white paper. keep: nodes to leave in
  // place (they keep their listeners, pointer capture and focus).
  function reset(svg, opts) {
    const o = opts || {};
    if (!(o.w > 0 && o.h > 0)) throw new RangeError('A figure needs a width and a height.');
    const kept = [].concat(o.keep || []).filter(Boolean);
    if (kept.length) Array.from(svg.childNodes).forEach(function (node) { if (kept.indexOf(node) < 0) node.remove(); });
    else svg.replaceChildren();
    const base = svg.getAttribute('id') || ('figure-' + (++sequence));
    svg.setAttribute('viewBox', '0 0 ' + o.w + ' ' + o.h);
    svg.setAttribute('role', 'img');
    svg.setAttribute('font-family', FONT);
    // The name, the description and the paper go before the kept nodes.
    const first = svg.firstChild || null;
    svg.insertBefore(el(null, 'title', { id: base + '-title' }, o.title || ''), first);
    svg.setAttribute('aria-labelledby', base + '-title');
    if (o.desc) {
      svg.insertBefore(el(null, 'desc', { id: base + '-desc' }, o.desc), first);
      svg.setAttribute('aria-describedby', base + '-desc');
    } else svg.removeAttribute('aria-describedby');
    svg.insertBefore(el(null, 'rect', { width: o.w, height: o.h, fill: PAPER, 'data-part': 'paper' }), first);
    return svg;
  }
  // Change the name and the description of a drawn figure (no redraw).
  function describe(svg, title, desc) {
    const base = svg.getAttribute('id') || 'figure';
    const t = svg.querySelector('title');
    if (t) t.textContent = title || '';
    let d = svg.querySelector('desc');
    if (desc) {
      if (!d) { d = el(null, 'desc', { id: base + '-desc' }); svg.insertBefore(d, t ? t.nextSibling : svg.firstChild); }
      d.textContent = desc;
      svg.setAttribute('aria-describedby', base + '-desc');
    }
  }

  // The <defs> of a figure, made once.
  function defs(svg) {
    let node = svg.querySelector('defs');
    if (!node) {
      node = el(null, 'defs', {});
      const paper = svg.querySelector('[data-part="paper"]');
      svg.insertBefore(node, paper ? paper : svg.firstChild);
    }
    return node;
  }
  // Patterns (the ids start with the id of the figure, so two figures on
  // the page never share an id). The dots of a bevel have no background:
  // fill the material first, then the dots on top.
  const PATTERNS = Object.freeze({
    // 45-degree lines: the frame.
    hatch: Object.freeze({ size: 8, draw: function (p) { el(p, 'rect', { width: 8, height: 8, fill: PAPER }); el(p, 'path', { d: 'M -1 9 L 9 -1 M -1 1 L 1 -1 M 7 9 L 9 7', stroke: '#4f5b62', 'stroke-width': 1.1 }); } }),
    // Closer and darker 45-degree lines: the door stop (it stands out from
    // the frame it is part of, also in black and white).
    stop: Object.freeze({ size: 4, draw: function (p) { el(p, 'rect', { width: 4, height: 4, fill: PAPER }); el(p, 'path', { d: 'M -1 5 L 5 -1 M -1 1 L 1 -1 M 3 5 L 5 3', stroke: '#2b353b', 'stroke-width': 1.25 }); } }),
    // Fine lines along the face of the door: the door in a section.
    wood: Object.freeze({ size: 5, draw: function (p) { el(p, 'rect', { width: 5, height: 5, fill: PAPER }); el(p, 'path', { d: 'M 0 2.5 H 5', stroke: '#8d969b', 'stroke-width': 0.8 }); } }),
    // Upright grain: the face of a door seen from the front.
    grain: Object.freeze({ size: 7, draw: function (p) { el(p, 'rect', { width: 7, height: 7, fill: '#fbfbf8' }); el(p, 'path', { d: 'M 3.5 0 V 7', stroke: '#dcdcd2', 'stroke-width': 0.8 }); } }),
    // Small dots: the bevel of a latch bolt.
    dots: Object.freeze({ size: 8, draw: function (p) { el(p, 'circle', { cx: 4, cy: 4, r: 1.6, fill: INK }); } }),
    // A fine mesh: where a spindle is cut in a section.
    mesh: Object.freeze({ size: 4, draw: function (p) { el(p, 'rect', { width: 4, height: 4, fill: '#ffffff' }); el(p, 'path', { d: 'M 0 0 L 4 4 M 4 0 L 0 4', stroke: '#56636b', 'stroke-width': 0.6 }); } })
  });
  function pattern(svg, kind) {
    const def = PATTERNS[kind];
    if (!def) throw new RangeError('Unknown pattern: ' + kind);
    const base = svg.getAttribute('id') || 'figure';
    const id = base + '-pattern-' + kind;
    const found = svg.querySelector('[id="' + id + '"]');
    if (!found) {
      const p = el(defs(svg), 'pattern', { id: id, patternUnits: 'userSpaceOnUse', width: def.size, height: def.size, 'data-pattern': kind });
      def.draw(p);
    }
    return 'url(#' + id + ')';
  }

  // Metal finishes (gradients) for the front views and the 3D view. The
  // printed 2D figures use flat fills (MATERIALS) instead.
  function finishes(svg) {
    const d = defs(svg);
    const base = (svg.getAttribute('id') || 'figure') + '-finish-';
    function ramp(name, colors, diagonal) {
      const id = base + name;
      if (!svg.querySelector('[id="' + id + '"]')) {
        const grad = el(d, 'linearGradient', { id: id, x1: 0, y1: 0, x2: diagonal ? 1 : 0, y2: 1 });
        colors.forEach(function (color, i) { el(grad, 'stop', { offset: n(i / (colors.length - 1)), 'stop-color': '#' + color }); });
      }
      return 'url(#' + id + ')';
    }
    return {
      steel: ramp('steel', ['435766', '92a4ac', 'f7faf5', 'b7c7cf', '657d8b', '405665', '2a404e', '84979d']),
      face: ramp('face', ['52696f', 'd4dbd8', 'fcfbef', 'afc0c6', '647982', 'd8dcd3'], true),
      brass: ramp('brass', ['6a4c2d', 'd39a49', 'fff4bc', 'e7bc68', 'b37638', '714427', 'c08a3c']),
      black: ramp('black', ['0d1a23', '42525a', '24353e', '15212c', '07121a', '263b48']),
      hollow: ramp('inside', ['06131e', '142831', '263b47', '54636a', '192b33']),
      shadow: ramp('shadow', ['e3eaeb', 'f7f9f8', 'ffffff'], true)
    };
  }
  function metalPath(parent, d, fill, stroke, width) {
    return el(parent, 'path', { d: d, fill: fill, stroke: stroke || INK, 'stroke-width': width || 1.4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
  }
  function oval(parent, x, y, rx, ry, fill, stroke, width) {
    return el(parent, 'ellipse', { cx: n(x), cy: n(y), rx: n(rx), ry: n(ry), fill: fill, stroke: stroke || INK, 'stroke-width': width || 1.4 });
  }
  // A thin light line on metal (the only highlight the printed figures use).
  function shine(parent, d, color, width) { return metalPath(parent, d, 'none', color || PAPER, width || 1); }

  // ---- Arrows: polygons only.

  // A straight arrow from (x1, y1) to the tip (x2, y2). The force arrow is
  // thick and black; o.thin gives the small arrow of a linkage.
  function arrow(parent, x1, y1, x2, y2, o) {
    const opt = Object.assign({ width: 6, head: 14, headWidth: 17, fill: '#111111' }, o && o.thin ? { width: 2, head: 7, headWidth: 7, fill: INK } : {}, o || {});
    const len = Math.hypot(x2 - x1, y2 - y1);
    if (!(len > 0)) throw new RangeError('An arrow needs a length.');
    const ux = (x2 - x1) / len, uy = (y2 - y1) / len, vx = -uy, vy = ux;
    const head = Math.min(opt.head, len * 0.6);
    const bx = x2 - ux * head, by = y2 - uy * head;
    const w = opt.width / 2, hw = opt.headWidth / 2;
    const pts = [[x1 + vx * w, y1 + vy * w], [bx + vx * w, by + vy * w], [bx + vx * hw, by + vy * hw], [x2, y2],
      [bx - vx * hw, by - vy * hw], [bx - vx * w, by - vy * w], [x1 - vx * w, y1 - vy * w]];
    return el(parent, 'polygon', { points: points(pts), fill: opt.fill, stroke: opt.stroke || 'none', 'stroke-width': opt.stroke ? 1 : undefined, 'stroke-linejoin': 'round', 'data-part': opt.part });
  }
  // A head alone (for the end of an arc): tip at (x, y), pointing along
  // the angle in degrees (0 = right, 90 = down).
  function head(parent, x, y, degrees, o) {
    const opt = Object.assign({ length: 12, width: 12, fill: INK }, o || {});
    const a = degrees * Math.PI / 180, ux = Math.cos(a), uy = Math.sin(a), vx = -uy, vy = ux;
    const bx = x - ux * opt.length, by = y - uy * opt.length;
    return el(parent, 'polygon', { points: points([[x, y], [bx + vx * opt.width / 2, by + vy * opt.width / 2], [bx - vx * opt.width / 2, by - vy * opt.width / 2]]), fill: opt.fill, 'data-part': opt.part });
  }
  // The path of an arc round (cx, cy) from angle a0 to a1 (degrees, SVG
  // angles: 0 = right, 90 = down).
  function arcPath(cx, cy, r, a0, a1) {
    const p = function (a) { const t = a * Math.PI / 180; return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; };
    const s = p(a0), e = p(a1), large = Math.abs(a1 - a0) > 180 ? 1 : 0, sweep = a1 > a0 ? 1 : 0;
    return 'M ' + n(s[0]) + ' ' + n(s[1]) + ' A ' + n(r) + ' ' + n(r) + ' 0 ' + large + ' ' + sweep + ' ' + n(e[0]) + ' ' + n(e[1]);
  }
  // An arc with a head at its end (the direction a door opens, a hook
  // turning). The tip of the head is the point of the circle at a1. The
  // middle of the base of the head is on the circle too, the length of the
  // head back from the tip (a chord), and the head points from there to the
  // tip; the arc stops at the base. So the arc runs into the middle of the
  // base and no line sticks out at the tip, however small the circle. A
  // head too long for its circle (more than a quarter of it) or for its arc
  // (more than half of it) is made shorter.
  function arcArrow(parent, cx, cy, r, a0, a1, o) {
    if (!(r > 0) || !(Math.abs(a1 - a0) > 0)) throw new RangeError('An arc arrow needs a radius and a turn.');
    const opt = Object.assign({ dotted: false, width: LINE.thin * 1.4 }, o || {});
    const at = function (a) { const t = a * Math.PI / 180; return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; };
    const length = opt.headLength || 11;
    const back = Math.min(2 * Math.asin(Math.min(1, length / (2 * r))) * 180 / Math.PI, 90, Math.abs(a1 - a0) / 2);
    const base = a1 - (a1 > a0 ? back : -back), tip = at(a1), foot = at(base);
    const group = g(parent, { 'data-part': opt.part });
    path(group, arcPath(cx, cy, r, a0, base), { 'stroke-width': opt.width, 'stroke-dasharray': opt.dotted ? LINE.before.dash : undefined });
    head(group, tip[0], tip[1], Math.atan2(tip[1] - foot[1], tip[0] - foot[0]) * 180 / Math.PI,
      { length: Math.hypot(tip[0] - foot[0], tip[1] - foot[1]), width: opt.headWidth || 11 });
    return group;
  }

  // ---- Names, tags and marks.

  // A rough width of a text, for laying out names.
  function measure(content, size) {
    let w = 0;
    for (const ch of String(content)) w += /[\u3000-\u9fff\uff00-\uffef]/.test(ch) ? 1 : 0.58;
    return w * (size || 16);
  }
  // A name with a leader line: white edging (4) under a dark line (1.6),
  // a dot on the part, the text with a white halo. to: the point on the
  // part; from: where the line starts (by default the text position).
  // o.dot === false: no dot at the end of the leader (a leader that ends on
  // a ring of its own, so that the ring stays the one circle there). Its
  // white edging (with its round end) then stops where the white edge of
  // the ring starts (MARK), so that it cuts no gap in the red line; the
  // dark line goes on to the middle of the ring's line.
  // o.ink: a softer color for the line, the dot and the text (a name the
  // figure plays down, as a lock not chosen).
  function label(parent, o) {
    const size = o.size || 16, ink = o.ink || INK;
    const group = g(parent, { 'data-part': o.part ? o.part + '-label' : undefined, 'data-name': o.part });
    if (o.to) {
      const from = o.from || [o.x, o.y - size * 0.35];
      // back: from the middle of the ring's line to where the white edging
      // ends (the edge of the ring, then the round end of the edging, 2).
      const len = Math.hypot(o.to[0] - from[0], o.to[1] - from[1]), back = MARK.ring / 2 + MARK.edge + 2;
      const end = o.dot === false && len > back + 1 ? [o.to[0] - (o.to[0] - from[0]) * back / len, o.to[1] - (o.to[1] - from[1]) * back / len] : o.to;
      line(group, from[0], from[1], end[0], end[1], { stroke: PAPER, 'stroke-width': 4, 'stroke-linecap': 'round' });
      line(group, from[0], from[1], o.to[0], o.to[1], { stroke: ink, 'stroke-width': 1.6, 'stroke-linecap': 'round' });
      if (o.dot !== false) circle(group, o.to[0], o.to[1], 3, { fill: ink, stroke: PAPER, 'stroke-width': 1.2 });
    }
    haloText(group, o.x, o.y, o.text, { 'font-size': size, 'text-anchor': o.anchor || 'start', fill: o.fill || ink, 'font-weight': o.weight || 700 });
    return group;
  }
  // A tag in a figure (札): a boxed text. o.inverse draws white on black
  // (a chosen name).
  function tag(parent, x, y, content, o) {
    const opt = Object.assign({ size: 15, anchor: 'middle', inverse: false, pad: 6 }, o || {});
    const w = measure(content, opt.size) + opt.pad * 2, h = opt.size + opt.pad * 1.4;
    const left = opt.anchor === 'start' ? x : opt.anchor === 'end' ? x - w : x - w / 2;
    const group = g(parent, { 'data-part': opt.part, 'data-tag': 'true' });
    rect(group, left, y - h / 2, w, h, { rx: 4, fill: opt.inverse ? INK : PAPER, stroke: INK, 'stroke-width': 1.5 });
    text(group, left + w / 2, y + opt.size * 0.36, content, { 'font-size': opt.size, 'text-anchor': 'middle', fill: opt.inverse ? PAPER : INK });
    return group;
  }
  // A numbered circle; selected ones are white on black.
  function badge(parent, x, y, num, o) {
    const opt = Object.assign({ r: 12, size: 12, selected: false }, o || {});
    const group = g(parent, { 'data-part': opt.part, 'data-badge': String(num), 'data-selected': opt.selected ? 'true' : 'false' });
    circle(group, x, y, opt.r, { fill: opt.selected ? INK : PAPER, stroke: INK, 'stroke-width': 1.6 });
    text(group, x, y + opt.size * 0.36, String(num), { 'font-size': opt.size, 'text-anchor': 'middle', fill: opt.selected ? PAPER : INK });
    return group;
  }
  // A mark (MARK): first its white edge (data-mark="edge"), then the red
  // line on it (data-mark="attention"), which takes the other attributes
  // of o (data-part, class) and is returned. A caller can make the line
  // heavier with o['stroke-width'], never lighter, and its color and its
  // fill stay those of a mark. A mark takes no pointer: a press on it goes
  // to what is under it (the door that is dragged in card 3 of ドアまわり).
  function mark(parent, x, y, r, weight, o) {
    const opt = Object.assign({}, o || {});
    const width = Math.max(weight, Number(opt['stroke-width']) || 0);
    delete opt['stroke-width']; delete opt.stroke; delete opt.fill;
    el(parent, 'circle', { cx: n(x), cy: n(y), r: n(r), fill: 'none', stroke: PAPER, 'stroke-width': n(width + 2 * MARK.edge), 'pointer-events': 'none', 'data-mark': 'edge' });
    return el(parent, 'circle', Object.assign({ cx: n(x), cy: n(y), r: n(r), fill: 'none', stroke: MARK.color, 'stroke-width': n(width), 'pointer-events': 'none', 'data-mark': 'attention' }, opt));
  }
  // A thick ring where something hits (E2: where the door meets the stop),
  // or round a place to look at (the tip of the guard pin, the chosen lock).
  function ring(parent, x, y, r, o) { return mark(parent, x, y, r, MARK.ring, o); }
  // A circle where something stops (ここで止まる).
  function stopMark(parent, x, y, r, o) { return mark(parent, x, y, r, MARK.stop, o); }
  // The mark you drag: a small filled dot in a thin ring, with a larger
  // invisible circle that takes the pointer.
  function dragMark(parent, x, y, o) {
    const opt = Object.assign({ r: 6.6, hit: 28 }, o || {});
    const group = g(parent, { 'data-part': opt.part || 'drag-mark' });
    circle(group, x, y, opt.hit, { fill: 'none', stroke: 'none', 'pointer-events': 'all', 'data-hit': 'true' });
    circle(group, x, y, opt.r * 1.7, { fill: 'none', stroke: INK, 'stroke-width': 1, 'data-part': 'drag-ring' });
    circle(group, x, y, opt.r, { fill: INK, stroke: 'none' });
    return group;
  }
  // The viewer (見る人): a simple figure of a person, its head and its
  // shoulders, as a line drawing (white inside, a dark outline), so that it
  // reads as a person at a glance. It stands upright whichever way the
  // person looks, as a sign; the figure that uses it shows the way (the
  // line of sight of 座学15, the words under it in the plans of the
  // handing). (x, y) is the middle of the figure; at scale 1 it is 28
  // units wide and 24 high (VIEWER), the head above the middle and the
  // shoulders below it, a little apart. o.facing is not used.
  const VIEWER = Object.freeze({ w: 28, h: 24, head: 6, gap: 2 });
  function viewer(parent, x, y, o) {
    const opt = Object.assign({ scale: 1 }, o || {});
    const s = opt.scale, half = VIEWER.w / 2 * s, top = y + VIEWER.gap * s, bottom = y + VIEWER.h / 2 * s;
    const group = g(parent, { 'data-part': opt.part || 'viewer' });
    // The shoulders: straight sides, a rounded top, cut off level below.
    path(group, 'M ' + n(x - half) + ' ' + n(bottom) + ' V ' + n(top + 6 * s) +
      ' C ' + n(x - half) + ' ' + n(top + 2.5 * s) + ' ' + n(x - 9 * s) + ' ' + n(top) + ' ' + n(x) + ' ' + n(top) +
      ' C ' + n(x + 9 * s) + ' ' + n(top) + ' ' + n(x + half) + ' ' + n(top + 2.5 * s) + ' ' + n(x + half) + ' ' + n(top + 6 * s) +
      ' V ' + n(bottom) + ' Z', { fill: PAPER, 'stroke-width': 2, 'data-part': 'viewer-shoulders' });
    // The head, round, above them.
    circle(group, x, y - VIEWER.head * s, VIEWER.head * s, { 'stroke-width': 2, 'data-part': 'viewer-head' });
    return group;
  }
  // A coil spring drawn as a zigzag from p1 to p2.
  function spring(parent, x1, y1, x2, y2, o) {
    const opt = Object.assign({ coils: 6, half: 5, width: 1.6 }, o || {});
    const len = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / len, uy = (y2 - y1) / len, vx = -uy, vy = ux;
    const pts = [[x1, y1]];
    const turns = opt.coils * 2;
    for (let i = 1; i < turns; i += 1) {
      const t = i / turns, side = i % 2 ? opt.half : -opt.half;
      pts.push([x1 + ux * len * t + vx * side, y1 + uy * len * t + vy * side]);
    }
    pts.push([x2, y2]);
    return el(parent, 'polyline', { points: points(pts), fill: 'none', stroke: INK, 'stroke-width': opt.width, 'stroke-linejoin': 'round', 'data-part': opt.part });
  }

  // A figure that is not drawn yet.
  function placeholder(svg, o) {
    const opt = Object.assign({ w: 360, h: 240, lang: 'ja' }, o || {});
    reset(svg, { w: opt.w, h: opt.h, title: opt.title || (opt.lang === 'en' ? 'Figure in preparation' : '準備中の図') });
    rect(svg, 8, 8, opt.w - 16, opt.h - 16, { fill: 'none', 'stroke-dasharray': LINE.before.dash, 'data-part': 'placeholder' });
    text(svg, opt.w / 2, opt.h / 2 + 8, opt.lang === 'en' ? 'In preparation' : '準備中', { 'text-anchor': 'middle', 'font-size': Math.round(opt.w / 18), fill: MUTED });
    return svg;
  }

  // ---- Numbers for checking.

  // Units of the viewBox for px on screen: a text of size units is
  // units * shownWidth / viewBoxWidth px.
  function unitsFor(px, viewBoxWidth, shownWidth) { return px * viewBoxWidth / shownWidth; }
  function pxFor(units, viewBoxWidth, shownWidth) { return units * shownWidth / viewBoxWidth; }
  // Brightness in gray, 0-255 (ITU-R 601: 0.299 R + 0.587 G + 0.114 B).
  function rgb(hex) {
    const h = String(hex).replace('#', '');
    const full = h.length === 3 ? h.split('').map(function (c) { return c + c; }).join('') : h;
    if (!/^[0-9a-fA-F]{6}$/.test(full)) throw new RangeError('Not a color: ' + hex);
    return [0, 2, 4].map(function (i) { return parseInt(full.slice(i, i + 2), 16); });
  }
  function luma(hex) { const c = rgb(hex); return 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]; }
  // A lighter (f > 1) or darker (f < 1) shade of a color.
  function shade(hex, f) {
    return '#' + rgb(hex).map(function (v) { return clamp(Math.round(v * f), 0, 255).toString(16).padStart(2, '0'); }).join('');
  }

  return Object.freeze({
    NS: NS, FONT: FONT, PAPER: PAPER, INK: INK, MUTED: MUTED, MIN_PX: MIN_PX, PRINT_SHARE: PRINT_SHARE,
    LINE: LINE, MATERIALS: MATERIALS, MARK: MARK, SAFE: SAFE, PATTERNS: Object.freeze(Object.keys(PATTERNS)),
    n: n, clamp: clamp, el: el, g: g, points: points, line: line, rect: rect, path: path, circle: circle,
    text: text, haloText: haloText, reset: reset, describe: describe, defs: defs, pattern: pattern,
    finishes: finishes, metalPath: metalPath, oval: oval, shine: shine,
    arrow: arrow, head: head, arcPath: arcPath, arcArrow: arcArrow,
    measure: measure, label: label, tag: tag, badge: badge, ring: ring, stopMark: stopMark, dragMark: dragMark,
    viewer: viewer, spring: spring, placeholder: placeholder,
    unitsFor: unitsFor, pxFor: pxFor, rgb: rgb, luma: luma, shade: shade
  });
}));
