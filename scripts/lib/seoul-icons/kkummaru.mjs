// Kkummaru in Seoul Children's Grand Park: the golf clubhouse of 1970 by the
// architect Na Sang-jin, opened up again in 2011 by Cho Sung-yong and Choi Choon.
// Sources: OpenStreetMap way 629022590 (plan: a bar of 51 by 17.5 m over two low
// bars), two aerial photographs of 1973 and 2021 that show the south-west side and
// the north-west end (two deep bands with a dark strip between them, four pairs of
// piers that rise over the roof, round drums, solar panels, ivy) and published
// notes: hall of 18 by 50 m carried by four pairs of piers, precast and
// bush-hammered concrete, brick infill, a red-brick office as a house in the
// house, picnic garden under open beams, rust-red steel, trees through the lattice.
// Heights were measured in the photographs, to about 1 m.
// Estimates, as no photograph at eye level could be opened: everything under the
// slabs (brick house, glass, stair, lift), the walls of the picnic garden, the
// north-east side, the lettering and the lit rooms. The real garden on the
// south-west lies lower than the ground of the elevation grid.
import { ShapeUtils, Vector2 } from 'three';
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { signStrips } from '../sign-strokes.mjs';
import { farBlock, fix } from './shared.mjs';

const {floor,min,max,cos,sin,hypot,round,PI,ceil}=Math;
// s runs along the bar to the south-east, t across it to the north-east, metres.
const O=[8905.2,1893.5], D=[.691,.723], E=[.723,-.691];
const at=([s,t])=>[O[0]+D[0]*s+E[0]*t,O[1]+D[1]*s+E[1]*t];
const AT=at([30,12]).map(fix), GROUND=30.55;
const rect=(s,t,S,T)=>[[s,t],[s,T],[S,T],[S,t]];   // clockwise on a map; sides NW, NE, SE, SW
const round_=(c,r,n,turn=0)=>Array.from({length:n},(_,i)=>{const a=turn-i*2*PI/n;return [c[0]+r*cos(a),c[1]+r*sin(a)];});

const HALL=rect(2.5,0,49,17.5), DECK=rect(0,0,51,17.5), SOUTH=rect(51,1.4,82,11.8), MID=rect(51,11.8,63.5,19.8), LINK=rect(33.5,17.5,51,19.8);
const PATIO=rect(33.5,19.8,81.6,28.6), BASE=rect(1,.6,51,19.8), TERRACE=rect(11,-8.6,40,.6);
const DRUM=[30,-10.4], TOWER=[23,21.6], TUB=[29.4,26];
const LOW=[4,6.1], HIGH=[7.9,10], TOP=12.7, PIERS=[8,45.5];
// Brick house, with a round west corner.
const HOUSE=[[8.6,3.4],[7.1,3.9],[6.1,4.9],[5.6,6.4],[5.6,14.4],[18.6,14.4],[18.6,3.4]], CAFE=rect(32,2.8,48.6,15);
// Garden walls [s,t,S,T], with the gaps between them.
const WALLS=[[34,28,44,28.35],[47.5,28,57.5,28.35],[66.5,28,81.2,28.35],[63.7,20.05,69,20.4],[73,20.05,81.2,20.4],[80.85,20.4,81.2,22.6],[80.85,26,81.2,28],[33.8,20.05,34.15,24.2],[57.2,20.05,57.5,24.4]];
const STEPS=[ // [s, t, S, T, direction, risers, top]: treads of .32 m that lead away from the floor
  [1,3.5,1,14.5,'s',8,0],[20,.6,31,.6,'t',6,0],[58,28.6,66,28.6,'T',13,0]];

export function place(heightAt) {
  const [x,z]=AT, base=fix(GROUND-heightAt(x,z));
  return {
    id:'kkummaru',near:700,name:'꿈마루',english:'Kkummaru',gu:'광진구',x,z,h:fix(base+TOP),r:60,
    levels3:{base},
    tile:'17_3',
    parcels:[{index:19,was:11.2,h:3,tint:[158,156,150],at:CENTRE,
      key:'16e813ab17267971639786e10aafd212f992f3d6f29ef62a2880c71776da74a4',
      pts:rect(8,6,17,12.5).map(p=>at(p).map(fix)).reverse()}],
    pins:[{x,z,h:12,name:'꿈마루',english:'Kkummaru'}],
  };
}
const CENTRE=[8937.62,1907.72];

const glyphs={꿈:'11 51 54/71 b1 b4/06 c6/66 68/28 a8 ac 2c 28',마:'11 71 7a 1a 11/b0 bb/b5 d5',루:'21 a1 a4 24 27 a7/09 c9/69 6c'};

export async function build(site) {
  const k=kit(site,[['conc',[158,155,147]],['shade',[104,102,97]],['under',[78,76,72]],['steel',[58,56,54]],['rust',[142,78,52]],['white',[196,196,190]],['wood',[118,92,66],[20,14,8]],['cope',[182,179,170]],['letter',[60,52,46]]],.86,512);
  const {cell,uv,png,strip,face,put,detail}=k, {x,z}=site, B=site.levels3.base;
  const P=(p,y)=>{const [a,b]=at(p);return [a,B+y,b];};
  const noise=(a,b,q)=>{const i=floor(a),j=floor(b),f=a-i,g=b-j,h=(m,n)=>hash(m+q*13,n+q*7);
    const s=f*f*(3-2*f),t=g*g*(3-2*g);return (h(i,j)*(1-s)+h(i+1,j)*s)*(1-t)+(h(i,j+1)*(1-s)+h(i+1,j+1)*s)*t;};

  // Precast parapet, 6.4 by 2.1 m: panels of 1.6 m, rain streaks under the coping.
  for(let n=0;n<2;n++)cell('band'+n,0,n*68,204,64,(u,v,i,j)=>{
    const q=i%50, joint=q<1, run=noise(i/2.2,j/40,3+n*4)*.17*(1-v*.55)+noise(i/12,j/16,5+n)*.1;
    // The lower band has a row of narrow recesses.
    if(n&&j>27&&j<36&&q>7&&q<43)return pair(j<30?[84,82,78]:[122,119,112],[5,5,5]);
    return pair([186,182,172].map(c=>c*(joint?.72:j<4?1.04:j>56?.8:1.02-run)),[6,6,6]);
  });
  // Bush-hammered concrete cast on boards, 5 by 5 m.
  cell('raw',208,0,136,136,(u,v,i,j)=>{
    const board=floor(i/8), streak=noise(i/3,j/60,13)*.16+noise(i/14,j/30,15)*.12;
    return pair([163,158,147].map(q=>q*(.79+streak+.05*hash(board,j>66?1:0)+.04*hash(i,j))*(i%8===0?.93:1)*(j%66===0?.87:1)),[6,6,6]);
  });
  // Old wall with the rest of the paint, 4 by 4 m.
  cell('old',348,0,136,136,(u,v,i,j)=>{
    const n=noise(i/26,j/44,31)*.62+noise(i/3,j/19,32)*.38, stone=[154,149,139].map(q=>q*(.86+.16*noise(i/3,j/40,33)+.04*hash(i,j)));
    const left=min(1,max(0,(n-.5)*7));
    return pair(mix(stone,[170,168,155],left*.85).map(q=>q*(j%66===0?.88:1)),[6,6,6]);
  });
  cell('brick',0,136,164,116,(u,v,i,j)=>{   // 4 by 2.8 m
    const row=j>>2, c=floor((i+(row%2)*5)/10), joint=j%4===3||(i+(row%2)*5)%10===9;
    return pair(joint?[128,108,97]:[122,82,68].map(q=>q*(.85+.26*hash(c,row))),[5,4,3]);
  });
  // Dark glass between the bands, 4.5 by 2.6 m, three panes.
  for(let n=0;n<4;n++)cell('up'+n,168+n*78,140,76,48,(u,v,i,j)=>{
    const q=floor(i/24), m=i%24; if(m<2||j<2||j>41||j===11)return pair([62,60,58],[7,7,6]);
    const lit=n===1||n===3&&q===1, blind=hash(q,n+3)>.7?.42:0;
    let day=mix([70,82,90],[34,42,48],v); if(v<blind)day=mix(day,[150,148,138],.5);
    return pair(day,lit?mix(j<14?[188,166,126]:[150,130,96],[84,70,50],v):[7,9,12]);
  });
  // Glass wall of the ground floor, 4 by 4 m, with the room behind it.
  for(let n=0;n<3;n++)cell('gl'+n,168+n*106,192,104,100,(u,v,i,j)=>{
    const m=i%33; if(m<2||j<3||j>92||j===24||j===25)return pair([60,58,56],[8,7,6]);
    let day=mix([86,96,98],[44,50,52],v), night=[8,10,13];
    if(j<24){day=[98,104,104];if((i+j*2)%29<3)day=[150,150,142];}
    if(j>62&&hash(floor(i/11),n)>.45)day=mix(day,[96,78,60],.55);      // tables and shelves
    if(n<1)night=j<24?((i+j*2)%29<3?[214,200,166]:[124,108,80]):mix([160,138,100],[74,60,42],v);
    return pair(day,night);
  });
  cell('ivy',0,256,124,124,(u,v,i,j)=>{const n=noise(i/9,j/8,41)*.5+noise(i/3,j/3,42)*.5;return pair(mix([52,60,42],[96,104,68],n).map(q=>q*(.82+.3*hash(i>>1,j>>1))),[3,4,3]);});
  cell('soil',128,296,124,84,(u,v,i,j)=>{const n=noise(i/5,j/5,51)*.5+noise(i/2.5,j/2.5,52)*.5;return pair(mix([84,90,58],[122,118,84],n).map(q=>q*(.86+.2*hash(i>>1,j>>1))),[4,5,3]);});
  // Coffered underside, 4.5 by 4.5 m, seen in the dark.
  cell('coffer',256,296,92,92,(u,v,i,j)=>pair((i%22<3||j%22<3?[122,119,112]:[96,94,89]).map(q=>q*(.9+.12*noise(i/7,j/7,61))),[20,18,14]));
  cell('sun',352,296,60,60,(u,v,i,j)=>pair(i%14===0||j%19===0?[112,122,138]:[34,46,78].map(q=>q*(.92+.16*hash(floor(i/14),floor(j/19)))),[4,5,8]));
  cell('disc',416,296,60,60,(u,v,i,j)=>pair([150,84,58].map(q=>q*(i%15===0?.8:.88+.16*noise(i/6,j/9,63))),[5,4,3]));
  // Red-brown paving brick, 3 by 3 m.
  cell('pave',0,384,116,116,(u,v,i,j)=>{const r=floor(j/8), c=floor((i+(r%2)*8)/16);return pair([136,112,98].map(q=>q*(j%8===0||(i+(r%2)*8)%16===0?.82:.9+.16*hash(c,r))),[7,6,5]);});
  // Rounded field stones on the drums, 5 by 4 m.
  cell('field',120,384,124,100,(u,v,i,j)=>{
    let best=9,next=9,id=0;const X=i/12,Y=j/9;
    for(let a=floor(X)-1;a<=floor(X)+1;a++)for(let b=floor(Y)-1;b<=floor(Y)+1;b++){const d=hypot(X-a-.2-.6*hash(a+40,b),Y-b-.2-.6*hash(a,b+40));if(d<best){next=best;best=d;id=a*7+b*31;}else if(d<next)next=d;}
    return pair(next-best<.12?[104,97,88]:mix([158,146,130],[184,170,152],hash(id,3)).map(q=>q*(.94+.08*hash(i,j))),[5,5,5]);
  });
  cell('gravel',352,360,84,84,(u,v,i,j)=>pair([146,144,136].map(q=>q*(.88+.14*hash(i,j)+.06*noise(i/12,j/12,71))),[4,4,4]));

  // ------------------------------------------------------------- tools
  const F=(pts,name,dir,m)=>{
    m??=uv(name);
    const [a,b,c]=pts, p=b.map((v,i)=>v-a[i]), q=c.map((v,i)=>v-a[i]);
    const n=[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]];
    if(hypot(...n)<1e-4)return;
    const flip=n[0]*dir[0]+n[1]*dir[1]+n[2]*dir[2]<0;
    m=m.slice(0,pts.length); face(flip?[...pts].reverse():pts,flip?m.reverse():m);
  };
  const UP=[0,1,0], DOWN=[0,-1,0];
  const spot=(name,a,b)=>{const [p,,q]=uv(name);return [p[0]+(q[0]-p[0])*a,p[1]+(q[1]-p[1])*b];};
  const sides=pts=>pts.map((p,i)=>strip(at(p),at(pts[(i+1)%pts.length])));
  const tile=(s,l,r,y,Y,d,name,w,h)=>{let q=0;for(let a=l;a<r-.02;a+=w,q++)for(let b=y;b<Y-.02;b+=h){const c=min(r,a+w),e=min(Y,b+h);
    put(s,a,c,B+b,B+e,d,typeof name==='function'?name(q):name,0,(c-a)/w,0,(e-b)/h);}};
  const clip=(poly,axis,v,keep)=>{const out=[];poly.forEach((p,i)=>{const q=poly[(i+1)%poly.length],a=(p[axis]-v)*keep,b=(q[axis]-v)*keep;
    if(a>=0)out.push(p);if(a*b<0){const t=a/(a-b);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);}});return out;};
  // Flat surface of any outline, drawn in squares of w metres.
  const flat=(pts,y,name,w,dir=UP)=>{
    const convex=pts.length===4?[pts]:ShapeUtils.triangulateShape(pts.map(p=>new Vector2(...p)),[]).map(t=>t.map(i=>pts[i]));
    for(const T of convex){
      const lo=[0,1].map(i=>floor(min(...T.map(p=>p[i]))/w)), hi=[0,1].map(i=>ceil(max(...T.map(p=>p[i]))/w));
      for(let i=lo[0];i<hi[0];i++)for(let j=lo[1];j<hi[1];j++){
        const q=clip(clip(clip(clip(T,0,i*w,1),0,(i+1)*w,-1),1,j*w,1),1,(j+1)*w,-1).filter((p,n,all)=>{const r=all[(n+1)%all.length];return hypot(p[0]-r[0],p[1]-r[1])>.02;});
        const g=S=>F(S.map(p=>P(p,y)),0,dir,S.map(p=>spot(name,p[0]/w-i,1-(p[1]/w-j))));
        if(q.length===4)g(q);else for(let n=1;n<q.length-1;n++)g([q[0],q[n],q[n+1]]);
      }
    }
  };
  const plain=(pts,y,c,dir=UP)=>F(pts.map(p=>P(p,y)),c,dir);
  // Box in one colour or with a drawing of w by h metres on its sides.
  const solid=(pts,y,Y,c,{top='cope',under='shade',w=0,h=0}={})=>{
    for(const s of sides(pts))w?tile(s,0,s.length,y,Y,0,c,w,h):s.surface(0,s.length,B+y,B+Y,0,uv(c));
    if(top)plain(pts,Y,top); if(under)plain(pts,y,under,DOWN);
  };
  const inside=([[s,t],,[S,T]],d)=>rect(s+d,t+d,S-d,T-d);
  // Deep parapet round a slab: outer face, coping, inner face.
  const band=(ring,[y,Y],name,{roof=Y-.6,skip=[],thick=.42}={})=>{
    const inner=inside(ring,thick);
    sides(ring).forEach((s,i)=>{
      if(skip.includes(i))return;
      tile(s,0,s.length,y,Y,0,name,6.4,2.1);
      const p=[ring[i],ring[(i+1)%4]], q=[inner[i],inner[(i+1)%4]];
      F([P(p[0],Y),P(p[1],Y),P(q[1],Y),P(q[0],Y)],'cope',UP);
      const r=strip(at(q[1]),at(q[0])); r.surface(0,r.length,B+roof,B+Y,0,uv('conc'));
      detail(()=>s.extrusion(-.05,s.length+.05,B+Y-.14,B+Y+.03,0,.05,uv('cope')));
    });
  };

  // ------------------------------------------------------------- floors
  for(const s of sides(BASE))tile(s,0,s.length,-6,-.12,0,'raw',5,5);
  for(const s of sides(BASE))s.extrusion(-.1,s.length+.1,B-.12,B,-.4,.1,uv('cope'));
  flat(inside(BASE,.4),0,'pave',3);
  const ground=(ring,skip=[])=>{sides(ring).forEach((s,i)=>{if(!skip.includes(i))tile(s,0,s.length,-6,0,0,'raw',5,5);});flat(ring,0,'pave',3);};
  ground(inside(SOUTH,.8),[0]); ground(rect(51,11,63.2,19.8),[0,1]); ground(PATIO);

  // Two long slabs with their bands; the upper one is shorter at the north-west end.
  band(DECK,LOW,'band1'); band(HALL,HIGH,'band0',{roof:9.5});
  flat(inside(DECK,.42),5.4,'gravel',4); flat(inside(HALL,.42),9.5,'gravel',4);
  plain(HALL,HIGH[0],'under',DOWN);
  // The slab is open over the stair.
  const HOLE=[21.6,5.2,29.6,7.6];
  for(const r of [rect(0,0,HOLE[0],17.5),rect(HOLE[2],0,51,17.5),rect(HOLE[0],0,HOLE[2],HOLE[1]),rect(HOLE[0],HOLE[3],HOLE[2],17.5)])flat(r,LOW[0],'coffer',4.5,DOWN);
  {const q=sides(rect(...HOLE).reverse());for(const s of q)s.surface(0,s.length,B+4,B+5.38,0,uv('conc'));plain(rect(...HOLE),5.38,'light',DOWN);}
  // Glass between the bands stands back; steel posts in front of it.
  sides(rect(4,1.5,47.6,16)).forEach((s,i)=>{
    tile(s,0,s.length,5.4,7.9,0,q=>'up'+floor(hash(q+i*7,4)*4),4.5,2.5);
    detail(()=>{for(let a=0;a<=s.length;a+=1.5)s.extrusion(a-.035,a+.035,B+5.4,B+7.9,0,.13,uv('steel'));});
  });
  // Beams across the open ground floor.
  for(let s=2.2;s<50;s+=4.35)if(s<HOLE[0]-.5||s>HOLE[2]+.2)for(const [a,A] of [[.45,17.1]])solid(rect(s,a,s+.42,A),3.45,4,'conc',{top:null});
  for(const t of [.45,16.7])solid(rect(.5,t,50.5,t+.4),3.45,4,'conc',{top:null});

  // Four pairs of tall piers, with a dark slot between the two.
  const pier=(c,out)=>{
    const [t,T]=out<0?[-1.7,.5]:[17,19.2], top=out<0?TOP:11.9, ivy=out<0&&c<20;
    for(const [a,A] of [[c-1.8,c-.55],[c+.55,c+1.8]]){
      for(const s of sides(rect(a,t,A,T))){
        const cut=ivy?8.4+(a<c?1.6:0):-6;
        if(ivy){for(let y=-6;y<cut-.01;y+=4)put(s,0,s.length,B+y,B+min(cut,y+4),0,'ivy',a<c?0:.4,a<c?.4:.8,0,min(1,(cut-y)/4));}
        for(let y=max(cut,-6);y<top-.01;y+=5){const e=min(top,y+5),m=hash(round(a*10),3)*.5;put(s,0,s.length,B+y,B+e,0,'raw',m,m+s.length/5,0,(e-y)/5);}
      }
      plain(rect(a,t,A,T),top,'cope');
    }
    const web=out<0?rect(c-.55,-.9,c+.55,.5):rect(c-.55,17,c+.55,18.4);
    sides(web).forEach((s,i)=>{if(i%2)s.surface(0,s.length,B-6,B+top-.5,0,uv('shade'));}); plain(web,top-.5,'conc');
  };
  for(const c of PIERS){pier(c,-1);pier(c,1);}

  // ------------------------------------------------------------- under the hall
  // The office of 2011: a brick house that stops short of the old slab.
  {
    const S=sides(HOUSE), H=3.2;
    S.forEach((s,i)=>{
      const l=s.length, long=l>6, holes=long?(i===6?[[1.2,4.6,.9,2.4],[6,9.4,.9,2.4]]:i===4?[[1.4,2.5,0,2.3],[4.2,7.2,.9,2.4],[8.6,11.6,.9,2.4]]:i===5?[[1.2,3.2,0,2.4],[5,9.6,.9,2.4]]:[[1.4,6.6,.9,2.4]]):[];
      let p=0;
      for(const [a,b,y,Y] of holes){
        tile(s,p,a,0,H,0,'brick',4,2.8); if(y)tile(s,a,b,0,y,0,'brick',4,2.8); tile(s,a,b,Y,H,0,'brick',4,2.8);
        put(s,a,b,B+y,B+Y,-.22,y?'gl0':'gl1',0,min(1,(b-a)/4),.1,.9);
        s.end(a,B+y,B+Y,0,-.22,uv('shade')); s.end(b,B+y,B+Y,-.22,0,uv('conc')); s.cap(a,b,B+y,-.22,0,uv('conc')); s.cap(a,b,B+Y,0,-.22,uv('shade'));
        p=b;
      }
      tile(s,p,l,0,H,0,'brick',4,2.8);
      s.extrusion(0,l,B+H,B+H+.14,-.3,.04,uv('steel'));
    });
    flat(HOUSE,H+.05,'gravel',4);
    // Raised letters beside the entrance at the north-west end.
    const s=S[3], size=.045;[...'꿈마루'].forEach((c,q)=>{for(const line of glyphs[c].split('/'))for(const f of signStrips(line,.85))
      detail(()=>face(f.map(([a,b])=>s.p(5.4-q*.72-a*size,B+3.07+b*size,.04)),uv('letter')));});
  }
  // Glass room, in steel frames.
  sides(CAFE).forEach((s,i)=>{
    tile(s,0,s.length,0,4,0,q=>'gl'+(q*2+i+1)%3,4,4);
    for(let a=0;a<=s.length+.1;a+=s.length/round(s.length/4))s.extrusion(a-.06,a+.06,B,B+4,0,.16,uv('steel'));
    s.extrusion(0,s.length,B,B+.14,0,.1,uv('steel'));
  });
  // Stair of wooden treads and the lift in a glass shaft.
  for(let i=0;i<21;i++){
    const s=22+i*.34, y=(i+1)*.25; if(s+.34>HOLE[2])break;
    solid(rect(s,5.4,s+.34,7.4),y-.06,y,'wood',{top:'wood'});
  }
  for(const t of [5.28,7.4])F([P([22,t],-.05),P([22,t],.3),P([29.4,t],5.55),P([29.4,t],5.1)],'steel',[E[0]*(t<6?-1:1),0,E[1]*(t<6?-1:1)]),
    F([P([22,t+.12],-.05),P([22,t+.12],.3),P([29.4,t+.12],5.55),P([29.4,t+.12],5.1)],'steel',[E[0],0,E[1]]);
  detail(()=>{for(const t of [5.3,7.42])for(const [a,b] of [[.95,1.02],[.5,.54]])F([P([22,t],a),P([22,t],b),P([29.4,t],b+5.25),P([29.4,t],a+5.25)],'steel',[E[0]*(t<6?-1:1),0,E[1]*(t<6?-1:1)]),
    F([P([22,t+.05],a),P([22,t+.05],b),P([29.4,t+.05],b+5.25),P([29.4,t+.05],a+5.25)],'steel',[E[0]*(t<6?1:-1),0,E[1]*(t<6?1:-1)].map(v=>t<6?v:-v));
    for(let q=0;q<11;q++)solid(rect(22+q*.7,5.28,22.05+q*.7,5.33),.2+q*.497,1+q*.497,'steel',{top:null,under:null});});
  for(const s of sides(rect(24.4,10,26.6,12.2))){put(s,0,s.length,B,B+4,0,'gl2',.02,.57);for(const a of [.05,s.length-.05])s.extrusion(a-.05,a+.05,B,B+4,0,.06,uv('steel'));}

  // ------------------------------------------------------------- south-east part
  band(SOUTH,LOW,'band1',{skip:[0]}); band(MID,LOW,'band1',{skip:[0,1,3]});
  flat(inside(SOUTH,.42),5.55,'soil',5); flat(rect(51,1.8,51.5,11.4),5.55,'soil',5); flat(rect(51,11.3,63.1,19.8),5.56,'soil',5); flat(rect(33.5,17.5,51,19.8),5.55,'gravel',4);
  flat(SOUTH,LOW[0],'coffer',4.5,DOWN); flat(rect(51,11.8,63.5,19.8),LOW[0],'coffer',4.5,DOWN); flat(rect(33.5,17.5,51,19.8),LOW[0],'coffer',4.5,DOWN);
  {const s=sides(rect(33.5,17.5,51,19.8))[0]; tile(s,0,s.length,LOW[0],LOW[1],0,'band1',6.4,2.1);}
  // Rooms under it: old concrete with openings, and glass towards the court.
  sides(rect(52,2.6,80.6,10.7)).forEach((s,i)=>{
    for(let a=0,q=0;a<s.length-.05;q++){const b=min(s.length,a+(q%2?4:3.1)); q%2?tile(s,a,b,0,4,-.35,'gl'+(q+i)%3,4,4):tile(s,a,b,0,4,0,'old',4,4);
      if(q%2){s.end(a,B,B+4,0,-.35,uv('conc'));if(b<s.length)s.end(b,B,B+4,-.35,0,uv('conc'));} a=b;}
  });
  {const [,,s]=sides(rect(51,10.7,62.4,19.8)); tile(s,0,s.length,0,4,0,q=>'gl'+(q*2)%3,4,4);
   const [,n]=sides(rect(33.8,16,57.3,19.7)); tile(n,0,n.length,0,4,0,q=>q%3===1?'old':'gl'+q%3,4,4);
   const [w]=sides(rect(33.8,15,50,19.7)); tile(w,0,w.length,0,4,0,'old',4,4);}
  // A glass panel in the planted roof lights the rooms below.
  solid(rect(54,13.6,60,17.6),5.5,5.95,'steel',{top:null,under:null}); F(rect(54,13.6,60,17.6).map(p=>P(p,5.95)),'gl0',UP);

  // Picnic garden: old walls and beams without their roof.
  {
    const inner=inside(PATIO,.42); band(PATIO,LOW,'band1',{roof:LOW[0]});
    sides(PATIO).forEach((s,i)=>s.cap(0,s.length,B+LOW[0],0,-.42,uv('under')));
    for(let s=37;s<81;s+=3.45)solid(rect(s,inner[0][1],s+.34,inner[1][1]),4.7,5.6,'conc');
    for(const t of [22.6,25.6])for(let s=34;s<81;s+=11.78)solid(rect(s,t,s+11.78,t+.3),4.85,5.45,'conc');
    for(const [s,t,S,T] of WALLS){sides(rect(s,t,S,T)).forEach(q=>tile(q,0,q.length,0,4,0,'old',4,4));}
    // Slim posts where the wall is open, benches and planting beds.
    for(const s of [44.2,47.1,57.8,62,66.1])solid(rect(s,27.95,s+.3,28.35),0,4,'conc',{top:null,under:null});
    for(const [s,t,S,T] of [[36,25.6,42,27],[50,25.4,55.5,27],[69,21.6,75,23.2]]){solid(rect(s,t,S,T),0,.45,'rust',{top:null,under:null});flat(rect(s+.06,t+.06,S-.06,T-.06),.4,'soil',5);}
    detail(()=>{for(const [s,t] of [[60,22],[64,24.6],[45,23],[76,25.5]]){solid(rect(s,t,s+2.2,t+.5),.38,.46,'wood',{top:'wood'});for(const a of [.2,1.9])solid(rect(s+a,t+.08,s+a+.1,t+.42),0,.38,'steel',{top:null,under:null});}});
  }

  // ------------------------------------------------------------- drums
  const drum=(c,r,n,y,Y,name,w,h,rim='cope')=>{
    const ring=round_(c,r,n), l=2*r*sin(PI/n); let u=0;
    sides(ring).forEach(s=>{const a=u%w; u+=l; for(let b=y;b<Y-.02;b+=h){const e=min(Y,b+h), f=min(1,(a+l)/w); put(s,0,s.length,B+b,B+e,0,name,f-l/w,f,0,(e-b)/h);}});
    const inner=round_(c,r-.35,n);
    ring.forEach((p,i)=>{const j=(i+1)%n;F([P(p,Y),P(ring[j],Y),P(inner[j],Y),P(inner[i],Y)],rim,UP);const s=strip(at(inner[j]),at(inner[i]));s.surface(0,s.length,B+Y-.5,B+Y,0,uv('conc'));});
    flat(inner,Y-.5,'disc',3);
  };
  drum(TOWER,2.8,18,-6,11.3,'field',5,4); drum(TUB,3.6,20,-6,6.6,'field',5,4); drum(DRUM,5,26,-6,-.2,'ivy',4,4);
  solid(rect(20.6,17.5,25.4,19.6),4,6.1,'conc',{top:'cope'});
  // Garden terrace with steps up to the hall.
  sides(TERRACE).forEach((s,i)=>{if(i!==1)tile(s,0,s.length,-6,-1.1,0,'raw',5,5);}); flat(TERRACE,-1.1,'gravel',4);
  sides(TERRACE).forEach((s,i)=>{if(i!==1)s.extrusion(0,s.length,B-1.1,B-.72,-.3,.04,uv('cope'));});

  for(const [s,t,S,T,way,n,top] of STEPS)for(let i=1;i<=n;i++){
    const y=top-i*.17, e=i*.32, r=way==='s'?rect(s-e,t,s,T):way==='t'?rect(s,t-e,S,t):rect(s,t,S,t+e);
    if(way==='t'&&y<-1.09)break;
    const deep=i===n?-6:y-.17, i0=way==='s'?[0]:way==='t'?[3]:[1], q=sides(r);
    q[i0[0]].surface(0,q[i0[0]].length,B+deep,B+y,0,uv('conc'));
    q[i0[0]].cap(0,q[i0[0]].length,B+y,-.32,0,uv('cope'));
    // Cheeks of the flight.
    const [a,b]=[(i0[0]+1)%4,(i0[0]+3)%4]; q[a].surface(0,.32,B-6,B+y,0,uv('conc')); q[b].surface(q[b].length-.32,q[b].length,B-6,B+y,0,uv('conc'));
  }

  // ------------------------------------------------------------- roof
  for(let s=4.6;s<45.5;s+=1.86){
    if(s>25&&s<28)continue;
    for(const [t,T] of [[1.6,7.6],[8,14.4]]){
      F([P([s,t],10.35),P([s,T],10.35),P([s+1.25,T],9.75),P([s+1.25,t],9.75)],'sun',[D[0],2,D[1]]);
      F([P([s,t],9.5),P([s,T],9.5),P([s,T],10.35),P([s,t],10.35)],'shade',[-D[0],0,-D[1]]);
    }
  }
  solid(rect(25.4,5.4,27.6,11.6),9.5,10.9,'white',{top:'white',under:null});
  for(const [s,t] of [[43.6,.75],[47.2,15.4]])solid(rect(s,t,s+.5,t+.5),9.5,11.7,'white',{top:'white',under:null});

  const asset=await pack(k,png), L=ring=>ring.map(p=>{const [a,b]=at(p);return [a-x,b-z];});
  const body=(ring,low,h)=>({pts:L(ring),low:B+low,h:B+h});
  const coll=[
    body(BASE,-5,0),body(inside(SOUTH,.8),-5,0),body(rect(50,11,63.2,19.8),-5,0),body(PATIO,-5,0),
    body(DECK,4,6.1),body(HALL,7.9,10),body(rect(4,1.5,47.6,16),6,8),body(rect(33.5,17.5,63.5,19.8),4,5.6),body(rect(51,11,63.5,17.6),4,5.6),body(SOUTH,4,6),
    body(HOUSE,-1,3.3),body(CAFE,-1,4),body(rect(24.4,10,26.6,12.2),-1,4),body(rect(52,2.6,80.6,10.7),-1,4),body(rect(33.8,16,57.3,19.7),-1,4),body(rect(51,10,62.4,19.7),-1,4),
    ...PIERS.flatMap(c=>[body(rect(c-1.8,-1.7,c+1.8,.5),-5,TOP),body(rect(c-1.8,17,c+1.8,19.2),-5,11.9)]),
    ...WALLS.map(([s,t,S,T])=>body(rect(s,t,S,T),-1,4)),
    body(rect(33.5,28.2,81.6,28.6),4,6.1),body(rect(63.5,19.8,81.6,20.2),4,6.1),body(rect(81.2,19.8,81.6,28.6),4,6.1),
    body(round_(TOWER,2.8,12),-5,11.3),body(round_(TUB,3.6,12),-5,6.6),body(round_(DRUM,5,16),-5,-.2),body(TERRACE,-5,-1.1),
  ];
  for(const [s,t,S,T,way,n,top] of STEPS)for(let i=1;i<=n;i++){
    const y=top-i*.17; if(way==='t'&&y<-1.05)break;
    const a=(i-1)*.32,e=i*.32; coll.push(body(way==='s'?rect(s-e,t,s-a,T):way==='t'?rect(s,t-e,S,t-a):rect(s,t+a,S,t+e),-5,y));
  }
  const grey=0xa5a299, far=[farBlock(L(HALL),B+10,grey),farBlock(L(rect(51,1.4,82,28.6)),B+5.8,grey)];
  return {asset,coll,far};
}
