// KO-OP 사회문제 실험실 시동 모듈 (번들 밖, 약 3 KB)
// 게임 시작 때는 이것만 불러온다. 단축키 Shift+U, 모바일 🧭 버튼, 휴대폰 앱, 도움말만 걸어 두고
// 실험실 본체(social.js, CSS, seoul-social.json)는 처음 열 때 받는다.
// near(lat, lon), at() 는 칸별 요약(seoul-social-cells.json)만 쓰며, 처음 부를 때 받기 시작하고 받기 전에는 null 을 돌려준다.
// API: __game.social = { open(tab), close(), isOpen, ready(), at(), near(lat, lon), beacons(on), korea(), data }
const D = document, U = p => new URL(p, D.baseURI).href;
const G = window.__game;
let full = null, loading = null, C = null, cLoading = null;

function load() {
  return loading ||= import(U('social/social.js')).then(m => m.createSocial(G)).then(a => (full = a))
    .catch(e => { loading = null; console.warn('[social] 사회문제 실험실을 불러오지 못했습니다', e); throw e; });
}
function cellsData() {
  if (!cLoading) cLoading = fetch(U('data/social/seoul-social-cells.json')).then(r => r.json()).then(j => {
    const O = j.origin, idx = new Map(j.cells.map(([tx, tz], k) => [tx + ',' + tz, k]));
    C = { j, idx, toXZ: (lat, lon) => [(lon - O.lon) * O.kx, (O.lat - lat) * O.kz] };
  }).catch(() => { cLoading = null; });
  return C;
}
function factsAt(x, z) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
  const c = cellsData(); if (!c) return null;
  const k = c.idx.get(Math.floor(x / 500) + ',' + Math.floor(z / 500)); if (k === undefined) return null;
  const f = c.j.f;
  return { gu: c.j.gus[c.j.cells[k][2]], emsMin: f.emsMin[k], heatUncovered: f.heatUncovered[k], isolated: f.isolated[k], kidsUncovered: f.kidsUncovered[k],
    publicSeatsPerChild: f.careKids[k] ? f.aPub[k] / 100 : null, commuteMin: f.commuteMin[k], floodLow: f.floodLow[k], floodExposed: f.floodExposed[k] };
}
const isOpen = () => !!full?.isOpen;
const show = t => load().then(a => a.open(t), () => {});
const hide = () => full?.close();
const toggle = () => (isOpen() ? hide() : show());

addEventListener('keydown', e => {
  if (D.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(D.activeElement.tagName) && D.activeElement.type !== 'range' && D.activeElement.type !== 'checkbox') return;
  if (e.code === 'KeyU' && e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) toggle(); }
  else if (isOpen() && e.code === 'Escape') { e.stopImmediatePropagation(); hide(); }
}, true);
G?.ensureUi?.().then(u => { u.addBusy?.(isOpen); u.addHelp?.('🧭 사회문제 실험실', [['심정지, 폭염, 고립, 소아과, 보육, 통근, 침수, 전국 소멸 해결책 시험', 'Shift+U'], ['지도 누르기', '그곳으로 이동']]); }, () => {});
const mb = D.createElement('button'); mb.id = 'mb-social'; mb.className = 'mb-ext'; mb.textContent = '🧭'; mb.title = '사회문제 실험실';
mb.style.display = D.body.classList.contains('mb-touch') ? '' : 'none'; mb.onclick = toggle; D.body.appendChild(mb);

const num = v => Math.round(v).toLocaleString('ko-KR');
const app = { id: 'social', e: '🧭', l: '사회실험', c: '#7c3aed', render: ui => {
  const p = G?.st?.pos, f = p ? factsAt(p.x, p.z) : null, op = t => () => { ui.close?.(); show(t); };
  const line = f ? `여기서 구급차 약 ${f.emsMin}분, 쉼터 밖 홀몸 어르신 ${num(f.heatUncovered)}명, 출근 평균 ${f.commuteMin}분` : C ? '서울 밖에서는 전국 탭에서 지역 소멸과 병원 거리를 봅니다' : '동네 수치를 받는 중입니다. 잠시 뒤 다시 열어 보세요';
  return ui.card('🧭 우리 동네 사회문제', ui.m(line))
    + ui.btn('🚑 심정지 골든타임', op('ems'), 'g') + ui.btn('🌡️ 폭염 쉼터', op('heat'), 'k') + ui.btn('🫂 홀몸 어르신 고립', op('lonely'), 'k') + ui.btn('🧒 소아과 거리', op('kids'), 'k') + ui.btn('👶 어린이집 자리', op('care'), 'k') + ui.btn('🚇 출퇴근 시간', op('commute'), 'k') + ui.btn('🌊 폭우 대피', op('flood'), 'k') + ui.btn('🗺️ 전국 지역 소멸', op('korea'), 'k')
    + ui.note('가상 시민 시뮬레이션입니다. 컴퓨터에서는 Shift+U 로도 엽니다.');
} };
if (G) { (G.phoneApps ||= []).push(app); if (D.querySelector('.ph-hb')) G.phone?.().then(p => p.addApp?.(app), () => {}); }

const api = {
  open: show, close: hide, get isOpen() { return isOpen(); }, ready: load,
  get data() { return full?.data || null; },
  at: () => { const p = G?.st?.pos; return p ? factsAt(p.x, p.z) : null; },
  near: (lat, lon) => { const c = cellsData(); if (!c) return null; const [x, z] = c.toXZ(lat, lon); return factsAt(x, z); },
  korea: () => load().then(a => a.korea()),
  beacons: on => load().then(a => a.beacons(on)),
};
if (G) G.social = api;
