// The same pass, wallet, dispatch clock, seat controller and return checks
// as Seoul Land. The ticket counters sell the same pass as a boarding gate.
import { aside } from '../../lib/aside.js';
import { createRegional } from '../regional/park.js';
import { kit, makeSite } from './mesh.js';
import { rides, booth } from './plan.js';
import { sample } from './midway.js';
import { vehicle } from './vehicles.js';

const KEY = 'seoulworld-rpg:neungdong-rides-pass';
const storage = { read: () => localStorage.getItem(KEY), write: (day) => localStorage.setItem(KEY, day) };
// Ordinary day tickets and regular hours. Seasonal events and extra paid
// concessions are outside the simulation. https://www.childrenpark.net/sub/brand01.html
export const fare = (age) => (age < 3 ? 0 : age < 13 ? 26000 : age < 19 ? 27000 : 30000);
function open(hour) {
  const day = new Date(Date.now() + 9 * 36e5).getUTCDay();
  return hour >= 10 && hour < (day === 0 || day === 6 ? 19.5 : 18.5);
}
export function build() {
  const m = kit(true);
  for (const r of rides) vehicle(m, r);
  return m.pack();
}
export async function createNeungdong(ctx) {
  const { signal, scene, THREE } = ctx,
    g = globalThis.__game;
  const park = await createRegional(ctx, rides, 'neungdong', fare, () => aside(import.meta.url, 'build'), storage, open);
  park.mesh.material.flatShading = true;
  const ground = (x, z) => g.streamer?.terrainHeightAt?.(x, z) ?? g.heightAt(x, z);
  const tr = (s) => globalThis.__i18n?.tr?.(s) ?? s;
  let site,
    owner,
    walls,
    pending,
    active = false,
    disposed = false,
    retry = 0;
  const alive = () => !disposed && !signal?.aborted && g === globalThis.__game;
  function remove() {
    if (owner) owner.removeExtra?.(walls);
    owner = null;
    site?.dispose();
    site = null;
    pending = null;
  }
  // All rides stand on one Seoul DEM tile. Wait for that tile, including
  // after a long-distance teleport, before sampling its paving or placing rails.
  async function fit() {
    const token = (pending = {});
    try {
      const data = await aside(new URL('./midway.js', import.meta.url), 'buildSite', [
        sample(ground),
        park.sites.map((r) => r.y),
      ]);
      if (!alive() || pending !== token) return;
      site = makeSite(THREE, data);
      walls = data.walls;
      scene.add(site.mesh);
    } catch (e) {
      if (alive() && pending === token) {
        retry = 5;
        console.warn('[neungdong rides]', e);
      }
    } finally {
      if (pending === token) pending = null;
    }
  }
  function update(dt, P, tod, close) {
    const ready = close && alive() && (g.streamer?.groundReady?.(...booth) ?? true);
    park.update(dt, P, tod, ready);
    if (!ready) {
      if (active) remove();
      active = false;
      return;
    }
    active = true;
    if (!site) {
      park.mesh.visible = false;
      if (!pending && (retry -= dt) <= 0) fit();
      return;
    }
    const coll = g.streamer?.collider ?? g.coll;
    if (owner !== coll) {
      owner?.removeExtra?.(walls);
      owner = coll;
      owner?.addExtra?.(walls);
    }
  }
  const counters = [booth, [9297, 1742], [9391, 1673]];
  const canBuy = ([x, z]) => {
    const st = g.st;
    return (
      active &&
      site &&
      alive() &&
      st.mode === 'walk' &&
      st.onGround !== false &&
      !st.seat &&
      Math.hypot(st.pos.x - x, st.pos.z - z) < 2.25 &&
      Math.abs(st.pos.y - ground(x, z)) < 1.6
    );
  };
  function near(x, z, out) {
    if (!site || !active || !alive()) return;
    park.near(x, z, out);
    for (const at of counters) {
      const d = Math.hypot(x - at[0], z - at[1]);
      if (d >= 2.25 || !canBuy(at)) continue;
      const name = tr('서울어린이대공원 놀이동산');
      const label = park.ticket.has()
        ? tr('오늘 이용권 확인')
        : tr('자유이용권 {n}원').replace('{n}', park.ticket.price().toLocaleString('ko-KR'));
      out.push({
        kind: 'ride',
        rideGate: true,
        x: at[0],
        z: at[1],
        d: d / 4,
        r: 2.25,
        icon: '🎟️',
        name,
        label,
        run: park.ticket.offer(() => {
          if (!canBuy(at)) return;
          if (park.ticket.has()) return g.toast?.(tr('오늘 이용권이 있어요. 놀이기구 입구에서 탑승하세요.'));
          return park.ticket.buy(() => canBuy(at));
        }),
      });
    }
  }
  return {
    ...park,
    update,
    near,
    dispose() {
      if (disposed) return;
      disposed = true;
      remove();
      park.dispose();
    },
  };
}
