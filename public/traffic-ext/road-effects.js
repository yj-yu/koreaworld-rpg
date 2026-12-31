// Temporary bodies are only allocated after an impact. Shared vehicle and
// scenery geometry belongs to the original layer, never dispose it here.
import { casualties as CA, harmOf, STREET, RIDER, CABIN, BLAST } from '../life/casualties.js';
import { keepDoing, loadCitizen, releaseCitizen, POLICE_TOP, SWAT_TOP } from '../npc/citizen-double.js';
// A change of speed (m/s) that throws the people out of a car: 47 km/h, what a crash into a standing car at about 70 km/h gives. An estimate,
// and on the hard side: most belted people stay in their seats in a real crash of this size. From JOLT on everybody inside loses health.
// Thrown out is not the same as collapsed: that takes all the health somebody has left (life/casualties.js).
export const THROWN = 13, JOLT = 7;
const sprayColors = [0xfff0a6, 0xffbd35, 0x76caff, 0xb4eeff];
const SEEN = 80, CHASE = 180, AWAY = 220, PEOPLE = 8, STAND = 90, READY = 40; // metres to the player, the same for a police car (whoever flees is soon far from the one that burns behind them), metres at which bodies go, bodies at once, seconds the empty car stands, seconds a burning car keeps its people ready
const part = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
// Who sits in a street car, [along, left] in metres from its middle. The driver first, the others as often as the seats behind its
// glass show them (scripts/patches/car-cabin.mjs, estimates), but not the very same ones.
export function seats(ag) {
  const h = i => part((ag.slot | 0) + i * 7, ag.spawnN | 0), x = ag.wid * .22, L = ag.len;
  if (ag.isBus || ag.kind === 'coach') return [[L * .38, x], [L * .12, -x], [-L * .08, x], [-L * .26, -x]]; // the driver and three of the passengers
  if (ag.kind === 'swat') return [[L * .22, x], [L * .22, -x], [-L * .2, x], [-L * .2, -x]]; // as many as get out of it on foot (police-foot.js)
  if (ag.police) return [[.25, x], [.25, -x]]; // a patrol is two officers
  const out = [[.25, x]];
  if (h(1) < .3) out.push([.25, -x]);
  if (L > 3.8 && !(L > 5.6)) { if (h(2) < .18) out.push([-.7, x]); if (h(3) < .22) out.push([-.7, -x]); }
  return out;
}
export function roadEffects({ THREE, scene, riderGeo, load = loadCitizen }, surface, blocked) {
  const { sin, cos, min, max, abs, hypot } = Math;
  const bodies = [], jets = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), angles = new THREE.Euler();
  const scale = new THREE.Vector3(), pos = new THREE.Vector3();
  let particles, fabric;
  function material() {
    return fabric ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82 });
  }

  function spray(p) {
    const water = p.kind === 'hydrant';
    if (!particles) {
      particles = new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1), new THREE.MeshBasicMaterial(), 384);
      particles.name = 'road-impact-spray';
      particles.frustumCulled = false;
      particles.count = 0;
      particles.visible = false;
      particles.userData.paint = new Uint8Array(particles.instanceMatrix.count);
      scene.add(particles);
    }
    if (jets.length === 6) jets.shift();
    jets.push({ x: p.x, y: p.y, z: p.z, water, age: 0, life: water ? 6 : .68 });
  }
  function send(attr, n) {
    attr.clearUpdateRanges();
    attr.addUpdateRange(0, n * attr.itemSize);
    attr.needsUpdate = true;
  }
  function sprayStep(dt) {
    if (!particles || (!jets.length && !particles.count)) return;
    let n = 0;
    const { paint } = particles.userData;
    const color = particles.userData.tint ||= new THREE.Color();
    let changed = false;
    for (let j = jets.length-1; j >= 0; j--) {
      const p = jets[j], t = p.age += dt;
      if (t >= p.life) { jets.splice(j, 1); continue; }
      const count = p.water ? 64 : 32;
      for (let i = 0; i < count; i++) {
        const a = i*2.4, h = p.water ? (t + i*.0275) % 1.76 : t;
        const r = h * (p.water ? .04 + (i%3 ? .08 : .18*(i%6)) : 2 + i%6);
        const y = p.water ? h*(8.7 - 4.9*h)*min(1, t*5, (6-t)*2) : .85+h*(i%5-7*h);
        if (y < 0) continue;
        pos.set(p.x + cos(a)*r, p.y+y, p.z + sin(a)*r);
        if (p.water) scale.set(.065, .085 + .33*abs(h-.88), .065); else scale.set(.035, .035, .24);
        q.setFromEuler(angles.set(p.water ? .14*sin(a) : h - .4, Math.PI/2-a, 0));
        particles.setMatrixAt(n, m.compose(pos, q, scale));
        // A long-running jet moves every frame but keeps the same paint.
        // Remember the palette entry by packed row: sparks can drop out.
        const tint = (p.water ? 2 : 0) + i % 2;
        if (n >= particles.count || paint[n] !== tint) {
          paint[n] = tint;
          particles.setColorAt(n, color.setHex(sprayColors[tint]));
          changed = true;
        }
        n++;
      }
    }
    particles.count = n;
    particles.visible = n > 0;
    if (n) send(particles.instanceMatrix, n);
    if (changed) send(particles.instanceColor, n);
  }

  function remove(i) {
    const { mesh, done, ca } = bodies[i];
    if (ca) CA.drop(ca.key);
    scene.remove(mesh);
    if (mesh.isInstancedMesh) mesh.dispose();
    done?.();
    bodies.splice(i, 1);
  }
  function toss(mesh, p, v, yaw, rider = false, done) {
    if (bodies.length >= 24) remove(max(0, bodies.findIndex(b => !b.ca)));
    const center = new THREE.Vector3(0,1,-.1), geo = mesh.geometry; // a seated citizen turns about the waist
    if (geo) {
      if (!geo.boundingBox) geo.computeBoundingBox();
      geo.boundingBox.getCenter(center);
    }
    const radius = rider ? .22 : .18;
    mesh.name = rider ? 'ejected-rider' : 'road-impact-debris';
    scene.add(mesh);
    mesh.position.set(p.x, p.y, p.z);
    const body = { mesh, center, radius, yaw, x: p.x, y: p.y+center.y, z: p.z,
      vx: v.vx, vy: v.vy, vz: v.vz, spin: v.spin, t: 0, floor: p.y, rider, done };
    bodies.push(body);
    return body;
  }
  // Whoever has no health left stays in the road until the ambulance has been (life/casualties.js). n: the citizen thrown, key: their health.
  function lay(b, n, harm, key, who = 'driver') {
    if (!n?.d?.acts || CA.hurt(key, harm) > 0) return;
    const { away } = n.d, back = b.done;
    b.n = n;
    b.ca = CA.collapse({ who, key, pos: () => ({ x: b.x, y: b.floor, z: b.z, yaw: b.yaw }),
      onUp: () => { b.ca = null; b.t = 3.2; }, onAway: () => { b.ca = null; b.t = 5; } });
    b.done = () => { // into the saddle again, as they were
      if (!n.closed && n.d) { keepDoing(n, null); n.pose?.release?.(); n.pose?.(0); n.d.still?.(); n.d.away = away; }
      back?.();
    };
  }
  function lies(b, dt) {
    const n = b.n, bed = b.ca?.bed;
    n.d.away = null; // the clip and the gesture lead now, not the saddle
    if (bed) { b.x = bed.x; b.z = bed.z; b.floor = bed.y; b.yaw = bed.yaw; b.vx = b.vz = 0; }
    b.mesh.rotation.set(0, b.yaw, 0);
    b.mesh.position.set(b.x, b.landed ? b.floor : max(b.floor, b.y - b.radius), b.z);
    keepDoing(n, bed ? 'on_stretcher' : b.ca || b.sore ? 'knocked_down' : null, bed || !(b.ca || b.sore) ? {} : { arg: { k: b.landed ? 1 : min(1, .75 + b.t) } });
    n.d.step(dt, 0, undefined, { gesture: 'none', yaw: b.yaw, knock: 0 });
  }
  function hydrant(p, hit) {
    const mesh = new THREE.InstancedMesh(p.mesh.geometry, p.mesh.material, 1);
    mesh.setMatrixAt(0, m.identity());
    const u = min(12, .55*hit.speed);
    toss(mesh, p, { vx: hit.nx*u, vz: hit.nz*u, vy: min(6,u), spin: 6 }, 0);
    spray(p);
  }
  let riders = 0;
  function bicycle(p, motion, before, speed = 0) {
    const { mesh, slot, yaw } = p, r = mesh.cyclists[slot], n = r.person;
    r.on = false; r.down = 5;
    mesh.setMatrixAt(slot, m.makeScale(0,0,0));
    mesh.instanceMatrix.needsUpdate = true;
    // The same bicycle in its own colour. The wheels keep the turn they had at the impact.
    const geo = new THREE.BufferGeometry(), src = (mesh.near || mesh).geometry, turn = mesh.geometry.attributes.aTurn, own = new THREE.InstancedMesh(geo, mesh.material, 1);
    for (const [name, attr] of Object.entries(src.attributes)) geo.setAttribute(name, name === 'aTurn'
      ? new turn.constructor(turn.array.slice(2*slot,2*slot+2).map(a => a % 100),2) : attr);
    geo.setIndex(src.index);
    own.setMatrixAt(0, m.identity());
    if (mesh.instanceColor) {
      const color = new THREE.Color();
      mesh.getColorAt(slot, color); own.setColorAt(0, color);
    }
    const bike = toss(own, p, motion, yaw);
    // The citizen who rode it is thrown and returns to the saddle with the next ride.
    if (!n?.o.visible) return;
    n.thrown = true;
    const body = toss(n.o, p, {
      vx: motion.vx*.58 + before.vx*.42, vz: motion.vz*.58 + before.vz*.42,
      vy: motion.vy*1.2, spin: -motion.spin*.6 }, yaw, true, () => {
      n.o.visible = n.thrown = false;
      if (!n.closed) scene.add(n.o);
      if (r.down === Infinity) r.down = 2;
    });
    lay(body, n, harmOf(speed, 40, STREET), n.key ||= 'cyclist-' + ++riders);
    if (body.ca) { bike.with = body; r.down = Infinity; }
  }
  function scooter(ag, b, dv, boom) {
    if (!riderGeo || ag.parked || ag.unseated) return;
    const person = ag.im.people?.(ag.slot); // a realistic rider (scooter-people.js) is thrown in person
    ag.unseated = true;
    (ag.im.unseated ||= new Set()).add(ag.slot);
    const body = toss(person?.o || new THREE.Mesh(riderGeo, material()), b, {
      vx: b.vx*.6 + b.fz*1.7, vz: b.vz*.6 - b.fx*1.7,
      vy: min(6, 2 + dv*.23), spin: -4 }, ag.motion[9], true, person?.back);
    lay(body, person?.n, boom ? BLAST : harmOf(dv, 40, RIDER), 'rider-' + (ag.im.name || ag.model) + '-' + ag.slot + '-' + ag.spawnN);
  }

  // ---- the people in a car: thrown out by a hard crash or when it blows up
  const crews = new Map(), open = new Map(); // ag -> { n, t, list } bodies got ready, ag -> { n, t } cars nobody is in any more
  const at = () => { const st = globalThis.__game?.st; return st?.mode === 'drive' && st.car?.pos || st?.pos; };
  const from = (x, z) => { const p = at(); return p ? hypot(p.x - x, p.z - z) : 0; };
  const rides = ag => !(ag.parked || ag.flung || ag.unseated || ag.ofc || ag.emg || ag.em || ag.fr && !ag.police /* a chase off the lanes: pursuit.js */ || ag.towed || ag.im?.riderSlots);
  const near = ag => from(ag.motion[4], ag.motion[6]) <= (ag.police ? CHASE : SEEN);
  const outside = ag => !!ag.vacant || !!globalThis.__koopAfterCrash?.cases?.get(ag)?.b?.o.visible; // the driver got out before (after-crash.js, accident.js)
  // A car on fire may blow up in seconds: dress its people now, so that nobody appears late
  function ready(ag) {
    if (crews.has(ag) || !rides(ag) || !near(ag)) return crews.get(ag);
    const crew = { n: ag.spawnN, t: 0, list: [] }, room = PEOPLE - bodies.filter(b => b.out).length;
    const gone = outside(ag);
    seats(ag).forEach((seat, i) => {
      if (!i && gone || crew.list.length >= room) return;
      const n = { o: new THREE.Group(), own: true }, id = 'driver-' + ag.model + '-' + ag.slot + '-' + ag.edge?.id + (i ? '-' + i : '');
      n.o.visible = false; scene.add(n.o); crew.list.push({ n, seat, i });
      load(n, id, ag.kind === 'swat' ? SWAT_TOP : ag.police ? POLICE_TOP : null, globalThis.__game);
    });
    crews.set(ag, crew);
    return crew;
  }
  function unready(ag) { const c = crews.get(ag); if (!c) return; crews.delete(ag); for (const p of c.list) if (!p.gone) { p.gone = true; releaseCitizen(p.n); p.n.o.removeFromParent(); } }
  const keyOf = (ag, i) => 'seat-' + ag.model + '-' + ag.slot + '-' + ag.spawnN + '-' + i;
  // Takes the health a jolt costs from everybody inside, more from the weaker ones (0.8 to 1.3 times, an estimate). True if somebody has none left
  function jolt(ag, dv, boom) {
    let out = false; const gone = outside(ag);
    seats(ag).forEach((s, i) => { if ((i || !gone) && CA.hurt(keyOf(ag, i), boom ? BLAST : harmOf(dv, 40, CABIN) * (.8 + .5 * part((ag.slot | 0) + i * 3, (ag.spawnN | 0) + 5))) <= 0) out = true; });
    return out;
  }
  // b: the car right after the hit, dv along (nx, nz). In a crash people go on as the car went before it, in a blast they are blown sideways.
  function people(ag, b, dv, nx, nz, boom) {
    if (!rides(ag) || !near(ag) || !(jolt(ag, dv, boom) || boom || dv > THROWN)) return;
    const crew = ready(ag); if (!crew || crew.go) return;
    for (const p of crew.list) if (!p.i && !p.gone && outside(ag)) { p.gone = true; releaseCitizen(p.n); p.n.o.removeFromParent(); } // the driver ran while it burned
    crew.go = { boom, dv, vx: b.vx - nx * dv * .6, vz: b.vz - nz * dv * .6 }; crew.t = 0;
    ag.flung = ag.spawnN || 1; ag.vacant ||= 'thrown';
    open.set(ag, { n: ag.spawnN, t: 0 });
  }
  function leave(ag, crew, p) {
    const m = ag.motion, { boom, dv, vx, vz } = crew.go, [a, s] = p.seat, k = part(ag.slot | 0, s * 9 + a);
    p.gone = true;
    let side = Math.sign(s), x, z; // through the nearer door, or the other one when a wall is there
    for (let i = 0; i < 2; i++, side = -side) { const w = side * (ag.wid / 2 + .45); x = m[4] + m[7] * a + m[8] * w; z = m[6] + m[8] * a - m[7] * w; if (!blocked(x, z, m[5] + .55, .3)) break; if (i) { x = m[4]; z = m[6]; } }
    const out = side * (boom ? 4 + 1.5 * k : 2 + 1.2 * k), v = min(1, 13 / (hypot(vx, vz) || 1)), n = p.n;
    n.o.visible = true;
    const body = toss(n.o, { x, y: m[5], z }, { vx: vx * v * .8 + m[8] * out, vz: vz * v * .8 - m[7] * out, vy: boom ? 4.2 + k : min(4.5, 1.6 + dv * .14), spin: 0 },
      m[9] + side * (1 + k), true, () => releaseCitizen(n));
    body.out = true;
    lay(body, n, 0, keyOf(ag, p.i), ag.police ? 'officer' : 'driver'); body.sore = !body.ca; body.key = keyOf(ag, p.i); body.cop = !!ag.police;
    if (body.sore) body.n = n;
    if (n.d.acts) for (let i = 0; i < 3; i++) lies(body, .12); // already limp when first seen, not standing in the air
  }
  function crewStep(dt) {
    for (const [ag, c] of crews) {
      c.t += dt;
      if (ag.spawnN !== c.n || !ag.active || ag.respawn === 3 || c.t > (c.go ? 8 : READY)) { unready(ag); continue; }
      if (!c.go) continue;
      for (const p of c.list) if (!p.gone) { if (p.n.failed) p.gone = true; else if (p.n.d) leave(ag, c, p); }
      if (c.list.every(p => p.gone)) crews.delete(ag);
    }
    for (const [ag, c] of open) { // nobody drives it on: it stands until it is cleared away
      if (ag.spawnN !== c.n || !ag.active || ag.respawn === 3) { open.delete(ag); ag.flung = 0; if (ag.vacant === 'thrown') ag.vacant = null; continue; }
      const m = ag.motion; c.t += dt; globalThis.__koopStreetDents?.gone?.(ag, 2);
      if (ag.skid) ag.skid.hold = 1; else m[1] = 0;
      m[2] = max(m[2], .6);
      if (c.t > STAND && ag.condition && !bodies.some(b => b.ca && b.out && hypot(b.x - m[4], b.z - m[6]) < 45)) ag.respawn ||= 1;
    }
  }

  function update(dt) {
    sprayStep(dt);
    if (crews.size || open.size) crewStep(dt);
    for (let i = bodies.length-1; i >= 0; i--) {
      const b = bodies[i];
      if (b.ca || b.with?.ca) b.t = min(b.t, 4 - dt);
      const t = b.t += dt;
      if (t >= 5 || b.n?.closed || b.out && from(b.x, b.z) > AWAY) { remove(i); continue; }
      const x = b.x+b.vx*dt, z = b.z+b.vz*dt;
      if (blocked(x,z,b.floor+.55,.18)) { b.vx = b.vz = 0; }
      else { b.x = x; b.z = z; }
      if (!b.ca?.bed) b.floor = surface(b.x,b.z,b.floor);
      b.vy -= 9.81*dt;
      b.y += b.vy*dt;
      const rest = b.floor+b.radius;
      if (b.y <= rest) {
        b.y = rest; b.vy = 0;
        const k = max(0,1-7*dt/(hypot(b.vx,b.vz)||1));
        b.vx *= k; b.vz *= k;
        b.landed ??= t;
      }
      if (b.n && (b.landed || b.out)) {
        lies(b, dt);
        // hurt but not out: after-crash.js lets them get up, walk to the kerb and ring somebody
        if (b.sore && b.landed && t > b.landed + .6 && globalThis.__koopAfterCrash?.adopt?.(b.n, b)) bodies.splice(i, 1);
        continue;
      }
      const spin = b.spin*min(t,b.landed ?? Infinity);
      const lean = Math.sign(b.spin)*Math.PI*.5;
      const angle = b.landed ? lean + Math.atan2(sin(spin-lean),cos(spin-lean))*max(0,1-(t-b.landed)*6) : spin;
      b.mesh.rotation.set(b.rider ? angle : 0,b.yaw,b.rider ? 0 : angle,'YXZ');
      b.mesh.position.set(b.x,b.y,b.z).sub(pos.copy(b.center).applyQuaternion(b.mesh.quaternion));
      if (t > 4.5) b.mesh.position.y -= (t-4.5)*3;
    }
  }
  function dispose() {
    while (bodies.length) remove(0);
    for (const ag of [...crews.keys()]) unready(ag);
    for (const ag of open.keys()) { ag.flung = 0; if (ag.vacant === 'thrown') ag.vacant = null; }
    open.clear();
    fabric?.dispose();
    if (particles) { scene.remove(particles); particles.dispose(); particles.geometry.dispose(); particles.material.dispose(); }
  }
  return { update, dispose, spray, hydrant, bicycle, scooter, ready, people };
}
