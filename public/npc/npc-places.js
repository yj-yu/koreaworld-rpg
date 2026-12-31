import { seeGuest } from './citizen-ties.js';
import { bikeKey, dressScooter, scooterPaint, scooterStub, parkingPose, takenBikes } from '../props/parked-scooter.js';
import { hypot } from '../lib/hyp.js';
import { uploadTransforms } from './instance-uploads.js';
import { breakNow, holyDay, kstDate, lunarEve, lunarPhase, schoolCeremony, suneungNow } from '../lib/kr-holidays.js';
import * as shopHours from '../lib/shop-hours.js';
import { TEMPLES } from '../journey/bell-core.js';
import { restShare } from '../traffic-ext/rest-stops.js';
import { selfStation } from '../lib/fuel-self.js';
import { SNOW_UMB } from './pace.js';
export { holyDay };

// rainWalk.place interpolates from 12 cm beside the head to the midpoint.
// Recover the destination without changing the social state. Carry the
// handle in front of the chest first, then out to the companion's side.
function passUmbrella(a,g,shared,side,forward,cy,sy,h,now,matrix) {
  const before = g.t || 0;
  const dt = g.time == null ? 0 : max(0,now-g.time);
  if (shared && shared.weight >= before) {
    const x = shared.x-a.x, z = shared.z-a.z, w = shared.weight;
    const gx = .12 + (cy*x-sy*z-.12)/w, gz = (sy*x+cy*z)/w;
    // Shorter holders tuck the grip in. Move it outside the elbow when
    // reaching back, keeping both heads within the baked 83 cm inradius.
    const reach = min(.64,.48+.55*(h-1.53));
    const behind = max(0,min(1,(-gz-.14)*7));
    g.tx = Math.sign(gx) * max(.42*behind,min(reach,Math.abs(gx)));
    const clear = .34-.67*max(0,Math.abs(g.tx)-.27), dx = 2*gx-g.tx;
    g.beside = shared === a._wt?.canopy;
    const radius = shared.radius ?? .83;
    g.tz = min(2*gz + Math.sqrt(max(0,radius*radius-dx*dx)),max(clear,min(.21,gz)));
    g.ty = h+.3 + (shared.y-a.y-h-.3)/w;
  }
  // A pause can end sharing in one step. Return from the current pose,
  // including if the pair breaks up halfway through the handover.
  g.time = now;
  g.exchange = !held(a) && g.tx*side < 0 ? Math.sign(side) : 0;
  // Walking half a metre can take just a quarter second. Give each
  // arm time to lift and lower without slowing the actual walk.
  const step = dt / (g.tx*side < 0 ? 1 : .62);
  const t = g.t = max(before-step,min(before+step,shared ? shared.weight : 0));
  const k = g.mix = t*t*(3-2*t);
  const b = g.exchange ? max(0,(t-.3)/.7) : t;
  const x = g.side = side + (g.tx-side)*k;
  const z = forward + (g.tz-forward)*b*b*(3-2*b) + .40*k*(1-k);
  g.x = a.x + cy*x + sy*z;
  g.z = a.z - sy*x + cy*z;
  g.y += (a.y+g.ty-g.y)*k;
  const span = 1+.55*k, m = matrix.elements;
  m[0]*=span; m[2]*=span; m[8]*=span; m[10]*=span;
  if (held(a) && !g.beside) {
    const lower = k * min(.19,max(0,g.y-a.y-.77-h*.74));
    m[5] += lower/.56;
    g.y -= lower;
    // Keep the cloth over both walkers while the free hand stays in
    // front of the torso. The rim and the grip are .56 m apart.
    const dx = min(0,x+.125)+max(0,x-.38), dz = min(0,z-.285);
    m[4] = (cy*dx+sy*dz) / .56;
    m[6] = (cy*dz-sy*dx) / .56;
    g.x -= m[4] * .56;
    g.z -= m[6] * .56;
  }
  // On a dry frame the ordinary fold must pick up this same grip.
  if (!t && !shared) { a.passGrip = null; g.solo = true; }
}

// The rim sits 32 cm below the umbrella's reference point. A taller
// companion can be under it before the reach, or still there when a
// crossing ends the gesture. Leave room for hair and the walking bob.
function clearRim(a,g,b,dt) {
  const prev = a.rimLift || 0;
  let rise = 0;
  if (b && a.gaitMode === 1 && b.gaitMode === 1 &&
      !a.sharedCanopy && !b.sit && !b.ab && !(b.kdT > 0) && Math.abs(a.y-b.y) < .15) {
    const gap = (b._gy ?? b.y) + (b.hM || 1.6) + .415 - g.y;
    if (gap > 0) {
      const near = (1.03 - hypot(g.x-b.x,g.z-b.z)) * 4;
      if (near > 0) rise = min(.24,gap) * min(1,near);
    }
  }
  a.rimLift = min(prev + dt*1.3,max(prev - dt*.94,rise));
  g.y += a.rimLift;
}

// Only companions already walking side by side can share a single
// umbrella. The social clock binds this walk to both original people.
const beside = a => a.gaitMode === 1 && a.npc?.age >= 19 && (!a._cid || a._cid.startsWith('cr:')) && !a.xg &&
  !a._crossWalk && !a.sit && !a.st && !a.ab && !(a.kdT > 0) && !a.re &&
  !a.hH && !a.hih && !a.strl && !a.trl && !a.sharedCanopy && !a._dog;
function walkingPeer(a) {
  const b = a._cp, w = a._wt;
  if (!w || w !== b._wt || b._cp !== a ||
      !(w.a === a && w.b === b || w.a === b && w.b === a) ||
      w.a.npc !== w.na || w.b.npc !== w.nb || !w.na || !w.nb || w.ua !== w.na.uuid || w.ub !== w.nb.uuid) return;
  return b;
}
function shelter(a, b, share, cy, sy) {
  const w = a._wt;
  if (!beside(a) || !beside(b) || a.sbg || a.smk || a.snack || a.goods || a.activity === 'dog_walk' ||
      b.soloCanopy || b.liftGrip || b.passGrip || (hs(b._cid || b.npc.uuid) >>> 5) % 100 < share ||
      !(Math.abs(a.y - b.y) < .15) || Math.cos(b.yaw - a.yaw) < .86) return;
  const dx = b.x - a.x, dz = b.z - a.z, x = cy*dx - sy*dz, z = sy*dx + cy*dz;
  // The right hand can be fixed by the walking model even without
  // a visible bag. Only reach on the side of the existing free hand.
  if (held(a) && x <= 0) return;
  const h = a.y + (a.hM || 1.6), k = b.y + (b.hM || 1.6);
  // If the companion has changed sides, settle the first handover
  // before reaching across the body again. Distances in m (estimates).
  if (!(Math.abs(x) >= .5 && Math.abs(x) < 1.12 && Math.abs(z) < .31 && k - h < .2) ||
      a.passGrip && a.passGrip.tx*x < 0) return;
  // The hand-held canopy is smaller than the distant baked model.
  // Keep the second head within its inner edge, including on a bend.
  // Pairs normally aim one metre apart. Ask for closer targets once
  // on the same pavement, then let each walker take their own steps.
  // Do not clear a detour, a crossing approach or a trip to a door.
  if (!w.canopy && a.pts && a.pts === b.pts && a.ch === b.ch && a.pts === a.ch?.p && a.vi === b.vi && a.d === b.d &&
      !a._arc && !b._arc && !a._np && !b._np) a._tv = b._tv = -1;
  const top = w.canopy ||= {weight:1, radius:.58};
  if (Math.abs(x) >= 1) return;
  top.x = a.x + dx * .5; top.z = a.z + dz * .5; top.y = max(h,k) + .39;
  return top;
}

// 가방을 든 오른손 대신 우산은 늘 다른 손으로
const held = a => !!(a.carry || a.bagHand);

// NPC 장소별 일상 (번들 밖 모듈, src/npc/index.js가 준비 뒤 한 번 불러옴. 실패하면 기존 군중 그대로)
//   mul: 출퇴근 시간 지하철역 주변, 등하교 시간 학교 주변, 밤 번화가(홍대, 이태원, 강남역, 신촌, 건대) 청크의 보행 인파 배율
//   ar : 새로 나오는 군중의 모습 (학교 앞 아이, 학생 / 역 앞 직장인 / 공원 어르신), 확률은 places.json k
//   seat, free: 쉬는 시민이 앉을 근처 빈 벤치 고르기, 비우기 (한 벤치 한 명)
//   ex : 걷지 않고 서 있는 사람 (초등학교 앞 하교 마중 보호자와 아이 / 노점, 라면 가판 뒤 상인 / 벤치 앞에서 이야기하는 어르신 2~3명 / 홍대, 신촌 거리 공연자와 관객)
// 데이터: public/data/npc/places.json (scripts/bake-npc-places.mjs). 시간대 규칙은 추정이다.
const { floor, PI, sin, cos, atan2, max, min } = Math;

// Queue members already point to their own stop. Check the actual
// position, not the intended slot: someone approaching is still in rain.
export function underBusRoof(a, seoul) {
  if (a.gaitMode > 0 || a.sit) return false;
  const q = a._rd === 10 && a.st?.qk;
  if (q && q.roof !== undefined) {
    if (q.roof === 2) return false; // signpost
    const dx = a.x - q.x, dz = a.z - q.z;
    const u = Math.abs(dx * q.ux + dz * q.uz), v = dz * q.ux - dx * q.uz;
    if (q.roof === 1) return u < 1.95 && Math.abs(v) < 1.1;
    if (q.roof === 3) return u < 1.75 && Math.abs(v - .05) < .59;
    return u < 3.9 && Math.abs(v + .1) < .95;
  }
  if (seoul) for (const r of seoul) {
    const dx = a.x - r.x, dz = a.z - r.z;
    if (dx * dx + dz * dz > 25) continue;
    if (Math.abs(dx * r.tx + dz * r.tz) < 3.9 && Math.abs(dz * r.tx - dx * r.tz + .1) < .95) return true;
  }
  return false;
}

// The anchor is the centre of the slats. Walk to the space in front
// instead. Reuse the same safe path in reverse when rejoining the street.
// Only tested on choosing a seat (within seven metres), never on patrol.
export function benchPath(a, s, half, clear) {
  const u = sin(s.yaw), v = cos(s.yaw), scale = s.seatHeight / .462;
  const x = (a.x-s.x)*v - (a.z-s.z)*u, z = (a.x-s.x)*u + (a.z-s.z)*v;
  // Give the .29 m path probe another 4 cm beyond the deepest front
  // edge. The walker radius does not scale with the furniture instance.
  const front = .25*scale+.33, side = half*scale+.45, back = -.37*scale-.45;
  if (z < .25*scale && z > -.36*scale && Math.abs(x) < half*scale) return false;
  const path = [a.x, a.z];
  function via(dx, dz) {
    const tx = s.x+dx*v+dz*u, tz = s.z+dz*v-dx*u;
    const px = path.at(-2), pz = path.at(-1), n = max(1, Math.ceil(hypot(tx-px,tz-pz)/.42));
    for (let i=1; i<=n; i++) if (!clear(px+(tx-px)*i/n, pz+(tz-pz)*i/n, s.y)) return false;
    path.push(tx,tz);
    return true;
  }
  if (z < front-.05) {
    // The back rail and the lamp on the first type both need clearance.
    // Approach an end without cutting the near corner on a diagonal.
    for (const sign of x < 0 ? [-1,1] : [1,-1]) {
      path.length = 2;
      if (z >= .25*scale) {
        if (via(x,front)) break;
      } else if (x*sign >= side || (z <= -.36*scale && via(x,min(z,back)) && via(sign*side,back))) {
        if (via(sign*side,front)) break;
      }
      path.length = 2;
    }
    if (path.length===2) return false;
  }
  if (!via(0,front)) return false;
  s.trail = path;
  s.target = 2;
  return true;
}

// A turn, a quiet beat to plant the feet, and a short weight transfer.
// Walking and reaching for the seat must not advance the same gait phase.
export function stepBench(a, dt, busy, turn) {
  const s = a.st, path = s.trail;
  if (s.rest) {
    if (a.wt <= .65 && !busy) { s.leave = true; a.sit = false; }
    if (busy || s.leave) a.wt = max(a.wt,.72);
    if (!s.leave || a.gaitMode === -2 || a.fadeMode === -2) return false;
    s.rest = false;
    s.target -= 2;
  }
  a.wt += dt;
  if (busy) return false;
  const i=s.target, dx=path[i]-a.x, dz=path[i+1]-a.z, d=hypot(dx,dz);
  if (d>.001) {
    const amount = min(d, a.spd*dt*turn(a,dx,dz,dt));
    a.x+=dx*amount/d; a.z+=dz*amount/d;
    return amount>0;
  }
  if (s.leave) {
    if (!i) a.wt = 0;
    else s.target -= 2;
  } else if (i+2 < path.length) s.target += 2;
  else {
    const u = sin(s.yaw), v = cos(s.yaw);
    turn(a,u,v,dt);
    a.y = a.y == null ? s.y : a.y+(s.y-a.y)*min(1,dt*10);
    if (s.aligned > .16) {
      a.sit = s.rest = true;
      a.y = s.y;
    } else if (cos(a.yaw-s.yaw) > .997) s.aligned = (s.aligned || 0)+dt;
  }
  return false;
}

// Use the exact same smoothstep weight as the CPU and GPU pose mixers.
export function slideBench(a) {
  const s=a.st, w=a.sit ? (a.fadeMode==null ? 0 : a.fadeWeight) : (a.fadeMode===-2 ? 1-a.fadeWeight : 1);
  a.x=s.x+(s.trail.at(-2)-s.x)*w;
  a.z=s.z+(s.trail.at(-1)-s.z)*w;
}
// A 128 by 128 grid of 1 m cells wraps around the player. Distant cells may
// share a bucket. The exact distance check below rejects those pairs.
const cellKey = (x, z) => ((x & 127) << 7) | (z & 127);
const inW = (h, ws) => ws.some(([a, b]) => h >= a && h < b);
const hs = s => { let x = 2166136261; for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619); return x >>> 0; };

// 추운 날 입김 (추정): 기온(게임 시각, liveData.tempC) BREATH[0]도 밑에서 보이기 시작해 BREATH[1]도에서 가장 짙음.
// 숨 한 번에 내쉬는 몫(BR_EX)만 얼굴 앞에 김이 나왔다 흩어짐. 숨 주기는 쉴 때 약 4초(분당 15회), 달릴 때 2초
export const BREATH = [8, -4], BR_EX = .45;
// 휴게소 사람(ex 안 restLots 장면): 휴게소 건물 앞 REST_R m 안, 한낮 걷는 사람 REST_WALK명, 차양 아래 서 있는 사람 REST_STAND명(restShare 배율 전, 추정)
export const REST_R = 260, REST_WALK = 8, REST_STAND = 5;
// 주유소 직원(ex 안 주유소 장면): 플레이어 FUEL_R m 안 앞마당, 간판 찾는 거리 FUEL_SIGN m, 첫째 근무 FUEL_H, 둘째 FUEL_H2(추정)
export const FUEL_R = 150, FUEL_SIGN = 45, FUEL_H = [6, 22], FUEL_H2 = [8, 20];
// 농부(ex 안 농기계 장면): 플레이어 FARMER_R m 안 세워 둔 트랙터 옆, 농사 비율(farmWork) x FARMER_K 몫(추정)에 한 명.
// 65세 이상 몫 FARM_OLD: 2025 농림어업총조사 농가인구 250만 7천 명 중 128만 5천 명 51.3 %
export const FARMER_R = 120, FARMER_K = .5, FARM_OLD = .513;
export const breathK = t => !(t < BREATH[0]) ? 0 : min(1, (BREATH[0] - t) / (BREATH[0] - BREATH[1]));
// 한여름 맑은 한낮 양산 (data/npc/places.json k.psol, 추정): 체감온도(weather.feelsC, 없으면 기온) t도 이상, 게임 시각 h 안, 비, 눈, 안개 아니고 구름 적음
// 비 올 때 우산 쓴 사람 몫(%): 실황 강수량이 적으면 덜 쓴다 (이슬비 0.3 mm/h 아래 55%, 1 mm/h 아래 80%, 그 위 다, 추정). 실황이 아니면 다
export function umbShare(W = globalThis.__game?.weather) {
  const mm = (W?.liveOn || W?.climOn) && W.mode === 'rain' ? W.liveData?.precipMm : null; /* 평년 날씨면 climRainMm(추정) */
  return typeof mm !== 'number' ? 100 : mm < .3 ? 55 : mm < 1 ? 80 : 100;
}
// 눈사람 놀이: 눈이 오는 중이거나, 실황으로 눈이 3 cm 넘게 쌓여 있으면(weather.snowCover 1, 그친 뒤 맑은 날도) 운동장에서 (추정: 뭉칠 만한 눈 깊이)
// 바깥 놀이, 모임을 쉬는 날씨 기온: 체감온도(weather.feelsC, 없으면 기온)가 기상청 폭염주의보 기준 33도 이상이거나 한파주의보 기준 -12도 이하 (추정: 특보 기준을 그대로 씀)
export const HARSH_T = { hot: 33, cold: -12 };
export const harshTemp = (W = globalThis.__game?.weather) => { const t = W?.feelsC ?? W?.liveData?.tempC; return Number.isFinite(t) && (t >= HARSH_T.hot || t <= HARSH_T.cold); };
// 미세먼지 행동요령(환경부, 실황 등급 lib/air-grade.js aqGrade): 나쁨(2)이면 무리한 실외활동(축구) 쉼, 매우 나쁨(3)이면 실외활동 자제라 거리 공연과
// 벤치 모임도 쉼. 실황이 아니면(고른 박무 등) 등급을 모르니 그대로, 평년 날씨(climOn)는 평년 초미세먼지 추정(weather.js climPm). 오존(liveData.o3, 환경부 0.030, 0.090, 0.150 ppm을 25도 기준 ㎍/㎥로)도 같은 등급으로 본다
export const airGrade = (W = globalThis.__game?.weather) => { if (!W?.liveOn && !W?.climOn) return 0; const L = W.liveData || {}, g = (v, c) => (Number.isFinite(v) ? c.filter(x => Math.round(v) > x).length : 0); return Math.max(g(L.pm25, [15, 35, 75]), g(L.pm10, [30, 80, 150]), g(L.o3, [59, 177, 295])); };
export const snowPlay = (mode, W = globalThis.__game?.weather) => mode === 'snow' || (W?.snowCover ?? 0) >= 1;
export function parasolOn(ps, mode, W = globalThis.__game?.weather, h = globalThis.__game?.clockH?.() ?? globalThis.__game?.hour) {
  if (!ps || mode === 'rain' || mode === 'snow' || mode === 'storm' || W?.foggy) return false;
  const t = W?.feelsC ?? W?.liveData?.tempC;
  return Number.isFinite(t) && t >= ps.t && Number.isFinite(h) && h >= ps.h[0] && h < ps.h[1] && !((W?.cloudO || 0) > .4);
}
// 노점에 설 사람은 현재 군중 중 화면 밖의 자유로운 보행자 한 자리와만 바꾼다.
// 승객, 이동 중인 일행, 대화 상대, 이미 배정한 매대는 그대로 둔다.
function freeWalker(a) {
  return a._cid?.startsWith('cr:') && !a.ab && !a._rd && !a._rb && !a.st && !a._np && !a.cmp &&
    !a.xg && !a._crossWalk && !(a.talkT > 0 || a.kdT > 0 || a.wt > 0);
}
const vendorKey = (x,z) => 'vd:myeongdong-central:' + Math.round(x*100) + ':' + Math.round(z*100);

export function stallSlot(crowd, unseen) {
  for (let i = crowd.length - 1; i >= 0; i--) {
    const a = crowd[i];
    if (freeWalker(a) && unseen(a)) return i;
  }
  return -1;
}

// 가까운 매대의 정면 방향을 기준으로 가운데 통행로를 잡는다.
// 양옆에서 구경할 수 있게 걷는 두 줄(2m와 4.6m) 사이는 비워 둔다.
function marketAisle(marker, x, z) {
  const e = marker?.visible && marker.instanceMatrix?.array;
  let nearest = 13*13, across = 0;
  for (let i=0; e && i<marker.count*16; i+=16) {
    const dx = x-e[i+12], dz = z-e[i+14], d = dx*dx + dz*dz;
    if (d >= nearest) continue;
    nearest = d;
    across = dx*e[i+8] + dz*e[i+10];
  }
  return across > 2.2 && across < 4.4;
}

// 명동8길 저녁 보행 분포 추정. 매대마다 양쪽 통로에서 한 점씩 찾되
// 주문하는 정면을 비운다. 아래 좌표는 근처의 실제 길을 고르는 데만 쓴다.
export function marketWalks(marker, px, pz, ax, az) {
  const e = marker?.visible && marker.instanceMatrix?.array, out = [];
  for (let i=0; e && i<marker.count*16; i+=16) {
    const x=e[i+12], z=e[i+14];
    if (hypot(x-px,z-pz)>85) continue;
    const step=3.6+floor(x*100)%7*.3;
    for (const s of [-1,1]) {
      const across=s>0 ? 2 : 4.6;
      const u=x+e[i]*step*s+e[i+8]*across, v=z+e[i+2]*step*s+e[i+10]*across;
      out.push({x:u,z:v,d:hypot(u-ax,v-az)});
    }
  }
  return out.sort((a,b)=>a.d-b.d);
}


function skyAt(x,z) {
  if (x < -950 || x > -170 || z < 960 || z > 1330) return;
  const lm=globalThis.__game?.landmarks, east=x>-716;
  const e=lm?.get?.(east?'seoullo-7017':'mallidong-plaza');
  if (!e?.nearLoaded || !e.stroll) return;
  let route=gardens.get(e);
  if (!route || route.height!==e.y) route=skyRoute(lm,e,east);
  if (!route) return;
  const p=route.p;
  for (let i=0;i<p.length/2;i+=2)
    if ((x-p[i])**2+(z-p[i+1])**2<68**2) return route;
}

// Walk on two sides of the centreline. Turn only at the end landings,
// never at a road junction below. Rebuild if the terrain is replaced.
const gardens=new WeakMap();
function skyRoute(lm,e,east) {
  const p=[], wy=[];
  for (const side of [1,-1]) for (const index of side>0 ? e.stroll : e.stroll.slice().reverse()) {
    const [[ax,az],[bx,bz]]=e.plat[index].pts;
    const k=.5+side*.52/hypot(bx-ax,bz-az);
    const u=e.x+ax+(bx-ax)*k, v=e.z+az+(bz-az)*k;
    const h=lm.platformAt(u,v);
    if (!Number.isFinite(h)) return;
    p.push(u,v); wy.push(h);
  }
  const view=lm.get(east?'seoul-station':'yunseul-manridong');
  const ch={p,wy,n0:[],n1:[],c:7,zn:'park',sky:true,height:e.y,view};
  gardens.set(e,ch);
  return ch;
}

// Use free members of the existing crowd. Someone already in view keeps
// their journey. Time of day, rain and the number resting are estimates.
function skyWalk(ch,cr,prev,px,pz,h,low,rain,entry,hidden,toLL,now) {
  if (h<6 || h>=23) return;
  const {p,wy}=ch,n=wy.length;
  const taken=cr.filter(a=>a.ch?.sky);
  const cap=rain || h<8 || h>=22 ? 1 : low?3:5;
  if (taken.length>=cap) return;
  const scores=[];
  for (let i=0;i<n;i++) {
    const x=p[2*i], z=p[2*i+1], d=hypot(x-px,z-pz), j=(i+1)%n;
    if (d>10 && d<68 && (entry || hidden(x,z,wy[i]))) scores.push({i,d});
    // Seed the approaching walker in the distance. Otherwise even a
    // long walk with the camera facing ahead puts every passer-by behind.
    if (!entry && d>85 && d<120 && !hidden(x,z,wy[i]) &&
        (p[2*j]-x)*(px-x)+(p[2*j+1]-z)*(pz-z)>0) scores.push({i,d,far:true});
  }
  for (const a of cr) {
    if (taken.length>=cap || !scores.length) break;
    if (!freeWalker(a) || a.marketWalk || a.ch?.wy || a._g || a._cp || a.stall ||
        a.wv>0 || a.specT>0 || a.grT>0 || a.gm>now || a.strollUntil>now) continue;
    if (prev.includes(a) && (hypot(a.x-px,a.z-pz)<38 || !hidden(a.x,a.z,a.y))) continue;
    const outward=taken.filter(b=>b.vi<b.ch.wy.length/2).length;
    const first=outward*2===taken.length ? !!(a.hs0&1) : outward*2<taken.length;
    const approach=!taken.some(b=>!hidden(b.x,b.z,b.y));
    const rank=({i,far})=>(!!far===approach ? 0 : 2)+(first===(i<n/2) ? 0 : 1);
    scores.sort((a,b)=>rank(a)-rank(b) || a.d-b.d);
    for (const {i} of scores) {
      const j=(i+1)%n, x=p[2*i], z=p[2*i+1], y=wy[i];
      if (taken.some(b=>hypot(b.x-x,b.z-z)<11)) continue;
      const [lat,lon]=toLL(x,z,5);
      Object.assign(a,{ch,pts:p,vi:j,x,z,y,lat,lon,ln:0,d:1,yaw:atan2(p[2*j]-x,p[2*j+1]-z),
        zone:'park',activity:'park_leisure',_tv:-1,_syT:null});
      taken.push(a);
      break;
    }
  }
  // A busy street may not yet have two free walkers out of sight.
  return taken.length < Math.min(2,cap);
}

function skyTurn(a) {
  const {view,p,wy}=a.ch,i=a.vi,j=a.vi=(i+1)%wy.length;
  a._tv=-1;
  const end=!(j%(wy.length/2));
  if (!end && (a.hs0+i)%3) return;
  const dx=p[2*j]-a.x,dz=p[2*j+1]-a.z;
  a.restYaw=view && dx*(view.z-a.z)>dz*(view.x-a.x) ?
    atan2(view.x-a.x,view.z-a.z) : atan2(-dz,dx);
  a.wt=2.1+((a.hs0+i)%8)*.32;
}

// The deck has a measured clear strip for passing, regardless of the
// road surface below it. The opposite side is indexed in reverse order.
function skyStep(a,x,z,project) {
  const p=a.pts, k=p.length-2, i=a.vi*2, j=i ? i-2 : k;
  return project(x,z,(p[j]+p[k-j])*.5,(p[j+1]+p[k-j+1])*.5,
    (p[i]+p[k-i])*.5,(p[i+1]+p[k-i+1])*.5)[3] <= 1;
}

// A post or a narrow pavement can force just one person to a mirrored
// mark. Keep the group on the same side and let them face each other.
// Work only on this site's newly accepted marks, never on live people.
function regroup(out, first, ok) {
  for (let i=first,j; i<out.length; i=j) {
    const a = out[i];
    j = i+1;
    while (j < out.length && out[j].circle.key === a.circle.key) j++;
    if (j === i+1) continue;
    let close = true;
    for (let k=i+1; k<j; k++) {
      const b = out[k];
      if ((a.x-b.x)**2 + (a.z-b.z)**2 < 2.3**2) continue;
      // Try the space in front, then either side, then behind.
      let found = false;
      for (const turn of [0,1,-1,2,-2,3,-3,4]) {
        const angle = a.y + turn * PI/4;
        const x = a.x + sin(angle)*.98, z = a.z + cos(angle)*.98;
        let clear = true;
        for (let h=first; h<out.length; h++) if (h!==k && (out[h].x-x)**2 + (out[h].z-z)**2 <= .75**2) { clear = false; break; }
        if (clear && ok(x,z)) { b.x = x; b.z = z; found = true; break; }
      }
      if (!found) close = false;
    }
    if (!close) continue;
    let x = 0, z = 0;
    for (let k=i; k<j; k++) { x+=out[k].x; z+=out[k].z; }
    x /= j-i; z /= j-i;
    for (let k=i; k<j; k++) {
      const b = out[k], dx = x-b.x, dz = z-b.z;
      if (dx*dx + dz*dz > .01) b.y = atan2(dx,dz);
    }
  }
}

// Presentation only, in simulation seconds. Index just the existing circles on
// a new crowd list. No proximity search or partner links in the citizen data.
function placeTalk() {
  let last;
  const groups = [];
  function clear(g) {
    if (!g.active) return;
    g.active = false;
    for (const a of g.people) if (a?.circle) {
      const c = a.circle;
      c.peer = null; c.speaking = c.wave = false; c.nod = 0; c.wait = false;
      a.murmur = '';
    }
  }
  function ready(a, t, x, z, selected) {
    return a.wt > 99 && (!a.gaitMode || a.gaitMode === -3 && a.circle.hello != null) &&
      a.y != null && (a.x-x)**2 + (a.z-z)**2 < 24**2 &&
      !a.ab && !a.sit && !a.st && !a.act && !a.re && !a.shv && !a.fell && !a.hl &&
      !a._cp && !a.ph && !a.wsPh && !a.task && !a.snack && !a.chatGaze &&
      !(a.kdT > 0 || a.dgT > 0 || a.specT > 0 || a.wv > 0 || a.grT > 0 || a.talkT > 0 ||
        a.gm > t || a.ntT > t || a.snT > t || a.ang > t || a.gesture && a.gesture !== 'none') &&
      a.npc?.uuid && a.npc.uuid !== selected;
  }
  // A blocked pavement can move a guest behind the others, or to a different level.
  function facing(a,b) {
    const x = b.x - a.x, z = b.z - a.z, d = x*x + z*z;
    return d >= .49 && d < 2.3**2 && Math.abs(a.y - b.y) < .55 && a.npc.uuid !== b.npc.uuid &&
      x*sin(a.yaw) + z*cos(a.yaw) > .45 && x*sin(b.yaw) + z*cos(b.yaw) < -.45;
  }
  return (crowd, t, x, z, selected, coll) => {
    if (last !== crowd) {
      for (const g of groups) {
        clear(g);
        for (const a of g.people) if (a?.circle) a.circle.pause = undefined;
      }
      last = crowd; groups.length = 0;
      let index;
      for (const a of crowd) if (a.circle) {
        const { key, slot, size } = a.circle;
        let g = index?.get(key);
        if (!g) {
          g = { seed: hs(key), people: new Array(size), count: 0 };
          (index ||= new Map()).set(key,g);
        }
        if (++g.count === 2) groups.push(g);
        g.people[slot] = a;
      }
    }
    for (const g of groups) {
      clear(g);
      const { seed, people } = g, n = people.length;
      // One exchange and then a longer break for ordinary idle gestures.
      // Keep each seat's turn even if somebody is busy. On return nobody
      // steals a line halfway through a conversation.
      const span = 2.25 + seed % 13 * .075, tick = (t + seed % 103) / span;
      const beat = floor(tick), cycle = floor(beat / (n+3)), turn = beat % (n+3);
      if (turn >= n) {
        // A new idle cue lasts four seconds. Leave space for the next
        // reply without cutting short the action already being played.
        const pause = ((cycle+1)*(n+3) - tick) * span;
        for (const a of people) if (a) {
          a.circle.pause = pause;
          if (pause < 4.1 && !(a.restIn > 0) && ready(a,t,x,z,selected))
            g.active = a.circle.wait = true;
        }
        g.paused = true;
        continue;
      }
      if (g.paused !== false) {
        for (const a of people) if (a) a.circle.pause = 0;
        g.paused = false;
      }
      const order = Math.imul(seed ^ cycle, 2654435761) >>> 8;
      const dir = order & 1 ? n-1 : 1, at = ((order >>> 1) + turn * dir) % n, a = people[at];
      if (!a || a.circle.skip === beat) continue;
      const c = a.circle;
      // Finishing a phone call or an idle gesture in the middle of a
      // turn is not a cue to start speaking half a sentence.
      if (!ready(a,t,x,z,selected)) { c.skip = beat; continue; }
      const age = (tick - beat) * span, length = span - .42 - (a.hs0 >>> 4) % 5 * .07;
      for (let j = 1; j < n; j++) {
        const b = people[(at + j*dir) % n];
        if (!b || b.circle.skip === beat) continue;
        const r = b.circle;
        if (!ready(b,t,x,z,selected) || !facing(a,b)) { r.skip = beat; continue; }
        // Check once per turn, even when a barrier streams in or out
        // between two people who haven't moved.
        if (r.checked !== beat) {
          if (!seeGuest(b,a,coll,true)) { r.skip = beat; continue; }
          r.checked = beat;
          // If a new listener enters late, allow time to hear the speaker.
          r.delay = max(age+.12, .28 + (b.hs0 >>> 5) % 4 * .07 + (j-1)*.21);
        }
        r.peer = a; r.age = age; r.length = length;
        const nod = (age - r.delay) / .64;
        if (nod > 0 && nod < 1 && r.delay + .64 <= span) r.nod = .58 * sin(nod*PI)**2;
        if (!c.peer) c.peer = b;
      }
      if (!c.peer) c.skip = beat;
      else {
        // Hold eye contact across a brief gap, without filling it with
        // another gesture or starting the next line early.
        g.active = true;
        c.age = age; c.length = length;
        if (age >= length) continue;
        c.speaking = true; c.emphasis = !((order + turn) % 3);
        // At school pickup some children wave once when their turn starts.
        // Later replies use the ordinary gestures, even after a crowd refresh.
        if (c.greet && age < .15) { c.hello = beat; c.greet = false; }
        if (c.hello === beat && age < 1.44) c.wave = true;
        a.murmur = '.'; // The existing street model drives hands and jaw, without a bubble.
      }
    }
  };
}

export async function create({ getJ, toX, toZ, scene, ar, THREE, ok: ok0, now = () => new Date(), pg: pgF = () => null, wx = () => '', bl = () => null }) {
  const [P, HR, SW, CI] = await Promise.all([getJ('data/npc/places.json'), getJ('data/hanriver-parks.json').catch(() => []), getJ('data/subway-stations.json').catch(() => ({})), getJ('data/city-interact.json').catch(() => null)]), K = P.k, G = 300, grid = new Map();
  const han = HR.map(p => [toX(p.c[1]), toZ(p.c[0])]), nts = (P.nt || []).map(([la, lo]) => [toX(lo), toZ(la)]);
  // 낮 번화가 보행가 (명동, 인사동, 남대문시장, 동대문, 가로수길): K.day 시간 인파 배율 K.dyMul
  const dys = (P.dy || []).map(([la, lo]) => [toX(lo), toZ(la)]), dayHot = (x, z, h) => inW(h, [K.day]) && dys.some(([a, b]) => hypot(a - x, b - z) < K.dyR);
  const nite = (x, z, h, r = K.ntR) => inW(h, K.night) && nts.some(([a, b]) => hypot(a - x, b - z) < r);
  // 한강 공원 근처 아침(5:30~8:30), 저녁(18:30~22) 러너: 새로 나오는 군중 중 K.runP 비율
  // 눈 오는 중, 폭염, 한파 체감, 미세먼지 나쁨 이상이면 달리는 사람 없음(비는 npc.js가 이미 뺌; 바깥 모임 쉬는 기준과 같음)
  const runWx = () => wx() !== 'snow' && !harshTemp() && airGrade() < 2;
  const runner = (x, z, h, seed) => inW(h, K.run) && (seed >>> 7) % 100 < K.runP * 100 && han.some(([a, b]) => hypot(a - x, b - z) < K.runR) && runWx();
  const put = (x, z, v) => { const k = floor(x / G) + ',' + floor(z / G); (grid.get(k) || grid.set(k, []).get(k)).push(v); };
  for (const [la, lo] of P.st) put(toX(lo), toZ(la), [toX(lo), toZ(la), -1]);
  for (const [la, lo, l] of P.sc) put(toX(lo), toZ(la), [toX(lo), toZ(la), l]);
  // (x, z)에서 r 안의 가장 가까운 역(t=-1) 또는 학교(t=0~2) 중 조건 f를 만족하는 것
  const near = (x, z, r, f) => {
    let best = null, bd = r;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of grid.get(floor(x / G + i) + ',' + floor(z / G + j)) || []) {
      const d = hypot(p[0] - x, p[1] - z); if (d < bd && f(p)) { bd = d; best = p; }
    }
    return best;
  };
  // 학교 앞 등하교 인파(K.school, 학교급 p[2]: 0 초 1 중 2 고): 방학(breakNow)에는 없고, 수능일(suneungNow)에는 고등학교가 시험장이나
  //   휴업이라 고등학교 앞도 없다(교육부 수능 시행 계획, 재학생 휴업). 5초마다 한 번 다시 본다(near가 학교마다 부름)
  let soT = -1e9, soK = '', soB = false, soS = false;
  const schOff = lv => { const n = Date.now(), g = globalThis.__game, k = g ? g.weekday + ':' + g.schoolBreak + ':' + g.suneung : ''; if (Math.abs(n - soT) > 5000 || k !== soK) { soT = n; soK = k; soB = breakNow(); soS = suneungNow(); } return soB || (lv === 2 && soS); };
  // 역 출퇴근 인파(K.rush): 수능일 아침은 관공서와 많은 회사가 10시 출근이라 한 시간 늦게(npc/suneung-plan.js와 같은 1시간)
  const rush = (h, we) => !we && inW(h < 12 && (schOff(-1), soS) ? h - 1 : h, K.rush), sch = (h, we) => p => !we && p[2] >= 0 && inW(h, K.school[p[2]]) && !schOff(p[2]);
  // [BLDG-B] the named meshes (benches, vending machines, bus stops) are looked up once and kept while they are still in the scene: a
  // whole-scene name search per call, several calls per frame, was about 2 % of the world step (perf check 1212). A missing or
  // removed mesh is searched again on the next call.
  const vendors = [...P.vd, ['myeongdong-central', 0, -1.12, 0], ['street-stall-sellers', 0, 0, 0]]; // the last: open street stalls, at the seller's own place (props-ext/stall-field.js)
  const named = new Map(), inScene = o => { while (o && o !== scene) o = o.parent; return !!o; };
  const byName = name => { let m = named.get(name); if (!m || !inScene(m)) { m = scene.getObjectByName(name); if (m) named.set(name, m); else named.delete(name); } return m; };
  const inst = (name, px, pz, r, cb) => {
    const m = name === 'myeongdong-central' ? scene.userData?.myeongdongStalls?.(px,pz) : byName(name);
    const e = (m?.visible || m?.streetBatch?.visible) && m.instanceMatrix.array;
    for (let i = 0; e && i < m.count; i++) { const o = i * 16; if (hypot(e[o + 12] - px, e[o + 14] - pz) < r) cb(e, o, i); }
  };
  // 학교 앞 보도 한 점: 학교 점에서 바깥으로 나선형으로 찾은 가장 가까운 보도 (없으면 null). 한 번 찾으면 기억
  // 지하철 출입구 덮개(subway.js가 그림, 충돌 없음) 3.2m 안에는 세우지 않는다
  const exG = new Map(); for (const st of SW.stations || []) for (const [la, lo] of st.exits || []) { const x = toX(lo), z = toZ(la), k = floor(x / 50) + ',' + floor(z / 50); (exG.get(k) || exG.set(k, []).get(k)).push([x, z]); }
  const ok = (x, z, seller) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [a, b] of exG.get(floor(x / 50 + i) + ',' + floor(z / 50 + j)) || []) if (hypot(a - x, b - z) < 3.2) return false; return !!ok0?.(x, z, seller); };
  const gates = new Map(), gate = (sx, sz, R = 70) => {
    const k = sx + ',' + sz; if (gates.has(k)) return gates.get(k);
    let g = null;
    for (let r = 4; !g && r <= R; r += 3) for (let a = 0; a < 12; a++) { const x = sx + sin(a * PI / 6) * r, z = sz + cos(a * PI / 6) * r; if (ok(x, z)) { g = [x, z]; break; } }
    return gates.set(k, g), g;
  };
  // 생활 장면 자리 (Overture places, 정수 좌표 평평한 배열): 편의점 cv, 식당 밀집 거리 lu, 시장 mk, 교회와 성당(0), 절(1) ch
  // A spot the list holds twice is one place (places.json: 39 entries repeat another, one church 13 times). The scenes below name
  //   their people by the spot's whole metres, so a second copy stood the same people again under the same ids
  const pg = (a = [], st = 2) => { const g = new Map(), at = new Set(); for (let i = 0; i < a.length; i += st) { const x = toX((a[i + 1] + 12676000) / 1e5), z = toZ((a[i] + 3742000) / 1e5), k = floor(x / G) + ',' + floor(z / G), id = (x | 0) + ',' + (z | 0); if (at.has(id)) continue; at.add(id); (g.get(k) || g.set(k, []).get(k)).push([x, z, a[i + 2] | 0]); } return g; };
  const SG = { cv: pg(P.cv), lu: pg(P.lu), mk: pg(P.mk), ch: pg(P.ch, 3) };
  // 지방 교회와 절(서울 밖에는 places.json ch가 없음): 교회는 church-lights가 그린 십자탑 자리(scene.userData.churches, 그 둘레만),
  //   절은 journey/bell-core.js TEMPLES(전국). places.json 자리에서 CH_DUP m 안이면 같은 곳으로 보고 뺀다
  const CH_DUP = 40, TPL = TEMPLES.map(([, , la, lo]) => [toX(lo), toZ(la), 1]);
  const chAround = (px, pz, r, cb) => {
    const seen = [];
    around(SG.ch, px, pz, r, p => { seen.push(p); cb(p); });
    for (const L of [scene?.userData?.churches?.map(([x, z]) => [x, z, 0]) || [], TPL]) for (const p of L)
      if (hypot(p[0] - px, p[1] - pz) < r && !seen.some(q => hypot(q[0] - p[0], q[1] - p[1]) < CH_DUP)) { seen.push(p); cb(p); }
  };
  // 주유소 앞마당의 간판 이름(받은 청크 signInfo [x, z, y, 이름]에서 /주유소/ FUEL_SIGN m 안 가장 가까운 것). 찾으면 기억, 못 찾으면 15초 뒤 다시(간판 청크가 늦게 옴)
  const fNames = new Map(), fuelName = q => {
    const c = fNames.get(q.key), t = +now(); if (c && (c.n || t - c.t < 15e3)) return c.n;
    let b = '', bd = FUEL_SIGN;
    for (const grp of globalThis.__game?.streamer?.root?.children || []) for (const o of grp.children || []) for (const g of o.userData?.signInfo || []) if (/주유소/.test(g[3] || '')) { const d = hypot(g[0] - q.x, g[1] - q.z); if (d < bd) { bd = d; b = g[3]; } }
    fNames.set(q.key, { n: b, t }); return b;
  };
  const around = (g, px, pz, r, cb, cell = G) => {
    const n = Math.ceil(r / cell), x = floor(px / cell), z = floor(pz / cell);
    for (let i = x - n; i <= x + n; i++) for (let j = z - n; j <= z + n; j++)
      for (const p of g.get(i + ',' + j) || []) {
        const d = hypot(p[0] - px, p[1] - pz);
        if (d < r) cb(p, d);
      }
  };
  // Once per request, use the same places and station entrances the
  // street already knows. These are bearings, not walking routes.
  function directions(x, z) {
    const choices = [];
    function closest(kind, grid, range, cell) {
      let best;
      around(grid, x, z, range, (p, d) => {
        if (d < range) { range = d; best = p; }
      }, cell);
      if (best) choices.push({ kind, x: best[0], z: best[1] });
    }
    closest('cv', SG.cv, K.cvR);
    closest('exit', exG, 150, 50);
    closest('mk', SG.mk, K.mkR);
    return choices;
  }
  // 장면 하나: 자리(가장 가까운 보도) 둘레 후보 오프셋 중 보도이고 남과 0.75m 떨어진 곳에 한 명씩. f(k, u) -> [모습 번호, 로컬 x(옆), 로컬 z(앞, 가게 쪽 +), 바라보는 방향 더하기, 덧붙일 값]
  const grp = (out, id, p, n, f) => {
    const first = out.length;
    let moved = false;
    const g = gate(p[0], p[1], K.scGate); if (!g) return;
    const fy = atan2(p[0] - g[0], p[1] - g[1]), used = [], c = cos(fy), sn = sin(fy);
    for (let k = 0; k < n; k++) {
      const u = hs(id + k), [ai, lx, lz, dy, o] = f(k, u);
      for (const [mx, mz] of [[1, 1], [1, -1], [-1, 1], [.5, .5], [1.6, 1], [-1.6, 1], [0, 0]]) {
        const ax = lx * mx, az = lz * mz, x = g[0] + c * ax + sn * az, z = g[1] - sn * ax + c * az;
        if (ok(x, z) && used.every(([a, b]) => hypot(a - x, b - z) > .75)) {
          if (o?.circle && (mx !== 1 || mz !== 1)) moved = true;
          used.push([x, z]); out.push({ i: id + ':' + k, a: ar[ai], x, z, y: fy + (mz < 0 ? PI : 0) + (mx * mz < 0 ? -dy : dy), ac: 'social_chat', ...o }); break; }
      }
    }
    if (moved) regroup(out,first,ok);
  };
  const seats = new Map(), m4 = new THREE.Matrix4(), m5 = new THREE.Matrix4(), col = new THREE.Color();
  let pr = null, dry = false;
  const grips = [], tilt = new THREE.Matrix4(), phases = new Float32Array(96);
  const mo = { morphTargetInfluences:[0,0,0,0] };
  const canopies = [], folded = new Float32Array(96), extras = [], couriers = [];
  let propTime, playerBreath;
  function show(mesh, count) {
    mesh.count = count;
    mesh.visible = count > 0;
    if (count) uploadTransforms(mesh, count);
  }
  // The current pose decides which props need a fallback. Compact the
  // matrices in place and move the fold and colour with each canopy.
  // Keep no references to the crowd after the draw list is ready.
  function drawProps() {
    let nu = 0, nt = 0, nl = 0, ng = 0, nd = 0;
    const u = pr.u, data = u.instanceMatrix.array;
    for (let i = 0; i < canopies.length; i++) {
      const a = canopies[i];
      if (a._held & 1) continue;
      if (nu !== i) data.copyWithin(nu*16, i*16, i*16+16);
      const fold = folded[i];
      if (fold !== phases[nu]) {
        phases[nu] = fold;
        for (let j = 0; j < 4; j++) mo.morphTargetInfluences[j] = max(0, 1-Math.abs(4*fold-j-1));
        u.setMorphAt(nu, mo);
        u.morphTexture.needsUpdate = true;
      }
      u.setColorAt(nu++, col.setHex(a._umb));
    }
    const bK = pr.br.material.uniforms.uK.value, bT = propTime;
    let nb = 0, nm = 0, nr = 0;
    for (const a of couriers) {
      // The scooter stays parked even when its rider has not loaded.
      if (a._held & 32) continue;
      const q = hs(a._cid);
      m4.makeRotationY(a.yaw).setPosition(a.x, a.y + (a.hM || 1.7) * .97, a.z);
      pr.rk.setMatrixAt(nr, m4);
      pr.rk.setColorAt(nr++, col.setHex(K.dlC[q % K.dlC.length]));
    }
    for (const a of extras) {
      const h = a._held;
      if (h & 32) continue; // citizen-avatar.js NOBODY
      const hand = a.sbH;
      const stroller = a.strl && !(h & 2) && nt < 16, trolley = a.trl && !(h & 4) && nl < 16;
      const bag = !(h & 8) && ng < 48 && (hand || a.sit && a.sbg && a.sbg < 4);
      const dog = a.activity === 'dog_walk' && !(h & 16) && nd < 24;
      if (!stroller && !trolley && !bag && !dog && a.smP == null && !(bK > 0 || K.mask > 0)) continue;
      const sy = sin(a.yaw), cy = cos(a.yaw), gy = a._gy ?? a.y;
      const q = hs(a._cid || a.npc?.uuid || 'x');
      // 마스크는 끔 (2026-12-11 사용자: 걷는 동작에서 얼굴에 안 붙고 떠 보임, 아이는 눈을 가림). 머리 본을 따라가게 만들기 전까지 0
      if (nm < 120 && q % 100 < K.mask) { const hy = a.y + (a.hM || 1.6) * (a.sit ? .675 : .868), f = (a.hM || 1.6) * .06; m4.makeRotationY(a.yaw).setPosition(a.x + sy * f, hy, a.z + cy * f); pr.ms.setMatrixAt(nm, m4); pr.ms.setColorAt(nm++, col.setHex([0xf4f4f5, 0x18181b, 0xf4f4f5, 0x93c5fd][q % 4])); }
      if (bK > 0 && nb < 96) { const per = /run|jog/.test(a.activity || '') ? 2 : 4, ph = (bT / per + (q & 1023) / 1024) % 1 / BR_EX; // 입김 (마스크 쓴 사람도 위로 새어 나오는 것으로 같이 둠)
        if (ph < 1) { const hh = a.hM || 1.6, f = hh * .07 + ph * .3; m4.makeScale(.12 + ph * .3, .1 + ph * .22, .12 + ph * .3).setPosition(a.x + sy * f, a.y + hh * (a.sit ? .66 : .86) + ph * .08, a.z + cy * f); pr.br.setMatrixAt(nb, m4); pr.br.setColorAt(nb++, col.setRGB(ph, 0, 0)); } }
      if (a.smP != null && nb < 96) { const ph = a.smP, hh = a.hM || 1.6, f = hh * .08 + ph * .35; m4.makeScale(.08 + ph * .32, .07 + ph * .22, .08 + ph * .32).setPosition(a.x + sy * f, (a._gy ?? a.y) + hh * .87 + ph * .12, a.z + cy * f); pr.br.setMatrixAt(nb, m4); pr.br.setColorAt(nb++, col.setRGB(ph, .95, 0)); } // 담배 연기 한 모금
      // 앉아 쉴 때는 유모차를 앞 왼쪽에, 끌개와 봉지는 왼발 옆에 둔다.
      if (stroller) {
        if (a.sit) m4.makeRotationY(a.yaw + PI / 2).setPosition(a.x + sy * .75 + cy * .45, gy, a.z + cy * .75 - sy * .45);
        else m4.makeRotationY(a.yaw).setPosition(a.x + sy * .7, a.y, a.z + cy * .7);
        pr.st.setMatrixAt(nt, m4);
        pr.st.setColorAt(nt++, col.setHex([0x1e3a5f, 0x52525b, 0xd6c7a1, 0x27272a, 0x6b7a5a, 0x9f1239][(q >>> 4) % 6]));
      }
      if (trolley) {
        if (a.sit) m4.makeRotationY(a.yaw).multiply(m5.makeRotationX(-.443)).setPosition(a.x + sy * .25 + cy * .5, gy, a.z + cy * .25 - sy * .5);
        else m4.makeRotationY(a.yaw).setPosition(a.x + cy * .22 - sy * .58, a.y, a.z - sy * .22 - cy * .58);
        pr.tl.setMatrixAt(nl, m4);
        pr.tl.setColorAt(nl++, col.setHex([0x1f2a44, 0x5b2333, 0x2f4f3a, 0x4b4b52, 0x1c1c1e, 0x7a4b6b][(q >>> 6) % 6]));
      }
      if (bag) {
        let tint;
        m4.makeRotationY(a.yaw);
        if (a.sbg >= 4) {
          // 아이스는 커피가 비치는 갈색, 따뜻한 컵은 종이 흰색.
          m4.multiply(m5.makeScale(.62, .5, .34)).setPosition(hand.x, hand.y + .12, hand.z);
          tint = a.sbg === 4 ? 0x9a7652 : 0xefe9de;
        } else {
          if (hand) m4.multiply(m5.makeRotationX(a.sbS || 0)).setPosition(hand.x, hand.y, hand.z);
          else m4.setPosition(a.x + sy * .3 + cy * .34, gy + .45, a.z + cy * .3 - sy * .34);
          tint = a.sbg === 1 ? 0x1b1b1d : a.sbg === 2 ? 0xe9e8e2 : [0x2f4f3a, 0x8a7b5c, 0x1f2a44, 0x7a2e2e, 0x5b6770][(q >>> 9) % 5];
        }
        pr.sb.setMatrixAt(ng, m4);
        pr.sb.setColorAt(ng++, col.setHex(tint));
      }
      if (dog) {
        const bob = Math.abs(sin((a.p || 0) * PI * 4)) * .03;
        m4.makeRotationY(a.yaw).setPosition(a.x + cy * .55 + sy * .6, a.y + bob, a.z - sy * .55 + cy * .6);
        pr.d.setMatrixAt(nd, m4);
        pr.d.setColorAt(nd++, col.setHex(K.dog[q % K.dog.length]));
      }
    }
    // 플레이어 아바타도 걸을 때 같은 입김 (__game.st: pos = 발, yaw = 바라보는 방향)
    const me = globalThis.__game?.st;
    if (bK > 0 && nb < 96 && me?.mode === 'walk' && me.pos && playerBreath) { const ph = (bT / 4 + .5) % 1 / BR_EX, f = .12 + ph * .3;
      if (ph < 1) { m4.makeScale(.12 + ph * .3, .1 + ph * .22, .12 + ph * .3).setPosition(me.pos.x + sin(me.yaw) * f, me.pos.y + 1.47 + ph * .08, me.pos.z + cos(me.yaw) * f); pr.br.setMatrixAt(nb, m4); pr.br.setColorAt(nb++, col.setRGB(ph, 0, 0)); } }
    canopies.length = extras.length = couriers.length = 0;
    show(pr.rk, nr); show(pr.ms, nm); show(pr.br, nb);
    show(u, nu); show(pr.d, nd); show(pr.st, nt); show(pr.tl, nl); show(pr.sb, ng);
  }
  const parked = new WeakMap(); // keep the parking pose while the rider walks to the door
  const sg = new Uint16Array(128 * 128), sgNext = [0]; // One-based positions in all. 0 ends the cell list.
  // 부품 상자,원기둥을 정점 색과 함께 하나의 지오메트리로 합친다 (인덱스 없이)
  const merge = parts => {
    const pos = [], nor = [], cl = [];
    for (const [g, x, y, z, c] of parts) {
      const n = g.index ? g.toNonIndexed() : g; n.translate(x, y, z);
      pos.push(...n.attributes.position.array); nor.push(...n.attributes.normal.array);
      for (let i = 0; i < n.attributes.position.count; i++) cl.push(c, c, c);
      g.dispose(); n !== g && n.dispose();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3));
    return g;
  };
  const mkProps = () => {
    const C = THREE.CylinderGeometry, B = THREE.BoxGeometry, mk = (g, n) => {
      const m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }), n);
      m.count = 0; m.frustumCulled = false; m.castShadow = true; m.setColorAt(0, col.setHex(0xffffff)); scene.add(m); return m;
    };
    // Baked panel mesh. Use the same slot and transform for the shaft and grasp.
    const {p,c,i} = K.umbrellaMesh, cloth = new THREE.BufferGeometry();
    cloth.setAttribute('position', new THREE.Float32BufferAttribute(p,3));
    cloth.setAttribute('color', new THREE.Float32BufferAttribute(c.flatMap(v=>[v/100,v/100,v/100]),3));
    cloth.setIndex(i); cloth.scale(.001,.001,.001); cloth.computeVertexNormals();
    // Fold the existing 16-ray panel around its ferrule. Alternate the
    // valleys and ridges. The pole, handle and fabric edge keep their length.
    // Only the 3 rings beneath the crown move. Leave vertices 64+
    // untouched so the draw, the grasp and the shadow share one shaft.
    const folds = [.25,.5,.75,1].map(t => {
      const g=cloth.clone(), v=g.attributes.position;
      for(let j=16;j<64;j++) {
        const x=v.getX(j), y=v.getY(j), z=v.getZ(j);
        const r=hypot(x,z), l=hypot(r,y);
        const a=atan2(r,-y)*(1-t)+(j&1 ? .128 : .051)*t, k=l*sin(a)/r;
        v.setXYZ(j,x*k,-l*cos(a),z*k);
      }
      g.computeVertexNormals();
      return g.attributes;
    });
    cloth.morphAttributes.position=folds.map(g=>g.position);
    cloth.morphAttributes.normal=folds.map(g=>g.normal);
    const u = mk(cloth,96);
    // Three.js sizes the weight texture from count on the first write.
    phases.fill(0); mo.morphTargetInfluences.fill(0);
    u.count=96;
    for(let j=0;j<96;j++) u.setMorphAt(j,mo);
    u.morphTexture.needsUpdate=true;
    u.count=0;
    u.material.side = THREE.DoubleSide;
    // 강아지: 몸통, 머리, 주둥이, 귀 대신 꼬리, 다리 4개 (원점 = 발바닥 가운데, +z 앞)
    const L = .17, d = mk(merge([[new B(.17, .15, .4), 0, .27, 0, 1], [new B(.14, .14, .15), 0, .38, .24, 1], [new B(.08, .07, .09), 0, .35, .34, .8], [new B(.03, .03, .14), 0, .34, -.24, 1],
      ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => [new B(.045, L + .02, .045), sx * .06, L / 2, sz * .14, .85])]), 24);
    // 마스크: 얼굴 앞 납작한 상자 (원점 = 마스크 가운데). 눈사람: 공 두 개 + 코 (원점 = 바닥)
    const S = THREE.SphereGeometry, ms = mk(merge([[new B(.11, .07, .03), 0, 0, 0, 1]]), 120), sm = mk(merge([[new S(.42, 10, 8), 0, .4, 0, 1], [new S(.28, 10, 8), 0, 1.02, 0, 1], [new C(.02, .045, .16, 6).rotateX(PI / 2), 0, 1.04, .3, .9]]), 8);
    // 배달 기사 장비: 헬멧(원점 = 머리 위) + 등 배달 상자. 오토바이: 바퀴 둘, 발판, 앞 기둥과 핸들, 안장, 뒤 상자 (원점 = 바닥, +z 앞)
    const rk = mk(merge([[new S(.15, 10, 8), 0, 0, 0, 1], [new B(.36, .34, .3), 0, -.62, -.27, 1.1]]), 8);
    const sc = mk(scooterStub(THREE), 8);
    sc.name = 'npc-parked-scooter'; scooterPaint(sc.material); sc.userData.dress = dressScooter(THREE, scene, sc);
    const kt = mk(merge([...[0, 2.09, 4.19].map(a => [new C(.015, .015, .95, 4), Math.sin(a) * .22, .47, Math.cos(a) * .22, .2]), [new C(.2, .17, .28, 12), 0, .78, 0, 1], [new B(.34, .2, .03), 0, 1.06, 0, 1.15]]), 8);
    // 유모차 (원점 = 바닥 가운데, +z 앞, 손잡이는 뒤 z -.32 높이 .98): 바퀴 넷, 옆 프레임, 바구니 시트, 등받이 위 차양(뒤쪽 반구, 앞이 열림), 아래 장바구니. 천은 인스턴스 색, 프레임과 바퀴는 어둡게
    const Wh = (r, x, z) => [new C(r, r, .04, 10).rotateZ(PI / 2), x, r, z, .16];
    const st = mk(merge([Wh(.11, -.22, -.22), Wh(.11, .22, -.22), Wh(.08, -.2, .3), Wh(.08, .2, .3),
      ...[-1, 1].map(sx => [new B(.025, .025, .78).rotateX(.95), sx * .21, .66, -.08, .3]), ...[-1, 1].map(sx => [new B(.025, .025, .6), sx * .21, .2, .04, .3]),
      [new C(.016, .016, .46, 6).rotateZ(PI / 2), 0, .98, -.32, .25], [new B(.4, .3, .5), 0, .5, .06, 1], [new B(.4, .3, .06).rotateX(.5), 0, .72, -.2, .95],
      [new THREE.SphereGeometry(.22, 10, 6, PI, PI, 0, PI / 2).scale(.9, 1, 1.1), 0, .64, .02, .9], [new B(.36, .1, .4), 0, .2, .02, .35]]), 16);
    // 장바구니 끌개 (원점 = 바퀴 축 가운데 바닥, +z 쪽이 끄는 사람): 바퀴 둘, 25도 기운 틀, 손잡이, 틀 뒤에 매단 천 가방, 아래 받침
    const tlA = .443, tl = mk(merge([Wh(.1, -.17, 0), Wh(.1, .17, 0), ...[-1, 1].map(sx => [new B(.022, .88, .022).rotateX(tlA), sx * .15, .5, .19, .3]),
      [new C(.016, .016, .36, 6).rotateZ(PI / 2), 0, .9, .38, .2], [new B(.32, .48, .22).rotateX(tlA), 0, .44, .06, 1], [new B(.32, .03, .2), 0, .07, -.05, .3]]), 16);
    // 자선냄비: 다리 3개 + 빨간 냄비 + 위 팻말 (원점 = 바닥 가운데). 인스턴스 색이 빨강, 다리는 어둡게
    // 장 본 봉지 (원점 = 손잡이를 쥔 손, 아래로 걸림): 손잡이 고리 둘(손 아래 4~12 cm), 몸통(폭 26, 높이 30, 두께 13 cm), 둥근 바닥
    // 넓은 면이 바깥을 보게(폭은 걷는 방향 z) 들어 다리에 부딪히지 않는다
    const sb = mk(merge([...[-1, 1].map(sz => [new THREE.TorusGeometry(.045, .006, 4, 10, PI).rotateY(PI / 2), 0, -.115, sz * .05, 1]), [new B(.13, .3, .26), 0, -.27, 0, 1], [new THREE.SphereGeometry(.13, 10, 6).scale(.5, .35, 1), 0, -.42, 0, 1]]), 48);
    // 입김: 부드러운 공(원점 = 공 가운데), 인스턴스 색 r에 내쉼 진행(0..1)을 실어 셰이더가 흐리게. g가 있으면 담배 연기(기온과 상관없이 g 세기, 조금 더 회색)
    const br = new THREE.InstancedMesh(new S(.5, 8, 6), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uK: { value: 0 } },
      vertexShader: 'varying float vA;varying float vS;varying vec3 vN;void main(){vA=instanceColor.r;vS=instanceColor.g;vN=normalize(normalMatrix*mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform float uK;varying float vA;varying float vS;varying vec3 vN;void main(){gl_FragColor=vec4(vec3(.93-.12*step(.01,vS)),max(uK,vS)*(1.-vA)*smoothstep(0.,.2,vA)*pow(abs(vN.z),1.5)*.6);}' }), 96);
    br.name = 'npc-breath'; br.count = 0; br.frustumCulled = false; br.renderOrder = 2; for (let i = 0; i < 96; i++) br.setColorAt(i, col.setRGB(0, 0, 0)); scene.add(br);
    return { u, d, kt, ms, sm, rk, sc, br, st, tl, sb };
  };
  const api = {
    placeTalk: placeTalk(), directions,
    // far crowd (ambient-crowd.js): nightlife district weight at x, z (1 inside .7 ntR, 0 past 1.3 ntR) and the umbrella kit
    nightW(x, z) { let w = 0; for (const [a, b] of nts) w = max(w, min(1, max(0, (1.3 * K.ntR - hypot(a - x, b - z)) / (.6 * K.ntR)))); return w; },
    umbKit: () => ({ mesh: K.umbrellaMesh, stride: K.umbrellaStride, colors: K.umb, share: () => umbShare() / 100 }),
    stallSlot, freeWalker, marketWalks, marketAisle, vendorKey, skyAt, skyWalk, skyTurn, skyStep,
    stepBench, slideBench,
    seat(a, clear) {
      if (!P.sbAct.includes(a.activity)) return 0;
      let best = 0, bd = P.sbR; const now = performance.now() / 1e3;
      for (const [nm, ox, oz] of P.bn) inst(nm, a.x, a.z, bd, (e, o) => {
        const x = e[o + 12] + e[o] * ox + e[o + 8] * oz, z = e[o + 14] + e[o + 2] * ox + e[o + 10] * oz, d = hypot(x - a.x, z - a.z);
        if (d >= bd) return;
        // Streaming can put the same bench at another instance index.
        const k = nm + ':' + Math.round(x*100) + ':' + Math.round(z*100);
        // The three park seats have 46 cm slats above the instance origin.
        if (!(seats.get(k) > now)) {
          const s = { k, x, z, y: e[o + 13], seatHeight: .462 * e[o + 5], yaw: atan2(e[o + 8], e[o + 10]) };
          if (clear && !benchPath(a,s,ox ? 1.53 : .9,clear)) return;
          bd = d; best = s;
        }
      });
      if (best) seats.set(best.k, now + 60);
      return best;
    },
    free: k => seats.delete(k),
    // 밤에 집으로 (K.home 시간): 길을 걷던 사람 일부(K.homeP)가 14m 안 아파트, 주택(종류 1, 2) 벽 앞까지 걸어가 들어가 사라진다
    door(a, h) {
      if (!inW(h, K.home) || a.ab || hs(a._cid || a.npc?.uuid || '') % 100 >= K.homeP * 100) return 0;
      let best = 0, bd = 14;
      for (const b of bl(a.x, a.z) || []) {
        if (b.k !== 1 && b.k !== 2 || b.bx !== undefined) continue;
        const cx = Math.max(b.x0, Math.min(b.x1, a.x)), cz = Math.max(b.z0, Math.min(b.z1, a.z)), d = hypot(cx - a.x, cz - a.z);
        if (d < bd && d > .5) { bd = d; best = { k: 'home', x: cx + (a.x - cx) / d * .35, z: cz + (a.z - cz) / d * .35, y: a.y, yaw: atan2(cx - a.x, cz - a.z), s: 1, h: 1 }; }
      }
      return best;
    },
    mul(x, z, h, we) {
      return (globalThis.__game?.news?.crowd?.(x, z) ?? 1) * (rush(h, we) && near(x, z, K.stR, p => p[2] < 0) ? K.stMul : 1) * (near(x, z, K.scR, sch(h, we)) ? K.scMul : 1) * (nite(x, z, h) ? K.ntMul * (we ? K.ntWe : 1) : 1) * (dayHot(x, z, h) ? K.dyMul * (we ? K.ntWe : 1) : 1);
    },
    act: (x, z, h, seed) => runner(x, z, h, seed) ? 'exercise_run' : null,
    // 학교 앞 등하교 시간(ar과 같은 창, K.scR x .7 안): 1 초등학교(아이), 2 중고등학교(학생), 0 아님. 먼 군중(ambient-crowd)의 모습 고르기에 씀
    schoolOut(x, z, h, we) { const s = near(x, z, K.scR * .7, sch(h, we)); return s ? (s[2] ? 2 : 1) : 0; },
    get scAr() { return K.scAr; },
    ar(x, z, h, we, seed, zone) {
      if (runner(x, z, h, seed)) return ar[2 + (seed & 1)];
      const u = (seed >>> 5) % 1000 / 1000, g = seed & 1, s = near(x, z, K.scR * .7, sch(h, we));
      if (s && u < K.scAr) return ar[s[2] ? 2 + g : 5 + g];
      if (u < K.ntAr && nite(x, z, h, K.ntR * .8)) return ar[2 + g];
      if (rush(h, we) && u < K.stAr && near(x, z, K.stR * .6, p => p[2] < 0)) return ar[g];
      if (zone === 'park' && inW(h, K.park) && u < K.parkAr) return ar[7 + g];
      return null;
    },
    ex(px, pz, h, rain, we, low = false, marketX = px, marketZ = pz) {
      // 눈 오는 중이나 폭염, 한파 체감(stayIn): 거리 공연, 벤치 어르신 모임은 쉼. 눈 놀이 날(snowPlay: 눈 오거나 3 cm 넘게 쌓임): 운동장은 축구 대신 눈사람
      const aG = airGrade(), out = [], stayIn = wx() === 'snow' || harshTemp() || aG >= 3, sPlay = snowPlay(wx()), hT = harshTemp() || aG >= 2; /* 폭염, 한파 체감, 미세먼지에도 공연, 모임, 축구 쉼 */
      // 거리 공연: 저녁(주말은 오후부터), 비 오지 않을 때. 공연자는 손짓(wv), 관객은 반원으로 서서 보고 일부는 휴대폰으로 찍는다.
      // 영하(체감 0도 아래)엔 평일 공연이 없고 주말만, 관객도 절반 (손이 얼어 연주가 어렵고 서서 볼 사람이 적음, 추정)
      const bkCold = (globalThis.__game?.weather?.feelsC ?? 99) < 0, bkN = bkCold ? Math.ceil(K.buskN / 2) : K.buskN;
      if (!rain && !stayIn && inW(h, we ? K.buskWe : K.busk)) for (const [la, lo, yw, , key] of P.bk) {
        const bx = toX(lo), bz = toZ(la); if (hypot(bx - px, bz - pz) > 160) continue;
        const id = 'bk:' + (key ?? la); if (bkCold && !we) continue;
        const count = low ? min(4, bkN) : bkN;
        const stage = { id, sin: sin(yw), cos: cos(yw), fans: [], count };
        out.push({ i: id, stage, a: ar[2 + (hs(id) & 1)], x: bx, z: bz, y: yw, ac: 'social_chat', wv: 1e9 });
        // Keep both ends of the same arc, with the same IDs, on smaller devices.
        for (let j = 0; j < count; j++) {
          const k = Math.round(j * (bkN - 1) / (count - 1 || 1));
          const q = hs(id + k), a = yw + (k / (bkN - 1 || 1) - .5) * 2.3, r = 3.4 + (q % 9) * .12, x = bx + sin(a) * r, z = bz + cos(a) * r;
          out.push({ i: id + ':' + k, stage, a: ar[[0, 1, 2, 3, 3, 2, 5, 7][q % 8]], x, z, y: atan2(bx - x, bz - z), ac: 'social_chat', ph: q % 3 === 0 });
        }
      }
      // 설날, 추석 당일(lunarPhase 2)은 노점 상인과 전통시장 흥정 장면 없음 (대부분 당일 문을 닫음, 추정; 가게 셔터 lib/shop-hours.js openDay.lunar와 같은 날)
      const t = +now(), lunarOff = lunarPhase(t) === 2, regular = h >= K.vend[0] && h < K.vend[1];
      const stalls = [];
      if (!lunarOff) for (const [nm, ox, oz, dy] of vendors) inst(nm, px, pz, K.vendR, (e, o, i) => {
        const central = nm === 'myeongdong-central', market = nm === 'market-stall-awning' || central;
        const cx = e[o + 12], cz = e[o + 14], sx = e[o + 8], sz = e[o + 10];
        if (!(market && shopHours.streetStallOpen ? shopHours.streetStallOpen(cx, cz, h, t) : regular || nm === 'street-stall-sellers')) return;
        const id = central ? vendorKey(cx,cz) : 'vd:' + nm + i;
        const q = hs(id), x = cx + e[o] * ox + sx * oz, z = cz + e[o + 2] * ox + sz * oz;
        const vendor = { i:id, a:ar[[nm === 'street-stall-sellers' ? 0 : 4, 8, 7, 1][q % 4]], x, z, y:atan2(sx,sz) + dy, ac:'work_focus', ph:0 };
        if (!central) return out.push(vendor);
        // 명동8길은 매대 앞이 보도이고 뒤편 일자리는 보도 밖일 수 있다.
        // 상인만 지상 빈터를 허용하며 매대, 건물, 지하철 출구는 양쪽 모두 피한다.
        if (!ok(cx + sx * 1.35, cz + sz * 1.35) || !ok(x, z, true)) return;
        vendor.stall = id;
        const job = { vendor, d:hypot(cx-marketX,cz-marketZ) };
        stalls.push(job);
        // 저녁엔 손님이 늘어난다. 악천후엔 밖에 서서 먹지 않는다.
        if (rain || stayIn || h < 17 && (q & 1)) return;
        // 주문하는 사람 정면은 비워 두고 양쪽의 실제 보도 중 한쪽을 고른다.
        for (const side of [1,-1]) {
          const dx = (q & 2 ? -.78 : .78) * side;
          const x = cx + e[o] * dx + sx * 1.28, z = cz + e[o + 2] * dx + sz * 1.28;
          if (!ok(x,z) || hypot(x-px,z-pz) < .68) continue;
          // 한국 날짜는 새 손님을 고를 때만 쓴다. 이미 보이는 사람의 자리와 상인은 그대로다.
          const guestSeed = hs(floor((t + 9*36e5)/864e5) + ':' + id);
          job.guest = { i:'guest:' + id, stall:id, guestSeed, a:ar[2 + ((guestSeed >>> 15) & 1)], x, z, y:atan2(cx-x,cz-z), ac:'errand_shop', ph:0 };
          break;
        }
      });
      // 기존 보행자 정원 안에서만 섞는다. 저사양은 가까운 한 곳, 그 외는 세 곳.
      stalls.sort((a,b) => a.d - b.d);
      for (let j=0; j<min(low ? 1 : 3, stalls.length); j++) {
        const {vendor,guest} = stalls[j];
        out.push(vendor);
        if (guest && j < 2) {
          // 한꺼번에 등장한 두 사람이 같은 프레임에 음식을 받지 않게 한다.
          guest.snackDelay = 2 + 2*j + (guest.guestSeed >>> 24)/256;
          out.push(guest);
        }
      }
      // 추운 날(체감 3도 아래)엔 어르신이 경로당, 집 안에 머물러 바깥 모임이 1/3로 준다 (추정)
      const ccCold = (globalThis.__game?.weather?.feelsC ?? 99) < 3 ? 9 : 3;
      if (!rain && !stayIn && inW(h, [K.circle])) for (const [nm] of P.bn) inst(nm, px, pz, K.circleR, (e, o, i) => {
        const id = 'cc:' + nm + i, q = hs(id); if (q % ccCold) return;
        const fx = e[o + 8], fz = e[o + 10], n = 2 + (q >>> 3) % 2, cx = e[o + 12] + fx * 2.3, cz = e[o + 14] + fz * 2.3;
        for (let k = 0; k < n; k++) {
          const a = (q % 628) / 100 + k * 2 * PI / n, x = cx + sin(a) * .8, z = cz + cos(a) * .8;
          out.push({ i: id + ':' + k, a: ar[7 + ((q >> k) & 1)], x, z, y: atan2(cx - x, cz - z), ac: 'social_chat', ph: 0, circle: { key: id, slot: k, size: n, kind: 'park' } });
        }
      });
      // 버스 정류장 대기줄: 쉘터(InstancedMesh 'bus-stops', 도로 쪽 열린 면이 -z) 앞에 출퇴근 시간 3~6명, 낮 1~2명, 밤 0~1명이 도로 쪽을 보고 선다
      if (h >= 5.5) inst('bus-stops', px, pz, K.stopR, (e, o, i) => {
        const id = 'bq:' + i, q = hs(id), n = rush(h, we) ? 3 + q % 4 : h < 21 ? 1 + q % 2 : q % 2, yaw = atan2(e[o + 8], e[o + 10]) + PI;
        for (let k = 0; k < n; k++) {
          const lx = (k - (n - 1) / 2) * .85 + ((q >>> k) % 3 - 1) * .12, lz = -.2 - ((q >>> (k + 3)) & 1) * .4; // 지붕 아래. 더 나가면 좁은 보도에서 연석을 넘어 버스가 못 들어온다
          out.push({ i: id + ':' + k, a: ar[[0, 1, 2, 3, 0, 1, 7, 8, 5][(q >>> (k * 2)) % 9]], x: e[o + 12] + e[o] * lx + e[o + 8] * lz, z: e[o + 14] + e[o + 2] * lx + e[o + 10] * lz, y: yaw + ((q >>> k) % 5 - 2) * .25, ac: 'commute_transit', ph: (q >>> k) % 3 === 0 });
        }
      });
      // 하교 마중: 평일 초등학교 하교 시간(K.pick), 학교에서 가장 가까운 보도에 보호자 3~7명이 학교 쪽을 보고 기다린다.
      // 시간이 지나면 아이가 하나둘 나와 보호자 옆에서 손을 흔든다. 보호자는 엄마, 아빠, 조부모, 일하다 온 사람
      // 방학(lib/kr-holidays.js breakNow, 학교 달력 추정)에는 하교가 없다. 비 오는 날은 오히려 마중 나오는 보호자가 많아 비에도 그대로 둔다(우산은 npc 우산 규칙)
      // 졸업식, 입학식 날(lib/kr-holidays.js schoolCeremony, 추정) 10~12시 반: 학교 셋 중 넷에 가까이 가족 6~11명이 모이고 아이가 많이 나와 있다 (같은 자리 규칙)
      const cer = !we && h >= 10 && h < 12.5 && schoolCeremony();
      if (cer || (!we && !breakNow() && inW(h, [K.pick]))) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [sx, sz, t] of grid.get(floor(px / G + i) + ',' + floor(pz / G + j)) || []) {
        if (t || hypot(sx - px, sz - pz) > K.pickR) continue;
        const id = 'pk:' + (sx | 0) + ',' + (sz | 0), q = hs(id), g = gate(sx, sz); if (!g || q % 5 > (cer ? 3 : 2)) continue;
        const n = cer ? 6 + q % 6 : 3 + q % 5, fy = atan2(sx - g[0], sz - g[1]), used = [], free = (x, z) => ok(x, z) && used.every(([a, b]) => hypot(a - x, b - z) > .75) && used.push([x, z]), fr = cer ? .6 : (h - K.pick[0]) / (K.pick[1] - K.pick[0]);
        for (let k = 0; k < n; k++) {
          // 보도 폭이 좁으니 기본 자리(학교 반대편 반원)가 보도가 아니면 옆, 뒤, 가까운 자리를 차례로 본다
          const u = hs(id + k), a0 = fy + PI + (k / max(1, n - 1) - .5) * 1.9, r0 = 1.6 + (u % 7) * .2;
          let x, z, f = 0;
          for (const [da, rm] of [[0, 1], [PI / 2, 1], [-PI / 2, 1], [0, .5], [PI, .6], [PI / 2, 1.8], [-PI / 2, 1.8]]) { x = g[0] + sin(a0 + da) * r0 * rm; z = g[1] + cos(a0 + da) * r0 * rm; if (free(x, z)) { f = 1; break; } }
          if (!f) continue;
          const key = id + ':' + k;
          const guardian = { i: key, a: ar[[1, 3, 0, 8, 7, 1, 4, 3][u % 8]], x, z, y: fy + ((u >>> 4) % 5 - 2) * .2, ac: 'social_chat', ph: u % 3 === 0 };
          out.push(guardian);
          if ((u >>> 9) % 100 >= fr * 130) continue;
          const kx = x + sin(fy) * .7 + cos(fy) * .35, kz = z + cos(fy) * .7 - sin(fy) * .35;
          if (!free(kx,kz)) continue;
          guardian.ph = false;
          guardian.circle = { key, slot: 0, size: 2, kind: 'guardian' };
          out.push({ i: id + ':c' + k, a: ar[5 + ((u >>> 3) & 1)], x: kx, z: kz, y: fy + PI, ac: 'social_chat',
            circle: { key, slot: 1, size: 2, kind: 'pupil', greet: (u >>> 12) % 3 === 0 } });
        }
      }
      // 점심시간 직장인: 평일 식당 밀집 거리의 식당 세 곳 중 한 곳 앞에 11:40~12:25 2~5명 줄(가게 쪽을 보고 일부는 휴대폰),
      // 12:25~13:15엔 밥 먹고 나온 동료 2~4명이 둥글게 서서 이야기한다 (손짓 일부)
      if (!we && inW(h, [K.lunch])) around(SG.lu, px, pz, K.luR, p => {
        const id = 'lu:' + (p[0] | 0) + ',' + (p[1] | 0), q = hs(id); if (q % 3) return;
        const ar0 = u => [0, 1, 0, 1, 2, 3, 4][u % 7];
        if (h < K.lunch[0] + .75) grp(out, id, p, 2 + q % 4, (k, u) => [ar0(u), (k - .5) * .85, .5 + (u % 3) * .1, ((u >>> 5) % 3 - 1) * .3, { ac: 'lunch_local', ph: u % 3 === 0 }]);
        else {
          // q % 3 already chose this site. Use different bits for the group size.
          // Low spec draws only the first pair, in the same places as high.
          const n = 2 + (q >>> 12) % 3;
          grp(out, id + 'c', p, low ? 2 : n, (k,u) => {
            const a = k * 2 * PI / n;
            return [ar0(u), -2 + sin(a) * .75, -1.2 + cos(a) * .75, PI + a,
              { ac: 'lunch_local', circle: { key: id + 'c', slot: k, size: n, kind: 'meal' } }];
          });
        }
      });
      // 심야 편의점: 22시~새벽 3시 반, 편의점 두 곳 중 한 곳 앞에 1~3명 (청년, 일 끝난 사람). 대부분 휴대폰을 보거나 마주 보고 이야기
      if (inW(h, K.late)) around(SG.cv, px, pz, K.cvR, p => {
        const id = 'cv:' + (p[0] | 0) + ',' + (p[1] | 0), q = hs(id); if (q & 1 || rain && q % 3) return;
        const n = 1 + q % 3; grp(out, id, p, n, (k, u) => [[2, 3, 4, 2, 0][u % 5], k * .9 - .45, -.9 - (k & 1) * .5, k ? -PI / 2 : n < 2 ? PI : PI / 2, { ac: 'social_chat', ph: u % 4 > 0 }]);
      });
      // 시장 흥정: 9시~19시 반, 시장 앞 보도에 상인(일하는 사람, 할머니)과 손님이 마주 서서 손짓한다. 2~4쌍, 비 오면 1쌍.
      // 설날, 추석 앞 사흘(lunarEve)은 제수 장보기로 두 쌍 더 (비 와도 2쌍, 추정)
      // 그 동네 김장 적기(weather.kimjang().on: 평년 하루 평균 5도 아래로 내려간 날부터 14일, 추정)엔 배추, 무, 고춧가루 장보기로 한 쌍 더
      const mkEve = lunarEve(+now()) ? 2 : globalThis.__game?.weather?.kimjang?.()?.on ? 1 : 0;
      if (!lunarOff && inW(h, [K.mkH])) around(SG.mk, px, pz, K.mkR, p => {
        const id = 'mk:' + (p[0] | 0) + ',' + (p[1] | 0), q = hs(id), n = (rain ? 1 : 2 + q % 3) + mkEve;
        grp(out, id, p, n * 2, (k, u) => {
          const j = k >> 1, sx = (j - (n - 1) / 2) * 2.6, v = k & 1;
          const circle = { key: id + ':' + j, slot: v, size: 2, kind: v ? 'customer' : 'vendor' };
          return v ? [[1, 8, 7, 3, 1][u % 5], sx, -.75, 0, { ac: 'errand_shop', circle }] :
            [[4, 8, 4, 7][u % 4], sx, .25, PI, { ac: 'work_focus', circle }];
        });
      });
      // 주말 교회와 성당(10:30~13:30 예배 뒤), 절(9~16시): 세 곳 중 두 곳 앞에 2~3명씩 작은 무리로 서서 인사하고 이야기한다. 어르신이 많다
      // 종교 명절(holyDay)엔 그 종교의 모든 곳 앞에 한 무리 더, 그날 시간대에 (평일이어도, 추정)
      // 서울 밖은 십자탑 자리와 전국 절 목록으로(chAround)
      // 교회와 성당(p[2] 0)의 주일 예배는 일요일만(토요일, 평일 공휴일엔 없음; 지방 regional-crowd churchK와 같음), 절은 쉬는 날 모두
      const hd = holyDay(+now()), sun = kstDate(+now()).wd === 0;
      if ((we || hd) && !rain) chAround(px, pz, K.chR, p => {
        const hk = hd && hd.k === (p[2] ? 1 : 0), wk = p[2] ? we : we && sun; if (!wk && !hk) return;
        if (!inW(h, hk ? (wk ? [K.chH[p[2]], hd.w] : [hd.w]) : [K.chH[p[2]]])) return;
        const id = 'ch:' + (p[0] | 0) + ',' + (p[1] | 0), q = hs(id); if (!hk && q % 3 > 1) return;
        const m = 2 + q % 2 + !!hk; grp(out, id, p, m * 3 - (q >>> 4) % 2, (k, u) => {
          const gi = k / 3 | 0, a = (k % 3) * 2 * PI / 3 + gi, cx = (gi - (m - 1) / 2) * 3;
          return [p[2] ? [7, 8, 8, 7, 1][u % 5] : [8, 7, 0, 1, 8, 5, 6, 1][u % 8], cx + sin(a) * .7, -1.2 + cos(a) * .7, PI + a, { ac: 'social_chat', circle: { key: id + ':' + gi, slot: k % 3, size: 3, kind: 'gather' } }];
        });
      });
      // 학교 운동장 축구 (manifest.playgrounds [중심 x, z, 주축 각, 반길이, 조회대 쪽 반폭]): 평일 방과 후, 주말 낮에 비 오지 않으면
      // 운동장 셋 중 둘(주말 둘 중 하나)에서 6~12명이 축을 따라 앞뒤로 뛰고(달리기 동작, 2점 경로를 오감), 양쪽 골대 앞에 골키퍼가 선다. 주말엔 청년도 섞인다
      const PG = pgF();
      if (PG && !rain && !sPlay && !hT && inW(h, [we || breakNow() ? K.fbWe : K.fb])) /* 방학 평일은 주말처럼 낮부터 */ for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [mx, mz, t, L, g] of PG[(floor(px / 500) + i) + ',' + (floor(pz / 500) + j)] || []) {
        if (hypot(mx - px, mz - pz) > K.fbR || L < 14) continue;
        const id = 'fb:' + (mx | 0) + ',' + (mz | 0), q = hs(id); if (q % (we ? 2 : 3) > (we ? 0 : 1)) continue;
        const ux = cos(t), uz = sin(t), W = max(4, Math.abs(g)), at = (a, b) => [mx + a * ux - b * uz, mz + a * uz + b * ux], n = 6 + q % 7;
        for (let k = 0; k < n; k++) {
          const u = hs(id + k), r = v => ((u >>> v) % 1000) / 500 - 1, a1 = r(0) * (L - 8), b1 = r(10) * W * .8, a2 = max(8 - L, min(L - 8, a1 + (r(20) > 0 ? 1 : -1) * (8 + (u % 12)))), b2 = b1 * .6 + r(5) * W * .3;
          const [x1, z1] = at(a1, b1), [x2, z2] = at(a2, b2);
          out.push({ i: id + ':' + k, a: ar[we && u % 3 === 0 ? 2 + (u & 1) : 5 + (u % 5 === 0)], x: x1, z: z1, y: atan2(x2 - x1, z2 - z1), ac: 'exercise_run', pts: [x1, z1, x2, z2] });
        }
        for (const e of [-1, 1]) { const [x, z] = at(e * (L - 5), 0), u = hs(id + e); out.push({ i: id + ':g' + e, a: ar[5 + (u & 1)], x, z, y: atan2(mx - x, mz - z), ac: 'social_chat', wv: u % 3 ? 0 : 1e9 }); }
      }
      // 눈 오는 날, 눈 쌓인 날(snowPlay) 눈사람: 운동장 가운데 쪽에 눈사람(소품)을 둘러싼 아이 2~4명 (손짓 일부). 7~18시, 운동장 둘 중 하나
      if (snowPlay(wx()) && h >= 7 && h < 18 && PG) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [mx, mz, t, L] of PG[(floor(px / 500) + i) + ',' + (floor(pz / 500) + j)] || []) {
        if (hypot(mx - px, mz - pz) > K.fbR) continue;
        const id = 'sn:' + (mx | 0) + ',' + (mz | 0), q = hs(id); if (q & 1) continue;
        const cx = mx + cos(t) * L * .3, cz = mz + sin(t) * L * .3, n = 2 + q % 3;
        for (let k = 0; k < n; k++) { const a = k * 2 * PI / n + (q % 7), x = cx + sin(a) * 1.1, z = cz + cos(a) * 1.1; out.push({ i: id + ':' + k, a: ar[5 + ((q >>> k) & 1)], x, z, y: atan2(cx - x, cz - z), ac: 'social_chat', wv: (q >>> (k + 3)) % 3 ? 0 : 1e9 }); }
      }
      // 배달 기사: 점심, 저녁, 밤 배달 시간(K.dlv)에 플레이어 근처 아파트, 주택 몇 곳(15분마다 바뀜) 앞 보도에 오토바이를 세우고
      // 헬멧과 배달 상자를 멘 기사가 건물 벽(현관)까지 뛰어갔다 돌아오기를 되풀이한다 (2점 경로, 달리기). 최대 K.dlMax명
      // 비 오는 날도 배달은 한다(주문이 조금 늘어 자주 보임, 카드 자료 +0~14 %라 약 1할, 추정). 눈 오거나 길이 얼면 오토바이 배달을 멈추는 곳이 많아 없다 (traffic-ext/freight.js dlvStop과 같은 규칙)
      const dlStop = wx() === 'snow' || globalThis.__game?.weather?.icy === true, dlN = rain ? Math.round(K.dlN * .9) : K.dlN, dlM = K.dlMax;
      if (inW(h, K.dlv) && !dlStop) { let nd = 0; const sl = floor(h * 4);
        for (const b of bl(px, pz) || []) {
          if (nd >= dlM || b.k !== 1 && b.k !== 2 || b.bx !== undefined) continue;
          const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2; if (hypot(cx - px, cz - pz) > K.dlR) continue;
          const id = 'dl:' + (b.x0 | 0) + ',' + (b.z0 | 0), q = hs(id + sl); if (q % dlN) continue;
          const g = gate(cx, cz, 45); if (!g) continue;
          const dx = max(b.x0, min(b.x1, g[0])), dz = max(b.z0, min(b.z1, g[1])), L = hypot(g[0] - dx, g[1] - dz); if (L < 4 || L > 30) continue;
          const ex = dx + (g[0] - dx) / L * .45, ez = dz + (g[1] - dz) / L * .45; nd++;
          out.push({ i: id + ':r', a: ar[[4, 2, 4, 0][q % 4]], x: g[0], z: g[1], y: atan2(ex - g[0], ez - g[1]), ac: 'exercise_run', pts: [g[0], g[1], ex, ez] });
        } }
      // 고속도로 휴게소(props/rest-areas.js scene.userData.restLots, 지방만): 차에서 내린 사람이 주차 칸 사이 흰 선을 따라 건물 앞 차양까지
      //   걸어갔다 돌아오고(3점 경로), 몇 명은 차양 아래 서서 쉬거나 휴대폰을 본다. 사람 수는 휴게소 차 드나듦과 같은 시간, 요일 비(traffic-ext/rest-stops.js
      //   restShare: 낮 1, 새벽 .15, 주말 1.13, 명절, 눈 오는 날)에 맞춤. 비 오면 걷는 사람 .6. 자리, 수는 추정(방문객 수 자료 없음). 플레이어 REST_R m 안 휴게소만
      const RL = scene?.userData?.restLots;
      if (RL?.size) { const rs = restShare(h), ws = rs * (rain ? .6 : 1);
        for (const L of RL.values()) {
          if (!Number.isFinite(L.fu)) continue;
          const at = (u, n) => [L.ox + L.ux * u + L.nx * n, L.oz + L.uz * u + L.nz * n], [cx, cz] = at(L.fu, L.fn); if (hypot(cx - px, cz - pz) > REST_R) continue;
          const id = 'ra:' + L.id, nW = Math.round(REST_WALK * ws), nS = Math.round(REST_STAND * rs), f0 = L.fu - L.fw / 2 + 1.5, f1 = L.fu + L.fw / 2 - 1.5, nL = floor((L.lu1 - L.lu0) / 2.5);
          for (let k = 0; k < nW && nL > 0; k++) {
            const q = hs(id + ':w' + k), u = L.lu0 + 2.5 * (1 + q % (nL - 1 || 1)), uf = max(f0, min(f1, u + ((q >>> 8) % 9 - 4))), P = [at(u, L.nA + 16), at(u, L.fn - 5), at(uf, L.fn + .5)];
            if (!P.every(([x, z]) => L.ok?.(x, z) ?? true)) continue;
            out.push({ i: id + ':w' + k, a: ar[[0, 1, 4, 7, 8, 5, 2, 3][q % 8]], x: P[0][0], z: P[0][1], y: atan2(P[1][0] - P[0][0], P[1][1] - P[0][1]), ac: 'errand_shop', pts: P.flat() });
          }
          for (let k = 0; k < nS; k++) {
            const q = hs(id + ':s' + k), uf = f0 + (q % 1000) / 1000 * (f1 - f0), [x, z] = at(uf, L.fn - 1 + (q >>> 10) % 3), [tx, tz] = at(uf, L.nA);
            if (!(L.ok?.(x, z) ?? true)) continue;
            out.push({ i: id + ':s' + k, a: ar[[0, 1, 7, 8, 4, 2][q % 6]], x, z, y: atan2(tx - x, tz - z), ac: 'social_chat', ph: q % 3 === 0 });
          }
        } }
      // 주유소 직원(traffic-ext/fuel-stations.js 지방 앞마당, __game.fuelStations, fuelStationsOsm drawn()): 간판 이름(streamer signInfo, 주유소 FUEL_SIGN m 안)이
      //   셀프가 아닌 곳(lib/fuel-self.js, city-interact 주유 값과 같은 규칙, 전국 셀프 61 %)만 작업복 직원이 주유기 섬 옆 차로 쪽에 선다.
      //   한 명은 FUEL_H, 반쯤은 둘째가 FUEL_H2 시간(영업, 근무 시간은 추정). 이름 모르는 앞마당은 셀프인지 몰라 비움
      const FS = CI?.fuelPrice?.self, G0 = globalThis.__game;
      if (FS && inW(h, [FUEL_H])) for (const k of ['fuelStations', 'fuelStationsOsm']) for (const q of G0?.[k]?.drawn?.() || []) {
        if (hypot(q.x - px, q.z - pz) > FUEL_R) continue;
        const nm = fuelName(q); if (!nm || selfStation(FS, nm)) continue;
        const u = hs('fs:' + q.key), c = cos(q.yaw), sn = sin(q.yaw), n = 1 + (u % 2 === 0 && inW(h, [FUEL_H2]));
        for (let j = 0; j < n; j++) {
          const sd = j ? -1 : 1, lx = sd * 2.85 * (q.sd || 1), lz = (j ? 1.6 : -1.6) * (q.sl || 1), x = q.x + lx * c + lz * sn, z = q.z - lx * sn + lz * c;
          out.push({ i: 'fs:' + q.key + ':' + j, a: ar[4], x, z, y: atan2(sd * c, -sd * sn), ac: 'work_focus', wv: (u >>> 4) % 3 ? 0 : 1e9 });
        }
      }
      // 농사철 농부(traffic-ext/farm-vehicles.js __game.farmVehicles near, fw): 세워 둔 트랙터 옆에서 일하는 사람 한 명. 낮, 농사철, 비와 눈, 폭염 낮,
      //   명절은 farmWork, farmHol이 이미 fw에 담음(밤이면 0). 트랙터마다 해시가 fw x FARMER_K 아래일 때만. 어르신 몫은 농가인구 고령 비율(FARM_OLD)
      const FV = G0?.farmVehicles, fwk = (FV?.fw || 0) * FARMER_K;
      if (fwk > 0) for (const [, x0, z0, yaw, kd] of FV.near || []) {
        if (kd || hypot(x0 - px, z0 - pz) > FARMER_R) continue;
        const id = 'fm:' + (x0 | 0) + ',' + (z0 | 0), q = hs(id); if ((q % 1000) / 1000 >= fwk) continue;
        const sd = q & 1 ? 1 : -1, c = cos(yaw), sn = sin(yaw), lx = sd * 2.4, lz = ((q >>> 3) % 3 - 1) * .8, x = x0 + lx * c + lz * sn, z = z0 - lx * sn + lz * c;
        out.push({ i: id, a: ar[((q >>> 6) % 1000) / 1000 < FARM_OLD ? 7 + ((q >>> 16) & 1) : 4], x, z, y: atan2(x0 - x, z0 - z), ac: 'work_focus' });
      }
      // 평일 오전, 오후 커피 타임(K.cof): 바닥 면적 K.cfA㎡ 이상 큰 상업 건물(오피스로 추정) 앞 보도에 직장인 2~4명이 둥글게 서서
      // 잠깐 이야기한다 (일부 휴대폰). 15분마다 바뀌고 최대 K.cfMax무리. 아파트 단지(종류 1, 큰 바닥) 앞에는 작업복 차림 경비원 한 명(K.grd 시간)
      if (!rain && (!we && inW(h, K.cof) || inW(h, [K.grd]))) { let nc = 0, ng = 0; const sl = floor(h * 4);
        for (const b of bl(px, pz) || []) {
          if (b.bx !== undefined || b.k !== 1 && b.k !== 3) continue;
          const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, A = (b.x1 - b.x0) * (b.z1 - b.z0); if (hypot(cx - px, cz - pz) > K.cfR) continue;
          const id = (b.k === 3 ? 'cf:' : 'gd:') + (b.x0 | 0) + ',' + (b.z0 | 0), q = hs(id + (b.k === 3 ? sl : ''));
          if (b.k === 3 && !we && inW(h, K.cof) && A >= K.cfA && nc < K.cfMax && !(q % K.cfN)) {
            nc++; const n = 2 + q % 3; grp(out, id, [cx, cz], n, (k, u) => { const a = k * 2 * PI / n; return [u % 3 ? (u & 1) : 2 + (u & 1), sin(a) * .7, -1.6 + cos(a) * .7, PI + a, { ac: 'cafe_break', ph: u % 4 === 0 }]; });
          } else if (b.k === 1 && inW(h, [K.grd]) && A >= K.gdA && ng < K.gdMax && !(q % K.gdN)) { ng++; grp(out, id, [cx, cz], 1, () => [4, 1.4, -.6, PI, { ac: 'work_focus' }]); }
        } }
      // 12월 1~31일 자선냄비(구세군 거리 모금은 12월 31일까지, 2025-11-28 뉴시스; K.sa 시간): 큰 역 앞 보도에 종을 흔드는 봉사자 1명(손짓)과 빨간 냄비(소품), 3분마다 바뀌는 0~2명이 멈춰 서서 넣는다
      const dn = now();
      if ((k => k.getUTCMonth() === 11)(new Date(+dn + 9 * 36e5)) && /* 한국 날짜 */ inW(h, [K.sa])) for (const [la, lo] of P.sa || []) {
        const x0 = toX(lo), z0 = toZ(la); if (hypot(x0 - px, z0 - pz) > K.saR) continue;
        const id = 'sa:' + la, sl = floor(h * 20), nd = hs(id + sl) % 3;
        grp(out, id, [x0, z0], 2 + nd, (k, u) => k ? [[1, 8, 0, 3, 7, 5][(u + sl) % 6], ((k & 1) - .5) * .9, -1.4, 0, { ac: 'errand_shop', ph: 0 }] : [[0, 1, 2][u % 3], 0, 0, PI, { ac: 'work_focus', wv: 1e9 }]);
      }
      // 도시 뉴스 행사(public/news/news.js gather): 축제 관객, 장날 손님이 행사 중심을 보고 선다. 보도, 빈자리만
      let nn = 0; const nw = [];
      // 통제 지점 수신호 경찰과 마라톤 주자(rd)는 차도 위라 보도 검사 없이, 주자(rn)는 젊은 사람 모습으로 코스(pts)를 따라 달린다
      for (const g of globalThis.__game?.news?.gather?.(px, pz) || []) if (nn < 44 && (g.rd || ok(g.x, g.z))) { nn++; nw.push({ i: g.i, a: (g.rn ? ar[2 + (g.q & 1)] : ar[[0, 1, 2, 3, 5, 6, 7, 8, 4][g.q % 9]]) || ar[0], x: g.x, z: g.z, y: g.y, ac: g.ac, ph: g.ph, wv: g.wv, pts: g.pts }); }
      // 사건 사람을 앞에 두어 자리 한도에 먼저 든다 (정류장 대기줄 같은 평소 사람은 뒤)
      return nw.concat(out);
    },
    // Standalone scenes can settle and draw the props in one call.
    props(all, rain, bT) { api.prepareProps(all, rain, bT)(); },
    prepareProps(all, rain, bT = performance.now() / 1e3) {
      if (!pr) pr = mkProps();
      // 서로 비켜 걷기: 0.6m 안으로 겹친 두 사람(앉은 사람, 넘어진 사람, 보호자와 아이 짝 제외)을 서로 옆으로 조금씩 밀어낸다 (프레임마다 겹친 거리의 30%)
      if (all?.length > 1) {
        // Prepend in reverse so a push across a cell boundary still sees the original order.
        sg.fill(0);
        for (let p = all.length; p; --p) {
          const a = all[p - 1];
          if (a.ab || a.sit || a.kdT > 0 || a.y == null) continue;
          const k = cellKey(floor(a.x), floor(a.z));
          sgNext[p] = sg[k];
          sg[k] = p;
        }
        for (const a of all) {
          // 횡단 대기자는 뒤에서 밀어도 차도로 밀려나지 않는다.
          if (a.ab || a.xg || a.sit || a.stall || a.kdT > 0 || a.y == null) continue;
          let gx = floor(a.x), gz = floor(a.z);
          for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
            for (let p = sg[cellKey(gx + i, gz + j)]; p; p = sgNext[p]) {
              const b = all[p - 1];
              if (b === a || Math.abs(a.y - b.y) > 1.5 || b.npc?.guardianUuid === a.npc?.uuid || a.npc?.guardianUuid === b.npc?.uuid || a.cmp === b.npc?.uuid || b.cmp === a.npc?.uuid || a.st?.go || b.st?.go || a.st?.scene && b.st?.scene) continue;
              const dx = a.x - b.x, dz = a.z - b.z;
              if (Math.abs(dx) >= .6 || Math.abs(dz) >= .6) continue;
              const d = hypot(dx, dz); if (d >= .6) continue;
              const ux = d > 1e-3 ? dx / d : sin(a.yaw + PI / 2), uz = d > 1e-3 ? dz / d : cos(a.yaw + PI / 2);
              const m = (.6 - d) * .3 * (a.wt > 9 ? .2 : 1);
              a.x += ux * m; a.z += uz * m;
              // A nudge can cross a cell edge before the next bucket.
              gx = floor(a.x); gz = floor(a.z);
            }
          }
        }
      }
      const w = wx(), sn = w === 'snow', ps = parasolOn(K.psol, w), PS = K.psol, ub = umbShare(); let nu = 0, nk = 0, ns = 0, nr = 0;
      const bK = breathK(globalThis.__game?.weather?.liveData?.tempC); pr.br.material.uniforms.uK.value = bK;
      const onset=dry && rain;
      dry=!!(!rain && all?.length);
      let lastSolo = -1;
      canopies.length = extras.length = couriers.length = 0;
      const gear = rain || ps || sn, air = bK > 0 || K.mask > 0;
      for (const a of all || []) {
        const was=a.soloCanopy, solo=was?.solo, prep=a.liftGrip;
        if (prep) a.liftGrip=null;
        a.soloCanopy = null;
        // The first shared sample only reserves a grip. If the rain
        // stops before the reach begins, only an existing owner has
        // a canopy to put away.
        if (a.passGrip && (a.y == null || a.kdT > 0 || a.ab || a.sit ||
            !rain && !a.passGrip.t && !a.passGrip.fromSolo)) a.passGrip = null;
        if (a.y == null || a.kdT > 0 || a.ab) continue;
        // In mild weather most pedestrians have no props or breath to draw.
        const extra = air || a.smP != null || a.strl || a.trl || a.sbH || a.sbg || a.activity === 'dog_walk';
        if (!gear && !solo && !a.passGrip && !a._cid?.startsWith('dl:') &&
            !a._cid?.startsWith('sn:') && !a._cid?.startsWith('sa:')) {
          if (extra) extras.push(a);
          continue;
        }
        const sy = Math.sin(a.yaw), cy = Math.cos(a.yaw), q = hs(a._cid || a.npc?.uuid || 'x');
        if (nr < 8 && a._cid?.startsWith('dl:') && a.pts?.length === 4) {
          const c = K.dlC[q % K.dlC.length], P = a.pts;
          couriers.push(a);
          if (!parked.has(P)) parked.set(P, parkingPose(THREE, P, a.y, globalThis.__game?.surfaceAt));
          { const e = parked.get(P).elements; if (e[0] || e[8]) if (takenBikes(scene).has(bikeKey(e[12], e[14]))) parked.get(P).makeScale(0, 0, 0).setPosition(0, -9999, 0); } // the player rode off on it
          pr.sc.setMatrixAt(nr, parked.get(P)); pr.sc.setColorAt(nr++, col.setHex(c));
          continue;
        }
        if (extra) extras.push(a);
        if (ns < 8 && a._cid?.startsWith('sn:') && a._cid.endsWith(':0')) { m4.makeRotationY(a.yaw + PI).setPosition(a.x + sy * 1.1, a.y, a.z + cy * 1.1); pr.sm.setMatrixAt(ns, m4); pr.sm.setColorAt(ns++, col.setHex(0xf8fafc)); }
        const sun = !rain && ps && !a.strl && !a.trl && !a.sit && !a.stall && (q >>> 3) % 100 < PS.p; // 양산 (K.psol, 추정)
        if (a.passGrip && (a.coverOwner !== q || bT < a.coverAt)) a.passGrip = null;
        const peer = rain && a._cp && walkingPeer(a);
        const companion = peer && ub < 100 && (q >>> 5) % 100 < ub && nu < 96 &&
          (a.passGrip || solo && !(a.coverPhase > 0)) && shelter(a, peer, ub, cy, sy);
        const shared = companion || rain && a.sharedCanopy?.weight > 0 && a.sharedCanopy;
        const underAwning = a.stall && a._cid === a.stall;
        const underRoof = rain && underBusRoof(a, scene.userData?.xsS);
        const open=shared || a.passGrip || !underRoof && (rain && (q >>> 5) % 100 < ub || sun || sn && q % 100 < SNOW_UMB && !a._cid?.startsWith('sn:'));
        // Changing weather can interrupt the fold. Reverse from the current
        // phase, but never borrow a chair pose or a two-person exchange.
        const free=!a.sit && !a.snack && a.fadeMode!==-2 && !a.passGrip && !shared;
        const retained=bT>=a.coverAt && a.coverOwner===q;
        const tuck=free && solo && retained && (!open || a.coverPhase>0);
        // People already on screen reach for the grip before the folded prop
        // appears. A new arrival in an existing shower is already sheltered.
        const lifting=free && !was && a._av && rain && (onset || prep && retained) && a.activity!=='dog_walk' && !a._cid?.startsWith('sa:');
        let t=0;
        if (lifting && !prep) t=2.2+(7-(q&7))*.04;
        else if (lifting && prep.blocked) t=2.2;
        else if (lifting || tuck) t=a.coverPhase+(bT-a.coverAt)*(open ? -1.4 : 1);
        if (!underAwning && a._gy !== null && (open || tuck && t<1.46) && (nu < 96 || shared && lastSolo >= 0)) {
          const grip = t>1.46 ? prep || {solo:true} : shared ? (a.passGrip ||= { weight:1, fromSolo:!!solo && retained }) : a.passGrip || (grips[nu] ||= {weight:1, solo:true});
          const beat = K.umbrellaStride[(a.p * 48 | 0) % 48] || K.umbrellaStride[0];
          // A short walker cannot reach an adult's forward offset. Keep
          // the shaft lateral enough to pass the brim and clear the face.
          const h = a.hM || 1.6, span=a.sit || a.passGrip || a.fadeMode===-2 ? 1 : min(1,h/1.33);
          const reach=max(.67*span,min(1,h*(a.wf || 1)/1.73));
          const side = (held(a) || q & 1 ? .21 : -.21) * max(.78*span,reach) + beat[0]*span;
          // Follow the hips through the same sit/stand fade as the body.
          // A fixed fraction of standing height puts a short user's grip
          // below the lap and the canopy through the head on entry.
          const fade = a.fadeMode == null ? 0 : a.fadeWeight || 0;
          const sit = a.sit ? 1 - fade : a.fadeMode === -2 ? fade : 0;
          const run = a.gaitMode === 2 ? 1-fade : a.fadeMode === 2 ? fade : 0;
          const forward = .1*run*reach + (.34*reach + .225*(1-reach)*sit) + beat[2]*span + max(0,h-1.68)*.3 + sit*(.092+.23*(1-sit));
          grip.x = a.x + cy * side + sy * forward;
          grip.z = a.z - sy * side + cy * forward;
          grip.y = (a._gy ?? a.y) + h + sit * ((a.st?.seatHeight ?? .462) - h * .52) + .77 + (beat[1]-.38)*span;
          m4.makeRotationY(a.yaw);
          const elapsed = retained ? bT-a.coverAt : 1;
          a.coverAt=bT; a.coverOwner=q;
          a.coverPhase=open && !(t>0) ? -(q&7)*.043 : t;
          if (open) a.shade=sun;
          grip.drop=grip.tilt=grip.pitch=0;
          let fold=0;
          if (t>0) {
            grip.opening=!!open;
            // Tip away from the face first. Lower only after the rim clears
            // the shoulder; turn about the grip, not the top of the pole.
            const sign=Math.sign(side), u=min(1,t*2.9), v=max(0,min(1,(t-.15)*1.79));
            const w=max(0,min(1,(t-.55)*1.23)), d=w*w*(3-2*w);
            fold=v*v*(3-2*v);
            grip.tilt=-sign*(.79*u*u*(3-2*u)-.20*d);
            grip.drop=d;
            grip.pitch=2.22*d;
            m4.multiply(tilt.makeRotationX(grip.pitch));
            m4.multiply(tilt.makeRotationZ(grip.tilt));
            // Lower it in front of the hip so
            // the wrist can reach without stretching.
            const out=sign*.036*span, back=(.124+.029*run)*reach;
            grip.x+=(cy*out-sy*back)*d;
            grip.z-=(sy*out+cy*back)*d;
            grip.y-=max(.128*span,.30*h-.256+min(.031,.089*h-.118)*run+.108*((a.wf||1)-1))*d;
          }
          if (t>1.46) {
            const k=max(0,(2.2-t)/.74);
            grip.weight=k*k*(3-2*k);
            grip.right=side<0;
            a.liftGrip=grip;
            continue;
          }
          if (a.passGrip) { passUmbrella(a,grip,shared,side,forward,cy,sy,h,bT,m4); if (a._av) (grip.lean ||= [0,1,0]).splice(0,3,m4.elements[4],m4.elements[5],m4.elements[6]); }
          if (peer || a.rimLift) clearRim(a,grip,!(t>0) && peer,elapsed);
          m4.setPosition(grip.x+.77*m4.elements[4],grip.y+.77*(m4.elements[5]-1),grip.z+.77*m4.elements[6]);
          // Lower the companion's shielding arm only once the cloth
          // actually covers them. npc.js checks for rain each frame.
          if (companion && grip.mix > .85 && hypot(grip.x-a._cp.x,grip.z-a._cp.z) < .59) {
            a._cp.wet = false;
            // A single acknowledgment per walk, timed from actual cover.
            companion.since ??= bT;
            companion.now = bT;
          }
          // Slots for the grips belong to people, even if the detailed
          // hand will supply the model. Only displace a solo canopy.
          const slot = nu < 96 ? nu++ : lastSolo;
          if (!shared) { a.soloCanopy = grip; lastSolo = slot; }
          else if (slot === lastSolo) {
            const prev = canopies[slot];
            prev.passGrip = prev.soloCanopy = null;
            while (--lastSolo >= 0 && !canopies[lastSolo].soloCanopy) {}
          }
          a._umb = a.shade ? PS.c[q % PS.c.length] : K.umb[q % K.umb.length];
          canopies[slot] = a;
          folded[slot] = fold;
          pr.u.setMatrixAt(slot, m4);
        } else if (a.passGrip) a.passGrip = null;
        if (nk < 8 && a._cid?.startsWith('sa:') && a._cid.endsWith(':0')) { m4.makeRotationY(a.yaw).setPosition(a.x + sy * .65, a.y, a.z + cy * .65); pr.kt.setMatrixAt(nk, m4); pr.kt.setColorAt(nk++, col.setHex(0xc8102e)); }
      }
      propTime = bT; playerBreath = !!all;
      show(pr.kt, nk); show(pr.sm, ns); show(pr.sc, nr);
      return drawProps;
    },
    dispose() { canopies.length = extras.length = couriers.length = 0; dry=false; pr?.u.dispose(); pr?.sc.userData.dress.dispose(); if (pr) for (const m of [pr.u, pr.d, pr.kt, pr.ms, pr.sm, pr.rk, pr.sc, pr.br, pr.st, pr.tl, pr.sb]) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); } pr = null; },
  };
  return api;
}
