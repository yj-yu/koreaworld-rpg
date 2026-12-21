// 지방 시민(public/npc/regional-citizen.js): 부산,광주에서 가장 가까운 시민 대화창(openDrawer)이 서울 시민('강동구 서준혁', 잠실역,올림픽공원 단추)이던 것을
// 그 지역 사람으로: 이름(흔한 이름, 지역 안 겹침 없음), 사는 구, 집,일터,단골,들르는 곳(지역 자료 장소), 대화창 칸, 길 안내 단추, 0단계 대답(서울 > 그 도시),
// 말씨 한 줄은 그대로. 부산(해운대)과 광주(충장로) 자리로 확인
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const RC = await import('../public/npc/regional-citizen.js');
const { regionalize, regionPool, regionPlaces, regionText, createRegionalCitizens, SEOUL_RE, SEOUL_TEXT, SUR, GIVEN, placeName, safeHobbies } = RC;
const core = await import('../public/npc/core.js');
const { setNpcTemplates, hashString, npkTrait, fmtTpl, NemotronBridge, mulberry32 } = core;
const { dialectFor } = await import('../public/npc/dialect.js');
const T = JSON.parse(rd('public/data/npc/templates.json')); setNpcTemplates(T);
const SC = JSON.parse(rd('public/data/npc/seoul-citizens.json')).citizens;
const atlas = JSON.parse(rd('public/data/korea-atlas.json'));
const O = JSON.parse(rd('public/chunks/manifest.json')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
// streamer.korea 의 regions, places 와 같은 모양, detectRegion 과 같은 셈(가장 가까운 지역 중심, 맨해튼 거리)
const regions = atlas.regions.map(([sido, sigungu, lat, lon]) => { const [x, z] = toXZ(lat, lon); return { sido, sigungu, lat, lon, x, z }; });
const places = atlas.places.map(([name, sub, kind, lat, lon]) => ({ name, sub, kind, lat, lon }));
const detectRegion = (la, lo) => { const [x, z] = toXZ(la, lo); let b = null, bd = 1e9; for (const r of regions) { const d = Math.abs(x - r.x) + Math.abs(z - r.z); if (d < bd) { bd = d; b = r; } } return { sido: b.sido, sigungu: b.sigungu }; };
const km = (a, b) => Math.hypot((a.lat - b.lat) * 111, (a.lon - b.lon) * 111 * Math.cos(a.lat * Math.PI / 180));
const SEOUL_GU = new Set(SC.map(c => c.districtShort));
assert.ok(SEOUL_GU.has('강동구') && SEOUL_GU.size >= 20);
const seoulName = s => SEOUL_RE.test(s) || [...SEOUL_GU].some(g => s.includes(g)) || /잠실|올림픽공원|광화문|여의도|신촌|이태원|명동/.test(s);
const seoulLabels = new Set(SC.flatMap(c => Object.values(c.anchors).map(a => a.label)));

// 1. 자료: 성과 이름(실제 인물 아님, 흔한 것), 서울 이야기 칸, 장소 이름 정리, 서울 이름 없는 취미
assert.ok(SUR.length >= 20 && GIVEN.f.length >= 15 && GIVEN.m.length >= 15);
assert.ok(!GIVEN.m.includes('준혁'), 'not the reported Seoul name');
assert.ok(SEOUL_TEXT.includes('persona') && SEOUL_TEXT.includes('hobbies_and_interests') && T.pf.every(k => SEOUL_TEXT.includes(k)));
assert.equal(placeName('부산 해운대해수욕장,엘시티'), '부산 해운대해수욕장'); assert.equal(placeName('광주송정역 KTX'), '광주송정역 KTX');
const SH = safeHobbies(T.npk);
assert.ok(SH.length >= 8);
for (const [w, l] of SH) { assert.ok(!SEOUL_RE.test(l), l); assert.deepEqual(npkTrait({ age: 40, hobbies_and_interests: w }), [l], `${w} > ${l}`); }

// 2. 부산(해운대)과 광주(충장로) 자리
const CASES = [
  { at: [35.1631, 129.1636], sido: '부산', dia: 'gs' },
  { at: [35.1495, 126.9150], sido: '광주', dia: 'jl' },
];
const regCit = createRegionalCitizens({ hash: hashString, trait: npkTrait, T: () => T, MAX: 3 });
const byUuid = new Map(SC.map(c => [c.uuid, c]));
const pools = [];
for (const C of CASES) {
  const krR = detectRegion(...C.at);
  assert.equal(krR.sido, C.sido);
  const reg = regions.find(r => r.sido === krR.sido && r.sigungu === krR.sigungu), gu = krR.sigungu.split(' ')[0];
  const e = regCit.poolAt(krR, SC, regions, places);
  assert.ok(e && e.gu === krR.sigungu && e.pool.length === SC.length, C.sido);
  assert.equal(regCit.poolAt(krR, SC, regions, places), e, 'cached per region');
  pools.push([C, krR, e]);
  // 같은 자료면 같은 사람들(새로 고쳐도 같은 이름)
  assert.deepEqual(regionPool(SC, { ...krR, lat: reg.lat, lon: reg.lon }, regionPlaces(places), T, hashString, npkTrait).map(n => n.displayName), e.pool.map(n => n.displayName));
  const names = e.pool.map(n => n.displayName);
  assert.equal(new Set(names).size, names.length, 'no two citizens share a name in a region');
  assert.ok(!names.includes('서준혁'));
  const used = new Set(), stopNames = new Set(), sightNames = new Set();
  for (const n of e.pool) {
    const o = byUuid.get(n.base);
    assert.ok(o && n.uuid === `kr:${krR.sido}:${krR.sigungu}:${o.uuid}` && regCit.find(n.uuid) === n);
    // 이름: 성 + 성별에 맞는 이름
    // 외국인 주민(RC.foreignOf): 국적별 이름(한국계 중국인은 한국식), persona에 국적
    const F = n.nationality && RC.FN[n.nationality], sxk = o.sex === '여자' ? 'f' : 'm';
    if (F) assert.ok(F[sxk].some(g => n.displayName.includes(g)) && F.sur.some(x => n.displayName.includes(x) || n.displayName.includes(x.replace(/프$/, '바'))) && n.persona.includes(n.nationality), n.displayName);
    else assert.ok(SUR.includes(n.displayName[0]) && GIVEN[sxk].includes(n.displayName.slice(1)), n.displayName);
    // 사는 곳: 그 지역 구, 서울 구 아님
    assert.equal(n.districtShort, gu); assert.ok(!SEOUL_GU.has(n.districtShort));
    assert.equal(n.district, `${krR.sido} ${gu}`); assert.equal(n.province, krR.sido);
    // 그대로인 것: 나이, 성별, 학력, 집 형태, 가족, 하루 일정. 직업은 그대로이거나, 일하던 사람이 지역 농업 몫만큼 농부(RC.FARM_OCC, 평일 일과는 농부 출근 시각)
    for (const k of ['age', 'sex', 'education_level', ...(n.occupation === RC.FARM_OCC ? [] : ['plan'])]) assert.deepEqual(n[k], o[k], k);
    // 가족: 그대로이거나, 혼자 살던 사람이 시도 1인 가구 비율(RC.ALONE_SIDO)만큼 부모 또는 배우자와 사는 것으로
    assert.ok(n.family_type === o.family_type || /^혼자/.test(o.family_type) && ['부모와 동거', '배우자와 거주'].includes(n.family_type) || +o.age >= 65 && o.family_type === '배우자와 거주' && n.family_type === '혼자 거주' ||
      o.marital_status === '미혼' && n.marital_status === '배우자있음' && ['배우자,자녀와 거주', '배우자와 거주'].includes(n.family_type), 'family ' + n.family_type); /* 시도 미혼율(regionMarital) */
    assert.ok(RC.HOUSE_KINDS.includes(n.housing_type), 'housing ' + n.housing_type); // 집 형태는 시도 구성으로(regionHouse)
    assert.ok(n.occupation === o.occupation || (n.occupation === RC.FARM_OCC || n.nationality && RC.FOREIGN_JOBS.some(j => j[0] === n.occupation)) && o.occupation !== '무직', 'occupation ' + n.occupation);
    // 앵커 네 곳: 지역 중심 12 km 안, 이름에 서울 것 없음, 서울 시민 앵커 이름도 아님
    for (const k of ['home', 'work', 'leisure', 'shelter']) {
      const a = n.anchors[k];
      assert.ok(a && Number.isFinite(a.lat) && km(a, reg) <= 12, `${n.displayName} ${k} near ${krR.sigungu}: ${km(a, reg).toFixed(1)} km`);
      assert.ok(a.label && !seoulName(a.label) && !seoulLabels.has(a.label), `${k}: ${a.label}`);
    }
    assert.ok(n.anchors.home.label.startsWith(gu + ' ') && n.anchors.work.label.startsWith(gu + ' '));
    stopNames.add(n.anchors.shelter.label); sightNames.add(n.anchors.leisure.label);
    // 서울 이야기 칸은 비움, 관계도 비움(서울 이웃 없음)
    for (const k of SEOUL_TEXT.filter(k => k !== 'persona' && k !== 'hobbies_and_interests')) assert.equal(n[k], undefined, k);
    assert.deepEqual([n.rel, n.ties, n.sim], [[], [], false]);
    assert.ok(!seoulName(n.persona) && n.persona.includes(n.displayName));
    // 취미: 서울 이름 없고, 원래 취미가 그런 것이면 그대로
    const tr = npkTrait(n), ot = npkTrait(o);
    assert.ok(tr.every(l => !SEOUL_RE.test(l)), tr.join('/'));
    for (const l of ot) if (!SEOUL_RE.test(l) && SH.some(s => s[1] === l)) assert.ok(tr.includes(l), `kept hobby ${l}`);
    used.add(tr[0]);
  }
  assert.ok(used.size >= 5, 'hobbies vary');
  // 지역 자료 장소가 쓰임: 부산(해운대): 해운대해수욕장 등 + 역,터미널, 광주: 국립아시아문화전당 + 광주송정역,광주 종합버스터미널
  // 들르는 곳은 집에서 STOP_KM(3 km) 안의 역,터미널(터미널은 도시 이름째로), 멀면 '<구> 버스 정류장'(해운대: 서면역은 8 km 라 안 씀)
  const exp = C.sido === '부산' ? [['부산 해운대해수욕장', '부산 광안리'], ['부산역 KTX', '부산 서면역', '부산 종합버스터미널', '서부산 시외버스터미널']] : [['광주 국립아시아문화전당'], ['광주송정역 KTX', '광주 종합버스터미널']];
  assert.ok([...sightNames].some(l => exp[0].includes(l)), [...sightNames].join('/'));
  assert.ok([...stopNames].every(l => exp[1].includes(l) || l === `${gu} 버스 정류장`), [...stopNames].join('/'));
  for (const n of e.pool) if (n.anchors.shelter.label !== `${gu} 버스 정류장`) assert.ok(km(n.anchors.shelter, n.anchors.home) <= RC.STOP_KM);
  if (C.sido === '부산') assert.ok(!stopNames.has('부산 서면역'), 'Seomyeon is too far from Haeundae homes');
  if (C.sido === '광주') assert.ok(stopNames.has('광주 종합버스터미널'), 'terminal keeps its city name: ' + [...stopNames].join('/'));

  // 3. 대화창(openDrawer > selectCitizen > render): templates.json ui.tx, ui.kv 칸을 npc-ui 처럼 채움, 서울 이름 없음
  const ui = T.ui;
  for (const n of e.pool.slice(0, 40)) {
    const an = n.anchors, hb = npkTrait(n).join(', ');
    const D2 = { ...n, nameKo: '존댓말', rb: '', rn: '', ak: '', hv: '', tr: '', st: '', om: n.occupation, hb, ll: an.leisure.label, hl: an.home.label, nearbyLandmark: an.shelter.label, spawnTag: '', rl: '-', ties: '-',
      routine: (n.plan || []).slice(0, 6).map(p => p[2]).join(', ') || '-' };
    D2.bio = fmtTpl(ui.bio[n.occupation === '무직' ? 2 : 1], D2);
    const shown = [...ui.tx.map(([, t]) => fmtTpl(t, D2)), ...ui.kv.map(([, t]) => fmtTpl(t, D2))].join(' | ');
    assert.ok(!seoulName(shown), shown);
    assert.ok(shown.includes(`${n.displayName} (${n.age}세)`) && shown.includes(`${gu}, ${n.occupation}`), shown.slice(0, 80));
    // 길 안내 단추(destFor > 앵커 이름, 단골 이름)
    for (const k of ['home', 'work', 'leisure', 'shelter']) assert.ok(!seoulName(fmtTpl(ui.rd.btn, [an[k].label])));
    assert.equal(fmtTpl(ui.rd.sBtn, [an.leisure.label]), `📍 ${an.leisure.label} 길안내`);
  }
  // 4. 0단계 대답(대화 AI 없이): 인사,날씨,맛집,길,요즘 등, 여러 난수. regionText 뒤 서울 이름 없음
  const bridge = new NemotronBridge({ tier: 'tier0', fetchFn: () => { throw Error('no network'); } });
  const rng = mulberry32(47);
  let cnt = 0;
  for (const n of e.pool.slice(0, 12)) for (const utt of [ui.gr, '오늘 날씨 어때요?', '이 근처 맛집 있어요?', '어디 가세요?', '요즘 어떻게 지내세요?', '길 좀 알려주세요']) for (const weather of ['clear', 'rain']) for (const age of [20, 45, 80]) {
    const res = await bridge.generateDialogue({ npc: n, interlocutor: { age, familiarity: .1, relation: 'stranger' }, worldCtx: { todHour: 15, weather, placeLabel: n.anchors.leisure.label, nearbyLandmark: n.anchors.shelter.label }, memories: [], userUtterance: utt, rng });
    const r = regionText(n, res.reply); cnt++;
    assert.ok(res.tierUsed === 'tier0' && !seoulName(r), r);
  }
  assert.ok(cnt >= 400);
  // 서울이 든 대답 줄(templates t0 L1 산 정상): 그 도시로
  const n0 = e.pool[0];
  assert.equal(regionText(n0, '정상에서 보는 서울 풍경이 진짜 멋있어요.'), `정상에서 보는 ${C.sido} 풍경이 진짜 멋있어요.`);
  // 말씨는 그대로(지역 sido)
  assert.equal(dialectFor(krR.sido), (await import('../public/npc/dialect.js')).DIALECTS[C.dia]);
}
// 서울 시민은 그대로
assert.equal(regionText(SC[0], '서울 풍경'), '서울 풍경');
// 두 지역은 다른 사람(uuid), 다른 장소
const [[, , eb], [, , eg]] = pools;
assert.ok(eb.pool.every((n, i) => n.uuid !== eg.pool[i].uuid && n.anchors.home.label !== eg.pool[i].anchors.home.label));
// 묶음 수 한도(MAX 3): 오래된 것부터 버림, 모르는 uuid 는 null
for (const s of ['대구', '대전', '울산']) regCit.poolAt(detectRegion(...{ 대구: [35.87, 128.6], 대전: [36.35, 127.38], 울산: [35.54, 129.31] }[s]), SC, regions, places);
assert.equal(regCit.size, 3); assert.equal(regCit.find(eb.pool[0].uuid), null); assert.equal(regCit.find(SC[0].uuid), null);
assert.equal(regCit.poolAt(null, SC, regions, places), null); assert.equal(createRegionalCitizens({ hash: hashString, T: () => null }).poolAt({ sido: '부산', sigungu: '동구 부산역' }, SC, regions, places), null);
assert.ok(regionalize(SC[0], { sido: '광주', sigungu: '서구 상무', lat: 35.15, lon: 126.85 }, [], T, hashString, []).anchors.leisure.label === '서구 동네 공원', 'no place data: generic labels');

// 영어 화면: 이름은 로마자(사전 키 아님), 집,일터,정류장 이름과 소개 글은 영어
const dict = JSON.parse(rd('public/i18n/en.json'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict, console, setTimeout: () => 0, clearTimeout() {}, Promise });
vm.runInContext(rd('public/i18n/i18n.js'), ctx);
await win.__i18n.enable();
const tr = s => win.__i18n.tr(s);
for (const [, , e] of pools) for (const n of e.pool.slice(0, 30)) {
  for (const s of [n.anchors.home.label, n.anchors.work.label, n.anchors.shelter.label, n.persona]) assert.ok(!/[가-힣]/.test(tr(s)), s + ' > ' + tr(s));
  assert.ok((n.nationality && RC.FN[n.nationality] ? /^[A-Z][a-z]+ [A-Z][a-z]+/ : /^[A-Z][a-z]+ [A-Z][a-z]+$/).test(tr(n.displayName)), n.displayName + ' > ' + tr(n.displayName)); /* 외국인 이름은 en.json 전체 이름(베트남 이름은 세 낱말일 수 있음) */
}
assert.ok(/^Haeundae.* apartment complex$/.test(tr('해운대구 아파트 단지')), tr('해운대구 아파트 단지'));
// 지방 어디서나 단골,들르는 곳이 될 수 있는 장소 이름(지도 장소 + 터미널): 영어로 읽힘(한글 없음, 'Hosu Park' 같은 반쪽 로마자 없음)
for (const p of regionPlaces(places)) if (RC.SIGHT_KINDS.has(p.kind) || RC.STOP_KINDS.has(p.kind)) {
  const e = tr(placeName(p.name)); assert.ok(!/[가-힣]/.test(e) && !/Hosu|Gungnip|Ekseupo|Kapegeori|haesuyokjang/.test(e), placeName(p.name) + ' > ' + e);
}
// 모든 성 + 이름 짝이 영어로 '성 이름'(사전에 이미 있는 이름 로마자와도 맞음)
for (const sx of ['f', 'm']) for (const g of GIVEN[sx]) for (const su of SUR.slice(0, 5)) assert.ok(/^[A-Z][a-z]+ [A-Z][a-z]+$/.test(tr(su + g)), su + g + ' > ' + tr(su + g));

// 5. 연결: npc.js 는 군중을 다시 짤 때 지역 묶음을 정하고(서울이면 없음), poolFor(군중, 대화창 목록), 이름 있는 시민 고리, 장소 사람 모습, findNpc 가 그 묶음을 씀.
//    npc-ui.js 는 대답을 기억에 넣기 전에 regionText, 말씨 줄(첫 인사)은 그대로
const npc = rd('public/npc/npc.js'), nui = rd('public/npc/npc-ui.js');
assert.ok(npc.includes("import { createRegionalCitizens } from './regional-citizen.js';"));
assert.ok(npc.includes('regCit.updatePlans(applyDay);'));
assert.ok(npc.includes('c.plan = planForDay(c, restOn, dayK, snOn)'));
assert.ok(npc.includes('const regCit = createRegionalCitizens({ hash: hashString, trait: npkTrait, T: () => T });'));
assert.ok(/curDia = krR \? dialectFor\(krR\.sido\) : null;\n\s*regCur = krR \? regCit\.poolAt\(krR, citizens, streamer\.korea\?\.regions, streamer\.korea\?\.places\) : null;/.test(npc));
// (the North Korea map, which has no citizen pool, is checked first)
assert.match(npc, /function poolFor\(wx, wz, gu, n = 3\) \{\n(?:    if \(northAt\(wx, wz\)\) return \['', \[\]\];\n)?    if \(regCur\) return \[regCur\.gu, regCur\.pool\];/);
assert.ok(npc.includes('for (const npc of regCur ? regCur.pool : citizens) {'));
// Check the lookup order as well as the active national citizen fallback.
assert.ok(npc.includes('findAg(u)?.npc || citizens.find(c => c.uuid === u) || regCit.find(u) || (u && ux?.life?.n?.uuid === u ? ux.life.n : null);'));
assert.ok(npc.includes('fitLook(e.a, (regCur?.pool || citizens)['));
assert.ok(nui.includes('const loc = poolFor(st?.pos.x || 0, st?.pos.z || 0, S.curGu)[1];'), 'drawer list from poolFor');
// Keep recalled places intact. Localise generated replies before saving them.
// A neighbour's own opening line has no player utterance to prepend.
const iR = nui.indexOf('res.reply = reply || regionText(n, res.reply);');
const iM = nui.indexOf('addMem(ms, initiated ? res.reply : f(17, [text, res.reply');
const iG = nui.indexOf('if (initiated) msgs.push({ t: res.reply, g });');
assert.ok(iR > 0 && iR < iM, 'regional fallback is applied before saving either kind of reply');
assert.ok(iG > iM && nui.indexOf('d: dl ? dialectHtml(dl, hashString(n.uuid))') > iG,
  'the neighbour opens directly and the ordinary first greeting keeps the dialect');
for (const s of [rd('public/npc/regional-citizen.js'), npc, nui]) assert.ok(!/[\u00b7\u2013\u2014]/.test(s));

console.log(`[PASS] regional citizens: Busan (${eb.gu}) and Gwangju (${eg.gu}) get their own ${SC.length} citizens (common names, unique per region; home district, home/work/leisure/stop from the region's atlas places and bus terminals, within 12 km; no Seoul text or hobbies); drawer fields, direction buttons and ${'tier-0'} replies free of Seoul names ('서울' becomes the city); dialect kept; npc.js crowd/drawer/findNpc and npc-ui wiring`);
