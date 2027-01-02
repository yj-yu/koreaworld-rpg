import {avoidPalaceProps} from './landmarks/palace-live.js';
import {hallStep} from './hall.js';
import { detectSeoulDistrictStrict } from './districts.js';
import { axes, fmt, ldJ, svJ as svS, pushWalker, walkSupport } from './streamer.js';
import { setThrust } from './suit.js';
import { Mn, Mx, Ma, Mr, Mh, Ms, Mc, Mat, PI } from './player-math.js';

export function createWalking(
  [coll, st, fleet, env, keys, velVec],
  [heightAt, surfaceAt, clampW, getPerson, toLL, toast, onVista],
  { t: T, lsK: LSK },
) {
  const P = st.pos, footing = { bankY: -Infinity };
  let coyoteT = 0;
  let roofStamps = null, hopN = 0, hopY = NaN, hopB = null, hopBest = null, hopDrop = 0, nightStamps = null, roofRecs = null, roofTitles = null;
  const stores = {};
  const ldS = (k, arr) => {
    const v = ldJ(k);
    if (arr) return Array.isArray(v) ? v : [];
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  };
  const loadHop = () => (hopBest ??= +ldJ(LSK[1], 0) || 0);
  const endHop = () => { hopN = hopDrop = 0; hopY = NaN; };

  function recordRoofLanding(roof, terrain) {
    const b = coll.lastRoof; if (b?.ledge) return;
    if (!(hopN && b && hopB && (b.bx ?? b.x0) === (hopB.bx ?? hopB.x0) && (b.bz ?? b.z0) === (hopB.bz ?? hopB.z0))) {
      if (hopY > roof) hopDrop += hopY - roof;
      hopY = roof; hopB = b;
      if (++hopN >= 2) {
        const rec = hopN > loadHop();
        if (rec) { hopBest = hopN; svS(LSK[1], String(hopN)); }
        toast(fmt(T[12], { n: hopN, d: Mr(hopDrop) }) + (rec ? (hopN >= 3 ? T[13] : '') : fmt(T[14], { b: hopBest })));
      }
    }
    const rel = roof - terrain;
    if (rel >= 8) {
      const gu = detectSeoulDistrictStrict(...toLL(P.x, P.z))?.name;
      if (gu) {
        roofStamps ??= ldS(LSK[0]); const { x, z } = P;
        (roofRecs ||= fetch('data/roof-records.json').then(r => (r.ok ? r.json() : {})).catch(() => ({}))).then(rec => {
          const r = rec[gu]; if (!r || Ma(rel - r[0]) > 3 || Mh(x - r[1], z - r[2]) > 40) return;
          const got = (roofTitles ??= ldS(LSK[4])); if (got[gu]) return;
          got[gu] = 1; svS(LSK[4], got); toast(fmt(T[11], { g: gu, h: Mr(r[0]), c: Object.keys(got).length })); onVista();
        });
        const prev = roofStamps[gu] || 0, h = Mr(rel);
        if (h > prev) { roofStamps[gu] = h; svS(LSK[0], roofStamps); toast(fmt(T[prev ? 15 : 16], { g: gu, p: prev, h, c: Object.keys(roofStamps).length })); }
      }
    }
    if (b?.tank || b?.gw) {
      const g = b.gw, K = LSK[g ? 5 : 2], a = (stores[K] ||= ldS(K, 1)), k = Mr(b.x0) + ',' + Mr(b.z0);
      if (!a.includes(k)) { a.push(k); if (a.length > 500) a.shift(); svS(K, a); toast(fmt(T[a.length % 10 ? 19 : 20], { s: T[g ? 17 : 18], n: a.length })); }
    }
    if (env.tod === 'night' && b?.win) {
      let top = 1; for (const l of coll.byChunk.values()) for (const e of l) if (e.win > b.win) { top = 0; break; }
      if (top) {
        const got = (nightStamps ||= ldS(LSK[3], 1)), k = Mr(b.x0) + ',' + Mr(b.z0);
        if (!got.includes(k)) { got.push(k); svS(LSK[3], got); toast(fmt(T[21], { w: b.win, c: got.length })); }
      }
    }
  }

  const getRoofProgress = () => ({ roofs: (roofStamps ??= ldS(LSK[0])), titles: (roofTitles ??= ldS(LSK[4])), hopBest: loadHop(), tankN: (stores[LSK[2]] ||= ldS(LSK[2], 1)).length });

  function updateWalk(dt, guided = false) {
    dt = Mn(.1, Mx(0, Number(dt) || 0)); if (!dt) return;
    if(st.airRide)return;
    const person = getPerson();
    if(st.airBail){st.airBail=false;fleet.deployParachute(person,true);}
    if (fleet.paraOpen) {
      const y0 = P.y;
      if (fleet.updateParachuteMotion(person, keys, dt, velVec)) {
        const roof = coll.roofAt(P.x, P.z, y0), road = coll.roadAt(P.x, P.z, y0 + .6);
        const top = Mx(roof, road, coll.footingAt?.(P, heightAt(P.x, P.z), y0) ?? -Infinity);
        if (top > -Infinity && P.y <= top) {
          P.y = top; st.vy = 0; st.onGround = true; fleet.stowParachute(true); person.position.copy(P);
          if (top === roof) recordRoofLanding(roof, heightAt(P.x, P.z));
        } else if (!fleet.paraOpen) endHop();
        return;
      }
    }
    if (st.seat?.(dt)) return; // 벤치 등에 앉음(public/interact), 움직이면 일어남
    // 사람 속도: 걷기 1.4 m/s(성인 평균 1.34~1.43, Bohannon and Andrews 2011), 달리기 5 m/s(시속 18 km). 예전 4.2와 9는 실제의 3배, 2배였다
    let [fwd, side, run] = guided ? [1,0,false] : axes(keys), sp = st.bike ? (run ? 10.5 : 6.5) : (run ? 5 : 1.4) * (st.walkMul || 1), mv = fwd || side;
    if (st.swim?.(dt, fwd, side, run)) return; // 물에서는 헤엄(public/swim)
    const oldX=P.x,oldZ=P.z, mire = st.mire?.(P.x, P.y, P.z, dt); // the tidal flat underfoot (public/nature/flat-walk.js)
    if (mire) sp *= mire.slow;
    velVec.set(0, 0, 0);
    // 비행에서 뛰어내린 기세: 멈출 때까지 달린다. 지붕 끝에서는 멈춰 선다
    const co = st.coast, cs = co ? Mh(co.x, co.z) : 0;
    if (cs > Mx(1.4, mv ? sp : 0)) {
      P.x += co.x * dt; P.z += co.z * dt; velVec.set(co.x, 0, co.z); st.yaw = Mat(co.x, co.z); st.walkPhase += dt * Mn(cs, 6) * 1.7;
      const k = Mx(0, 1 - dt * 8 / cs), ax = P.x + co.x * .25, az = P.z + co.z * .25; co.x *= k; co.z *= k; mv = run = true;
      if (Mx(coll.roofAt(ax, az, P.y + 1), surfaceAt(ax, az, P.y, 1.2)) < P.y - 1.5) st.coast = null;
    } else if (st.coast = null, mv) {
      const a = st.camYaw + PI - Mat(side, fwd), tx = Ms(a), tz = Mc(a), d = a - st.yaw;
      // A sprint can span two 16 to 17 cm risers in a slow frame. Keep
      // one tread in contact. Leave flat rides, jumps and drops alone.
      if (st.bike && sp * dt > .28 && st.onGround && st.vy <= 0 && !keys.has('Space')) {
        const stride = sp * dt;
        const rise = Ma(surfaceAt(P.x + tx * stride, P.z + tz * stride, P.y, .5) - P.y);
        if (rise > .2 && rise <= .5) sp = .26 / dt;
      }
      P.x += tx * sp * dt; P.z += tz * sp * dt; velVec.set(tx * sp, 0, tz * sp);
      st.yaw += Mat(Ms(d), Mc(d)) * Mn(1, dt * 12); st.walkPhase += dt * sp * 1.7;
    } else st.walkPhase *= .85;
    if(mv)avoidPalaceProps(P);
    const floor=coll.airport?.walk(P,oldX,oldZ,st,toast,dt)??hallStep(P,oldX,oldZ,dt,st,heightAt)??coll.lobbies?.walk(P,oldX,oldZ,dt,st,heightAt,toast)??coll.yard?.walk(P,oldX,oldZ)??coll.stadium?.walk(P,oldX,oldZ);
    const travel = mv ? sp * dt : 0;
    if (floor != null) P.y = floor;
    else pushWalker(coll, st, oldX, oldZ, travel);
    const terrain = heightAt(P.x, P.z), road = coll.roadAt(P.x, P.z, P.y + .85, P.y);
    const deck = Mx(road, surfaceAt(P.x, P.z, P.y, 1.2, footing));
    let roof = P.y > terrain + .5 ? coll.roofAt(P.x, P.z, P.y) : -Infinity;
    // Feet follow the paving, not the block that carries it (at most one riser higher).
    if (roof < deck + .2 && coll.lastRoof?.underDeck) roof = -Infinity;
    const rawG = floor ?? walkSupport(coll, st, oldX, oldZ, travel, deck, roof);
    const g = Number.isFinite(rawG) ? rawG : P.y, wasAir = !st.onGround;
    coyoteT = st.onGround ? .12 : Mx(0, coyoteT - dt);
    if (floor==null && keys.has('Space') && (st.onGround || coyoteT > 0)) {
      st.vy = g === roof && (coll.lastRoof?.tank || coll.lastRoof?.gw) ? 10 : coll.roofAt(P.x, P.z, P.y + 3.6) > P.y + .5 && coll.lastRoof?.ledge ? 12 : 7;
      st.onGround = false; coyoteT = 0;
    }
    // Integrate the jump over the frame. A low frame rate must not take
    // several centimetres off the apex and make the same bin unreachable.
    // Keep the existing full downward step while following sloping ground.
    const pY = P.y; P.y += (st.vy - (st.onGround ? 20 : 10) * dt) * dt; st.vy -= 20 * dt;
    // The head can still rise on the frame when velocity turns negative.
    if (P.y > pY) { const cl = coll.roadCeilAt(P.x, P.z, pY, P.y + 1.7); if (P.y + 1.7 > cl) { P.y = Mx(g, cl - 1.7); st.vy = 0; } }
    // Follow a descending stair or prop while grounded. Only the museum bank
    // (up to 1.872 m/m) gets extra reach based on the distance actually walked.
    const stepDown = mv && st.onGround && st.vy <= 0 && g > terrain &&
      (pY - g <= .20 && (g === deck || floor == null && g > deck && g > roof) ||
       g === deck && g === footing.bankY && pY - g <= Mn(.65, 1.88 * Mh(P.x - oldX, P.z - oldZ)));
    // A car roof can be between us and the ground. The street checks
    // contacts after this step, when the ground may have reset vy.
    const fall = !st.onGround && P.y < pY ? -st.vy : 0;
    if (P.y <= g || stepDown) {
      P.y = g; st.vy = 0; st.onGround = true; coyoteT = .12;
      if (wasAir && g === roof && roof - terrain > 2) recordRoofLanding(roof, terrain);
      if (g !== roof) endHop();
    } else if (st.onGround && st.vy <= 0 && P.y > g + .3) st.onGround = false;
    clampW(P); person.position.copy(P); person.rotation.set(0, st.yaw, 0);
    const u = person.userData, s = Ms(st.walkPhase) * (mv ? (run ? .9 : .6) : 0);
    setThrust(person, st.onGround ? 0 : .25, performance.now() / 1e3);
    u.la.rotation.x = s; u.ra.rotation.x = -s; u.ll.rotation.x = -s * .9; u.rl.rotation.x = s * .9; u.la.rotation.z = u.ra.rotation.z = 0; st.onWalk?.(person, mv, dt, pY, fall);
    if (mire) person.position.y = P.y - mire.sink; // last: others put the body back on the ground
  }

  return { updateWalk, getRoofProgress, get coyoteT() { return coyoteT; } };
}
