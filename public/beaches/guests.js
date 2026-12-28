// The people on the sand. Those nearest to the player are guests of the street crowd (public/visit/west/kit/people.js), dressed and moving like everybody else and
// drawn with it; those farther off are stiff parts of the mesh of the beach. Nobody is there twice.
import { hash } from '../nature/kit.js';

const CLOSE = 36; // metres: as far as the street crowd draws its guests well
const { hypot, min } = Math;

/** Which seats are taken by real people: the nearest `most` within CLOSE. Pure */
export function share(seats, x, z, most) {
  const order = seats.map(q => ({ q, d: hypot(q.x - x, q.z - z) })).sort((a, b) => a.d - b.d);
  const real = new Set(order.slice(0, most).filter(o => o.d < CLOSE).map(o => o.q));
  return { real, stiff: order.map(o => o.q).filter(q => !real.has(q)) };
}

/**
 * people: createPeople(K); R: the mesh, put(bone, x, y, z, yaw) in game metres; pools: { sit: [first bone, number], stand: [first, number] }.
 * set(seats): the places with x, y, z, yaw
 */
export function createGuests({ people, most, pools, put, hide }) {
  const here = new Map(); // id of a seat -> guest of the crowd
  let seats = [];

  function arrive(q) {
    const age = 9 + Math.floor(hash(q.k, 1) ** 1.3 * 58);
    here.set(q.id, people.add({ id: 'beach-' + q.id, x: q.x, z: q.z, yaw: q.yaw, age: q.guard ? 24 : age, sex: hash(q.k, 2) < .5 ? '남자' : '여자', seat: q.sit ? .16 : 0, level: q.up ? q.y : undefined }));
  }

  return {
    get real() { return here.size; },
    set(list) { seats = list; },
    look(x, z) {
      const { real, stiff } = share(seats, x, z, most);
      const ids = new Set([...real].map(q => q.id));
      for (const [id, who] of here) {
        if (ids.has(id)) continue;
        people.remove(who);
        here.delete(id);
      }
      for (const q of real) {
        if (!here.has(q.id)) arrive(q);
        else if (q.does && Math.random() < .06) people.act(here.get(q.id), q.does, 2.5);
      }
      for (const kind of ['sit', 'stand']) {
        const [first, n] = pools[kind];
        const mine = stiff.filter(q => q.sit === (kind === 'sit'));
        for (let i = 0; i < n; i++) {
          const q = mine[i];
          if (q) put(first + i, q.x, q.y, q.z, q.yaw, .88 + .16 * hash(q.k, 3));
          else hide(first + i);
        }
      }
      return min(stiff.length, pools.sit[1] + pools.stand[1]) + here.size;
    },
    clear() {
      for (const who of here.values()) people.remove(who);
      here.clear();
      seats = [];
    },
  };
}
