// Winter street snack stalls (겨울 길거리 간식 노점) by Seoul subway exits: the fish shaped bread stall (붕어빵), the sweet pancake stall
//   (호떡), egg bread (계란빵) and the fish cake and rice cake stall (어묵 떡볶이). Each is a small cart under a coloured vinyl tent with a clear front
//   flap, a cast iron mould plate or a steaming pot on the counter, an LPG bottle under it and a hand written price board. At night
//   the tent glows from the bulb inside, the way these stalls light up a dark pavement.
//   When: from November to mid March (KST date on the news clock), open 11:00 to 21:30 on the game clock; otherwise not drawn.
//   Where: one exit of about 30 % of subway stations (stable hash, a different exit from the news stand when the station has two or
//   more), on the pavement of the nearest main road, found with street-kiosks.js kerbSpot. Which stations, kinds, prices (stall-rules.js)
//   and spots are estimates: street vendors are not in public data.
//   Drawing: stall-field.js, together with the stalls of the busy streets (town-stalls.js); what they look like: stall-models.js. Stalls are
//   solid. Out of the main bundle (sign-extras.js).
import { kerbSpot, pick as kioskPick, hash } from './street-kiosks.js';
import { kstMD } from './winter-festa.js';
import { design } from './stall-models.js';
import { stallField, obstacles, hits, hourOf, onGuide } from './stall-field.js';

// Pojangmacha (포장마차): orange tarp tents that open on the pavement in the evening on the known pocha streets (Jongno 3-ga, Euljiro
//   3-ga, Yeongdeungpo and a few more), with folding tables and red and blue plastic stools under the tarp.
//   Which stations, how many tents (per station below), the hours (18:00 to 02:00) and the menus are estimates: the city's street
//   shop permits are not published with places.
export const POCHA_AT = { jongno3: 5, 'ov-118': 3, 'ov-030': 3, 'ov-036': 2, sillim: 2, cheongnyangni: 2, 'ov-128': 2 };
export const POCHA_SIZE = [4.0, 2.6, 2.4];
export const pochaOpen = h => h >= 18 || h < 2;

const R = 300, MAX = 64, SIZE = [2.3, 1.5, 2.3], SHARE = .3;
/** what the winter stalls sell, one of these each (stall-rules.js SELLS) */
export const KINDS = ['bung', 'hotteok', 'tteok', 'egg'];
// in season (November to 15 March) and open (11:00 to 21:30)
export const inSeason = md => md >= '1101' || md <= '0315';
export const isOpen = h => h >= 11 && h < 21.5;
// the stations with a stall: [exit index, kind] or null
export const pickStall = (id, nExits) => {
  let h = 0; for (const c of String(id)) h = Math.imul(h ^ c.charCodeAt(0), 2246822519) + 7;
  if (!nExits || hash(h, 11) >= SHARE) return null;
  let e = Math.floor(hash(h, 12) * nExits);
  const k = kioskPick(id, nExits);
  if (k && k[0] === e && nExits > 1) e = (e + 1) % nExits;
  return [e, Math.floor(hash(h, 13) * KINDS.length)];
};

export function createWinterStalls(deps, scene) {
  const G = () => globalThis.__game, per = new Map(), field = stallField(deps, scene);
  let S = null, key = '', dead = 0, count = 0;
  fetch(new URL('data/subway-stations.json', document.baseURI)).then(r => r.json()).then(j => { S = j.stations || []; key = ''; }, () => {});
  const toXZ = (lat, lon) => { const o = G()?.manifest?.origin; return o ? [(lon - o.lon) * o.kx, -(lat - o.lat) * o.kz] : null; };
  const forced = new URLSearchParams(globalThis.location?.search).get('stalls');
  const on = g => forced != null ? forced !== '0' : inSeason(kstMD(g.news?.now?.() ?? Date.now())) && isOpen(hourOf(g));
  const tent = new URLSearchParams(globalThis.location?.search).get('pocha');
  const tentsOn = g => tent != null ? tent !== '0' : pochaOpen(hourOf(g));
  function spot(st) {
    if (per.has(st.id)) return per.get(st.id);
    const p = pickStall(st.id, st.exits?.length);
    if (!p) { per.set(st.id, false); return false; }
    const g = G(), sr = g.streamer, coll = sr.collider, ne = st.exits.length;
    // the picked exit first, then the others in turn (a vendor takes whichever exit has room on the pavement)
    let b = false;
    for (let k = 0; k < ne && !b; k++) {
      const e = st.exits[(p[0] + k) % ne], xz = toXZ(e[0], e[1]);
      if (!xz || !sr.isChunkLoaded?.(Math.floor(xz[0] / 500), Math.floor(xz[1] / 500))) return null;
      if (coll.warmAt && coll.warmAt(xz[0], xz[1], 2) === false) return null;
      // the stall stands a little further along than a news stand would
      b = kerbSpot(g, xz, SIZE, { kind: p[1], tag: 'stall', along: [-12, 12, -16, 16, -9, 9, -20, 20], off: .55 });
      if (b === null) return null;
    }
    per.set(st.id, b || false);
    return b || false;
  }
  // pocha tents of one station: up to n kerb spots spread along the roads by its exits ([] while chunks load: null)
  const pper = new Map();
  // a tent keeps off subway entrances (their railings are not in the collider) and off tactile paving (road-covers.js rows, kinds 3 and 4)
  function blocked(b) {
    for (const s of S) for (const e of s.exits || []) { const xz = toXZ(e[0], e[1]); if (xz && (xz[0] - b[0]) ** 2 + (xz[1] - b[2]) ** 2 < 7.5 * 7.5) return true; }
    return onGuide(scene, b, 2.6);
  }
  function pochaSpots(st, n) {
    if (pper.has(st.id)) return pper.get(st.id);
    const g = G(), sr = g.streamer, coll = sr.collider, out = [], ne = st.exits?.length || 0;
    for (let k = 0; k < ne && out.length < n; k++) {
      const e = st.exits[k], xz = toXZ(e[0], e[1]);
      if (!xz || !sr.isChunkLoaded?.(Math.floor(xz[0] / 500), Math.floor(xz[1] / 500))) return null;
      if (coll.warmAt && coll.warmAt(xz[0], xz[1], 2) === false) return null;
      for (const along of [[16, 22], [-16, -22], [28, 34], [-28, -34]]) {
        if (out.length >= n) break;
        const b = kerbSpot(g, xz, POCHA_SIZE, { tag: 'stall', along, off: 2.8, clear: 1.2 });
        if (b === null) return null;
        if (b && !out.some(q => (q[0] - b[0]) ** 2 + (q[2] - b[2]) ** 2 < 25) && !blocked(b)) out.push(b);
      }
    }
    pper.set(st.id, out);
    return out;
  }
  const from = b => (Math.round(b[0] * 10) * 7 + Math.round(b[2] * 10)) | 0; // the look of a stall follows from its place
  function rebuild(px, pz) {
    const g = G(), snacks = [], tents = [], why = { none: 0, avoid: 0, kiosk: 0 }, far = b => (b[0] - px) ** 2 + (b[2] - pz) ** 2 > R * R;
    const near = st => { const xz = toXZ(st.lat, st.lon); return xz && (xz[0] - px) ** 2 + (xz[1] - pz) ** 2 < (R + 60) ** 2; };
    let cold = false; field.set('winter'); field.set('pocha'); // the solids of the last round must not count as something in the way
    const solids = g.streamer.collider.extra, taken = (b, r) => solids.some(c => (c.kiosk || c.stall) && Math.abs((c.x0 + c.x1) / 2 - b[0]) < r && Math.abs((c.z0 + c.z1) / 2 - b[2]) < r);
    if (on(g)) {
      const avoid = obstacles(g); cold = !(g.streetlights?.version > 0);
      for (const st of S) {
        if (!near(st)) continue;
        const b = spot(st);
        if (b === null) { cold = true; continue; }
        if (!b) { why.none++; continue; }
        if (snacks.length >= MAX || far(b)) continue;
        if (hits(avoid, b)) { why.avoid++; continue; }
        // a news stand, shoe booth or street stall already there (its collider is in the extra list)
        if (taken(b, 3.5)) { why.kiosk++; continue; }
        snacks.push({ x: b[0], y: b[1] - .02, z: b[2], yaw: b[3], o: design(KINDS[b[4]], from(b)), solid: b[5] });
      }
    }
    if (tentsOn(g)) for (const st of S) {
      const n = POCHA_AT[st.id]; if (!n || !near(st)) continue;
      const list = pochaSpots(st, n); if (list === null) { cold = true; continue; }
      for (const b of list) if (tents.length < MAX && !far(b) && !taken(b, 4)) tents.push({ x: b[0], y: b[1] - .02, z: b[2], yaw: b[3], o: design('tent', from(b), { cloth: tents.length }), solid: b[5] });
    }
    field.set('winter', snacks); field.set('pocha', tents); count = snacks.length + tents.length;
    scene.userData.winterStalls = { on: on(g), stalls: count, ...why };
    return !cold;
  }
  const tick = setInterval(() => {
    if (dead || !S) return;
    const g = G(), P = g?.st?.pos, sr = g?.streamer;
    if (!P || !sr?.roadSegsAround || !sr.collider?.kindAt) return;
    const gone = b => !sr.isChunkLoaded?.(Math.floor(b[0] / 500), Math.floor(b[2] / 500));
    for (const [id, b] of per) if (b && gone(b)) per.delete(id);
    for (const [id, list] of pper) if (list?.some(gone)) pper.delete(id);
    const k = Math.round(P.x / 80) + ',' + Math.round(P.z / 80) + ',' + (sr.committedCount >> 3) + ',' + (g.streetlights?.version | 0) + ',' + on(g) + ',' + tentsOn(g);
    if (k === key) return;
    key = k;
    if (!rebuild(P.x, P.z)) key = '';
  }, 1000);
  return {
    get count() { return count; },
    dispose() { dead = 1; clearInterval(tick); field.set('winter'); field.set('pocha'); field.release(); },
  };
}
