// One household bag at a time. The player and the collection crew exchange
// ownership at the curb. The evening shop layout never creates a copy of it.
import { approach } from '../traffic-ext/collection.js';

const size = { w: .49, h: .42, d: .45, bag: true };
const tr = s => globalThis.__i18n?.tr?.(s) ?? s;
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const guide = '수거차가 설 수 있는 길가 보도로 가세요.';

// Only offer pavement on the serving side of a real traffic edge, within
// arm's reach and clear of doorways, walls, the road and other bags.
export function dropSpot(g, curb) {
  const { pos: p, yaw } = g.st, coll = g.streamer?.collider, graph = g.traffic?.graph;
  if (!coll?.sidewalkAt || !graph?.edgeBuckets) return;
  const points = [];
  for (const turn of [0, -.65, .65, -1.3, 1.3]) {
    const x = p.x + .85 * Math.sin(yaw + turn), z = p.z + .85 * Math.cos(yaw + turn);
    const y = coll.sidewalkAt(x, z);
    if (!(Math.abs(y - p.y) < .45) || coll.kindAt(x, z) !== 2 || coll.hits?.({ x, y, z }, .32)) continue;
    const at = { x, y, z, player: true };
    if (g.scene.userData.shopLandings?.some(d => distance(d, at) < 1.35)) continue;
    let blocked = false;
    for (const b of curb.available.values()) if (distance(b, at) < .55) { blocked = true; break; }
    if (!blocked) points.push(at);
  }
  if (!points.length) return;
  // The truck may still be off duty or waiting for traffic to clear.
  return approach(graph, p, { available: points }, null, [])?.bag;
}

export function createPlayerTrash(g, curb) {
  const { loose, st, scene, THREE: T } = g;
  let mesh, waiting, busy = false;
  const tell = s => g.toast?.(tr(s));
  const free = () => !busy && !loose.busy && !loose.held && !loose.load;
  function remove() {
    if (!mesh) return;
    if (loose.load === mesh) loose.letGo();
    if (waiting) curb.available.delete(waiting.id);
    mesh.removeFromParent(); mesh.dispose(); // shared geometry and material belong to night-trash
    waiting = mesh = null;
  }
  function takeOut(exit) {
    if (!free() || mesh) return tell('먼저 들고 있는 물건을 내려놓으세요.');
    const source = curb.bagSource();
    mesh = new T.InstancedMesh(source.geometry, source.material, 1);
    mesh.name = 'Household rubbish';
    mesh.setColorAt(0, new T.Color().setRGB(.87, .85, .8));
    mesh.setMatrixAt(0, new T.Matrix4().makeTranslation(0, -size.h / 2, 0));
    exit();
    mesh.position.copy(st.pos); scene.add(mesh);
    loose.lift(mesh, size, true);
    tell(guide);
  }
  async function put() {
    if (busy || loose.busy || loose.load !== mesh || st.mode !== 'walk') return;
    const at = dropSpot(g, curb);
    if (!at) return tell(guide);
    busy = true;
    const mine = mesh;
    try {
      await loose.put(at);
      if (mesh !== mine || loose.load === mine) return;
      waiting = { ...at, y: at.y + .01, id: 'player', s: 1, sy: 1, color: new T.Color().setRGB(.87, .85, .8) };
      curb.available.set(waiting.id, waiting);
      tell('봉투를 내놨어요. 야간 수거차가 오면 미화원이 가져가요.');
    } finally { busy = false; }
  }
  async function retrieve(b) {
    if (!free() || waiting !== b || b.taken || distance(st.pos, b) > 1.55) return;
    curb.available.delete(b.id); waiting = null;
    busy = true;
    try { await loose.lift(mesh, size); } finally { busy = false; }
  }
  return {
    takeOut, dispose: remove,
    get carrying() { return !!mesh && loose.load === mesh; },
    get waiting() { return waiting; },
    restore() { if (waiting && !waiting.taken) curb.available.set(waiting.id, waiting); },
    take(b) {
      if (waiting !== b || b.taken || busy) return false;
      b.taken = true; mesh.visible = false; curb.available.delete(b.id);
      return true;
    },
    release(b, loaded) {
      if (waiting !== b || !b.taken) return;
      if (loaded) { remove(); tell('환경미화원이 내놓은 봉투를 수거했어요.'); }
      else { b.taken = false; mesh.visible = true; curb.available.set(b.id, b); }
    },
    near(x, z, out) {
      if (!mesh || busy || loose.busy || st.seat || st.mode !== 'walk') return;
      if (loose.load === mesh) {
        const ok = !!dropSpot(g, curb);
        out.push({ kind: 'setOutBag', x, z, d: 0, r: 1, low: ok ? -2 : 1, icon: '🗑️',
          label: tr(ok ? '쓰레기봉투 내놓기' : '배출 장소 확인'), run: put });
      } else if (waiting && !waiting.taken && free() && distance(st.pos, waiting) < 1.4 && Math.abs(st.pos.y - waiting.y) < .6) {
        const b = waiting;
        out.push({ kind: 'takeBackBag', x: b.x, z: b.z, d: distance(st.pos, b), r: 1.4, low: -1,
          icon: '🖐️', label: tr('쓰레기봉투 다시 들기'), run: () => retrieve(b) });
      }
    }
  };
}
