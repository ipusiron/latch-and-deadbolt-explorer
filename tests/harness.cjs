'use strict';
// A small stand-in for the browser, enough to run the page in Node without
// dependencies. The markup put in #app is parsed into a tree, so ids,
// attributes, events (with bubbling), focus, details, dialogs, drawing in
// SVG, animation frames and timers all work as in a page.
//
//   const { boot, load } = require('./harness.cjs');
//   const page = boot({ lang: 'en', reduce: true, hash: '#door' });
//   page.click('tab-latch'); page.key('tab-latch', 'ArrowRight');
//   page.$('door-plan').querySelectorAll('[data-part="hinge"]');
//   page.tick(500); page.settle(); page.errors  // console.error calls
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(ROOT, name), 'utf8');
const XHTML = 'http://www.w3.org/1999/xhtml', SVG = 'http://www.w3.org/2000/svg';
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', shy: '\u00ad' };

// The scripts in the order index.html loads them.
function scripts() { return [...read('index.html').matchAll(/<script defer src="([^"]+)"><\/script>/g)].map(m => m[1]); }
function decode(text) {
  return text.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (all, e) => {
    if (e[0] === '#') return String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
    return Object.prototype.hasOwnProperty.call(ENTITIES, e) ? ENTITIES[e] : all;
  });
}
const camel = name => name.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
const kebab = name => name.replace(/[A-Z]/g, c => '-' + c.toLowerCase());

// The links of a node in the tree (its document, its parent and its
// children) are not enumerable. An assertion that fails on a node prints it
// with util.inspect (depth 1000, getters, no custom inspect) and diffs the
// lines: through these links one node printed the whole page again and
// again, and the diff of so many lines took tens of GB. A node now prints
// as itself (its name, attributes and properties), in about a few hundred
// characters. They are still read and written as before.
function links(node, doc) {
  for (const [key, value] of [['ownerDocument', doc], ['parentNode', null], ['childNodes', []]]) {
    Object.defineProperty(node, key, { value, writable: true, configurable: true, enumerable: false });
  }
}
class FakeText {
  constructor(doc, data) { links(this, doc); delete this.childNodes; this.nodeType = 3; this.data = String(data); }
  get textContent() { return this.data; }
  set textContent(v) { this.data = String(v); }
  get nodeName() { return '#text'; }
  remove() { if (this.parentNode) this.parentNode._detach(this); }
  get nextSibling() { return sibling(this, 1); }
  get previousSibling() { return sibling(this, -1); }
}
function sibling(node, step) {
  if (!node.parentNode) return null;
  const list = node.parentNode.childNodes, i = list.indexOf(node);
  return list[i + step] || null;
}

class FakeElement {
  constructor(doc, tag, ns) {
    links(this, doc); this.nodeType = 1; this.namespaceURI = ns || XHTML;
    this.localName = ns === SVG ? tag : tag.toLowerCase();
    this.attrs = new Map(); this.listeners = new Map();
    this.props = { value: '', checked: false, disabled: false };
    this.capture = new Set();
  }
  get tagName() { return this.namespaceURI === SVG ? this.localName : this.localName.toUpperCase(); }
  get nodeName() { return this.tagName; }
  // Attributes, and the properties that reflect them.
  setAttribute(name, value) {
    const v = String(value);
    this.attrs.set(name, v);
    if (name === 'value' && this.localName !== 'option') this.props.value = v;
    if (name === 'disabled') this.props.disabled = true;
    if (name === 'checked') this.props.checked = true;
  }
  getAttribute(name) { return this.attrs.has(name) ? this.attrs.get(name) : null; }
  hasAttribute(name) { return this.attrs.has(name); }
  removeAttribute(name) { this.attrs.delete(name); if (name === 'disabled') this.props.disabled = false; }
  toggleAttribute(name, force) {
    const on = force === undefined ? !this.attrs.has(name) : Boolean(force);
    if (on) this.attrs.set(name, ''); else this.attrs.delete(name);
    return on;
  }
  get id() { return this.getAttribute('id') || ''; }
  set id(v) { this.setAttribute('id', v); }
  get className() { return this.getAttribute('class') || ''; }
  set className(v) { this.setAttribute('class', v); }
  get classList() {
    const node = this;
    const list = () => (node.getAttribute('class') || '').split(/\s+/).filter(Boolean);
    const write = names => node.setAttribute('class', names.join(' '));
    return {
      add(...names) { const l = list(); names.forEach(n => { if (!l.includes(n)) l.push(n); }); write(l); },
      remove(...names) { write(list().filter(n => !names.includes(n))); },
      toggle(name, force) { const on = force === undefined ? !list().includes(name) : Boolean(force); if (on) this.add(name); else this.remove(name); return on; },
      contains(name) { return list().includes(name); },
      get length() { return list().length; },
      [Symbol.iterator]() { return list()[Symbol.iterator](); }
    };
  }
  get dataset() {
    const node = this;
    return new Proxy({}, {
      get(_, key) { return typeof key === 'string' ? (node.getAttribute('data-' + kebab(key)) ?? undefined) : undefined; },
      set(_, key, value) { node.setAttribute('data-' + kebab(key), value); return true; },
      deleteProperty(_, key) { node.removeAttribute('data-' + kebab(key)); return true; },
      has(_, key) { return node.hasAttribute('data-' + kebab(String(key))); },
      ownKeys() { return [...node.attrs.keys()].filter(k => k.startsWith('data-')).map(k => camel(k.slice(5))); },
      getOwnPropertyDescriptor(_, key) { return node.hasAttribute('data-' + kebab(String(key))) ? { enumerable: true, configurable: true, value: node.getAttribute('data-' + kebab(String(key))) } : undefined; }
    });
  }
  get hidden() { return this.attrs.has('hidden'); }
  set hidden(v) { this.toggleAttribute('hidden', Boolean(v)); }
  get open() { return this.attrs.has('open'); }
  set open(v) { this.toggleAttribute('open', Boolean(v)); }
  get tabIndex() {
    const v = this.getAttribute('tabindex');
    if (v !== null) return Number(v);
    return ['button', 'input', 'select', 'textarea', 'a', 'summary'].includes(this.localName) ? 0 : -1;
  }
  set tabIndex(v) { this.setAttribute('tabindex', String(v)); }
  get value() { return this.props.value; }
  set value(v) { this.props.value = String(v); }
  get checked() { return this.props.checked; }
  set checked(v) { this.props.checked = Boolean(v); }
  get disabled() { return this.props.disabled; }
  set disabled(v) { if (v) this.setAttribute('disabled', ''); else this.removeAttribute('disabled'); }
  get lang() { return this.getAttribute('lang') || ''; }
  set lang(v) { this.setAttribute('lang', v); }
  // The tree.
  get children() { return this.childNodes.filter(n => n.nodeType === 1); }
  get firstChild() { return this.childNodes[0] || null; }
  get lastChild() { return this.childNodes[this.childNodes.length - 1] || null; }
  get firstElementChild() { return this.children[0] || null; }
  get nextSibling() { return sibling(this, 1); }
  get previousSibling() { return sibling(this, -1); }
  get nextElementSibling() { let n = this.nextSibling; while (n && n.nodeType !== 1) n = n.nextSibling; return n; }
  get parentElement() { return this.parentNode && this.parentNode.nodeType === 1 ? this.parentNode : null; }
  get isConnected() { let n = this; while (n.parentNode) n = n.parentNode; return n === this.ownerDocument.documentElement; }
  _detach(child) { const i = this.childNodes.indexOf(child); if (i >= 0) this.childNodes.splice(i, 1); child.parentNode = null; }
  _adopt(child) {
    if (typeof child === 'string') child = new FakeText(this.ownerDocument, child);
    if (child.nodeType === 11) { const kids = child.childNodes.slice(); kids.forEach(k => child._detach(k)); return kids; }
    if (child.parentNode) child.parentNode._detach(child);
    child.parentNode = this;
    return [child];
  }
  appendChild(child) { const list = this._adopt(child); this.childNodes.push(...list); return child; }
  append(...kids) { kids.forEach(k => this.appendChild(k)); }
  prepend(...kids) { const first = this.firstChild; kids.forEach(k => this.insertBefore(k, first)); }
  insertBefore(child, ref) {
    if (!ref) return this.appendChild(child);
    const list = this._adopt(child);
    this.childNodes.splice(this.childNodes.indexOf(ref), 0, ...list);
    return child;
  }
  replaceChildren(...kids) { this.childNodes.slice().forEach(k => this._detach(k)); kids.forEach(k => this.appendChild(k)); }
  remove() { if (this.parentNode) this.parentNode._detach(this); }
  contains(other) { for (let n = other; n; n = n.parentNode) if (n === this) return true; return false; }
  get textContent() { return this.childNodes.map(n => n.textContent).join(''); }
  set textContent(v) { this.replaceChildren(); if (v !== '' && v !== null && v !== undefined) this.appendChild(new FakeText(this.ownerDocument, String(v))); }
  get innerHTML() { return this.childNodes.map(serialize).join(''); }
  set innerHTML(markup) {
    this.replaceChildren(...parse(this.ownerDocument, String(markup), this.namespaceURI === SVG ? SVG : XHTML));
    if (this.localName === 'div' && this.id === 'app') this.ownerDocument._appMarkup = String(markup);
  }
  // Finding elements.
  all() { const out = []; const walk = n => n.childNodes.forEach(c => { if (c.nodeType === 1) { out.push(c); walk(c); } }); walk(this); return out; }
  querySelectorAll(selector) { return this.all().filter(n => matches(n, selector, this)); }
  querySelector(selector) { return this.all().find(n => matches(n, selector, this)) || null; }
  matches(selector) { return matches(this, selector, null); }
  closest(selector) { for (let n = this; n && n.nodeType === 1; n = n.parentNode) if (matches(n, selector, null)) return n; return null; }
  // Events (with bubbling to the document and the window).
  addEventListener(type, fn) { if (!this.listeners.has(type)) this.listeners.set(type, []); if (!this.listeners.get(type).includes(fn)) this.listeners.get(type).push(fn); }
  removeEventListener(type, fn) { const l = this.listeners.get(type); if (l && l.includes(fn)) l.splice(l.indexOf(fn), 1); }
  dispatchEvent(event) { return this.ownerDocument._dispatch(this, event); }
  click() { this.ownerDocument._fire(this, 'click', {}); }
  focus() { this.ownerDocument.activeElement = this; this.ownerDocument._focusLog.push(this.id); }
  blur() { if (this.ownerDocument.activeElement === this) this.ownerDocument.activeElement = this.ownerDocument.body; }
  scrollIntoView(opts) { this.ownerDocument._scrolled.push({ id: this.id, node: this, opts }); }
  getBoundingClientRect() { return this.ownerDocument._rect(this); }
  get offsetHeight() { return this.getBoundingClientRect().height; }
  get offsetWidth() { return this.getBoundingClientRect().width; }
  get clientWidth() { return this.getBoundingClientRect().width; }
  get clientHeight() { return this.getBoundingClientRect().height; }
  // Pointers and SVG.
  setPointerCapture(id) { this.capture.add(id); }
  releasePointerCapture(id) { this.capture.delete(id); }
  hasPointerCapture(id) { return this.capture.has(id); }
  getScreenCTM() { return this.ownerDocument._ctm(this); }
  createSVGPoint() { return makePoint(0, 0); }
  getBBox() { return { x: 0, y: 0, width: 0, height: 0 }; }
  // <dialog>.
  showModal() { this.open = true; }
  show() { this.open = true; }
  close() { if (!this.open) return; this.open = false; this.ownerDocument._fire(this, 'close', { bubbles: false }); }
}
class FakeFragment {
  constructor(doc) { links(this, doc); this.nodeType = 11; }
}
['appendChild', 'append', 'insertBefore', 'replaceChildren', '_detach', '_adopt', 'all', 'querySelector', 'querySelectorAll'].forEach(name => {
  FakeFragment.prototype[name] = FakeElement.prototype[name];
});
Object.defineProperty(FakeFragment.prototype, 'textContent', { get() { return this.childNodes.map(n => n.textContent).join(''); } });
Object.defineProperty(FakeFragment.prototype, 'children', { get() { return this.childNodes.filter(n => n.nodeType === 1); } });

function makePoint(x, y) {
  return { x, y, matrixTransform(m) { return makePoint(m.a * this.x + m.c * this.y + m.e, m.b * this.x + m.d * this.y + m.f); } };
}
function makeMatrix(a, b, c, d, e, f) {
  return {
    a, b, c, d, e, f,
    inverse() {
      const det = a * d - b * c;
      return makeMatrix(d / det, -b / det, -c / det, a / det, (c * f - d * e) / det, (b * e - a * f) / det);
    }
  };
}

// ---- Selectors: tag, #id, .class, [attr], [attr="v"], [attr^="v"],
// [attr*="v"], [attr$="v"], :not(simple), :scope, descendant ' ' and
// child '>' combinators, and lists with ','.
function splitTop(text, sep) {
  const out = []; let depth = 0, quote = null, start = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quote) { if (c === quote) quote = null; continue; }
    if (c === '"' || c === "'") quote = c;
    else if (c === '[' || c === '(') depth++;
    else if (c === ']' || c === ')') depth--;
    else if (depth === 0 && c === sep) { out.push(text.slice(start, i)); start = i + 1; }
  }
  out.push(text.slice(start));
  return out;
}
function compound(node, part, scope) {
  let rest = part.trim();
  if (!rest) return true;
  const re = /^(\*|[a-zA-Z][\w-]*)|^#([\w-]+)|^\.([\w-]+)|^\[([\w:-]+)(?:([\^*$|~]?=)\s*(?:"([^"]*)"|'([^']*)'|([^\]\s]+)))?\]|^:not\(([^()]*)\)|^:scope/;
  while (rest) {
    const m = rest.match(re);
    if (!m) throw new Error('Selector not supported by the test DOM: ' + part);
    if (m[0] === ':scope') { if (node !== scope) return false; }
    else if (m[1]) { if (m[1] !== '*' && node.localName.toLowerCase() !== m[1].toLowerCase()) return false; }
    else if (m[2]) { if (node.id !== m[2]) return false; }
    else if (m[3]) { if (!node.classList.contains(m[3])) return false; }
    else if (m[4]) {
      const has = node.hasAttribute(m[4]); if (!has) return false;
      if (m[5]) {
        const v = node.getAttribute(m[4]), want = m[6] ?? m[7] ?? m[8];
        const ok = m[5] === '=' ? v === want : m[5] === '^=' ? v.startsWith(want) : m[5] === '$=' ? v.endsWith(want) : m[5] === '*=' ? v.includes(want) : m[5] === '~=' ? v.split(/\s+/).includes(want) : v === want || v.startsWith(want + '-');
        if (!ok) return false;
      }
    } else if (m[9] !== undefined) { if (compound(node, m[9], scope)) return false; }
    rest = rest.slice(m[0].length);
  }
  return true;
}
function matches(node, selector, scope) {
  return splitTop(selector, ',').some(one => {
    const tokens = one.trim().replace(/\s*>\s*/g, ' > ').split(/\s+(?![^[]*\])/).filter(Boolean);
    const test = (n, i) => {
      if (!compound(n, tokens[i], scope)) return false;
      if (i === 0) return true;
      if (tokens[i - 1] === '>') { const p = n.parentNode; return Boolean(p && p.nodeType === 1 && test(p, i - 2)); }
      for (let p = n.parentNode; p && p.nodeType === 1; p = p.parentNode) if (test(p, i - 1)) return true;
      return false;
    };
    return test(node, tokens.length - 1);
  });
}

// ---- Markup: a parser for the page's own (well-formed) markup, and back.
function parse(doc, html, ns) {
  const rootNode = new FakeFragment(doc);
  const stack = [{ node: rootNode, ns }];
  const re = /<!--[\s\S]*?-->|<\/([a-zA-Z][\w-]*)\s*>|<([a-zA-Z][\w-]*)((?:\s+[^\s"'>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*(\/?)>|([^<]+)/g;
  let m;
  while ((m = re.exec(html))) {
    const top = stack[stack.length - 1];
    if (m[0].startsWith('<!--')) continue;
    if (m[1]) {
      const tag = m[1].toLowerCase();
      for (let i = stack.length - 1; i > 0; i--) if (stack[i].node.localName.toLowerCase() === tag) { stack.length = i; break; }
      continue;
    }
    if (m[2]) {
      const tag = m[2], childNs = tag.toLowerCase() === 'svg' ? SVG : top.ns;
      const node = new FakeElement(doc, childNs === SVG ? tag : tag.toLowerCase(), childNs);
      const attrRe = /([^\s"'>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
      let a;
      while ((a = attrRe.exec(m[3] || ''))) node.setAttribute(a[1], decode(a[2] ?? a[3] ?? a[4] ?? ''));
      if (node.localName === 'input' && node.hasAttribute('checked')) node.props.checked = true;
      top.node.appendChild(node);
      if (!m[4] && !VOID.has(tag.toLowerCase())) stack.push({ node, ns: childNs });
      continue;
    }
    if (m[5]) top.node.appendChild(new FakeText(doc, decode(m[5])));
  }
  return rootNode.childNodes.slice();
}
function escapeText(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function serialize(node) {
  if (node.nodeType === 3) return escapeText(node.data);
  const attrs = [...node.attrs].map(([k, v]) => ' ' + k + '="' + escapeText(v).replace(/"/g, '&quot;') + '"').join('');
  if (VOID.has(node.localName)) return '<' + node.localName + attrs + '>';
  return '<' + node.localName + attrs + '>' + node.childNodes.map(serialize).join('') + '</' + node.localName + '>';
}

// ---- Media queries: widths, motion, color scheme, hover, forced colors.
function evaluate(query, env) {
  return query.split(',').some(alt => alt.split(/\band\b/).every(part => {
    const p = part.trim().replace(/^not\s+/, '');
    if (!p || p === 'screen' || p === 'all') return true;
    if (p === 'print') return false;
    let m = p.match(/\(\s*(min|max)-width\s*:\s*([\d.]+)(px|em|rem)\s*\)/);
    if (m) { const v = Number(m[2]) * (m[3] === 'px' ? 1 : 16); return m[1] === 'min' ? env.width >= v : env.width <= v; }
    m = p.match(/\(\s*(min|max)-height\s*:\s*([\d.]+)(px|em|rem)\s*\)/);
    if (m) { const v = Number(m[2]) * (m[3] === 'px' ? 1 : 16); return m[1] === 'min' ? env.height >= v : env.height <= v; }
    if (/prefers-reduced-motion\s*:\s*reduce/.test(p)) return env.reduce;
    if (/prefers-reduced-motion\s*:\s*no-preference/.test(p)) return !env.reduce;
    if (/prefers-color-scheme\s*:\s*dark/.test(p)) return env.dark;
    if (/prefers-color-scheme\s*:\s*light/.test(p)) return !env.dark;
    if (/forced-colors\s*:\s*active/.test(p)) return env.forced;
    if (/hover\s*:\s*hover/.test(p)) return env.hover;
    if (/pointer\s*:\s*coarse/.test(p)) return !env.hover;
    return false;
  }));
}

// A window with a document, a clock, animation frames, timers, storage,
// history and media queries. options: { lang, search, hash, width,
// height, reduce, dark, forced, hover, storage (saved values),
// storageThrows, historyThrows, rect(node) }.
function makeWindow(options) {
  const o = Object.assign({ search: '', hash: '', width: 390, height: 800, reduce: false, dark: false, forced: false, hover: false, storage: {}, storageThrows: false, historyThrows: false }, options);
  if (o.lang && !o.search) o.search = '?lang=' + o.lang;
  const env = { width: o.width, height: o.height, reduce: o.reduce, dark: o.dark, forced: o.forced, hover: o.hover };
  const win = {};
  const doc = {
    nodeType: 9, title: '', hidden: false, visibilityState: 'visible',
    _focusLog: [], _scrolled: [], _appMarkup: '', listeners: new Map(),
    createElement: tag => new FakeElement(doc, tag, XHTML),
    createElementNS: (ns, tag) => new FakeElement(doc, tag, ns),
    createTextNode: text => new FakeText(doc, text),
    createDocumentFragment: () => new FakeFragment(doc),
    getElementById(id) { doc._asked.add(String(id)); return doc.documentElement.all().find(n => n.id === String(id)) || null; },
    querySelector: sel => doc.documentElement.matches(sel) ? doc.documentElement : doc.documentElement.querySelector(sel),
    querySelectorAll: sel => doc.documentElement.querySelectorAll(sel),
    addEventListener(type, fn) { if (!doc.listeners.has(type)) doc.listeners.set(type, []); doc.listeners.get(type).push(fn); },
    removeEventListener(type, fn) { const l = doc.listeners.get(type); if (l && l.includes(fn)) l.splice(l.indexOf(fn), 1); },
    _asked: new Set(),
    _rect: node => (o.rect && o.rect(node)) || { left: 0, top: 0, right: env.width, bottom: 200, width: env.width, height: 200, x: 0, y: 0 },
    _ctm: node => (o.ctm && o.ctm(node)) || makeMatrix(1, 0, 0, 1, 0, 0),
    _dispatch(target, event) {
      const e = event;
      e.target = target; e.defaultPrevented = false; e._stop = false;
      e.preventDefault = () => { e.defaultPrevented = true; };
      e.stopPropagation = () => { e._stop = true; };
      e.stopImmediatePropagation = () => { e._stop = true; e._now = true; };
      const path = [];
      for (let n = target; n; n = n.parentNode) path.push(n);
      if (target.nodeType === 1 && target.isConnected) path.push(doc, win);
      for (const node of (e.bubbles === false ? [target] : path)) {
        const list = (node.listeners && node.listeners.get(e.type)) || [];
        e.currentTarget = node;
        for (const fn of list.slice()) { fn.call(node, e); if (e._now) break; }
        if (e._stop) break;
      }
      // What the browser does by default.
      if (!e.defaultPrevented && e.type === 'click' && target.nodeType === 1) {
        const summary = target.closest('summary');
        if (summary && summary.parentNode && summary.parentNode.localName === 'details') {
          summary.parentNode.open = !summary.parentNode.open;
          doc._fire(summary.parentNode, 'toggle', { bubbles: false });
        }
        const link = target.closest('a');
        if (link && (link.getAttribute('href') || '').startsWith('#')) win._setHash(link.getAttribute('href'));
      }
      return !e.defaultPrevented;
    },
    _fire(target, type, init) { return doc._dispatch(target, Object.assign({ type, bubbles: true }, init || {})); }
  };
  doc.documentElement = new FakeElement(doc, 'html', XHTML);
  doc.documentElement.innerHTML = '<head><meta name="description" content=""><title></title></head><body><div id="app"></div></body>';
  doc.head = doc.documentElement.querySelector('head');
  doc.body = doc.documentElement.querySelector('body');
  doc.activeElement = doc.body;

  // Time: animation frames every 16ms and timers, on one clock.
  let clock = 1000, frameId = 0, timerId = 0;
  const frames = new Map(), timers = new Map();
  const saved = Object.assign({}, o.storage), writes = [], history = [], errors = [], logs = [];
  const location = {
    protocol: 'file:', pathname: '/index.html', search: o.search, hash: o.hash && o.hash !== '#' ? o.hash : '',
    get href() { return 'file:///index.html' + this.search + this.hash; }
  };
  const cloneState = value => value === undefined || value === null ? null : JSON.parse(JSON.stringify(value));
  const entries = [{ url: location.href, state: null }];
  let at = 0;
  const media = new Map();
  Object.assign(win, {
    document: doc, location, navigator: { userAgent: 'node', language: 'en-US' },
    URL, URLSearchParams,
    console: {
      log: (...a) => logs.push(a), info: (...a) => logs.push(a), warn: (...a) => logs.push(a),
      error: (...a) => errors.push(a.map(v => (v && v.stack) || String(v)).join(' '))
    },
    performance: { now: () => clock },
    requestAnimationFrame(fn) { frameId += 1; frames.set(frameId, fn); return frameId; },
    cancelAnimationFrame(id) { frames.delete(id); },
    setTimeout(fn, ms) { timerId += 1; timers.set(timerId, { fn, at: clock + Math.max(0, Number(ms) || 0) }); return timerId; },
    clearTimeout(id) { timers.delete(id); },
    setInterval() { throw new Error('setInterval is not used in this tool.'); },
    matchMedia(query) {
      if (!media.has(query)) {
        const list = { media: query, listeners: [], addEventListener(type, fn) { this.listeners.push(fn); }, removeEventListener() {}, addListener(fn) { this.listeners.push(fn); }, removeListener() {} };
        Object.defineProperty(list, 'matches', { get: () => evaluate(query, env) });
        media.set(query, list);
      }
      return media.get(query);
    },
    localStorage: {
      getItem(key) { if (o.storageThrows) throw new Error('SecurityError'); return Object.prototype.hasOwnProperty.call(saved, key) ? saved[key] : null; },
      setItem(key, value) { if (o.storageThrows) throw new Error('SecurityError'); saved[key] = String(value); writes.push([key, String(value)]); },
      removeItem(key) { delete saved[key]; }
    },
    // The entries of the session history, as a browser keeps them: a
    // state is a copy (structured clone), and going back or forward fires
    // popstate, then hashchange when the fragment changes.
    history: {
      get state() { return entries[at].state; },
      get length() { return entries.length; },
      replaceState(state, title, url) {
        if (o.historyThrows) throw new Error('SecurityError');
        history.push(String(url));
        const u = new URL(String(url), location.href);
        location.search = u.search; location.hash = u.hash;
        entries[at] = { url: location.href, state: cloneState(state) };
      },
      pushState(state, title, url) {
        if (o.historyThrows) throw new Error('SecurityError');
        history.push(String(url));
        const u = new URL(String(url), location.href);
        location.search = u.search; location.hash = u.hash;
        entries.splice(at + 1);
        entries.push({ url: location.href, state: cloneState(state) });
        at = entries.length - 1;
      },
      back() { win._traverse(-1); },
      forward() { win._traverse(1); },
      go(delta) { win._traverse(Number(delta) || 0); }
    },
    scrollX: 0, scrollY: 0, innerWidth: env.width, innerHeight: env.height, devicePixelRatio: 1,
    scrollTo(x, y) { win.scrollX = typeof x === 'object' ? x.left || 0 : x; win.scrollY = typeof x === 'object' ? x.top || 0 : y; },
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
    ResizeObserver: class { constructor(fn) { this.fn = fn; } observe() {} unobserve() {} disconnect() {} },
    DOMPoint: class { constructor(x = 0, y = 0) { this.x = x; this.y = y; } matrixTransform(m) { return makePoint(m.a * this.x + m.c * this.y + m.e, m.b * this.x + m.d * this.y + m.f); } },
    listeners: new Map(),
    addEventListener(type, fn) { if (!win.listeners.has(type)) win.listeners.set(type, []); win.listeners.get(type).push(fn); },
    removeEventListener(type, fn) { const l = win.listeners.get(type); if (l && l.includes(fn)) l.splice(l.indexOf(fn), 1); },
    // A new fragment (a link to #…, or typed in the address bar): a new
    // entry without a state; popstate, then hashchange.
    _setHash(hash) {
      const next = hash && hash !== '#' ? hash : '';
      if (location.hash === next) return;
      location.hash = next;
      entries.splice(at + 1);
      entries.push({ url: location.href, state: null });
      at = entries.length - 1;
      (win.listeners.get('popstate') || []).slice().forEach(fn => fn({ type: 'popstate', state: null }));
      (win.listeners.get('hashchange') || []).slice().forEach(fn => fn({ type: 'hashchange' }));
    },
    _traverse(delta) {
      const to = at + delta;
      if (!delta || to < 0 || to >= entries.length) return;
      at = to;
      const u = new URL(entries[at].url);
      const before = location.hash;
      location.search = u.search; location.hash = u.hash;
      const state = cloneState(entries[at].state);
      (win.listeners.get('popstate') || []).slice().forEach(fn => fn({ type: 'popstate', state: state }));
      if (location.hash !== before) (win.listeners.get('hashchange') || []).slice().forEach(fn => fn({ type: 'hashchange' }));
    },
    _time: {
      get now() { return clock; },
      // Run what is due up to ms from now: frames every 16ms, timers in time order.
      tick(ms = 16) {
        const end = clock + ms;
        while (clock < end) {
          clock = Math.min(end, clock + 16);
          for (const [id, t] of [...timers].sort((a, b) => a[1].at - b[1].at)) if (t.at <= clock && timers.has(id)) { timers.delete(id); t.fn(); }
          const due = [...frames]; frames.clear();
          for (const [, fn] of due) fn(clock);
        }
      },
      // Run until nothing is waiting (up to a limit).
      settle(limit = 60000) {
        const end = clock + limit;
        while ((frames.size || timers.size) && clock < end) this.tick(16);
        return !(frames.size || timers.size);
      },
      get pending() { return { frames: frames.size, timers: timers.size }; }
    },
    _record: { saved, writes, history, errors, logs, env }
  });
  win.window = win; win.self = win; win.globalThis = win;
  return win;
}

// Run some of the scripts (in this order) in a fresh window. Returns the
// window, whose globals (LatchCore, LatchDiagrams, ...) can be used.
function load(names, options) {
  const win = makeWindow(options || {});
  const context = vm.createContext(win);
  for (const name of names) vm.runInContext(read(name), context, { filename: name });
  return context;
}
// An SVG element in the page, ready to draw into.
function svgIn(win, id) {
  const node = win.document.createElementNS(SVG, 'svg');
  if (id) node.setAttribute('id', id);
  win.document.body.appendChild(node);
  return node;
}

// Load the whole page as index.html does and return helpers.
// options.skip: scripts to leave out (for example 'quiz.js');
// options.inject(win): runs just before app.js (to register a stand-in
// module in place of a skipped one).
function boot(options) {
  const o = options || {};
  const win = vm.createContext(makeWindow(o));
  for (const name of scripts().filter(n => !(o.skip || []).includes(n))) {
    if (name === 'app.js' && o.inject) o.inject(win);
    vm.runInContext(read(name), win, { filename: name });
  }
  const doc = win.document;
  const $ = id => doc.documentElement.all().find(n => n.id === id) || null;
  const need = id => { const node = $(id); if (!node) throw new Error('No element with the id ' + id); return node; };
  const fire = (id, type, init) => doc._fire(need(id), type, init);
  const page = {
    window: win, document: doc, $, need,
    get markup() { return doc._appMarkup; },
    get errors() { return win._record.errors; },
    get saved() { return win._record.saved; },
    get writes() { return win._record.writes; },
    get history() { return win._record.history; },
    get location() { return win.location; },
    get active() { return doc.activeElement; },
    get scrolled() { return doc._scrolled; },
    get asked() { return doc._asked; },
    fire,
    click: (id, init) => fire(id, 'click', Object.assign({ button: 0, clientX: 0, clientY: 0 }, init)),
    key: (id, key, init) => fire(id, 'keydown', Object.assign({ key, shiftKey: false, ctrlKey: false, altKey: false, metaKey: false }, init)),
    input: (id, value) => { need(id).value = String(value); fire(id, 'input'); fire(id, 'change'); },
    toggle: (id, open) => { const node = need(id); node.open = open === undefined ? !node.open : Boolean(open); doc._fire(node, 'toggle', { bubbles: false }); },
    pointer: (id, type, init) => fire(id, type, Object.assign({ pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons: 1, clientX: 0, clientY: 0 }, init)),
    hash: value => win._setHash(value),
    // The browser's back and forward buttons.
    back: () => win.history.back(),
    forward: () => win.history.forward(),
    winEvent: (type, init) => (win.listeners.get(type) || []).slice().forEach(fn => fn(Object.assign({ type }, init || {}))),
    tick: ms => win._time.tick(ms),
    settle: limit => win._time.settle(limit),
    get pending() { return win._time.pending; },
    text: id => need(id).textContent,
    attr: (id, name) => need(id).getAttribute(name),
    ids: () => doc.documentElement.all().map(n => n.id).filter(Boolean),
    get env() { return win._record.env; },
    // Shown on screen: no hidden ancestor, not inside a closed details
    // (except its summary), not in a closed dialog.
    visible: id => {
      for (let n = need(id); n && n.nodeType === 1; n = n.parentNode) {
        if (n.hidden) return false;
        const p = n.parentNode;
        if (p && p.nodeType === 1 && p.localName === 'details' && !p.open && n.localName !== 'summary') return false;
        if (n.localName === 'dialog' && !n.open) return false;
      }
      return true;
    }
  };
  return page;
}

// Values made inside the page (another realm) compare with deepEqual only
// after a copy into this one.
const copy = value => value === undefined ? undefined : JSON.parse(JSON.stringify(value));
// Text of markup (tags removed, entities decoded), for wording checks.
function textOf(markup) { return decode(String(markup).replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim(); }
const idsIn = markup => [...String(markup).matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);

// makeMatrix(a, b, c, d, e, f) and makePoint(x, y): for options.ctm in drag tests
// (the matrix maps the units of a figure to the screen).
module.exports = { ROOT, read, scripts, load, boot, svgIn, makeWindow, makeMatrix, makePoint, parse, serialize, matches, decode, textOf, idsIn, copy, SVG, XHTML };
