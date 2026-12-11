// KO-OP 사회문제 실험실 (번들 밖 지연 모듈, JS 가드와 무관)
// 가상 시민(합성 인구)의 하루 동선과 관계망으로 서울의 사회문제를 재고, 해결책을 비교하고, 추천 지점을 지도와 3D 세계에 보여 준다.
// 데이터: public/data/social/seoul-social.json (npm run sim:social 이 굽는다, research/seoulsim/social.mjs)
// 열기: Shift+U, 모바일 🧭 버튼, 휴대폰 앱 목록(G.phoneApps)
// API: __game.social = { open(tab), close(), data, at(), near(lat, lon), beacons(on), korea() }
// 데이터 2: public/data/social/korea-social.json (전국 탭, research/seoulsim/social-korea.mjs)
import { ASSUME, RAMP } from './social-model.js';

const D = document;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const num = v => Math.round(v).toLocaleString('ko-KR');
const pc = (v, d = 0) => (v * 100).toFixed(d) + '%';
const TABS = [['ems', '🚑 심정지'], ['heat', '🌡️ 폭염'], ['lonely', '🫂 고립'], ['kids', '🧒 소아과'], ['care', '👶 보육'], ['commute', '🚇 통근'], ['flood', '🌊 침수'], ['korea', '🗺️ 전국'], ['about', 'ℹ️ 소개']];
const KCLS = [['#22c55e', '낮음'], ['#a3e635', '보통'], ['#eab308', '주의'], ['#f97316', '위험'], ['#dc2626', '고위험']];

export async function createSocial(G = window.__game) {
  const data = await fetch(new URL('data/social/seoul-social.json', D.baseURI)).then(r => r.json());
  const css = D.createElement('link'); css.rel = 'stylesheet'; css.href = new URL('social/social.css', D.baseURI).href; D.head.appendChild(css);
  const O = data.origin, cells = data.cells;
  let tx0 = Infinity, tz0 = Infinity, tx1 = -Infinity, tz1 = -Infinity;
  for (const [tx, tz] of cells) { tx0 = Math.min(tx0, tx); tz0 = Math.min(tz0, tz); tx1 = Math.max(tx1, tx); tz1 = Math.max(tz1, tz); }
  const cellIdx = new Map(cells.map(([tx, tz], k) => [tx + ',' + tz, k]));
  const toXZ = (lat, lon) => [(lon - O.lon) * O.kx, (O.lat - lat) * O.kz];
  const S = { ems: { k: 3, cpr: 0, app: 0 }, heat: { k: 10, night: false }, lonely: { k: 5 }, kids: { k: 5 }, care: { k: 5 }, commute: { k: 3, wfh: 0 }, flood: { k: 5 }, korea: { k: 3, view: 0 } };
  let K = null; // 전국 자료 (탭을 열 때 받는다)
  const loadKorea = () => K ? Promise.resolve(K) : fetch(new URL('data/social/korea-social.json', D.baseURI)).then(r => r.json()).then(j => (K = j));
  let open = false, tab = 'ems', beaconsOn = false;

  const win = D.createElement('div'); win.id = 'soc-win'; win.className = 'soc-win';
  win.innerHTML = `<div class=sc-hd><b>🧭 사회문제 실험실</b><small>가상 시민으로 해결책 시험</small><button data-x title="닫기">✕</button></div>
    <div class=sc-tabs>${TABS.map(([k, l]) => `<button data-t=${k}>${l}</button>`).join('')}</div><div class=sc-body></div>`;
  D.body.appendChild(win);
  const body = win.querySelector('.sc-body');

  const here = () => {
    const p = G?.st?.pos; if (!p) return -1;
    const k = cellIdx.get(Math.floor(p.x / 500) + ',' + Math.floor(p.z / 500)); return k === undefined ? -1 : k;
  };
  const sitesOf = t => t === 'ems' ? data.ems.sites.slice(0, S.ems.k) : t === 'heat' ? data.heat.banks.slice(0, S.heat.k) : t === 'lonely' ? data.lonely.sites.slice(0, S.lonely.k) : t === 'kids' ? data.kids.sites.slice(0, S.kids.k) : t === 'care' ? data.care.sites.slice(0, S.care.k) : t === 'commute' ? data.commute.sites.slice(0, S.commute.k) : t === 'flood' ? data.flood.sites.slice(0, S.flood.k) : t === 'korea' && K ? K.sites.slice(0, S.korea.k) : [];

  // 지도: 500m 칸 색 + 시설 점 + 추천 지점 번호 + 내 위치
  function drawMap(cv, t) {
    const W = cv.width, H = cv.height, sx = W / (tx1 - tx0 + 1), sz = H / (tz1 - tz0 + 1), s = Math.min(sx, sz);
    const ox = (W - s * (tx1 - tx0 + 1)) / 2, oz = (H - s * (tz1 - tz0 + 1)) / 2, c = cv.getContext('2d');
    c.fillStyle = '#0b1220'; c.fillRect(0, 0, W, H);
    const X = x => ox + (x / 500 - tx0) * s, Z = z => oz + (z / 500 - tz0) * s;
    let vals, max = 1, ramp = RAMP.bad;
    if (t === 'ems') { vals = data.ems.cell.arr; max = 9; ramp = v => RAMP.bad((v - 3) / 6); }
    else if (t === 'heat') { vals = data.heat.cell.unc; max = Math.max(1, ...vals) * 0.6; }
    else if (t === 'lonely') { vals = data.lonely.cell.iso; max = Math.max(1, ...vals) * 0.6; ramp = RAMP.need; }
    else if (t === 'care') { const T = data.care.base.target; vals = data.care.cell.kids.map((v, k) => v * Math.max(0, T - data.care.cell.aPub[k] / 100)); max = Math.max(1, ...vals) * 0.5; }
    else if (t === 'commute') { vals = data.commute.cell.min; max = 1; ramp = v => RAMP.bad((v - 20) / 35); }
    else if (t === 'flood') { vals = data.flood.cell.expo; max = Math.max(1, ...vals) * 0.5; ramp = RAMP.need; }
    else { vals = data.kids.cell.unc; max = Math.max(1, ...vals) * 0.6; }
    cells.forEach(([tx, tz], k) => {
      const v = vals[k]; if (t !== 'ems' && !v) { c.fillStyle = '#1e293b'; } else { const [r, g, b] = t === 'ems' || t === 'commute' ? ramp(v) : ramp(v / max); c.fillStyle = `rgb(${r},${g},${b})`; }
      c.fillRect(ox + (tx - tx0) * s, oz + (tz - tz0) * s, Math.ceil(s), Math.ceil(s));
    });
    const dots = t === 'ems' ? data.ems.stations : t === 'heat' ? (S.heat.night ? data.heat.shelters.filter(f => f[3] === 'dong_office' || f[3] === 'library') : data.heat.shelters) : t === 'lonely' ? data.lonely.centres : t === 'kids' ? data.kids.clinics : t === 'flood' ? data.flood.shelters : [];
    c.fillStyle = t === 'ems' ? '#f8fafc' : 'rgba(248,250,252,.55)';
    for (const [lat, lon] of dots) { const [x, z] = toXZ(lat, lon); c.fillRect(X(x) - 1, Z(z) - 1, t === 'ems' ? 3 : 2, t === 'ems' ? 3 : 2); }
    if (t === 'ems') { c.fillStyle = '#38bdf8'; for (const [lat, lon] of data.ems.er) { const [x, z] = toXZ(lat, lon); c.beginPath(); c.arc(X(x), Z(z), 2.5, 0, 7); c.fill(); } }
    sitesOf(t).forEach((st, i) => {
      const [x, z] = toXZ(st.ll[0], st.ll[1]);
      c.fillStyle = '#a855f7'; c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.arc(X(x), Z(z), 6, 0, 7); c.fill(); c.stroke();
      c.fillStyle = '#fff'; c.font = 'bold 8px sans-serif'; c.textAlign = 'center'; c.fillText(String(i + 1), X(x), Z(z) + 3);
    });
    const p = G?.st?.pos; if (p) { c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(X(p.x), Z(p.z), 5, 0, 7); c.stroke(); c.fillStyle = '#22d3ee'; c.beginPath(); c.arc(X(p.x), Z(p.z), 2.5, 0, 7); c.fill(); }
    cv.onclick = e => {
      const r = cv.getBoundingClientRect(), mx = (e.clientX - r.left) * W / r.width, mz = (e.clientY - r.top) * H / r.height;
      const x = ((mx - ox) / s + tx0) * 500, z = ((mz - oz) / s + tz0) * 500;
      if (cellIdx.has(Math.floor(x / 500) + ',' + Math.floor(z / 500))) goXZ(x, z);
    };
  }
  const legend = t => t === 'ems' ? '<span class=sc-lg><i style="background:#22c55e"></i>3분 <i style="background:#eab308"></i>5분 <i style="background:#f97316"></i>7분 <i style="background:#dc2626"></i>9분+</span> 흰 점 119안전센터, 파란 점 응급실'
    : t === 'lonely' ? '<span class=sc-lg><i style="background:#1e293b"></i>없음 <i style="background:#e6656b"></i>많음</span> 흰 점 경로당과 복지관'
      : t === 'commute' ? '<span class=sc-lg><i style="background:#22c55e"></i>20분 <i style="background:#eab308"></i>35분 <i style="background:#dc2626"></i>55분+</span> 사는 곳 기준 편도 평균'
        : t === 'flood' ? '<span class=sc-lg><i style="background:#1e293b"></i>없음 <i style="background:#e6656b"></i>많음</span> 흰 점 침수선 위 학교와 공공건물'
          : '<span class=sc-lg><i style="background:#22c55e"></i>적음 <i style="background:#dc2626"></i>많음</span> ' + (t === 'heat' ? '흰 점 무더위쉼터 후보 시설' : t === 'care' ? '국공립 자리가 모자란 아이' : '흰 점 소아청소년과');
  const mapCard = t => `<div class=sc-card><div class=sc-maphd><h4>${{ ems: '구급차 도착 예상 시간', heat: '쉼터까지 걸어서 10분 밖의 홀몸 어르신', lonely: '바깥 관계가 없는 홀몸 어르신', kids: '소아과 1km 밖 어린이', care: '국공립 어린이집 자리가 모자란 곳', commute: '사는 곳별 출근 시간', flood: '밤에 침수 위험 지대에 있는 주민' }[t]}</h4><small>칸 = 500m, 누르면 그곳으로 이동</small></div>
    <canvas class=sc-map width=380 height=320 data-map=${t}></canvas><p class=sc-note>${legend(t)}, 보라 원 = 추천 지점, 하늘색 = 나</p></div>`;
  const slider = (k, l, max, v, unit) => `<label class=sc-sl><span>${l}</span><input type=range data-s=${k} min=0 max=${max} step=1 value=${v}><b>${v}${unit}</b></label>`;
  const siteList = (t, fmt) => { const ss = sitesOf(t); return ss.length ? `<div class=sc-sites>${ss.map((s, i) => `<div><span class=sc-n>${i + 1}</span><span>${esc(s.dong || '')}${s.name ? ` <small>${esc(s.name)}</small>` : ''}</span><b>${fmt(s)}</b><button data-go="${s.ll[0]},${s.ll[1]}">가보기</button></div>`).join('')}</div>` : ''; };
  const hereCard = t => {
    const k = here(); if (k < 0) return '';
    const gu = data.gus[cells[k][2]];
    const line = t === 'ems' ? `구급차 예상 도착 <b>${data.ems.cell.arr[k]}분</b>, 이 칸의 연간 심정지 약 ${data.ems.cell.cases[k]}건`
      : t === 'heat' ? `홀몸 어르신 약 ${num(data.heat.cell.vuln[k])}명 중 쉼터 10분 밖 <b>${num(data.heat.cell.unc[k])}명</b>, 열섬 지표 ${data.heat.cell.heat[k]}`
        : t === 'lonely' ? `홀몸 어르신 약 ${num(data.lonely.cell.alone[k])}명 중 바깥 관계 없음 <b>${num(data.lonely.cell.iso[k])}명</b>`
          : t === 'kids' ? `10세 미만 약 ${num(data.kids.cell.kids[k])}명 중 소아과 1km 밖 <b>${num(data.kids.cell.unc[k])}명</b>`
            : t === 'care' ? `0~4세 약 ${num(data.care.cell.kids[k])}명, 1km 안 아이 1명당 국공립 자리 <b>${(data.care.cell.aPub[k] / 100).toFixed(2)}</b>, 전체 자리 ${(data.care.cell.aTot[k] / 100).toFixed(2)}`
              : t === 'commute' ? `여기 사는 직장인 출근 편도 평균 <b>${data.commute.cell.min[k]}분</b>`
                : t === 'flood' ? `이 칸의 ${data.flood.cell.low[k]}%가 침수 위험 지대, 밤에 그곳에 있는 주민 <b>${num(data.flood.cell.expo[k])}명</b>, 평균 높이 ${data.flood.cell.elev[k]}m` : '';
    return line ? `<div class="sc-card sc-here"><small>지금 있는 곳 (${esc(gu)})</small><p>${line}</p></div>` : '';
  };
  const guTop = (arr, key, n = 5, fmt = num) => arr.map((g, i) => [data.gus[i], g[key]]).sort((a, b) => b[1] - a[1]).slice(0, n).map(([g, v]) => `<span>${esc(g)} <b>${fmt(v)}</b></span>`).join('');

  function renderEms() {
    const e = data.ems, s = S.ems, site = e.sites[s.k - 1], cpr = e.cpr[s.cpr], app = e.app[s.app];
    const total = (site?.lives || 0) + cpr.lives + app.lives;
    return `<div class=sc-card><h3>심정지 골든타임</h3><p>서울에서 한 해 <b>${num(e.facts.cases)}명</b>이 심정지로 이송되고 생존율은 약 ${pc(e.facts.survival, 1)}입니다. 1분 늦을 때마다 생존 가능성이 약 10%씩 줄어듭니다.</p>
      <div class=sc-kv><span>평균 구급차 도착 (모형)</span><b>${e.base.arrMean}분</b><span>8분 안 도착</span><b>${pc(e.base.within8, 1)}</b><span>집에서 일어나는 비율</span><b>${pc(e.caseHome)}</b></div></div>
      ${hereCard('ems')}${mapCard('ems')}
      <div class=sc-card><h4>해결책 시험</h4>
      ${slider('ems.k', '🚒 119안전센터 새로 짓기', e.sites.length, s.k, '곳')}
      <label class=sc-sl><span>🫀 시민 심폐소생술 시행률</span><input type=range data-s=ems.cpr min=0 max=${e.cpr.length - 1} step=1 value=${s.cpr}><b>${pc(cpr.v)}</b></label>
      <label class=sc-sl><span>📱 심정지 알림 앱 (성인 가입률)</span><input type=range data-s=ems.app min=0 max=${e.app.length - 1} step=1 value=${s.app}><b>${pc(app.v)}</b></label>
      <div class=sc-res><div><small>안전센터</small><b>+${(site?.lives || 0).toFixed(1)}</b></div><div><small>심폐소생술</small><b>+${cpr.lives.toFixed(1)}</b></div><div><small>알림 앱</small><b>+${app.lives.toFixed(1)}</b></div><div class=sc-tot><small>한 해 더 살리는 사람 (단순 합)</small><b>약 ${total.toFixed(0)}명</b></div></div>
      ${siteList('ems', x => '+' + x.add.toFixed(1) + '명')}
      <p class=sc-note>시뮬레이션에서 알림 앱 효과의 ${pc(e.appDayShare)}가 낮(7시~23시)에 나옵니다. 사람이 많이 깨어 있는 업무 상업 지역에서 잘 듣고, 밤에 집에서 쓰러지는 경우는 가족의 심폐소생술이 답입니다. 그래서 어르신 가족 대상 교육과 앱을 함께 쓰는 것이 좋습니다.</p></div>
      <div class=sc-card><h4>구별 평균 도착 시간</h4><div class=sc-gus>${guTop(e.gu, 'arr', 6, v => v.toFixed(1) + '분')}</div>
      <p class=sc-note>검증: 시뮬레이션 수요와 실제 구별 구급 출동 ${num(e.valid.dispatches)}건의 상관 r = ${e.valid.rDemand}</p></div>`;
  }
  function renderHeat() {
    const h = data.heat, s = S.heat, b = h.banks[s.k - 1];
    const left = s.night ? h.base.uncoveredNightOpen : Math.max(0, h.base.uncovered - (b?.cum || 0));
    return `<div class=sc-card><h3>폭염과 홀몸 어르신</h3><p>65세 이상 혼자 사는 어르신 <b>${num(h.base.vulnerable)}명</b>(합성 인구). 걸어서 10분 안에 쉼터가 있어야 폭염 때 실제로 갑니다.</p>
      <div class=sc-kv><span>모형의 쉼터 후보 시설</span><b>${num(h.base.shelters)}곳</b><span>낮에 10분 밖</span><b>${num(h.base.uncovered)}명</b><span>밤에 갈 곳 없음</span><b class=sc-bad>${num(h.base.uncoveredNight)}명</b></div></div>
      ${hereCard('heat')}${mapCard('heat')}
      <div class=sc-card><h4>해결책 시험</h4>
      ${slider('heat.k', '🏦 은행 지점을 쉼터로 지정', h.banks.length, s.k, '곳')}
      <label class=sc-ck><input type=checkbox data-s=heat.night ${s.night ? 'checked' : ''}><span>🌙 폭염특보 밤에 주민센터와 도서관 ${num(h.base.nightOpenSites)}곳 개방 <small>(지도를 밤 기준으로)</small></span></label>
      <div class=sc-res><div class=sc-tot><small>${s.night ? '밤에도' : '낮에'} 쉼터 10분 밖에 남는 어르신</small><b>${num(left)}명</b></div></div>
      ${s.night ? '' : siteList('heat', x => '+' + num(x.add) + '명')}
      <p class=sc-note>열섬 지표는 건물 밀도로 만든 근사치라 위험이 큰 동네를 먼저 고릅니다. 경로당 위치는 서울시 공식 목록(OA-15052)을 주소로 찾아 넣었습니다.</p></div>
      <div class=sc-card><h4>구별 쉼터 사각지대</h4><div class=sc-gus>${guTop(h.gu, 'unc', 6, v => num(v) + '명')}</div></div>`;
  }
  function renderLonely() {
    const l = data.lonely, s = S.lonely, site = l.sites[s.k - 1];
    return `<div class=sc-card><h3>홀로 사는 어르신의 고립</h3><p>시뮬레이션 일주일 동안 가족 밖의 누구와도 반복해서 만나지 않은 홀몸 어르신을 셉니다. 고독사 위험의 출발점입니다.</p>
      <div class=sc-kv><span>65세 이상 홀몸</span><b>${num(l.base.alone)}명</b><span>바깥 관계 없음</span><b class=sc-bad>${num(l.base.isolated)}명 (${pc(l.base.isolated / l.base.alone)})</b><span>그중 경로당 10분 밖</span><b>${num(l.base.unreached)}명</b><span>서울 AI 안부확인 대상</span><b>${num(l.facts.checkIn)}가구</b></div>
      <div class=sc-bars>${l.base.tieHist.map((v, i) => `<div><i style="height:${(v / Math.max(...l.base.tieHist) * 100).toFixed(0)}%"></i><small>${i === 4 ? '4+' : i}</small></div>`).join('')}</div><p class=sc-note>바깥 관계 수별 홀몸 어르신 분포</p></div>
      ${hereCard('lonely')}${mapCard('lonely')}
      <div class=sc-card><h4>해결책 시험</h4>
      ${slider('lonely.k', '🏠 동네 어르신 모임 거점 새로 열기', l.sites.length, s.k, '곳')}
      <div class=sc-res><div class=sc-tot><small>모임에 들어오는 고립 어르신 (참여율 ${pc(ASSUME.hubParticipation)} 가정)</small><b>약 ${num(site?.cum || 0)}명</b></div></div>
      ${siteList('lonely', x => num(x.reach) + '명 근처')}
      <p class=sc-note>안부확인 대상 ${num(l.facts.checkIn)}가구와 비교하면 시뮬레이션의 고립 집단이 훨씬 큽니다. 전화 연락과 서울 밖 가족은 아직 모형에 없어서 고립을 크게 잡는 쪽입니다.</p></div>
      ${l.valid ? `<div class=sc-card><h4>공식 통계와 맞춰 보기</h4><div class=sc-kv><span>서울 등록 독거노인 (2025)</span><b>${num(l.valid.official)}명</b><span>모형의 65세 이상 홀몸</span><b>${num(l.valid.sim)}명 (${pc(l.valid.sim / l.valid.official)})</b><span>구별 상관</span><b>r = ${l.valid.rGu}</b></div><p class=sc-note>출처: ${esc(l.valid.src)}. 모형은 공식 집계보다 적게 잡히지만 구별 순서는 어느 정도 맞습니다.</p></div>` : ''}
      <div class=sc-card><h4>구별 고립 어르신</h4><div class=sc-gus>${guTop(l.gu, 'iso', 6, v => num(v) + '명')}</div></div>`;
  }
  function renderKids() {
    const k = data.kids, s = S.kids, site = k.sites[s.k - 1];
    return `<div class=sc-card><h3>아이가 아플 때 갈 소아과</h3><p>10세 미만 어린이 <b>${num(k.base.kids)}명</b>(합성 인구) 중 1km 안에 소아청소년과가 없는 아이를 셉니다.</p>
      <div class=sc-kv><span>지도에 있는 소아과</span><b>${num(k.base.clinics)}곳</b><span>1km 밖 어린이</span><b class=sc-bad>${num(k.base.uncovered)}명</b></div></div>
      ${hereCard('kids')}${mapCard('kids')}
      <div class=sc-card><h4>해결책 시험</h4>
      ${slider('kids.k', '🏥 소아과 새로 열 곳 (지원 대상)', k.sites.length, s.k, '곳')}
      <div class=sc-res><div class=sc-tot><small>1km 안으로 들어오는 어린이</small><b>약 ${num(site?.cum || 0)}명</b></div></div>
      ${siteList('kids', x => '+' + num(x.add) + '명')}
      <p class=sc-note>소아과 위치는 공개 지도(Overture) 기준이라 실제보다 적습니다. 공식 병의원 목록을 넣으면 숫자가 줄어듭니다.</p></div>
      <div class=sc-card><h4>구별 사각지대</h4><div class=sc-gus>${guTop(k.gu, 'unc', 6, v => num(v) + '명')}</div></div>`;
  }
  function renderCare() {
    const c = data.care, s = S.care, site = c.sites[s.k - 1];
    return `<div class=sc-card><h3>집 가까운 어린이집 자리</h3><p>서울의 0~4세 아이 <b>${num(c.base.kids)}명</b>(주민등록 2026년 11월)과 운영 중인 어린이집 ${num(c.base.centres)}곳(서울시 공식 목록)을 이어, 걸어서 갈 만한 ${c.base.radius / 1000}km 안에 아이 1명당 자리가 얼마나 있는지 셉니다.</p>
      <div class=sc-kv><span>어린이집 정원</span><b>${num(c.base.cap)}명</b><span>그중 국공립</span><b>${num(c.base.pub)}명</b><span>지금 다니는 아이</span><b>${num(c.base.enr)}명 (${pc(c.base.enr / c.base.cap)})</b><span>국공립 자리가 모자란 아이</span><b class=sc-bad>${num(c.base.short)}명</b></div>
      <p class=sc-note>서울 전체로는 자리가 남지만(정원의 ${pc(1 - c.base.enr / c.base.cap)}가 비어 있음) 사는 곳 가까이에 국공립 자리가 없는 동네가 따로 있습니다. 아이 1명당 국공립 ${c.base.target}자리를 기준으로 셉니다.</p></div>
      ${hereCard('care')}${mapCard('care')}
      <div class=sc-card><h4>해결책 시험</h4>
      ${slider('care.k', `🏫 국공립 어린이집 새로 열기 (${c.base.newSeats}명 정원)`, c.sites.length, s.k, '곳')}
      <div class=sc-res><div class=sc-tot><small>국공립 자리 부족이 풀리는 아이</small><b>약 ${num(site?.cum || 0)}명</b></div></div>
      ${siteList('care', x => '+' + num(x.add) + '명')}
      <p class=sc-note>방법: 2단계 이동 유역법(2SFCA, Luo와 Wang 2003). 어린이집 위치와 정원은 서울 열린데이터광장 OA-20300(2026-12-11)입니다.</p></div>
      <div class=sc-card><h4>구별 국공립 자리 부족</h4><div class=sc-gus>${guTop(c.gu, 'short', 6, v => num(v) + '명')}</div></div>`;
  }
  function renderCommute() {
    const m = data.commute, s = S.commute, site = m.sites[s.k - 1];
    const wfhSave = Math.round(m.base.hoursDay * s.wfh / 5), saved = (site?.cum || 0) + wfhSave;
    const rents = m.gu.map((g, i) => [data.gus[i], g]).filter(([, g]) => g.rentM).sort((a, b) => b[1].rent - a[1].rent);
    return `<div class=sc-card><h3>출퇴근 시간과 집값</h3><p>가상 직장인 ${num(m.base.workers)}명의 집과 직장 사이를 문에서 문까지 잽니다.</p>
      <div class=sc-kv><span>출근 편도 평균 (모형)</span><b>${m.base.mean}분</b><span>편도 1시간 넘는 사람</span><b class=sc-bad>${num(m.base.long)}명 (${pc(m.base.longShare)})</b><span>하루 출퇴근에 쓰는 시간 합</span><b>${num(m.base.hoursDay)}시간</b></div>
      <div class=sc-bars>${m.base.hist.map((v, i) => `<div><i style="height:${(v / Math.max(...m.base.hist) * 100).toFixed(0)}%"></i><small>${i === 7 ? '70+' : i * 10}</small></div>`).join('')}</div><p class=sc-note>출근 편도 시간(분)별 직장인 수</p></div>
      ${hereCard('commute')}${mapCard('commute')}
      <div class=sc-card><h4>해결책 시험</h4>
      ${slider('commute.k', `🏢 일자리 가까이 새 아파트 (${num(m.base.newHomes)}가구씩)`, m.sites.length, s.k, '곳')}
      ${slider('commute.wfh', '🏠 주당 재택근무 일수', 2, s.wfh, '일')}
      <div class=sc-res><div><small>직주근접 주택</small><b>${num(site?.cum || 0)}</b></div><div><small>재택근무</small><b>${num(wfhSave)}</b></div><div class=sc-tot><small>하루에 아끼는 출퇴근 시간 (시간)</small><b>약 ${num(saved)}시간</b></div></div>
      ${siteList('commute', x => '-' + num(x.saveH) + '시간')}
      <p class=sc-note>월세를 잰 ${m.rentN}개 구에서 월세가 쌀수록 출근이 길었습니다 (상관 r = ${m.rentR}). 집값을 피해 멀리 사는 만큼 시간을 냅니다. 재택근무 효과는 단순 비례 계산입니다.</p></div>
      <div class=sc-card><h4>구별 출근 시간</h4><div class=sc-gus>${guTop(m.gu, 'min', 6, v => v + '분')}</div>
      <h4 style="margin-top:8px">원룸 월세 (실측 구만)</h4><div class=sc-gus>${rents.map(([n, g]) => `<span>${esc(n)} <b>${Math.round(g.rent / 10000)}만</b> ${g.min}분</span>`).join('')}</div></div>
      ${m.valid ? `<div class=sc-card><h4>서울서베이와 맞춰 보기</h4><div class=sc-kv><span>평균 편도</span><b>모형 ${m.valid.sim.mean}분, 조사 ${m.valid.survey.mean}분</b><span>30분 미만</span><b>모형 ${pc(m.valid.sim.under30)}, 조사 ${pc(m.valid.survey.under30)}</b><span>1시간 이상</span><b>모형 ${pc(m.valid.sim.over60)}, 조사 ${pc(m.valid.survey.over60)}</b><span>구별 평균 상관</span><b>r = ${m.valid.rGu}</b></div><p class=sc-note>출처: ${esc(m.valid.src)}. 서울 전체 분포는 잘 맞고, 1시간 넘는 장거리는 모형이 적게 잡습니다 (경기도로 오가는 사람이 모형에 없음). 구별 차이는 아직 약하게만 맞습니다.</p></div>` : ''}`;
  }
  function renderFlood() {
    const f = data.flood, s = S.flood, site = f.sites[s.k - 1];
    return `<div class=sc-card><h3>폭우와 밤사이 대피</h3><p>작은 하천과 배수로 가까이 낮은 땅에 사는 사람이 밤에 얼마나 되는지, 75세 이상과 10세 미만이 걸어서 갈 대피소가 있는지 봅니다.</p>
      <div class=sc-kv><span>밤에 침수 위험 지대에 있는 주민</span><b>${num(f.base.exposed)}명</b><span>그중 75세 이상과 10세 미만</span><b>${num(f.base.weak)}명</b><span>${f.base.walk}m 안에 안전한 대피소 없음</span><b class=sc-bad>${num(f.base.weakFar)}명</b><span>서울 반지하 (2021)</span><b>${num(f.base.semi)}가구</b></div>
      <p class=sc-note>위험 지대 기준은 하나만 맞췄습니다: 시간당 100mm 비가 올 때 침수 예상 지역에 든 반지하 비율 ${pc(f.base.target, 1)}과 같아지도록. 그 뒤 따로 나온 상습 침수구 ${f.check.list.join(', ')} 중 ${f.check.hit.length}곳이 모형의 상위 8개 구에 들었습니다 (무작위면 평균 1.6곳).</p></div>
      ${hereCard('flood')}${mapCard('flood')}
      <div class=sc-card><h4>해결책 시험</h4>
      ${slider('flood.k', '🏛️ 호우 밤 대피소로 열 곳 (주민센터, 도서관, 복지관)', f.sites.length, s.k, '곳')}
      <div class=sc-res><div class=sc-tot><small>${f.base.walk}m 안에 대피소가 생기는 노인과 아이</small><b>약 ${num(site?.cum || 0)}명</b></div></div>
      ${siteList('flood', x => '+' + num(x.add) + '명')}
      <p class=sc-note>하천 높이 차(HAND) 방식의 근사입니다. 하천선은 OpenStreetMap, 땅 높이는 게임 지형(국토지리정보원 DEM)을 씁니다. 하수관 용량과 실제 침수 흔적도는 아직 넣지 못했습니다.</p></div>
      <div class=sc-card><h4>구별 밤사이 침수 위험 주민</h4><div class=sc-gus>${guTop(f.gu, 'expo', 8, v => num(v) + '명')}</div></div>`;
  }
  function renderKorea() {
    const b = K.base, s = S.korea, site = K.sites[s.k - 1];
    const rows = K.units.map(u => ({ name: u[0], sido: u[1], ll: [u[2], u[3]], pop: u[4], o65: u[6], idx: u[7], cls: u[8], r45: u[9], hosp: u[10], hMin: u[11] }));
    const worst = [...rows].sort((a, b2) => a.idx - b2.idx).slice(0, 8);
    const me = (() => { const p = G?.st?.pos; if (!p) return null; const lat = O.lat - p.z / O.kz, lon = O.lon + p.x / O.kx; let best = null, bd = Infinity; for (const u of rows) { const d = (u.ll[0] - lat) ** 2 + ((u.ll[1] - lon) * 0.8) ** 2; if (d < bd) { bd = d; best = u; } } return bd < 0.04 ? best : null; })();
    return `<div class=sc-card><h3>전국: 지역 소멸과 병원 거리</h3><p>전국 ${b.units}개 시군구의 주민등록 연령 자료(2026년 11월)로 20~39세 여성 수를 65세 이상 수로 나눈 소멸위험지수를 계산합니다.</p>
      <div class=sc-kv><span>소멸 위험 (0.5 미만)</span><b class=sc-bad>${b.risk}곳</b><span>그중 고위험 (0.2 미만)</span><b class=sc-bad>${b.high}곳</b><span>지도에 병원이 없는 시군구</span><b>${b.noHosp}곳</b><span>65세 이상의 병원까지 평균 (추정)</span><b>${b.meanMin65}분</b></div></div>
      ${me ? `<div class="sc-card sc-here"><small>지금 있는 곳 (${esc(me.sido)} ${esc(me.name)})</small><p>소멸위험지수 <b>${me.idx}</b> (${KCLS[me.cls][1]}), 65세 이상 ${pc(me.o65 / me.pop)}, 2045년 인구 약 ${pc(me.r45)} (시도 추정), 병원까지 약 ${me.hMin < 0 ? '배편' : me.hMin + '분'}</p></div>` : ''}
      <div class=sc-card><div class=sc-maphd><h4>시군구 소멸위험지수</h4><small>점을 누르면 그곳으로 이동</small></div><canvas class=sc-map width=380 height=440 data-kmap=1></canvas>
      <p class=sc-note><span class=sc-lg>${KCLS.map(([c, l]) => `<i style="background:${c}"></i>${l}`).join(' ')}</span>, 점 크기 = 인구, 보라 원 = 거점병원 추천</p></div>
      <div class=sc-card><h4>해결책 시험</h4>
      ${slider('korea.k', '🏥 병원 없는 군에 지역 거점병원 세우기', K.sites.length, s.k, '곳')}
      <div class=sc-res><div class=sc-tot><small>전국 65세 이상의 병원까지 평균 시간</small><b>${b.meanMin65}분 → ${(b.meanMin65 - (site?.cum || 0)).toFixed(1)}분</b></div></div>
      ${K.sites.slice(0, s.k).length ? `<div class=sc-sites>${K.sites.slice(0, s.k).map((x, i) => `<div><span class=sc-n>${i + 1}</span><span>${esc(x.sido)} ${esc(x.name)} <small>65세 이상 ${num(x.o65)}명</small></span><b>-${x.saveMin}분</b><button data-go="${x.ll[0]},${x.ll[1]}">가보기</button></div>`).join('')}</div>` : ''}
      <p class=sc-note>병원 수는 공개 지도(Overture) 기준이라 일부 빠졌을 수 있고, 거리는 도로가 아닌 직선 추정입니다. 배로 가는 섬(${b.island.join(', ')})은 순위에서 뺐습니다.</p></div>
      <div class=sc-card><h4>소멸위험지수가 가장 낮은 곳</h4><div class=sc-gus>${worst.map(u => `<span>${esc(u.sido)} ${esc(u.name)} <b>${u.idx}</b></span>`).join('')}</div>
      <p class=sc-note>${esc(K.note)}</p></div>`;
  }
  function drawKorea(cv) {
    const W = cv.width, H = cv.height, c = cv.getContext('2d'); c.fillStyle = '#0b1220'; c.fillRect(0, 0, W, H);
    const lat0 = 33.0, lat1 = 38.7, lon0 = 124.5, lon1 = 130.95, k = Math.min(W / ((lon1 - lon0) * 0.8), H / (lat1 - lat0));
    const X = lon => (W - (lon1 - lon0) * 0.8 * k) / 2 + (lon - lon0) * 0.8 * k, Y = lat => (lat1 - lat) * k;
    const us = K.units.map(u => ({ ll: [u[2], u[3]], pop: u[4], cls: u[8] })).sort((a, b) => b.pop - a.pop);
    for (const u of us) { c.fillStyle = KCLS[u.cls][0]; c.globalAlpha = 0.85; c.beginPath(); c.arc(X(u.ll[1]), Y(u.ll[0]), Math.max(2, Math.min(9, Math.sqrt(u.pop) / 110)), 0, 7); c.fill(); }
    c.globalAlpha = 1;
    K.sites.slice(0, S.korea.k).forEach((st, i) => { c.fillStyle = '#a855f7'; c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.arc(X(st.ll[1]), Y(st.ll[0]), 7, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.font = 'bold 8px sans-serif'; c.textAlign = 'center'; c.fillText(String(i + 1), X(st.ll[1]), Y(st.ll[0]) + 3); });
    const p = G?.st?.pos; if (p) { const lat = O.lat - p.z / O.kz, lon = O.lon + p.x / O.kx; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(X(lon), Y(lat), 5, 0, 7); c.stroke(); c.fillStyle = '#22d3ee'; c.beginPath(); c.arc(X(lon), Y(lat), 2.5, 0, 7); c.fill(); }
    cv.onclick = e => {
      const r = cv.getBoundingClientRect(), mx = (e.clientX - r.left) * W / r.width, my = (e.clientY - r.top) * H / r.height;
      let best = null, bd = 144; for (const u of us) { const d = (X(u.ll[1]) - mx) ** 2 + (Y(u.ll[0]) - my) ** 2; if (d < bd) { bd = d; best = u; } }
      if (best) { const [x, z] = toXZ(best.ll[0], best.ll[1]); goXZ(x, z); }
    };
  }
  function renderAbout() {
    return `<div class=sc-card><h4>이 실험실은</h4><p class=sc-note>${esc(data.note)}</p>
      <p class=sc-note>시민 ${num(data.agents)}명(1명 = 실제 ${data.scale}명)이 ${data.days}일 동안 집, 직장, 학교, 동네를 오가는 시뮬레이션에서 누가 어디에 언제 있는지, 누가 혼자 사는지, 누가 누구와 관계를 맺는지를 읽어 문제를 재고, 시설을 어디에 둘 때 효과가 가장 큰지를 차례로 고릅니다.</p>
      <p class=sc-note>정확한 값보다 해결책 사이의 비교에 쓰는 도구입니다. 가정은 연구 문서(docs/research/SOCIAL-PROBLEMS.md)에 모두 적었습니다.</p></div>
      <div class=sc-card><h4>출처</h4><p class=sc-note>${data.sources.map(esc).join('<br>')}<br>서울 열린데이터광장 OA-21072 119안전센터 위치, OA-15052 경로당, OA-22849 구급 출동 현황, OA-20300 어린이집 정보 (공공누리 제1유형)<br>행정안전부 주민등록 연령별 인구 (2026년 11월)<br>하천과 배수로: OpenStreetMap (Overture Maps 경유, ODbL)</p></div>
      <div class=sc-card><label class=sc-ck><input type=checkbox data-s=beacons ${beaconsOn ? 'checked' : ''}><span>🗼 추천 지점을 3D 세계에 빛기둥으로 표시</span></label>
      <button class=sc-btn data-act=propose>📨 지금 고른 해결책을 시정 소식으로 제안</button></div>`;
  }
  function render() {
    win.querySelectorAll('[data-t]').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
    if (tab === 'korea' && !K) { body.innerHTML = '<div class=sc-card><p>전국 자료를 불러오는 중...</p></div>'; loadKorea().then(() => tab === 'korea' && render(), () => { body.innerHTML = '<div class=sc-card><p>전국 자료를 불러오지 못했습니다.</p></div>'; }); return; }
    body.innerHTML = tab === 'ems' ? renderEms() : tab === 'heat' ? renderHeat() : tab === 'lonely' ? renderLonely() : tab === 'kids' ? renderKids() : tab === 'care' ? renderCare() : tab === 'commute' ? renderCommute() : tab === 'flood' ? renderFlood() : tab === 'korea' ? renderKorea() : renderAbout();
    const kv = body.querySelector('canvas[data-kmap]'); if (kv) drawKorea(kv);
    const cv = body.querySelector('canvas[data-map]'); if (cv) drawMap(cv, cv.dataset.map);
    if (beaconsOn) placeBeacons();
  }
  function show(t = tab) { if (t) tab = t; open = true; win.classList.add('on'); D.exitPointerLock?.(); render(); }
  function hide() { open = false; win.classList.remove('on'); }

  function goXZ(x, z) { if (!G?.teleport) return; hide(); G.teleport(x, z); }
  win.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.x !== undefined) return hide();
    if (b.dataset.t) return show(b.dataset.t);
    if (b.dataset.go) { const [lat, lon] = b.dataset.go.split(',').map(Number); const [x, z] = toXZ(lat, lon); return goXZ(x, z); }
    if (b.dataset.act === 'propose') return propose();
  });
  win.addEventListener('input', e => {
    const k = e.target.dataset.s; if (!k) return;
    if (k === 'beacons') { beaconsOn = e.target.checked; beaconsOn ? placeBeacons() : clearBeacons(); return; }
    const [t, f] = k.split('.'), el = e.target;
    S[t][f] = el.type === 'checkbox' ? el.checked : +el.value;
    const y = body.scrollTop; render(); body.scrollTop = y;
  });

  // 3D 빛기둥: 지금 탭과 슬라이더로 고른 추천 지점 (InstancedMesh 1개 = draw call 1)
  let beam = null;
  function clearBeacons() { if (beam) { beam.parent?.remove(beam); beam.geometry.dispose(); beam.material.dispose(); beam = null; } }
  function placeBeacons() {
    const T = G?.THREE, sc = G?.scene; if (!T || !sc) return;
    clearBeacons();
    const all = ['ems', 'heat', 'lonely', 'kids', 'care', 'commute', 'flood'].flatMap(t => sitesOf(t).map(s => [t, s]));
    if (!all.length) return;
    const col = { ems: 0xef4444, heat: 0xf59e0b, lonely: 0xa855f7, kids: 0x22c55e, care: 0xf472b6, commute: 0x38bdf8, flood: 0x2563eb };
    const geo = new T.CylinderGeometry(3, 3, 160, 10, 1, true); geo.translate(0, 80, 0);
    const mat = new T.MeshBasicMaterial({ transparent: true, opacity: 0.38, depthWrite: false, side: T.DoubleSide, fog: false });
    beam = new T.InstancedMesh(geo, mat, all.length); beam.name = 'social-beacons'; beam.frustumCulled = false;
    const m = new T.Matrix4(), c = new T.Color();
    all.forEach(([t, s], i) => { const [x, z] = toXZ(s.ll[0], s.ll[1]); const y = G.heightAt ? G.heightAt(x, z) || 0 : 0; m.makeTranslation(x, y, z); beam.setMatrixAt(i, m); beam.setColorAt(i, c.setHex(col[t])); });
    sc.add(beam);
  }

  function propose() {
    const parts = [];
    if (S.ems.k) parts.push(`119안전센터 ${S.ems.k}곳 신설`);
    if (S.ems.cpr) parts.push(`심폐소생술 시행률 ${pc(data.ems.cpr[S.ems.cpr].v)} 목표`);
    if (S.ems.app) parts.push(`심정지 알림 앱 가입 ${pc(data.ems.app[S.ems.app].v)}`);
    if (S.heat.k) parts.push(`은행 ${S.heat.k}곳 무더위쉼터 지정`);
    if (S.heat.night) parts.push('폭염 밤 쉼터 개방');
    if (S.lonely.k) parts.push(`어르신 모임 거점 ${S.lonely.k}곳`);
    if (S.kids.k) parts.push(`소아과 ${S.kids.k}곳 지원`);
    if (S.care.k) parts.push(`국공립 어린이집 ${S.care.k}곳 신설`);
    if (S.commute.k) parts.push(`직주근접 주택 ${S.commute.k}단지`);
    if (S.commute.wfh) parts.push(`주 ${S.commute.wfh}일 재택근무 권장`);
    if (S.flood.k) parts.push(`호우 밤 대피소 ${S.flood.k}곳 개방`);
    if (K && S.korea.k) parts.push(`지역 거점병원 ${S.korea.k}곳 (${K.sites.slice(0, S.korea.k).map(x => x.name).join(', ')})`);
    const text = parts.join(', ') || '현행 유지';
    G.news?.post?.({ e: '🧭', n: `시민 제안: ${text}`, b: '사회문제 실험실의 가상 시민 시뮬레이션으로 효과를 비교한 제안입니다.' });
    (G.toast || (() => {}))(`🧭 제안을 시정 소식으로 보냈습니다: ${text}`);
  }

  // 입력과 다른 UI 연결
  addEventListener('keydown', e => {
    if (D.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(D.activeElement.tagName) && D.activeElement.type !== 'range' && D.activeElement.type !== 'checkbox') return;
    if (e.code === 'KeyU' && e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) open ? hide() : show(); }
    else if (open && e.code === 'Escape') { e.stopImmediatePropagation(); hide(); }
  }, true);
  G?.ensureUi?.().then(u => { u.addBusy?.(() => open); u.addHelp?.('🧭 사회문제 실험실', [['심정지, 폭염, 고립, 소아과, 보육, 통근, 침수, 전국 소멸 해결책 시험', 'Shift+U'], ['지도 누르기', '그곳으로 이동']]); }, () => {});
  const mb = D.createElement('button'); mb.id = 'mb-social'; mb.className = 'mb-ext'; mb.textContent = '🧭'; mb.title = '사회문제 실험실'; mb.style.display = D.body.classList.contains('mb-touch') ? '' : 'none';
  mb.onclick = () => (open ? hide() : show()); D.body.appendChild(mb);
  const app = { id: 'social', e: '🧭', l: '사회실험', c: '#7c3aed', render: ui => {
    const k = here(), op = t => () => { ui.close?.(); show(t); };
    const line = k >= 0 ? `여기서 구급차 약 ${data.ems.cell.arr[k]}분, 쉼터 밖 홀몸 어르신 ${num(data.heat.cell.unc[k])}명, 출근 평균 ${data.commute.cell.min[k]}분` : '서울 밖에서는 전국 탭에서 지역 소멸과 병원 거리를 봅니다';
    return ui.card('🧭 우리 동네 사회문제', ui.m(line))
      + ui.btn('🚑 심정지 골든타임', op('ems'), 'g') + ui.btn('🌡️ 폭염 쉼터', op('heat'), 'k') + ui.btn('🫂 홀몸 어르신 고립', op('lonely'), 'k') + ui.btn('🧒 소아과 거리', op('kids'), 'k') + ui.btn('👶 어린이집 자리', op('care'), 'k') + ui.btn('🚇 출퇴근 시간', op('commute'), 'k') + ui.btn('🌊 폭우 대피', op('flood'), 'k') + ui.btn('🗺️ 전국 지역 소멸', op('korea'), 'k')
      + ui.note('가상 시민 시뮬레이션입니다. 컴퓨터에서는 Shift+U 로도 엽니다.');
  } };
  if (G) { (G.phoneApps ||= []).push(app); if (D.querySelector('.ph-hb')) G.phone?.().then(p => p.addApp?.(app), () => {}); }

  const api = {
    open: show, close: hide, get isOpen() { return open; }, data,
    at: () => { const k = here(); return k < 0 ? null : { gu: data.gus[cells[k][2]], emsMin: data.ems.cell.arr[k], heatUncovered: data.heat.cell.unc[k], isolated: data.lonely.cell.iso[k], kidsUncovered: data.kids.cell.unc[k], publicSeatsPerChild: data.care.cell.aPub[k] / 100, commuteMin: data.commute.cell.min[k], floodExposed: data.flood.cell.expo[k] }; },
    korea: loadKorea,
    // 위도 경도의 500m 칸 사실 (시민 이야기, 타임머신 등 다른 모듈용). 서울 밖이면 null
    near: (lat, lon) => { const [x, z] = toXZ(lat, lon), k = cellIdx.get(Math.floor(x / 500) + ',' + Math.floor(z / 500)); if (k === undefined) return null;
      return { gu: data.gus[cells[k][2]], emsMin: data.ems.cell.arr[k], heatUncovered: data.heat.cell.unc[k], isolated: data.lonely.cell.iso[k], kidsUncovered: data.kids.cell.unc[k], publicSeatsPerChild: data.care.cell.kids[k] ? data.care.cell.aPub[k] / 100 : null, commuteMin: data.commute.cell.min[k], floodLow: data.flood.cell.low[k], floodExposed: data.flood.cell.expo[k] }; },
    beacons: on => { beaconsOn = !!on; beaconsOn ? placeBeacons() : clearBeacons(); },
  };
  if (G) G.social = api;
  return api;
}

if (typeof window !== 'undefined' && !window.__koopSocialStarted) { window.__koopSocialStarted = 1; createSocial(window.__game).catch(e => console.warn('[social] 사회문제 실험실을 불러오지 못했습니다', e)); }
