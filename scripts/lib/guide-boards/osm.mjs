// What OpenStreetMap says about a road of the network: its route number, and the destinations signed on it.
// roads: parseOsm(...).roads of ../road-signs/osm-parse.mjs with `xz` ([[x, z], ...] in metres).
import { along } from '../road-signs/match.mjs';
import { romanizeRoadName } from '../../../src/road-name-roman.js';
import { english } from './places.mjs';

const CELL = 100, NEAR = 18, PARALLEL = .9;

export function osmIndex(roads) {
  const grid = new Map();
  for (const r of roads) if (r.route || r.dest.length) for (let i = 1; i < r.xz.length; i++) {
    const [ax, az] = r.xz[i - 1], [bx, bz] = r.xz[i], s = [ax, az, bx, bz, r];
    for (let gx = Math.floor(Math.min(ax, bx) / CELL); gx <= Math.floor(Math.max(ax, bx) / CELL); gx++) for (let gz = Math.floor(Math.min(az, bz) / CELL); gz <= Math.floor(Math.max(az, bz) / CELL); gz++) {
      const k = gx + ',' + gz, a = grid.get(k);
      if (a) a.push(s); else grid.set(k, [s]);
    }
  }
  // nearest road under (x, z) that runs with the heading and passes `ok`. A one-way road must run the same way
  return (x, z, ux, uz, ok) => {
    let best = null, bd = NEAR;
    for (let gx = Math.floor((x - NEAR) / CELL); gx <= Math.floor((x + NEAR) / CELL); gx++) for (let gz = Math.floor((z - NEAR) / CELL); gz <= Math.floor((z + NEAR) / CELL); gz++)
      for (const [ax, az, bx, bz, r] of grid.get(gx + ',' + gz) || []) {
        const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz), cos = (dx * ux + dz * uz) / (L || 1);
        if (!L || Math.abs(cos) < PARALLEL || (r.oneway && cos < 0) || !ok(r)) continue;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (L * L))), d = Math.hypot(ax + dx * t - x, az + dz * t - z);
        if (d < bd) { bd = d; best = r; }
      }
    return best;
  };
}

// numbered(edge): 'n3', 'p1005' or ''. Two of three points along the edge must lie on the same numbered road
export function routeOf(find) {
  const memo = new Map();
  return e => {
    if (memo.has(e)) return memo.get(e);
    const P = [], hits = new Map();
    for (let i = 0; i < e.pts.length; i += 2) P.push([e.pts[i], e.pts[i + 1]]);
    for (const k of [.25, .5, .75]) {
      const [x, z, ux, uz] = along(P, e.L * k), r = find(x, z, ux, uz, q => q.route && q.route[0] !== 'e');
      if (r) hits.set(r.route, (hits.get(r.route) || 0) + 1);
    }
    const best = [...hits].sort((a, b) => b[1] - a[1])[0], id = best?.[1] > 1 ? best[0] : '';
    memo.set(e, id);
    return id;
  };
}

// The tags are typed by hand: 시청.의회, 나주_Naju and 청주시청'주성동 are left out, plain Korean names stay
const PLAIN = /^(?=.*[가-힣])[가-힣0-9]{2,10}(IC|JC|TG)?$/;
// A facility reads as such in English: 충남도청 Chungnam Provincial Office, 서산IC Seosan IC, 강변북로 Gangbyeonbuk-ro
const FACILITY = [['시청', 'City Hall'], ['도청', 'Provincial Office'], ['군청', 'County Office'], ['구청', 'District Office'], ['공항', 'Airport'], ['버스터미널', 'Bus Terminal'], ['터미널', 'Terminal'], ['대학교', 'Univ.'], ['산업단지', 'Industrial Complex'], ['역', 'Sta.']];
export function signEnglish(ko) {
  for (const [end, en] of FACILITY) if (ko.endsWith(end) && !(end === '역' && ko.length < 3)) return ko === end ? en : english(ko.slice(0, -end.length)) + ' ' + en;
  return /(IC|JC|TG|[^종]로|대교)$/.test(ko) ? romanizeRoadName(ko).replace(/TG$/, ' TG') : english(ko);
}

// Destinations signed on the one-way road that leaves a junction along `line`, 25 to 125 m out. A two-way road does not say
// which direction its tag means, so it is not read.
export function signedOn(find, line, L) {
  for (const d of [30, 75, 120]) {
    if (d > L) break;
    const [x, z, ux, uz] = along(line, d), r = find(x, z, ux, uz, q => q.dest.length && q.oneway);
    const names = r ? r.dest.filter(d => PLAIN.test(d)) : [];
    if (names.length) return names;
  }
  return [];
}
