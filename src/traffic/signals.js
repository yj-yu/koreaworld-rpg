import { Mabs, Mfloor, Mmin, Mmax, Msin, Mcos, PI } from './math.js';
import { inCgcBand } from '../cheonggyecheon.js';
import { hypot as Mhypot } from '../hyp.js';

// Korean 4-phase signal aspect encodings (match public/data/traffic-meta.json lensFrag):
// veh (instanceColor.r): 0.00=Green, 0.25=Green+LeftArrow, 0.50=Yellow, 0.75=Red+LeftArrow, 1.00=Red
// ped (instanceColor.g): 0.00=PedRed, 0.50=PedGreenBlinkOff, 1.00=PedGreenOn
export const SIGNAL_VEH = { GREEN: 0, GREEN_LEFT: 0.25, YELLOW: 0.5, RED_LEFT: 0.75, RED: 1 };
export const SIGNAL_PED = { RED: 0, BLINK_OFF: 0.5, GREEN: 1 };
export const SIGNAL_FLAG = { LEFT_ARROW: 1, DIAGONAL: 2, MAJOR_4WAY: 4, PED_LIGHT: 8 };

export const CYCLE_STD = 42, CYCLE_DIAG = 55;

// 모퉁이 인도까지 바깥으로 넓혀 찾는다(넓은 간선 교차로는 모퉁이가 중심에서 40m 넘게 떨어진다).
const HEAD_ORD = [];
for (let i = 0; i < 15; i++) for (let j = 0; j < 12; j++) HEAD_ORD.push([i * 3.4, j * 3.4]);
HEAD_ORD.sort((p, q) => p[0] + p[1] - q[0] - q[1]);
export function placeIntersectionHeads(cx, cz, ang0, spanM, major4Way, clearFn, out = []) {
  out.length = 0;
  const bA = Mmax(8.5, Mmin(24, spanM * 0.76)), bS = Mmax(5.8, Mmin(18, spanM * 0.48));
  for (const ax of major4Way ? [0, 1] : [0]) for (const fl of [0, PI]) {
    const ang = ang0 + ax * (PI * 0.5) + fl, fx = Msin(ang), fz = Mcos(ang);
    for (const [da, ds] of HEAD_ORD) {
      const a = bA + da, s = bS + ds, mx = cx + fx * a - fz * s, mz = cz + fz * a + fx * s;
      if (Mhypot(a, s) > 64 || out.some(o => (o[1] - mx) ** 2 + (o[2] - mz) ** 2 < 12.25) || !clearFn(mx, mz)) continue;
      out.push([ax, mx, mz, ang]); break;
    }
  }
  return out;
}

// Authentic Korean 4-phase intersection signal controller:
// Standard 42s cycle (Axis 0: 0..21s, Axis 1: 21..42s); Diagonal Scramble 55s cycle (+13s All-Ped Scramble 42..55s).
// Per-axis 21s sequence:
//   0.0..10.5s: Straight Green + Parallel Ped Green (0..7.0s steady, 7.0..10.5s 2Hz blink)
//  10.5..14.5s: Green + Protected Left-Turn Arrow (if hasLeftArrow) + Ped Red
//  14.5..17.0s: Red + Protected Left-Turn Arrow (if hasLeftArrow) + Ped Red
//  17.0..19.5s: Yellow + Ped Red
//  19.5..21.0s: All-Red Safety Clearance
const _phaseScratch = { veh: 1, ped: 0 };
// [BLDG-B] phaseFlash: after each signalPhaseState call, 1 while the walk light is in a flashing stretch (green and off every .25 s),
// whichever half of the flash it is in (ped alone cannot tell a green flash from a steady walk light); 0 otherwise. Flashing stretches
// last 2.5 s or more. Kept out of `out`, whose { veh, ped } shape the signal tests compare whole.
export let phaseFlash = 0;
export const signalFlash = () => phaseFlash;
// Seconds of walk light left (steady and flashing) after each signalPhaseState call, 0 on red: the countdown beside the green lamp.
export let phaseLeft = 0;
// Seconds of red left, for the crossings that count them down too: Seoul had 350 and set 650 more in one year at wide roads
// (mediahub.seoul.go.kr/archives/2013423). Which ones is not known: 3 in 10 of the big four-way junctions here (estimate).
// The last 6 seconds stay dark so that nobody starts early.
export function redLeft(L, t, ax) {
  if (!(L[6] & SIGNAL_FLAG.MAJOR_4WAY) || Mhypot(L[0], L[1]) > 18e3 || Mabs(L[0] * 7 + L[1] * 13) % 10 > 3 || flashing(L)) return 0;
  const diag = L[6] & SIGNAL_FLAG.DIAGONAL, cyc = diag ? CYCLE_DIAG : CYCLE_STD, u = (((t + L[4]) % cyc) + cyc) % cyc, own = ax * (L.s1 || 21);
  const left = (u < own ? own : diag && u < 42 ? 42 : own + cyc) - u;
  return left > 6 ? left : 0;
}
// Protected left arrow on this axis. L.na: axes whose lefts go on the plain green (traffic-ext/signal-plan.js).
export const leftArrow = (L, ax) => (L[6] ?? 1) & 1 && !((L.na || 0) >> ax & 1) ? 1 : 0;
// End of the through green, in seconds after the axis starts.
export const throughEnd = (L, ax) => { const w = L.s1 ? ax ? CYCLE_STD - L.s1 : L.s1 : 21; return leftArrow(L, ax) ? L.s1 ? w - 10.5 : 14.5 : w - 4; };
// 야간 점멸(traffic-ext/regional.js flashOn, flashLights): 켜진 동안 L.fl 교차로는 주도로 축 진행(황색 점멸), 부도로 축 정지(적색 점멸), 보행등 꺼짐
export let nightFlash = 0;
export function setNightFlash(active) { nightFlash = active ? 1 : 0; }
// L.fx: 서울 밖 실측 점멸등(traffic-ext/signal-survey). 밤이 아니어도 늘 점멸한다
export const flashing = L => !!L.fl && (nightFlash === 1 || L.fx === 1);

export function signalPhaseState(L, t, ax, out = _phaseScratch) {
  phaseFlash = phaseLeft = 0;
  if (flashing(L)) { out.veh = L.fl - 1 === ax ? SIGNAL_VEH.GREEN : SIGNAL_VEH.RED; out.ped = SIGNAL_PED.BLINK_OFF; return out; }
  const flags = L[6] ?? (SIGNAL_FLAG.LEFT_ARROW | SIGNAL_FLAG.MAJOR_4WAY | SIGNAL_FLAG.PED_LIGHT);
  const hasArrow = (flags & SIGNAL_FLAG.LEFT_ARROW) !== 0 && !((L.na || 0) >> ax & 1);
  const isDiag = (flags & SIGNAL_FLAG.DIAGONAL) !== 0;
  const cyc = isDiag ? CYCLE_DIAG : CYCLE_STD;
  const u = (((t + L[4]) % cyc) + cyc) % cyc;
  const blinkOn = (Mfloor(t * 4) & 1) === 0;

  if (isDiag && u >= 42) {
    const w = u - 42;
    out.veh = SIGNAL_VEH.RED;
    out.ped = w < 7.5 ? SIGNAL_PED.GREEN : w < 11.5 ? (blinkOn ? SIGNAL_PED.GREEN : SIGNAL_PED.BLINK_OFF) : SIGNAL_PED.RED;
    phaseFlash = w >= 7.5 && w < 11.5 ? 1 : 0;
    phaseLeft = Mmax(0, 11.5 - w);
    return out;
  }

  const s1 = L.s1 || 21, activeAx = u < s1 ? 0 : 1;
  if (ax !== activeAx) {
    out.veh = SIGNAL_VEH.RED;
    out.ped = SIGNAL_PED.RED;
    return out;
  }

  const v = activeAx === 0 ? u : u - s1;
  if (L.s1) {
    // A planned light: through green with the walk light, yellow, then the left arrow of both sides on red. Opposing
    // through and left traffic never hold a green together. The last 4 s are yellow (2.5) and all red (1.5).
    const w = activeAx ? 42 - s1 : s1, go = w - (hasArrow ? 10.5 : 4);
    phaseLeft = Mmax(0, go - v);
    phaseFlash = v < go && v >= go - 3.5 ? 1 : 0;
    out.veh = v < go ? (L.stem || 0) >> ax & 1 ? SIGNAL_VEH.GREEN_LEFT : SIGNAL_VEH.GREEN
      : v < go + 2.5 ? SIGNAL_VEH.YELLOW : v < w - 4 ? SIGNAL_VEH.RED_LEFT : v < w - 1.5 ? SIGNAL_VEH.YELLOW : SIGNAL_VEH.RED;
    out.ped = v >= go ? SIGNAL_PED.RED : phaseFlash && !blinkOn ? SIGNAL_PED.BLINK_OFF : SIGNAL_PED.GREEN;
    return out;
  }
  phaseLeft = Mmax(0, (hasArrow ? 10.5 : 17) - v);
  if (v < 10.5) {
    out.veh = SIGNAL_VEH.GREEN;
    out.ped = v < 7.0 ? SIGNAL_PED.GREEN : (blinkOn ? SIGNAL_PED.GREEN : SIGNAL_PED.BLINK_OFF);
    phaseFlash = v < 7.0 ? 0 : 1;
  } else if (v < 14.5) {
    if (hasArrow) { out.veh = SIGNAL_VEH.GREEN_LEFT; out.ped = SIGNAL_PED.RED; }
    else { out.veh = SIGNAL_VEH.GREEN; out.ped = v < 12.0 ? SIGNAL_PED.GREEN : (blinkOn ? SIGNAL_PED.GREEN : SIGNAL_PED.BLINK_OFF); phaseFlash = v < 12.0 ? 0 : 1; }
  } else if (v < 17.0) {
    if (hasArrow) { out.veh = SIGNAL_VEH.RED_LEFT; out.ped = SIGNAL_PED.RED; }
    else { out.veh = SIGNAL_VEH.GREEN; out.ped = blinkOn ? SIGNAL_PED.GREEN : SIGNAL_PED.BLINK_OFF; phaseFlash = 1; }
  } else if (v < 19.5) {
    out.veh = SIGNAL_VEH.YELLOW;
    out.ped = SIGNAL_PED.RED;
  } else {
    out.veh = SIGNAL_VEH.RED;
    out.ped = SIGNAL_PED.RED;
  }
  return out;
}

// At a sunken stream the same X/Z serves the lower walk and the bridge.
// Sample the pavement beside the crossing. Never lift signs on other streets.
export function signalFooting(x,z,ground,walk,surfaceAt) {
  const base = walk > -1e8 && Mabs(walk-ground) < 2.2 ? walk : ground;
  return surfaceAt && inCgcBand(x,z,.8) ? Mmax(base,surfaceAt(x,z,ground,5.6)) : base;
}
