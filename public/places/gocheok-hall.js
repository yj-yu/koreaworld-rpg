import { DECK, level, blocked, lifts, panels, wallTop } from './gocheok-plan.js';
import { buildField } from './gocheok-field.js';
import { buildSeats, seat } from './gocheok-seats.js';
import { buildRoof } from './gocheok-roof.js';
import { buildStands } from './gocheok-stands.js';

export function buildDome(T, { low }, getHall, st) {
  const group = new T.Group(),
    bowl = new T.Group();
  bowl.position.y = -DECK;
  group.add(bowl);
  buildField(T, bowl, !low);
  buildStands(T, bowl);
  buildRoof(T, bowl);
  const seats = buildSeats(T, bowl, low);
  const start = { x: 0, z: -36, yaw: 0 };
  seats.update({ ...start, y: 0 });
  return {
    group,
    start,
    diamond() {
      const crowd = [], walls = [];
      for (const p of panels) if (p.out) walls.push([[p.z,-p.x],[p.z+p.dz,-p.x-p.dx],wallTop(p)]);
      for (let i=2;i<seats.rows.length;i+=5) {
        const row=seats.rows[i];
        const a=seat(row,Math.floor(row.count/2));
        crowd.push([-a.x,a.y+DECK,-a.z,a.yaw-Math.PI,row.pitch,row.count]);
      }
      const row=seats.rows.find(r=>r.p.i===0 && !r.k && r.j===10);
      const a=seat(row,Math.floor(row.count/2));
      return { id:'gocheok-dome', dome:true, walls, turn:Math.PI, seats:crowd, seat:[a.z,-a.x,a.y+DECK+1.22],
        x:0,y:-DECK,z:0, signs:bowl.getObjectByName('gocheok-boards')?.material.map };
    },
    camMax: 4.25,
    back: '#263344',
    sky: ['#f7faff', '#b6ab98', 2.6],
    exposure: 0.8,
    exits: [{ x: 0, y: 0, z: -41.9, r: 3.1 }],
    hit: (x, z, y) => blocked(x, z, y + DECK),
    floor: (x, z, y) => level(x, z, y + DECK) - DECK,
    block: (x, y, z) => blocked(x, z, y + DECK, true),
    tick(dt, p) {
      seats.update(p);
    },
    near(p, out) {
      const H = getHall();
      if (!H) return;
      const up = p.y > 6;
      for (const lift of lifts) {
        const { x, z } = lift,
          upper = 20.8 - DECK;
        H.offer(out, {
          x,
          y: up ? upper : 0,
          z: up ? -38 : z,
          r: 1.66,
          icon: '↕',
          label: up ? '정문 통로로 내려가기' : '상단 관중석으로 올라가기',
          run: () => H.move(x, up ? z : -38, up ? 0 : upper, 0),
        });
      }
      const a = seats.nearest(p);
      if (a)
        H.offer(out, {
          ...a,
          r: 1.9,
          icon: '💺',
          label: '관중석에 앉기',
          run() {
            const { camDist, camPitch, camYaw, tpFrom, seat: control } = st;
            // Start just behind the seated eye. The hall hides the avatar at
            // this distance. Zoom and orbit still work while watching the field.
            st.camYaw = a.yaw + Math.PI;
            st.camPitch = 0.054;
            st.camDist = 0.045;
            H.pose(a, {
              seat: 0.455,
              doing: 'hands_lap',
              stop: '일어나기',
              onEnd() {
                if (st.seat !== control) return;
                st.camDist = camDist;
                st.camPitch = camPitch;
                // Hall teardown also ends the pose. Never pull a player who
                // already travelled away back to the aisle.
                if (H.closed || H.K.closed || st.tpFrom !== tpFrom || st.mode !== 'walk') return;
                if (Math.hypot(st.pos.x - H.origin.x - a.x, st.pos.z - H.origin.z - a.z) > 3) return;
                st.camYaw = camYaw;
                H.move(p.x, p.z, p.y);
              },
            });
          },
        });
    },
    dispose: seats.dispose,
  };
}
