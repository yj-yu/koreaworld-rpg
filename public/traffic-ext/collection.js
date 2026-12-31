// Last metres of the district collection run. Traffic owns the chassis, routing,
// lights and queues. Distances and handling times are animation estimates.
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const slots = [.41, 0, -.41];
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

async function hire(id, needed) {
  const [{ citizenAvatar }, { getStage }, { GESTURES }] = await Promise.all([
    import('../npc/citizen-avatar.js'), import('../people/stage.js'), import('../people/gestures.js')
  ]);
  if (!needed()) return;
  const stage = await getStage();
  const grip = (o, y, z) => o.hand('R', { point: [-.31, y, z], palm: [-.9, 0, .1],
    fingers: [-.05, .1, 1], pole: [.7, -.8, -.5], hand: 'shaft', via: 'grip' });
  GESTURES.refuse_lift ??= { name: 'refuse_lift', seconds: 0, ease: .12, run(o, t) {
    const k = Math.sin(Math.PI * Math.min(1, t / 1.6));
    o.hips(0, -.48 * o.leg * k, -.09 * k); o.spine(.87 * k); o.head(-.22 * k);
    grip(o, .78 - .4 * k, .16 + .24 * k);
  } };
  GESTURES.refuse_carry ??= { name: 'refuse_carry', seconds: 0, ease: .1, run(o) { grip(o, .78, .16); } };
  GESTURES.refuse_load ??= { name: 'refuse_load', seconds: 1.3, ease: .1, run(o, t) {
    const k = smooth(Math.min(1, t / .8));
    o.spine(.2 * k); grip(o, .78 + .88 * k, .16 + .45 * k);
  } };
  return stage.double(citizenAvatar({ uuid: id, age: 47 }, 'kr-worker', undefined, 1.71), {
    id, age: 47, job: 'worker', stillNeeded: needed,
    gear: { hat: ['cap', '#195945'], gloves: '#e6e2cf',
      outfit: { wear: ['cargo #173d35', 'sweater #145446', 'work-vest'], shoes: 'work-boots #262725' } }
  });
}

// Retrofit the 1 t packer with a hydraulic loading cradle, striped sill and
// grab rails. One batch for the moving hardware, one for up to three sacks.
function loader(T, scene, source) {
  const root = new T.Group(), pose = new T.Object3D(), tint = new T.Color();
  root.name = 'curbside-loader';
  const hardware = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshStandardMaterial({ roughness: .55 }), 32);
  const bags = new T.InstancedMesh(source.geometry, source.material, 4);
  bags.count = hardware.count = 0;
  bags.frustumCulled = hardware.frustumCulled = false;
  root.add(hardware, bags); scene.add(root);
  function box(x, y, z, w, h, d, color, angle = 0) {
    pose.position.set(x, y, z); pose.rotation.set(angle, 0, 0); pose.scale.set(w, h, d); pose.updateMatrix();
    hardware.setMatrixAt(hardware.count, pose.matrix);
    hardware.setColorAt(hardware.count++, tint.set(color));
  }
  function sack(b, x, y, z, scale, yaw = 0) {
    pose.position.set(x, y, z); pose.rotation.set(0, yaw, 0);
    pose.scale.set(b.s * scale, b.sy * scale, b.s * scale); pose.updateMatrix();
    bags.setMatrixAt(bags.count, pose.matrix); bags.setColorAt(bags.count++, b.color);
  }
  return {
    place(m) { root.position.set(m[4], m[5], m[6]); root.rotation.y = Math.atan2(m[7], m[8]); },
    draw(load, lift, carried) {
      hardware.count = bags.count = 0;
      const y = .97 + lift * .23, z = -2.63 + lift * .14;
      box(0, y, z, 1.46, .07, .4, 0x627078, -.42 * lift);
      for (let i = 0; i < 12; i++) box((i - 5.5) * .12, y - .03, z - .2, .12, .115, .04, i % 2 ? 0xffbd28 : 0x222933);
      for (const side of [-1, 1]) {
        const x = side * .8;
        box(side * .898, 1.45, -.61, .022, .38, 2.06, 0x14785b);
        box(side * .9, 1.2, -.61, .024, .065, 2.06, 0xd7ea68);
        box(side * .9, 1.45, .18, .026, .24, .23, 0xf0f1df);
        box(x, 1.46, -2.61, .04, .76, .05, 0xf7b929, .18);
        box(x, 1.8, -2.48, .045, .045, .21, 0xf7b929);
        box(x, 1.14, -2.57, .045, .045, .21, 0xf7b929);
        box(x, .77 + lift * .115, z, .07, .5 + lift * .23, .09, 0x344449);
        box(side * .6, 2.1, -2.29, .27, .075, .095, 0xffde8a);
      }
      load.forEach((b, i) => sack(b, slots[i], 1.09, -2.36, .85, i * 2));
      if (carried) sack(...carried);
      for (const mesh of [hardware, bags]) {
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }
    },
    dispose() {
      root.removeFromParent(); hardware.dispose(); hardware.geometry.dispose(); hardware.material.dispose(); bags.dispose();
    }
  };
}

// Local x is positive to the driver's left, z towards the cab.
export function nextBag(curb, m, pile) {
  let best, score = Infinity;
  for (const b of curb.available.values()) {
    const dx = b.x - m[4], dz = b.z - m[6];
    if (Math.abs(dx) > 10 || Math.abs(dz) > 10 || Math.abs(b.y - m[5]) > .8) continue;
    const x = dx * m[8] - dz * m[7], z = dx * m[7] + dz * m[8];
    if (x > -1.7 || x < -8 || z < -5 || z > .6 || (pile && distance(b, pile) > 1.5)) continue;
    const d = Math.abs(z + 2) - x;
    if (d < score) { best = { b, x, y: b.y - m[5], z }; score = d; }
  }
  return best;
}

// Use the same off-camera reassignment as Seoul's night run, but approach
// a real pile from upstream. Only search the nearby road buckets.
export function approach(graph, p, curb, unseen, agents) {
  const { edges, edgeBuckets } = graph;
  if (!edgeBuckets) return;
  const local = [];
  for (const b of curb.available.values()) if (distance(p, b) < 69) local.push(b);
  local.sort((a, b) => distance(p, a) - distance(p, b));
  if (!local.length) return;
  let best, score = Infinity;
  const gx = Math.floor(p.x / 250), gz = Math.floor(p.z / 250);
  for (let i = gx - 1; i <= gx + 1; i++) for (let j = gz - 1; j <= gz + 1; j++) {
    for (const id of edgeBuckets.get(i * 100003 + j) || []) {
      const e = edges[id];
      if (!e || e.c < 1 || e.dead || e.ys || e.bridge || e.ring || e.L < 28 ||
          Math.hypot(e.mx - p.x, e.mz - p.z) > e.L / 2 + 70) continue;
      const q = e.pts;
      for (let k = 0; k + 3 < q.length; k += 2) {
        const len = e.cumLen[k / 2 + 1] - e.cumLen[k / 2];
        if (len < .1) continue;
        const u = (q[k + 2] - q[k]) / len, v = (q[k + 3] - q[k + 1]) / len;
        for (const b of local) {
          const x = b.x - q[k], z = b.z - q[k + 1], along = x * u + z * v, side = z * u - x * v;
          const s = e.cumLen[k / 2] + along;
          if (along < 0 || along > len || s < 16 || s > e.L - 9 || side < 2 || side > 10) continue;
          const d = distance(p, b) + Math.abs(side - e.w / 2) * 2;
          if (d >= score) continue;
          const start = Math.max(5, s - 10);
          let n = k;
          while (n && e.cumLen[n / 2] > start) n -= 2;
          const f = (start - e.cumLen[n / 2]) / (e.cumLen[n / 2 + 1] - e.cumLen[n / 2]);
          const ax = mix(q[n], q[n + 2], f), az = mix(q[n + 1], q[n + 3], f);
          if (Math.hypot(ax - p.x, az - p.z) < 18 || !unseen(ax, az, 0) ||
              agents.some(a => a.active && !a.off && Math.hypot(a.motion[4] - ax, a.motion[6] - az) < 9)) continue;
          best = { e, start }; score = d;
        }
      }
    }
  }
  return best;
}

export function createCollection(T, scene, curb, recruit = hire, unseen) {
  let truck, kit, job, spawn, day, dispatch = 0, check = 0;
  const load = [];
  function finish() {
    if (!job) return;
    if (job.held) curb.release(job.target.b, false);
    job.actor?.dispose();
    kit.draw(load, 0);
    if (truck.spawnN === spawn && truck.motion[2] <= .6) { truck.motion[2] = 0; truck.sig = 0; }
    job = null;
  }
  function dispose() {
    finish(); kit?.dispose(); kit = truck = null; load.length = 0;
  }
  function phase(name, action) {
    job.state = name; job.t = 0;
    job.actor.acts.end('collection');
    if (action) job.actor.acts.start('refuse_' + action, { key: 'collection' });
  }
  function start(ag, target) {
    if (!truck) {
      truck = ag; spawn = ag.spawnN; day = curb.day;
      kit = loader(T, scene, curb.source); kit.place(ag.motion);
    }
    kit.draw(load, 0);
    const j = job = { state: 'wait', target, t: 0, x: -1.28, y: 0, z: 1.26, yaw: Math.PI,
      origin: { x: ag.motion[4], z: ag.motion[6] } };
    ag.motion[1] = 0; ag.motion[2] = .6; ag.sig = 3;
    recruit('collection-' + ag.slot, () => j === job).then(actor => {
      if (j !== job) return actor?.dispose();
      if (!actor) return finish();
      scene.add(actor.obj); j.actor = actor; phase('walk'); work(0);
    }).catch(() => { if (job === j) finish(); });
  }
  function work(dt) {
    const j = job, m = truck.motion, a = j.actor, target = j.target, b = target.b;
    j.t += dt;
    if (Math.hypot(m[4] - j.origin.x, m[6] - j.origin.z) > .8 || j.t > 9) return finish();
    m[2] = .6; m[1] = 0; truck.sig = 3;
    if (!a) return;
    if (!j.held && (j.state === 'walk' || j.state === 'pick') && !curb.available.has(b.id)) return finish();
    let speed = 0, lift = 0, carried;
    function walk(x, y, z) {
      const d = Math.hypot(x - j.x, z - j.z);
      if (d < .025) return true;
      speed = j.held ? 1.32 : 1.56;
      const f = Math.min(1, speed * dt / d);
      j.yaw = Math.atan2(x - j.x, z - j.z);
      j.x = mix(j.x, x, f); j.y = mix(j.y, y, f); j.z = mix(j.z, z, f);
      return f === 1;
    }
    const t = j.t;
    switch (j.state) {
      case 'walk':
        if (walk(target.x + .4, target.y, target.z + .31)) {
          j.yaw = -Math.PI / 2; phase('pick', 'lift');
        }
        break;
      case 'pick':
        if (!j.held && t >= .8) {
          const current = curb.available.get(b.id);
          if (!current || !curb.take(current)) return finish();
          j.held = true;
        }
        if (t >= 1.6) phase('corner', 'carry');
        break;
      case 'corner':
        if (walk(-1.34, 0, -3.36)) phase('rear', 'carry');
        break;
      case 'rear':
        if (walk(-.22, 0, -3.36)) { j.yaw = 0; phase('load', 'load'); }
        break;
      case 'load': {
        const f = smooth(Math.min(1, Math.max(0, (t - .8) / .65)));
        lift = Math.sin(Math.PI * f);
        if (t >= .8) carried = [b, mix(-.53, slots[load.length], f),
          mix(1.66 - .38 * b.sy, 1.09, f) + .18 * lift, mix(-2.75, -2.36, f), 1 - .15 * f];
        if (t >= 1.45) {
          curb.release(b, true); j.held = false; carried = null; load.push(b);
          phase('leave');
        }
        break;
      }
      case 'leave':
        if (walk(-1.34, 0, -3.36)) {
          const more = load.length < 3 && nextBag(curb, m, b);
          if (more) { j.target = more; phase('walk'); }
          else phase('cab');
        }
        break;
      case 'cab':
        if (walk(-1.28, 0, 1.26)) return finish();
    }
    if (j.held && !carried) {
      const k = j.state === 'pick' ? Math.sin(Math.PI * j.t / 1.6) : 0;
      const up = j.state === 'load' ? smooth(Math.min(1, j.t / .8)) : 0;
      const reach = .16 + .24 * k + .45 * up, c = Math.cos(j.yaw), s = Math.sin(j.yaw);
      carried = [b, j.x - .31 * c + reach * s, j.y + (.78 - .38 * b.sy + .88 * up) * (1 - k),
        j.z + .31 * s + reach * c, 1, j.yaw];
    }
    a.obj.position.set(m[4] + j.x * m[8] + j.z * m[7], m[5] + j.y, m[6] - j.x * m[7] + j.z * m[8]);
    a.obj.rotation.y = Math.atan2(m[7], m[8]) + j.yaw;
    a.step(dt, speed);
    kit.draw(load, lift, carried);
  }
  return {
    dispose,
    get state() { return job?.state; },
    get loaded() { return load.length; },
    update(tr, p, dt) {
      check -= dt; dispatch -= dt;
      const near = ag => ag.active && ag.edge && !ag.off && !ag.c0 && ag !== tr.riding?.agent &&
        Math.hypot(ag.motion[4] - p.x, ag.motion[6] - p.z) < 72;
      if (truck) {
        if (!near(truck) || spawn !== truck.spawnN || day !== curb.day) return dispose();
        kit.place(truck.motion);
        if (job) return work(dt);
      }
      if (check > 0 || !curb.available.size) return;
      check = .3;
      if (!truck && unseen && !tr.regional && dispatch <= 0) {
        dispatch = 8;
        const ag = tr.agents.find(a => a.kind === 'garbage' && !a.off && !a.c0 && a.active && !a.cv &&
          a !== tr.riding?.agent && Math.hypot(a.motion[4] - p.x, a.motion[6] - p.z) > 150 &&
          unseen(a.motion[4], a.motion[6]));
        const run = ag && approach(tr.graph, p, curb, unseen, tr.agents);
        if (run) {
          const m = ag.motion;
          ag.edge = ag._collectionEdge = run.e; ag.lane = 0; ag.lo = NaN; ag.nf = ag.nx = ag.hl = null;
          ag.turn = ag.pt = ag.sig = 0; m[0] = run.start; m[1] = 2; m[2] = 0; ag._gd = 30;
          return;
        }
      }
      for (const ag of truck ? [truck] : tr.agents) {
        if (ag.kind !== 'garbage' || !near(ag) || (ag.edge.c < 2 && ag.edge !== ag._collectionEdge) || ag.cv || ag.edge.ys || ag.edge.bridge) continue;
        const m = ag.motion;
        if (m[0] < 8 || ag.edge.L - m[0] < 8 || m[1] > 4 || m[2] > 0) continue;
        const target = nextBag(curb, m);
        if (target) {
          if (load.length === 3) load.length = 0; // compact the previous batch
          start(ag, target); break;
        }
      }
    }
  };
}
