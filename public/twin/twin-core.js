// KO-OP digital twin core (pure functions, no DOM, no three). Shared by public/twin/twin.js and tests/twin.mjs.
// 1) Sun position and sunrise/sunset from date and lat/lon (algorithm after the NOAA / SunCalc formulas, no network).
// 2) Open-Meteo current weather and air quality parsing, Korean Ministry of Environment PM grades.
// 3) Chunk decoding (same binary layout as src/chunk-decode.js) and per object provenance.
// 4) GeoJSON export of one 500 m chunk with provenance on every feature.

const RAD = Math.PI / 180, DAY = 864e5, J1970 = 2440588, J2000 = 2451545, OBL = RAD * 23.4397;
const toDays = d => d.valueOf() / DAY - 0.5 + J1970 - J2000;
const fromJ = j => new Date((j + 0.5 - J1970) * DAY);
const meanAnom = d => RAD * (357.5291 + 0.98560028 * d);
const eclLon = M => M + RAD * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M)) + RAD * 102.9372 + Math.PI;
const decl = L => Math.asin(Math.sin(OBL) * Math.sin(L));
const ra = L => Math.atan2(Math.sin(L) * Math.cos(OBL), Math.cos(L));

const safeCoord = (lat, lon) => [
  Number.isFinite(lat) ? Math.max(-85, Math.min(85, lat)) : 37.5665,
  Number.isFinite(lon) ? Math.max(-180, Math.min(180, lon)) : 126.978,
];
const safeDate = d => (d instanceof Date && Number.isFinite(d.valueOf()) ? d : new Date(Number.isFinite(+d) ? +d : Date.now()));

// Sun altitude and azimuth in degrees (azimuth from north, clockwise).
export function sunPosition(date, lat, lon) {
  const [clat, clon] = safeCoord(lat, lon);
  const d = toDays(safeDate(date)), lw = -clon * RAD, phi = clat * RAD, L = eclLon(meanAnom(d)), dec = decl(L);
  const H = RAD * (280.16 + 360.9856235 * d) - lw - ra(L);
  const alt = Math.asin(Math.max(-1, Math.min(1, Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H))));
  const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi));
  return { alt: alt / RAD, az: ((az / RAD + 180) % 360 + 360) % 360 };
}

// Sunrise, solar noon and sunset (Date objects) for the solar day nearest to date. null when the sun never rises or sets.
export function sunTimes(date, lat, lon) {
  const [clat, clon] = safeCoord(lat, lon);
  const lw = -clon * RAD, phi = clat * RAD, d = toDays(safeDate(date)), J0 = 0.0009;
  const n = Math.round(d - J0 - lw / (2 * Math.PI)), ds = J0 + lw / (2 * Math.PI) + n;
  const M = meanAnom(ds), L = eclLon(M), dec = decl(L);
  const transit = a => J2000 + a + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * L);
  const Jnoon = transit(ds), c = (Math.sin(-0.833 * RAD) - Math.sin(phi) * Math.sin(dec)) / (Math.cos(phi) * Math.cos(dec));
  if (!Number.isFinite(c) || c < -1 || c > 1) return { rise: null, set: null, noon: fromJ(Jnoon) };
  const Jset = transit(J0 + (Math.acos(c) + lw) / (2 * Math.PI) + n);
  return { rise: fromJ(Jnoon - (Jset - Jnoon)), noon: fromJ(Jnoon), set: fromJ(Jset) };
}

// Korea Standard Time clock text (UTC+9, no daylight saving).
export const kst = d => { if (!d || !Number.isFinite(d.valueOf())) return '-'; const k = new Date(d.valueOf() + 9 * 36e5); return String(k.getUTCHours()).padStart(2, '0') + ':' + String(k.getUTCMinutes()).padStart(2, '0'); };

// Closest of the game's four sky scenes (world-static todPresets ids) for a real sun position.
export function sceneForSun({ alt, az }) {
  if (!Number.isFinite(alt)) return 'noon';
  if (alt < -4) return 'night';
  if (alt < 14) return az > 180 ? 'sunset' : 'morning';
  if (alt < 24 && az < 180) return 'morning';
  return 'noon';
}

// Ministry of Environment grades (since 2018): PM10 30/80/150, PM2.5 15/35/75 ug/m3.
export const GRADES = [['좋음', 'Good', '#3b82f6'], ['보통', 'Moderate', '#22c55e'], ['나쁨', 'Unhealthy', '#f59e0b'], ['매우 나쁨', 'Very unhealthy', '#ef4444']];
export function pmGrade(v, kind) {
  if (!Number.isFinite(v)) return -1;
  const t = kind === 'pm25' ? [15, 35, 75] : [30, 80, 150];
  return v <= t[0] ? 0 : v <= t[1] ? 1 : v <= t[2] ? 2 : 3;
}

// WMO weather code -> [Korean, English]
export function wmoLabel(c) {
  if (c === 0) return ['맑음', 'Clear'];
  if (c <= 2) return ['구름 조금', 'Partly cloudy'];
  if (c === 3) return ['흐림', 'Overcast'];
  if (c === 45 || c === 48) return ['안개', 'Fog'];
  if (c >= 51 && c <= 57) return ['이슬비', 'Drizzle'];
  if ((c >= 61 && c <= 67) || (c >= 80 && c <= 82)) return ['비', 'Rain'];
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) return ['눈', 'Snow'];
  if (c >= 95) return ['뇌우', 'Thunderstorm'];
  return ['알 수 없음', 'Unknown'];
}

// Game weather mode (src/weather.js WEATHER_MODES) for real conditions. Fine dust at grade 나쁨 or worse shows as haze.
export function weatherModeFor(w, aq) {
  const c = w?.code ?? 0;
  if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95) return 'rain';
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) return 'snow';
  if (c === 45 || c === 48 || pmGrade(aq?.pm25, 'pm25') >= 2 || pmGrade(aq?.pm10, 'pm10') >= 2) return 'haze';
  if ((w?.wind ?? 0) >= 8.5) return 'wind';
  return 'clear';
}

export const meteoUrl = (lat, lon) => { const [clat, clon] = safeCoord(lat, lon); return `https://api.open-meteo.com/v1/forecast?latitude=${clat.toFixed(4)}&longitude=${clon.toFixed(4)}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m&wind_speed_unit=ms&timezone=Asia%2FSeoul`; };
export const airUrl = (lat, lon) => { const [clat, clon] = safeCoord(lat, lon); return `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${clat.toFixed(4)}&longitude=${clon.toFixed(4)}&current=pm10,pm2_5,ozone,nitrogen_dioxide&timezone=Asia%2FSeoul`; };
const num = v => (Number.isFinite(+v) && v !== null ? +v : NaN);
export function parseMeteo(j) {
  const c = j?.current || {};
  return { time: c.time || '', temp: num(c.temperature_2m), feels: num(c.apparent_temperature), rh: num(c.relative_humidity_2m), rain: num(c.precipitation), code: num(c.weather_code), cloud: num(c.cloud_cover), wind: num(c.wind_speed_10m), windDir: num(c.wind_direction_10m) };
}
export function parseAir(j) {
  const c = j?.current || {};
  return { time: c.time || '', pm10: num(c.pm10), pm25: num(c.pm2_5), o3: num(c.ozone), no2: num(c.nitrogen_dioxide) };
}

// ---- chunks (layout of src/chunk-decode.js decodeChunk; kept in sync by tests/twin.mjs) ----
export const CHUNK = 500, MAGIC = 0x554f4553, MAGIC2 = 0x324f4553, MAGIC3 = 0x334f4553;
export const chunkOf = (x, z) => [Math.floor(x / CHUNK), Math.floor(z / CHUNK)];
// SEO2: points are zigzag varint deltas from the previous point. SEO3: also the 6 header bytes of every item are stored as 6 byte planes
// right after the 20 byte header, and an item's first point is a delta from the previous item's first point
export function decodeChunk(buf) {
  if (!buf || buf.byteLength < 20) throw new Error('chunk truncated');
  const dv = new DataView(buf), mg = dv.getUint32(0, true), v3 = mg === MAGIC3, v2 = mg === MAGIC2 || v3;
  if (mg !== MAGIC && !v2) throw new Error('chunk magic');
  let o = 4;
  const u16 = () => dv.getUint16((o += 2) - 2, true), i16 = () => dv.getInt16((o += 2) - 2, true), u8 = () => dv.getUint8(o++);
  const vd = () => { let z = 0, s = 0, c; do { c = u8(); z += (c & 127) * 2 ** s; s += 7; } while (c & 128); return z & 1 ? -(z + 1) / 2 : z / 2; };
  const version = u16(), tx = i16(), tz = i16(), nb = u16(), nr = u16(), n = nb + nr; o += 6;
  if (v3) o += 6 * n;
  let k = -1, f = 0, fa = 0, fb = 0;
  const h8 = () => v3 ? dv.getUint8(20 + f++ * n + k) : u8(), h16 = () => h8() | h8() << 8;
  const ox = tx * CHUNK + CHUNK / 2, oz = tz * CHUNK + CHUNK / 2;
  const pts = () => {
    const c = h16() * 2, p = new Float32Array(c);
    for (let j = 0, a = 0, b = 0; j < c; j += 2) {
      if (v2) { a += vd() + (v3 && !j ? fa : 0); b += vd() + (v3 && !j ? fb : 0); if (v3 && !j) fa = a, fb = b; p[j] = ox + a / 10; p[j + 1] = oz + b / 10; }
      else { p[j] = ox + i16() / 10; p[j + 1] = oz + i16() / 10; }
    }
    return p;
  };
  const buildings = [], roads = [];
  for (let i = 0; i < nb; i++) { k++; f = 0; const h = h16() / 10, kk = h8(), flags = h8(); buildings.push({ h, k: kk & 127, hEst: kk >> 7, flags, pts: pts() }); }
  for (let i = 0; i < nr; i++) { k++; f = 0; const c = h8(), flags = h8(), w = h16() / 10; roads.push({ c, flags, w, pts: pts() }); }
  return { version, tx, tz, buildings, roads };
}

export const KIND = ['', '아파트', '주택', '상업, 업무', '학교', '종교', '공장, 창고', '공공, 의료, 교통'];
export const KIND_EN = ['', 'Apartment', 'House', 'Commercial, office', 'School', 'Religious', 'Industrial', 'Public, health, transport'];
export const ROAD = ['고속, 도시고속', '주간선', '보조간선', '집산', '생활도로', '진입로', '보행자 도로', '보도, 자전거길'];
export const ROAD_EN = ['Motorway, trunk', 'Primary', 'Secondary', 'Tertiary', 'Residential', 'Service', 'Pedestrian street', 'Footway, cycleway'];

// Dataset ids refer to public/data/twin/sources.json.
export function buildingProvenance(b, manifest) {
  const hm = manifest?.heightMeta || {};
  return {
    footprint: ['vworld-buildings', 'overture-buildings'],
    footprintNote: 'mixed',
    height: b.hEst ? ['estimate'] : ['vworld-buildings', 'juso-map', 'overture-buildings'],
    heightEstimated: !!b.hEst,
    kind: b.k === 3 ? 'default-or-commercial' : 'mapped',
    heightRule: b.hEst ? hm.sources?.estimate || '' : '',
  };
}
export const roadProvenance = () => ({ geometry: ['overture-transport'], width: 'class-default' });

export function ringArea(p) { if (!p || p.length < 6) return 0; let a = 0; for (let i = 0, n = p.length; i < n; i += 2) { const j = (i + 2) % n; a += p[i] * p[j + 1] - p[j] * p[i + 1]; } return Number.isFinite(a) ? Math.abs(a) / 2 : 0; }
export function inRing(p, x, z) {
  if (!p || p.length < 6 || !Number.isFinite(x) || !Number.isFinite(z)) return false;
  let c = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c;
  return c;
}
function segD2(px, pz, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz, t = L ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L)) : 0, ex = ax + dx * t - px, ez = az + dz * t - pz; return ex * ex + ez * ez; }
export function ringDist(p, x, z) { if (!p || p.length < 4 || !Number.isFinite(x) || !Number.isFinite(z)) return Infinity; if (inRing(p, x, z)) return 0; let d = Infinity; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) d = Math.min(d, segD2(x, z, p[j], p[j + 1], p[i], p[i + 1])); return Math.sqrt(d); }
export function lineDist(p, x, z) { if (!p || p.length < 4 || !Number.isFinite(x) || !Number.isFinite(z)) return Infinity; let d = Infinity; for (let i = 2; i < p.length; i += 2) d = Math.min(d, segD2(x, z, p[i - 2], p[i - 1], p[i], p[i + 1])); return Math.sqrt(d); }

// Building the player looks at: footprints along the view ray (dirX, dirZ unit) up to maxD metres; inside one wins.
export function pickBuilding(list, x, z, dirX = 0, dirZ = 0, maxD = 60) {
  if (!Array.isArray(list) || !Number.isFinite(x) || !Number.isFinite(z)) return -1;
  let best = -1, bs = Infinity;
  for (let i = 0; i < list.length; i++) {
    const p = list[i].pts;
    if (ringArea(p) < 4) continue; // collapsed on purpose (hidden station canopies, buildings on carriageways)
    if (inRing(p, x, z)) return i;
    for (let s = 0; s <= maxD; s += 4) {
      const d = ringDist(p, x + dirX * s, z + dirZ * s), sc = d + s * 0.15;
      if (d < 3 && sc < bs) { bs = sc; best = i; }
    }
  }
  return best;
}

// One chunk as GeoJSON FeatureCollection (WGS84 lon/lat). origin = manifest.origin {lat, lon, kx, kz}.
export function chunkGeoJSON(ch, origin, manifest, sourcesVersion = '') {
  const kx = Number.isFinite(origin?.kx) && origin.kx !== 0 ? origin.kx : 88237.38;
  const kz = Number.isFinite(origin?.kz) && origin.kz !== 0 ? origin.kz : 110950;
  const [olat, olon] = safeCoord(origin?.lat, origin?.lon);
  const ll = (x, z) => [+(olon + x / kx).toFixed(7), +(olat - z / kz).toFixed(7)];
  const ring = p => { const r = []; for (let i = 0; i < p.length; i += 2) r.push(ll(p[i], p[i + 1])); if (r.length) r.push(r[0]); return r; };
  const line = p => { const r = []; for (let i = 0; i < p.length; i += 2) r.push(ll(p[i], p[i + 1])); return r; };
  const id = `c_${ch.tx}_${ch.tz}`, features = [];
  ch.buildings.forEach((b, i) => {
    const pv = buildingProvenance(b, manifest);
    features.push({ type: 'Feature', id: `${id}#b${i}`, geometry: { type: 'Polygon', coordinates: [ring(b.pts)] }, properties: {
      layer: 'building', height_m: +b.h.toFixed(1), height_estimated: !!b.hEst, kind: b.k, kind_en: KIND_EN[b.k] || '', footprint_m2: Math.round(ringArea(b.pts)),
      footprint_sources: pv.footprint.join('|'), height_sources: pv.height.join('|'), kind_default: b.k === 3, hidden_in_game: ringArea(b.pts) < 4 } });
  });
  ch.roads.forEach((r, i) => features.push({ type: 'Feature', id: `${id}#r${i}`, geometry: { type: 'LineString', coordinates: line(r.pts) }, properties: {
    layer: 'road', class: r.c, class_en: ROAD_EN[r.c] || '', width_m: +r.w.toFixed(1), bridge: !!(r.flags & 1), oneway: !!(r.flags & 2), bus_lane: !!(r.flags & 4),
    geometry_sources: 'overture-transport', width_source: 'class-default' } }));
  return {
    type: 'FeatureCollection',
    metadata: {
      chunk: id, tx: ch.tx, tz: ch.tz, crs: 'EPSG:4326', world: manifest?.worldId || 'seoul-world', chunk_generated: manifest?.generated || '', height_updated: manifest?.heightMeta?.updatedAt || '',
      sources: 'see data/twin/sources.json ids' + (sourcesVersion ? ' (' + sourcesVersion + ')' : ''),
      license: 'ODbL-1.0 for OpenStreetMap and Overture derived geometry; KOGL Type 1 public data (V-World, road name address map) with attribution',
      attribution: '© OpenStreetMap contributors, Overture Maps Foundation, MOLIT V-World, MOIS road name address map, KO-OP Contributors',
      notes: 'Building footprints come from V-World GIS buildings with Overture gap fill; the chunk format keeps no per building source bit, so footprint_sources lists both. height_estimated = no surveyed height or floors. hidden_in_game = footprint collapsed on purpose (duplicate or standing on a carriageway).',
    },
    features,
  };
}

// Relative error of a validation row and a short verdict class. Calibrated rows match by construction.
export function rowError(r) {
  if (!r || !Number.isFinite(r.sim)) return { err: 1, cls: 'weak' };
  if (r.metric === 'r') return { err: Math.max(0, 1 - r.sim), cls: r.sim >= 0.95 ? 'good' : r.sim >= 0.85 ? 'ok' : 'weak' };
  if (!Number.isFinite(r.target)) return { err: 1, cls: 'weak' };
  const e = Math.abs(r.sim - r.target) / (Math.abs(r.target) || 1);
  return { err: e, cls: e <= 0.03 ? 'good' : e <= 0.1 ? 'ok' : 'weak' };
}
