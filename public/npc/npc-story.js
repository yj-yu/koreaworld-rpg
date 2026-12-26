// 시민 자기 이야기: 길에서 만난 시민이 자기 하루, 일, 동네, 가족, 요즘 일을 들려준다.
// 말의 재료는 그 시민의 시뮬레이션 상태뿐이다: 일과표(plan), 집과 일터(anchors, sim.home/work), 업종과 추정 월급(sim.industry/wageMan),
// 가구(family_type), 아는 사람(ties), 오늘 만난 사람(met), 근처 게임 속 소식(__game.news.active), 집 칸의 동네 사정(__game.social.near). 없는 사실은 문장째 빠진다.
// 정치, 선거, 정책 찬반은 말하지 않고 자기 일상으로 돌린다. 문장 모음은 public/data/npc/stories.json.
// 메인 번들 밖 모듈이라 JS 예산에 들지 않는다. npc-ui.js가 불러 쓰고, 노드 테스트(tests/npc-story.mjs)도 그대로 쓴다.
import { HOMEMAKER, RETIRED, SEEKING, STUDENT, UNEMPLOYED } from '../lib/kr-occupation.js';
const RL = 'wtcrhsn'; // citizen-sim ROLE 순서: 직장인, 학생, 어린이, 은퇴, 가사, 가게, 야간. j: 55세 아래 일이 없는 사람(구직), 23차 비평
const JO = { 이에요: '예요', 이야: '야', 을: '를', 이랑: '랑', 이: '가', 은: '는', 으로: '로' };
const hs = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const bat = s => { const q = String(s).charCodeAt(String(s).length - 1) - 0xAC00; return q >= 0 && q < 11172 ? q % 28 !== 0 : /[013678]$/.test(s); };
const R = Math.PI / 180;
// 역할 글자: 생활 시뮬 시민은 sim.role, 이름 있는 시민은 나이와 직업으로
// 23차 비평: 27세 무직이 '은퇴하고 나니', 구직 중인 사람이 '일이 잘 풀려서'. 55세 아래 일이 없는 사람은 구직(j)
// 거리의 시민은 구직 중이라고 적힌 사람만 일자리 이야기를 한다. '무직'은 그냥 쉬는 사람이 더 많다(2025년 11월 쉬었음 254만, 실업자 66만 명)
export function storyRole(n) {
  const oc = String(n.occupation || ''), a = +n.age || 35;
  if (n.sim && n.sim.role != null) { const r = RL[n.sim.role] || 'w'; return r === 'r' && a < 55 ? 'j' : r === 'h' ? (SEEKING.test(oc) && a < 55 ? 'j' : SEEKING.test(oc) || UNEMPLOYED.test(oc) ? 'u' : r) : r; }
  if (a < 13) return 'c';
  if (a < 20 || STUDENT.test(oc)) return 't';
  if (RETIRED.test(oc)) return 'r';
  if (HOMEMAKER.test(oc)) return 'h';
  // 55세 아래 일이 없는 사람은 구직 문장(j), 그 위는 직업이나 은퇴를 단정할 수 없어 공통 이야기만 고른다.
  if (UNEMPLOYED.test(oc) || SEEKING.test(oc)) return a < 55 ? 'j' : 'u';
  return 'x';
}

// 고른 문장 묶음 사이는 빈칸 둘: 화면에서는 한 칸으로 보이고, 영어 화면(i18n.js tr)은 묶음마다 따로 옮긴다 (22차 비평)
export const SEP = '  ';
const km = (a, b) => { const x = (b.lon - a.lon) * R * Math.cos((a.lat + b.lat) * R / 2), y = (b.lat - a.lat) * R; return Math.hypot(x, y) * 6371; };

export function create(J, o = {}) {
  const re = J.order.map(k => [k, RegExp(J.re[k], 'i')]), polRe = re[0][1], said = new Map();
  const G = () => o.game?.() || globalThis.window?.__game, now = () => (o.now ? o.now() : 12);
  const day = () => { const d = new Date(Date.now() + 9 * 3600e3); return d.getUTCFullYear() * 1e4 + d.getUTCMonth() * 100 + d.getUTCDate(); };
  // 한국어 시각: 아침 7시 반, 오후 6시
  const tK = h => {
    h = ((h % 24) + 24) % 24; const H = Math.floor(h), m = Math.round((h - H) * 60) >= 30 ? ' 반' : '';
    return `${H < 5 ? '새벽' : H < 11 ? '아침' : H < 13 ? '낮' : H < 18 ? '오후' : H < 22 ? '저녁' : '밤'} ${H % 12 || 12}시${m}`;
  };
  const fill = (s, v) => s.replace(/\{(\w+)(?:\|([^}]*))?\}/g, (_, k, j) => { const x = String(v[k] ?? ''); return j ? x + (bat(x) ? j : JO[j] ?? j) : x; });
  const has = (s, v) => [...s.matchAll(/\{(\w+)/g)].every(m => v[m[1]] != null && v[m[1]] !== '');

  // '전직 바텐더, 현재 구직중' -> '바텐더' (구직 문장 한 줄에 통째로 넣는다. 쉼표로 나뉘면 영어 화면이 조각마다 옮겨 'former Bartender, Being a now..')
  const pjOf = oc => String(oc || '').match(/^전직\s*([^,]+?)\s*,\s*(?:현재|지금은)?\s*구직\s*중?$/)?.[1] || null;
  // 가구 크기와 '누구랑 산다' 말: 시뮬 시민은 'N인 가구', 이름 있는 시민은 '어머니와 동거', '배우자,자녀와 거주' 같은 글
  const fsz = n => { const t = String(n.family_type || ''), m = t.match(/(\d)인/); return /혼자|1인/.test(t) ? 1 : /부부|^배우자와/.test(t) ? 2 : m ? +m[1] : t ? 3 : 1; };
  const hhOf = (n, fz) => { const w = String(n.family_type || '').match(/^([가-힣,\s]+?)(와|과)\s*(거주|동거)/); return fz <= 2 || /\d인/.test(n.family_type) ? J.hh[Math.min(5, fz) - 1] : w ? w[1].replace(/,\s*/g, ', ') + '랑 같이' : '식구들이랑 같이'; };

  // 오늘 지난 일과: 일하는 날은 아침 출근, 일한 시간(점심 등 짧은 외출은 묶음), 그 뒤 일과. 아니면 마지막 두 줄.
  function doneOf(plan, h, w0, w1) {
    const past = plan.filter(r => r[1] <= h + .01 && r[0] >= 4);
    if (w0 == null || w0 > h) return past.slice(-2);
    const out = plan.find(r => r[2] === 'commute_transit' && r[0] >= 4 && r[1] <= w0 + .01), e = Math.min(w1, h);
    return [...(out ? [out] : []), [w0, e, 'work_focus'], ...past.filter(r => r[0] >= w1 - .01)].filter(r => r[1] <= h + .01).slice(-3);
  }
  // The schedule uses one activity key for all meals. Use the same
  // thresholds as the citizen drawer, including the previous and next meal.
  const meal = (key,h) => key !== 'lunch_local' ? key :
    h < 10 ? 'breakfast_local' : h >= 16 ? 'dinner_local' : key;
  // 시민 한 사람의 이야기 재료 (지금 시각 h, 대화 상황 c: activity, weather)
  function facts(n, c = {}) {
    const s = n.sim || {}, an = n.anchors || {}, h = c.todHour ?? now(), plan = (n.plan || []).filter(r => r[2] !== 'home_rest'), rl = storyRole(n), kid = rl === 'c' || rl === 't';
    const wk = plan.filter(r => r[2] === 'work_focus'), w0 = wk[0]?.[0], w1 = wk[wk.length - 1]?.[1];
    const hm = an.home, wp = an.work, d = hm && wp && !s.nsim && s.work !== '' ? km(hm, wp) : null;
    const fz = fsz(n), ties = n.ties || [], tie = k => ties.find(t => t[1] === k)?.[0];
    const met = Object.entries(n.met || {}).sort((a, b) => b[1] - a[1])[0];
    const cur = plan.find(r => h >= r[0] && h < r[1]);
    const v = {
      n: n.displayName, a: n.age, o: n.occupation, rl, kid, fz, ft: n.family_type,
      // 25차 비평: 'I live in Suwon-si apartment complex', 'Bupyeong-gu alley'. 집 이름 틀의 집 꼴(아파트 단지, 골목)은 떼고 동네 평가(ht)로 쓴다
      hd: s.home || String(hm?.label || n.districtShort || '').replace(/\s*(집|동네)$/, '').replace(/\s*\d+층.*$|\s+(?:아파트|빌라|주택|오피스텔|원룸|다세대|연립)\S*(?:\s*단지)?$|\s+(?:골목|주택가)$/, ''), wkd: s.work || null, k: wp?.label,
      ht: /아파트/.test(hm?.label || '') ? 'apt' : /오피스텔|원룸/.test(hm?.label || '') ? 'studio' : /골목|주택|빌라|다세대|연립/.test(hm?.label || '') ? 'alley' : null,
      wgu: s.work ? s.work.split(' ')[0] : null, ind: s.industry || null, wage: s.wageMan || null,
      w0: w0 != null ? tK(w0) : null, w1: w1 != null ? tK(w1) : null,
      km: d != null && d >= 1.2 ? (d < 10 ? d.toFixed(1) : Math.round(d)) : null, near: d != null && d < 1.2,
      mode: d == null ? null : J.mode[d < 1.2 ? 0 : d < 5 ? 1 : 2],
      hh: hhOf(n, fz), ...favOf(an), hb: o.hobby?.(n), pj: pjOf(n.occupation),
      fam: tie('fam'), cow: tie('cow'), nb: tie('nb'), sch: tie('sch'), met: met?.[0], mc: met?.[1] > 1 ? met[1] : null,
      act: meal(c.activity, cur && cur[2] === c.activity ? cur[0] : h), wx: c.weather, h,
      done: doneOf(plan, h, w0, w1), cur, nx: plan.find(r => r[0] > h + .01),
      ev: evNear(n), lab: labOf(n, hm, rl, fz, kid, d),
    };
    return v;
  }
  // 자주 가는 곳: 집에서 1 km 안이면 '동네' 단골(l), 더 멀면 거리를 붙여 말한다(lf, lkm). 23차 비평: '근처'라던 곳이 2 ~ 3 km
  function favOf(an) {
    const L = an.leisure, hm = an.home; if (!L?.label) return {};
    const d = hm && L.lat != null && hm.lat != null ? km(hm, L) : 0;
    return d <= 1 ? { l: L.label } : { lf: L.label, lkm: d < 10 ? d.toFixed(1) : String(Math.round(d)) };
  }
  // 어린 자녀를 키울 만한 사람: 24차 비평, 아버지와 둘이 사는 22세 구직자가 '어린이집 들어가기가 하늘의 별 따기'.
  //   식구 셋 이상이고 28 ~ 49세, 가구 글이 있으면 자녀가 적혀 있어야 한다 (시뮬 'N인 가구'는 나이로만 추정)
  const young = (n, fz, kid) => { const a = +n.age || 0, t = String(n.family_type || ''); return !kid && fz >= 3 && n.marital_status !== '미혼' && a >= 28 && a < 50 && (!t || /\d인/.test(t) || /자녀|아이/.test(t)); };
  // 우리 동네 사정: 사회문제 실험실(__game.social.near)이 계산한 집 칸의 사실에서 하나 (없으면 null)
  function labOf(n, hm, rl, fz, kid, d) {
    let L; try { L = hm?.lat != null ? G()?.social?.near?.(hm.lat, hm.lon) : null; } catch { L = null; } if (!L) return null;
    const old = rl === 'r' || rl === 'h' && +n.age >= 65; // 살림하는 어르신도 무더위 쉼터 이야기를 한다
    const k = L.floodLow >= 30 ? 'flood' : old && L.heatUncovered > 0 ? 'heat' : old && L.heatUncovered === 0 ? 'heatOk'
      : young(n, fz, kid) && L.publicSeatsPerChild != null && L.publicSeatsPerChild < 0.3 ? 'care' : (rl === 'w' || rl === 'n') && d != null && d > 12 ? 'commute' : null;
    return k ? { k, L } : null;
  }
  // 근처(2.5km) 게임 속 소식 하나: 축제, 장날, 정체, 명절, 날씨. 사고와 정책 소식은 고르지 않는다.
  //   23차 비평: 신림과 강남 시민이 모두 '명동 성탄 거리'. 시민 자리를 모르면 집 자리(o.xz)로 재고, 위치가 있는 소식은 가까운 것부터
  function evNear(n) {
    let L; try { L = G()?.news?.active; } catch { L = null; } if (!L?.length) return null;
    const hm = n.anchors?.home, a = o.findAg?.(n.uuid) || (hm?.lat != null && o.xz ? (([x, z]) => ({ x, z }))(o.xz(hm.lat, hm.lon)) : null), ok = { fest: 1, mkt: 1, jam: 1, hol: 1, wx: 1 };
    const dist = e => (e.x == null ? 0 : a ? Math.hypot(e.x - a.x, e.z - a.z) : Infinity);
    const e = L.filter(e => ok[e.k] && dist(e) < Math.max(2500, e.k === 'wx' ? e.r || 0 : 0)).sort((p, q) => (q.p || 0) - (p.p || 0) || dist(p) - dist(q))[0];
    return e ? { k: e.k, n: String(e.n).replace(/['"<>]/g, '').slice(0, 30) } : null;
  }

  // 같은 시민에게 최근 한 말은 피해서 고르기 (시민, 날짜, 순번으로 결정적)
  function pick(n, arr, v, key) {
    const ok = arr.map(s => { const m = s.match(/^([a-zN0-9]+)\|/); return m ? [m[1], s.slice(m[0].length)] : ['', s]; })
      .filter(([t, s]) => (!t || (/^f\d$/.test(t) ? (t === 'f3' ? v.fz >= 3 : +t[1] === v.fz) && !v.kid : (!/[a-z]/.test(t.replace('N', '')) || t.includes(v.rl)) && (!t.includes('N') || v.near))) && has(s, v)).map(x => x[1]);
    if (!ok.length) return '';
    const rc = said.get(n.uuid) || [], fr = ok.filter(s => !rc.includes(s)), L = fr.length ? fr : ok;
    const s = L[hs(n.uuid + key + day() + rc.length) % L.length];
    rc.push(s); rc.length > 16 && rc.shift(); said.set(n.uuid, rc);
    return fill(s, v);
  }
  const P = lv => J[lv === 'L0' ? 'c' : 'p'];

  // 오늘 하루: 지난 일과 두 줄, 지금, 다음 일정
  function day1(n, v, B) {
    const ak = r => (r[2] === 'work_focus' && v.kid ? 'school' : r[2] === 'commute_transit' && r[0] >= 14 ? (v.kid ? 'school_home' : 'commute_home') : meal(r[2],r[0])), out = [];
    for (const r of v.done) { const a = B.past[ak(r)]; a && out.push(pick(n, a, { ...v, h: tK(r[0]), h0: tK(r[0]), h1: tK(r[1]) }, 'p' + r[0])); }
    out.splice(0, Math.max(0, out.length - 3));
    if (!out.length) out.push(pick(n, B.none, v, 'none'));
    const ca = v.act === 'work_focus' && v.kid ? 'school' : v.act, na = B.now[ca];
    na && out.push(pick(n, na, v, 'now'));
    const x = v.nx;
    if (x) out.push(pick(n, x[2] === 'commute_transit' && x[0] >= 14 ? B.nextHome : B.next, { ...v, h: tK(x[0]), x: B.xk[x[2] === 'work_focus' && v.kid ? 'school' : meal(x[2],x[0])] }, 'nx'));
    const w = /rain/.test(v.wx) ? 'rain' : /snow/.test(v.wx) ? 'snow' : /haze|dust/.test(v.wx) ? 'haze' : '';
    w && out.push(pick(n, B.wx[w], v, 'wx'));
    return [pick(n, B.dayOpen, v, 'op').trim(), ...out.filter(Boolean).slice(0, 4)].filter(Boolean).join(SEP);
  }
  function recent(n, v, B) {
    const out = [], ps = o.psy?.(n);
    if (ps && SAL.test(ps.t.sit)) out.push(mind(n, v, B, ps));
    if (v.ev && B.ev[v.ev.k]) out.push(pick(n, B.ev[v.ev.k], { ...v, ev: v.ev.n }, 'ev'));
    if (v.lab && B.lab?.[v.lab.k]) out.push(pick(n, B.lab[v.lab.k], v, 'lab'));
    // 24차 비평: 소식 한 줄 뒤에 '별일은 없어요'가 붙었다. 앞에 할 말이 있으면 '별일 없다' 문장은 빼고 고른다
    const told = out.filter(Boolean).length;
    out.push(pick(n, told ? B.recent.filter(s => !/별일/.test(s)) : B.recent, v, 'rc'));
    return out.filter(Boolean).slice(0, 2).join(SEP);
  }
  // 마음: 마음 모형(o.psy, public/npc/psyche.js)의 오늘 상황 한 줄 + 정이나 눈치 색깔 한 줄. 모형이 없으면 평범한 한 줄
  const SAL = /^(lonely|relief|st_|busy|low)/;
  function mind(n, v, B, s) {
    const M = B.mind; if (!M) return '';
    if (!s) return pick(n, M.ok, v, 'mo');
    const x = { ...v, free: s.p.free }, t = s.t, out = [pick(n, s.r.friend ? M.friend : M[t.sit] || M.ok, x, 'm' + t.sit)];
    if (s.p.jeong >= 62 && !/^(st_|lonely)/.test(t.sit)) out.push(pick(n, M.jeong, x, 'mj'));
    else if (s.p.nunchi >= 64 && t.sit === 'st_work') out.push(pick(n, M.nunchi, x, 'mn'));
    return out.filter(Boolean).join(SEP);
  }
  // 25차 비평: '이 동네 살기 어때요?'에 사는 곳과 좋아하는 곳만 말하고 동네가 어떤지는 0/6. 아는 사실에서 동네 평가 한 줄:
  //   동네 사정(lab: 침수, 무더위쉼터, 어린이집), 집 꼴(아파트 단지, 골목, 원룸), 일터 거리, 가까운 단골 자리, 없으면 무난하다는 말
  function area(n, v, B) {
    const A = B.area; if (!A) return '';
    const ks = [v.lab && A[v.lab.k] && v.lab.k, v.ht, v.near && 'near', v.km != null && +v.km > 12 && 'far', v.l && 'fav'].filter(k => k && A[k]);
    const k = ks.length ? ks[hs(n.uuid + 'area' + day()) % ks.length] : 'any';
    return pick(n, A[k], v, 'ar' + k) || pick(n, A.any, v, 'ar');
  }
  // 두 문장: 같은 말로 시작하는 문장(혼자 살아요, 혼자 사니까)은 겹치니 하나만
  const two = (n, v, arr, k) => { const a = pick(n, arr, v, k + 1), w = a.split(' ')[0], b = pick(n, arr.filter(x => fill(x.replace(/^[a-zN0-9]+\|/, ''), v).split(' ')[0] !== w), v, k + 2); return [a, b].filter(Boolean).join(SEP); };

  // 22차 비평: '오늘 어땠어요?'에 일정표를 읽듯 답했다('Right now: ...', 'Next on my list: ...'). 짧은 답(brief)은 사실 하나에 한두 문장,
  //   같은 사람에게 되물으면 다음 사실로 넘어간다: 지난 일 + 마음, 지금 하는 일 + 다음 일, 날씨나 동네 소식. 사는 얘기는 일 한 줄 + 집이나 식구 한 줄
  const turn = new Map();
  function brief(n, c, topic, lv) {
    const B = P(lv), v = facts(n, c), key = n.uuid + topic, i = turn.get(key) || 0; turn.set(key, i + 1);
    const ak = r => (r[2] === 'work_focus' && v.kid ? 'school' : r[2] === 'commute_transit' && r[0] >= 14 ? (v.kid ? 'school_home' : 'commute_home') : meal(r[2], r[0]));
    const ps = o.psy?.(n), feel = () => (ps ? mind(n, v, B, ps).split(SEP)[0] : '') || (B.feel ? pick(n, B.feel, v, 'bf') : '');
    const last = v.done.at(-1), ca = v.act === 'work_focus' && v.kid ? 'school' : v.act, x = v.nx;
    const nowL = () => B.now[ca] ? pick(n, B.now[ca], v, 'bnow') : '';
    const nextL = () => x ? pick(n, x[2] === 'commute_transit' && x[0] >= 14 ? B.nextHome : B.next, { ...v, h: tK(x[0]), x: B.xk[x[2] === 'work_focus' && v.kid ? 'school' : meal(x[2], x[0])] }, 'bnx') : '';
    const ways = topic === 'all' ? [
      () => [pick(n, B.job, v, 'baj'), pick(n, B.home, v, 'bah')],
      () => [pick(n, B.fam, v, 'baf'), feel()],
      () => [pick(n, B.job, v, 'baj2'), pick(n, B.recent, v, 'bar')],
    ] : [
      () => last && B.past[ak(last)] ? [pick(n, B.past[ak(last)], { ...v, h: tK(last[0]), h0: tK(last[0]), h1: tK(last[1]) }, 'bp'), feel()] : null,
      () => [nowL(), nextL()],
      () => { const w = /rain/.test(v.wx) ? 'rain' : /snow/.test(v.wx) ? 'snow' : /haze|dust/.test(v.wx) ? 'haze' : ''; return [w ? pick(n, B.wx[w], v, 'bwx') : v.ev && B.ev[v.ev.k] ? pick(n, B.ev[v.ev.k], { ...v, ev: v.ev.n }, 'bev') : pick(n, B.recent, v, 'brc'), feel()]; },
    ];
    for (let k = 0; k < ways.length; k++) { const r = ways[(i + k) % ways.length](); const t = r && r.filter(Boolean); if (t?.length) return t.slice(0, 2).join(SEP); }
    return '';
  }

  /** 주제(topic)에 맞는 자기 이야기. lv: 말투 등급(L0 반말, 그 밖은 해요체) */
  function tell(n, c, topic, lv) {
    const B = P(lv), v = facts(n, c);
    let s = '';
    if (topic === 'pol') s = pick(n, B.pol, v, 'pol');
    else if (topic === 'day') s = day1(n, v, B);
    else if (topic === 'job') s = (v.rl === 'u' ? pick(n, B.job, v, 'j1') : two(n, v, B.job, 'j')) || /* 일하지 않는 처지는 한 줄 (두 줄이면 '일 안 해요'를 되풀이) */ pick(n, B.job, { ...v, rl: 'u' }, 'ju'); // 25차: 일 질문에 'Nothing much' 대신 일하지 않는 처지
    else if (topic === 'home') s = [pick(n, B.home, v, 'h1'), area(n, v, B)].filter(Boolean).join(SEP);
    else if (topic === 'fam') s = two(n, v, B.fam, 'f');
    else if (topic === 'recent') s = recent(n, v, B);
    else if (topic === 'mind') s = mind(n, v, B, o.psy?.(n));
    else {
      const side = hs(n.uuid + day()) % 3;
      s = [pick(n, B.job, v, 'aj'), day1(n, v, B), side === 0 ? pick(n, B.fam, v, 'af') : side === 1 ? recent(n, v, B) : pick(n, B.home, v, 'ah'), side !== 1 && o.psy ? mind(n, v, B, o.psy(n)) : ''].filter(Boolean).join(SEP);
    }
    if (!s) s = pick(n, B.recent, v, 'fb');
    if (topic !== 'pol' && hs(n.uuid + s) % 3 === 0) s += SEP + pick(n, B.tail, v, 't');
    return s.trim();
  }

  /** 브라우저 AI용 사실 목록(프롬프트에 그대로 넣는다). 지어내지 말라는 규칙과 정치 금지 규칙이 함께 간다. */
  function factText(n, c) {
    const v = facts(n, c), F = J.facts, L = [];
    const add = (k, x) => { const t = F[k]; t && has(t, x) && L.push(fill(t, x)); };
    add('head', v); add('home', v); add('work', v); add('hours', v); add('wage', v);
    add('done', { done: v.done.map(r => tK(r[0]) + ' ' + (o.ak?.(meal(r[2],r[0])) || meal(r[2],r[0]))).join(', ') });
    add('now', { now: o.ak?.(v.act) || v.act });
    v.nx && add('next', { nx: tK(v.nx[0]) + ' ' + (o.ak?.(meal(v.nx[2],v.nx[0])) || meal(v.nx[2],v.nx[0])) });
    add('ties', { ties: (n.ties || []).slice(0, 3).map(([m, k]) => m + '(' + (o.tie?.(k) || k) + ')').join(', ') });
    add('met', v); v.ev && add('ev', { ev: v.ev.n });
    if (v.lab) { const x = v.lab.L; add('lab', { lab: [x.floodLow >= 30 ? `폭우 때 침수 위험 지대 (칸의 ${x.floodLow}%)` : '', x.heatUncovered > 0 ? `걸어서 10분 안 무더위쉼터 없는 홀몸 어르신 ${x.heatUncovered}명` : '', x.publicSeatsPerChild != null ? `아이 1명당 국공립 어린이집 자리 ${x.publicSeatsPerChild}` : '', x.commuteMin ? `동네 직장인 출근 평균 ${x.commuteMin}분` : ''].filter(Boolean).join(', ') }); }
    const ps = o.psy?.(n); ps && J.sitT && add('mind', { mind: `${ps.t.emoji} ${J.sitT[ps.r.friend ? 'relief' : ps.t.sit] || ''}, 삶의 만족 ${ps.p.ls}/10` });
    L.push(F.rule);
    return L.join('; ');
  }

  const intent = t => { const u = String(t || '').trim(); return u ? re.find(([, r]) => r.test(u))?.[0] || null : null; };
  // 마음 문장 하나(npc-ui가 말벗이 되었을 때 덧붙인다)
  const say = (n, k, lv, c = {}) => { const M = P(lv).mind; return M?.[k] ? pick(n, M[k], facts(n, c), 'k' + k) : ''; };
  return { intent, tell, brief, facts, factText, say, pol: t => polRe.test(String(t || '')), tK };
}
