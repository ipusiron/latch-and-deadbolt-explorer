"""Write the figures of chosen scenes as files for print.

python -X utf8 -B scripts/capture-figures.py --out DIR --scenes NAME [NAME ...]
    [--width 480|600] [--scale 3] [--lang ja|en] [--figure fig-NAME]
    [--no-title] [--ink] [--plain] [--min-line MM] [--figure-only] [--url URL]

For each scene the page opens at index.html?lang=<lang>#<scene> in Chromium,
in the light theme, with reduced motion. The focus is taken off the page
first (a scene of the Learn tab gives its figure the focus, and its frame
would show a thick line). Then the script writes:

  <scene>_<lang>_<width>_light.png       the figure only (device scale --scale)
  <scene>_<lang>_<width>_light_gray.png  the same in gray (Pillow convert('L'))
  <scene>_<lang>_<width>_light.svg       the figure as SVG, with the computed
                                         fill and stroke (no CSS variables)
  <scene>_<lang>_<width>_light_card.png  the whole card (or fold), and its
  <scene>_<lang>_<width>_light_card_gray.png  gray copy (not with --figure-only)
  <scene>_<lang>_<width>_light_title.txt the titles of the two figures of a
                                         hook bolt card, which are not drawn
                                         in the figures (one a line, from the
                                         top; not with --no-title)
  <scene>_<lang>_<width>_light_state.txt the tags of the state that the card
                                         shows under its figure, outside it
                                         (for example 仮締まり（アンロック状態）;
                                         one a line; only when there is one)

The figure is the figure the scene points to (the Learn tab), or every
figure of the card: a pair of figures, a grid, or the frames of one card,
taken together. --figure takes one figure by its data-figure name instead
(one figure of a grid, or the section without the strip above it); its
name is added to the file names.

--width: 480, or 600 for a grid of figures and for a pair (two columns of
a grid from 540px). Without it the script chooses so.
--no-title: leave out the titles drawn in a figure (data-part title and
handing-title), and write no title file.
--ink: draw thin gray lines (and the dark ink of lines and words) in pure
black, for one-colour print. Light gray lines get thinner by how light they
were, so that a pattern keeps about the same tone (never under 0.3 units).
The marks (the red rings and circles, data-mark="attention") turn black,
as heavy, on their white edge. The blue words of a tag (data-tone="safe")
turn black too. The thin plate in the gap keeps its fill (a gray tone in
one ink); its edge, and the fine dots where it was, turn black.
Only the figures of the scene change: in the PNG of the whole card
(_card.png), any other figure of the card stays as the page draws it.
--plain: take off the rounded frame of each figure (its corners too, and
the frame round a strip and a section drawn together, with the line between
them) and the background between the figures of a grid or a pair.
--min-line MM: draw every line thinner than MM millimetres (on a figure 115
mm wide) at MM, for a printer that asks for a smallest line. Without it the
figures keep their lines as the page draws them.
Options that change a figure add _ink, _plain and _line<MM>mm to the file
names.

When the three figures of card 14 of the Learn tab are taken one by one
(--figure), keep the tags drawn in each figure (穴が広い, ガードピンの側へ
ずれた): they say what differs between the three, so a crop must not cut
them off.

A scene of a fold opens that fold, and the fold is taken as it is: the
scenes ending in -legend-fold take the legend (lines and patterns) of a tab.

manifest.json in DIR records, for each scene, the time of the capture
(Japan time), the options, the smallest text of the figure (px on the
screen, and pt at 115 mm wide), the thinnest line of the figure (px on the
screen, and mm at 115 mm wide), the height of the figure at 115 mm wide
(mm; taller_than_140mm is true over 140 mm), the public address of the
scene (written down only; the script never opens it), and the SHA-256 of
each file; and the SHA-256 of the files the page is made of. The warnings
of a scene (in the language of the capture) say what to look at before
print: a height over 140 mm, and a thinnest line under 0.1 mm, with the
hint to use --min-line 0.1. They change neither the figure nor the exit
code. The whole card is cut from the whole page at the frame of the card,
as the figure is, so a card no taller than the window is taken down to its
bottom border too. Both clips are widened to whole pixels (a clip with
fractions lost the bottom line of a frame). When the border of the card is
not in the last rows of its picture, the scene gets an entry in errors and
the script ends with exit code 1.
The script needs an existing Python Playwright installation (with
Chromium) and Pillow; it installs nothing and allows no request outside the
local files.
"""
from argparse import ArgumentParser
from datetime import datetime, timedelta, timezone
import hashlib
import json
import math
from pathlib import Path
import re
from urllib.parse import urlsplit

from PIL import Image
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parent.parent
JST = timezone(timedelta(hours=9))
PRINT_MM = 115
# At 115 mm wide: a figure taller than TALL_MM is marked, and a line thinner
# than THIN_MM gets a warning (the figure is drawn as before; --min-line
# draws thin lines thicker only when it is given).
TALL_MM = 140
THIN_MM = 0.1
PT_MM = 25.4 / 72
PUBLIC = 'https://ipusiron.github.io/latch-and-deadbolt-explorer/'

# What the figure of the scene is, from the element that has the focus
# (set by the page when it opens a scene) and the mark of a scene target.
FIND = r"""(figure) => {
  const mark = document.querySelector('.is-scene-target');
  const focus = document.activeElement;
  const from = (mark && mark.closest('.card, details')) ? mark : focus;
  // A fold the scene opens (its summary has the focus) is the holder, even
  // inside a card (the table at the end of card 1 of the Toilet door tab).
  const fold = focus && focus.localName === 'summary' ? focus.closest('details') : null;
  const holder = fold || (from && from.closest ? (from.closest('.card') || from.closest('details')) : null);
  if (!holder) return { error: 'no card for this scene' };
  let parts = [];
  if (figure) {
    const svg = document.querySelector('svg[data-figure="' + CSS.escape(figure) + '"]');
    if (!svg) return { error: 'no figure named ' + figure };
    parts = [svg.closest('.stage') || svg];
  } else if (mark && /^card-theory-/.test(holder.id)) {
    // The Learn tab: the figure (or the grid) the scene points to.
    parts = [mark.localName === 'svg' ? (mark.closest('.stage') || mark) : mark];
  } else {
    const all = [...holder.querySelectorAll('.pair, .stage-grid, .stage')];
    parts = all.filter(el => !all.some(other => other !== el && other.contains(el)));
  }
  if (!parts.length) parts = [holder];
  parts.forEach((el, i) => el.setAttribute('data-capture', String(i)));
  holder.setAttribute('data-capture-holder', 'true');
  const wide = parts.some(el => el.matches('.pair') || el.querySelector('.pair') ||
    [...el.querySelectorAll('.stage-grid')].concat(el.matches('.stage-grid') ? [el] : []).some(g => g.querySelectorAll('.stage').length > 1));
  return { holder: holder.id || holder.localName, count: parts.length, wide: wide };
}"""

# The box of the parts together, in page coordinates (for a clip).
BOX = r"""() => {
  const parts = [...document.querySelectorAll('[data-capture]')];
  const boxes = parts.map(el => el.getBoundingClientRect());
  const left = Math.min(...boxes.map(b => b.left)), top = Math.min(...boxes.map(b => b.top));
  const right = Math.max(...boxes.map(b => b.right)), bottom = Math.max(...boxes.map(b => b.bottom));
  return { x: left + window.scrollX, y: top + window.scrollY, width: right - left, height: bottom - top };
}"""

# The box of the whole card (or fold) in page coordinates (for a clip), with
# the color and the rounded corner of its bottom border (null without one).
# The card is cut from the whole page, as the figure is: a shot of the element
# draws only the window when the element is no taller than the window, and a
# card scrolled into view keeps its top 60px down (scroll-padding-top), so the
# bottom of a card 840 to 900px tall was left out.
HOLDER = r"""() => {
  const holder = document.querySelector('[data-capture-holder]');
  const b = holder.getBoundingClientRect(), style = getComputedStyle(holder);
  const line = parseFloat(style.borderBottomWidth) > 0 && style.borderBottomStyle !== 'none';
  return { clip: { x: b.left + window.scrollX, y: b.top + window.scrollY, width: b.width, height: b.height },
           border: line ? style.borderBottomColor : null, corner: parseFloat(style.borderBottomLeftRadius) || 0 };
}"""

# Changes before the shot: the tabs leave the top of the page, the focus
# goes away, the round number of a card loses the underline of its link
# (as in print), and the options take effect. Returns the titles of the pair.
PREPARE = r"""(o) => {
  document.querySelector('.tabs').style.position = 'static';
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  document.querySelectorAll('.num-link .num').forEach(n => { n.style.textDecoration = 'none'; });
  const parts = [...document.querySelectorAll('[data-capture]')];
  const svgs = parts.flatMap(el => el.localName === 'svg' ? [el] : [...el.querySelectorAll('svg')]);
  const titles = parts.flatMap(el => [...el.querySelectorAll('.pair-title')]).map(t => t.textContent.trim());
  if (o.figureOnly) parts.forEach(el => el.querySelectorAll('.pair-title').forEach(t => { t.style.display = 'none'; }));
  if (o.noTitle) svgs.forEach(svg => svg.querySelectorAll('[data-part="title"], [data-part="handing-title"]').forEach(t => { t.style.display = 'none'; }));
  if (o.plain) {
    const holder = document.querySelector('[data-capture-holder]');
    parts.forEach(el => {
      const frames = [...el.querySelectorAll('.stage')].concat(el.matches('.stage') ? [el] : []);
      frames.forEach(f => { f.style.border = '0'; f.style.borderRadius = '0'; });
      [el].concat([...el.querySelectorAll('.stage-grid, .pair, .pair-item')]).forEach(g => { g.style.background = '#ffffff'; });
      // The frame round a strip and a section drawn together (its rounded
      // corners show inside the box), and the line between them.
      for (let up = el.parentElement; up && up !== holder; up = up.parentElement) { up.style.border = '0'; up.style.borderRadius = '0'; }
      [el].concat([...el.querySelectorAll('div')]).forEach(d => { d.style.border = '0'; d.style.borderRadius = '0'; });
    });
  }
  const holderNode = document.querySelector('[data-capture-holder]');
  const states = holderNode ? [...holderNode.querySelectorAll('.result-live .tag')].map(t => t.textContent.trim()).filter(Boolean) : [];
  let changed = 0;
  if (o.ink) {
    // A paint with no color at all (transparent, as the band that takes the
    // drag in card 3 of the Door and frame tab) is left as it is: read as
    // black, it covered the door and its ring with a black box.
    const rgb = value => {
      const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/.exec(value || '');
      return m && !(m[4] !== undefined && +m[4] === 0) ? [+m[1], +m[2], +m[3]] : null;
    };
    const gray = c => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
    const chroma = c => Math.max(...c) - Math.min(...c);
    for (const svg of svgs) for (const el of svg.querySelectorAll('*')) {
      const style = getComputedStyle(el), stroke = rgb(style.stroke);
      if (stroke && chroma(stroke) <= 40 && gray(stroke) < 237) {
        const width = parseFloat(el.getAttribute('stroke-width') || style.strokeWidth) || 1, level = gray(stroke);
        el.setAttribute('stroke', '#000000');
        if (level >= 90 && width <= 1.6) el.setAttribute('stroke-width', String(+Math.max(0.3, Math.min(width, width * (1 - level / 255))).toFixed(2)));
        changed += 1;
      }
      const fill = rgb(style.fill);
      const word = el.localName === 'text' || el.localName === 'tspan';
      if (fill && chroma(fill) <= 40 && gray(fill) < (word ? 120 : 45)) { el.setAttribute('fill', '#000000'); changed += 1; }
    }
    // The marks (the red ring or circle of ここで当たる, ここで止まる and the
    // like, draw.js MARK): black, as heavy, on their white edge.
    for (const svg of svgs) for (const el of svg.querySelectorAll('[data-mark="attention"]')) { el.setAttribute('stroke', '#000000'); changed += 1; }
    // The blue words of a tag (section.js tone 'safe', draw.js SAFE): black,
    // as the red marks are. The words say the result without the color.
    for (const svg of svgs) for (const el of svg.querySelectorAll('[data-tone="safe"] text, [data-tone="safe"] tspan')) { el.setAttribute('fill', '#000000'); changed += 1; }
    // The thin plate in the gap (draw.js MATERIALS.push) keeps its fill, a
    // gray tone in one ink; its colored edge, and the fine dots where it
    // was once the door has opened, are lines: black.
    for (const svg of svgs) for (const el of svg.querySelectorAll('[data-part="force-plate"], [data-part="force-before"]')) { el.setAttribute('stroke', '#000000'); changed += 1; }
  }
  return { titles: titles, changed: changed, states: states };
}"""

# The thinnest line of the figure (px on the screen, from the stroke width
# and the scale of its figure), after the options. Lines of patterns count
# at the scale of their figure; white edges and halos do not (they are not
# printed). minPx: first draw every line thinner than that at that width.
LINES = r"""(minPx) => {
  const rgb = value => { const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)/.exec(value || ''); return m ? [+m[1], +m[2], +m[3]] : null; };
  const parts = [...document.querySelectorAll('[data-capture]')];
  const svgs = parts.flatMap(el => el.localName === 'svg' ? [el] : [...el.querySelectorAll('svg')]).filter(svg => svg.getClientRects().length);
  let best = null, thickened = 0;
  for (const svg of svgs) {
    const root = svg.getScreenCTM();
    for (const el of svg.querySelectorAll('*')) {
      const inPattern = Boolean(el.closest('pattern'));
      if (!inPattern && !el.getClientRects().length) continue;
      const style = getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || style.stroke === 'none' || !style.stroke) continue;
      const c = rgb(style.stroke);
      if (!c || 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2] >= 250 || +style.strokeOpacity === 0) continue;
      const width = parseFloat(style.strokeWidth);
      if (!(width > 0)) continue;
      const m = inPattern ? root : el.getScreenCTM();
      if (!m) continue;
      const k = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
      let px = width * k;
      if (minPx && px < minPx) { el.setAttribute('stroke-width', String(+(minPx / k).toFixed(3))); el.style.strokeWidth = ''; px = minPx; thickened += 1; }
      if (!best || px < best.px) best = { px: +px.toFixed(3), part: inPattern ? el.closest('pattern').id.replace(/^.*-(pattern-)/, '$1') : (el.closest('[data-part]') || el).getAttribute('data-part') || el.localName, in_pattern: inPattern };
    }
  }
  return { thinnest: best, thickened: thickened };
}"""

# The figure as one SVG: each figure with its computed paint (no classes,
# no CSS variables), placed where it is on the page.
SVG = r"""() => {
  const parts = [...document.querySelectorAll('[data-capture]')];
  const svgs = parts.flatMap(el => el.localName === 'svg' ? [el] : [...el.querySelectorAll('svg')])
    .filter(svg => svg.getClientRects().length);
  const boxes = parts.map(el => el.getBoundingClientRect());
  const left = Math.min(...boxes.map(b => b.left)), top = Math.min(...boxes.map(b => b.top));
  const width = Math.max(...boxes.map(b => b.right)) - left, height = Math.max(...boxes.map(b => b.bottom)) - top;
  const props = ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'opacity',
    'fill-opacity', 'stroke-opacity', 'font-family', 'font-size', 'font-weight', 'text-anchor', 'paint-order'];
  // A paint with no color at all (transparent) is written none, and one seen
  // through in part keeps its rgba(): only a solid color becomes #rrggbb (the
  // band that takes the drag in card 3 of the Door and frame tab was written
  // #000000, a black box over the door and its ring).
  const hex = value => {
    const m = /^rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)$/.exec(value);
    if (!m) return value.replace(/url\("?(#[^")]+)"?\)/, 'url($1)');
    if (m[4] !== undefined && +m[4] === 0) return 'none';
    if (m[4] !== undefined && +m[4] < 1) return value;
    return '#' + [m[1], m[2], m[3]].map(v => Math.round(+v).toString(16).padStart(2, '0')).join('');
  };
  const NS = 'http://www.w3.org/2000/svg';
  const out = document.createElementNS(NS, 'svg');
  out.setAttribute('xmlns', NS);
  out.setAttribute('width', width.toFixed(1));
  out.setAttribute('height', height.toFixed(1));
  out.setAttribute('viewBox', '0 0 ' + width.toFixed(1) + ' ' + height.toFixed(1));
  const paper = document.createElementNS(NS, 'rect');
  paper.setAttribute('width', '100%'); paper.setAttribute('height', '100%'); paper.setAttribute('fill', '#ffffff');
  out.appendChild(paper);
  for (const svg of svgs) {
    const copy = svg.cloneNode(true), r = svg.getBoundingClientRect();
    const source = [svg, ...svg.querySelectorAll('*')], target = [copy, ...copy.querySelectorAll('*')];
    source.forEach((el, i) => {
      const t = target[i], style = getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') { t.setAttribute('data-drop', 'true'); return; }
      for (const p of props) {
        const value = style.getPropertyValue(p);
        if (value && value !== 'normal') t.setAttribute(p, hex(value.trim()));
      }
      for (const a of ['class', 'style', 'tabindex', 'focusable', 'data-scene-focus', 'pointer-events']) t.removeAttribute(a);
    });
    copy.querySelectorAll('[data-drop]').forEach(el => el.remove());
    copy.setAttribute('x', (r.left - left).toFixed(1));
    copy.setAttribute('y', (r.top - top).toFixed(1));
    copy.setAttribute('width', r.width.toFixed(1));
    copy.setAttribute('height', r.height.toFixed(1));
    copy.removeAttribute('id');
    out.appendChild(copy);
  }
  return '<?xml version="1.0" encoding="UTF-8"?>\n' + new XMLSerializer().serializeToString(out) + '\n';
}"""

# The smallest text in the figure: px on the screen.
SMALLEST = r"""() => {
  let best = null;
  for (const part of document.querySelectorAll('[data-capture]')) {
    for (const t of part.querySelectorAll('svg text')) {
      if (!t.getClientRects().length || !t.textContent.trim()) continue;
      const m = t.getScreenCTM(); if (!m) continue;
      const size = Math.hypot(m.c, m.d) * parseFloat(getComputedStyle(t).fontSize);
      if (!best || size < best.px) best = { px: +size.toFixed(2), text: t.textContent.trim().slice(0, 30) };
    }
  }
  return best;
}"""


def sha256(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def source_digest():
    """One SHA-256 over the files that make the page (names and contents)."""
    digest = hashlib.sha256()
    files = [ROOT / 'index.html', ROOT / 'favicon.svg'] + sorted(ROOT.glob('*.js')) + sorted((ROOT / 'css').glob('*.css'))
    for path in files:
        digest.update(path.relative_to(ROOT).as_posix().encode('utf-8') + b'\0')
        digest.update(path.read_bytes())
    return digest.hexdigest()


def gray_copy(path):
    target = path.with_name(path.stem + '_gray.png')
    Image.open(path).convert('L').save(target)
    return target


def enclose(box):
    """The box of a clip widened to whole CSS pixels. Playwright rounds a clip
    with fractions, and the frame of a figure or a card lost up to its whole
    bottom line (three rows at scale 3) when its edge fell between pixels."""
    x, y = math.floor(box['x']), math.floor(box['y'])
    return {'x': x, 'y': y, 'width': math.ceil(box['x'] + box['width']) - x, 'height': math.ceil(box['y'] + box['height']) - y}


NEAR = 16


def bottom_border(path, color, corner, scale):
    """Whether the bottom border of the card is in the last rows of its
    picture: a row in the color of the border (each channel within NEAR) on
    nine tenths or more of its width between the rounded corners. color is
    the computed color of the border, corner its radius in CSS px."""
    border = tuple(round(float(v)) for v in re.findall(r'[\d.]+', color)[:3])
    im = Image.open(path).convert('RGB')
    width, height = im.size
    px = im.load()
    side = min(width // 4, int((corner + 1) * scale) + 1)
    inner = range(side, width - side)
    rows = range(height - 1, max(height - 1 - int(3 * scale), -1), -1)
    return any(sum(1 for x in inner if max(abs(a - b) for a, b in zip(px[x, y], border)) <= NEAR) * 10 >= len(inner) * 9
               for y in rows)


def print_notes(box_width, box_height, thinnest_mm, lang):
    """The height of the figure at 115 mm wide (mm, one decimal), whether it
    is taller than 140 mm, and the warnings, in the language of the capture
    (lang). thinnest_mm is the thinnest line at 115 mm wide (None when the
    figure has no line). Nothing here changes the figure."""
    height = round(box_height * PRINT_MM / box_width, 1)
    tall = height > TALL_MM
    thin = thinnest_mm is not None and thinnest_mm < THIN_MM
    warnings = []
    if lang == 'ja':
        if tall:
            warnings.append('版面115mmで高さ%gmm（140mmを超える）' % height)
        if thin:
            warnings.append('いちばん細い線が版面115mmで%gmm（0.1mm未満）。--min-line 0.1 を使うとよい' % thinnest_mm)
    else:
        if tall:
            warnings.append('At 115 mm wide the figure is %g mm tall (over 140 mm)' % height)
        if thin:
            warnings.append('The thinnest line is %g mm at 115 mm wide (under 0.1 mm). Use --min-line 0.1' % thinnest_mm)
    return {'height_mm_at_115mm': height, 'taller_than_140mm': tall, 'warnings': warnings}


def open_scene(page, base, lang, scene):
    page.goto(base + '?lang=' + lang + '#' + scene)
    expect(page.locator('html')).to_have_attribute('lang', lang)
    page.evaluate('document.fonts.ready')
    page.wait_for_timeout(150)


def capture(browser, args, scene, report):
    base = args.url
    width = args.width or 480
    context = browser.new_context(viewport={'width': width, 'height': 900}, device_scale_factor=args.scale,
                                  color_scheme='light', reduced_motion='reduce')
    errors = []

    origin = urlsplit(base)[:2]

    def local_only(route):
        url = route.request.url
        if urlsplit(url).scheme in ('file', 'data') or urlsplit(url)[:2] == origin:
            route.continue_()
        else:
            errors.append('request: ' + url)
            route.abort()

    context.route('**/*', local_only)
    page = context.new_page()
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    open_scene(page, base, args.lang, scene)
    found = page.evaluate(FIND, args.figure)
    if 'error' in found:
        context.close()
        raise SystemExit(scene + ': ' + found['error'])
    if not args.width and found['wide'] and width != 600:
        # A grid or a pair takes two columns (or its full size) at 600.
        width = 600
        page.set_viewport_size({'width': width, 'height': 900})
        open_scene(page, base, args.lang, scene)
        found = page.evaluate(FIND, args.figure)
    options = {'figure': args.figure, 'no_title': args.no_title, 'ink': args.ink, 'plain': args.plain, 'min_line_mm': args.min_line}
    done = page.evaluate(PREPARE, {'figureOnly': True, 'noTitle': args.no_title, 'ink': args.ink, 'plain': args.plain})
    # The lines at 115 mm: px on the screen for one millimetre of print.
    px_per_mm = page.evaluate(BOX)['width'] / PRINT_MM
    lines = page.evaluate(LINES, args.min_line * px_per_mm if args.min_line else 0)
    page.wait_for_timeout(50)
    name = scene + ('-' + args.figure[4:] if args.figure else '') + '_' + args.lang + '_' + str(width) + '_light'
    name += ('_ink' if args.ink else '') + ('_plain' if args.plain else '') + ('_line%gmm' % args.min_line if args.min_line else '')
    files = {}
    figure_png = args.out / (name + '.png')
    page.screenshot(path=str(figure_png), clip=enclose(page.evaluate(BOX)), full_page=True, caret='initial')
    files[figure_png.name] = figure_png
    files[gray_copy(figure_png).name] = figure_png.with_name(name + '_gray.png')
    svg_path = args.out / (name + '.svg')
    svg_path.write_text(page.evaluate(SVG), encoding='utf-8', newline='\n')
    files[svg_path.name] = svg_path
    smallest = page.evaluate(SMALLEST)
    box = page.evaluate(BOX)
    titles = done['titles'] if not args.no_title else []
    if titles:
        title_path = args.out / (name + '_title.txt')
        title_path.write_text('\n'.join(titles) + '\n', encoding='utf-8', newline='\n')
        files[title_path.name] = title_path
    if done['states']:
        state_path = args.out / (name + '_state.txt')
        state_path.write_text('\n'.join(done['states']) + '\n', encoding='utf-8', newline='\n')
        files[state_path.name] = state_path
    if not args.figure_only:
        # The whole card, with its headings (the titles of a pair show again).
        page.evaluate("document.querySelectorAll('[data-capture] .pair-title').forEach(t => { t.style.display = ''; })")
        card_png = args.out / (name + '_card.png')
        holder = page.evaluate(HOLDER)
        page.screenshot(path=str(card_png), clip=enclose(holder['clip']), full_page=True, caret='initial')
        if holder['border'] and not bottom_border(card_png, holder['border'], holder['corner'], args.scale):
            errors.append('card: no bottom border of the card in ' + card_png.name)
        files[card_png.name] = card_png
        files[gray_copy(card_png).name] = card_png.with_name(name + '_card_gray.png')
    context.close()
    if smallest:
        smallest['pt_at_115mm'] = round(smallest['px'] * (PRINT_MM / box['width']) / PT_MM, 2)
    thinnest = lines['thinnest']
    if thinnest:
        thinnest['mm_at_115mm'] = round(thinnest['px'] * PRINT_MM / box['width'], 3)
    notes = print_notes(box['width'], box['height'], thinnest['mm_at_115mm'] if thinnest else None, args.lang)
    entry = {
        'scene': scene, 'lang': args.lang, 'width': width, 'scale': args.scale, 'theme': 'light',
        'captured_at': datetime.now(JST).isoformat(timespec='seconds'), 'holder': found['holder'],
        'figure_box_px': [round(box['width'], 1), round(box['height'], 1)],
        'height_mm_at_115mm': notes['height_mm_at_115mm'], 'taller_than_140mm': notes['taller_than_140mm'],
        'smallest_text': smallest, 'thinnest_line': thinnest, 'lines_thickened': lines['thickened'],
        'url': PUBLIC + '?lang=' + args.lang + '#' + scene,
        'titles': titles, 'states': done['states'], 'options': options, 'lines_changed_by_ink': done['changed'],
        'warnings': notes['warnings'], 'errors': errors,
        'files': {key: sha256(path) for key, path in files.items()}
    }
    report.append(entry)
    print(json.dumps(entry, ensure_ascii=False), flush=True)
    return not errors


def main():
    parser = ArgumentParser(description=__doc__.split('\n\n')[0])
    parser.add_argument('--out', type=Path, required=True, help='Folder for the files (there is no default).')
    parser.add_argument('--scenes', nargs='+', required=True, help='Scene names (see the README), or all.')
    parser.add_argument('--width', type=int, choices=[480, 600], help='480, or 600 for grids and pairs (chosen when left out).')
    parser.add_argument('--scale', type=float, default=3, help='Device scale factor of the PNG files (default 3).')
    parser.add_argument('--lang', choices=['ja', 'en'], default='ja')
    parser.add_argument('--figure', help='Take one figure by its data-figure name (fig-...).')
    parser.add_argument('--no-title', action='store_true', help='Leave out the titles drawn in a figure, and write no title file.')
    parser.add_argument('--ink', action='store_true', help='Draw thin gray lines and the red marks in pure black, for one-colour print.'
                        ' The blue words of a tag and the edge of the thin plate turn black too; the fill of the plate stays.')
    parser.add_argument('--plain', action='store_true', help='Take off the rounded frames and the background between figures.')
    parser.add_argument('--min-line', type=float, metavar='MM',
                        help='Draw lines thinner than MM millimetres (at 115 mm wide) at MM (default: as the page draws them).')
    parser.add_argument('--figure-only', action='store_true', help='Do not capture the whole card.')
    parser.add_argument('--url', default=(ROOT / 'index.html').as_uri(), help='A local file URL or a loopback server (default: index.html).')
    args = parser.parse_args()
    target = urlsplit(args.url)
    if not ((target.scheme == 'file' and not target.netloc) or
            (target.scheme in ('http', 'https') and target.hostname in ('localhost', '127.0.0.1', '::1'))):
        parser.error('Use a local file URL or a loopback HTTP server.')
    if args.figure and not args.figure.startswith('fig-'):
        parser.error('A figure name starts with fig-.')
    if args.min_line is not None and not 0 < args.min_line <= 1:
        parser.error('--min-line is a width in millimetres, more than 0 and at most 1.')
    args.url = args.url.split('#')[0].split('?')[0]
    args.out.mkdir(parents=True, exist_ok=True)
    report = []
    ok = True
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        try:
            if args.scenes == ['all']:
                page = browser.new_page()
                page.goto(args.url)
                args.scenes = page.evaluate('LatchCore.SCENE_NAMES.slice()')
                page.close()
            for scene in args.scenes:
                ok = capture(browser, args, scene, report) and ok
        finally:
            browser.close()
    manifest_path = args.out / 'manifest.json'
    manifest = {'tool': 'latch-and-deadbolt-explorer', 'captures': []}
    if manifest_path.exists():
        try:
            manifest = json.loads(manifest_path.read_text(encoding='utf-8'))
        except ValueError:
            pass
    kept = [c for c in manifest.get('captures', []) if not any(set(c['files']) & set(r['files']) for r in report)]
    manifest['captures'] = kept + report
    manifest['source_sha256'] = source_digest()
    manifest['version'] = json.loads((ROOT / 'package.json').read_text(encoding='utf-8')).get('version')
    manifest_path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + '\n', encoding='utf-8', newline='\n')
    if not ok:
        raise SystemExit(1)


if __name__ == '__main__':
    main()
