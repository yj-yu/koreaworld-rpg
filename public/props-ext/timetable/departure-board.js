// 지방 역 승강장의 출발 안내판: 역 이름과 다음에 떠나는 열차(시각, 종류, 행선지, 늦는 분).
//   그림 한 장(512 x 512: 위 절반은 안내판, 아래 절반은 역명판 앞뒤 면, name-board.js)을 여러 판이 함께 쓰고, 기둥까지 한 메시라 가까이 있을 때만 그리기 1번이 는다. 글이 바뀔 때만 다시 그린다.
//   3D 표지라 실제 역처럼 한국어로 둔다. 모양은 일반적인 것이고 상표는 없다. 늦는 분은 추정(delay.js)이다.
import { boardSites } from './board-sites.js';
import { addNames, nameSites, namesFor, paintNames } from './name-board.js';
import { loadStations } from '../small-stations/data.js';
import { formatTransferMinute } from './late-transfer.js';
export const PX = [512, 512], BOARD_H = 256, ROWS = 4, SIZE = [2.3, 1.15], BOTTOM = 2.35, REPAINT = 3, LOOK = 1, DARK_UV = [.004, .996], NAME_V = [[.25, .5], [0, .25]];

/** 안내판 줄 [시각, 종류, 행선지, 상태]. rows: departures.js */
export const textRows = rows => rows.slice(0, ROWS).map(r => [r.time, r.type, r.to, r.late > 0 ? r.late + '분 지연' : '정시 출발']);
export function paint(c, name, rows) {
  const W = PX[0], H = BOARD_H, F = (px, w = 700) => `${w} ${px}px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif`;
  c.fillStyle = '#0b0e12'; c.fillRect(0, 0, W, H); c.fillStyle = '#16324f'; c.fillRect(6, 6, W - 12, 46);
  c.textBaseline = 'middle'; c.fillStyle = '#f2f5f7'; c.font = F(29); c.textAlign = 'left'; c.fillText(name + '역', 20, 30, 240);
  c.font = F(21, 500); c.textAlign = 'right'; c.fillText('출발 안내', W - 20, 31);
  const X = [20, 116, 252, W - 20];
  textRows(rows).forEach((r, i) => {
    const y = 80 + i * 47; if (i % 2) { c.fillStyle = '#12171d'; c.fillRect(6, y - 23, W - 12, 47); }
    c.textAlign = 'left'; c.font = F(29); c.fillStyle = '#ffc94d'; c.fillText(r[0], X[0], y);
    c.font = F(24); c.fillStyle = '#e9edf0'; c.fillText(r[1], X[1], y, 128); c.fillStyle = '#7fe08a'; c.fillText(r[2], X[2], y, 138);
    c.textAlign = 'right'; c.font = F(22, 500); c.fillStyle = r[3] === '정시 출발' ? '#aab4bc' : '#ff8a5c'; c.fillText(r[3], X[3], y, 100);
  });
  if (!rows.length) { c.textAlign = 'center'; c.font = F(26, 500); c.fillStyle = '#aab4bc'; c.fillText('오늘 남은 열차가 없습니다', W / 2, 140); }
}
/** 안내판과 기둥의 꼭짓점 { p, uv, i }. 앞뒤 두 면은 글이 바로 보이고 나머지 면은 그림의 어두운 구석을 쓴다 */
export function boardGeometry(sites, names = []) {
  const p = [], uv = [], ix = [];
  const dark = [...DARK_UV, ...DARK_UV, ...DARK_UV, ...DARK_UV];
  const quad = (a, b, c, d, t) => { const o = p.length / 3; p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2]); uv.push(...(t || dark)); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  for (const { x, y, z, ux, uz, w } of sites) {
    const nx = -uz, nz = ux, hw = Math.min(SIZE[0], w - .9) / 2, hh = hw * SIZE[1] / SIZE[0], y0 = y + BOTTOM, y1 = y0 + 2 * hh, T = .07;
    // 축 방향 t, 폭 방향 o, 높이 v
    const P = (t, o, v) => [x + ux * t + nx * o, v, z + uz * t + nz * o];
    // Compute each corner once. Faces still get separate vertices for their UVs.
    const box = (o, dt, dw, low, high, face) => {
      const a = P(dt, o + dw, low), b = P(dt, o - dw, low);
      const c = P(-dt, o - dw, low), d = P(-dt, o + dw, low);
      const A = P(dt, o + dw, high), B = P(dt, o - dw, high);
      const C = P(-dt, o - dw, high), D = P(-dt, o + dw, high);
      quad(a, b, B, A, face); quad(c, d, D, C, face);
      quad(d, a, A, D); quad(b, c, C, B);
      quad(D, A, B, C); quad(c, b, a, d);
    };
    box(0, T, hw, y0, y1, [0, .5, 1, .5, 1, 1, 0, 1]);
    for (const s of [-1, 1]) box(s * (hw - .12), .045, .045, y - .02, y0);
  }
  addNames(quad, names, NAME_V);
  return { p, uv, i: ix };
}

export function createBoards({ THREE, scene, service, canvas = () => Object.assign(document.createElement('canvas'), { width: PX[0], height: PX[1] }) }) {
  let mesh = null, tex = null, ctx = null, key = '', said = '', painted = -1, told = '', named = [], stations = null, t = LOOK, since = REPAINT, panel = null;
  loadStations().then(s => { stations = s; told = ''; key = ''; });
  function make() {
    const c = canvas(); ctx = c.getContext('2d'); tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); mesh.name = 'departure-boards'; scene.add(mesh);
  }
  const hide = () => { if (mesh) mesh.visible = false; hidePanel(); key = ''; };
  const hidePanel = () => { if (panel) panel.hidden = true; };
  const ensurePanel = () => {
    if (panel || typeof document === 'undefined' || !document.body?.appendChild) return panel;
    panel = document.createElement('section'); panel.id = 'koop-late-transfer-panel'; panel.hidden = true;
    panel.setAttribute('aria-live', 'polite');
    Object.assign(panel.style, { position: 'fixed', left: 'max(10px, env(safe-area-inset-left))', right: 'max(10px, env(safe-area-inset-right))', bottom: 'max(10px, env(safe-area-inset-bottom))', zIndex: 30, maxWidth: '430px', margin: 'auto', padding: '12px', borderRadius: '14px', color: '#f4f7fb', background: 'rgba(10,18,28,.95)', boxShadow: '0 8px 30px rgba(0,0,0,.38)', font: '14px/1.35 system-ui,sans-serif' });
    document.body.appendChild(panel); return panel;
  };
  const button = (label, fn, cls = '') => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.className = cls; Object.assign(b.style, { minHeight: '38px', margin: '4px 4px 0 0', padding: '8px 10px', border: '1px solid #56738d', borderRadius: '9px', color: '#fff', background: '#19344b', font: 'inherit' }); b.addEventListener('click', fn); return b; };
  const showPanel = (st, rows) => {
    const p = ensurePanel(); if (!p || !service.planTransfer) return;
    p.hidden = false; p.replaceChildren();
    const title = document.createElement('strong'); title.textContent = st.name + '역 · 막차 환승'; p.append(title);
    const hint = document.createElement('div'); hint.textContent = '행선지를 고르면 평일·주말 시간표와 환승 여유를 계산합니다.'; hint.style.color = '#b7c8d7'; hint.style.margin = '4px 0 6px'; p.append(hint);
    const destinations = [...new Set(rows.map(r => r.to).filter(Boolean))];
    if (!destinations.length) { const empty = document.createElement('div'); empty.textContent = '오늘 남은 열차가 없습니다.'; p.append(empty); return; }
    for (const dest of destinations) p.append(button(dest + ' 경로 보기', () => {
      p.replaceChildren(); const h = document.createElement('strong'); h.textContent = st.name + ' → ' + dest; p.append(h);
      const options = service.planTransfer(st.name, dest, { now: service.min, weekday: service.weekday, limit: 4 });
      if (!options.length) { const miss = document.createElement('div'); miss.textContent = '이 시간 이후 연결 가능한 열차가 없습니다. 다른 행선지를 선택하세요.'; miss.style.marginTop = '6px'; p.append(miss); }
      for (const o of options) {
        const first = o.legs[0], last = o.legs.at(-1), label = formatTransferMinute(first.departure) + ' 출발 · ' + formatTransferMinute(last.arrival) + ' 도착 · ' + o.legs.length + '회';
        p.append(button(label, () => { service.chooseTransfer?.(o, { from: st.name, to: dest }); const saved = document.createElement('div'); saved.textContent = '저장됨 · 다음 재방문 때 이어집니다.'; saved.style.color = '#8fe3a2'; saved.style.marginTop = '6px'; p.append(saved); }));
      }
      p.append(button('행선지 다시 선택', () => showPanel(st, rows), 'back'));
    }));
    const saved = service.restoreTransfer?.(); if (saved) { const note = document.createElement('div'); note.textContent = '저장된 경로: ' + saved.from + ' → ' + saved.to; note.style.color = '#8fe3a2'; note.style.marginTop = '7px'; p.append(note); }
  };
  return {
    get mesh() { return mesh; },
    update(dt, px, pz, plats) {
      t += dt; since += dt; if (t < LOOK) return; t = 0;
      const st = service.station(px, pz); if (!st || !Number.isFinite(service.min)) return hide();
      const sites = boardSites(plats, px, pz, st, service.store?.index?.stations); if (!sites.length) return hide();
      const rows = service.departures(st.i, ROWS); if (!rows) return hide();
      if (!mesh) make(); mesh.visible = true; showPanel(st, rows);
      const k = st.i + ':' + sites.map(s => s.x.toFixed(1) + ',' + s.y.toFixed(1) + ',' + s.z.toFixed(1)).sort().join(';');
      if (k !== key) {
        key = k; named = nameSites(plats, sites, stations, st.i); told = ''; const g = boardGeometry(sites, named), G = new THREE.BufferGeometry(); mesh.geometry.dispose(); mesh.geometry = G;
        G.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(g.uv, 2)); G.setIndex(g.i); G.computeBoundingSphere();
      }
      // 역명판은 역이나 승강장이 바뀔 때만 그린다
      const ends = stations && told !== st.name && namesFor(stations, st.i, named); if (ends) { told = st.name; paintNames(ctx, PX[0], BOARD_H, stations[st.i], ends); tex.needsUpdate = true; }
      // A fast trip or respawn can put the player at another station
      // before the current board is due for its next refresh.
      if (painted === st.i && since < REPAINT) return;
      const now = st.name + JSON.stringify(textRows(rows)); if (now === said) return;
      painted = st.i; said = now; since = 0; paint(ctx, st.name, rows); tex.needsUpdate = true;
    },
    dispose() { hidePanel(); panel?.remove?.(); panel = null; if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); tex.dispose(); mesh = null; } },
  };
}
