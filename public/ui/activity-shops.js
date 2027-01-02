// Only the four shop buttons in Activities use this list. A cadastral point can be well inside
// a building. Prefer a sign the player can actually reach and keep its floor when the signs stack.
import { arrive } from './activity-arrival.js';

const kinds = new Map([['노래방', 'kara'], ['헬스장', 'gym'], ['PC방', 'pc'], ['볼링장', 'bowl']]);
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export function shopSearch(g, city, label, request) {
  const kind = kinds.get(label), accepts = kind && city?.activityShop?.(kind);
  if (!accepts) return;
  const { st, streamer } = g, origin = [st.pos.x, st.pos.z], key = kind === 'bowl' ? 'sport' : kind;
  function signs(visit) {
    for (const group of streamer?.root?.children || []) for (const mesh of group.children) {
      const list = mesh.userData?.signInfo;
      if (list) for (const s of list) visit(s);
    }
  }
  function entrance(s) {
    const [sx, sz, y, name, , nx, nz] = s;
    if (!Number.isFinite(nx + nz + y)) return;
    for (const gap of [1.6, 1, 2.5, 3.5]) {
      const x = sx + nx * gap, z = sz + nz * gap;
      const ground = g.surfaceAt(x, z), c = streamer.collider;
      if (Math.abs(y - ground) <= 7 && g.coverAt(x, z) !== 3 &&
          c.kindAt?.(x, z) !== 1 && !c.hits({ x, z, y: ground }, .4))
        return { x, z, r: 1, label: name };
    }
  }
  const size = g.manifest?.chunkSize || 500;
  const status = (x, z) => streamer?.signState?.(Math.floor(x / size), Math.floor(z / size));
  const list = [], live = [], doors = new Map();
  signs(s => { if (accepts(s[3]) && distance(s, origin) <= 1100) list.push(s); });
  list.sort((a, b) => distance(a, origin) - distance(b, origin));
  for (const s of list) {
    const door = entrance(s);
    if (!door) continue;
    const row = [s[3], label, 'b', door.x, door.z];
    doors.set(row, s);
    live.push(row);
    if (live.length === 14) break;
  }
  return {
    label, live: !!live.length, beforeRelease: request.beforeRelease, beforeMove: request.beforeMove,
    rows(rows) {
      // In a sparse neighbourhood the usual nine search cells can reach beyond loaded signs.
      if (live.length) return live;
      const d = row => Math.hypot(row[3] - origin[0], row[4] - origin[1]);
      return rows.filter(r => r[2] === 'b' && accepts(r[0]) && status(r[3], r[4]) !== 2)
        .sort((a, b) => d(a) - d(b)).slice(0, 14);
    },
    async move(row, jump) {
      if (!request.ready() || st.seat && !st.seat.jump || row?.[2] !== 'b' || !accepts(row[0])) return false;
      const [name, , , x, z] = row, fly = st.mode === 'fly', from = st.tpFrom;
      let chosen = doors.get(row);
      const at = chosen ? entrance(chosen) : { x, z };
      if (!at) return false;
      try {
        if (fly) g.setMode('walk');
        if (await jump(at.x, at.z) === false || !request.latest() || st.mode !== 'walk') return false;
      } finally {
        if (fly && request.latest() && st.mode === 'walk' && st.tpFrom === from) g.setMode('fly');
      }
      // Use the original catalogue point only to find a matching loaded sign. It never grants entry.
      let complete = false;
      function resolve() {
        if (chosen || complete) return;
        const state = status(x, z); complete = state == null || state === 2;
        if (!complete) return;
        let best = 22;
        signs(s => {
          if (s[3] !== name || s[4] !== row.k) return;
          const d = Math.hypot(s[0] - x, s[1] - z);
          if (d < best && entrance(s)) { best = d; chosen = s; }
        });
      }
      resolve();
      if (chosen) {
        st.camYaw = Math.atan2(chosen[5], chosen[6]); st.camPitch = .12; st.yaw = st.camYaw - Math.PI;
      }
      arrive(g, 'shop', name, at, {
        entry() { resolve(); return chosen && entrance(chosen); },
        matches: c => chosen && c.kind === 'shop' && !c.word && c.sk === key && c.name === name && c.d <= c.r &&
          Math.hypot(c.x - chosen[0], c.z - chosen[1], c.signY - chosen[2]) < .25,
      });
      return true;
    },
  };
}
