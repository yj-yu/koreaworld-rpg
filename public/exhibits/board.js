// The boards beside the exhibits: name, kind, years and size in Korean on one small grey picture for the whole place (a byte for a dot), and the stand that carries it.
import { sizes } from './text.js';

const W = 256, H = 170, COLS = 3;
export const cells = n => ({ w: W * COLS, h: H * Math.ceil(n / COLS) });
/** Place of board i on the picture as [u0, v0, u1, v1], v upwards */
export function cell(i, n) {
  const { w, h } = cells(n), x = i % COLS * W, y = Math.floor(i / COLS) * H;
  return [(x + 1) / w, 1 - (y + H - 1) / h, (x + W - 1) / w, 1 - (y + 1) / h];
}
export function lines(e) {
  const years = e.since && e.until ? `${e.since} - ${e.until}` : e.until ? `${e.until}년 퇴역` : e.made ? `${e.made}년 제작` : '';
  return [e.ko, e.type, years, sizes(e).map(([w, v]) => `${w} ${+v.toFixed(1)}m`).join('  ') + (e.guess ? ' (추정)' : '')].filter(Boolean);
}
export function picture(THREE, show) {
  const c = document.createElement('canvas'), { w, h } = cells(show.length), g = c.getContext('2d');
  c.width = w; c.height = h;
  show.forEach((e, i) => {
    const x = i % COLS * W, y = Math.floor(i / COLS) * H, [name, ...rest] = lines(e);
    g.fillStyle = '#3a3a3a'; g.fillRect(x, y, W, H); g.fillStyle = '#eeeeee'; g.fillRect(x + 5, y + 52, W - 10, H - 57);
    g.textBaseline = 'middle';
    g.fillStyle = '#ffffff'; g.font = '700 27px sans-serif'; g.fillText(name, x + 14, y + 28, W - 28);
    g.fillStyle = '#262626'; rest.forEach((t, k) => { g.font = `${k ? 400 : 700} 19px sans-serif`; g.fillText(t, x + 14, y + 74 + k * 32, W - 28); });
  });
  const t = new THREE.CanvasTexture(c);
  t.format = THREE.RedFormat; t.unpackAlignment = 1; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
  return t;
}
/** Stand at the origin of S, read from +z. faces collects [first triangle, cell] for the picture */
export function stand(S, i, n, faces) {
  const post = [.27, .29, .31];
  for (const s of [-1, 1]) S.bar([s * .5, -1.2, 0], [s * .5, 1.02, 0], .035, .035, 6, post);
  S.quad([-.66, .78, .22], [.66, .78, .22], [.66, 1.42, -.32], [-.66, 1.42, -.32], post);
  S.quad([.66, .74, .19], [-.66, .74, .19], [-.66, 1.38, -.35], [.66, 1.38, -.35], post);
  faces.push([S.tris, cell(i, n)]);
  S.quad([-.62, .81, .215], [.62, .81, .215], [.62, 1.40, -.283], [-.62, 1.40, -.283], [1, 1, 1]);
}
