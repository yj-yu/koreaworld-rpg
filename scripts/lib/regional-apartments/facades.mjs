import { walls } from '../leveled-kit.mjs';
import { panel } from '../regional-highrises/windows.mjs';
import { crown } from './roofs.mjs';
const paper = 0xf1f3f1, snow = 0xf9f6ec, rose = 0xbb817d;
const black = 0x384454, zinc = 0x96a3ab, green = 0xa8c8bf;

function elevation(L,e,i,unit,deck) {
  const { district,top,number,floors } = unit;
  const { len,bar,quad } = e, { b,d } = L;
  const coast = district === 'sokcho', river = district === 'daejeon';
  const light = coast ? snow : paper;
  const count = floors-3, end = top-10;
  const y = j => deck + (end-deck)*j/count;
  const key = i+17*number;
  quad(b,0,len,deck,end,0,light);
  if (len < 2.1) return;
  const wide = len > 10.33;
  const margin = Math.min(len*.18, coast ? 1.08 : river ? .87 : 1.38);
  const a = margin, c = len-margin;
  const inset = !coast && !river && !wide && i%2 === 0;
  if (inset) {
    // Red stepped panels on the upper walls facing the inner lawn.
    const step = (end-deck)*.46;
    quad(b,.06,len-.06,deck,end,.075,0xd7d8d7);
    quad(b,a,c,deck,end-.36,.16,number === 110 ? black : rose);
    quad(b,a,(a+c)/2,deck+step,end-.36,.2,light);
    quad(b,c-.6,c,deck,end-.36,.216,light);
    quad(d,c-.43,c-.26,deck,end,.24,zinc);
    for (let j = 1; j < count; j++) quad(d,a,c,y(j),y(j)+.18,.24,zinc);
    return;
  }
  const steel = coast ? 0x94a7b9 : river ? green : black;
  const n = Math.max(1,Math.round((c-a)/(coast ? 3.45 : 4.2)));
  const span = (c-a)/n, seed = key*23;
  L.rooms(e,seed,a,c,deck,end,count,.101);
  for (let j = 0; j <= n; j++) {
    const s = a+span*j;
    const thick = j===0 || j===n || river && j%2===1;
    const width = thick ? .255 : .126;
    quad(b,s-width,s+width,deck,end,.18,light);
    if (j===n) break;
    if (span>2.9) {
      const u = s+span*(coast ? .33 : .5);
      quad(d,u-.058,u+.058,deck,end,.22,steel);
    }
    if (wide && (coast || !river && j%3===0))
      quad(d,s+.24,s+.38,deck,end,.22,steel);
  }
  if (wide) {
    // A narrow full-height blade gives the end bays a shadow even
    // in sunlight. The direction follows the side of the return.
    const u = i%2===0 ? .13 : len-margin+.13;
    const frame = coast ? paper : river ? 0xdce9de : black;
    bar(b,u,u+margin-.26,deck,end,.03,.71,frame);
    quad(d,u+.16,u+.25,deck,end,.75,zinc);
    if (!river && !coast) {
      const v = i%2===0 ? margin : u-.51;
      quad(b,v,v+.46,deck,end,.35,black);
      L.light(d,panel(e,u+.29,u+.41,end-7.2,end-.12,.77),'pearl');
    }
  }
  // Long creased lintels on the harbour, stacked terraces on the
  // river, occasional horizontal vents on the plain white end walls.
  if (coast && wide) {
    const u = len*.22;
    for (const height of [deck,end-2.44])
      bar(b,.02,len-.02,height,height+.63,.04,.44,light);
    bar(b,u-.21,u+.21,deck,end,.06,.74,light);
    for (let j = 0; j < 5; j++)
      quad(d,u+.62,len-2,end-2.19+j*.34,end-2+j*.34,.6,black);
  }
  if (river) {
    const gap = floors > 36 ? 21 : 15;
    bar(b,0,len,y(gap)-.08,y(gap)+.46,0,.52,light);
    quad(d,0,len,y(gap)+.46,y(gap)+.71,.41,steel);
  }
  for (let j = 1; j < count; j++) {
    if (!wide && j%4!==0) continue;
    const row = y(j), up = row + (coast ? .39 : .32);
    quad(d,a-.14,c+.14,row,up,.28,light);
    if (wide && j%5===0) quad(d,a,c,row-.14,row,.26,zinc);
  }
}

export function shaft(L, unit, plan, deck) {
  walls(plan,(e,i)=>elevation(L,e,i,unit,deck));
  crown(L,unit,plan);
}
