#!/usr/bin/env node
// 강원 나머지 시군: 정류장 차례가 파일로 없는 곳. 국토교통부 노선 현황에 있는 번호, 기점, 종점, 거리, 정류장 수와 노선 이름 속 마을로 길을 추정한다
// 기점과 종점이 같고 마을 이름도 없으면, 거리와 정류장 수가 가장 맞는 곳을 돌아서는 자리로 고른다(실제와 다를 수 있다. est: stops)
// 지나는 마을은 위키백과 노선 표(gangwon-wiki.mjs)를 먼저 따르고, 표에 없는 노선은 그 표가 닿지 않는 곳에 갈 때만 아래 방법으로 추정한다
// 먼저: node scripts/bus/get.mjs 15129754, node scripts/bus/cities/gangwon-wiki.mjs get. 사용: node scripts/bus/cities/gangwon-towns.mjs [시군 ...] [-v]
import { routeStops, terminalIndex } from './gangwon-route-stops.mjs';
import { platformRoutes } from './gangwon-platforms.mjs';
import { key, nationalStops, officialRoutes, readRaw, writeCity } from '../lib.mjs';
import { fill, roadGraph } from '../path.mjs';
import { xz } from '../../lib/korea-cells.mjs';
import { osmStops, plain } from './gangwon-place.mjs';
import { PAGES, wikiRoutes } from './gangwon-wiki.mjs';

const ALL = nationalStops().filter(s => s.lat > 36.9 && s.lat < 38.7 && s.lon > 127 && s.lon < 129.5 && !/미정차|(?:IC|TG)\(/.test(s.name)), RAW = readRaw('15129754'), V = process.argv.includes('-v');
const only = process.argv.slice(2).filter(a => !a.startsWith('-')), dist = (a, b) => Math.hypot((a.lat - b.lat) * 111, (a.lon - b.lon) * 88);
const DAY = { city: ['06:20', '21:00', 10], rural: ['06:50', '18:50', 4] };
// at: 파일의 기점 이름 → 정류장 목록의 이름. sort: 파일의 구분 이름. in: 돌아서는 자리를 찾을 시군. runs: 하루 횟수 추정. skip: 다른 시군에서 넣거나 옛 번호
const TOWNS = {
  donghae: { city: '동해시', sort: ['727시내버스'], kind: 'city', runs: 6, at: { 사문재: '사문재', 노봉차고지: '노봉', 해오름스포츠센터: '', '대동.부영아파트단지': '대동부영아파트', 북평동주민센터: '북평동행정복지센터', '우리은행앞.발한삼거리': '발한삼거리' }, needKm: true },
  samcheok: { wskip: /^21-1$/, city: '삼척시', sort: ['730삼척시내버스', '731삼척좌석버스'], kind: 'rural', runs: 4, at: { 태백터미널: '태백터미널', '풍곡2리.연화': '풍곡2리', 강원대학교버스공동승차장: '강원대학교도계캠퍼스', 터미널앞: '삼척종합버스터미널' }, needKm: true },
  sokcho: { wskip: /^1(-[12])?$/, city: '속초시', sort: ['970속초시내버스', '속초마을'], kind: 'city', runs: 10, at: { 동해상사장사동종점: '장사동차고지', 관광수산시장버스종점: '관광수산시장', 바람꽃마을: '바람꽃마을교회앞', 동해상사대포종점: '대포차고지' }, needKm: true, skip: /막차|편도/ },
  goseong: { city: '고성군', sort: ['971고성시내버스', '고성마을'], kind: 'rural', runs: 4, at: { 동해상사대포종점: '대포차고지', 마차진리종점: '마차진리', 간성시외버스터미널: '간성버스터미널', 천진하나로마트: '천진리', 천진체육센터: '천진리', 오호리송지호해수욕장입구: '오호리', 송암농협: '송암리', 거진1리종점: '거진읍행정복지센터', 거진시내버스종점: '거진읍행정복지센터', '오봉리': '오봉리.왕곡마을입구' }, skip: /^(0-|1-|2-|10[2-9]$|11[0-24-9]$|12\d$|9)/, runsOf: { 1: 12, 101: 8, 113: 8 }, word: { 간촌: '간촌', 어천: '어천' }, needKm: true },
  yangyang: { wskip: /^9$/, city: '양양군', sort: ['972양양시내버스'], kind: 'rural', runs: 4, at: { 양양주공아파트: '', 강원여객속초영업소: '강원여객속초영업소' }, from: /양양|임천|향호|주문진|강원여객/, needKm: true },
  inje: { skip: /^8[02]$/, city: '인제군', sort: ['979인제시내버스'], kind: 'rural', runs: 3, at: { 원통터미널: '원통버스터미널', 현리터미널: '현리시외버스터미널', 서화터미널: '서화버스터미널', 상남여객쉼터: '상남', 신남여객쉼터: '신남터미널' }, needKm: true },
  yanggu: { city: '양구군', sort: ['725양구시내버스'], kind: 'rural', runs: 5, at: {}, needKm: true },
  hwacheon: { city: '화천군', sort: ['973화천시내버스'], kind: 'rural', runs: 4, at: { 공영버스터미널: '화천공영버스터미널' }, needKm: true },
  cheorwon: { city: '철원군', sort: ['철원시내버스평일'], kind: 'rural', runs: 7, at: { 신철원2리: '신철원2리(철원우체국)', 와수리차고지: '와수리 차고지', 롯데리아: '이평리(롯데리아)', 정한약국: '이평리(정한약국 앞)' }, needKm: true },
  hoengseong: { keep: true, skip: /^\d+(-\d+)?[가-힣]|^2(-\d)?$|^(동화|문막|통합)/, city: '횡성군', sort: ['714횡성'], kind: 'rural', runs: 3, at: { 삼일광장: '삼일광장', 둔내버스터미널: '둔내119안전센터', 둔내터미널: '둔내119안전센터', 안흥: '안흥2리', 강림: '강림4리' }, box: [37.32, 127.8, 37.72, 128.36], skip: /통합|동화|문막|읍내|^2횡성-/, from: /만세|둔내|안흥|강림|공근|청일|서원|대산/ },
  yeongwol: { city: '영월군', sort: ['724영월시내버스', '986영월마을'], kind: 'rural', runs: 3, at: { 영월차고지: '영월교통차고지', 주천초등학교앞: '주천초등학교앞', 서울약국: '주천터미널' }, needKm: true },
  jeongseon: { city: '정선군', sort: ['722정선버스', '735정선버스', '733정선버스'], kind: 'rural', runs: 3, at: { 정선공영버스터미널: '정선버스터미널', 고한사북공영버스터미널: '고한사북공용버스터미널', 임계공영버스정류장: '임계버스터미널', 여량공영버스정류장: '여량버스터미널', 민둥산역: '민둥산', 신동공영버스정류장: '예미역', 남면공영버스정류장: '민둥산' }, needKm: true },
  taebaek: { city: '태백시', official: true, kind: 'city', at: {}, far: 16 },
  hongcheon: { city: '홍천군', official: true, old: true, kind: 'rural', at: { 현리시외버스터미널: '현리시외버스터미널' }, sort: ['732홍천버스'], from: /서석|내면|창촌|굴지|두미/, runs: 2, far: 28, needKm: true, extra: { 서석터미널: '서석환승정류장', 내면터미널: '창촌환승정류장' } },
};
// 위키백과에 적힌 이름 → 정류장 목록의 이름
const WIKI = {
  hongcheon: { 대명비발디파크: '비발디파크', 대명비발디: '비발디파크', 북방면: '북방면사무소', 노일리: '북노일종점', 노일: '북노일종점', 시동: '시동마트', 용문터미널: '용문터미널', 솔치: '솔치재', 원터: '삼마치리 원터', 동면: '영귀미면사무소' },
  donghae: { '동해아이파크': '아이파크아파트', '종합운동징': '종합운동장', '이도새마을금고': '새마을금고앞', '마타사앞': '미타사앞', '현대썬앤빌': '현대아파트', '명보A': '명보1차앞', '앨리시아A': '엘리시아앞', '엘리시아A': '엘리시아앞', '추암해수욕장': '추암해변', '망상해수욕장': '망상해변', '단봉군부대입구종점': '단봉군부대앞', '대진 방향': '대진' },
  samcheok: { '앨리시아A': '엘리시아앞', '추암해수욕장': '추암해변', '삼척해변': '삼척해수욕장입구', '건지코아루': '코아루아파트', '삼척종합운동장': '종합운동장', '도계읍행정복지센터': '도계읍사무소', '하장면': '하장중.고교', '상공회의소': '상공회의소', '강원대학교': '강원대학교도계캠퍼스', '강원대학교버스공동승차장': '도계고등학교' },
  sokcho: { '영랑동': '영랑교', '속초종합운동장': '종합운동장', '도문동': '하도문', '속초청해학교': '청해학교입구', '신포마을': '새마을', '설악산': '설악산소공원', '양양': '양양종합여객터미널', '양양터미널': '양양종합여객터미널', '시청': '속초시청', '영랑호e편한세상': '이편한세상아파트', '장사동': '장사동차고지', '의료원': '속초의료원', '경찰서': '속초경찰서' },
  goseong: { '속초': '대포차고지', '아야진해수욕장': '아야진해변', '국회연수원': '전국택시연수원', '오봉리입구': '오봉리.왕곡마을입구', '금화정입구': '금화정리', '아야진농협': '아야진리', '화진포입구': '화진포만남의광장' },
  yangyang: { '송천민속떡마을': '송천떡마을', '송천리': '송천떡마을', '양양종합터미널': '양양종합여객터미널', '양양': '양양종합여객터미널', '속초': '장사동차고지', '주문진터미널': '주문진시외버스종합터미널' },
  inje: { '해안면': '해안면사무소', '서화면사무소': '서화리', '부평쉼터': '부평리', '상남농협': '상남', '신남보건소': '신남', '기린중고교': '기린아파트', '신남여객쉼터': '신남터미널', '미산계곡': '미산리', '빙어마을': '부평리' },
  yanggu: { '양구교육도서관': '양구도서관', '해안면': '해안면사무소', '양구여고': '석천중.양구여고', '양구수목원': '푸르미수목원', '군량감리교회': '군량리노인회관', '종합스포츠타운': '양구테니스장' },
  hwacheon: { '화천시내터미널': '시내버스터미널', '화천공용터미널': '화천공영버스터미널', '윗대이리': '웃대이리', '아랫대이리': '아래대이리', '상승회관': '상승마을', '마현아파트': '윗마현리', '뱃터': '구만리뱃터', '주파리': '산양리', '수상령': '안동포' },
  cheorwon: { '직탕': '장흥3리.직탕입구', '신철원': '신철원2리(철원우체국)', '동막,상사': '윗상사리', '동송': '동송시장' },
  yeongwol: { '후탄분교': '후탄종점', '미탄합동정류소': '미탄', '장선': '흥월리장선', '쌍룡출장소': '쌍용출장소앞', '마차우체국': '마차 종점', '신동119안전센터': '신동읍사무소', '쌍룡고촌입구': '고촌입구', '덕상리마을회관': '덕상회관앞', '와석1리': '와석', '와석2리': '와석', '수라리입구': '수라리재입구' },
  jeongseon: { '정선농협': '농협', '정선신협': '신용협동조합', '화암정류장': '화암면사무소', '남면정류장': '증산버스정류장', '북평터미널': '북평종합버스터미널', '여량정류장': '여량버스터미널', '임계정류장': '임계버스터미널', '신동정류장': '신동읍사무소', '고한사북터미널': '고한사북공용버스터미널', '향골': '항골계곡', '정선향교': '읍사무소앞', '아랫나전': '나전리', '범바위': '', '민둥산역': '민둥산', '회동2리': '회동2리', '수동쉼터': '수동', '고한보건소': '고한', '문래2리경로당': '문래2리.하동' },
};
const names = new Map(); for (const s of ALL) { const k = key(s.name); if (!names.has(k)) names.set(k, []); names.get(k).push(s); }
const total = [];
for (const [slug, t] of Object.entries(TOWNS)) {
  if (only.length && !only.includes(slug)) continue;
  const own = ALL.filter(s => t.box ? s.lat > t.box[0] && s.lat < t.box[2] && s.lon > t.box[1] && s.lon < t.box[3] : s.city.includes(t.city) && !/미정차/.test(s.name));
  const mid = { lat: own.reduce((a, s) => a + s.lat, 0) / own.length, lon: own.reduce((a, s) => a + s.lon, 0) / own.length };
  const B = [Math.min(...own.map(s => s.lat)) - .06, Math.min(...own.map(s => s.lon)) - .08, Math.max(...own.map(s => s.lat)) + .06, Math.max(...own.map(s => s.lon)) + .08];
  if (slug === 'inje') { B[0] = 37.64; B[1] = 127.82; } if (slug === 'yangyang') B[2] = 38.25; if (slug === 'goseong') B[0] = 38.13;
  if (slug === 'samcheok') { B[1] = 128.83; B[2] = 37.6; } if (slug === 'hongcheon') { B[0] = 37.44; B[1] = 127.52; } if (slug === 'cheorwon') B[1] = 127.08; if (slug === 'taebaek') { B[0] = 37.02; B[2] = 37.42; B[1] = 128.78; }
  const inB = s => s.lat > B[0] && s.lat < B[2] && s.lon > B[1] && s.lon < B[3], off = ALL.filter(inB);
  // 공식 목록에 없는 정류장은 OpenStreetMap에서 채운다
  const near = [...off, ...osmStops().filter(s => inB(s) && !/미정차/.test(s.name) && !off.some(o => dist(o, s) < .06 || dist(o, s) < .4 && plain(o.name) === plain(s.name)))], graph = roadGraph(B, 1000), paths = new Map();
  const alias = n => { for (const m of [t.at, t.extra || {}]) for (const [a, b] of Object.entries(m)) if (key(n) === key(a) || a.length > 3 && key(n).startsWith(key(a))) return b; return n; };
  const stopOf = (n, by = mid) => { const w = alias(n.replace(/^\(.*?\)/, '')); if (!w) return null; const c = near.filter(s => s.name === w), d = c.length ? c : near.filter(s => key(s.name) === key(w)), e = d.length ? d : near.filter(s => key(w).length > 2 && key(s.name).includes(key(w).replace(/종점$/, ''))); return e.sort((a, b) => dist(a, by) - dist(b, by))[0] || null; };
  const around = (a, b) => { const R = dist(a, b) * 3 + 8; return near.filter(s => dist(a, s) + dist(s, b) < R); };
  /** 두 정류장 사이를 길로. { stops, km } 또는 null */
  const leg = (a, b) => { const k = a.id + '>' + b.id; if (!paths.has(k)) { const f = key(a.name) === key(b.name) && dist(a, b) < .3 ? null : fill(graph, [a, b], around(a, b)); paths.set(k, f && !f.miss.length ? f : null); } return paths.get(k); };
  const join = V => { let S = [V[0]], km = 0, turn = 0; for (let i = 1; i < V.length; i++) { const f = leg(V[i - 1], V[i]); if (!f) return null; S = S.concat(f.stops.slice(1)); km += f.km; if (i === 1) turn = S.length - 1; } return { stops: S, km, turn }; };
  /** 마을 이름 → 정류장: 종점, 회관 순서로, 여럿이면 기점에서 먼 쪽(버스는 마을 안쪽까지 간다) */
  const village = (w, a) => { const c = near.filter(s => key(s.name).startsWith(key(w)) && dist(s, a) < 45), r = s => /종점/.test(s.name) ? 0 : /회관|경로당/.test(s.name) ? 1 : 2; return c.sort((x, y) => r(x) - r(y) || dist(y, a) - dist(x, a))[0]; };
  // 돌아서는 자리 후보: 이름마다 하나
  const ends = [...new Map(own.map(s => [key(s.name), s])).values()], covered = new Set(), routes = [], drop = [], used = new Set();
  const cover = S => S.reduce((n, s) => n + !covered.has(key(s.name)), 0);
  /** 거리(km)와 정류장 수에 맞고, 아직 버스가 없는 곳을 많이 지나는 돌아서는 자리 */
  const turnAt = (a, b, km, n, far, slack = .12) => {
    let best = null, bv = -Infinity;
    for (const x of ends) {
      const d = dist(a, x); if (d < 1 || (km ? d * 2 > km * 1.02 || a === b && d * 5 < km : d > far) || used.has(a.id + x.id)) continue;
      const f = leg(a, x); if (!f) continue; const L = a === b ? f.km * 2 : f.km + (leg(x, b)?.km ?? 1e3), S = f.stops;
      const fit = km ? Math.abs(L - km) / km : 0; if (fit > slack) continue;
      const v = cover(S) / S.length * 2 + (km ? -fit * 8 : cover(S) / Math.sqrt(f.km + 3)) - (n ? Math.abs(S.length * 2 - n) / n : 0) + (/종점|회관|경로당|\d?리$/.test(x.name) ? .3 : 0);
      if (v > bv) { bv = v; best = x; }
    }
    if (!best && km && slack < .3) return turnAt(a, b, km, n, far, .35);
    if (best) used.add(a.id + best.id); return best;
  };
  const push = (id, no, a, b, J, day, est) => {
    const route = routeStops(J, b.name), S = route.stops;
    if (S.length < 2 || S.some((s, i) => i && dist(s, S[i - 1]) > 18)) { drop.push(no + ' 정류장 사이가 멂'); return false; }
    for (const s of S) covered.add(key(s.name));
    routes.push({ id, no, kind: t.kind === 'city' && J.km / 2 > 25 ? 'rural' : t.kind, from: a.name, ...route, ...day, est }); return true;
  };
  /** 위키백과의 이름 → 정류장 후보 [정류장, 벌점 km] */
  const cands = new Map(), cand = n => {
    if (cands.has(n)) return cands.get(n);
    const nn = v => plain(v).replace(/(시외|고속|공영|공용|시내|종합|여객)?버스터미널|공영터미널|종합터미널|시외터미널/, '터미널').replace(/경찰서앞$/, '경찰서'), m = WIKI[slug]?.[n], w = nn(m ?? alias(n)), st = nn(n).replace(/(\d*리)?(마을|회관|경로당|보건진료소|보건소|입구|종점|해수욕장|삼거리|계곡|분교|쉼터|정류장|교회|역|항|앞)?$/, ''), li = /^(.{2,}?)\d*리$/.exec(w)?.[1], C = [];
    if (w.length > 1) for (const s of near) { const k = nn(s.name), v = k === w ? 0 : li && new RegExp('^' + li + '\\d*리').test(k) ? .4 : k.startsWith(w) || s.name.split(/[.,(]/).some(q => nn(q.replace(')', '')) === w) ? .5 : w.length > 2 && k.includes(w) ? 1.2 : w.length > 3 && k.length > 2 && w.startsWith(k) ? 1.5 : st.length > 1 && (k === st || k === st + '리' || new RegExp('^' + st + '\\d리').test(k)) ? 2 : -1; if (v >= 0) C.push([s, v]); }
    const best = Math.min(...C.map(c => c[1])), o = C.filter(c => c[1] <= best + .6).sort((a, b) => a[1] - b[1]).slice(0, 40); cands.set(n, o); return o;
  };
  /** 차례대로 적힌 이름들 → 가장 짧게 이어지는 정류장들. 동떨어진 이름은 건너뛴다 */
  const lay = (N, lost, ends, to, reach) => {
    const o0 = cand(N[0])[0]?.[0], L = N.map((n, i) => cand(n).map(([s, v]) => ({ s, v: n === to && i && o0 ? v - (/종점/.test(s.name) ? 3 : 0) - reach * dist(o0, s) : v, i, c: Infinity, p: null })));
    // 건너뛰는 값(km): 기점과 종점은 웬만해서는 빼지 않고, 이름이 꼭 맞는 곳도 잘 빼지 않는다
    const skip = [0]; for (const [i, c] of L.entries()) { if (!c.length) lost?.add(N[i]); skip.push(skip[i] + (!c.length ? 0 : ends.has(N[i]) ? 70 : c[0].v > 0 ? 9 : 22)); }
    const flat = [];
    for (let i = 0; i < N.length; i++) { for (const q of L[i]) { q.c = q.v + skip[i]; for (const o of flat) { const c = o.c + q.v + dist(o.s, q.s) + skip[i] - skip[o.i + 1]; if (c < q.c) { q.c = c; q.p = o; } } } flat.push(...L[i]); }
    let e = null, ev = Infinity; for (const q of flat) { const c = q.c + skip[N.length] - skip[q.i + 1]; if (c < ev) { ev = c; e = q; } }
    const o = []; for (; e; e = e.p) o.unshift(e); return { S: o, miss: N.length - o.length };
  };
  /** 가는 방향 오른쪽에 있는 짝 정류장으로 */
  const sides = new Map(), side = (p, s) => {
    const k = p.id + '>' + s.id; if (sides.has(k)) return sides.get(k); let r = s;
    const T = near.filter(x => key(x.name) === key(s.name) && dist(x, s) < .2);
    if (T.length > 1) { const P = graph.route(xz(p.lon, p.lat), xz(s.lon, s.lat)), e = P?.at(-1), q = P?.findLast(([x, z]) => Math.hypot(x - e[0], z - e[1]) > 8); if (q) r = T.find(x => { const [a, b] = xz(x.lon, x.lat); return (e[0] - q[0]) * (b - e[1]) - (e[1] - q[1]) * (a - e[0]) > 0; }) || s; }
    sides.set(k, r); return r;
  };
  const lost = new Set();
  /** 위키백과 노선 하나 → { stops, km, turn } */
  const follow = (w, some = true, cut = null, reach = 0) => {
    const V = w.via.filter(v => (some || !v[2]) && !cut?.has(v[0])), k = key, nm = V.map(v => v[0]), first = nm.findIndex((n, i) => i < nm.length - 1 && k(n) === k(nm.at(-1))), hasTo = nm.some(n => k(n) === k(w.to));
    let N, turn = w.to, back = w.back || w.from;
    if (first >= 0 && nm.length > 3) N = [w.from, ...nm, ...nm.slice(0, first).reverse(), w.from]; // 고리를 돌아 나오는 노선
    else if (w.one && (k(w.from) === k(w.to) || !hasTo)) { N = [w.from, ...nm, w.to]; if (w.one < 0) N.reverse(); turn = k(w.from) === k(w.to) ? '' : null; }
    else if (w.one) N = [w.from, ...nm, w.from];
    else N = [w.from, ...V.filter(v => v[1]).map(v => v[0]), w.to, ...V.filter(v => v[1] !== 1).map(v => v[0]).reverse(), back];
    N = N.filter((n, i) => !i || k(n) !== k(N[i - 1])); if (N.length > 3 && k(N[0]) !== k(w.from) && !w.one) return null;
    const { S, miss } = lay(N, lost, new Set([w.from, w.to, w.back]), w.to, reach); if (S.length < 2) return null;
    const A = S.map((q, i) => i ? side(S[i - 1].s, q.s) : q.s), G = [A[0]]; for (const s of A.slice(1)) if (s.id !== G.at(-1).id && leg(G.at(-1), s)) G.push(s); // 길로 닿지 않는 곳은 건너뛴다
    const J = G.length > 1 && join(G); if (!J) return null;
    const far = J.stops.reduce((m, s, i) => dist(s, A[0]) > dist(J.stops[m], A[0]) ? i : m, 0), at = S.find(q => turn && k(N[q.i]) === k(turn)), ti = at ? terminalIndex(J.stops, at.s.name, k) : -1;
    return { ...J, turn: turn === null ? 0 : ti > 0 && ti < J.stops.length - 1 ? ti : far, miss, n: N.length, names: S.length, end: turn === null };
  };
  const W = PAGES[slug] ? wikiRoutes(slug).filter(w => !t.wskip?.test(w.no)) : [], wno = new Set(W.map(w => w.no)), again = new Set(), tally = [];
  const kmOf = no => RAW.filter(r => t.sort?.includes(r['교통수단 상세구분명']) && r['노선번호'].trim() === no && +r['노선길이'] > 0);
  const best = w => { 
    const r = kmOf(w.no)[0], km = r ? +r['노선길이'] / 1000 : 0, off = J => Math.abs(J.km - km), A = [follow(w), w.via.some(v => v[2]) && follow(w, false)].filter(Boolean); let J = A.sort((a, b) => km ? off(a) - off(b) : 0)[0];
    // 공식 거리보다 많이 길면 이름만 같은 다른 곳에 들른 것이다. 빼면 가장 가까워지는 경유지부터 뺀다
    const cut = new Set(); for (let k = 0; J && km && J.km > km * 1.12 && k < 5; k++) {
      let b = null, bn = ''; for (const n of new Set(w.via.map(v => v[0]))) { if (cut.has(n)) continue; const K = follow(w, true, new Set([...cut, n])); if (K && off(K) < off(b || J) - km * .02) { b = K; bn = n; } }
      if (!b) break; J = b; cut.add(bn);
    }
    // 짧으면 같은 마을 이름 가운데 더 먼 정류장까지 간다
    if (J && km && J.km < km * .88) for (const x of [1.5, 3]) { const K = follow(w, true, null, x); if (K && off(K) < off(J)) J = K; }
    return { J, km, id: r?.['노선아이디'] };
  };
  const ok = J => J && J.stops.length > 2 && J.names >= Math.max(2, J.n * .4) && J.km < 160;
  const wiki = (w, id, no, day, est) => {
    const { J, km, id: rid } = best(w); if (!ok(J)) { drop.push(`위키 ${w.no} ${w.from}~${w.to} ${J ? J.names + '/' + J.n : ''}`); return false; }
    if (km && J.km > km * 1.45) { drop.push(`위키 ${w.no} ${J.km.toFixed(0)}/${km.toFixed(0)}km`); wno.delete(w.no); again.add(w.no); return false; } // 엉뚱한 곳에 들른 것: 아래 방법으로 추정한다
    const S = J.stops, a = S[0], b = J.turn ? S[J.turn] : S.at(-1); id ||= rid; if (!id || used.has('id' + id)) id = `gw-${slug}-${w.no}-${routes.length}`; used.add('id' + id);
    if (!push(id, no, a, b, J, day, est)) return false; Object.assign(routes.at(-1), { how: '위키', km: [+J.km.toFixed(1), km, J.names, J.n] }); if (km) tally.push(J.km / km); return true;
  };
  const daily = n => { const [a, b, c] = DAY[t.kind], r = n || t.runs || c; return { wd: r < 2 ? ['08:00', '08:00', 1] : [a, b, r] }; };
  if (!t.official || t.old) for (const w of W) if (!t.old || !(key(w.from) !== key(w.to) && /서석터미널/.test(w.to) && /홍천/.test(w.from))) wiki(w, '', w.label && !/^\d/.test(w.no) ? w.no.replace(/\s*~\s*/, '~') : w.no, daily(w.runs), ['stops', 'runs', 'hours']);
  if (t.official) for (const r of officialRoutes().filter(r => r.city.includes(t.city)).sort((a, b) => (b.wd?.[2] || 0) - (a.wd?.[2] || 0))) {
    const a = stopOf(r.from), b = stopOf(r.to); if (!a || !b || !r.wd && !r.sat && !r.sun) { drop.push(r.no + ' ' + r.from + '~' + r.to); continue; }
    const off = ['06:00', '06:00', 0], day = { wd: r.wd || off, sat: r.sat || off, sun: r.sun || off };
    for (const k of ['wd', 'sat', 'sun']) if (day[k][0] > day[k][1]) day[k] = [day[k][1], day[k][0], day[k][2]];
    if (t.old && key(r.from) === key(r.to)) continue; // 새 번호는 지나는 곳을 알 수 없어 옛 번호의 길을 쓴다
    const w = t.old ? null : W.filter(w => w.no === r.no).sort((x, y) => (key(y.to) === key(r.to)) - (key(x.to) === key(r.to)))[0]; if (w && wiki(w, r.id, r.no, day, ['stops'])) continue;
    if (key(a.name) !== key(b.name)) { const J = join([a, b]); if (J && J.km < 75) { J.turn = 0; push(r.id, r.no, a, b, J, day, ['stops']); } else drop.push(r.no); continue; }
    const x = turnAt(a, a, 0, 0, (r.wd?.[2] || 0) > 15 ? 9 : t.far), J = x && join([a, x, a]);
    if (J) push(r.id, r.no, a, x, J, day, ['stops']); else drop.push(r.no);
  }
  const seen = new Set(), rows = RAW.filter(r => t.sort?.includes(r['교통수단 상세구분명']));
  // 이름에 마을이 적힌 노선과 기점, 종점이 다른 노선을 먼저 놓고 나머지를 채운다
  const info = rows.map(r => { const a = r['기점 정류장 명'].replace(/\(미정차\)/, ''), b = r['종점 정류장 명'].replace(/\(미정차\)/, ''), no = r['노선번호'].trim(), km = +r['노선길이'] / 1000 || 0, words = (/[가-힣]{2,}.*$/.exec(no.replace(/\(.*/, ''))?.[0] || '').replace(/순환|상남면?-|횡성-|둔내-|내면\.|서석\.|인제-|원통-|신남-|남면-|\d+회/g, '').split(/[-.~ ]/).map(w => w.replace(/\d+$/, '')).filter(w => /^[가-힣]\d?[가-힣]/.test(w)); return { id: r['노선아이디'], no, a, b, km, n: +r['경유정류장수'] || 0, words }; });
  const rank = r => r.words.length ? 0 : r.a !== r.b ? 1 : 2;
  for (const r of info.sort((x, y) => rank(x) - rank(y) || (x.id < y.id ? -1 : 1))) {
    if (wno.has(r.no) || seen.has(r.no) || t.skip?.test(r.no) || t.from && !t.from.test(r.a) || t.official && !r.words.length && r.a === r.b) continue;
    if (/종료/.test(r.no) || r.a === '기점' || t.needKm && !r.km) continue;
    const a = stopOf(r.a), b = r.a === r.b ? a : stopOf(r.b, a || mid); if (!a || !b) { drop.push(`${r.no} ${r.a}~${r.b}`); continue; }
    const loop = dist(a, b) < 1.2, W = r.words.map(w => village(w, a)).filter(Boolean); let J = null, how = '';
    if (W.length) { J = join(loop ? [a, ...W, a] : [a, ...W, b]); how = '이름'; if (J && r.km && Math.abs(J.km - r.km) / r.km > .35) J = null; if (J && !r.km && r.n && (J.stops.length > r.n * 1.6 || J.km > r.n * 1.3)) J = null; if (J && W.length > 1) J.turn = J.stops.indexOf(W.at(-1)); }
    if (!J && !loop) { J = join([a, b]); how = '기점과 종점'; if (J) J.turn = 0; if (J && r.km && Math.abs(J.km - r.km) / r.km > .15) { const x = r.km > J.km && turnAt(a, b, r.km, r.n), K = x && join([a, x, b]); if (K) { J = K; J.turn = 0; how = '거리'; } else if (Math.abs(J.km - r.km) / r.km > .35) J = null; } }
    if (!J && loop && PAGES[slug] && !t.keep && !again.has(r.no)) continue; // 표가 있는 시군에서는 돌아서는 자리를 짐작한 노선을 더하지 않는다
    if (!J && loop && r.km) { const x = turnAt(a, a, r.km, r.n); J = x && join([a, x, a]); how = '거리'; }
    if (!J) { drop.push(`${r.no} ${r.a}~${r.b} ${r.km}`); continue; }
    seen.add(r.no); // 이름 속 마을로 가지 못했으면 그 이름을 달지 않는다
    const no = (how === '거리' && r.words.length && /^\d/.test(r.no) ? /^[\d-]*\d/.exec(r.no)[0] : r.no.replace(/^([\d-]*\d)(?=[가-힣]{2})/, '$1 ')).trim(), base = DAY[t.kind], runs = t.runsOf?.[r.no] || t.runs;
    const line = J.stops.map(s => s.id).join(); if (seen.has(line)) continue; seen.add(line);
    if (PAGES[slug] && cover([...new Map(J.stops.map(s => [key(s.name), s])).values()]) < 3) continue; // 표에 없는 번호는 새로 닿는 곳이 있을 때만
    push(r.id, no, a, b, J, { wd: [base[0], base[1], runs] }, ['stops', 'runs', 'hours']);
    if (routes.at(-1)?.id !== r.id) continue;
    const p = routes.at(-1); p.how = how; p.km = [+J.km.toFixed(1), r.km, J.stops.length, r.n];
  }
  if (V) for (const r of routes) console.log(' ', r.no, r.from, '>', r.to, r.stops.length, r.how || '', (r.km || []).join('/'), r.wd.join(' '));
  const how = {}; for (const r of routes) { how[r.how || (r.from === r.to ? '' : '시각표')] = (how[r.how || '시각표'] || 0) + 1; delete r.how; delete r.km; }
  const src = [{ name: '국토교통부_대중교통 노선현황', license: '이용허락범위 제한 없음', url: 'https://www.data.go.kr/data/15129754/fileData.do', date: '2026-07-03', for: '노선 번호, 기점, 종점, 거리, 정류장 수' }];
  writeCity('gangwon', slug, { city: '강원 ' + t.city, sources: [...(W.length ? [{ name: `위키백과 '${PAGES[slug][0]}'`, license: 'CC BY-SA 4.0', url: 'https://ko.wikipedia.org/w/index.php?oldid=' + PAGES[slug][1], date: PAGES[slug][2], for: '지나는 마을과 하루 횟수(정류장에 맞추고 사이를 채움)' }] : []), ...(t.sort ? src : []), ...(t.official ? [{ name: '한국교통안전공단_버스노선정보, 버스노선 및 시간표정보', license: '이용허락범위 제한 없음', url: 'https://www.data.go.kr/data/15150451/fileData.do', date: '2026-07', for: '노선 번호, 기점, 종점, 첫차, 막차, 하루 횟수' }] : []), { name: '국토교통부 전국 버스정류장 위치정보', license: '이용허락범위 제한 없음', url: 'https://www.data.go.kr/data/15067528/fileData.do', for: '정류장 위치(차례는 길을 따라 추정)' }], routes: platformRoutes(slug, routes) });
  if (V) console.log('  못 찾은 이름', [...lost].join(', '));
  tally.sort((a, b) => a - b); console.log(`  공식 거리와 견줌: ${tally.length}개, 가운데 ${tally[tally.length >> 1]?.toFixed(2)}, 15% 안 ${tally.filter(x => Math.abs(x - 1) < .15).length}, 30% 밖 ${tally.filter(x => Math.abs(x - 1) > .3).length}`);
  const hit = own.filter(s => covered.has(key(s.name))).length; console.log('  근거', JSON.stringify(how), '뺀 것', drop.length, drop.slice(0, 12).join(', '), `정류장 ${hit}/${own.length}을 지남`);
}
