// The surf of a beach. One can wade in: the body sinks with the depth, the water slows the legs, and every few seconds a wave runs in
// that shoves towards the sand and pulls back a little. A jump at the right moment clears it. Farther out swim/swim.js takes over.
// Slope, period and heights are estimates of a sand beach on a fair day (core.js).
import { byHand } from './kit.js';
import { sinkAt, dragAt, waveOf, crestAt, shoveAt, meet, surfReward, WAVE, WADE } from './core.js';
const { sin, cos, hypot, min, max, PI, abs, exp } = Math;
const HALF = 34, STEP = 2, ROW = [[-2.6, 0, 0], [-1.0, .45, .55], [-.25, .95, .95], [.15, 1, 1], [.55, .45, 1], [1.7, .06, .75], [3.2, .02, 0]];          // across the crest: metres to the beach, height, foam

// One small tile follows the moving mesh. Broad gaps in the wash, torn
// edges around each gap, then bubbles only visible within a few metres.
function spray(THREE) {
  const size = 128, field = new Float32Array(size*size);
  let seed = 157;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const ease = x => x*x*(3-2*x);
  for (const [cells, weight] of [[8, .42], [24, .35], [55, .23]]) {
    const grid = Float32Array.from({ length: cells*cells }, random);
    for (let y = 0; y < size; y++) {
      const v = y*cells/size, b = Math.floor(v), t = ease(v-b);
      const y0 = b*cells, y1 = ((b+1)%cells)*cells;
      for (let x = 0; x < size; x++) {
        const u = x*cells/size, a = Math.floor(u), k = ease(u-a), r = (a+1)%cells;
        const p = grid[y0+a]*(1-k) + grid[y0+r]*k;
        const q = grid[y1+a]*(1-k) + grid[y1+r]*k;
        field[y*size+x] += weight*abs(2*(p*(1-t) + q*t)-1);
      }
    }
  }
  const data = new Uint8Array(4*field.length);
  for (let j = 0; j < field.length; j++) {
    const grit = random(), f = field[j];
    const bubbles = ease(max(0, min(1, (.60 - f - grit*.16)*3.4)));
    const light = 164 + 54*bubbles + 37*grit;
    data[j*4] = data[j*4+1] = data[j*4+2] = light;
    data[j*4+3] = 16 + 239*bubbles;
  }
  const tex = new THREE.DataTexture(data, size, size);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

export function createSurf(kit, site) {
  const { G, P, st } = kit, THREE = G.THREE; let shore = null, look = 0, t = 99, n = 0, wave = null, line = null, mesh = null, hitT = 9, hitH = 0, run = 0, best = kit.bestOf('surf:' + site.id), lx = P.x, lz = P.z, was = null, wet = 0, told = false, cold = false, d = -99, swim = null, mine = null, dead = false, vx = 0, over = 0;
  let streak = null;
  /** The way to the land and how far it is: d > 0 in the water */
  function find() {
    let nx = 0, nz = 0, w = 0; for (const r of [5, 12, 22]) for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI, on = !kit.water(P.x + sin(a) * r, P.z + cos(a) * r); if (on) { nx += sin(a); nz += cos(a); } else w++; }
    const l = hypot(nx, nz); if (!w || l < 1.2 || G.heightAt(P.x, P.z) > 9) return null; nx /= l; nz /= l; if (shore) { nx = nx * .3 + shore.nx * .7; nz = nz * .3 + shore.nz * .7; const m = hypot(nx, nz) || 1; nx /= m; nz /= m; }
    const e = edge(P.x, P.z, nx, nz, 26); return e == null ? null : { nx, nz };
  }
  // metres from a point to the edge of the water along n: positive in the water
  function edge(x, z, nx, nz, far) { const on = kit.water(x, z), s = on ? 1 : -1; for (let i = 1; i <= far; i++) if (kit.water(x + nx * s * i, z + nz * s * i) !== on) { const k = kit.water(x + nx * s * (i - .5), z + nz * s * (i - .5)) !== on ? .25 : .75; return s * (i - 1 + k); } return null; }
  const waist = () => sinkAt(d), wading = () => shore && d > 0 && d < WADE.out + 1;

  function start() {
    wave = waveOf(n++); t = 0; was = null; const { nx, nz } = shore, sx = -nz, sz = nx; line = []; let es = []; for (let s = -HALF; s <= HALF; s += STEP) es.push(edge(P.x + sx * s, P.z + sz * s, nx, nz, 24));
    // a wall or a step in the shore ends the wave, small kinks of the map edge are rounded off
    { const mid = es.length >> 1; for (const w of [1, -1]) for (let i = mid + w, off = es[mid] == null; i >= 0 && i < es.length; i += w) { if (es[i] == null || es[i - w] == null || abs(es[i] - es[i - w]) > 3.2) off = true; if (off) es[i] = null; } } for (let k = 0; k < 3; k++) es = es.map((e, i) => { const a = es[i - 1], b = es[i + 1]; return e == null || a == null || b == null ? e : e * .5 + (a + b) * .25; });
    const fade = i => { let k = 1; for (let j = 1; j < 4; j++) if (es[i - j] == null || es[i + j] == null) k = min(k, (j - .6) / 3.4); return k; };
    for (let s = -HALF, i = 0; s <= HALF; s += STEP, i++) { const x = P.x + sx * s, z = P.z + sz * s, e = es[i]; line.push(e == null ? null : { x: x + nx * e, z: z + nz * e, late: .35 * sin(s * .13 + n) + .15 * sin(s * .41 + n * 2), k: min(1, (HALF - abs(s)) / 9) * fade(i) }); }
    wave.nx = nx; wave.nz = nz; draw(crestAt(0));
  }
  function draw(c) {
    const cols = line.length, rows = ROW.length; if (!mesh) {
      const g = new THREE.BufferGeometry(), ix = []; for (let i = 0; i < cols - 1; i++) for (let j = 0; j < rows - 1; j++) { const a = i * rows + j; ix.push(a, a + rows, a + 1, a + 1, a + rows, a + rows + 1); }
      g.setIndex(ix); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(cols * rows * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(cols * rows * 4), 4));
      // Skew the repeat across the crest so adjacent stretches sample
      // different sections even when the player looks along the wave.
      const uv = new THREE.BufferAttribute(new Float32Array(cols * rows * 2), 2);
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++)
        uv.setXY(i * rows + j, i * STEP / 6, ROW[j][0] / 5 + i * .079);
      g.setAttribute('uv', uv);
      mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: spray(THREE), vertexColors: true, transparent: true, depthWrite: false, roughness: .65, side: THREE.FrontSide })); mesh.name = 'visit-surf'; mesh.frustumCulled = false; mesh.renderOrder = 2; G.scene.add(mesh);
    }
    mesh.visible = c != null; if (c == null) return; const p = mesh.geometry.attributes.position, q = mesh.geometry.attributes.color, grow = min(1, (WAVE.from - c) / 6), die = c < 1.2 ? max(.05, (c + 1.6) / 2.8) : 1, h = wave.h * grow * die, o = mesh.position; o.set(P.x, 0, P.z);
    mesh.material.map.offset.set(n * .35, .09 * c);
    for (let i = 0; i < cols; i++) { const L = line[i]; for (let j = 0; j < rows; j++) {
      const k = i * rows + j, r = ROW[j]; if (!L) { const v = line.find(Boolean); p.setXYZ(k, (v?.x ?? P.x) - o.x, -50, (v?.z ?? P.z) - o.z); q.setXYZW(k, 1, 1, 1, 0); continue; }
      const f = c + L.late - r[0] * (.7 + .5 * (1 - die)), x = L.x - wave.nx * f, z = L.z - wave.nz * f, y = G.heightAt(x, z), ripple = .72 + .17 * sin(i * 1.9 + j * 2.3 + n) + .11 * sin(i * 3.7 - j * 1.1 + n * 2), foam = r[2] * (j === 2 ? .55 + .45 * min(1, (WAVE.from - c) / 11) : 1);
      p.setXYZ(k, x - o.x, y + .03 + h * r[1] * (.7 + .3 * ripple) * L.k, z - o.z); const w = (j < 2 ? .3 : j === 2 ? .62 : j === 3 ? .9 : .78) * (.75 + .35 * ripple); q.setXYZW(k, .10 + .84 * w, .27 + .69 * w, .33 + .64 * w, min(1, foam * L.k * grow * (.55 + .45 * die) * ripple));
    } }
    p.needsUpdate = q.needsUpdate = true; mesh.geometry.computeVertexNormals(); const N = mesh.geometry.attributes.normal; for (let i = 0; i < N.count; i++) { const s = N.getY(i) < 0 ? -1 : 1, X = N.getX(i) * s, Y = N.getY(i) * s + 1.6, Zz = N.getZ(i) * s, l = hypot(X, Y, Zz); N.setXYZ(i, X / l, Y / l, Zz / l); }          // light goes through a wave: no side of it is dark
  }
  function crest() {          // the crest is at the player
    const depth = waist(), air = st.onGround ? 0 : P.y - G.heightAt(P.x, P.z), m = meet(wave.h, depth, air), pan = { rate: .8 + (1 - wave.h) * .4 }; if (m === 'dry') return; kit.cue('splash', .25 + .5 * wave.h, P.x, P.z, pan); hitT = 0;
    if (m === 'over') {
      // The first clearance starts a streak. Later milestones only add XP.
      if (!run) { streak = kit.here(); kit.fun(); }
      hitH = wave.h * .2; run++; over++; const r = surfReward(run); if (r) { const first = kit.done('surf:' + site.id + ':' + run, r[1], r[2]); kit.cue('reward', .4); kit.say(first ? `🌊 파도를 ${run}번 이어서 넘었어요! +${r[1]} XP, ${r[2].toLocaleString()}원` : `🌊 파도를 ${run}번 이어서 넘었어요!`); G.hands?.react?.('cheer', { seconds: 1.4 }); }
      else kit.say(`🌊 파도 넘기 ${run}번째`); if (run > best) { best = run; kit.best('surf:' + site.id, run); }
    } else {
      hitH = wave.h; const s = sin(st.yaw), c = cos(st.yaw), nx = wave.nx, nz = wave.nz; G.hands?.react?.('bumped', { seconds: .9, arg: { x: nx * c - nz * s, z: nx * s + nz * c, hard: .35 + .6 * wave.h } });
      if (run >= 3) kit.say(`💦 파도에 맞았어요. ${run}번에서 끝`); else if (!told) { told = true; kit.say(byHand('💦 파도가 밀어내요! 물마루가 닿을 때 뛰면(Space) 넘을 수 있어요', '💦 파도가 밀어내요! 물마루가 닿을 때 점프 단추로 넘을 수 있어요')); } run = 0; streak = null;
    }
  }
  function frame(dt) {
    if (dead) return false;
    const on = kit.afoot() && !st.seat && !st.swimP;
    if (streak && (!shore || !on || d <= 0 || !streak())) { run = 0; streak = null; }
    if (!shore) { sink(0, dt); return false; } t += dt; hitT += dt;
    if (t > WAVE.every) start(); else if (line) { const c = crestAt(t); draw(c); if (c != null && was != null && was >= d && c < d && on) crest(); if (c != null) was = c; }
    sink(on && d > 0 ? waist() : 0, dt);
    if (on && d > 0 && st.onGround) { const v = shoveAt(hitH, hitT); vx += (v - vx) * min(1, dt * 14); if (abs(vx) > .02) { P.x += wave.nx * vx * dt; P.z += wave.nz * vx * dt; d -= vx * dt; } } else vx *= exp(-6 * dt);
  }
  const sink = (to, dt) => { const s = (st.sink || 0) + (to - (st.sink || 0)) * min(1, dt * 6); st.sink = s < .004 && !to ? 0 : s; };
  function walked(person) {          // walking.js, after the step
    const k = dragAt(st.sink || 0), dx = P.x - lx, dz = P.z - lz; if (k < 1 && st.onGround && hypot(dx, dz) < 1) { P.x = lx + dx * k; P.z = lz + dz * k; } if (shore) d -= (P.x - lx) * shore.nx + (P.z - lz) * shore.nz; lx = P.x; lz = P.z; person.position.copy(P); person.position.y -= st.sink || 0;
  }
  walked.visit = true;
  function chill() { const m = new Date(Date.now() + 9 * 36e5).getUTCMonth() + 1; if (cold || !(wet > 3)) return; cold = true; if (m <= 5 || m >= 11) { kit.say(m <= 3 || m === 12 ? '🥶 겨울 바다예요. 발이 시려요! 물 온도는 10도에서 14도쯤(추정)' : '🥶 아직 물이 차요 (수온 추정)'); G.hands?.react?.('rub', { seconds: 2.6 }); } }
  return {
    id: 'surf', icon: '🌊', name: '바다에 들어가 파도 넘기', hint: byHand('물마루가 닿을 때 뛰면(Space) 넘어요', '물마루가 닿을 때 점프하면 넘어요'), at: { x: site.x, z: site.z },
    step() {
      if (dead) return; const had = shore; shore = kit.afoot() || st.swimP ? find() : null; if (shore) { const e = edge(P.x, P.z, shore.nx, shore.nz, 26); d = e ?? d; } if (!shore) { if (mesh) mesh.visible = false; if (!had) return void (st.sink = 0); }
      if (shore && !had) { lx = P.x; lz = P.z; kit.loop(frame); } if (shore && !st.bike) { if (!mine || st.swim !== mine) { swim = st.swim; mine = (dt, ...a) => !st.swimP && kit.afoot() && wading() ? false : swim?.(dt, ...a); st.swim = mine; } st.onWalk = walked; } else release();
      wet = shore && d > .6 ? wet + 1 : max(0, wet - 1); chill();
    },
    near(out) { if (shore && d > -14 && d <= 0 && !over && !wet) out.push({ kind: 'visit', x: P.x, z: P.z, d: 1, r: 2, low: 1, icon: '🌊', label: '바다로 걸어 들어가기', run: () => { const goal = 3.2; kit.say(byHand('🌊 파도가 오면 뛰어요(Space). 이어서 5번 넘으면 보상', '🌊 파도가 오면 점프 단추를 눌러요. 이어서 5번 넘으면 보상')); let left = 14; kit.hold(dt => { left -= dt; if (kit.moving() || left < 0 || !shore || d > goal) return false; const v = 1.3 * dragAt(waist()); kit.turn(Math.atan2(-shore.nx, -shore.nz), dt); P.x -= shore.nx * v * dt; P.z -= shore.nz * v * dt; d += v * dt; lx = P.x; lz = P.z; const g = G.surfaceAt(P.x, P.z, P.y, 1.2); if (Number.isFinite(g)) P.y = g; st.walkPhase += dt * v * 1.7; G.velVec.set(-shore.nx * v, 0, -shore.nz * v); return true; }); } }); },
    info: () => ({ d: +d.toFixed(2), sink: +(st.sink || 0).toFixed(2), t: +t.toFixed(1), run, over, crest: line && crestAt(t) }),
    dispose() { dead = true; release(); st.sink = 0; if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.map.dispose(); mesh.material.dispose(); } },
  };
  function release() { if (mine && st.swim === mine) st.swim = swim; mine = null; if (!st.bike && shore == null) { try { if (st.onWalk) st.onWalk = null; } catch {} } if (!shore) st.sink = 0; }
}
