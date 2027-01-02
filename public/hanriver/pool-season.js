// When the outdoor pools of the Hangang parks hold water, and the painted floor they show the rest of the year. Out of the main bundle.
// Season of 2026: 19 June to 30 August (Seoul, mediahub.seoul.go.kr/archives/2018519). Jamwon stays shut: it is being rebuilt and is
//   expected back in 2028. In winter the basins stand empty, their pale blue floor bare, as satellite pictures show. Later years are taken
//   to keep the same dates (estimate). Tone of the floor by eye, joints every 5 m are an estimate.
const OPEN = 619, CLOSE = 830;
export const SHUT = { until: 2028, ids: ['281186a9', '8ddbc198', 'da6054a4'] }; // Jamwon, first part of the OpenStreetMap ids
/** Is there water in this pool now? ?season=green|summer fills them, any other season empties them, to look at either */
export function poolFull(id = '', t = Date.now(), q = typeof location < 'u' ? new URLSearchParams(location.search).get('season') : null) {
  const d = new Date(t + 324e5), md = (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
  if (d.getUTCFullYear() < SHUT.until && SHUT.ids.includes(id.slice(0, 8))) return false;
  return q ? q === 'green' || q === 'summer' : md >= OPEN && md <= CLOSE;
}
// Coordinates across the long and short sides, with origin at the outside limits of the floor.
export const jointStep = 5, jointHalfWidth = .03;
export function jointAxes(P) {
  let u = 1, v = 0, m = 0; P.forEach((a, i) => { const b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > m) { m = l; u = (b[0] - a[0]) / l; v = (b[1] - a[1]) / l; } });
  return [[u, v], [-v, u]].map(([c, s]) => { // s1: along the line, s2: across it
    const L = P.map(([x, z]) => [x * c + z * s, z * c - x * s]), lo = Math.min(...L.map(p => p[1])), hi = Math.max(...L.map(p => p[1]));
    return { c, s, L, lo, hi };
  });
}
/** Joints of an empty floor: [[x, z], [x, z]] across the outline P every `step` metres, along its longest side and square to it */
export function joints(P, step = jointStep) {
  const out = [];
  for (const { c, s, L, lo, hi } of jointAxes(P)) {
    for (let w = lo + step / 2; w < hi; w += step) {
      const X = []; L.forEach((a, i) => { const b = L[(i + 1) % L.length]; if (a[1] > w !== b[1] > w) X.push(a[0] + (b[0] - a[0]) * (w - a[1]) / (b[1] - a[1])); });
      X.sort((a, b) => a - b); for (let i = 0; i + 1 < X.length; i += 2) if (X[i + 1] - X[i] > .3) out.push([X[i], X[i + 1]].map(t => [t * c - w * s, t * s + w * c]));
    }
  }
  return out;
}
