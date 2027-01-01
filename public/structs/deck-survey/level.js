// Height of a surveyed deck in the game. The survey and the game's terrain have different zero levels, and the terrain is a
// 30 m surface model with errors of its own. So only differences are taken from the survey: how far a deck stands above
// the ground roads around it. The shift between the two is read at those roads and carried to the deck, near ones first.
const { hypot, max, min, ceil } = Math;
export const REACH = 420;   // metres an anchor counts for: both chunks at a shared deck end hold the terrain that far out
const CORE = 64, STEP = 3, ROUNDS = 90, FADE = 160;

// anchors: [x, z, surveyed height, drawn ground]. Returns [shift, height of the ground in the survey] or null.
export function shiftAt(anchors, x, z) {
  let sum = 0, shift = 0, base = 0;
  for (const a of anchors) {
    const dx = a[0] - x, dz = a[1] - z, d2 = dx * dx + dz * dz;
    if (d2 >= REACH * REACH) continue;
    const f = 1 - Math.sqrt(d2) / REACH, w = f * f / (d2 + CORE);
    sum += w; shift += w * (a[3] - a[2]); base += w * a[2];
  }
  return sum ? [shift / sum, base / sum] : null;
}

// Even out the shift along the deck, its ends fixed: the bumps of the terrain are not those of the bridge.
function even(v, s, L) {
  const n = max(2, ceil(L / STEP)), a = [];
  for (let i = 0, j = 1; i <= n; i++) { const t = L * i / n; while (j < s.length - 1 && s[j] < t) j++; a[i] = v[j - 1] + (v[j] - v[j - 1]) * min(1, max(0, (t - s[j - 1]) / (s[j] - s[j - 1] || 1))); }
  for (let k = ROUNDS; k--;) { let prev = a[0]; for (let i = 1; i < n; i++) { const y = a[i]; a[i] = .25 * (prev + a[i + 1]) + .5 * y; prev = y; } }
  return s.map(t => { const u = min(n - 1e-6, max(0, t / L * n)), i = u | 0; return a[i] + (a[i + 1] - a[i]) * (u - i); });
}
const ease = t => { t = max(0, min(1, t)); return t * t * (3 - 2 * t); };

// P: the drawn line, survey(x, z): surveyed height there, ground: terrain under each point, lift: road surface over the
// terrain, land: [start, end] comes down to a ground road. Returns new heights, or null where the survey cannot tell.
export function levelDeck(P, survey, anchors, ground, lift, land) {
  const s = [0]; for (let i = 1; i < P.length; i++) s.push(s[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const L = s.at(-1), Z = [], D = [], base = [];
  if (L < 6) return null;
  for (const [x, z] of P) { const y = survey(x, z), q = y === null ? null : shiftAt(anchors, x, z); if (!q) return null; Z.push(y); D.push(q[0]); base.push(q[1]); }
  const S = even(D, s, L), Y = S.map((d, i) => Z[i] + d + lift);
  const reach = land[0] && land[1] ? min(FADE, L / 2) : min(FADE, L * .8), off = [0, 1].map(e => land[e] ? ground.at(e ? -1 : 0) + lift - Y.at(e ? -1 : 0) : 0);
  return Y.map((y, i) => {
    const a = s[i], b = L - s[i];
    y += off[0] * (1 - ease(a / reach)) + off[1] * (1 - ease(b / reach));
    // At a joint with the next deck both take the bare height, so they meet. Between the ends: never into the ground, and over a street with the room the survey shows, up to a lorry's height
    const open = min(ease(a / (land[0] ? 60 : 15)), ease(b / (land[1] ? 60 : 15))), room = max(0, min(4.7, Z[i] - base[i])), least = ground[i] + lift + room * open;
    return least > y ? y + (least - y) * (min(land[0] ? 1 : ease(a / 15), land[1] ? 1 : ease(b / 15))) : y;
  });
}
