// English UI mode (out of bundle, loaded only when the player picks English).
// It does not touch game code: it watches the page and swaps Korean UI text for English from en.json.
// Shop signs, place names, citizen dialogue and other in-world content stay Korean on purpose.
// en.json keys are the Korean source strings; {name} or {0} marks a part that is filled in at runtime.
// A text node or title/placeholder/aria-label is matched whole (spaces squeezed), first exactly, then by pattern.
// Elements inside [translate="no"] are left alone. Switching back to Korean restores the original text.
(() => {
  if (window.__i18n) return;
  const HAN = /[가-힣]/, ATTRS = ['title', 'placeholder', 'aria-label'];
  const SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, NOSCRIPT: 1, CANVAS: 1 };
  const exact = new Map(), pats = [];
  const cache = new Map();
  const orig = new Map(); // Text node -> Korean source
  const outs = new WeakMap(); // Text node -> what we wrote
  const attrOrig = new Map(); // Element -> { attr: Korean source }
  let obs = null, on = false, dictP = null, adds = 0;
  const sq = s => s.replace(/\s+/g, ' ').trim();
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  function compile(d) {
    for (const k of Object.keys(d)) {
      const key = sq(k), v = d[k];
      if (!/\{\w+\}/.test(key)) { exact.set(key, v); continue; }
      const names = [], lits = [];
      const re = key.split(/(\{\w+\})/).map(p => {
        const m = /^\{(\w+)\}$/.exec(p);
        if (m) { names.push(m[1]); return '([\\s\\S]*?)'; }
        if (p) lits.push(p);
        return esc(p);
      }).join('');
      const lit = lits.reduce((a, b) => (b.length > a.length ? b : a), '');
      if (!HAN.test(lits.join(''))) continue; // a pattern with no Korean anchor would match anything
      pats.push({ re: new RegExp('^' + re + '$'), names, v, lit, n: lits.join('').length });
    }
    pats.sort((a, b) => b.n - a.n);
  }
  const part = x => { const t = sq(x); const e = exact.get(t) ?? units(t); return e !== t ? x.replace(t, e) : x; };
  function look(s) {
    const e = exact.get(s);
    if (e != null) return e;
    for (const p of pats) {
      if (!s.includes(p.lit)) continue;
      const m = p.re.exec(s);
      if (!m) continue;
      let v = p.v;
      p.names.forEach((n, i) => { v = v.split('{' + n + '}').join(part(m[i + 1])); });
      return v;
    }
    return null;
  }
  // Numbers with Korean units that UI code glues together ("3,000원", "5분", "12초").
  const units = s => s
    .replace(/(\d[\d,.]*)\s?원/g, '$1 won')
    .replace(/(\d[\d,.]*)\s?분(?![가-힣])/g, '$1 min')
    .replace(/(\d[\d,.]*)\s?초(?![가-힣])/g, '$1s')
    .replace(/(\d[\d,.]*)\s?층(?![가-힣])/g, 'floor $1')
    .replace(/(\d+)\s?호선/g, 'Line $1');
  // Try the whole text, then with number units, then without a leading emoji or symbol prefix.
  function find(t) {
    let r = look(t);
    if (r != null) return r;
    const u = units(t);
    if (u !== t && (r = look(u)) != null) return r;
    const m = /^([^\p{L}\p{N}"'(\[{<]+)([\s\S]+)$/u.exec(u);
    if (m && (r = look(m[2])) != null) return m[1] + r;
    return u !== t ? u : null;
  }
  function tr(s) {
    if (!HAN.test(s)) return s;
    const c = cache.get(s);
    if (c !== undefined) return c;
    const t = sq(s);
    let r = find(t);
    r = r == null ? s : (/^\s*/.exec(s)[0] + r + /\s*$/.exec(s)[0]);
    if (cache.size > 6000) cache.clear();
    cache.set(s, r);
    return r;
  }
  const blocked = el => !el || SKIP[el.nodeName] || el.isContentEditable || !!(el.closest && el.closest('[translate="no"]'));

  function doText(n) {
    const v = n.data;
    if (outs.get(n) === v) return;
    if (!HAN.test(v) || blocked(n.parentElement)) { orig.delete(n); return; }
    const r = tr(v);
    if (r === v) return;
    orig.set(n, v); outs.set(n, r); n.data = r;
    if (++adds > 800) { adds = 0; for (const k of orig.keys()) if (!k.isConnected) orig.delete(k); for (const k of attrOrig.keys()) if (!k.isConnected) attrOrig.delete(k); }
  }
  function doAttr(el, a) {
    const v = el.getAttribute(a);
    if (v == null || !HAN.test(v) || blocked(el)) return;
    const r = tr(v);
    if (r === v) return;
    const o = attrOrig.get(el) || {};
    o[a] = v; attrOrig.set(el, o); el.setAttribute(a, r);
  }
  function walk(root) {
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1) { if (blocked(root)) return; for (const a of ATTRS) if (root.hasAttribute(a)) doAttr(root, a); }
    const w = document.createTreeWalker(root, 5, { acceptNode: n => (n.nodeType === 1 && (SKIP[n.nodeName] || n.getAttribute('translate') === 'no') ? 2 : 1) });
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (n.nodeType === 3) doText(n);
      else for (const a of ATTRS) if (n.hasAttribute(a)) doAttr(n, a);
    }
  }
  function onMut(list) {
    if (!on) return;
    for (const m of list) {
      if (m.type === 'characterData') doText(m.target);
      else if (m.type === 'attributes') { const o = attrOrig.get(m.target); const v = m.target.getAttribute(m.attributeName); if (o && v != null && !HAN.test(v)) continue; doAttr(m.target, m.attributeName); }
      else for (const n of m.addedNodes) walk(n);
    }
  }
  function load() {
    return (dictP ||= fetch(new URL('i18n/en.json', document.baseURI)).then(r => { if (!r.ok) throw new Error('en.json ' + r.status); return r.json(); }).then(compile));
  }
  async function enable() {
    if (on) return;
    on = true;
    document.documentElement.lang = 'en';
    await load();
    if (!on) return;
    walk(document.documentElement);
    obs ||= new MutationObserver(onMut);
    obs.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  function disable() {
    if (!on) return;
    on = false;
    document.documentElement.lang = 'ko';
    if (obs) { onMut(obs.takeRecords()); obs.disconnect(); }
    for (const [n, v] of orig) if (n.isConnected && outs.get(n) === n.data) n.data = v;
    for (const [el, o] of attrOrig) for (const a in o) if (el.isConnected) el.setAttribute(a, o[a]);
    orig.clear(); attrOrig.clear();
  }
  window.__i18n = { enable, disable, tr: s => (on ? tr(s) : s), get on() { return on; } };
})();
