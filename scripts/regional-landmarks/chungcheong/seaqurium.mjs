// 서천 국립해양생물자원관 씨큐리움. This is the existing exhibition
// building. The rest of the campus stays on the regional map.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { createLeveled } from '../../lib/leveled-kit.mjs';
import { markHeritageGlb } from '../../lib/heritage-watermark.mjs';
import { bakeEntryLight } from '../../lib/entry-light.mjs';
import { finishSite, letters } from '../../lib/modern-kit.mjs';

const id = 'aqua-seocheon-mabik';
const footprint = [[-53,27],[-53,21],[0,-38],[46,-42],[50,-36],[15,42],[3,43],[-14,34],[-20,27]];
const level = .5, riser = .17, tread = .36, count = 18;
const mid = level + riser*count, deck = level + 2*riser*count;
const toe = -8.5, turn = toe - count*tread;
const posts = [[.88,-1.26],[.88,-7.18]];
const planters = [[9.6,4.51],[22.2,4.51],[50.1,4.51],[61.4,4.51]];
// s increases towards the north-east along the terrace, n towards the plaza.
// The origin remains at the mapped centre of the previous model.
const xyz = (s,n) => [12+(5*s+12*n)/13,35+(-12*s+5*n)/13];
const R = (a,b,c,d) => [xyz(a,c),xyz(b,c),xyz(b,d),xyz(a,d)];
const body = [
  [-25.9,17.9],[3,-28.5],[37,-31.5],xyz(69,-.65),
  xyz(41.25,-.65),xyz(40.5,-2.33),xyz(32.5,-2.33),xyz(32.19,-.65),
  xyz(3.65,-.65),xyz(3.65,-16.75),xyz(10,-22.1),
];
const glass = [
  [-27.9,18.1],[2.6,-31.5],xyz(69,-5.7),xyz(66,-4.56),
  xyz(4.9,-4.56),xyz(3.35,-5.74),xyz(3.35,-10.9),
  xyz(5.1,-15.76),xyz(7.5,-19.5),xyz(8,-21.8),
];

// Clip the paving into a level court with sloping edges. Let the
// terrain itself meet the skirt at its local height, including offline.
// The same planes are consumed by Blender and the walking code.
function paving() {
  const planes = [
    [level,0,0], [level+.148*3.3,.148,0], [level+.093*65,-.093,0],
    [level+.126*18.3,0,.126], [level+.078*6.3,0,-.078],
    [level+.129*6.3+.02*3.3,.02,-.129],
  ];
  const limit = [[-19,-29],[52.3,-29],[67.8,-3.65],[75,-3.65],[75,7.5],[55,17.5],[35,23],[-11.85,23],[-19,13.7]];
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
const pavingTiles = paving();
const round = v => +v.toFixed(6);
const bySite = ([s,n]) => xyz(s,n).map(round);

function placement() {
  const slab = (pts,h,low) => ({pts,h,low});
  const wall = (a,b,n,f,h,low) => slab(R(a,b,n,f),h,low);
  const post = ([s,n]) => ({
    pts:Array.from({length:8},(_,i)=>xyz(s+.49*Math.cos(i*Math.PI/4),n+.49*Math.sin(i*Math.PI/4))),h:deck,
  });
  // The worker drops the height from the *first* edge. The two runs
  // rise in opposite directions. Handrails keep their own top.
  const stair = (left,right,up,rail=0) => ({
    pts:R(left,right,up ? toe : turn,up ? turn : toe),
    h:(up ? deck : mid)+rail, fall:[mid-level,tread*count],
  });
  const coll = [
    slab(body,deck), slab(glass,24,deck),
    wall(0,69,-4.68,0,deck,deck-1.24), wall(0,3.66,toe,-4.65,deck,deck-1.24),
    wall(30.22,42.1,-2.45,-.65,deck,4.08), ...posts.map(post),
    stair(-2.5,0,false), stair(0,2.5,true), wall(-2.5,2.5,-17.52,turn,mid),
    stair(-2.52,-2.4,false,1.06), stair(-.071,.071,true,1.06), stair(2.4,2.52,true,1.06),
    wall(-2.5,2.5,-17.52,-17.4,mid+1.06), wall(-2.5,-2.4,-17.52,turn,mid+1.06),
    wall(2.4,2.5,-17.52,turn,mid+1.06),
    wall(0,69,-.13,0,deck+1.06,deck), wall(0,.13,toe,0,deck+1.06,deck),
    wall(2.46,3.68,toe,toe+.13,deck+1.06,deck), wall(68.87,69,-4.68,0,deck+1.06,deck),
    wall(66,69,-4.68,-4.55,deck+1.06,deck),
    ...[9.12,45.6].map(s=>wall(s-1.38,s+1.38,-4.65,-4.33,9.48,deck)),
    ...planters.map(([s,n])=>wall(s-.97,s+.97,n-.77,n+.77,level+2.92)),
  ];
  const plat = pavingTiles.map(({pts,h,a,b})=>({
    pts:pts.map(bySite),slope:[round(h),(-12*a+5*b)/13,-35,(5*a+12*b)/13,-12],
  }));
  const run = up => {
    const [x,z] = xyz(0,up?turn:toe), m = (up?1:-1)*riser/tread;
    // Add one riser on entering the first tread, then quantise at every nosing.
    return {pts:R(up?0:-2.5,up?2.5:0,turn,toe).map(p=>p.map(round)),
      slope:[(up?mid:level)+riser,5*m/13,-z,12*m/13,-x,riser]};
  };
  plat.push(run(false),run(true),
    {pts:R(-2.5,2.5,-17.52,turn+.002),h:mid},
    {pts:R(0,3.66,toe-.002,-4.62),h:deck},
    {pts:R(0,69,-4.68,0),h:deck});
  return {coll,plat,viewColl:coll.map((_,i)=>i),walkSlope:true};
}

const notes =
  'Original exhibition building placement on the mapped 4,498 m2 outline retained. The silvery folded roof around the glazed well, five rounded corners, plaza notch and separate offices were checked with Esri World Imagery and the previous survey. The earlier VisitKorea reference was https://korean.visitkorea.or.kr/detail/rem_detail.do?cotid=354bd8fe-84c0-4834-8168-d0fd9e77d649 . '
  + 'The east entrance, round openings of several sizes, steps in the canopy profile, terrace on two pillars, stair return, planters and white plaza were compared with Jjw, June 2017, https://commons.wikimedia.org/wiki/File:Museum_of_National_Marine_Biodiversity_Institute_of_Korea.jpg . '
  + 'The original Korean transcription names the exhibition hall only. The roof heights (18 to 27.5 m), stair dimensions and public access, exact glazing and perforation layout, unphotographed faces, paving gradients and night lighting are estimates. No source images or logos are included. '
  + '서천 국립해양생물자원관의 전시동 씨큐리움입니다. 공개 사진과 항공 전경을 확인해 광장 쪽 유리현관과 두 지주 위의 테라스, 되돌이계단, 곡면 금속판의 원형 창을 표현했습니다. 높이와 계단 치수, 테라스 이용 동선, 줄눈, 야경은 추정입니다.';

export async function buildSeaqurium() {
  const root=fileURLToPath(new URL('../../../',import.meta.url));
  const {b,d}=createLeveled({flat:'all',seed:101,matte:{rough:.52,metal:.18}});
  const dir=mkdtempSync(join(tmpdir(),'seaqurium-'));
  try {
    const layout=join(dir,'plan.json'), mesh=join(dir,'faces.json');
    writeFileSync(layout,JSON.stringify({level,riser,tread,count,mid,deck,toe,turn,posts,planters,body,glass,pavingTiles}));
    execFileSync(process.env.BLENDER||'blender',[
      '-b','--factory-startup','--disable-autoexec','-t','1','--python-exit-code','1','-P',
      join(root,'scripts/blender/gen_hero_aqua_seocheon_mabik.py'),'--',layout,mesh,
    ],{stdio:'inherit'});
    for (const [fine,hex,n,pts] of JSON.parse(readFileSync(mesh))) {
      const group=fine?d:b;
      if (pts.length===3) group.pushTri(0,...pts,hex,n);
      else group.pushQuad(0,...pts,hex,n);
    }
  } finally { rmSync(dir,{recursive:true,force:true}); }
  const [x,z]=xyz(36.5,.045);
  letters(d,'씨큐리움',{x,z,y:deck-1.135,h:1.025,hex:'#263844',depth:.058,weight:.127,dir:[5/13,-12/13]});
  await finishSite(b,{
    id,name:'서천 국립해양생물자원관',en:'National Marine Biodiversity Institute of Korea',
    lat:36.018175,lon:126.669922,ry:0,gu:'충남 서천군',enGu:'Seocheon, Chungnam',
    h:27.5,footprint,notes,...placement(),
  },{d,finish:doc=>bakeEntryLight(doc,id+'_panel',light)});
  markHeritageGlb(id,join(root,'public/models/heroes',id+'.glb'));
}

// Warm the actual entrance and the soffit at the stair turn. Use the cool
// channel of the same tiny map for the light well and irregular windows.
const bell=(x,d)=>Math.exp(-((x/d)**2));
function light(x,y,z,r,g,b) {
  const s=((x-12)*5-(z-35)*12)/13, n=((x-12)*12+(z-35)*5)/13;
  const pane=b>1.24*r && g>1.06*r;
  if (r>.9 && b<.61 && g>.53) return [.56,.01];
  if (s>30 && s<43 && n>.031 && y>5.42 && y<6.57 && r<.063) return [0,0];
  if (s>32.48 && s<40.52 && n< -2.22 && n> -2.52 && y<4.12) {
    if (n> -2.377) return r>.31 ? [.032,.013] : [.004,.001];
    if (n< -2.43) return [.018,.006];
    const window=bell(y-2.89,1.18);
    return [(.034+.227*window)*(.81+.16*Math.sin(1.02*s)),.034+.031*window];
  }
  const entry=bell(s-36.5,8.5)*bell(n+1,4.9);
  const stair=bell(n+9,7)*bell(s+.3,4.5);
  let w=0,k=0;
  if (y>8.7 && y<24.4) {
    const crest=.52+.32*Math.sin(.92*x+.47*z+y*.76);
    if (r<.035 && pane && b<.05) {
      k=.177*crest;
      if (Math.sin(.73*x+.81*z-y*1.07)>.36) w=.275*crest;
    } else if (r>.19) k=.033*bell(y-12.5,6.65);
  }
  if (y>24 && pane) k=.096;
  if (y<6.42) {
    w+=entry*(.039*bell(y-3.72,1.61)+.071*bell(y-.98,1.32));
    if (pane) w+=entry*.065*bell(y-2,2);
    w+=stair*(.082*bell(y-4.47,3.35)+.073*bell(y-.69,2));
    if (y<1 && n>0) {
      for (const [a,d] of planters) w+=.156*bell(s-a,2.3)*bell(n-d,2.5);
    }
  }
  if (pane && y<16.4 && r<.22) {
    w+=.043*(.82+.82*Math.cos(.71*s+.13*n))*bell(y-7.5,5.36);
    k+=.05*bell(y-9.5,6);
  }
  if (n> -4.75 && n<.4 && y>5.35 && y<7.6)
    w+=(.043+.124*entry)*bell(y-6.35,.76);
  if (b<.10 && r<.07 && y<8.36) return [.13*w,.18*k];
  return [w,k];
}
