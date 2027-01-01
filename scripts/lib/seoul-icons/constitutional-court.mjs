// Constitutional Court of Korea, main building (1993), Bukchon-ro, Jae-dong, Jongno-gu.
// Sources: OpenStreetMap relation 14961015 (plan, round bays, two courts, five
// storeys) and six photographs on Wikimedia Commons: four of the east front,
// one from above it, and one of the north-west corner behind the old white pine.
// From the photographs: 18 windows between 19 piers, the crowning storey with
// nine flower reliefs, the portico, the roof garden and the ribbed green dome.
// Estimates: heights (read against the bay of 4 m), the south end (mirrored from
// the north end), the west side south of its corner, the walls of the courts,
// the plan of the roof garden, the depth of the roof house, storeys behind glass.
// The reliefs are plain five-petalled flowers. The court's emblem and its flags
// are left out. The name stands on the gate by the road, not on this building.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { masonry } from './masonry.mjs';
import { farBlock, fix } from './shared.mjs';

const {floor,min,max,cos,sin,PI}=Math;
// Centre of the plan, the way along the front (north to south) and out of it.
const C=[593.1,-1277.5], F=[.326,.9454], E=[.9454,-.326], W=80.4, D=37.6;
// s metres from the north end, t metres behind the front.
const M=(s,t)=>[0,1].map(i=>C[i]+F[i]*(s-W/2)+E[i]*(D/2-t));
const rect=(a,b,t,T)=>[M(a,t),M(b,t),M(b,T),M(a,T)];
const G=4.6, COL=14.7, BAND=16.7, ATTIC=18.6, TOP=20.5, DECK=19.5;     // heights over the entrance floor
const BLOCK=12.4, BOW=15.1, OUT=6.4, RB=5.3, BC=18;                      // the lower bays at both ends
const COURTS=[[9.5,24.4],[57,69]], CT=[11.7,25.4], HOUSE=[26,54.4,9,28.4], HT=23.7;

export function place(heightAt) {
  const [x,z]=M(W/2,-6), g=heightAt(x,z), at=pts=>pts.map(p=>p.map(fix));
  return {
    id:'constitutional-court',near:600,name:'헌법재판소',english:'Constitutional Court of Korea',gu:'종로구',x,z,
    base:fix(42.3-g), h:fix(42.3+27.3-g), r:62, tile:'1_-3',
    // The drive before the entrance is level in the photographs.
    levels:[[600,-1320,42.3,42],[600,-1310,43.2,42],[610,-1310,42.5,42],[610,-1300,43,42],[610,-1290,43.4,42],[610,-1280,43.4,42],[610,-1270,43.4,42],
      [620,-1300,42.1,42],[620,-1290,42.5,42],[620,-1280,42.5,42],[620,-1270,42.3,42],[620,-1260,42.4,42]],
    parcels:[{index:256,was:19.4,h:15,tint:[178,174,167],at:[591.37,-1278.09],
      key:'bc988cd1d9f8d26572aa5736f15bd9ec76aad8cb67a681fc57aaaa7c658d5da3',pts:at(rect(28,52,12,25))}],
    pins:[{x:fix(M(W/2,0)[0]),z:fix(M(W/2,0)[1]),h:27,name:'헌법재판소',english:'Constitutional Court of Korea'}],
  };
}

export async function build(site) {
  const B=site.base, k=kit(site,[['trim',[204,199,192]],['shade',[104,101,97]],['jamb',[176,171,165]],['bronze',[38,37,37]],['black',[30,31,33]],['cream',[186,178,156]],['petal',[186,181,174]],['petal2',[164,159,152]],['patina',[134,160,138]],['step',[150,147,142]],['bark',[74,62,50]],['petal3',[193,188,181]]],.6,512);
  const {cell,uv,png,strip,face,put,box,detail}=k, {x,z}=site;
  const m=masonry(k,(u,v)=>M(W-u,-v),B), {area,wall,plane,dir}=m;
  const X=(s,t,y)=>m.at(W-s,-t,y), way=(ds,dt,y=0)=>dir(-ds,-dt,y), side=(a,t,b,T)=>strip(M(a,t),M(b,T));
  const lump=(a,b,t,T,y,Y,name,o)=>m.block(W-b,-T,W-a,-t,y,Y,name,o);
  const flat=(a,b,t,T,y,name)=>plane([X(a,t,y),X(b,t,y),X(b,T,y),X(a,T,y)],name);

  // Pale granite with a faint warm cast, 8 by 6 m: courses of 0.6 m, slabs of 1 m.
  const slabs=(cols,rows,tone)=>(u,v,i,j)=>{
    const w=v*rows, row=floor(w), a=u*cols+(row%2)*.5, c=floor(a)%cols, joint=w-row<.085||a-floor(a)<.045, h=hash(c+7,row+3), q=hash(c+41,row+17)>.84?-6:0;
    return pair(tone.map((n,e)=>(n+q*e*.5)*(.97+.04*h)*(joint?.905:1)*(.982+.036*hash(i,j))),[4,4,4]);
  };
  cell('stone',0,0,200,152,slabs(7,10,[193,186,178]));
  // Split-faced granite of the ground floor, 8 by 3.2 m, four courses.
  cell('rough',0,156,200,92,(u,v,i,j)=>{
    const w=v*4, row=floor(w), f=w-row, a=u*5+(row%2)*.5, c=floor(a)%5, g=a-floor(a), h=hash(c+3,row+5);
    const lump=.5*hash((i>>3)+c*5,(j>>2)+row)+.3*hash(i>>1,j>>1)+.2*hash(i,j), edge=f<.1?.62:f>.86?.8:g<.03?.7:1;
    return pair([188,183,176].map(n=>n*(.8+.2*lump+.05*h)*edge*(1.06-.12*f)),[4,4,4]);
  });
  // Bronze glass of three storeys, 2.45 by 10.1 m.
  const glass=(u,v,n,lit)=>{
    const blind=hash(n,3)>.45?.62:.18, day=mix([68,69,68],[42,43,44],v);
    return pair(v<blind?mix(day,[146,139,128],.7):day,lit?mix([214,196,150],[132,116,84],v):[8,9,11]);
  };
  const frame=()=>pair([30,29,29],[6,6,6]);
  for(let n=0;n<4;n++)cell('win'+n,204+n*62,0,58,226,(u,v,i,j)=>{
    const r=v*3, q=floor(r), f=r-q, side=u>.17&&u<.215||u>.785&&u<.83||u<.035||u>.965;
    if(side||f<.055||f>.5&&f<.53||v>.985)return frame();
    if(f>.86)return pair([42,42,42],[7,7,7]);              // floor slab behind dark glass
    return glass(u,f/.86,n*7+q*3+(u>.5?1:0)*0,hash(n*5+q,11)>.66);
  });
  // Pier, 1.6 by 10.1 m: slabs of 1.44 m with a middle joint.
  cell('pier',452,0,48,226,(u,v,i,j)=>{
    const w=v*7, row=floor(w), f=w-row, joint=f<.05, edge=u<.07||u>.93, flute=v>.062&&v<.092&&u*6%1<.6&&u>.08&&u<.92;
    return pair([198,191,183].map(n=>n*(.965+.045*hash(row,5))*(flute?.78:joint?.84:edge?.93:1)*(.982+.036*hash(i,j))),[4,4,4]);
  });
  // Attic windows, 2.1 by 1.75 m.
  for(let n=0;n<3;n++)cell('attic'+n,204+n*52,230,48,44,(u,v)=>u<.04||u>.96||v<.05||v>.94||u>.48&&u<.525?frame():glass(u,v,n*9+2,n===1));
  // Ground floor glass, 5.4 by 2.7 m.
  cell('low',362,230,130,62,(u,v)=>{const c=u*4,f=c-floor(c);return f<.05||f>.96||v<.05||v>.95||v>.27&&v<.3?frame():glass(u,v,floor(c)+30,false);});
  // Entrance: doors under a transom, 8 by 3.4 m.
  cell('doors',204,278,154,72,(u,v)=>{
    const c=u*8,f=c-floor(c); if(f<.055||f>.955||v<.04||v>.97||v>.29&&v<.33)return frame();
    if(v>.62&&v<.66&&f>.3&&f<.7)return pair([150,142,120],[60,56,46]);
    return pair(mix([62,63,62],[42,43,43],v),mix([222,204,160],[150,132,96],v));
  });
  // Walls of the courts, 8 by 5 m.
  cell('court',362,296,130,82,(u,v,i,j)=>{
    const c=u*4,f=c-floor(c),r=v*2,g=r-floor(r);
    if(f>.18&&f<.82&&g>.2&&g<.75)return f<.22||f>.78||g<.24||f>.48&&f<.52?frame():glass(u,g,floor(c)+9*floor(r),hash(floor(c)+2,floor(r)+6)>.66);
    return pair([190,185,178].map(n=>n*(g<.03||f<.02?.86:.98+.03*hash(i,j))),[4,4,4]);
  });
  // Copper of the dome between two ribs.
  cell('dome',0,252,60,100,(u,v,i,j)=>{const seam=u<.06||u>.94,t=(u*5)%1<.09;
    return pair([140,166,144].map(n=>n*(seam?1.12:t?.86:.96+.05*hash(i>>2,j>>3))*(1.02-.1*v)),[4,5,4]);});
  cell('deck',64,252,96,96,(u,v,i,j)=>pair([152,146,136].map(n=>n*(i%12===0||j%12===0?.88:.95+.07*hash(floor(i/12),floor(j/12)))),[3,3,3]));
  cell('leaf',0,356,96,92,(u,v,i,j)=>{const t=.45*hash(i>>1,j>>1)+.35*hash(i>>2,j>>2)+.2*hash(i,j);return pair(mix([46,60,34],[92,108,62],t),[3,4,3]);});
  cell('red',100,356,60,60,(u,v,i,j)=>pair(mix([72,28,30],[128,52,48],.6*hash(i>>1,j>>1)+.4*hash(i>>2,j>>2)),[4,3,3]));
  // Flower panel: smooth slab with a shallow frame.
  cell('slab',204,354,60,46,(u,v,i,j)=>pair([193,186,178].map(n=>n*(u<.06||u>.94?.88:.98+.03*hash(i,j))),[4,4,4]));

  const stone=['stone',8,6], rough=['rough',8,3.2];
  // Moulding of two steps, for heights over the entrance floor.
  const mould=(s,l,r,y,d,out=.3,h=.3)=>{
    box(s,l,r,B+y,B+y+h*.55,d-.02,d+out*.55,'jamb'); box(s,l,r,B+y+h*.55,B+y+h,d-.02,d+out,'trim');
  };
  const post=(a,b,t,T,y,Y)=>{
    for(let q=floor(y/.8);q*.8<Y-.01;q++){const e=q%2?.06:0, lo=max(y,q*.8), hi=min(Y,q*.8+.8);
      for(const v of [side(a-e,t-e,b+e,t-e),side(b+e,t-e,b+e,T+e),side(b+e,T+e,a-e,T+e),side(a-e,T+e,a-e,t-e)])area(v,0,v.length,lo,hi,0,rough);
      if(e){flat(a-e,b+e,t-e,T+e,hi,'petal');plane([X(a-e,t-e,lo),X(b+e,t-e,lo),X(b+e,T+e,lo),X(a-e,T+e,lo)],'shade',[0,-1,0]);}}
  };
  const pick=(a,b,n)=>floor(hash(a+3,b+8)*n);

  // Five petals round a button, slightly domed.
  const flower=(s,c,y,R,d)=>{
    const p=(r,a,e)=>s.p(c+r*cos(a),B+y+r*sin(a),d+e), o=s.p(0,0,1).map((v,i)=>v-s.p(0,0,0)[i]);
    for(let q=0;q<5;q++){
      const a=PI/2+q*2*PI/5, rim=[[.12,0],[.78,-.64],[.99,-.4],[1.04,0],[.99,.4],[.78,.64]].map(([r,e])=>p(r*R,a+e*.95,.03));
      const mid=p(R*.62,a,.09);
      rim.forEach((v,i)=>plane([mid,rim[(i+1)%rim.length],v],i<3?'petal':'petal3',o));
      
    }
    for(let i=0;i<8;i++)plane([p(0,0,.3),p(.26*R,(i+1)*PI/4,.16),p(.26*R,i*PI/4,.16)],'petal2',o);
  };

  // Long side: 19 piers, 18 windows over three storeys, then the attic.
  const long=(s,front)=>{
    const L=s.length, a=(L-72)/2, c=i=>a+4*i, e0=a-1, e1=a+73, IN=-1, P=.25;
    for(const [l,r] of [[0,e0],[e1,L]])area(s,l,r,G,TOP,0,stone);
    area(s,e0,e1,ATTIC,TOP,.14,stone); s.end(e0,B+ATTIC,B+TOP-.24,-.01,.14,uv('jamb')); s.end(e1,B+ATTIC,B+TOP-.24,.14,-.01,uv('jamb')); s.cap(e0,e1,B+TOP-.24,-.02,.14,uv('trim'));
    for(let i=0;i<19;i++){
      const mid=front&&i>6&&i<12, half=mid&&i%2===1, y=half?7.85:G, m0=c(i);
      put(s,m0-.8,m0+.8,B+y,B+COL,P,'pier',0,1,(y-G)/10.1,1);
      s.end(m0-.8,B+y,B+COL,IN,P,uv('jamb')); s.end(m0+.8,B+y,B+COL,P,IN,uv('jamb'));
      box(s,m0-.9,m0+.9,B+14.05,B+COL,P-.02,P+.1,'trim');
      if(!half){box(s,m0-.9,m0+.9,B+y,B+y+.9,P-.02,P+.14,'trim');detail(()=>box(s,m0-.5,m0+.5,B+y+.25,B+y+.65,P+.1,P+.24,'jamb'));}
    }
    for(const [l,r] of [[e0,c(0)-.8],[c(18)+.8,e1]]){area(s,l,r,G,COL,P-.12,stone);}
    s.end(e0,B+G,B+BAND,-.01,P-.12,uv('jamb')); s.end(e1,B+G,B+BAND,P-.12,-.01,uv('jamb'));
    for(let i=0;i<18;i++){
      const l=c(i)+.8, r=c(i+1)-.8, mid=front&&i>5&&i<12, y=mid?7.85:G;
      put(s,l,r,B+y,B+COL,IN,'win'+pick(i,front?1:4,4),0,1,(y-G)/10.1,1);
      s.cap(l,r,B+COL,P,IN,uv('shade')); if(!mid)s.cap(l,r,B+G,IN,P,uv('step'));
      if(front)detail(()=>{for(const q of [.44,1.87]){s.surface(l+q,l+q+.1,B+y,B+COL,IN+.1,uv('bronze'));s.end(l+q,B+y,B+COL,IN,IN+.1,uv('bronze'));s.end(l+q+.1,B+y,B+COL,IN+.1,IN,uv('bronze'));}});
    }
    // Architrave, attic with flowers over the odd piers, crowning mould.
    area(s,e0,e1,COL,BAND,P,stone); s.cap(e0,e1,B+COL,P+.02,P-.5,uv('shade'));
    s.end(e0,B+COL,B+BAND,0,P,uv('jamb')); s.end(e1,B+COL,B+BAND,P,0,uv('jamb'));
    mould(s,e0-.1,e1+.1,COL+.02,P,.22,.28); mould(s,e0-.25,e1+.25,BAND-.35,P,.4,.4); mould(s,e0-.25,e1+.25,ATTIC-.08,0,.5,.36);
    s.cap(e0,e1,B+BAND,-.55,P,uv('step'));
    for(let i=0;i<19;i++){
      const odd=i%2, h=odd?1.15:.75, l=i?c(i)-h:e0, r=i<18?c(i)+h:e1;
      if(odd){put(s,l,r,B+BAND,B+ATTIC,.1,'slab');if(front)flower(s,c(i),(BAND+ATTIC)/2+.02,.74,.1);}
      else area(s,l,r,BAND,ATTIC,.1,stone);
      s.end(l,B+BAND,B+ATTIC,-.55,.1,uv('jamb')); s.end(r,B+BAND,B+ATTIC,.1,-.55,uv('jamb'));
      if(i<18){const o=i%2?1.15:.75,q=i%2?.75:1.15;put(s,c(i)+o,c(i+1)-q,B+BAND,B+ATTIC,-.55,'attic'+pick(i,front?2:6,3));s.cap(c(i)+o,c(i+1)-q,B+ATTIC,0,-.55,uv('shade'));}
    }
    // Rough ground floor under a smooth ledge.
    const base=(l,r)=>{box(s,l,r,B+4.2,B+G,-.02,.5,'trim');area(s,l,r,3.1,4.2,.32,rough);s.cap(l,r,B+3.1,.32,-.9,uv('shade'));};
    if(!front){area(s,-.3,L+.3,-6,4.2,.3,rough);box(s,-.3,L+.3,B+4.2,B+G,-.02,.5,'trim');return;}
    const q0=c(6)-1.1, q1=c(12)+1.1;
    for(const [l,r,list] of [[-.3,q0,[0,2,4,6]],[q1,L+.3,[12,14,16,18]]]){
      base(l,r); let at=l;
      for(const i of list){
        const A=i===0?l:max(l,c(i)-1.3), Z=i===18?r:min(r,c(i)+1.3);
        if(A-at>.5){                                        // two windows' width of glass behind a sill
          put(s,at,A,B+.7,B+3.1,-.9,'low'); area(s,at,A,-6,.7,.1,rough); s.cap(at,A,B+.7,-.9,.1,uv('step'));
          s.end(at,B-6,B+3.1,.32,-.9,uv('jamb')); s.end(A,B-6,B+3.1,-.9,.32,uv('jamb'));
          const o=(at+A)/2; box(s,o-.35,o+.35,B+3.15,B+4.2,.3,.56,'petal'); detail(()=>box(s,o-.25,o+.25,B+2.8,B+3.15,.2,.45,'petal2'));
          detail(()=>{for(let e=1;e<4;e++)box(s,at+(A-at)*e/4-.05,at+(A-at)*e/4+.05,B+.7,B+3.1,-.9,-.8,'bronze');});
        }
        // Courses step in and out like split blocks.
        for(let q=-2;q<4;q++){const e=q%2?.4:.52, lo=q<-1?-6:q*.8, hi=min(3.1,(q+1)*.8);area(s,A,Z,lo,hi,e,rough);
          s.end(A,B+lo,B+hi,-.02,e,uv('jamb'));s.end(Z,B+lo,B+hi,e,-.02,uv('jamb'));s.cap(A,Z,B+hi,.3,e,uv('petal'));if(q>-2)s.cap(A,Z,B+lo,e,.3,uv('shade'));}
        at=Z;
      }
    }
    // Portico: three double bays between piers that reach the ground.
    const deep=-2.4, bays=[[c(6)+.8,c(8)-.8],[c(8)+.8,c(10)-.8],[c(10)+.8,c(12)-.8]];
    for(const i of [8,10])post(c(i)-.95,c(i)+.95,-.45,2.4,0,G);
    for(const i of [6,8,10,12]){const l=c(i)-.8,r=c(i)+.8;if(i>6)s.end(l,B,B+7.85,deep,P,uv('jamb'));if(i<12)s.end(r,B,B+7.85,P,deep,uv('jamb'));}
    for(const [i,o] of [[6,1],[12,-1]])area(s,min(c(i)+.8*o,c(i)-1.1*o),max(c(i)+.8*o,c(i)-1.1*o),-.5,G,P,rough);
    bays.forEach(([l,r],n)=>{
      area(s,l,r,6.9,7.85,P-.1,stone); s.cap(l,r,B+7.85,IN,P-.1,uv('step')); s.cap(l,r,B+6.9,P-.1,deep,uv('shade'));
      const o=(l+r)/2; box(s,o-.8,o+.8,B+7,B+7.85,P-.1,P+.12,'petal'); detail(()=>{for(const q of [-.5,0,.5])box(s,o+q-.12,o+q+.12,B+7.15,B+7.6,P+.1,P+.18,'jamb');});
      const y=n===1?4.45:5.3, g=n===1?deep:-1.2;
      put(s,l,r,B+y,B+6.9,g,'low'); if(n!==1){area(s,l,r,4.4,y,-.5,stone);s.cap(l,r,B+y,g,-.5,uv('step'));}
      put(s,l,r,B,B+3.5,deep,'doors',.02,.8); s.surface(l,r,B+3.5,B+4.45,deep,uv('black'));
      detail(()=>{for(let e=1;e<6;e++)box(s,l+(r-l)*e/6-.05,l+(r-l)*e/6+.05,B,B+3.5,deep,deep+.12,'bronze');});
      s.cap(l,r,B,deep,.3,uv('step'));
    });
    // Black canopy with a pale roof, on the axis of the front.
    const o=L/2, HW=10.2, CD=8.4;
    s.cap(o-HW,o+HW,B+4.42,deep,CD-.1,uv('trim')); s.cap(o-HW+.5,o+HW-.5,B+3.45,CD-.5,deep,uv('black'));
    for(const [y,Y,e] of [[4.05,4.5,0],[3.75,4.05,.2],[3.45,3.75,.5]]){
      s.surface(o-HW+e,o+HW-e,B+y,B+Y,CD-e,uv('black')); s.cap(o-HW+e,o+HW-e,B+y,CD-e,CD-e-.6,uv('black'));
      s.end(o-HW+e,B+y,B+Y,0,CD-e,uv('black')); s.end(o+HW-e,B+y,B+Y,CD-e,0,uv('black')); s.cap(o-HW+e,o-HW+e+.5,B+y,CD-e,0,uv('black'));s.cap(o+HW-e-.5,o+HW-e,B+y,CD-e,0,uv('black'));
    }
    s.cap(o-HW,o+HW,B+4.5,CD-.25,CD,uv('black')); s.surface(o-HW,o+HW,B+4.42,B+4.5,-.4,uv('black'));
    detail(()=>{for(let q=-9;q<=9;q+=1.5)box(s,o+q-.06,o+q+.06,B+3.33,B+3.46,.6,CD-.9,'bronze');
      for(const d of [2,5])for(let q=-8.25;q<9;q+=3)s.cap(o+q-.18,o+q+.18,B+3.44,d+.36,d,uv('light'));});
    // Split-stone posts beside it.
    for(const e of [-12.2,12.2]){
      const lo=W/2+e, w=.95; post(lo-w,lo+w,-7.1,-5.2,-1.6,3.4);
      lump(lo-w,lo+w,-7.1,-5.2,3.4,4.3,'trim'); lump(lo-w-.16,lo+w+.16,-7.26,-5.04,4.3,4.6,'trim',{under:'shade'});
      lump(lo-w-.3,lo-w+.0,-5.3,-.4,-3,.35,'petal');
    }
    // Floor under the canopy and two steps to the drive.
    for(const [e,y] of [[0,0],[.36,-.15]]){flat(W/2-11-e,W/2+11+e,-9-e,0,y,'step');
      [[side(W/2-11-e,-9-e,W/2+11+e,-9-e)],[side(W/2+11+e,-9-e,W/2+11+e,0)],[side(W/2-11-e,0,W/2-11-e,-9-e)]].forEach(([g])=>g.surface(0,g.length,B+(y?-3:-.15),B+y,0,uv('petal')));}
    // Flag poles without flags.
    for(const e of [-10.4,10.4]){const l=W/2+e;lump(l-.07,l+.07,-10.6,-10.46,-3,10,'cream');lump(l-.3,l+.3,-10.83,-10.23,-3,.1,'petal');}
    // Planters before the windows, rounded towards the entrance.
    for(const [far,near] of [[7,25.2],[70,55.2]]){
      const o=near>far?1:-1, r=2.1, t0=-1.4, t1=-1.4-2*r, end=near-o*r, pts=[[far,t0]];
      for(let i=0;i<=8;i++){const a=-PI/2+PI*i/8;pts.push([end+o*r*cos(a),t0-r-r*sin(a)]);} pts.push([far,t1]);
      const ring=o>0?[...pts].reverse():pts;
      const inner=ring.map(([s,t])=>[s===far?s+o*.3:s-(s-end)*o*0-(Math.abs(s-end)<.01?0:(s-end)*.14),t0-r+(t-(t0-r))*.86]);
      ring.forEach((p,i)=>{const j=(i+1)%ring.length,g=side(...p,...ring[j]);if(g.length<.05)return;
        g.surface(0,g.length,B-3.5,B+.5,0,uv('petal'));plane([X(...p,.5),X(...ring[j],.5),X(...inner[j],.5),X(...inner[i],.5)],'trim');
        const v=side(...inner[i],...inner[j]);v.surface(0,v.length,B+.5,B+1,0,uv('leaf',.1,.1+min(.8,v.length/12),.3,.2));});
      const top=inner.map(([s,t])=>X(s,t,1)), mid=X((far+near)/2,t0-r,1.12);
      top.forEach((p,i)=>plane([mid,p,top[(i+1)%top.length]],[[.5,.5],[(i%4)/4,.1],[(i%4+1)/4,.1]].map(([a,b])=>uv('leaf',a,a,b,b)[0])));
    }
  };
  const FR=side(0,0,W,0), BK=side(W,D,0,D);
  long(FR,true); long(BK,false);

  // Ends. o metres out, q metres behind the front; the south is the mirror of the north.
  const hole=(c,w,f,h,q,name,span=[0,1])=>({c,w,f,h,q,n:1,draw:(s,{a,b,d})=>{put(s,a,b,B+f,B+h,d,name,0,1,...span);}});
  for(const south of [0,1]){
    const seg=(o,q,O,Q)=>south?side(W+O,Q,W+o,q):side(-o,q,-O,Q), P=(o,q,y)=>X(south?W+o:-o,q,y), out=way(south?1:-1,0);
    // A wall whose features are given from the rear end, as seen on the north side.
    const w=(o,q,O,Q,y,Y,list,skin=stone,d=0)=>{const s=seg(o,q,O,Q),L=s.length;wall(s,0,L,y,Y,list.map(h=>south?{...h,c:L-h.c}:h),skin,'jamb',d);return s;};
    const up=['attic0',[0,1]];
    // Rear and front corners of the main block, with one tall window each.
    for(const [q,Q,c] of [[D,28,5],[5.8,0,2.9]]){
      const s=w(0,q,0,Q,G,TOP,[hole(c,2.45,G+.3,13.6,.8,'win'+(south+(q>9?1:2))),hole(c,2.1,BAND+.05,ATTIC-.15,.5,'attic'+(q>9?0:2))]), L=s.length, m0=south?L-c:c;
      mould(s,-.02,L+.02,COL+.02,0,.3,.28);mould(s,-.02,L+.02,BAND-.35,0,.4,.4);mould(s,-.02,L+.02,ATTIC-.08,0,.4,.36);
      box(s,m0-.28,m0+.28,B+13.6,B+14.3,-.02,.2,'trim');
      area(s,-.3,L+.3,-6,4.2,.3,rough); box(s,-.3,L+.3,B+4.2,B+G,-.02,.5,'trim');
    }
    { // Main wall above the lower bays.
      const list=[]; for(const c of [2.6,6.9,11.2,15.4,19.6]){list.push(hole(c,1.7,BAND+.05,ATTIC-.15,.45,'attic'+pick(c,south,3)));if(c<6||c>17)list.push(hole(c,1.7,12.9+.3,COL-.2,.45,'attic'+pick(c,south+5,3)));}
      const s=w(0,28,0,5.8,BLOCK-.6,TOP,list),L=s.length;
      mould(s,0,L,COL+.02,0,.3,.28);mould(s,0,L,BAND-.35,0,.4,.4);mould(s,0,L,ATTIC-.08,0,.4,.36);
    }
    // Square bay.
    const crown=(s,y)=>{const L=s.length;mould(s,-.25,L+.25,y-2.1,0,.25,.26);mould(s,-.4,L+.4,y-.55,0,.4,.5);};
    const ends=[[0,28,OUT,28,3.2],[OUT,28,OUT,BC+RB,2.5],[OUT,BC-RB,OUT,5.8,2.6],[OUT,5.8,0,5.8,3.2]];
    ends.forEach(([o,q,O,Q,c],i)=>{const s=w(o,q,O,Q,G-.4,BLOCK,[hole(c,2.2,G,9.9,.7,'win'+(i+south)%4,[.05,.67])]);
      crown(s,BLOCK); area(s,-.12,s.length+.12,-6,G-.4,.12,stone); box(s,-.15,s.length+.15,B+G-.4,B+G,-.02,.3,'trim');
      detail(()=>{for(let y=G+.6;y<10.1;y+=.6)for(const [a,b] of [[0,(south?s.length-c:c)-1.3],[(south?s.length-c:c)+1.3,s.length]])if(b-a>.2)s.surface(a,b,B+y,B+y+.05,.012,uv('jamb'));});});
    plane([P(0,28,BLOCK-.05),P(OUT,28,BLOCK-.05),P(OUT,5.8,BLOCK-.05),P(0,5.8,BLOCK-.05)],'deck');
    // Round bay: five windows on a drum that stands on short posts.
    const N=[], turns=[]; let a=-90; const pier=180-5*26; for(let i=0;i<11;i++)turns.push(i%2?26:pier/6);
    for(const t of turns){if(t>20){N.push([a,a+13,1,0],[a+13,a+26,1,.5]);}else N.push([a,a+t,0]);a+=t;}
    const pt=(g,r=RB)=>[OUT+r*cos(g*PI/180),BC-r*sin(g*PI/180)];
    const deg=[...N.map(v=>v[0]),90], poly=r=>deg.map(g=>pt(g,r));
    // Curved moulding between two angles, d to e metres out of the drum.
    const lip=(g,h,y,Y,d,e)=>{const [a,b,c,f]=[[g,d],[h,d],[h,e],[g,e]].map(([v,r])=>pt(v,RB+r)), s=seg(...f,...c);
      s.surface(0,s.length,B+y,B+Y,0,uv('trim'));plane([a,b,c,f].map(p=>P(...p,Y)),'trim');plane([a,b,c,f].map(p=>P(...p,y)),'shade',[0,-1,0]);};
    N.forEach(([g,h,win,part],i)=>{
      const s=seg(...pt(g),...pt(h)), L=s.length, p=south&&win?.5-part:part, name='win'+(floor(i/3)+south*2)%4;
      if(win){const l=pt(g,RB-.6), r=pt(h,RB-.6), v=seg(...l,...r); put(v,0,v.length,B+4.3,B+14,0,name,.5-p,1-p);
        plane([P(...pt(g),4.3),P(...pt(h),4.3),P(...r,4.3),P(...l,4.3)],'step'); plane([P(...pt(g),14),P(...pt(h),14),P(...r,14),P(...l,14)],'shade',[0,-1,0]);
        area(s,0,L,14,BOW,0,stone);
      }else{ area(s,0,L,G-.4,BOW,0,stone);
        for(const [e,f] of [[g,-1],[h,1]]){const A=[P(...pt(e),4.3),P(...pt(e),14),P(...pt(e,RB-.6),14),P(...pt(e,RB-.6),4.3)];const c=e*PI/180;
          plane(A,'jamb',way((south?1:-1)*-sin(c)*f,-cos(c)*f));}
        const b=pt((g+h)/2,RB-.5), [bs,bt]=[south?W+b[0]:-b[0],b[1]]; lump(bs-.4,bs+.4,bt-.4,bt+.4,-6,2.6,'petal');
      }
      {const f=seg(...pt(g,RB+.12),...pt(h,RB+.12));f.surface(0,f.length,B+2.9,B+4.3,0,uv('trim'));} lip(g,h,4.1,4.4,0,.3); lip(g,h,2.6,2.9,-.01,.3);
      lip(g,h,14.05,14.3,0,.25); lip(g,h,BOW-.45,BOW,-.05,.38);
      const l=pt(g,RB-2), r=pt(h,RB-2), v=seg(...l,...r); if(win)put(v,0,v.length,B-1.2,B+2.7,0,'low',part*.5,part*.5+.25);else v.surface(0,v.length,B-1.2,B+2.7,0,uv('black'));
      plane([P(...pt(g),2.6),P(...pt(h),2.6),P(...r,2.6),P(...l,2.6)],'shade',[0,-1,0]);
      plane([P(...pt(g),BOW),P(...pt(h),BOW),P(OUT,BC,BOW)],'deck');
      
    });
    for(const f of [1,-1]){const s=f>0?seg(OUT,BC+RB,OUT,BC+RB-2.1):seg(OUT,BC-RB+2.1,OUT,BC-RB);s.surface(0,s.length,B-6,B+3,-.02,uv('petal'));}
    // The drum runs back to the main wall above the square bay.
    for(const [q,f] of [[BC+RB,1],[BC-RB,-1]]){const s=f>0?seg(0,q,OUT,q):seg(OUT,q,0,q);area(s,0,s.length,BLOCK-.1,BOW,0,stone);box(s,0,s.length,B+BOW-.45,B+BOW,-.02,.38,'trim');}
    plane([P(0,BC+RB,BOW),P(OUT,BC+RB,BOW),P(OUT,BC-RB,BOW),P(0,BC-RB,BOW)],'deck');
  }

  // Roof: parapet, garden with a railing, two courts, the house with the dome.
  const inner=.45, rim=[[0,0],[W,0],[W,D],[0,D]], low=rim.map(([s,t])=>[s?W-inner:inner,t?D-inner:inner]);
  rim.forEach((p,i)=>{const j=(i+1)%4,s=side(...low[j],...low[i]);plane([X(...p,TOP),X(...rim[j],TOP),X(...low[j],TOP),X(...low[i],TOP)],'trim');s.surface(0,s.length,B+DECK,B+TOP,0,uv('jamb'));
    const o=side(...p,...rim[j]);box(o,-.08,o.length+.08,B+TOP-.24,B+TOP,-.02,.08,'trim');});
  const tiles=(a,b,t,T)=>{const n=max(1,Math.round((b-a)/8)),q=max(1,Math.round((T-t)/8));for(let i=0;i<n;i++)for(let j=0;j<q;j++)flat(a+(b-a)*i/n,a+(b-a)*(i+1)/n,t+(T-t)*j/q,t+(T-t)*(j+1)/q,DECK,'deck');};
  tiles(inner,W-inner,inner,CT[0]);tiles(inner,W-inner,CT[1],D-inner);
  {let a=inner;for(const [l,r] of [...COURTS,[W-inner,0]]){tiles(a,l,CT[0],CT[1]);a=r;}}
  for(const [l,r] of COURTS){
    const q=[[l,CT[0]],[r,CT[0]],[r,CT[1]],[l,CT[1]]];
    q.forEach((p,i)=>{const s=side(...q[(i+1)%4],...p);area(s,0,s.length,4.5,DECK,0,['court',8,5]);box(s,-.3,s.length+.3,B+DECK,B+DECK+.9,-.3,0,'trim');});
    flat(l,r,CT[0],CT[1],4.6,'step');
  }
  { // Closed roof house with three posts in the middle and the dome behind them.
    const [a,b,t,T]=HOUSE, q=[[a,t],[b,t],[b,T],[a,T]];
    q.forEach((p,i)=>{const s=side(...p,...q[(i+1)%4]),L=s.length;area(s,0,L,DECK,HT-.3,0,stone);box(s,-.12,L+.12,B+HT-.3,B+HT,-.3,.12,'trim');});
    for(let i=0;i<4;i++)flat(a+(b-a)*i/4,a+(b-a)*(i+1)/4,t,T,HT-.32,'deck');
    for(const e of [-3.75,0,3.75])lump(W/2+e-.3,W/2+e+.3,t-.45,t+.3,DECK,HT+.45,'trim');
    const c=[W/2,18.4], R=4.1, H=3.75, y0=HT-.6, n=20, m0=5, dp=(i,j)=>{const g=i/n*2*PI,h=j/m0*PI/2;return X(c[0]+R*cos(h)*cos(g),c[1]+R*cos(h)*sin(g),y0+H*sin(h));};
    for(let i=0;i<n;i++){const g=(i+.5)/n*2*PI;for(let j=0;j<m0;j++){
      const last=j===m0-1, v=way(cos(g),sin(g),.6), uvs=[[0,j],[0,j+1],[1,j+1],[1,j]].map(([a,b])=>uv('dome',a,a,1-b/m0,1-b/m0)[0]);
      if(last)plane([dp(i,j),dp(i,j+1),dp(i+1,j)],[uvs[0],uvs[1],uvs[3]],v);else plane([dp(i,j),dp(i,j+1),dp(i+1,j+1),dp(i+1,j)],uvs,v);}}
    lump(c[0]-.3,c[0]+.3,c[1]-.3,c[1]+.3,y0+H-.12,y0+H+.25,'patina');
    // Ribs stand proud of the copper.
    detail(()=>{for(let i=0;i<n;i+=2)for(let j=0;j<m0-1;j++){const f=(q,e,o)=>{const g=i/n*2*PI,h=q/m0*PI/2,k2=R+o;return X(c[0]+k2*cos(h)*cos(g)-e*sin(g),c[1]+k2*cos(h)*sin(g)+e*cos(g),y0+(H+o)*sin(h));};
      const g=i/n*2*PI;plane([f(j,-.06,.1),f(j+1,-.06,.1),f(j+1,.06,.1),f(j,.06,.1)],'patina',way(cos(g),sin(g),.6));
      for(const e of [-1,1])plane([f(j,e*.06,-.02),f(j+1,e*.06,-.02),f(j+1,e*.06,.1),f(j,e*.06,.1)],'patina',way(-e*sin(g),e*cos(g)));}});
  }
  // Beds behind the parapet, bushes in them, and the pale railing.
  const bush=(s,t,r,h,name)=>{const n=6,seed=floor(s*7+t*3),stem=h*.3,p=(i,f,y,l)=>{const a=(i%n)/n*2*PI+seed,q=r*f*(.7+.6*hash(seed+i%n,l+2));return X(s+q*cos(a),t+q*sin(a),DECK+.6+y+h*.12*hash(seed+l,i%n));};
    for(let i=0;i<n;i++){const a=(i+.5)/n*2*PI+seed,c=(a,b)=>uv(name,a,a,b,b)[0],u=i/n,w=u+.16, L=[[.35,stem],[1,h*.5],[.72,h*.82]];
      for(let l=0;l<2;l++)plane([p(i,...L[l],l),p(i,...L[l+1],l+1),p(i+1,...L[l+1],l+1),p(i+1,...L[l],l)],[c(u,1-l*.4),c(u,.6-l*.4),c(w,.6-l*.4),c(w,1-l*.4)],way(cos(a),sin(a),l?.6:-.4));
      plane([p(i,...L[2],2),X(s,t,DECK+.6+h),p(i+1,...L[2],2)],[c(u,.2),c(u+.07,0),c(w,.2)],[0,1,0]);}
    lump(s-.08,s+.08,t-.08,t+.08,DECK,DECK+.7+stem+h*.12,'bark');};
  const bed=(a,b,t,T)=>{for(let i=0,n=max(1,Math.round((b-a)/9));i<n;i++)lump(a+(b-a)*i/n,a+(b-a)*(i+1)/n,t,T,DECK,DECK+.65,'leaf');};
  bed(1.6,W-1.6,1.3,3.4);bed(1.6,W-1.6,D-3.2,D-1.4);bed(1.3,3.4,5,D-5);bed(W-3.4,W-1.3,5,D-5);
  for(let i=0;i<24;i++){const s=2.8+i*(W-5.6)/23+(hash(i,4)-.5)*2.8;if(hash(i,9)<.16)continue;bush(s,2.5+(hash(i,5)-.5)*.8,1+.9*hash(i,6),1.5+1.7*hash(i,7),[6,14].includes(i)?'red':'leaf');}
  for(let i=0;i<9;i++)bush(5+i*(W-10)/8+(hash(i,24)-.5)*4,D-2.4,1+.8*hash(i,16),1.4+1.4*hash(i,17),'leaf');
  detail(()=>{for(const [s,l] of [[FR,W],[side(W,0,W,D),D],[BK,W],[side(0,D,0,0),D]]){
    for(const y of [.35,1.1])box(s,.3,l-.3,B+TOP+y-.05,B+TOP+y,-.3,-.25,'cream');
    const n=Math.round((l-.6)/2.4);for(let i=0;i<=n;i++){const p=.3+(l-.68)*i/n;{s.surface(p,p+.08,B+TOP,B+TOP+1.15,-.24,uv('cream'));s.end(p,B+TOP,B+TOP+1.15,-.32,-.24,uv('cream'));s.end(p+.08,B+TOP,B+TOP+1.15,-.24,-.32,uv('cream'));}}}});

  const asset=await pack(k,png), local=p=>p.map(([a,b])=>[a-x,b-z]), O=site.base;
  const body=(p,lo,h)=>({pts:local(p),low:O+lo,h:O+h}), coll=[body(rect(0,W,0,D),-6,TOP),body(rect(HOUSE[0],HOUSE[1],HOUSE[2],HOUSE[3]),TOP-1,HT),body(rect(W/2-3,W/2+3,15.4,21.4),HT-.5,26.4),
    body(rect(W/2-10.2,W/2+10.2,-8.4,0),3.45,4.5),...[-12.2,12.2].map(e=>body(rect(W/2+e-1,W/2+e+1,-7.2,-5.1),-5,4.6)),
    body(rect(7,24.4,-5.6,-1.4),-5,1),body(rect(56,70,-5.6,-1.4),-5,1)];
  const pale=0xb2aea7, far=[farBlock(local(rect(0,W,0,D)),O+TOP,pale),farBlock(local(rect(HOUSE[0],HOUSE[1],HOUSE[2],HOUSE[3])),O+HT,pale,O+TOP-1),farBlock(local(rect(W/2-3,W/2+3,15.4,21.4)),O+26.9,0x86a08a,O+HT-1)];
  for(const south of [0,1]){
    const S=o=>south?W+o:-o, r=(a,b,t,T)=>rect(min(S(a),S(b)),max(S(a),S(b)),t,T);
    const g=[90,60,30,0,-30,-60,-90].map(a=>M(S(OUT+RB*cos(a*PI/180)),BC-RB*sin(a*PI/180)));
    coll.push(body(r(-.2,OUT,5.8,28),-6,BLOCK),body(south?[...g]:[...g].reverse(),-6,BOW));
    far.push(farBlock(local(r(0,OUT,5.8,28)),O+BLOCK,pale),farBlock(local(r(0,OUT+RB-1.2,BC-5,BC+5)),O+BOW,pale));
  }
  return {asset,coll,far};
}
