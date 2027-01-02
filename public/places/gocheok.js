import { visitor } from '../lib/visitor.js';

// The threshold follows all six bays of the landing, including terrain corrections.
// Keep the outdoor model solid for traffic, flights and visitors still loading the hall.
export function threshold(site, p) {
  const doors = site?.plat?.[0]?.pts;
  if (!site?.nearLoaded || !doors || Math.abs(p.y - site.y - 7.7) > 0.4) return;
  const u = p.x - site.x,
    v = p.z - site.z;
  for (let i = 0; i < 6; i++) {
    const [ax, az] = doors[i],
      [bx, bz] = doors[i + 1];
    if (u < ax || u > bx) continue;
    const z = az + ((bz - az) * (u - ax)) / (bx - ax);
    if (z - v < 0 || z - v > 2.65) return;
    return { x: p.x, z: site.z + z, depth: z - v, bay: i };
  }
}

export function create(K) {
  const { g } = K, context = { G: () => g };
  let pending,
    ready = true,
    prompt,
    hall;
  const gate = () => !K.closed && K.onFoot() && !g.st.bike && threshold(g.landmarks?.get?.('gocheok-dome'), K.p);
  async function enter(bay) {
    if (pending || gate()?.bay !== bay) return;
    ready = false;
    const current = visitor(context), trip = g.st.activityTrip;
    const canEnter = () => current() && g.st.activityTrip === trip && gate()?.bay === bay;
    pending = canEnter;
    try {
      const [{ openHall }, { buildDome }, { inside }] = await Promise.all([
        import('./hall.js'), import('./gocheok-hall.js'), import('../grounds/kbo/visit.js'),
      ]);
      if (!canEnter()) return;
      g.hands?.react?.('open_door', { seconds: 0.8 });
      await openHall(K, {
        name: '고척스카이돔',
        canEnter,
        build: (T, opts) => buildDome(T, opts, () => hall, g.st),
        onEnter(h) {
          hall = h;
          inside(K, h);
          K.toast('중앙 계단을 내려가면 홈플레이트예요. 좌우 통로에서 관중석을 둘러보세요.');
        },
        onExit() {
          hall = null;
        },
      });
    } catch (e) {
      console.warn('[places] gocheok', e);
      if (canEnter()) K.toast('문이 열리지 않아요. 잠시 뒤에 다시 와 주세요');
    } finally {
      pending = null;
    }
  }
  return {
    get busy() { return !!pending?.(); },
    near(x, z, out) {
      const door = gate();
      if (!door || pending) { prompt = null; return; }
      // A tap may span two scans. Keep its target while the same bay is in reach.
      if (prompt?.bay !== door.bay || !prompt.current()) {
        const { bay } = door, current = visitor(context);
        prompt = { r: 2.7, icon: '⚾', label: '고척스카이돔 들어가기', current, run: () => current() && enter(bay) };
      }
      K.prompt(out, Object.assign(prompt, door));
    },
    tick() {
      if (pending || hall || K.p.z > K.z - 88) return;
      const door = gate();
      if (!door || door.depth > 1.4) ready = true;
      // Hold forward to walk in. Standing still after exiting cannot reopen the door.
      else if (ready && door.depth < 0.8 && g.velVec?.z > 0.25) enter(door.bay);
    },
    dispose() {
      hall?.exit(true, true);
    },
  };
}
