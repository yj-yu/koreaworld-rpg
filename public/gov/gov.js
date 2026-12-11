// KO-OP 시정 대시보드 (번들 밖 지연 모듈, JS 가드와 무관)
// 행정 단위(서울시, 25개 구, 동), 공공 서비스 부하, 예산, 정책 실험, 시민 여론을 게임 안에서 보여 준다.
// 데이터: public/data/gov/seoul-gov.json (node research/seoulsim/governance.mjs 로 굽는다)
// 계산: ./gov-model.js (굽기와 같은 코드라 게임 숫자와 문서 숫자가 같다)
// 열기: Shift+I, 구 경계를 넘을 때 뜨는 알림 칩, 모바일 🏛️ 버튼, 휴대폰 앱 목록(__game.phoneApps가 있을 때)
// API: __game.governance = { open(tab, gu), close(), policy(), enacted(), evaluate(p), on('event', fn), events(), at(gu) }
import { SERVICES, SECTORS, GROUPS, DEFAULT_POLICY, LIMITS, evaluate, compare, normPolicy, LOAD_WORD, COMPLAINT } from './gov-model.js';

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
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ policy: enacted, log: log.slice(0, 30), chip: sv.chip })); } catch { /* 저장 불가 환경 */ } };
  const subs = new Set(), emit = e => { for (const fn of subs) try { fn(e); } catch (err) { console.warn('[gov]', err); } };

  // 창 ------------------------------------------------------------------------------------------------------
  const win = D.createElement('div'); win.id = 'gov-win'; win.className = 'gov-win';
  win.innerHTML = `<div class=gv-hd><b>🏛️ 서울 시정 현황</b><small>가상 시정 시뮬레이션</small><button data-x title="닫기">✕</button></div>
    <div class=gv-tabs>${[['gu', '우리 구'], ['city', '서울 전체'], ['lab', '정책 실험실'], ['voice', '여론']].map(([k, l]) => `<button data-t=${k}>${l}</button>`).join('')}</div><div class=gv-body></div>`;
  D.body.appendChild(win);
  const body = win.querySelector('.gv-body');
  let open = false, tab = 'gu', guSel = -1, sortBy = 'sat', curGu = -1;
  // 플레이어 위치의 구: 굽힌 500m 격자(data.grid)로 찾는다 (경계 근처는 칸 단위 근사)
  const playerGu = () => {
    const p = G?.st?.pos, O = G?.manifest?.origin, R = data.grid; if (!p || !O || !R) return -1;
    const lat = O.lat - p.z / O.kz, lon = O.lon + p.x / O.kx;
    const tx = Math.floor((lon - R.lon0) / R.dlon) - R.tx0, tz = Math.floor((R.lat0 - lat) / R.dlat) - R.tz0;
    if (tx < 0 || tz < 0 || tx >= R.w || tz >= R.h) return -1;
    const ch = R.s.charCodeAt(tz * R.w + tx); return ch === 46 ? -1 : ch - 97;
  };
  function show(t = tab, gi) {
    tab = t; if (gi !== undefined && gi >= 0) guSel = gi; if (guSel < 0) guSel = playerGu() >= 0 ? playerGu() : byName.get('중구');
    open = true; win.classList.add('on'); chip.classList.remove('on'); D.exitPointerLock?.(); render();
  }
  function hide() { open = false; win.classList.remove('on'); }
  win.addEventListener('click', e => {
    const b = e.target.closest('button,[data-g]'); if (!b) return;
    if (b.dataset.x !== undefined) return hide();
    if (b.dataset.t) return show(b.dataset.t);
    if (b.dataset.g !== undefined) return show('gu', +b.dataset.g);
    if (b.dataset.sort) { sortBy = b.dataset.sort; return render(); }
    if (b.dataset.go !== undefined) return goTo(+b.dataset.go);
    if (b.dataset.act === 'enact') return enact();
    if (b.dataset.act === 'reset') { draft = normPolicy(DEFAULT_POLICY); return render(); }
    if (b.dataset.act === 'revert') { draft = normPolicy(enacted); return render(); }
  });
  win.addEventListener('input', e => {
    const el = e.target, k = el.dataset.p; if (!k) return;
    if (k === 'housing') draft.housing = el.checked ? 1 : 0;
    else if (k.startsWith('s.')) draft.share[k.slice(2)] = +el.value / 100;
    else draft[k] = +el.value / 100;
    draft = normPolicy(draft); renderLab(true);
  });

  function goTo(gi) {
    const g = data.gus[gi], O = G.manifest?.origin; if (!O || !G.teleport) return;
    hide(); G.teleport((g.lon - O.lon) * O.kx, -(g.lat - O.lat) * O.kz);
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
    const dongs = [...g.dongs].sort((a, b) => b[1] - a[1]);
    const rank = [...now.gus].sort((a, b) => b.sat - a.sat).findIndex(x => x.code === g.code) + 1;
    return `<div class=gv-card><div class=gv-row>${gauge(e.sat)}<div class=gv-g1><h3>${esc(g.name)} ${here ? '<span class=gv-here>지금 여기</span>' : ''}</h3>
      <p>지지율 <b>${pc(e.approval)}</b>, 서울 25개 구 중 만족도 <b>${rank}위</b></p>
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
    return `<div class=gv-card><div class=gv-row>${gauge(c.sat)}<div class=gv-g1><h3>서울특별시</h3><p>지지율 <b>${pc(c.approval)}</b>, 평균 편도 통근 <b>${c.commuteMin}분</b></p><p>예산 <b>${won(now.budget.revenue)}</b> <small>(2025 예산안 기준)</small></p></div></div></div>
      <div class=gv-chips>${[['sat', '만족도'], ['ap', '지지율'], ...SERVICES.map(([id, l]) => [id, l])].map(([id, l]) => `<button class="${sortBy === id ? 'on' : ''}" data-sort=${id}>${l}</button>`).join('')}</div>
      ${mapSvg(met)}
      <div class=gv-card>${order.map(i => { const e = now.gus[i], v = val(i); return `<div class=gv-svc data-g=${i}><span>${esc(e.name)}</span>${bar(k >= 0 ? v : sortBy === 'ap' ? v * 100 : v, k >= 0 ? 2.5 : 100, k >= 0 ? loadCol(v) : satCol(e.sat))}<b>${k >= 0 ? v.toFixed(2) : sortBy === 'ap' ? pc(v) : v.toFixed(1)}</b><small>${e.top ? COMPLAINT[e.top] : ''}</small></div>`; }).join('')}</div>
      <p class=gv-note>원 크기는 거주 인구, 색은 선택한 지표입니다. 눌러서 구 상세를 봅니다.</p>`;
  }

  const slider = (k, l, lo, hi, v, fmt) => `<label class=gv-sl><span>${l}</span><input type=range data-p=${k} min=${lo} max=${hi} step=1 value=${Math.round(v * 100)}><b data-v=${k}>${fmt(v)}</b></label>`;
  function labResult() {
    const c = compare(data, draft), b = c.b, dirty = JSON.stringify(draft) !== JSON.stringify(enacted);
    const top = [...c.gus].map((g, i) => [g.sat, i]).sort((a, z) => z[0] - a[0]);
    const mx = Math.max(0.5, ...top.map(t => Math.abs(t[0])));
    return `<div class=gv-card><h4>예상 효과 <small>기본 정책 대비</small></h4><div class=gv-kv>
      <span>시민 만족도</span><b class=${c.city.sat >= 0 ? 'gv-good' : 'gv-bad'}>${b.city.sat} (${sgn(c.city.sat)})</b>
      <span>지지율</span><b class=${c.city.approval >= 0 ? 'gv-good' : 'gv-bad'}>${pc(b.city.approval, 1)} (${sgn(c.city.approval * 100)}%p)</b>
      <span>평균 통근</span><b>${b.city.commuteMin}분 (${sgn(c.city.commuteMin)})</b>
      <span>대중교통 이용</span><b>${sgn(c.city.transit * 100)}%</b>
      <span>세입</span><b>${won(b.budget.revenue)} (${c.city.revenue >= 0 ? '+' : '-'}${won(Math.abs(c.city.revenue))})</b>
      <span>운임 수입</span><b>${won(b.budget.fareRevenue)}</b></div></div>
      <div class=gv-card><h4>구별 만족도 변화</h4><div class=gv-delta>${top.map(([d, i]) => `<div data-g=${i}><span>${esc(data.gus[i].name)}</span><i><i style="${d >= 0 ? 'left:50%' : `right:50%`};width:${(Math.abs(d) / mx * 50).toFixed(1)}%;background:${d >= 0 ? '#22c55e' : '#ef4444'}"></i></i><b>${sgn(d)}</b></div>`).join('')}</div></div>
      <div class=gv-acts><button class="gv-btn gv-pri" data-act=enact ${dirty ? '' : 'disabled'}>${dirty ? '이 정책 시행' : '시행 중인 정책'}</button><button class=gv-btn data-act=revert>시행안으로</button><button class=gv-btn data-act=reset>기본값</button></div>`;
  }
  function renderLab(partial) {
    const fmt = { wfh: v => pc(v), fare: v => sgn(v * 100, 0) + '%', tax: v => sgn(v * 100, 0) + '%', equity: v => pc(v) };
    if (partial) {
      for (const k of Object.keys(fmt)) { const el = win.querySelector(`[data-v=${k}]`); if (el) el.textContent = fmt[k](draft[k]); }
      for (const [id] of SECTORS) { const el = win.querySelector(`[data-v="s.${id}"]`); if (el) el.textContent = pc(draft.share[id]); }
      win.querySelector('.gv-res').innerHTML = labResult(); return;
    }
    return `<p class=gv-note>정책을 바꾸면 서울 시민 약 ${num(now.city.residents / 1e4)}만 명(합성 인구)의 통근, 서비스 부하, 만족도가 다시 계산됩니다. 재택근무와 주택 공급은 시민 이동을 다시 시뮬레이션한 결과를 씁니다.</p>
      <div class=gv-card><h4>생활 정책</h4>
      ${slider('wfh', '🏠 재택근무 권장 (직장인 비율)', LIMITS.wfh[0] * 100, LIMITS.wfh[1] * 100, draft.wfh, fmt.wfh)}
      ${slider('fare', '🚇 대중교통 요금', LIMITS.fare[0] * 100, LIMITS.fare[1] * 100, draft.fare, fmt.fare)}
      <label class=gv-ck><input type=checkbox data-p=housing ${draft.housing ? 'checked' : ''}><span>🏘️ 직주근접 주택 공급 <small>${data.scen.housing.gus.map(c => data.gus.find(g => g.code === c)?.name).join(', ')} 주택 ${Math.round((data.scen.housing.mul - 1) * 100)}% 증가</small></span></label></div>
      <div class=gv-card><h4>재정</h4>
      ${slider('tax', '💰 지방세율', LIMITS.tax[0] * 100, LIMITS.tax[1] * 100, draft.tax, fmt.tax)}
      ${slider('equity', '⚖️ 취약 지역 우선 배분', 0, 100, draft.equity, fmt.equity)}
      ${SECTORS.map(([id, l]) => `<label class=gv-sl><span>${l} 예산 비중</span><input type=range data-p="s.${id}" min=5 max=45 step=1 value=${Math.round(draft.share[id] * 100)}><b data-v="s.${id}">${pc(draft.share[id])}</b></label>`).join('')}</div>
      <div class=gv-res>${labResult()}</div>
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
    body.innerHTML = tab === 'gu' ? renderGu() : tab === 'city' ? renderCity() : tab === 'lab' ? renderLab() : renderVoice();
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
  function enact() {
    const before = now, prev = enacted; enacted = normPolicy(draft); now = evaluate(data, enacted);
    const text = describe(prev, enacted), d = new Date();
    log.unshift({ d: `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`, t: `${text} (만족도 ${sgn(now.city.sat - before.city.sat)})` });
    save(); render();
    const ev = { id: 'policy', t: Date.now(), text: `서울시 새 정책 시행: ${text}`, policy: enacted, sat: now.city.sat, approval: now.city.approval, delta: +(now.city.sat - before.city.sat).toFixed(2) };
    emit(ev);
    G.news?.post?.({ e: '🏛️', n: `시정 소식: ${text}`, b: `시뮬레이션 예상 시민 만족도 ${now.city.sat} (${sgn(ev.delta)}), 지지율 ${pc(now.city.approval)}. 가상 시정입니다.` });
    (G.toast || toast)(`🏛️ 정책 시행: ${text}`);
  }

  // 구 경계 알림 칩 ---------------------------------------------------------------------------------------------
  const chip = D.createElement('button'); chip.id = 'gov-chip'; chip.className = 'gov-chip'; D.body.appendChild(chip);
  let chipT = 0;
  chip.onclick = () => show('gu', curGu);
  function toast(t) { chip.innerHTML = esc(t); chip.classList.add('on'); clearTimeout(chipT); chipT = setTimeout(() => chip.classList.remove('on'), 4000); }
  function onGu(gi) {
    const prev = curGu; curGu = gi; if (gi < 0 || prev === gi) return;
    emit({ id: 'enter', t: Date.now(), text: `${data.gus[gi].name} 진입`, guName: data.gus[gi].name });
    if (open && tab === 'gu' && guSel === prev) { guSel = gi; render(); }
    if (prev < 0 || sv.chip === 0 || open || D.body.classList.contains('photo-mode') || D.getElementById('ui-coach')?.classList.contains('open')) return;
    const e = now.gus[gi];
    chip.innerHTML = `<b>🏛️ ${esc(e.name)}</b><span style="color:${satCol(e.sat)}">만족 ${e.sat.toFixed(0)}</span><span>지지 ${pc(e.approval)}</span>${e.top ? `<span class=gv-bad>불만: ${COMPLAINT[e.top]}</span>` : ''}<small>Shift+I</small>`;
    chip.classList.add('on'); clearTimeout(chipT); chipT = setTimeout(() => chip.classList.remove('on'), 6500);
  }
  setInterval(() => { if (G?.st?.pos) onGu(playerGu()); }, 1500);

  // 입력과 다른 UI 연결 ---------------------------------------------------------------------------------------------
  addEventListener('keydown', e => {
    if (D.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(D.activeElement.tagName) && D.activeElement.type !== 'range' && D.activeElement.type !== 'checkbox') return;
    if (e.code === 'KeyI' && e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) open ? hide() : show(); }
    else if (open && e.code === 'Escape') { e.stopImmediatePropagation(); hide(); }
  }, true);
  G.ensureUi?.().then(u => { u.addBusy?.(() => open); u.addHelp?.('🏛️ 시정 대시보드', [['구별 만족도, 공공 서비스, 정책 실험', 'Shift+I'], ['구 경계 알림 칩 누르기', '그 구 상세']]); }, () => {});
  const mb = D.createElement('button'); mb.id = 'mb-gov'; mb.className = 'mb-ext'; mb.textContent = '🏛️'; mb.title = '시정'; mb.style.display = D.body.classList.contains('mb-touch') ? '' : 'none';
  mb.onclick = () => (open ? hide() : show()); D.body.appendChild(mb);
  // 휴대폰 앱: 지금 있는 구 요약과 대시보드 열기 (phone.js 의 G.phoneApps 계약)
  const app = { id: 'gov', e: '🏛️', l: '시정', c: '#0f766e', render: ui => {
    const gi = playerGu(), e = gi >= 0 ? now.gus[gi] : null, c = now.city, op = t => () => { ui.close?.(); show(t, gi); };
    return ui.card(`🏛️ ${e ? esc(e.name) : '서울특별시'}`, ui.m(e ? `만족도 ${e.sat.toFixed(0)}, 지지율 ${pc(e.approval)}${e.top ? `, 주요 불만 ${COMPLAINT[e.top]}` : ''}` : `만족도 ${c.sat}, 지지율 ${pc(c.approval)}`))
      + ui.card('서울 전체', ui.m(`만족도 ${c.sat}, 지지율 ${pc(c.approval)}, 평균 통근 ${c.commuteMin}분`))
      + ui.btn('📊 우리 구 대시보드', op('gu'), 'g') + ui.btn('🧪 정책 실험실', op('lab'), 'k') + ui.btn('🗺️ 서울 25개 구 비교', op('city'), 'k')
      + ui.note('가상 시정 시뮬레이션입니다. 컴퓨터에서는 Shift+I 로도 엽니다.');
  } };
  (G.phoneApps ||= []).push(app); // 휴대폰이 처음 열릴 때 읽는다
  if (D.querySelector('.ph-hb')) G.phone?.().then(p => p.addApp?.(app), () => {}); // 이미 열린 적 있으면 바로 붙인다

  const api = {
    open: show, close: hide, get isOpen() { return open; }, policy: () => normPolicy(enacted), enacted: () => now,
    evaluate: p => evaluate(data, p), compare: p => compare(data, p), data,
    at: name => { const i = byName.get(name); return i === undefined ? null : { ...now.gus[i], pop: data.gus[i].pop, fac: data.gus[i].fac }; },
    on: (ev, fn) => { if (ev === 'event') subs.add(fn); return () => subs.delete(fn); }, events: () => log.slice(),
  };
  if (G) G.governance = api;
  return api;
}

if (typeof window !== 'undefined' && !window.__koopGovStarted) { window.__koopGovStarted = 1; createGov(window.__game).catch(e => console.warn('[gov] 시정 대시보드를 불러오지 못했습니다', e)); }
