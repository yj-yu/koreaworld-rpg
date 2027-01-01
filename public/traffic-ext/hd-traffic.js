// NGII HD Map via V-World, KOGL Type 1. Positions and directed links are
// mapped. The association to graph edges, pole offsets and speeds over
// markings are estimates. C1 has no live phases or timing information.
import { hdNear } from './hd-roads.js';
import { deckKey, trafficDeck } from './ramp-traffic.js';
export { deckKey };

const { abs, floor, min, max, hypot } = Math;
const key = (x, z) => floor(x / 40) * 100003 + floor(z / 40);
const radius = 500;
const HUMP = 40/3.6; // a vehicle in a hurry over a speed bump (estimate)

// Index only the ground approaches near the player. The traffic graph's
// 250 m buckets hold edge midpoints, which can be well outside this window.
function segments({ edges, edgeBuckets }, x, z, signalEdge) {
  const grid = new Map();
  for (let i = floor(x / 250) - 6; i <= floor(x / 250) + 6; i++)
    for (let j = floor(z / 250) - 6; j <= floor(z / 250) + 6; j++)
      for (const id of edgeBuckets.get(i * 100003 + j) || []) {
        const e = edges[id];
        if (e.dead || e.tun || e.ring) continue;
        // Expressways, bridges and decks (dk) take surveyed lane centres only.
        // The tiles carry no height, so a stop bar, crossing or speed of the
        // road below must never bind to a deck above it (or the reverse).
        const dk = trafficDeck(e);
        const p = e.pts;
        if (signalEdge && !dk && e.el >= 0 && abs(p.at(-2)-x) <= radius+40 && abs(p.at(-1)-z) <= radius+40) signalEdge(e);
        for (let k = 0; k + 3 < p.length; k += 2) {
          const ax = p[k], az = p[k+1], bx = p[k+2], bz = p[k+3];
          if (min(ax,bx) > x+radius+40 || max(ax,bx) < x-radius-40 ||
              min(az,bz) > z+radius+40 || max(az,bz) < z-radius-40) continue;
          const len = hypot(bx-ax, bz-az);
          if (!len) continue;
          const dx = (bx-ax)/len, dz = (bz-az)/len, right = e.ow || e.sep ? 0 : e.w/4;
          const seg = { e, x:ax-dz*right, z:az+dx*right, dx, dz, len, base:e.cumLen[k/2], deck:dk };
          for (let u = floor(max(x-radius-40,min(ax,bx)-40)/40); u <= floor(min(x+radius+40,max(ax,bx)+40)/40); u++)
            for (let v = floor(max(z-radius-40,min(az,bz)-40)/40); v <= floor(min(z+radius+40,max(az,bz)+40)/40); v++) {
              const cell = u*100003+v;
              if (!grid.has(cell)) grid.set(cell, []);
              grid.get(cell).push(seg);
            }
        }
      }
  return grid;
}

// A stop bar covers one direction. A crossing or bump can cover both.
// Intersect the travelling side of each carriageway with the marking's
// transverse axis, including on oblique and curved approaches.
function project(grid, x, z, ux, uz, width, depth, visit) {
  for (const a of grid.get(key(x,z)) || []) {
    if (a.deck) continue;
    const dot = a.dx*ux+a.dz*uz;
    if (abs(dot) < .86) continue;
    const t = ((x-a.x)*ux+(z-a.z)*uz)/dot;
    if (t < -.1 || t > a.len+.1) continue;
    const lateral = abs((a.x+a.dx*t-x)*uz - (a.z+a.dz*t-z)*ux);
    if (lateral <= width+.8) visit(a.e, a.base+t, lateral, depth/abs(dot));
  }
}

// Infer the approach from the directed lane near the marking. Zero in
// the WFS max-speed field means unknown, never a request to stop.
function lanes(grid, rows, state) {
  for (const [x,z,X,Z,,kmh] of rows) {
    const dx = X-x, dz = Z-z, len = hypot(dx,dz);
    if (!len) continue;
    const cx = x+dx/2, cz = z+dz/2;
    let best, bestD = Infinity, station;
    for (const a of grid.get(key(cx,cz)) || []) {
      if (a.deck || a.dx*dx+a.dz*dz < .94*len) continue;
      const t = (cx-a.x)*a.dx + (cz-a.z)*a.dz;
      if (t < -1 || t > a.len+1) continue;
      const d = abs((cx-a.x)*a.dz-(cz-a.z)*a.dx);
      if (d < bestD && d <= min(7, a.e.w*(a.e.ow || a.e.sep ? .5 : .25)+1)) {
        bestD = d; best = a.e; station = a.base+t;
      }
    }
    if (!best) continue;
    const row = state(best);
    row.links.push([station,len/2,dx/len,dz/len]);
    if (kmh >= 5 && kmh <= 130) row.zones.push([station-len/2,station+len/2,kmh/3.6]);
  }
}

// Lane centres. Each surveyed lane link (A2) is sampled every 4 m and
// projected on the approach it runs along. A 5 m bin of an edge keeps the
// sorted lateral offsets (right of the centreline, the laneOffset sign) of
// the links in its direction, so lane 0 is the lane next to the centre line
// or median, as in the game's own lanes. Duplicates closer than 1.2 m merge.
// Bins whose spacing is below 2.4 m (a taper or a ramp nose) are dropped.
const BIN = 5;
function centres(grid, links, state, rows) {
  // Keep outlying tracks separate. An unclaimed track alone must never
  // create a phantom parallel road in the duplicate-edge check in bind().
  const missed = new Map();
  for (const [x,z,X,Z,number] of links) {
    const len = hypot(X-x,Z-z);
    if (len < .5) continue;
    const ux = (X-x)/len, uz = (Z-z)/len;
    for (let t = min(2,len/2); t < len; t += 4) {
      const px = x+ux*t, pz = z+uz*t;
      // A ground approach keeps every sample it can claim, as before decks
      // took part. A deck or expressway takes only samples no ground road
      // could claim: without heights a lane under a viaduct is ambiguous.
      let best, bestD = Infinity, station, off, deck, deckD = Infinity, deckS, deckO, extra, extraS, extraD;
      for (const a of grid.get(key(px,pz)) || []) {
        if (a.dx*ux+a.dz*uz < .94) continue;
        const u = (px-a.x)*a.dx + (pz-a.z)*a.dz;
        if (u < -1 || u > a.len+1) continue;
        const l = (pz-a.z)*a.dx - (px-a.x)*a.dz, d = abs(l);
        if (d > min(7, a.e.w*(a.e.ow || a.e.sep ? .5 : .25)+1)) {
          // A shifted two-way axis may clip either lane. Retain only
          // aligned, otherwise unclaimed links for a joint check below.
          if ((number === 1 || number === 2) && !a.deck && !a.e.ow && !a.e.sep &&
              d <= a.e.w * .5 + 2 && a.dx*ux+a.dz*uz > .98 && (!extra || d < abs(extraD))) {
            extra = a.e; extraS = a.base+u; extraD = l;
          }
          continue;
        }
        const o = l + (a.e.ow || a.e.sep ? 0 : a.e.w/4);
        // The tails of a fitted deck can be ground links in A2. Let
        // those match their own carriageway instead of the street beside
        // it, but retain the baked lane count along the entire deck.
        if (a.deck && !a.e.deckLanes) { if (d < deckD) { deckD = d; deck = a.e; deckS = a.base+u; deckO = o; } }
        else if (d < bestD) { bestD = d; best = a.e; station = a.base+u; off = o; }
      }
      if (best?.deckLanes) continue;
      if (best) {
        const row = state(best);
        (row.ln ||= []).push(station, off);
        if ((number === 1 || number === 2) && !best.ow && !best.sep && !best.bridge)
          (row.numbered ||= []).push(station,off,number);
      } else if (deck) { const r = state(deck); r.deck = 1; (r.ln ||= []).push(deckS, deckO); }
      else if (extra) {
        if (!missed.has(extra)) missed.set(extra, []);
        missed.get(extra).push(extraS,extra.w*.25+extraD,number);
      }
    }
  }
  for (const [e, samples] of missed) {
    const row = rows.get(e);
    if (!row?.numbered) continue;
    row.missed = true;
    for (const value of samples) row.numbered.push(value);
  }
}

// The map road and directed A2 tracks can differ by more than a lane.
// Require numbered lanes 1 and 2 in both directions on at least half
// the road. Translate the four centres together to the game axis. Their
// distances are surveyed, the position of the median is an estimate.
function recoverPair(e,o,a,b) {
  if (e.fitLanes || o.fitLanes || !a.numbered || !b.numbered || !(a.missed || b.missed) || e.L < 30 ||
      max(e.hd.ln.n,o.hd.ln.n) > 2 || (e.hd.ln.pk?.kind & 3) || (o.hd.ln.pk?.kind & 3)) return;
  // Allow two 2.4 m intervals, the opposing gap and outside kerb margins.
  const right = edge => edge.crA ? min(...edge.crA) : edge.cr || edge.w*.5;
  if (min(e.w,o.w,right(e)+right(o)) < 10.5) return;
  const bins = [];
  for (const r of [a,b]) {
    const data = r.numbered;
    for (let i=0; i<data.length; i+=3) {
      const k = floor((r === a ? data[i] : e.L-data[i])/BIN);
      const j = data[i+2]+(r === a ? -1 : 1);
      if (k < 0 || k*BIN >= e.L) continue;
      const bin = bins[k] ||= [];
      // Two diverging paths with the same number indicate a junction.
      // Discard that cross-section whichever survey row was visited first.
      const v = data[i+1];
      if (bin[j] === undefined) bin[j] = v;
      else if (abs(bin[j]-v) > .65) bin[j] = NaN;
    }
  }
  const forward = [], reverse = [];
  for (let k=0; k<bins.length; k++) if (bins[k]) {
    const [x,X,y,Y] = bins[k], gap = x+y;
    if (!(X-x >= 2.5 && X-x <= 3.8 && Y-y >= 2.5 && Y-y <= 3.8 && gap >= 2.4 && gap <= 4.5)) continue;
    const s = min((k+.5)*BIN, e.L), shift = (x-y)*.5;
    forward.push(s,x-shift,s,X-shift);
    reverse.push(e.L-s,y+shift,e.L-s,Y+shift);
  }
  if (forward.length/4*BIN < e.L*.5) return;
  const p = laneTable(e,forward,false), q = laneTable(o,reverse,false);
  if (p?.n === 2 && q?.n === 2) {
    // Keep measured tables visible when they already contain both lanes.
    // Only the fitted positions are used for motion on the game road.
    for (const [edge,fit] of [[e,p],[o,q]]) {
      if (edge.hd.ln.n === 2 && !edge.hd.ln.pk) edge.hd.ln.aligned = fit.at;
      else edge.hd.ln = fit;
      edge.hd.ln.estimatedMedian = true;
      const back = edge === e ? o : e;
      edge.hd.ln.otherKerb = raw => raw ? back.crRaw : back.crA;
    }
  }
}

function laneTable(e, list, deck) {
  if (globalThis.__noHdLn) return null;
  const bins = [], raw = [];
  for (let i = 0; i < list.length; i += 2) {
    const k = floor(list[i]/BIN);
    if (k < 0 || k*BIN > e.L) continue;
    (bins[k] ||= []).push(list[i+1]);
  }
  const counts = [];
  for (let k = 0; k < bins.length; k++) {
    const v = bins[k];
    if (!v) continue;
    v.sort((a,b) => a-b);
    const out = [];
    for (let i = 0; i < v.length;) {
      let j = i, sum = 0;
      while (j < v.length && v[j]-v[i] < 1.2) sum += v[j++];
      out.push(sum/(j-i)); i = j;
    }
    let ok = true;
    for (let i = 1; i < out.length; i++) if (out[i]-out[i-1] < 2.4) ok = false;
    raw[k] = out;
    bins[k] = ok ? Float32Array.from(out) : null;
    if (ok) counts.push(out.length);
  }
  // Too few surveyed bins: keep the estimated lanes for the whole edge.
  if (counts.length < max(2, e.L/BIN*.3)) return null;
  // Lower median: a pocket as long as the through part must not count as a
  // through lane (lane 0 would then be the pocket for every car).
  counts.sort((a,b) => a-b);
  const n = counts[(counts.length-1) >> 1], ref = new Float64Array(n);
  let m = 0;
  for (const b of bins) if (b && b.length === n) { m++; for (let i = 0; i < n; i++) ref[i] += b[i]; }
  for (let i = 0; i < n; i++) ref[i] /= m;
  // A deck or expressway table must sit on its own carriageway.
  if (deck && (n > 6 || ref.some(v => abs(v) > e.w*.5+1.5))) return null;
  // Follow the ordered group even when it drifts more than a lane width
  // across the edge. Use the mean offsets only to distinguish extra
  // turn pockets from the through lanes.
  // The surveyed links step by 0.1 to 0.5 m between bins. Fill the gaps,
  // smooth over 25 m and read between bin centres, or every car follows
  // the steps with a little sideways twitch (traffic-natural slip).
  const K = bins.length, P = Array.from({length:n}, () => new Float32Array(K).fill(NaN));
  for (let k = 0; k < K; k++) {
    const b = bins[k];
    // A missing centre is a gap in the survey, never a second logical
    // lane on the closest remaining path. Fit an ordered run of n lanes.
    // Extra lanes at a turn pocket may enter at either edge. All lanes
    // share the same valid stations and interpolation weights.
    if (!b || b.length < n) continue;
    let first = 0, cost = Infinity;
    for (let j = 0; j <= b.length - n; j++) {
      let error = 0;
      for (let i = 0; i < n; i++) error += abs(b[j+i]-ref[i]);
      if (error < cost) { first = j; cost = error; }
    }
    for (let i = 0; i < n; i++) P[i][k] = b[first+i];
  }
  const W = [1,2,3,2,1];
  for (const row of P) {
    let last = -1;
    for (let k = 0; k < K; k++) if (row[k] === row[k]) {
      if (last < 0) row.fill(row[k], 0, k);
      else for (let j = last+1; j < k; j++) row[j] = row[last] + (row[k]-row[last])*(j-last)/(k-last);
      last = k;
    }
    row.fill(row[last], last+1);
    const src = row.slice();
    for (let k = 0; k < K; k++) {
      let sum = 0, wt = 0;
      for (let d = -2; d <= 2; d++) if (k+d >= 0 && k+d < K) { sum += src[k+d]*W[d+2]; wt += W[d+2]; }
      row[k] = sum/wt;
    }
    // A nearest-lane switch beside a ramp can be several metres in one
    // 5 m bin. Limit the change from both travel directions. Applying
    // the same bounds to all lanes preserves their lateral order.
    const d = deck ? .55 : .85;
    let back=row[K-1];
    src[0]=row[0];
    for(let k=1;k<K;k++)src[k]=max(src[k-1]-d,min(src[k-1]+d,row[k]));
    for(let k=K-1;k>=0;k--) {
      back=max(back-d,min(back+d,row[k]));
      row[k]=.5*(src[k]+back);
    }
  }
  const pk = deck ? null : pocket(e, raw, P[0]);
  const read = (row, s) => {
    const f = max(0, min(K-1, s/BIN-.5)), k = floor(f), t = f-k;
    return k+1 < K ? row[k] + (row[k+1]-row[k])*t : row[k];
  };
  // pk: a surveyed left-turn pocket. A left turner in lane 0 moves into it
  // from s0 (see speed below); before s0 its row is lane 0's own centre.
  if (pk) { pk.at = s => read(pk.row, s); pk.l0 = s => read(P[0], s); }
  // Fractional lanes (a scooter filtering between lanes 0 and 1) read lane 0.
  return { n, pk, at(s, lane) { return read(P[max(0, min(lane | 0, n-1))], s); } };
}

// Left-turn pocket (좌회전 전용차로): an extra surveyed lane opening left of
// lane 0 and running on to the end of the approach. Korean junction design
// opens it with a taper and keeps it 30 to 60 m or more. The lane table above
// maps every bin to the through lanes, so this extra lane is otherwise lost.
// Being left of lane 0 at a junction approach is taken as a left (or U)
// turn lane. The survey's own arrows are not in the tiles: an estimate.
// raw holds every bin's merged centres, taper bins included, and lane0 is
// lane 0's filled and smoothed row. The pocket row starts on lane 0 and
// follows the surveyed taper out, so a car moving in follows the paint.
function pocket(e, raw, lane0) {
  const K = lane0.length, row = new Float32Array(K).fill(NaN);
  let k1 = -1, k0 = -1;
  for (let k = min(K, raw.length)-1, gap = 0; k >= 0; k--) {
    let v = -Infinity;
    for (const o of raw[k] || []) if (o < lane0[k]-.9 && o > v) v = o;
    if (v > -Infinity) { row[k] = v; if (k1 < 0) k1 = k; k0 = k; gap = 0; }
    else if (k1 >= 0 && (raw[k] || ++gap > 2)) break;
  }
  // The links stop at the stop line (or before the crossing).
  if (k1 < 0 || e.L-(k1+1)*BIN > 30 || (k1-k0+1)*BIN < 20) return null;
  // A full lane width somewhere, not a kerb line or a wider lane 0.
  let wide = 0;
  for (let k = k0; k <= k1; k++) if (lane0[k]-row[k] >= 2.6) wide++;
  if (wide*BIN < 10) return null;
  let last = k0;
  for (let k = k0+1; k <= k1; k++) if (row[k] === row[k]) {
    for (let j = last+1; j < k; j++) row[j] = row[last]+(row[k]-row[last])*(j-last)/(k-last);
    last = k;
  }
  // Widen monotonically: the taper only opens towards the stop line.
  for (let k = k0+1; k <= k1; k++) row[k] = min(row[k], row[k-1]+.15);
  const src = row.slice();
  for (let k = k0; k <= k1; k++) {
    let sum = 0, wt = 0;
    for (let d = -1; d <= 1; d++) if (k+d >= k0 && k+d <= k1) { sum += src[k+d]*(2-abs(d)); wt += 2-abs(d); }
    row[k] = sum/wt;
  }
  for (let k = 0; k < K; k++) row[k] = k < k0 ? lane0[k] : min(k > k1 ? row[k1] : row[k], lane0[k]-.5);
  return { s0: k0*BIN, row };
}

// What the pocket is for, read from the surveyed lane links themselves:
// the tiles have no arrows, but the links that leave the pocket lane at the
// stop line do turn. Follow every branch from the pocket lane over the
// junction (up to 150 m) and record how it ends: 1 left, 2 U-turn, 4 on
// straight ahead. A pocket with no link out of it keeps 3 (an estimate).
// heads: link start points on a 2 m grid, built once per bind.
function pocketKind(e, pk, links, heads) {
  const p = e.pts, ex = p.at(-2), ez = p.at(-1), hx = e.dx1, hz = e.dz1;
  const seen = new Set(), todo = [];
  let kind = 0;
  for (let i = floor(ex/2)-22; i <= floor(ex/2)+22; i++)
    for (let j = floor(ez/2)-22; j <= floor(ez/2)+22; j++)
      for (const r of heads.get(i*100003+j) || []) {
        // The pocket lane itself, or a turn link starting where it ends
        // (the survey does not always join them).
        const [x,z,X,Z] = links[r], len = hypot(X-x,Z-z);
        if (len < .5) continue;
        const al = (x-ex)*hx+(z-ez)*hz, off = (z-ez)*hx-(x-ex)*hz, s = min(e.L, e.L+al);
        const f = ((X-x)*hx+(Z-z)*hz)/len, g = ((X-x)*hz-(Z-z)*hx)/len;
        if (al < -40 || al > 12 || s < pk.s0 || !(f > .8 && al < 2 || g > .2 && f > -.2 && al > -25)) continue;
        const po = pk.at(s);
        if (abs(off-po) < 1.2 && abs(off-po) < abs(off-pk.l0(s))-.6) { seen.add(r); todo.push([r,0,null]); }
      }
  // A branch that has turned left runs on 25 m more: a U-turn keeps
  // turning, a left turn straightens out on the cross street.
  while (todo.length && seen.size < 400) {
    const [r, d, t] = todo.pop(), [x,z,X,Z] = links[r], len = hypot(X-x,Z-z) || 1;
    const ux = (X-x)/len, uz = (Z-z)/len, F = ux*hx+uz*hz, G = ux*hz-uz*hx;
    if (G < -.7) continue;
    const turned = t ?? (G > .7 || F < -.7 ? d : null);
    let next = false;
    if (d+len < 150 && (turned == null || d+len < turned+25))
      for (let i = floor(X/2)-1; i <= floor(X/2)+1; i++)
        for (let j = floor(Z/2)-1; j <= floor(Z/2)+1; j++)
          for (const q of heads.get(i*100003+j) || []) {
            const [a,b,A,B] = links[q], l = hypot(A-a,B-b);
            if (seen.has(q) || l < .3 || hypot(a-X,b-Z) > .8 || ((A-a)*ux+(B-b)*uz)/l < .3) continue;
            seen.add(q); todo.push([q,d+len,turned]); next = true;
          }
    if (next) continue;
    if (F < -.5) kind |= 2;
    else if (G > .5) { kind |= 1; pk.end ||= [X, Z]; }
    else if (F > .9 && (X-ex)*hx+(Z-ez)*hz > 20) kind |= 4;
  }
  return kind || 3;
}

function hold(row, end, range) {
  let best = Infinity, line, crossing;
  for (const [s,d] of row.bars) {
    if (s < 3 || s > end-1 || end-s > range) continue;
    const linked = row.links.some(([t,r]) => t-r <= s+3 && t+r >= s-10);
    const score = d + (linked ? 0 : 5) + abs(end-s-12)*.2;
    if (score < best) { best = score; line = s; }
  }
  for (const [s,r] of row.crossings) {
    if (s < 3 || s > end+1 || end-s > range || line != null && abs(s-line) > 12) continue;
    crossing = min(crossing ?? Infinity, s-r-1);
  }
  // The front bumper waits just behind the stripe or before the near
  // edge of the crossing if the survey has no stripe for this approach.
  const station = min(line == null ? Infinity : line-.4, crossing ?? Infinity);
  return station > 2 && station < end ? station : null;
}

// Only move an existing vehicle head, preserving its axis, controller
// and aspect. C1 locates a lamp, not the base of the cantilevered pole.
// Match a single approach per point, then repeat the normal sidewalk,
// building and road clearance checks whenever nearby chunks change.
function anchorHeads(approaches, signals, touched) {
  const slots = new Map();
  for (const [x,z,type] of signals) {
    if (+type !== 1 && +type !== 2) continue;
    let best, score = Infinity;
    for (const a of approaches) {
      const dx = x-a.L[0], dz = z-a.L[1];
      const f = dx*a.ux+dz*a.uz, right = dz*a.ux-dx*a.uz;
      if (f < 2 || f > 40 || right < -.5 || right > 18) continue;
      const d = abs(f-a.span*.76)+abs(right-a.span*.48+2.35)+a.penalty;
      if (d < score) { score = d; best = a; }
    }
    if (!best || score > 18) continue;
    const {L,ax,ux,uz} = best;
    if (!slots.has(L)) slots.set(L, []);
    const list = slots.get(L);
    const slot = list.find(h => h.ax === ax && h.ux*ux+h.uz*uz > 0);
    if (!slot) list.push({x,z,ax,ux,uz,score});
    else if (score < slot.score) Object.assign(slot,{x,z,ux,uz,score});
  }
  for (const [L, list] of slots) {
    touched.add(L);
    L.hd = (heads, clear) => {
      if (!heads) return;
      const out = heads.slice();
      for (let i=0; i<heads.length; i++) {
        const [ax,,,yaw] = heads[i], ux = Math.sin(yaw), uz = Math.cos(yaw);
        const h = list.find(v => v.ax === ax && v.ux*ux+v.uz*uz > .8);
        if (!h) continue;
        for (let arm = 2.35; arm <= 6.35; arm += 1) {
          const x = h.x-uz*arm+ux*.16, z = h.z+ux*arm+uz*.16;
          if (!clear(x,z) || out.some((p,j) => j !== i && hypot(x-p[1],z-p[2]) < 3.5)) continue;
          out[i] = [ax,x,z,yaw];
          break;
        }
      }
      return out;
    };
  }
}

// Yeongdong-daero works. The road graph projects the mid-block head
// beyond the southbound pair and misses the diverted northbound road.
// Reuse that controller only while it remains nearest to all four
// crossing centres. Never infer a new phase from isolated HD markings.
function fitDetour(rows,lights) {
  let south,north;
  for(const e of rows.keys()) if(e.ow && !e.kr && e.w===18) {
    if(e.ri===12639 && deckKey(e)===2563401683)south=e;
    if(e.ri===12647 && deckKey(e)===177421411)north=e;
  }
  if(south?.ms?.length!==1 || !north || north.ms?.length || north.el>=0)return;
  const [s,id,axis]=south.ms[0], L=lights[id];
  if(!L?.real || L.dup>=0 || !(L[6]&8) || axis!==0 || abs(s-352.78)>.02 ||
     abs(L[0]-7385.4)+abs(L[1]-6123)>.1 || abs(L[2]-.394)+abs(L[3]-.919)>.01)return;
  const controls=[], pairs=[
    [south,322.11,[[329.80,7364.34,6107.03],[335.08,7366.43,6111.88]]],
    [north,95.80,[[103.67,7414.50,6108],[108.97,7412.39,6103.14]]]
  ];
  for(const [e,bar,centres] of pairs) {
    const row=rows.get(e), local=([s])=>abs(s-bar)<24;
    const bars=row.bars.filter(local), pair=row.crossings.filter(local).sort((a,b)=>a[0]-b[0]);
    if(bars.length!==1 || abs(bars[0][0]-bar)>.02 || pair.length!==2)return;
    for(const [i,[t,x,z]] of centres.entries()) {
      if(abs(pair[i][0]-t)>.02 || abs(pair[i][1]-2.4)>.01)return;
      const d=(x-L[0])**2+(z-L[1])**2;
      if(d>=((L[7]||12)+18)**2 || lights.some(p=>p && p!==L && (x-p[0])**2+(z-p[1])**2<=d))return;
    }
    controls.push([row,bars[0][0]-.4]);
  }
  // Route stops and AI use the same 3.7 m setback without hd.mid.
  for(const [row,stop] of controls)row.control=[[stop+3.7,id,axis]];
}

function bind(graph, x, z, data, touched, stopRem) {
  const { links=[], stops=[], crossings=[], bumps=[], signals=[] } = data;
  if (!links.length && !stops.length && !crossings.length && !bumps.length && !signals.length) return;
  const rows = new Map(), approaches = [];
  const state = e => {
    if (!rows.has(e)) rows.set(e, {links:[], bars:[], crossings:[], zones:[]});
    return rows.get(e);
  };
  const grid = segments(graph,x,z,signals.length && state);
  lanes(grid,links,state);
  centres(grid,links,state,rows);
  for (const [x,z,X,Z] of stops) {
    const len = hypot(X-x,Z-z);
    if (len < 1) continue;
    project(grid,(x+X)/2,(z+Z)/2,(Z-z)/len,(x-X)/len,len/2,0,
      (e,s,d) => state(e).bars.push([s,d]));
  }
  for (const [x,z,u,v,w,d] of crossings) project(grid,x,z,u,v,w,d,(e,s,_,r) => {
    state(e).crossings.push([s,r]);
    state(e).zones.push([s-r,s+r,30/3.6]);
  });
  for (const [x,z,u,v,w,d] of bumps) project(grid,x,z,u,v,w,d,
    (e,s,_,r) => state(e).zones.push([s-r,s+r,15/3.6,HUMP]));
  if (abs(x-7385)<radius+40 && abs(z-6123)<radius+40) fitDetour(rows,graph.lights);
  // Two graph edges between the same nodes (one carriageway drawn twice)
  // would get the same surveyed lanes, and their entry gates are separate,
  // so cars entered both side by side into one lane. Keep their estimates.
  const pair = new Map();
  let heads;
  for (const e of rows.keys()) if (e.u >= 0 && e.v >= 0) {
    const k = e.u*1048576+e.v;
    pair.set(k, (pair.get(k) || 0)+1);
  }
  for (const [e,row] of rows) {
    if (row.ln && pair.get(e.u*1048576+e.v) > 1) row.ln = null;
    const L = !row.deck && graph.lights[e.el], hd = { zones:row.zones, ln:row.ln && laneTable(e,row.ln,row.deck), fallback:undefined, mid:undefined, lm:undefined, prior:undefined, control:undefined };
    if (hd.ln?.pk) {
      if (!heads) {
        heads = new Map();
        for (let r = 0; r < links.length; r++) {
          const k = floor(links[r][0]/2)*100003+floor(links[r][1]/2);
          if (!heads.has(k)) heads.set(k, []);
          heads.get(k).push(r);
        }
      }
      hd.ln.pk.kind = pocketKind(e,hd.ln.pk,links,heads);
    }
    if (L && !(L.dup >= 0)) {
      const station = hold(row,e.L,min(40,(L[7] || 12)+18));
      // stopRem also identifies sharp forks. Preserve their extra queue
      // setback so a waiting vehicle cannot obstruct the opposing exit.
      if (station != null) {
        const fallback = stopRem(e);
        if (e.forkExit == null) { hd.fallback = fallback; e.sr = e.L-station; }
      }
      let ux = e.dx1, uz = e.dz1, dist = 25;
      for (const [s,r,u,v] of row.links) {
        const d = abs(s-(station ?? e.L))-r;
        if (d < dist && u*e.dx1+v*e.dz1 > .9) { ux = u; uz = v; dist = d; }
      }
      // Some regional tiles contain C1 alone. Match only close to an
      // existing signal approach if no bar, crossing or directed lane
      // supports the heading. Never create a control from a lamp.
      const penalty = station != null || dist < 25 ? 0 : 11;
      approaches.push({L,ax:e.ea,ux,uz,span:L[7] || 12,penalty});
    }
    if (row.control) { hd.prior=e.ms; e.ms=hd.control=row.control; }
    if (e.ms) for (const q of e.ms) {
      const s = hold(row,q[0]+3,22);
      if (s != null) (hd.mid ||= new Map()).set(q,s);
    }
    if (hd.fallback != null || hd.mid || hd.zones.length || hd.ln) { touched.add(e); e.hd = hd; }
  }
  // Both directions of a two-way map road use the same centreline in
  // reverse. Pair only those exact shapes. An adjacent one-way ramp or
  // a different route joining the same two nodes has its own lanes.
  for (const [e, row] of rows) {
    if (row.deck || e.ow || e.sep || !e.hd?.ln || e.u === e.v) continue;
    for (const id of graph.nodes[e.v]?.[3] || []) {
      const opposite = graph.edges[id];
      if (opposite.v !== e.u || opposite.ri !== e.ri || opposite.ow || opposite.sep ||
          !rows.has(opposite) || rows.get(opposite).deck) continue;
      if (opposite.hd?.ln ? id >= e.id : e.L >= 2*BIN) continue;
      const a = e.pts, b = opposite.pts;
      if (a.length !== b.length) continue;
      let i = 0;
      for (let j = b.length - 2; j >= 0 && a[i] === b[j] && a[i+1] === b[j+1]; j -= 2) i += 2;
      if (i !== a.length) continue;
      // Less than two bins may survive on one side of a short link.
      // Mixing that partial track with the reverse estimate can place
      // two cars in one lane. Use the same road estimate on both sides.
      if (!opposite.hd?.ln) { e.hd.ln = null; break; }
      recoverPair(e,opposite,row,rows.get(opposite));
      e.hd.ln.facing = { n: opposite.hd.ln.n, at: opposite.hd.ln.aligned || opposite.hd.ln.at };
      opposite.hd.ln.facing = { n: e.hd.ln.n, at: e.hd.ln.aligned || e.hd.ln.at };
    }
  }
  medians(rows);
  anchorHeads(approaches,signals,touched);
}

// Room in the pocket beside and just ahead of this car. Its occupants are
// tracked here (pk.q) so the core needs no extra list. A full pocket
// leaves the car in lane 0, queueing behind it as drivers really do.
// Divided roads: the game puts the median halfway between the two one-way
// map lines (e.sep apart). Where the survey has lane 0 further left (map
// lines drawn wide of their carriageways, Sinchon edge 9517: lines 4.5 m
// apart, lane 0 2.7 m left of its line), the halfway limit pushed cars a
// metre and a half right, onto the line between lanes 0 and 1. If the
// opposite line also has surveyed lanes (so its cars keep to the survey
// too), let lane 0 reach its surveyed place (core laneSpan reads hd.lm).
function medians(rows) {
  const seps = [];
  for (const e of rows.keys()) if (e.sep && e.hd?.ln && !rows.get(e).deck && e.pts?.length >= 4) seps.push(e);
  for (const e of seps) {
    const p0 = e.pts, k = p0.length, ex = p0[k-2]-p0[0], ez = p0[k-1]-p0[1], el = hypot(ex,ez);
    if (el < 20) continue;
    const tx = ex/el, tz = ez/el;
    for (const o of seps) {
      if (o === e) continue;
      const q = o.pts, j = q.length, ox = q[j-2]-q[0], oz = q[j-1]-q[1], ol = hypot(ox,oz);
      if (!ol || (ox*tx+oz*tz)/ol > -.9) continue;
      const dx = o.mx-e.mx, dz = o.mz-e.mz, lat = -dx*tz+dz*tx, along = dx*tx+dz*tz;
      if (lat < -(e.sep+3) || lat > -(e.sep-3) || abs(along) > (el+ol)*.3) continue;
      e.hd.lm = 1; break;
    }
  }
}

function pocketFree(pk, e, ag, s) {
  if (!pk.q) return true;
  for (const o of pk.q) {
    if (!o.active || o.edge !== e || o.pk !== e) { pk.q.delete(o); continue; }
    const d = o.motion[0]-s;
    if (d > -(o.len+ag.len)*.5-2 && d < (o.len+ag.len)*.5+4) return false;
  }
  return true;
}

// Estimated 2.5 m/s² approach braking, held until the rear axle clears.
// Sirens and chases are exempt from posted limits and do not slow for an
// empty crosswalk (Road Traffic Act art. 30). Only a bump holds them back.
function limit(e, s, half, speed, hurry) {
  const zones = e?.hd?.zones;
  if (zones) for (let i=0; i<zones.length; i++) {
    const q = zones[i];
    if (hurry) { if (q[3] && s-half <= q[1] && speed > q[3]) speed = min(speed, Math.sqrt(q[3]*q[3]+10*max(0,q[0]-s-half))); continue; }
    if (s-half <= q[1] && speed > q[2]) speed = min(speed, Math.sqrt(q[2]*q[2]+5*max(0,q[0]-s-half)));
  }
  return speed;
}

// One carriageway drawn as two map lines between the same two junctions.
// Same direction: two edges with separate entry gates let cars drive into
// one lane side by side, so the later copy takes no new cars (cf, as a
// car-free street; a bus route on it keeps it). Opposite one-way lines
// snapped onto one ramp met head-on on the same centre: both keep right of
// the shared line (sh) like a two-way road. Lines are only taken as one
// when three points of each lie within 2.5 m of the other (an estimate).
// Other edges between the same two junctions in the same direction share
// one entry gate (gk) in the core.
function near2(e, o) {
  let sum = 0;
  for (const f of [.25,.5,.75]) {
    const t = e.L*f, c = e.cumLen;
    let i = 1;
    while (i < c.length-1 && c[i] < t) i++;
    const p = e.pts, u = (t-c[i-1])/((c[i]-c[i-1]) || 1);
    const x = p[2*i-2]+(p[2*i]-p[2*i-2])*u, z = p[2*i-1]+(p[2*i+1]-p[2*i-1])*u, q = o.pts;
    let d = Infinity;
    for (let k = 0; k+3 < q.length; k += 2) {
      const ax = q[k], az = q[k+1], dx = q[k+2]-ax, dz = q[k+3]-az, l = dx*dx+dz*dz || 1;
      const w = max(0, min(1, ((x-ax)*dx+(z-az)*dz)/l));
      d = min(d, hypot(ax+dx*w-x, az+dz*w-z));
    }
    sum += d;
  }
  return sum/3 < 2.5;
}
export function sharedRoads(graph) {
  // By start junction, then by end: a map keyed by both took 80 ms for Seoul's 47,000 edges.
  const by = [], out = { dup:0, shared:0, gate:0 };
  for (const e of graph.edges || []) {
    if (e.dead || e.ys || e.u < 0 || e.v < 0 || e.u === e.v) continue;
    for (let way = 0; way < 2; way++) for (const o of by[way ? e.v : e.u] || []) {
      if (o.v !== (way ? e.u : e.v) || o.ys || o.cf || e.cf) continue;
      // Two separate carriageways between the same junctions (main and
      // collector lanes) start from one node: one entry gate for both.
      if (o.u === e.u && !(near2(e,o) && near2(o,e))) { e.gk = o.gk ??= o.id; out.gate++; continue; }
      if (!near2(e,o) || !near2(o,e)) continue;
      if (o.u === e.u) {
        const keep = e.b && !o.b ? e : o;
        (keep === e ? o : e).cf = 1; out.dup++;
      } else if ((e.ow || e.sep) && (o.ow || o.sep) && !e.sh) { e.sh = o.sh = 1; out.shared++; }
    }
    (by[e.u] ||= []).push(e);
  }
  return out;
}

export function hdTraffic(graph, stopRem, refresh, near = hdNear) {
  graph.shared ??= sharedRoads(graph);
  let generation, lastX, lastZ, retry, request = 0, disposed = false;
  const touched = new Set();
  function clear() {
    for (const o of touched) {
      if (o.hd?.fallback != null) o.sr = o.hd.fallback;
      if (o.hd?.control && o.ms===o.hd.control) o.ms=o.hd.prior;
      o.hd = null;
    }
    touched.clear();
  }
  return {
    async update(x,z,version) {
      if (disposed || generation === version && hypot(x-lastX,z-lastZ) < 160) return;
      clearTimeout(retry);
      const id = ++request;
      if (generation !== version || hypot(x-lastX,z-lastZ) > radius) clear();
      lastX = x; lastZ = z; generation = version;
      let wait = 1000, previous;
      async function load() {
        if (id !== request) return;
        let missing = '', data;
        try {
          data = await near(x,z,radius,key => { missing += key + ','; });
        } catch { /* Use the fallback while offline. */ }
        // Binding can take 7 to 28 ms. Keep it out of the game frame.
        if (graph.sliced) await new Promise(r => setTimeout(r));
        if (id !== request) return;
        // A parked driver may never move the 160 m needed for a new query.
        if (!data || missing) {
          retry = setTimeout(load,wait);
          retry.unref?.();
          wait = min(60000,wait*4);
        }
        // A repeat failure at this position leaves the same geometry.
        // Keep its bindings and the queues on the surveyed lanes.
        if (previous !== undefined && (!data || missing === previous)) return;
        const hadData = touched.size;
        clear();
        if (data) {
          try {
            bind(graph,x,z,data,touched,stopRem);
            previous = missing;
          } catch { clear(); previous = undefined; }
        }
        if (hadData || touched.size) refresh();
      }
      return load();
    },
    speed(ag,e,sp) {
      const s = ag.motion[0], half = ag.len*.5;
      const pk = e.hd?.ln?.pk;
      // A U-turn leaves on a road heading back; any other left exit is a left.
      // A lane added on the left that runs on over the junction (kind 4)
      // takes through traffic, as drivers spread into it at the stop line.
      // globalThis.__hdThroughLanes = 0 turns it off to compare.
      const want = ag.turn === 1 ? (ag.nx && ag.nx.dx0*e.dx1+ag.nx.dz0*e.dz1 < -.7 ? 2 : 1) : ag.turn === 0 && ag.nx && globalThis.__hdThroughLanes !== 0 ? 4 : 0;
      if (ag.pk && (ag.pk !== e || !pk || ag.lane !== 0 || !(pk.kind & want))) ag.pk = null;
      if (pk && !ag.pk && want & pk.kind && ag.lane === 0 && ag.nf === e && !ag.sr && !ag.pursuit &&
          s > pk.s0-8 && e.L-s > 8 && pocketFree(pk,e,ag,s)) ag.pk = e;
      if (ag.pk) { (pk.q ||= new Set()).add(ag); if (e.L-s > 35) ag.sig = 1; }
      const hurry = ag.pursuit || ag.sr;
      sp = limit(e,s,half,sp,hurry);
      return ag.nf === e && e.L-s < 80 ? limit(ag.nx,s-e.L,half,sp,hurry) : sp;
    },
    dispose() { disposed = true; request++; clearTimeout(retry); clear(); }
  };
}
