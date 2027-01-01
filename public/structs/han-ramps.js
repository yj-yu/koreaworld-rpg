// One-way ramps that join a Han bridge over the water. The map line of such a ramp runs on the bridge's own
// outer carriageway, which can lie outside the drawn deck, so clipping it at a fixed distance left the ramp
// ending in the air beside the bridge. Follow the map until the ramp touches the deck edge, then ease into
// the outer lane. The merge itself is an estimate.
// 한강 다리 위로 합류하는 일방 램프: 상판 가장자리까지 지도선을 따르고, 그 뒤는 바깥 차로로 부드럽게 붙인다.
const { abs, hypot, max, min, round } = Math;
const EDGE = .03; // the ramp lies just under the deck it overlaps
// Mapo, Wonhyo, Dongjak, Dongho, Seongsu and Gwangjin have hand-fitted landings
const FITTED = new Set([8, 9, 12, 15, 16, 23]);

export function deckFrame(b, x, z) {
  const s = (x - b.x1) * b.ux + (z - b.z1) * b.uz;
  return [s, (x - b.x1) * b.nx + (z - b.z1) * b.nz - (b.off?.[round(s)] || 0)];
}
export function deckTop(b, s) {
  s = max(b.sA, min(b.sB, s));
  return b.top?.[round(s)] ?? (s < b.sa ? b.D + (b.yA - b.D) * (b.sa - s) / (b.sa - b.sA) :
    s > b.sb ? b.D + (b.yB - b.D) * (s - b.sb) / (b.sB - b.sb) : b.D);
}

// Reshape P in place. Returns the bridge joined at the start and at the end, if any.
export function joinDeck(r, P, bridges) {
  // explicit one-way bridge ramps of one or two lanes, not the low crossings
  if (r.c > 1 || r.w > 8 || (r.flags & 131) !== 131 || (r.flags >> 5 & 3) === 3 || P.length < 2) return;
  let joins;
  for (const [i, b] of bridges.entries()) {
    if (b.railOnly || FITTED.has(i)) continue;
    const half = b.w / 2, inside = ([x, z]) => x > b.x0 && x < b.x1b && z > b.z0 && z < b.z1b;
    if (!P.some(inside)) continue;
    for (const end of [0, 1]) {
      const Q = end ? P.slice() : P.slice().reverse(); // travel towards the deck
      if (joins?.[1 - end] && Q.length < 3) continue;
      const cut = merge(Q, b, half, r.w);
      if (!cut) continue;
      P.splice(0, P.length, ...(end ? cut : cut.reverse()));
      (joins ||= [])[end] = b;
    }
  }
  if (joins) P.joins = joins;
  return joins;
}

function merge(Q, b, half, w) {
  const on = s => s > b.sA + 4 && s < b.sB - 4, reach = half + w / 2 + 1;
  const last = deckFrame(b, ...Q.at(-1));
  if (abs(last[1]) > half + 8 || !on(last[0])) return;
  // walk back to where the ramp is still clear of the deck
  let i = Q.length - 1;
  while (i > 0 && abs(deckFrame(b, ...Q[i])[1]) <= reach) i--;
  const from = deckFrame(b, ...Q[i]), side = from[1] < 0 ? -1 : 1;
  if (i === Q.length - 1) { // the map line stops just short of the deck
    if (abs(from[1]) <= reach) return;
  } else if (abs(from[1]) <= reach) return;
  if (!Q.slice(0, i + 1).some(p => abs(deckFrame(b, ...p)[1]) > half + 9)) return; // a carriageway beside the deck
  let p = Q[i], q = Q[i + 1];
  if (q) {
    const to = deckFrame(b, ...q), t = (from[1] - side * reach) / (from[1] - to[1]);
    p = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  } else { q = p; p = Q[--i]; const g = q; q = [g[0] * 2 - p[0], g[1] * 2 - p[1]]; p = g; i++; }
  const [s0, l0] = deckFrame(b, ...p), a = Q[i] === p ? Q[i - 1] : Q[i];
  if (!a || !on(s0)) return;
  const [sa, la] = deckFrame(b, ...a), dir = s0 > sa ? 1 : -1, run = abs(s0 - sa), slope = side * (la - l0) / (run || 1);
  if (run < abs(la - l0)) return; // crosses the deck instead of joining it
  const l1 = half - w / 2, D = side * l0 - l1;
  const L = min(max(24, min(90, slope > 0 ? 2 * D / slope : 90)), (dir > 0 ? b.sB - s0 : s0 - b.sA) - 5);
  if (L < 20) return;
  // An opening fitted by hand is already there.
  if ((b.fitted || b.exits)?.[side > 0 ? 1 : 0]?.some(s => abs(s - s0) < 80)) return;
  const out = Q.slice(0, i + 1);
  if (hypot(p[0] - out.at(-1)[0], p[1] - out.at(-1)[1]) > .5) out.push(p);
  const n = max(6, round(L / 6)), m = min(max(slope, 0), 3 * D / L);
  for (let k = 1; k <= n; k++) {
    const t = k / n, s = s0 + dir * L * t;
    // cubic from the ramp's heading to the deck's, never past the lane
    const l = side * (l1 + D * (1 - t) ** 2 * (1 + 2 * t) - m * L * t * (1 - t) ** 2) + (b.off?.[round(s)] || 0);
    out.push([b.x1 + b.ux * s + b.nx * l, b.z1 + b.uz * s + b.nz * l]);
  }
  return out;
}

// Deck height wherever the ramp overlaps the bridge, then back to its own profile.
export function joinHeights(P, Y, w, joins, ground, wet) {
  const n = P.length - 1, D = [0];
  for (let i = 1; i <= n; i++) D[i] = D[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
  for (const end of [0, 1]) {
    const b = joins[end];
    if (!b) continue;
    const at = k => end ? n - k : k;
    let k = 0, d = 0, diff = 0;
    for (; k <= n; k++) {
      const [s, l] = deckFrame(b, ...P[at(k)]);
      if (abs(l) > b.w / 2 + w / 2 + .2) break;
      const y = deckTop(b, s) - EDGE;
      diff = y - Y[at(k)]; Y[at(k)] = y;
    }
    // the rest of the correction dies away at no more than 5 percent extra grade
    const rest = k > n ? 0 : end ? D[n - k + 1] : D[n] - D[k - 1], L = min(rest, max(40, abs(diff) / .033));
    for (; k <= n; k++) {
      d += hypot(P[at(k)][0] - P[at(k - 1)][0], P[at(k)][1] - P[at(k - 1)][1]);
      const u = min(1, d / L);
      if (u >= 1) break;
      Y[at(k)] = max(Y[at(k)] + diff * (1 - u * u * (3 - 2 * u)), ground(...P[at(k)]));
    }
  }
  // Nothing passes under these ramps on the water, so do not sag there: keep to the even grade between the ends.
  const lift = Y.map((y, i) => wet(...P[i]) ? max(0, Y[0] + (Y[n] - Y[0]) * D[i] / D[n] - y) : 0);
  for (let i = 1; i <= n; i++) lift[i] = max(lift[i], lift[i - 1] - .05 * (D[i] - D[i - 1]));
  for (let i = n; i--; ) lift[i] = max(lift[i], lift[i + 1] - .05 * (D[i + 1] - D[i]));
  for (let i = 1; i < n; i++) Y[i] = min(Y[i] + lift[i], max(Y[i], Y[0] + (Y[n] - Y[0]) * D[i] / D[n]));
}
