import { streetLitter } from './loose.js';
import { canDraw } from '../people/switch.js';

// Estimated beat for one local cleaner. Use the pavement triangles, never the
// road centre line. The worker, loose objects and player all use world metres.
const { abs, atan2, hypot, round, sin, cos, min, max } = Math;
const distance = (a, b) => hypot(a.x - b.x, a.z - b.z);
const point = (r, t) => ({ x: r.x + r.u * t, z: r.z + r.v * t });
const along = (r, o) => (o.x - r.x) * r.u + (o.z - r.z) * r.v;

export function cleanerRoute(g) {
  const p = g.st.pos, c = g.coll, candidates = [];
  if (!g.scene || !g.streamer?.roadSegsAround || !c?.sidewalkAt || !c.hits) return;
  const exits = g.scene.userData?.mxSeoul?.()?.filter(e => distance(p, e) < 60);
  for (const s of g.streamer.roadSegsAround(p.x, p.z, 56, 6)) {
    const len = hypot(s.bx - s.ax, s.bz - s.az);
    if (len < 8) continue;
    const u = (s.bx - s.ax) / len, v = (s.bz - s.az) / len;
    const margin = min(6, len / 2);
    const t = max(margin, min(len - margin, (p.x - s.ax) * u + (p.z - s.az) * v));
    for (const sign of [1, -1]) {
      const d = sign * (s.w / 2 + 1.65);
      const x = s.ax + u * t - v * d, z = s.az + v * t + u * d;
      const gap = hypot(x - p.x, z - p.z);
      if (gap < 56) candidates.push({ x, z, extent: Math.floor(margin - 1), u: u * sign, v: v * sign, gap });
    }
  }
  for (const q of candidates.sort((a, b) => a.gap - b.gap).slice(0, 32)) {
    for (const offset of [.10, -.55, .8, -1.1]) {
      const r = { ...q, x: q.x - offset * q.v, z: q.z + offset * q.u };
      let previous, start = -r.extent;
      for (let j = -r.extent; j <= r.extent; j++) {
        const pt = point(r, j), { x, z } = pt, y = c.sidewalkAt(x, z);
        if (!(abs(y - p.y) < 6) || abs(y - previous) > .19 ||
            c.hits({ x, y, z }, .43) || exits?.some(e => distance(e, pt) < 4.5) ||
            !(abs(c.sidewalkAt(x + .35 * r.v, z - .35 * r.u) - y) < .15) ||
            !(abs(c.sidewalkAt(x - .35 * r.v, z + .35 * r.u) - y) < .15)) {
          start = j + 1;
          previous = undefined;
          continue;
        }
        previous = y;
        if (j - start >= 6) {
          const mid = (start + j) / 2;
          const centre = point(r, mid);
          return { ...r, ...centre };
        }
      }
    }
  }
}

// The broom's straw ends 1.10 rig metres below the lower grip. Swing the
// handle between the palms while keeping the bristles level with the paving.
function sweep(o, t) {
  const swing = sin(t * 3.4), dx = .17 - .24 * swing, dz = -.34;
  const dy = Math.sqrt(1 - dx * dx - dz * dz);
  const x = -.09 + .08 * swing, y = o.floor + 1.10 * dy;
  o.spine(.16, .11 * swing);
  o.head(.18);
  for (const side of ['R', 'L']) {
    const h = side === 'R' ? 0 : .34;
    o.hand(side, { point: [x + dx * h, y + dy * h, .43 + dz * h],
      palm: [-.9, -.3, -.2], fingers: [-.1, -.3, 1], pole: [.7, -.8, -.5], hand: 'shaft', via: 'grip' });
  }
}

async function hire(id, needed) {
  const [{ citizenAvatar }, { getStage }, { GESTURES }] = await Promise.all([
    import('../npc/citizen-avatar.js'), import('../people/stage.js'), import('../people/gestures.js')
  ]);
  if (!needed()) return;
  const stage = await getStage();
  if (!needed()) return;
  GESTURES.street_sweep ??= { name: 'street_sweep', run: sweep, seconds: 0, need: 'broom', ease: .01 };
  const profile = citizenAvatar({ uuid: id, age: 47 }, 'kr-worker', undefined, 1.71);
  return stage.double(profile, {
    id, age: 47, job: 'worker', stillNeeded: needed,
    gear: {
      hat: ['cap', '#195945'], gloves: '#e6e2cf',
      outfit: { wear: ['cargo #173d35', 'sweater #145446', 'work-vest'], shoes: 'work-boots #262725' }
    }
  });
}

const title = '환경미화원';
const tips = {
  can: '캔은 내용물을 비우고 헹궈서 캔류로 모아 주세요.',
  bottle: '투명 페트병은 비우고 라벨을 떼서 따로 모아 주세요.',
  cup: '종이컵은 비우고 헹군 뒤 종이컵 수거함에 넣어 주세요.'
};
export function streetCleaners(g, loose, show, hireWorker = hire) {
  const p = g.st.pos;
  let beat, scan = 0;
  const enabled = () => canDraw() && g.avatar?.()?.realistic;
  function leave() {
    beat?.actor?.dispose();
    beat = null;
    scan = 0;
  }
  function start(r) {
    const id = 'clean:' + round(r.x) + ':' + round(r.z);
    const b = beat = { r, t: -2.9, dir: 1, pause: 0, helping: 0, action: '', yaw: atan2(r.u, r.v) };
    const needed = () => b === beat && enabled();
    hireWorker(id, needed).then(actor => {
      if (!needed()) {
        if (b === beat) leave();
        return actor?.dispose();
      }
      if (!actor) { leave(); scan = 8; return; }
      b.actor = actor;
      actor.obj.name = 'Street cleaner';
      actor.obj.visible = false;
      g.scene.add(actor.obj);
      // Share the street's daily pieces with the player. Collected pieces
      // remain gone when this area is revisited during the same session.
      for (const [t, kind] of [[-1.3, 'cup'], [.6, 'can'], [2.45, 'bottle']]) {
        const { x, z } = point(r, t);
        const y = g.coll.sidewalkAt(x, z);
        if (Number.isFinite(y) && hypot(x - p.x, z - p.z) > 2)
          loose.leaveLitter(id + ':' + t, kind, x, y, z);
      }
    }).catch(e => {
      if (b === beat) { leave(); scan = 15; }
      console.warn('[street cleaner]', e);
    });
  }
  const nearby = b => b === beat && b.actor?.obj.visible && g.st.mode === 'walk' &&
    distance(p, b.actor.obj.position) < 3.2 && abs(p.y - b.actor.obj.position.y) < 1.2;
  function gesture(b, name) {
    if (b.action === name) return;
    b.actor.acts.end('cleaner');
    if (name) b.actor.acts.start(name, { key: 'cleaner' });
    b.action = name;
  }
  function react(b, name, message) {
    b.pause = 2.5;
    b.target = null;
    gesture(b, '');
    gesture(b, name);
    g.toast(message);
  }
  function offer(b, item) {
    if (!nearby(b) || loose.busy) return;
    if (item) {
      if (loose.handOver(item)) {
        b.helping = 0;
        react(b, 'nod', '고맙습니다! 건네주신 건 제가 분리해서 수거할게요.');
      }
      return;
    }
    const row = (label, fn) => [label, null, () => { if (nearby(b)) fn(); }];
    const next = target(b, true);
    b.pause = 2;
    b.target = null;
    gesture(b, '');
    const rows = [row('오늘도 고생 많으세요', () => react(b, 'bow', '인사해 주셔서 고맙습니다. 좋은 하루 보내세요!'))];
    if (next && !b.helping) rows.unshift(row('같이 청소할게요', () => {
      b.helping = 90;
      react(b, 'nod', '보도에 떨어진 캔이나 컵, 페트병을 하나 주워서 제게 건네주세요.');
    }));
    if (b.helping) rows.push(row('도움 그만두기', () => {
      b.helping = 0;
      react(b, 'nod', '나머지는 제가 마저 치울게요. 조심히 가세요!');
    }));
    rows.push(row('분리배출 방법 묻기', () => show(title, Object.values(tips), [])));
    show(title, b.helping ? '주운 물건을 들고 가까이 오시면 제가 받을게요.' :
      next ? '안녕하세요. 이쪽 보도를 청소하고 있어요.' : '이 구간은 깨끗해졌네요. 고맙습니다!', rows);
  }
  function near(x, z, out) {
    const b = beat;
    if (!b || !nearby(b) || loose.busy || loose.load) return;
    const item = loose.held;
    if (!item && out.some(c => c.kind === 'loose')) return;
    if (item && !streetLitter(item)) return;
    const pos = b.actor.obj.position;
    out.push({ kind: 'cleaner', x: pos.x, z: pos.z, d: distance(p, pos), r: 2.5,
      icon: '🧹', label: item ? '환경미화원에게 건네기' : '환경미화원과 대화하기',
      low: item ? -1 : 0, run: () => offer(b, item) });
  }
  function target(b, either = false) {
    let best, gap = Infinity;
    for (const o of loose.all) {
      if (!streetLitter(o) || o === loose.held || o.awake) continue;
      const t = along(b.r, o), d = (t - b.t) * b.dir;
      if (abs(t) > 2.95 || (!either && d < 0) || abs(d) >= gap || distance(point(b.r, t), o) > .45 ||
          abs(o.y - g.coll.sidewalkAt(o.x, o.z)) > .3) continue;
      best = o;
      gap = abs(d);
    }
    return best;
  }
  function step(dt, hidden, open) {
    // Skip route selection and the lazy stage import while the people renderer is off.
    if (hidden || g.st.mode !== 'walk' || !enabled()) { if (beat) leave(); return; }
    if (beat && (distance(p, beat.r) > 65 || abs(p.y - beat.y) > 8)) leave();
    if (!beat) {
      if ((scan -= dt) > 0) return;
      scan = 4;
      const route = cleanerRoute(g);
      if (route) start(route);
      return;
    }
    const b = beat, a = b.actor;
    if (!a) return;
    const { r } = b, pos = a.obj.position;
    const talking = open && nearby(b);
    b.pause = max(0, b.pause - dt);
    b.helping = max(0, b.helping - dt);
    let speed = 0, yaw = atan2(r.u * b.dir, r.v * b.dir);
    if (talking || b.pause || b.helping) {
      yaw = atan2(p.x - pos.x, p.z - pos.z);
      if (!b.pause) gesture(b, '');
    } else if (b.target) {
      const o = b.target;
      yaw = atan2(o.x - pos.x, o.z - pos.z);
      b.elapsed += dt;
      if (b.elapsed >= 1.1 && !b.taken) {
        if (!loose.busy && o !== loose.held && !o.awake && distance(o, pos) < .8 && abs(o.y - pos.y) < .45)
          loose.collectLitter(o);
        b.taken = true;
      }
      if (b.elapsed >= 2.4) b.target = null;
    } else {
      const o = !b.helping && !loose.busy && target(b);
      if (o && distance(o, pos) < .63 && distance(o, p) > 1.4) {
        b.target = o;
        b.elapsed = 0;
        b.taken = false;
        gesture(b, 'pick_up');
      } else {
        if (b.t * b.dir >= 2.9) b.dir *= -1;
        yaw = atan2(r.u * b.dir, r.v * b.dir);
        if (cos(yaw - b.yaw) > .85) speed = .62;
        b.t += dt * speed * b.dir;
        gesture(b, 'street_sweep');
      }
    }
    const { x, z } = point(r, b.t);
    b.y = g.coll.sidewalkAt(x, z);
    if (!Number.isFinite(b.y) || abs(p.y - b.y) > 8) return leave();
    b.yaw += max(-4 * dt, min(4 * dt, atan2(sin(yaw - b.yaw), cos(yaw - b.yaw))));
    pos.set(x, b.y, z);
    a.obj.rotation.y = b.yaw;
    a.obj.visible = true;
    a.step(dt, speed);
  }
  return { near, step, dispose: leave };
}
