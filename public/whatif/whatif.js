import { districtContext } from '../ui/district-context.js';
// KO-OP "만약에" 타임머신 (번들 밖 지연 모듈, JS 가드와 무관)
// 지금 서 있는 동네에 생활 시설 하나(마을버스, 국공립 어린이집, 공원, 사랑방, 소아과)를 더하고 몇 년을 빨리 돌려,
// 시설이 없는 미래와 있는 미래의 거리와 시민 생활을 나란히 보여 준다. 모든 결과는 가상 시뮬레이션이다.
// 자료: 사회문제 실험실, 인구 동태, 경제, 시민 수용량의 구워진 결과 (모형 public/whatif/whatif-model.js)
// 열기: Shift+Y, 메뉴 홈의 세계 시뮬레이션, 휴대폰 앱 '만약에'. index.html 의 대리 스크립트가 처음 열 때만 이 모듈을 불러온다.
// API: __game.whatif = { open(kind), close(), run(kind, years, x?, z?), result(), clear() }
import { buildWorld, simulate, simulateRegion, timeline, stories, KINDS, ASSUME, METRIC_INFO, FICTION } from './whatif-model.js';
import { decodeCapacity } from '../npc/citizen-sim.js';

const D = document;
const U = p => new URL(p, D.baseURI).href;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const num = v => Math.round(v).toLocaleString('ko-KR');
const COL = { bus: 0x38bdf8, daycare: 0xf472b6, park: 0x4ade80, hall: 0xfbbf24, clinic: 0xf87171 };
// 표에 보일 지표: [키, 좋아지는 방향 (+1 커질수록 좋음, -1 작을수록 좋음, 0 중립), 소수 자리]
const ROWS = [['res', 0, 0], ['kids04', 0, 0], ['pubShare', 1, 0], ['commute', -1, 1], ['iso', -1, 0], ['heatUnc', -1, 0], ['kidsUnc', -1, 0], ['walk', 1, 1], ['street', 1, 1], ['shop', 1, 1], ['rent', -1, 0], ['work', 1, 0]];
const HEAD = { bus: 'commute', daycare: 'pubShare', park: 'walk', hall: 'iso', clinic: 'kidsUnc' };

let W = null, loading = null, NAT = null, natLoading = null;
function load() {
  return loading ||= Promise.all([
    fetch(U('data/social/seoul-social.json')).then(r => r.json()), fetch(U('data/demography.json')).then(r => r.json()),
    fetch(U('data/economy/base.json')).then(r => r.json()), fetch(U('data/citizens/capacity.bin')).then(r => r.arrayBuffer()),
    fetch(U('data/subway-stations.json')).then(r => r.json()).catch(() => ({ stations: [] })), fetch(U('data/seoul-dongs.json')).then(r => r.json()).catch(() => []),
  ]).then(([social, demo, econ, capBuf, sub, dongs]) => { W = buildWorld({ social, demo, econ, cap: decodeCapacity(capBuf), stations: sub.stations || [] }); W.dongs = dongs.map(d => { const [x, z] = W.toXZ(d.lat, d.lon); return { n: d.name, x, z }; }); return W; });
}
function loadNational() {
  return natLoading ||= Promise.all([
    fetch(U('data/korea-demography.json')).then(r => r.json()),
    fetch(U('data/economy/national.json')).then(r => r.json()),
  ]).then(([koreaDemo, nationalEcon]) => (NAT = { koreaDemo, nationalEcon })).catch(() => { natLoading = null; return null; });
}

export function createWhatIf(G = window.__game) {
  const css = D.createElement('link'); css.rel = 'stylesheet'; css.href = U('whatif/whatif.css'); D.head.appendChild(css);
  const S = { kind: 'bus', years: 5, shown: 0, R: null, playing: false };
  let open = false;

  const win = D.createElement('div'); win.id = 'wi-win'; win.className = 'wi-win';
  win.innerHTML = `<div class=wi-hd><b>⏳ 만약에 타임머신</b><small>우리 동네 가상 미래</small><button data-x title="닫기">✕</button></div>
    <div class=wi-fic>🧪 ${esc(FICTION)} 숫자는 비교를 위한 모형 추정치입니다.</div><div class=wi-body></div>`;
  D.body.appendChild(win);
  const body = win.querySelector('.wi-body');

  const pos = () => G?.st?.pos ? { x: G.st.pos.x, z: G.st.pos.z } : null;
  const dongAt = (x, z) => { let b = null, bd = 2500; for (const d of W?.dongs || []) { const v = Math.hypot(d.x - x, d.z - z); if (v < bd) { bd = v; b = d; } } return b?.n || ''; };

  const fmt = (k, v, dp) => k === 'pubShare' ? Math.round(v * 100) + '%' : k === 'rent' ? num(v / 1000) + '천원' : dp ? v.toFixed(dp) : num(v);
  function deltaCell(k, good, dp, a, b) {
    const d = k === 'pubShare' ? (a - b) * 100 : a - b, eps = k === 'pubShare' ? 0.5 : dp ? 0.05 : 0.5;
    if (Math.abs(d) < eps) return '<td class=wi-0>그대로</td>';
    const cls = good === 0 ? 'wi-n' : (d > 0) === (good > 0) ? 'wi-up' : 'wi-dn';
    const txt = k === 'pubShare' ? `${d > 0 ? '+' : ''}${d.toFixed(1)}%p` : k === 'rent' ? `${d > 0 ? '+' : ''}${num(d)}원` : `${d > 0 ? '+' : ''}${dp ? d.toFixed(dp) : num(d)}`;
    return `<td class=${cls}>${txt}</td>`;
  }

  function chart(R, key, t) {
    const W0 = 380, H0 = 120, P = 26, n = R.years.length, A = R.base.map(r => r[key]), B = R.alt.map(r => r[key]);
    const all = A.concat(B), lo = Math.min(...all), hi = Math.max(...all), span = hi - lo || Math.abs(hi) * 0.05 || 1;
    const X = i => P + i * (W0 - P - 8) / (n - 1), Y = v => H0 - 18 - (v - lo) / span * (H0 - 34);
    const path = arr => arr.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join('');
    const info = METRIC_INFO[key], fv = v => fmt(key, v, key === 'commute' || key === 'walk' ? 1 : 0);
    return `<svg class=wi-ch viewBox="0 0 ${W0} ${H0}" role=img aria-label="${esc(info.l)} 변화">
      <line x1=${X(t)} x2=${X(t)} y1=6 y2=${H0 - 16} stroke="#64748b" stroke-dasharray="3 3"/>
      <path d="${path(A)}" fill=none stroke="#94a3b8" stroke-width=2 stroke-dasharray="5 4"/>
      <path d="${path(B)}" fill=none stroke="#${COL[R.kind].toString(16).padStart(6, '0')}" stroke-width=2.6/>
      <circle cx=${X(t)} cy=${Y(B[t])} r=4 fill="#${COL[R.kind].toString(16).padStart(6, '0')}"/>
      <text x=${P} y=${H0 - 3} fill="#94a3b8" font-size=10>${R.years[0]}</text><text x=${W0 - 8} y=${H0 - 3} fill="#94a3b8" font-size=10 text-anchor=end>${R.years[n - 1]}</text>
      <text x=4 y=12 fill="#cbd5e1" font-size=10>${esc(fv(hi))}</text><text x=4 y=${H0 - 20} fill="#cbd5e1" font-size=10>${esc(fv(lo))}</text>
    </svg><p class=wi-note><i class=wi-lg style="border-color:#94a3b8;border-style:dashed"></i>시설이 없는 미래 <i class=wi-lg style="border-color:#${COL[R.kind].toString(16).padStart(6, '0')}"></i>시설이 있는 미래, ${esc(info.l)}</p>`;
  }

  const regionAt = p => {
    const w = D.getElementById('where')?.textContent || '';
    if (w) { const r = simulateRegion(NAT, w, S.kind, 0, p); if (r.ok) return w; }
    const ll = p && G?.toLL?.(p.x, p.z);
    if (ll && Number.isFinite(ll[0]) && Number.isFinite(ll[1])) return { lat: ll[0], lon: ll[1] };
    return w;
  };
  const simAt = (kind, years, p) => {
    const h = W ? simulate(W, kind, p.x, p.z, years) : { ok: false };
    if (h.ok) return h;
    if (NAT) return simulateRegion(NAT, regionAt(p), kind, years, p);
    return h;
  };

  function renderPick() {
    const p = pos(), H = p && W ? simAt(S.kind, 0, p) : null;
    if (p && W && !H?.ok && !NAT) loadNational().then(() => open && render());
    const where = !W ? '자료를 불러오는 중...' : !p ? '위치를 알 수 없어요.' : H?.ok
      ? (H.scope === 'region' ? `📍 ${esc(H.gu)} 대표 동네 (광역 시도 모형 추정)` : `📍 ${esc(H.gu)} ${esc(dongAt(p.x, p.z))} 근처, 반경 1km 동네`)
      : (!NAT ? '📍 전국 시도 자료를 불러오는 중...' : '📍 한국 17개 시도 안에서 쓸 수 있어요.');
    return `<div class=wi-card><h3>이 동네에 무엇이 생기면?</h3><p>${where}</p>
      <div class=wi-kinds>${KINDS.map(k => `<button data-k=${k.id} class="${k.id === S.kind ? 'on' : ''}"><span>${k.e}</span><b>${esc(k.l)}</b><small>${esc(k.d)}</small></button>`).join('')}</div>
      <label class=wi-sl><span>⏩ 몇 년 뒤를 볼까요</span><input type=range data-y min=1 max=10 step=1 value=${S.years}><b>${S.years}년</b></label>
      <button class=wi-go data-act=run ${H?.ok ? '' : 'disabled'}>⏳ 시간 빨리 감기</button></div>
      <div class=wi-card><p class=wi-note>사회문제 실험실의 가상 시민(보육, 소아과, 고립, 폭염, 출근 시간), 인구 시뮬레이션의 구별 미래 인구, 경제 시뮬레이션의 월세와 소득을 이어서 계산합니다. 정치나 실제 개발 계획과는 관계없는 놀이용 실험입니다.</p></div>`;
  }

  function renderResult() {
    const R = S.R, t = S.shown, K = KINDS.find(k => k.id === R.kind), now = R.base[0], a = R.alt[t], b = R.base[t], yr = R.years[t];
    const inf = R.info, extra = R.kind === 'bus' ? (inf.station ? `${esc(inf.station)}역에서 이곳을 지나 약 ${(inf.routeM / 1000).toFixed(1)}km, 지하철 갈아타는 승객 약 ${num(inf.riders || 0)}명, 1명당 편도 ${inf.riderSave}분 단축` : '')
      : R.kind === 'daycare' ? `대기 아이 약 ${num(inf.waiting)}명 중 ${num(inf.placed)}명이 자리를 얻어요` : R.kind === 'hall' ? `꾸준히 오는 어르신 약 ${num(inf.members)}명` : R.kind === 'clinic' ? `소아과가 1km 안에 새로 닿는 아이 약 ${num(inf.kidsCovered)}명` : '';
    const ev = timeline(R).filter(e => e[0] <= yr), st = stories(R, W, t);
    return `<div class="wi-card wi-top"><div class=wi-yr><span>${K.e}</span><div><small>${esc(R.gu)} ${esc(dongAt(R.site.x, R.site.z))}, ${esc(K.l)}</small><b>${yr}년</b><small>${t ? `${t}년이 흘렀어요` : '오늘'}</small></div></div>
      ${extra ? `<p>${extra}</p>` : ''}${inf.notes.map(n => `<p class=wi-warn>⚠️ ${esc(n)}</p>`).join('')}
      <input type=range class=wi-scrub data-t min=0 max=${R.years.length - 1} value=${t} aria-label="연도">
      <div class=wi-btns><button data-act=play>${S.playing ? '⏸ 멈춤' : '▶ 다시 감기'}</button><button data-act=back>↩ 다른 시설</button><button data-act=holo>${holo ? '🙈 3D 미리보기 끄기' : '👀 3D 미리보기'}</button></div></div>
      <div class=wi-card><h4>${yr}년 동네 비교</h4><table class=wi-tb><thead><tr><th></th><th>오늘</th><th>없을 때</th><th>있을 때</th><th>차이</th></tr></thead><tbody>
      ${ROWS.filter(([k]) => k !== 'work' || R.kind === 'daycare').map(([k, good, dp]) => `<tr${k === HEAD[R.kind] ? ' class=wi-hl' : ''}><td>${esc(METRIC_INFO[k].l)}${METRIC_INFO[k].u === '지수' ? ' <small>(오늘 100)</small>' : ''}</td><td>${fmt(k, now[k], dp)}</td><td>${fmt(k, b[k], dp)}</td><td>${fmt(k, a[k], dp)}</td>${deltaCell(k, good, dp, a[k], b[k])}</tr>`).join('')}
      </tbody></table><p class=wi-note>동네 = 반경 약 1km. 주민 수는 인구 시뮬레이션의 구 추세를 따라 함께 변해요. 초록은 생활이 나아지는 쪽, 주황은 부담이 커지는 쪽입니다.</p></div>
      <div class=wi-card><h4>📈 한눈에 보기</h4>${chart(R, HEAD[R.kind], t)}</div>
      <div class=wi-card><h4>🗓️ 동네에 생기는 일</h4><ol class=wi-tl>${ev.map(([y, s]) => `<li><b>${y}</b><span>${esc(s)}</span></li>`).join('') || '<li><span>아직 눈에 띄는 변화가 없어요.</span></li>'}</ol></div>
      <div class=wi-card><h4>🧑‍🤝‍🧑 동네 시민 이야기 <small>(지어낸 가상 인물)</small></h4>${st.map(s => `<div class=wi-st><span>${s.e}</span><div><b>${esc(s.who)}</b><p><small>오늘</small> ${esc(s.now)}</p><p><small>만약에</small> ${esc(s.then)}</p></div></div>`).join('')}</div>
      <div class=wi-card><details><summary>🔎 모형의 가정 보기</summary><ul class=wi-as>${Object.entries(ASSUME.why).map(([k, v]) => `<li><code>${esc(k)}</code> ${esc(String(ASSUME[k]))}: ${esc(v)}</li>`).join('')}</ul></details>
      <button class=wi-share data-act=share>📨 이 가상 미래를 도시 소식에 공유</button></div>`;
  }

  function render() {
    const y = body.scrollTop;
    body.innerHTML = S.R ? renderResult() : renderPick();
    body.scrollTop = y;
  }

  // 빨리 감기: 1년에 0.45초
  let playT = 0;
  function play() {
    if (!S.R) return; S.playing = true; S.shown = 0; render(); updateHolo(); clearInterval(playT);
    playT = setInterval(() => { if (!S.R || S.shown >= S.R.years.length - 1) { clearInterval(playT); S.playing = false; if (open) render(); return; } S.shown++; if (open) render(); updateHolo(); }, 450);
  }
  function run(kind = S.kind, years = S.years, x, z) {
    if (!W) return null;
    const p = x === undefined ? pos() : { x, z }; if (!p) return null;
    const R = simAt(kind, years, p); if (!R.ok) { (G?.toast || (() => {}))('⏳ ' + R.reason); return R; }
    R.liso = LISO; S.kind = kind; S.years = years; S.R = R; S.shown = 0; placeHolo(); return R;
  }

  // 3D 미리보기: 반투명 시설 모형 + 걷는 사람(가상) + 연도 팻말. 2~4 draw call, 창을 닫아도 남고 끄기 버튼으로 지운다.
  let holo = null, raf = 0;
  function clearHolo() {
    if (!holo) return; cancelAnimationFrame(raf);
    holo.traverse(o => { o.geometry?.dispose?.(); if (o.material) { o.material.map?.dispose?.(); o.material.dispose?.(); } });
    holo.parent?.remove(holo); holo = null;
  }
  function label(T, text, sub) {
    const L = x => (x && globalThis.__i18n?.tr?.(x)) || x; text = L(text); sub = L(sub); // 17차: 화면에 뜨는 이름표도 영어로
    const cv = D.createElement('canvas'); cv.width = 512; cv.height = 160; const c = cv.getContext('2d');
    c.fillStyle = 'rgba(15,23,42,.82)'; c.beginPath(); c.roundRect(6, 6, 500, 148, 26); c.fill(); c.strokeStyle = '#a78bfa'; c.lineWidth = 5; c.stroke();
    c.fillStyle = '#fff'; c.font = 'bold 54px Pretendard Variable, system-ui, sans-serif'; c.textAlign = 'center'; c.fillText(text, 256, 74, 480);
    c.fillStyle = '#c4b5fd'; c.font = '34px Pretendard Variable, system-ui, sans-serif'; c.fillText(sub, 256, 126, 480);
    const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace;
    const sp = new T.Sprite(new T.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, fog: false })); sp.scale.set(11, 3.4, 1); sp.raycast = () => {}; return sp;
  }
  function facility(T, kind, mat) {
    const g = new T.Group(), add = (geo, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
    if (kind === 'bus') { add(new T.CylinderGeometry(0.12, 0.12, 3, 8), 0, 1.5, 0); add(new T.BoxGeometry(1.4, 0.9, 0.1), 0, 3.1, 0); add(new T.BoxGeometry(4, 0.1, 1.6), 2.4, 2.6, 0); add(new T.BoxGeometry(4, 0.5, 0.5), 2.4, 0.45, -0.5); add(new T.BoxGeometry(9, 3, 2.5), 2.5, 1.7, 3.2); }
    else if (kind === 'daycare') { add(new T.BoxGeometry(12, 5, 9), 0, 2.5, 0); const r = add(new T.CylinderGeometry(0, 8.5, 3, 4), 0, 6.5, 0); r.rotation.y = Math.PI / 4; add(new T.BoxGeometry(8, 0.6, 0.2), 0, 0.3, 7); }
    else if (kind === 'park') { for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, rr = 6 + (i % 3) * 3; add(new T.CylinderGeometry(0.25, 0.3, 2.2, 6), Math.cos(a) * rr, 1.1, Math.sin(a) * rr); add(new T.SphereGeometry(1.8, 8, 6), Math.cos(a) * rr, 3.4, Math.sin(a) * rr); } add(new T.CylinderGeometry(14, 14, 0.12, 32), 0, 0.06, 0); }
    else if (kind === 'hall') { add(new T.BoxGeometry(10, 3.6, 7), 0, 1.8, 0); const r = add(new T.CylinderGeometry(0, 7.6, 2.2, 4), 0, 4.7, 0); r.rotation.y = Math.PI / 4; add(new T.BoxGeometry(2, 0.5, 0.6), 7, 0.45, 0); }
    else { add(new T.BoxGeometry(9, 9, 8), 0, 4.5, 0); add(new T.BoxGeometry(2.6, 0.8, 0.3), 0, 7, 4.2); add(new T.BoxGeometry(0.8, 2.6, 0.3), 0, 7, 4.2); }
    return g;
  }
  function placeHolo() {
    const T = G?.THREE, sc = G?.scene, R = S.R; if (!T || !sc || !R) return;
    clearHolo();
    const cam = G.camera, dir = new T.Vector3(); cam?.getWorldDirection?.(dir); dir.y = 0; if (dir.lengthSq() < 1e-4) dir.set(0, 0, -1); dir.normalize();
    const x = R.site.x + dir.x * 16, z = R.site.z + dir.z * 16, y = (G.heightAt?.(x, z) || 0);
    holo = new T.Group(); holo.name = 'whatif-holo'; holo.position.set(x, y, z);
    const mat = new T.MeshBasicMaterial({ color: COL[R.kind], transparent: true, opacity: 0.42, depthWrite: false, fog: false });
    const f = facility(T, R.kind, mat); f.rotation.y = Math.atan2(-dir.x, -dir.z); holo.add(f);
    // 걷는 가상 주민: 거리 활기 지수에 따라 수가 늘거나 준다
    const geo = new T.CylinderGeometry(0.22, 0.3, 1.6, 6); geo.translate(0, 0.8, 0);
    const pm = new T.MeshBasicMaterial({ color: 0xe9d5ff, transparent: true, opacity: 0.7, depthWrite: false, fog: false });
    const walkers = new T.InstancedMesh(geo, pm, 48); walkers.frustumCulled = false; walkers.count = 0; holo.add(walkers);
    const tag = label(T, '', ''); tag.position.set(0, R.kind === 'clinic' ? 11.5 : 8, 0); holo.add(tag);
    holo.userData = { walkers, tag, seeds: Array.from({ length: 48 }, (_, i) => [((i * 97) % 360) / 57.3, 5 + (i * 37 % 13), 0.25 + (i % 5) * 0.06, (i % 2) * 2 - 1]) };
    sc.add(holo); updateHolo();
    const m = new T.Matrix4(), t0 = performance.now();
    const step = () => {
      if (!holo) return; const t = (performance.now() - t0) / 1000, w = holo.userData.walkers, sd = holo.userData.seeds;
      for (let i = 0; i < w.count; i++) { const [a, r, sp, d] = sd[i], q = a + t * sp * d * 0.35; m.makeTranslation(Math.cos(q) * r, 0, Math.sin(q) * r); w.setMatrixAt(i, m); }
      w.instanceMatrix.needsUpdate = true; raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }
  function updateHolo() {
    if (!holo || !S.R) return;
    const T = G.THREE, R = S.R, t = S.shown, K = KINDS.find(k => k.id === R.kind);
    const lift = (R.alt[t].street - R.base[t].street) / Math.max(1, R.base[t].street);
    holo.userData.walkers.count = Math.max(6, Math.min(48, Math.round(14 * (1 + lift * 25) * (t ? 1 : 0.6))));
    const old = holo.userData.tag; const tag = label(T, `${K.e} 가상 미래 ${R.years[t]}년`, `${K.l}, ${t}년 뒤`); tag.position.copy(old.position);
    holo.remove(old); old.material.map.dispose(); old.material.dispose(); holo.add(tag); holo.userData.tag = tag;
  }

  function share() {
    const R = S.R; if (!R) return; const t = R.years.length - 1, K = KINDS.find(k => k.id === R.kind), key = HEAD[R.kind], a = R.alt[t][key], b = R.base[t][key];
    const what = key === 'commute' ? `출근 ${(b - a).toFixed(1)}분 단축` : key === 'pubShare' ? `국공립 보육 ${((a - b) * 100).toFixed(1)}%p 상승` : key === 'walk' ? `주민 걷기 하루 ${(a - b).toFixed(1)}분 증가` : key === 'iso' ? `고립 어르신 ${num(b - a)}명 감소` : `소아과 먼 아이 ${num(b - a)}명 감소`;
    G?.news?.post?.({ id: 'whatif:' + R.kind + ':' + Math.round(R.site.x) + ':' + Math.round(R.site.z), e: '⏳', n: `(가상) 만약 ${R.gu}에 ${K.l}이 생긴다면: ${R.years[t]}년 ${what}`, b: '만약에 타임머신 놀이 결과입니다. ' + FICTION, x: R.site.x, z: R.site.z, r: 800, minor: 1 });
    (G?.toast || (() => {}))('⏳ 가상 미래를 도시 소식에 올렸어요');
  }

  // 마음 모형의 고립과 외로움 연관(public/data/npc/psyche.json link.isoLonely65): 고립이 줄어든 어르신 중 외로움이 풀리는 몫
  let LISO = 0; fetch(new URL('data/npc/psyche.json', D.baseURI)).then(r => r.json()).then(j => { LISO = j.link?.isoLonely65 || 0; if (S.R) S.R.liso = LISO; }, () => {});
  function show(kind) { if (kind && KINDS.some(k => k.id === kind)) { S.kind = kind; S.R = null; } open = true; districtContext(win, G); win.classList.add('on'); D.exitPointerLock?.(); render(); if (!W) load().then(() => open && render(), () => { body.innerHTML = '<div class=wi-card><p>자료를 불러오지 못했어요.</p></div>'; }); }
  function hide() { open = false; win.classList.remove('on'); }

  win.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.x !== undefined) return hide();
    if (b.dataset.k) { S.kind = b.dataset.k; return render(); }
    const a = b.dataset.act;
    if (a === 'run') { if (run()?.ok) play(); return; }
    if (a === 'play') { if (S.playing) { clearInterval(playT); S.playing = false; render(); } else play(); return; }
    if (a === 'back') { clearInterval(playT); S.playing = false; S.R = null; return render(); }
    if (a === 'holo') { holo ? clearHolo() : placeHolo(); return render(); }
    if (a === 'share') return share();
  });
  win.addEventListener('input', e => {
    if (e.target.dataset.y !== undefined) { S.years = +e.target.value; e.target.nextElementSibling.textContent = S.years + '년'; }
    if (e.target.dataset.t !== undefined) { clearInterval(playT); S.playing = false; S.shown = +e.target.value; render(); updateHolo(); }
  });
  addEventListener('keydown', e => {
    if (D.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(D.activeElement.tagName) && D.activeElement.type !== 'range') return;
    if (e.code === 'KeyY' && e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) open ? hide() : show(); }
    else if (open && e.code === 'Escape') { e.stopImmediatePropagation(); hide(); }
  }, true);
  // 메뉴 홈의 세계 시뮬레이션 칸 (index.html data-sim=whatif). 메뉴는 스스로 닫힌다.
  D.addEventListener('click', e => { if (e.target.closest?.('[data-sim="whatif"]')) setTimeout(() => show(), 0); }, true);
  G?.ensureUi?.().then(u => { u.addBusy?.(() => open); u.addHelp?.('⏳ 만약에 타임머신', [['동네에 시설 하나를 더하고 몇 년 뒤를 미리 보기 (가상)', 'Shift+Y']]); }, () => {});
  const app = { id: 'whatif', e: '⏳', l: '만약에', c: '#8b5cf6', render: ui => {
    const op = k => () => { ui.close?.(); show(k); };
    return ui.card('⏳ 만약에 타임머신', ui.m('우리 동네에 시설 하나가 생기면 몇 년 뒤 거리와 이웃은 어떻게 달라질까요?'))
      + KINDS.map((k, i) => ui.btn(`${k.e} ${k.l}`, op(k.id), i ? 'k' : 'g')).join('') + ui.note(FICTION + ' 컴퓨터에서는 Shift+Y 로도 엽니다.');
  } };
  // index.html 의 가벼운 대리 앱이 이미 있으면 그대로 둔다 (모듈은 처음 열 때만 불러온다)
  if (G && !(G.phoneApps || []).some(a => a.id === 'whatif')) { (G.phoneApps ||= []).push(app); if (D.querySelector('.ph-hb')) G.phone?.().then(p => p.addApp?.(app), () => {}); }

  const api = {
    open: show, close: hide, get isOpen() { return open; }, load,
    run: (kind, years = 5, x, z) => load().then(() => { const R = run(kind, years, x, z); if (R?.ok) { S.shown = R.years.length - 1; updateHolo(); if (open) render(); } return R; }),
    result: () => S.R, clear: () => { clearHolo(); if (open) render(); },
  };
  if (G) G.whatif = api;
  return api;
}

if (typeof window !== 'undefined' && !window.__koopWhatIfStarted) { window.__koopWhatIfStarted = 1; try { createWhatIf(window.__game); } catch (e) { console.warn('[whatif] 만약에 타임머신을 불러오지 못했습니다', e); } }
