import { visitor } from '../../lib/visitor.js';

// A prompt should reach the outermost beds too. Project the player into
// the same rotated frame used by grounds/plots/real.js and clamp there.
export function closest(site, x, z) {
  const s = Math.sin(site.yaw), c = Math.cos(site.yaw);
  const dx = x - site.x, dz = z - site.z;
  const clamp = (v, size) => Math.min(size/2, Math.max(-size/2, v));
  const u = clamp(c * dx - s * dz, site.long);
  const v = clamp(s * dx + c * dz, site.wide);
  const at = { x:site.x + c*u + s*v, z:site.z - s*u + c*v };
  return { ...at, distance:Math.hypot(x-at.x,z-at.z) };
}

const reach = 2.5;

export function create(K, load = () => import('./guide.js')) {
  let current = null;
  let retired = false;
  function leave() {
    current?.controller.abort();
    current = null;
  }
  function within(site) {
    const pos = K.G().st.pos;
    return closest(site,pos.x,pos.z).distance <= reach;
  }
  async function open(site) {
    if (retired || current || !within(site)) return;
    const owns = visitor(K);
    const controller = new AbortController();
    const { signal } = controller;
    const active = () => !signal.aborted && owns() && K.onFoot() && !K.act && within(site);
    current = { active, controller };
    const release = () => {
      if (current?.controller === controller) leave();
    };
    try {
      const { openGarden } = await load();
      if (!active()) return release();
      const dialog = openGarden({ active, signal, z:site.z });
      if (!dialog) return release();
      dialog.addEventListener('close', release, { once:true, signal });
    } catch {
      if (active()) K.hud.card(K.L('두 이랑 텃밭'), [], K.L('텃밭을 열지 못했어요. 다시 시도해 주세요.'), K.L('닫기'));
      release();
    }
  }

  return {
    near(x, z, items, offer) {
      if (current && !current.active()) leave();
      if (retired || current || K.hud.open) return;
      let best;
      for (const site of items) {
        const at = closest(site,x,z);
        if (at.distance <= reach && (!best || at.distance < best.distance)) best = { ...at, site };
      }
      if (best) offer(best.x, best.z, reach, '🌱', '두 이랑 텃밭', () => open(best.site));
    },
    dispose() {
      retired = true;
      leave();
    },
  };
}
