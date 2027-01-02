// 도시 뉴스와 이벤트 (번들 밖 모듈, src/main.js가 시작 버튼 뒤 한 번 불러옴)
//   시민 시뮬레이션 요약(public/data/news/pulse.json, scripts/bake-city-pulse.mjs)과 달력, 날씨 상태에서
//   그날 서울에 일어나는 일을 만든다: 명절 귀성,귀경, 공휴일, 축제, 장날, 출퇴근 정체, 사고, 날씨 특보.
//   같은 날짜와 시각이면 누구에게나 같은 사건이 나온다 (해시 결정적, 함께하기 모드와도 맞음).
// 세계 반영: 행사 주변 보행 인파 배율(npc-places mul), 행사장 관객(npc-places ex), 정체 구간 차량 최고 속도,
//   멀리서 보이는 행사 표지, 그 안에 들어가면 '지금 여기' 카드. 화면 위 뉴스 띠와 폰 뉴스 앱으로 알린다.
// 다른 모듈도 소식을 올릴 수 있다: __game.news.post({ e, n, b, x?, z?, k? }).
// 규칙과 문구: public/data/news/events.json (장소, 날짜는 실제, 배율과 확률은 추정치).
import { LUNAR, bokOf, holidayOf, isDaeboreum, isRestDay, isSuneung, monsoonOf, mulTtae, summerPeak } from '../lib/kr-holidays.js';
import { aqGrade, pollenLevel } from '../lib/air-grade.js';
import { cultureDay, stockDay } from '../lib/shop-hours.js';
import { REGIONS } from '../lib/kr-life-economy.js';
import { treePeak, bloomAt } from '../lib/tree-season.js';
import { sunTimes } from '../lib/sun-times.js';
const D = globalThis.document, { hypot, floor, min, max, sin, cos, round, atan2 } = Math;
const KEY = 'seoulworld-rpg.news';
const hs = s => { let x = 2166136261; for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619); x ^= x >>> 15; x = Math.imul(x, 2246822507); x ^= x >>> 13; return x >>> 0; };
const u01 = s => hs(s) / 4294967296;
// 날씨 특보 정체(node 테스트용으로 내보냄): 날씨 종류(k: wxSnow 등, 없으면 null)가 바뀔 때만 gen 을 올림.
// id 는 종류, KST 날짜, 시도, gen: 같은 날씨가 이어지는 동안은 구가 바뀌어도 같은 id(뉴스 띠는 id 마다 한 번)
export const wxGen = (st, k) => { if (k !== st.k) { st.k = k; if (k) st.gen = (st.gen || 0) + 1; } return st.gen || 0; };
export const wxId = (k, day, sd, gen) => `${k}:${day}:${sd}:${gen}`;
// 실황 강수량(mm/h) Hill 포화 용량 반응(k_half=1.5 mm/h)과 평일/주말 상호작용(평일 0.4, 주말/공휴일 1.0)
export function wxCityFactor(k, { live = false, precipMm = 0, rest = true } = {}) {
  const base = k === 'wxRainL' ? .86 : k === 'wxRain' ? .93 : k === 'wxSnowL' ? .84 : k === 'wxSnow' ? .91 : k === 'wxHaze' || k === 'wxDust' || k === 'wxDustV' || k === 'wxYellow' ? .8 : k === 'wxHeat' || k === 'wxHeatX' ? .75 : k === 'wxCold' ? .88 : k === 'wxWind' ? .85 : k === 'wxOzone' ? .9 : k === 'wxIcy' || k === 'wxFog' ? .9 : k === 'wxDry' ? .95 : k === 'wxFirstIce' ? .95 : 1;
  const w = rest ? 1 : .4;
  if (k === 'wxRain' || k === 'wxRainL') {
    const p = live && Number.isFinite(precipMm) && precipMm > 0 ? precipMm : 0;
    const drop = p > 0 ? .15 * (p / (p + 1.5)) : (1 - base);
    return +(1 - drop * w).toFixed(3);
  }
  if (k === 'wxSnow' || k === 'wxSnowL' || k === 'wxCold') return +(1 - (1 - base) * w).toFixed(3);
  return base;
}
export const escHtml = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const esc = escHtml;
const fmt = (s, v = {}) => String(s).replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
const H = 36e5, DAY = 864e5, KST = 9 * H;
const SARI_SD = ['인천', '경기', '충남', '전북', '전남']; // 갯벌이 넓은 서해 시도(7물때식)

// KST 날짜 정보: 자정(KST) 기준 ms, 연, 월, 일, 요일, 'MMDD'
export function kstDay(t) {
  const ts = Number.isFinite(t) ? t : Date.now();
  const d = new Date(ts + KST), y = d.getUTCFullYear(), m = d.getUTCMonth() + 1, dd = d.getUTCDate();
  const t0 = Date.UTC(y, m - 1, dd) - KST;
  return { t0, y, m, d: dd, dow: d.getUTCDay(), md: String(m).padStart(2, '0') + String(dd).padStart(2, '0'), key: y + '-' + m + '-' + dd };
}

// 하루치 사건 목록 (순수 함수, 테스트에서도 쓴다). J = events.json, PU = pulse.json, MK = 시장 목록
export function dayEvents(t, J, PU, MK = [], toXZ = (la, lo) => [lo, la], KR = null) {
  // 기존 거리 GLB에만 붙는 주문 지점은 별도의 전통시장 행사가 없다.
  MK = MK.filter(m => m.id !== 'myeongdong-central');
  const K = kstDay(t), out = [], T = J.t, at = (h, mi = 0) => K.t0 + h * H + mi * 6e4;
  const add = e => { e.id ||= e.k + ':' + K.key + ':' + out.length; out.push(e); };
  const pt = (la, lo) => { const [x, z] = toXZ(la, lo); return { x, z }; };
  const gu = PU.gus, gp = g => pt(gu[g].la, gu[g].lo);
  // 명절 (음력 날짜 표), 공휴일
  let hol = 0, hOff = null, hNm = '';
  // 음력 날짜는 전국 공휴일 달력(lib/kr-holidays.js LUNAR)과 같은 표 하나만 쓴다
  for (const [nm, li] of [['설날', 0], ['추석', 1]]) {
    const c = LUNAR[K.y]?.[li]; if (!c) continue;
    const ct = Date.UTC(K.y, +c.slice(0, 2) - 1, +c.slice(2)) - KST, off = round((K.t0 - ct) / DAY);
    if (off < -3 || off > 1) continue;
    if (off >= -1 && off <= 1) hol = 1;
    hOff = off; hNm = nm;
    const ex = pt(T.exit[1], T.exit[2]);
    if (off === -2 || off === -1) add({ k: 'hol', e: T.hol[0], n: fmt(T.hol[1], { n: nm }), b: fmt(T.hol[2], { n: nm }), s: at(7), t: at(23), ...ex, r: 900, jam: off === -1 ? .85 : .6, city: .75, p: 3 });
    if (off === 0) add({ k: 'hol', e: nm === '설날' ? '🧧' : '🌕', n: fmt(T.holDay[1], { n: nm }), b: fmt(T.holDay[2], { n: nm }), s: at(0), t: at(24), city: .55, p: 3 });
    if (T.tollFree && off >= -1 && off <= 1) add({ k: 'toll', e: T.tollFree[0], n: T.tollFree[1], b: T.tollFree[2], s: at(0), t: at(24), p: 1 }); /* 설, 추석 연휴 사흘 통행료 면제(2017년부터 해마다 정부 결정, 추정) */
    if (T.lunarMetro && (off === 0 || off === 1)) add({ k: 'lunarMetro', e: T.lunarMetro[0], n: T.lunarMetro[1], b: T.lunarMetro[2], s: at(7), t: at(25), p: 1 }); /* 당일과 다음날 밤 서울 지하철 막차 연장(city-interact.json subwayLunar와 같은 일) */
    if (off === 1) add({ k: 'hol', e: T.holBack[0], n: fmt(T.holBack[1], { n: nm }), b: T.holBack[2], s: at(11), t: at(23), ...ex, r: 900, jam: .8, city: .7, p: 3 });
    if (off >= -3 && off <= -1) for (const mk of MK) add({ k: 'mkt', id: 'mkt:' + mk.id + ':' + K.key, e: J.market.e, n: fmt(J.market.n, { m: mk.name }), b: fmt(J.market.b, { m: mk.name }), s: at(J.market.h[0]), t: at(J.market.h[1]), ...pt(mk.c[0], mk.c[1]), r: J.market.r, crowd: J.market.crowd + .4, p: 1, minor: 1 });
  }
  // 그 밖의 공휴일 (양력, 부처님오신날, 선거일, 대체공휴일): 설날, 추석 사흘은 위에서 다룬다
  const hd = holidayOf(K.t0 + 12 * H);
  if (hd) { hol = 1; if (!(hOff != null && hOff >= -1 && hOff <= 1) || hd.name.includes(', ')) { const nm = hd.name.split(', ').filter(n => !/^(설날|추석)/.test(n)).join(', '); const e = (J.solar.find(q => q[1] === nm) || [])[2] || (hd.sub ? '📅' : '🇰🇷'); if (nm) add({ k: 'hol', e, n: fmt(T.holDay[1], { n: nm }), b: fmt(T.holDay[2], { n: nm }), s: at(0), t: at(24), city: .85, p: 2 }); } }
  const off = hol || K.dow === 0 || K.dow === 6;
  // 축제, 행사
  for (const f of J.fest) {
    if (f.id === 'ballpark' && KR?.ball?.st?.some(r => hypot(r[2] - f.at[0], (r[3] - f.at[1]) * .8) < .01)) continue; /* 전국 프로야구(korea.json ball, 경기 확률, 우천 취소)에 잠실이 있으면 서울 고정 일정은 빼서 두 번 붐비지 않게 */
    if (f.d && !(K.md >= f.d[0] && K.md <= f.d[1])) continue;
    if (f.m && !(K.m >= f.m[0] && K.m <= f.m[1])) continue;
    if (f.dow && !f.dow.includes(K.dow)) continue;
    if (f.nth && !(String(K.m).padStart(2, '0') === f.nth[1] && floor((K.d - 1) / 7) + 1 === f.nth[0])) continue;
    const wk = /^(ballpark|marathon)$/.test(f.id) ? 1 : festWet(at, f.at[0], f.at[1], f.h[0], f.h[1]); if (!wk) continue; /* 서울 바깥 축제도 비 오면 인파 줄임(경기장, 마라톤은 그대로) */
    add({ k: 'fest', id: 'fest:' + f.id + ':' + K.key, e: f.e, n: f.n, b: f.b, s: at(f.h[0]), t: at(f.h[1]), ...pt(f.at[0], f.at[1]), r: f.r, crowd: festC(f.crowd, wk), jam: f.jam == null ? f.jam : f.jam * wk, p: 2, ...(wk < 1 ? { wet: 1 } : {}), ...(f.path ? { run: f.path.map(([la, lo]) => { const q = pt(la, lo); return [q.x, q.z]; }) } : {}) });
  }
  // 장날: 시장마다 주 1회 (요일은 이름 해시, 명절 앞 3일은 위에서 매일)
  if (!out.some(e => e.k === 'mkt')) for (const mk of MK) if (hs(mk.id) % 7 === K.dow) add({ k: 'mkt', id: 'mkt:' + mk.id + ':' + K.key, e: J.market.e, n: fmt(J.market.n, { m: mk.name }), b: fmt(J.market.b, { m: mk.name }).split('.')[0] + '.', s: at(J.market.h[0]), t: at(J.market.h[1]), ...pt(mk.c[0], mk.c[1]), r: J.market.r, crowd: J.market.crowd, p: 1, minor: 1 });
  // 정체: 시뮬레이션 출발 시각 분포(dep)와 구역 간 이동(od) 상위 쌍. 휴일에는 출퇴근 정체 대신 낮 나들이 정체 하나.
  // 서울 밖 시민 시뮬레이션이 생기면 같은 모양의 맥박 파일(korea.json pulses -> KR._pulses, sd 필드)로 그 도시 정체도 여기서 나온다
  for (const Q of [PU, ...(KR?._pulses || [])]) simJams(Q, Q === PU ? '' : Q.sd);
  function simJams(Q, sd) {
    const odMax = Q.od[0]?.[2] || 1, JM = J.jam, zs = Q.gus, zp = g => pt(zs[g].la, zs[g].lo), tag = sd ? sd + ':' : '';
    for (let h = 0; h < 24; h++) {
      const dv = off ? (h >= 13 && h <= 17 ? .55 : 0) : Q.dep[h]; if (dv < JM.min) continue;
      const pool = Q.od.slice(0, 16), used = new Set(), n = off ? 1 : JM.top;
      for (let k = 0; k < n && pool.length; k++) {
        const i = hs(tag + K.key + ':jam:' + h + ':' + k) % pool.length, [a, b, v] = pool[i]; if (used.has(i)) continue; used.add(i);
        const pa = zp(a), pb = zp(b), f = .3 + u01(tag + K.key + 'f' + h + k) * .3, sev = min(1, dv * (.55 + .45 * v / odMax) * (.8 + .4 * u01(tag + K.key + 's' + h + k)));
        const tl = JM.t[off ? 2 : h < 12 ? 0 : 1];
        add({ k: 'jam', e: JM.e, n: fmt(JM.n, { a: zs[a].n, b: zs[b].n, t: tl }), b: fmt(T.jamB, { a: zs[a].n, b: zs[b].n, v: round(v / 1e4), p: round(sev * 60) + '%' }), s: at(h, floor(u01(tag + K.key + 'm' + h + k) * 15)), t: at(h + 1, 10), x: pa.x + (pb.x - pa.x) * f, z: pa.z + (pb.z - pa.z) * f, r: 520, jam: sev, p: 1, sim: 1, od: [a, b, v], snap: 1, ...(sd ? { sd, pu: sd } : {}) });
      }
    }
  }
  // 사고, 공사, 열차 지연: 2시간 칸마다 확률 acc.p
  const AC = J.acc, kinds = AC.kinds;
  for (let s = 0; s < 12; s++) {
    if (u01(K.key + ':acc:' + s) >= AC.p) continue;
    let kd = kinds[hs(K.key + ':ak:' + s) % kinds.length];
    const night = s >= 11 || s <= 2; if (kd[0] === 'work' && !night) kd = kinds[0];
    const [a, b] = PU.od[hs(K.key + ':ao:' + s) % 24], pa = gp(a), pb = gp(b), f = .2 + u01(K.key + ':af:' + s) * .6, j = (u01(K.key + ':aj:' + s) - .5) * 900;
    const ln = 1 + hs(K.key + ':al:' + s) % 9, st = at(s * 2, floor(u01(K.key + ':am:' + s) * 100));
    const ax = pa.x + (pb.x - pa.x) * f + j, az = pa.z + (pb.z - pa.z) * f - j * .6;
    // 이름은 실제 위치에 가장 가까운 자치구 (사고는 a, b 사이 어딘가)
    let ga = a, gd = Infinity; gu.forEach((q, gi) => { const p2 = gp(gi), d = hypot(p2.x - ax, p2.z - az); if (d < gd) { gd = d; ga = gi; } });
    const v = { a: gu[ga].n, b: gu[ga === b ? a : b].n, l: ln };
    add({ k: kd[0] === 'sub' ? 'sub' : 'acc', e: kd[1], n: fmt(kd[2], v), b: fmt(kd[3], v), s: st, t: st + kd[5] * 6e4, ...(kd[0] === 'sub' ? {} : { x: ax, z: az, r: 260 }), jam: kd[4], p: 2, snap: kd[0] !== 'sub', line: kd[0] === 'sub' ? ln : 0 });
  }
  // 여기까지 서울 사건 (명절 당일, 공휴일은 전국)
  for (const e of out) if (!(e.k === 'hol' && e.city && e.x == null)) e.sd ||= '서울';
  // 문화가 있는 날(전국, lib/shop-hours.js cultureDay): 그 수요일 저녁 영화 할인 (시도 없음 = 전국 소식). 요일 고정 점검에서는 없음
  { const c = T.cult && cultureDay(18, K.t0 + 12 * H); if (c) add({ k: 'cult', e: T.cult[0], n: T.cult[1], b: fmt(T.cult[2], { a: c.adult.toLocaleString(), y: c.youth.toLocaleString() }), s: at(12), t: at(21), p: 2 }); }
  // 미세먼지 계절관리제(12~3월 평일, J.dustSeason): 5등급 차 운행 제한 시도마다 한 건 (그 시도에 있을 때만 보임)
  { const S = J.dustSeason; if (S && T.dseason && (K.m >= 12 || K.m <= 3) && !isRestDay(K.t0 + 12 * H)) for (const sd of S.sd) add({ k: 'dseason', e: T.dseason[0], n: T.dseason[1], b: fmt(T.dseason[2], { s: sd }), s: at(6), t: at(21), p: 1, sd }); }
  // 전국 세금 달력(J.taxCal): 신고, 납부 기간 안이면 전국 소식 한 건씩
  // 끝 날이 토요일이나 공휴일, 일요일이면 다음 평일까지 (국세기본법 5조, 지방세기본법 25조)
  { const C = J.taxCal; if (C) for (const [k, m, d0, d1] of C.rows) { const tt = T['tax_' + k]; if (!tt) continue;
      let e = Date.UTC(K.y, m - 1, d1, 3); while (isRestDay(e) || new Date(e).getUTCDay() === 6) e += 864e5;
      const s0 = Date.UTC(K.y, m - 1, d0, 3), now = Date.UTC(K.y, K.m - 1, K.d, 3), ed = new Date(e);
      if (now >= s0 && now <= e) add({ k: 'tax', e: tt[0], n: tt[1], b: fmt(tt[2], { mo: ed.getUTCMonth() + 1, e: ed.getUTCDate() }), s: at(8), t: at(20), p: 1 }); } }
  // 바뀌는 택시 요금(lib/kr-life-economy.js REGIONS transit.next): 시행 7일 전부터 6일 뒤까지 그 시도 소식 한 건 (휴대폰 택시, 길 위 택시가 같은 날 바뀜)
  { const ds = K.y + '-' + String(K.m).padStart(2, '0') + '-' + String(K.d).padStart(2, '0'), dd = s => Date.parse(s + 'T00:00:00Z') / 864e5;
    if (T.fareTaxi) for (const R of Object.values(REGIONS)) { const tr = R.transit, nx = tr?.next; if (!nx?.from || !nx.taxiBase) continue; const g = dd(ds) - dd(nx.from); if (g < -7 || g > 6) continue;
      add({ k: 'fare', e: T.fareTaxi[0], n: fmt(T.fareTaxi[1], { s: R.label, a: nx.taxiBase.toLocaleString() }), b: fmt(T.fareTaxi[g < 0 ? 2 : 3], { s: R.label, mo: +nx.from.slice(5, 7), dd: +nx.from.slice(8, 10), o: tr.taxiBase.toLocaleString(), a: nx.taxiBase.toLocaleString(), m: nx.taxiStepM || tr.taxiStepM }), s: at(7), t: at(22), p: 1, sd: R.label }); } }
  // 새해 달라지는 것(J.newRules [{from, wage, np}]): 시행일부터 7일 동안 전국 소식 한 건. 숫자는 economy/econ-core.js LAW, lib/kr-paycheck.js RATES, lib/clinic-copay.js CLINIC과 같은 값 (tests/news.mjs가 맞춰 봄)
  { const ds = K.y + '-' + String(K.m).padStart(2, '0') + '-' + String(K.d).padStart(2, '0'), dd = s => Date.parse(s + 'T00:00:00Z') / 864e5;
    for (const R of J.newRules?.rows || []) { const g = dd(ds) - dd(R.from); if (T.newRules && g >= 0 && g < 7) add({ k: 'rules', e: T.newRules[0], n: fmt(T.newRules[1], { y: +R.from.slice(0, 4) }), b: fmt(T.newRules[2], { w: R.wage.toLocaleString(), np: R.np, ca: R.ca, dr: R.dr.toLocaleString() }), s: at(6), t: at(23), p: 1 }); } }
  // 벚꽃 만개, 단풍 절정(lib/tree-season.js treePeak, 길가 나무 색과 같은 계산): 그 시도 대표 좌표 위도로 그날이면 소식 한 건 (남쪽부터 북쪽으로 올라감)
  /* 김장 적기(weather.kimjang, 시도 중심 평년 기온 추정): 시작하는 날 그 시도 소식 */
  { const W = globalThis.__game?.weather; if (KR && T.kimjang && W?.kimjang) for (const [sd, c] of Object.entries(KR.sido || {})) { const kj = W.kimjang(K.t0 + 12 * H, c[0], c[1]); if (kj && Math.abs(kj.start - (K.t0 + 12 * H)) < 6 * H) add({ k: 'kimjang', id: 'kimjang:' + sd + ':' + K.key, e: T.kimjang[0], n: fmt(T.kimjang[1], { s: sd }), b: fmt(T.kimjang[2], { s: sd }), s: at(7), t: at(20), p: 1, sd }); } }
  if (KR && T.bloomPeak && T.foliagePeak) for (const [sd, c] of Object.entries(KR.sido || {})) { const pk = treePeak(K.t0 + 12 * H, c[0], c[1]), tx = pk === 'bloom' ? T.bloomPeak : pk === 'foliage' ? T.foliagePeak : null; if (tx) add({ k: 'bloom', id: 'bloom:' + pk + sd + ':' + K.key, e: tx[0], n: fmt(tx[1], { s: sd }), b: fmt(tx[2], { s: sd }), s: at(6), t: at(21), p: 1, sd }); }
  // 평년 장마 시작, 끝 무렵(lib/kr-holidays.js monsoonOf): 제주, 남부, 중부 순으로 시도마다 그날 한 건
  // 서해안 사리(7물때식 6~8물, 음력 15~17일과 30~2일 무렵): 갯벌이 넓은 서해 시도에 고립 조심 한 건
  { const mt = mulTtae(K.t0 + 12 * H, true); if (T.sari && typeof mt === 'number' && mt >= 6 && mt <= 8) for (const sd of SARI_SD) add({ k: 'sari', id: 'sari:' + sd + ':' + K.key, e: T.sari[0], n: fmt(T.sari[1], { s: sd }), b: fmt(T.sari[2], { n: mt }), s: at(5), t: at(20), p: 1, sd }); }
  if (KR && T.monsoon) for (const sd of Object.keys(KR.sido || {})) { const m = monsoonOf(K.t0 + 12 * H, sd); if (m === 'start' || m === 'end') add({ k: 'monsoon', id: 'monsoon:' + m + sd + ':' + K.key, e: T.monsoon[0], n: fmt(T.monsoon[1][m], { s: sd }), b: fmt(T.monsoon[2][m], { s: sd }), s: at(6), t: at(22), p: 1, sd }); }
  // 삼복(초복, 중복, 말복, lib/kr-holidays.js bokOf): 그날 전국 소식 한 건
  { const b = bokOf(K.t0 + 12 * H); if (b && T.bok) add({ k: 'bok', e: T.bok[0], n: T.bok[1][b], b: T.bok[2], s: at(6), t: at(22), p: 1 }); }
  // 정월대보름(lib/kr-holidays.js isDaeboreum): 그날 전국 소식 한 건 (밤 보름달)
  if (T.boreum && isDaeboreum(K.t0 + 12 * H)) add({ k: 'boreum', e: T.boreum[0], n: T.boreum[1], b: T.boreum[2], s: at(6), t: at(24), p: 1 });
  // 여름 휴가 절정(lib/kr-holidays.js summerPeak 7/25~8/10) 첫 사흘: 전국 소식 한 건 (시내 한산, 고속도로와 고속버스 붐빔: traffic-ext regional summerRoads, intercity SUMMER_EXTRA)
  if (T.summerPk && summerPeak(K.t0 + 12 * H) && !summerPeak(K.t0 + 12 * H - 3 * DAY)) add({ k: 'summer', e: T.summerPk[0], n: T.summerPk[1], b: T.summerPk[2], s: at(6), t: at(22), p: 1 });
  // 대학수학능력시험 날(lib/kr-holidays.js SUNEUNG): 전국 소식 한 건 (출근 10시, 듣기 평가 때 비행기 이착륙 통제)
  if (T.suneung && isSuneung(K.t0 + 12 * H)) add({ k: 'suneung', e: T.suneung[0], n: T.suneung[1], b: T.suneung[2], s: at(5), t: at(18), p: 1 });
  // 택배 쉬는 날(8월 14일, traffic-ext/freight.js PARCEL_OFF와 같은 날): 12~14일 전국 안내 한 건
  if (T.parcelOff && K.m === 8 && K.d >= 12 && K.d <= 14) add({ k: 'parcel', e: T.parcelOff[0], n: T.parcelOff[1], b: T.parcelOff[2], s: at(7), t: at(22), p: 1 });
  // 증시 연말연시(lib/shop-hours.js stockDay): 휴장일과 그 전날 안내, 새해 첫 거래일엔 10시 개장 안내 (전국). 은행은 두 날 모두 평소대로
  { const s0 = stockDay(K.t0 + 12 * H), off = s0 === 'closed' || stockDay(K.t0 + 36 * H) === 'closed', tx = off ? T.stockEnd : s0 === 'late' && T.stockNew; if (tx) { add({ k: 'stockday', e: tx[0], n: tx[1], b: tx[2], s: at(6), t: at(18), p: 1 }); } }
  // 12월 30~31일: 31일 밤 도시철도 막차 연장(1월 1일 02:00 무렵) 안내 한 건, 전국 (city-interact.json subwayNye와 같은 일)
  if (T.memorial && K.m === 6 && K.d === 6) add({ k: 'memorial', e: T.memorial[0], n: T.memorial[1], b: T.memorial[2], s: at(6), t: at(10, 30), p: 2 }); /* 현충일 오전 10시 전국 1분 추념 사이렌(국가보훈부) */
  if (T.nyeMetro && K.m === 12 && K.d >= 30) add({ k: 'nye', e: T.nyeMetro[0], n: T.nyeMetro[1], b: T.nyeMetro[2], s: at(7), t: at(26), p: 1 });
  // 연말연시 음주운전 특별단속(J.dui) 기간의 금요일: 전국 일제 단속 소식 한 건 (저녁부터 다음 날 아침까지)
  { const pd = globalThis.__game?.weather?.liveData?.planDay, ds = K.y + '-' + String(K.m).padStart(2, '0') + '-' + String(K.d).padStart(2, '0'), d1 = new Date(K.t0 + 36 * H + KST).toISOString().slice(0, 10); /* 미세먼지 비상저감조치(weather liveData.planDay: 실황 예보나 평년 모형, 지금 있는 곳 기준): 전날 17시부터 예고, 당일 6~21시 */ if (pd && T.dplan && pd === ds) add({ k: 'dplan', e: T.dplan[0], n: T.dplan[1], b: T.dplan[2], s: at(6), t: at(21), city: .9, p: 2 }); else if (pd && T.dplanEve && pd === d1) add({ k: 'dplan', fk: 'dplanEve', e: T.dplanEve[0], n: T.dplanEve[1], b: T.dplanEve[2], s: at(17), t: at(24), p: 1 }); }
  if (T.yeBus && K.md >= '1215' && K.md <= '1231' && K.dow !== 0 && !holidayOf(K.t0 + 12 * H)) add({ k: 'yeBus', e: T.yeBus[0], n: T.yeBus[1], b: T.yeBus[2], s: at(20), t: at(25), p: 1, sd: '서울' }); /* 서울 연말 막차 연장(월~토, 공휴일 빼고; traffic-ext/regional.js busYearEnd와 같은 날) */
  { const U = J.dui, ds = K.y + '-' + String(K.m).padStart(2, '0') + '-' + String(K.d).padStart(2, '0'); if (U && T.dui && K.dow === 5 && ds >= U.from && ds <= U.until) add({ k: 'dui', e: T.dui[0], n: T.dui[1], b: T.dui[2], s: at(17), t: at(30), p: 1 }); }
  // 인플루엔자 유행주의보 기간(J.flu)의 월요일: 전국 소식 한 건
  { const F = J.flu, ds = K.y + '-' + String(K.m).padStart(2, '0') + '-' + String(K.d).padStart(2, '0'); if (F && T.flu && K.dow === 1 && ds >= F.from && ds <= F.until) add({ k: 'flu', e: T.flu[0], n: T.flu[1], b: fmt(T.flu[2], { d: F.from }), s: at(8), t: at(20), p: 1 }); }
  if (KR) koreaDay(K, at, add, pt, KR, hOff, hNm, off);
  return out.sort((a, b) => a.s - b.s);
}

// 서울 밖 전국: 지역 축제, 오일장(실제 장날 끝자리), 명절,주말 고속도로 정체, 대도시 출퇴근 정체, 시도별 계절 특보
// 놀이용 지역 특보를 평년 날씨 모형(app-ext/weather.js climWeek, 그 시도 대표 좌표의 그날)으로: 폭염 최고 33도(체감 대신 기온, 추정),
// 한파 최저 -12도, 비 시간당 8 mm(모형 세기는 몇 시간 평균이라 15 mm 봉우리가 드묾, 추정), 눈은 하루 5 cm 이상(대설주의보 기준, 관측소 눈 깊이 배율 곱한 모형 cm). 모형에 없는 것(태풍, 황사, 산불)은 null이라 예전 확률 그대로
export const TY_WARN = .3; /* 평년 모형 태풍 세기(0~1, app-ext/weather.js climTyphoon) 이 값부터 태풍 특보(추정) */
export const climWarn = (k, d) => !d ? null : k === 'typhoon' ? (d.ty == null ? null : d.ty >= TY_WARN) : k === 'heat' ? d.hi >= 33 : k === 'cold' ? d.lo <= -12 : k === 'rain' ? d.wet && !d.snow && d.mm >= 8 : k === 'snow' ? d.snow && (d.cm ?? d.mm * 5) >= 5 : null;
// 얼음 축제를 여는 지난 이레 평균 기온 문턱(도, 추정: 지난 이레가 영상이면 얼음이 녹아 사람 무게를 견디는 두께를 잃음)
export const FEST_WET = .5, FOOT_WET = .8; /* 비 오는 날 바깥 축제, 프로축구 인파 몫(추정) */
export const ICE_FEST_C = 0; /* 모형에서 1월 축제 날의 약 9%가 미뤄짐 */
const festWet = (at, la, lo, h0, h1) => { const CW = globalThis.__game?.weather?.climWeek, d = CW ? CW(at(12), 1, la, lo, NaN)[0] : null; return d?.ty >= TY_WARN ? 0 : d?.wet && d.from < h1 && d.to > h0 ? FEST_WET : 1; } /* 0: 태풍 특보 날(평년 모형)은 바깥 행사를 열지 않음(소식에서 뺌) */, festC = (c, k) => c == null ? c : 1 + (c - 1) * k;
// 해맞이 인파(korea.json fest sun 'rise'): 해 뜨기 SUNRISE_WIN[0]시간 전부터 뜬 뒤 SUNRISE_WIN[1]시간까지(어두울 때 와서 자리를 잡고, 해가 뜨면 곧 흩어짐, 추정).
//   해 뜨는 시각은 lib/sun-times.js(NOAA 근사, 1월 1일 정동진 7:39, 간절곶 7:31)
export const SUNRISE_WIN = [1.75, .75];
export const sunRiseH = (la, lo, t) => { const r = sunTimes(la, lo, t).rise; return [r - SUNRISE_WIN[0], r + SUNRISE_WIN[1]]; };
function koreaDay(K, at, add, pt, KR, hOff, hNm, off) {
  /* 바깥 축제(지역 축제, 대학 축제): 평년 날씨 모형(climWeek)에서 그 자리 그날 행사 시간에 비나 눈이 오면 인파, 정체가 FEST_WET 몫으로(추정) */
  const wetK = (la, lo, h0, h1) => festWet(at, la, lo, h0, h1);
  for (const f of KR.fest) {
    if (f.eve && K.md === '1231') {
      const wk = wetK(f.at[0], f.at[1], 15, 24); if (!wk) continue;
      add({ k: 'fest', id: 'fest:' + f.id + ':eve:' + K.key, e: f.e, n: f.n, b: f.b, s: at(15), t: at(24), ...pt(f.at[0], f.at[1]), r: f.r, crowd: festC(1 + (f.crowd - 1) * .65, wk), jam: f.jam == null ? f.jam : f.jam * .7 * wk, p: 2, sd: f.sd, ...(wk < 1 ? { wet: 1 } : {}), ...(f.fk ? { fk: f.fk } : {}) });
      continue;
    }
    const ov = f.byYear?.[String(K.y)];
    if (ov) {
      if (!(ov[0] <= ov[1] ? K.md >= ov[0] && K.md <= ov[1] : K.md >= ov[0] || K.md <= ov[1])) continue;
    } else {
      if (f.d && !(f.d[0] <= f.d[1] ? K.md >= f.d[0] && K.md <= f.d[1] : K.md >= f.d[0] || K.md <= f.d[1])) continue;
      if (f.dow && !f.dow.includes(K.dow)) continue;
      if (f.nth && !(String(K.m).padStart(2, '0') === f.nth[1] && floor((K.d - 1) / 7) + 1 === f.nth[0])) continue;
    }
    if (f.bloom && bloomAt(K.t0 + 12 * H, f.at[0], f.at[1]) < .5) continue; /* 벚꽃 축제: 그 위도 평년 벚꽃이 반 넘게 핀 날만(lib/tree-season, 추정) */
    if (f.ice && KR.t?.festIce) { const CWi = globalThis.__game?.weather?.climWeek, wk = CWi ? CWi(at(12) - 7 * 864e5, 7, f.at[0], f.at[1], NaN) : null; /* 얼음 축제: 평년 날씨 모형의 지난 이레 평균 기온이 ICE_FEST_C 넘으면 얼음이 덜 얼어 미뤄짐(추정) */
      if (wk?.length && wk.reduce((a, d) => a + (d.hi + d.lo) / 2, 0) / wk.length > ICE_FEST_C) { const tx = KR.t.festIce; add({ k: 'fest', id: 'fest:' + f.id + ':' + K.key, e: tx[0], n: fmt(tx[1], { m: f.n }), b: tx[2], s: at(f.h[0]), t: at(f.h[1]), ...pt(f.at[0], f.at[1]), r: f.r, p: 1, sd: f.sd, ro: 1, minor: 1 }); continue; } }
    const fh = f.sun === 'rise' ? sunRiseH(f.at[0], f.at[1], K.t0 + 12 * H) : f.h; /* 해맞이: 그 자리 그날 실제 해 뜨는 시각 앞뒤 */
    const wk = wetK(f.at[0], f.at[1], fh[0], fh[1]); if (!wk) continue;
    add({ k: 'fest', id: 'fest:' + f.id + ':' + K.key, e: f.e, n: f.n, b: f.b, s: at(fh[0]), t: at(fh[1]), ...pt(f.at[0], f.at[1]), r: f.r, crowd: festC(f.crowd, wk), jam: f.jam == null ? f.jam : f.jam * wk, p: 2, sd: f.sd, ...(wk < 1 ? { wet: 1 } : {}), ...(f.fk ? { fk: f.fk } : {}) }); /* fk: 시민 글 묶음(phone-feed n[fk]) */
  }
  const M = KR.mkt;
  for (const [nm, sd, la, lo, ds] of KR.o5) if (ds.includes(K.d % 10)) add({ k: 'mkt', id: 'o5:' + nm + ':' + K.key, e: M.e, n: fmt(M.n, { m: nm }), b: M.b, s: at(M.h[0]), t: at(M.h[1]), ...pt(la, lo), r: M.r, crowd: M.crowd + (hOff != null && hOff < 0 ? .4 : 0), p: 1, minor: 1, sd });
  { const B = KR.ball, PS = B?.post, post = !!PS && KR.t?.ballPost && K.md >= PS[0] && K.md <= PS[1], T0 = post ? KR.t.ballPost : KR.t?.ball; /* 10월 가을야구(포스트시즌, 추정): 경기 있는 날(PS[2]) 구장 한 곳, 요일 무관, 매진 */
  if (B && T0 && (post ? u01(K.key + ':kbops') < PS[2] : K.md >= B.season[0] && K.md <= B.season[1] && K.dow !== 1 && hOff !== -1 && hOff !== 0)) { /* 프로야구 홈 경기(추정): 월요일, 설 추석 전날과 당일 없음 */
    const rest = K.dow === 0 || isRestDay(K.t0 + 12 * H) && K.dow !== 6, sum = K.m === 7 || K.m === 8, h0 = post ? (rest || K.dow === 6 ? 14 : 18.5) : rest ? (sum ? 18 : 14) : K.dow === 6 ? (sum ? 18 : 17) : 18.5, hm = floor(h0) + ':' + (h0 % 1 ? '30' : '00');
    const CWb = globalThis.__game?.weather?.climWeek; /* 평년 날씨 모형에서 경기 시간에 비가 오면 우천 취소(돔 빼고) */
    const pw = B.st.reduce((a, x) => a + x[4], 0), pu = u01(K.key + ':kbopk') * pw; let acc = 0; /* 가을야구 구장: 구장 비중 pr로 하루 한 곳 */
    for (const [nm, sd, la, lo, pr, dome] of B.st) if (post ? (acc < pu && (acc += pr) >= pu) : u01(K.key + ':kbo:' + nm) < pr) {
      const d = !dome && CWb ? CWb(at(12), 1, la, lo, NaN)[0] : null, ro = !!d?.wet && d.from < h0 + 3 && d.to > h0 - 1, R0 = KR.t.ballRain;
      if (ro && R0) add({ k: 'ball', id: 'kbo:' + nm + ':' + K.key, e: R0[0], n: fmt(R0[1], { m: nm }), b: fmt(R0[2], { m: nm }), s: at(h0 - 3), t: at(h0 + 1), ...pt(la, lo), r: 700, p: 1, sd, ro: 1 });
      else add({ k: 'ball', id: 'kbo:' + nm + ':' + K.key, e: T0[0], n: fmt(T0[1], { m: nm }), b: fmt(T0[2], { m: nm, h: hm }), s: at(h0 - 1.5), t: at(h0 + 3.5), ...pt(la, lo), r: 700, crowd: post ? 2.9 : 2.6, jam: .45, p: 1, sd, ...(post ? { post: 1 } : {}) }); } } }
  { const F = KR.foot, T0 = KR.t?.foot; if (F && T0 && K.md >= F.season[0] && K.md <= F.season[1] && (K.dow === 0 || K.dow === 6) && hOff !== -1 && hOff !== 0) { /* 프로축구 주말 홈 경기(추정) */
    for (const [nm, sd, la, lo, pr] of F.st) if (u01(K.key + ':kl:' + nm) < pr) { const h0 = K.m >= 6 && K.m <= 8 ? 19 : [14, 16.5, 19][hs(K.key + ':klh:' + nm) % 3], hm = floor(h0) + ':' + (h0 % 1 ? '30' : '00');
      const w0 = wetK(la, lo, h0 - 1, h0 + 2), wk = w0 < 1 ? FOOT_WET : 1; if (!w0) continue; /* 태풍 날은 경기 미룸 */ /* 축구는 비에도 열리고 관중만 줆 */
      add({ k: 'foot', id: 'kl:' + nm + ':' + K.key, e: T0[0], n: fmt(T0[1], { m: nm }), b: fmt(T0[2], { m: nm, h: hm }), s: at(h0 - 1.5), t: at(h0 + 3), ...pt(la, lo), r: 700, crowd: festC(2.2, wk), jam: .35 * wk, p: 1, sd, ...(wk < 1 ? { wet: 1 } : {}) }); } } }
  { const Hl = KR.hall; if (Hl && KR.t?.hallB && (K.md >= Hl.season[0] || K.md <= Hl.season[1]) && hOff !== -1 && hOff !== 0) { /* 겨울 실내 프로 경기(농구, 배구, 추정): 해를 넘는 시즌 */
    const rest = K.dow === 0 || K.dow === 6 || isRestDay(K.t0 + 12 * H);
    for (const [nm, sd, la, lo, pr, g] of Hl.st) if (u01(K.key + ':hall:' + nm) < pr) { const T0 = KR.t['hall' + g], h0 = rest ? [14, 16][hs(K.key + ':hh:' + nm) % 2] : 19, hm = h0 + ':00';
      add({ k: 'hall', id: 'hall:' + nm + ':' + K.key, e: T0[0], n: fmt(T0[1], { m: nm }), b: fmt(T0[2], { m: nm, h: hm }), s: at(h0 - 1), t: at(h0 + 3), ...pt(la, lo), r: 450, crowd: 1.7, jam: .2, p: 1, sd }); } } }
  { const U = KR.uni, T0 = KR.t?.uni; if (U && T0 && K.md >= U.win[0] && K.md <= U.win[1]) { /* 봄 대학 축제(추정): 학교마다 창 안 날짜 해시로 시작, U.len일 */
    const w0 = Date.UTC(K.y, +U.win[0].slice(0, 2) - 1, +U.win[0].slice(2)), span = round((Date.UTC(K.y, +U.win[1].slice(0, 2) - 1, +U.win[1].slice(2)) - w0) / 864e5) + 1 - U.len, di = round((Date.UTC(K.y, K.m - 1, K.d) - w0) / 864e5);
    for (const [nm, sd, la, lo] of U.st) { const s0 = hs(K.y + ':uni:' + nm) % (span + 1); if (di >= s0 && di < s0 + U.len) { const wk = wetK(la, lo, 16, 23.5); if (wk) add({ k: 'fest', fk: 'uni', id: 'uni:' + nm + ':' + K.key, e: T0[0], n: fmt(T0[1], { m: nm }), b: fmt(T0[2], { m: nm }), s: at(16), t: at(23.5), ...pt(la, lo), r: 500, crowd: festC(2.3, wk), jam: .3 * wk, p: 1, sd, ...(wk < 1 ? { wet: 1 } : {}) }); } } } }
  { const Bc = KR.beach, T0 = KR.t?.beach, TR = KR.t?.beachRain; if (Bc && T0 && K.md >= Bc.season[0] && K.md <= Bc.season[1]) { /* 해수욕장 개장 기간(추정): 쉬는 날 붐빔과 길 막힘, 평일 작게, 평년 날씨 모형에서 낮에 비면 한산 */
    const rest = K.dow === 0 || K.dow === 6 || isRestDay(K.t0 + 12 * H), CWs = globalThis.__game?.weather?.climWeek;
    for (const [nm, sd, la, lo] of Bc.st) { const d = CWs ? CWs(at(12), 1, la, lo, NaN)[0] : null, wet = !!d?.wet && d.from < 17 && d.to > 10;
      if (wet && TR) add({ k: 'beach', id: 'beach:' + nm + ':' + K.key, e: TR[0], n: fmt(TR[1], { m: nm }), b: fmt(TR[2], { m: nm }), s: at(9), t: at(19), ...pt(la, lo), r: 600, p: 1, sd, minor: 1, ro: 1 });
      else add({ k: 'beach', id: 'beach:' + nm + ':' + K.key, e: T0[0], n: fmt(T0[1], { m: nm }), b: fmt(T0[2], { m: nm }), s: at(9), t: at(19), ...pt(la, lo), r: 600, crowd: rest ? 2.2 : 1.4, jam: rest ? .5 : .15, p: 1, sd, ...(rest ? {} : { minor: 1 }) }); } } }
  { const Sk = KR.ski, T0 = KR.t?.ski; if (Sk && T0 && (K.md >= Sk.season[0] || K.md <= Sk.season[1]) && hOff !== -1 && hOff !== 0) { /* 겨울 스키장(추정): 쉬는 날 붐비고 가는 길 막힘, 평일은 작게 */
    const rest = K.dow === 0 || K.dow === 6 || isRestDay(K.t0 + 12 * H);
    for (const [nm, sd, la, lo] of Sk.st) add({ k: 'ski', id: 'ski:' + nm + ':' + K.key, e: T0[0], n: fmt(T0[1], { m: nm }), b: fmt(T0[2], { m: nm }), s: at(8), t: at(rest ? 17 : 22), ...pt(la, lo), r: 600, crowd: rest ? 2 : 1.4, jam: rest ? .6 : .2, p: 1, sd, ...(rest ? {} : { minor: 1 }) }); } }
  const W = KR.hw, hw = (list, tx, s, e, jam, tag) => list.forEach(([n, la, lo, sd], i) => add({ k: 'jam', id: 'hw:' + tag + i + ':' + K.key, e: tx[0], n: fmt(tx[1], { n }), b: fmt(tx[2], { n }), s: at(s), t: at(e), ...pt(la, lo), r: 3000, jam: jam * (.85 + .15 * u01(K.key + tag + i)), p: tag === 'o' || tag === 'i' ? 3 : 2, sd, hw: 1 }));
  if (hOff === -2 || hOff === -1) hw(W.out, W.tOut, 6, 23, hOff === -1 ? .95 : .8, 'o');
  if (hOff === 0) { hw(W.out.slice(0, 2), W.tOut, 7, 13, .6, 'o'); hw(W.out.slice(0, 2), W.tIn, 14, 23, .7, 'i'); }
  if (hOff === 1) hw(W.out, W.tIn, 10, 24, .9, 'i');
  if (hOff == null && K.m >= 5 && K.m <= 10) { if (K.dow === 6) hw(W.lei, W.tLeiOut, 7, 12, .7, 'lo'); if (K.dow === 0) hw(W.lei, W.tLeiIn, 15, 22, .75, 'li'); }
  if (!off) for (const [n, la, lo, sd] of KR.cities) for (const h of [8, 18]) {
    const sev = .35 + .35 * u01(K.key + n + h), tx = KR.cityJam;
    add({ k: 'jam', id: 'cj:' + n + h + ':' + K.key, e: tx[0], n: fmt(tx[1], { n }), b: fmt(tx[2], { n, p: round(sev * 60) + '%' }), s: at(h, floor(u01(K.key + 'cm' + n + h) * 20)), t: at(h + 1, 20), ...pt(la, lo), r: 1500, jam: sev, p: 1, sd });
  }
  // 특보: 규칙마다 달과 시도가 맞으면 확률. 태풍은 그날 한 번 정해 목록 전체에 (서울은 실제 날씨 상태에서 따로)
  const CW = globalThis.__game?.weather?.climWeek;
  KR.wx.forEach(([k, e, ms, sds, pr, tn, tb, jam], ri) => {
    const tyM = k === 'typhoon' && CW; /* 평년 모형이 있으면 태풍은 모형이 정함(6~10월, 모든 시도, 남쪽부터) */
    if (!tyM && !ms.includes(K.m)) return;
    const all = k === 'typhoon' && u01(K.key + ':ty') < pr;
    for (const sd of tyM ? Object.keys(KR.sido) : sds) {
      const c = KR.sido[sd], cd = CW ? CW(at(12), 1, c[0], c[1], NaN)[0] : null, cw = climWarn(k, cd); /* 평년 모형 판정(있으면 확률 대신) */
      if (sd === '서울' || !(cw ?? (all || (k !== 'typhoon' && u01(K.key + ':wx:' + ri + sd) < pr)))) continue;
      const s0 = cw && k === 'typhoon' && cd.tyFrom != null ? cd.tyFrom : cw && cd.from != null ? min(23, floor(cd.from)) : k === 'heat' ? 11 : k === 'cold' ? 4 : 3 + floor(u01(K.key + 'ws' + ri + sd) * 10), dur = cw && k === 'typhoon' && cd.tyFrom != null ? max(2, cd.tyTo - cd.tyFrom) : cw && cd.from != null ? max(2, cd.to - cd.from) : k === 'heat' ? 8 : k === 'cold' ? 7 : 6 + floor(u01(K.key + 'wd' + ri + sd) * 10);
      add({ k: 'wx', id: 'kwx:' + k + sd + ':' + K.key, wk: k, e, n: fmt(tn, { s: sd }), b: fmt(tb, { s: sd }), s: at(s0), t: at(min(24, s0 + dur)), ...pt(c[0], c[1]), r: 45000, jam, city: k === 'heat' || k === 'dust' || k === 'cold' ? .8 : .7, p: k === 'typhoon' ? 3 : 2, sd, reg: 1 });
    }
  });
}

// 지금 시각 자치구 체류 인구 (천 명), 시뮬레이션 값과 관측 값. 분 단위로 선형 보간
export function pulseAt(PU, t, weekend) {
  const ts = Number.isFinite(t) ? t : Date.now();
  const d = new Date(ts + KST), hf = d.getUTCHours() + d.getUTCMinutes() / 60, h0 = floor(hf), h1 = (h0 + 1) % 24, w = hf - h0;
  return PU.gus.map(g => { const s = weekend ? g.we : g.wd, o = weekend ? g.oe : g.ow; return { n: g.n, sim: s[h0] * (1 - w) + s[h1] * w, obs: o[h0] * (1 - w) + o[h1] * w, night: s[3] }; });
}

// The place strip has a denser lookup than the news atlas once it loads.
// Require agreement in four directions. Use one chunk in urban dongs,
// roughly half the 3.3 km kr-dongs grid in sparse towns or unknown areas.
// This is a reading preference, not a district boundary or an event location.
export function newsProvince(G, provinces, x, z, fallback) {
  const area = G.areaAt?.(x, z), sd = area?.sido;
  if (!sd || sd === fallback || !provinces || !Object.hasOwn(provinces, sd)) return fallback;
  const radius = area.dong?.endsWith('동') ? 500 : 1600;
  return G.areaAt(x - radius, z)?.sido === sd && G.areaAt(x + radius, z)?.sido === sd &&
    G.areaAt(x, z - radius)?.sido === sd && G.areaAt(x, z + radius)?.sido === sd ? sd : fallback;
}

export async function createNews({ G, toast = () => {}, toXZ, THREE }) {
  const U = p => new URL(p, D.baseURI).href, getJ = p => fetch(U(p)).then(r => r.json());
  const [J, PU, MK, KR] = await Promise.all([getJ('data/news/events.json'), getJ('data/news/pulse.json'), getJ('data/seoul-markets.json').catch(() => []), getJ('data/news/korea.json').catch(() => null)]);
  if (KR) KR._pulses = (await Promise.all((KR.pulses || []).map(id => getJ('data/news/pulse-' + id + '.json').catch(() => null)))).filter(q => q?.sd);
  D.head.appendChild(Object.assign(D.createElement('link'), { rel: 'stylesheet', href: U('news/news.css') }));
  const T = J.t, st = G.st, P = st.pos, qp = new URLSearchParams(location.search);
  const parsedNewsT = qp.get('newsT') ? Date.parse(qp.get('newsT') + '+09:00') : NaN;
  let tOff = Number.isFinite(parsedNewsT) ? parsedNewsT - Date.now() : 0;
  const now = () => Date.now() + tOff;
  const sv = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
  sv.log ||= []; sv.seen ||= {};
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(sv)); } catch {} };
  const dist = m => (m < 1e3 ? round(m) + 'm' : (m / 1e3).toFixed(1) + 'km');
  const hhmm = t => { const d = new Date(t + KST); return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0'); };

  // 하루 목록 캐시 (KST 날짜가 바뀌면 다시)
  let dKey = '', day = [];
  const today = () => { const t = now(), K = kstDay(t); if (K.key !== dKey) { dKey = K.key; day = dayEvents(t, J, PU, MK, toXZ, KR); } return day; };
  // 지금 있는 시도: 서울 자치구 중심과 전국 지역 목록(korea.json reg, korea-atlas에서 옮김) 중 가장 가까운 곳
  const regs = [...PU.gus.map(g => ['서울', g.n, ...toXZ(g.la, g.lo)]), ...(KR?.reg || []).map(([sd, n, la, lo]) => [sd, n, ...toXZ(la, lo)])];
  let rgT = -Infinity, rg = regs[0], readerSd = rg[0];
  const region = () => {
    const t = performance.now();
    if (t - rgT > 2000) {
      rgT = t;
      let bd = Infinity;
      for (const r of regs) {
        const d = (r[2] - P.x) ** 2 + (r[3] - P.z) ** 2;
        if (d < bd) { bd = d; rg = r; }
      }
      readerSd = newsProvince(G, KR?.sido, P.x, P.z, rg[0]);
    }
    return rg;
  };
  // Weather bulletins, jams and the sky still use the original event anchors.
  const mySido = () => region()[0];
  const readerSido = () => { region(); return readerSd; };
  // 날씨 상태에서 나오는 특보 (켜진 순간을 기억)
  // 특보 한 건 = 날씨가 바뀐 한 번(gen). 걷다가 가까운 구가 바뀌어 글을 다시 만들어도 id 는 그대로라 띠,카드가 다시 뜨지 않음
  const wx = { cur: null, k: null, gen: 0 }, WIND_WARN = 14, DRY_RH = 30;
  let RC = null; import('../props-ext/trains.js').then(m => { RC = m.railC; }, () => {}); // 레일 온도(폭염 KTX 서행, 열차와 같은 셈)
  function weatherEvent() {
    const W = G.weather, mode = W?.mode, L = W?.liveData, t = now(), K = kstDay(t), h = new Date(t + KST).getUTCHours();
    const live = !!L?.live, c = live ? L.tempLive ?? L.tempC : null; // 실황(플레이어가 있는 곳)일 때만 실제 기온 (게임 시각으로 옮기기 전 값)
    let k = null;
    if (mode === 'rain') k = live && L.precipMm >= 15 ? 'wxRainL' : 'wxRain'; else if (mode === 'snow') k = live && L.snowCm >= 1 ? 'wxSnowL' : 'wxSnow'; /* 실황 강한 비(기상청 15 mm/h 이상), 시간당 1 cm 넘는 눈이면 실제 값 글 */ else if (mode === 'haze' && W.foggy && T.wxFog) k = 'wxFog'; /* 짙은 안개(실황 코드 45, 48 또는 평년 새벽 안개) */ else if (mode === 'haze') k = !live && !W.climOn ? 'wxHaze' : W.dustY ? 'wxYellow' : aqGrade(L.pm25, L.pm10) >= 3 ? 'wxDustV' : aqGrade(L.pm25, L.pm10) >= 2 ? 'wxDust' : 'wxHaze'; // 실황 미세먼지 나쁨 이상이면 실제 수치 글
    else if ((K.m >= 6 && K.m <= 8) && h >= 12 && h < 18 && (live ? (L.feelsLive ?? c) >= 33 : W?.climOn ? W.feelsC >= 33 : u01(K.key + 'heat') < .5)) k = live && (L.feelsLive ?? c) >= 38 ? 'wxHeatX' : 'wxHeat'; // 기상청 폭염 기준은 체감온도 33도, 38도 이상은 폭염중대경보(2026 신설) (실황 apparent_temperature, 없으면 기온)
    else if ((K.m === 12 || K.m <= 2) && h >= 5 && h < 10 && (live ? c <= -12 : W?.climOn ? L.tempC <= -12 : u01(K.key + 'cold') < .35)) k = 'wxCold';
    else if ((live ? c : W?.climOn ? L.tempC : null) >= 25 && K.m >= 6 && K.m <= 9 && (h >= 21 || h < 6)) k = 'wxTrop'; // 열대야: 기상청 기준 밤(18시~이튿날 9시) 최저기온 25도 이상, 실황일 때만
    // 강풍: 실황 풍속이 기상청 강풍주의보 기준(육상 14 m/s)에 닿으면 (놀이 날씨 바람 모드만으로는 내지 않음)
    else if (live && L.windSpeedMs >= WIND_WARN) k = 'wxWind';
    else if (live && L.waveM > 3) k = 'wxSea'; /* 풍랑: 실황 바다 유의 파고 3 m 넘음(풍랑주의보 기준, Open-Meteo Marine 격자, 내륙은 값 없음) */
    else if (live && L.o3 >= 236 && h >= 11 && h < 18) k = 'wxOzone';
    else if ((live || W?.climOn) && W.icy && h >= 5 && h < 10) k = 'wxIcy';
    else if ((live ? L.rhLive : W?.climOn ? W.rh : null) <= DRY_RH && (live ? L.rhLive != null : W?.climOn) && (K.m <= 5 || K.m >= 10) && h >= 10 && h < 18 && T.wxDry) k = 'wxDry'; /* 메마른 낮: 실황 습도 30% 이하, 가을부터 봄(산불 조심 기간 11~5월 무렵), 실효습도가 아닌 지금 습도라 추정 */ /* 도로 살얼음: 실황 0도 이하 + 젖은 길이나 쌓인 눈(weather.icy), 아침만 */ /* 오존주의보: 1시간 0.12 ppm(25도 기준 약 236 ㎍/㎥), 오후만, 실황만 */
    else if (live && typeof W.anomC === 'number' && Math.abs(W.anomC) >= 7 && h >= 9 && h < 21 && T.wxAnomUp) k = W.anomC > 0 ? 'wxAnomUp' : 'wxAnomDn'; /* 이 시각 평년(추정)보다 7도 넘게 높거나 낮음 */
    // 첫눈: 실황 눈이 이 겨울(7월부터 이듬해 6월) 그 시도에서 처음 온 날은 '첫눈' 글 (sv.fs에 시도마다 날짜를 적음). 많은 눈(wxSnowL)은 그대로
    // 첫 영하: 다른 날씨 글이 없는 아침(5~10시), 실황 기온이 이 겨울 그 시도에서 처음 0도 아래로 내려간 날 (sv.fs에 'ice:' 붙여 적음)
    if (!k && (live ? c != null && c < 0 : W?.climOn && L.tempC < 0) && h >= 5 && h < 10 && T.wxFirstIce) { /* 평년 날씨면 모형 기온으로(글은 wxFirstIceG) */ const sk = 'ice:' + (K.m >= 7 ? K.y : K.y - 1) + ':' + region()[0]; sv.fs ||= {}; if (!sv.fs[sk]) { sv.fs[sk] = K.key; save(); } if (sv.fs[sk] === K.key) k = 'wxFirstIce'; }
    if (!k && T.wxPollen && (live || W?.climOn) && h >= 10 && h < 17 && pollenLevel(K.m, L?.tempC, L?.windSpeedMs, /^(rain|snow)$/.test(mode))?.g === 3) k = pollenLevel(K.m, 20, 2).tree ? 'wxPollen' : 'wxPollenW'; /* 꽃가루 매우 높음(lib/air-grade.js, 기상청 꽃가루농도위험지수 철과 조건, 추정) */
    if (k === 'wxHeat' && T.wxRail && RC && RC(W, h) >= 55) k = 'wxRail'; /* 한낮 레일 55도(기온 + 햇볕 몫, props-ext/trains.js railC): 고속선 KTX 서행 */
    if (k === 'wxSnow' && (live || W?.climOn) && T.wxFirst) { const sk = (K.m >= 7 ? K.y : K.y - 1) + ':' + region()[0]; sv.fs ||= {}; if (!sv.fs[sk]) { sv.fs[sk] = K.key; save(); } if (sv.fs[sk] === K.key) k = 'wxFirst'; }
    wx.gen = wxGen(wx, k);
    if (!k) return (wx.cur = null);
    const R0 = region(), inSeoul = R0[0] === '서울', tx = (!live && T[k + 'G']) || T[k], spots = !/^wx(Rain|Snow|First)/.test(k) ? null : !inSeoul ? [[R0[0] + ' ' + R0[1], 0, 0]] : k.startsWith('wxRain') ? J.flood : J.icy;
    if (wx.cur?.wk === k && wx.cur.rg === R0[1]) return wx.cur;
    const sp = spots?.[hs(K.key + k) % spots.length];
    const v = { p: sp?.[0] || '', c: c != null ? round(k === 'wxHeat' || k === 'wxHeatX' ? L.feelsLive ?? c : c) : (k === 'wxHeat' ? 33 : -12), /* 무더위는 체감온도로 알림 */ s: R0[0], w: live ? round(L.windSpeedMs) : '', a: live ? round(L.pm25 ?? 0) : '', r: live ? round(L.precipMm ?? 0) : '', n: live ? round((L.snowCm ?? 0) * 10) / 10 : '', m: live ? round(L.pm10 ?? 0) : '', o: live ? ((L.o3 ?? 0) / 1963).toFixed(3) : '', g: live && typeof L.waveM === 'number' ? L.waveM.toFixed(1) : '', d: live && typeof W.anomC === 'number' ? Math.abs(W.anomC).toFixed(1) : '', h: live ? round(L.rhLive ?? 0) : '' }; // s: 지금 있는 시도 (실황은 그 자리 값)
    const [x, z] = !sp ? [] : inSeoul ? toXZ(sp[1], sp[2]) : [R0[2], R0[3]];
    const rest = K.dow === 0 || K.dow === 6 || isRestDay(K.t0 + 12 * H);
    return (wx.cur = { k: 'wx', wk: k, rg: R0[1], sd: R0[0], id: wxId(k, K.key, R0[0], wx.gen), e: tx[0], n: fmt(tx[1], v), b: fmt(tx[2], v), s: t, t: t + 6 * H, ...(sp ? { x, z, r: 380, jam: .6 } : {}), city: wxCityFactor(k, { live, precipMm: L?.precipMm, rest }), p: 3, live: 1 });
  }
  // 실황(그 자리 실제 날씨)을 받은 곳에서는 그 시도의 놀이용 지역 특보(korea.json wx 확률)를 내지 않음: 실제로는 맑은데 폭염,호우 특보가
  // 뜨는 엇갈림을 막는다. 그 시도 특보는 weatherEvent(실황)가 맡고, 다른 시도 특보는 그대로
  const fakeHere = e => e.reg === 1 && e.k === 'wx' && !!(G.weather?.liveData?.live || G.weather?.climOn) && e.sd === mySido(); /* 평년 날씨(climOn)가 하늘을 맡을 때도 그 시도 특보는 weatherEvent(평년 모형 값)가 맡음 */
  const active = () => { const t = now(), a = today().filter(e => e.s <= t && t < e.t && !fakeHere(e)), w = weatherEvent(); if (w) a.push(w); for (const p of posted) if (p.t > t && p.x != null) a.push(p); return a; };
  const posted = [], dup = new Map();

  // 세계 반영 1: 보행 인파 배율 (npc-places.js mul이 곱한다), 행사장 관객 (npc-places.js ex가 사람으로 만든다)
  let act = [], aT = 0;
  const actNow = () => { const t = performance.now(); if (t - aT > 1500) { act = active(); aT = t; } return act; };
  const crowd = (x, z, ev) => { /* ev: 행사 인파만(도시 전체 배율 e.city 빼고, 도시철도 출입구가 씀) */
    let m = 1;
    for (const e of actNow()) {
      if (e.city && !ev && (!e.reg || hypot(e.x - x, e.z - z) < e.r)) m *= e.city;
      if (e.crowd && e.x != null) { const d = hypot(e.x - x, e.z - z); if (d < e.r) { const s = 1 - d / e.r; m *= 1 + (e.crowd - 1) * min(1, s * 1.6); } }
    }
    return min(3.2, max(.4, m));
  };
  const gather = (px, pz) => {
    const out = [];
    for (const e of actNow()) {
      if (!e.crowd || e.crowd < 1.8 || e.x == null || hypot(e.x - px, e.z - pz) > e.r + 200) continue;
      const R0 = min(70, e.r * .35), n = e.k === 'mkt' ? 22 : 34;
      if (e.run) continue;
      for (let k = 0; k < n; k++) {
        const q = hs(e.id + ':g' + k), a = (q % 6283) / 1000, r = 4 + ((q >>> 13) % 1000) / 1000 * R0, x = e.x + sin(a) * r, z = e.z + cos(a) * r;
        out.push({ i: 'nw:' + e.id + k, x, z, y: atan2(e.x - x, e.z - z) + (((q >>> 5) % 7) - 3) * .3, q, ph: q % 4 === 0, ac: e.k === 'mkt' ? 'errand_shop' : 'social_chat' });
      }
    }
    for (const e of act) {
      const c = e.cp; if (!c || hypot(c.x - px, c.z - pz) > 320) continue;
      const nx = -c.dz, nz = c.dx, side = c.w * .5 + 3.2;
      // 수신호 경찰(손짓): 통제 지점 차로 가장자리
      out.push({ i: 'nw:pol:' + e.id, x: c.x + nx * (c.w * .5 - 1.2), z: c.z + nz * (c.w * .5 - 1.2), y: atan2(-c.dx, -c.dz), q: 3, ac: 'work_focus', wv: 1e9, rd: 1 });
      // 사고,화재,상수도: 보도에서 구경하는 사람들, 셋에 하나는 휴대폰으로 찍는다
      if (e.k === 'acc') for (let k = 0; k < 9; k++) {
        const q = hs(e.id + ':on' + k), sd = k & 1 ? 1 : -1, along = ((q % 1000) / 1000 - .5) * 22, off = side + ((q >>> 10) % 100) / 100 * 2.5;
        const x = c.x + c.dx * along + nx * off * sd, z = c.z + c.dz * along + nz * off * sd;
        out.push({ i: 'nw:on:' + e.id + k, x, z, y: atan2(c.x - x, c.z - z), q, ph: q % 3 === 0, ac: 'social_chat' });
      }
    }
    // 마라톤: 코스(events.json path)를 따라 달리는 주자들. 사람마다 출발 위치를 달리해 줄지어 지나간다
    for (const e of act) if (e.run && e.s <= now() && e.run.some(([x, z]) => hypot(x - px, z - pz) < 400)) {
      const R = e.run;
      // 플레이어가 코스 어디쯤 옆에 있는지 (코스 거리 sp): 주자를 그 앞뒤 300m에 몰아 줄지어 지나가게
      let sp = 0, bd = Infinity, acc0 = 0;
      for (let i = 1; i < R.length; i++) { const [ax, az] = R[i - 1], [bx, bz] = R[i], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1, u = max(0, min(1, ((px - ax) * dx + (pz - az) * dz) / l2)), d = hypot(ax + dx * u - px, az + dz * u - pz); if (d < bd) { bd = d; sp = acc0 + u * Math.sqrt(l2); } acc0 += Math.sqrt(l2); }
      for (let k = 0; k < 40; k++) {
        // 출발점: 코스 전체 길이 중 아무 곳 (구간 안 보간), 옆 간격 lo
        const q = hs(e.id + ':r' + k), lo = ((q >>> 8) % 100 / 100 - .5) * 7, L = [0];
        for (let i = 1; i < R.length; i++) L.push(L[i - 1] + hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1]));
        const s0 = max(0, min(L.at(-1) * .97, sp + ((q % 9973) / 9973 - .6) * 320)), i0 = max(0, L.findIndex(v => v > s0) - 1), w = (s0 - L[i0]) / ((L[i0 + 1] - L[i0]) || 1);
        const pts = [], push = (x, z, dx, dz) => { const l = hypot(dx, dz) || 1; pts.push(x - dz / l * lo, z + dx / l * lo); };
        push(R[i0][0] + (R[i0 + 1][0] - R[i0][0]) * w, R[i0][1] + (R[i0 + 1][1] - R[i0][1]) * w, R[i0 + 1][0] - R[i0][0], R[i0 + 1][1] - R[i0][1]);
        for (let i = i0 + 1; i < R.length; i++) push(R[i][0], R[i][1], R[min(R.length - 1, i + 1)][0] - R[i - 1][0], R[min(R.length - 1, i + 1)][1] - R[i - 1][1]);
        out.push({ i: 'nw:run:' + e.id + k, x: pts[0], z: pts[1], y: 0, q, ac: 'exercise_run', pts, rd: 1, rn: 1 });
      }
    }
    return out;
  };

  // 세계 반영 2: 정체 구간 안 차량 최고 속도를 낮춘다 (경찰, 구급, 소방차 제외). 끝나면 원래대로
  const jamAt = (x, z) => { let f = 1; for (const e of act) if (e.jam && e.x != null) { const d = hypot(e.x - x, e.z - z); if (d < e.r) f = min(f, 1 - e.jam * .8 * min(1, (1 - d / e.r) * 1.8)); } return f; };
  const jamTick = () => {
    const ag = G.traffic?.agents; if (!ag) return;
    for (const a of ag) {
      if (a.police || a.emg) continue;
      if (a._ms0 === undefined) a._ms0 = a.maxSpeed;
      const x = a.motion[4], z = a.motion[6], f = a.active ? jamAt(x, z) : 1;
      let v = a._ms0 * max(.18, f);
      // 통제 지점 30m 안: 콘 옆으로 비켜 가며 사람 걸음보다 조금 빠르게
      if (a.active) for (const e of act) if (e.cp && hypot(e.cp.x - x, e.cp.z - z) < 30) v = min(v, 1.8);
      a.maxSpeed = v;
    }
  };

  // 화면: 미니맵 옆 작은 📰 알약, 위치판 아래 '지금 여기' 카드
  // 6차 (사용자: 없애기보다 잘 정리): 뉴스 띠 대신 시계 옆 작은 📰 알약. 띠에 낼 만한 소식(큰 소식, 8km 안 중간 소식)이 있으면 보이고,
  // 읽지 않은 수를 빨간 숫자로. 누르면 뉴스 앱. 새 소식은 제목을 알림 한 칸에 한 번만 (5분에 하나까지). 폰과 PC 같은 방식
  const el = (tag, cls, html = '') => Object.assign(D.createElement(tag), { className: cls, innerHTML: html });
  const tk = el('button', 'nw-pill'), here = el('div', 'nw-here');
  tk.id = 'nw-pill'; tk.type = 'button'; tk.hidden = true; here.id = 'nw-here';
  (D.getElementById('hud-time') || D.body).append(tk);
  D.body.append(here);
  tk.onclick = () => { tk.blur(); openApp(); };
  // 띠와 속보에 낼 만한가: 전국 공통, 지금 시도, 40km 안, 명절 귀성 같은 큰 소식
  const local = e => !e.sd || e.sd === (e.k === 'wx' ? mySido() : readerSido()) || (e.x != null && hypot(e.x - P.x, e.z - P.z) < 4e4) || (e.p >= 3 && (e.k === 'hol' || e.wk === 'typhoon' || e.hw));
  // 알약과 제목 알림에 낼 만한 소식: 큰 소식이거나, 8km 안의 중간 소식 (먼 동네 정체는 앱에만)
  const big = e => !e.minor && local(e) && (e.p >= 3 || (e.p >= 2 && (e.x == null || hypot(e.x - P.x, e.z - P.z) < 8e3)));
  let brk = null, cur = null, tkH = '', headAt = performance.now() - 24e4; // 첫 1분은 제목 알림 없이 (시작 직후 소음)
  const rd = new Set(); // 이번 세션에 앱에서 본 소식
  // 폰 뉴스 '지금' 목록에 올릴 만한가: 큰 소식, 가까운 소식만. 먼 동네 정체와 작은 장터는 빼고 짧게 (최대 6개)
  const worth = e => { const d = e.x != null ? hypot(e.x - P.x, e.z - P.z) : null; return e.p >= 3 ? local(e) : e.minor ? d != null && d < 3e3 : e.k === 'jam' ? d != null && d < 5e3 : local(e) && (d == null || d < 2e4); };
  const pri = e => (e.p || 1) * 10 + (e.x != null ? 6 / (1 + hypot(e.x - P.x, e.z - P.z) / 1500) : 2) + (e.live ? 5 : 0) - (e.minor ? 8 : 0);
  function ticker() {
    // 새로 시작된 사건: 기록에 남기고, 낼 만하면 제목을 한 번
    // 새 사건이 한꺼번에 여럿 들어와도 저장(JSON + localStorage)은 한 번만 (사건마다 저장하면 한 번에 16 ms까지 걸렸다)
    let dirty = 0;
    for (const e of act) if (!sv.seen[e.id]) {
      sv.seen[e.id] = now(); if (big(e) && (!brk || pri(e) > pri(brk))) brk = e;
      if (e.live || e.k === 'post') { sv.log.unshift({ id: e.id, e: e.e, n: e.n, b: e.b, s: e.s }); sv.log.length = min(sv.log.length, 30); }
      dirty = 1;
    }
    if (dirty && Object.keys(sv.seen).length > 400) { const c = now() - 2 * DAY; for (const k in sv.seen) if (sv.seen[k] < c) delete sv.seen[k]; }
    if (dirty) save();
    const t = performance.now();
    // 아직 띄우지 못한 새 소식은 기다렸다가 (그사이 끝났으면 버림)
    if (brk && !act.includes(brk) && brk.x != null) brk = null;
    if (brk && t - headAt > 3e5 && !D.body.classList.contains('ui-modal')) { headAt = t; cur = brk; brk = null; toast('📰 ' + cur.n); tk.classList.add('new'); setTimeout(() => tk.classList.remove('new'), 6e3); }
    const list = act.filter(big), n = list.filter(e => !rd.has(e.id)).length;
    // 글이 그대로면 DOM을 건드리지 않는다 (바꿀 때마다 번역 관찰자가 다시 훑는다)
    const h = list.length ? `📰${n ? `<b>${min(n, 9)}</b>` : ''}` : '';
    if (h !== tkH) { tkH = h; tk.innerHTML = h; tk.hidden = !h; tk.title = T.app; }
  }
  // 날씨 특보 카드는 같은 특보(id)를 세션에 한 번만(다른 사건과 1등이 바뀌거나 반경을 드나들어도 다시 안 뜸)
  let hereId = '', hereT = 0;
  const hereWx = new Set();
  function hereCard() {
    let best = null, bs = 0;
    for (const e of act) if (e.x != null && e.r) { const d = hypot(e.x - P.x, e.z - P.z); if (d < e.r && 1 - d / e.r + (e.p || 1) > bs) { bs = 1 - d / e.r + (e.p || 1); best = e; } }
    const id = best?.id || '';
    if (id === hereId) { if (best && performance.now() - hereT > (globalThis.__koopMsg?.level === 'all' ? 12000 : 5000)) here.classList.remove('on'); return; }
    hereId = id; hereT = performance.now();
    if (best?.k === 'wx') { if (hereWx.has(id)) { here.classList.remove('on'); return; } hereWx.add(id); }
    here.classList.toggle('on', !!best); if (!best) return;
    const tags = [best.crowd > 1.2 && `${T.crowdUp} ${best.crowd.toFixed(1)}x`, best.jam > .3 && `${T.jamUp} ${round(best.jam * 60)}%`].filter(Boolean);
    here.innerHTML = `<small>${T.here}</small><b>${esc(best.e)} ${esc(best.n)}</b><span>${esc(best.b)}</span>${tags.length ? `<div>${tags.map(s => `<em>${esc(s)}</em>`).join('')}</div>` : ''}`;
  }

  // 멀리서 보이는 행사 표지 (스프라이트, 6km 안 가까운 것 최대 5개)
  const marks = [];
  let hideMarks = !!qp.get('newsMarks') && qp.get('newsMarks') === '0';
  if (THREE && G.scene) {
    for (let i = 0; i < 5; i++) {
      const cv = D.createElement('canvas'); cv.width = 256; cv.height = 96;
      const tex = new THREE.CanvasTexture(cv), mat = new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true, sizeAttenuation: false });
      const sp = new THREE.Sprite(mat); sp.renderOrder = 998; sp.visible = false; sp.scale.set(.2, .075, 1); sp.name = 'news-marker'; sp.frustumCulled = false; sp.raycast = () => {};
      G.scene.add(sp); marks.push({ sp, cv, tex, id: '' });
    }
    // 거리뷰 대조 촬영 중에는 숨긴다
    for (const [k, v] of [['shot', 1], ['endShot', 0]]) { const f = G[k]; if (typeof f === 'function') G[k] = (...a) => { hideMarks = !!v; return f(...a); }; }
  }
  const drawMark = (m, e) => {
    const c = m.cv.getContext('2d'); c.clearRect(0, 0, 256, 96);
    c.fillStyle = e.k === 'acc' || e.k === 'wx' ? 'rgba(185,28,28,.92)' : e.k === 'jam' ? 'rgba(180,83,9,.92)' : 'rgba(15,23,42,.88)';
    c.beginPath(); c.roundRect(4, 4, 248, 64, 32); c.fill(); c.beginPath(); c.moveTo(118, 66); c.lineTo(138, 66); c.lineTo(128, 90); c.fill();
    c.font = '40px sans-serif'; c.textBaseline = 'middle'; c.fillText(e.e, 16, 38);
    c.fillStyle = '#fff'; c.font = 'bold 24px Pretendard Variable, system-ui, sans-serif';
    // 17차: 영어 화면에서는 제목을 옮기고 (남은 한글 괄호는 뺀다), 글자 수가 아니라 너비로 자른다
    const I = window.__i18n; let s = I?.on ? String((I.tag || I.tr)(e.n)).replace(/\s*\([^()]*[가-힣][^()]*\)/g, '') : e.n;
    if (I?.on && /[가-힣]/.test(s)) s = I.place(s);
    if (c.measureText(s).width > 180) { while (s.length > 1 && c.measureText(s + '..').width > 180) s = s.slice(0, -1); s = s.trimEnd() + '..'; }
    c.fillText(s, 66, 37);
    m.tex.needsUpdate = true; m.id = e.id + (I?.on ? '#en' : '');
  };
  function markTick() {
    const vis = hideMarks ? [] : act.filter(e => e.x != null && !e.minor).map(e => [hypot(e.x - P.x, e.z - P.z), e]).filter(([d, e]) => d < 6000 && d > e.r * .7).sort((a, b) => a[0] - b[0]).slice(0, marks.length);
    marks.forEach((m, i) => {
      const v = vis[i]; m.sp.visible = !!v; if (!v) return;
      const [d, e] = v; if (m.id !== e.id + (window.__i18n?.on ? '#en' : '')) drawMark(m, e);
      const y = (G.heightAt?.(e.x, e.z) || 0) + 40 + min(160, d * .03);
      m.sp.position.set(e.x, y, e.z); m.sp.material.opacity = min(1, 1.4 - d / 6000);
    });
  }
  // 통제 구간 소품: 사고,공사 지점은 바깥 차로를 막는 콘 테이퍼와 경광등, 행사 통제는 보도 쪽 바리케이드, 화재는 연기 기둥.
  // InstancedMesh 3개 + 연기 스프라이트 8개, 플레이어 600m 안 통제 지점만
  const CL = (() => { try {
    if (!THREE || !G.scene) return null;
    const cone = new THREE.InstancedMesh(new THREE.CylinderGeometry(.03, .2, .72, 8).translate(0, .36, 0), new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: .6 }), 160);
    const bar = new THREE.InstancedMesh(new THREE.BoxGeometry(2, .9, .18).translate(0, .45, 0), new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: .7, emissive: 0x7f1d1d, emissiveIntensity: .15 }), 60);
    const lm = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xff2020, emissiveIntensity: 2 }), lamp = new THREE.InstancedMesh(new THREE.BoxGeometry(.22, .14, .22).translate(0, .07, 0), lm, 40);
    for (const m of [cone, bar, lamp]) { m.count = 0; m.frustumCulled = false; m.name = 'news-closure'; G.scene.add(m); }
    const smk = []; const cv = D.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'), gr = c.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(90,90,90,.85)'); gr.addColorStop(1, 'rgba(90,90,90,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64);
    const smat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false });
    for (let i = 0; i < 8; i++) { const sp = new THREE.Sprite(smat.clone()); sp.visible = false; sp.name = 'news-smoke'; sp.raycast = () => {}; G.scene.add(sp); smk.push(sp); }
    return { cone, bar, lamp, lm, smk, fire: null };
  } catch (e) { console.warn('[news] closures off', e.message); return null; } })();
  const _o = THREE && new THREE.Object3D();
  const put = (m, x, z, yaw, s = 1) => { if (m.count >= m.instanceMatrix.count) return; _o.position.set(x, G.heightAt?.(x, z) ?? 0, z); _o.rotation.set(0, yaw, 0); _o.scale.setScalar(s); _o.updateMatrix(); m.setMatrixAt(m.count++, _o.matrix); };
  // 상가 화재가 난 자리: 사고 지점에서 가장 가까운 길가 건물 앞면 1층. traffic-ext/fires.js 가 이 불에 소방차를 보내 끈다. 어느 집인지와 크기는 추정(놀이용 소식)
  function shopFire(e, c) {
    const L = G.fires ||= [], id = 'news-' + e.id; if (e.fire) return e.fire;
    const ok = { x: 0, z: 0 };
    for (let d = c.w * .5 + 1; d < c.w * .5 + 34; d += .5) for (const u of [0, 8, -8, 16, -16]) for (const sd of [1, -1]) {
      const x = ok.x = c.x - c.dz * sd * d + c.dx * u, z = ok.z = c.z + c.dx * sd * d + c.dz * u, y = G.heightAt?.(x, z) ?? 0;
      if (!G.streamer?.collider?.hits?.(ok, .1, null)) continue; // 건물만
      e.fire = { id, x, y, z, nx: c.dz * sd, nz: -c.dx * sd, yaw: atan2(c.dx, c.dz), length: 5, height: 3.6, strength: 1 }; L.push(e.fire); return e.fire;
    }
    return null; // 둘레에 건물이 없거나 아직 불러오지 않았다
  }
  function closureTick() {
    if (!CL) return;
    if (G.fires?.length) G.fires = G.fires.filter(f => !/^news-/.test(f.id) || act.some(e => e.fire === f));
    CL.cone.count = CL.bar.count = CL.lamp.count = 0; CL.fire = null;
    for (const e of act) {
      const c = e.cp; if (!c || hypot(c.x - P.x, c.z - P.z) > 600) continue;
      const nx = -c.dz, nz = c.dx, yaw = atan2(c.dx, c.dz), hw = c.w * .5;
      if (e.k === 'acc') {
        // 바깥 차로(오른쪽) 막기: 18m 앞에서 차로 가장자리부터 비스듬히 들어와 사고 지점 옆을 따라간다
        for (let k = 0; k < 9; k++) { const a = -18 + k * 3, off = hw - .5 - min(1, (k + 1) / 5) * min(3.2, hw * .55); put(CL.cone, c.x + c.dx * a + nx * off, c.z + c.dz * a + nz * off, yaw); }
        put(CL.bar, c.x + nx * (hw - 1.6), c.z + nz * (hw - 1.6), yaw); put(CL.bar, c.x + c.dx * 6 + nx * (hw - 1.6), c.z + c.dz * 6 + nz * (hw - 1.6), yaw);
        put(CL.lamp, c.x + nx * (hw - 1.6), c.z + nz * (hw - 1.6) + 0, yaw); put(CL.lamp, c.x - c.dx * 18 + nx * (hw - .5), c.z - c.dz * 18 + nz * (hw - .5), yaw);
        if (/화재/.test(e.n)) CL.fire = shopFire(e, c);
      } else {
        // 행사 통제: 양쪽 보도 경계에 바리케이드 줄
        for (const sd of [1, -1]) for (let k = -4; k <= 4; k++) put(CL.bar, c.x + c.dx * k * 2.1 + nx * sd * (hw + .3), c.z + c.dz * k * 2.1 + nz * sd * (hw + .3), yaw);
        for (const sd of [1, -1]) put(CL.lamp, c.x + nx * sd * (hw + .3), c.z + nz * sd * (hw + .3), yaw);
      }
    }
    for (const m of [CL.cone, CL.bar, CL.lamp]) m.instanceMatrix.needsUpdate = true;
  }
  function closureFrame(t) {
    if (!CL) return;
    CL.lm.emissive.setHex((t / 350 | 0) % 2 ? 0xff2020 : 0x2050ff);
    const f = CL.fire;
    CL.smk.forEach((sp, i) => {
      sp.visible = f?.strength > 0 && !(f.near > .99); if (!sp.visible) return; // 가까우면 불길과 연기를 fires.js 가 그린다
      const u = ((t / 1000 + i * .9) % 7.2) / 7.2, y = f.y + 6 + u * 38;
      sp.position.set(f.x + sin(i * 2.1 + u * 3) * (1 + u * 6), y, f.z + cos(i * 1.7) * (1 + u * 6)); sp.scale.setScalar(4 + u * 16); sp.material.opacity = .75 * (1 - u) * f.strength * (1 - (f.near || 0));
    });
  }
  // 지역 특보 안에 들어가면 하늘도 맞춘다 (비, 태풍 -> 비, 대설 -> 눈). 나가면 들어오기 전 날씨로
  let wxApplied = null, wxPrev = null;
  function wxSync() {
    const W = G.weather; if (!W?.setWeather) return;
    // 실황(그 자리 실제 날씨)을 받았으면 하늘은 실황을 따른다: 놀이용 특보로 비, 눈을 덮지 않고, 덮어 둔 것은 되돌린다
    if (W.livePending || W.liveData?.live) { if (wxApplied) { wxApplied = null; W.setWeather(wxPrev || 'clear', true); } return; }
    const e = act.find(e => e.reg && /rain|typhoon|snow/.test(e.wk) && e.sd === mySido() && hypot(e.x - P.x, e.z - P.z) < e.r);
    if (e && wxApplied !== e.id) { if (!wxApplied) wxPrev = W.mode; wxApplied = e.id; W.setWeather(e.wk === 'snow' ? 'snow' : 'rain', true); }
    else if (!e && wxApplied) { wxApplied = null; W.setWeather(wxPrev || 'clear', true); }
  }
  // 정체,사고 위치를 도로 위로 붙인다 (청크가 불러와져야 하므로 가까울 때 한 번)
  function snapTick() {
    for (const e of act) {
      const cl = e.k === 'acc' || (e.k === 'fest' && e.jam >= .5 && !e.run);
      if (!(e.snap || cl) || e.snapped || e.x == null || hypot(e.x - P.x, e.z - P.z) > 900) continue;
      const r = G.streamer?.nearestRoad?.(e.x, e.z, e.k === 'fest' ? min(e.r, 300) : 260); if (!r) continue;
      e.snapped = 1; if (e.snap) { e.x = r.x; e.z = r.z; }
      if (cl) e.cp = r;
    }
  }

  // 폰 뉴스 앱: 지금 / 도시 맥박 / 오늘 / 다가오는 날
  let tab = 0, natSel = '';
  const lineBar = (v, o, mx) => `<i style="width:${min(100, v / mx * 100).toFixed(1)}%"></i><u style="left:${min(100, o / mx * 100).toFixed(1)}%"></u>`;
  function upcoming() {
    const out = [], t = now();
    for (let k = 1; k <= 45 && out.length < 10; k++) {
      const evs = dayEvents(t + k * DAY, J, PU, MK, toXZ, KR).filter(e => e.k === 'hol' || e.k === 'fest' || e.k === 'bok' || e.k === 'boreum' || e.k === 'suneung' || e.k === 'rules' || (e.k === 'monsoon' && e.sd === mySido() && e.id.startsWith('monsoon:start'))); /* 공휴일, 축제, 복날, 정월대보름, 수능, 새해 달라지는 것, 내 시도 평년 장마 시작 */
      const seen = new Set(out.map(o => o.n));
      for (const e of evs) if (!seen.has(e.n) && out.length < 10) out.push({ ...e, dd: k });
    }
    return out;
  }
  function appView(ui) {
    for (const e of act) if (big(e)) rd.add(e.id); // 앱을 열면 읽은 것으로
    const tabs = [T.now, KR?.t.nat || '', T.pulseTab, T.feed, T.cal].filter(Boolean), t = now(), tb = KR ? tab : tab && tab + 1;
    let h = `<div class="nw-tabs">${tabs.map((l, i) => `<button class="${i === tab ? 'on' : ''}" data-k=${ui.A(() => { tab = i; ui.refresh(); })}>${l}</button>`).join('')}</div><p class=nw-fic>${T.fic || ''}</p>`;
    const go = e => () => ui.setNav({ name: e.n, x: e.x, z: e.z });
    const card = e => { const d = e.x != null ? hypot(e.x - P.x, e.z - P.z) : null; return `<div class="card nw-c k-${esc(e.k)}"><h4>${esc(e.e)} ${esc(e.n)}</h4><span class=m>${esc(e.b)}</span><div class=nw-meta>${e.sd ? esc(e.sd) + ', ' : ''}${e.t - e.s >= DAY - 6e4 ? T.allDay : hhmm(e.s) + ' ~ ' + (e.live ? '' : hhmm(e.t))}${d != null ? ', ' + fmt(T.far, { d: dist(d) }) : ''}${e.sim ? ', SeoulSim' : ''}</div>${d != null && d > (e.r || 0) ? ui.btn('🧭 ' + T.go, go(e), 'k') : ''}</div>`; };
    if (tb === 1) {
      // 전국: 시도별 진행 중 사건 수, 지금 있는 시도가 맨 위. 누르면 펼침
      const all = active(), me = readerSido(), nOf = sd => all.filter(e => e.sd === sd && !e.minor).length, sds = Object.keys(KR.sido).sort((a, b) => (b === me) - (a === me) || nOf(b) - nOf(a));
      h += sds.map(sd => {
        const L = all.filter(e => (e.sd || '') === sd).sort((a, b) => pri(b) - pri(a)), top = L.filter(e => !e.minor);
        const r = ui.row(top[0]?.e || (L.length ? '🧺' : '🟢'), sd + (sd === me ? ' 📍' : ''), (top.length ? top.slice(0, 2) : L).map(e => `<span>${esc(e.n)}</span>`).join(', ') || esc(KR.t.quiet), L.length ? `<b class=nw-n>${L.length}</b>` : '', () => { natSel = natSel === sd ? '' : sd; ui.refresh(); });
        return r + (natSel === sd ? L.map(card).join('') : '');
      }).join('') + ui.note(KR.t.natNote);
      return h;
    }
    if (tb === 0) {
      const list = active().filter(worth).sort((a, b) => pri(b) - pri(a)).slice(0, 6);
      h += list.length ? list.map(card).join('') : ui.note(fmt(T.none, { s: readerSido() || '서울' }));
    } else if (tb === 2) {
      const we = isRestDay(t), pz = pulseAt(PU, t, we), tot = pz.reduce((s, g) => s + g.sim, 0), nt = pz.reduce((s, g) => s + g.night, 0) || 1;
      const hr = new Date(t + KST).getUTCHours(), mx = max(1, ...pz.map(g => max(g.sim, g.obs)));
      h += `<div class=card><h4>📊 ${fmt(T.now2, { h: hr, n: round(tot / 10), p: (tot >= nt ? '+' : '') + round((tot / nt - 1) * 100) + '%' })}</h4>`
        + `<svg class=nw-sp viewBox="0 0 240 48">${[['wd', '#60a5fa'], ['we', '#f472b6']].map(([k, c]) => { const s = PU.gus.reduce((a, g) => a.map((v, i) => v + g[k][i]), Array(24).fill(0)), m2 = max(...s), m1 = min(...s); return `<polyline fill=none stroke="${c}" stroke-width=2 points="${s.map((v, i) => `${i * 10.4},${44 - (v - m1) / (m2 - m1 || 1) * 40}`).join(' ')}"/>`; }).join('')}<line x1="${hr * 10.4}" x2="${hr * 10.4}" y1=0 y2=48 stroke="#facc15" stroke-dasharray="3 2"/></svg>`
        + '<div class=nw-lg><span style="color:#60a5fa">평일</span> <span style="color:#f472b6">주말</span></div></div>';
      h += `<h4 style="margin:12px 2px 6px">${T.topGu}</h4><div class=nw-bars>` + pz.map((g, i) => [g, i]).sort((a, b) => b[0].sim / (b[0].night || 1) - a[0].sim / (a[0].night || 1)).slice(0, 8).map(([g]) => { const gn = g.night || 1; return `<div><span>${esc(g.n)}</span><b>${lineBar(g.sim, g.obs, mx)}</b><em>${round(g.sim)}k ${g.sim >= gn ? '+' : ''}${round((g.sim / gn - 1) * 100)}%</em></div>`; }).join('') + '</div>';
      const fl = active().filter(e => e.od);
      h += `<h4 style="margin:12px 2px 6px">${T.flows}</h4>` + (fl.length ? fl : PU.od.slice(0, 3).map(od => ({ od }))).map(e => { const [a, b, v] = e.od; return ui.row('🚗', PU.gus[a].n + ' → ' + PU.gus[b].n, fmt(T.flowN, { n: round(v / 1e4) }), e.jam ? round(e.jam * 60) + '%' : '', e.x != null ? go(e) : () => {}); }).join('');
      h += ui.note(T.pulseNote);
    } else if (tb === 3) {
      const list = [...today().filter(e => e.s <= t && !e.minor && local(e) && !fakeHere(e)), ...sv.log.filter(l => l.s > t - DAY)].sort((a, b) => b.s - a.s);
      h += list.length ? list.map(e => `<div class="card nw-c"><h4>${esc(e.e)} ${esc(e.n)}</h4><span class=m>${esc(e.b)}</span><div class=nw-meta>${hhmm(e.s)}</div></div>`).join('') : ui.note(fmt(T.none, { s: readerSido() || '서울' }));
      const mk = today().filter(e => e.minor && e.sd === readerSido()); if (mk.length) h += ui.note('🛒 ' + mk.map(e => `<span>${esc(e.n)}</span>`).join(', '));
    } else {
      h += upcoming().map(e => ui.row(esc(e.e), esc(e.n), (e.sd && e.sd !== '서울' ? esc(e.sd) + ', ' : '') + esc(e.b), fmt(T.dday, { n: e.dd }), e.x != null ? go(e) : () => {})).join('') || ui.note(fmt(T.none, { s: readerSido() || '서울' }));
    }
    return h;
  }
  const appDef = { id: 'news', e: '📰', l: T.app, c: '#dc2626', live: 1, render: appView, badge: () => (act.filter(e => big(e) && !rd.has(e.id)).length || '') };
  (G.phoneApps ||= []).push(appDef);
  const openApp = () => G.phone?.().then(p => { p.addApp?.(appDef); p.go('news'); });

  // 매 프레임: 1.5초마다 목록, 띠, 카드, 표지, 정체
  let acc = 0, last = performance.now();
  const loop = () => {
    const t = performance.now(), dt = min(.5, (t - last) / 1e3); last = t; acc += dt;
    closureFrame(t);
    if (acc >= .5) {
      acc = 0; actNow();
      try { ticker(); hereCard(); markTick(); snapTick(); jamTick(); wxSync(); closureTick(); } catch (e) { console.warn('[news]', e.message); }
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  // 다른 시뮬레이션 모듈 소식 받기: __game.economy / governance / population 이 () => Promise<{ on('event', fn) }> 이면 구독
  const guXZ = n => { const g = PU.gus.find(q => q.n === n || q.c === n); return g ? toXZ(g.la, g.lo) : null; };
  const hooked = new Set(), SRC = { economy: '💹', governance: '🏛️' }, SRCN = { economy: '게임 경제 시뮬레이션', governance: '게임 시정 시뮬레이션', population: '게임 인구 시뮬레이션' };
  // 숫자만 늘어놓는 소식은 올리지 않는다(사용자 요청): 인구 사건 수(출생, 혼인, 이사, 고령), 상권 손님 증감 %, 구 진입. 정책처럼 플레이어가 바꾼 일만 남긴다
  const dry = e => e.type === 'crowd' || e.id === 'enter' || /^pop-/.test(e.id || '');
  const hookSrc = () => {
    for (const k in SRC) {
      const f = G[k]; if (hooked.has(k) || !f) continue; hooked.add(k);
      Promise.resolve(typeof f === 'function' ? f() : f).then(s => { const on = e => {
        if (!e?.text || dry(e)) return;
        const p = guXZ(e.guName || e.gu), near = p && hypot(p[0] - P.x, p[1] - P.z) < 3000, minor = /^(shop-|crowd)/.test(e.type || '') && !near;
        api.post({ id: k + ':' + (e.id ?? e.t), e: e.e || SRC[k], n: e.text, b: [SRCN[k], e.guName, e.sector].filter(Boolean).join(', '), x: p?.[0], z: p?.[1], r: 600, minor, dur: 20 * 6e4 });
      };
      // 구독 전에 나온 최근 소식 몇 개는 기록으로만 (띠에 한꺼번에 뜨지 않게)
      for (const e of (s?.events?.() || []).filter(e => !dry(e)).slice(0, 4).reverse()) if (e?.text) api.post({ id: k + ':' + (e.id ?? e.t), e: e.e || SRC[k], n: e.text, b: [SRCN[k], e.guName, e.sector].filter(Boolean).join(', '), minor: 1 });
      s?.on?.('event', on);
    }).catch(() => {});
    }
  };
  setTimeout(hookSrc, 8000); setInterval(hookSrc, 60000);

  const api = {
    get active() { return actNow(); }, today, dayEvents: t => dayEvents(t, J, PU, MK, toXZ, KR), pulse: (t = now()) => pulseAt(PU, t, isRestDay(t)),
    crowd, gather, jamAt, openApp, appDef, now, // now: the news clock (setTime moves it), the winter market in the square follows it too
    // 다른 모듈(경제, 행정, 인구 시뮬레이션 등)이 소식을 올린다. x, z, r, crowd, jam을 주면 세계에도 반영된다
    post(o) {
      if (!o?.n) return null;
      // 같은 소식이 직접 올리기와 구독으로 두 번 오면 1분 안 같은 제목은 한 번만
      if ((dup.get(o.n) || 0) > Date.now() - 6e4) return null; dup.set(o.n, Date.now()); if (dup.size > 200) dup.clear();
      const t = now(), e = { k: 'post', id: o.id || 'post:' + t + ':' + posted.length, e: o.e || '📰', n: String(o.n), b: o.b || '', s: t, t: t + (o.dur || 30 * 6e4), x: o.x, z: o.z, r: o.r || 300, crowd: o.crowd, jam: o.jam, p: o.p || 2, live: 1, minor: o.minor ? 1 : 0 };
      if (e.minor || e.x == null) { if (!sv.seen[e.id]) { sv.seen[e.id] = t; sv.log.unshift({ id: e.id, e: e.e, n: e.n, b: e.b, s: t }); sv.log.length = min(sv.log.length, 30); save(); if (!e.minor && big(e)) brk = e; } }
      else posted.push(e);
      if (posted.length > 40) posted.splice(0, posted.length - 40);
      aT = 0; return e;
    },
    setTime(iso) {
      if (iso == null) { tOff = 0; }
      else { const p = Date.parse(iso + '+09:00'); if (Number.isFinite(p)) tOff = p - Date.now(); }
      dKey = ''; aT = 0;
    },
  };
  G.news = api;
  return api;
}

// 전국 17개 시도 계절,교통,물가,생활 시뮬레이션 단신 (모형 추정, 실존 정치인 이름 없음)
// 각 항목: [분류, 아이콘, 국문 제목, 국문 요약, 영문 제목, 영문 요약]
export const NATIONWIDE_BULLETINS = {
  서울: [
    ['transit', '🚇', '서울 출퇴근 도시철도 혼잡 (시뮬레이션)', '도심과 강남권 환승역 중심으로 출퇴근 시간대 승객이 몰리는 모형 추정입니다.', 'Seoul rush-hour metro crowding (simulation)', 'Model estimate showing peak transfer congestion across central and Gangnam corridors.'],
    ['price', '🛒', '서울 전통시장 제철 장바구니 동향 (시뮬레이션)', '제철 농수산물 출하량에 따라 동네 시장 체감 물가가 소폭 변동하는 모형 추정입니다.', 'Seoul local market seasonal prices (simulation)', 'Model estimate of modest seasonal price shifts at neighborhood markets.'],
  ],
  부산: [
    ['life', '🌊', '부산 해안 산책로 방문객 증가 (시뮬레이션)', '해운대와 광안리 일대 바닷바람이 잦아들며 산책 인파가 늘어난 모형 추정입니다.', 'Busan coastal promenade visitors rise (simulation)', 'Model estimate of busier coastal walks around Haeundae and Gwangalli.'],
    ['transit', '🚆', '부산 도시철도 환승 구간 혼잡 (시뮬레이션)', '서면과 부산역 일대 출퇴근 시간대 이용객이 집중되는 모형 추정입니다.', 'Busan metro interchange busy (simulation)', 'Model estimate of peak passenger volume around Seomyeon and Busan Station.'],
  ],
  대구: [
    ['life', '🏙️', '대구 동성로와 전통시장 저녁 활기 (시뮬레이션)', '저녁 무렵 도심 상권과 서문시장 일대 보행량이 늘어나는 모형 추정입니다.', 'Daegu downtown and market lively (simulation)', 'Model estimate of higher evening foot traffic around Dongseong-ro and Seomun Market.'],
    ['transit', '🚌', '대구 도심 간선도로 통행량 증가 (시뮬레이션)', '출퇴근 시간대 달구벌대로 주요 교차로가 서행하는 모형 추정입니다.', 'Daegu arterial road slowdown (simulation)', 'Model estimate of slower peak-hour speeds along Dalgubeol-daero intersections.'],
  ],
  인천: [
    ['transit', '✈️', '인천 공항철도와 연안 교통 흐름 (시뮬레이션)', '공항 방면 이동과 송도 출퇴근 수요가 겹치는 모형 추정입니다.', 'Incheon airport rail and coastal traffic (simulation)', 'Model estimate of overlapping airport travel and Songdo commuter flows.'],
  ],
  광주: [
    ['life', '🎨', '광주 도심 문화공간 관람객 증가 (시뮬레이션)', '충장로와 문화전당 일대에 주말 나들이객이 모이는 모형 추정입니다.', 'Gwangju cultural district visitors (simulation)', 'Model estimate of weekend visitors gathering around Chungjang-ro and the cultural center.'],
  ],
  대전: [
    ['transit', '🚄', '대전역과 유성 방면 통행량 집중 (시뮬레이션)', '철도 환승객과 연구단지 출퇴근 차량이 겹치는 모형 추정입니다.', 'Daejeon Station and Yuseong corridor busy (simulation)', 'Model estimate of overlapping rail transfers and Yuseong commuter traffic.'],
  ],
  울산: [
    ['life', '🌿', '울산 태화강 산책로 이용객 증가 (시뮬레이션)', '맑은 날 강변 산책과 자전거 이용이 늘어나는 모형 추정입니다.', 'Ulsan Taehwagang trail activity up (simulation)', 'Model estimate of increased riverside walking and cycling on clear days.'],
  ],
  세종: [
    ['transit', '🚌', '세종 간선급행버스 출퇴근 이용 증가 (시뮬레이션)', '청사 일대와 주거지 사이 출퇴근 시간대 배차 수요가 높은 모형 추정입니다.', 'Sejong BRT commuter demand up (simulation)', 'Model estimate of high peak-hour BRT demand between residential areas and offices.'],
  ],
  경기: [
    ['transit', '🚌', '경기 광역버스 출근 시간대 혼잡 (시뮬레이션)', '수도권 주요 신도시에서 서울 방면 광역버스 대기 줄이 길어지는 모형 추정입니다.', 'Gyeonggi express bus morning demand (simulation)', 'Model estimate of longer morning queues on regional commuter bus routes.'],
  ],
  강원: [
    ['life', '⛰️', '강원 동해안과 산간 나들이 차량 증가 (시뮬레이션)', '주말 영동 방면과 강릉, 속초 해안도로 통행량이 늘어나는 모형 추정입니다.', 'Gangwon coastal and mountain visitors (simulation)', 'Model estimate of higher weekend traffic along coastal roads toward Gangneung and Sokcho.'],
  ],
  충북: [
    ['price', '🍎', '충북 지역 농산물 장터 활기 (시뮬레이션)', '제철 과일과 채소 출하가 이어지며 지역 장터가 붐비는 모형 추정입니다.', 'Chungbuk regional produce market active (simulation)', 'Model estimate of brisk seasonal fruit and vegetable trading at local markets.'],
  ],
  충남: [
    ['life', '🌅', '충남 서해안 해변 방문객 증가 (시뮬레이션)', '주말 해 질 녘 서해안 도로와 포구 일대에 방문객이 늘어나는 모형 추정입니다.', 'Chungnam west coast sunset visitors (simulation)', 'Model estimate of more weekend visitors along west coast roads and ports.'],
  ],
  전북: [
    ['life', '🏘️', '전북 전통 골목길 산책객 증가 (시뮬레이션)', '전주 도심 골목과 전통시장 일대 주말 방문객이 늘어난 모형 추정입니다.', 'Jeonbuk traditional alley visitors up (simulation)', 'Model estimate of busy weekend alleys and traditional markets in Jeonju.'],
  ],
  전남: [
    ['price', '🐟', '전남 남해안 수산물 직거래 활기 (시뮬레이션)', '여수와 목포 연안 포구 시장에 제철 수산물이 공급되는 모형 추정입니다.', 'Jeonnam southern coast seafood market active (simulation)', 'Model estimate of steady seasonal seafood supply at Yeosu and Mokpo port markets.'],
  ],
  경북: [
    ['life', '🏛️', '경북 역사 지구 주말 방문객 증가 (시뮬레이션)', '경주와 안동 일대 산책로와 관광 안내 구간이 붐비는 모형 추정입니다.', 'Gyeongbuk heritage district visitors (simulation)', 'Model estimate of busier weekend walking routes in Gyeongju and Andong.'],
  ],
  경남: [
    ['transit', '🌉', '경남 창원, 통영 연안 도로 통행량 증가 (시뮬레이션)', '공단 출퇴근과 해안 나들이 차량이 겹치는 모형 추정입니다.', 'Gyeongnam coastal road traffic up (simulation)', 'Model estimate of overlapping commuter and coastal leisure traffic around Changwon and Tongyeong.'],
  ],
  제주: [
    ['life', '🍊', '제주 공항과 해안도로 이동량 증가 (시뮬레이션)', '제주국제공항 진입로와 해안 순환 구간 통행이 늘어나는 모형 추정입니다.', 'Jeju Airport and coastal road traffic up (simulation)', 'Model estimate of busier traffic on Jeju Airport approaches and coastal loop roads.'],
  ],
};

/** 전국 17개 시도 결정적 시뮬레이션 단신 생성 (서울 편중 없음, 모형 추정 표시) */
export function nationwideBulletins(t, { sido = '' } = {}) {
  const K = kstDay(t);
  const sds = sido && NATIONWIDE_BULLETINS[sido] ? [sido] : Object.keys(NATIONWIDE_BULLETINS);
  const out = [];
  for (const sd of sds) {
    const pool = NATIONWIDE_BULLETINS[sd];
    const row = pool[hs(K.key + ':nb:' + sd) % pool.length];
    out.push({
      id: `nb:${sd}:${K.key}`,
      k: row[0],
      e: row[1],
      n: row[2],
      b: row[3],
      nEn: row[4],
      bEn: row[5],
      sd,
      s: K.t0 + 7 * H,
      t: K.t0 + 22 * H,
      p: 1,
      sim: 1,
      estimated: true,
    });
  }
  return out;
}
