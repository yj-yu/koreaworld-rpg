// Small integers in as few bytes as they need, for the survey packs (traffic-ext/toll-gates, props/rest-survey) and their builders.
export function byteWriter() {
  const out = [];
  const u = v => { if (!(v >= 0) || !Number.isInteger(v)) throw Error('Not a whole number: ' + v); while (v > 127) { out.push(v % 128 | 128); v = Math.floor(v / 128); } out.push(v); };
  return { out, u, z: v => u(v < 0 ? -2 * v - 1 : 2 * v), text(s) { const b = new TextEncoder().encode(s); u(b.length); out.push(...b); } };
}
export function byteReader(bytes, start = 0) {
  let o = start;
  const u = () => { let v = 0, s = 1, c; do { c = bytes[o++]; if (c === undefined) throw Error('Truncated pack'); v += (c & 127) * s; s *= 128; } while (c & 128); return v; };
  return { u, z: () => { const v = u(); return v % 2 ? -(v + 1) / 2 : v / 2; }, text() { const n = u(); if (o + n > bytes.length) throw Error('Truncated pack'); return new TextDecoder().decode(bytes.subarray(o, o += n)); },
    skip: n => { o += n; }, get at() { return o; } };
}
