// 고도 타일 (AWS Terrain Tiles, Terrarium PNG, z14) → raw/terrain/z_x_y.png
import fs from 'node:fs';
const Z = 14, S = [37.432, 126.894], N = [37.498, 126.993];
const tx = lon => Math.floor((lon + 180) / 360 * 2 ** Z);
const ty = lat => { const r = lat * Math.PI / 180; return Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 2 ** Z); };
fs.mkdirSync('raw/terrain', { recursive: true });
const xs = [tx(S[1]), tx(N[1])], ys = [ty(N[0]), ty(S[0])];
console.log('tiles x', xs, 'y', ys);
for (let x = xs[0]; x <= xs[1]; x++) for (let y = ys[0]; y <= ys[1]; y++) {
  const f = `raw/terrain/${Z}_${x}_${y}.png`;
  if (fs.existsSync(f)) continue;
  const r = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${x}/${y}.png`);
  fs.writeFileSync(f, Buffer.from(await r.arrayBuffer()));
  console.log(f, r.status);
}
