// Reading the notice at a heritage site. Standing before a board of index.js offers "read the notice": a card with the class of the
// register and a plain account of what this form of monument is (notes.js, loaded on the first read). A marker may bring its own prompt
// and lines (`prompt`, `read`: the plate of a protected tree, trees/index.js). Active only within 5 m of a board,
// one shared entry for the whole country and no frame loop of its own: the interaction registry asks when the player is near something.
const RANGE = 5;
const slots = new WeakMap();
let notes = null;

/** The nearest heritage board within reach of (x, y, z), or null. */
export function nearest(markers, x, y, z, range = RANGE) {
  let best = null, bd = range;
  if (markers) for (const [key, m] of markers) {
    if (!m.heritage || Math.abs(m.y - y) > 4) continue;
    const d = Math.hypot(m.x - x, m.z - z);
    if (d <= bd) { bd = d; best = { key, m, d }; }
  }
  return best;
}

/** Called from sites(): the registry of a scene has no remove method, so one idle slot per scene holds the current place only. */
export function bindReader(env) {
  const game = globalThis.__game, interact = game?.interact;
  if (!interact?.register || !game.st || env.signal?.aborted) return;
  let slot = slots.get(interact);
  if (!slot) {
    slot = {
      env: null,
      near(x, z, out) {
        const env = this.env, g = globalThis.__game, p = g?.st?.pos;
        if (!env || env.signal?.aborted || !p || g.interact !== interact || g.st.mode !== 'walk' || x !== p.x || z !== p.z) return;
        const hit = nearest(env.markers, p.x, p.y, p.z);
        if (!hit) return;
        const { key, m } = hit;
        out.push({
          kind: 'visit', x: m.x, z: m.z, d: hit.d, r: RANGE, icon: '🪧', label: m.prompt || '국가유산 안내판 읽기',
          async run() {
            const still = () => { const q = globalThis.__game?.st?.pos; return q && globalThis.__game.interact === interact && env.markers?.get(key) === m && Math.hypot(q.x - m.x, q.z - m.z) <= RANGE + 1; };
            let lines = null;
            try { lines = m.read ? await m.read() : (notes ||= await import(new URL('./notes.js', import.meta.url).href)).reading(m.heritage, m.rank); } catch { lines = null; }
            if (!still()) return;
            return interact.show(m.heritage, lines || ['안내문을 불러오지 못했습니다.'], []);
          },
        });
      },
    };
    interact.register(slot);
    slots.set(interact, slot);
  }
  if (slot.env !== env) {
    slot.env = env;
    env.signal?.addEventListener('abort', () => { if (slot.env === env) slot.env = null; }, { once: true });
  }
}
