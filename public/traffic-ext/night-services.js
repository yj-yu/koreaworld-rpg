// [BLDG-B] Regional night services (out of the bundle, loaded by src/traffic/index.js in regional cities). Generic and estimated: hours,
// speeds and stop spacing are guesses (no collection timetables or sweeping routes; collection hours differ by city and district).
// Garbage collection, GARBAGE_H (02:00 to 05:00): the small compactor trucks (traffic kind 'garbage', truck_1t "pack") work the local
// streets (c 3 and 4: the regional graph has no smaller roads; c 4 first). At the kerb at 3.5 m/s, a stop every 20 to 40 m for 8 to 15 s
// with hazard lights (the traffic's kerb stop, motion[2]); at junctions they turn into local streets; one that comes out on an
// arterial is moved, out of sight, onto a local street 150 to 600 m from the player. Outside the hours they are off in regional cities
// (Seoul keeps public/carjack/street-traffic.js's own night garbage run, which now stands aside in regional cities).
// Street sweeping, SWEEP_H (04:30 to 07:00): road sweepers (kind 'sweeper', scripts/patches/sweeper-agents.mjs: the compactor body in
// municipal orange) run along the arterials (c 1 and 2) in the kerb lane at 3 m/s, keeping to the arterial at junctions, with two
// spinning gutter brushes at the front (one instanced mesh for all sweepers, hidden when none runs). Off outside the hours.
// Collection days (estimated from district rules, which differ: e.g. Geumcheon-gu, Seoul: no putting out on Saturday or on the eve of a
// public holiday; Gimhae: no collection on Saturday and Sunday): the common rule kept here is no collection in the small hours of a Sunday
// or a public holiday (lib/shop-hours.js dayType 'rest', real KST date, __game.weekday when set). Sweepers still run.
import { dayType } from '../lib/shop-hours.js';
export const collectDay = (t = Date.now()) => dayType(t) !== 'rest';
// Dedicated winter body on the municipal slots. Keep the other shifts' vehicles unchanged.
import { winterSize, snowFleet } from './snow-truck.js';
export const PLOW_V = 9, PLOW_COVER = 0.3;
// Enough lying snow for a player on snow duty, by truck or by shovel (jobs/snow.js).
export const CREW_COVER = 0.22;
export const crewSnow = (W = globalThis.__game?.weather) => (W?.lying ?? W?.snowCover ?? 0) >= CREW_COVER;
export const snowDuty = (W = globalThis.__game?.weather) => W?.mode === 'snow' || Math.max(W?.lying ?? 0, W?.snowCover ?? 0) >= PLOW_COVER && (W?.snowAge ?? 0) < 1;
// Heat duty (도로 물 뿌리기): under heat-wave conditions (체감온도 feelsC 33 or more, the 폭염주의보 threshold) the same trucks spray the
// arterials in the hottest hours HEAT_H, 12:00 to 16:00 (서울시 폭염 대책 물청소: 낮 기온이 가장 높은 12~16시에 집중 살수; other cities
// alike, ESTIMATED), at SPRAY_V (about 14 km/h, ESTIMATED), with a fan of water from the front (one instanced mesh) instead of brushes.
export const HEAT_C = 33, HEAT_H = [12, 16], SPRAY_V = 4;
export const heatDuty = (h, W = globalThis.__game?.weather) => { const t = W?.feelsC ?? W?.liveData?.tempC; return Number.isFinite(t) && t >= HEAT_C && inHours(h, HEAT_H); };
export const GARBAGE_H = [2, 5], SWEEP_H = [4.5, 7], GV = 3.5, SV = 3, GAP = [20, 40], STOP = [8, 15], RELOC = [150, 600];
// Cold shift (한파 작업시간 조정): when the feels-like temperature is -12 or lower (한파경보 level), 고용노동부 한파 대비 근로자 건강보호
// 대책 asks outdoor dawn work to move from about 06:00 to 09:00; many 자치구 move 환경미화 street cleaning later the same way. The dawn
// sweep window then becomes SWEEP_COLD_H, 09:00 to 11:30 (same length, ESTIMATED). Garbage collection keeps its hours.
export const COLD_C = -12, SWEEP_COLD_H = [9, 11.5];
export const coldShift = (W = globalThis.__game?.weather) => { const t = W?.feelsC ?? W?.liveData?.tempC; return Number.isFinite(t) && t <= COLD_C; };
export const sweepHours = (W = globalThis.__game?.weather) => (coldShift(W) ? SWEEP_COLD_H : SWEEP_H);
const rh = (a, b) => { let h = Math.imul((a * 73856093) ^ (b * 19349663), 0x9e3779b1); h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
export const inHours = (h, [a, b]) => Number.isFinite(h) && (((h % 24) + 24) % 24) >= a && (((h % 24) + 24) % 24) < b;
// the class a service works on: garbage local streets, sweepers arterials
export const works = (kind, c) => (kind === 'garbage' ? c >= 3 : c >= 1 && c <= 2);
// next edge at a junction: garbage: a local street (c 4, then c 3), hashed among them; sweeper: the straightest arterial
export function pickNext(kind, cur, outs, seed) {
  const C = outs.filter(c => c && !c.dead && !c.ys && (!c.cf || cur.cf) && c.v !== cur.u && c.L > 15); // no way into a car-free street
  if (kind === 'garbage') {
    for (const k of [4, 3]) { const L = C.filter(c => c.c === k); if (L.length) return L[Math.floor(rh(seed, cur.krSeed ?? cur.id) * L.length)]; }
    return null;
  }
  let best = null, bd = 0.5;
  for (const c of C) { if (!works('sweeper', c.c)) continue; const d = cur.dx1 * c.dx0 + cur.dz1 * c.dz0; if (d > bd) { bd = d; best = c; } }
  return best;
}

// deps: { THREE, scene }; ctx per update: { edgesNear(x, z, r), out(e), at(e, s, off) -> [x, z], unseen(x, z), agents, place(ag, e, s) }
export function createNightServices({ THREE, scene, paths }) {
  // Keep short straight runs. Split at bends and respawns instead of cutting
  // across a corner. Refill over roughly one snowfall accumulation time.
  const runs = [];
  let fall = 0, frame = 0, sampleIn = 0;
  // On narrower links count distinct moving vehicles in each 12 m lane
  // section. Three vehicles within 25 s is an estimate. Use their actual
  // positions for the line, so a queue or a nearby parallel road cannot
  // clear a whole street. Only sample within 100 m of the player.
  const traffic = new Map();
  function sampleTraffic(agents, px, pz, now) {
    for (const [key, t] of traffic) {
      if (now-t.start > 25 || now < t.start || (t.x-px)**2+(t.z-pz)**2 > 110**2) traffic.delete(key);
    }
    for (const ag of agents) {
      const e = ag.edge, m = ag.motion;
      if (!ag.active || ag.off || !e || e.id == null || ag.kind === 'sweeper' ||
          e.w >= (e.ow ? 6 : 11) || m[1] < 1 || (m[4]-px)**2+(m[6]-pz)**2 > 100**2) continue;
      const key = e.id + ':' + ag.lane + ':' + Math.floor(m[0]/12);
      let t = traffic.get(key);
      if (!t) {
        if (traffic.size >= 160) continue;
        t = { start: now, cars: new Set(), lo: Infinity, hi: -Infinity, x:m[4], z:m[6] };
        traffic.set(key,t);
      }
      if (t.cleared) continue;
      t.cars.add(ag);
      if (m[0] < t.lo) { t.lo=m[0]; t.x=m[4]; t.y=m[5]; t.z=m[6]; }
      if (m[0] > t.hi) { t.hi=m[0]; t.ex=m[4]; t.ey=m[5]; t.ez=m[6]; }
      if (t.cars.size < 3 || t.hi-t.lo < 3) continue;
      const length = Math.hypot(t.ex-t.x,t.ez-t.z);
      if (length < 2 || length > 13 || Math.abs(t.ey-t.y) > 2) continue;
      // At most five of the sixteen slots go to traffic. Once cleared,
      // start counting again only in the next observation window.
      t.cleared = true;
      t.cars.clear();
      const worn = runs.filter(r => r.cars);
      if (worn.length >= 5) runs.splice(runs.indexOf(worn[0]), 1);
      else if (runs.length >= paths.length/8) runs.splice(runs.findIndex(r => !r.cars), 1);
      t.length = length;
      t.at = fall;
      runs.push(t);
    }
  }
  // A spinning spreader treats only road actually reached by the rear
  // disc, not the entire path ahead. Estimate slower refill on treated snow.
  function salt(x,y,z) {
    for (const a of runs) {
      if (a.cars || a.salted) continue;
      const u=((x-a.x)*(a.ex-a.x)+(z-a.z)*(a.ez-a.z))/(a.length*a.length);
      if (u>=0 && u<=1 && Math.abs(a.y+u*(a.ey-a.y)-y)<1.25 &&
          Math.hypot(a.x+u*(a.ex-a.x)-x,a.z+u*(a.ez-a.z)-z)<1.5) a.salted=true;
    }
  }
  function sweep(ag, x, y, z) {
    let r = ag.ns.run;
    if (!r || r.frame < frame-1 || r.spawn !== ag.spawnN ||
        Math.hypot(x-r.x, z-r.z) > 5 || Math.abs(y-r.y) > 1) {
      r = ag.ns.run = { x, y, z, spawn: ag.spawnN };
    }
    r.frame = frame;
    const dx = x-r.x, dz = z-r.z, d = Math.hypot(dx,dz);
    if (d < .16) return;
    let a = r.line;
    if (!a || !runs.includes(a) || a.length > 10 ||
        (dx*a.fx+dz*a.fz) < .995*d || Math.abs(y-a.y-(a.slope*Math.hypot(x-a.x,z-a.z))) > .35) {
      a = r.line = { x:r.x, y:r.y, z:r.z, fx:dx/d, fz:dz/d, slope:(y-r.y)/d };
      runs.push(a);
      if (runs.length > paths.length/8) {
        const first = runs.findIndex(line => !line.cars);
        runs.splice(first,1);
      }
    }
    a.ex=x; a.ey=y; a.ez=z; a.length=Math.hypot(x-a.x,z-a.z); a.at=fall;
    r.x=x; r.y=y; r.z=z;
  }
  function publish(px,pz) {
    let i=0;
    for (let j=runs.length-1; j>=0; j--) {
      const a=runs[j], k=1-(fall-a.at)/(a.salted ? 150 : 80);
      if (k<=0 || (a.x-px)**2+(a.z-pz)**2>550**2) { runs.splice(j,1); continue; }
      paths[i++]=a.x; paths[i++]=a.y; paths[i++]=a.z; paths[i++]=Math.min(1,k*1.5);
      paths[i++]=a.ex; paths[i++]=a.ey; paths[i++]=a.ez; paths[i++]=1/(a.length*a.length);
    }
    paths.fill(0,i);
  }
  const stats = { garbage: 0, sweepers: 0, stops: 0, moved: 0, swept: 0, plows: 0, sprays: 0 };
  let onG = false, onS = false, plow = false, crewed = false, heat = false, brush = null, fan = null;
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1);
  function brushes() {
    if (brush) return brush;
    // a flat brush disc with dark bristle spokes (vertex colours), 0.45 m radius
    const g = new THREE.CylinderGeometry(0.45, 0.45, 0.08, 12, 1), c = [], P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getZ(i), P.getX(i)), k = (Math.round(a / (Math.PI / 6)) & 1) ? 0.08 : 0.32; c.push(k, k * 0.9, k * 0.5); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    brush = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }), 8);
    brush.name = 'regional-sweeper-brushes'; brush.count = 0; brush.frustumCulled = false; scene.add(brush);
    return brush;
  }
  let winter;
  const vehicles = new Map();
  function retireWinter() {
    for (const [ag, v] of vehicles) {
      ag.len = v.len; ag.wid = v.wid;
      if (ag.im) ag.im.winter = null;
    }
    vehicles.clear();
    winter?.dispose();
    winter = null;
  }
  function equip(ag) {
    if (vehicles.has(ag)) return vehicles.get(ag);
    winter ??= snowFleet(THREE, scene);
    const v = {len:ag.len, wid:ag.wid, tyre:0, rotor:0, clock:0, lift:0};
    vehicles.set(ag,v);
    ag.len = winterSize.length;
    ag.wid = winterSize.width;
    if (ag.im) {
      ag.im.winter ??= {fleet:winter, slots:[]};
      ag.im.winter.slots[ag.slot] = v;
    }
    return v;
  }
  function work(ag, dt, now) {
    const v=vehicles.get(ag), m=ag.motion, driving=m[1]>.3;
    v.tyre=(v.tyre+m[1]*dt/.49)%(2*Math.PI);
    v.clock=now;
    if (driving) v.rotor=(v.rotor+dt*17)%(2*Math.PI);
    v.lift=driving ? Math.max(0,Math.abs(v.lift)-dt*.36) : -Math.min(.15,Math.abs(v.lift)+dt*.25+.0001);
    // Arterials are already wet. Do not throw powder there, at rest, or
    // when following a recently cleared lane. Sample ahead of our last pass.
    const e=ag.edge, w=globalThis.__game?.weather;
    v.load=0;
    if (paths && driving && v.lift===0) {
      const x=m[4], z=m[6], y=m[5], pitch=Math.sin(m[10]||0);
      const f=winterSize.blade, r=winterSize.disc;
      if(e.w < (e.ow?6:11)){
        const ahead=f+2.1, ax=x+m[7]*ahead, az=z+m[8]*ahead;
        const clear=runs.some(a=>{
          const dx=a.ex-a.x, dz=a.ez-a.z;
          const t=Math.min(1,Math.max(0,((ax-a.x)*dx+(az-a.z)*dz)/(a.length*a.length)));
          return Math.abs(a.y+t*(a.ey-a.y)-y)<1.25 && (ax-a.x-t*dx)**2+(az-a.z-t*dz)**2<2.1;
        });
        if(!clear)v.load=Math.min(1,m[1]/4)*Math.min(1,Math.max(w?.lying??0,w?.snowCover??0,w?.mode==='snow'?.36:0)*2.2);
      }
      sweep(ag, x+m[7]*f, y-pitch*f, z+m[8]*f);
      salt(x+m[7]*r,y-pitch*r,z+m[8]*r);
    }
  }
  function fans() {
    if (fan) return fan;
    // the spray: a pale translucent fan of water on the road ahead of the truck, 3.4 m wide, 2.2 m long
    const g = new THREE.PlaneGeometry(3.4, 2.2).rotateX(-Math.PI / 2).translate(0, 0.08, 1.1);
    fan = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xdbeafe, transparent: true, opacity: 0.32, depthWrite: false }), 8);
    fan.name = 'regional-water-spray'; fan.count = 0; fan.frustumCulled = false; scene.add(fan);
    return fan;
  }
  // a local street (garbage) or arterial (sweeper) out of sight RELOC m from the player
  function spot(kind, px, pz, ctx, seed) {
    const C = [];
    for (const e of ctx.edgesNear(px, pz, RELOC[1])) {
      if ((ctx.ok ? !ctx.ok(e) : !e.kr) || e.dead || e.ys || e.cf || e.L < 60 || !works(kind, e.c)) continue;
      const d = Math.hypot(e.mx - px, e.mz - pz);
      if (d < RELOC[0] || d > RELOC[1] || !ctx.unseen(e.mx, e.mz)) continue;
      C.push(e);
    }
    return C.length ? C[Math.floor(rh(seed, C.length) * C.length)] : null;
  }
  const workSpeed = kind => kind === 'sweeper' ? (plow ? PLOW_V : heat ? SPRAY_V : SV) : GV;
  return {
    // The player's blade and salt disc use the same strips and refill clock.
    clearLane(driver, car, fx, fz, bladeY) {
      if (!paths || !(plow || crewSnow())) return false;
      crewed = true;
      const { x, y, z } = car.pos;
      sweep(driver, x + fx * winterSize.blade, bladeY, z + fz * winterSize.blade);
      salt(x + fx * winterSize.disc, y, z + fz * winterSize.disc);
      return true;
    },
    stats, get plowing() { return plow; },
    // A respawn skips the speed controller for one frame.
    entrySpeed(kind, c, v) { return works(kind, c) ? Math.min(v, workSpeed(kind)) : v; },
    on: kind => (kind === 'garbage' ? onG : onS),
    update(dt, now, px, pz, h, ctx) {
      plow = snowDuty(); heat = !plow && heatDuty(h); onG = inHours(h, GARBAGE_H) && collectDay(); onS = plow || heat || inHours(h, sweepHours());
      frame++;
      if (plow && paths) {
        if (globalThis.__game?.weather?.mode === 'snow') fall += dt;
        sampleIn -= dt;
        if (sampleIn <= 0) {
          sampleTraffic(ctx.agents, px, pz, now);
          sampleIn = .4;
        }
      } else if (crewed &&= crewSnow()) {
        // Keep the player's strips after the city trucks have gone home.
      } else if (runs.length || traffic.size) {
        runs.length = 0;
        traffic.clear();
        paths.fill(0);
        sampleIn = 0;
      }
      if (!plow && winter) retireWinter();
      let ng = 0, ns = 0, nb = 0, nf = 0;
      for (const ag of ctx.agents) {
        const kind = ag.kind === 'garbage' && !ctx.noGarbage ? 'garbage' : ag.kind === 'sweeper' ? 'sweeper' : null; /* 서울은 쓰레기차를 carjack/street-traffic.js가 따로 돌림(ctx.noGarbage) */
        if (plow && kind === 'sweeper') equip(ag);
        if (!kind || !ag.active || !ag.edge || ag.off) continue;
        kind === 'garbage' ? ng++ : ns++;
        ag.ns ||= { kind, gd: GAP[0] + rh(ag.slot, 3) * (GAP[1] - GAP[0]), t: 0 };
        if (kind === 'garbage' && ag.way) continue;
        // on the wrong class of road for 4 s and out of sight: moved to work
        const m = ag.motion;
        ag.ns.t = works(kind, ag.edge.c) ? 0 : ag.ns.t + dt;
        if (ag.ns.t > 4 && ctx.unseen(m[4], m[6]) && m[2] <= 0) {
          const e = spot(kind, px, pz, ctx, ag.slot * 31 + Math.floor(now));
          if (e && ctx.place(ag, e, e.L * 0.2)) { ag.ns = { kind, gd: GAP[0], t: 0 }; stats.moved++; }
        }
        if (kind === 'sweeper' && m[1] > 0.3) stats.swept += m[1] * dt;
        // brushes at the front corners, spinning
        if (kind === 'sweeper' && plow) {
          work(ag,dt,now);
        } else if (kind === 'sweeper' && heat) {
          const F = fans(), fx = m[7], fz = m[8], f = ag.len * 0.5;
          if (nf < F.instanceMatrix.count) { V.set(m[4] + fx * f, m[5], m[6] + fz * f); F.setMatrixAt(nf++, M4.compose(V, Q.setFromAxisAngle(UP, Math.atan2(fx, fz)), S1)); }
        } else if (kind === 'sweeper' && onS) {
          const B = brushes(), fx = m[7], fz = m[8], f = ag.len * 0.5 - 0.35, w = ag.wid * 0.5 - 0.05;
          for (const sd of [-1, 1]) {
            if (nb >= B.instanceMatrix.count) break;
            V.set(m[4] + fx * f - fz * w * sd, m[5] + 0.06, m[6] + fz * f + fx * w * sd);
            B.setMatrixAt(nb++, M4.compose(V, Q.setFromAxisAngle(UP, now * 6 * sd), S1));
          }
        }
      }
      if (runs.length) publish(px,pz);
      stats.garbage = ng; stats.sweepers = ns; stats.plows = plow ? ns : 0; stats.sprays = heat ? ns : 0;
      if (fan) { fan.count = nf; fan.visible = nf > 0; fan.instanceMatrix.needsUpdate = true; }
      if (brush) { brush.count = nb; brush.visible = nb > 0; brush.instanceMatrix.needsUpdate = true; }
    },
    // traffic hooks (src/traffic/index.js), only for an agent with ag.ns
    next(ag, cur, outs) { return pickNext(ag.ns.kind, cur, outs, ag.slot * 7 + (ag.spawnN | 0)); },
    speed(ag, e, s, sp, dt, now) {
      if (ag.way) return sp;
      const r = ag.ns, m = ag.motion;
      if (!works(r.kind, e.c)) {
        // Approach the first working street at collection speed. Allow for
        // the front overhang and speed controller lag (0.12 s, estimated).
        if (ag.nf !== e || !ag.nx || !works(r.kind, ag.nx.c)) return sp;
        const target = workSpeed(r.kind);
        const distance = Math.max(0, e.L - s - ag.len * .5 - m[1] * .12);
        return Math.min(sp, Math.sqrt(target * target + 2 * 2.2 * distance));
      }
      ag.kb = now + 1;
      sp = Math.min(sp, workSpeed(r.kind));
      if (r.kind === 'sweeper') return sp;
      r.gd -= m[1] * dt;
      if (r.gd <= 0 && m[1] > 0.5 && s > 8 && e.L - s > 12) {
        r.gd = GAP[0] + rh(ag.slot, Math.floor(now)) * (GAP[1] - GAP[0]);
        m[2] = STOP[0] + rh(ag.slot + 1, Math.floor(now * 3)) * (STOP[1] - STOP[0]); m[1] = 0; ag.sig = 3; ag.kb = now + m[2] + 2;
        stats.stops++;
        return 0;
      }
      return sp;
    },
    dispose() { retireWinter(); traffic.clear(); runs.length = 0; paths?.fill(0); for (const o of [brush, fan]) if (o) { scene.remove(o); o.geometry.dispose(); o.material.dispose(); } brush = fan = null; },
  };
}
