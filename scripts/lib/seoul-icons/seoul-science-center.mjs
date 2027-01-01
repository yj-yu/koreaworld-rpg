// Seoul Science Center in Hagye-dong, opened in 2017.
// Sources:
// - Two photographs of the south-west front (Wikimedia Commons,
//   "Seoul_Science_Center_01.jpg" and "_02.jpg"), only looked at. The camera was
//   solved from the regular 2.1 m wall panels: the wing fits to 1 pixel, the block to 5.
//   Widths, heights and the lean of the front frame were measured on those planes.
//   The 2.1 m itself is an estimate, checked against doors, bus and storeys.
// - Copernicus Sentinel-2 pictures of 2025 and 2026 (10 m, median of 24 days): the
//   place and bearing of the two fronts, the rear line and the yard, to about 4 m.
//   The OpenStreetMap way 545592753 is the plot, so it was not used as a wall line.
// - Published notes: 12,330 m2, one basement and three floors above it.
// Estimates, not seen: the rear, the east side and the west flank of the front
// block, all roofs behind the parapets, the solar field and rooflights, the lit
// rooms. The sunken drive to the car park is left out, only its walls stand.
// The handwriting on the slate wall and the logo beside the name are left out.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { signStrips } from '../sign-strokes.mjs';
import { farBlock, fix } from './shared.mjs';

const {floor,abs,min,max,hypot,round}=Math;
// Origin: a node of the elevation grid under the front block. FLOOR is the entrance hall.
const O=[8750,-8350], FLOOR=43.95, YARD=-.8;
// A wall frame: s runs to the right as seen from outside, d comes out of the wall.
const frame=(o,u)=>{const n=[-u[1],u[0]];return {o,u,n,at:(s,d=0)=>[o[0]+u[0]*s+n[0]*d,o[1]+u[1]*s+n[1]*d],of:p=>{const a=p[0]-o[0],b=p[1]-o[1];return [a*u[0]+b*u[1],a*n[0]+b*n[1]];}};};
const BLOCK=frame([-15.8,-4.04],[.7986,.6018]), WING=frame([10.52,-1.3],[.9912,.1323]);
// Front block: width, depth, soffit, top, how far the top leans out.
const BW=18.37, BD=33, SOFF=3.8, TOP=13.64, LEAN=2.2, lean=y=>LEAN*(y-SOFF)/(TOP-SOFF);
// Long wing: where it meets the block, its far end, and the line of its roof edge.
const S0=-4.93, S1=56, LOW=10.45, PEAK=14.1, END=13.75;
const H=s=>s<4.2?LOW:s<18.6?LOW+(PEAK-LOW)*(s-4.2)/14.4:PEAK+(END-PEAK)*(s-18.6)/37.4;
const REAR=[[67,-35],[9,-38]], NOTCH=3.6;
// Points measured in the photograph: metres to the right of the camera and ahead of it.
const cam=([X,F])=>[-32+.766*F+.643*X,36.5-.643*F+.766*X];
const rect=(f,l,r,d,D)=>[f.at(l,d),f.at(r,d),f.at(r,D),f.at(l,D)]; // d nearer to the wall than D
// [x, z, level on record, level]: the hill had been left standing in the yard and in the hall.
const LEVELS=[[-50,-10,43.3,43.1],[-40,-10,44.6,43.2],[-30,-20,45.3,43.4],[-30,-10,44.3,43.2],[-20,-20,45.8,45.2],[-20,-10,44.7,43.4],[-10,-20,46.4,47.2],[-10,-10,45.2,43.5],
  [0,-10,45.6,43.6],[10,-10,45.8,43.6],[20,-10,46.2,43.6],[30,-10,46.5,44],[40,-10,46.8,44.2],[50,-10,47.5,44.5],[60,-10,49.4,46],
  [-50,0,43.3,43.1],[-40,0,42.6,43.1],[-30,0,42.6,43.1],[-20,0,42.8,43.1],[-10,0,43.3,43.1],[0,0,44.5,43.5],[10,0,44.7,43.6],[20,0,44.8,43.8],[30,0,45.5,44],[40,0,46.3,44.2],[50,0,47.4,44.4],[60,0,50.5,45.2],[70,0,52.4,48],
  [-50,10,43.3,43.1],[-40,10,42.1,43.1],[-30,10,42.1,43.1],[-20,10,42.3,43.1],[-10,10,42.9,43.1],[0,10,43.9,43.1],[10,10,44.3,43.7],[20,10,44.7,44.3],[30,10,45.6,44.6],[40,10,46.3,44.8],[50,10,47.3,45],[60,10,50.9,45.4],[70,10,53,49],
  [-50,20,43.2,43.1],[-40,20,41.9,43.1],[-30,20,41.8,43.1],[-20,20,42,43.1],[-10,20,42.6,43.1],[0,20,43.8,43.1],[10,20,44.4,44.1],[20,20,44.9,44.6],[30,20,45.9,44.9],[40,20,46.5,45.2],[50,20,47.5,45.6],[60,20,50.8,47],
  [-50,30,43.2,43.1],[-40,30,42.3,43.1],[-30,30,42.3,43.1],[-20,30,42.4,43.1],[-10,30,42.9,43.1],[0,30,45,43.4],[10,30,45.9,44.5],[-40,40,43.3,43.1],[-30,40,43.4,43.1],[-20,40,43.4,43.1],[-10,40,44,43.3],[0,40,46.1,44.5]];

export function place(heightAt) {
  const [x,z]=O, base=fix(FLOOR-heightAt(x,z));
  return {
    id:'seoul-science-center',name:'서울시립과학관',english:'Seoul Science Center',gu:'노원구',x,z,h:fix(base+14.9),r:78,near:650,
    levels3:{base},
    levels:LEVELS.map(([a,b,was,now])=>[a+x,b+z,was,now]),
    tile:'17_-17',
    // Two old houses on what is now the lawn north-west of the building.
    hidden:[{index:0,key:'0df267340f4dbaf509c060570f08e936eed6b514ed4881c9ee281df1ef1a3c1d'},{index:40,key:'21730f2538c9361aa2403ed772c838dad687d381d6fd1e253baf444fc6b089de'}],
    pins:[{x:x+20,z:z-10,h:15,name:'서울시립과학관',english:'Seoul Science Center'}],
  };
}

const HAN={
  서:'41 17/41 77/d0 db/94 d4',울:'50 70 81 82 73 53 42 41 50/05 c5/65 67/18 a8 aa 1a 1c ac',시:'41 17/41 77/c0 cb',립:'11 71 73 13 16 76/b0 b6/37 3b bb b7/39 b9',
  과:'11 71 74/43 48/08 88/b0 bb/b5 d5',학:'21 61/03 83/34 54 65 56 36 25 34/b0 b6/b3 d3/18 b8 bb',관:'11 71 74/43 46/06 86/b0 b8/b4 d4/28 2b bb',
};
const LAT={
  S:[11,'81 21 12 14 25 75 86 89 7a 1a'],E:[10,'91 11 1a 9a/15 75'],O:[11,'21 71 82 89 7a 2a 19 12 21'],U:[11,'11 18 2a 7a 88 81'],L:[10,'11 1a 9a'],
  C:[11,'81 21 12 19 2a 8a'],I:[5,'21 2a'],N:[11,'1a 11 9a 91'],T:[11,'11 91/51 5a'],R:[11,'1a 11 71 82 84 75 15/55 9a'],' ':[7,''],
};

export async function build(site) {
  const plain=[['hood',[43,63,56],[4,5,5]],['hoodlit',[60,82,73],[5,6,6]],['ochre',[166,138,82],[34,25,12]],['ochre2',[150,122,70],[52,38,18]],['name',[214,215,212],[228,232,236]],['back',[34,35,36],[6,6,7]],['gap',[30,31,30],[3,3,3]],
    ['soff',[86,86,82],[58,52,42]],['navy',[37,42,54],[4,4,6]],['tread',[84,86,90],[8,8,9]],['granite',[168,164,155],[10,10,9]],['riser',[134,131,124],[7,7,7]],['conc',[164,166,168],[9,9,10]],['concdk',[132,134,136],[7,7,8]],
    ['column',[122,122,118],[26,24,20]],['sash',[172,176,174],[14,14,14]],['steel',[92,96,102],[7,7,8]],['post',[166,140,104],[8,7,5]],['fascia',[84,85,81],[4,4,4]],['white',[196,197,193],[12,12,12]]];
  const k=kit(site,plain,.5,256), {cell,uv,png,face,detail}=k, [X,Z]=O, B=site.levels3.base;
  const grain=(c,i,j,a=.05)=>c.map(v=>v*(1-a/2+a*hash(i,j)));

  // Aluminium panels of 2.1 by .83 m with pale joints, eight by six.
  cell('panel',0,0,212,100,(u,v,i,j)=>{
    if(i%26===0||j%16===0)return pair([128,130,126],[6,6,6]);
    return pair(grain([94,97,96].map(c=>c*(.965+.06*hash(i/26|0,(j>>4)+7))),i>>1,j>>1,.025),[4,4,4]);
  });
  // Shaded glazing of the big frame: four bays of 1.4 m with fine white blades.
  cell('blade',0,102,124,104,(u,v,i,j)=>{
    const bay=i%30, y=6.3*(1-v), rail=abs(y-2.8)<.17;
    if(rail)return pair([196,196,192],[14,14,13]);
    if(bay===0)return pair([204,204,200],[12,12,11]);
    if(bay===1||bay===29||abs(y-2.8)<.24)return pair([112,110,104],[10,9,8]);
    const n=hash(i/30|0,y>2.8?3:9);
    return pair(grain((j%3===0?[139,133,124]:[173,167,157]).map(c=>c*(.97+.05*n)*(bay%10===0?.965:1)),i>>2,j,.04),n>.6?(j%3===0?[40,34,24]:[78,66,46]):[15,14,12]);
  });
  // Ribbon of windows: eight bays of 1.05 m, 1.3 m high.
  for(let n=0;n<2;n++)cell('ribbon'+n,214,n*42,164,40,(u,v,i,j)=>{
    const b=floor(i/20), sash=i%20<2, rail=j>=23&&j<26;
    if(sash||rail||j>34)return pair([176,180,178],[13,13,13]);
    const lit=n===0&&b<6, t=hash(b,n*7+2);
    let day=mix([22,34,35],[40,62,60],t*.8);
    if(j>5&&j<8&&i%20>5&&t>.45)day=[104,122,120];             // ceiling lights
    return pair(grain(day,i,j,.06),lit?mix([176,168,140],[104,96,74],j/34):[9,12,14]);
  });
  // Ground floor glass under the block: six bays of 1.4 m, 3.8 m high.
  cell('store',214,84,164,76,(u,v,i,j)=>{
    const y=3.8*(1-v), bar=i%27<1||[.75,1.25,2.75].some(h=>abs(y-h)<.03)||y<.06;
    if(bar)return pair([24,36,38],[7,8,8]);
    const b=floor(i/27), t=hash(b,y>2.75?1:y>1.25?2:3);
    let day=mix([44,76,76],[30,54,57],t); if(y<.75)day=mix(day,[92,124,118],.45);
    if(i%27>3&&i%27<24&&t>.5&&y>1.25)day=mix(day,[74,98,94],.35); // roller blinds
    return pair(grain(day,i,j>>3,.05),mix([208,190,148],[116,100,72],v).map(c=>c*(.72+.4*t)));
  });
  // Entrance: four leaves between fixed lights, 5.3 m by 3.95 m.
  cell('doors',380,84,130,76,(u,v,i,j)=>{
    const x=u*5.3, y=3.95*(1-v), m=x%.883;
    if(y>2.3&&y<2.4||y<.07||y<2.3&&(m<.06||m>.83))return pair([146,148,146],[16,15,14]);
    if(y>2.4)return pair(mix([24,28,29],[36,40,40],v),[36,32,24]);
    if(m>.68&&m<.74&&y>.8&&y<1.5)return pair([176,178,176],[180,170,140]);
    return pair(mix([30,38,39],[46,54,53],v),mix([226,204,158],[150,128,92],v));
  });
  cell('band',380,0,64,24,(u,v,i,j)=>pair(grain([172,163,158].map(c=>c*(j%5===0?.95:1)),i>>3,j,.03),[7,7,6]));
  cell('strip',380,26,64,14,(u,v,i,j)=>pair([134,125,122].map(c=>c*(j%4===0?.86:1)),[6,6,6]));
  cell('yellow',380,42,64,24,(u,v,i,j)=>pair(grain([203,166,92],i>>1,j>>1,.03),[12,10,5]));
  cell('wood',446,0,64,40,(u,v,i,j)=>pair(j%6<2?[52,41,33]:grain([122,86,60],(i>>4)+(j/6|0)*9,3,.22),[4,3,2]));
  cell('solar',446,42,64,40,(u,v,i,j)=>pair(i%15===0||j%18===0?[128,136,146]:i%5===0||j%6===0?[52,62,84]:[34,43,64],[3,4,6]));
  cell('roof',126,102,60,60,(u,v,i,j)=>pair(grain([126,127,122].map(c=>c*(i%28===0||j%28===0?.9:1)),i,j,.1),[3,3,3]));
  // Yard of concrete grass blocks, 3.6 m.
  cell('paver',126,164,84,74,(u,v,i,j)=>{
    const r=j%10, q=(i+(floor(j/10)%2)*5)%10, hole=r>2&&r<8&&q>2&&q<8;
    return pair(grain(hole?[84,92,58]:r===0||q===0?[74,92,82]:[100,117,105],i,j,.12),[4,5,4]);
  });
  cell('slab',214,164,84,74,(u,v,i,j)=>pair(grain((j%12===0||(i+(floor(j/12)%2)*20)%40===0)?[58,62,68]:[86,91,98].map(c=>c*(.95+.09*hash((i+(floor(j/12)%2)*20)/40|0,j/12|0))),i,j,.05),[5,5,6]));
  cell('flag',300,164,84,74,(u,v,i,j)=>pair(grain(i%20===0||j%18===0?[138,135,127]:[166,162,152].map(c=>c*(.96+.06*hash(i/20|0,j/18|0))),i,j,.05),[10,10,9]));
  cell('red',386,164,60,36,(u,v,i,j)=>pair(mix([54,42,34],[98,60,50],hash(i,j>>1)).map(c=>c*(.62+.6*hash(i>>1,j>>2))),[4,3,3]));
  cell('box',386,202,60,36,(u,v,i,j)=>pair(mix([62,62,38],[108,98,60],hash(i,j)).map(c=>c*(.7+.5*hash(i>>1,j>>1))),[4,4,3]));
  cell('lamps',448,164,62,62,(u,v,i,j)=>pair(hypot(i%29-14,j%29-14)<2.2?[208,206,196]:i%29===0||j%29===0?[70,70,66]:[92,92,87],hypot(i%29-14,j%29-14)<2.6?[255,240,200]:[66,58,44]));

  const W=([a,b],y)=>[a+X,B+y,b+Z];
  const cross=(a,b,c)=>[0,1,2].map(i=>{const [p,q]=[(i+1)%3,(i+2)%3];return (b[p]-a[p])*(c[q]-a[q])-(b[q]-a[q])*(c[p]-a[p]);});
  // Emit a polygon of three or more points so that it looks along dir.
  const emit=(pts,t,dir)=>{
    const put=ids=>{
      const f=ids.map(i=>pts[i]), r=ids.map(i=>t[i]), n=cross(...f);
      if(hypot(...n)<.002||f.some((p,i)=>f.some((q,j)=>j>i&&hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])<.013)))return false;
      n[0]*dir[0]+n[1]*dir[1]+n[2]*dir[2]>0?face(f,r):face(f.reverse(),r.reverse()); return true;
    };
    for(let i=1;i<pts.length-1;i+=2)if(i+2<pts.length){if(!put([0,i,i+1,i+2])){put([0,i,i+1]);put([0,i+1,i+2]);}}else put([0,i,i+1]);
  };
  const quad=(pts,c,dir)=>emit(pts,uv(c).slice(0,pts.length),dir);
  const cut=(poly,a,b,c)=>{ // keeps a*x+b*y<=c
    const out=[];
    poly.forEach((p,i)=>{const q=poly[(i+1)%poly.length],d=a*p[0]+b*p[1]-c,e=a*q[0]+b*q[1]-c;
      if(d<=1e-6)out.push(p); if(d<-1e-6&&e>1e-6||d>1e-6&&e<-1e-6){const t=d/(d-e);out.push(p.map((v,m)=>v+(q[m]-v)*t));}});
    return out;
  };
  const SIZE={panel:[16.8,4.98],blade:[5.6,6.3],ribbon0:[8.4,1.3],ribbon1:[8.4,1.3],store:[8.4,3.8],doors:[5.3,3.95],band:[8,3],strip:[8,.75],yellow:[8,3],wood:[3.2,1.6],solar:[4.2,2],roof:[8,8],paver:[2.9,2.55],slab:[4.2,3.7],flag:[3.6,3.17],red:[1.8,1],box:[1.8,1],lamps:[5,5]};
  // Cover a convex polygon in plane coordinates with a drawing. "to" lifts a plane point into the world.
  const cover=(pts,name,to,dir,x0=0,y0=0)=>{
    const [w,h]=SIZE[name], p=pts.map(([a,b])=>[a-x0,b-y0]);
    const [l,r]=[min,max].map(f=>f(...p.map(q=>q[0]))),[b,t]=[min,max].map(f=>f(...p.map(q=>q[1])));
    const [o,,e]=uv(name);
    for(let i=floor(l/w+1e-4);i*w<r-.02;i++)for(let j=floor(b/h+1e-4);j*h<t-.02;j++){
      let q=cut(p,-1,0,-i*w);q=cut(q,1,0,(i+1)*w);q=cut(q,0,-1,-j*h);q=cut(q,0,1,(j+1)*h);
      if(q.length>2)emit(q.map(([a,c])=>to(a+x0,c+y0)),q.map(([a,c])=>[o[0]+(e[0]-o[0])*(a/w-i),o[1]+(e[1]-o[1])*(c/h-j)]),dir);
    }
  };
  const wall=(f,pts,d,name,x0,y0)=>cover(pts,name,(s,y)=>W(f.at(s,typeof d==='function'?d(y):d),y),[f.n[0],0,f.n[1]],x0,y0);
  const box4=(l,r,y,Y)=>[[l,y],[r,y],[r,Y],[l,Y]];
  const flat=(pts,y,name,up=1)=>cover(pts,name,(a,b)=>W([a,b],typeof y==='function'?y([a,b]):y),[0,up,0]);
  // Box on a wall between depths d and D.
  const bar=(f,l,r,y,Y,d,D,c,top=c,under=c)=>{
    const out=[f.n[0],0,f.n[1]], side=[f.u[0],0,f.u[1]], P=(s,q,e)=>W(f.at(s,e),q);
    quad([P(l,y,D),P(l,Y,D),P(r,Y,D),P(r,y,D)],c,out);
    quad([P(l,Y,d),P(r,Y,d),P(r,Y,D),P(l,Y,D)],top,[0,1,0]); quad([P(l,y,d),P(r,y,d),P(r,y,D),P(l,y,D)],under,[0,-1,0]);
    quad([P(r,y,d),P(r,Y,d),P(r,Y,D),P(r,y,D)],c,side); quad([P(l,y,d),P(l,Y,d),P(l,Y,D),P(l,y,D)],c,side.map(v=>-v));
  };
  const block=(f,l,r,y,Y,d,D,c,top)=>{bar(f,l,r,y,Y,d,D,c,top);const P=(s,q)=>W(f.at(s,d),q);quad([P(l,y),P(l,Y),P(r,Y),P(r,y)],c,[-f.n[0],0,-f.n[1]]);};
  // Prism over a ground polygon, top heights per point.
  const prism=(pts,low,top,c,cap=c)=>{
    const m=[0,1].map(i=>pts.reduce((s,p)=>s+p[i],0)/pts.length), T=i=>typeof top==='number'?top:top[i%pts.length];
    pts.forEach((p,i)=>{const q=pts[(i+1)%pts.length],n=[q[1]-p[1],0,p[0]-q[0]],s=n[0]*(p[0]-m[0])+n[2]*(p[1]-m[1])>0?1:-1;
      const F=frame(p,[(q[0]-p[0])/hypot(q[0]-p[0],q[1]-p[1]),(q[1]-p[1])/hypot(q[0]-p[0],q[1]-p[1])]), L=hypot(q[0]-p[0],q[1]-p[1]);
      if(SIZE[c])cover([[0,low],[L,low],[L,T(i+1)],[0,T(i)]],c,(a,y)=>W(F.at(a),y),n.map(v=>v*s)); else quad([W(p,low),W(p,T(i)),W(q,T(i+1)),W(q,low)],c,n.map(v=>v*s));});
    if(cap)SIZE[cap]&&typeof top==='number'?flat(pts,top,cap):quad(pts.map((p,i)=>W(p,T(i))),cap,[0,1,0]);
  };

  // ---- Front block: a frame that leans out over the yard with an upright shaded wall inside.
  const SL=.75, SR=17.55, SI=18.05, BAY=(SI-SL)/12, RT=11.6, SILL=5.25, IN=-.72, f=BLOCK;
  const part=(l,r,y,Y)=>wall(f,box4(l,r,y,Y),lean,'panel',SL,SOFF-.14);
  part(0,SL,SOFF,TOP); part(SR,BW,SOFF,TOP); part(SL,SR,RT,TOP); part(SL,SR,SOFF,4.4);
  cover(box4(0,12*1.4,SILL-.02,RT),'blade',(s,y)=>W(f.at(SL+s*BAY/1.4,IN),y),[f.n[0],0,f.n[1]],0,SILL-.05);
  {
    const P=(s,y,d)=>W(f.at(s,d),y), r=[f.u[0],0,f.u[1]];
    // The right jamb is undercut: from the yard its inner face cannot be seen.
    for(const [s,e,d] of [[SL,SL,r],[SR,SI,r.map(v=>-v)]])quad([P(e,SILL,IN),P(e,RT,IN),P(s,RT,lean(RT)),P(s,SILL,lean(SILL))],'ochre',d);
    quad([P(SL,RT,IN),P(SI,RT,IN),P(SR,RT,lean(RT)),P(SL,RT,lean(RT))],'ochre2',[0,-1,0]);
    // Metal sill in front of a dark joint.
    quad([P(SL,4.4,lean(4.4)-.25),P(SR,4.4,lean(4.4)-.25),P(SR,4.55,lean(4.55)-.25),P(SL,4.55,lean(4.55)-.25)],'gap',[f.n[0],0,f.n[1]]);
    quad([P(SL,4.4,lean(4.4)-.25),P(SR,4.4,lean(4.4)-.25),P(SR,4.4,lean(4.4)),P(SL,4.4,lean(4.4))],'fascia',[0,1,0]);
    wall(f,box4(SL,SR,4.5,SILL),y=>lean(y)+.1,'strip',SL,4.5);
    quad([P(SL,SILL,IN),P(SI,SILL,IN),P(SR,SILL,lean(SILL)+.1),P(SL,SILL,lean(SILL)+.1)],'column',[0,1,0]);
    quad([P(SL,4.5,.05),P(SR,4.5,.05),P(SR,4.5,lean(4.5)+.1),P(SL,4.5,lean(4.5)+.1)],'gap',[0,-1,0]);
    for(const [s,d] of [[SL,-1],[SR,1]])quad([P(s,4.5,lean(4.5)-.2),P(s,SILL,lean(SILL)-.2),P(s,SILL,lean(SILL)+.1),P(s,4.5,lean(4.5)+.1)],'column',r.map(v=>v*d));
    // Slim posts of the shaded wall, and its rail.
    detail(()=>{for(let i=0;i<=12;i++)bar(f,SL+BAY*i-(i?.035:0),SL+BAY*i+(i<12?.035:0),SILL,RT,IN,IN+.09,'white');bar(f,SL,SI,7.88,8.2,IN,IN+.12,'white');});
  }
  // Sides and rear of the block. The right side runs into the wing.
  const right=frame(f.at(BW),[-f.n[0],-f.n[1]]), left=frame(f.at(0,-BD),f.n), rear=frame(f.at(BW,-BD),[-f.u[0],-f.u[1]]);
  wall(right,[[0,SOFF],[11.3,SOFF],[11.3,9.8],[-lean(9.8),9.8]],0,'panel',0,SOFF-.14);
  wall(right,[[-lean(9.8),9.8],[BD,9.8],[BD,TOP],[-LEAN,TOP]],0,'panel',0,SOFF-.14);
  wall(left,[[0,SOFF],[BD,SOFF],[BD+LEAN,TOP],[0,TOP]],0,'panel',BD,SOFF-.14);
  wall(rear,box4(0,BW,SOFF,TOP),0,'panel',0,SOFF-.14);
  // Under it: soffit with lamps, glass set back, upright panels on the flank.
  flat([f.at(0,0),f.at(BW,0),f.at(BW,-15.5),f.at(0,-15.5)],SOFF,'lamps',-1);
  wall(f,box4(.7,BW,0,SOFF),-4.8,'store',.7,0);
  wall(right,box4(4.8,15.6,0,SOFF+.15),0,'store',4.8,0);
  wall(left,box4(0,BD-9.4,-1,SOFF),-.7,'panel',BD,SOFF-.14);
  wall(left,box4(BD-9.4,BD-4.8,0,SOFF),-.7,'store',BD-9.4,0);
  quad([W(f.at(0,-BD),SOFF),W(f.at(.7,-BD),SOFF),W(f.at(.7,-15.4),SOFF),W(f.at(0,-15.4),SOFF)],'soff',[0,-1,0]);
  // Hoods of dark green metal over slit windows, as on the wing.
  const hood=(g,l,r,y,h=.36,out=.5)=>{
    bar(g,l,r,y,y+h,0,out,'hood','hoodlit','gap');
    quad([W(g.at(l,.03),y-.16),W(g.at(l,.03),y),W(g.at(r,.03),y),W(g.at(r,.03),y-.16)],'gap',[g.n[0],0,g.n[1]]);
    detail(()=>{for(let s=l;s<=r+.01;s+=(r-l)/max(1,round((r-l)/2.1)))bar(g,max(l,s-.03),min(r,s+.03),y,y+h,out,out+.03,'hoodlit');});
  };
  hood(left,BD-15,BD-4.2,10.1); hood(left,BD-26,BD-17.6,6.8);
  wall(left,box4(BD-15,BD-4.2,8.8,10.1),.02,'ribbon1',BD-15,8.8);

  // Roof of the block, its parapet and rail.
  const parapet=(p,q,h,drop=.55,t=.35)=>{ // p to q to the right as seen from outside, heights per end
    const L=hypot(q[0]-p[0],q[1]-p[1]), g=frame(p,[(q[0]-p[0])/L,(q[1]-p[1])/L]), [a,b]=h;
    quad([W(g.at(0),a),W(g.at(L),b),W(g.at(L,-t),b),W(g.at(0,-t),a)],'column',[0,1,0]);
    quad([W(g.at(0,-t),a-drop),W(g.at(0,-t),a),W(g.at(L,-t),b),W(g.at(L,-t),b-drop)],'fascia',[-g.n[0],0,-g.n[1]]);
    return g;
  };
  const TL=f.at(0,LEAN),TR=f.at(BW,LEAN),BR=f.at(BW,-BD),BL=f.at(0,-BD);
  // The front falls back below its edge, so the side parapets and the deck stop short of it.
  const TL2=f.at(0,LEAN-.15), TR2=f.at(BW,LEAN-.15);
  for(const [p,q] of [[TL,TR],[TR2,BR],[BR,BL],[BL,TL2]])parapet(p,q,[TOP,TOP]);
  flat([TL2,TR2,BR,BL],TOP-.5,'roof');
  const rail=(g,l,r,y,Y=y,h=1,d=-.6)=>detail(()=>{ // heights at both ends
    const n=max(1,round((r-l)/2)), at=s=>y+(Y-y)*(s-l)/(r-l);
    for(let i=0;i<=n;i++){const s=l+(r-l)*i/n;block(g,s-.025,s+.025,at(s)-.5,at(s)+h,d-.05,d,'steel');}
    for(const m of [h,h*.55])for(const [D,o] of [[d+.01,1],[d-.06,-1]])quad([W(g.at(l,D),y+m-.05),W(g.at(l,D),y+m),W(g.at(r,D),Y+m),W(g.at(r,D),Y+m-.05)],'steel',[g.n[0]*o,0,g.n[1]*o]);
    quad([W(g.at(l,d+.01),y+h),W(g.at(r,d+.01),Y+h),W(g.at(r,d-.06),Y+h),W(g.at(l,d-.06),y+h)],'steel',[0,1,0]);
  });
  rail(f,2.4,BW-1,TOP,TOP,.75,LEAN-1); rail(left,8,BD-1,TOP,TOP,.75,-1.2);

  // ---- The wing. Heights from the hall floor.
  const w=WING, up=6.35, over=7.65, b0=8.65, b1=9.55;
  const joint=(pts)=>wall(w,pts,0,'panel',0,.51);
  // Upper field above the pale band, cut at the breaks of the roof edge and of the band.
  const edge=s=>s<26.9?b1:s<35?b1+(10.7-b1)*(s-26.9)/8.1:10.7, cuts=[S0,4.2,18.6,26.9,35,S1];
  cuts.slice(1).forEach((b,i)=>{const a=cuts[i];joint([[a,edge(a)],[b,edge(b)],[b,H(b)],[a,H(a)]]);});
  // Pale band set back under a dark joint; the ochre field stands deeper.
  const IND=-.22, YEL=-1;
  wall(w,box4(S0,26.9,b0,b1),IND,'band',0,b0);
  wall(w,[[26.9,b0],[31.6,b0],[35,edge(35)-.01],[35,10.7],[26.9,b1]],IND,'band',0,b0);
  wall(w,[[31.6,b0],[35.8,10.15],[35.8,10.7],[35,10.7]],IND,'band',0,b0);
  wall(w,box4(35.8,S1+IND,10.15,10.7),IND,'band',0,b0);
  wall(w,[[31.6,b0],[S1-1.2,b0],[S1-1.2,10.15],[35.8,10.15]],YEL,'yellow',0,b0);
  const P=(s,y,d)=>W(w.at(s,d),y), down=[0,-1,0], upw=[0,1,0];
  const under=(a,b,ya,yb,d,D,c)=>quad([P(a,ya,d),P(b,yb,d),P(b,yb,D),P(a,ya,D)],c,[w.u[0]*(ya<yb?.4:0),-1,w.u[1]*(ya<yb?.4:0)]);
  for(const [a,b] of [[S0,26.9],[26.9,35],[35,S1]]){
    under(a,b,edge(a),edge(b),IND,0,'gap');
    quad([P(a,edge(a)-.09,IND+.02),P(b,edge(b)-.09,IND+.02),P(b,edge(b),IND+.02),P(a,edge(a),IND+.02)],'gap',[w.n[0],0,w.n[1]]);
  }
  under(31.6,35.8,b0,10.15,YEL,IND,'gap'); under(35.8,S1,10.15,10.15,YEL,IND,'gap');
  quad([P(S0,b0,IND),P(S1,b0,IND),P(S1,b0,0),P(S0,b0,0)],'column',upw); quad([P(31.6,b0,YEL),P(S1,b0,YEL),P(S1,b0,IND),P(31.6,b0,IND)],'column',upw);
  // Corner of the ochre recess at the far end, and the closing of the slots there.
  // Middle field with the ribbon of windows, then the lintel over the open entrance.
  const RB=20.6;
  joint(box4(S0,RB+.5,over,b0)); joint(box4(RB+.5,S1,5.15,b0)); joint(box4(S0,RB+.5,3.95,up)); joint(box4(RB,RB+.5,up,over));
  for(let s=RB,i=0;s>S0;s-=8.4,i++)wall(w,box4(max(S0,s-8.4),s,up,over),-.35,i===1?'ribbon1':'ribbon0',s-8.4,up);
  quad([P(S0,up,-.35),P(RB,up,-.35),P(RB,up,0),P(S0,up,0)],'sash',upw); under(S0,RB,over,over,-.35,0,'gap');
  quad([P(RB,up,-.35),P(RB,over,-.35),P(RB,over,0),P(RB,up,0)],'gap',[-w.u[0],0,-w.u[1]]);
  detail(()=>{for(let s=RB;s>S0;s-=1.05)bar(w,s-.06,s,up,over,-.35,-.24,'sash');bar(w,S0,RB,up+.42,up+.5,-.35,-.27,'sash');});
  hood(w,S0,RB+.6,over,.36,.65);
  hood(w,S0,2.2,4.75); hood(w,10.55,23.2,5.05); hood(w,14.7,29.4,11.6,.36); hood(w,41.5,S1,12.25,.36); hood(w,40,51.9,6.6);
  // The lintel drops to the ground beyond the recess.
  const GE=17, low=-2.5;
  joint([[GE,3.95],[GE,low],[S1*0+32.6,low],[32.6,3.95]]); joint(box4(RB+.5,32.6,3.95,5.15));
  joint(box4(32.6,S1,low,3.5));
  wall(w,box4(32.6,S1-.05,3.5,5.15),-.2,'band',0,3.5); under(32.6,S1,5.15,5.15,-.2,0,'gap');
  quad([P(32.6,5.05,-.18),P(S1,5.05,-.18),P(S1,5.15,-.18),P(32.6,5.15,-.18)],'gap',[w.n[0],0,w.n[1]]);
  quad([P(32.6,3.5,-.2),P(S1,3.5,-.2),P(S1,3.5,0),P(32.6,3.5,0)],'column',upw); quad([P(32.6,3.5,-.2),P(32.6,5.15,-.2),P(32.6,5.15,0),P(32.6,3.5,0)],'gap',[w.u[0],0,w.u[1]]);
  // Two service doors and a dark window near the upper car park.
  detail(()=>{wall(w,box4(21.6,26.9,.55,3),.02,'ribbon1',21.6,1.7);bar(w,21.5,27,3,3.1,0,.1,'hood');});
  // Entrance recess: soffit, glass, doors, round columns, small name.
  const inner=right.at(15.45), si=w.of(inner)[0];
  flat([w.at(S0,0),w.at(GE,0),w.at(GE,-NOTCH),inner],3.95,'lamps',-1);
  wall(w,box4(si,6.9,0,3.95),-NOTCH,'store',6.9,0); wall(w,box4(6.9,12.2,0,3.95),-NOTCH,'doors',6.9,0); wall(w,box4(12.2,GE,0,3.95),-NOTCH,'store',12.2,0);
  wall(frame(w.at(GE,0),[-w.n[0],-w.n[1]]),box4(0,NOTCH,-.3,3.95),0,'store',0,0);
  { // the recess ends in a wall that looks back at the doors
    const g=frame(w.at(GE,-NOTCH),w.n); wall({...g,n:[-w.u[0],-w.u[1]],at:(s,d=0)=>g.at(s,d)},box4(0,NOTCH,-.3,3.95),0,'store',0,0);
  }
  for(const s of [2.8,11.1]){
    const c=w.at(s,-.9), ring=Array.from({length:12},(_,i)=>[c[0]+.42*Math.cos(i*Math.PI/6),c[1]+.42*Math.sin(i*Math.PI/6)]);
    ring.forEach((p,i)=>{const q=ring[(i+1)%12];quad([W(p,-.3),W(p,3.96),W(q,3.96),W(q,-.3)],'column',[(p[0]+q[0])/2-c[0],0,(p[1]+q[1])/2-c[1]]);});
    detail(()=>{for(const y of [1.3,2.6])ring.forEach((p,i)=>{const q=ring[(i+1)%12],o=v=>[c[0]+(v[0]-c[0])*1.012,c[1]+(v[1]-c[1])*1.012];quad([W(o(p),y),W(o(p),y+.04),W(o(q),y+.04),W(o(q),y)],'fascia',[(p[0]+q[0])/2-c[0],0,(p[1]+q[1])/2-c[1]]);});});
  }
  bar(w,6.9,12.2,2.36,2.5,-NOTCH,-NOTCH+.25,'column');

  // Other sides of the wing. The hill hides their feet.
  const SE=w.at(S1), [NE,NW]=REAR, JB=f.at(0,-BD), sOf=p=>w.of(p)[0];
  const outer=(p,q,skin)=>{ // p to q to the right as seen
    const L=hypot(q[0]-p[0],q[1]-p[1]), g=frame(p,[(q[0]-p[0])/L,(q[1]-p[1])/L]), a=sOf(p), b=sOf(q);
    const br=[0,...[4.2,18.6].map(s=>(s-a)/(b-a)*L).filter(t=>t>.1&&t<L-.1).sort((m,n)=>m-n),L], h=t=>H(a+(b-a)*t/L);
    br.slice(1).forEach((t,i)=>{const t0=br[i];wall(g,[[t0,low],[t,low],[t,h(t)],[t0,h(t0)]],0,'panel',0,.51);parapet(g.at(t0),g.at(t),[h(t0),h(t)]);});
    skin?.(g,L); return g;
  };
  // The ochre slot turns the far corner for nine metres.
  outer(NW,JB);
  outer(NE,NW,(g,L)=>{hood(g,6,18,11.8);hood(g,26,34,10.9);wall(g,box4(22,38.8,6.9,8.2),.02,'ribbon1',22,6.9);hood(g,22,38.8,8.2);wall(g,box4(43.4,48.7,5.3,9.25),.02,'store',43.4,5.3);bar(g,43,49.1,8.9,9.1,0,1.4,'fascia');});
  {
    const L=hypot(NE[0]-SE[0],NE[1]-SE[1]), g=frame(SE,[(NE[0]-SE[0])/L,(NE[1]-SE[1])/L]), T=[H(sOf(SE)),H(sOf(NE))];
    wall(g,box4(0,L,low,b0),0,'panel',0,.51); wall(g,box4(9,L,b0,10.7),0,'panel',0,.51); wall(g,[[0,10.7],[L,10.7],[L,T[1]],[0,T[0]]],0,'panel',0,.51); parapet(SE,NE,T);
    wall(g,box4(-IND,9,10.15,10.7),IND,'band',0,b0);
    const K=w.at(S1-1.2,YEL), E=g.at(9,-1.2), l=hypot(E[0]-K[0],E[1]-K[1]), y=frame(K,[(E[0]-K[0])/l,(E[1]-K[1])/l]);
    wall(y,box4(0,l,b0,10.15),0,'yellow',0,b0);
    quad([K,w.at(S1,YEL),g.at(9),E].map(p=>W(p,b0)),'column',upw); quad([K,w.at(S1+IND,YEL),g.at(9,IND),E].map(p=>W(p,10.15)),'gap',down);
    quad([g.at(0),g.at(9),g.at(9,IND),g.at(0,IND)].map(p=>W(p,10.7)),'gap',down);
    quad([W(g.at(9),b0),W(g.at(9),10.7),W(E,10.7),W(E,b0)],'column',[-g.u[0],0,-g.u[1]]);
    hood(g,14,26,11.9); hood(g,3,20,6.6);
  }
  // Roof: the deck follows the edge line. Front parapet in three runs.
  for(const [a,b] of [[S0,4.2],[4.2,18.6],[18.6,S1]])parapet(w.at(a),w.at(b),[H(a),H(b)]);
  {
    const plan=[w.at(S0),SE,NE,NW,JB].map(p=>w.of(p));
    for(const [a,b] of [[-99,4.2],[4.2,18.6],[18.6,99]]){
      let p=cut(plan,-1,0,-a);p=cut(p,1,0,b);
      cover(p,'roof',(s,d)=>W(w.at(s,d),H(s)-.5),[0,1,0]);
    }
  }
  // Rows of solar panels: behind the low parapet and on the flat roof.
  const rows=(l,r,d,n,h,step=2.6)=>{for(let i=0;i<n;i++){
    const D=d-i*step, a=typeof l==='function'?l(D):l, y=s=>H(s)-.5+h; if(r-a<1.5)continue;
    cover([[a,0],[r,0],[r,2],[a,2]],'solar',(s,t)=>W(w.at(s,D-t*.9),y(s)+t*.38),[w.n[0],1.5,w.n[1]]);
    quad([W(w.at(a,D-1.82),y(a)-h),W(w.at(a,D-1.82),y(a)+.75),W(w.at(r,D-1.82),y(r)+.75),W(w.at(r,D-1.82),y(r)-h)],'steel',[-w.n[0],0,-w.n[1]]);
    if(i===0||h>.5)quad([W(w.at(a,D),y(a)-h),W(w.at(a,D),y(a)),W(w.at(r,D),y(r)),W(w.at(r,D),y(r)-h)],'steel',[w.n[0],0,w.n[1]]);
  }};
  rows(D=>w.of(right.at((-D+0)*1.148+11.8))[0],4.1,-1,3,.55,2.4); rows(38,S1-3,-13,6,.35);
  // Rooflights and a plant screen.
  for(const s of [24,29.5,35])prism(rect(w,s,s+3.6,-24,-19),12.8,14.55,'white','band');
  prism(rect(w,41,51,-37,-32.5),12.8,14.8,'fascia','roof');
  // Timber screen round the machines behind the peak, with a flue.
  {
    const a=15.7,b=27,T=14.85;
    const ring=[[a,-1.1],[b,-1.1],[b,-7],[a,-7]];
    ring.forEach((p,i)=>{const q=ring[(i+1)%4],A=w.at(...p),C=w.at(...q),L=hypot(C[0]-A[0],C[1]-A[1]),g=frame(A,[(C[0]-A[0])/L,(C[1]-A[1])/L]);
      wall(g,box4(0,L,12.7,T),0,'wood',0,12.7);wall({...frame(C,g.u.map(v=>-v)),at:(s,d=0)=>frame(C,g.u.map(v=>-v)).at(s,d-.1)},box4(0,L,12.7,T),0,'wood',0,12.7);});
    prism(rect(w,18.2,19,-1.7,-1.05),13,15.2,'post'); prism(rect(w,18.05,19.15,-1.85,-.9),15.35,15.45,'steel');
    prism(rect(w,20,24.5,-5.4,-3),12.9,14.5,'concdk');
  }
  rail(w,4.6,11.4,H(4.6),H(11.4),.7); rail(w,11.4,15.7,H(11.4)+.35,H(15.7)+.35,.8); rail(w,27.2,S1-1,H(27.2),H(S1-1),.75);

  // ---- Name on the frame, raised letters. The logo beside it is left out.
  const text=(glyphs,str,x0,y0,kk,step,weight,to,ink,tall=kk)=>{let u=0;for(const c of str){const [adv,lines]=Array.isArray(glyphs[c])?glyphs[c]:[step,glyphs[c]];
    if(lines)for(const line of lines.split('/'))for(const q of signStrips(line,weight))emit(q.map(([a,b])=>to(x0+(u+a)*kk,y0+(11+b)*tall)),uv(ink),[f.n[0],0,f.n[1]]);u+=adv;}};
  const onFrame=d=>(s,y)=>W(f.at(s,lean(y)+d),y);
  for(const [d,ink,t] of [[.03,'back',.95],[.16,'name',.85]]){
    text(HAN,'서울시립과학관',SL,12.42,.054,15,t,onFrame(d),ink,.072);
  }
  text(LAT,'SEOUL SCIENCE CENTER',SL,11.82,.0185,11,1,onFrame(.05),'name',.026);
  detail(()=>text(HAN,'서울시립과학관',8.4,2.62,.0235,15,.8,(s,y)=>W(w.at(s,-NOTCH+.06),y),'name'));

  // ---- Forecourt: terrace, steps, planters, stair to the upper garden, ramp and walls.
  const yardLow=-2.5;
  // The yard of grass blocks.
  for(const pts of [[[-15,5],[-5,5],[-5,32],[-15.5,30]],[[-5,5],[2.4,5],[2.4,27],[-5,32]],[[2.4,5],[11,5],[15,24],[7.2,26],[2.4,27]]])flat(pts.map(cam),YARD,'paver');
  // Pale paving between the yard and the steps.
  for(const pts of [[f.at(-6.6,3.95),f.at(6,3.95),cam([-5,32]),cam([-15.5,30])],[f.at(6,3.95),f.at(BW+1.5,3.95),cam([2.4,27]),cam([-5,32])]])flat(pts,YARD,'flag');
  // Terrace at hall level.
  flat([f.at(-6,-4),f.at(BW+2.5,-4.8),f.at(BW+2.5,0),f.at(5.4,0),f.at(5.4,5.5),f.at(-6,5.5)].filter((_,i)=>[0,1,2].includes(i)).concat([f.at(-6,0)]),0,'flag');
  flat(rect(f,-6,5.4,0,5.5),0,'flag');
  const tr=.17, go=.36;
  for(let i=0;i<5;i++){
    const y=-i*tr, d=5.5+i*go, Q=(s,h,e)=>W(f.at(s,e),h), out=[f.n[0],0,f.n[1]];
    quad([Q(-6,y-tr,d),Q(-6,y,d),Q(5.2,y,d),Q(5.2,y-tr,d)],'riser',out);
    if(i<4)quad([Q(-6,y-tr,d),Q(5.2,y-tr,d),Q(5.2,y-tr,d+go),Q(-6,y-tr,d+go)],'granite',upw);
  }
  const cheek=(l,r)=>{ // sloping granite beside the steps
    const q=[f.at(l,5.3),f.at(r,5.3),f.at(r,7.4),f.at(l,7.4)]; prism(q,yardLow,[.16,.16,-.62,-.62],'granite','concdk');
  };
  cheek(5.2,5.55); cheek(-6.35,-6);
  const handrail=s=>detail(()=>{
    const g=frame(f.at(s,7.3),[-f.n[0],-f.n[1]]);
    for(const h of [.45,.7,.95])for(const [D,o] of [[.025,1],[-.025,-1]])quad([W(g.at(0,D),-.68+h),W(g.at(0,D),-.64+h),W(g.at(2.1,D),.14+h),W(g.at(2.1,D),.1+h)],'steel',[g.n[0]*o,0,g.n[1]*o]);
    for(const t of [.05,1.05,2.05])block(g,t-.025,t+.025,-.7+.37*t,.31+.38*t,-.025,.025,'steel');
  });
  handrail(5.38); handrail(-6.18);
  prism(rect(f,-6.35,-6,-4,5.3),yardLow,.05,'granite');
  // Planter in front of the glass with red shrubs, and the low hedge at its foot.
  prism(rect(f,5.55,BW-.6,3.6,3.95),yardLow,.1,'granite'); prism(rect(f,BW-.6,BW-.25,-.4,3.95),yardLow,.1,'granite');
  const bush=(l,r,d,D,lo,hi,c)=>{ // one hedge with an uneven top
    const n=round((r-l)/.55), m=(d+D)/2, foot=hi>0?.25:.6;
    const prof=i=>{const h=(q)=>hash(i*3+q,round(D*7)), T=hi+(h(1)-.5)*.24, e=.1*h(2);return [[d+e,lo],[d+.12+e,hi-.22+.12*h(3)],[m+.2*(h(4)-.5),T],[D-.14-e,hi-.24+.14*h(5)],[D-e,lo]];};
    const [o,,e]=uv(c), P=(i,q)=>W(f.at(l+(r-l)*i/n,prof(i)[q][0]),prof(i)[q][1]);
    for(let i=0;i<n;i++)for(let q=0;q<4;q++){
      const x0=o[0]+(e[0]-o[0])*(i%3)/3,x1=x0+(e[0]-o[0])/3,y0=q===0||q===3?o[1]:e[1]+(o[1]-e[1])*.35,y1=q===0||q===3?e[1]:e[1];
      const a=q<2?[P(i,q),P(i+1,q),P(i+1,q+1),P(i,q+1)]:[P(i,q+1),P(i+1,q+1),P(i+1,q),P(i,q)];
      emit(a,[[x0,y0],[x1,y0],[x1,y1],[x0,y1]],[f.n[0]*(q<2?-1:1),1.2,f.n[1]*(q<2?-1:1)]);
    }
    for(const i of [0,n])emit([0,1,2,3,4].map(q=>P(i,q)),[[o[0],o[1]],[o[0],e[1]],[(o[0]+e[0])/2,e[1]],[e[0],e[1]],[e[0],o[1]]],[f.u[0]*(i?1:-1),0,f.u[1]*(i?1:-1)]);
  };
  flat(rect(f,5.55,BW-.6,0,3.6),.02,'box'); bush(5.7,BW-.7,2.1,3.5,0,.62,'red'); bush(5.7,BW-3,4.05,5.1,-1,-.32,'box');
  // Dark stair along the flank of the block up to the garden level.
  const RISE=3.4, N=20, D0=-.6, G=.36, D1=D0-N*G, SA=-3, SB=.55;
  for(let i=0;i<N;i++){
    const y=RISE*i/N, Y=RISE*(i+1)/N, d=D0-i*G, Q=(s,h,e)=>W(f.at(s,e),h);
    quad([Q(SA,y,d),Q(SA,Y,d),Q(SB,Y,d),Q(SB,y,d)],'navy',[f.n[0],0,f.n[1]]); quad([Q(SA,Y,d-G),Q(SB,Y,d-G),Q(SB,Y,d),Q(SA,Y,d)],'tread',upw);
  }
  prism([f.at(SA-.45,D1),f.at(SA,D1),f.at(SA,D0+.5),f.at(SA-.45,D0+.5)],yardLow,[RISE+1,RISE+1,1,1],'navy');
  prism([f.at(SB,D1),f.at(SB+.12,D1),f.at(SB+.12,D0),f.at(SB,D0)],yardLow,[RISE+.9,RISE+.9,.9,.9],'navy');
  prism(rect(f,SA-.45,.68,-21,D1),yardLow,RISE,'navy','flag');
  rail(frame(f.at(SA-.2,-21),f.n),0,21+D1,RISE+.3,RISE+.3,.8,0);
  // Slate wall that leans back and holds the garden.
  {
    const Q=(s,d,y)=>W(f.at(s,d),y), a=SA-.45, b=-17.5, out=[f.n[0],.4,f.n[1]], sl=t=>-4.2-1.9*t/3.7;
    cover([[b,-1.2],[a,-1.2],[a,3.7],[b+3.1,3.7]],'slab',(s,y)=>W(f.at(s,sl(y)),y),out);
    quad([Q(b+3.1,sl(3.7),3.7),Q(a,sl(3.7),3.7),Q(a,-7,3.7),Q(b+3.1,-7,3.7)],'concdk',upw); quad([Q(b,sl(-1.2),-1.2),Q(b+3.1,sl(3.7),3.7),Q(b+3.1,-7,3.7),Q(b,-7,-1.2)],'concdk',[-f.u[0],.8,-f.u[1]]);
    quad([Q(b,-7,-1.2),Q(b+3.1,-7,3.7),Q(a,-7,3.7),Q(a,-7,-1.2)],'concdk',[-f.n[0],0,-f.n[1]]);
  }
  // Ramp from the yard to the doors, its kerb and white wall.
  const RA=[cam([2.4,27]),cam([7.2,26])], RM=[cam([.1,43.5]),cam([5.1,45])], RZ=[w.at(-3.2,-.2),cam([4.1,54.4])];
  cover([RA[0],RA[1],RM[1],RM[0]],'flag',(a,b)=>{const t=min(1,max(0,((a-RA[0][0])*(RM[0][0]-RA[0][0])+(b-RA[0][1])*(RM[0][1]-RA[0][1]))/hypot(RM[0][0]-RA[0][0],RM[0][1]-RA[0][1])**2));return W([a,b],YARD+.02+(.78)*t);},[0,1,0]);
  flat([RM[0],RM[1],RZ[1],RZ[0]],.005,'flag'); flat([f.at(BW-.3,3.9),RM[0],RZ[1],inner],-.012,'flag'); flat([w.at(S0,0),RZ[0],RZ[1],w.at(GE,1),w.at(GE,-NOTCH),inner],0,'flag');
  const line=(p,q,t)=>{const L=hypot(q[0]-p[0],q[1]-p[1]),n=[(q[1]-p[1])/L*t,-(q[0]-p[0])/L*t];return [p,q,[q[0]+n[0],q[1]+n[1]],[p[0]+n[0],p[1]+n[1]]];};
  const W1=line(RA[1],RZ[1],-.3), W2=line(cam([10.9,50]),cam([17,27]),-.35), W3=line(cam([6.7,51.5]),cam([10.9,50]),-.3), KERB=line(RA[0],RM[0],.25);
  prism(W1,yardLow,[.28,1.12,1.12,.28],'conc'); prism(W2,yardLow,[1.15,.25,.25,1.15],'conc'); prism(W3,yardLow,1.75,'conc','navy');
  prism(KERB,yardLow,[-.62,.18,.18,-.62],'granite','concdk');

  const asset=await pack(k,png);
  const y=v=>fix(v+B), cw=p=>{const a=p.reduce((s,q,i)=>{const r=p[(i+1)%p.length];return s+q[0]*r[1]-r[0]*q[1];},0);return (a>0?p:[...p].reverse()).map(q=>q.map(fix));};
  const coll=[], add=(pts,l,h,more)=>coll.push({pts:cw(pts),low:y(l),h:y(h),...more});
  // Slopes begin with their high edge.
  const slope=(pts,h,drop,run)=>{let p=cw(pts);const i=p.findIndex((q,n)=>[pts[0],pts[1]].every(e=>[q,p[(n+1)%4]].some(o=>hypot(o[0]-e[0],o[1]-e[1])<.02)));p=[...p.slice(i),...p.slice(0,i)];coll.push({pts:p,low:y(-4),h:y(h),fall:[fix(drop),fix(run)]});};
  const body=[w.at(S0+.2),SE,NE,NW,JB];
  add(rect(f,0,BW,-BD,0),SOFF,TOP-.5); add(rect(f,0,BW,0,LEAN-.3),12,TOP-.5); add(rect(f,0,BW,0,.9),7.5,12);
  add([f.at(.7,-4.8),f.at(BW,-4.8),inner,f.at(BW,-BD),f.at(.7,-BD)],-4,SOFF+.1);
  // The wing in slices, so that its roof can be walked on.
  const plan=body.map(p=>w.of(p));
  for(const [a,b] of [[-99,4.2],[4.2,7.8],[7.8,11.4],[11.4,15],[15,18.6],[18.6,99]]){let p=cut(plan,-1,0,-a);p=cut(p,1,0,b);add(p.map(q=>w.at(...q)),3.95,(a<0?LOW:b>90?13.95:H((a+b)/2))-.5);}
  {let p=cut(plan,-1,0,-GE);add(p.map(q=>w.at(...q)),-4,4);p=cut(cut(plan,1,0,GE),0,1,-NOTCH);add(p.map(q=>w.at(...q)),-4,4);}
  add(rect(w,15.7,27,-7,-1.1),13,14.9);
  for(const s of [2.8,11.1])add(rect(w,s-.35,s+.35,-1.25,-.55),-.4,3.95);
  add(rect(f,-6,5.4,-4.8,5.5),-4,0); add([f.at(5.4,-4.8),f.at(BW,-4.8),f.at(BW,3.9),f.at(5.4,3.9)],-4,0); add([f.at(BW,-15.4),f.at(BW,3.9),RM[0],RM[1],RZ[1],w.at(GE,.8),w.at(GE,-NOTCH),inner].filter((_,i)=>i!==0),-4,0);
  slope([f.at(-6,5.4),f.at(5.2,5.4),f.at(5.2,7.3),f.at(-6,7.3)],.02,.85,1.9);
  slope([f.at(SA,D1),f.at(SB,D1),f.at(SB,D0+.2),f.at(SA,D0+.2)],RISE+.02,RISE,D0+.2-D1);
  add(rect(f,SA-.45,SA,D1,D0+.5),-4,2.4); add(rect(f,SA-.45,.68,-21,D1),-4,RISE); add(rect(f,-15.6,SA-.45,-7,-4.6),-4,3.4);
  slope([RM[0],RM[1],RA[1],RA[0]],.02,.82,hypot(RM[0][0]-RA[0][0],RM[0][1]-RA[0][1]));
  add(W1,-4,.75); add(W2,-4,.8); add(W3,-4,1.75);
  const grey=0x6b6c68, pale=0xa59f96, deck=0x7d7e79;
  const far=[farBlock(rect(f,0,BW,-BD,LEAN*.5),y(TOP),grey),farBlock([w.at(18.6,-39),w.at(S1,-39),w.at(S1,0),w.at(18.6,0)],y(13.8),grey),farBlock([w.at(2,-37),w.at(18.6,-37),w.at(18.6,0),w.at(2,0)],y(12),deck),
    farBlock(rect(f,1.4,BW-1.4,LEAN*.5,LEAN*.5+.35),y(11.6),pale,y(5.2))];
  return {asset,coll,far};
}
