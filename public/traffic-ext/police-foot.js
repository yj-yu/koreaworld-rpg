// 걸어서 달아나는 플레이어를 쫓는 경찰관 (건물에 가리지 않으면 wanted.seeR m(1 km)까지 보고, 보는 동안 수배가 식지 않음, 추정) (수배 중, traffic-ext/pursuit.js가 처음 걸어서 수배될 때 받는다. 번들 밖 모듈)
// 순찰차가 플레이어 가까이(wanted.footIn m) 와서 서면 경찰관 둘이 내려 뛰어서 쫓는다. 보이면 곧장, 건물에 가리면 플레이어가 지나간 자리를
//   차례로 밟아 골목, 계단, 광장 어디든 따라간다. 삼단봉을 들고 멈추라고 경고하고, 3초 가만히 서 있으면 다가가(1.1 m) 붙잡고 제압한다(subdue.js: 따르기, 뿌리치기, 바닥에 눕히기).
//   달아나거나 주먹을 쓰면 삼단봉으로 친다(police-standoff.js). 경찰특공대는 경고 없이 바로 때려눕힌다. 경찰관도 플레이어의 주먹(life/fight.js)에 맞아 비틀거리고 쓰러진다.
//   따르거나 제압된 채 3초가 지나면 체포된다(street-life.js wanted.tick). 뿌리치면 경찰관이 밀려나 잠깐 비틀거린다.
// ★ wanted.taser 이상이거나 이미 뿌리친 사람에게는: 말로 경고한 뒤 보이는 2.5 ~ 7 m 안에서 테이저건을 쏜다. 맞으면 5초 동안 움직이지 못한다(전극 두 가닥, 한 번 쏘면 5초 주기).
//   사거리, 명중 확률(70 %), 재장전 6초는 추정.
// 플레이어 차에 치이면 날아가 쓰러지고(street-contact.js strikePerson) 수배가 오른다. 체력이 바닥나면(life/casualties.js) 구급대원이 올 때까지 누워 있다.
// 플레이어가 다시 차를 타거나 수배가 풀리면 자기 순찰차로 돌아가 타고, 그 차는 다시 쫓는다.
// 경찰관 몸은 거리 시민과 같은 아바타에 근무복 색을 입힌다(npc/citizen-double.js, 끌려 나온 순찰차 운전자, 검문 경찰관과 같은 사람).
// ★4부터 나오는 경찰특공대 장갑차에서는 검은 전투복 대원이 넷(저사양 둘) 내린다. 소총은 메기만 하고 쏘지 않는다. 한꺼번에 밖에 있는
//   사람은 CROWD 명까지라 특공대가 나올 단계에는 순찰차 한 대만 내린다(인원은 추정).
//   아바타를 못 받을 때만 저폴리 기본형(몸통, 머리, 모자, 팔다리, 한 사람에 5번 그림)으로 대신한다. 근무복 색은 추정.
import { drivingBody, touch, strikePerson } from './street-contact.js';
import { createSubdue, panel } from './subdue.js';
import { createStandoff, RULE } from './police-standoff.js';
import { LAND, LENGTH } from '../people/fight-moves.js';
import { noWall } from '../life/blow.js';
import { sayAt } from '../npc/speech-bubble.js';
import { casualties as CA, harmOf, feetOf, STREET } from '../life/casualties.js';
import { loadCitizen, releaseCitizen, keepDoing, POLICE_TOP, SWAT_TOP } from '../npc/citizen-double.js';

const { sin, cos, atan2, hypot, min, max, abs, random, floor } = Math;
const CROWD = 6, RUN = 5.6, WALK = 1.6, REACH = 1.1, TRAIL = 400;
const STUNNED = { do: 'pinned', still: true, lie: true, arg: { k: 0, c: 0, jolt: 1 } };
const spent = ag => !!ag.flung || ag.condition === 0; // 터졌거나 경찰관이 튕겨 나온 차: 안에 아무도 없다(road-effects.js)
const WARN = 1.4; // 테이저건을 겨누고 경고한 뒤 쏘기까지(초)

export function createPoliceFoot({ THREE, scene, heightAt, coll, cops, T, lifeText, onToast, WS, unseen, lowSpec }) {
  const G = () => globalThis.__game || {};
  const surf = (x, z, y) => { const s = G().surfaceAt; return s ? s(x, z, y + 0.6, 1.2) : heightAt(x, z); };
  const officers = [], tX = new Float64Array(TRAIL), tY = new Float64Array(TRAIL), tZ = new Float64Array(TRAIL), probe = { x: 0, z: 0 };
  let fell = 0, blastN = CA.blasts.at(-1)?.n || 0, tn = 0, lx = NaN, lz = NaN, said = 0, swSaid = 0, hold = null, guard = null, near = false, tazT = 0, stunT = 0, wire = null, wireO = null, wireT = 0, tilt = 0, taser = false;
  let warnT = -1;
  const SU = createSubdue({ T, lifeText, onToast, coll }), SO = createStandoff({ lifeText, onToast, panel, say: m => tell(m, nearest()) });
  // 경찰관이 한 말은 그 사람 머리 위에. 보이지 않으면 위쪽 한 줄로
  function tell(m, o) { sayAt(m, () => o && officers.includes(o) ? { x: o.x, y: o.y + 2, z: o.z } : null, onToast, 'must', o); }
  function nearest() { const p = G().st?.pos; let best = null, d = Infinity; for (const o of officers) if (p && o.see && !o.down) { const q = hypot(p.x - o.x, p.z - o.z); if (q < d) { d = q; best = o; } } return best; }
  let melee = false, gapT = 0, assaults = 0; // 다음 사람이 칠 때까지, 이번 추격에서 경찰관을 때린 횟수
  const fight = () => globalThis.__koopFight;
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
  const bodies = [], swatParts = [], own = [mat];

  // ---- 몸: 원시 도형을 색을 칠해 한 형상으로 ----
  function merge(list) {
    let n = 0; const gs = [];
    for (const [g, hex, x, y, z] of list) { const q = (g.index ? g.toNonIndexed() : g).translate(x, y, z); gs.push([q, new THREE.Color(hex)]); n += q.attributes.position.count; }
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3);
    let o = 0;
    for (const [q, c] of gs) {
      const p = q.attributes.position, nm = q.attributes.normal;
      for (let i = 0; i < p.count; i++, o++) { P[o * 3] = p.getX(i); P[o * 3 + 1] = p.getY(i); P[o * 3 + 2] = p.getZ(i); N[o * 3] = nm.getX(i); N[o * 3 + 1] = nm.getY(i); N[o * 3 + 2] = nm.getZ(i); C[o * 3] = c.r; C[o * 3 + 1] = c.g; C[o * 3 + 2] = c.b; }
      q.dispose();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    g.computeBoundingSphere(); own.push(g); return g;
  }
  const SKIN = 0xe0b896;
  function geos(swat) {
    const parts = swat ? swatParts : bodies; if (parts.length) return parts;
    const [NAVY, DARK, VEST, BLACK] = swat ? [0x17181b, 0x121316, 0x101114, 0x0f1012] : [0x1c2740, 0x161d2e, 0xc6e83a, 0x15161a];
    const Cy = (a, b, h, s) => new THREE.CylinderGeometry(a, b, h, s), Sp = (r) => new THREE.SphereGeometry(r, 8, 6), Bx = (a, b, c) => new THREE.BoxGeometry(a, b, c);
    parts.push(merge([[Cy(0.19, 0.17, 0.62, 8), NAVY, 0, 1.17, 0], [Cy(0.205, 0.19, 0.44, 8), VEST, 0, 1.22, 0], [Bx(0.24, 0.05, 0.02), 0xeef2f5, 0, 1.3, -0.2],
      [Cy(0.18, 0.18, 0.06, 8), BLACK, 0, 0.88, 0], [Sp(0.115), SKIN, 0, 1.6, 0], [Cy(0.125, 0.13, 0.09, 10), DARK, 0, 1.71, 0], [Bx(0.2, 0.015, 0.1), BLACK, 0, 1.665, 0.12]]));
    parts.push(merge([[Cy(0.055, 0.048, 0.52, 6), NAVY, 0, -0.26, 0], [Sp(0.05), SKIN, 0, -0.55, 0]]));
    parts.push(merge([[Cy(0.075, 0.062, 0.8, 6), DARK, 0, -0.4, 0], [Bx(0.11, 0.07, 0.24), BLACK, 0, -0.82, 0.04]]));
    return parts;
  }
  // 대신할 몸(아바타 관리자가 없는 시험에서만)
  function plainBody(g, lim, swat) {
    const [body, arm, leg] = geos(swat);
    const b = new THREE.Mesh(body, mat); b.castShadow = true; g.add(b);
    for (const [geo, x, y] of [[arm, -0.25, 1.42], [arm, 0.25, 1.42], [leg, -0.1, 0.86], [leg, 0.1, 0.86]]) {
      const p = new THREE.Group(), m = new THREE.Mesh(geo, mat); m.castShadow = true; p.add(m); p.position.set(x, y, 0); g.add(p); lim.push(p);
    }
  }
  function makeOfficer(id, swat) {
    const g = new THREE.Group(), lim = [], n = { o: g, keep: true, own: true, pose: { gesture: 'none', yaw: 0 } };
    g.name = 'police-officer'; scene.add(g);
    const o = { g, lim, n, path: new Float32Array(TRAIL * 2), head: 0, tail: 0, returnMode: '' };
    if (!G().avatar?.makeDouble && !G().ensureAvatar) plainBody(g, lim, swat); // 아바타 관리자가 없는 판(시험, 저사양 대체)
    else loadCitizen(n, id, swat ? SWAT_TOP : POLICE_TOP); // 늦으면 받는 대로 나타난다. 인형을 대신 세우지 않는다
    return o;
  }

  // ---- 보이는가(건물에 가리지 않는가): 2.5 m 간격으로 건물 밀어내기 탐침 ----
  function los(x0, z0, x1, z1, y) {
    if (!coll?.push) return true;
    const d = hypot(x1 - x0, z1 - z0), n = min(60, floor(d / 2.5));
    for (let i = 1; i < n; i++) { probe.x = x0 + (x1 - x0) * i / n; probe.z = z0 + (z1 - z0) * i / n; if (coll.push(probe, 0.25, y + 0.8)) return false; }
    return true;
  }
  const at = k => k % TRAIL;
  function nearestTrail(x, z) {
    let bk = tn - 1, bd = Infinity;
    for (let k = max(0, tn - 80); k < tn; k++) { const d = (tX[at(k)] - x) ** 2 + (tZ[at(k)] - z) ** 2; if (d < bd) { bd = d; bk = k; } }
    return bk;
  }

  // 직선 복귀 도중 추격을 다시 시작하면 이미 돌아온 구간을 뺀다.
  // 높은 벽에 막혀 되짚을 때는 벽의 이쪽에서 가장 가까운 자기 발자국을 고른다.
  function trimPath(o, x, z, nx = 0, nz = 0) {
    let end = o.tail, best = Infinity;
    for (let k = o.tail - 1; k >= o.head; k--) {
      const i = at(k) * 2, dx = o.path[i] - x, dz = o.path[i + 1] - z, d = dx * dx + dz * dz;
      if (d < best && dx * nx + dz * nz >= 0) { best = d; end = k + 1; }
    }
    o.tail = end;
  }

  // n: 이미 차 밖에 선 경찰관(차를 세운 사람에게 다가온 이, carjack.js). 그 몸 그대로 첫 사람이 된다
  function dismount(ag, px, pz, n = null) {
    const m = ag.motion, fx = m[7], fz = m[8], w = (ag.wid || 1.9) / 2 + 0.55;
    ag.ofc = []; ag.pk = [m[4], m[6]]; m[1] = 0; m[2] = 1e6;
    const swat = ag.kind === 'swat'; globalThis.__koopSfx?.cue?.('door_open', .45, m[4], m[6]); globalThis.__koopSfx?.cue?.('door_close', .45, m[4], m[6], { delay: 1.1 });
    for (let i = 0; i < (swat && !lowSpec ? 4 : 2); i++) {
      const s = i % 2 ? -1 : 1, back = 0.4 + (i >> 1) * 1.3; // 특공대 뒷사람은 발판을 따라 뒤쪽에 내린다
      const o = !i && n ? { g: n.o, lim: [], n, path: new Float32Array(TRAIL * 2), head: 0, tail: 0, returnMode: '' } : makeOfficer((swat ? 'swat-foot-' : 'police-foot-') + ag.slot + (s > 0 ? 'r' : 'l') + (i > 1 ? '2' : ''), swat);
      Object.assign(o, { swat, beat: random() * .5, blow: 0, x: m[4] + fz * w * s - fx * back, z: m[6] - fx * w * s - fz * back, y: m[5], yaw: atan2(px - m[4], pz - m[6]), v: 0, ph: random() * 6, car: ag, k: tn - 1, see: false, losT: 0, tz: T() + 1 + random(), down: null, out: 0 });
      if (!i && n) { const p = n.o.position; o.x = p.x; o.y = p.y; o.z = p.z; o.yaw = n.o.rotation.y; n.o.name = 'police-officer'; n.pose = { gesture: 'none', yaw: o.yaw }; }
      ag.ofc.push(o); officers.push(o);
    }
    if (swat) { if (!swSaid) { swSaid = 1; onToast?.(lifeText('swatFoot')); } }
    else if (!said) { said = 1; onToast?.(lifeText('foot')); }
  }
  // 크게 다친 경찰관: 치료받으면 일어나 제 차로 돌아가고, 병원으로 실려 가면 사라진다
  function collapse(o) {
    o.down.hurt = true;
    o.ca = CA.collapse({ who: 'officer', key: o.key, pos: o, feet: () => !o.n.d?.acts, // 실제 시민 몸은 허리를 축으로 눕는다
      onUp: () => { o.ca = null; if (o.down) { o.down.hurt = false; o.down.t = 3.6; } }, onAway: () => { o.ca = null; o.away = true; } });
  }
  function remove(o) {
    if (o.ca) { o.ca = null; CA.drop(o.key); }
    o.g.removeFromParent(); releaseCitizen(o.n); officers.splice(officers.indexOf(o), 1);
    const ag = o.car, list = ag.ofc;
    if (list) { list.splice(list.indexOf(o), 1); if (!list.length) { ag.ofc = null; if (ag.motion[2] > 1e5) ag.motion[2] = 0.05; } }
    if (wireO === o) wireO = null;
  }
  // 테이저 전극 두 가닥(쏜 사람 손에서 플레이어 몸으로)
  function wires(o, x, y, z, t) {
    if (!wire) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3));
      const lm = new THREE.LineBasicMaterial({ color: 0xd8dde6, transparent: true, opacity: 0.85 });
      wire = new THREE.LineSegments(g, lm); wire.frustumCulled = false; own.push(g, lm); scene.add(wire);
    }
    wireO = o; wireT = t; wire.userData.p = [x, y, z]; wire.visible = true;
  }
  // 실제 시민 몸의 손: 붙잡으면 두 팔을 잡고, 쏘기 전후에는 두 손으로 겨눈다
  function act(o, chase, dP, now, px, py, pz) {
    if (!o.n.d?.acts) return;
    const aims = wireO === o && wireT > 0 || chase && taser && !o.swat && !melee && SO.mode === 'resist' && o.see && dP > 2.5 && dP < 8 && o.tz - now < 0.6 && stunT <= 0;
    if (o.shove && o.shove.t < .6) return void keepDoing(o.n, 'hit');
    if (o.blow) return void keepDoing(o.n, 'baton_swing');
    if (hold === o && SU.phase === 'down' && SU.k > .5) { // 곁에 무릎을 꿇고 허리와 손목을 누른다
      const [dx, dz] = [px - o.x, pz - o.z], s = sin(o.yaw), c = cos(o.yaw), k = 1 / (o.n.d.body?.size || 1);
      keepDoing(o.n, 'tend', { arg: { p: [(dx * c - dz * s) * k, (py - o.y + .24) * k, (dx * s + dz * c) * k] } });
    } else if (hold === o) {
      const dx = px - o.x, dz = pz - o.z, s = sin(o.yaw), c = cos(o.yaw), k = 1 / (o.n.d.body?.size || 1);
      keepDoing(o.n, 'restrain', { arg: { p: [(dx * c - dz * s) * k, (py - o.y + 1.22) * k, (dx * s + dz * c) * k] } });
    } else keepDoing(o.n, aims ? 'aim' : !chase || SU.phase || !o.see || dP > 14 || CA.of('player') ? null : SO.mode === 'resist' ? 'baton_ready' : SO.mode ? 'baton_warn' : null);
  }
  function wireFrame(dt, px, py, pz) {
    if (!wire?.visible) return;
    if ((wireT -= dt) <= 0 || !wireO) { wire.visible = false; return; }
    const o = wireO, a = wire.geometry.attributes.position, f = o.n.d?.acts ? 0.72 : 0.35, r = o.n.d?.acts ? 0 : 0.2, hx = o.x + sin(o.yaw) * f + cos(o.yaw) * r, hz = o.z + cos(o.yaw) * f - sin(o.yaw) * r, hy = o.y + (o.n.d?.acts ? 1.42 : 1.15);
    const [tx, ty, tz] = stunT > 0 ? [px, py, pz] : wire.userData.p;
    a.setXYZ(0, hx, hy, hz); a.setXYZ(1, tx, ty + 0.9, tz); a.setXYZ(2, hx, hy - 0.05, hz); a.setXYZ(3, tx + 0.1, ty + 0.45, tz); a.needsUpdate = true;
  }

  // 엎드린 사람 곁(허리 옆)의 가까운 쪽
  function beside(o, px, pz, off = .58, turn = 1) {
    const y = G().st?.yaw || 0, s = ((o.x - px) * cos(y) - (o.z - pz) * sin(y) < 0 ? -1 : 1) * turn;
    return [px + cos(y) * s * off, pz - sin(y) * s * off];
  }
  function frame(dt, px, py, pz, lvl, car) {
    if (!dt) return;
    const g = G(), st = g.st, W = g.traffic?.wanted, onFoot = !car && st?.mode !== 'fly';
    // 플레이어가 지나간 자리(1.2 m마다)
    if (onFoot && !(hypot(px - lx, pz - lz) < 1.2)) { tX[at(tn)] = px; tY[at(tn)] = py; tZ[at(tn)] = pz; tn++; lx = px; lz = pz; }
    if (!lvl) { said = swSaid = assaults = 0; warnT = -1; } if (gapT > 0) gapT -= dt;
    // 순찰차가 걸어가는 플레이어 곁에 서면 내린다(★1 한 대, ★2 두 대, ★3부터 세 대. 특공대가 나오는 단계는 순찰차 한 대와 장갑차 한 대)
    if (lvl && onFoot) {
      let out = 0, van = 0; for (const a of cops) if (a.ofc) { if (a.kind === 'swat') van++; else out++; }
      const swatOn = !!(lowSpec ? WS.swatLow : WS.swat)?.[lvl], cars = swatOn ? 1 : min(3, lvl);
      for (const a of cops) {
        const m = a.motion, swat = a.kind === 'swat';
        if (swat ? van : out >= cars) continue;
        if (officers.length + (swat && !lowSpec ? 4 : 2) > CROWD) continue;
        if (a.ofc || !a.fr || !a.active || !a.pursuit || a.skid || spent(a) || m[1] > 0.6 || abs(m[5] - py) > 2.5 || hypot(m[4] - px, m[6] - pz) > (WS.footIn ?? 28)) continue;
        dismount(a, px, pz); if (swat) van++; else out++;
      }
    }
    // 차에 치임: 플레이어가 모는 승용차, 버스, 이륜차
    const sp = car && g.fleet?.currentSpec, PC = sp && /car|bus|moto/.test(sp.kind || 'car') && hypot(car.speed || 0, car.kickX || 0, car.kickZ || 0) > 1.2 ? drivingBody(car, { length: +sp.length || 4.6, width: +sp.width || 1.85, mass: +sp.mass || 1.5 }) : null;
    const bound = !!st?.seat || !!st?.bike || !!st?.stay, freed = SU.broke;
    const kept = hold, stood = guard; let helpers = 0; hold = guard = null; near = false;
    const now = T(), lies = onFoot && !!CA.of('player'); taser = (lvl >= (WS.taser ?? 3) || SU.broke > 0) && !lies && !SU.phase; // 쓰러진 사람은 붙잡지 않고 곁을 지킨다
    melee = SO.mode === 'resist' && officers.some(o => !o.down && !o.shove && hypot(px - o.x, pz - o.z) < 2.3); // 동료가 맞붙어 있으면 테이저건을 쏘지 않는다
    const top = CA.blasts.at(-1)?.n || 0, blown = top > blastN && CA.blasts.filter(b => b.n > blastN); blastN = top;
    if (stunT > 0) stunT -= dt;
    for (let i = officers.length - 1; i >= 0; i--) {
      const o = officers[i], ag = o.car, cm = ag.motion;
      // 아바타를 받는 동안은 아직 차 안에 있다(문 옆에서 받은 뒤에 내린다). 못 받으면 대신할 몸으로 내린다
      if (!o.n.d && !o.lim.length) continue;
      if (PC && !o.down) {
        const hit = touch(PC, o, 0.32, dt);
        if (hit && hit.speed > 2.2) {
          const k = strikePerson(car, PC, hit);
          o.down = { vx: k.vx, vy: k.vy, vz: k.vz, spin: k.spin, t: 0, hurt: false };
          if (CA.hurt(o.key ??= 'foot' + ++fell, harmOf(hit.speed, 40, STREET)) <= 0) collapse(o);
          W?.add?.(hit.speed > 9 ? 2 : 1, lifeText('rCop'));
        }
      }
      if (blown && !o.down) for (const b of blown) {
        const h = CA.blastHarm(b, o), d = hypot(o.x - b.x, o.z - b.z) || 1;
        if (!h || o.down) continue;
        o.down = { vx: (o.x - b.x) / d * h / 20, vy: h / 30, vz: (o.z - b.z) / d * h / 20, spin: 2, t: 0, hurt: false };
        if (CA.hurt(o.key ??= 'foot' + ++fell, h) <= 0) collapse(o);
      }
      if (o.away) { remove(o); continue; }
      if (o.down) {
        o.blow = 0;
        const d = o.down, bed = o.ca?.bed && (o.n.d?.acts ? o.ca.bed : feetOf(o.ca.bed)); d.t += dt;
        if (bed) { o.x = bed.x; o.y = bed.y; o.z = bed.z; o.yaw = bed.yaw; d.vx = d.vy = d.vz = d.spin = 0; }
        else if (d.vy || o.y > surf(o.x, o.z, o.y) + 0.02) {
          o.x += d.vx * dt; o.z += d.vz * dt; d.vy -= 9.8 * dt; o.y += d.vy * dt;
          const gy = surf(o.x, o.z, o.y + 1); if (o.y <= gy) { o.y = gy; d.vy = 0; d.vx *= 0.4; d.vz *= 0.4; }
        } else { d.vx *= 0.9; d.vz *= 0.9; }
        // 실제 시민 몸은 쓰러지고 일어나는 동작이 따로 있어 몸통째 눕히지 않는다
        const falls = keepDoing(o.n, o.ca?.bed ? 'on_stretcher' : d.hurt || d.t < 3.6 ? 'knocked_down' : null);
        o.g.position.set(o.x, o.y + (falls ? 0 : o.n.d ? 0.11 : 0.25), o.z); o.g.rotation.set(falls ? 0 : -min(1.5, d.t * 4 + 0.6), o.yaw + d.spin * min(0.6, d.t), 0, 'YXZ');
        if (o.n.d) { o.n.pose.yaw = o.yaw; o.n.pose.knock = 0; o.n.d.step(dt, 0, undefined, o.n.pose); }
        if (!d.hurt && d.t > 4.5) { o.down = null; if (falls) o.yaw += d.spin * 0.6; o.g.rotation.set(0, o.yaw, 0); }
        else if (d.hurt && hypot(px - o.x, pz - o.z) > 200) remove(o);
        continue;
      }
      const carOk = ag.active && ag.pk && hypot(cm[4] - ag.pk[0], cm[6] - ag.pk[1]) < 4;
      const chase = lvl && onFoot && ag.pursuit;
      let gx, gz, spd = RUN, dP = hypot(px - o.x, pz - o.z);
      if (chase) {
        // 플레이어가 돌아간 뒤에도 이 경찰관이 직접 통과한 길은 남긴다(1.5 m마다).
        if (o.returnMode === 'direct') trimPath(o, o.x, o.z);
        o.returnMode = '';
        const i = at(o.tail - 1) * 2;
        if (o.head === o.tail || (o.x - o.path[i]) ** 2 + (o.z - o.path[i + 1]) ** 2 >= 2.25) {
          const j = at(o.tail++) * 2;
          o.path[j] = o.x; o.path[j + 1] = o.z;
          o.head = max(o.head, o.tail - TRAIL);
        }
        if ((o.losT -= dt) <= 0) {
          o.losT = 0.25;
          const s = dP < (WS.seeR ?? 1000) && abs(py - o.y) < 3 && los(o.x, o.z, px, pz, o.y);
          if (!s && o.see) o.k = nearestTrail(o.x, o.z);
          o.see = s; if (s) o.k = tn - 1;
        }
        if (o.see || tn - o.k >= TRAIL || o.k >= tn) { gx = px; gz = pz; }
        else {
          while (o.k < tn - 1 && hypot(tX[at(o.k)] - o.x, tZ[at(o.k)] - o.z) < 1.3) o.k++;
          gx = tX[at(o.k)]; gz = tZ[at(o.k)];
        }
        if (o.see || dP < 30) near = true;
        if (dP < 60) globalThis.__koopStreetEvents?.post('chase', px, pz, { y: py, who: 'police-foot' }); // public/npc/street-events.js
        if (o.beat > 0) o.beat -= dt;
        if (lies) { // 곁에 서면 그 자리에서 체포된 것으로 친다(custody-ambulance.js). 특공대는 순찰차 경찰관에게 넘긴다
          o.blow = 0; spd = min(RUN, max(0, dP - 2) * 2); if (dP < 3.4 && abs(py - o.y) < 1.5 && (ag.kind === 'police' || !cops.some(a => a.ofc?.length && a.kind === 'police')) && (!guard || o === stood)) guard = o;
        }
        else if (o.shove) { // 밀려나 비틀거린다
          const v = o.shove; v.t += dt; spd = 0; o.v = 0;
          if (v.t < .45) { const k = v.k ?? 2.4; probe.x = o.x + v.x * dt * k; probe.z = o.z + v.z * dt * k; coll?.push?.(probe, 0.32, o.y + 0.5); o.x = probe.x; o.z = probe.z; }
          if (v.t > (v.len ?? 1.6)) o.shove = null;
        } else if (dP < (kept === o ? 1.7 : REACH) && abs(py - o.y) < 1.5 && !SU.free && !globalThis.__koopRoomHelp?.inside && (SO.mode === 'yield' || SU.phase || stunT > 0 || kept === o || SO.mode === 'resist' && bound)) { // 붙잡을 팔이 닿게 다가선다. 이미 잡은 사람은 놓지 않는다
          if (!hold || kept === o) hold = o; helpers++; W?.pin?.(0.4); spd = hold === o && o.n.d?.acts && dP > 0.68 ? 0.8 : 0;
        }
        else if (SO.mode === 'resist' && !SU.phase && stunT <= 0) { // 삼단봉: 팔이 닿는 데까지 다가가 친다
          if (o.blow) {
            o.blow += dt; spd = o.struck ? 0 : min(RUN, max(0, dP - .95) * 6); // 치면서 한 걸음 따라붙는다
            if (!o.struck && o.blow >= LAND.baton_swing) { o.struck = true; if (dP < RULE.land && abs(py - o.y) < 1.2 && noWall(o, { x: px, z: pz }, o.y, 1.25, coll)) { fight()?.hurt((o.swat ? RULE.swat : RULE.harm) * (.85 + random() * .3), (px - o.x) / (dP || 1), (pz - o.z) / (dP || 1), { from: o.swat ? '' : 'police' }); globalThis.__koopStreetEvents?.post('shock', px, pz, { y: py }); } }
            if (o.blow >= LENGTH.baton_swing) o.blow = 0;
          } else if (dP < RULE.reach && abs(py - o.y) < 1.2) {
            spd = dP < 1 ? 0 : 1.2;
            if (o.see && !(o.beat > 0) && gapT <= 0 && !bound && SO.beats(o.swat) && fight()) { o.blow = 1e-3; o.struck = false; gapT = RULE.gap; o.beat = RULE.beat[0] + random() * (RULE.beat[1] - RULE.beat[0]); }
          }
        } else if (SO.mode === 'warn' && o.see && !SU.phase && stunT <= 0) spd = min(RUN, max(0, dP - 2.3) * 2.2); // 두 걸음 앞에서 멈추라고 한다
        else if (dP < 0.9) spd = 0;
        // 테이저건: 보이는 2.5 ~ 7 m
        if (taser && !o.swat && SO.mode === 'resist' && o.see && dP > 2.5 && dP < 9 && warnT < 0) { warnT = now; tell(lifeText('taserWarn'), o); }
        if (taser && !o.swat && SO.mode === 'resist' && warnT >= 0 && now - warnT > WARN && !melee && o.see && dP > 2.5 && dP < 7 && o.tz < now && tazT < now && stunT <= 0 && !hold) {
          o.tz = now + 6; tazT = now + 1.5; o.stand = now + 1.2;
          globalThis.__koopStreetEvents?.post('shock', px, pz, { y: py });
          if (random() < 0.7) { stunT = 5; W?.pin?.(5); wires(o, px, py, pz, 5); onToast?.(lifeText('tased')); globalThis.__koopSfx?.impact?.('person', 3, px, pz); }
          else wires(o, px + (random() - 0.5) * 3, py - 0.9, pz + (random() - 0.5) * 3, 0.6);
          globalThis.__koopSfx?.cue?.('taser', .55, o.x, o.z, { late: true }); o.v = 0;
        }
        if (o.stand > now && o.n.d?.acts) spd = 0; // 쏜 사람은 잠깐 선 채로 겨눈다
      } else if (carOk) {
        // 긴 추격 뒤 멀리 주차한 순찰차까지 뛰어간다. 수배가 풀리면
        // 마지막 8 m는 걷도록 차에 가까워지면서 속도를 줄인다.
        gx = cm[4]; gz = cm[6];
        const distance = hypot(gx - o.x, gz - o.z);
        if (distance < (ag.wid || 1.9) / 2 + 0.9) { remove(o); continue; }
        spd = lvl ? RUN : min(RUN, WALK * 1.5 + max(0, distance - 8) * .4);
        o.returnMode ||= 'direct';
        while (o.returnMode === 'path' && o.tail > o.head) {
          const i = at(o.tail - 1) * 2, x = o.path[i], z = o.path[i + 1];
          if ((x - o.x) ** 2 + (z - o.z) ** 2 > 1.44) { gx = x; gz = z; break; }
          o.tail--;
        }
      } else {
        // 탈 차가 없으면 걸어서 물러나고 보이지 않을 때 사라진다
        gx = o.x + sin(o.yaw) * 10; gz = o.z + cos(o.yaw) * 10; spd = WALK;
        if ((o.out += dt) > 40 || o.out > 4 && dP > 40 && unseen(o.x, o.z, px, pz)) { remove(o); continue; }
      }
      // 걷고 뛰기(가속 8 m/s², 건물과 다른 경찰관은 밀어낸다)
      if (chase && SU.phase === 'down' && dP < 2.2) { [gx, gz] = hold === o || !kept ? beside(o, px, pz) : beside(kept, px, pz, 1.05, -1); spd = 1.6; } // 거드는 사람은 반대쪽에 물러선다
      const dx = gx - o.x, dz = gz - o.z, dl = hypot(dx, dz), to = (dl < 0.3 && SU.phase || chase && o.see && dP < 3 && SO.mode && !lies) ? atan2(px - o.x, pz - o.z) : atan2(dx, dz);
      if (dl > 0.05 || SU.phase) { let dy = to - o.yaw; dy = atan2(sin(dy), cos(dy)); o.yaw += dy * min(1, dt * 10); }
      const vt = dl < 0.3 ? 0 : spd;
      o.v += max(-12 * dt, min(8 * dt, vt - o.v));
      probe.x = o.x + sin(o.yaw) * o.v * dt; probe.z = o.z + cos(o.yaw) * o.v * dt;
      if (chase) { const ex = probe.x - px, ez = probe.z - pz, e = hypot(ex, ez), near = SO.mode === 'resist' && !SU.phase && !lies && hold !== o ? min(.95, e + 1.5 * dt) : .62; if (e < near && e > 1e-3 && !SU.k) { probe.x = px + ex / e * max(near, .62); probe.z = pz + ez / e * max(near, .62); } } // 때리는 동안은 팔 하나 거리로 물러선다
      for (const q of officers) if (q !== o && !q.down) { const ex = probe.x - q.x, ez = probe.z - q.z, e = hypot(ex, ez); if (e < 0.7 && e > 1e-3) { probe.x += ex / e * (0.7 - e) * 0.5; probe.z += ez / e * (0.7 - e) * 0.5; } }
      // 낮은 턱, 화단, 동상 받침, 난간(1.9 m 아래)은 넘어간다: 허리 높이에서 막히고 머리 위 높이에서 막히지 않으면 그 높이를 딛는다
      const fx = probe.x, fz = probe.z;
      let up = 0;
      if (coll?.push?.(probe, 0.32, o.y + 0.5)) {
        const bx = probe.x, bz = probe.z; probe.x = fx; probe.z = fz;
        if (!coll.push(probe, 0.32, o.y + 1.9) && hypot(fx - o.x, fz - o.z) > 1e-3) up = 1; else {
          probe.x = bx; probe.z = bz;
          if (!chase && carOk && o.returnMode === 'direct') {
            trimPath(o, bx, bz, bx - fx, bz - fz);
            o.returnMode = 'path';
          }
        }
      }
      o.x = probe.x; o.z = probe.z;
      const gy = surf(o.x, o.z, o.y + (up ? 1.9 : 0)); o.y += abs(gy - o.y) < (up ? 2 : 1.4) ? (gy - o.y) * min(1, dt * (up ? 6 : 14)) : 0;
      // 팔다리 흔들기
      o.ph += o.v * dt * 1.9;
      const s = sin(o.ph) * min(1, o.v / 3) * 0.75, aim = hold === o ? -1.2 : 0;
      if (o.lim.length) { o.lim[0].rotation.x = s + aim; o.lim[1].rotation.x = -s + aim; o.lim[2].rotation.x = -s; o.lim[3].rotation.x = s; }
      o.g.position.set(o.x, o.y + (o.n.d ? 0 : abs(sin(o.ph)) * 0.04 * min(1, o.v / 3)), o.z); o.g.rotation.set(0, o.yaw, 0);
      act(o, chase, dP, now, px, py, pz);
      // 아바타: 걷고 뛰는 동작은 속도로, 붙잡은 동안은 두 팔을 뻗는다(검문 경찰관, 끌려 나온 운전자와 같은 자세 표)
      if (o.n.d) { o.n.pose.yaw = o.yaw; o.n.pose.knock = hold === o ? 0.5 + 0.5 * sin(now * 9) : 0; o.n.d.step(dt, o.v, undefined, o.n.pose); }
    }
    // 제압: 따르기, 몸싸움, 바닥 (subdue.js)
    if (SU.step(dt, { hold, helpers: max(0, helpers - 1), lvl: onFoot ? lvl : 0, tased: stunT > 0, able: !bound && st?.onGround !== false, px, py, pz }) === 'free') {
      for (const o of officers) { const dx = o.x - px, dz = o.z - pz, d = hypot(dx, dz); if (!o.down && d < 2.1) o.shove = { x: dx / (d || 1), z: dz / (d || 1), t: 0 }; }
      hold = null; globalThis.__koopStreetEvents?.post('shock', px, pz, { y: py }); globalThis.__koopSfx?.impact?.('person', 2.5, px, pz);
      if (SU.broke === 1) W?.add?.(1, lifeText('rObstruct'));
    }
    if (SU.phase === 'down') stunT = 0;
    { // 경고, 붙잡기, 삼단봉 가운데 무엇인가
      let close = Infinity, special = false; for (const o of officers) if (o.see && !o.down) { const d = hypot(px - o.x, pz - o.z); close = min(close, d); if (o.swat && d < 14) special = true; }
      const V = g.velVec; SO.step(dt, { lvl: onFoot ? lvl : 0, near: close, swat: special, pace: stunT > 0 || !V ? 0 : hypot(V.x, V.z), struck: fight()?.since ?? Infinity, held: !!SU.phase, freed: SU.broke > freed, able: !bound && stunT <= 0, down: lies });
    }
    // 수배가 풀리거나 순찰차가 사라졌는데 남은 경찰관 없는 표시 정리
    for (const a of cops) if (a.ofc && !a.ofc.length) { a.ofc = null; if (a.motion[2] > 1e5) a.motion[2] = 0.05; }
    wireFrame(dt, px, py, pz);
    // 테이저에 맞은 동안 몸이 굳어 넘어진다
    const pe = scene.getObjectByName?.('player');
    const down = SU.phase === 'down', want = (stunT > 0 || down) && onFoot ? 1 : 0;
    tilt += (want - tilt) * min(1, dt * (want ? 6 : 3));
    // 실제 시민 몸은 스스로 쓰러지고 일어난다(people/player.js가 st.doing을 읽는다)
    const real = pe?.getObjectByName?.('seoul-quaternius-avatar')?.userData.sits;
    if (st && stunT > 0 && onFoot && real && !down && (!st.doing || st.doing === STUNNED)) { if (st.doing !== STUNNED) STUNNED.arg.k = 0; st.doing = STUNNED; STUNNED.arg.k = min(1, STUNNED.arg.k + dt / .7); }
    else if (st?.doing === STUNNED && (STUNNED.arg.k = down || !onFoot ? 0 : max(0, STUNNED.arg.k - dt / .9)) <= 0) st.doing = null; // 풀리면 무릎을 짚고 일어난다
    if (pe && !real && tilt > 0.01) { pe.rotation.set(-1.35 * tilt, st?.yaw ?? pe.rotation.y, 0, 'YXZ'); pe.position.y = py + 0.22 * tilt; }
  }

  return {
    frame,
    /** 붙잡은 경찰관. secured: 따르거나 제압되어 체포 시간이 가도 되는 때만(street-life.js wanted.tick) */
    get hold() { return hold; },
    get secured() { return guard || (SU.secured ? hold : null); },
    get subdue() { return SU; },
    /** 차에서 내리게 한 사람을 그 자리의 경찰관 n(몸째, 없어도 됨)이 이어서 붙잡는다. 자리가 없으면 false */
    receive(ag, n, px, pz) { if (!this.room(ag)) return false; dismount(ag, px, pz, n); return true; },
    /** 플레이어의 주먹에 맞았다(life/fight.js). 처음 때리면 공무집행방해, 쓰러뜨리면 ★이 하나 더 오른다. 조끼와 보호구만큼 덜 다친다 */
    strike(o, harm, nx, nz) {
      if (!officers.includes(o) || o.down || o.n.closed) return false; const W = G().traffic?.wanted;
      if (!assaults++) W?.add?.(1, lifeText('rObstruct')); o.blow = 0;
      if (CA.hurt(o.key ??= 'foot' + ++fell, harm * (o.swat ? RULE.plate : RULE.armour)) <= 0) { o.down = { vx: nx * 1.6, vy: .8, vz: nz * 1.6, spin: .5, t: 0, hurt: false }; collapse(o); W?.add?.(1, lifeText('rCopFight')); return 'down'; }
      o.shove = { x: nx, z: nz, t: 0, k: harm > 20 ? 1.8 : .9, len: harm > 20 ? .85 : .5 }; return 'hit';
    },
    get standoff() { return SO; },
    room: ag => ag.active && !ag.ofc && !ag.skid && !spent(ag) && officers.length + 2 <= CROWD,
    get near() { return near; },
    get stunned() { return stunT > 0; },
    get officers() { return officers; },
    /** 체포가 끝난 뒤 그 차의 경찰관들을 몸째 넘긴다(traffic-ext/custody.js). 아직 몸을 못 받은 사람은 차에 남는다 */
    take(ag) {
      const mine = officers.filter(o => o.car === ag), L = mine.filter(o => o.n.d && !o.down && !o.ca);
      for (const o of mine) if (L.includes(o)) { keepDoing(o.n, null); officers.splice(officers.indexOf(o), 1); } else if (!o.down) remove(o);
      if (hold && L.includes(hold)) hold = null; ag.ofc = null; ag.pk = null;
      return L;
    },
    dispose() {
      SU.dispose(); SO.dispose(); for (const o of [...officers]) remove(o);
      if (G().st?.doing === STUNNED) G().st.doing = null;
      wire?.removeFromParent();
      for (const x of own) x.dispose?.();
      own.length = 0; bodies.length = swatParts.length = 0;
    },
  };
}
