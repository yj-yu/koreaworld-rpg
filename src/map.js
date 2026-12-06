// 미니맵 · 큰 지도 (서울 전역 스트리밍 manifest.mapRoads 기반 경량 2D 렌더러)
import { bounds, coverAt } from './streamer.js';

const COV = ['#d9d4ca', '#8fae7c', '#a9cc8e', '#8bbbd8', '#d4b48e', '#c8d4b8', '#bdb8b0', '#cdd6bf'];
const ROAD = ['#f7c948', '#fde68a', '#ffffff', '#ffffff', '#ffffff', '#f4f1ea', '#e9e2d6', '#b4946a', '#6fa8cf'];

export function makeMap(manifest) {
  const B = bounds();
  const spanX = B.x1 - B.x0, spanZ = B.z1 - B.z0;
  // 서울 전역(35km)에서도 캔버스 크기를 4096px 이내로 제한해 메모리 폭증 방지
  const S = Math.min(0.4, 3600 / Math.max(spanX, spanZ));
  const W = Math.ceil(spanX * S), H = Math.ceil(spanZ * S);
  const base = document.createElement('canvas'); base.width = W; base.height = H;
  const g = base.getContext('2d');

  // 땅 종류
  const step = Math.max(10, Math.round(Math.max(spanX, spanZ) / 1000));
  const cw = Math.ceil(spanX / step), ch = Math.ceil(spanZ / step);
  const lc = document.createElement('canvas'); lc.width = cw; lc.height = ch;
  const lg = lc.getContext('2d'), img = lg.createImageData(cw, ch);
  const rgb = COV.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
  for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
    const c = rgb[coverAt(B.x0 + i * step, B.z0 + j * step)] || rgb[0], k = (j * cw + i) * 4;
    img.data[k] = c[0]; img.data[k + 1] = c[1]; img.data[k + 2] = c[2]; img.data[k + 3] = 255;
  }
  lg.putImageData(img, 0, 0);
  g.imageSmoothingEnabled = true; g.drawImage(lc, 0, 0, W, H);
  const X = x => (x - B.x0) * S, Z = z => (z - B.z0) * S;

  // 길 개요 (manifest.mapRoads: [cls, width, x0, z0, x1, z1, ...])
  const roads = manifest.mapRoads || [];
  g.lineCap = g.lineJoin = 'round';
  for (const c of [8, 4, 3, 2, 1, 0]) {
    for (const r of roads) {
      if (r[0] !== c) continue;
      const w = r[1];
      g.strokeStyle = c <= 1 ? '#c99a2e' : '#b8b0a2';
      g.lineWidth = Math.max(1, w * S + 1.4);
      g.beginPath();
      for (let i = 2; i + 1 < r.length; i += 2) i === 2 ? g.moveTo(X(r[i]), Z(r[i + 1])) : g.lineTo(X(r[i]), Z(r[i + 1]));
      g.stroke();
      g.strokeStyle = ROAD[c];
      g.lineWidth = Math.max(0.8, w * S);
      g.stroke();
    }
  }

  // 경계
  if (manifest.boundary?.length >= 4) {
    g.strokeStyle = 'rgba(200,30,60,.75)'; g.lineWidth = 3; g.setLineDash([12, 7]);
    g.beginPath();
    for (let i = 0; i < manifest.boundary.length; i += 2)
      i ? g.lineTo(X(manifest.boundary[i]), Z(manifest.boundary[i + 1])) : g.moveTo(X(manifest.boundary[i]), Z(manifest.boundary[i + 1]));
    g.closePath(); g.stroke(); g.setLineDash([]);
  }

  // 지명
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const p of manifest.places || []) {
    if (p.kind === 'place' && !/동$/.test(p.name)) continue;
    const big = p.kind === 'place';
    g.font = `${big ? 800 : 700} ${big ? 30 : 17}px Pretendard, sans-serif`;
    const t = p.kind === 'station' ? p.name + '역' : p.kind === 'peak' ? '▲ ' + p.name : p.name;
    g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,.9)'; g.strokeText(t, X(p.x), Z(p.z));
    g.fillStyle = p.kind === 'station' ? '#1d4ed8' : p.kind === 'peak' ? '#2f5d2a' : p.kind === 'campus' ? '#555' : '#222';
    g.fillText(t, X(p.x), Z(p.z));
  }

  const mini = document.getElementById('minic'), mg = mini.getContext('2d');
  const big = document.getElementById('bigc'), bg = big.getContext('2d'), wrap = document.getElementById('bigmap');
  const api = {
    bigOpen: false, onPick: null,
    drawMini(st) {
      const R = mini.width, zoom = (st.mode === 'fly' ? 0.6 : st.mode === 'drive' ? 1.2 : 2.0) * (0.4 / S);
      mg.fillStyle = '#d9d4ca'; mg.fillRect(0, 0, R, R);
      mg.save(); mg.translate(R / 2, R / 2);
      mg.scale(zoom, zoom);
      mg.drawImage(base, -X(st.pos.x), -Z(st.pos.z));
      mg.restore();
      mg.save(); mg.translate(R / 2, R / 2); mg.rotate(Math.PI - st.yaw);
      mg.fillStyle = st.mode === 'drive' ? '#e11d48' : st.mode === 'fly' ? '#16a34a' : '#2563eb';
      mg.strokeStyle = '#fff'; mg.lineWidth = 3;
      mg.beginPath(); mg.moveTo(0, -16); mg.lineTo(11, 12); mg.lineTo(0, 6); mg.lineTo(-11, 12); mg.closePath(); mg.stroke(); mg.fill();
      mg.restore();
      mg.save(); mg.translate(R / 2, R / 2); mg.rotate(-st.camYaw);
      const gr = mg.createRadialGradient(0, 0, 0, 0, 0, 120);
      gr.addColorStop(0, 'rgba(37,99,235,.35)'); gr.addColorStop(1, 'rgba(37,99,235,0)');
      mg.fillStyle = gr; mg.beginPath(); mg.moveTo(0, 0); mg.arc(0, 0, 120, -Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5); mg.closePath(); mg.fill(); mg.restore();
      mg.fillStyle = '#c81e3c'; mg.font = 'bold 26px Pretendard, sans-serif'; mg.textAlign = 'center'; mg.textBaseline = 'middle';
      mg.fillText('N', R / 2, 22);
      if (api.bigOpen) api.drawBig(st);
    },
    toggleBig(st) {
      api.bigOpen = !api.bigOpen; wrap.style.display = api.bigOpen ? 'flex' : 'none';
      if (api.bigOpen) { if (document.pointerLockElement) document.exitPointerLock(); big.width = W; big.height = H; api.drawBig(st); }
    },
    drawBig(st) {
      bg.drawImage(base, 0, 0);
      bg.fillStyle = '#2563eb'; bg.strokeStyle = '#fff'; bg.lineWidth = 5;
      bg.beginPath(); bg.arc(X(st.pos.x), Z(st.pos.z), 16, 0, 7); bg.fill(); bg.stroke();
      bg.fillStyle = '#e11d48'; bg.beginPath(); bg.arc(X(st.car.pos.x), Z(st.car.pos.z), 9, 0, 7); bg.fill(); bg.stroke();
    },
  };
  big.addEventListener('click', e => {
    const r = big.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * W / S + B.x0, z = (e.clientY - r.top) / r.height * H / S + B.z0;
    api.toggleBig(); api.onPick?.(x, z);
  });
  return api;
}
