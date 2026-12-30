// 별 보기: 맑은 시골 밤(night-sky.js 밝기 MIN_AMT 이상)에 Shift+L 로 하늘을 올려다봄. 은하수 띠 위 고도 LOOK_EL 쪽으로 카메라(__game.shot 자세)를 들고,
// 놀이용 별자리 모양 4개(실제 별 목록 아님, 띠 둘레에 고정 배치)를 점과 선으로 그리고 이름을 붙임. 처음 한 번 도장. 번들 밖, three 는 게임이 주는 것(three-ns)만
import { BAND_POLE } from './night-sky.js';
import { lineIcons } from '../ui/line-icons.js';

export const STAR_KEY = { label: 'Shift+L', code: 'KeyL', shift: true };
export const MIN_AMT = 0.6, LOOK_EL = 48, LOOK_FOV = 75, EYE = 1.7, STAR_R = 18e3, STAR_REWARD = [80, 500];
// 모양: 이름, 설명(모양), 중심(시선에서 [가로°, 세로°]), 별 [가로°, 세로°](중심 기준), 선 [i, j]
export const PATTERNS = [
  { id: 'dipper', name: '북두칠성', shape: '국자 모양 일곱 별', at: [-30, 6], stars: [[-9, 2], [-5, 4], [-1, 3], [2, 1], [3, -3], [8, -4], [9, 0]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]] },
  { id: 'cassiopeia', name: '카시오페이아', shape: 'W 모양 다섯 별', at: [28, 12], stars: [[-7, 1], [-3.5, -3], [0, 0.5], [3.5, -3], [7, 1]], lines: [[0, 1], [1, 2], [2, 3], [3, 4]] },
  { id: 'triangle', name: '여름 대삼각형', shape: '밝은 세 별 큰 삼각형', at: [-4, -12], stars: [[-8, 4], [8, 5], [1, -7]], lines: [[0, 1], [1, 2], [2, 0]] },
  { id: 'cross', name: '백조자리', shape: '은하수 위 십자 모양', at: [6, 8], stars: [[0, 6], [0, 2], [0, -4], [-4.5, 2.5], [4.5, 1.5]], lines: [[0, 1], [1, 2], [3, 1], [1, 4]] },
];

const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// 띠(극 pole 에 수직인 큰 원) 위에서 고도 el° 인 방향(띠 극 고도가 38° 라 띠는 52° 까지만 오름, 그래서 LOOK_EL 48). 두 해 가운데 남쪽(+z)으로 더 기운 쪽을 고름(늘 같은 쪽)
export function bandLook(pole = BAND_POLE, el = LOOK_EL) {
  const p = norm(pole), e = el * Math.PI / 180;
  let best = null;
  for (let a = 0; a < 3600; a++) {
    const az = a / 10 * Math.PI / 180, d = [Math.cos(e) * Math.sin(az), Math.sin(e), -Math.cos(e) * Math.cos(az)], s = Math.abs(dot(d, p));
    if (!best || s < best.s - 1e-9 || (Math.abs(s - best.s) < 1e-9 && d[2] > best.d[2])) best = { s, d, az };
  }
  return { dir: best.d, heading: best.az * 180 / Math.PI, pitch: el, off: best.s };
}
// 시선 L 둘레 평면(오른쪽 R, 위 U)에서 [가로°, 세로°] 만큼 떨어진 방향(심도 투영: 카메라 원근과 같은 꼴)
export function basis(L) {
  const R = norm(cross(L, [0, 1, 0])), U = cross(R, L);
  return { L, R, U };
}
export const offDir = ({ L, R, U }, du, dv) => norm([0, 1, 2].map(i => L[i] + R[i] * Math.tan(du * Math.PI / 180) + U[i] * Math.tan(dv * Math.PI / 180)));
// 별자리 점과 선(방향 단위 벡터). 돌려줌 [{ id, name, shape, center, stars:[dir], lines }]
export function layoutPatterns(look) {
  const B = basis(look.dir);
  return PATTERNS.map(p => ({ id: p.id, name: p.name, shape: p.shape, lines: p.lines, center: offDir(B, p.at[0], p.at[1]), stars: p.stars.map(([u, v]) => offDir(B, p.at[0] + u, p.at[1] + v)) }));
}
// toXZ 가 선형(korea-stream.js, main.js)이라 두 점으로 거꾸로 셈
export function llOf(toXZ) {
  const [x0, z0] = toXZ(0, 0), [x1, z1] = toXZ(1, 1), kx = x1 - x0, kz = z1 - z0;
  return (x, z) => [(z - z0) / kz, (x - x0) / kx];
}

// 별 보기 진행. G: 게임(st, shot, endShot, camera, scene, THREE, nightSky), saved: 저장(stars), level(): 알림 정도. 키: Shift+L 켜고 끔, Esc,움직임 키,휠은 끔
const MOVE = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Escape']);
export const STAR_CSS = `#star-hint{position:fixed;left:50%;bottom:118px;transform:translateX(-50%);z-index:20;pointer-events:none;display:none;padding:5px 12px;border-radius:99px;background:rgba(10,16,28,.72);color:#e2e8f0;font:600 13px system-ui,sans-serif;white-space:nowrap}
#star-hint.on{display:block}#star-hint kbd{display:inline-block;padding:0 6px;border-radius:5px;background:#ffd36b;color:#0b0f16;font:800 12px system-ui,sans-serif}
#star-names{position:fixed;inset:0;z-index:20;pointer-events:none;display:none;color:#fff;font-family:system-ui,sans-serif}
#star-names.on{display:block}
#star-names .sn{position:absolute;transform:translate(-50%,0);text-align:center;text-shadow:0 1px 6px #000;white-space:nowrap}
#star-names .sn b{display:block;font-size:15px}#star-names .sn small{font-size:11.5px;opacity:.85}
#star-names .sn-help{position:absolute;left:50%;bottom:9%;transform:translateX(-50%);font-size:12.5px;padding:3px 10px;border-radius:8px;background:rgba(10,16,28,.66)}
body.ui-z #star-hint,body.ui-z #star-names .sn,body.ui-z #star-names .sn-help{scale:var(--uiz)}`;
export function createStargaze({ G, toXZ, saved, save = () => {}, toast = () => {}, reward = () => {}, level = () => 'all', D = globalThis.document, win = globalThis }) {
  const toLL = llOf(toXZ), R = STAR_REWARD;
  let active = null, busy = false, hintEl = null, namesEl = null;
  const el = id => { let e = D?.getElementById?.(id); if (!e && D?.createElement) { e = D.createElement('div'); e.id = id; e.setAttribute?.('aria-live', 'polite'); D.body?.appendChild?.(e); } return e; };
  if (D?.head?.appendChild && D.createElement) { const s = D.createElement('style'); s.textContent = STAR_CSS; D.head.appendChild(s); }
  const amount = () => { try { return G?.nightSky?.amount ?? 0; } catch { return 0; } };
  const canLook = () => amount() >= MIN_AMT && G?.st?.mode === 'walk' && !D?.body?.classList?.contains?.('photo-mode') && typeof G?.shot === 'function';
  function buildStars(P, cam) {
    const T = G.THREE, pos = [], seg = [], c = cam.position, at = d => [c.x + d[0] * STAR_R, c.y + d[1] * STAR_R, c.z + d[2] * STAR_R];
    for (const p of P) { for (const d of p.stars) pos.push(...at(d)); for (const [i, j] of p.lines) seg.push(...at(p.stars[i]), ...at(p.stars[j])); }
    const grp = new T.Group(); grp.name = 'journey-constellations';
    const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(seg, 3));
    const pts = new T.Points(pg, new T.PointsMaterial({ color: 0xfff4d6, size: 7, sizeAttenuation: false, transparent: true, depthWrite: false, toneMapped: false }));
    const lns = new T.LineSegments(lg, new T.LineBasicMaterial({ color: 0x9cc3ff, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false }));
    pts.name = 'constellation-stars'; lns.name = 'constellation-lines';
    for (const o of [pts, lns]) { o.frustumCulled = false; o.renderOrder = 2; grp.add(o); }
    return grp;
  }
  // 이름: 모양 가장 아래 별 밑(화면 좌표, 카메라 투영)
  function placeNames() {
    if (!active || !namesEl) return [];
    const cam = G.camera, T = G.THREE, W = win.innerWidth || 1280, H = win.innerHeight || 720, v = new T.Vector3(), c = cam.position, out = [];
    cam.updateMatrixWorld?.();
    for (const p of active.P) {
      const sp = p.stars.map(d => { v.set(c.x + d[0] * STAR_R, c.y + d[1] * STAR_R, c.z + d[2] * STAR_R).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; });
      out.push({ id: p.id, name: p.name, shape: p.shape, x: sp.reduce((s, q) => s + q[0], 0) / sp.length, y: Math.max(...sp.map(q => q[1])) + 12, stars: sp });
    }
    namesEl.innerHTML = out.map(o => `<div class="sn" style="left:${Math.round(o.x)}px;top:${Math.round(o.y)}px"><b>${o.name}</b><small>${o.shape}</small></div>`).join('')
      + `<div class="sn-help"><span>별자리 모양은 놀이용이에요 (Esc 나 움직이면 돌아가요)</span></div>`;
    namesEl.classList.add('on');
    return out;
  }
  async function start() {
    if (active || busy) return 'busy';
    if (!canLook()) { toast('⭐ 맑은 밤 시골에서만 별이 잘 보여요 (도시 불빛과 구름이 없는 곳)'); return 'not-now'; }
    busy = true;
    const look = bandLook(), P = layoutPatterns(look), p = G.st.pos, from = { x: p.x, z: p.z }, [la, lo] = toLL(p.x, p.z), tp = G.st.tpFrom;
    try { await G.shot(la, lo, look.heading, EYE, look.pitch, LOOK_FOV, 0); } catch { busy = false; return 'fail'; }
    // shot 은 제자리 teleport 를 거침: 출발점(철도 여행 카드,여행 기록)은 그대로 둠
    G.st.tpFrom = tp;
    busy = false;
    const grp = buildStars(P, G.camera);
    G.scene.add(grp);
    namesEl = el('star-names'); hintEl?.classList?.remove?.('on');
    active = { grp, P, look, from: { x: G.st.pos.x, z: G.st.pos.z, ox: from.x, oz: from.z } };
    active.names = placeNames();
    if (!saved.stars) { saved.stars = Date.now() || 1; save(); try { reward(R[0], R[1]); } catch {} toast(`⭐ 밤하늘 도장: 별자리 ${P.length}개 +${R[0]} XP`); }
    return 'look';
  }
  function stop() {
    if (!active) return false;
    const a = active; active = null;
    try { G.endShot?.(); } catch {}
    G.scene?.remove?.(a.grp);
    for (const o of a.grp.children) { o.geometry?.dispose?.(); o.material?.dispose?.(); }
    namesEl?.classList?.remove?.('on');
    return true;
  }
  function onKey(e) {
    if (e.repeat) return;
    if (e.code === STAR_KEY.code && !!e.shiftKey === !!STAR_KEY.shift && !(e.ctrlKey || e.metaKey || e.altKey)) { if (active) stop(); else start(); return; }
    if (active && MOVE.has(e.code)) stop();
  }
  const onWheel = () => { if (active) stop(); };
  const onResize = () => { if (active) active.names = placeNames(); };
  // Shift+L is also the rocket launch (index.html) and other places' key: under a starry sky it belongs to the stars.
  (globalThis.__keyClaims ||= new Set()).add(e => e.code === STAR_KEY.code && !!e.shiftKey === !!STAR_KEY.shift && !(e.ctrlKey || e.metaKey || e.altKey) && (!!active || canLook()));
  win.addEventListener?.('keydown', onKey); win.addEventListener?.('wheel', onWheel, { passive: true }); win.addEventListener?.('resize', onResize);
  // 0.5 s 폴: 알림 줄(끔이 아니고 볼 수 있을 때), 보는 중 밤하늘이 흐려지면 돌아감
  function tick() {
    if (active && amount() < MIN_AMT * 0.5) stop();
    const on = !active && !busy && canLook() && level() !== 'off';
    if (on && !hintEl) hintEl = el('star-hint');
    if (hintEl) { if (on) hintEl.innerHTML = `⭐ <kbd>${STAR_KEY.label}</kbd> <span>밤하늘 올려다보기</span>`, lineIcons(hintEl); hintEl.classList?.toggle?.('on', on); }
    return on;
  }
  return { start, stop, tick, onKey, get active() { return active; }, get hint() { return hintEl; }, canLook, placeNames };
}
