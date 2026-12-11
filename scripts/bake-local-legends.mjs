#!/usr/bin/env node
// 지역 숨은 명소 핀(public/journey/legend-data.js) 굽기: 광역시마다 3~5곳, 이미 세상에 있지만 지나치기 쉬운 것. 자리는 모두 저장소 자료에서:
//   quay   public/props/ports.json 안벽(id): 안벽 선 가운데에서 육지 쪽(-n) 21 m(크레인 두 레일 사이). 크레인은 런타임 지형,건물 검사를 통과할 때만 그려짐(추정)
//   boats  public/data/port-boats.bin 어선: 고른 기준점(아래 표, 이 저장소 배 자리를 600 m 칸으로 센 가장 촘촘한 곳) 800 m 안 배들의 가운데, 8척 이상이어야 함
//   river  public/traffic-ext/bike-paths.json 강(id): 가장 긴 길의 길이 가운데 점
//   metro  public/journey/metro-data.js 역(이름, 도시 키): 역 가운데
//   arcade public/props/market-arcades.js MARKETS(id): 아케이드 원 가운데
//   night  public/journey/night-market.js NIGHT_MARKETS(id): 야시장 자리
// 쓰기: node scripts/bake-local-legends.mjs, 확인: node scripts/bake-local-legends.mjs --check (자료가 바뀌어 결과가 다르면 실패)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'public/journey/legend-data.js');
const rd = p => fs.readFileSync(path.join(ROOT, p));
const imp = p => import(pathToFileURL(path.join(ROOT, p)).href);

// [id, 도시, 아이콘, 이름, 무엇을 볼지, 자료 종류, 자료 참조, 닿는 반경 m]
export const SPEC = [
  ['busan-north-port', '부산', '🏗️', '부산 북항 컨테이너 크레인', '안벽 크레인과 층층이 쌓인 컨테이너', 'quay', 27, 150],
  ['busan-gamcheon', '부산', '🏗️', '감천항 부두 크레인', '바다 쪽으로 붐을 뻗은 큰 크레인 줄', 'quay', 26, 150],
  ['busan-minrak', '부산', '⛵', '민락 포구 어선', '포구에 매어 둔 작은 어선들', 'boats', [35.1532, 129.1248], 250],
  ['busan-yeonsan', '부산', '🚇', '연산 환승역 출입구', '1호선과 3호선이 만나는 역의 출입구 여럿', 'metro', ['연산', 'busan'], 60],
  ['busan-bupyeong-night', '부산', '🏮', '부평깡통시장 야시장 노점', '저녁에 불 켜지는 노점 줄', 'night', 'busan-bupyeong', 100],
  ['daegu-seomun', '대구', '🛍️', '서문시장 아케이드 지붕', '시장 골목 위 긴 반투명 아치 지붕', 'arcade', 'daegu-seomun', 120],
  ['daegu-banwoldang', '대구', '🚇', '반월당 환승역 출입구', '두 노선이 만나는 역, 출입구가 아주 많음', 'metro', ['반월당', 'daegu'], 60],
  ['daegu-geumho', '대구', '🚴', '금호강 강변길', '강을 따라 난 자전거,산책길', 'river', 'geumho', 80],
  ['incheon-new-port', '인천', '🏗️', '인천 신항 컨테이너 크레인', '송도 남쪽 바다에 늘어선 크레인', 'quay', 9, 150],
  ['incheon-port', '인천', '🏗️', '인천항 부두 크레인', '도심 가까운 부두의 크레인과 컨테이너', 'quay', 7, 150],
  ['incheon-boats', '인천', '⛵', '인천 포구 어선', '부두 옆에 모여 있는 어선들', 'boats', [37.4609, 126.6060], 250],
  ['ulsan-onsan', '울산', '🏗️', '온산 부두 크레인', '공업 단지 바닷가의 크레인', 'quay', 29, 150],
  ['ulsan-east-quay', '울산', '🏗️', '울산 동쪽 부두 크레인', '동해 쪽 부두의 크레인', 'quay', 32, 150],
  ['ulsan-bangeojin', '울산', '⛵', '방어진 포구 어선', '동해 포구에 매어 둔 어선들', 'boats', [35.4827, 129.4229], 250],
  ['ulsan-taehwa', '울산', '🚴', '태화강 강변길', '강을 따라 난 자전거,산책길', 'river', 'taehwa', 80],
  ['gwangju-nokdong', '광주', '🚇', '녹동 종점역', '1호선 한쪽 끝 역', 'metro', ['녹동', 'gwangju'], 60],
  ['gwangju-pyeongdong', '광주', '🚇', '평동 종점역', '1호선 다른 쪽 끝 역', 'metro', ['평동', 'gwangju'], 60],
  ['gwangju-airport', '광주', '🚇', '공항역', '공항 옆 지하철역', 'metro', ['공항', 'gwangju'], 60],
  ['daejeon-panam', '대전', '🚇', '판암 종점역', '1호선 동쪽 끝 역', 'metro', ['판암', 'daejeon'], 60],
  ['daejeon-banseok', '대전', '🚇', '반석 종점역', '1호선 북쪽 끝 역', 'metro', ['반석', 'daejeon'], 60],
  ['daejeon-gapcheon', '대전', '🚴', '갑천 강변길', '강을 따라 난 자전거,산책길', 'river', 'gapcheon', 80],
];

export async function bake() {
  const O = JSON.parse(rd('public/chunks/manifest.json')).origin;
  const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
  const ports = JSON.parse(rd('public/props/ports.json'));
  const bikes = JSON.parse(rd('public/traffic-ext/bike-paths.json'));
  const { METRO_DATA } = await imp('public/journey/metro-data.js');
  const { MARKETS } = await imp('public/props/market-arcades.js');
  const { NIGHT_MARKETS } = await imp('public/journey/night-market.js');
  const b = rd('public/data/port-boats.bin'), v = new DataView(b.buffer, b.byteOffset, b.length), boats = [];
  for (let i = 0, n = v.getUint32(8, true); i < n; i++) { const o = 12 + i * 10; if (v.getUint8(o + 9) === 0) boats.push([v.getInt32(o, true) / 10, v.getInt32(o + 4, true) / 10]); }
  const r1 = x => Math.round(x * 10) / 10;
  const at = {
    quay(id) { const q = ports.quays.find(w => w.id === id); if (!q) return null; return [(q.p[0] + q.p[2]) / 2 - q.n[0] * 21, (q.p[1] + q.p[3]) / 2 - q.n[1] * 21]; },
    boats([la, lo]) { const [ax, az] = toXZ(la, lo), m = boats.filter(([x, z]) => Math.hypot(x - ax, z - az) < 800); if (m.length < 8) return null; return [m.reduce((s, p) => s + p[0], 0) / m.length, m.reduce((s, p) => s + p[1], 0) / m.length]; },
    river(id) {
      const r = bikes.rivers.find(w => w.id === id); if (!r) return null;
      const len = p => { let s = 0; for (let i = 2; i < p.length; i += 2) s += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); return s; };
      const p = r.paths.reduce((a, c) => (len(c) > len(a) ? c : a)), half = len(p) / 2;
      for (let i = 2, s = 0; i < p.length; i += 2) { const d = Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); if (s + d >= half) { const t = (half - s) / d; return [p[i - 2] + (p[i] - p[i - 2]) * t, p[i - 1] + (p[i + 1] - p[i - 1]) * t]; } s += d; }
      return null;
    },
    metro([nm, key]) { const s = METRO_DATA.stations.find(w => w[0] === nm && w[1] === key); return s ? [s[3][0], s[3][1]] : null; },
    arcade(id) { const m = MARKETS.find(w => w[0] === id); return m ? toXZ(m[1], m[2]) : null; },
    night(id) { const m = NIGHT_MARKETS.find(w => w[0] === id); return m ? toXZ(m[3], m[4]) : null; },
  };
  const pins = SPEC.map(([id, city, icon, name, hint, kind, ref, r]) => {
    const xz = at[kind](ref); if (!xz) throw new Error(`${id}: ${kind} ${JSON.stringify(ref)} not found in repo data`);
    return [id, city, icon, name, hint, kind, r1(xz[0]), r1(xz[1]), r];
  });
  return '// 자동 생성: node scripts/bake-local-legends.mjs (손으로 고치지 말 것)\n'
    + '// 지역 숨은 명소 핀: 자리는 public/props/ports.json(안벽, ESA WorldCover + Overture, 추정), public/data/port-boats.bin(어선, 추정), public/traffic-ext/bike-paths.json(강변길),\n'
    + '// public/journey/metro-data.js(OSM 역), public/props/market-arcades.js(시장 아케이드, 추정), public/journey/night-market.js(야시장) 에서. 고른 곳과 이름은 사람이 정함\n'
    + '// pins: [id, 도시, 아이콘, 이름, 볼 것, 자료 종류, x, z(게임 m), 닿는 반경 m]\n'
    + `export const LEGEND_DATA = ${JSON.stringify({ version: 1, estimated: true, pins })};\n`;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const out = await bake();
  if (process.argv.includes('--check')) {
    const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
    if (cur !== out) { console.error('[FAIL] public/journey/legend-data.js is stale: run node scripts/bake-local-legends.mjs'); process.exit(1); }
    console.log('[PASS] legend-data.js up to date');
  } else { fs.writeFileSync(OUT, out); console.log(`wrote ${path.relative(ROOT, OUT)} (${out.length} B)`); }
}
