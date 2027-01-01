// Roads beneath the Han River bridges. Loaded in the worker only for tiles by a bridge.
const {max,abs,ceil,round} = Math, INF = 1e9;

// Height of the Han bridge deck over a point, or whether a road there lies
// under it. m: 0 trunk road, 1 bridge end, 2 path, 3 deck itself.
export const hanHit = (bridges, overlaps, clamp) => (x, z, ux, uz, m) => {
  for (const b of bridges) {
    if (m == 1 && b.railOnly || !overlaps(x, z, 0, b.x0, b.z0, b.x1b, b.z1b) || m != 3 && abs(ux * b.ux + uz * b.uz) <= (m == 1 ? .3 : .72)) continue;
    const px = x - b.x1, pz = z - b.z1, s = px * b.ux + pz * b.uz, {sA,sB,D,sa,sb} = b;
    if (abs(px * b.nx + pz * b.nz - (b.off?.[round(s)] || 0)) > b.w * .5 + [s > b.sw0 + 120 && s < b.sw1 - 120 ? 8 : -.5, 10, 18, 2.2][m]) continue;
    // Keep the oblique ground ribbons until the deck covers their full width.
    if (!(m & 1)) { if (s >= (m ? sA + 4 : b.junctionEnd ?? sA + 4) && s <= sB - 4) return 1; continue; }
    const mg = m == 3 ? 4 : 16;
    if (s < sA - mg || s > sB + mg) continue;
    const sc = clamp(s, sA, sB);
    return b.top?.[round(sc)] ?? (sc < sa ? D + (b.yA-D)*(sa-sc)/(sa-sA) : sc > sb ? D + (b.yB-D)*(sc-sb)/(sB-sb) : D);
  }
  return null;
};

// Parts of a ground road that stay clear of the Han bridge decks above it.
export function clipHan(pts, m, hanHit, ht, lp, sdir) {
  const parts = []; let run = [];
  const fls = () => { if (run.length > 1) parts.push(run); run = []; };
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], [ux, uz, L] = sdir(...a, ...b), n = max(1, ceil(L / 8));
    // 간선은 상판이 지면 위로 나온 곳부터만 지운다: 끝단 지중 매입 구간(최대 40 m)에서 지상 도로가 사라져 풀밭 틈이 보이던 문제
    const hit = ([x, z]) => {
      return !!hanHit(x, z, ux, uz, m) && (!!m || (hanHit(x, z, ux, uz, 3) ?? INF) >= ht(x, z) - .25);
    };
    let prev = a, ph = hit(prev);
    if (i == 1 && !ph) run.push(prev);
    for (let k = 1; k <= n; k++) {
      const cur = lp(a, b, k / n), h = hit(cur);
      if (h != ph) {
        let lo = 0, hi = 1, j = 6;
        for (; j--; ) { const md = (lo + hi) * .5; if (hit(lp(prev, cur, md)) == ph) lo = md; else hi = md; }
        const cp = lp(prev, cur, ph ? hi : lo);
        if (ph) run = [cp]; else run.push(cp), fls();
      }
      if (!h) run.push(cur);
      prev = cur; ph = h;
    }
  }
  fls();
  return parts;
}
