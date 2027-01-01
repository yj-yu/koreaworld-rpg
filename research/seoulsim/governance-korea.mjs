#!/usr/bin/env node
// 전국 국정 시뮬레이션 굽기: 광역(시도)과 기초(시군구) 단위 공공 서비스 용량, 수요, 중앙정부 예산, 정책 실험.
//   node research/seoulsim/governance-korea.mjs
// 입력: data/gov/korea-sigungu-2025.json (시군구 인구, 면적, 좌표), data/gov/overture-korea-services.json (전국 공공시설 좌표)
// 출력: public/data/gov/korea-gov.json (게임 대시보드 전국 탭), docs/research/GOVERNANCE-KOREA.md
// 공식: public/gov/gov-nation.js (게임과 공유). 결정적이다.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { assignServices, boundaries } from './service-districts.mjs';
import { applyServiceFloors } from './service-floors.mjs';
import { NSERVICES, NSECTORS, NDEFAULT, NDEFAULT_SHARE, evaluateNation, compareNation, NCOMPLAINT } from '../../public/gov/gov-nation.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const SG = read('data/gov/korea-sigungu-2025.json'), FAC = read('data/gov/overture-korea-services.json');
const SHORT = { 서울특별시: '서울', 부산광역시: '부산', 대구광역시: '대구', 인천광역시: '인천', 대전광역시: '대전', 울산광역시: '울산', 세종특별자치시: '세종', 경기도: '경기', 강원특별자치도: '강원', 충청북도: '충북', 충청남도: '충남', 전북특별자치도: '전북', 전남광주통합특별시: '전남광주', 경상북도: '경북', 경상남도: '경남', 제주특별자치도: '제주' };

// 1. 단위: 인구가 있는 시군구 (중복 행 제거). 인구 자료가 없는 신설 구는 따로 적는다
const seen = new Set(), units = [], noPop = [];
for (const [name, sido, type, area, pop, emd, ll, qid] of SG.rows) {
  const key = sido + name; if (seen.has(key)) continue; seen.add(key);
  if (!pop || !area) { noPop.push(`${SHORT[sido] || sido} ${name}`); continue; }
  units.push({ name, sido, short: SHORT[sido] || sido, type, area, pop, emd, lat: ll[0], lon: ll[1] });
}
// 2. 시설 좌표를 시군구 경계와 대조하고, 배정이 불확실할 때만 기준점으로 추정한다.
// 기준점: 시군구 중심점(Wikidata) + 게임 지도(korea-atlas.json regions)의 같은 시군구 지점들(예: 용인시 수지구, 화성시 동탄).
// 지도에 시군구 이름이 그대로 있으면 그 좌표를 중심점으로 쓴다 (Wikidata 좌표가 어긋난 곳 보정, 예: 아산시).
const ATLAS = { 경기: '경기도', 인천: '인천광역시', 강원: '강원특별자치도', 대전: '대전광역시', 세종: '세종특별자치시', 충남: '충청남도', 충북: '충청북도', 광주: '전남광주통합특별시', 전북: '전북특별자치도', 전남: '전남광주통합특별시', 대구: '대구광역시', 경북: '경상북도', 울산: '울산광역시', 부산: '부산광역시', 경남: '경상남도', 제주: '제주특별자치도' };
const anchors = units.map(u => [u.lat, u.lon, u]);
for (const [sd, sg, la, lo] of read('public/data/korea-atlas.json').regions) {
  const u = units.find(x => x.sido === ATLAS[sd] && x.name === sg.split(' ')[0]); if (!u) continue;
  if (sg === u.name && Math.hypot(u.lat - la, (u.lon - lo) * 0.8) * 111 > 20) { u.lat = la; u.lon = lo; anchors.find(a => a[2] === u)[0] = la; anchors.find(a => a[2] === u)[1] = lo; }
  anchors.push([la, lo, u]);
}
const locate = boundaries();
const allocation = assignServices({ units, anchors, noPop, rows: FAC.rows, locate });
const floors = applyServiceFloors(units, locate);
console.log('school and library coverage', floors);
const { dropped } = allocation;
console.log('facility assignment', allocation);
// 용량 (NSERVICES 순서). 바닥값: 시군구마다 경찰서, 소방서(또는 안전센터), 보건소, 시군구청이 하나 이상 있다고 본다
for (const u of units) {
  const f = { ...u.fac, police_hq: Math.max(1, u.fac.police_hq), fire: Math.max(1, u.fac.fire, Math.round(u.pop / 80000)), health_center: Math.max(1, u.fac.health_center), gu_office: Math.max(1, u.fac.gu_office) };
  u.cap = [f.police_hq * 4 + f.police, f.fire, f.hospital + 2 * f.health_center, f.school, f.dong_office + 3 * f.gu_office, f.library].map(v => +(v + 0.5).toFixed(1));
}
const K = {
  schema: 'koop-gov-kr/1', estimated: true,
  note: '전국 비교용 모형입니다. 인구, 면적, 시설 위치는 공개 자료이고 수요, 만족도, 예산 배분은 추정입니다. 실존 정치인, 정당과 무관한 가상 국정입니다.',
  sources: [
    '시군구 인구 면적: 위키백과 대한민국의 기초자치단체 목록 (행정안전부 주민등록 인구 2025-10-31, 2026-07-01 행정구역), 좌표 Wikidata',
    `시설: Overture Maps places ${FAC.release} (경찰, 소방, 병원, 보건소, 학교, 주민센터 읍면사무소, 시군구청, 도서관 ${FAC.rows.length.toLocaleString('en')}곳)`,
    '학교와 도서관 보완: 한국교육시설안전원 2026-09, 전국도서관표준데이터 2019~2026, 지역별 최댓값',
    '중앙정부 총지출: 2026년 예산 727.9조원 (2025-12-02 국회 통과 보도)',
  ],
  nation: { name: '대한민국', budget0: 727.9e12, budgetSrc: '2026년 정부 예산 727.9조원 (국회 통과, 2025-12-02 보도)', localShare0: 0.36, localSrc: '지방 이전 재원(지방교부세, 국고보조금 등) 비중 36%는 모형 가정' },
  services: NSERVICES, sectors: NSECTORS, noPop,
  units: units.map(u => ({ name: u.name, sido: u.sido, short: u.short, type: u.type, pop: u.pop, area: u.area, emd: u.emd, lat: u.lat, lon: u.lon, fac: u.fac, cap: u.cap })),
};
fs.mkdirSync(path.join(ROOT, 'public/data/gov'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'public/data/gov/korea-gov.json'), JSON.stringify(K));

// 3. 보고서 ---------------------------------------------------------------------------------------------------
const base = evaluateNation(K, NDEFAULT);
const EXP = [
  ['국세 5% 인상 (늘어난 돈은 기존 비율로)', { tax: 0.05 }], ['국세 5% 인하', { tax: -0.05 }],
  ['지방 이전 비중 +5%p', { local: 0.05 }], ['지방 이전 비중 -5%p', { local: -0.05 }],
  ['균형발전 배분 최대 (1.0)', { balance: 1 }], ['균형발전 배분 없음 (0)', { balance: 0 }],
  ['교통 SOC +3%p, 산업 R&D -3%p', { share: { soc: 0.07, industry: 0.09 } }],
  ['의료 인프라 +3%p, 일반 지방행정 -3%p', { share: { health: 0.07, admin: 0.15 } }],
];
const sg = v => (v >= 0 ? '+' : '') + v.toFixed(2);
const expRows = EXP.map(([l, p]) => { const c = compareNation(K, p), o = [...c.sido].sort((a, b) => a.sat - b.sat); return `| ${l} | ${sg(c.sat)} | ${sg(c.approval * 100)}%p | ${(c.revenue / 1e12).toFixed(1)} | ${o.at(-1).name} ${sg(o.at(-1).sat)} | ${o[0].name} ${sg(o[0].sat)} |`; });
const sidoRows = [...base.sido].sort((a, b) => b.pop - a.pop).map(s => `| ${s.name} | ${s.n} | ${s.pop.toLocaleString('en')} | ${s.sat} | ${(s.approval * 100).toFixed(0)}% |`);
const ranked = base.units.map((x, i) => [x, K.units[i]]).sort((a, b) => b[0].sat - a[0].sat);
const uRow = ([x, u]) => `| ${u.short} ${u.name} | ${u.pop.toLocaleString('en')} | ${u.area} | ${x.load.map(v => v.toFixed(2)).join(' | ')} | ${x.sat} | ${x.top ? NCOMPLAINT[x.top] : '없음'} |`;
const head = `| 시군구 | 인구 | 면적 km2 | ${NSERVICES.map(s => s[1]).join(' | ')} | 만족도 | 주요 불만 |\n|---|---|---|${NSERVICES.map(() => '---|').join('')}---|---|`;
const md = `# Nationwide governance simulation

Generated by \`node research/seoulsim/governance-korea.mjs\`. The in-game dashboard (Shift+I, 전국 tab) reads
\`public/data/gov/korea-gov.json\` and recomputes everything with \`public/gov/gov-nation.js\`.

Fictional national administration for play and comparison; no real politician or party. Seoul districts also have
the detailed model with simulated citizens ([GOVERNANCE.md](GOVERNANCE.md)); this nationwide model is coarser
(registered population, area, facility counts) so that all ${K.units.length} local governments can be compared on one scale.

## Inputs

${K.sources.map(s => '- ' + s).join('\n')}
- ${K.nation.localSrc}. Sector split of the national budget (${NSECTORS.map(([id, l]) => `${l} ${Math.round(NDEFAULT_SHARE[id] * 100)}%`).join(', ')}) is a game assumption.
- 시군구 경계와 대조한 시설은 ${allocation.located}곳입니다. 위치가 불확실한 ${allocation.uncertain}곳은 가까운 기준점으로, 인구 자료가 없는 신설 구의 ${allocation.missingPopulation}곳은 같은 광역단체 안의 기준점으로 추정합니다. 이 중 40km 안에 기준점이 없는 ${dropped}곳은 제외합니다. 섬도 소속 군을 확인하면 거리와 관계없이 반영합니다.
- District boundaries identify ${allocation.located} facilities, including islands far from their county seats. For ${allocation.uncertain} uncertain locations the model estimates the nearest local government. For ${allocation.missingPopulation} facilities in districts without population data it limits that estimate to the same province. The 40 km limit on these estimates excludes ${dropped} points.
- Boundaries / 경계 자료: [Statistics Korea SGIS](https://sgis.kostat.go.kr), KOGL Type 1, modified by [vuski/admdongkor](https://github.com/vuski/admdongkor) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The bake joins the regional October 2026 polygons and the existing simplified July 2026 Seoul polygons to Overture coordinates.
- Every unit is assumed to have at least one police station, public health centre and city or county office, and at least one fire or rescue centre per 80,000 residents (Overture misses many 119 centres).
- Demand adds area for travel distance: each km2 counts as 300 people for fire and rescue, 120 for police and health care, 60 for schools. Units without population data (new districts after the July 2026 reorganisation): ${noPop.join(', ') || 'none'}.
- The source lists ${new Set(units.map(u => u.sido)).size} provincial level governments as of 2026-07-01 (Gwangju and South Jeolla merged into 전남광주통합특별시).

## 학교와 도서관 위치 보완 / School and library coverage

서울 밖에서 시군구가 확인된 [한국교육시설안전원 초중등학교 위치](https://www.data.go.kr/data/15159184/fileData.do)와 [전국도서관표준데이터](https://www.data.go.kr/data/15013109/standard.do)를 사용한다. 인구 자료가 없는 지역은 보완하지 않는다. 초등학교, 중학교, 고등학교로 끝나는 이름을 사용하며 분교와 폐교, 휴교 표시는 제외한다. 도서관은 이름이 도서관으로 끝나고 공립이나 교육기관 표시가 있거나 시군구, 읍면동 이름과 맞는 곳만 센다. 작은도서관, 학교 안 도서실, 무인 대출기 등은 제외한다.

같은 시군구, 같은 종류 안에서 이름이 같거나 100 m 이내에 있는 기록은 한 번만 센다. 두 자료를 합산하면 이름이 없는 지도 시설과 중복될 수 있어 종류별로 더 큰 수만 쓴다. 학교는 ${floors.school.increased}개 시군구, 도서관은 ${floors.library.increased}개 시군구에서 수가 늘었다. 도서관이 0곳으로 나오던 ${floors.library.fromZero}개 시군구도 보완했다. 건물의 현재 운영 여부나 이용 정원은 알 수 없다.

The compiler checks the KOIES school snapshot of September 2026 and national library directory records dated 2019 to 2026 against the district polygons. Only populated districts outside Seoul qualify. Korean school names must end in an elementary, middle or high school designation. Branches and names indicating closures are excluded. Library names must end in the library designation and carry a public or education marker or match a local administrative name. The compiler uses only the names in [the locality index](../../public/data/kr-dong-points.json) for spelling. Its nearest-centre estimates do not assign districts.

Within each district and category, repeated names and sites within 100 m count once. This conservative screen can merge neighbouring campuses. The larger of the directory and Overture counts supplies the model estimate. Adding the two could count the same facility twice because the map points have no names. The model adds ${floors.school.extra} school and ${floors.library.extra} library units over the map counts. The estimates cannot establish current operations, ownership, staffing or capacity. Although Seoul's input counts are unchanged, national reference loads and relative scores can shift.

## Baseline

Nation: satisfaction ${base.nation.sat}, approval ${(base.nation.approval * 100).toFixed(1)}%, population ${base.nation.pop.toLocaleString('en')}.

| Province | Local governments | Population | Satisfaction | Approval |
|---|---|---|---|---|
${sidoRows.join('\n')}

Highest satisfaction (load 1.00 = national average):

${head}
${ranked.slice(0, 10).map(uRow).join('\n')}

Lowest satisfaction:

${head}
${ranked.slice(-10).reverse().map(uRow).join('\n')}

## National policy experiments

| Policy | Satisfaction | Approval | Revenue (trillion won) | Largest change | Smallest change |
|---|---|---|---|---|---|
${expRows.join('\n')}

Reading: more transfers to local governments raise local service capacity everywhere but cut central programmes
(welfare, SOC, defence, R&D); balance weighting moves capacity toward under served, mostly rural units, which gain
while dense, well served cities lose a little; SOC spending helps large, sparsely populated counties most.
`;
fs.writeFileSync(path.join(ROOT, 'docs/research/GOVERNANCE-KOREA.md'), md);
console.log(`units ${K.units.length}, no pop ${noPop.length}, facilities ${FAC.rows.length} (dropped ${dropped}), json ${(fs.statSync(path.join(ROOT, 'public/data/gov/korea-gov.json')).size / 1024).toFixed(1)} KB`);
console.log('nation', base.nation, 'sido', base.sido.map(s => s.name + ' ' + s.sat).join(', '));
