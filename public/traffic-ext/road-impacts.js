import { drivingBody, touch, recoil, strikePerson } from './street-contact.js';
import { roadEffects } from './road-effects.js';
import { BOLLARD, CANOPY, DOCKS } from '../carjack/street-posts.js';

const { abs, min, max, hypot, round } = Math;
const address = (x,z) => round(x*4) + ',' + round(z*4);

// Fixed supports use a breakaway energy (kJ with masses in tonnes). These
// are game estimates, not measured tree species or structural ratings.
export function resistance(kind, height) {
  // A concrete utility pole and a bus shelter stand whatever hits them (simplification: a real pole snaps at motorway
  // speeds, but here its lines and its lamp would stay hanging in the air).
  // So do the bicycles locked into a public bike station (simplification: they would be crushed, not passed through).
  if (kind === 'pole' || kind === 'shelter' || kind === 'dock' || kind === 'canopy') return Infinity;
  if (kind === 'tree') return 165 * (max(3,height)/8)**3;
  // A hydrant and a steel bollard at a crossing give way first: 36 kJ is a 1.3 t car at 27 km/h (estimate).
  return kind === 'signal' ? 138 : kind === 'lamp' ? 77 : 36;
}

// The walls of a bus shelter in its own axes, as whoever walks meets them (public/carjack/carjack.js SHELTER): the back, the two
// ends and the stop's sign post, [u0, v0, u1, v1, half thickness]. A car meets them as a row of points GAP apart.
export const SHELTER = [[-3.68, .68, 3.55, .68, .1], [3.55, -.42, 3.55, .68, .08], [-3.68, -.6, -3.68, .7, .12], [4.65, -.45, 4.65, -.45, .15]], GAP = .45;

export function createRoadImpacts(ctx, surface, blocked) {
  const { THREE, scene, st, coll, poleMesh, lampMesh, signMesh, extraSigns } = ctx;
  const effects = roadEffects(ctx, surface, blocked);
  const layers = new Map(), cycles = new Set(), fallen = new Map(), hydrants = new Set();
  const m = new THREE.Matrix4(), axis = new THREE.Vector3(), rot = new THREE.Matrix4();
  const zero = new THREE.Matrix4().makeScale(0,0,0);
  let time = 0, nextScan = 0, ox = Infinity, oz = Infinity;
  if (coll) coll.hydrantsDown = hydrants;

  // The renderer repacks slots on tile and LOD changes. Keep state by world
  // anchor, and rebind the pole, its lights and plates, or both tree halves.
  const crownOf = mesh => mesh.parent.children.find(o => o.treeSlot === mesh.treeSlot.slice(0,-1)+'C');
  function bind(p) {
    const {mesh,slot:i,kind} = p;
    const list = [];
    function add(o,j,hide = false) {
      if (!o || !(j >= 0 && j < o.count)) return;
      const original = new THREE.Matrix4();
      o.getMatrixAt(j,original);
      const part = { o, j, original, hide };
      if (kind === 'tree') {
        const e = original.elements, key = e[12] + ',' + e[14];
        const poses = o.treeFalls ||= new Map();
        let pose = poses.get(key);
        if (!pose) poses.set(key,pose = { original, current:original.clone() });
        part.pose = pose; part.key = key; part.original = pose.original;
      }
      list.push(part);
    }
    add(mesh,i,kind === 'hydrant');
    if (kind === 'signal') {
      const n = lampMesh.count === poleMesh.count ? 1 : 3;
      for (let b = 0; b < n; b++) add(lampMesh,i*n+b);
      add(signMesh,i); add(signMesh,extraSigns[i]);
    } else if (kind === 'lamp') add(mesh.poolMesh,mesh.poolSlots?.[i],true);
    else if (kind === 'tree') {
      const crown = crownOf(mesh);
      p.crown = crown;
      p.crownVersion = crown?.instanceMatrix.version;
      p.crownCount = crown?.count;
      if (crown) add(crown,treeSlot(p,crown,i));
      else p.findCrown = time + .4;
      // Keep the original pose across a brief absence. The returning
      // matrix may already be half tilted, so never use it as the upright.
      const leaf = p.parts?.[1];
      if (!list[1] && leaf && (!crown || leaf.o === crown)) {
        leaf.j = -1;
        list.push(leaf);
      }
    }
    if (p.parts) for (const {o,key} of p.parts) if (key && !list.some(q=>q.o===o && q.key===key)) o.treeFalls.delete(key);
    p.parts = list; p.done = false;
  }

  function discover(x,z) {
    nextScan = time + .4;
    cycles.clear();
    function register(mesh) {
      if (mesh.cyclists) cycles.add(mesh);
      if (!mesh.isInstancedMesh || layers.has(mesh)) return;
      const kind = mesh === poleMesh ? 'signal' : mesh.treeSlot?.endsWith('T') ? 'tree'
        : mesh.name === 'seoul-hydrant' ? 'hydrant'
        : mesh.name === 'streetlights' || mesh.name === 'streetlights-tee' ? 'lamp'
        // Utility poles and bus shelters stopped whoever walked (carjack.js) and nothing on wheels: a car drove through both.
        : mesh.name === 'bus-stops' ? 'shelter' : mesh === globalThis.__game?.streetPoles?.mesh ? 'pole'
        // The bollards of a crossing kept nothing off the pavement, and a car drove through the bicycles of a bike station.
        : mesh.name === 'crossing-bollards' ? 'bollard' : mesh.name === 'ddareungi-station' ? 'dock'
        // and through the walls of a subway entrance, which carjack.js knows by their shape (classify: 4)
        : mesh.parent?.name === 'seoul-metro-network' && mesh.userData.cjK === 4 ? 'canopy' : null;
      if (kind) layers.set(mesh,{kind, near: [], version: -1});
    }
    // These are root layers and the traffic and streamed tree groups only.
    for (const obj of scene.children || []) {
      register(obj);
      if (obj.name === 'chunk-streamer' || obj === poleMesh?.parent || obj.name === 'seoul-metro-network')
        for (const mesh of obj.children) register(mesh);
    }
    for (const [key,p] of fallen) if (hypot(p.x-x,p.z-z) > 400) {
      restore(p); fallen.delete(key);
      if (p.kind === 'hydrant') hydrants.delete(address(p.x,p.z));
    }
  }
  function atAnchor(p,o = p.mesh,j = p.slot) {
    const a = o.instanceMatrix.array, i = j*16;
    return j >= 0 && j < o.count && a[i+12] === p.x && a[i+14] === p.z;
  }
  // A crown can occupy a different slot, even in a shorter draw list.
  // Only search the pool again when a repack could have moved this tree.
  function treeSlot(p,o,j) {
    if (atAnchor(p,o,j)) return j;
    for (let i = 0; i < o.count; i++) if (atAnchor(p,o,i)) return i;
    return -1;
  }
  function crownChanged(p) {
    const o = p.crown, leaf = p.parts[1];
    if (!o) {
      if (time < p.findCrown) return false;
      p.findCrown = time + .4;
      return !!crownOf(p.mesh);
    }
    if (o.parent !== p.mesh.parent) return true;
    if (!leaf || leaf.j < 0) {
      if (p.crownVersion === o.instanceMatrix.version && p.crownCount === o.count) return false;
      p.crownVersion = o.instanceMatrix.version;
      p.crownCount = o.count;
      return treeSlot(p,o,p.slot) >= 0;
    }
    return !atAnchor(p,o,leaf.j) || p.done && o.instanceMatrix.array[16*leaf.j+5] !== Math.fround(leaf.pose.current.elements[5]);
  }
  function restore(p) {
    if (!p.parts) return;
    if (p.kind !== 'tree' && !atAnchor(p)) return;
    for (const {o,j,original,key} of p.parts) {
      if (key) o.treeFalls.delete(key);
      const slot = key ? treeSlot(p,o,j) : j;
      if (slot < 0) continue;
      o.setMatrixAt(slot,original); o.instanceMatrix.needsUpdate = true;
    }
  }
  function index(mesh,L,x,z) {
    L.near.length = 0;
    const { kind } = L, a = mesh.instanceMatrix.array;
    for (let i = 0; i < mesh.count; i++) {
      const n = i*16, px = a[n+12], pz = a[n+14];
      if (abs(px-x)>64 || abs(pz-z)>64) {
        if (!fallen.size || abs(px-x)>410 || abs(pz-z)>410) continue;
      }
      const key = kind + address(px,pz), down = fallen.get(key);
      if (down) {
        // A rebuild just replaced the transformed instance with the upright one.
        if (a[n+5] > 0 && (down.slot !== i || down.mesh !== mesh || L.version !== mesh.instanceMatrix.version)) {
          down.mesh = mesh; down.slot = i;
          bind(down);
        }
        continue;
      }
      if (abs(px-x)>64 || abs(pz-z)>64 || a[n+5] <= 0) continue;
      if (kind === 'shelter' || kind === 'dock' || kind === 'canopy') {
        let k = 0;
        for (const [u0,v0,u1,v1,r] of kind === 'dock' ? DOCKS : kind === 'canopy' ? CANOPY : SHELTER) for (let q = 0, steps = Math.ceil(hypot(u1-u0,v1-v0)/GAP); q <= steps; q++) {
          const u = steps ? u0 + (u1-u0)*q/steps : u0, v = steps ? v0 + (v1-v0)*q/steps : v0;
          L.near.push({ kind,key:key+':'+k++,mesh,slot:i,x:px+a[n]*u+a[n+8]*v,y:a[n+13],z:pz+a[n+2]*u+a[n+10]*v,height:a[n+5],radius:r });
        }
        continue;
      }
      L.near.push({ kind,key,mesh,slot:i,x:px,y:a[n+13],z:pz,height:a[n+5],
        radius: kind === 'tree' ? max(.1,min(.48,a[n+5]*.027)) : kind === 'pole' ? .18 : kind === 'bollard' ? BOLLARD.r : .16 });
    }
    L.version = mesh.instanceMatrix.version;
  }

  function animate(p) {
    if (p.done && p.kind !== 'tree') return;
    const layer = layers.get(p.mesh);
    if (!layer || !atAnchor(p)) return;
    if (p.kind === 'tree' && crownChanged(p)) bind(p);
    if (p.done) return;
    const t = min(1,(time-p.start)/p.duration);
    const angle = 1.55*t*(.42+.58*t);
    rot.makeRotationAxis(axis.set(p.nz,0,-p.nx),angle);
    for (const {o,j,original,hide,pose} of p.parts) {
      if (hide) m.copy(zero).setPosition(p.x,p.y,p.z);
      else {
        m.copy(original);
        const e = m.elements;
        e[12] -= p.x; e[13] -= p.y; e[14] -= p.z;
        m.premultiply(rot);
        e[12] += p.x; e[13] += p.y; e[14] += p.z;
      }
      pose?.current.copy(m);
      if (j < 0) continue;
      o.setMatrixAt(j,m);
      o.instanceMatrix.needsUpdate = true;
    }
    layer.version = p.mesh.instanceMatrix.version;
    p.done = t >= 1;
  }

  function fixed(car,b,p,dt) {
    if (fallen.has(p.key)) return;
    const h = touch(b,p,p.radius,dt);
    if (!h) return;
    const {nx,nz,speed} = h;
    const energy = .5*b.mass*speed*speed, strength = resistance(p.kind,p.height);
    const breaks = energy >= strength;
    const dv = breaks ? speed-Math.sqrt(2*(energy-strength)/b.mass)*.94 : speed*1.12;
    car.hitAt = { x:p.x-b.x, z:p.z-b.z, half:p.radius };
    recoil(car,b,h,dv,round(1.45 * max(0,dv-1.2)**1.28 + (breaks ? min(12,strength*.045/b.mass) : 0)));
    globalThis.__koopSfx?.impact?.(p.kind === 'pole' || p.kind === 'shelter' || p.kind === 'bollard' || p.kind === 'canopy' ? 'lamp' : p.kind === 'dock' ? 'bike' : p.kind,speed,p.x,p.z,breaks); // clang, thump or fall (public/sfx, when sound effects are on)
    if (speed > 4) globalThis.__koopStreetEvents?.post('crash', p.x, p.z, { y: b.y, power: min(1, speed/16) }); // public/npc/street-events.js
    if (!breaks) {
      b.x -= nx*(h.depth+.01); b.z -= nz*(h.depth+.01);
      car.pos.x = b.x; car.pos.z = b.z;
      return;
    }
    const duration = p.kind === 'hydrant' ? .01 : max(.34,1.1-speed*.017);
    const down = {...p,nx,nz,duration,start:time};
    bind(down);
    fallen.set(p.key,down);
    if (p.kind === 'hydrant') {
      hydrants.add(address(p.x,p.z)); effects.hydrant(p,h);
    } else if (p.kind !== 'tree') effects.spray(p);
  }

  function cyclists(car,b,dt) {
    for (const mesh of cycles) {
      if (!mesh.visible || !mesh.parent) continue;
      const a = mesh.instanceMatrix.array;
      for (const r of mesh.cyclists) {
        const j = r.i*16;
        if (!r.on || r.down > 0 || !a[j+5] || abs(a[j+12]-b.x)>16 || abs(a[j+14]-b.z)>16) continue;
        const p = { mesh,slot:r.i,x:a[j+12],y:a[j+13]+.1,z:a[j+14],yaw:Math.atan2(a[j+8],a[j+10]) };
        const vx = a[j+8]*r.v, vz = a[j+10]*r.v;
        const hit = touch(b,p,.52,dt,vx,vz);
        if (!hit || hit.speed < 2.2) continue;
        const driving = b.vx*hit.nx + b.vz*hit.nz > .7;
        effects.bicycle(p,strikePerson(car,b,hit,.09,vx,vz),{vx,vz},hit.speed);
        if (driving && car === st.car) ctx.onCyclist(hit.speed);
      }
    }
  }
  // Continue the same response when a car is pushed into a pole by a first hit.
  function skid(ag,b,dt) {
    const m = ag.motion, p = ag.skid;
    b.hl = b.length/2; b.hw = b.width/2;
    const proxy = { pos:b, onHit(dv,nx,nz,percent) {
      ag.condition = max(0,ag.condition - (percent ?? round(1.45*max(0,dv-1.2)**1.28)));
    } };
    for (const L of layers.values()) for (const prop of L.near) fixed(proxy,b,prop,dt);
    cyclists(proxy,b,dt);
    p.vx = b.vx; p.vz = b.vz;
    m[4] = b.x; m[6] = b.z;
  }
  function update(car,spec,dt,skidding) {
    time += dt;
    effects.update(dt);
    if (coll) coll.impactCar = car?.pos;
    if (!car && !fallen.size && !skidding) return;
    const pos = car?.pos || st?.pos;
    if (!pos) return;
    const moved = abs(pos.x-ox)>20 || abs(pos.z-oz)>20;
    if (moved || time >= nextScan) discover(pos.x,pos.z);
    if (moved) { ox = pos.x; oz = pos.z; }
    const b = car && drivingBody(car,spec);
    for (const [mesh,L] of layers) {
      if (!mesh.parent) { layers.delete(mesh); continue; }
      if (moved || L.version !== mesh.instanceMatrix.version) index(mesh,L,pos.x,pos.z);
      if (b) for (const p of L.near) fixed(car,b,p,dt);
    }
    if (car) cyclists(car,b,dt);
    for (const p of fallen.values()) animate(p);
  }
  function dispose() {
    for (const p of fallen.values()) restore(p);
    if (coll) { coll.impactCar = null; coll.hydrantsDown = null; }
    effects.dispose(); layers.clear(); cycles.clear(); fallen.clear();
  }
  return { update, skid, dispose, scooter: effects.scooter, ready: effects.ready, people: effects.people, fallen };
}
