import { hourSeconds } from './daily-life.js';
import { sameLevel } from './citizen-ties.js';

// 날씨 걷는 속도 배(거리 시민 a.spd): 비는 서둘러 1.1, 눈 오는 동안 0.9(쌓인 눈 위 0.1 m/s 느림, Liang 외 2020),
//   그친 뒤 3 cm 넘게 쌓인 눈길 WALK_WX.snowL, 언 보도 WALK_WX.ice(Shintani 외 2003: 20~30대 마른 보도 1.43, 언 보도 1.14 m/s; Barwolff 외 2021 인용).
//   언 길은 비나 눈이 와도 가장 느린 값(추정: 나이별 차이, 모래 뿌림은 따지지 않음)
export const WALK_WX = { rain: 1.1, snow: .9, snowL: .93, ice: .8 };
// 눈 오는 동안 우산 쓰는 사람 몫(%): 서울에서는 함박눈, 진눈깨비에 우산을 펴는 사람이 많고 모자나 맨머리로 걷는 사람도 많다. 열에 넷(추정, 실측 없음).
//   거리 시민(npc-places)과 먼 군중(npc.js ambE.umb) 모두 이 값
export const SNOW_UMB = 40;
export const wxWalk = (isR, mode, icy, snowL) => { const b = isR ? WALK_WX.rain : mode === 'snow' ? WALK_WX.snow : 1; return icy ? Math.min(b, WALK_WX.ice) : snowL ? Math.min(b, WALK_WX.snowL) : b; };

// 기온 걷는 속도 배(맑거나 흐린 날만): Gupta, Li, Fernie 2008(Barwolff 외 2021 인용) 영하 5도 아래 1.43~1.44, 5도 1.35, 15도 위 1.23~1.28 m/s.
//   15도 위를 1로 [기온, 배] 점 사이를 곧게 잇는다. 눈, 언 길에서는 추위로 빨라지는 것이 안 보였다(Li, Fernie 2010)고 해서 wxWalk가 1일 때만 씀(추정)
export const WALK_T = [[-5, 1.13], [5, 1.06], [15, 1]];
export function tempWalk(T) {
  if (!Number.isFinite(T)) return 1;
  const P = WALK_T; if (T <= P[0][0]) return P[0][1]; if (T >= P[P.length - 1][0]) return 1;
  for (let i = 1; i < P.length; i++) if (T <= P[i][0]) { const [a, ka] = P[i - 1], [b, kb] = P[i]; return ka + (kb - ka) * (T - a) / (b - a); }
  return 1;
}

// 목적지 확인은 기존 일과 갱신(초당 한 번)에만 한다. 45m는 실내 입장 반경.
// 남은 출퇴근 시간과 도보 이동 시간을 비교한다.
export function schedulePace(a, row, hour, distance) {
  a._jog = row?.[2] === 'exercise_run';
  const scale = hourSeconds(), left = row?.[1] - hour, remaining = distance - 45;
  const commute = row?.[2] === 'commute_transit' && left > 0 && remaining > 0 && distance < 700;
  const late = commute && left < .3 && remaining > left * scale * a.spd;
  // 모형의 학교와 직장 일정은 모두 work_focus다. 시작 시점에 아직
  // 밖에 있으면 일부는 잠깐 서두른다. 만남 장소에 닿은 뒤에는 재촉하지 않는다.
  const due = row?.[2] === 'social_chat' || (row?.[2] === 'work_focus' && row[3] === 'work');
  const elapsed = (hour - row?.[0]) * scale;
  const hurry = due && !a._at && remaining > 14 && distance < 700 && left > 0 &&
    elapsed >= 0 && elapsed < 6 + (a.hs0 >>> 8) % 4 && (a.hs0 >>> 16) % 100 < (a.npc?.age < 20 ? 22 : 12);
  a._rush = hurry || !!(late && (a._rush ? remaining > 6 : remaining > 14 && left * 60 < 8 + (a.hs0 % 7)));
  a._brisk = !!late;
}

// 일반 군중은 목적지 갱신 대상이 아니다. 지각 여부 대신 현재 활동과
// 개인별 고정값으로 한 번만 서두른다. 비율과 이동 시간(초)은 게임 추정값.
function crowdHurry(a, dt, age) {
  if (!a.ch || a._hurryLeft === 0) return false;
  const commute = a.activity === 'commute_transit';
  if (!commute && a.activity !== 'social_chat') return false;
  if (a._hurryLeft == null) {
    const share = commute ? (age < 20 ? 20 : 12) : 8;
    a._hurryLeft = (a.hs0 >>> 16) % 100 < share ? 7 + (a.hs0 >>> 8) % 12 : 0;
  }
  const left = a._hurryLeft = Math.max(0, a._hurryLeft - dt);
  // 회피하느라 시간이 얼마 남지 않았다면 두세 걸음만 뛰고 멈추지 않는다.
  return left > (a._clear ? 0 : 3) && left <= 6 + (a.hs0 & 1);
}

// Keep the original speed on a crossing or when the other walker is
// unavailable. The same check applies before either gait has started.
function inStep(a, b) {
  return b._cp === a && a.pts && a.pts === b.pts && a.d === b.d && b.spd > 0 &&
    !a.re?.hot && !b.re?.hot &&
    !a.ab && !b.ab && !a.fell && !b.fell && !a.kdT && !b.kdT && !a.st && !b.st &&
    !(b.wt > 0) && sameLevel(a, b);
}

// Place both walkers within the clear margins already measured for this
// pavement. Keep their left and right order around bends. A metre between
// centres is an estimate. On narrower stretches they share the usual line.
export function pavementOffset(right, left, share, a, ux, uz) {
  const width = right + left;
  if (width < .5) return 0;
  const w = a?._wt, b = a?._cp;
  if (width < 1 || !w || !b || b._wt !== w || b._cp !== a || a.pts !== b.pts || a.d !== b.d ||
      a.xg || b.xg || a._crossWalk || b._crossWalk)
    return right - width * share ** 1.3;
  w.side ??= (w.a.z - w.b.z) * ux > (w.a.x - w.b.x) * uz ? 1 : -1;
  const centre = right - width * (w.a.ln ?? share) ** 1.3;
  // Step 10 cm inward on each side for a shared umbrella. Keep the
  // same centre and margins. Two separate umbrellas need the full gap.
  const half = w.canopy && !!(a.passGrip || a.soloCanopy) !== !!(b.passGrip || b.soloCanopy) ? .4 : .5;
  return Math.max(.5 - left, Math.min(right - .5, centre)) + (a === w.a ? w.side : -w.side) * half;
}

// A companion has just left this junction. Reuse only an exit that
// the current walker can also take, not the other person's signal state.
export function companionTurn(a, exits) {
  const b = a._cp;
  if (!b || b._cp !== a || !a.ch || b.pCh !== a.ch || a._g || b._g || b.ab || b.st ||
      a._rd || b._rd || !(Math.abs(a.y - b.y) < 1.05) ||
      !((a.x - b.x) ** 2 + (a.z - b.z) ** 2 < 3.5 ** 2)) return;
  if (b._np) {
    const { via, from } = b._np;
    if (from === (a.d > 0) && exits.includes(via)) return via;
    return;
  }
  for (const link of exits) if (link[0] === b.ch && (link[1] ? -1 : 1) === b.d) return link;
}

// 속도는 m/s, 시간은 초. 회피, 코너, 횡단보도에서는 걷고 앞이 트인 뒤에 다시 가속한다.
// 보행 회피기가 직전 프레임에 계산한 감속률을 재사용한다. 현재 프레임의 회피와 제동은 별도 적용.
export function streetPace(a, dt, slippery, nearPlayer, fx, fz) {
  const walk = a.spd, age = +a.npc?.age, b = a._cp;
  // Stop matching at the kerb. A slower companion who is still waiting
  // must not hold somebody in the road after a change of signal.
  if (b && (a.xg || a._crossWalk || b.xg || b._crossWalk)) {
    a._clear = 0;
    return a._pace = walk;
  }
  const jog = a._jog ?? (a.activity === 'exercise_run');
  const hurry = a._rush || (a.isCrowd && a._jog == null && !jog && crowdHurry(a, dt, age));
  if (!a._cp && !jog && !hurry && !a._brisk && (!a._pace || a._pace === walk)) {
    a._clear = 0;
    return a._pace = walk;
  }
  const alone = !a._escort && !a.cmp && !a._cp && !a._rd && age >= 16 && age < 60;
  // 꼭짓점을 넘기는 한 프레임에는 회피기의 heading이 0이어서 직전 진행 방향을 따로 기억한다.
  const turn = a._paceX != null && a._paceX * fx + a._paceZ * fz < .76;
  a._paceX = fx; a._paceZ = fz;
  // 가속할 직선 구간을 확보하고 보도 끝에 닿기 전에 감속한다.
  const short = hurry && a._tx != null && (a._tx - a.x) ** 2 + (a._tz - a.z) ** 2 < (a._clear ? 9 : 100);
  const slow = short || !alone || slippery || a._crossWalk || a.xg || nearPlayer || a._walk?.scale < .94 || turn;
  let target = walk;
  // Match a companion along the path, never by pulling either walker
  // sideways. In single file leave room for a stride. These are estimates.
  if (b && !turn && inStep(a, b)) {
    if (a.isCrowd && a.gaitMode == null && b.gaitMode == null) {
      // A replay can start on the pavement without a gait sample.
      const x = a.x - b.x, z = a.z - b.z;
      if (x * x + z * z <= 16) {
        const slower = Math.min(walk, b.spd);
        target = Math.min(walk, Math.max(slower * .55, slower - (x * fx + z * fz) * .65));
      }
    } else if (a.gaitMode === 1 && b.gaitMode === 1) {
      // Read both positions before either walker takes this frame's step.
      const p = a._walk, q = b._walk;
      const dx = (q?.x ?? b.x) - (p?.x ?? a.x), dz = (q?.z ?? b.z) - (p?.z ?? a.z);
      if (dx * dx + dz * dz < 3.5 ** 2) {
        const lead = dx * fx + dz * fz;
        const side = Math.abs(dx * fz - dz * fx);
        // Start falling in behind before a shared target squeezes the pair
        // together. If level, the first walker goes ahead.
        const merge = a.vi === b.vi && a._tx != null && a._tx === b._tx && a._tz === b._tz;
        const order = Math.abs(lead) > .12 ? Math.sign(lead) : a._wt?.a === a ? -1 : 1;
        const file = side < .65 || merge && side < 1.3;
        const gap = file ? order * (merge ? 1 : .85) : Math.min(.16, Math.max(-.16, lead));
        const extra = slippery || nearPlayer || a._walk?.scale < .94 ? 0 : .16;
        target = Math.max(.7 * walk, Math.min(walk + extra, Math.min(walk, b.spd) + (lead - gap) * .4));
      }
    }
  }
  if (slow) a._clear = 0;
  else if (jog || hurry) {
    a._clear = (a._clear || 0) + dt;
    if (a._clear >= .85) target = (jog ? 2.78 : 2.93) + (a.hs0 % 11) * .035;
  } else {
    a._clear = 0;
    if (a._brisk) target = Math.min(2.05, walk * 1.24);
  }
  const v = a._pace ?? walk;
  return a._pace = Math.max(v - 3.6 * dt, Math.min(v + 1.55 * dt, target));
}
