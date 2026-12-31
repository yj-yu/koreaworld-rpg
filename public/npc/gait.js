import { SEEKING, UNEMPLOYED } from '../lib/kr-occupation.js';
import { stepWalkPhase } from './core.js';

// Follow the steering direction without sliding backwards through tight turns.
// The turn limit (rad/s) and the angles for shortening a step are estimates.
// Wrap once arithmetically instead of a second atan2 and a sin/cos pair.
export function turnStride(a, x, z, dt) {
  const tau = 2 * Math.PI;
  const raw = Math.atan2(x, z) - a.yaw;
  const angle = raw - tau * Math.round(raw / tau);
  const maxTurn = 5.2 * dt;
  const step = Math.max(-maxTurn, Math.min(maxTurn, angle * Math.min(1, 10 * dt)));
  a.yaw += step;
  const error = Math.abs(angle - .5 * step);
  if (error <= .55) return 1;
  if (error >= Math.PI / 2) return 0;
  const t = (Math.PI / 2 - error) / (Math.PI / 2 - .55);
  return t * t * (3 - 2 * t);
}

// Unscripted meetings use the walk cycle all the way to the mark. The
// remaining distance caps speed at an estimated 2.5 m/s² of braking.
export function meetStride(a, x, z, remaining, speed, dt) {
  const step = Math.min(speed, Math.sqrt(5 * remaining)) * dt * turnStride(a, x, z, dt);
  return Math.min(remaining, step);
}

// One signed number for the lean, with 1.25 times that angle at the head.
// Add the nod in radians so crossing from upright to stooped stays smooth.
export function stepPosture(a, now, stoop, lift) {
  const q = a.pq = stoop > lift ? .5 + .49 * stoop : .49 * lift;
  const nod = a.nodAt == null || a.nodAt <= now - .64 || a.nodAt > now ? a.circle?.nod || 0 : Math.sin((now - a.nodAt) * Math.PI / .64) ** 2;
  // 웃음: 1.3초 동안 고개와 어깨를 살짝 뒤로 젖히고 웃음 박자(초당 4.5번쯤, 추정)로 들썩인다
  const lt = a.lauAt == null ? -1 : now - a.lauAt, lau = lt < 0 || lt >= 1.3 ? 0 : Math.sin(lt * Math.PI / 1.3) ** 2;
  a.nodWeight = nod; a.lauW = lau; a.lauT = lt;
  const bow = a.grBow > 0 && a.grBow < 1 ? Math.sin(a.grBow * Math.PI) ** 2 : 0;
  if (!nod && !lau && !bow) return q;
  const base = q < .5 ? -q * .14 : (q - .5) * .44;
  const lean = base + Math.max(0, .194 - base) * bow + .156 * nod - lau * (.045 + .02 * Math.sin(lt * 28));
  return lean < 0 ? Math.min(.49, -lean / .14) : Math.min(.99, .5 + lean / .44);
}

// A park seat includes half a metre of travel. Keep the shorter blend
// for an in-place pose that has no approach, e.g. a conversation table.
const fadeLength = (m, n, s) => m === -2 || n === -2 ? (s?.trail ? .73 : .38) : m === -3 || n === -3 ? .21 : .16;

// Distance travelled after steering, before any route reset. The thresholds
// and blend times are estimates. Both crowd clips share the same support leg.
export function stepGait(a, distance, dt, moving, idleMode = 0) {
  const v = moving && dt > 0 ? distance / dt : 0;
  if (!moving && idleMode === -3) {
    a.waveAge = (a.waveAge || 0) + dt;
    if (a.waveAge > 1.44) idleMode = 0;
  } else if (a.waveAge) a.waveAge = 0;
  const old = a.gaitMode ?? (idleMode === -3 ? 0 : undefined);
  const run = v > (old === 2 ? 2.25 : 2.65) || (old === 2 && !distance && a._pace > 2.25);
  const mode = moving ? (run ? 2 : 1) : idleMode;
  if (old !== mode && old != null) {
    // Reversing the same pair also reverses the smoothstep clock. One
    // stationary steering frame must not turn a full stride into an idle.
    const duration = fadeLength(mode, old, a.st);
    a.fadeTime = a.fadeMode === mode ? Math.max(0, duration - a.fadeTime) : 0;
    // Only two poses are mixed. If a third arrives while
    // yielding, keep the dominant pose as the source of the next blend.
    if (a.fadeMode == null || a.fadeMode === mode || a.fadeWeight <= .5) {
      a.fadeMode = old;
      a.fadePhase = old > 0 ? a.p : a.idlePhase;
    }
  }
  a.gaitMode = mode;
  a.gaitSpeed = v;
  if (moving) {
    // Take a short step back while still facing a friend. Reverse the
    // walk cycle around its current phase, keeping speed positive.
    const back = a.st?.go === -1;
    const phase = stepWalkPhase(back ? 1 - (a.p || 0) : a.p, run ? distance * .6 : distance, a.arch, a.hs * (a.wf || 1) * (run ? 1 : a.wsK || 1)); // a.wsK: 걸음걸이 보폭 배(walk-style.js)
    a.p = back ? (1 - phase) % 1 : phase;
    if (a.fadeMode > 0) a.fadePhase = a.p;
  } else if (mode === -2) {
    // The four seated rows support a seat from .37 to .64 m before body scaling.
    const h = (a.st?.seatHeight || .462) / (a.hs || 1);
    a.idlePhase = Math.min(.75, Math.max(0, (h - .37) / .36));
  } else if (mode === -3) {
    // The four rows are lift, reach, then the inner and outer edges.
    // Play the edges twice, retrace the lift, and rest before the cue ends.
    const t = a.waveAge;
    a.idlePhase = t < .33 ? Math.max(0, (t - .21) / .48) : t < .53 ? .25 + (t - .33) / .80 :
      t < 1.19 ? .625 - .125 * Math.cos((t - .53) * 19) : (1.44 - t) * 2;
  } else {
    a.idlePhase = ((a.idlePhase ?? a.p ?? 0) + dt * .45) % 1;
  }
  if (a.fadeMode != null) {
    a.fadeTime += dt;
    const t = Math.min(1, a.fadeTime / fadeLength(mode, a.fadeMode, a.st));
    if (a.st?.rest && a.st.trail) a.st.seatPhase = mode === -2 ? t : 1-t;
    a.fadeWeight = 1 - t * t * (3 - 2 * t);
    if (t >= 1) a.fadeMode = null;
  }
  return moving ? a.p : a.idlePhase;
}

// The same mix as rows of walk-bones.bin, for the PC version (tools/pc/world/layers.mjs).
export function writeFade(a, attr, k, arch) {
  if (attr.itemSize === 4) attr.setW(k,0);
  const m = a.fadeMode;
  if (m == null) { attr.setZ(k, 0); return; }
  const n = m > 0 ? 16 : 4, base = arch * 48 + (m === 2 ? 32 : m === 1 ? 0 : 16 - m * 4);
  const f = (a.fadePhase || 0) * n, i = Math.floor(f);
  // Keep Float32 rounding from advancing the last frame into the next clip.
  attr.setXYZ(k, base + i % n + Math.min(.9999, f - i), base + (i + 1) % n, a.fadeWeight);
}

// Estimated pauses, in real seconds. One cue per rest, then a quiet gap.
// Only choose when a pause begins, so a changing queue or clock cannot
// restart a gesture every frame. Never extend a wait to finish a pose.
// 직업 묶음 (시민 occupation 자유 문장): 책상 일, 몸 쓰는 일, 손님 맞는 일, 구직
const JOB = [[/사무|비서|상담|프로그래머|전문가|변호사|컨설턴트|설계사|관리자|관제|연구원/, 'desk'], [/건설|청소|경비|포장|정비|조작원|운전원|설치|배달/, 'manual'], [/판매|서비스|영업|바텐더|모집인|접수/, 'serve']];
const jobOf = o => !o ? '' : (SEEKING.test(o) || UNEMPLOYED.test(o)) ? 'idle' : JOB.find(([r]) => r.test(o))?.[1] || '';
export function idleCue(a, dt, busy, wet, hour, tempC) {
  if (busy || a.xg || a.sit || !(a.wt > 0)) {
    a.restIn = 0;
    return 'none';
  }
  if (a.restIn > 0) {
    a.restIn -= dt;
    return a.restIn > a.cueEnd ? a.gesture : 'none';
  }
  const first = !a.restSeed;
  const n = a.restSeed = (Math.imul(a.restSeed || a.hs0, 1664525) + 1013904223) >>> 0;
  const r = n >>> 16;
  if (first && a.wt > 99) {
    a.restIn = .4 + r % 47 * .1;
    return 'none';
  }
  // 성격(Big Five z, a.b5 = [O, C, E, A, N]): 불안이 높으면 목, 머리, 소매를 만지는 자기 접촉이 잦고(자기 적응 동작, Ekman과 Friesen 1969; Waxer 1977),
  // 외향적이면 두리번거리고 몸을 자주 고쳐 서며, 성실하면 시계를 자주 본다. 방향만 문헌을 따르고 크기는 추정이다
  const [O = 0, C = 0, E = 0, , N = 0] = a.b5 || [];
  a.restIn = (9 + r % 11) * Math.min(1.3, Math.max(.7, 1 - .1 * E - .1 * N + .05 * C));
  if (a.wt < 2.5) return 'none';
  let k;
  if (tempC != null && tempC < -2 && !a.soloCanopy && !a.sharedCanopy && r % 3 === 0) k = 'cold_step';
  else if (wet) k = r % 2 ? 'sleeve' : 'look';
  else if (a.activity === 'exercise_run' || a.activity === 'hike') k = r % 2 ? 'breathe' : 'stretch';
  else if (a.restCue) { a.restCue = 0; k = r % 3 ? 'breathe' : 'hips'; } // 쉬어 가는 어르신: 숨 고르기나 허리에 손
  else if (a.npc?.age < 13) k = r % 2 ? 'bounce' : 'look';
  else if (a.wt >= 5.3 && (a.ph || (a._rd === 10 || a._rd === 6) && r % 3 === 0)) k = 'phone';
  else if (a.activity === 'commute_transit' || a._rd) k = 'watch';
  else if (a.activity === 'park_leisure' && hour >= 11 && hour < 16) k = 'shade';
  else {
    // 직업 버릇(추정): 책상 일은 목과 어깨를 풀고 시계를 보고, 몸 쓰는 일은 허리를 펴고 기지개, 손님 맞는 일은 주위를 살피고, 구직 중이면 한숨이 잦다.
    // 기분이 가라앉으면 한숨(breathe)이 늘고 두리번은 준다. 추우면(3도 아래) 손을 비비거나 입김으로 녹인다
    // 하품 (추정): 졸린 시간에 잦다. 아침 6~9시 반, 밤 10시~새벽 3시, 점심 뒤 1~3시(식곤증)에 늘고, 기분이 가라앉아도 조금 는다
    const yawn = (hour >= 6 && hour < 9.5 ? .9 : hour >= 22 || hour < 3 ? 1.1 : hour >= 13 && hour < 15 ? .35 : .06) + (a.md === 0 ? .2 : 0);
    // 기침 (추정): 감기와 독감이 도는 겨울(11~3월)에 잦고 추울수록 조금 더. 그 밖에는 드물다
    const mo0 = new Date(Date.now() + 324e5).getUTCMonth() + 1, cough = (mo0 >= 11 || mo0 <= 3 ? .25 : .04) + (tempC != null && tempC < 0 ? .1 : 0);
    const j = a.job ??= jobOf(a.npc?.occupation), low = a.md === 0 ? 1 : 0, cold = tempC == null ? 0 : Math.min(1.5, Math.max(0, (3 - tempC) / 6));
    const W = [['neck', 1 + .45 * N + (j === 'desk' ? .6 : 0)], ['scratch', .8 + .45 * N], ['sleeve', .8 + .3 * N], ['look', 1 + .5 * E + .2 * O + (j === 'serve' ? .5 : 0) - .4 * low],
      ['hips', 1 + .4 * E - .2 * N + (j === 'manual' ? .5 : 0)], ['breathe', .5 - .2 * E + .8 * low + (j === 'idle' ? .4 : 0)], ['watch', .3 + .5 * C + (j === 'desk' ? .4 : 0)],
      ['stretch', .12 + (j === 'manual' ? .5 : j === 'desk' ? .3 : 0)], ['rub', 2 * cold], ['warm', 1.6 * cold], ['yawn', yawn], ['cough', cough]];
    let sum = 0;
    for (const w of W) sum += w[2] = w[0] === 'rub' || w[0] === 'warm' || w[0] === 'yawn' || w[0] === 'cough' ? w[1] : Math.max(.08, w[1]);
    let x = (n & 65535) / 65536 * sum;
    k = W.find(w => (x -= w[2]) < 0)?.[0] || 'look';
  }
  if (k === a.lastCue) k = k === 'look' ? 'breathe' : 'look';
  a.lastCue = k;
  a.cueEnd = a.restIn - (k === 'phone' ? 5.2 : 4);
  return k;
}
