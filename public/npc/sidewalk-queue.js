// Only the centre and its eight neighbours are linked. On desktop, prepare
// one more ring of geometry so that crossing a tile boundary needs less work.
export function sidewalkQueue(cache, road, build, link, now = () => performance.now()) {
  let live = [], job = null, cx, cz, dirty = false, idle = false;
  const observed = [];
  const current = n => road(n.tx, n.tz) === n.pk;
  const near = (n, x, z, r = 1) => Math.abs(n.tx - x) <= r && Math.abs(n.tz - z) <= r;
  const at = (x, z) => live.find(n => n.tx === x && n.tz === z && current(n));
  const active = (x, z) => live.filter(n => near(n, x, z) && current(n));

  // Keep the first tile private until its junctions are complete. The same
  // generator can work through both stages between two very slow renders.
  function* firstTile(task, geometry) {
    const net = yield* geometry;
    task.nets = [net];
    return yield* link(task.nets);
  }

  function schedule(radius) {
    for (const [k, n] of cache) if (!near(n, cx, cz, radius) || !current(n)) cache.delete(k);
    const ready = [];
    observed.length = 0;
    let best = null, distance = Infinity;
    for (let z = -radius; z <= radius; z++) for (let x = -radius; x <= radius; x++) {
      const tx = cx + x, tz = cz + z, pk = road(tx, tz);
      observed.push(pk);
      if (!pk) continue;
      const k = tx + ',' + tz, n = cache.get(k), d = x * x + z * z;
      if (n) {
        if (d <= 2) ready.push(n);
      } else if (d < distance) {
        distance = d;
        best = { tx, tz, pk, k };
      }
    }
    // Show the first local paths early, then batch the remaining neighbours.
    // Compare objects, since streaming can replace a road at the same address.
    if (ready.length && (dirty || ready.length !== live.length || ready.some((n, i) => n !== live[i])) &&
        (distance > 2 || !live.length || ready.some(n => n.tx === cx && n.tz === cz && !live.includes(n)))) {
      return { nets: ready, steps: link(ready) };
    }
    if (best) {
      const geometry = build(best.tx, best.tz, best.k, best.pk);
      best.steps = !ready.length && distance <= 2 ? firstTile(best, geometry) : geometry;
      return best;
    }
    idle = true;
    return null;
  }

  // Once settled the camera usually stays in one tile for hundreds of frames.
  // No string keys, iterator or candidate arrays on that path.
  function unchanged(radius) {
    let i = 0;
    for (let z = -radius; z <= radius; z++) for (let x = -radius; x <= radius; x++) {
      if (road(cx + x, cz + z) !== observed[i++]) return false;
    }
    return i === observed.length;
  }

  function advance(task, end) {
    while (!task.result?.done) {
      task.result = task.steps.next();
      if (now() >= end) break;
    }
  }

  // The first paths must also load when a slow renderer leaves seconds
  // between frames. Only prepare the pending task, never publish or refresh
  // outside a simulation tick. A normal frame rate needs no extra work.
  function continueBoot(task) {
    task.timer = null;
    task.posted = false;
    if (task !== job || task.result.done || globalThis.document?.hidden !== false) return;
    if (task.nets ? !task.nets.every(current) : !current(task)) return;
    // Only continue across a stalled frame. Background tasks yield to input
    // and rendering without waiting for a throttled timer between slices.
    const stalled = now() - task.lastFrame >= 50;
    if (stalled) advance(task, now() + 1);
    if (task.result.done) return;
    if (stalled && globalThis.scheduler?.postTask) {
      task.posted = true;
      globalThis.scheduler.postTask(() => continueBoot(task), { priority: 'background' });
    } else task.timer = setTimeout(continueBoot, stalled ? 8 : 50, task);
  }

  function tick(x, z, low) {
    const radius = low ? 1 : 2;
    if (idle && cx === x && cz === z && unchanged(radius)) return false;
    idle = false;
    const end = now() + (low ? 1 : 2);
    let changed = false;
    if (cx !== x || cz !== z) {
      cx = x;
      cz = z;
      job = null;
    }
    if (live.some(n => !near(n, x, z) || !current(n))) {
      live = active(x, z);
      dirty = !!live.length;
      changed = true;
    }
    if (job && (job.nets ? !job.nets.every(current) : !near(job, x, z, radius) || !current(job))) job = null;
    job ??= schedule(radius);
    if (!job) return changed;
    advance(job, end);
    if (!job.result.done) {
      if (!live.length && globalThis.document?.hidden === false) {
        job.lastFrame = now();
        if (!job.posted) job.timer ??= setTimeout(continueBoot, 50, job);
      }
      return changed;
    }
    const step = job.result;
    if (job.nets) {
      // Keep the old graph usable throughout linking. Publish in one pass
      // without replacing the chain objects held by moving citizens.
      for (const [chain, edges] of step.value) Object.assign(chain, edges);
      if (job.k) cache.set(job.k, job.nets[0]);
      live = job.nets;
      dirty = false;
      changed = true;
    } else cache.set(job.k, step.value);
    job = null;
    return changed;
  }

  function clear() {
    if (job?.timer != null) clearTimeout(job.timer);
    cache.clear();
    observed.length = 0;
    idle = false;
    live = [];
    dirty = false;
    job = null;
  }

  return { tick, active, at, clear };
}
