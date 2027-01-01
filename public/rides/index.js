// Only the small location list is needed before the first visit.
export const ISLAND = [10754.93, 6359.88], EVERLAND = [37.2918, 127.2021], SEE = 900;
const PARKS = [
  { place: ISLAND, see: SEE, name: 'rides', file: 'rides/magic-island.bin',
    load: () => import('./magic-island.js').then(m => m.createIsland) },
  { at: EVERLAND, see: 1100, name: 'everland', file: 'rides/everland/everland.bin',
    load: () => import('./everland/index.js').then(m => m.createEverland) },
  { at: [37.4344, 127.0196], see: 620, name: 'seoulland',
    load: () => import('./regional/seoulland.js').then(m => m.createSeoulLand) },
  { at: [35.8371, 129.2818], see: 620, name: 'gyeongjuWorld',
    load: () => import('./regional/gyeongju.js').then(m => m.createGyeongju) },
  { at: [37.551436, 127.0838], see: 410, name: 'neungdongRides',
    load: () => import('./neungdong/park.js').then(m => m.createNeungdong) },
];

// The interaction service appends providers and has no unregister. Share one
// forwarder per service. Its set holds only the rides of the current visit.
const inputs = new WeakMap();
function prompts(interact) {
  let active = inputs.get(interact);
  if (!active) {
    active = new Set();
    interact.register({ near(x, z, out) { for (const r of active) r.near(x, z, out); } });
    inputs.set(interact, active);
  }
  return active;
}

async function read(url, signal) {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error('rides ' + res.status);
  return res.arrayBuffer();
}

export function createRides(ctx) {
  const parks = PARKS.map(p => ({ ...p, visit: null, live: null, retry: 0 }));
  let gone = false;

  async function attach(p) {
    const visit = p.visit = new AbortController(), { signal } = visit;
    try {
      // Only this park loads. Fetch its parts while its code is on the way.
      const [make, data] = await Promise.all([p.load(), p.file && read(ctx.assetUrl(p.file), signal)]);
      if (signal.aborted) return;
      const live = await make({ ...ctx, data, signal });
      if (signal.aborted) { live?.dispose(); return; }
      p.live = live;
      if (globalThis.__game) globalThis.__game[p.name] = live;
    } catch (err) {
      if (signal.aborted) return;
      visit.abort();
      p.visit = null;
      p.retry = 5;
      console.warn('[rides]', p.name, err);
    }
  }

  function detach(p) {
    p.retry = 0;
    if (!p.visit) return;
    p.visit.abort();
    p.visit = null;
    const live = p.live;
    if (!live) return;
    p.live = null;
    p.prompts?.delete(live);
    p.prompts = p.input = null;
    const g = globalThis.__game;
    if (g?.[p.name] === live) delete g[p.name];
    live.dispose();
  }

  return {
    get live() { return parks[0].live; }, get parks() { return parks; },
    update(dt, P, tod) {
      if (gone || !P) return;
      for (const p of parks) {
        if (!p.place) {
          const o = globalThis.__game?.manifest?.origin;
          if (!o) continue;
          p.place = [(p.at[1] - o.lon) * o.kx, (o.lat - p.at[0]) * o.kz];
        }
        const dx = P.x - p.place[0], dz = P.z - p.place[1], d2 = dx * dx + dz * dz;
        // Keep an active visit through the old 15% exit margin.
        if (d2 >= (p.see * 1.15) ** 2) {
          if (p.visit || p.retry) detach(p);
          continue;
        }
        if (!p.visit) {
          if (p.retry > 0) p.retry -= dt;
          else if (d2 < p.see * p.see) attach(p);
          continue;
        }
        if (!p.live) continue;
        const input = globalThis.__game?.interact;
        if (p.input !== input) {
          p.prompts?.delete(p.live);
          p.input = input;
          p.prompts = input?.register ? prompts(input) : null;
          p.prompts?.add(p.live);
        }
        p.live.update(dt, P, tod, true);
      }
    },
    // 매표가 끝나지 않은 탑승과 재생 중인 소리도 함께 멈춘다. 당일 이용권은 방문 밖에 남는다.
    below() { for (const p of parks) if (p.visit) detach(p); },
    dispose() { gone = true; for (const p of parks) detach(p); },
  };
}
