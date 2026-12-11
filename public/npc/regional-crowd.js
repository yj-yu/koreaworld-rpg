// [BLDG-B] Regional citizens by hour, and five-day market crowds (outside Seoul only; npc.js uses it when korea.detectRegion hits).
// The Seoul crowd shape comes from the citizen capacity grid (public/data/citizens/capacity.bin, Seoul cells only); regional cells
// had none, so their crowd was flat (crowdMix 0.35) apart from 4 coarse sidewalk periods, and the 40-person cap flattened the day.
// PED_SHARE: ESTIMATED share of people out on the street by hour, from the seoulsim weekday departure histogram in the repo
// (public/data/news/pulse.json dep, simulated, not measured), smoothed over the hour either side (1/4, 1/2, 1/4) for time spent out,
// scaled to its peak, floor 0.04. It peaks at 18 and 12 to 13 (lunch) and 07 to 08, near empty 23 to 05; the regional traffic curve
// (public/traffic-ext/regional.js RUSH_SHARE) peaks at the same 08 and 18. tests/korea-regional-crowd.mjs re-derives it from pulse.json.
export const PED_SHARE = [0.04, 0.04, 0.04, 0.04, 0.04, 0.05, 0.41, 0.94, 0.91, 0.53, 0.45, 0.78, 0.93, 0.59, 0.37, 0.34, 0.38, 0.71, 1, 0.86, 0.54, 0.34, 0.15, 0.04];
// a five-day market (public/journey/market-data.js, real places and market days, approximate position) on its day, while open
// (in-game hour within its hours): walking crowd x MKT_MUL within MKT_R of it, and MKT_CAP more people allowed in view
export const MKT_R = 260, MKT_MUL = 1.8, MKT_CAP = 18, CROWD_FLOOR = 4;

export function pedDensity(h) {
  if (!Number.isFinite(h)) return 1;
  const t = (((h - 0.5) % 24) + 24) % 24, i = Math.floor(t), f = t - i;
  return PED_SHARE[i] * (1 - f) + PED_SHARE[(i + 1) % 24] * f;
}

// markets: [name, sido, lat, lon, [day digits]] as MARKET_DATA.markets; toXZ(lat, lon) -> [x, z]; day = KST day of month
export function createRegionalCrowd(data, toXZ) {
  const mk = (data?.markets || []).map(([name, , la, lo, ds]) => { const [x, z] = toXZ(la, lo); return { name, x, z, ds }; });
  const hours = data?.hours || [8, 16];
  // f: multiplier on the regional walking crowd; cap(base): people allowed in view; market: the open market in reach, if any
  function at(x, z, h, day) {
    const p = pedDensity(h);
    let m = null;
    if (h >= hours[0] && h < hours[1]) for (const q of mk) if (q.ds.includes(day % 10) && Math.hypot(q.x - x, q.z - z) < MKT_R) { m = q; break; }
    const f = p * (m ? MKT_MUL : 1);
    return { f, market: m?.name || null, cap: base => Math.max(CROWD_FLOOR, Math.round(base * Math.min(1, p)) + (m ? MKT_CAP : 0)) };
  }
  return { at, markets: mk };
}

// Regional building capacity for the crowd size (public/korea/cp_{gx}_{gz}.bin, scripts/bake-korea-capacity.mjs: 500 m chunks, the same
// columns and rules as Seoul's public/data/citizens/capacity.bin, scaled to sigungu population; estimated). Without it every regional
// chunk counted as empty (crowdMix 0.35, the floor) and Dongseong-ro drew a third of the crowd of a Seoul shopping street.
// need(tx, tz): fetch the 16 km tile holding that chunk once; onCells([[tx, tz, cap5], ...]) when it arrives. fetchBuf(path) -> ArrayBuffer|null
export const KCAP_MAGIC = 0x5041434b;
export function decodeKCapTile(ab, gx, gz) {
  const dv = new DataView(ab), out = [];
  if (dv.byteLength < 8 || dv.getUint32(0, true) !== KCAP_MAGIC) return out;
  for (let k = 0, n = dv.getUint16(4, true); k < n; k++) {
    const o = 8 + k * 16, sl = dv.getUint16(o, true);
    out.push([gx * 32 + (sl & 31), gz * 32 + (sl >> 5), [dv.getUint32(o + 2, true), dv.getUint32(o + 6, true), dv.getUint16(o + 10, true), dv.getUint16(o + 12, true), dv.getUint16(o + 14, true)]]);
  }
  return out;
}
export function createRegionalCap(fetchBuf, onCells) {
  const asked = new Set();
  return {
    need(tx, tz) {
      const gx = tx >> 5, gz = tz >> 5, k = gx + '_' + gz; if (asked.has(k)) return; asked.add(k);
      Promise.resolve(fetchBuf(`korea/cp_${k}.bin`)).then(ab => { if (ab) onCells(decodeKCapTile(ab, gx, gz)); }).catch(() => {});
    },
  };
}

