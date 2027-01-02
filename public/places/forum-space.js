import { shapes } from './shapes.js';
import { graphics, paving } from './forum-print.js';
import { exhibit, meeting } from './forum-stands.js';
import { auditorium } from './forum-stage.js';
import { foyer } from './forum-foyer.js';

const pitch = 30;
const index = (y) => Math.round(y / pitch);
const wall = '#bdbdb9';
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function zone(x, w, back, front, level, T) {
  const solids = [];
  const group = new T.Group();
  group.position.y = level;
  return {
    x,
    w,
    front,
    back,
    level,
    solids,
    group,
    S: shapes(T),
    L: shapes(T),
    solid(u, v, width, depth, h, kind) {
      solids.push([u, v, width / 2, depth / 2, h, kind]);
    },
    blocked(u, v, y, margin) {
      return solids.some(
        ([a, b, dx, dz, height, kind]) =>
          Math.abs(u - a) < dx + margin &&
          Math.abs(v - b) < dz + (kind === 'row' ? 0.12 : margin) &&
          (margin > 0.2 || y < height + (this.height?.(v) ?? 0)),
      );
    },
  };
}

function seating(a, r, x, z, yaw = Math.PI) {
  const { S } = r;
  S.move(x, 0, z, yaw);
  S.box(0, 0.37, 0, 0.59, 0.105, 0.55, a.ink);
  S.box(0, 0.41, -0.247, 0.59, 0.48, 0.085, a.ink);
  for (const side of [-1, 1]) {
    S.box(side * 0.236, 0.02, 0, 0.045, 0.36, 0.44, '#81949a');
    S.box(side * 0.277, 0.54, 0, 0.04, 0.05, 0.41, a.trim);
  }
  S.at();
  a.seats.push({ x, z, level: r.level, y: r.level, yaw });
  r.solid(x, z, 0.57, 0.51, 0.92);
}

function finish(a, r) {
  if (!r.stage?.rise) r.group.add(paving(a.T, r, a.day));
  r.group.add(r.S.mesh(a.paint, 'architecture'), r.L.mesh(a.signs, 'lighting'));
  delete r.S;
  delete r.L;
  a.group.add(r.group);
}

export function visit(T, { hour, low }, place, entry, current, design, make) {
  const { decks, trim, ink, walk } = design;
  const day = hour >= 7 && hour < 19,
    group = new T.Group(),
    atlas = graphics(T, place, day);
  const a = {
    T,
    day,
    place: { ...place, walk },
    atlas,
    decks,
    trim,
    ink,
    group,
    make,
    seats: [],
    people: [],
    lifts: [],
    actions: [],
    exits: [],
    windows: atlas.windows(),
    chair(...args) {
      seating(a, ...args);
    },
    paint: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.67 }),
    printed: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }),
    signs: new T.MeshBasicMaterial({ vertexColors: true }),
  };
  const walkers = [];
  const floors = decks.map((deck, i) => {
    const level = i * pitch,
      w = deck.rooms.reduce((s, r) => s + r.w, 0);
    const f = zone(0, w, 0, 18, level, T);
    f.lobby = true;
    f.deck = deck;
    let cursor = -w / 2;
    f.rooms = deck.rooms.map((d) => {
      const x = cursor + d.w / 2;
      cursor += d.w;
      return Object.assign(zone(x, d.w, -d.d, 0, level, T), d);
    });
    f.lifts = f.rooms.map((r) => r.x + Math.min(7, r.w / 2 - 3.5));
    if (w < 50) f.lifts = [7];
    foyer(a, f);
    finish(a, f);
    for (const r of f.rooms) {
      const { x, w, h, back, S } = r;
      const base = r.stage?.rise ? -r.stage.rows * r.stage.rise : 0;
      const roof = h + (r.vault || 0);
      S.box(x, base, back, w, roof - base, 0.31, wall);
      for (const side of [-1, 1]) {
        S.box(x + (side * w) / 2, base, back / 2, 0.26, roof - base, -back, wall);
        S.box(x + side * (w / 4 + r.door / 2), 0, -0.08, w / 2 - r.door, roof, 0.13, wall);
      }
      S.box(x, 4.05, -0.06, 2 * r.door, roof - 4.05, 0.1, wall);
      if (r.stage) {
        S.box(x, h, back / 2, w, 0.26, -back, '#282c3b');
        auditorium(a, r);
      } else if (r.meeting) meeting(a, r);
      else exhibit(a, r);
      if (!r.stage && !r.meeting)
        for (const sign of [-1, 1]) {
          a.people.push({ x: x + sign * 1.7, y: level, z: -6.4 + sign, yaw: sign * 1.58, mode: 'stand' });
        }
      finish(a, r);
    }
    for (let j = 0; j < (low ? 3 : 7); j++) {
      const p = { x: 0, y: level, z: 6.3 + (j % 4) * 1.14, mode: 'walk', yaw: Math.PI / 2 };
      a.people.push(p);
      walkers.push({ p, t: (w * (j + 0.36)) / 7, span: w - 3, speed: 1 + j * 0.058 });
    }
    return f;
  });
  a.printed.map = a.signs.map = atlas.print();
  const start = { x: floors[0].rooms[entry].x, z: 11.28, yaw: Math.PI };
  const active = (x, y) => floors[index(y)]?.rooms.find((r) => Math.abs(x - r.x) <= r.w / 2);
  function hit(x, z, y = 0, camera = false) {
    const f = floors[index(y)],
      margin = camera ? 0.095 : 0.29;
    if (!f || Math.abs(x) > f.w / 2 - margin - 0.14 || z > 17.35 - margin) return true;
    const r = active(x, y);
    if (!r || z < r.back + margin + 0.18) return true;
    const u = Math.abs(x - r.x);
    if (Math.abs(z) < margin + 0.44 && (u > r.door - 0.97 - margin || y - r.level > 3.89)) return true;
    if (z < 0 && u > r.w / 2 - 0.24 - margin) return true;
    return (z > 0 ? f : r).blocked(x, z, y - f.level, margin);
  }
  const show = (p) => {
    for (const f of floors) {
      const on = index(p.y || 0) === index(f.level);
      f.group.visible = on;
      for (const r of f.rooms) r.group.visible = on && (p.z > -0.32 || Math.abs(p.x - r.x) < r.w / 2 + 0.3);
    }
  };
  show(start);
  function moveLift(h, b) {
    const i = decks.indexOf(b.target),
      f = floors[i];
    const x = f.lifts.reduce((res, v) => (Math.abs(v - b.x) < Math.abs(res - b.x) ? v : res));
    h.move(x, 11.5, f.level, Math.PI);
  }
  const key = new T.DirectionalLight(day ? '#ffe4c2' : '#ffdbbc', day ? 1.49 : 1.04);
  key.position.set(-12, 18, 11);
  const rim = new T.DirectionalLight('#bbdeff', 0.65);
  rim.position.set(8, 6, -10);
  return {
    group,
    start,
    lights: [key, rim],
    people: a.people,
    exits: a.exits,
    camMax: 4.15,
    exposure: 0.89,
    sky: day ? ['#f4f8ff', '#a3a6af', 2.14] : ['#ffeacf', '#888eab', 1.91],
    back: day ? '#c4d7e0' : '#132333',
    hit,
    block: (x, y, z) => hit(x, z, y, true),
    floor(x, z, y = 0) {
      const f = floors[index(y)];
      return (f?.level ?? 0) + (z < 0 ? (active(x, y)?.height?.(z) ?? 0) : 0);
    },
    tick(dt, p) {
      show(p);
      for (const b of a.actions)
        if (b.time > 0) {
          b.time = Math.max(0, b.time - dt);
          b.update(1 - b.time / b.seconds);
        }
      for (const m of walkers) {
        m.t = (m.t + dt * m.speed) % (m.span * 2);
        m.p.x = Math.min(m.t, 2 * m.span - m.t) - m.span / 2;
        m.p.yaw = m.t < m.span ? Math.PI / 2 : -Math.PI / 2;
      }
    },
    near(p, out) {
      const h = current();
      if (!h || h.closed) return;
      for (const b of a.lifts)
        h.offer(out, {
          x: b.x,
          z: b.z,
          y: b.y,
          r: 2.13,
          icon: '↕',
          label: b.target.label,
          run: () => moveLift(h, b),
        });
      for (const b of a.actions)
        if (!b.time)
          h.offer(out, {
            x: b.x,
            z: b.z,
            y: b.y,
            r: 2.12,
            icon: '↻',
            label: b.label,
            run() {
              b.time = b.seconds;
            },
          });
      let seat,
        gap = 1.27;
      for (const c of a.seats) {
        if (index(p.y) !== index(c.level) || Math.abs(p.z - c.z) > gap || Math.abs(p.x - c.x) > gap) continue;
        const d = dist(p, c);
        if (d < gap) {
          seat = c;
          gap = d;
        }
      }
      if (seat && !h.posed)
        h.offer(out, {
          ...seat,
          r: 1.32,
          icon: '💺',
          label: '자리에 앉기',
          run() {
            const st = h.K.g.st,
              { camYaw, camPitch, camDist, seat: control } = st;
            st.camYaw = seat.yaw + Math.PI;
            // Seated eye height and a clear sight line over the next row.
            st.camDist = 0.045;
            st.camPitch = active(seat.x, seat.y)?.stage?.rise ? 0.105 : -0.042;
            h.pose(seat, {
              seat: 0.46,
              doing: 'hands_lap',
              stop: '일어나기',
              onEnd() {
                if (st.seat !== control) return;
                st.camDist = camDist;
                st.camPitch = camPitch;
                if (h.closed || h.K.closed || st.home !== h || st.mode !== 'walk') return;
                if (Math.hypot(st.pos.x - h.origin.x - seat.x, st.pos.z - h.origin.z - seat.z) > 2) return;
                st.camYaw = camYaw;
                h.move(p.x, p.z, p.y);
              },
            });
          },
        });
    },
    // The hall owns all meshes, instanced buffers and textures.
    layout: { floors, seats: a.seats, lifts: a.lifts, actions: a.actions },
  };
}
