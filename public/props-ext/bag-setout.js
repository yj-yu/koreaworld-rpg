// Short evening trips from actual shop doors and residential entrances.
// The curb renderer owns the bag again as soon as its next layout accepts it.
import { canDraw } from '../people/switch.js';
const { abs, atan2, cos, hypot, min, max, sin, PI } = Math;
const distance = (a, b) => hypot(a.x - b.x, a.z - b.z);
const mix = (a, b, f) => a + (b - a) * f;
const bend = t => sin(PI * min(1, t / 1.6));

// Stop one arm's reach short, with the knot under the right hand. Check
// the whole path so nobody cuts through a building or crosses a main road.
export function tripFrom(g, b, doors) {
  const coll = g.streamer.collider;
  const candidates = [];
  for (const d of doors || []) {
    const x = d.x ?? d[0], z = d.z ?? d[1], gap = hypot(x - b.x, z - b.z);
    if (gap < 1.7 || gap > 16 || (d.y != null && abs(d.y - b.y) > 1.4)) continue;
    const nx = d.nx ?? (b.x - x) / gap, nz = d.nz ?? (b.z - z) / gap;
    if ((b.x - x) * nx + (b.z - z) * nz < -.3) continue;
    // Some doors have a landing or a step projecting from the wall.
    for (const depth of [.68, 1.15, 1.65]) {
      if (gap > depth + 1.1) candidates.push({ x: x + nx * depth, z: z + nz * depth, gap });
    }
  }
  for (const start of candidates.sort((a, b) => a.gap - b.gap)) {
    const yaw = atan2(b.x - start.x, b.z - start.z);
    const end = { x: b.x + .31 * cos(yaw) - .4 * sin(yaw), z: b.z - .31 * sin(yaw) - .4 * cos(yaw) };
    const length = distance(start, end), n = Math.ceil(length / .38), heights = [];
    if (length < 1) continue;
    for (let i = 0; i <= n; i++) {
      const x = mix(start.x, end.x, i / n), z = mix(start.z, end.z, i / n);
      let y = coll.sidewalkAt(x, z);
      if (!(y > -1e8)) {
        if (coll.kindAt?.(x, z) === 1 && !b.home) break;
        y = g.heightAt?.(x, z);
      }
      if (!(abs(y - b.y) < 1.1) || (i && abs(y - heights[i - 1]) > .21) ||
          coll.hits?.({ x, y, z }, .25)) break;
      heights.push(y);
    }
    if (heights.length === n + 1 && abs(heights[n] - b.y) < .25) return { start, end, yaw, length, heights };
  }
}

async function resident(id, needed) {
  const [{ citizenAvatar }, { getStage }, { GESTURES }] = await Promise.all([
    import('../npc/citizen-avatar.js'), import('../people/stage.js'), import('../people/gestures.js')
  ]);
  if (!needed() || !canDraw()) return;
  const stage = await getStage();
  // Same hand target in metres for the walk and the lowering motion.
  const grip = (o, k) => o.hand('R', { point: [-.31, .78 - .4 * k, .16 + .24 * k],
    palm: [-.9, 0, .1], fingers: [-.05, .1, 1], pole: [.7, -.8, -.5], hand: k > .92 ? 'loose' : 'shaft', via: 'grip' });
  GESTURES.bag_walk ??= { name: 'bag_walk', seconds: 0, ease: .1, run(o) { grip(o, 0); } };
  GESTURES.bag_lower ??= { name: 'bag_lower', seconds: 1.6, ease: .12, run(o, t) {
    const k = bend(t);
    o.hips(0, -.48 * o.leg * k, -.09 * k); o.spine(.87 * k); o.head(-.22 * k);
    if (t < 1.05) grip(o, k);
  } };
  let seed = 0;
  for (const c of id) seed = (seed * 31 + c.charCodeAt(0)) >>> 0;
  const age = 24 + seed % 36, sex = seed & 1 ? '여자' : '남자';
  return stage.double(citizenAvatar({ uuid: id, age, sex }, sex === '여자' ? 'kr-office-f' : 'kr-office-m'),
    { id, age, stillNeeded: needed });
}

export function createSetout(T, scene, source, invalidate, hire = resident) {
  const seen = new Set(), pending = new Map();
  let day, job, sack, version = 0;
  const pose = new T.Object3D(), color = new T.Color();
  const redraw = () => { version++; invalidate(); };
  function finish() {
    job?.actor?.dispose();
    if (sack) sack.visible = false;
    job = null;
  }
  function clear() {
    finish(); pending.clear(); seen.clear();
    if (sack) { sack.removeFromParent(); sack.dispose(); sack = null; }
    redraw();
  }
  function offer(b, doors) {
    if (!canDraw()) return false;
    if (job?.b.id === b.id && job.placed) {
      sack.visible = false;
      return false;
    }
    if (pending.has(b.id)) return true;
    if (seen.has(b.id)) return false;
    seen.add(b.id);
    const g = globalThis.__game;
    if (pending.size >= 6 || distance(g.st.pos, b) > 75) return false;
    const path = tripFrom(g, b, doors);
    if (!path) return false;
    pending.set(b.id, { b, path, state: 'waiting', t: 0, f: 0 });
    return true;
  }
  function start(j) {
    job = j;
    const { start } = j.path;
    const id = 'setout-' + Math.round(start.x) + '-' + Math.round(start.z);
    hire(id, () => job === j).then(a => {
      if (job !== j) return a?.dispose();
      if (!a) return cancel();
      j.actor = a; a.obj.name = 'Evening resident'; scene.add(a.obj);
      a.acts.start('bag_walk', { key: 'setout' });
      if (!sack) {
        sack = new T.InstancedMesh(source.geometry, source.material, 1);
        sack.name = 'Carried rubbish'; sack.frustumCulled = false; scene.add(sack);
      }
      sack.setColorAt(0, j.b.clear ? color.setRGB(.55, .61, .68) : color.setRGB(.87, .85, .8)); sack.instanceColor.needsUpdate = true;
      sack.visible = true; j.state = 'out'; j.t = 0; move(j, 0);
    }).catch(e => { console.warn('[bag-setout]', e); if (job === j) cancel(); });
  }
  function cancel() {
    pending.delete(job.b.id); finish(); redraw();
  }
  function move(j, dt) {
    const { path: p, actor: a, b } = j;
    j.t += dt;
    if (!a) { if (j.t > 24) cancel(); return; }
    let speed = 0;
    if (j.state === 'out') {
      speed = 1.22; j.f = min(1, j.f + dt * speed / p.length);
      if (j.f === 1) {
        j.state = 'lower'; j.t = 0; a.acts.end('setout');
        a.acts.start('bag_lower', { key: 'setout' });
      }
    } else if (j.state === 'lower') {
      if (!j.placed && j.t >= .8) {
        j.placed = true; pending.delete(b.id); redraw();
      }
      if (j.t >= 1.6) { j.state = 'back'; j.t = 0; a.acts.end('setout'); }
    } else if (j.t > .45) {
      speed = 1.38; j.f = max(0, j.f - dt * speed / p.length);
      if (!j.f) return finish();
    }
    const q = j.f * (p.heights.length - 1), i = Math.floor(q);
    const y = mix(p.heights[i], p.heights[i + 1] ?? p.heights[i], q - i);
    const x = mix(p.start.x, p.end.x, j.f), z = mix(p.start.z, p.end.z, j.f);
    a.obj.position.set(x, y, z);
    a.obj.rotation.y = p.yaw + (j.state === 'back' ? PI * min(1, j.t / .45) : 0);
    a.step(dt, speed);
    if (!sack.visible) return;
    const k = j.placed ? 1 : j.state === 'lower' ? bend(j.t) : 0;
    const reach = .16 + .24 * k, u = sin(p.yaw), v = cos(p.yaw);
    pose.position.set(x - .31 * v + reach * u, mix(y + .78 - .38 * b.sy, b.y, k), z + .31 * u + reach * v);
    pose.rotation.set(0, mix(p.yaw, b.yaw, k), .075 * sin(j.t * 6) * (1 - k));
    pose.scale.set(b.s, b.sy, b.s); pose.updateMatrix();
    sack.setMatrixAt(0, pose.matrix); sack.instanceMatrix.needsUpdate = true;
  }
  return {
    get version() { return version; },
    get state() { return job?.state; },
    get target() { return job?.b; },
    reset(night) { if (day !== night) { clear(); day = night; } },
    shop(b) { return offer(b, scene.userData.shopLandings); },
    home(row, doors) {
      const [, tint, x, y, z, yaw, s] = row;
      return offer({ id: 'home/' + x + '/' + z, x, y: y - .005, z, yaw, s, sy: s, home: true,
        clear: !!tint }, doors);
    },
    update(dt, pos) {
      if ((job || pending.size) && !canDraw()) {
        finish(); pending.clear(); redraw();
        return;
      }
      if (!job && pending.size) {
        let nearest;
        for (const j of pending.values()) if (!nearest || distance(pos, j.b) < distance(pos, nearest.b)) nearest = j;
        if (distance(pos, nearest.b) > 90) { pending.clear(); redraw(); return; }
        start(nearest);
      }
      if (!job) return;
      if (distance(pos, job.b) > 90) return cancel();
      move(job, min(dt, .2));
    },
    dispose: clear
  };
}
