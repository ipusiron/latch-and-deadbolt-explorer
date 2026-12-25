'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT, read, scripts } = require('./harness.cjs');

const jsFiles = fs.readdirSync(ROOT).filter(f => f.endsWith('.js')).sort();
const cssFiles = fs.readdirSync(path.join(ROOT, 'css')).filter(f => f.endsWith('.css')).map(f => 'css/' + f);

test('the page keeps its Content Security Policy and sends no referrer', () => {
  const html = read('index.html');
  assert.match(html, /<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'none'; base-uri 'none'; form-action 'none'">/);
  assert.match(html, /<meta name="referrer" content="no-referrer">/);
  // Only the local scripts (every one of them), loaded with defer, never as modules.
  assert.deepEqual(scripts().slice().sort(), jsFiles);
  assert.equal((html.match(/<script\b/g) || []).length, jsFiles.length);
  assert.doesNotMatch(html, /type="module"|<script>(?!\s*<\/script>)|<style\b|\sstyle=|\son[a-z]+=/i);
  for (const [, href] of html.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)) assert.ok(cssFiles.includes(href), href);
  assert.doesNotMatch(html, /https?:\/\/(?!ipusiron\.github\.io)[^"]+\.(js|css)/);
});

test('no randomness, no network, no new ways to put HTML into the page', () => {
  for (const name of jsFiles) {
    const source = read(name);
    assert.doesNotMatch(source, /Math\.random|fetch\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon|eval\(|new Function|document\.write|insertAdjacentHTML|outerHTML|DOMParser|createContextualFragment|srcdoc|import\(/, name);
    // No inline styles (the CSP allows only the style sheets): position and
    // size come from classes, and figures use SVG attributes.
    assert.doesNotMatch(source, /\.style\b|'style'|"style"|cssText|setProperty\(/, name);
    assert.doesNotMatch(source, /sessionStorage|indexedDB|document\.cookie|setInterval\(/, name);
  }
  // The page goes into #app once; everything after that is DOM.
  const app = read('app.js');
  assert.equal((app.match(/\.innerHTML\s*=/g) || []).length, 1);
  assert.match(app, /\$\('app'\)\.innerHTML = /);
  for (const name of jsFiles.filter(n => n !== 'app.js')) assert.doesNotMatch(read(name), /innerHTML/, name);
});

test('only the language and the theme go into localStorage, under the prefix, and only from core.js', () => {
  for (const name of jsFiles.filter(n => n !== 'core.js')) assert.doesNotMatch(read(name), /localStorage/, name);
  const core = read('core.js');
  assert.match(core, /const PREFIX = 'latch-and-deadbolt-';/);
  assert.deepEqual([...core.matchAll(/localStorage\.(\w+)\(([^,)]+)/g)].map(m => m[1] + ' ' + m[2]), ['getItem PREFIX + name', 'setItem PREFIX + name']);
  assert.match(core, /try \{\s*const value = root\.localStorage\.getItem/);
  assert.match(core, /try \{ root\.localStorage\.setItem/);
  const saves = jsFiles.flatMap(name => [...read(name).matchAll(/savePref\('(\w+)'/g)].map(m => m[1]));
  assert.deepEqual([...new Set(saves)].sort(), ['lang', 'theme']);
});

test('links to other sites open in a new tab without the referrer', () => {
  // Every <a that does not point into the page (href="#…") carries the
  // target and rel in the next few characters of the source.
  let count = 0;
  for (const name of jsFiles) {
    const source = read(name);
    for (const m of source.matchAll(/<a\s/g)) {
      const near = source.slice(m.index, m.index + 260);
      if (/^<a\s[^>]*href="#/.test(near)) continue;
      count += 1;
      assert.ok(near.includes('target="_blank" rel="noopener noreferrer"'), name + ': ' + near.slice(0, 80));
    }
  }
  assert.ok(count >= 3);
  // UI.external builds the same.
  assert.match(read('ui.js'), /target="_blank" rel="noopener noreferrer"/);
});

test('the style sheets load nothing from outside', () => {
  for (const name of cssFiles) {
    const css = read(name);
    assert.doesNotMatch(css, /@import|url\(\s*['"]?https?:|expression\(|(?<![-\w])behavior\s*:/i, name);
  }
});
