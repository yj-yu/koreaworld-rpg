// Visitor square of the Presidential Archives. Local +x runs along the
// approach, +z is the glazed entrance face. Keep the original mapped origin.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { createLeveled } from '../../lib/leveled-kit.mjs';
import { markHeritageGlb } from '../../lib/heritage-watermark.mjs';
import { bakeEntryLight } from '../../lib/entry-light.mjs';
import { toLocal, toWorld, rect, finishSite, outward, letters } from '../../lib/modern-kit.mjs';

const id = 'sejong-presidential-archives', ry = -.3804;
const cm = x => +x.toFixed(2);
const L = pts => pts.map(p => toLocal(...p, ry).map(cm));
// Outlines in the previous recipe are still in east and south metres.
const arc = L([[-40, -108], [-31, -113], [-20, -111], [-7, -100], [12, -82], [30, -60], [40, -42], [46, -22], [47.5, -6], [45.5, 14], [38, 37], [27, 53], [12, 66], [-6, 74], [-24, 76.5], [-40, 74], [-52, 67], [-38, 31], [-27, 13], [-24.5, -16], [-24, -33], [-25.5, -62], [-31, -88]]);
const west = outward(L([[-71.1, -2.3], [-40.2, 9.9], [-38, -9.8], [-39.5, -20.8], [-42.8, -32.1], [-46.5, -39.3], [-52.9, -46.4], [-58.4, -49.9], [-65, -51.6], [-69.4, -50.8], [-74.2, -48.9], [-81, -40.6]]));
const footprint = outward([[-42, -110], [-31, -115], [-19, -113], [8, -115], [14, -100], [14, -82], [32, -60], [42, -42], [48, -22], [49.5, -6], [47.5, 14], [40, 38], [28, 55], [13, 68], [-6, 76], [-24, 78.5], [-41, 76], [-54, 68], [-46, 32], [-73, -1], [-83, -41], [-70, -53], [-58, -52], [-44, -40], [-27, -60]].map(p => toLocal(...p, ry)));
// The visitor court cuts through the old continuous footprint. Its narrow
// end is glazed. The opposite end of each roof falls towards the lawns.
const level = .58, start = -23.77, end = 22, top = 7.4;
const rise = 7.6/(end-start);
const front = x => cm(42.89-(x-start)*.207);
const main = [
  ...arc.slice(0,13), [22,70.84], [22,front(22)], [26.84,front(26.84)],
  [26.84,18.8], [19.5,18.8], [19.5,-18.8], [-18.5,-18.8],
  [-18.5,11.55], [-25.16,11.55], ...arc.slice(19),
];
const green = [
  [end,front(end)],[end,70.84],...arc.slice(13,18),
];
const panel = rect(-18.5,19.5,-18.8,18.8);
// The path crosses a broad rise on the detailed terrain. Bevel the free
// side down to the low-resolution ground. Retain the road and park props.
const ridge = [[-64.9,.035],[-48,2.835],[-40.25,2.862],[-18.5,level]];
const margin = (front(-18.5)+.025-27.77)/46.4;
const edge = x => 27.77+margin*(x+64.9);
const turn = (x,h) => edge(x)+(h+.31)/.18;
const cross = [
  [[[-18.5,18.64],[26.85,18.64],[26.85,front(26.84)+.025],[-18.5,edge(-18.5)]],level,0,0],
];
for (let i=1; i<ridge.length; i++) {
  const [a,h]=ridge[i-1], [b,k]=ridge[i], m=(k-h)/(b-a);
  cross.push([[[a,24.08],[b,24.08],[b,edge(b)],[a,edge(a)]],h-a*m,m,0]);
  cross.push([[[a,edge(a)],[b,edge(b)],[b,turn(b,k)],[a,turn(a,h)]],
    h-a*m+.18*edge(0),m+.18*margin,-.18]);
}
const sign = [-32.93,-30.58,-28.23,-25.88,-23.53,-21.18].map(x=>[x,level-(x+18.5)*2.282/21.75+.524]);
const lamps = [[-18.36,35.82],[-11.20,33.74],[-4.05,32.32],[3.1,30.95]];
const solar = L([[3,-106]])[0];
const lightwell = L([[-1,-72],[5,-74],[10,-58],[18,-42],[12,-39],[3,-45]]);

// Split only the sloping wing. Each part has the same analytic height.
// The camera checks the top of a footprint, so no part spans an eye height.
function slices() {
  function clip(pts, bound, k) {
    const r=[];
    for (const [i,p] of pts.entries()) {
      const q = pts[(i+1) % pts.length];
      if ((p[0]-bound)*k>=0) r.push(p);
      if ((p[0]-bound)*(q[0]-bound)<0)
        r.push([bound,cm(p[1]+(q[1]-p[1])*(bound-p[0])/(q[0]-p[0]))]);
    }
    return r;
  }
  return Array.from({length:6}, (_,i)=>{
    const a=cm(start+(end-start)*i/6), b=cm(start+(end-start)*(i+1)/6);
    const pts=clip(clip(green,a,1),b,-1);
    const j=pts.findIndex((p,n)=>p[0]===b && pts[(n+1)%pts.length][0]===b);
    if (j<0) throw Error('Missing roof ridge');
    return {pts:[...pts.slice(j),...pts.slice(0,j)], h:top+(b-end)*rise,
      fall:[+(rise*(b-a)).toFixed(6),cm(b-a)]};
  });
}

function place() {
  const [x,z]=solar;
  const coll=[
    {pts:main,h:top}, {pts:west,h:6.15}, [-18.5,19.5,-18.8,18.92,30.4],
    [6.69,19.53,18.47,22.47,4.98,null,4.07], [19.5,26.84,18.7,20.05,7.43,null,5.91],
    ...lamps.map(([u,v])=>[u-.153,u+.153,v-.153,v+.153,4.75]),
    [-34.31,-18.53,18.71,24.24,3.69],
    ...slices(), {pts:lightwell,low:7.32,h:8.5},
    [x-7,x+7,z-6,z+6,5,null,4.6],
    ...[-6,6].flatMap(i=>[-5,5].map(j=>[x+i-.2,x+i+.2,z+j-.2,z+j+.2,4.6])),
  ];
  // The approach ends on part of the longer side of the plaza. Give the
  // two ground polygons a 2 mm overlap, otherwise points exactly on the
  // common line can round outside both polygons after applying the yaw.
  const ground = ([pts,h,m,d=0],i)=>{
    const world=pts.map(([x,z])=>toWorld(i===0 && x===-18.5 ? x-.002 : x,z,ry));
    return {pts:world.map(p=>p.map(v=>+v.toFixed(6))),
      slope:[h,-m*Math.sin(ry)+d*Math.cos(ry),0,m*Math.cos(ry)+d*Math.sin(ry)]};
  };
  const plat = [...cross,[rect(7.15,18.92,18.72,21.26),level+.108,0],
    [green,top-end*rise,rise],[main,top,0]].map(ground);
  return {coll,plat,viewColl:coll.map((_,i)=>i),walkSlope:true};
}

const notes = 'Moved about 220 m from a neighbouring building to the outline that OpenStreetMap (ODbL) names as the Presidential Archives. The square of the box and the western lobe follow mapped outlines; the long planted crescent, its paths, the court and the solar roof follow satellite imagery. Documented: a cube-like box of stone and glass after a royal seal casket, beside the lake park, four floors above ground and two below, a rooftop garden (https://m.go.seoul.co.kr/news/2015/05/13/20150513012014, https://www.designboom.com/?p=279847).'
  + ' The original lattice and roof outlines were checked against the public visitor views in the design team photographs (SAMOO, Young-Chae Park, figures 02, 03, 06, 11, 13 in https://www.designboom.com/?p=279847), the aerial context (Esri World Imagery), and https://commons.wikimedia.org/wiki/File:South_Korea_Presidential_Archives.jpg for the separate name panels. Names use the existing hand-drawn alphabet. Estimated opening position, roof grades, steel spacing, glazing, stationing of paving, lights, colours and heights. No images or logos included.'
  + ' 설계사 공개 사진과 항공 전경을 바탕으로 광장, 안쪽 석재와 바깥 철골 유리 외피, 경사진 녹화 지붕을 표현했습니다. 문 위치, 격자 간격, 포장 줄눈, 지붕 기울기, 조명과 재료 색은 추정입니다.';

export async function buildArchives() {
  const root=fileURLToPath(new URL('../../../',import.meta.url));
  const {b,d}=createLeveled({flat:'all',seed:22,matte:{rough:.58,metal:.14}});
  const dir=mkdtempSync(join(tmpdir(),'archive-'));
  try {
    const layout=join(dir,'plan.json'), mesh=join(dir,'faces.json');
    writeFileSync(layout,JSON.stringify({west,main,panel,green,top,rise,end,level,cross,ridge,solar,lightwell,sign,lamps}));
    execFileSync(process.env.BLENDER||'blender',[
      '-b','--factory-startup','--disable-autoexec','-t','1','--python-exit-code','1','-P',
      join(root,'scripts/blender/gen_hero_sejong_presidential_archives.py'),'--',layout,mesh,
    ],{stdio:'inherit'});
    for (const [fine,hex,n,pts] of JSON.parse(readFileSync(mesh))) {
      const group=fine?d:b;
      if (pts.length===3) group.pushTri(0,...pts,hex,n);
      else group.pushQuad(0,...pts,hex,n);
    }
  } finally { rmSync(dir,{recursive:true,force:true}); }
  // Keep the original Korean name. Individual low panels face the walk.
  sign.forEach(([x,y],i)=>letters(d,'대통령기록관'[i],
    {x,y,z:23.95,h:.819,weight:.104,hex:'#e5b35b',depth:.045}));
  await finishSite(b,{
    id,name:'대통령기록관',en:'Presidential Archives',lat:36.501583,lon:127.273193,ry,
    gu:'세종특별자치시',enGu:'Sejong Special Self-Governing City',
    town:false,h:30.4,footprint,notes,...place(),
  },{d,finish:doc=>bakeEntryLight(doc,id+'_panel',light)});
  markHeritageGlb(id,join(root,'public/models/heroes',id+'.glb'));
}

const bell=(r,m)=>Math.exp(-((r/m)**2));
// Two-channel LUT for indirect light. Keep the cool shadow of the stone
// core distinct from the warm lamps behind the steel skin.
function light(x,y,z,r,g,b) {
  if (r>.89 && g>.48 && g<.8 && b<.49) return [.56,.028];
  if (r>.68 && g>.37 && g<.52 && b<.18) return [.29,0];
  const pane = b>r*1.17 && g>r*1.12;
  let w=0, k=0;
  if (x>-19.11 && x<20 && z>-19.34 && z<19.58) {
    if (y>25.9) k+=.08*bell(y-26.5,4);
    if (y>25.9 && y<30 && r>.24) w+=.066*bell(y-27.4,2.3);
    if (y<27 && y>.5) {
      k+=.037*bell(y-15,10);
      w+=.102*bell(y-6,6)*bell(z-7,9)+.066*bell(y-4,4);
      if (pane) w+=.024;
      if (y>10 && r>.36) k+=.059;
    }
  }
  if (z>17 && z<42 && y<8) {
    const entry=bell(x-13,8.8)*bell(z-19.6,4.2);
    w+=entry*(.103*bell(y-4.01,1.19)+.086*bell(y-.64,2.4));
    if(pane) w+=entry*.279*bell(y-1.89,1.66);
    if(x>18.94) w+=.156*bell(y-4.27,3.35)*bell(z-20.7,7.11);
    if(y<1.24) w+=.041*bell(z-27,2.34);
    if(x>6.8 && x<19.48 && y>4.11 && y<4.83) w+=.11*bell(y-4.23,.38);
  }
  if(pane && (x< -19 || z>19.56 || z< -19.51 || x>20))
    w+=.065*(1+.67*Math.cos(.5*x+.22*z))*bell(y-3.8,3.1);
  if(x< -18.66 && z>23.2 && z<25 && y>.83) w+=.092*bell(z-24,.67);
  if(y<2 && z>22) for (const [u,v] of lamps)
    w+=.28*bell(x-u,2.61)*bell(z-v,3.21);
  if(y<2.25 && z>36 && x> -22 && x<3) w+=.05*bell(z-39.7,2.7);
  if(y<3.5 && x< -18 && x> -61 && z>24 && z<36) w+=.055*bell(z-25.3,2.3);
  if(y>6.54 && z>38 && x>22) k+=.033*bell(z-49,12);
  return [w,k];
}
