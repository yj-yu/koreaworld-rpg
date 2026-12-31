// 구간단속(플레이어 차만, 번들 밖: roadworks.js update가 부름): 시작 카메라와 끝 카메라 사이의 평균 속도로 과속을 본다.
//   시작 순간, 끝 순간, 구간 평균 셋 가운데 가장 많이 넘은 하나만 과태료(매일신문 2026-09-24, 한국ITS학회 논문 JAKO202102539855571).
//   과태료와 허용 폭은 신호 교차로 과속 카메라와 같다(speed-cam.js speedFine). 바로 내면 20 % 감경(school-cam.js pay).
// 구간(SECTIONS): 언론과 서울시가 밝힌 자리와 길이만 넣었다. 전국 92곳(2021년) 가운데 세 곳, 여섯 방향이다.
//   인천대교: 인천대교고속도로 4.0 ~ 13.3 km, 양방향 9.3 km, 100 km/h, 2017-12부터(기호일보, 경인일보 2017-07-18).
//   영종대교: 인천국제공항고속도로 서울 방향 9.6 ~ 17.95 km, 공항 방향 16.3 ~ 8.55 km, 100 km/h(한국일보 2017-03-14). 젖은 길 80, 폭우와 폭설 50 km/h.
//   내부순환로: 홍지문터널 ~ 하월곡분기점 7.9 km, 70 km/h, 과태료 2020-04-10부터(서울시 내 손안에 서울). 양방향으로 본 것은 추정.
// 문의 자리는 위 이정을 게임의 길 위에서 잰 것이라 실제 카메라와 수백 m 다를 수 있다(추정). 인천대교는 넓은 요금소를 피해 150 m 다리 쪽으로 옮겼고, 영종대교는 기점과 종점 양쪽에서 재어 맞췄다.
// 단순화: 중간 나들목으로 들어오면 끝 순간 속도만, 중간에 나가면 아무것도 보지 않는다. 카메라 기둥은 그리지 않는다. 자동 주행, 긴급자동차는 뺀다.
import { roadVehicle } from '../lib/road-vehicle.js';
import { SCAM_EXEMPT } from './school-cam.js';
import { speedFine } from './speed-cam.js';
// a, b: 시작, 끝 문 [x, z, 달리는 방위(atan2(dx, dz))]. km: 구간 길이, wx: 날씨에 따라 제한이 바뀜
export const SECTIONS = [
  { n: '인천대교', lim: 100, km: 9.3, a: [-40962.5, 10839.3, .6], b: [-34995.2, 17689, 1.2] },
  { n: '인천대교', lim: 100, km: 9.3, a: [-34990.5, 17675.6, -1.94], b: [-40943.5, 10817.2, -2.6] },
  { n: '영종대교', lim: 100, km: 8.35, wx: 1, a: [-37588.1, 4150.2, 2.33], b: [-30131.5, 685.2, 2.2] },
  { n: '영종대교', lim: 100, km: 7.75, wx: 1, a: [-31703, 1206.5, -1.32], b: [-38345.1, 4847.5, -.81] },
  { n: '내부순환로', lim: 70, km: 7.9, a: [-1964, -3268, 1.06], b: [4927.2, -4029, 1.28] },
  { n: '내부순환로', lim: 70, km: 7.9, a: [4981.8, -4027.5, -1.76], b: [-1942, -3272, -1.92] },
];
// half: 문 너비의 절반(m, 한 방향 차로와 갓길), deck: 길 높이와 이만큼(m) 넘게 다르면 위나 아래의 다른 길, ttl: 이보다 늦게 나오면 잊음(s)
export const SEC = { every: .25, half: 14, turn: .7, deck: 3, ttl: 3600, again: 60 };
export const SEC_MSG = {
  in: '📷 {n} 구간단속 시작: {k} km, 제한 {l} km/h',
  ok: '✅ {n} 구간단속 끝: 평균 시속 {v} km (제한 {l})',
  avg: '📸 {n} 구간단속: 평균 시속 {v} km(제한 {l}), 과태료 {w}원',
  spot: '📸 {n} 구간단속 카메라: 시속 {v} km(제한 {l}), 과태료 {w}원',
  spend: '구간단속 과태료',
};
/** (x0, z0) -> (x1, z1)이 문 g를 달리는 방향으로 지났으면 지난 비율 0 ~ 1, 아니면 -1 */
export function gateAt(g, x0, z0, x1, z1) {
  const ux = Math.sin(g[2]), uz = Math.cos(g[2]), dx = x1 - x0, dz = z1 - z0;
  const p = (x0 - g[0]) * ux + (z0 - g[1]) * uz, q = (x1 - g[0]) * ux + (z1 - g[1]) * uz;
  if (!(p < 0 && q >= 0) || q - p < SEC.turn * Math.hypot(dx, dz)) return -1;
  const f = p / (p - q);
  return Math.abs((x0 + dx * f - g[0]) * uz - (z0 + dz * f - g[1]) * ux) <= SEC.half ? f : -1;
}
/** 날씨 배율 k(regional.js wetSpeed)로 바뀐 제한. 짙은 안개에서 스스로 줄이는 몫(0.9)은 법정 제한이 아니라 뺀다 */
export const sectionLimit = (S, k = 1) => !S.wx || k > .8 ? S.lim : S.lim * (k > .5 ? .8 : .5);
/** 시작, 끝 순간과 평균 시속에서 가장 무거운 하나: [과태료, 시속, 평균인가]. 시작을 못 봤으면 끝만 */
export function worst(lim, kind, end, start, avg) {
  let r = [0, 0, false];
  for (const [v, mean] of [[avg, true], [start, false], [end, false]]) { const w = v > 0 ? speedFine(Math.round(v), lim, kind) : 0; if (w > r[0]) r = [w, Math.round(v), mean]; }
  return r;
}
/** pay: school-cam.js createSchoolCam().pay. ctx.edgesNear, ctx.yAt, ctx.drive, ctx.toast: src/traffic/index.js rwCtx */
export function createSectionCam(pay, sections = SECTIONS) {
  let acc = 0, t = 0, x0 = NaN, z0 = NaN, run = null, wet = null, asked = false;
  let driver = null, vehicle = null, vid;
  const seen = new Map(), stats = { in: 0, out: 0, shots: 0, won: 0 }, tr = s => globalThis.__i18n?.tr?.(s) ?? s;
  // 고가 아래의 길이 아니라(yAt은 그 자리에서 가장 높은 노면) 문과 나란한 고속도로, 도시고속도로 위인가. 분기점 옆은 연결로(c 1)로 적힌 곳이 있다
  const onRoad = (ctx, g, x, z, y) => !(Math.abs(ctx.yAt(null, x, z) - y) > SEC.deck) && (ctx.edgesNear?.(x, z, 40) || []).some(({ dead, c, w, pts: P }) => {
    if (dead || c > 1) return false;
    for (let i = 0; i + 3 < P.length; i += 2) {
      const dx = P[i + 2] - P[i], dz = P[i + 3] - P[i + 1], l = Math.hypot(dx, dz); if (l < .1 || Math.abs(dx * Math.sin(g[2]) + dz * Math.cos(g[2])) < SEC.turn * l) continue;
      const k = Math.max(0, Math.min(1, ((x - P[i]) * dx + (z - P[i + 1]) * dz) / l / l)); if (Math.hypot(P[i] + dx * k - x, P[i + 1] + dz * k - z) < w / 2 + 4) return true;
    }
    return false;
  });
  function limit(S) {
    const W = globalThis.__game?.weather;
    return sectionLimit(S, S.wx && wet ? wet(W?.mode, W?.climRoad || (W?.liveOn ? W.liveData : null)) : 1);
  }
  const say = (m, S, l, v, w) => tr(m).replace('{n}', tr(S.n)).replace('{k}', S.km).replace('{l}', l).replace('{v}', v).replace('{w}', w?.toLocaleString());
  return {
    stats, get run() { return run; },
    update(dt, x, z, h, ctx) {
      t += dt;
      const G = globalThis.__game, st = G?.st, car = st?.car;
      // Never measure a gate crossing between two drivers, vehicles or modes.
      // Check even between samples so a short dismount breaks the speed trace.
      if (!car || !ctx?.drive?.() || car.ai || !roadVehicle() || SCAM_EXEMPT.has(car.vid)) {
        driver = vehicle = run = null;
        return;
      }
      if (vehicle !== car || driver !== st || vid !== car.vid) {
        vehicle = car; driver = st; vid = car.vid;
        run = null; x0 = x; z0 = z; acc = 0;
        return;
      }
      acc += dt; if (acc < SEC.every) return; const span = acc; acc = 0;
      const ax = x0, az = z0, d = Math.hypot(x - ax, z - az), v = d / span; x0 = x; z0 = z;
      if (v > 120) { run = null; return; } // 순간이동
      if (run && t - run.t > SEC.ttl) run = null;
      if (!(d >= .3)) return;
      for (const S of sections) {
        if (S.wx && !asked && Math.hypot(x - S.a[0], z - S.a[1]) < 3000) { asked = true; import('./regional.js').then(m => { wet = m.wetSpeed; }, () => { asked = false; }); }
        for (let end = 0; end < 2; end++) {
          const g = end ? S.b : S.a;
          if (Math.abs(x - g[0]) > SEC.half + d || Math.abs(z - g[1]) > SEC.half + d) continue;
          const f = gateAt(g, ax, az, x, z);
          if (f < 0 || !onRoad(ctx, g, x, z, car?.pos?.y)) continue;
          const now = t - span * (1 - f), kmh = v * 3.6, l = limit(S);
          if (!end) { run = { S, t: now, kmh, l, vid: car?.vid }; stats.in++; ctx.toast?.(say(SEC_MSG.in, S, l)); continue; }
          if (t - (seen.get(S) ?? -1e9) < SEC.again) continue;
          seen.set(S, t); stats.out++;
          // 달리는 동안 날씨로 제한이 바뀌었으면 너그러운 쪽으로 본다(추정)
          const r = run?.S === S ? run : null, lim = Math.max(l, r?.l ?? 0), avg = r ? S.km * 3600 / (now - r.t) : 0; run = null;
          const [w, over, mean] = worst(lim, G?.fleet?.currentSpec?.kind, kmh, r?.kmh, avg);
          if (w) { stats.shots++; stats.won += w; pay(w, say(mean ? SEC_MSG.avg : SEC_MSG.spot, S, lim, over, w), ctx, '📸', SEC_MSG.spend); }
          else if (r) ctx.toast?.(say(SEC_MSG.ok, S, lim, Math.round(avg)));
        }
      }
    },
  };
}
