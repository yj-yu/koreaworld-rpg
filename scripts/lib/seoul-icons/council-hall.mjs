// Seoul Metropolitan Council main building, Taepyeong-ro. Built in 1935 as a
// public hall, later the National Assembly.
// Sources: OpenStreetMap building parts (plan and heights) and two photographs,
// from the north-east and the south-east.
// Estimates: the west and north sides, the window sizes, the slope of the roofs
// and the lit rooms. The emblem on the tower is left out.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { signStrips } from '../sign-strokes.mjs';
import { farBlock, fix } from './shared.mjs';

const {floor,min,round}=Math;
// Metres east and south of the point where the plan was measured.
const O=[-119.1,-109.8], C=[4,-6];
// Rectangle, clockwise from the north-east corner: sides east, south, west, north.
const rect=(w,n,e,s)=>[[e,n],[e,s],[w,s],[w,n]];
const HALL=rect(-28.4,-12.5,16.2,11), WING=rect(-.1,-47.5,16.2,-12.5), PORTICO=rect(12,-12.4,17.7,8.4), TOWER=rect(10.9,8.4,17.5,15.2);

export function place(heightAt) {
  const x=O[0]+C[0], z=O[1]+C[1], g=heightAt(x,z), at=pts=>pts.map(([a,b])=>[fix(a+O[0]),fix(b+O[1])]);
  return {
    id:'council-hall',near:900,name:'서울특별시의회 본관',english:'Seoul Metropolitan Council',gu:'중구',x,z,h:46.6,r:48,
    base:fix(heightAt(O[0]+17,O[1])-g),
    tile:'-1_-1',
    parcels:[{index:72,was:12,h:19,tint:[196,194,186],at:[-124.08,-113.81],
      key:'c2db5bcd266830a6ea6bc21e6c91c64ac4c6ee252c1c8746449197b88ec5f8ed',
      pts:at([[-28,-12.1],[.3,-12.1],[.3,-47.1],[15.8,-47.1],[15.8,10.6],[-28,10.6]].reverse())}],
    // The south-west block was a lot of its own.
    hidden:[{index:71,key:'43634207698292cff5048d649e96fe22a02816389a61017a7cf55fe79cb6c458'}],
    pins:[{x:fix(O[0]+14.2),z:fix(O[1]+11.8),h:47,name:'서울특별시의회',english:'Seoul Metropolitan Council'}],
  };
}

const glyphs={
  서:'41 17/41 77/d0 db/94 d4',울:'50 70 81 82 73 53 42 41 50/05 c5/65 67/18 a8 aa 1a 1c ac',특:'a1 21 26 a6/24 a4/08 c8/2a aa ac',
  별:'11 16 66 61/13 63/b0 b6/82 b2/84 b4/28 b8 ba 2a 2c bc',시:'41 17/41 77/c0 cb',의:'31 51 62 64 55 35 24 22 31/09 89/c0 cb',
  회:'21 61/03 83/34 54 65 66 57 37 26 25 34/47 4a/0a 8a/c0 cb',
};

export async function build(site) {
  const k=kit(site,[['wall',[205,199,185]],['trim',[213,207,194]],['shade',[160,158,150]],['sign',[22,104,95],[14,40,37]],['gold',[196,158,82],[214,176,100]],['black',[34,34,36]],['pipe',[150,147,139]],['step',[158,155,148]],['iron',[74,76,78]]],.8,512);
  const {cell,uv,png,strip,roof,face,put,box,detail}=k, {x,z,base:B}=site;
  const W=([a,b])=>[a+O[0],b+O[1]];
  const sides=ring=>ring.map((p,i)=>strip(W(p),W(ring[(i+1)%ring.length])));

  // Painted plaster, 8 by 8 m: rain streaks and faint patches, no joints.
  cell('plaster',0,0,204,204,(u,v,i,j)=>{
    const s=hash(i>>1,7)*.022+hash(i>>4,9)*.02, patch=.018*hash(i>>5,j>>5);
    return pair([207,201,187].map(c=>c*(.955+s+patch+.012*hash(i,j))),[4,4,4]);
  });
  // Tall windows, two casements over a fixed pane.
  for(let n=0;n<4;n++)cell('win'+n,208+n*46,0,44,104,(u,v,i,j)=>{
    if(i<2||i>37||j<2||j>97||i===19||i===20||j===32||j===33)return pair([96,98,96],[9,9,8]);
    const blind=hash(n,i>19?2:5)>.45?.2+.4*hash(n,i>19?3:6):0;
    let day=mix([74,86,92],[36,44,50],v); if(v<blind)day=mix(day,[176,174,164],.55);
    return pair(day,n===1?mix([214,196,152],[136,118,84],v):n===3&&i>19?[96,86,64]:[8,10,13]);
  });
  // Broad windows of the stairs and the back.
  for(let n=0;n<2;n++)cell('wide'+n,208+n*74,108,72,72,(u,v,i,j)=>{
    if(i%22<2||j<2||j>65||j===20||j===21)return pair([104,106,104],[9,9,8]);
    return pair(mix([80,94,100],[38,48,54],v),n?mix([206,190,148],[126,110,80],v):[8,10,13]);
  });
  // Dark strip between the fins of the tower, 4.1 m high.
  cell('slot',360,108,24,100,(u,v,i,j)=>pair(j<3||j===48?[78,80,80]:i<2||i>17?[62,64,64]:mix([44,52,56],[30,36,40],v),[5,6,7]));
  cell('brick',0,208,124,104,(u,v,i,j)=>{ // red-brown tiles of the foot, 4 by 3 m
    const row=j>>2, c=(i+(row%2)*4)>>3;
    return pair([114,81,69].map(q=>q*((j%4===3||(i+(row%2)*4)%8===7?.84:.94)+.12*hash(c,row))),[4,3,3]);
  });
  // Raised blocks under the cap of the tower, 6 by 2.5 m.
  cell('relief',128,208,124,52,(u,v,i,j)=>{
    const row=floor(j/8), a=(i+(row%2)*9+floor(hash(row,3)*6))%18, up=hash(floor((i+(row%2)*9)/18),row)>.3;
    return pair([204,201,191].map(q=>q*(up&&(j%8===7||a===17)?.7:up&&j%8===0?1.05:.96)),[4,4,4]);
  });
  cell('roof',128,264,124,60,(u,v,i,j)=>pair([128,130,124].map(q=>q*(i%12===0?.82:.95+.07*hash(i>>2,j>>3))),[3,3,4]));
  cell('metal',256,212,124,60,(u,v,i,j)=>pair([146,158,150].map(q=>q*(i%10===0?.8:.97+.04*hash(floor(i/10),2))),[3,4,4]));
  cell('door',256,276,124,64,(u,v,i,j)=>pair(i%24<2||j<2||j===16?[70,70,68]:mix([66,80,84],[34,42,46],v),i%24<2||j<2?[14,12,9]:mix([224,204,158],[150,130,94],v)));

  // Plaster in the grid of the drawing, so that neighbours match.
  const plaster=(s,l,r,y,Y,d=0)=>{
    for(let a=l;a<r-.01;){const e=min(r,(floor(a/8+1e-6)+1)*8);
      for(let b=y;b<Y-.01;){const t=min(Y,(floor(b/8+1e-6)+1)*8), u=floor(a/8+1e-6)*8, v=floor(b/8+1e-6)*8;
        put(s,a,e,B+b,B+t,d,'plaster',(a-u)/8,(e-u)/8,(b-v)/8,(t-v)/8); b=t;}
      a=e;}
  };
  // A wall with openings [left, right, foot, head, drawing, depth, sill].
  const wall=(s,l,r,y,Y,holes=[],d=0)=>{
    const cols=new Map();
    for(const h of holes){const key=h[0]+'_'+h[1];if(!cols.has(key))cols.set(key,[]);cols.get(key).push(h);}
    let at=l;
    for(const list of [...cols.values()].sort((a,b)=>a[0][0]-b[0][0])){
      const [a,b]=list[0];
      if(a>at+.01)plaster(s,at,a,y,Y,d);
      let low=y;
      for(const [,,f,h,name,deep=.38,sill] of list.sort((p,q)=>p[2]-q[2])){
        if(f>low+.01)plaster(s,a,b,low,f,d);
        put(s,a,b,B+f,B+h,d-deep,name);
        s.end(a,B+f,B+h,d,d-deep,uv('wall')); s.end(b,B+f,B+h,d-deep,d,uv('wall'));
        s.cap(a,b,B+h,d,d-deep,uv('shade')); s.cap(a,b,B+f,d-deep,d,uv('trim'));
        if(sill)detail(()=>box(s,a-.12,b+.12,B+f-.22,B+f,d,d+.14,'trim'));
        low=h;
      }
      if(Y>low+.01)plaster(s,a,b,low,Y,d);
      at=b;
    }
    if(r>at+.01)plaster(s,at,r,y,Y,d);
  };
  const foot=(s,l,r,d=0)=>s.surface(l,r,B-5,B+.02,d,uv('shade'));
  const glass=(q,j)=>'win'+floor(hash(q*3+1,j+5)*4);
  // Openings in even bays from l to r.
  const rows=(l,r,n,w,list,sill=true,seed=0)=>Array.from({length:n},(_,i)=>{
    const c=l+(r-l)*(i+.5)/n;
    return list.map(([f,h],j)=>[c-w/2,c+w/2,f,h,glass(i+seed,j),.38,sill]);
  }).flat();
  const cornice=(s,l,r,y,h=.55,d=.45)=>{box(s,l,r,B+y-h,B+y,0,d,'trim');detail(()=>box(s,l,r,B+y-h-.18,B+y-h,0,d*.45,'trim'));};
  const flat=(ring,y,name='roof')=>{ // tiled only by its bounds, all these roofs are near square
    const q=ring.map(W), u=uv(name); face([q[3],q[2],q[1],q[0]].map(([a,b])=>[a,B+y,b]),u);
  };
  const parapet=(s,l,r,y,h=.6)=>{ // the inner face and the top of a low wall
    s.cap(l,r,B+y+h,-.3,0,uv('trim'));
    s.surface(l,r,B+y,B+y+h,0,uv('wall'));
  };
  const pipe=(s,m,y,Y)=>detail(()=>{box(s,m-.07,m+.07,B+y,B+Y,.05,.19,'pipe');box(s,m-.16,m+.16,B+Y-.35,B+Y,.03,.28,'pipe');});

  // North wing on the street: ten bays, three storeys, over the red foot.
  const LEVELS=[[3.35,6.3],[8,11.1],[12.7,16.9]];
  {
    const [e,,w,n]=sides(WING), l=e.length;   // east runs from north to south
    const bays=rows(3.3,34.6,10,1.3,LEVELS), narrow=LEVELS.map(([f,h],j)=>[1.2,1.95,f,j===2?15.6:h-.3,glass(40,j),.38,false]);
    // One bay near the north end has small openings on the ground floor.
    const odd=bays.findIndex(h=>h[0]>6&&h[2]===3.35); bays[odd]=[bays[odd][0],bays[odd][1],4.1,5.5,'win0',.38,false];
    wall(e,0,l,0,19.9,[...narrow,...bays]); foot(e,0,l);
    cornice(e,2.7,l,20.05); e.cap(0,2.7,B+19.9,-.5,0,uv('trim'));
    // The foot stands out, with small windows to the basement.
    for(let a=2.7;a<l-.1;a+=4){const b=min(l,a+4);put(e,a,b,B,B+2.75,.28,'brick',0,(b-a)/4,0,.92);}
    foot(e,2.7,l,.28); e.cap(2.7,l,B+2.75,0,.28,uv('trim')); e.end(2.7,B-5,B+2.75,.28,0,uv('shade'));
    for(let q=0;q<10;q++){const c=3.3+3.13*(q+.5);if(q%5!==2)box(e,c-.62,c+.62,B+.85,B+1.75,.28,.3,'black');
      if(q%5!==2)detail(()=>{for(let m=-.45;m<.5;m+=.3)box(e,c+m-.02,c+m+.02,B+.85,B+1.75,.3,.33,'iron');});}
    for(const m of [2.35,14.25,20.5,33.2])pipe(e,m,2.8,19.4);
    detail(()=>box(e,.5,2,B+.02,B+2.2,-.02,.03,'iron'));
    wall(n,0,n.length,0,19.9,[[5,16.9],[9.3,11.4],[13.7,15.9]].slice(0,0).concat([[4.6,6.9],[9.2,11.4],[13.9,16]].flatMap(([f,h],j)=>[[3,5.1,f,h,'wide'+j%2,.35],[8.6,10.7,f,h,'wide'+(j+1)%2,.35]])));
    foot(n,0,n.length);
    wall(w,0,w.length,0,19.9,rows(1.2,33.8,10,1.3,LEVELS,false,60)); foot(w,0,w.length);
    cornice(w,0,w.length,20.05,.45,.25);
    // Low metal roof with its ridge along the wing.
    const roofs=(a,b,z0,z1,y,Y,name,ends='wall')=>{const m=(a+b)/2, P=(p,h,q)=>{const [i,j]=W([p,q]);return [i,B+h,j];}, u=uv(name);
      const n=Math.ceil((z1-z0)/14);
      for(let i=0;i<n;i++){const c=z0+(z1-z0)*i/n,e=z0+(z1-z0)*(i+1)/n;
        face([P(a,y,c),P(a,y,e),P(m,Y,e),P(m,Y,c)],[u[0],u[3],u[2],u[1]]); face([P(b,y,e),P(b,y,c),P(m,Y,c),P(m,Y,e)],[u[0],u[3],u[2],u[1]]);}
      face([P(b,y,z0),P(a,y,z0),P(m,Y,z0)],uv(ends).slice(0,3)); face([P(a,y,z1),P(b,y,z1),P(m,Y,z1)],uv(ends).slice(0,3));};
    roofs(-.1,16.2,-47.5,-12.5,19.9,21.3,'metal');

    // Main hall: plain sides, a raised gabled roof over the chamber.
    const [E,S,Wt,N]=sides(HALL);
    // Above the portico the wall stands back, with a cornice of two steps.
    plaster(E,0,20.9,17,19.4); box(E,0,20.9,B+19.4,B+20,-.1,.5,'trim'); box(E,0,20.9,B+20,B+20.45,-.4,.2,'metal');
    foot(E,20.9,E.length); plaster(E,20.9,E.length,0,20);
    wall(S,0,S.length,0,20,[[7,11.5],[13.4,17]].flatMap(([f,h],j)=>rows(12,43,8,1.5,[[f,h]],true,j*9+80))); foot(S,0,S.length);
    wall(Wt,0,Wt.length,0,20,rows(1.5,22,6,1.5,[[2.2,5.2],[7.4,10.6],[12.8,16.6]],true,30)); foot(Wt,0,Wt.length);
    wall(N,0,28.3,0,20,rows(1,27.5,8,1.5,[[2.2,5.2],[7.4,10.6],[12.8,16.6]],true,50)); foot(N,0,28.3);
    for(const s of [S,Wt,N])parapet(s,0,s===N?28.3:s.length,20,.5);
    flat(rect(-28.4,-12.5,16.2,11),20);
    {const [a,b,c,d]=sides(rect(-16.7,-12.2,4.8,10.8));for(const s of [a,b,c,d])s.surface(0,s.length,B+20,B+21.4,0,uv('wall'));
      roofs(-17.1,5.2,-12.4,11,21.4,24,'metal');}
  }

  // Portico: four tall dark slots between piers, under a moulded lintel.
  {
    const [e,s,,n]=sides(PORTICO), l=e.length, H=17.2;
    const holes=[0,1,2,3].map(i=>{const c=l-5.4-i*2.45;return [c-.55,c+.55,3,15.4];});
    // Slots are drawn in storeys, so they are filled here.
    const cuts=holes.map(h=>[h[0],h[1]]).sort((a,b)=>a[0]-b[0]); let at=0;
    for(const [a,b] of cuts){
      plaster(e,at,a,0,H); plaster(e,a,b,0,3); plaster(e,a,b,15.4,H);
      for(let q=0;q<3;q++)put(e,a,b,B+3+q*12.4/3,B+3+(q+1)*12.4/3,-.42,'slot');
      e.end(a,B+3,B+15.4,0,-.42,uv('shade')); e.end(b,B+3,B+15.4,-.42,0,uv('wall'));
      e.cap(a,b,B+15.4,0,-.42,uv('shade')); e.cap(a,b,B+3,-.42,0,uv('trim'));
      at=b;
    }
    plaster(e,at,l,0,H); foot(e,0,l);
    plaster(n,n.length-1.6,n.length,0,H); foot(n,n.length-1.6,n.length);
    plaster(s,0,.25,0,H);
    // Lintel over the slots in two steps, then the coping of the whole block.
    const [L,R]=[cuts[0][0]-.8,cuts[3][1]+.8];
    box(e,L,R,B+15.55,B+16.5,0,.32,'trim'); box(e,L-.3,R+.3,B+16.5,B+17.05,0,.62,'trim');
    box(e,0,l,B+17,B+17.45,-1.6,.18,'trim'); box(n,n.length-1.6,n.length,B+17,B+17.45,0,.18,'trim');
    // Fins between the slots.
    for(let i=0;i<3;i++){const c=(cuts[i][1]+cuts[i+1][0])/2;box(e,c-.4,c+.4,B+3,B+15.55,0,.14,'trim');}
    for(let a=0;a<l-.1;a+=4){const b=min(l,a+4);put(e,a,b,B,B+2.5,.28,'brick',0,(b-a)/4,0,.83);}
    foot(e,0,l,.28); e.cap(0,l,B+2.5,0,.28,uv('trim')); put(n,n.length-1.6,n.length+.28,B,B+2.5,.05,'brick',0,.47,0,.83);
  }

  // Tower: two dark strips and three fins on every side.
  {
    const S=sides(TOWER), H=43.6;
    S.forEach((s,i)=>{
      const l=s.length, m=i===0?l*.52:i===1?l*.5:l/2, low=[2.6,2.6,20,21][i], g=[m-1.05,m-.24,m+.24,m+1.05];
      const from=i===3?19.5:0;
      plaster(s,0,g[0],from,H); plaster(s,g[3],l,from,H); if(!i||i===1||i===2)foot(s,0,l);
      for(const [a,b] of [[g[0],g[1]],[g[2],g[3]]]){
        if(low>from)plaster(s,a,b,from,low); plaster(s,a,b,42.7,H);
        const n=round((42.7-low)/4.1), h=(42.7-low)/n;
        for(let q=0;q<n;q++)put(s,a,b,B+low+q*h,B+low+(q+1)*h,-.3,'slot');
        s.end(a,B+low,B+42.7,0,-.3,uv('shade')); s.end(b,B+low,B+42.7,-.3,0,uv('wall'));
        s.cap(a,b,B+42.7,0,-.3,uv('shade')); s.cap(a,b,B+low,-.3,0,uv('trim'));
      }
      plaster(s,g[1],g[2],from,H);
      for(const c of [g[0]-.32,m,g[3]+.32])box(s,c-.15,c+.15,B+low,B+42.7,0,.12,'trim');
      // Small lintel that stands out over the strips.
      box(s,g[0]-.42,g[3]+.75,B+42.7,B+43.35,0,.5,'trim'); box(s,g[0]-.6,g[3]+.6,B+43.35,B+44.1,-.5,.28,'trim');
      if(i<2){for(let a=-.26;a<l+.2;a+=4){const b=min(l+.26,a+4);put(s,a,b,B,B+2.2,.26,'brick',0,(b-a)/4,0,.73);} foot(s,0,l,.26);s.cap(0,l,B+2.2,0,.26,uv('trim'));
        s.end(0,B-5,B+2.2,.26,0,uv('shade'));s.end(l,B-5,B+2.2,0,.26,uv('shade'));}
    });
    flat(TOWER,H,'plaster');
    const crown=rect(11.35,8.85,17.05,14.75);
    sides(crown).forEach(s=>{put(s,0,s.length,B+H,B+46,0,'relief',.02,.02+s.length/6.2);});
    const cap=rect(11.05,8.55,17.35,15.05);
    sides(cap).forEach(s=>{s.surface(0,s.length,B+46,B+46.6,0,uv('trim'));s.cap(0,s.length,B+46,0,-.35,uv('shade'));});
    flat(cap,46.6,'plaster');
    detail(()=>{const [m]=sides(rect(15.9,9.6,15.98,9.68));for(const s of sides(rect(15.9,9.6,15.98,9.68)))s.surface(0,s.length,B+46.6,B+51.5,0,uv('iron'));});
    // Raised letters on the south and north sides, beside the street corner.
    const size=.088;
    for(const [s,mid] of [[S[1],1.2],[S[3],S[3].length-1.2]])[...'서울특별시의회'].forEach((c,q)=>{
      const top=39.7-q*1.83;
      for(const [d,name] of [[.07,'shade'],[.2,'sign']])for(const line of glyphs[c].split('/'))for(const f of signStrips(line,.78))
        face(f.map(([a,b])=>s.p(mid-(a-6.7)*size,B+top+b*size,d)),uv(name));
    });
  }

  // Link and low part on the south side.
  {
    const [e,s,w]=sides(rect(-6.8,11,10.9,15.4)); void e;
    wall(s,0,s.length,0,16,rows(6,17,4,1.4,[[7.6,10.6],[12,14.8]],true,90)); foot(s,0,s.length); parapet(s,0,s.length,16,.4);
    plaster(w,0,w.length,11.5,16); s.cap(0,s.length,B+16,-4.4,0,uv('roof').map((q,i,a)=>[a[0],a[3],a[2],a[1]][i]));
    const low=sides(rect(-24.3,11,-6.8,17)); plaster(low[2],0,6,0,12); foot(low[2],0,6);
    flat(rect(-24.3,11,-6.8,17),12);
  }
  // Stairs behind the tower, with one broad window on each floor.
  {
    const ring=rect(-.7,15.3,5,23.4), [e,s,w,n]=sides(ring);
    wall(e,0,e.length,0,16.4,[[3,5.6,6.4,9.4,'wide1',.4],[3,5.6,11.2,13.3,'wide0',.4]]); wall(s,0,s.length,0,16.4,[[1.5,4,9.2,12,'wide0',.35]]);
    for(const q of [e,s]){foot(q,0,q.length);box(q,0,q.length,B+14,B+14.45,0,.4,'trim');box(q,0,q.length,B+16.4,B+16.9,-.4,.4,'trim');}
    plaster(w,0,w.length,11,16.9); plaster(n,0,n.length,16,16.9); flat(ring,16.5);
  }
  // South-west block: small paired windows, a ledge and a lower attic.
  {
    const ring=[[-.5,23.4],[-.5,35.3],[-7.3,35.4],[-24.3,22.4],[-24.3,17],[-.5,17]], S=sides(ring);
    S.forEach((s,i)=>{
      const l=s.length;
      if(i===5){plaster(s,0,l,11,14.6);return;}
      const n=[3,2,6,1][i], holes=i<4?rows(i?l*.08:1.2,i===0?l-3.4:l*.92,n,1.05,[[2.2,4],[6,7.9],[10.1,12]],true,i*7+100):[];
      wall(s,0,l,0,14.1,holes); foot(s,0,l);
      box(s,-.35,l+.35,B+14.1,B+14.6,-.5,.35,'trim');
    });
    const inner=[[-1.1,23.6],[-1.1,34.7],[-7.1,34.8],[-23.7,22.1],[-23.7,17.6],[-1.1,17.6]];
    sides(inner).forEach((s,i)=>{
      const l=s.length;
      wall(s,0,l,14.4,16.9,i<4?rows(l*.1,l*.9,[2,2,4,1][i],.8,[[15.1,16]],false,i+130):[]);
      box(s,-.3,l+.3,B+16.9,B+17.35,-.5,.3,'trim');
    });
    roof(inner.map(W),B+17,uv('metal').slice(0,3));
  }
  // Entrance: broad steps, dark glass and a black canopy with the name in gold.
  {
    const [,s0]=sides(rect(4.9,11,11.4,15.45)); put(s0,0,6.4,B+1.5,B+4.5,.02,'door',0,1);
    const [e0]=sides(rect(3,15.3,5.05,20.7)); put(e0,.1,5.3,B+1.5,B+4.5,.02,'door',0,.9);
    const slab=rect(5,15.2,11.4,20.7), S=sides(slab);
    S.slice(0,2).forEach(s=>s.surface(0,s.length,B+4.5,B+6,0,uv('black')));
    face([slab[0],slab[1],slab[2],slab[3]].map(W).map(([a,b])=>[a,B+4.5,b]),uv('light')); flat(slab,6,'roof');
    const size=.05, text=[...'서울특별시의회'];
    for(const s of S.slice(0,2)){const w=text.length*.74;text.forEach((c,q)=>{for(const line of glyphs[c].split('/'))for(const f of signStrips(line,.72))
      face(f.map(([a,b])=>s.p(s.length/2+w/2-q*.74-a*size,B+5.62+b*size,.03)),uv('gold'));});}
    for(const [a,b] of [[11.1,20.4],[11.1,15.6]]){for(const s of sides(rect(a-.14,b-.14,a+.14,b+.14)))s.surface(0,s.length,B+1.4,B+4.5,0,uv('iron'));}
    for(let q=0;q<9;q++){const y=1.5-q/6, r=rect(4.9,15.2,11.6+q*.32,21.3+q*.32), T=sides(r);
      for(const s of T.slice(0,2)){s.surface(0,s.length,B+y-(q===8?4:1/6),B+y,0,uv('step'));s.cap(0,s.length,B+y,q?-.32:-5.9,0,uv(q%2?'step':'pale'));}
    }
    // Three flag poles beside the steps, without flags.
    for(const m of [24.6,26.2,27.8])for(const s of sides(rect(6.4,m,6.52,m+.12)))s.surface(0,s.length,B-.5,B+11.5,0,uv('light'));
  }

  const asset=await pack(k,png), S=[O[0]-x,O[1]-z], local=pts=>pts.map(([a,b])=>[a+S[0],b+S[1]]);
  const body=(ring,h,low=-5)=>({pts:local(ring),low:low===-5?B-5:low,h:B+h});
  const coll=[body(HALL,20),body(WING,20),body(PORTICO,17.4),body(TOWER,46.6),body(rect(-24.3,11,10.9,17),12),
    body([[5,15.4],[5,23.4],[-.5,23.4],[-.5,35.3],[-7.3,35.4],[-24.3,22.4],[-24.3,17],[-24.3,15.4]],16.9)];

  const white=0xc6c3b8, far=[farBlock(local(rect(-28.4,-12.5,16.2,11)),20.5,white),farBlock(local(WING),20.3,white),farBlock(local(TOWER),46.6,0xcfccc1),farBlock(local(rect(-21,17,2,31)),16.5,white)];
  return {asset,coll,far};
}
