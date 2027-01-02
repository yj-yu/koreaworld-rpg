// Looking at the entrance of a village. Within 5 m of the guardian posts, bird poles, cairn or name stone of index.js the player is offered a card that says what
// stands there and what an eup or myeon is (gate-notes.js, loaded on the first read). One shared idle entry for the whole country and no frame loop of its own:
// the interaction registry asks when the player is near something. The marker of a built entrance lives in env.markers and goes with its site.
const RANGE = 5;
const slots = new WeakMap();
let notes = null;

/** The nearest village entrance within reach of (x, y, z), or null. */
export function nearest(markers, x, y, z, range = RANGE) {
  let best = null, bd = range;
  if (markers) for (const [key, m] of markers) {
    if (!m.entrance || Math.abs(m.y - y) > 4) continue;
    const d = Math.hypot(m.x - x, m.z - z);
    if (d <= bd) { bd = d; best = { key, m, d }; }
  }
  return best;
}

/** Called when an entrance is built: the registry of a scene has no remove method, so one idle slot per scene holds the current countryside only. */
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
          kind: 'visit', x: m.x, z: m.z, d: hit.d, r: RANGE, icon: '🗿', label: '마을 어귀 살펴보기',
          async run() {
            const still = () => { const q = globalThis.__game?.st?.pos; return q && globalThis.__game.interact === interact && env.markers?.get(key) === m && Math.hypot(q.x - m.x, q.z - m.z) <= RANGE + 1; };
            try { notes ||= await import(new URL('./gate-notes.js', import.meta.url).href); } catch { notes = null; }
            if (!still()) return;
            if (!notes) return interact.show('마을 어귀', ['안내문을 불러오지 못했습니다.'], []);
            return interact.show(notes.titleOf(m), notes.reading(m), []);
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
