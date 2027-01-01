// 승강장 사람을 거리의 시민과 같은 몸으로 그리게 npc.js에 손님(guests)으로 맡긴다. 새 모델이나 그리기 호출은 없다.
//   손님 자리는 하나라서 가게, 버스, 다른 곳이 이미 쓰고 있으면 비켜 주고, 비면 다시 쓴다.
export function look(id, u) { const age = u < .12 ? 21 : u < .4 ? 32 : u < .68 ? 47 : u < .86 ? 63 : 74; return { id: 'rail/' + id, uid: 'rail/' + id, age, sex: (u * 997) % 1 < .5 ? '여자' : '남자' }; }
const engine = () => { const n = globalThis.__game?.npc; return typeof n === 'function' ? n() : n; };
export function createStage(get = engine) {
  const list = [], made = new Map();
  const free = N => N && !N.guestOnly && (!N.guests?.length || N.guests === list);
  return {
    list, get free() { return !!free(get()); },
    /** people: [{ id, u, x, y, z, yaw, moving, hidden }]. 맡겼으면 true */
    show(people) {
      const N = get(); if (!free(N)) return false;
      list.length = 0; const seen = new Set();
      for (const p of people) {
        seen.add(p.id); if (p.hidden) continue; let q = made.get(p.id); if (!q) made.set(p.id, q = look(p.id, p.u));
        if (!q.held) { q.x = p.x; q.y = p.y; q.z = p.z; q.yaw = p.yaw; q.mode = p.moving ? 'walk' : 'stand'; q.an = !p.moving && p.u > .35 && p.u < .7 ? -1 : undefined; }
        list.push(q);
      }
      for (const id of made.keys()) if (!seen.has(id)) made.delete(id);
      if (N.guests !== list) N.guests = list; return true;
    },
    clear() { const N = get(); if (N && N.guests === list) N.guests = []; list.length = 0; made.clear(); },
  };
}
