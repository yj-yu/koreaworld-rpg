// What ordinary citizens make of the player on foot: they make way for somebody running, look back after them, part round somebody
// standing in the stream, look back when stared at, notice being followed, and smile, film or shake the head at antics.
// npc.js calls frame() once and step() for each near citizen; this only writes a few fields on them (nt*, wt, restYaw, st, gm, gl).
// A player who simply walks through the crowd is left alone, as in a real city. No THREE and no DOM.
// Every distance, share and time here is an estimate, not a measurement.
import { street } from './street-events.js';
import { canStop, sameLevel } from './citizen-ties.js';
const { abs, sin, cos, min, max, sqrt, hypot, atan2, PI, imul, exp } = Math;

export const LINES = {
  sprint: ['아이, 깜짝이야!', '어어, 조심하세요.', '저기요, 뛰면 위험해요.', '무슨 급한 일 있나 봐.', '와, 엄청 빠르네.', '앞 좀 보고 다니세요.', '버스 놓치셨나…'],
  stare: ['저 아세요?', '혹시 저한테 하실 말씀 있으세요?', '제 얼굴에 뭐 묻었어요?', '어… 우리 어디서 봤나요?', '네? 저 부르셨어요?', '길 찾으세요?'],
  cold: ['뭘 그렇게 보세요?', '왜 자꾸 쳐다보세요?', '그만 좀 보세요.', '저한테 볼일 있으세요?', '좀 불편한데요.', '사람을 왜 그렇게 봐요?'],
  warm: ['안녕하세요.', '아, 네. 안녕하세요.', '좋은 하루 보내세요.', '하하, 왜요?', '네, 반가워요.', '오늘 거리에 사람 많죠?'],
  follow: ['왜 자꾸 따라오세요?', '저한테 무슨 볼일 있으세요?', '아까부터 계속 따라오시네요.', '먼저 지나가세요.', '가시는 길이 저랑 같으세요?', '혹시 저 따라오시는 거예요?'],
  antic: ['뭐 하시는 거예요?', '하하, 신나셨네요.', '촬영 중이신가?', '재밌어 보이네요.', '오, 운동하시나 봐요.', '넘어지겠어요, 조심하세요.', '좋은 일 있으신가 봐.'],
  old: ['어이구, 다쳐요 다쳐.', '거 참, 별일이네.', '기운도 참 좋네.', '쯧쯧, 길에서 뭐 하는 거야.', '아이고, 정신없어라.', '넘어지면 어쩌려고.'],
  perch: ['거기 올라가시면 안 돼요.', '떨어지겠어요, 내려오세요.', '위험해요, 조심하세요.', '거긴 왜 올라가셨어요?', '거기서 뭐가 보여요?', '사진 찍으시나 봐요.'],
  land: ['방금 하늘에서 내려온 거예요?', '와, 진짜 날았어!', '대박, 봤어 봤어?', '사진 한 장만 찍어도 돼요?', '저 슈트 뭐예요?', '영화 찍나 봐.'],
  help: ['괜찮으세요?', '어디 다치신 데 없어요?', '119 불러 드릴까요?', '일어나실 수 있겠어요?', '움직이지 말고 잠깐 계세요.', '많이 놀라셨죠? 괜찮으세요?'],
  soaked: ['괜찮으세요? 다 젖으셨네.', '물에 빠지신 거예요?', '감기 걸리겠어요.', '어쩌다 그러셨어요?', '얼른 따뜻한 데로 가세요.', '수건이라도 있으면 좋을 텐데.'],
  rain: ['우산 없으세요?', '비 다 맞으시네요.', '감기 걸리시겠어요.', '편의점에서 우산 하나 사세요.', '비 좀 피했다 가세요.', '아이고, 다 젖으셨네.'],
};

// How much a vehicle turns heads, 0 to 1. Plain cars: not at all.
export const showOf = (id, kind) => /^(?:police|ambulance|firetruck)/.test(id || '') ? .8 : /^roadster/.test(id || '') ? .9 : kind === 'bus' ? .6 : /^pickup_ev/.test(id || '') ? .4 : /^(?:heli|plane)$/.test(kind || '') ? .9 : /^scooter/.test(id || '') ? .15 : 0;

const roll = (seed, k) => { let h = imul(seed ^ imul(k, 2654435761), 1597334677); h = imul(h ^ h >>> 15, 2246822507); return ((h ^ h >>> 13) >>> 0) / 4294967296; };
// [extraversion, agreeableness, neuroticism]. Before the mind model has answered: a steady guess from the person's number.
const mind = (a, i) => a.b5 ? a.b5[2 + i] || 0 : roll(a.hs0, 90 + i) * 2 - 1;
const wrap = d => atan2(sin(d), cos(d));

//  floor(x, z, a): height of the pavement if this person may stand there, else null.  known(a): a friend or acquaintance
export function createNotice({ floor, known = () => false }) {
  const P = { foot: false, x: 0, y: 0, z: 0, vx: 0, vz: 0, v: 0, sprint: 0, still: 0, on: false };
  const S = { id: 1, kind: '', w: 0, at: -99, last: -99, r: 0, stops: 0, helps: 0 };       // the spectacle: one at a time
  let sayT = 4, nLine = 0, now = 0, dt = 0, crowd = 0, crowdN = 0;
  let wasGround = true, hops = 0, turn = 0, dirWas = null, perch = 0, anticRest = -99, camWas = 0, camT = -99, wasFly = false, wasRide = 0, rideId = '', wetT = 0, wasSwim = false, shown = false;
  let gazeNew = null, gazeOff = 9, gaze = null, gazeT = 0, gazeStage = 0;
  let tailNew = null, tailD = 9, tail = null, tailT = 0, tailGap = 0, tailStage = 0, tailWait = 0;
  let busy = false;

  const kid = a => +a.npc?.age < 13, old = a => +a.npc?.age >= 68;
  const adult = a => +a.npc?.age >= 19;
  // free to stand still for a moment
  const free = a => canStop(a) && !(a.st || a.sit || a.cmp || a._escort || a.hl || a.stall || a.hih || a._cp || a._rd || a.wt > 99 || a.talkT > 0 || a.specT > 0 || a.grT > 0 || a.dgT > 0 || a._np?.via || a.meetUntil || a.afterMeet) && !a.npc?.guardianUuid;

  function say(a, kind, d, force = false) {
    if (!force && (now < sayT || busy) || a.gm > now || d > 8) return false;
    const L = LINES[kind]; nLine++;
    a.gl = L[(nLine + (a.hs0 >>> 3)) % L.length]; a.gm = now + 2.8; sayT = now + 20; return true;
  }
  const look = (a, s) => { a.ntL = max(a.ntL || 0, now + s); };
  function stop(a, s) { if (!free(a)) return false; a.wt = max(a.wt || 0, s); a.ntF = now + s; look(a, s); return true; }
  const cue = (a, name, s) => { a.ntG = name; a.ntT = now + s; };
  function show(kind, r, w = 1) { S.id++; S.kind = kind; S.r = r; S.w = w; S.at = S.last = now; S.stops = S.helps = 0; }

  // p: { x, y, z, vx, vz, walk, ground, swim, fly, down, cam (yaw the camera looks to), vy, up (m above the pavement when standing still),
  //   ride (showOf), rideId, rain, covered, night, busy (somebody is speaking already), open (in a conversation) }
  function frame(t, step, p) {
    now = t; dt = step; busy = !!p.busy; crowd = crowdN; crowdN = 0;
    P.x = p.x; P.y = p.y; P.z = p.z; P.foot = !!p.walk; P.vx = p.vx; P.vz = p.vz; const v = P.v = hypot(p.vx, p.vz);
    const foot = P.foot && !p.down && !p.swim;
    P.sprint = foot && v > 3.2 && v < 9 ? P.sprint + dt : 0; P.still = foot && v < .15 && p.ground ? P.still + dt : 0;
    P.night = !!p.night; P.cam = p.cam; P.open = !!p.open;
    if (abs(wrap(p.cam - camWas)) > .02 || v > .15) camT = now; camWas = p.cam;
    // jumping about, running in circles, standing on a bench
    hops = max(0, hops - dt * .22); if (foot && wasGround && !p.ground && p.vy > 2) hops += 1; wasGround = !!p.ground;
    turn *= exp(-dt / 5);
    if (foot && v > .8 && p.ground) { const d = atan2(p.vx, p.vz); if (dirWas != null) turn += wrap(d - dirWas); dirWas = d; } else if (!foot) dirWas = null;
    perch = foot && p.ground && v < .3 && p.up > .3 && p.up < 1.7 ? perch + dt : 0;
    const antic = hops > 2.6 || abs(turn) > 8 || perch > 1.5;
    if (p.down) { if (S.kind !== 'down' || now - S.last > 1) show('down', 16); S.last = now; }
    else if (p.swim) wasSwim = true;
    else if (wasSwim && foot && p.ground) { wasSwim = false; show('soaked', 14); S.last = now + 6; }
    else if (foot && wasFly) { if (p.ground) { wasFly = false; show('land', 24); S.last = now + 5; } }
    else if (p.ride > 0) { if (S.kind !== 'ride' || rideId !== p.rideId) show('ride', 17, p.ride); S.last = now; }
    else if (foot && wasRide > 0) { show('ride', 13, wasRide * .8); S.last = now + 4; }
    else if (antic) { if (S.kind !== 'antic' || now - S.last > 8) { show('antic', 13, now - anticRest < 45 ? .35 : 1); } S.last = anticRest = now; }
    else if (p.clatter && now - S.last > 3) { show('clatter', 14); S.last = now + 1; }          // something fell over (interact/knock.js)
    if (p.fly) wasFly = true; else if (!foot && !p.down) wasFly = false;
    if (p.ride > 0 || P.foot) { wasRide = p.ride || 0; if (p.ride > 0) rideId = p.rideId; else if (wasRide === 0) rideId = ''; }
    wetT = foot && p.rain && !p.covered ? wetT + dt : 0;
    if (wetT > 8 && now - S.last > 40) { show('wet', 5); S.last = now + 3; }
    // A newly opened umbrella also stops a bystander responding to the previous wet frame.
    shown = now - S.last < .5 && (S.kind !== 'wet' || wetT > 8);
    // whom the player has been looking at, and behind whom they have been walking
    if (gazeNew && gazeNew === gaze) { gazeT += dt; stareAt(gaze); } else { gaze = gazeNew; gazeT = gazeStage = 0; }
    gazeNew = null; gazeOff = .17;
    if (tail) { followOn(tail, p); }
    if (!tail && tailNew) { tail = tailNew; tailT = tailGap = tailStage = tailWait = 0; }
    tailNew = null; tailD = 5.5;
    P.on = P.foot || shown;
  }

  // Stared at: they look back, look away, and then it depends on who they are.
  function stareAt(a) {
    if (gazeT > 3 && gazeStage === 0) { gazeStage = 1; look(a, 1.2); }
    if (gazeT < 5.8 || gazeStage !== 1) return;
    gazeStage = 2; a.ntC = now + 150; const d = hypot(a.x - P.x, a.z - P.z), E = mind(a, 0), A = mind(a, 1), N = mind(a, 2);
    if (kid(a)) { look(a, 2); a.lauAt = now; }
    else if (N > .5 || E < -.55) { a.ntL = 0; if (a.gaitMode > 0) { a.ntV = 1.35; a.ntVt = now + 7; } else if (free(a)) { a.wt = max(a.wt || 0, 2.5); a.ntF = 0; a.restYaw = atan2(a.x - P.x, a.z - P.z); } }
    else if (A < -.45) { look(a, 2.6); a.ang = now + 3; say(a, 'cold', d); }
    else if (E + A > .55) { look(a, 2.4); a.nodAt = now + .2; a.lauAt = now + .5; if (E > .3) say(a, 'warm', d); }
    else { stop(a, 2.8) || look(a, 2.6); say(a, 'stare', d); }
  }

  // Followed: over the shoulder, faster, then they stand and let the player pass; if the player stops as well, they ask.
  function followOn(a, p) {
    const dx = a.x - P.x, dz = a.z - P.z, d = hypot(dx, dz), hx = sin(a.yaw), hz = cos(a.yaw), slow = (crowd > 9 ? 1.5 : 1) * (P.night ? .75 : 1);
    if (!P.foot || d > 11 || a.ab || a.kdT > 0 || a.sit) { tail = null; return; }
    if (tailStage === 3) {
      tailWait += P.v < .3 && d < 5 ? dt : 0;
      if ((dx * hx + dz * hz < -1 || d > 6) && a.ntF < now) { tail = null; a.ntC = now + 120; }          // the player has gone by
      else if (tailWait > 1.8 && d < 5) { a.wt = max(a.wt || 0, 3.4); a.ntF = now + 3.4; look(a, 3.4); if (mind(a, 1) < .1) a.ang = now + 3.4; say(a, 'follow', d, true); tailStage = 4; tailWait = 0; }
      else if (!(a.wt > 0)) { tail = null; a.ntC = now + 60; }
      return;
    }
    if (tailStage === 4) { if (!(a.wt > 0)) { a.ntV = 1.4; a.ntVt = now + 9; a.ntC = now + 200; tail = null; } return; }
    const on = d > .9 && d < 7 && dx * hx + dz * hz > .7 * d && P.v > .4 && P.vx * hx + P.vz * hz > .7 * P.v;
    if (on) { tailT += dt; tailGap = max(0, tailGap - dt); } else if ((tailGap += dt) > 4) { tail = null; return; }
    if (tailStage === 0 && tailT > 9 * slow) { tailStage = 1; look(a, 1.1); }
    else if (tailStage === 1 && tailT > 15 * slow) { tailStage = 2; look(a, 1.5); a.ntV = 1.28; a.ntVt = now + 9 * slow; }
    else if (tailStage === 2 && tailT > 24 * slow && adult(a) && stop(a, 6)) tailStage = 3;
  }

  // A step out of the way of the player, sideways and without turning round. Only the closest approach counts.
  function makeWay(a, dx, dz, d) {
    let wx = 0, wz = 0;
    if (P.foot && d < 10 && !(a.sit || a.st || a.hih || a.xg || a._crossWalk || a.dgT > 0 || a.sharedCanopy || a._pairNow || a._sbs > now - 1 || a.afterMeet || a.strollUntil > now || a.courtesyUntil > now || a.wt > 99 || a.gaitMode === 2 && a._np)) {
      const run = P.sprint > .2, still = P.v < .3, hx = sin(a.yaw), hz = cos(a.yaw), va = a.gaitMode > 0 && !(a.wt > 0) ? a.gaitSpeed || a.spd || 0 : 0;
      const rx = hx * va - P.vx, rz = hz * va - P.vz, rv = rx * rx + rz * rz;                          // how the player comes closer, seen from them
      const t = rv > .05 ? (dx * rx + dz * rz) / rv : -1, facing = (hx * dx + hz * dz) / d;
      const T = (run ? 1.35 : still ? 2.3 : 1.05) * (a.wsPh ? .6 : 1), C = run ? .98 : still ? .8 : .66;
      if (t > .02 && t < T && (still ? P.still > .25 && va > 0 : P.v > .6 && (run || va > 0 || a === tail)) && (facing > -.25 || run && d < 2.2)) {
        const n = sqrt(rv), nx = -rz / n, nz = rx / n, s = dx * nx + dz * nz;                              // s: how far to one side they would pass
        if (abs(s) < C) {
          const right = -hz * nx + hx * nz >= 0 ? 1 : -1;                                                 // head on: keep right, or the side carjack.js avoid() has already taken
          let g = a.ntU > now ? a.ntD : abs(s) > .12 ? (s > 0 ? -1 : 1) : a._sdT > 0 ? right * a._sd : right;
          const u = min(run ? 1.7 : .8, max(.3, (C - s * -g) / max(t, .3)));
          if (floor(a.x + nx * g * .45, a.z + nz * g * .45, a) == null) { g = -g; if (floor(a.x + nx * g * .45, a.z + nz * g * .45, a) == null) g = 0; }
          if (g) { a.ntD = g; a.ntU = now + .5; wx = nx * g * u; wz = nz * g * u; if (run) a.ntB = now + .5; }
        }
      }
    }
    if (!wx && !wz && !a.ntX && !a.ntZ) return;
    const k = min(1, dt * 7); a.ntX = (a.ntX || 0) + (wx - (a.ntX || 0)) * k; a.ntZ = (a.ntZ || 0) + (wz - (a.ntZ || 0)) * k;
    if (!wx && !wz && a.ntX * a.ntX + a.ntZ * a.ntZ < .004) a.ntX = a.ntZ = 0;
  }

  // Somebody runs past at arm's length
  function passed(a, d) {
    if (P.sprint < .4 || a.ntP > now) return;
    const dx = P.x - a.x, dz = P.z - a.z, away = dx * P.vx + dz * P.vz;
    if (away < 0) { if (d < 9 && d > 2.5 && roll(a.hs0, S.id + 31) < .3 && (sin(a.yaw) * dx + cos(a.yaw) * dz) > 0) { a.ntL = max(a.ntL || 0, now + .3); } return; }
    if (d > 2.4) return;
    a.ntP = now + 25; const q = roll(a.hs0, (now * 10) | 0);
    if (kid(a)) { a.lauAt = now; look(a, 2.2); const n = P.v || 1; const x = a.x + P.vx / n * 4.5, z = a.z + P.vz / n * 4.5; if (+a.npc.age >= 4 && !a.xg && !a._crossWalk && !(a.kdash > now) && q < .6 && floor(x, z, a) != null && floor((x + a.x) / 2, (z + a.z) / 2, a) != null) { a.kdX = x; a.kdZ = z; a.kdash = now + 3.5; } return; }
    if (q > .75 + .15 * mind(a, 2)) return;
    look(a, 1 + 1.3 * q); if (mind(a, 1) < -.4) a.ang = now + 2.2;
    if (d < 1.7 && q < .4) say(a, 'sprint', d);
  }

  function helper(a, d) {
    if (S.helps >= 2 || !adult(a) || old(a) || d > 12 || !free(a) || a._rush) return false;
    if (d > 1.9) {
      const ux = (a.x - P.x) / d, uz = (a.z - P.z) / d, s = S.helps ? .8 : 0, x = P.x + (ux * cos(s) - uz * sin(s)) * 1.35, z = P.z + (ux * sin(s) + uz * cos(s)) * 1.35, y = floor(x, z, a);
      if (y == null) return false;
      for (let k = 1; k < 5; k++) if (floor(a.x + (x - a.x) * k / 5, a.z + (z - a.z) * k / 5, a) == null) return false;
      a.st = { x, z, y, yaw: atan2(P.x - x, P.z - z), s: 1 }; a.wt = 5.5; a.ntV = 1.9; a.ntVt = now + 8;
    } else if (!stop(a, 5.5)) return false;
    a.ntH = ++S.helps; look(a, 8); return true;                                                               // 1: speaks first, 2: stands by
  }

  // One look at what the player is doing, once for each person and spectacle
  function witness(a, d) {
    a.ntI = S.id; const q = roll(a.hs0, S.id), k = S.kind, E = mind(a, 0), tired = S.w < 1 && k === 'antic';
    if (k === 'down' || k === 'soaked') {
      if (helper(a, d)) return;
      if (q < .55 && S.stops < 5 && d > 2.2 && stop(a, 3 + 4 * q)) S.stops++; else if (q < .85) look(a, 2 + 2 * q);
      return;
    }
    if (k === 'clatter') { if (q < .7) look(a, .9 + 1.6 * q); return; }
    if (k === 'wet') { if (q < .45 && a.soloCanopy) { look(a, 1.7); if (q < .2) say(a, 'rain', d); } return; }
    if (k === 'ride') { if (kid(a) && q < .4) { look(a, 2.4); if (canStop(a) && !a.sit && !a.hih) a.wv = 1.6; } else if (q < .5 * S.w) look(a, 1.2 + 1.6 * q); return; }
    // antics and a landing
    const land = k === 'land', m = S.w * (a._rush ? .4 : 1) * (1 + .25 * E);
    if (kid(a)) { if (q < .75 * m) { look(a, 3.5); a.lauAt = now + q; if (!a.hih && !a.sit && q < .5 && (land || hops > 1.5)) { cue(a, 'bounce', 1.6); a.ntJ = now + .5; } } return; }
    const line = perch > 1 ? 'perch' : land ? 'land' : old(a) ? 'old' : 'antic';
    if (old(a)) { if (q < .3 * m && S.stops < 4 && stop(a, 3)) { S.stops++; cue(a, 'shake_head', 1.7); say(a, line, d); } else if (q < .6 * m) look(a, 2); return; }
    const filming = !tired && +a.npc?.age < 55 && !a.carry && !a.sbg && !a.strl && !a.trl && !a.soloCanopy && !a.ph;
    if (S.stops < 4 && q < (land ? .24 : .15) * m && filming && stop(a, 5)) { S.stops++; cue(a, 'photo', 4.6); }
    else if (S.stops < 4 && q < .32 * m && stop(a, 2.6 + 5 * q)) { S.stops++; a.lauAt = now + .3; say(a, line, d); }
    else if (q < (land ? .8 : .5) * m) { look(a, 1.2 + 1.5 * q); if (q > .42 * m && d < 5) say(a, line, d); }
  }

  // d: distance to the player. Returns nothing; npc.js moves and draws what is written on the citizen.
  function step(a, d) {
    if (d > 25 || a.kdT > 0 || a.ab || !a.npc) { if (a.ntX) a.ntX = a.ntZ = 0; return; }
    if (a.re || street.any && street.at(a.x, a.z)) { a.ntX = a.ntZ = 0; if (tail === a) tail = null; return; }        // something graver is going on
    if (d < 10) crowdN++;
    const dx = P.x - a.x, dz = P.z - a.z, level = sameLevel(a, P);
    if (level || a.ntX) makeWay(a, dx, dz, max(.05, d));
    if (a.ntF > now && a.wt > 0) a.restYaw = atan2(dx, dz);
    if (shown && a.ntI !== S.id && d < S.r && !(a.dgT > 0) && (roll(a.hs0, S.id + 7) * 1.1 < now - S.at)) witness(a, d);      // nobody reacts on the same frame
    if (a.ntH && d < 2.6 && now - S.at > .8) { const first = a.ntH === 1; a.ntH = 0; if (first) say(a, S.kind === 'soaked' ? 'soaked' : 'help', d, true); }
    if (a.ntH && !(a.wt > 0)) a.ntH = 0;
    if (a.st && a.ntV > 1.8 && d > 5 && P.v > 1 && a.st.s && now - S.last > 1) a.wt = min(a.wt, .4);            // the player is up and has walked off
    if (!P.foot || !level) return;
    if (P.sprint) passed(a, d);
    if (a.ntC > now || known(a)) return;
    // the one in the middle of the player's view while they stand and watch
    if (P.still > .6 && !P.open && !a.hl && now - camT < 12 && d > 1 && d < 5 && !a.sit && !a.stall) {
      const off = abs(wrap(atan2(-dx, -dz) - P.cam)) + d * .008; if (off < gazeOff) { gazeOff = off; gazeNew = a; }
    }
    // the one a few steps ahead, going the same way
    if (!tail && P.v > .4 && !P.sprint && d > .9 && d < tailD && a.gaitMode === 1 && +a.npc.age >= 13 && !a.cmp && !a.hihK) {
      const hx = sin(a.yaw), hz = cos(a.yaw); if (-dx * hx - dz * hz > .85 * d && P.vx * hx + P.vz * hz > .8 * P.v) { tailD = d; tailNew = a; }
    }
  }

  // The head: towards the player, over the shoulder on the side it already leans to
  function head(a) { let r = wrap(atan2(P.x - a.x, P.z - a.z) - a.yaw); if (abs(r) > 2.5 && r * (a.hdY || 0) < 0) r = -r; return max(-1.2, min(1.2, r)); }
  const lift = a => { const t = now - a.ntJ; if (!(t >= 0 && t < 1.05)) return 0; const u = t % .52 / .52; return .72 * u * (1 - u); };          // two small hops, 18 cm
  /** a dance or a cheer in the street (life/greet.js) is an antic like any other */
  function antic() { if (S.kind !== 'antic' || now - S.last > 8) show('antic', 13, now - anticRest < 45 ? .35 : 1); S.last = anticRest = now; }
  return { frame, step, head, lift, antic, P, S, get gaze() { return gaze; }, get tail() { return tail; }, get tailStage() { return tailStage; }, get on() { return P.on; } };
}
