// A direction sign before a large junction outside Seoul: the one-post sign of the Seoul streets (mastSign of
// app-ext/guide-signs.js), with the number of the road at each arrow. It goes into the mesh of the route number signs.
// Names, numbers and spots come from guide-codec.js. The size of the sign and of the number plates is an estimate.
import { kerbFoot, WHITE, BLUE } from '../sign-plates.js';
import { shapeOf } from '../route-shields.js';

export const GUIDE_REACH = 500, GUIDE_CAP = 16;
// The post stands within the strip that the bake found free (VERGE in scripts/lib/guide-boards/place.mjs), metres beyond the edge
export const VERGE_MAX = 4;
const PLATE = .42, YELLOW = [.85, .62, .03];
// Middle of the board from the post, its height, and where the arrows leave room: BOARD and mastFrame in app-ext/guide-signs.js
const GAP = 1.1, WIDTH = 4.8, HEIGHT = 6.8, LIFT = 4, FACE = .27;
const SPOTS = [[0, .02], [-1.25, -1.12], [1.25, -1.12]]; // ahead on the shaft, left and right below the bar

// A sign on a narrow road is made smaller, so that it stays on its own side of the middle line
export const scaleFor = off => Math.max(.75, Math.min(1, (off - GAP) / WIDTH));

export function guideBoard(B, mast, s, G, heightAt) {
  const { x, z, ux, uz, hw } = s, [px, pz, y] = kerbFoot(G, heightAt, x, z, -uz, ux, Math.max(2, hw * .5), hw + VERGE_MAX, hw + 1);
  const k = scaleFor(Math.hypot(px - x, pz - z)), nx = -ux, nz = -uz, mid = -(GAP + WIDTH * k / 2);
  B.raw(o => mast({ x: px, y, z: pz, nx, nz, k, lift: LIFT }, [s.ahead, s.left, s.right], o));
  s.routes.forEach((id, i) => {
    if (!id) return;
    const [a, up] = SPOTS[i], at = { x: px + nz * (mid + a * k), z: pz - nx * (mid + a * k), nx, nz }, h = y + HEIGHT + up * k, p = PLATE * k / .69, own = id[0] === 'p';
    const [rim, face] = shapeOf(id).map(out => out.map(([u, v]) => [u * p, v * p]));
    B.plate(at, h, FACE, rim, own ? BLUE : WHITE);
    B.plate(at, h, FACE + .03, face, own ? YELLOW : BLUE);
    B.text(at, h - .13 * k, FACE + .06, id.slice(1), .24 * k, .26 * k, own ? BLUE : WHITE);
  });
}
