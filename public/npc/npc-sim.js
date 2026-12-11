// 거리의 시민을 생활 시뮬레이션 속 사람으로 (번들 밖 모듈, src/npc/index.js가 불러온다).
// public/npc/citizen-sim.js의 도시 인구 모형(집, 직장이나 학교, 하루 일과)을 브라우저에서 6만 명 규모로 만들고,
// 지금 이 청크 밖에 나와 있는 사람만 골라 군중 자리에 세운다. 한 모형 시민은 실제 약 150명을 대표하므로
// 같은 일과(집, 직장, 출발 시각)를 가진 여러 사람으로 펼친다(대표 시민 확장). 이름, 나이, 가구는 시드에서 결정적이다.
// 그래서 같은 시각 같은 거리에 다시 오면 같은 사람이 같은 이유로 걷고 있다. 나이, 성별, 이름 분포는 추정치다.
import { createPopulation, decodeCapacity, stateAt, queryLocal, groupOf, ACT, ROLE, NO_CHUNK } from './citizen-sim.js';

// 성씨 비율: 2015 인구주택총조사 성씨 통계의 상위 성씨 근사(%), 나머지는 기타 성씨로 고르게
const SUR = [['김', 21.5], ['이', 14.7], ['박', 8.4], ['최', 4.7], ['정', 4.3], ['강', 2.4], ['조', 2.1], ['윤', 2.1], ['장', 2.0], ['임', 1.7], ['한', 1.5], ['오', 1.5], ['서', 1.5], ['신', 1.4], ['권', 1.4], ['황', 1.4], ['안', 1.3], ['송', 1.3], ['전', 1.1], ['홍', 1.1], ['유', 1.1], ['고', 0.9], ['문', 0.9], ['양', 0.9], ['손', 0.9], ['배', 0.8], ['백', 0.8], ['허', 0.6], ['남', 0.5], ['노', 0.5], ['심', 0.5], ['하', 0.5], ['곽', 0.4], ['성', 0.4], ['차', 0.4], ['주', 0.4], ['우', 0.4], ['구', 0.4], ['민', 0.3], ['류', 0.3], ['나', 0.3], ['진', 0.3], ['지', 0.3], ['엄', 0.3], ['채', 0.3], ['원', 0.3], ['천', 0.3], ['방', 0.2], ['공', 0.2], ['현', 0.2]];
const G1 = { m: '민서지현도준영성동재우승태진상정건시예하주', f: '지서민수은하유예채소다혜나윤가현미영아수' };
const G2 = { m: '준호민우현진훈석수빈혁성원재완규영환기철', f: '연윤아은진희영서빈린원경정숙미지현주나수' };
const JOB = ['회사원', '학생', '어린이', '은퇴', '가사', '자영업', '야간 근무'];
const AGE = [[24, 62], [13, 24], [6, 12], [65, 88], [30, 72], [32, 68], [25, 58]];
const HH = [[1, 40.5], [2, 26.5], [3, 18.5], [4, 11.8], [5, 2.7]]; // 2025 센서스 서울 가구원수 비율(%)
const FT = ['1인 가구', '부부 가구', '3인 가구', '4인 가구', '5인 이상 가구'];
// 일과 활동 → 게임 활동 키(templates.json ib, ui.ak)
const ACTK = ['home_rest', 'work_focus', 'commute_transit', 'errand_shop', 'work_focus'];

const mix = (a, b) => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35); h ^= h >>> 15; return Math.imul(h, 0x27d4eb2f) >>> 0; };
const wpick = (arr, u) => { let t = 0; for (const x of arr) t += x[1]; let r = u * t; for (const x of arr) if ((r -= x[1]) < 0) return x[0]; return arr[arr.length - 1][0]; };
const fmtH = h => { const m = Math.round(h * 60) % 1440; return `${(m / 60) | 0}시${m % 60 ? ' ' + (m % 60) + '분' : ''}`; };

export function create(capBuf, o = {}) {
  const cap = decodeCapacity(capBuf), P = createPopulation(cap, { count: o.count || 60000, seed: 2026 }), dongs = o.dongs || [];
  const chunkLL = c => o.toLL((cap.tx[c] + 0.5) * 500, (cap.tz[c] + 0.5) * 500, 5);
  const dongMemo = new Map(), dongOf = c => {
    if (dongMemo.has(c)) return dongMemo.get(c);
    const [la, lo] = chunkLL(c); let best = null, bd = 1e9;
    for (const d of dongs) { const q = (d.lat - la) ** 2 + ((d.lon - lo) * 0.79) ** 2; if (q < bd) { bd = q; best = d; } }
    dongMemo.set(c, best); return best;
  };
  let key = '', byChunk = new Map(), day = 0;
  const seg = new Float32Array(70), st = [0, 0, 0, 0];

  // 주변 청크 목록(tx, tz)의 지금 밖에 보이는 사람을 한 번에 평가한다(이동 220m 또는 30분마다)
  function prep(tiles, hour, weekend) {
    const d = new Date(); day = Math.floor((d - new Date(d.getFullYear(), 0, 1)) / 864e5);
    const ch = tiles.map(([x, z]) => P.idx.get(x + ',' + z)).filter(c => c !== undefined), k = ch.join(',') + '|' + Math.floor(hour * 2) + (weekend ? 'w' : '');
    if (k === key) return; key = k; byChunk = new Map();
    const q = queryLocal(P, ch, day, weekend, hour, { sampleMax: 4096 });
    for (const s of q.sample) (byChunk.get(s.chunk) || byChunk.set(s.chunk, []).get(s.chunk)).push(s);
    for (const l of byChunk.values()) l.sort((a, b) => a.i - b.i);
  }

  // 일과를 게임 계획 행으로: [시작, 끝, 활동, 앵커, 속도, 실내, 이유] (routines.json과 같은 형식)
  function planOf(i, weekend) {
    const rows = [];
    for (let t = 0; t < 24; t += 0.5) {
      const a = stateAt(P, i, day, weekend, t + 0.25, seg, st)[0], ak = ACTK[a], last = rows[rows.length - 1];
      if (last && last[2] === ak) { last[1] = t + 0.5; continue; }
      rows.push([t, t + 0.5, ak, a === ACT.HOME ? 'home' : a === ACT.OUT ? 'leisure' : a === ACT.TRANSIT ? 'shelter' : 'work', a === ACT.TRANSIT ? 1.3 : 1, a === ACT.HOME || a === ACT.WORK || a === ACT.SCHOOL ? 1 : 0, ak]);
    }
    return rows;
  }

  /**
   * 군중 자리 s에 설 사람. voice: 같은 동네의 실제 페르소나(대화 말투, 취향만 빌린다). pool: 구 페르소나 목록.
   * 반환: { npc, grp, act } 또는 null(모형 시민이 없으면 기존 군중 그대로)
   */
  function who(tx, tz, s, hour, weekend, pool) {
    const c = P.idx.get(tx + ',' + tz), list = c !== undefined && byChunk.get(c);
    if (!list || !list.length) return null;
    const a = list[s % list.length], k = Math.floor(s / list.length), i = a.i, id = i * 64 + k, r = mix(id, 2026);
    const ro = P.role[i], [a0, a1] = AGE[ro], age = a0 + (r % (a1 - a0 + 1)), sx = (r >>> 9) & 1, sex = sx ? '여자' : '남자';
    const g1 = G1[sx ? 'f' : 'm'], g2 = G2[sx ? 'f' : 'm'], name = wpick(SUR, ((r >>> 11) % 1e4) / 1e4) + g1[(r >>> 3) % g1.length] + g2[(r >>> 17) % g2.length];
    const hsz = age < 20 ? 3 + ((r >>> 5) & 1) : wpick(HH, ((r >>> 13) % 1e3) / 1e3), home = P.home[i], work = P.work[i];
    const hd = dongOf(home), wd = work !== NO_CHUNK && dongOf(work), [hla, hlo] = chunkLL(home), [wla, wlo] = work !== NO_CHUNK ? chunkLL(work) : [hla, hlo];
    const same = (pool || []).filter(p => p.sex === sex), v = (same.length ? same : pool || [])[(r >>> 4) % Math.max(1, (same.length ? same : pool || []).length)] || {};
    const plan = planOf(i, weekend), job = JOB[ro], hl = `${hd?.gu || ''} ${hd?.name || ''}`.trim();
    const kid = ro === ROLE.CHILD || ro === ROLE.STUDENT, wks = plan.filter(p => p[2] === 'work_focus' && p[0] < (kid ? 17 : 20)), w0 = wks[0]?.[0], w1 = wks[wks.length - 1]?.[1], out = plan.find(p => p[0] > 4 && p[2] === 'commute_transit');
    const story = kid
      ? `${name} ${job}${ro === ROLE.CHILD ? '는' : '은'} ${hl}에 사는 ${age}살입니다.${wks.length ? ` ${fmtH(w0)}부터 ${fmtH(w1)}까지 ${wd?.name || '동네'} 학교에 다닙니다.` : ''}`
      : `${name} 씨는 ${hl}에 사는 ${age}세 ${job}입니다.${wks.length ? ` ${out ? fmtH(out[0]) + '에 집을 나서 ' : ''}${wd?.name || '근처'}에서 ${fmtH(w0)}부터 ${fmtH(w1)}까지 일합니다.` : ' 낮에는 주로 동네에서 지냅니다.'}`;
    const npc = Object.assign({}, v, {
      uuid: 'sim:' + id, displayName: name, age, sex, occupation: job, districtShort: hd?.gu || v.districtShort, family_type: FT[Math.min(4, hsz - 1)],
      persona: story, plan, rel: [], sim: { agent: i, replica: k, role: ro, home: hl, work: wd ? `${wd.gu} ${wd.name}` : '', estimated: true },
      anchors: { ...(v.anchors || {}), home: { lat: hla, lon: hlo, label: `${hl} 집` }, work: { lat: wla, lon: wlo, label: wd ? `${wd.name} ${ro === ROLE.STUDENT || ro === ROLE.CHILD ? '학교' : '일터'}` : `${hl} 동네` } },
    });
    // 화면 아키타입(templates.json ar)은 나이와 성별로: 아동, 청년, 사무(남성 현장직은 kr-worker), 노년
    const grp = groupOf(P, i), f = sx === 1;
    const ar = age < 13 ? (f ? 'kr-child-girl' : 'kr-child-boy') : age < 30 ? (f ? 'kr-youth-f' : 'kr-youth-m') : age >= 65 ? (f ? 'kr-senior-f' : 'kr-senior-m') : !f && grp === 2 ? 'kr-worker' : f ? 'kr-office-f' : 'kr-office-m';
    return { npc, grp, ar, act: a.act === ACT.TRANSIT ? 'commute_transit' : hour > 11.3 && hour < 13.7 && P.work[i] !== NO_CHUNK ? 'lunch_local' : 'errand_shop' };
  }
  return { prep, who, P, estimated: true };
}
