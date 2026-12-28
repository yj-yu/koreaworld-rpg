// The well known places of Busan at eye level, and structures of beaches elsewhere on the coast. Each file is fetched the first time the player comes near its place, so nothing here costs
//   anything elsewhere. A place is one mesh (site-kit.js), built from the live ground height.
import { createSite, X, Z } from './site-kit.js';
import { PLACES as EAST } from './east-places.js'; // beaches of the east coast
// [name, longitude, latitude, metres at which its file is fetched, loader]
export const PLACES = [
  ['gamcheon', 129.0088, 35.0969, 1300, () => import('./gamcheon.js')],
  ['yonggungsa', 129.2230, 35.1886, 1300, () => import('./yonggungsa.js')],
  ['songjeong', 129.1985, 35.1744, 1000, () => import('./busan-beach-songjeong.js')],
  ['dadaepo', 128.9670, 35.0461, 1000, () => import('./busan-beach-dadaepo.js')],
  ['blueline', 129.1830, 35.1585, 1700, () => import('./blueline.js')],
  ['jagalchi', 129.0296, 35.0979, 850, () => import('./jagalchi.js')],
  ['haeundae', 129.1615, 35.1588, 1500, () => import('./seaside.js').then(m => ({ site: m.haeundae }))],
  ['gwangalli', 129.1183, 35.1528, 1500, () => import('./seaside.js').then(m => ({ site: m.gwangalli }))],
  ['eurwangni', 126.3714, 37.4463, 1100, () => import('./west-coast/eurwangni.js')],
  ['mallipo', 126.1415, 36.7875, 1700, () => import('./west-coast/mallipo.js')],
  ['daecheon', 126.5112, 36.3133, 2500, () => import('./west-coast/daecheon.js')],
  ['byeonsan', 126.5297, 35.6797, 1200, () => import('./west-coast/byeonsan.js')],
  ['jinha', 129.3472, 35.3883, 1300, () => import('./south-coast.js').then(m => ({ site: m.jinha }))],
  ['hakdong', 128.6410, 34.7726, 1100, () => import('./south-coast.js').then(m => ({ site: m.hakdong }))],
  ['sangju', 127.9857, 34.7190, 1000, () => import('./south-coast.js').then(m => ({ site: m.sangju }))],
];
export function createBusanPlaces(scene) {
  const live = new Map(); let dead = false;
  const timer = setInterval(() => {
    const p = globalThis.__game?.st?.pos, c = globalThis.__game?.camera?.position; if (dead || !p) return;
    for (const [file, lon, lat, r, load] of [...PLACES, ...EAST]) {
      const x = X(lon), z = Z(lat), near = Math.min(Math.hypot(p.x - x, p.z - z), c ? Math.hypot(c.x - x, c.z - z) : 1e9) < r;
      if (near && !live.has(file)) { live.set(file, null); load().then(m => { if (!dead) live.set(file, createSite(scene, m.site)); }, () => live.delete(file)); }
      live.get(file)?.update();
    }
  }, 700);
  return { live, dispose() { dead = true; clearInterval(timer); for (const s of live.values()) s?.dispose(); live.clear(); } };
}
