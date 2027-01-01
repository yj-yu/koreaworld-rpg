// Jungmyeongjeon of Deoksugung in Jeong-dong: the library of the palace, first
// finished about 1899, rebuilt in brick with verandas after a fire in 1901 and
// repaired in 2009 (Historic Site 124).
// Sources: OpenStreetMap way 646147127 and its roof parts 776578040 to 776578043
// (outline of the eaves, ridges and hips), three photographs of the south and east
// sides after the repair, one from before it, on Wikimedia Commons. All heights and the
// bays come from a photograph square to the front, to about 0.15 m.
// Estimates: the north side, the closed north end of the west side (behind the
// four arches seen in the photographs), the depth of the verandas, the lit rooms.
// The real yard is level; the elevation grid climbs over the foot of the north side.
// Lamps, flower beds and the well in front are left out.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { farBlock, fix } from './shared.mjs';
import { masonry } from './masonry.mjs';

const {floor,min,max,cos,sin,PI,round}=Math;
// The front looks south. u runs along it from the west corner, v out to the yard.
const O=[-491.47,-15.07], U=[.99954,.0303], V=[-.0303,.99954];
const P=(u,v)=>[O[0]+u*U[0]+v*V[0],O[1]+u*U[1]+v*V[1]];
const G=37.2, W=21.1, D=21.3, WEST=17.1, STEP=6.7, C=W/2;   // yard, width, depth of the east and the west side
const F=1.1, IMP=3.72, F2=5.1, IMP2=7.24, TOP=8.8, EAVE=8.95, OVER=1, PITCH=.34;
const T=.6, IN=2.9;                                          // thickness of the arcade, line of the inner walls
const FRONT=[-8.9,-6.16,-3.42,0,3.42,6.16,8.9].map((c,i)=>({c:C+c,w:i===3?2.24:2.04}));
const EAST=Array.from({length:8},(_,i)=>({c:1.6+i*(D-3.2)/7,w:1.92}));   // from the front backwards
const WESTB=[1.6,4.34,7.08,9.82].map(c=>({c,w:2.04})), CLOSED=11.2;

export function place(heightAt) {
  const [x,z]=P(C,-9.5), g=heightAt(x,z), pin=P(C,-1);
  return {
    id:'jungmyeongjeon',near:400,name:'덕수궁 중명전',english:'Jungmyeongjeon Hall',gu:'중구',x,z,h:fix(G+12.95-g),r:18,
    base:fix(G-g),
    tile:'-1_-1',
    parcels:[
      {index:121,was:7,h:6.5,tint:[124,90,78],at:[-484.6,-30.8],key:'968112677cfe3292e9b08d14b4af097e86a1fe4fd5449992e2632f5d51b245f4',
        pts:[[16.5,-4.5],[4.5,-4.5],[4.5,-15.5],[16.5,-15.5]].map(p=>P(...p).map(fix)).reverse()},
      // The yards west of the wall: cut back to it, the photographs show a path along the house.
      {index:136,was:7,h:7,at:[-499.2,-33.2],key:'e4d155aeca1139f175671ae657174ede4c69ff5f54dae8088286aeb607b0b5bf',
        pts:[[-497.6,-28.1],[-497.6,-29.4],[-503.5,-29.8],[-503,-37.6],[-502,-37.6],[-502,-37.7],[-497.6,-37.46]]},
      {index:137,was:7,h:7,at:[-499.2,-20.4],key:'9e11fcca1c68f380a0a91d1205e536472e2a212bb8b28ecf542fdc81d4aa21e6',
        pts:[[-497.4,-15.45],[-500.3,-15.6],[-500,-20],[-504,-20.3],[-503.7,-26],[-497.4,-25.4]]},
    ],
    bare:[['-1_-1',[121,136,137]]],
    pins:[{x:fix(pin[0]),z:fix(pin[1]),h:12,name:'덕수궁 중명전',english:'Jungmyeongjeon Hall'}],
  };
}

// The board over the door reads from the right to the left.
const glyphs={
  重:'82 32/13 d3/34 b4 b8 38 34/36 b6/71 7c/2a ca/0c dc',
  明:'11 51 5a 1a 11/15 55/81 c1 cc ac/81 88 6c/84 c4/87 c7',
  殿:'11 61/61 64/14 64/11 18 0c/35 38/55 58/26 66/18 68/38 1b/58 7b/91 94/91 c1/c1 c4/96 d6/d6 8c/96 dc',
};

export async function build(site) {
  const k=kit(site,[['stone',[162,158,147]],['dim',[116,113,106]],['cement',[126,132,136]],['deep',[56,56,56]],['jamb',[112,72,58]],
    ['iron',[84,91,90]],['timber',[122,82,56]],['plaster',[204,200,188],[15,13,10]],['frame',[43,38,35],[8,7,6]],['gold',[190,158,84],[62,50,28]],['board',[28,27,27]]],.85,512);
  const {cell,uv,png,face,box,put,detail}=k, {x,z,base:B}=site;
  const m=masonry(k,P,B), {at,dir,side,plane,area,wall,hip,cap,block,line}=m;

  // Red and grey brick in courses of 7 cm: 3.0 by 2.94 m and 2.0 by 1.4 m.
  const bond=(tone,joint,n)=>(u,v,i,j)=>{
    const row=floor(j/7), a=(i+(row%2?11:0))%n, q=floor(a/21), gap=j%7===6||a%21===0, t=hash(q,row+2), o=hash(q+9,row);
    return pair(gap?joint:tone(t,o).map(c=>c*(.95+.08*hash(i>>1,j))),[4,3,3]);
  };
  cell('brick',0,0,252,252,(u,v,i,j)=>bond((t,o)=>o>.94?[112,96,90]:o<.08?[98,64,56]:mix([143,96,79],[115,75,64],t),[139,116,104],252)(u,v,i,j));
  cell('ash',254,0,168,140,(u,v,i,j)=>bond((t,o)=>o>.93?[92,95,97]:mix([134,137,137],[108,111,112],t),[150,150,146],168)(u,v,i,j));
  const flecks=(tone,a=.12)=>(u,v,i,j)=>pair(tone.map(c=>c*(1-a+a*1.4*hash(i,j)+.06*hash(i>>3,j>>3))),[4,4,4]);
  cell('granite',254,142,168,60,(u,v,i,j)=>{const [a,b]=flecks([170,164,150])(u,v,i,j);return [i%56===0?a.map(c=>round(c*.72)):a,b];});
  // Two rings of brick on end round an arch.
  cell('ring',424,0,40,48,(u,v,i,j)=>pair(i%10===0||j<2||j===23||j===24?[96,60,50]:mix([148,97,80],[124,80,67],hash(floor(i/10),j>24?1:0)),[4,3,3]));
  // Dentils: two rows of brick ends over shadow, 1.4 by 0.2 m.
  cell('dentil',254,204,140,20,(u,v,i,j)=>{const on=j<9?i%14<8:(i+7)%14<8;return pair(j===9||j===19?[70,64,60]:on?[142,136,126]:[52,46,43],[3,3,3]);});
  // Sash in a dark frame with lace behind it, 1 by 1.95 m.
  for(let n=0;n<4;n++)cell('sash'+n,254+n*64,226,62,122,(u,v,i,j)=>{
    const h=i<31?i:61-i;
    if(h<5||j<5||j>114)return pair(h===4||j===4?[30,27,25]:[52,45,41],[8,7,6]);
    if(j>56&&j<62||i===21||i===22||i===39||i===40||j===22||j===39||j===79||j===96)return pair([47,41,38],[8,7,6]);
    const fold=.5+.5*sin(i*.9+n), open=n===1&&h>22;
    return pair(open?mix([62,68,72],[34,37,40],v):mix([104,106,104],[62,64,66],fold*.6+.4*v),n===1||n===3?mix([204,176,124],[138,112,74],v):[9,10,13]);
  });
  // Panelled double door with a broad head, 2.05 by 2.75 m.
  cell('door',424,50,84,112,(u,v,i,j)=>{
    const h=i<42?i:83-i, e=h===12||h===22||h===27||h===37, side_=h>11&&h<23||h>26&&h<38, box_=side_&&(j>28&&j<62||j>78&&j<102)&&(e||j===29||j===61||j===79||j===101);
    return pair(h>40||j===20||j===21||h===5&&j>21?[14,14,15]:box_?[56,55,55]:[36,35,36],[4,4,4]);
  });
  // Slates, 4.8 by 4.8 m.
  cell('slate',0,254,240,240,(u,v,i,j)=>{const r=floor(j/12), a=(i+(r%2?8:0))%240, q=floor(a/16);
    return pair([116,121,122].map(c=>c*(j%12===11?.74:a%16===0?.84:.93+.12*hash(q,r)+.03*hash(i>>1,j>>1))),[4,4,4]);});
  // Boards of the eaves, 1.2 by 1 m.
  cell('boards',424,164,60,38,(u,v,i,j)=>pair([128,84,57].map(c=>c*(i%10===0?.66:.95+.08*hash(floor(i/10),3))),[6,4,3]));

  const RED=['brick',3,2.94,.42,.14,2/252], ASH=['ash',2,1.4,.5,.14], GRAN=['granite',2.4,.8,.8,.2], SLATE=['slate',4.8,4.8,.48,.48,3/240];
  // Mouldings between the storeys: dentils, a dark ledge, a pale plinth of the rail.
  const course=(s,l,r)=>{
    for(let a=l-.08;a<r+.07;a+=1.4){const b=min(r+.08,a+1.4);put(s,a,b,B+4.72,B+4.92,.08,'dentil',0,(b-a)/1.4);}
    s.cap(l-.08,r+.08,B+4.72,.08,0,uv('deep'));
    box(s,l-.17,r+.17,B+4.92,B+5.04,0,.17,'dim'); box(s,l-.1,r+.1,B+5.04,B+F2+.08,0,.1,'stone');
  };
  const gaps=(L,bays)=>{const e=[0,...bays.flatMap(o=>[o.c-o.w/2,o.c+o.w/2]),L], out=[];for(let i=0;i<e.length;i+=2)out.push([e[i],e[i+1]]);return out;};
  // Foot of a wall: grey piers, red panels, a granite band.
  const foot=(s,L,bays,vents=[])=>{
    s.surface(-.05,L+.05,B-5,B+.07,.05,uv('dim')); s.cap(-.05,L+.05,B+.07,0,.05,uv('stone')); area(s,0,L,.07,.75,0,RED);
    for(const [a,b] of gaps(L,bays))area(s,a-.025,b+.025,.07,.75,.025,ASH);
    area(s,-.04,L+.04,.75,F,.04,GRAN); s.cap(-.04,L+.04,B+.75,.04,0,uv('dim')); s.cap(-.04,L+.04,B+F,-.02,.04,uv('stone'));
    detail(()=>{for(const c of vents){box(s,c-.31,c+.31,B+.24,B+.62,0,.03,'iron');s.surface(c-.25,c+.25,B+.3,B+.56,.035,uv('board'));}});
  };
  const axes=s=>[[1,0,0],[0,0,1]].map(a=>s.p(...a).map((v,i)=>v-s.p(0,0,0)[i]));
  // Granite rail on turned posts between l and r, d behind the face of the wall.
  const rail=(s,l,r,f,d,count,round_,coarse=4)=>{
    box(s,l,r,B+f,B+f+.13,d-.13,d+.16,'stone'); box(s,l,r,B+f+.74,B+f+.87,d-.13,d+.15,'stone'); s.cap(l,r,B+f+.74,d+.15,d-.13,uv('dim'));
    if(round_&&count>2)detail(()=>{for(const q of [.5,1,1.5])s.surface(l+q-.06,l+q+.06,B+f+.02,B+f+.065,d+.165,uv('deep'));});
    s.surface(r,l,B+f+.74,B+f+.87,d-.13,uv('stone')); s.surface(r,l,B+f,B+f+.13,d-.13,uv('stone'));
    const [X,Z]=axes(s), n=round_&&coarse!==4?6:coarse, prof=round_?[[.055,.13],[.1,.25],[.045,.52],[.075,.74]]:[[.06,.13],[.11,.27],[.06,.74]];
    for(let e=0;e<count;e++){const q=l+(e+.5)*(r-l)/count;
      for(let j=1;j<prof.length;j++)for(let i=0;i<n;i++){const [b,h]=[i/n*2*PI,(i+1)/n*2*PI], [r0,y0]=prof[j-1], [r1,y1]=prof[j], t=(b+h)/2;
        const pt=(t,R,H)=>s.p(q+R*cos(t),B+f+H,d+R*sin(t));
        plane([pt(b,r0,y0),pt(b,r1,y1),pt(h,r1,y1),pt(h,r0,y0)],'cement',X.map((v,w)=>v*cos(t)+Z[w]*sin(t)));}}
  };
  // Arcade of one storey: floor f, spring y, wall up to Y. bays [{c, w, rail}] in
  // rising order along the strip. head is the drawing of the spandrels.
  const arcade=(s,L,bays,f,y,Y,{head=RED,thick=T,rise=.55,ringed=true,fine=false,N=fine?8:6}={})=>{
    const [X]=axes(s), G_=gaps(L,bays);
    const inner=(pts,name)=>{plane(pts.map(([a,h])=>s.p(a,B+h,-thick)),uv(name,0,min(1,Math.abs(pts[0][0]-pts[2][0])/3),1,1-min(1,(pts[1][1]-pts[0][1])/2.94)),axes(s)[1].map(v=>-v));};
    G_.forEach(([l,r],i)=>{
      const e0=i?.05:0, e1=i+1<G_.length?.05:0;
      area(s,l,r,f,f+.92,0,ASH); area(s,l,r,f+.92,y-.12,0,RED); area(s,l,r,y,Y,0,head);
      box(s,l-e0,r+e1,B+f+.9,B+f+.98,-.05,.06,'grey'); box(s,l-e0,r+e1,B+y-.12,B+y,-.05,.07,'dim');
      if(r-l>.05)inner([[l,f],[l,Y],[r,Y],[r,f]],'brick');
      for(const [a,on,w] of [[l,i>0,-1],[r,i+1<G_.length,1]])if(on){
        const jamb=(h,H,c)=>plane([s.p(a,B+h,0),s.p(a,B+H,0),s.p(a,B+H,-thick),s.p(a,B+h,-thick)],c,X.map(v=>v*w));
        jamb(f,f+.92,uv('ash',0,thick/2,1,.35)); jamb(f+.92,y,uv('brick',0,thick/3,1,1-(y-f-.92)/2.94));
      }
    });
    for(const {c,w,rail:railed} of bays){
      const a=w/2, on=(g,h,i)=>{const t=PI-PI*i/N;return [c+(a+g)*cos(t),y+(rise+h)*sin(t)];};
      for(let i=0;i<N;i++){
        const A=on(0,0,i),E=on(0,0,i+1),Q=on(.25,.24,i),R=on(.25,.24,i+1), p=([q,h],d)=>s.p(q,B+h,d);
        m.sheet(m.flat(s),[A,[A[0],Y],[E[0],Y],E],...head);
        if(ringed){face([p(A,.05),p(Q,.05),p(R,.05),p(E,.05)],uv('ring')); if(fine)face([p(Q,.05),p(Q,0),p(R,0),p(R,.05)],uv('jamb'));}
        face([p(A,ringed?.05:0),p(E,ringed?.05:0),p(E,-thick),p(A,-thick)],uv(ringed?'brick':'ash',0,.1,1,.8));
        if(i%2){const S=on(0,0,i-1);inner([S,[S[0],Y],[E[0],Y],E],'brick');}
      }
      if(railed!==false)rail(s,c-a,c+a,f,-.3,L===W?6:5,fine||L===W,fine?6:L===W?4:f>2?3:4);
    }
  };
  let seed=1;
  const head_=(s,{a,b,f,h,d})=>{
    put(s,a,b,B+f,B+h,d,'sash'+floor(hash(++seed,8)*4)); box(s,a-.08,b+.08,B+f-.12,B+f,-.02,.08,'dim');
    detail(()=>{for(let i=0;i<4;i++){const l=a-.12+i*(b-a+.24)/4, r=a-.12+(i+1)*(b-a+.24)/4;s.surface(l,r,B+h,B+h+.24,.012,uv('ash',0,.18,.35,.1));}
      box(s,a,b,B+(f+h)/2-.03,B+(f+h)/2+.03,d,d+.05,'frame');});
  };
  const sash=(c,f,up=0)=>({c,w:1,f:f+.75+up,h:f+2.62,rise:.1,n:3,q:.16,draw:head_});
  // up lifts the lower sills where the ground climbs.
  const closed=(s,l,r,cs,up=0)=>{wall(s,l,r,F,4.72,cs.map(c=>sash(c,F,up)),RED,'jamb'); wall(s,l,r,F2-.05,TOP,cs.map(c=>sash(c,F2)),RED,'jamb');};

  // Outer walls, clockwise from the east corner of the front.
  {
    const s=side(W,0,0,0), open=FRONT.map((o,i)=>({...o,rail:i!==3})); // the bays are symmetrical
    foot(s,W,FRONT,[1.6,7.1,14,W-1.6]); course(s,0,W);
    arcade(s,W,open,F,IMP,4.72,{fine:true}); arcade(s,W,open,F2,IMP2,TOP);
  }
  {
    const s=side(0,0,0,-CLOSED); foot(side(0,0,0,-WEST),WEST,WESTB,[1.6,7]); course(side(0,0,0,-WEST),0,WEST);
    arcade(s,CLOSED,WESTB,F,IMP,4.72); arcade(s,CLOSED,WESTB,F2,IMP2,TOP);
    closed(side(0,-CLOSED,0,-WEST),0,WEST-CLOSED,[1.6,4.3],.65);
  }
  for(const [a,b,c,d,cs] of [[0,-WEST,STEP,-WEST,[1.8,4.9]],[STEP,-WEST,STEP,-D,[2.1]],[STEP,-D,W-IN,-D,[1.6,4.4,7.2,10]]]){
    const s=side(a,b,c,d), L=s.length; foot(s,L,[]); course(s,0,L); closed(s,0,L,cs,b===-WEST&&a===0?.65:0);
  }
  {
    const s=side(W-IN,-D,W,-D), one=[{c:1.4,w:1.6}]; foot(s,IN,one); course(s,0,IN); arcade(s,IN,one,F,IMP,4.72); arcade(s,IN,one,F2,IMP2,TOP);
    const e=side(W,-D,W,0), bays=EAST.map(o=>({...o,c:D-o.c})).reverse(); foot(e,D,bays,[4.2,9.4,14.5,19.7]); course(e,0,D); arcade(e,D,bays,F,IMP,4.72); arcade(e,D,bays,F2,IMP2,TOP);
  }
  // Walls inside the verandas.
  {
    const L=W-2*IN, cs=[-6.1,-3.42,3.42,6.1].map(c=>c+L/2), s=side(W-IN,-IN,IN,-IN);
    const door={c:L/2,w:2.05,f:F,h:F+2.72,q:.3,floor:'stone',draw:(s,{a,b,f,h,d})=>{put(s,a,b,B+f,B+h,d,'door');
      detail(()=>{const e=uv('frame');box(s,a,b,B+f+2.2,B+f+2.3,d,d+.08,'frame');for(const [l,r] of [[a,a+.09],[b-.09,b]])s.surface(l,r,B+f,B+h,d+.06,e);for(const q of [-.1,.1])box(s,L/2+q-.025,L/2+q+.025,B+f+1,B+f+1.12,d,d+.07,'cement');});}};
    wall(s,0,L,F,4.72,[...cs.map(c=>sash(c,F)),door],RED,'jamb'); wall(s,0,L,F2-.05,TOP,[...cs,L/2].map(c=>sash(c,F2)),RED,'jamb');
    const w=side(IN,-IN,IN,-CLOSED); closed(w,0,CLOSED-IN,[1.7,4.4,7]); closed(side(IN,-CLOSED,0,-CLOSED),0,IN,[1.3]);
    const e=side(W-IN,-D,W-IN,-IN); closed(e,0,D-IN,[2.5,6.2,9.9,13.6,16.6]);
    detail(()=>{for(const t of [s,w,e])for(const y of [F,F2])t.surface(0,t.length,B+y,B+y+.3,.015,uv('dim'));});
    for(const [a,b,c,d] of [[0,-IN,W,0],[0,-CLOSED,IN,-IN],[W-IN,-D,W,-IN]]){
      const q=(y,n,way)=>{const nu=Math.ceil((c-a)/2.4), nv=Math.ceil((d-b)/2.4);
        for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const u=a+(c-a)*i/nu,U_=a+(c-a)*(i+1)/nu,v=b+(d-b)*j/nv,V_=b+(d-b)*(j+1)/nv;plane([at(u,v,y),at(u,V_,y),at(U_,V_,y),at(U_,v,y)],n,way);}};
      q(F+.003,uv('granite',0,.95,1,0)); plane([at(a,b,F2+.003),at(a,d,F2+.003),at(c,d,F2+.003),at(c,b,F2+.003)],'dim');
      for(const y of [4.66,8.4])plane([at(a,b,y),at(a,d,y),at(c,d,y),at(c,b,y)],'plaster',[0,-1,0]);
    }
  }

  // Porch: grey brick over red piers, a small terrace on top.
  {
    const h=1.82, d=1.7, front=side(C+h,d,C-h,d), l=side(C-h,d,C-h,0), r=side(C+h,0,C+h,d), pier=.7;
    arcade(front,2*h,[{c:h,w:2.24,rail:false}],F,IMP,4.72,{head:ASH,thick:pier,N:8});
    for(const [s,c] of [[l,.95],[r,d-.95]]){foot(s,d,[{c,w:.5}]);arcade(s,d,[{c,w:.5,rail:false}],F,IMP,4.72,{head:ASH,thick:.45,rise:.25,ringed:false,N:6});course(s,.17,d);}
    foot(front,2*h,[]); course(front,0,2*h);
    plane([at(C-h,0,F+.003),at(C-h,d,F+.003),at(C+h,d,F+.003),at(C+h,0,F+.003)],uv('granite',0,1,1,0)); plane([at(C-h,0,F2+.003),at(C-h,d,F2+.003),at(C+h,d,F2+.003),at(C+h,0,F2+.003)],'dim');
    plane([at(C-h,0,4.6),at(C-h,d,4.6),at(C+h,d,4.6),at(C+h,0,4.6)],'plaster',[0,-1,0]);
    const post=(u,v,U_,V_)=>{const q=[[U_,V_],[u,V_],[u,v],[U_,v]];q.forEach((p,i)=>{const s=side(...p,...q[(i+1)%4]),L=s.length;area(s,0,L,F2,F2+.86,0,ASH);box(s,-.03,L+.03,B+F2+.86,B+F2+.94,0,.03,'grey');area(s,0,L,F2+.94,F2+1.1,0,RED);});
      block(u-.06,v-.06,U_+.06,V_+.06,F2+1.1,F2+1.24,'stone',{under:'dim'});};
    for(const q of [-1,1]){const [a,b]=q>0?[C+1.14,C+h]:[C-h,C-1.14];post(a,d-.68,b,d);post(a,.02,b,.5);}
    rail(front,.68,2*h-.68,F2+.05,-.3,6,true,6); rail(l,.68,d-.5,F2+.05,-.3,1,true); rail(r,.5,d-.68,F2+.05,-.3,1,true);
    // Six granite steps, each a little wider than the one above, between two blocks.
    const R=.215;
    for(let i=1;i<=6;i++){const w=1.42+(i-1)*.105, y=F-i*R+.03, v=d+(i-1)*.32; block(C-w,v-.05,C+w,v+.32,i===6?-3:y-R-.04,y,'stone',{top:'granite'});
      if(i>1)for(const q of [-1,1])plane([at(C+q*w,v-.05,-.3),at(C+q*w,v+.32,-.3),at(C+q*w,v+.32,y),at(C+q*w,v-.05,y)],'stone',dir(q,0));}
    { const s=side(C+1.42,d+.045,C-1.42,d+.045); s.surface(0,2.84,B+F-R,B+F,0,uv('granite')); }
    for(const q of [-1,1]){const [a,b]=q>0?[C+1.42,C+1.95]:[C-1.95,C-1.42];block(a,d,b,d+.6,-3,F-.12,'stone');block(a-.03,d,b+.03,d+.64,F-.12,F+.03,'stone',{under:'dim'});}
    // Board over the door, hung in the arch of the front wall.
    const s=side(W,-.62,0,-.62); box(s,C-.56,C+.56,B+3.78,B+4.2,0,.05,'board'); s.surface(W-(C-.56),W-(C+.56),B+3.78,B+4.2,0,uv('board'));
    detail(()=>line(s,'殿明重',C+.02,.33,.022,4.12,'gold',.06,glyphs,1));
  }

  // Hipped slate roof over the main house and the lower ridge of the north range.
  hip(-OVER,-WEST-OVER,W+OVER,OVER,EAVE,PITCH,SLATE); hip(STEP-OVER,-D-OVER,W+OVER,-4,EAVE-.02,PITCH,SLATE);
  const rim=[[W+OVER,OVER],[-OVER,OVER],[-OVER,-WEST-OVER],[STEP-OVER,-WEST-OVER],[STEP-OVER,-D-OVER],[W+OVER,-D-OVER]];
  rim.forEach((p,i)=>{const s=side(...p,...rim[(i+1)%6]), L=s.length;
    box(s,-.1,L+.1,B+EAVE-.13,B+EAVE+.03,-.1,.1,'iron'); s.surface(0,L,B+EAVE-.3,B+EAVE-.13,0,uv('deep'));
    for(let a=0;a<L-.01;a+=2.4){const b=min(L,a+2.4);s.cap(a,b,B+EAVE-.3,0,-OVER-.05,uv('boards',0,(b-a)/2.4,1,0));}});
  const run=OVER+WEST/2, top=EAVE+run*PITCH, side_=(W-STEP)/2+OVER, low=EAVE+side_*PITCH;
  detail(()=>{const a=[-OVER+run,OVER-run,top], b=[W+OVER-run,OVER-run,top]; cap(a,b,'iron',.14);
    for(const [p,q] of [[[-OVER,OVER,EAVE],a],[[-OVER,-WEST-OVER,EAVE],a],[[W+OVER,OVER,EAVE],b],[[STEP-OVER,-D-OVER,EAVE],[W+OVER-side_,-D-OVER+side_,low]],[[W+OVER,-D-OVER,EAVE],[W+OVER-side_,-D-OVER+side_,low]]])cap(p,q,'iron',.12);
    cap([W+OVER-side_,-D-OVER+side_,low],[W+OVER-side_,-9.8,low],'iron',.14);});

  // Dormer over the middle: a tall sash under a flat overhanging lid.
  {
    const v=-.9, y=EAVE+1.9*PITCH, Y=11.1, w=.78, t=side(C+w,v,C-w,v), out=h=>OVER-(h-EAVE)/PITCH;
    t.surface(0,2*w,B+y-.1,B+Y,0,uv('iron')); put(t,.2,2*w-.2,B+y+.1,B+Y-.08,.02,'sash0'); detail(()=>{for(const c of [.17,2*w-.17])box(t,c-.05,c+.05,B+y,B+Y-.05,0,.07,'timber');box(t,.12,2*w-.12,B+y,B+y+.1,0,.09,'timber');box(t,.2,2*w-.2,B+(y+Y)/2-.04,B+(y+Y)/2+.04,.02,.07,'timber');});
    for(const q of [-1,1])plane([at(C+q*w,v,y-.1),at(C+q*w,v,Y),at(C+q*w,out(Y),Y)],uv('slate',0,.8,.9,.2).slice(0,3),dir(q,0));
    block(C-1.05,out(Y+.16)-.05,C+1.05,v+.5,Y,Y+.16,'iron',{under:'deep'});
  }
  // Chimney on the west slope, two flues in each face; the lightning rod.
  {
    const u=2.7,v=-8.9,a=.5,d=.4,H=12.7, q=[[u+a,v+d],[u-a,v+d],[u-a,v-d],[u+a,v-d]];
    q.forEach((p,i)=>{const s=side(...p,...q[(i+1)%4]),L=s.length;area(s,0,L,9.6,H,0,RED);box(s,-.05,L+.05,B+H-.55,B+H-.44,0,.05,'jamb');box(s,-.04,L+.04,B+H-.08,B+H,0,.04,'jamb');
      detail(()=>{for(const c of L>.9?[.3,.7]:[.4])s.surface(c-.12,c+.12,B+H-.34,B+H-.14,.012,uv('board'));});});
    plane(q.map(p=>at(...p,H)),'jamb'); detail(()=>block(8.2,-8.6,8.24,-8.56,12,14.2,'grey'));
  }
  // Rainwater pipes: bent in to the wall under the eaves and at the ledge.
  const pipe=(s,g)=>detail(()=>{
    box(s,g-.05,g+.05,B+.05,B+4.5,.09,.2,'iron'); box(s,g-.05,g+.05,B+4.4,B+5.3,.19,.3,'iron'); box(s,g-.05,g+.05,B+5.2,B+8.2,.09,.2,'iron'); box(s,g-.08,g+.08,B+5.28,B+5.4,.07,.32,'iron');
    const p=(o,y,d)=>s.p(g+o,B+y,d),[X,Z]=axes(s); plane([p(-.05,8.2,.2),p(.05,8.2,.2),p(.05,8.8,OVER),p(-.05,8.8,OVER)],'iron',Z.map((v,i)=>i===1?-1:v));
    for(const q of [-1,1])plane([p(q*.05,8.2,.09),p(q*.05,8.2,.2),p(q*.05,8.8,OVER),p(q*.05,8.8,OVER-.12)],'iron',X.map(v=>v*q));
    box(s,g-.1,g+.1,B+8.78,B+9.02,OVER-.05,OVER+.13,'iron');});
  {const s=side(W,0,0,0), e=side(W,-D,W,0);for(const g of [.22,W-.22,W-12.55])pipe(s,g);for(const g of [.2,D-.3,9.75])pipe(e,g);pipe(side(0,-CLOSED,0,-WEST),.2);}

  const asset=await pack(k,png), local=r=>r.map(p=>P(...p)).map(([a,b])=>[a-x,b-z]);
  const rect=(a,b,c,d)=>[[c,d],[a,d],[a,b],[c,b]], body=(a,b,c,d,h,l=-4)=>({pts:local(rect(a,b,c,d)),low:B+l,h:B+h});
  const solid=[];
  // Piers and rails of the ground floor.
  const line_=(bays,L,box_)=>{for(const [a,b] of gaps(L,bays))solid.push(box_(a,b,4.72));for(const o of bays)if(o.rail!==false)solid.push(box_(o.c-o.w/2,o.c+o.w/2,F+.87));};
  line_(FRONT.map((o,i)=>({...o,rail:i!==3})),W,(a,b,h)=>body(a,-T,b,0,h)); line_(WESTB,CLOSED,(a,b,h)=>body(0,-b,T,-a,h)); line_(EAST,D,(a,b,h)=>body(W-T,-b,W,-a,h)); solid.push(body(W-IN,-D,W,-D+T,F+.87));
  const coll=[body(0,-WEST,W,0,F),body(W-IN,-D,W,-WEST,F),body(IN,-WEST,W-IN,-IN,TOP),body(STEP,-D,W-IN,-WEST,TOP),body(0,-WEST,IN,-CLOSED,TOP),...solid,
    body(-OVER,-WEST-OVER,W+OVER,OVER,EAVE,4.6),body(STEP-OVER,-D-OVER,W+OVER,-WEST,EAVE,4.6),body(4,-13,17,-4,10.6,EAVE),body(8,-9.5,13,-7,12.1,10.6),body(10.5,-18,17,-13,10.6,EAVE),body(C-.8,-5,C+.8,-.8,11.2,EAVE),body(2.2,-9.3,3.2,-8.5,12.7,EAVE),
    body(C-1.82,0,C+1.82,1.7,F),body(C-1.82,1,C-1.12,1.7,6.3),body(C+1.12,1,C+1.82,1.7,6.3),body(C-1.82,0,C+1.82,1.7,5.2,4.5),
    body(C-1.95,1.7,C-1.42,2.3,F),body(C+1.42,1.7,C+1.95,2.3,F),...[1,2,3,4,5,6].map(i=>body(C-1.42-(i-1)*.1,1.65+(i-1)*.32,C+1.42+(i-1)*.1,1.7+i*.32,F-i*.215+.03))];
  const red=0x78574b, slate=0x6c7171, far=[farBlock(local(rect(0,-WEST,W,0)),B+EAVE,red),farBlock(local(rect(STEP,-D,W,-WEST)),B+EAVE,red),farBlock(local(rect(3.5,-14,17.5,-3.5)),B+10.9,slate),farBlock(local(rect(2.2,-9.4,3.2,-8.4)),B+12.7,red)];
  return {asset,coll,far};
}
