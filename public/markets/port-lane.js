// Small walk-up shops in Busan. Each plan uses metres right, up and towards
// the viewer. The same frames position goods, lettering, people and colliders.
import { maker, geometryOf } from './kit/build.js';
import { goodsMaterial } from './kit/sheets.js';
import { boards } from './kit/signs.js';
import { merchants } from './merchants.js';
import { block, crowd, nightOf } from '../visit/market-table.js';
import { table } from './mangwon-eat.js';
import { isOpen } from './mangwon-plan.js';

const colours = new Map();
function linear(n) {
  if (!colours.has(n)) colours.set(n, [16, 8, 0].map(k => (((n >> k) & 255) / 255) ** 2.2));
  return colours.get(n);
}
export function layout(site, ground, open) {
  const { x, z, yaw, sheets } = site, origin = { x, y: ground(x, z), z };
  const m = maker(origin, sheets), signs = [], shops = [], solids = [], visitors = [];
  function frame(X, Z, angle, y) {
    const c = Math.cos(angle), s = Math.sin(angle);
    const at = (a, f) => [X + a * c + f * s, Z - a * s + f * c];
    const point = ([a, b, f]) => { const [u, v] = at(a, f); return [u, y + b, v]; };
    return {
      at, y, yaw: angle,
      next(a, f, turn = 0) {
        const [u, v] = at(a, f);
        return frame(u, v, angle + turn, ground(u, v));
      },
      box(a, b, f, w, h, d, colour, options) {
        const [u, v] = at(a, f);
        m.box(u, y + b, v, angle, w, h, d, linear(colour), options);
      },
      face(A, B, C, D, colour, lit = 0) {
        m.face(point(A), point(B), point(C), point(D), { col: linear(colour), lit });
      },
      tray(name, a, b, f, w, d) {
        const [u, v] = at(a, f);
        m.tray(name, u, y + b, v, angle, { w, d, lit: .32, fine: true });
      },
      sign(text, a, b, f, w, h, bg, ink, options = {}) {
        const [u, v] = at(a, f);
        signs.push({ x: u, y: y + b, z: v, yaw: angle, text, w, h, bg, ink, kind: 'flex', ...options });
      },
      solid(a, f, w, d, h) {
        const pts = [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j]) => at(a + i * w / 2, f + j * d / 2));
        solids.push(block(pts, y + h));
      },
      shop(id, name, trade, kind, item, w) {
        const q = { id: site.id + '/' + id, name, trade, kind, w, hours: site.hours, h: 0, ...item };
        shops.push({ q, P: this });
      },
      guest(a, f, turn) {
        const [u, v] = at(a, f);
        visitors.push({ id: site.id + '/guest-' + visitors.length, x: u, y, z: v, yaw: angle + turn, age: 46, sex: visitors.length ? '남자' : '여자' });
      },
    };
  }
  site.build(frame(x, z, yaw, origin.y), open);
  return { origin, signs, shops, solids, visitors, parts: m.packed() };
}

export function lane(K, site) {
  const { G, THREE, scene } = K, material = goodsMaterial(K, site.sheets);
  const sellers = merchants(K, { prefix: site.id }), folk = crowd(), all = [];
  const orders = table(K, all, a => sellers.by(a.q.id));
  const open = q => isOpen(q, K.hour(), K.kst().getUTCDay());
  let mesh, lettering, extra, solids = [], ready = false, dead = false, state, wait = 0;
  Promise.all([material.ready, material.painted]).then(() => { ready = true; })
    .catch(e => { if (!dead) console.warn('[market]', site.id, e); });
  function clear() {
    mesh?.removeFromParent();
    mesh?.geometry.dispose();
    lettering?.dispose();
    if (extra) for (const s of solids) { const i = extra.indexOf(s); if (i >= 0) extra.splice(i, 1); }
    sellers.clear();
    folk.clear();
    all.length = 0;
  }
  function rebuild(serving) {
    const plan = layout(site, K.ground, serving);
    clear();
    state = serving;
    mesh = new THREE.Mesh(geometryOf(THREE, [plan.parts]), material);
    mesh.position.copy(plan.origin);
    mesh.name = site.id;
    mesh.receiveShadow = true;
    scene.add(mesh);
    lettering = boards(K, plan.signs);
    extra = G().streamer?.collider?.extra;
    solids = plan.solids;
    extra?.push(...solids);
    all.push(...plan.shops);
    sellers.set(serving ? all.map(({ q, P }) => {
      const [x, z] = P.at(0, .46);
      return { id: q.id, x, y: P.y, z, yaw: P.yaw, trade: q.kind };
    }) : []);
    folk.set(serving ? plan.visitors : []);
  }
  return {
    all, sellers, orders,
    near(x, z, out) { orders.near(x, z, out, open); },
    step(dt) {
      if (!ready || dead) return;
      material.userData.shop.value = .3 + .62 * nightOf(G());
      if ((wait -= dt) <= 0) {
        wait = .4;
        const streamer = G().streamer;
        if (!streamer?.isChunkLoaded(Math.floor(site.x / 500), Math.floor(site.z / 500))) return;
        if (state !== open(site)) rebuild(open(site));
        folk.step(state);
      }
      sellers.step(dt, state);
      orders.step(dt);
    },
    dispose() { dead = true; orders.dispose(); clear(); material.release(); },
  };
}
