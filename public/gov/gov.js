import { districtContext } from '../ui/district-context.js';
// KO-OP 시정 대시보드 (번들 밖 지연 모듈, JS 가드와 무관)
// 행정 단위(서울시, 25개 구, 동), 공공 서비스 부하, 예산, 정책 실험, 시민 여론을 게임 안에서 보여 준다.
// 데이터: public/data/gov/seoul-gov.json (node research/seoulsim/governance.mjs), public/data/gov/korea-gov.json (governance-korea.mjs)
// 계산: ./gov-model.js (굽기와 같은 코드라 게임 숫자와 문서 숫자가 같다)
// 열기: Shift+I, 구에 처음 들어갈 때 뜨는 구 카드, 모바일 🏛️ 버튼, 휴대폰 앱 목록(__game.phoneApps가 있을 때)
// API: __game.governance = { open(tab, gu), close(), policy(), enacted(), evaluate(p), on('event', fn), events(), at(gu) }
import { SERVICES, SECTORS, GROUPS, DEFAULT_POLICY, LIMITS, evaluate, compare, normPolicy, LOAD_WORD, COMPLAINT } from './gov-model.js';
import { NSERVICES, NSECTORS, NDEFAULT, NLIMITS, evaluateNation, compareNation, normNation, NCOMPLAINT } from './gov-nation.js';

const D = document, KEY = 'seoulworld-rpg.gov.v1';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const num = v => Math.round(v).toLocaleString('ko-KR');
const won = v => { const jo = Math.floor(v / 1e12), eok = Math.round((v % 1e12) / 1e8); return jo ? `${jo}조${eok ? ' ' + eok.toLocaleString('ko-KR') + '억' : ''}원` : `${eok.toLocaleString('ko-KR')}억원`; };
const sgn = (v, d = 1) => (v > 0 ? '+' : v < 0 ? '' : '±') + v.toFixed(d);
const pc = (v, d = 0) => (v * 100).toFixed(d) + '%';
const loadCol = L => L < 0.8 ? '#22c55e' : L < 1.25 ? '#84cc16' : L < 1.8 ? '#f59e0b' : '#ef4444';
const satCol = s => s >= 70 ? '#22c55e' : s >= 60 ? '#84cc16' : s >= 52 ? '#f59e0b' : '#ef4444';
const FAC = { police: f => `경찰서 ${f.police_hq}, 지구대 파출소 ${f.police}`, fire: f => `소방 안전센터 ${f.fire}`, health: f => `병원 ${f.hospital}, 보건소 ${f.health_center}`, school: f => `학교 ${f.school}`, transit: f => `지하철역 ${f.station}`, admin: f => `주민센터 ${f.dong_office}`, library: f => `도서관 ${f.library}` };
const ICON = { police: '👮', fire: '🚒', health: '🏥', school: '🏫', transit: '🚇', admin: '🏢', library: '📚' };
// 가상 시민 목소리 (실존 인물 아님). {g} 구, {w} 시민 집단
const VOICE = {
  commute: ['{g} 사는 {w}입니다. 출근에만 한 시간 가까이 걸려요.', '{g}에서 도심까지 환승이 너무 많아요.'],
  cost: ['요금이 오르니 한 번 탈 것도 걸어가게 돼요. ({g} {w})', '{g} {w}: 세금이 늘어난 만큼 달라진 게 보였으면 해요.'],
  police: ['{g} 골목은 밤에 순찰이 더 있었으면 좋겠어요. ({w})', '{g} {w}: 지구대가 멀어서 불안할 때가 있어요.'],
  fire: ['{g} {w}: 구급차 오는 데 오래 걸린다는 얘기를 들었어요.', '{g}에 안전센터가 하나 더 생기면 좋겠어요. ({w})'],
  health: ['{g} {w}: 큰 병원 가려면 다른 구까지 가야 해요.', '{g}에서 소아과 대기가 너무 길어요. ({w})'],
  school: ['{g} {w}: 교실이 꽉 차서 아이들이 걱정이에요.', '{g} 학교들이 과밀이라는 말이 많아요. ({w})'],
  transit: ['{g} {w}: 출근 시간 지하철에 못 타고 한 대 보내요.', '{g} 버스가 늘 만원이에요. ({w})'],
  admin: ['{g} 주민센터 대기 번호표가 너무 길어요. ({w})', '{g} {w}: 민원 하나에 반나절이 걸렸어요.'],
  library: ['{g} {w}: 공부할 도서관 자리가 늘 없어요.', '{g}에 작은 도서관이 더 있었으면 해요. ({w})'],
  good: ['{g} {w}: 요즘 동네가 살기 편해졌다고 느껴요.', '{g}는 공공시설이 가까워서 좋아요. ({w})'],
};

export async function createGov(G = window.__game) {
  const data = await fetch(new URL('data/gov/seoul-gov.json', D.baseURI)).then(r => r.json());
  const css = D.createElement('link'); css.rel = 'stylesheet'; css.href = new URL('gov/gov.css', D.baseURI).href; D.head.appendChild(css);
  const byName = new Map(data.gus.map((g, i) => [g.name, i]));
  const sv = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
  let enacted = normPolicy(sv.policy || DEFAULT_POLICY), draft = normPolicy(enacted), now = evaluate(data, enacted), log = sv.log || [];
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ policy: enacted, npolicy: nEn, log: log.slice(0, 30), chip: sv.chip })); } catch { /* 저장 불가 환경 */ } };
  // 전국 국정 모형 (시도, 시군구, 중앙정부 예산)
  const K = await fetch(new URL('data/gov/korea-gov.json', D.baseURI)).then(r => r.json());
  let nEn = normNation(sv.npolicy || NDEFAULT), nDraft = normNation(nEn), nNow = evaluateNation(K, nEn);
  const unitName = i => `${K.units[i].short} ${K.units[i].name}`, sShort = n => K.units.find(u => u.sido === n)?.short || n;
  const subs = new Set(), emit = e => { for (const fn of subs) try { fn(e); } catch (err) { console.warn('[gov]', err); } };

  // 창 ------------------------------------------------------------------------------------------------------
  const win = D.createElement('div'); win.id = 'gov-win'; win.className = 'gov-win';
  win.innerHTML = `<div class=gv-hd><b>🏛️ 시정 국정 현황</b><small>가상 행정 시뮬레이션</small><button data-x title="닫기">✕</button></div>
    <div class=gv-tabs>${[['gu', '우리 동네'], ['city', '서울'], ['nation', '전국'], ['lab', '정책 실험실'], ['voice', '여론']].map(([k, l]) => `<button data-t=${k}>${l}</button>`).join('')}</div><div class=gv-body></div>`;
  D.body.appendChild(win);
  const body = win.querySelector('.gv-body');
  let open = false, tab = 'gu', guSel = -1, unitSel = -1, sortBy = 'sat', curGu = -1, curKey = '', sdOpen = '';
  // 플레이어 위치의 구: 위치판(#where, #spd-w)과 같은 구 경계 판정(G.place)을 쓴다 (6차 비평: 500m 격자는 방배동을 동작구로 읽었다).
  // 위치판이 아직 없을 때만 굽힌 500m 격자(data.grid)로 근사
  const playerGu = () => {
    const pl = G?.place?.(); if (pl && pl[1]) return byName.get(pl[1]) ?? -1;
    const p = G?.st?.pos, O = G?.manifest?.origin, R = data.grid; if (!p || !O || !R) return -1;
    const lat = O.lat - p.z / O.kz, lon = O.lon + p.x / O.kx;
    const tx = Math.floor((lon - R.lon0) / R.dlon) - R.tx0, tz = Math.floor((R.lat0 - lat) / R.dlat) - R.tz0;
    if (tx < 0 || tz < 0 || tx >= R.w || tz >= R.h) return -1;
    const ch = R.s.charCodeAt(tz * R.w + tx); return ch === 46 ? -1 : ch - 97;
  };
  // 서울 밖: 가장 가까운 시군구 중심점 (35 km 안)
  const playerUnit = () => {
    const p = G?.st?.pos, O = G?.manifest?.origin; if (!p || !O) return -1;
    const lat = O.lat - p.z / O.kz, lon = O.lon + p.x / O.kx, cl = Math.cos(lat * Math.PI / 180);
    let best = -1, bd = Infinity; K.units.forEach((u, i) => { const d = (u.lat - lat) ** 2 + ((u.lon - lon) * cl) ** 2; if (d < bd) { bd = d; best = i; } });
    return Math.sqrt(bd) * 111 < 35 ? best : -1;
  };
  function show(t = tab, gi, ui) {
    tab = t;
    if (ui !== undefined && ui >= 0) unitSel = ui; else if (gi !== undefined && gi >= 0) { guSel = gi; unitSel = -1; }
    else if (t === 'gu' && !open) { const pg = playerGu(), pu = pg < 0 ? playerUnit() : -1; if (pg >= 0) { guSel = pg; unitSel = -1; } else if (pu >= 0) unitSel = pu; }
    if (guSel < 0) guSel = playerGu() >= 0 ? playerGu() : byName.get('중구');
    open = true; districtContext(win, G); win.classList.add('on'); chip.classList.remove('on'); D.exitPointerLock?.(); render();
  }
  function hide() { open = false; win.classList.remove('on'); }
  win.addEventListener('click', e => {
    const b = e.target.closest('button,[data-g],[data-u],[data-sd]'); if (!b) return;
    if (b.dataset.x !== undefined) return hide();
    if (b.dataset.t) return show(b.dataset.t);
    if (b.dataset.g !== undefined) return show('gu', +b.dataset.g);
    if (b.dataset.u !== undefined) return show('gu', undefined, +b.dataset.u);
    if (b.dataset.sd !== undefined) { sdOpen = sdOpen === b.dataset.sd ? '' : b.dataset.sd; return render(); }
    if (b.dataset.gou !== undefined) { const u = K.units[+b.dataset.gou], O = G.manifest?.origin; if (O && G.teleport) { hide(); (G.safeTeleport || G.teleport)((u.lon - O.lon) * O.kx, -(u.lat - O.lat) * O.kz); } return; }
    if (b.dataset.sort) { sortBy = b.dataset.sort; return render(); }
    if (b.dataset.go !== undefined) return goTo(+b.dataset.go);
    if (b.dataset.act === 'enact') return enact();
    if (b.dataset.act === 'reset') { draft = normPolicy(DEFAULT_POLICY); nDraft = normNation(NDEFAULT); return render(); }
    if (b.dataset.act === 'revert') { draft = normPolicy(enacted); nDraft = normNation(nEn); return render(); }
  });
  win.addEventListener('input', e => {
    const el = e.target, nk = el.dataset.n;
    if (nk) { if (nk.startsWith('s.')) nDraft.share[nk.slice(2)] = +el.value / 100; else nDraft[nk] = +el.value / 100; nDraft = normNation(nDraft); return renderLab(true); }
    const k = el.dataset.p; if (!k) return;
    if (k === 'housing') draft.housing = el.checked ? 1 : 0;
    else if (k.startsWith('s.')) draft.share[k.slice(2)] = +el.value / 100;
    else draft[k] = +el.value / 100;
    draft = normPolicy(draft); renderLab(true);
  });

  function goTo(gi) {
    const g = data.gus[gi], O = G.manifest?.origin; if (!O || !G.teleport) return;
    hide(); (G.safeTeleport || G.teleport)((g.lon - O.lon) * O.kx, -(g.lat - O.lat) * O.kz);
  }
  const bar = (v, max, col) => `<i class=gv-bar><i style="width:${Math.min(100, v / max * 100).toFixed(1)}%;background:${col}"></i></i>`;
  const gauge = s => `<div class=gv-gauge style="--c:${satCol(s)};--p:${s}"><b>${s.toFixed(0)}</b><small>만족도</small></div>`;
  const guBudget = (ev, gi) => {
    // 시 예산을 각 부문 서비스 수요 비중으로 구에 나눈 추정치
    let t = 0;
    for (const [sec] of SECTORS) {
      const ks = SERVICES.map((s, k) => s[2] === sec ? k : -1).filter(k => k >= 0);
      let mine = 0, all = 0; for (const k of ks) for (let i = 0; i < data.gus.length; i++) { const d = data.gus[i].dem.wfh[0][k]; all += d; if (i === gi) mine += d; }
      t += ev.budget.sector[sec] * 0.55 * (all ? mine / all : 0); // 시 예산 중 자치구 단위 사업 비중 55%는 모형 가정
    }
    return t;
  };

  function renderGu() {
    const gi = guSel, g = data.gus[gi], e = now.gus[gi], here = gi === playerGu();
    const income = G?.econ?.gu?.(g.code)?.hhIncomeMonth;
    const dongs = [...g.dongs].sort((a, b) => b[1] - a[1]);
    const rank = [...now.gus].sort((a, b) => b.sat - a.sat).findIndex(x => x.code === g.code) + 1;
    return `<div class=gv-card><div class=gv-row>${gauge(e.sat)}<div class=gv-g1><h3>${esc(g.name)} ${here ? '<span class=gv-here>지금 여기</span>' : ''}</h3>
      ${income ? `<p><span>가구 소득 월 ${manW(income)}만원</span> <small>모형 추정</small></p>` : ''}
      <p>모형 지지율 <b>${pc(e.approval)}</b>, 서울 25개 구 중 만족도 <b>${rank}위</b></p>
      <p>${e.top ? `주요 불만 <b class=gv-bad>${COMPLAINT[e.top]}</b>` : '두드러진 불만 없음'}${e.best ? `, 강점 <b class=gv-good>${COMPLAINT[e.best].replace(/ 부족| 과밀| 혼잡| 인력| 접근| 창구/, '')}</b>` : ''}</p></div></div>
      ${here ? '' : `<button class=gv-btn data-go=${gi}>이 구로 이동</button>`}</div>
      <div class=gv-card><h4>인구 <small>생활인구 2025 평일 평균 (서울 열린데이터광장)</small></h4>
      <div class=gv-kv><span>밤 3시 (거주)</span><b>${num(g.pop.night)}명</b><span>낮 2시 (활동)</span><b>${num(g.pop.day)}명</b><span>낮 밤 비율</span><b>${(g.pop.day / g.pop.night).toFixed(2)}배 ${g.pop.day > g.pop.night * 1.15 ? '업무 중심' : g.pop.day < g.pop.night * 0.9 ? '주거 중심' : '혼합'}</b></div></div>
      <div class=gv-card><h4>공공 서비스 부하 <small>1.0 = 서울 평균, 모형 추정</small></h4>
      ${SERVICES.map(([id, l], k) => { const L = e.load[k]; return `<div class=gv-svc><span>${ICON[id]} ${l}</span>${bar(L, 2.5, loadCol(L))}<b style="color:${loadCol(L)}">${L.toFixed(2)} ${LOAD_WORD(L)}</b><small>${FAC[id](g.fac)}</small></div>`; }).join('')}</div>
      <div class=gv-card><h4>예산 <small>추정 배분</small></h4><div class=gv-kv><span>이 구 몫 (추정)</span><b>${won(guBudget(now, gi))}</b><span>서울시 전체</span><b>${won(now.budget.revenue)}</b></div></div>
      <div class=gv-card><h4>시민 집단별 만족도</h4>${GROUPS.map(([, l], r) => e.groups[r] == null ? '' : `<div class=gv-svc><span>${l}</span>${bar(e.groups[r], 100, satCol(e.groups[r]))}<b>${e.groups[r]}</b><small>${num(g.grp.base[r][0])}명${g.grp.base[r][1] ? `, 통근 ${g.grp.base[r][1]}분` : ''}</small></div>`).join('')}</div>
      <div class=gv-card><h4>행정동 <small>${g.dongs.length}곳, 거주 인구는 합성 인구 추정</small></h4><div class=gv-dongs>${dongs.map(([n, r]) => `<span>${esc(n)} <small>${r ? '약 ' + num(r / 1000) + '천' : ''}</small></span>`).join('')}</div></div>`;
  }

  function mapSvg(metric) {
    const xs = data.gus.map(g => g.lon), ys = data.gus.map(g => g.lat), x0 = Math.min(...xs) - .03, x1 = Math.max(...xs) + .03, y0 = Math.min(...ys) - .025, y1 = Math.max(...ys) + .025;
    const W = 360, H = W * (y1 - y0) / ((x1 - x0) * 0.79), pg = playerGu();
    return `<svg class=gv-map viewBox="0 0 ${W} ${H.toFixed(0)}">${data.gus.map((g, i) => {
      const x = (g.lon - x0) / (x1 - x0) * W, y = (y1 - g.lat) / (y1 - y0) * H, r = 7 + Math.sqrt(g.pop.night) / 70, v = metric(i);
      return `<g data-g=${i}><circle cx=${x.toFixed(1)} cy=${y.toFixed(1)} r=${r.toFixed(1)} fill="${v.c}" ${i === pg ? 'stroke="#fff" stroke-width="3"' : ''}></circle><text x=${x.toFixed(1)} y=${(y + 3).toFixed(1)}>${esc(g.name.replace(/구$/, ''))}</text><title>${esc(g.name)} ${v.t}</title></g>`;
    }).join('')}</svg>`;
  }
  function renderCity() {
    const k = SERVICES.findIndex(s => s[0] === sortBy), val = i => k >= 0 ? now.gus[i].load[k] : sortBy === 'ap' ? now.gus[i].approval : now.gus[i].sat;
    const met = i => k >= 0 ? { c: loadCol(val(i)), t: '부하 ' + val(i).toFixed(2) } : { c: satCol(now.gus[i].sat), t: '만족도 ' + now.gus[i].sat };
    const order = data.gus.map((_, i) => i).sort((a, b) => k >= 0 ? val(b) - val(a) : val(b) - val(a));
    const c = now.city;
    return `<div class=gv-card><div class=gv-row>${gauge(c.sat)}<div class=gv-g1><h3>서울특별시</h3><p>모형 지지율 <b>${pc(c.approval)}</b>, 평균 편도 통근 <b>${c.commuteMin}분</b></p><p>예산 <b>${won(now.budget.revenue)}</b> <small>(2025 예산안 기준)</small></p></div></div></div>
      <div class=gv-chips>${[['sat', '만족도'], ['ap', '모형 지지율'], ...SERVICES.map(([id, l]) => [id, l])].map(([id, l]) => `<button class="${sortBy === id ? 'on' : ''}" data-sort=${id}>${l}</button>`).join('')}</div>
      ${mapSvg(met)}
      <div class=gv-card>${order.map(i => { const e = now.gus[i], v = val(i); return `<div class=gv-svc data-g=${i}><span>${esc(e.name)}</span>${bar(k >= 0 ? v : sortBy === 'ap' ? v * 100 : v, k >= 0 ? 2.5 : 100, k >= 0 ? loadCol(v) : satCol(e.sat))}<b>${k >= 0 ? v.toFixed(2) : sortBy === 'ap' ? pc(v) : v.toFixed(1)}</b><small>${e.top ? COMPLAINT[e.top] : ''}</small></div>`; }).join('')}</div>
      <p class=gv-note>원 크기는 거주 인구, 색은 선택한 지표입니다. 눌러서 구 상세를 봅니다.</p>`;
  }

  // 전국 ---------------------------------------------------------------------------------------------------------
  const NFAC = { police: f => `경찰서 ${f.police_hq}, 지구대 파출소 ${f.police}`, fire: f => `소방서 안전센터 ${f.fire}`, health: f => `병원 ${f.hospital}, 보건소 ${f.health_center}`, school: f => `초중고 ${f.school}`, admin: f => `주민센터 읍면사무소 ${f.dong_office}`, library: f => `도서관 ${f.library}` };
  const unitTransfer = i => { // 지방 이전 재원을 수요(인구 + 면적) 비중으로 나눈 추정치
    let all = 0; const w = u => u.pop + 300 * u.area; for (const u of K.units) all += w(u);
    return nNow.budget.revenue * nNow.budget.localShare * w(K.units[i]) / all;
  };
  function renderUnit(i) {
    const u = K.units[i], e = nNow.units[i], here = i === (playerGu() < 0 ? playerUnit() : -1);
    const rank = [...nNow.units].map((x, j) => [x.sat, j]).sort((a, b) => b[0] - a[0]).findIndex(x => x[1] === i) + 1;
    const sd = nNow.sido.find(x => x.name === u.sido), seoul = u.sido === '서울특별시' ? byName.get(u.name) : undefined;
    return `<div class=gv-card><div class=gv-row>${gauge(e.sat)}<div class=gv-g1><h3>${esc(unitName(i))} ${here ? '<span class=gv-here>지금 여기</span>' : ''}</h3>
      <p>${esc(u.sido)} ${esc(u.type)}, 전국 ${K.units.length}개 시군구 중 만족도 <b>${rank}위</b></p>
      <p>모형 지지율 <b>${pc(e.approval)}</b>${e.top ? `, 주요 불만 <b class=gv-bad>${NCOMPLAINT[e.top]}</b>` : ''}</p></div></div>
      <div class=gv-acts>${here ? '' : `<button class=gv-btn data-gou=${i}>이곳으로 이동</button>`}${seoul !== undefined ? `<button class=gv-btn data-g=${seoul}>서울 상세 모형 보기</button>` : ''}<button class=gv-btn data-sd="${esc(u.sido)}" data-t=nation>${esc(u.short)} 전체 보기</button></div></div>
      <div class=gv-card><h4>인구와 면적 <small>주민등록 2025-10-31</small></h4><div class=gv-kv><span>인구</span><b>${num(u.pop)}명</b><span>면적</span><b>${u.area.toLocaleString('ko-KR')} km²</b><span>인구 밀도</span><b>${num(u.pop / u.area)}명/km²</b>${u.emd ? `<span>읍면동</span><b>${esc(u.emd)}</b>` : ''}<span>${esc(u.short)} 평균 만족도</span><b>${sd ? sd.sat : '-'}</b></div></div>
      <div class=gv-card><h4>공공 서비스 부하 <small>1.0 = 전국 평균, 시설은 가까운 시군구로 근사 배정</small></h4>
      ${NSERVICES.map(([id, l], k) => { const L = e.load[k]; return `<div class=gv-svc><span>${ICON[id]} ${l}</span>${bar(L, 2.5, loadCol(L))}<b style="color:${loadCol(L)}">${L.toFixed(2)} ${LOAD_WORD(L)}</b><small>${NFAC[id](u.fac)}</small></div>`; }).join('')}</div>
      <div class=gv-card><h4>재정 <small>추정</small></h4><div class=gv-kv><span>국비 지방 이전 몫 (추정)</span><b>${won(unitTransfer(i))}</b><span>중앙정부 총지출</span><b>${won(nNow.budget.revenue)}</b></div></div>`;
  }
  function koreaSvg() {
    const W = 360, x0 = 125.9, x1 = 129.7, y0 = 33.1, y1 = 38.65, H = W * (y1 - y0) / ((x1 - x0) * 0.8), pu = playerGu() < 0 ? playerUnit() : -1;
    const P = (la, lo) => [((lo - x0) / (x1 - x0) * W), ((y1 - la) / (y1 - y0) * H)];
    return `<svg class=gv-map viewBox="0 0 ${W} ${H.toFixed(0)}">${K.units.map((u, i) => {
      const lo = u.name === '울릉군' ? 129.55 : u.lon, [x, y] = P(u.lat, lo), r = 1.6 + Math.sqrt(u.pop) / 190, e = nNow.units[i];
      return `<g data-u=${i}><circle cx=${x.toFixed(1)} cy=${y.toFixed(1)} r=${r.toFixed(1)} fill="${satCol(e.sat)}" ${i === pu ? 'stroke="#fff" stroke-width="2"' : ''}></circle><title>${esc(unitName(i))} 만족도 ${e.sat}</title></g>`;
    }).join('')}</svg>`;
  }
  function renderNation() {
    const n = nNow.nation, sorted = [...nNow.sido].sort((a, b) => b.sat - a.sat), bs = nNow.budget.sector;
    return `<div class=gv-card><div class=gv-row>${gauge(n.sat)}<div class=gv-g1><h3>대한민국 <small>가상 국정</small></h3><p>모형 지지율 <b>${pc(n.approval)}</b>, 인구 <b>${num(n.pop / 1e4)}만 명</b></p><p>중앙정부 총지출 <b>${won(nNow.budget.revenue)}</b> <small>(2026 예산 기준)</small></p></div></div></div>
      ${koreaSvg()}<p class=gv-note>점 하나가 시군구 하나입니다. 크기는 인구, 색은 만족도. 눌러서 상세를 봅니다.</p>
      <div class=gv-card><h4>광역자치단체 <small>${nNow.sido.length}곳, 눌러서 시군구 펼치기</small></h4>${sorted.map(sd => {
        const op = sdOpen === sd.name, list = op ? K.units.map((u, i) => [u, i]).filter(([u]) => u.sido === sd.name).sort((a, b) => nNow.units[b[1]].sat - nNow.units[a[1]].sat) : [];
        return `<div class=gv-svc data-sd="${esc(sd.name)}"><span>${op ? '▾' : '▸'} ${esc(sShort(sd.name))}</span>${bar(sd.sat, 100, satCol(sd.sat))}<b>${sd.sat}</b><small>시군구 ${sd.n}곳, ${num(sd.pop / 1e4)}만 명, 지지 ${pc(sd.approval)}</small></div>`
          + list.map(([u, i]) => `<div class="gv-svc gv-sub" data-u=${i}><span>${esc(u.name)}</span>${bar(nNow.units[i].sat, 100, satCol(nNow.units[i].sat))}<b>${nNow.units[i].sat}</b>${nNow.units[i].top ? `<small>${NCOMPLAINT[nNow.units[i].top]}</small>` : ''}</div>`).join('');
      }).join('')}</div>
      <div class=gv-card><h4>중앙정부 분야별 지출 <small>분야 비중은 모형 가정</small></h4>${NSECTORS.map(([id, l]) => `<div class=gv-svc><span>${l}</span>${bar(bs[id], nNow.budget.revenue * 0.4, '#14b8a6')}<b>${won(bs[id])}</b></div>`).join('')}</div>
      <p class=gv-note>${esc(K.note)}<br>${K.sources.map(esc).join('<br>')}</p>`;
  }

  const nslider = (k, l, [lo, hi], v, fmt) => `<label class=gv-sl><span>${l}</span><input type=range data-n=${k} min=${Math.round(lo * 100)} max=${Math.round(hi * 100)} step=1 value=${Math.round(v * 100)}><b data-nv=${k}>${fmt(v)}</b></label>`;
  const slider = (k, l, lo, hi, v, fmt) => `<label class=gv-sl><span>${l}</span><input type=range data-p=${k} min=${lo} max=${hi} step=1 value=${Math.round(v * 100)}><b data-v=${k}>${fmt(v)}</b></label>`;
  function labResult() {
    const c = compare(data, draft), b = c.b;
    const top = [...c.gus].map((g, i) => [g.sat, i]).sort((a, z) => z[0] - a[0]);
    const mx = Math.max(0.5, ...top.map(t => Math.abs(t[0])));
    return `<div class=gv-card><h4>예상 효과 <small>기본 정책 대비</small></h4><div class=gv-kv>
      <span>시민 만족도</span><b class=${c.city.sat >= 0 ? 'gv-good' : 'gv-bad'}>${b.city.sat} (${sgn(c.city.sat)})</b>
      <span>모형 지지율</span><b class=${c.city.approval >= 0 ? 'gv-good' : 'gv-bad'}>${pc(b.city.approval, 1)} (${sgn(c.city.approval * 100)}%p)</b>
      <span>평균 통근</span><b>${b.city.commuteMin}분 (${sgn(c.city.commuteMin)})</b>
      <span>대중교통 이용</span><b>${sgn(c.city.transit * 100)}%</b>
      <span>세입</span><b>${won(b.budget.revenue)} (${c.city.revenue >= 0 ? '+' : '-'}${won(Math.abs(c.city.revenue))})</b>
      <span>운임 수입</span><b>${won(b.budget.fareRevenue)}</b></div></div>
      <div class=gv-card><h4>구별 만족도 변화</h4><div class=gv-delta>${top.map(([d, i]) => `<div data-g=${i}><span>${esc(data.gus[i].name)}</span><i><i style="${d >= 0 ? 'left:50%' : `right:50%`};width:${(Math.abs(d) / mx * 50).toFixed(1)}%;background:${d >= 0 ? '#22c55e' : '#ef4444'}"></i></i><b>${sgn(d)}</b></div>`).join('')}</div></div>
`;
  }
  const isDirty = () => JSON.stringify(draft) !== JSON.stringify(enacted) || JSON.stringify(nDraft) !== JSON.stringify(nEn);
  const labActs = () => { const d = isDirty(); return `<button class="gv-btn gv-pri" data-act=enact ${d ? '' : 'disabled'}>${d ? '이 정책 시행' : '시행 중인 정책'}</button><button class=gv-btn data-act=revert>시행안으로</button><button class=gv-btn data-act=reset>기본값</button>`; };
  const nfmt = { tax: v => sgn(v * 100, 0) + '%', local: v => sgn(v * 100, 0) + '%p', balance: v => pc(v) };
  function labNation() {
    const c = compareNation(K, nDraft), b = c.b, top = [...c.sido].sort((a, z) => z.sat - a.sat), mx = Math.max(0.5, ...top.map(t => Math.abs(t.sat)));
    return `<div class=gv-card><h4>전국 예상 효과 <small>기본 정책 대비</small></h4><div class=gv-kv>
      <span>국민 만족도</span><b class=${c.sat >= 0 ? 'gv-good' : 'gv-bad'}>${b.nation.sat} (${sgn(c.sat)})</b>
      <span>모형 국정 지지율</span><b class=${c.approval >= 0 ? 'gv-good' : 'gv-bad'}>${pc(b.nation.approval, 1)} (${sgn(c.approval * 100)}%p)</b>
      <span>총지출</span><b>${won(b.budget.revenue)} (${c.revenue >= 0 ? '+' : '-'}${won(Math.abs(c.revenue))})</b>
      <span>지방 이전 비중</span><b>${pc(b.budget.localShare)}</b></div></div>
      <div class=gv-card><h4>시도별 만족도 변화</h4><div class=gv-delta>${top.map(sd => `<div data-sd="${esc(sd.name)}" data-t=nation><span>${esc(sShort(sd.name))}</span><i><i style="${sd.sat >= 0 ? 'left:50%' : 'right:50%'};width:${(Math.abs(sd.sat) / mx * 50).toFixed(1)}%;background:${sd.sat >= 0 ? '#22c55e' : '#ef4444'}"></i></i><b>${sgn(sd.sat)}</b></div>`).join('')}</div></div>`;
  }
  function renderLab(partial) {
    const fmt = { wfh: v => pc(v), fare: v => sgn(v * 100, 0) + '%', tax: v => sgn(v * 100, 0) + '%', equity: v => pc(v) };
    if (partial) {
      for (const k of Object.keys(fmt)) { const el = win.querySelector(`[data-v=${k}]`); if (el) el.textContent = fmt[k](draft[k]); }
      for (const [id] of SECTORS) { const el = win.querySelector(`[data-v="s.${id}"]`); if (el) el.textContent = pc(draft.share[id]); }
      for (const k of Object.keys(nfmt)) { const el = win.querySelector(`[data-nv=${k}]`); if (el) el.textContent = nfmt[k](nDraft[k]); }
      for (const [id] of NSECTORS) { const el = win.querySelector(`[data-nv="s.${id}"]`); if (el) el.textContent = pc(nDraft.share[id]); }
      win.querySelector('.gv-res').innerHTML = labResult(); win.querySelector('.gv-nres').innerHTML = labNation(); win.querySelectorAll('.gv-actw').forEach(el => { el.innerHTML = labActs(); }); return;
    }
    return `<h3 class=gv-sec>🏙️ 서울시 정책</h3><p class=gv-note>정책을 바꾸면 서울 시민 약 ${num(now.city.residents / 1e4)}만 명(합성 인구)의 통근, 서비스 부하, 만족도가 다시 계산됩니다. 재택근무와 주택 공급은 시민 이동을 다시 시뮬레이션한 결과를 씁니다.</p>
      <div class=gv-card><h4>생활 정책</h4>
      ${slider('wfh', '🏠 재택근무 권장 (직장인 비율)', LIMITS.wfh[0] * 100, LIMITS.wfh[1] * 100, draft.wfh, fmt.wfh)}
      ${slider('fare', '🚇 대중교통 요금', LIMITS.fare[0] * 100, LIMITS.fare[1] * 100, draft.fare, fmt.fare)}
      <label class=gv-ck><input type=checkbox data-p=housing ${draft.housing ? 'checked' : ''}><span>🏘️ 직주근접 주택 공급 <small>${data.scen.housing.gus.map(c => data.gus.find(g => g.code === c)?.name).join(', ')} 주택 ${Math.round((data.scen.housing.mul - 1) * 100)}% 증가</small></span></label></div>
      <div class=gv-card><h4>재정</h4>
      ${slider('tax', '💰 지방세율', LIMITS.tax[0] * 100, LIMITS.tax[1] * 100, draft.tax, fmt.tax)}
      ${slider('equity', '⚖️ 취약 지역 우선 배분', 0, 100, draft.equity, fmt.equity)}
      ${SECTORS.map(([id, l]) => `<label class=gv-sl><span>${l} 예산 비중</span><input type=range data-p="s.${id}" min=5 max=45 step=1 value=${Math.round(draft.share[id] * 100)}><b data-v="s.${id}">${pc(draft.share[id])}</b></label>`).join('')}</div>
      <div class=gv-res>${labResult()}</div>
      <div class="gv-acts gv-actw">${labActs()}</div>
      <h3 class=gv-sec>🇰🇷 중앙정부 정책</h3>
      <p class=gv-note>전국 ${K.units.length}개 시군구의 공공 서비스 부하와 주민 만족도가 다시 계산됩니다. 기준 총지출은 2026년 예산 727.9조원입니다.</p>
      <div class=gv-card><h4>세입과 배분</h4>
      ${nslider('tax', '💰 국세 세율', NLIMITS.tax, nDraft.tax, nfmt.tax)}
      ${nslider('local', '🏛️ 지방 이전 비중 (교부세, 보조금)', NLIMITS.local, nDraft.local, nfmt.local)}
      ${nslider('balance', '⚖️ 균형발전 배분 (부족한 지역 우선)', NLIMITS.balance, nDraft.balance, nfmt.balance)}</div>
      <div class=gv-card><h4>분야별 지출 비중</h4>${NSECTORS.map(([id, l]) => `<label class=gv-sl><span>${l}</span><input type=range data-n="s.${id}" min=1 max=45 step=1 value=${Math.round(nDraft.share[id] * 100)}><b data-nv="s.${id}">${pc(nDraft.share[id])}</b></label>`).join('')}</div>
      <div class=gv-nres>${labNation()}</div>
      <div class="gv-acts gv-actw">${labActs()}</div>
      ${log.length ? `<div class=gv-card><h4>시행 기록</h4>${log.slice(0, 6).map(x => `<p class=gv-log><small>${esc(x.d)}</small> ${esc(x.t)}</p>`).join('')}</div>` : ''}`;
  }

  function voices() {
    const out = [], hs = s => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
    const sorted = [...now.gus].map((g, i) => [g.sat, i]).sort((a, b) => a[0] - b[0]);
    for (const [, i] of [...sorted.slice(0, 4), ...sorted.slice(-2)]) {
      const e = now.gus[i], key = e.sat >= 66 || !e.top ? 'good' : e.top, h = hs(e.name + key + JSON.stringify(enacted));
      const valid = GROUPS.map((x, r) => [x, r]).filter(([, r]) => e.groups[r] != null && r !== 2);
      const [[, w]] = valid[h % valid.length], vs = VOICE[key], k0 = (h >>> 8) % vs.length, tpl = out.some(o => o[3] === key + k0) ? vs[(k0 + 1) % vs.length] : vs[k0];
      out.push([e.name, tpl.replace('{g}', e.name).replace('{w}', w), key === 'good', key + vs.indexOf(tpl)]);
    }
    return out;
  }
  function renderVoice() {
    const c = now.city, cnt = {};
    for (const g of now.gus) if (g.top) cnt[g.top] = (cnt[g.top] || 0) + 1;
    const comp = Object.entries(cnt).sort((a, b) => b[1] - a[1]);
    return `<div class=gv-card><h4>시민 집단별 만족도 <small>서울 전체</small></h4>${GROUPS.map(([, l], r) => c.groups[r] == null ? '' : `<div class=gv-svc><span>${l}</span>${bar(c.groups[r], 100, satCol(c.groups[r]))}<b>${c.groups[r]}</b></div>`).join('')}</div>
      <div class=gv-card><h4>구별 최대 불만</h4>${comp.map(([k, n]) => `<div class=gv-svc><span>${COMPLAINT[k]}</span>${bar(n, 25, '#f59e0b')}<b>${n}개 구</b></div>`).join('')}</div>
      <div class=gv-card><h4>시민 목소리 <small>가상 시민, 모형 결과로 만든 문장</small></h4>${voices().map(([g, t, ok]) => `<p class="gv-q ${ok ? 'ok' : ''}">${esc(t)}</p>`).join('')}</div>
      <div class=gv-card><h4>이 대시보드에 대해</h4><p class=gv-note>${esc(data.note)}</p><p class=gv-note>${data.sources.map(esc).join('<br>')}</p>
      <label class=gv-ck><input type=checkbox data-chip ${sv.chip === 0 ? '' : 'checked'}><span>구 경계를 넘으면 알림 칩 보기</span></label></div>`;
  }
  function render() {
    win.querySelectorAll('[data-t]').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
    body.innerHTML = tab === 'gu' ? (unitSel >= 0 ? renderUnit(unitSel) : renderGu()) : tab === 'city' ? renderCity() : tab === 'nation' ? renderNation() : tab === 'lab' ? renderLab() : renderVoice();
    const ck = body.querySelector('[data-chip]'); if (ck) ck.onchange = () => { sv.chip = ck.checked ? 1 : 0; save(); };
  }

  function describe(a, b) {
    const t = [];
    if (a.wfh !== b.wfh) t.push(`재택근무 권장 ${pc(b.wfh)}`);
    if (a.fare !== b.fare) t.push(`대중교통 요금 ${sgn(b.fare * 100, 0)}%`);
    if (a.tax !== b.tax) t.push(`지방세율 ${sgn(b.tax * 100, 0)}%`);
    if (a.housing !== b.housing) t.push(b.housing ? '직주근접 주택 공급 착수' : '주택 공급 계획 철회');
    if (a.equity !== b.equity) t.push(`취약 지역 우선 배분 ${pc(b.equity)}`);
    if (SECTORS.some(([id]) => Math.abs(a.share[id] - b.share[id]) > 0.004)) t.push('부문별 예산 조정');
    return t.join(', ') || '정책 유지';
  }
  function describeN(a, b) {
    const t = [];
    if (a.tax !== b.tax) t.push(`국세 세율 ${sgn(b.tax * 100, 0)}%`);
    if (a.local !== b.local) t.push(`지방 이전 비중 ${sgn(b.local * 100, 0)}%p`);
    if (a.balance !== b.balance) t.push(`균형발전 배분 ${pc(b.balance)}`);
    if (NSECTORS.some(([id]) => Math.abs(a.share[id] - b.share[id]) > 0.004)) t.push('분야별 지출 조정');
    return t.join(', ');
  }
  function enact() {
    const stamp = (d => `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`)(new Date());
    if (JSON.stringify(draft) !== JSON.stringify(enacted)) {
      const before = now, prev = enacted; enacted = normPolicy(draft); now = evaluate(data, enacted);
      const text = describe(prev, enacted), delta = +(now.city.sat - before.city.sat).toFixed(2);
      log.unshift({ d: stamp, t: `서울시: ${text} (만족도 ${sgn(delta)})` });
      emit({ id: 'policy', t: Date.now(), level: 'seoul', text: `서울시 새 정책 시행: ${text}`, policy: enacted, sat: now.city.sat, approval: now.city.approval, delta });
      G.news?.post?.({ e: '🏛️', n: `시정 소식: ${text}`, b: `시뮬레이션 예상 시민 만족도 ${now.city.sat} (${sgn(delta)}), 모형 지지율 ${pc(now.city.approval)}. 가상 시정입니다.` });
      (G.toast || toast)(`🏛️ 서울시 정책 시행: ${text}`);
    }
    if (JSON.stringify(nDraft) !== JSON.stringify(nEn)) {
      const before = nNow, prev = nEn; nEn = normNation(nDraft); nNow = evaluateNation(K, nEn);
      const text = describeN(prev, nEn), delta = +(nNow.nation.sat - before.nation.sat).toFixed(2);
      log.unshift({ d: stamp, t: `중앙정부: ${text} (국민 만족도 ${sgn(delta)})` });
      emit({ id: 'policy', t: Date.now(), level: 'nation', text: `정부 새 정책 시행: ${text}`, policy: nEn, sat: nNow.nation.sat, approval: nNow.nation.approval, delta });
      G.news?.post?.({ e: '🇰🇷', n: `국정 소식: ${text}`, b: `시뮬레이션 예상 국민 만족도 ${nNow.nation.sat} (${sgn(delta)}), 모형 국정 지지율 ${pc(nNow.nation.approval)}. 가상 국정입니다.` });
      (G.toast || toast)(`🇰🇷 정부 정책 시행: ${text}`);
    }
    save(); render();
  }

  // 구 카드 ------------------------------------------------------------------------------------------------------
  // 6차 (사용자: 없애기보다 잘 정리): 구 알림 칩, 📊 구 소득 알림, '새 자치구 발견'을 카드 하나로. 이번 세션에 그 구에 처음 들어갈 때 한 번,
  // Only the discovery and its reward are transient. Statistics live in the district view.
  const chip = D.createElement('button'); chip.id = 'gov-chip'; chip.type = 'button'; chip.className = 'gov-chip'; D.body.appendChild(chip);
  chip.setAttribute('aria-label', '지금 있는 지역 현황 열기'); // 23차 비평: 빈 칩에 접근 가능한 이름이 없었다. 글이 있으면 그 글 뒤에 덧붙여 읽힌다 (title)
  chip.title = '지금 있는 지역 현황 열기';
  let chipT = 0, card = null; const seen = new Set(), disc = new Map();
  chip.onclick = () => { chip.classList.remove('on'); card = null; chip.blur(); curGu >= 0 ? show('gu', curGu) : show('gu', undefined, playerUnit()); };
  function toast(t) { chip.innerHTML = esc(t); chip.classList.add('on'); clearTimeout(chipT); chipT = setTimeout(() => chip.classList.remove('on'), 4000); }
  const slotBusy = () => { const b = D.body.classList; return b.contains('ui-modal') || b.contains('photo-mode') || !!D.querySelector('#toast[style*="opacity: 1"], #god-wake, #god-q') || (b.contains('mb-port') && !!D.querySelector('#ui-coach.open')); };
  const manW = v => Math.round(v / 1e4).toLocaleString('ko-KR');
  function makeCard(key, name) {
    const d = disc.get(name); disc.delete(name);
    return { key, name, t: performance.now(), vis: 0, d: !!d, html: `<b>${esc(name)} ›</b>${d ? `<em>${esc(d)}</em>` : ''}` };
  }
  // 알림 칸이 빌 때까지 기다렸다가(30초, 발견 보상이 붙은 카드는 버리지 않음) 보이는 시간만 센다
  setInterval(() => {
    if (!card) return;
    const t = performance.now();
    if (!chip.classList.contains('on')) {
      if (!card.d && card.key !== curKey) { card = null; return; } // 19차: 기다리는 사이 다른 곳(부산)으로 옮겼으면 앞 구 카드('Jongno-gu ›')는 버린다
      if (slotBusy() || open) { if (!card.d && t - card.t > 3e4) card = null; return; }
      chip.innerHTML = card.html; chip.classList.add('on'); card.last = t; return;
    }
    if (!slotBusy() && chip.checkVisibility?.({ visibilityProperty: true }) !== false) card.vis += Math.min(t - card.last, 1500); // 화면이 멈췄던 사이는 보인 시간으로 치지 않는다
    card.last = t;
    if (card.vis > 4500 || open) { chip.classList.remove('on'); card = null; }
  }, 250);
  // quests.js: 새 자치구 발견 보상을 그 구의 카드에 붙인다. 카드를 이미 보였으면 false (그때는 알림 줄로)
  const district = (name, txt, full) => { if (card?.name === name) { if (!card.d) { card.d = true; card.html = card.html.replace('</b>', `</b><em>${esc(txt)}</em>`); if (chip.classList.contains('on')) chip.innerHTML = card.html; } return true; } if (seen.has(name) || sv.chip === 0) return false; disc.set(name, txt); setTimeout(() => { if (disc.get(name) === txt) { disc.delete(name); G?.toast?.(full); } }, 1e4); return true; }; // 10초 안에 그 구 카드가 안 나오면 알림 줄로
  function onGu(gi) {
    const prev = curGu, wasOut = curKey === 'g'; curGu = gi; if (gi < 0 || prev === gi) return; curKey = 'g' + gi;
    emit({ id: 'enter', t: Date.now(), text: `${data.gus[gi].name} 진입`, guName: data.gus[gi].name });
    if (open && tab === 'gu' && guSel === prev) { guSel = gi; render(); }
    const nm = data.gus[gi].name, first = prev < 0 && !wasOut;
    if (seen.has(nm) || sv.chip === 0 || (first && !disc.has(nm))) { seen.add(nm); return; } // 시작한 구는 환영 알림이 있어 건너뜀 (발견 보상이 있으면 보임)
    seen.add(nm); card = makeCard('g' + gi, nm);
  }
  // 서울 밖 시군구: 처음 들어갈 때 한 번
  function onUnit(ui) {
    const key = 'u' + ui; if (ui < 0 || key === curKey) return; const first = !curKey; curKey = key;
    const u = K.units[ui];
    emit({ id: 'enter', t: Date.now(), text: `${unitName(ui)} 진입`, guName: u.name, sido: u.sido });
    if (open && tab === 'gu' && unitSel >= 0) { unitSel = ui; render(); }
    if (first || sv.chip === 0 || seen.has(key)) return;
    seen.add(key); card = makeCard(key, unitName(ui));
  }
  setInterval(() => { if (!G?.st?.pos) return; const g = playerGu(); if (g >= 0) { curKey = curKey && curKey[0] === 'u' ? 'g' : curKey; onGu(g); } else { curGu = -1; onUnit(playerUnit()); } }, 1500);

  // 입력과 다른 UI 연결 ---------------------------------------------------------------------------------------------
  addEventListener('keydown', e => {
    if (D.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(D.activeElement.tagName) && D.activeElement.type !== 'range' && D.activeElement.type !== 'checkbox') return;
    if (e.code === 'KeyI' && e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) open ? hide() : show(); }
    else if (open && e.code === 'Escape') { e.stopImmediatePropagation(); hide(); }
  }, true);
  G.ensureUi?.().then(u => { u.addBusy?.(() => open); u.addHelp?.('🏛️ 시정 국정 대시보드', [['서울 구, 전국 시군구 만족도, 공공 서비스, 정책 실험', 'Shift+I'], ['구 경계 알림 칩 누르기', '그 지역 상세']]); }, () => {});
  const mb = D.createElement('button'); mb.id = 'mb-gov'; mb.className = 'mb-ext'; mb.textContent = '🏛️'; mb.title = '시정'; mb.style.display = D.body.classList.contains('mb-touch') ? '' : 'none';
  mb.onclick = () => (open ? hide() : show()); D.body.appendChild(mb);
  // 휴대폰 앱: 지금 있는 구 요약과 대시보드 열기 (phone.js 의 G.phoneApps 계약)
  const app = { id: 'gov', e: '🏛️', l: '시정', c: '#0f766e', render: ui => {
    const gi = playerGu(), e = gi >= 0 ? now.gus[gi] : null, c = now.city, op = t => () => { ui.close?.(); show(t, gi); };
    const rating = e ? e.sat.toFixed(0) : c.sat;
    return ui.card(`🏛️ ${e ? esc(e.name) : '서울특별시'}`, `<strong class=gov-rating>${rating} / 100</strong><meter min=0 max=100 value=${rating}></meter>` + ui.m(e ? `만족도 ${e.sat.toFixed(0)}, 모형 지지율 ${pc(e.approval)}${e.top ? `, 주요 불만 ${COMPLAINT[e.top]}` : ''}` : `만족도 ${c.sat}, 모형 지지율 ${pc(c.approval)}`))
      + ui.card('서울 전체', ui.m(`만족도 ${c.sat}, 모형 지지율 ${pc(c.approval)}, 평균 통근 ${c.commuteMin}분`))
      + ui.btn('📊 우리 구 대시보드', op('gu'), 'g') + ui.btn('🧪 정책 실험실', op('lab'), 'k') + ui.btn('🗺️ 서울 25개 구 비교', op('city'), 'k')
      + ui.note('가상 시정 시뮬레이션입니다. 컴퓨터에서는 Shift+I 로도 엽니다.');
  } };
  (G.phoneApps ||= []).push(app); // 휴대폰이 처음 열릴 때 읽는다
  if (D.querySelector('.ph-hb')) G.phone?.().then(p => p.addApp?.(app), () => {}); // 이미 열린 적 있으면 바로 붙인다

  const api = {
    district, open: show, close: hide, get isOpen() { return open; }, policy: () => normPolicy(enacted), enacted: () => now,
    nationPolicy: () => normNation(nEn), nation: () => nNow, korea: K, evaluateNation: p => evaluateNation(K, p),
    evaluate: p => evaluate(data, p), compare: p => compare(data, p), data,
    at: name => { const i = byName.get(name); return i === undefined ? null : { ...now.gus[i], pop: data.gus[i].pop, fac: data.gus[i].fac }; },
    on: (ev, fn) => { if (ev === 'event') subs.add(fn); return () => subs.delete(fn); }, events: () => log.slice(),
  };
  if (G) G.governance = api;
  return api;
}

if (typeof window !== 'undefined' && !window.__koopGovStarted) { window.__koopGovStarted = 1; createGov(window.__game).catch(e => console.warn('[gov] 시정 대시보드를 불러오지 못했습니다', e)); }
