// Hall spans and headroom in metres, from the COEX hall tables and KINTEX
// exhibitor manual (p.21). Corridors, stairs, events and partitions are estimates.
// https://business.coex.co.kr/exhibition-hall/hall-a/
// https://www.kintex.com/download/formatModal/8.전시주최자매뉴얼.pdf
// A local hall always faces its front doors at z=0, with the show in +z.
export const UPPER = 12;
function room(id, x, z, w, d, h, show, color, turn = 0, y = 0) {
  const c = Math.round(Math.cos(turn)),
    s = Math.round(Math.sin(turn));
  return {
    id,
    x,
    y,
    z,
    w,
    d,
    h,
    show,
    color,
    turn,
    world: (u, v) => ({ x: x + c * u + s * v, z: z - s * u + c * v, y }),
    local: (a, b) => [c * (a - x) - s * (b - z), s * (a - x) + c * (b - z)],
  };
}

export function layout(site) {
  if (site === 'coex')
    return [
      room('A', 0, 0, 144, 72, 9, 'MAKERS FAIR', '#873543'),
      room('B', 122, 0, 90, 81, 9.5, 'BOOK & DESIGN', '#166054'),
      room('C', 0, 0, 144, 72, 12.3, 'LIGHT & SPACE', '#513f91', 0, UPPER),
      room('D', 122, 0, 81, 81, 17.5, 'DESIGN FORUM', '#155497', 0, UPPER),
    ];
  if (site === 'k1')
    return ['ROBOTICS', 'CLEAN ENERGY', 'MOBILITY', 'SMART FARM', 'LIVING'].map((theme, i) =>
      room(
        String(i + 1),
        (2 - i) * 64,
        0,
        63,
        171,
        15,
        theme,
        ['#b55221', '#195b72', '#174291', '#126354', '#845333'][i],
      ),
    );
  // The second centre has a central concourse, with two pairs of halls opposite each other.
  return [
    room('6', 0, -22, 93, 60, 10, 'ART MARKET', '#973458', Math.PI),
    room('7', 16, 61, 126, 90, 12, 'ROBOTICS', '#23549b', Math.PI / 2),
    room('8', 16, 195, 126, 90, 12, 'MOBILITY', '#992e38', Math.PI / 2),
    room('9', -16, 200, 132, 99, 15, 'CLEAN ENERGY', '#196353', -Math.PI / 2),
    room('10', -16, 60, 132, 99, 15, 'LIVING', '#95512d', -Math.PI / 2),
  ];
}

export const escalators = [-9, -13];
export const stairHeight = (x) => UPPER * Math.min(1, Math.max(0, (-6 - x) / 22));
export const inStair = (x, z) => x < -6 && x > -28 && escalators.some((v) => Math.abs(z - v) < 1.04);
export const lift = { x: 12, z: -19.4 };

// The very same doorway axes drive the wall cutouts, directions and collision.
export function circulation(site, rooms) {
  const coex = site === 'coex',
    second = site === 'k2';
  const lobby = second
    ? room('', 16, 122, 288, 32, 24, '', '', Math.PI / 2)
    : room('', coex ? 47.5 : 0, 0, coex ? 241 : 324, 24, coex ? 12 : 18, '', '');
  const solids = new Map(),
    decks = new Map();
  const cell = (x, z) => Math.floor(x / 8) * 256 + Math.floor(z / 8);
  function add(a, frame, u, v, w, d, top, base, margin) {
    const p = frame.world(u, v),
      wide = frame.turn === Math.PI / 2 || frame.turn === -Math.PI / 2;
    const dx = (wide ? d : w) / 2 + margin,
      dz = (wide ? w : d) / 2 + margin;
    const b = [p.x - dx, p.z - dz, p.x + dx, p.z + dz, p.y + base, p.y + base + top];
    for (let i = Math.floor(b[0] / 8); i <= Math.floor(b[2] / 8); i++)
      for (let j = Math.floor(b[1] / 8); j <= Math.floor(b[3] / 8); j++) {
        const k = i * 256 + j;
        if (!a.has(k)) a.set(k, []);
        a.get(k).push(b);
      }
  }
  const obstacle = (frame, u, v, w, d, top = 5, base = 0) => add(solids, frame, u, v, w, d, top, base, 0.31);
  const deck = (frame, u, v, w, d) => add(decks, frame, u, v, w, d, 0.146, 0, 0);
  const halls = rooms.map((r) => ({ ...r, portals: r.w > 80 && r.id !== '6' ? [-r.w / 4, 0, r.w / 4] : [0] }));
  function wall(x, z, y = 0, camera = false) {
    const obstacles = solids.get(cell(x, z));
    if (obstacles?.some(([l, f, r, b, lo, hi]) => x > l && x < r && z > f && z < b && y >= lo - 0.1 && y < hi))
      return true;
    const upper = coex && y >= UPPER - 0.4;
    if (coex && x < -6 && x > -28 && z > -16 && z < -6) {
      if (inStair(x, z)) return !camera && Math.abs(y - stairHeight(x)) > 1.1;
      if (!camera || y < UPPER) return true;
    }
    const [u, v] = lobby.local(x, z);
    if (Math.abs(u) < lobby.w / 2 - 0.32 && v < -0.36 && v > -lobby.d + 0.36) return false;
    for (const r of halls) {
      if (upper !== !!r.y) continue;
      const [i, j] = r.local(x, z);
      if (Math.abs(i) > r.w / 2 - 0.35 || j > r.d - 0.36 || j < -1.5) continue;
      if (j > 0.36 || r.portals.some((t) => Math.abs(i - t) < 3.55)) return camera && y > r.y + r.h - 0.3;
    }
    return true;
  }
  function floor(x, z, y = 0) {
    if (coex && inStair(x, z)) return stairHeight(x);
    const level = coex && y > UPPER / 2 ? UPPER : 0;
    const step = decks
      .get(cell(x, z))
      ?.find(([l, f, r, b, base]) => base === level && x > l && x < r && z > f && z < b);
    return step ? step[5] : level;
  }
  return { lobby, halls, obstacle, deck, wall, floor };
}
