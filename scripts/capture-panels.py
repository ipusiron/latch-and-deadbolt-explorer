"""Check the seven tabs and the help in a real browser, and capture them.

python -X utf8 -B scripts/capture-panels.py --out DIR [--browser chromium firefox webkit]
    [--widths 320 390 1280] [--langs ja en] [--themes light dark]
    [--tabs door latch deadbolt hook toilet learn quiz help] [--url URL] [--no-images]

By default it uses the three browsers, Chromium, Firefox and WebKit (a
table that fits in one may not fit in another); --browser chooses some of
them. The page is index.html (or a loopback server given with --url); requests to
anywhere else are blocked and counted as errors. For each browser, width,
language and theme, every tab is opened with all its folds, and the script
counts what Node's tests cannot see:

  overflow    the page, or anything in a card, wider than its place
  small_text  figure text drawn under 11px on the screen
  small_taps  buttons, links, fields, summaries and drag handles under 44px
  errors      console errors, page errors and blocked requests
  csp         Content Security Policy violations

It also checks that the row of tabs keeps its place and size from tab to
tab, and, on phone widths (under 400px, Chromium and WebKit as phones),
that the seven tabs stand in one row, each 44px wide or more. The help
dialog must open with the focus on its close button, not scroll sideways,
and give the focus back to the help button when Escape closes it. The quiz
is also printed (print media): the 20 questions with their choices must
show in place of the quiz, and the answers must start a page of their own.
With motion allowed, the four buttons of the header (Slow, the language,
the theme and the help) must stand in one row, each 44px or more, without
making the page wider, and a press of Slow must show its note under the
row of tabs, over no tab.

For information only (it does not fail): whether the two figures and the
result of each card of the Hook bolt tab fit in one screen of 320 x 568.

Each tab is saved as a full-page PNG under DIR/<browser>/<theme>-<width>/<lang>/
(not with --no-images). Every check is printed as one JSON line and saved
in DIR/report.json. The exit status is 1 when any count is not zero.
The script needs an existing Python Playwright installation with its
browsers; it installs nothing.
"""
from argparse import ArgumentParser
from itertools import product
import json
from pathlib import Path
from urllib.parse import parse_qsl, urlencode, urlsplit

from playwright.sync_api import sync_playwright, expect

TABS = ('door', 'latch', 'deadbolt', 'hook', 'toilet', 'learn', 'quiz', 'help')

# Everything measured in the visible part of the page (or in the help).
CHECK = r"""(help) => {
  const root = help ? document.getElementById('help') : document;
  const html = document.documentElement;
  const shown = el => {
    if (!el.isConnected || !el.getClientRects().length) return false;
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.display === 'none' || s.visibility === 'hidden') return false;
    }
    return !el.closest('details:not([open]) > :not(summary)');
  };
  const label = el => (el.id || el.getAttribute('data-part') || el.localName) + ': ' + (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 30);
  const out = { overflow: [], small_text: [], small_taps: [], smallest_text: null };
  const page = html.scrollWidth - html.clientWidth;
  if (page > 0) out.overflow.push('page: ' + page + 'px');
  if (help) {
    const box = document.getElementById('help');
    if (box.scrollWidth - box.clientWidth > 0) out.overflow.push('help: ' + (box.scrollWidth - box.clientWidth) + 'px');
  }
  // Anything in a card that reaches past the card (it would be cut or scroll).
  for (const card of root.querySelectorAll('.card, .fold-box')) {
    if (!shown(card)) continue;
    const c = card.getBoundingClientRect();
    for (const el of card.querySelectorAll('*')) {
      if (el.closest('svg') && el.localName !== 'svg') continue;
      if (el.closest('.sr-only') || !shown(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.right > c.right + 1 || r.left < c.left - 1) { out.overflow.push((card.id || 'card') + ' > ' + label(el)); break; }
    }
  }
  // Figure text, by the size it is drawn at.
  for (const t of root.querySelectorAll('svg text')) {
    if (!shown(t) || !t.textContent.trim()) continue;
    const m = t.getScreenCTM(); if (!m) continue;
    const size = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) * parseFloat(getComputedStyle(t).fontSize);
    const svg = t.ownerSVGElement;
    if (!out.smallest_text || size < out.smallest_text.px) out.smallest_text = { px: +size.toFixed(2), figure: svg.id, text: t.textContent.trim().slice(0, 30) };
    if (size < 10.95) out.small_text.push(svg.id + ': ' + t.textContent.trim().slice(0, 30) + ' ' + size.toFixed(2) + 'px');
  }
  // Tap targets, and the handles that are dragged (their hit area).
  const taps = root.querySelectorAll('button, a[href], input, select, summary, [role="tab"], [data-door-drag="true"][data-part="drag-band"], [data-hit="true"]');
  for (const el of taps) {
    if (el.closest('.sr-only') || !shown(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 43.5 || r.height < 43.5) out.small_taps.push(label(el) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
  }
  return out;
}"""

TABS_ROW = r"""() => {
  const tabs = [...document.querySelectorAll('.tabs [role=tab]')].map(t => t.getBoundingClientRect());
  return { rows: new Set(tabs.map(r => Math.round(r.top))).size, narrowest: Math.min(...tabs.map(r => r.width)) };
}"""

# The buttons of the header with motion allowed (Slow shows): one row,
# each 44px or more, nothing wider than the page. A press of Slow shows its
# note under the row of tabs, over no tab (on, then off: the switch ends as
# it was, and the note is emptied).
HEADER = r"""() => {
  const out = [];
  const buttons = [...document.querySelectorAll('.header-actions button')];
  const shown = buttons.filter(b => getComputedStyle(b).display !== 'none' && b.getClientRects().length);
  if (shown.length !== 4) out.push('buttons shown: ' + shown.length);
  const rects = shown.map(b => b.getBoundingClientRect());
  if (new Set(rects.map(r => Math.round(r.top))).size > 1) out.push('not in one row');
  rects.forEach((r, i) => { if (r.width < 43.5 || r.height < 43.5) out.push(shown[i].id + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); });
  const over = document.documentElement.scrollWidth - document.documentElement.clientWidth;
  if (over > 0) out.push('page: ' + over + 'px');
  const slow = document.getElementById('slow'), note = document.getElementById('slow-note'), tabs = document.querySelector('.tabs');
  if (slow && note && tabs && shown.includes(slow)) {
    for (const step of ['on', 'off']) {
      slow.click();
      const n = note.getBoundingClientRect(), t = tabs.getBoundingClientRect();
      if (!note.textContent || n.height < 1) out.push('slow note ' + step + ': not shown');
      else if (n.top < t.bottom && n.bottom > t.top && n.left < t.right && n.right > t.left) out.push('slow note ' + step + ' over the tabs: top ' + Math.round(n.top) + ', tabs end at ' + Math.round(t.bottom));
    }
    note.textContent = '';
  }
  return out;
}"""

# The quiz in print: the sheet of 20 questions takes the place of the quiz,
# and the answers start a new page.
PRINT = r"""() => {
  const shown = el => el.getClientRects().length > 0 && getComputedStyle(el).display !== 'none';
  const out = [];
  const questions = [...document.querySelectorAll('.quiz-print-q')].filter(shown).length;
  const answers = [...document.querySelectorAll('.quiz-print-a')].filter(shown).length;
  if (questions !== 20) out.push('questions shown: ' + questions);
  if (answers !== 20) out.push('answers shown: ' + answers);
  const page = document.getElementById('quiz-print-answers');
  if (!page || getComputedStyle(page).breakBefore !== 'page') out.push('the answers do not start a new page');
  for (const el of document.querySelectorAll('#panel-quiz > :not(.quiz-print)')) if (shown(el)) out.push('also printed: ' + (el.id || el.className));
  return out;
}"""

HOOK_FIT = r"""() => [...document.querySelectorAll('#panel-hook .card')].flatMap(card => {
  const pair = card.querySelector('.pair'), result = card.querySelector('[role=status]');
  if (!pair || !result) return [];
  const p = pair.getBoundingClientRect(), r = result.getBoundingClientRect(), t = document.querySelector('.tabs').getBoundingClientRect();
  const need = Math.round(r.bottom - p.top), room = Math.round(window.innerHeight - t.height - 8);
  return [{ card: card.id, need: need, room: room, fits: need <= room }];
})"""


def visit(page, name):
    if name == 'help':
        page.locator('#help-open').click()
        expect(page.locator('#help-close')).to_be_focused()
        panel = page.locator('#help')
    else:
        tab = page.locator('#tab-' + name)
        tab.click()
        expect(tab).to_have_attribute('aria-selected', 'true')
        panel = page.locator('#panel-' + name)
        # Open every fold, so that the figures in them are measured too.
        panel.evaluate("p => p.querySelectorAll('details').forEach(d => { d.open = true; })")
    expect(panel).to_be_visible()
    page.mouse.move(0, 0)
    page.evaluate('window.scrollTo(0, 0)')
    page.evaluate('document.fonts.ready')
    page.wait_for_timeout(120)
    return panel


TALLEST = 32000


def shoot(page, engine, errors, **options):
    """A screenshot. In WebKit, Playwright adds a style element of its own to
    take it, which the CSP of the page refuses (reported as style-src-elem
    inline, with a console error): those two reports, made while the
    screenshot is taken, are not the page's and are left out. A full page
    taller than TALLEST is captured from its top to that height: Firefox and
    WebKit take no picture taller than 32767px (the Learn tab in English at
    320px is taller). The checks still look at the whole page."""
    seen, said = page.evaluate('window.violations.length'), len(errors)
    if options.get('full_page') and page.evaluate('document.documentElement.scrollHeight') > TALLEST:
        options = dict(options, clip={'x': 0, 'y': 0, 'width': page.viewport_size['width'], 'height': TALLEST})
    page.screenshot(**options)
    if engine != 'webkit':
        return
    page.evaluate("""(n) => {
      const own = window.violations.splice(n);
      window.violations.push(...own.filter(v => !/^style-src-elem: inline/.test(v)));
    }""", seen)
    errors[said:] = [e for e in errors[said:] if 'Refused to apply a stylesheet' not in e]


def capture(browser, engine, args, width, lang, theme):
    target = args.url
    url = target._replace(query=urlencode(dict(parse_qsl(target.query), lang=lang))).geturl()
    phone = width < 400 and engine != 'firefox'
    context = browser.new_context(viewport={'width': width, 'height': 900}, color_scheme=theme, reduced_motion='reduce',
                                  is_mobile=phone, has_touch=phone)
    errors = []

    def local_only(route):
        request = urlsplit(route.request.url)
        if (request.scheme == 'data' or (request.scheme == 'file' and target.scheme == 'file')
                or (request.scheme, request.netloc) == (target.scheme, target.netloc)):
            route.continue_()
        else:
            errors.append('blocked request to ' + (request.netloc or request.scheme))
            route.abort()

    context.route('**/*', local_only)
    context.add_init_script("""window.violations = [];
      document.addEventListener('securitypolicyviolation', e => {
        window.violations.push(e.effectiveDirective + ': ' + e.blockedURI);
      });""")
    page = context.new_page()
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.goto(url)
    expect(page.locator('html')).to_have_attribute('lang', lang)
    expect(page.locator('html')).to_have_attribute('data-theme', theme)
    tabs = page.locator('.tabs')
    start = tabs.bounding_box()
    folder = args.out / engine / f'{theme}-{width}' / lang
    if not args.no_images:
        folder.mkdir(parents=True, exist_ok=True)
    for name in args.tabs:
        panel = visit(page, name)
        result = page.evaluate(CHECK, name == 'help')
        current = tabs.bounding_box()
        result['tabs_moved'] = name != 'help' and any(abs(start[k] - current[k]) >= 1 for k in ('x', 'width', 'height'))
        if name == 'door':
            page.emulate_media(reduced_motion='no-preference')
            result['header'] = page.evaluate(HEADER)
            page.emulate_media(reduced_motion='reduce')
        if phone and name == 'door':
            row = page.evaluate(TABS_ROW)
            result['tabs_row'] = row
            result['tabs_one_row'] = row['rows'] == 1 and row['narrowest'] >= 43.5
        if name == 'quiz':
            page.emulate_media(media='print')
            result['print'] = page.evaluate(PRINT)
            if not args.no_images:
                shoot(page, engine, errors, path=str(folder / 'quiz-print.png'), full_page=True)
            page.emulate_media(media='screen')
        if name == 'hook' and width == 320:
            page.set_viewport_size({'width': 320, 'height': 568})
            result['hook_fit'] = page.evaluate(HOOK_FIT)
            page.set_viewport_size({'width': width, 'height': 900})
        if not args.no_images:
            shoot(page, engine, errors, path=str(folder / (name + '.png')), full_page=name != 'help')
        if name == 'help':
            page.keyboard.press('Escape')
            expect(panel).not_to_be_visible()
            expect(page.locator('#help-open')).to_be_focused()
        violations = page.evaluate('window.violations.splice(0)')
        result.update(errors=errors.copy(), csp=violations)
        result['passed'] = not (result['overflow'] or result['small_text'] or result['small_taps'] or result['errors'] or result['csp']
                                or result['tabs_moved'] or result.get('tabs_one_row') is False or result.get('print') or result.get('header'))
        yield dict(browser=engine, width=width, lang=lang, theme=theme, tab=name, **result)
        errors.clear()
    context.close()


def main():
    parser = ArgumentParser(description=__doc__.split('\n\n')[0])
    parser.add_argument('--url', type=urlsplit, default=(Path(__file__).resolve().parents[1] / 'index.html').as_uri())
    parser.add_argument('--out', type=Path, required=True)
    parser.add_argument('--tabs', nargs='+', choices=TABS, default=TABS)
    parser.add_argument('--widths', nargs='+', type=int, default=[320, 390, 1280])
    parser.add_argument('--browser', nargs='+', choices=['chromium', 'firefox', 'webkit'], default=['chromium', 'firefox', 'webkit'])
    parser.add_argument('--langs', nargs='+', choices=['ja', 'en'], default=['ja', 'en'])
    parser.add_argument('--themes', nargs='+', choices=['light', 'dark'], default=['light', 'dark'])
    parser.add_argument('--no-images', action='store_true', help='Check the layout only.')
    args = parser.parse_args()
    if not ((args.url.scheme == 'file' and not args.url.netloc) or
            (args.url.scheme in ('http', 'https') and args.url.hostname in ('localhost', '127.0.0.1', '::1'))):
        parser.error('Use a local file URL or a loopback HTTP server.')
    args.url = args.url._replace(fragment='')
    args.out.mkdir(parents=True, exist_ok=True)
    reports = []
    with sync_playwright() as playwright:
        for engine in args.browser:
            browser = getattr(playwright, engine).launch()
            try:
                for width, lang, theme in product(args.widths, args.langs, args.themes):
                    for report in capture(browser, engine, args, width, lang, theme):
                        reports.append(report)
                        print(json.dumps(report, ensure_ascii=False), flush=True)
            finally:
                browser.close()
    (args.out / 'report.json').write_text(json.dumps(reports, indent=2, ensure_ascii=False) + '\n', encoding='utf-8', newline='\n')
    counts = {key: sum(len(r[key]) for r in reports) for key in ('overflow', 'small_text', 'small_taps', 'errors', 'csp')}
    counts['tabs_moved'] = sum(1 for r in reports if r['tabs_moved'])
    counts['tabs_not_one_row'] = sum(1 for r in reports if r.get('tabs_one_row') is False)
    counts['print'] = sum(len(r.get('print') or []) for r in reports)
    counts['header'] = sum(len(r.get('header') or []) for r in reports)
    print(json.dumps({'checked': len(reports), 'failed': sum(1 for r in reports if not r['passed']), 'counts': counts}), flush=True)
    if not all(report['passed'] for report in reports):
        raise SystemExit(1)


if __name__ == '__main__':
    main()
