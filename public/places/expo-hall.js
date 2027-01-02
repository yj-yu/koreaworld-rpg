import { openHall } from './hall.js';
import { layout, circulation, UPPER, lift, inStair } from './expo-plan.js';
import { surfaces } from './expo-surfaces.js';
import { lobbyArt } from './expo-lobby.js';
import { buildRoom } from './expo-room.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export function buildExpo(T, { hour, low }, site, fair, getHall, entry) {
  const group = new T.Group(),
    co = site === 'coex',
    second = site === 'k2';
  const plan = circulation(site, layout(site)),
    { halls, lobby, wall } = plan;
  const atlas = surfaces(T, site, halls, hour),
    chairs = [],
    tables = [];
  const people = fair?.people || [],
    walkers = [];
  const target = halls.find((r) => r.id === entry);
  const start = target
    ? { ...target.world(0, -14), yaw: target.turn }
    : second
      ? { x: 0, z: -12, yaw: 0 }
      : { x: 0, z: -17, yaw: 0 };
  const exits = lobbyArt(T, atlas, group, site, plan, chairs);
  plan.fair = !!fair;
  const rooms = halls.map((r) => {
    const model = buildRoom(T, atlas, group, site, plan, r, chairs, tables);
    if (r.id === 'D') {
      for (const x of low ? [0.86] : [0.86, -0.9, -17.5, 17.5]) {
        people.push({ ...r.world(x, 24 + x * 0.6), yaw: 0, mode: 'stand' });
      }
    } else if (!fair || r.id !== 'A') {
      for (const x of low ? [-3] : [-3, 3, -2]) {
        people.push({
          ...r.world(x, 4 + Math.abs(x) * 3 + (x > 0 ? 7 : 0)),
          yaw: r.turn + Math.sign(x) * 1.5,
          mode: 'stand',
        });
      }
    }
    return { r, model };
  });
  if (fair) group.add(fair.group);
  for (let j = 0; j < (low ? 6 : 14); j++) {
    const lane = co ? -1.8 - (j % 2) * 0.95 : second ? -15 - (j % 3) : -10 - (j % 3);
    const p = { ...lobby.world(0, lane), mode: 'walk' };
    people.push(p);
    walkers.push({ p, lane, t: j * 9.7, pace: 0.95 + 0.05 * (j % 6) });
  }
  const stand = (x, z, y) => fair && y < 2 && Math.abs(x) < 16 && z >= 0 && z < 45;
  function visible(p) {
    for (const { r, model } of rooms) {
      const [u, v] = r.local(p.x, p.z);
      // Do not draw entire shows through their opaque dividing walls.
      model.visible = Math.abs(p.y - r.y) < 9 && v > -46 && Math.abs(u) < r.w / 2 + 55;
    }
    if (fair) fair.group.visible = p.y < 10;
  }
  visible(start);
  return {
    group,
    start,
    exits,
    people,
    camMax: 4.1,
    back: atlas.day ? '#c7dfe9' : '#1b2938',
    exposure: 0.85,
    sky: ['#f7f9ff', '#c7bbad', 2.8],
    hit(x, z, y = 0) {
      return wall(x, z, y) || !!(stand(x, z, y) && fair.hit(x, z, y));
    },
    block(x, y, z) {
      return wall(x, z, y, true) || !!(stand(x, z, y) && fair.block(x, y, z));
    },
    floor(x, z, y = 0) {
      return stand(x, z, y) ? fair.floor(x, z) : plan.floor(x, z, y);
    },
    push(x, z, y, dt) {
      if (co && inStair(x, z)) return [dt * (z > -11 ? -1.1 : 1.1), 0];
    },
    tick(dt, p) {
      visible(p);
      fair?.tick(dt, p);
      for (const a of tables)
        if (a.spin > 0) {
          const s = Math.min(dt, a.spin);
          a.pod.rotation.y += (s * Math.PI) / 4;
          a.spin -= s;
        }
      for (const a of walkers) {
        const span = lobby.w - 18;
        a.t = (a.t + a.pace * dt) % (2 * span);
        const u = Math.min(a.t, 2 * span - a.t) - span / 2;
        Object.assign(a.p, lobby.world(u, a.lane), { yaw: lobby.turn + ((a.t < span ? 1 : -1) * Math.PI) / 2 });
      }
    },
    near(p, out) {
      const H = getHall();
      if (!H) return;
      if (fair && p.y < 2) fair.near(p, out);
      if (co) {
        const up = p.y > UPPER / 2;
        H.offer(out, {
          ...lift,
          y: up ? UPPER : 0,
          r: 2.45,
          icon: '↕',
          label: up ? '1층 A홀과 B홀로 내려가기' : '3층 C홀과 D홀로 올라가기',
          run: () => H.move(lift.x, lift.z + 1, up ? 0 : UPPER, 0),
        });
      }
      for (const a of tables)
        if (!a.spin)
          H.offer(out, {
            x: a.x,
            y: a.y,
            z: a.z,
            r: 2.5,
            icon: '↻',
            label: '회전 전시대 한 바퀴 돌리기',
            run() {
              a.spin = 8;
            },
          });
      let seat,
        gap = 1.49;
      for (const c of chairs) {
        if (Math.abs(p.y - c.y) > 1 || Math.abs(p.x - c.x) > gap) continue;
        const d = dist(c, p);
        if (d < gap) {
          seat = c;
          gap = d;
        }
      }
      if (seat && !H.posed)
        H.offer(out, {
          ...seat,
          r: 1.5,
          icon: '💺',
          label: '의자에 앉기',
          run() {
            const cam = H.K.g.st.camYaw;
            H.K.g.st.camYaw = seat.yaw + Math.PI;
            H.pose(seat, {
              seat: 0.46,
              doing: 'hands_lap',
              stop: '일어나기',
              onEnd() {
                if (H.closed || H.K.closed || H.K.g.st.mode !== 'walk' || H.K.g.st.home !== H) return;
                const st = H.K.g.st;
                if (Math.hypot(st.pos.x - H.origin.x - seat.x, st.pos.z - H.origin.z - seat.z) > 2) return;
                st.camYaw = cam;
                H.move(p.x, p.z, p.y);
              },
            });
          },
        });
    },
    dispose() {
      fair?.dispose();
    },
  };
}

export async function enterExpo(K, site, entry, onExit, valid) {
  const co = site === 'coex',
    hour = K.hour();
  const withFair = co && hour >= 10 && hour < 21;
  const fair = withFair ? await import('./coex-hall-fair.js') : null;
  if (!valid()) return;
  const A = fair?.fairActions(K);
  let hall;
  const name = co ? '코엑스 전시장' : site === 'k1' ? '고양 킨텍스 제1전시장' : '고양 킨텍스 제2전시장';
  try {
    return await openHall(K, {
      guards: true,
      canEnter: valid,
      name,
      build: (T, o) => buildExpo(T, o, site, fair?.plan(T, K, A, { ...o, pavilion: true }), () => hall, entry),
      onEnter(h) {
        hall = h;
        if (A) A.hall = h;
        K.toast(
          co
            ? 'C홀과 D홀은 3층이에요. 승강기나 에스컬레이터를 이용하세요.'
            : site === 'k1'
              ? '로비를 따라 1홀부터 5홀까지 걸어갈 수 있어요.'
              : '중앙 로비 양쪽에 7홀부터 10홀까지, 로비 끝에 6홀이 있어요.',
        );
      },
      onExit,
    });
  } finally {
    if (!hall) A?.close();
  }
}
