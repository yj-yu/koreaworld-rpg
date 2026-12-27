// [BLDG-B] Regional riverside cyclists: a few people riding bikes along the estimated bank paths of the Taehwa river (Ulsan), Geumho
// river (Daegu) and Gapcheon (Daejeon) (public/traffic-ext/bike-paths.json, scripts/bake-regional-bike-paths.mjs). There was no Han river
// cyclist code to reuse. The bicycles (bicycle.js) are one InstancedMesh, hidden when nobody rides, and each carries one of the game's
// own citizens, who turns the pedals (cycle-rider.js). How many ride follows the hour like regional pedestrians (public/npc/regional-crowd.js
// pedDensity: evening and lunch peaks, nobody in the small hours). Riders keep to the right of the path, 4 to 6.5 m/s, and are
// placed and taken away only out of view (ctx.unseen) or more than 700 m from the player.
import { pedDensity } from '../npc/regional-crowd.js';
import { createCycleFleet, cyclesReady } from './cycle-rider.js';
// weather (0..1): rain 0.35 (about two thirds fewer rides on rainy days, Goyang public bike study, Lee, Jeong and Shin 2016,
// J. Korean Soc. Transp. 34(5), members at the commute hours), snow 0.2 and strong wind 0.5 (ESTIMATED; the same study cuts rides
// for winds of 7 m/s or more). Mode from __game.weather (live or chosen), clear and haze 1
export const RIDE_WX = { rain: 0.35, snow: 0.2, wind: 0.5 };
// 언 길(weather.icy: 영하에 젖은 땅이나 쌓인 눈), 실황으로 눈이 3 cm 넘게 쌓인 길(snowCover 1, 영상이라도 자전거길은 늦게 치움)은 눈 오는 날과 같이 (추정)
export const rideWx = (m = globalThis.__game?.weather?.mode, icy = !!globalThis.__game?.weather?.icy, cover = globalThis.__game?.weather?.snowCover ?? 0) => RIDE_WX[m] ?? (icy || cover >= 1 ? RIDE_WX.snow : 1);
// temperature (0..1): fewer rides in the heat (the same study: rides fall above 29 C) and the cold. 1 from 5 to 28 C, down to 0.6 at
// 34 C and to 0.4 at -10 C, linear (ESTIMATED shape). Temperature from weather.liveData.tempC (game hour), none: 1
// fine dust: Seoul bike sharing trips fall about 0.8% per 1 ug/m3 of PM2.5 (all seasons, negative binomial model; Seasonal Impacts of
// Particulate Matter Levels on Bike Sharing in Seoul, IJERPH 2020), here exp(-0.008 x (PM2.5 - 15)) from 15 ug/m3 up, at least 0.5.
// With live air data while the weather is the live one (weather.liveOn, liveData.pm25) or the climate estimate (weather.climOn,
// app-ext/weather.js climPm), else 1
export const ridePm = (W = globalThis.__game?.weather) => { const p = W?.liveOn || W?.climOn ? W.liveData?.pm25 : null; return Number.isFinite(p) && p > 15 ? Math.max(0.5, Math.exp(-0.008 * (p - 15))) : 1; };
// 기온은 실황 체감온도(weather.feelsC, 바람과 습도 반영), 없으면 tempC
export const rideTemp = (t = globalThis.__game?.weather?.feelsC ?? globalThis.__game?.weather?.liveData?.tempC) => !Number.isFinite(t) ? 1 : t > 28 ? Math.max(0.6, 1 - (t - 28) / 15) : t < 5 ? Math.max(0.4, 1 - (5 - t) / 25) : 1;

const NEAR = 900, FAR = 700, SPAWN_MIN = 160, SPAWN_MAX = 600;
const hs = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

// Reuse each rider's pose for the next driving step, including turns and
// waits at rail crossings. Length spans the wheels, width uses the two
// contact radii in road-impacts.js. Keep the same reference while following.
export function bikePose(rider, x, y, z, fx, fz, speed) {
  const obj = rider.obstacle ??= {
    kind: 0,
    ref: { kind: 'bicycle', len: 1.73, wid: 1.04, motion: new Float64Array(9) },
  };
  obj.x = x;
  obj.y = y;
  obj.z = z;
  const m = obj.ref.motion;
  m[1] = speed;
  m[4] = x;
  m[5] = y;
  m[6] = z;
  m[7] = fx;
  m[8] = fz;
}

export function bikeObstacles(riders) {
  return function visit(x, y, z, radius, add) {
    for (const rider of riders) {
      const o = rider.obstacle;
      if (!rider.on || rider.down > 0 || !o || Math.abs(o.y - y) > 3.5) continue;
      if ((o.x - x) ** 2 + (o.z - z) ** 2 <= radius * radius) add(o);
    }
  };
}

// data: bike-paths.json; ctx: { THREE, scene, heightAt(x, z), unseen(x, z, px, pz), lowSpec }
export function createCyclists(data, ctx) {
  const { THREE } = ctx, N = ctx.lowSpec ? 4 : 8;
  const paths = [];
  // decks: ways over a bridge, { p, y: height of the floor at each point }; the ground counts where it is higher
  for (const r of data?.rivers || []) for (const { p, y, access = 0 } of [...r.paths.map((p, i) => ({ p, access: r.accessPct?.[i] })), ...(r.decks || [])]) {
    const cum = [0]; for (let i = 2; i < p.length; i += 2) cum.push(cum.at(-1) + Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]));
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); }
    // Estimated demand derived offline from public cycle infrastructure.
    // Weights affect the choice of path only, never the rider budget.
    const factor = Number.isInteger(access) && access > 0 && access <= 25 ? 1 + access / 100 : 1;
    paths.push({ river: r.id, p, y, cum, L: cum.at(-1), weight: cum.at(-1) * factor, box: [x0, x1, z0, z1] });
  }
  // 길 끝에서 이어지는 길(끝점끼리 LINK m 안): 서울 한강처럼 OSM 길이 갈림길마다 끊긴 곳에서 보이는 자리에 사라지지 않고 다음 길로 간다.
  // 이어지는 길이 없으면 안 보일 때만 내리고, 보이면 돌아선다(막다른 길)
  const LINK = 15, ends = pa => [[pa.p[0], pa.p[1]], [pa.p.at(-2), pa.p.at(-1)]];
  for (const a of paths) a.next = [[], []];
  for (const a of paths) for (const b of paths) if (a !== b) {
    const ea = ends(a), eb = ends(b);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) if (Math.hypot(ea[i][0] - eb[j][0], ea[i][1] - eb[j][1]) < LINK) a.next[i].push([b, j]);
  }
  let mesh = null, fleet = null;
  const riders = Array.from({ length: N }, (_, i) => ({ i, on: false, path: null, s: 0, dir: 1, v: 5 }));
  const stats = { riding: 0, near: 0, spawns: 0 };
  const at = (pa, s) => { const c = pa.cum; let lo = 0, hi = c.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (c[m] <= s) lo = m; else hi = m; } const t = (s - c[lo]) / ((c[hi] - c[lo]) || 1), p = pa.p, a = lo * 2, b = hi * 2; return [p[a] + (p[b] - p[a]) * t, p[a + 1] + (p[b + 1] - p[a + 1]) * t, p[b] - p[a], p[b + 1] - p[a + 1]]; };
  const floorAt = (pa, s, ground) => { if (!pa.y) return ground; const c = pa.cum; let i = 1; while (i < c.length - 1 && c[i] < s) i++; return Math.max(ground, pa.y[i - 1] + (pa.y[i] - pa.y[i - 1]) * Math.min(1, Math.max(0, (s - c[i - 1]) / ((c[i] - c[i - 1]) || 1)))); };
  const near = (pa, px, pz, r) => px > pa.box[0] - r && px < pa.box[1] + r && pz > pa.box[2] - r && pz < pa.box[3] + r;
  function ensureMesh() {
    if (mesh) return mesh;
    fleet = createCycleFleet(THREE, ctx.scene, 'regional-cyclists', riders);
    mesh = fleet.mesh;
    return mesh;
  }
  function spawn(r, px, pz, now) {
    const cand = paths.filter(pa => near(pa, px, pz, SPAWN_MAX));
    // a place spread over the candidate paths by length (the bank paths are split where the river fills the bank; picking a path
    // first would crowd riders onto the short pieces)
    const tot = cand.reduce((t, pa) => t + pa.weight, 0);
    for (let k = 0; k < 6 && cand.length; k++) {
      let u = hs(r.i + now, k) * tot, pa = cand[0];
      for (const c of cand) { pa = c; if (u < c.weight) break; u -= c.weight; }
      if (pa.weight !== pa.L) u *= pa.L / pa.weight;
      const s = Math.min(pa.L, u), [x, z] = at(pa, s), d = Math.hypot(x - px, z - pz);
      if (d < SPAWN_MIN || d > SPAWN_MAX || !ctx.unseen(x, z, px, pz)) continue;
      Object.assign(r, { on: true, path: pa, s, dir: hs(r.i, now + k) < 0.5 ? 1 : -1, v: 4 + hs(r.i * 7, now) * 2.5 }); stats.spawns++; return true;
    }
    return false;
  }
  function update(dt, px, pz, hour, now) {
    const nearPaths = paths.some(pa => near(pa, px, pz, NEAR));
    stats.near = nearPaths ? 1 : 0;
    if (!nearPaths && !riders.some(r => r.on)) { if (mesh?.visible) { mesh.visible = false; fleet.release(); } stats.riding = 0; return; }
    if (!mesh && !cyclesReady()) return;
    ensureMesh(); mesh.visible = true;
    const want = Math.round(N * Math.min(1, pedDensity(hour)) * rideWx() * rideTemp() * ridePm()); // 비, 눈, 강풍이면 덜 탄다 (RIDE_WX)
    let riding = 0;
    for (const r of riders) {
      if (r.down > 0) {
        r.down -= dt;
        fleet.clear(r);
        continue;
      }
      if (r.on) {
        r.s += r.dir * r.v * dt;
        const [x, z] = at(r.path, Math.max(0, Math.min(r.path.L, r.s))), d = Math.hypot(x - px, z - pz);
        if (r.s < 0 || r.s > r.path.L) {
          const nx = r.path.next[r.s < 0 ? 0 : 1];
          if (nx.length) { const [b, j] = nx[Math.floor(hs(r.i, Math.floor(now) + r.s) * nx.length) % nx.length]; Object.assign(r, { path: b, s: j ? b.L : 0, dir: j ? -1 : 1 }); }
          else if (ctx.unseen(x, z, px, pz)) r.on = false;
          else { r.dir = -r.dir; r.s = Math.max(0, Math.min(r.path.L, r.s)); }
        }
        if (r.on && (d > FAR || r.i >= want && ctx.unseen(x, z, px, pz) && d > SPAWN_MIN)) r.on = false;
      }
      if (!r.on && r.i < want && nearPaths) spawn(r, px, pz, Math.floor(now));
      if (r.on) {
        // keep right: 0.9 m to the right of the travel direction
        const [x, z, dx, dz] = at(r.path, r.s), l = Math.hypot(dx, dz) || 1, fx = dx / l * r.dir, fz = dz / l * r.dir, ox = x - fz * 0.9, oz = z + fx * 0.9;
        const y = floorAt(r.path, r.s, ctx.heightAt(ox, oz));
        bikePose(r, ox, y, oz, fx, fz, r.v);
        fleet.place(r, ox, y, oz, Math.atan2(fx, fz), dt, Math.hypot(ox - px, oz - pz)); riding++;
      } else fleet.clear(r);
    }
    fleet.commit();
    stats.riding = riding;
  }
  function dispose() { if (mesh) { fleet.dispose(); mesh = fleet = null; } }
  const rest = () => { if (mesh?.visible && !riders.some(r => r.on)) { mesh.visible = false; fleet.release(); } };
  return { update, dispose, rest, stats, riders, paths, obs: bikeObstacles(riders) };
}
