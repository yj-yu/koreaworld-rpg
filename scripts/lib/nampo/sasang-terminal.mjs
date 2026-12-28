// Busan West bus terminal at Sasang. Reuse the mapped 68 by 72 m plan
// and six-sided roof. The operator plan shows the north-east entrance,
// north and west coach walks and the connection on the east.
// https://www.busantr.com/sub02/01.htm
// https://www.busantr.com/sub03/02.htm
// Photos: https://commons.wikimedia.org/wiki/Category:Busan_West_Bus_Terminal
// Busan West Bus terminal.JPG (cream panels, two window rows, green corner),
// Busan West Bus Terminal 1.JPG (glass shelter and metal fixings),
// Busan West Bus terminal 11, 2012.jpg (lighting, column bases and paving).
// Heights, module counts, unpictured walls, texture colours and slope are
// estimates. The game coach stop and this exterior walk are distinct.
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import { GLASS, GLOW, addStrut, slab, walls } from '../leveled-kit.mjs';
import { WHITE, prism, frame } from './common.mjs';
import { bandGrid } from './punched.mjs';
import { lettering } from './jamo.mjs';
import { PLAN, curb, wings, rim, portal, bench, walkTop, crossfall, grade, wall } from './sasang-plan.mjs';

export {PLAN};
export {finish} from './sasang-light.mjs';
const G=5.6, H=22.4, IVORY=0xded0b7, TILE=0xc7bda8, GREY=0x999d96;

function approach({b,d}) {
  const dir=mkdtempSync(join(tmpdir(),'sasang-'));
  try {
    const input=join(dir,'plan.json'), output=join(dir,'faces.json');
    writeFileSync(input,JSON.stringify({plan:PLAN,curb,wings,rim,portal,bench,walkTop,crossfall,storey:G,cornice:H}));
    const py=resolve(import.meta.dirname,'../../blender/sasang_terminal.py');
    execFileSync('blender',['-b','--factory-startup','--disable-autoexec','-t','1',
      '--python-exit-code','1','-P',py,'--',input,output],{stdio:['ignore','inherit','inherit']});
    for(const [fine,col,...points] of JSON.parse(readFileSync(output,'utf8'))) {
      if(!(fine?d:b).pushTri(0,...points,col))throw Error('Invalid Sasang face');
    }
  } finally {
    rmSync(dir,{recursive:true,force:true});
  }
}

export function build(L) {
  const {b,d}=L;
  L.everyDevice=true;
  approach(L);
  const front=wall(0);
  // Retain the existing name and stroke generator, placing it on the
  // photographed parapet. Increasing distance runs to the viewer's left.
  lettering(b,'부산서부버스터미널',1.23,(x,v)=>front.p(18.3-x,17.83+v,.123),0x422F30,{weight:.122});
  walls(PLAN,(e,i)=>{
    const {len}=e;
    const ground=s=>grade(e.p(s,0,0)[0]);
    b.pushQuad(0,e.p(0,-5),e.p(0,ground(0)),e.p(len,ground(len)),e.p(len,-5),0x98958c);
    e.bar(b,0,len,H,H+1.1,-.3,.3,IVORY);
    e.bar(b,0,len,H+1.1,H+1.25,-.35,.4,GREY);
    if(i===0)return;
    const gate=i===8||i===10;
    if(len>15) {
      const n=Math.max(5,Math.round(len/3.28));
      bandGrid(L,e,{ys:[G,12.92,H],n,band:.62,wall:IVORY,pier:TILE,pierW:.57,pierOut:.16,every:1,
        tints:[0x445d56,0x506b60,0x3f5d57],lit:(k,f)=>(k*5+f*3+i)%11<2});
      for(const y of [7.76,9.28,14.44,15.96,17.48])e.quad(d,0,len,y,y+.035,.022,0xbaaf9f);
    } else {
      e.quad(b,0,len,G,H,0,TILE);
      if(len>7){
        for(let k=0;k<7;k++) {
          const y=G+k*(H-G-.91)/7;
          e.quad(b,.74,len-.74,y,y+(H-G-.91)/7-.09,.075,k%2?0x426658:0x577362,GLASS);
        }
        e.quad(d,len/2-.054,len/2+.054,G,H-.91,.104,0x273f40);
      }
    }
    if(gate)return;
    // The south faces a parking court. Keep a quieter entrance at the
    // back and the shop glazing on the east without another rooftop sign.
    e.quad(b,0,len,-.86,G,0,TILE);
    if(len<5)return;
    const n=Math.max(1,Math.round(len/5.2)), w=(len-1.2)/n;
    for(let k=0;k<n;k++) {
      const a=.64+k*w,t=a+w-.16, mid=(a+t)/2;
      const low=ground(mid)+(i===6?.06:.24);
      e.quad(b,a,t,low,3.81,.042,(k+i)%4?0x425e58:0x6f6b5c,GLASS);
      e.quad(b,a,t,3.01,3.11,.071,0xb4b9ba);
      e.quad(b,mid-.05,mid+.05,low,3.81,.082,0xb4b9ba);
      for(const f of [.25,.75])e.quad(d,a+(t-a)*f-.034,a+(t-a)*f+.034,low,3.81,.072,0xaab2aa);
    }
    e.bar(b,.33,len-.33,4.01,4.29,0,i===6?1.9:.62,WHITE);
    if(i===6) for(let s=2;s<len-3;s+=4.5) {
      b.pushQuad(GLOW,e.p(s,3.98,.9),e.p(s+2.3,3.98,.9),e.p(s+2.3,3.98,1.08),e.p(s,3.98,1.08),0xfff0c9,[0,-1,0]);
    }
  });
  slab(b,PLAN,H+.05,0x95958f);
  // Six sided pyramid roof over the hall, dark glazed cap in the middle, corner pads and plant on the flat edge.
  // Plan from an aerial view (reference only), height estimated.
  const HX = [[2.5, -22.2], [22.2, -6.3], [17.8, 19.5], [-6.3, 28.5], [-26, 11.8], [-22.5, -14.5]], C0 = [-2.4, 2.9], lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const EV = H + 2.4, AP = H + 9.4, at = (p, t) => { const q = lerp(p, C0, t); return [q[0], EV + (AP - EV) * t, q[1]]; };
  walls(HX, e => { e.quad(b, 0, e.len, H, EV - .35, -.7, 0x8f8b84); const n = Math.round(e.len / 3); for (let k = 0; k < n; k++) e.quad(b, (k + .15) * e.len / n, (k + .85) * e.len / n, H + .6, H + 1.7, -.65, 0x4b606a, GLASS); e.bar(b, 0, e.len, EV - .4, EV, -1.2, .35, 0xcfc6bf); });
  HX.forEach((p, i) => { const q = HX[(i + 1) % 6], T = .885; b.pushQuad(0, at(p, 0), at(p, T), at(q, T), at(q, 0), i === 0 || i === 1 ? 0xcdb3ab : 0xd0bfb8);
    addStrut(b, at(p, 0), at(p, T), .13, 0xdacdc6);
    for (let k = 1; k < 11; k++) { const t = k / 11 * T, a = at(p, t), c = at(q, t); d.pushQuad(0, [a[0], a[1] + .04, a[2]], [c[0], c[1] + .04, c[2]], ...[at(q, t + .006), at(p, t + .006)].map(v => [v[0], v[1] + .04, v[2]]), 0xb39a92); }
    for (let k = 1; k < 9; k++) { const f = lerp(p, q, k / 9), g = at(f, 0), h = at(f, T); d.pushQuad(0, [g[0], g[1] + .04, g[2]], [g[0] + .09, g[1] + .04, g[2]], [h[0] + .05, h[1] + .04, h[2]], [h[0], h[1] + .04, h[2]], 0xbba49c); }
    const cp = [at(p, T), at(q, T)].map(v => [v[0] + (v[0] - C0[0]) * .12, v[1] + .3, v[2] + (v[2] - C0[1]) * .12]); b.pushTri(GLASS, cp[0], [C0[0], AP + .9, C0[1]], cp[1], 0x5b6f73); b.pushQuad(0, at(p, T - .02), cp[0], cp[1], at(q, T - .02), 0x8d9896); });
  for (const [x, z, a, r] of [[-26.5, -17.5, .5, 3.6], [27.5, -10, -.6, 4], [-31, 13.5, -.2, 3.6], [23, 24, .6, 3.2], [4, -29.5, .3, 3.2], [-7.5, 32.5, 0, 2.2]]) { const o = [[-r, -r * .75], [r, -r * .75], [r, r * .75], [-r, r * .75]].map(([u, w]) => [x + u * Math.cos(a) - w * Math.sin(a), z + u * Math.sin(a) + w * Math.cos(a)]); prism(b, o, H, H + 1.9, 0xc9b9aa, { roof: 0xc6ae9c }); }
  const R = frame(13.5, -19.5, .78, .63), box = R.box; // green shed and plant on the north-east strip
  box(b, -6, 5, H, H + 2.2, -4, 2.6, 0x8a9a94, 0); box(b, -6.2, 5.2, H + 2.2, H + 2.35, -4.2, 2.8, 0x4f7468); for (let k = 0; k < 3; k++) box(b, 6.4 + k * 2.6, 8.4 + k * 2.6, H + .3, H + 1.8, -3, -1, 0xa9adac);
}
