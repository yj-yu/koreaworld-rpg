// The regional streamer finds the spaces between buildings. Keep the inexpensive
// counters until the detailed stock, signs and people are ready to take over.
import { TRADE, isOpen } from './mangwon-plan.js';
import { SHEETS, dress, stand } from './mangwon-shops.js';
import { BAG, MENU, table } from './mangwon-eat.js';
import { hash, merchants } from './merchants.js';
import { block, crowd, nightOf, won } from '../visit/market-table.js';
import { maker, geometryOf } from './kit/build.js';
import { goodsMaterial } from './kit/sheets.js';
import { boards } from './kit/signs.js';

export function counter(site, anchor) {
  const { x, y, z, yaw, id } = anchor, h = hash(id);
  const trade = site.trades[h % site.trades.length], [kind, pic, goods] = TRADE[trade];
  const [name, price] = MENU[trade] || BAG[trade];
  const q = { id, h, trade, kind, pic, goods, name, price, w: 2.78, side: 1, sign: {},
    hours: MENU[trade] ? site.hours : site.fresh };
  const c = Math.cos(yaw), s = Math.sin(yaw);
  // Face the aisle on either side. Leave room behind the seller even on narrow sidewalks.
  const P = { y, yaw, w: q.w, at: (r, f) => [x + c * r + s * (f - 0.65), z - s * r + c * (f - 0.65)] };
  return { q, P };
}

export function market(K, site) {
  const { scene, THREE, G } = K, all = [], phone = G().mobile?.enabled;
  const material = goodsMaterial(K, SHEETS), men = merchants(K, { prefix: K.place.id, most: phone ? 6 : 10, seen: 28 });
  const guests = crowd(), orders = table(K, all, a => men.by(a.q.id));
  const open = q => isOpen(q, K.hour(), K.kst().getUTCDay());
  let source, snapshot, stock, signs, job, last, ready = false, dead = false, slow = 0;
  let extra, blocks = [];
  Promise.all([material.ready, material.painted]).then(() => { ready = true; })
    .catch(error => { if (!dead) console.warn('[market]', K.place.id, error); });

  function clearStock() {
    if (extra) for (const b of blocks) {
      const i = extra.indexOf(b);
      if (i >= 0) extra.splice(i, 1);
    }
    blocks = [];
    stock?.removeFromParent();
    stock?.geometry.dispose();
    stock = null;
    signs?.dispose();
    signs = null;
  }

  function* build(p, rows) {
    const parts = [], list = [], labels = [], sellers = [], visitors = [];
    const O = { x: Math.round(p.x), y: 0, z: Math.round(p.z) };
    for (const row of rows) {
      const distance = Math.hypot(row.x - p.x, row.z - p.z);
      if (row.type !== site.type || distance > (phone ? 48 : 80)) continue;
      const a = counter(site, row), { q, P } = a, serving = open(q);
      const m = maker(O, SHEETS);
      dress(m, q, P, { far: distance > (phone ? 15 : 24), open: serving });
      parts.push(m.packed());
      list.push(a);
      const [x, z] = P.at(0, 0.96);
      labels.push({ x, z, y: P.y + 3.06, yaw: P.yaw, w: q.w - 0.06, h: 0.83,
        text: q.name, sub: won(q.price) + '원', bg: site.colour, ink: '#fff9ea',
        strip: '#f0c063', kind: serving ? 'lit' : 'flex', face: 9 });
      if (serving) {
        const s = stand(q, P);
        sellers.push({ id: q.id, x: s.x, z: s.z, y: P.y, yaw: P.yaw, trade: q.kind,
          work: q.kind === 'food' ? ['prep', 'serve', 'prep', null, 'call'] : undefined });
        if ((q.h >>> 5) % 3 === 0) {
          const [gx, gz] = P.at(-0.84, 2.14);
          visitors.push({ id: q.id + '/guest', x: gx, z: gz, y: P.y, yaw: P.yaw + Math.PI,
            age: 22 + q.h % 49, sex: q.h & 1 ? '여자' : '남자' });
        }
      }
      yield;
    }
    clearStock();
    if (parts.length) {
      stock = new THREE.Mesh(geometryOf(THREE, parts), material);
      stock.name = K.place.id + '-goods';
      stock.position.copy(O);
      stock.receiveShadow = true;
      scene.add(stock);
      signs = boards(K, labels);
      extra = G().streamer?.collider?.extra;
      if (extra) for (const { P } of list) {
        const b = block([P.at(-1.26, 0.83), P.at(1.26, 0.83), P.at(1.26, 1.4), P.at(-1.26, 1.4)], P.y + 0.85);
        extra.push(b);
        blocks.push(b);
      }
    }
    all.splice(0, all.length, ...list);
    source.replace(new Set(list.map(a => a.q.id)));
    men.set(sellers);
    guests.set(visitors);
    guests.step(true);
    last = p;
  }
  return {
    all, orders, men, guests,
    step(dt) {
      if (dead || !ready) return;
      material.userData.shop.value = 0.3 + 0.62 * nightOf(G());
      if ((slow -= dt) <= 0) {
        slow = 0.35;
        const next = scene.getObjectByName('market-streets')?.userData.counters;
        if (next !== source) {
          source = next;
          snapshot = last = job = null;
          clearStock();
          all.length = 0;
          men.set([]);
          guests.set([]);
        }
        const pos = G().st?.pos, hour = Math.floor(K.hour());
        if (source && pos && !job && (snapshot !== source.shops || !last || hour !== last.hour ||
          Math.hypot(pos.x - last.x, pos.z - last.z) > 7)) {
          snapshot = source.shops;
          job = build({ x: pos.x, z: pos.z, hour }, snapshot);
        }
        guests.step(true);
      }
      if (job) {
        const start = performance.now();
        do { if (job.next().done) job = null; } while (job && performance.now() - start < 1.5);
      }
      men.step(dt, true);
      orders.step(dt);
    },
    near(x, z, out) { orders.near(x, z, out, open); },
    dispose() {
      dead = true;
      job = null;
      men.clear();
      guests.clear();
      orders.dispose();
      clearStock();
      if (source && scene.getObjectByName('market-streets')?.userData.counters === source) source.replace(new Set());
      material.release();
    },
  };
}
