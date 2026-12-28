// 부산도서관. The existing facade is turned in the mesh, with ry=0 on the map.
// The glass hall and both outdoor reading decks share this local frame.
// 1F and 4F layout: https://library.busan.go.kr/busanlibrary/html.do?menu_idx=170
// The public visitor photo is cited in busan-library.mjs. All sill levels,
// furniture, grades, panel divisions and the evening light are estimates.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { markHeritageGlb } from '../heritage-watermark.mjs';
import { bakeEntryLight } from '../entry-light.mjs';
import { hexToLinear } from '../heritage-park-kit.mjs';
import { frame } from './frame.mjs';

const id = 'lib-busan-library';
const root = fileURLToPath(new URL('../../../', import.meta.url));
const angle = 10.6, { T, P, V } = frame(angle);
const level = .36, opening = [-3.6, 2.9], door = 32.2;
const posts = [-29.4, -20.2, 12.6, 21, 29.4].flatMap(x => [[x, 30.15], [x, -30.15]]);
posts.push([-4, -30.15]);
for (let k = 1; k < 6; k++) for (const s of [-1, 1]) posts.push([29.4*s, -30.15 + k*10]);
const benches = [[-17.58, 23.84], [7.48, 23.84]];
const decks = [[-29.5, -14.6, 12.2, 28], [6.2, 29, 12.2, 28.8]];
const seats = [
  [-26.8, 14.5, 1, 0], [-25.6, 20.9, 0, -1], [-19.8, 25.1, -1, 0],
  [25.4, 16.1, -1, 0], [20.8, 19.7, 0, 1], [13.5, 25.1, 1, 0],
];

// A continuous apron. Intersect half planes so each joint on the
// walkable surface is also an edge of the packed mesh. The outer ends
// taper into either terrain, without applying a fixed elevation patch.
function paving() {
  const planes = [
    [level,0,0], [.58,.041,0], [2.94,-.089,0], [3.15,0,-.0775],
    [3.69,.076,-.075], [2.02,.133,0], [1.9355,0,.137], [3.7,.108,.122],
    [5.55,.135,-.118], [5.43,-.088,-.092], [1.57,.134,.02],
  ];
  const limit = [[-39,-27],[-28,-38],[28,-38],[36,-31],[36,30],[23,41],
    [11.7,46.45],[-11.7,46.45],[-29,37],[-39,26]];
  return planes.map(([h,a,b],i) => {
    let pts = limit;
    for (const [j,[y,c,d]] of planes.entries()) {
      if (i===j) continue;
      const rest = ([s,n]) => y-h+(c-a)*s+(d-b)*n;
      const old=pts;
      pts=old.flatMap((p,k)=>{
        const q=old[(k+1)%old.length], A=rest(p), B=rest(q);
        const part=A>=0 ? [p] : [];
        if ((A>=0)!==(B>=0)) part.push(p.map((v,m)=>v+(q[m]-v)*A/(A-B)));
        return part;
      });
    }
    // At the plaza corner three planes can intersect at the same point.
    pts=pts.filter(([x,z],j)=>{
      const [u,v]=pts[(j+1)%pts.length];
      return Math.hypot(x-u,z-v)>.00001;
    });
    return {pts,h,a,b};
  });
}
const pavingTiles = paving().filter(t=>t.pts.length>=3);
const round = v => +v.toFixed(6);
const rotate = p => T(...p).map(round);
const ring = (a,b,c,d) => [[a,c],[b,c],[b,d],[a,d]];
const ground = (x,z) => Math.min(...pavingTiles.map(({h,a,b}) => h+a*x+b*z));

function registration() {
  const ry = -angle*Math.PI/180;
  const c = Math.cos(ry), s = Math.sin(ry);
  const wall = (a,b,u,v,h,low) => {
    const row = [a,b,u,v,h,round(ry)];
    if (low != null) row.push(low);
    return row.map(round);
  };
  const [l,r] = opening, deck = 16.3;
  const coll = [
    wall(-26,26,-28.25,19.5,deck),
    wall(-14.4,l,19.5,35.8,25.3), wall(r,6,19.5,35.8,25.3),
    wall(l,r,19.5,door+.15,25.3), wall(l,r,door,35.8,25.3,4.94),
    wall(-31.5,31.5,-32.25,26.25,deck,4.9),
    wall(-31.5,-16.8,26.25,32.25,deck,4.9), wall(8.4,31.5,26.25,32.25,deck,4.9),
    wall(-16.8,-14.4,26.25,31.65,deck,4.55), wall(6,8.4,26.25,31.65,deck,4.55),
    ...posts.map(([x,z])=>wall(x-.45,x+.45,z-.45,z+.45,4.9)),
    ...benches.map(([x,z])=>wall(x-.33,x+.33,z-1.44,z+1.44,ground(x,z)+.85)),
    // Neither of the two recessed gardens is part of the footway below it.
    wall(-31.5,31.5,-32.25,12.2,21,deck), wall(-14.842,6.442,12.2,26.3,25.3,deck),
    wall(-15.16,6.76,12.2,28.8,19.8,19.54),
    wall(-31.5,-29.5,12.2,32.25,21,deck), wall(29,31.5,12.2,32.25,21,deck),
    wall(-29.5,-14.4,28,32.25,21,deck), wall(6,29,28.8,32.25,21,deck),
    ...seats.map(([x,z,i,j])=>wall(x+i*2-.52-Math.abs(i)*2,x+i*2+.52+Math.abs(i)*2,
      z+j*2-.52-Math.abs(j)*2,z+j*2+.52+Math.abs(j)*2,deck+1.19,deck)),
  ];
  const plat = pavingTiles.map(({pts,h,a,b})=>({
    pts:pts.map(rotate), slope:[h,round(b*c-a*s),0,round(a*c+b*s)],
  }));
  for (const bounds of decks) plat.push({pts:ring(...bounds).map(rotate),h:deck});
  return {coll,plat,viewColl:coll.map((_,i)=>i),walkSlope:true,groundOffset:[...rotate([3.5,32]),0]};
}

export function porch(L) {
  const dir = mkdtempSync(join(tmpdir(),'library-'));
  try {
    const layout = join(dir,'plan.json'), mesh = join(dir,'faces.json');
    writeFileSync(layout,JSON.stringify({level,opening,door,posts,benches,decks,seats,pavingTiles}));
    execFileSync(process.env.BLENDER||'blender',[
      '-b','--factory-startup','--disable-autoexec','-t','1','--python-exit-code','1','-P',
      join(root,'scripts/blender/gen_hero_lib_busan_library.py'),'--',layout,mesh,
    ],{stdio:'inherit'});
    for (const [fine,hex,n,pts] of JSON.parse(readFileSync(mesh))) {
      const group = fine ? L.d : L.b, vertices = pts.map(p=>P(...p));
      if (pts.length===3) group.pushTri(0,...vertices,hex,V(...n));
      else group.pushQuad(0,...vertices,hex,V(...n));
    }
  } finally {
    rmSync(dir,{recursive:true,force:true});
  }
  L.everyDevice = true;
  L.fineMargin = 116;
  L.finish = doc => bakeEntryLight(doc,id+'_panel',light,angle);
  L.afterExport = () => {
    const file = join(root,'public/data/landmarks-meta.json');
    const text = readFileSync(file,'utf8');
    const data = JSON.parse(text);
    const rows = data.meta.filter(m=>m.id===id);
    if (rows.length!==1 || rows[0].ry!==0 || rows[0].yOff!==0) throw Error('Unexpected library placement');
    const before = JSON.stringify(rows[0]);
    const after = JSON.stringify({...rows[0],...registration()});
    if (!text.includes(before)) throw Error('Expected packed library row');
    markHeritageGlb(id,join(root,'public/models/heroes',id+'.glb'));
    if (before!==after) writeFileSync(file,text.replace(before,after));
  };
}

// One lookup in the existing material. A warmer lobby and intermittent
// study rooms read through the cooler solar screen. Do not light the
// aluminium and its shadow like the panes directly behind them.
const key = (r,g,b) => (Math.round(255*r)<<16) + (Math.round(255*g)<<8) + Math.round(255*b);
const colours = list => new Set(list.map(k=>key(...hexToLinear(k))));
const frames = colours([0x495865,0x354049,0x1e2830,0x243749,0x2e444b,0x92a3a4,0xafbbb7,0x70777a]);
const sill = colours([0x74888a,0x647476,0x6b8185,0x687d81,0x64868d,0x83949a]);
const louvres = colours([0xc2cccc,0xdce0dc,0x8a938f]);
const lamp = colours([0xffdaa0,0xd4dccb,0xe5cfb6,0xbad0c5,0xc2cfc6]);
const bell = (v,w) => Math.exp(-((v/w)**2));
function light(x,y,z,r,g,b) {
  const k = key(r,g,b);
  if (frames.has(k)) return [.002,.004];
  if (louvres.has(k)) return [.003,.012];
  if (sill.has(k)) return [.004,.026];
  if (lamp.has(k)) return [.525,.006];
  const glass = g>r*1.15 && b>r*1.24;
  const door = bell(x+.34,4.6)*bell(z-33.6,3.75);
  if (y<5.08 && z>18 && glass) {
    if (x>-3.61 && x<2.91 && z>32 && z<32.34) {
      const u = bell(x+.35,2.16);
      return [.036+(.043+.29*u)*bell(y-2.78,1.56),.021+.021*bell(y-3.42,1.6)];
    }
    if (x>-3.61 && x<2.91 && z>32.34) return [.009,.028];
    return [.014+.056*bell(x+7.5,4.8)*bell(y-3,1.72),.019+.018*bell(y-1.84,2.8)];
  }
  if (y<1) {
    const pool = bell(x-7.4,2.1)+bell(x+17.6,2.2)+
      .55*(bell(x-12.6,4)+bell(x-21,4)+bell(x+23,4)+bell(x-29,3));
    if (g<.34) return [.021*pool,.004];
    return [.09*door+.066*pool*bell(z-24.5,5.5),.008*bell(z-32,7)];
  }
  if (y<5.08 && z>18) {
    const wash = bell(y-4.8,.92)*(.64+.26*Math.sin(x*.75+z*.14));
    if (r>.41) return [.087*door+.045*wash,.008];
    return [.019*door+.017*wash,.004];
  }
  if (y>16.25 && y<20.42 && z>12 && z<28.9 && (x>6.1 || x< -14.54)) {
    const t=bell(x-6,6)+bell(x+14.5,6);
    if (glass) return [.162+.094*Math.sin(z*1.62),.031];
    if (r>b*1.5) return [.012+.067*t,.003];
    return [.028*t,.009];
  }
  if (glass) {
    const pattern = Math.sin(x*.96+z*.23+y*.53);
    const ridge = bell(y-10.5,7.8);
    if (z>26 && x> -14.8 && x<6.4) {
      const room = Math.max(0,pattern-.12);
      return [.005+.22*room*ridge,.014+.041*ridge];
    }
    const lit = pattern>.36 || r>.206;
    return lit?[.086+.10*ridge,.034]:[.003,.017];
  }
  if (r>.26 && z>30 && y>5) return [.008+.015*bell(y-5.1,3),.007];
  return [.003,.003];
}
