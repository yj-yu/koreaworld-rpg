// 지방 역 승강장의 출발 안내판: 역 이름과 다음에 떠나는 열차(시각, 종류, 행선지, 늦는 분).
//   그림 한 장(512 x 512: 위 절반은 안내판, 아래 절반은 역명판 앞뒤 면, name-board.js)을 여러 판이 함께 쓰고, 기둥까지 한 메시라 가까이 있을 때만 그리기 1번이 는다. 글이 바뀔 때만 다시 그린다.
//   3D 표지라 실제 역처럼 한국어로 둔다. 모양은 일반적인 것이고 상표는 없다. 늦는 분은 추정(delay.js)이다.
import { boardSites } from './board-sites.js';
import { addNames, nameSites, namesFor, paintNames } from './name-board.js';
import { loadStations } from '../small-stations/data.js';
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
  const quad = (a, b, c, d, t) => { const o = p.length / 3; p.push(...a, ...b, ...c, ...d); uv.push(...(t || dark)); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  for (const { x, y, z, ux, uz, w } of sites) {
    const nx = -uz, nz = ux, hw = Math.min(SIZE[0], w - .9) / 2, hh = hw * SIZE[1] / SIZE[0], y0 = y + BOTTOM, y1 = y0 + 2 * hh, T = .07;
    // 축 방향 t, 폭 방향 o, 높이 v
    const P = (t, o, v) => [x + ux * t + nx * o, v, z + uz * t + nz * o];
    const box = (t, o, dt, dw, a, b, faces) => {
      if (faces) { quad(P(t + dt, o + dw, a), P(t + dt, o - dw, a), P(t + dt, o - dw, b), P(t + dt, o + dw, b), [0, .5, 1, .5, 1, 1, 0, 1]); quad(P(t - dt, o - dw, a), P(t - dt, o + dw, a), P(t - dt, o + dw, b), P(t - dt, o - dw, b), [0, .5, 1, .5, 1, 1, 0, 1]); }
      else { quad(P(t + dt, o + dw, a), P(t + dt, o - dw, a), P(t + dt, o - dw, b), P(t + dt, o + dw, b)); quad(P(t - dt, o - dw, a), P(t - dt, o + dw, a), P(t - dt, o + dw, b), P(t - dt, o - dw, b)); }
      quad(P(t - dt, o + dw, a), P(t + dt, o + dw, a), P(t + dt, o + dw, b), P(t - dt, o + dw, b)); quad(P(t + dt, o - dw, a), P(t - dt, o - dw, a), P(t - dt, o - dw, b), P(t + dt, o - dw, b));
      quad(P(t - dt, o + dw, b), P(t + dt, o + dw, b), P(t + dt, o - dw, b), P(t - dt, o - dw, b)); quad(P(t - dt, o - dw, a), P(t + dt, o - dw, a), P(t + dt, o + dw, a), P(t - dt, o + dw, a));
    };
    box(0, 0, T, hw, y0, y1, true);
    for (const s of [-1, 1]) box(0, s * (hw - .12), .045, .045, y - .02, y0);
  }
  addNames(quad, names, NAME_V);
  return { p, uv, i: ix };
}

export function createBoards({ THREE, scene, service, canvas = () => Object.assign(document.createElement('canvas'), { width: PX[0], height: PX[1] }) }) {
  let mesh = null, tex = null, ctx = null, key = '', said = '', painted = -1, told = '', named = [], stations = null, t = LOOK, since = REPAINT;
  loadStations().then(s => { stations = s; told = ''; key = ''; });
  function make() {
    const c = canvas(); ctx = c.getContext('2d'); tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); mesh.name = 'departure-boards'; scene.add(mesh);
  }
  const hide = () => { if (mesh) mesh.visible = false; key = ''; };
  return {
    get mesh() { return mesh; },
    update(dt, px, pz, plats) {
      t += dt; since += dt; if (t < LOOK) return; t = 0;
      const st = service.station(px, pz); if (!st || !Number.isFinite(service.min)) return hide();
      const rows = service.departures(st.i, ROWS), sites = rows ? boardSites(plats, px, pz, st) : []; if (!sites.length) return hide();
      if (!mesh) make(); mesh.visible = true;
      const k = st.i + ':' + sites.map(s => [s.x, s.y, s.z].map(v => v.toFixed(1))).sort().join(';');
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
    dispose() { if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); tex.dispose(); mesh = null; } },
  };
}
