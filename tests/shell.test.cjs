'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { boot, copy, read } = require('./harness.cjs');
const C = require('../core.js');

const TABS = C.TAB_IDS;
const selected = page => TABS.filter(id => page.attr('tab-' + id, 'aria-selected') === 'true');
const shown = page => TABS.filter(id => page.visible('panel-' + id));

for (const lang of ['ja', 'en']) {
  test('the page is built without errors, with the header, seven tabs, panels, footer and help (' + lang + ')', () => {
    const page = boot({ lang });
    assert.deepEqual(copy(page.errors), []);
    const doc = page.document;
    assert.equal(doc.documentElement.lang, lang);
    assert.equal(doc.querySelector('h1').textContent, 'Latch and Deadbolt Explorer');
    const subtitle = doc.querySelector('.subtitle');
    if (lang === 'ja') {
      assert.equal(subtitle.textContent, '閂（かんぬき）の先の形でわかるラッチとデッドボルトの仕組み');
      assert.ok(subtitle.querySelectorAll('wbr').length >= 3);
    } else assert.equal(subtitle.textContent, "How the shape of a bolt's tip explains latches and deadbolts");
    for (const id of ['language', 'theme', 'help-open']) assert.ok(page.attr(id, 'aria-label'), id);
    assert.equal(page.text('language'), lang === 'ja' ? 'EN' : 'JA');
    assert.equal(page.attr('language', 'lang'), lang === 'ja' ? 'en' : 'ja');
    const list = doc.querySelector('[role=tablist]');
    assert.equal(list.getAttribute('aria-label'), lang === 'ja' ? '学習内容' : 'Explore');
    const tabs = list.querySelectorAll('[role=tab]');
    assert.deepEqual(tabs.map(t => t.id), TABS.map(id => 'tab-' + id));
    tabs.forEach((tab, i) => {
      const def = C.TABS[i];
      assert.equal(tab.getAttribute('aria-controls'), 'panel-' + def.id);
      assert.equal(tab.getAttribute('aria-label'), (lang === 'ja' ? def.ja : def.en).replace(/\|/g, ''));
      assert.deepEqual(tab.children.map(c => [c.className, c.getAttribute('aria-hidden')]), [['tab-long', 'true'], ['tab-short', 'true']]);
      assert.equal(tab.tabIndex, i === 0 ? 0 : -1);
    });
    assert.deepEqual(selected(page), ['door']);
    assert.deepEqual(shown(page), ['door']);
    for (const id of TABS) {
      const panel = page.need('panel-' + id);
      assert.equal(panel.getAttribute('role'), 'tabpanel');
      assert.equal(panel.getAttribute('aria-labelledby'), 'tab-' + id);
      // Every tab starts with its one-line guide.
      assert.equal(panel.firstElementChild.className, 'tab-guide', id);
    }
    const links = doc.querySelectorAll('footer a');
    assert.deepEqual(links.map(a => a.getAttribute('href')), ['https://hackinglab.online/', 'https://github.com/ipusiron/latch-and-deadbolt-explorer']);
    for (const a of doc.querySelectorAll('a[href^="http"]')) assert.equal(a.getAttribute('target') + ' ' + a.getAttribute('rel'), '_blank noopener noreferrer');
    assert.equal(doc.querySelector('footer p').textContent, '© 2026 IPUSIRON');
    assert.equal(page.visible('help'), false);
    const sections = doc.querySelectorAll('#help .help-sections > section');
    assert.deepEqual(sections.map(s => s.querySelector('h3').textContent), lang === 'ja'
      ? ['このツールでわかること', '言葉', '動かし方', '扱わないこと']
      : ['What this tool shows', 'Words', 'How to use', 'What this tool leaves out']);
  });
}

test('the tabs: a click or the arrow keys, Home and End; the address follows', () => {
  const page = boot({ lang: 'ja' });
  page.click('tab-hook');
  assert.deepEqual(selected(page), ['hook']);
  assert.deepEqual(shown(page), ['hook']);
  assert.equal(page.location.hash, '#hook');
  assert.equal(page.need('tab-hook').tabIndex, 0);
  assert.equal(page.need('tab-door').tabIndex, -1);
  page.key('tab-hook', 'ArrowRight');
  assert.deepEqual(selected(page), ['toilet']);
  assert.equal(page.active.id, 'tab-toilet');
  page.key('tab-toilet', 'End');
  assert.deepEqual(selected(page), ['quiz']);
  page.key('tab-quiz', 'ArrowRight');
  assert.deepEqual(selected(page), ['door']);
  page.key('tab-door', 'ArrowLeft');
  assert.deepEqual(selected(page), ['quiz']);
  page.key('tab-quiz', 'Home');
  assert.deepEqual(selected(page), ['door']);
  assert.equal(page.location.hash, '#door');
  assert.deepEqual(copy(page.errors), []);
  // Nothing is saved by moving around.
  assert.deepEqual(copy(page.writes), []);
});

test('the way on at the end of a tab: 次は「◯◯」タブへ, as a press on the next tab in the row (座学 ends with its link to the quiz, the quiz with nothing)', () => {
  const NEXT = { door: 'ラッチボルト', latch: 'デッドボルト', deadbolt: '鎌デッドボルト', hook: 'トイレのドア', toilet: '座学' };
  const NEXT_EN = { door: 'Latch bolt', latch: 'Deadbolt', deadbolt: 'Hook bolt', hook: 'Toilet door', toilet: 'Learn' };
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang });
    for (const [i, id] of TABS.entries()) {
      const panel = page.need('panel-' + id), last = panel.children.at(-1);
      if (id === 'quiz') { assert.equal(panel.querySelector('.next-tab'), null); continue; }
      if (id === 'learn') {
        // A link to the quiz (the only one in the tab: none at its top).
        assert.equal(last.className, 'learn-next');
        const link = last.querySelector('a');
        assert.equal(link.id, 'learn-quiz-next');
        assert.equal(link.className, 'learn-quiz-link');
        assert.equal(panel.querySelectorAll('a[href="#quiz"]').length, 1);
        assert.equal(link.textContent, lang === 'ja' ? '確認問題20問へ' : 'Take the 20-question quiz');
        continue;
      }
      // The last thing of the panel, after the folds: one button.
      assert.equal(last.className, 'next-tab', id);
      const button = last.querySelector('button');
      assert.equal(button.id, id + '-next');
      assert.equal(button.getAttribute('type'), 'button');
      assert.equal(button.getAttribute('data-next'), TABS[i + 1]);
      assert.equal(button.textContent, lang === 'ja' ? '次は「' + NEXT[id] + '」タブへ' : 'Next: the ' + NEXT_EN[id] + ' tab', id);
    }
    // Pressing it: the next tab is chosen, the address is rewritten (no
    // new entry in the history), the tab shows from its top and its button
    // in the row takes the focus. Every way of moving stops at its end.
    for (const [i, id] of TABS.slice(0, 5).entries()) {
      page.click('tab-' + id);
      page.window.scrollTo(0, 5000);
      const entries = page.window.history.length;
      page.click(id + '-next');
      const next = TABS[i + 1];
      assert.deepEqual(selected(page), [next], id);
      assert.deepEqual(shown(page), [next], id);
      assert.equal(page.location.hash, '#' + next);
      assert.equal(page.window.history.length, entries, 'no new entry');
      assert.equal(page.active.id, 'tab-' + next);
      assert.ok(page.window.scrollY <= page.document.querySelector('header').offsetHeight, String(page.window.scrollY));
    }
    // From 座学 the link at its end opens the quiz.
    page.click('learn-quiz-next');
    assert.deepEqual(selected(page), ['quiz']);
    assert.equal(page.location.hash, '#quiz');
    assert.deepEqual(copy(page.errors), []);
    assert.deepEqual(copy(page.writes), []);
  }
  // In print the way on is hidden, as the other controls.
  assert.match(read('css/base.css'), /@media print\{[\s\S]*\.next-tab,\.scene-back,footer\{display:none!important\}/);
});

test('every line of a panel keeps to the column of the cards: each child of a panel (a grid) has a class with max-width 760px and justify-self center', () => {
  // (A group holds a heading and cards that do the same; the printed sheet
  // of the quiz is not shown on screen. The line under the menu of 座学 was
  // once the only one as wide as the panel.)
  const css = require('node:fs').readdirSync(require('node:path').join(__dirname, '..', 'css')).filter(n => n.endsWith('.css')).map(n => read('css/' + n)).join('\n');
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => ({ sel: m[1], body: m[2] }));
  const kept = cls => rules.some(r => new RegExp('\\.' + cls + '(?![\\w-])').test(r.sel) && /max-width:760px/.test(r.body) && /justify-self:center/.test(r.body));
  const page = boot({ lang: 'ja' });
  for (const panel of page.document.querySelectorAll('.panel')) {
    for (const child of panel.children) {
      const classes = child.className.split(/\s+/).filter(Boolean);
      if (classes.includes('group') || classes.includes('quiz-print')) continue;
      assert.ok(classes.some(kept), panel.id + ': ' + child.localName + ' ' + (child.id || child.className));
    }
  }
  assert.ok(kept('learn-points-hint'));
  assert.deepEqual(copy(page.errors), []);
});

test('the language: switched, saved, and the address follows when it names one', () => {
  const page = boot({ search: '?lang=ja', hash: '#latch' });
  assert.deepEqual(selected(page), ['latch']);
  page.click('language');
  assert.equal(page.document.documentElement.lang, 'en');
  assert.equal(page.location.search, '?lang=en');
  assert.equal(page.location.hash, '#latch');
  assert.deepEqual(copy(page.writes), [['latch-and-deadbolt-lang', 'en']]);
  // The same tab stays open, and the button keeps the focus.
  assert.deepEqual(selected(page), ['latch']);
  assert.equal(page.active.id, 'language');
  assert.equal(page.document.title, "Latch and Deadbolt Explorer — How the shape of a bolt's tip explains latches and deadbolts");
  assert.match(page.document.querySelector('meta[name="description"]').getAttribute('content'), /^A simulator for seeing how the bolts/);
  page.click('language');
  assert.equal(page.document.title, 'Latch and Deadbolt Explorer — 閂（かんぬき）の先の形でわかるラッチとデッドボルトの仕組み');
  assert.deepEqual(copy(page.errors), []);
  // ?lang= wins over the saved language; with neither, Japanese.
  assert.equal(boot({ search: '?lang=ja', storage: { 'latch-and-deadbolt-lang': 'en' } }).document.documentElement.lang, 'ja');
  assert.equal(boot({ storage: { 'latch-and-deadbolt-lang': 'en' } }).document.documentElement.lang, 'en');
  assert.equal(boot({}).document.documentElement.lang, 'ja');
});

test('the theme: the saved one, or the system color scheme; switched and saved', () => {
  const page = boot({ lang: 'ja', dark: true });
  assert.equal(page.document.documentElement.getAttribute('data-theme'), 'dark');
  assert.equal(page.text('theme'), '☀');
  assert.equal(page.attr('theme', 'aria-label'), 'ライトモードに切り替える');
  page.click('theme');
  assert.equal(page.document.documentElement.getAttribute('data-theme'), 'light');
  assert.equal(page.text('theme'), '☾');
  assert.equal(page.attr('theme', 'aria-label'), 'ダークモードに切り替える');
  assert.deepEqual(copy(page.writes), [['latch-and-deadbolt-theme', 'light']]);
  assert.equal(boot({ lang: 'en', dark: true, storage: { 'latch-and-deadbolt-theme': 'light' } }).document.documentElement.getAttribute('data-theme'), 'light');
});

test('the page works when storage and the address cannot be written', () => {
  const page = boot({ lang: 'ja', storageThrows: true, historyThrows: true });
  page.click('tab-quiz');
  assert.deepEqual(selected(page), ['quiz']);
  page.click('language');
  page.click('theme');
  assert.equal(page.document.documentElement.lang, 'en');
  assert.deepEqual(copy(page.errors), []);
});

test('the help opens and closes with ×, Esc and a press outside, and gives the focus back', () => {
  const page = boot({ lang: 'ja', rect: node => node.id === 'help' ? { left: 20, top: 40, right: 300, bottom: 520, width: 280, height: 480 } : null });
  page.click('help-open');
  assert.equal(page.visible('help'), true);
  assert.equal(page.active.id, 'help-close');
  page.click('help-close');
  assert.equal(page.visible('help'), false);
  assert.equal(page.active.id, 'help-open');
  page.click('help-open');
  page.need('help').close(); // Esc closes a dialog in the browser.
  assert.equal(page.active.id, 'help-open');
  page.click('help-open');
  page.click('help', { clientX: 100, clientY: 100 });
  assert.equal(page.visible('help'), true, 'a press inside stays open');
  page.click('help', { clientX: 5, clientY: 5 });
  assert.equal(page.visible('help'), false);
  const text = page.need('help').textContent;
  assert.ok(text.includes('実在する製品の名前・型番・寸法は扱いません。画面の扉と錠は架空のもので、大きさは教材のために決めた値です。'));
  // The latch bolt pushed in along its bevel: the drawings show the
  // principle (a plate on the bevel, the latch bolt going in), and the help
  // says what is left out.
  assert.ok(text.includes('ラッチボルトを斜面に沿って押し込む図は、防犯と緊急時の知識のために、原理だけを示す図です。隙間に入った板が斜面を押して、ラッチボルトが扉の中へ押し込まれる所までを見せます。板の作り方や寸法、差し込み方、戸当たりのよけ方は扱いません。使っている扉の隙間に物を差し込んで試さないでください。'));
  assert.equal(text.includes('物を差し込む方法'), false);
  assert.ok(text.includes('扉はドラッグかスライダーで開け閉めできます（矢印キー・Home・Endでも動きます）。'));
  assert.ok(text.includes('立体の図は、ドラッグか向きのボタンで回せます（矢印キーでも回り、Homeキーで最初の向き「斜め上から」に戻ります）。部品の名前のカードの図も、ドラッグと矢印キーで回せます。'));
  // What the view buttons change (the note under the 3D view keeps to the finger and the arrow).
  assert.ok(text.includes('「真上から」「フロント側から」などの向きのボタンでは、見下ろす角度も変わります。'));
  // 合鍵 reads as a copied key in everyday Japanese: the help says 合う鍵.
  assert.ok(text.includes('合う鍵・合わない鍵合う鍵は、その錠に合う正しい鍵です。'));
  assert.ok(!text.includes('合鍵'));
  // Readings of the hard words.
  for (const w of ['蝶番（ちょうつがい）', '木口（こぐち）', '錠箱（じょうばこ）', '受座（うけざ）', '箱受（はこうけ）', '召合錠（めしあわせじょう）']) assert.ok(text.includes(w), w);
  // The names of the tabs in the help never break inside.
  assert.equal(page.need('help').querySelectorAll('.nowrap').filter(n => /^「.+」$/.test(n.textContent)).length, 7);
  // Nor do the readings of the hard words.
  assert.ok(page.need('help').querySelectorAll('.nowrap').some(n => n.textContent === '（めしあわせじょう）'));
});

// The words of the help end with the kinds of lock of card 20 in 座学, each
// with a link to that card. The link closes the help and opens the card
// (the focus stays on the card, not on the button of the help).
test('the help names the kinds of lock, each with a link to card 20 that closes the help and opens the card', () => {
  const TERMS = { ja: ['ピンタンブラー錠', 'ディンプルキー', 'ディスクタンブラー錠', 'ロータリーディスクタンブラー錠', 'ディスクディテイナー錠', 'マスターキー'],
    en: ['Pin tumbler lock', 'Dimple key', 'Wafer tumbler lock', 'Rotary disc tumbler lock', 'Disc detainer lock', 'Master key'] };
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang, hash: '#hook' });
    page.window.scrollTo(0, 2345);
    page.click('help-open');
    const terms = page.need('help').querySelectorAll('dl.terms > div');
    const last = terms.slice(-6);
    assert.deepEqual(last.map(t => t.querySelector('dt').textContent), TERMS[lang]);
    for (const t of last) assert.equal(t.querySelector('dd a[data-lesson]').getAttribute('data-lesson'), '20', t.querySelector('dt').textContent);
    // No other term links to a card.
    assert.equal(terms.slice(0, -6).filter(t => t.querySelector('a[data-lesson]')).length, 0);
    page.document._fire(last[0].querySelector('a[data-lesson]'), 'click', { button: 0 });
    assert.equal(page.visible('help'), false);
    assert.equal(page.attr('tab-learn', 'aria-selected'), 'true');
    assert.equal(page.active.id, 'card-theory-20-head');
    assert.equal(page.scrolled.at(-1).id, 'card-theory-20');
    assert.equal(page.text('card-theory-20-back'), lang === 'ja' ? '← 鎌デッドボルトに戻る' : '← Back to Hook bolt');
    // The way back returns to the tab where the help was opened.
    page.click('card-theory-20-back');
    assert.equal(page.attr('tab-hook', 'aria-selected'), 'true');
    assert.equal(page.window.scrollY, 2345);
    // Closing the help as usual still gives the focus back to its button.
    page.click('help-open');
    page.click('help-close');
    assert.equal(page.active.id, 'help-open');
    assert.deepEqual(copy(page.errors), []);
  }
});

test('a #fragment opens a tab or a scene; unknown ones are ignored and never shown', () => {
  const quiz = boot({ lang: 'ja', hash: '#quiz' });
  assert.deepEqual(selected(quiz), ['quiz']);
  assert.equal(quiz.location.hash, '#quiz');
  // A scene opens the tab of the table and shows the card its module names.
  const scene = boot({ lang: 'ja', hash: '#latch-parts-bevel' });
  assert.deepEqual(selected(scene), ['latch']);
  assert.equal(scene.location.hash, '#latch-parts-bevel');
  assert.equal(scene.scrolled.at(-1).id, 'card-latch-parts');
  assert.equal(scene.active.id, 'card-latch-parts-head');
  const page = boot({ lang: 'ja' });
  page.hash('#door-stop');
  assert.deepEqual(selected(page), ['learn']);
  page.hash('#nope');
  assert.deepEqual(selected(page), ['learn']);
  page.hash('#<img src=x onerror=alert(1)>');
  assert.deepEqual(selected(page), ['learn']);
  assert.doesNotMatch(page.need('app').innerHTML, /onerror|nope/);
  page.hash('#deadbolt');
  assert.deepEqual(selected(page), ['deadbolt']);
  assert.deepEqual(copy(page.errors), []);
});

test('ids: unique, none equal to a tab or a scene, cards start with card-, figures have a fig- name', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang });
    for (const id of TABS) page.click('tab-' + id);
    const ids = page.ids();
    assert.equal(new Set(ids).size, ids.length, 'duplicate ids: ' + ids.filter((id, i) => ids.indexOf(id) !== i));
    for (const id of ids) {
      assert.equal(TABS.includes(id), false, id);
      assert.equal(C.SCENE_NAMES.includes(id), false, id);
    }
    const doc = page.document;
    for (const card of doc.querySelectorAll('article.card')) {
      assert.match(card.id, /^card-[a-z0-9-]+$/);
      assert.ok(doc.getElementById(card.id + '-head'), card.id);
    }
    const figures = doc.querySelectorAll('svg.figure');
    assert.ok(figures.length >= 4);
    const names = figures.map(f => f.getAttribute('data-figure'));
    for (const name of names) assert.match(name, /^fig-[a-z0-9-]+$/);
    assert.equal(new Set(names).size, names.length);
  }
});

test('every tab has its module, registered under its id', () => {
  const page = boot({ lang: 'ja' });
  const L = page.window.LatchCore;
  assert.deepEqual(copy(L.tabModules().map(m => m.id)), TABS);
  for (const m of L.tabModules()) {
    assert.equal(typeof m.panel, 'function', m.id);
    assert.ok(Object.isFrozen(m), m.id);
  }
  // The modules of the figures shared between tabs.
  const W = page.window;
  for (const [name, fns] of [['LatchSolid', ['group', 'bind', 'show', 'stop', 'scene']], ['LatchSection', ['draw', 'drawStrip']],
    ['LatchDoorTab', ['drawHanding']], ['LatchDeadboltTab', ['drawStates']], ['LatchHookTab', ['drawSide', 'drawPlan']], ['LatchToiletTab', ['drawFaces']]]) {
    for (const fn of fns) assert.equal(typeof W[name][fn], 'function', name + '.' + fn);
  }
  assert.deepEqual(copy(W.LatchSolid.SCENES.latch), C.SCENES.latch.filter(n => /solid|parts/.test(n)));
  assert.deepEqual(copy(W.LatchSolid.SCENES.deadbolt), C.SCENES.deadbolt.filter(n => /solid|parts/.test(n)));
  // A module that fails does not take the page with it (the error is reported).
  assert.match(read('app.js'), /function guard\(id, fn\)/);
});

test('scripts and styles load in the order of the modules', () => {
  const html = read('index.html');
  const scripts = [...html.matchAll(/<script defer src="([^"]+)"><\/script>/g)].map(m => m[1]);
  assert.deepEqual(scripts, ['core.js', 'draw.js', 'ui.js', 'solid.js', 'section.js', 'door.js', 'latch.js', 'deadbolt.js', 'hook.js', 'toilet.js', 'learn.js', 'quiz.js', 'app.js']);
  const styles = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map(m => m[1]);
  assert.deepEqual(styles, ['css/base.css', 'css/solid.css', 'css/section.css', 'css/door.css', 'css/bolts.css', 'css/hook.css', 'css/toilet.css', 'css/learn.css', 'css/quiz.css']);
});

// A stand-in for the quiz module that records what the app asks of it.
function probe(record) {
  return win => {
    const UI = win.LatchUI;
    win.LatchCore.register({
      id: 'quiz',
      panel(ctx) { record.panels.push(ctx.lang); return UI.guide(['案内', 'Guide'], ctx) + UI.card({ id: 'card-quiz-probe', num: 1, title: ['問1', 'Question 1'] }, ctx); },
      bind(ctx) { record.ctx = ctx; },
      show() { record.shown += 1; },
      stop(ctx, why) { record.stops.push(why); },
      reveal(opts) { record.opts.push(JSON.stringify(opts)); return { card: 'card-quiz-probe' }; }
    });
  };
}

test('ctx.go opens a tab and shows what its module reveals, or opens a scene', () => {
  const record = { panels: [], stops: [], opts: [], shown: 0, ctx: null };
  const page = boot({ lang: 'ja', skip: ['quiz.js'], inject: probe(record) });
  assert.deepEqual(copy(page.errors), []);
  const ctx = record.ctx;
  assert.equal(ctx.lang, 'ja');
  assert.equal(ctx.t(['日本語', 'English']), '日本語');
  assert.equal(ctx.U('日本語', 'English'), '日本語');
  assert.equal(ctx.tab, 'door');
  assert.equal(typeof ctx.reduced(), 'boolean');
  assert.equal(ctx.$('card-quiz-probe').id, 'card-quiz-probe');
  ctx.go('quiz', { question: 3 });
  assert.deepEqual(selected(page), ['quiz']);
  assert.equal(page.location.hash, '#quiz');
  assert.deepEqual(record.opts, ['{"question":3}']);
  assert.equal(page.active.id, 'card-quiz-probe-head');
  assert.equal(page.scrolled.at(-1).id, 'card-quiz-probe');
  assert.equal(ctx.tab, 'quiz');
  ctx.go('theory-05');
  assert.deepEqual(selected(page), ['learn']);
  assert.equal(page.location.hash, '#theory-05');
  ctx.go('nowhere');
  assert.deepEqual(selected(page), ['learn']);
});

test('the app asks every module to stop before a change of tab, language, help, scene, and on leaving the window', () => {
  const record = { panels: [], stops: [], opts: [], shown: 0, ctx: null };
  const page = boot({ lang: 'ja', skip: ['quiz.js'], inject: probe(record) });
  page.click('tab-latch');
  page.click('help-open'); page.click('help-close');
  page.hash('#door-front');
  page.winEvent('blur');
  page.click('language');
  assert.deepEqual(record.stops, ['tab', 'help', 'scene', 'blur', 'lang']);
  // After a change of language the panel is built again in that language,
  // and bind gets a new ctx.
  assert.deepEqual(record.panels, ['ja', 'en']);
  assert.equal(record.ctx.lang, 'en');
  // show() runs when the tab becomes visible.
  const before = record.shown;
  page.click('tab-quiz');
  assert.equal(record.shown, before + 1);
});

test('a module that throws is reported and the rest of the page still works', () => {
  const page = boot({ lang: 'ja', skip: ['quiz.js'], inject: win => win.LatchCore.register({ id: 'quiz', panel() { throw new Error('broken panel'); }, bind() { throw new Error('broken bind'); } }) });
  assert.equal(page.errors.length, 2);
  assert.match(page.errors[0], /\[quiz\].*broken panel/);
  // The panel falls back to the line "準備中", and the other tabs work.
  assert.equal(page.need('panel-quiz').textContent, '準備中');
  page.click('tab-latch');
  assert.deepEqual(selected(page), ['latch']);
});

test('short tab names: 鎌デッド|ボルト and トイレ|のドア, with only 鎌 left where seven tabs in a row are narrowest', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang });
    const short = id => page.need('tab-' + id).querySelector('.tab-short');
    if (lang === 'ja') {
      assert.equal(short('hook').textContent, '鎌デッドボルト');
      assert.equal(short('hook').querySelector('.tab-mid').textContent, 'デッドボルト');
      assert.equal(short('hook').querySelectorAll('.tab-mid wbr').length, 1);
      assert.equal(short('toilet').textContent, 'トイレのドア');
      assert.equal(short('toilet').querySelectorAll('wbr').length, 1);
      // Below 600px only トイレ shows (のドア is in .tab-wide), and 確認問題
      // breaks after 確認 (an empty .tab-br); the names read aloud stay full.
      assert.equal(short('toilet').querySelector('.tab-wide').textContent, 'のドア');
      assert.equal(short('toilet').firstChild.textContent, 'トイレ');
      assert.equal(short('quiz').textContent, '確認問題');
      const br = short('quiz').querySelector('.tab-br');
      assert.ok(br);
      assert.equal(br.textContent, '');
      assert.equal(br.previousSibling.localName, 'wbr');
      assert.equal(page.attr('tab-toilet', 'aria-label'), 'トイレのドア');
      assert.equal(page.attr('tab-quiz', 'aria-label'), '確認問題');
      assert.equal(page.need('panel-toilet').getAttribute('aria-labelledby'), 'tab-toilet');
    } else {
      assert.equal(short('toilet').textContent, 'Toilet door');
      assert.equal(short('hook').querySelector('.tab-mid'), null);
      // The English names are not cut.
      assert.equal(page.need('app').querySelectorAll('.tab-wide, .tab-br').length, 0);
    }
  }
  const css = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'css', 'base.css'), 'utf8');
  assert.match(css, /@container \(min-width:19\.81rem\) and \(max-width:23\.99rem\)\{\s*\.tab-mid\{display:none\}\s*\}/);
  // Below 600px, as the names turn 12px (the same width).
  assert.match(css, /\.tab-br\{display:none\}\s*@media screen and \(max-width:599\.98px\)\{\s*\.tab-wide\{display:none\}\s*\.tab-br\{display:block\}\s*\}/);
  assert.match(css, /@media\(min-width:600px\)\{[^\n]*\.tabs \[role=tab\]\{font-size:\.875rem\}/);
});

test('the help tells the names used in English sources, in sentences (no line of English words alone)', () => {
  for (const lang of ['ja', 'en']) {
    const page = boot({ lang });
    page.click('help-open');
    const term = page.need('help').querySelectorAll('dl.terms > div').find(t => t.querySelector('dt').textContent === (lang === 'ja' ? '英語の資料で調べるとき' : 'Searching in English'));
    assert.ok(term, lang);
    const words = term.querySelector('dd').textContent;
    for (const name of ['strike plate', 'strike box', 'deadlocking plunger', 'latch guard', 'hookbolt']) assert.ok(words.includes(name), name);
    if (lang === 'ja') {
      assert.match(words, /英語の資料では、受座をstrike plate、受座の裏の箱をstrike boxと呼びます。/);
      // The hook bolt has a name (as in card 1 of the tab, 英語ではフックボルト);
      // only the meeting-stile lock has none found.
      assert.match(words, /鎌デッドボルトはhookboltと呼びます（hook boltと2語でも書きます）。召合錠には、決まった英語の呼び名が見つかっていません。/);
      assert.doesNotMatch(words, /鎌デッドボルトと召合錠には/);
      assert.match(words, /日英の呼び名の一覧はREADMEにあります。/);
    } else {
      assert.match(words, /The hook bolt is also written as one word, hookbolt\. For the meeting-stile lock, no settled English name was found\./);
    }
    assert.deepEqual(copy(page.errors), []);
  }
});

test('printing leaves out the thick line of the focus (a heading or a figure that a scene gave the focus)', () => {
  assert.match(read('css/base.css'), /@media print\{[\s\S]*:focus,:focus-visible\{outline:none!important\}/);
});
