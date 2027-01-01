// Installed before the game creates the context. Keep counting separate from draw suppression in perf-ab.
export function trackStorage() {
  const P = WebGL2RenderingContext.prototype, buf = new Map(), tex = new Map(), at = new Map();
  const bpp = f => ({6407: 3, 6409: 1, 6410: 2, 6406: 1, 6403: 1, 33319: 2, 32849: 3, 34842: 8, 34836: 16, 33326: 4, 33328: 8, 33325: 2, 33327: 4,
    33321: 1, 33323: 2, 33322: 2, 33330: 1, 33336: 2, 33339: 4, 33340: 8, 36756: 1, 36214: 4, 36208: 16, 33189: 2, 36194: 2, 37808: 1, 37840: 1}[f] || 4);
  let unit = 33984;
  const wrap = (k, f) => { const o = P[k]; P[k] = function (...a) { f.call(this, ...a); return o.apply(this, a); }; };
  wrap('bindBuffer', (t, x) => at.set(t, x));
  wrap('bufferData', (t, d) => { const x = at.get(t); if (x) buf.set(x, typeof d === 'number' ? d : d?.byteLength || 0); });
  wrap('deleteBuffer', x => buf.delete(x));
  wrap('activeTexture', u => { unit = u; });
  wrap('bindTexture', (t, x) => at.set(unit + ':' + t, x));
  const cur = t => at.get(unit + ':' + t), lv = (o, k, n) => { if (o) { const m = tex.get(o) || {}; m[k] = n; tex.set(o, m); } };
  wrap('texImage2D', (...a) => { const s = a.length >= 8 ? [a[3], a[4]] : [a[5].width || a[5].videoWidth || 0, a[5].height || a[5].videoHeight || 0]; lv(cur(a[0]), a[0] + ':' + a[1], s[0] * s[1] * bpp(a[2])); });
  wrap('texImage3D', (...a) => lv(cur(a[0]), 'l' + a[1], a[3] * a[4] * a[5] * bpp(a[2])));
  wrap('compressedTexImage2D', (...a) => lv(cur(a[0]), a[0] + ':' + a[1], typeof a[6] === 'number' ? a[6] : a[6]?.byteLength || 0));
  const storage = (t, n, f, w, h, d = 1) => { let s = 0; for (let i = 0; i < n; i++) { s += w * h * d * bpp(f); w = Math.max(1, w >> 1); h = Math.max(1, h >> 1); } lv(cur(t), 's', s * (t === 34067 ? 6 : 1)); };
  wrap('texStorage2D', storage); wrap('texStorage3D', storage);
  wrap('deleteTexture', x => tex.delete(x));
  window.__glBytes = () => { let b = 0, t = 0; for (const v of buf.values()) b += v; for (const m of tex.values()) for (const k in m) t += m[k]; return [b, t]; };
}
