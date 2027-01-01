// Each block shares one 256 px map and a half-width mask. There are 24
// rows on each side. Windows in one room share a switch but the blinds
// can be drawn separately. Both mesh levels sample the same light.
import { mulberry32 } from '../leveled-kit.mjs';
import { leveledGlass, paint } from '../leveled-glass.mjs';
import { panel } from '../regional-highrises/windows.mjs';

const rows = 24, pixels = 8;
const swatches = {
  // Glass, horizontal ledge, shade, and proportion of rooms lit.
  sokcho: [[120,145,166], [235,235,231], [142,156,169], .39],
  daejeon: [[86,125,134], [235,236,228], [181,188,187], .53],
  gwangju: [[88,114,142], [214,220,224], [153,168,192], .4],
  ulsan: [[116,151,150], [243,238,222], [179,174,158], .44],
};
const scale = (rgb,p) => rgb.map(c => c*p);
export function windows({ x,z,district }) {
  const L = leveledGlass({ rows, pixels, height: 256, nightWidth: 128, deflateStrategy: 0 });
  const [glass,stone,shade,rate] = swatches[district];
  const rng = mulberry32((x*3751+z*631) >>> 0);
  const { day,night } = L;
  const river = district === 'daejeon';
  const coast = district === 'sokcho';
  const wave = district === 'ulsan';
  for (let j = 0; j < rows; j++) {
    let hue, gain;
    for (let i = 0; i < 64; i++) {
      if (i%2 === 0) {
        hue = rng() < (river ? .56 : .72) ? [254,205,141] :
          river ? [193,238,242] : [195,219,255];
        gain = rng() < rate ? .3+.64*rng() : 0;
      }
      const top = j + (i >= 32 ? rows : 0);
      const tilt = .71 + .26*rng() + .44*top/48;
      const blind = rng() < .23 ? 2+Math.floor(4*rng()) : 8;
      const tint = top > 32 ? [15,21,29] : [9,15,24];
      for (let p = 0; p < 4; p++) for (let k = 0; k < pixels; k++) {
        const bar = k === 0 || (!p && !wave) || k === 7 && !coast || wave && k === 1;
        const open = k < blind;
        const beam = open ? k === 1 ? .36 : k === 6 ? .57 : p === 2 ? .94 : .77 : .51;
        const shadeTop = !open ? 1.45 : k === 1 || k === 7 ? .6 : p === 3 ? .79 : 1.06;
        const y = 255 - j*pixels-k;
        const material = bar ? k === 7 ? shade : stone : scale(glass, tilt*shadeTop);
        paint(day,4*i+p,y,material);
        if (p%2) continue;
        const glow = hue.map((c,n) => c*gain*beam + tint[n]);
        paint(night,2*i+p/2,y, k === 0 || k === 7 ? [26,29,32] : glow);
      }
    }
  }

  // A row of light washes on the roof screen. The same strip also
  // provides the cold green tones of the Daejeon crown at dusk.
  for (const map of [day,night]) for (let y = 25; y < 64; y++) {
    for (let x = 0; x < map.width; x++) {
      const u = x/map.width, v = (y-25)/38;
      const rib = Math.floor(u*64)%4 === 0;
      const bright = (.17+.53*v)*(.83+.16*Math.sin(u*16*Math.PI))*(rib ? .27 : 1);
      const colour = river ? [175,255,240] : wave ? [255,216,150] :
        coast ? [211,235,255] : [183,210,255];
      const metal = river || wave ? [122,145,145] : [151,164,183];
      paint(map,x,y,map===day ? scale(metal,rib ? .48 : 1) : scale(colour,bright));
    }
  }

  function room(bucket,e,seed,a,c,low,high,colour,depth,first,end) {
    const levels = end-first;
    if (c <= a || levels < 1 || end > 2*rows || first < 0 || high <= low)
      throw Error('Invalid apartment floor');
    const n = Math.max(1,Math.min(32,Math.round((c-a)/(river ? 1.88 : 2.22))));
    for (const side of [0,1]) {
      const row = side*rows;
      const from = Math.max(row,first), count = Math.min(end,row+rows)-from;
      if (count <= 0) break;
      const x = side*32 + (seed*13+9*side)%(33-n);
      const y = j => low+(high-low)*(j+from-first)/levels;
      L.pane(bucket,panel(e,a,c,y(0),y(count),depth),x,x+n,from-row,from-row+count,colour);
    }
  }
  const rooms = (e,seed,a,c,low,high,count,depth,colour = 0xffffff) =>
    room(L.b,e,seed,a,c,low,high,colour,depth,0,count);
  return { ...L, room, rooms };
}
