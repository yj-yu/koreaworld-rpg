// KO-OP 사회문제 실험실 (번들 밖 지연 모듈, JS 가드와 무관)
// 가상 시민(합성 인구)의 하루 동선과 관계망으로 서울의 사회문제를 재고, 해결책을 비교하고, 추천 지점을 지도와 3D 세계에 보여 준다.
// 데이터: public/data/social/seoul-social.json (npm run sim:social 이 굽는다, research/seoulsim/social.mjs)
// 열기: Shift+U, 모바일 🧭 버튼, 휴대폰 앱 목록(G.phoneApps)
// API: __game.social = { open(tab), close(), data, at(), beacons(on) }
import { ASSUME, RAMP } from './social-model.js';

const D = document;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const num = v => Math.round(v).toLocaleString('ko-KR');
const pc = (v, d = 0) => (v * 100).toFixed(d) + '%';
const TABS = [['ems', '🚑 심정지'], ['heat', '🌡️ 폭염'], ['lonely', '🫂 고립'], ['kids', '🧒 소아과'], ['about', 'ℹ️ 소개']];

export async function createSocial(G = window.__game) {
  const data = await fetch(new URL('data/social/seoul-social.json', D.baseURI)).then(r => r.json());
  const css = D.createElement('link'); css.rel = 'stylesheet'; css.href = new URL('social/social.css', D.baseURI).href; D.head.appendChild(css);
  const O = data.origin, cells = data.cells;
  let tx0 = Infinity, tz0 = Infinity, tx1 = -Infinity, tz1 = -Infinity;
  for (const [tx, tz] of cells) { tx0 = Math.min(tx0, tx); tz0 = Math.min(tz0, tz); tx1 = Math.max(tx1, tx); tz1 = Math.max(tz1, tz); }
  const cellIdx = new Map(cells.map(([tx, tz], k) => [tx + ',' + tz, k]));
  const toXZ = (lat, lon) => [(lon - O.lon) * O.kx, (O.lat - lat) * O.kz];
  const S = { ems: { k: 3, cpr: 0, app: 0 }, heat: { k: 10, night: false }, lonely: { k: 5 }, kids: { k: 5 } };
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
  const sitesOf = t => t === 'ems' ? data.ems.sites.slice(0, S.ems.k) : t === 'heat' ? data.heat.banks.slice(0, S.heat.k) : t === 'lonely' ? data.lonely.sites.slice(0, S.lonely.k) : t === 'kids' ? data.kids.sites.slice(0, S.kids.k) : [];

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
    else { vals = data.kids.cell.unc; max = Math.max(1, ...vals) * 0.6; }
    cells.forEach(([tx, tz], k) => {
      const v = vals[k]; if (t !== 'ems' && !v) { c.fillStyle = '#1e293b'; } else { const [r, g, b] = t === 'ems' ? ramp(v) : ramp(v / max); c.fillStyle = `rgb(${r},${g},${b})`; }
      c.fillRect(ox + (tx - tx0) * s, oz + (tz - tz0) * s, Math.ceil(s), Math.ceil(s));
    });
    const dots = t === 'ems' ? data.ems.stations : t === 'heat' ? (S.heat.night ? data.heat.shelters.filter(f => f[3] === 'dong_office' || f[3] === 'library') : data.heat.shelters) : t === 'lonely' ? data.lonely.centres : t === 'kids' ? data.kids.clinics : [];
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
      : '<span class=sc-lg><i style="background:#22c55e"></i>적음 <i style="background:#dc2626"></i>많음</span> ' + (t === 'heat' ? '흰 점 무더위쉼터 후보 시설' : '흰 점 소아청소년과');
  const mapCard = t => `<div class=sc-card><div class=sc-maphd><h4>${{ ems: '구급차 도착 예상 시간', heat: '쉼터까지 걸어서 10분 밖의 홀몸 어르신', lonely: '바깥 관계가 없는 홀몸 어르신', kids: '소아과 1km 밖 어린이' }[t]}</h4><small>칸 = 500m, 누르면 그곳으로 이동</small></div>
    <canvas class=sc-map width=380 height=320 data-map=${t}></canvas><p class=sc-note>${legend(t)}, 보라 원 = 추천 지점, 하늘색 = 나</p></div>`;
  const slider = (k, l, max, v, unit) => `<label class=sc-sl><span>${l}</span><input type=range data-s=${k} min=0 max=${max} step=1 value=${v}><b>${v}${unit}</b></label>`;
  const siteList = (t, fmt) => { const ss = sitesOf(t); return ss.length ? `<div class=sc-sites>${ss.map((s, i) => `<div><span class=sc-n>${i + 1}</span><span>${esc(s.dong || '')}${s.name ? ` <small>${esc(s.name)}</small>` : ''}</span><b>${fmt(s)}</b><button data-go="${s.ll[0]},${s.ll[1]}">가보기</button></div>`).join('')}</div>` : ''; };
  const hereCard = t => {
    const k = here(); if (k < 0) return '';
    const gu = data.gus[cells[k][2]];
    const line = t === 'ems' ? `구급차 예상 도착 <b>${data.ems.cell.arr[k]}분</b>, 이 칸의 연간 심정지 약 ${data.ems.cell.cases[k]}건`
      : t === 'heat' ? `홀몸 어르신 약 ${num(data.heat.cell.vuln[k])}명 중 쉼터 10분 밖 <b>${num(data.heat.cell.unc[k])}명</b>, 열섬 지표 ${data.heat.cell.heat[k]}`
        : t === 'lonely' ? `홀몸 어르신 약 ${num(data.lonely.cell.alone[k])}명 중 바깥 관계 없음 <b>${num(data.lonely.cell.iso[k])}명</b>`
          : t === 'kids' ? `10세 미만 약 ${num(data.kids.cell.kids[k])}명 중 소아과 1km 밖 <b>${num(data.kids.cell.unc[k])}명</b>` : '';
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
  function renderAbout() {
    return `<div class=sc-card><h4>이 실험실은</h4><p class=sc-note>${esc(data.note)}</p>
      <p class=sc-note>시민 ${num(data.agents)}명(1명 = 실제 ${data.scale}명)이 ${data.days}일 동안 집, 직장, 학교, 동네를 오가는 시뮬레이션에서 누가 어디에 언제 있는지, 누가 혼자 사는지, 누가 누구와 관계를 맺는지를 읽어 문제를 재고, 시설을 어디에 둘 때 효과가 가장 큰지를 차례로 고릅니다.</p>
      <p class=sc-note>정확한 값보다 해결책 사이의 비교에 쓰는 도구입니다. 가정은 연구 문서(docs/research/SOCIAL-PROBLEMS.md)에 모두 적었습니다.</p></div>
      <div class=sc-card><h4>출처</h4><p class=sc-note>${data.sources.map(esc).join('<br>')}<br>서울 열린데이터광장 OA-21072 119안전센터 위치, OA-15052 경로당, OA-22849 구급 출동 현황 (공공누리 제1유형)</p></div>
      <div class=sc-card><label class=sc-ck><input type=checkbox data-s=beacons ${beaconsOn ? 'checked' : ''}><span>🗼 추천 지점을 3D 세계에 빛기둥으로 표시</span></label>
      <button class=sc-btn data-act=propose>📨 지금 고른 해결책을 시정 소식으로 제안</button></div>`;
  }
  function render() {
    win.querySelectorAll('[data-t]').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
    body.innerHTML = tab === 'ems' ? renderEms() : tab === 'heat' ? renderHeat() : tab === 'lonely' ? renderLonely() : tab === 'kids' ? renderKids() : renderAbout();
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
    const all = ['ems', 'heat', 'lonely', 'kids'].flatMap(t => sitesOf(t).map(s => [t, s]));
    if (!all.length) return;
    const col = { ems: 0xef4444, heat: 0xf59e0b, lonely: 0xa855f7, kids: 0x22c55e };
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
  G?.ensureUi?.().then(u => { u.addBusy?.(() => open); u.addHelp?.('🧭 사회문제 실험실', [['심정지, 폭염, 고립, 소아과 해결책 시험', 'Shift+U'], ['지도 누르기', '그곳으로 이동']]); }, () => {});
  const mb = D.createElement('button'); mb.id = 'mb-social'; mb.className = 'mb-ext'; mb.textContent = '🧭'; mb.title = '사회문제 실험실'; mb.style.display = D.body.classList.contains('mb-touch') ? '' : 'none';
  mb.onclick = () => (open ? hide() : show()); D.body.appendChild(mb);
  const app = { id: 'social', e: '🧭', l: '사회실험', c: '#7c3aed', render: ui => {
    const k = here(), op = t => () => { ui.close?.(); show(t); };
    const line = k >= 0 ? `여기서 구급차 약 ${data.ems.cell.arr[k]}분, 쉼터 밖 홀몸 어르신 ${num(data.heat.cell.unc[k])}명` : '서울 밖에서는 자료가 없습니다';
    return ui.card('🧭 우리 동네 사회문제', ui.m(line))
      + ui.btn('🚑 심정지 골든타임', op('ems'), 'g') + ui.btn('🌡️ 폭염 쉼터', op('heat'), 'k') + ui.btn('🫂 홀몸 어르신 고립', op('lonely'), 'k') + ui.btn('🧒 소아과 거리', op('kids'), 'k')
      + ui.note('가상 시민 시뮬레이션입니다. 컴퓨터에서는 Shift+U 로도 엽니다.');
  } };
  if (G) { (G.phoneApps ||= []).push(app); if (D.querySelector('.ph-hb')) G.phone?.().then(p => p.addApp?.(app), () => {}); }

  const api = {
    open: show, close: hide, get isOpen() { return open; }, data,
    at: () => { const k = here(); return k < 0 ? null : { gu: data.gus[cells[k][2]], emsMin: data.ems.cell.arr[k], heatUncovered: data.heat.cell.unc[k], isolated: data.lonely.cell.iso[k], kidsUncovered: data.kids.cell.unc[k] }; },
    beacons: on => { beaconsOn = !!on; beaconsOn ? placeBeacons() : clearBeacons(); },
  };
  if (G) G.social = api;
  return api;
}

if (typeof window !== 'undefined' && !window.__koopSocialStarted) { window.__koopSocialStarted = 1; createSocial(window.__game).catch(e => console.warn('[social] 사회문제 실험실을 불러오지 못했습니다', e)); }
