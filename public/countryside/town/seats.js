// The interaction service can arrive before or after the countryside. Bind
// on the existing site tick once a shelter has actually been placed. Its
// register API has no unsubscribe, so reuse one provider across scene visits.
import { visitor } from '../../lib/visitor.js';

const G = () => globalThis.__game;
const providers = new WeakMap();
const RANGE = 1.65;

export function bindBenches(benches, interact) {
  if (!benches?.size || !interact?.register) return;
  let provider = providers.get(interact);
  if (!provider) {
    provider = { near };
    interact.register(provider);
    providers.set(interact, provider);
  }
  provider.benches = benches;
}

function near(x, z, out) {
  if (!this.benches.size) return;
  const level = G()?.st?.pos?.y;
  if (!Number.isFinite(level)) return;
  let best, bestKey, distance = RANGE, side;
  for (const [key, b] of this.benches) {
    const dx = x - b.x, dz = z - b.z;
    if (Math.abs(dx) > 2 || Math.abs(dz) > 2 || Math.abs(level - b.y) > 1.15) continue;
    const across = dx * b.c - dz * b.s, front = dx * b.s + dz * b.c;
    // Approach between the front posts, never through the windbreak or
    // around a corner. Pick the bay on this side of the middle armrest.
    if (front < 0 || Math.abs(across) > .77) continue;
    const local = across < 0 ? -.55 : .55;
    const d = Math.hypot(across - local, front + .14);
    if (d < distance) { best = b; bestKey = key; distance = d; side = local; }
  }
  if (!best) return;
  const current = visitor({ G });
  const { x: bx, y, z: bz, yaw, s, c } = best;
  out.push({
    kind: 'seat', x: bx + side * c - .14 * s, y, z: bz - side * s - .14 * c,
    yaw, seatHeight: .46, d: distance, r: RANGE, label: '벤치에 앉기', icon: '🪑',
    // A rebuilt shelter can have the same key and position as the old one.
    seatReady: () => this.benches.get(bestKey) === best && current(),
  });
}
