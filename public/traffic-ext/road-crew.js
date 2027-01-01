// 막아 둔 차로에 서 있는 사람과 순찰차 (번들 밖 모듈, roadworks.js가 첫 공사장이나 검문소를 차릴 때 부른다)
// 공사장 신호수와 음주단속 경찰관은 출동 대원과 같은 사람이다(emergency-crew.js): 차에 치이면 나가떨어지고, 크게 다치면 누워 구급대원을 기다리고,
//   덜 다쳤으면 일어나 제자리로 돌아온다. 병원으로 실려 가면 한참 뒤 안 보일 때 다른 사람이 나온다.
// 검문소 순찰차는 거리의 순찰차 한 대를 세워 둔 것이다(dispatch.js post): 부딪히면 밀리고 부서지고, 탈 수 있다. 없어지면 역시 안 보일 때 다시 온다.
// 교대하는 시간은 추정.
import { createCrew } from './emergency-crew.js';
import { WEAR } from '../npc/role-people.js';

const { hypot } = Math;
export const SEE = 340, HOLD = 15, RELIEF = 90; // 사람을 세우는 거리(m), 거두기까지 여유(m), 다음 사람이나 차가 올 때까지(초)

export function createRoadCrew(c) {
  const { st, dispatch } = c, posts = new Map();
  const crew = createCrew({ ...c, said: (_, m) => m.mortal === 'officer' ? '경찰관을 차로 침' : '도로 작업자를 차로 침' }, { blows: m => m.mortal === 'officer' ? 'officer' : 'citizen' });
  let serial = 0;
  const leave = p => { p.m?.remove(); p.m = null; };

  function person(p, now) {
    const { at, zone } = p, d = hypot(at.x - st.pos.x, at.z - st.pos.z);
    if (p.m?.away || p.m?.gone) { leave(p); p.next = now + RELIEF; p.lost = true; }
    if (p.m && d > SEE + HOLD && !p.m.down && !p.m.ca) leave(p);
    if (!p.m && d < SEE && now >= p.next && (!p.lost || d > 60 && c.unseen(at.x, at.z, st.pos.x, st.pos.z))) {
      if (p.lost) p.id = ++serial; // 다른 사람
      p.lost = false;
      p.m = crew.add({ id: `road-${zone.k}-${p.id}`, dress: WEAR[at.role], x: at.x, y: at.y, z: at.z, yaw: at.yaw });
      p.m.mortal = at.role === 'police' ? 'officer' : 'driver';
    }
    const m = p.m;
    zone.empty = p.lost || !!m && (!!m.down || !!m.ca || hypot(m.x - at.x, m.z - at.z) > 1.5);
    if (!m?.ready || m.down || m.ca) return;
    if (hypot(m.x - at.x, m.z - at.z) < .5) { m.stop(); m.face(at.yaw); m.act('baton', { side: at.side > 0 ? 'L' : 'R' }); }
    else { m.act(null); m.go(at.x, at.z, { near: .3, face: at.yaw }); }
  }
  function patrol(p, now) {
    const car = p.at.car?.();
    if (!car || car.e.dead) return;
    if (p.run) { p.run.on = car.e; return; } // 길 그래프가 다시 만들어지면 새 길로
    if (now < p.carAt) return;
    p.carAt = now + .4;
    p.run = dispatch.post({ kind: 'police', ...car, onEnd: (run, why) => { if (p.run === run) p.run = null; p.carAt = dispatch.now + (why === 'far' ? 1 : RELIEF); } });
  }

  return {
    crew, posts,
    /** zone(roadworks.js)의 자리. at: { role, x, y, z, yaw, side(신호봉 든 쪽, 1 왼손), car: () => { e, s, lane } | null } */
    set(zone, at) { const p = posts.get(zone); if (p) p.at = at; else posts.set(zone, { zone, at, m: null, id: 0, next: 0, lost: false, run: null, carAt: 0 }); },
    drop(zone) { const p = posts.get(zone); if (!p) return; posts.delete(zone); leave(p); const { run } = p; p.run = null; run?.release({ home: false }); },
    frame(dt, now, addOb) { for (const p of posts.values()) { person(p, now); patrol(p, now); } crew.frame(dt, addOb); },
    dispose() { for (const z of [...posts.keys()]) this.drop(z); crew.dispose(); },
  };
}
