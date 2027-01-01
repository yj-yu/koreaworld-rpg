import { walls } from '../leveled-kit.mjs';
import { panel } from '../regional-highrises/windows.mjs';
import { local } from './plans.mjs';
import { crown } from './roofs.mjs';

const ivory = 0xf7f6ed, shade = 0x536573, blue = 0x6ba5a8;
// Two bevels on each side carry tall teal glazing up to the drum. The
// broad strips of warm stone carry the stacked, recessed balcony ends.
export const upper = [
  [-7.9,-16.4],[7.9,-16.4],[14.6,-10],[14.6,10],
  [7.9,16.4],[-7.9,16.4],[-14.6,10],[-14.6,-10],
].map(p=>local(...p));

export function zenith(L, unit, deck) {
  const { b,d } = L, end = unit.top-10;
  const floors = unit.floors-3;
  const y = j => deck + j*(end-deck)/floors;
  walls(upper,(e,i) => {
    const { len,bar,quad } = e;
    const bevel = i%2 !== 0, city = i%4 === 0;
    const gap = bevel ? 1.19 : 1.64;
    const tint = bevel || city ? 0xe2eef3 : 0xf1faf8;
    quad(b,0,len,deck,end,0,ivory);
    L.rooms(e,unit.number+7*i,gap,len-gap,deck,end,floors,.107,tint);
    if (!bevel) {
      for (const s of [gap,len-gap]) bar(b,s-.82,s+.82,deck,end,0,.73,ivory);
      if (!city) {
        for (const u of [len*.325,len*.675]) bar(b,u-.38,u+.38,deck,end,0,.9,ivory);
        for (let j=1;j<floors;j++) {
          const z = j%5===0 ? .93 : .81;
          const u = y(j);
          quad(d,gap,len-gap,u-.31,u+.26,z,ivory);
        }
      }
      if (city) {
        const s = len*.5;
        quad(b,s-2.43,s+2.43,deck,end,.258,blue);
        for (const t of [s-2.31,s+2.31])
          quad(b,t-.12,t+.12,deck,end,.32,shade);
        L.rooms(e,i+23,s-2.16,s+2.16,deck,end,floors,.45,0x9cdee2);
      }
    }
    const n = bevel ? 4 : 6;
    for (let j = 1; j < n; j++) {
      const s = gap+j*(len-2*gap)/n;
      quad(d,s-.11,s+.11,deck,end,.5,bevel ? shade : ivory);
    }
    const span = bevel ? 6 : city ? 2 : 8;
    for (let j = 0; j < floors; j+=span) {
      if (!city && !bevel && j) continue;
      quad(d,0,len,y(j),y(j)+(bevel ? .21 : .63),.58,bevel ? blue : ivory);
    }
    if (city) {
      bar(b,0,len,end-1.16,end,0,.79,shade);
      L.light(b,panel(e,.12,len-.12,end-1.04,end-.81,.86),'amber');
    }
    if (bevel) {
      for (const s of [gap-.77,len-gap]) {
        quad(b,s,s+.77,deck,end,.27,ivory);
        quad(d,s+.12,s+.29,deck,end,.31,shade);
      }
      for (const j of [19,36]) quad(b,0,len,y(j),y(j)+.68,.62,blue);
      L.light(d,panel(e,.12,.29,end-16.5,end-.21,.71),'white');
    }
  });
  crown(L,unit,upper);
}
