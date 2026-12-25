"""Capture the six screens of the README in Japanese and English.

python -X utf8 -B scripts/capture-screenshots.py --out assets [--width 1280]
python -X utf8 -B scripts/capture-screenshots.py --check assets

Writes screenshot1.png to screenshot6.png in DIR (Japanese) and in DIR/en
(English), each the card of one state, in the light theme with reduced
motion (screenshot1.png is also the picture of the page for social media):

  1 latch-solid        the 3D view of the lock case and the two bolts
  2 swing-stop-out     a closed outswing door pushed the other way
  3 hook-sliding-pull  a straight deadbolt and a hook bolt pulled
  4 emergency-groove   the emergency release of the toilet door, slot type
  5 deadlatch-four     the four cases of a deadlatch (Learn, card 12)
  6 the quiz           question 1 after a wrong answer, with its hint

It also writes three short moving pictures that loop (GIF), each with a
still picture of its last frame for readers who reduce motion
(motionN.gif and motionN-still.png, in DIR and DIR/en):

  1 hook-pull-start    a straight deadbolt and a hook bolt pulled with the same force
  2 latch-close-start  closing the door: the strike lip pushes the bevel in
  3 deadbolt-keys-start  the correct key goes into the cylinder and turns

For these, the page runs with motion and a stopped clock (page.clock): the
button is pressed and the clock goes on 50ms at a time, one frame each,
until its buttons can be pressed again (the movement has ended); the first
and the last frames are held. The frames are put together with Pillow
(--no-motion skips them). The toilet door cards are never used for these.

The page is made as tall as its cards need. A card no taller than the page
that ends below the bottom of the page comes out with its lower part in the
color of the page (the browser does not draw that part for the shot). So
every state is first opened and its card measured, and the shots are taken
in a page that holds the whole of the lowest card, with MARGIN px to spare
(for a moving picture, the tallest of its frames); before each shot the card
is checked to be inside the page. Every picture is checked before it is
written: no rows of one color at its bottom, and the bottom border of the
card in its last rows. A picture that fails stops the script with an error
(exit code 1). --check DIR checks the pictures already in DIR and DIR/en in
the same way, without shooting; in a moving picture, a frame shorter than
the tallest has the color of the page under the bottom border of its card.

The states open by their scene names (#<scene>); the focus is taken off
the page before each shot. The script stops with an error when the page
reports one. It needs an existing installation of Python Playwright with
Chromium, and of Pillow; it installs nothing and allows no request outside
the local files.
"""
from argparse import ArgumentParser
from io import BytesIO
from math import ceil
from pathlib import Path
from urllib.parse import urlsplit

from PIL import Image, ImageSequence
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parent.parent
SCENES = ('latch-solid', 'swing-stop-out', 'hook-sliding-pull', 'emergency-groove', 'deadlatch-four')
# The moving pictures: the scene of the first state, the card, the button.
MOTIONS = (('hook-pull-start', 'card-hook-pull', 'hook-pull-go'),
           ('latch-close-start', 'card-latch-close', 'latch-close-go'),
           ('deadbolt-keys-start', 'card-deadbolt-keys', 'deadbolt-keys-correct'))
STEP = 50          # ms of the clock between two frames
HOLD_FIRST = 600   # ms the first frame is held
HOLD_LAST = 1400   # ms the last frame is held
MOTION_WIDTH = 520 # the width of the page for the moving pictures
PROBE = 1000       # px, the height of the page while the cards are measured
MARGIN = 40        # px of the page kept under the lowest card in the shots
CORNER = 16        # px at each end of a row, left to the rounded corners of a card
NEAR = 16          # how far a pixel of the border may be from its color (0 to 255, each channel)


def new_page(browser, width, height, motion, console=True):
    """A light page of the size that loads only the local files, and the list
    of the errors it reports."""
    context = browser.new_context(viewport={'width': width, 'height': height}, color_scheme='light', reduced_motion=motion)
    context.route('**/*', lambda route: route.continue_() if urlsplit(route.request.url).scheme in ('file', 'data') else route.abort())
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    if console:
        page.on('console', lambda message: errors.append(message.text) if message.type == 'error' else None)
    return context, page, errors


def border_color(page):
    """The color of the border of the cards, as the page draws it (r, g, b)."""
    css = page.evaluate("getComputedStyle(document.querySelector('.card')).borderBottomColor")
    return tuple(int(float(v)) for v in css[css.index('(') + 1:css.index(')')].split(',')[:3])


def open_state(page, url, lang, i):
    """Open the state of screenshot i (1 to 6) and return the id of its card."""
    if i <= len(SCENES):
        page.goto(url + '?lang=' + lang + '#' + SCENES[i - 1])
        expect(page.locator('html')).to_have_attribute('lang', lang)
        page.evaluate('document.fonts.ready')
        page.wait_for_timeout(200)
        return page.evaluate("(document.querySelector('.is-scene-target') || document.activeElement).closest('.card').id")
    # Question 1, answered wrong once: the mark and the first hint.
    page.goto(url + '?lang=' + lang + '#quiz')
    page.wait_for_timeout(200)
    correct = page.evaluate('LatchQuizTab.QUESTIONS[0].correct')
    page.locator('#quiz-opt-01-' + str((correct + 1) % 3)).click()
    expect(page.locator('#quiz-feedback-01')).not_to_be_empty()
    return 'card-quiz-01'


def ready(page):
    # The row of tabs stays at the top of the page; for the shot it scrolls
    # with the page so that it never covers a tall card.
    page.evaluate("document.querySelector('.tabs').style.position = 'static'")
    page.evaluate('document.activeElement && document.activeElement.blur()')
    page.mouse.move(0, 0)


def place(page, card):
    """The top and the bottom of the card in the page (px), and the height of the page."""
    return page.evaluate("id => { const r = document.getElementById(id).getBoundingClientRect(); return [r.top, r.bottom, window.innerHeight]; }", card)


def measure(page, card):
    """The top and the height of the card, as they are when it is shot."""
    ready(page)
    top, bottom, _ = place(page, card)
    page.evaluate("document.querySelector('.tabs').style.position = ''")
    return top, bottom - top


def bottom_of(im, border):
    """The rows of one color at the bottom of a picture (how many, and their
    color), and whether the bottom border of the card is in one of the four
    rows above them: a row in the color of the border on nine tenths or more
    of its width between the rounded corners."""
    width, height = im.size
    px = im.load()
    color = px[0, height - 1]
    y = height - 1
    while y >= 0 and all(px[x, y] == color for x in range(width)):
        y -= 1
    inner = range(CORNER, width - CORNER)
    edge = any(sum(1 for x in inner if max(abs(a - b) for a, b in zip(px[x, row], border)) <= NEAR) * 10 >= len(inner) * 9
               for row in range(y, max(y - 4, -1), -1))
    return height - 1 - y, color, edge


def whole(im, what, border):
    """Stop unless the picture shows the whole card: no rows of one color at
    its bottom, and the bottom border of the card in its last rows. Returns a
    line for the record."""
    band, color, edge = bottom_of(im, border)
    note = (f'{what}: {im.size[0]}x{im.size[1]}, {band}px of one color at the bottom'
            + (f' {color}' if band else '') + (', the bottom border of the card' if edge else ', no bottom border of the card'))
    if band or not edge:
        raise SystemExit(note)
    return note


def shot(page, card, what, border):
    """The card, checked: the whole card is inside the page before the shot,
    and the picture shows it whole (whole()). Returns the PNG bytes, the
    picture and the line for the record."""
    ready(page)
    top, bottom, height = place(page, card)
    if top < 0 or bottom > height:
        raise SystemExit(f'{what}: the card goes from {top:.1f}px to {bottom:.1f}px, not inside the page ({height}px high)')
    data = page.locator('#' + card).screenshot(caret='initial', animations='allow')
    page.evaluate("document.querySelector('.tabs').style.position = ''")
    im = Image.open(BytesIO(data)).convert('RGB')
    return data, im, whole(im, what, border)


def play(browser, url, lang, scene, button, height, take):
    """Open the scene with motion and a stopped clock, press the button and let
    the clock go on STEP ms at a time until the buttons of the card can be
    pressed again (the movement has ended). take(page, n) gives one result
    for the first state (n = 0) and one after each step; returns them."""
    context, page, errors = new_page(browser, MOTION_WIDTH, height, 'no-preference', console=False)
    try:
        page.clock.install()
        page.goto(url + '?lang=' + lang + '#' + scene)
        expect(page.locator('html')).to_have_attribute('lang', lang)
        page.evaluate('document.fonts.ready')
        # From here the clock moves only when told to.
        page.clock.pause_at(int(page.evaluate('Date.now()')) + 1000)
        page.clock.run_for(300)
        results = [take(page, 0)]
        page.locator('#' + button).click()
        # The buttons of a card wait (aria-disabled) while it moves.
        pressed = page.locator('#' + button)
        for n in range(1, 201):
            page.clock.run_for(STEP)
            results.append(take(page, n))
            if pressed.get_attribute('aria-disabled') != 'true':
                break
        else:
            raise SystemExit(scene + ': the movement did not end')
        if errors:
            raise SystemExit('\n'.join(errors))
    finally:
        context.close()
    return results


def motion(browser, url, lang, scene, card, button, gif, still, border, what):
    """One moving picture: the frames from the press to the result. Returns
    the number of frames, the time in ms and the height of the page."""
    # The movement runs once to measure the card in every frame (the card
    # grows when its comparison shows at the end), then again to be shot in
    # a page that holds the tallest frame.
    sizes = play(browser, url, lang, scene, button, PROBE, lambda page, n: measure(page, card))
    height = ceil(sizes[0][0] + max(h for _, h in sizes)) + MARGIN
    shots = play(browser, url, lang, scene, button, height, lambda page, n: shot(page, card, f'{what} frame {n}', border)[1])
    times = [HOLD_FIRST] + [STEP] * (len(shots) - 1)
    times[-1] = HOLD_LAST
    # The card grows when its comparison shows at the end: every frame keeps
    # its own size at the top of the tallest, the rest filled with the color
    # of the page around the card.
    width, tall = max(im.size[0] for im in shots), max(im.size[1] for im in shots)
    def pad(im):
        if im.size == (width, tall):
            return im
        out = Image.new('RGB', (width, tall), (0xee, 0xf2, 0xf4))
        out.paste(im, (0, 0))
        return out
    images = [pad(im) for im in shots]
    whole(images[-1], what + '-still.png', border)
    images[-1].save(still, optimize=True)
    # One palette for all the frames (64 colors: the figures are gray), no dithering.
    palette = images[-1].quantize(colors=64, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    frames = [im.quantize(palette=palette, dither=Image.Dither.NONE) for im in images]
    frames[0].save(gif, save_all=True, append_images=frames[1:], duration=times, loop=0, optimize=True, disposal=1)
    return len(frames), sum(times), height


def check_file(path, border):
    """The check of one picture already written. A moving picture: every frame
    has the bottom border of its card right above the rows of one color under
    it (the color of the page, in the frames shorter than the tallest), and
    one frame at least has no such rows."""
    what = path.parent.name + '/' + path.name
    if path.suffix != '.gif':
        return whole(Image.open(path).convert('RGB'), what, border)
    results = [bottom_of(frame.convert('RGB'), border) for frame in ImageSequence.Iterator(Image.open(path))]
    filled = sum(1 for band, _, _ in results if band)
    cut = sum(1 for _, _, edge in results if not edge)
    size = Image.open(path).size
    note = (f'{what}: {size[0]}x{size[1]}, {len(results)} frames, {filled} with the page under the card'
            f' (up to {max(band for band, _, _ in results)}px), {cut} without the bottom border of the card')
    if cut or filled == len(results):
        raise SystemExit(note)
    return note


def check(browser, url, folder):
    """Check every picture in the folder and its en folder; stop with an error
    when one fails, after all of them are checked."""
    context, page, _ = new_page(browser, 1280, PROBE, 'reduce')
    page.goto(url)
    border = border_color(page)
    context.close()
    failed = 0
    for path in sorted(folder.glob('*.png')) + sorted(folder.glob('*.gif')) + sorted((folder / 'en').glob('*.png')) + sorted((folder / 'en').glob('*.gif')):
        try:
            print(check_file(path, border))
        except SystemExit as error:
            print('FAILED ' + str(error))
            failed += 1
    if failed:
        raise SystemExit(f'{failed} pictures do not show the whole card.')
    print('Every picture shows the whole card.')


def main():
    parser = ArgumentParser(description=__doc__.split('\n\n')[0])
    parser.add_argument('--out', type=Path, default=ROOT / 'assets', help='Folder for the PNG files (English in its en folder).')
    parser.add_argument('--width', type=int, default=1280)
    parser.add_argument('--no-motion', action='store_true', help='Skip the moving pictures.')
    parser.add_argument('--check', type=Path, metavar='DIR', help='Only check the pictures in DIR and DIR/en (no shots).')
    args = parser.parse_args()
    url = (ROOT / 'index.html').as_uri()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        try:
            if args.check:
                check(browser, url, args.check)
                return
            # First every card is measured, in both languages, the same way
            # it is shot; the page of the shots holds the lowest.
            lowest, border = None, None
            for lang in ('ja', 'en'):
                context, page, errors = new_page(browser, args.width, PROBE, 'reduce')
                for i in range(1, len(SCENES) + 2):
                    card = open_state(page, url, lang, i)
                    border = border or border_color(page)
                    top, height = measure(page, card)
                    if lowest is None or top + height > lowest[0]:
                        lowest = (top + height, f'{lang} screenshot{i}.png, {height:.1f}px high from {top:.1f}px')
                context.close()
                if errors:
                    raise SystemExit('\n'.join(errors))
            page_height = ceil(lowest[0]) + MARGIN
            print(f'The page of the screens: {args.width}x{page_height} (the lowest card: {lowest[1]}).')
            for lang in ('ja', 'en'):
                folder = args.out / 'en' if lang == 'en' else args.out
                folder.mkdir(parents=True, exist_ok=True)
                context, page, errors = new_page(browser, args.width, page_height, 'reduce')
                for i in range(1, len(SCENES) + 2):
                    card = open_state(page, url, lang, i)
                    data, _, note = shot(page, card, f'{lang} screenshot{i}.png', border)
                    (folder / f'screenshot{i}.png').write_bytes(data)
                    print(note)
                context.close()
                if errors:
                    raise SystemExit('\n'.join(errors))
                if not args.no_motion:
                    for i, (scene, card, button) in enumerate(MOTIONS, start=1):
                        count, ms, height = motion(browser, url, lang, scene, card, button, folder / f'motion{i}.gif', folder / f'motion{i}-still.png', border, f'{lang} motion{i}')
                        print(f'{lang} motion{i}.gif: {count} frames, {ms / 1000:.1f}s, {(folder / f"motion{i}.gif").stat().st_size // 1024} KB, page {MOTION_WIDTH}x{height}; every frame and the still show the whole card')
        finally:
            browser.close()
    print('Wrote screenshot1.png to screenshot6.png' + ('' if args.no_motion else ', motion1.gif to motion3.gif with their stills,') + ' in ' + args.out.name + ' and its en folder.')


if __name__ == '__main__':
    main()
