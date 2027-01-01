// Main building of Cheongnamdae on the shore of Lake Daecheong, a villa of 1983, open
// to visitors since 2003: two storeys of rubble stone below and white plaster above,
// low hipped roofs of dark green tiles, a tall stone chimney, a round basin on the lawn.
// Sources: OpenStreetMap way 968080608 for the plan (the round bay in the south is the
// basin, the arm in the north the porch); eight photographs of one series on Wikimedia
// Commons (Cheongnamdae main building 1 to 8). The lawn lies SOUTH of the house, the
// drive and the porch lie north. The cameras of three lawn views were solved together
// on the mapped eaves: places along the lawn front fit to about 0.3 m, heights to 5 %.
// Seen: the whole lawn front, the west side at a slant, part of the drive front.
// Estimates: the east end, the rear upper walls, the windows of the west and north,
// the rooms behind the glass, the depth of the loggia, the lit rooms, the gap in the
// veranda wall. The ground is flat in the photographs; the national elevation grid
// falls 7 m across the plan, so the site is levelled (LEVEL) and runs out over 36 m.
// The water of the basin is still. Lift, signs, emblems and furniture are left out.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { farBlock, fix } from './shared.mjs';
import { masonry } from './masonry.mjs';

const {floor,min,max,abs,hypot,cos,sin,PI}=Math;
// u east from the north-west corner of the plan, v south, metres.
const P=(u,v)=>[45016.55+u,122756.19+v], AT=[27.6,20], GROUND=94.6;
// Floors and roofs above the lawn.
const FL=.75, SILL=5.1, BAND=5.4, LOW=3.25, UP=7.4, PITCH=.36, TRIM=.34;
const TOP=11.7;
// Level ground: [z, first x, rises in decimetres for nodes 10 m apart].
const LEVEL=[
  [122710,45010,[-39,-34,-28,-23,-21,-21,-18]],
  [122720,45000,[-16,-16,-14,-11,-10,-10,-10,-11,-12,-14,-16]],
  [122730,44980,[30,13,3,0,-1,-1,-2,-2,-2,-3,-5,-11,-17,-24]],
  [122740,44980,[44,18,4,0,0,0,0,0,0,0,-1,-5,-14,-27]],
  [122750,44970,[85,50,17,1,0,0,0,0,0,0,0,0,-1,-11,-28]],
  [122760,44970,[97,56,18,1,0,0,0,0,0,0,0,0,-1,-11,-29]],
  [122770,44970,[100,58,19,1,0,0,0,0,0,0,0,0,-1,-12,-34]],
  [122780,44970,[93,55,19,1,0,0,0,0,0,0,0,0,-1,-14,-43,-71]],
  [122790,44970,[81,47,16,1,0,0,0,0,0,0,0,0,-1,-16,-50,-84]],
  [122800,44970,[66,36,11,0,0,0,0,0,0,0,0,0,-1,-18,-53,-90]],
  [122810,44970,[49,25,7,0,0,0,0,0,0,0,0,0,-4,-23,-56]],
  [122820,44980,[14]],[122820,45000,[-3,-2,-2,-2,-2,-2,-2,-2,-4,-15,-36,-63]],
  [122830,44990,[-13,-16,-18,-20,-20,-20,-20,-20,-22,-27,-40,-58,-74]],
  [122840,44990,[-27,-38,-47,-55,-56,-56,-56,-57,-60,-66,-75,-83]]
].flatMap(([z,x,r])=>r.map((d,i)=>[x+i*10,z,d]));
const OUT=[[0,-.2],[13.1,-.2],[13.1,14.6],[23.2,14.6],[23.2,5.3],[30.8,5.3],[30.8,14.6],[46.8,14.6],[46.8,19.3],[55.3,19.3],[55.3,37],[31.9,37.2],[31.7,39.7],[30.3,43],[27,44.4],[23.7,43],[22.3,39.7],[22.3,37.7],[0,37.7]];

export function place() {
  const [x,z]=P(...AT);
  return {
    id:'cheongnamdae',near:600,name:'청남대 본관',english:'Cheongnamdae Main Building',gu:'충북 청주시',x,z,h:12,r:34,
    levels3:{base:0},ground:GROUND,outline:OUT.map(p=>P(...p)),
    clear:[[10,27,17],[40,27,18],[7,6,10],[27,8,10],[53,28,9],[27,45,10],[11,49,13],[41,46,11],[58,46,11],[25,62,12],[45,64,12],[8,67,11]].map(([u,v,r])=>[...P(u,v),r]),
    // The lawn between the house and the wood (the land cover data has forest here)
    lawn:[[-6,20],[62,20],[66,70],[42,82],[0,76]].map(p=>P(...p)),
    pads:[{level:GROUND,nodes:LEVEL}],
  };
}

export async function build(site) {
  const k=kit(site,[['white',[205,205,199]],['white2',[172,173,169]],['under',[224,225,220],[30,27,22]],['cope',[158,157,151]],['cope2',[124,123,118]],['base',[139,139,135]],['base2',[108,108,105]],
    ['green',[35,68,64]],['green2',[22,46,44]],['alu',[150,141,130],[9,9,8]],['steel',[158,159,156]],['steel2',[118,118,116]],['iron',[34,35,36]],['brown',[66,50,42]],['step',[146,146,141]],['tread',[166,165,159]],['hollow',[46,42,40]],['carpet',[42,96,72]]],.72,256,480);
  const {cell,uv,png,put,detail,box}=k, {x,z}=site;
  const m=masonry(k,P,0), {at,side,plane,area,wall,ring,cap,turned}=m;

  // ---- drawings
  // Rubble in thin courses, 3.6 by 1.8 m, every joint meets itself at the edges.
  const rows=[]; { let y=0,n=0; while(y<120){ const h=min(120-y,[4,6,5,8,4,7,5,9,4,6][n%10]); rows.push([y,120-y-h<3?120-y:h,n++]); y+=rows.at(-1)[1]; } }
  const rowAt=j=>rows.findLast(r=>r[0]<=j);
  const cuts=rows.map(([,h,n])=>{const c=[];let q=floor(hash(n,3)*12);const end=q+240;while(q<end-8){c.push(q);q+=9+floor(hash(q,n+5)*(12+h*2.4));}return c;});
  cell('rubble',0,0,252,128,(u,v,x_,y_)=>{
    const i=(x_+236)%240, j=(y_+118)%120, [y,h,n]=rowAt(j), c=cuts[n]; let q=c.findLastIndex(p=>p<=i), from=q<0?c.at(-1)-240:c[q]; if(q<0)q=c.length-1;
    const a=hash(q+31,n), b=hash(q+7,n+60), tone=a<.3?mix([110,111,108],[124,124,120],b):a<.62?mix([94,94,92],[106,104,101],b):a<.86?mix([88,83,78],[101,94,88],b):mix([80,79,79],[92,90,88],b);
    const bed=j===y+h-1, joint=i===from;
    return pair((bed||joint?tone.map(t=>t*.58):tone.map(t=>t*((j===y?1.1:1)*(.9+.17*hash(i>>1,j)))) ),[4,4,3]);
  });
  // Glazed tiles: waves of 30 cm in courses of 33 cm, 3 by 3.3 m.
  cell('tile',252,0,128,128,(u,v,x_,y_)=>{
    const i=(x_+118)%120, j=(y_+118)%120, a=i%12, r=[.55,.8,1.12,1.5,1.3,1.1,.95,.8,.66,.56,.5,.5][a], e=(j+(a>1&&a<7?2:0))%12;
    return pair([37,66,63].map((c,q)=>c*r*(e===11?.45:e===10?.7:e<2?1.12:1)*(.9+.18*hash(floor(i/12),floor(j/12)))+(a===3&&e>1&&e<9?14:0)),[3,5,5]);
  });
  const curtain=(i,n)=>[158,160,152].map(c=>c*(.72+.3*abs(((i+n)%6)/3-1)));
  const lights=(cuts_,w,h,n,lit,drawn)=>(u,v,i,j)=>{
    if(i<2||i>w-3||j<2||j>h-3||cuts_.some(c=>i===c||i===c+1))return pair([146,137,126],[8,8,7]);
    const p=cuts_.filter(c=>c<i).length, shut=drawn[p%drawn.length]>v*0+hash(i>>4,n)*0+.5, sky=mix([128,142,146],[52,62,64],min(1,v*1.15+.25*hash(floor(i/5)+n,3)*v));
    const day=shut?mix(curtain(i,n),[60,68,68],.45):sky;
    return pair(day,lit?mix([222,190,134],[150,120,78],v).map(c=>c*(shut?.85+.15*abs((i%6)/3-1):1)):[9,11,14]);
  };
  cell('w4',380,0,130,44,lights([31,62,93],126,40,1,true,[0,0,0,0]));
  cell('w3a',380,44,66,44,lights([19,41],62,40,2,false,[1,0,1])); cell('w3b',446,44,64,44,lights([19,40],60,40,3,true,[1,1,0]));
  cell('pane',380,88,66,40,(u,v,i,j)=>pair(i<1||i>60||j<1||j>34?[120,113,104]:mix(mix([92,104,104],[36,43,43],min(1,v*1.4)),curtain(i,2),i<9||i>53?.5:.06),i<1||i>60||j<1||j>34?[7,7,6]:mix([112,90,58],[62,49,32],v)));
  cell('dim',446,88,64,40,(u,v,i,j)=>pair(i<1||i>58||j<1||j>34?[120,113,104]:mix([78,90,92],[30,36,37],min(1,v*1.3+.15*hash(i>>3,j>>3))),[9,11,14]));
  // Door of the lawn front under its fan light, 1.64 by 3.25 m.
  cell('arch',0,130,52,102,(u,v,i,j)=>{
    const X=(i-23.5)/24, r=hypot(X*24,24-j), a=Math.atan2(24-j,X*24), fan=j<30, w=[166,165,160];
    const rib=j<24&&(abs(r-12)<1||r>12&&[PI/4,PI/2,3*PI/4].some(t=>abs(a-t)*r<.9)), leg=j>=24&&j<36&&(abs(abs(X*24)-12)<.8||abs(X*24)<.8);
    if(r>22.6&&j<24||j<36&&abs(X)>.94||rib||leg||j===24||j>34&&j<38)return pair(w,[9,9,8]);
    if(j<36)return pair(mix([66,78,82],[34,41,42],v*3),[150,126,84]);
    if(abs(X)>.9||abs(X*24)<1.6||j<40||j>94||j>66&&j<69)return pair([140,128,112],[9,8,7]);
    return pair(abs(X*24)<3?[70,62,50]:mix([134,116,62],[104,88,46],v).map(c=>c*(.85+.2*abs((i%5)/2.5-1))),mix([222,178,96],[160,120,60],v));
  });
  cell('vous',54,130,40,44,(u,v,i,j)=>{const s=j%9===8||hash(j>>3,i>>4)>.93&&i%16===0; return pair(mix([92,84,76],[126,116,104],hash(floor(j/9),2)).map(c=>c*(s?.55:.92+.14*hash(i>>1,j))),[4,4,3]);});
  cell('door',96,130,48,64,(u,v,i,j)=>{const h=i<22?i:43-i;return pair(h<3||h>19||j<3||j>55?[128,120,110]:h>15&&h<18&&j>20&&j<38?[170,168,160]:mix([66,74,72],[32,37,36],v),h<3||h>19||j<3||j>55?[8,8,7]:mix([196,162,108],[112,88,56],v));});
  cell('w1a',146,130,34,44,lights([],30,40,4,false,[0])); cell('w1b',182,130,34,44,lights([],30,40,5,true,[1]));
  cell('w2a',218,130,48,44,lights([21],44,40,6,false,[1,0])); cell('w2b',268,130,48,44,lights([21],44,40,7,true,[1,1]));
  // Round tile ends under the edge of a roof, 3 m.
  cell('ends',318,130,124,14,(u,v,i,j)=>{const a=i%12, d=hypot(a-4,(j-5)*.8);return pair(d<3.6?[42,78,74].map(c=>c*(d<1?.85:j<4?1.25:.95)):[20,40,38],[3,4,4]);});
  cell('timber',318,146,64,30,(u,v,i,j)=>pair([104,68,46].map(c=>c*(j%5===0?.6:.9+.14*hash(i>>3,floor(j/5)))),j%5===0?[20,13,8]:[70,46,28]));
  const leaf=(A,B)=>(u,v,i,j)=>pair(mix(A,B,hash(i,j)).map(c=>c*(.72+.4*hash(i>>1,(j>>1)+9))),[3,4,3]);
  cell('clip',384,146,62,40,leaf([84,58,46],[70,72,44])); cell('bush',448,146,62,40,leaf([54,70,38],[76,88,46]));
  cell('pave',146,176,96,58,(u,v,i,j)=>{const r=floor(j/18), s=(i+r*14)%92, n=floor(s/23);return pair([134,134,130].map(c=>c*(j%18===17||s%23===22?.66:(.88+.15*hash(n,r))*(.96+.07*hash(i,j)))),[5,5,5]);});
  cell('water',244,176,72,58,(u,v,i,j)=>pair(mix([64,86,88],[50,72,76],.5+.5*sin(i*.5+3*sin(j*.21))*sin(j*.7+2*sin(i*.13))),[7,10,14]));
  cell('gran',318,178,64,30,(u,v,i,j)=>pair([148,148,143].map(c=>c*(i===29||j===25?.72:.94+.09*hash(i,j))),[5,5,5]));
  cell('lamp',318,210,20,24,(u,v,i,j)=>pair(i<2||i>13||j<2||j>17||i===8?[36,36,36]:[176,170,146],i<2||i>13||j<2||j>17||i===8?[20,16,10]:[255,214,140]));
  cell('hall',384,188,126,50,(u,v,i,j)=>{const b=i%20<1||i>120||j<2||j===12||j>43;return pair(b?[134,124,112]:mix([84,84,76],[40,40,38],v),b?[12,11,9]:mix([232,198,140],[150,118,76],v));});

  const RUB=['rubble',3.6,1.8,3.6,1.8,4/248], TILE=['tile',3,3.3,.3,.33,4/124], P1=n=>[n,1000,1000];
  const WHITE=P1('white');
  // ---- walls by the way they face. a < b along the plan, openings {l,r,f,h,...} likewise.
  const face_={S:(c,a,b)=>[side(b,c,a,c),q=>b-q],N:(c,a,b)=>[side(a,c,b,c),q=>q-a],E:(c,a,b)=>[side(c,a,c,b),q=>q-a],W:(c,a,b)=>[side(c,b,c,a),q=>b-q]};
  const wl=(way,c,a,b,y,Y,holes=[],skin=RUB,jamb=skin===RUB?'cope2':'white2')=>{
    const [s,t]=face_[way](c,a,b);
    wall(s,0,s.length,y,Y,holes.map(o=>({q:.16,floor:jamb,...o,c:(t(o.l)+t(o.r))/2,w:o.r-o.l,draw:(q,e)=>{
      if(typeof o.cell==='string')put(q,e.a,e.b,o.f,o.h,e.d,o.cell); else if(o.cell)o.cell(q,e);
      if(o.bars)detail(()=>{for(const [l,r,f,h] of [[e.a,e.b,o.f,o.f+.06],[e.a,e.b,o.h-.06,o.h],[e.a,e.a+.06,o.f,o.h],[e.b-.06,e.b,o.f,o.h],...o.bars.map(n=>[e.a+(e.b-e.a)*n-.035,e.a+(e.b-e.a)*n+.035,o.f,o.h])]){q.surface(l,r,f,h,e.d+.05,uv('alu'));if(h-f>.5){q.end(l,f,h,e.d,e.d+.05,uv('alu'));q.end(r,f,h,e.d+.05,e.d,uv('alu'));}else q.cap(l,r,h===o.h?f:h,...(h===o.h?[e.d+.05,e.d]:[e.d,e.d+.05]),uv('alu'));}});
    }})),skin,jamb);
    return [s,t];
  };
  const strip=(way,c,a,b,y,Y,D,name='cope',d=0)=>{const [s]=face_[way](c,a,b);box(s,0,s.length,y,Y,d,D,name);};
  const flatRect=(u,v,U,V,y,name,up=1)=>plane([at(u,v,y),at(U,v,y),at(U,V,y),at(u,V,y)],name,[0,up,0]);
  const tiledFloor=(u,v,U,V,y)=>{for(let a=u;a<U-.02;a+=4)for(let b=v;b<V-.02;b+=2.4){const A=min(U,a+4),B=min(V,b+2.4),f=(A-a)/4,g=(B-b)/2.4,t=(p,q)=>uv('pave',p,p,q,q)[0];plane([at(a,b,y),at(A,b,y),at(A,B,y),at(a,B,y)],[t(0,0),t(f,0),t(f,g),t(0,g)]);}};
  // Edge of a roof: white board, tile ends above. ring clockwise on the map, open or closed.
  const edge=(pts,y,closed=true)=>pts.forEach((p,i)=>{
    if(!closed&&i===pts.length-1)return; const s=side(...p,...pts[(i+1)%pts.length]), L=s.length;
    s.surface(0,L,y-.02,y+.21,0,uv('white')); s.cap(0,L,y+.21,0,.05,uv('green2')); s.cap(0,L,y+.21,.05,0,uv('green2'));
    for(let a=0;a<L-.02;a+=3){const b=min(L,a+3);put(s,a,b,y+.19,y+TRIM+.02,.05,'ends',0,(b-a)/3);}
  });
  const rect=(u,v,U,V)=>[[U,V],[u,V],[u,v],[U,v]];
  const knob=(u,v,y,r=.16)=>detail(()=>dome(u,v,r,r,y-.02,r*1.5,'green',6));
  const roof=(u,v,U,V,y,pitch=PITCH,ridge=true)=>{
    const c=rect(u,v,U,V), W=min(U-u,V-v)/2, T=y+TRIM, h=T+W*pitch;
    edge(c,y); m.hip(u,v,U,V,T,pitch,TILE); flatRect(u,v,U,V,y,'under',-1);
    const a=U-u>V-v?[[u+W,v+W],[U-W,v+W]]:[[u+W,v+W],[u+W,V-W]];
    if(ridge){for(const p of c){const e=hypot(p[0]-a[0][0],p[1]-a[0][1])<=hypot(p[0]-a[1][0],p[1]-a[1][1])+1e-6?a[0]:a[1];cap([...p,T],[...e,h],'green',.17);}
      if(hypot(a[0][0]-a[1][0],a[0][1]-a[1][1])>.05)cap([...a[0],h],[...a[1],h],'green',.17); for(const p of c)knob(...p,T+.05); for(const p of a)knob(...p,h,.2);}
    return h;
  };
  const slope=(a,b,poly,pitch=PITCH)=>m.slope(side(...a,...b),poly,LOW+TRIM,pitch,TILE);
  const column=(u,v,y,Y,r=.2,n=12)=>{turned(u,v,[[r,y],[r*.94,Y]],'white',n);detail(()=>m.block(u-r-.05,v-r-.05,u+r+.05,v+r+.05,y,y+.1,'cope'));};
  const lantern=(u,v,y,du,dv)=>detail(()=>{ // du, dv point away from the wall
    const a=u+du*.28,b=v+dv*.28; m.block(min(u,a)-.02,min(v,b)-.02,max(u,a)+.02,max(v,b)+.02,y+.3,y+.35,'iron');
    for(const [w,p,q] of [['S',b+.1,a],['N',b-.1,a],['E',a+.1,b],['W',a-.1,b]]){const [s]=face_[w](p,q-.1,q+.1);put(s,0,.2,y-.12,y+.2,0,'lamp');}
    const o=[[a-.14,b-.14],[a+.14,b-.14],[a+.14,b+.14],[a-.14,b+.14]];o.forEach((p,i)=>{const q=o[(i+1)%4];plane([at(...p,y+.2),at(...q,y+.2),at(a,b,y+.36)],'iron',[p[0]+q[0]-2*a,.6,p[1]+q[1]-2*b]);});
  });
  const dome=(u,v,r,R,y,h,name='bush',n=8)=>{const q=(i,t)=>at(u+r*cos(i/n*2*PI)*cos(t),v+R*sin(i/n*2*PI)*cos(t),y+h*sin(t)), T=[-.25,.45,1.05];
    for(let i=0;i<n;i++){const a=(i+.5)/n*2*PI,w=[cos(a),.5,sin(a)];for(let j=0;j<2;j++)plane([q(i,T[j]),q(i,T[j+1]),q(i+1,T[j+1]),q(i+1,T[j])],uv(name,(i%4)/4,(i%4+1)/4,1-j*.4,.6-j*.4),w);plane([q(i,T[2]),at(u,v,y+h),q(i+1,T[2])],name,[w[0]*.3,1,w[2]*.3]);}};
  const tube=(p,q,r,name)=>{ // slim square bar between two points (u, v, y)
    const d=[q[0]-p[0],q[1]-p[1]], l=hypot(...d)||1, n=l<.01||!d[0]&&!d[1]?[1,0]:[-d[1]/l*r,d[0]/l*r], nn=hypot(...d)<.01?[r,0]:n;
    const c=(o,a,b)=>at(o[0]+nn[0]*a,o[1]+nn[1]*a,o[2]+b*r);
    for(const [a,b,A,B] of [[-1,1,1,1],[1,1,1,-1],[-1,-1,-1,1]])plane([c(p,a,b),c(q,a,b),c(q,A,B),c(p,A,B)],name,[(a+A)*nn[0]/r,(b+B)/2+.001,(a+A)*nn[1]/r]);
  };
  const post=(u,v,y,Y,r,name)=>m.block(u-r,v-r,u+r,v+r,y,Y,name);
  // Low wall of rubble with a stone cope, u..U by v..V.
  const low=(u,v,U,V,Y,foot=.38)=>{for(const [w,c,a,b] of [['S',V,u,U],['N',v,u,U],['E',U,v,V],['W',u,v,V]]){wl(w,c,a,b,-1,Y);if(foot)strip(w,c,a,b,-1.1,foot,.07,'base');}
    m.block(u-.07,v-.07,U+.07,V+.07,Y,Y+.13,'cope',{under:'cope2'});};
  const sill=(way,c,a,b)=>strip(way,c,a,b,SILL,BAND,.09,'cope');

  // ================ west wing
  {
    const [L,R,F,B,Wu,Eu]=[2.6,19,36.35,18,1.3,20.4], CH=34.95, M=10.72;
    const big=(l,r)=>({l,r,f:1.1,h:2.85,cell:'pane',q:.3});
    // Lawn front
    const [s,t]=wl('S',F,L,R,-1.2,SILL,[big(3.6,8.3),{l:M-.82,r:M+.82,f:FL,h:4.02,rise:.82,n:10,q:.42,floor:'tread',cell:(q,e)=>put(q,e.a,e.b,FL,4.02,e.d,'arch')},big(13.1,17.8)]);
    const c=t(M);
    ring(s,c,3.2,.8,1.2,-.02,.05,'vous',14); ring(s,c,3.2,1.2,1.57,-.02,.1,'vous',16); ring(s,c,3.2,1.57,1.75,-.02,.17,'cope',16);
    for(const q of [-1,1]){const [l,r]=[c+q*.82,c+q*1.2].sort((a,b)=>a-b);box(s,l,r,FL,3.2,0,.05,'hollow');for(let y=FL;y<3.1;y+=.8)put(s,l,r,y,min(3.2,y+.8),.055,'vous');}
    strip('S',F,3.35,M-1.55,2.85,3.18,.14); strip('S',F,M+1.55,18.05,2.85,3.18,.14);
    for(const q of [M-1.95,M+1.95])lantern(q,F,2.3,0,1);
    for(const q of [8.6,12.75])strip('S',F,q-.05,q+.05,.9,SILL,.1,'brown');
    sill('S',F,L,R);
    wl('S',F,L,R,BAND,UP,[[3.86,4.95,'w1a'],[5.45,6.5,'w1a'],[6.9,8.6,'w2a',[.5]],[9.14,12.45,'w4',[.25,.5,.75]],[12.95,14.55,'w2b',[.5]],[15.05,16.15,'w1b'],[16.65,18.75,'dim']].map(([l,r,cell_,bars=[]])=>({l,r,f:5.5,h:6.95,cell:cell_,bars})),WHITE);
    detail(()=>{for(const q of [5.2,6.7,8.87,12.7,14.8,16.4])strip('S',F,q-.09,q+.09,BAND,UP,.05,'white');});
    // Cut corners with a dark pane above
    for(const [a,b] of [[[Eu,CH],[R,F]],[[L,F],[Wu,CH]]]){const q=side(...a,...b),n=q.length;wall(q,0,n,-1.2,SILL,[],RUB,'cope2');box(q,0,n,SILL,BAND,0,.09,'cope');wall(q,0,n,BAND,UP,[{c:n/2,w:n-.35,f:5.5,h:6.95,q:.12,floor:'white2',draw:(o,e)=>put(o,e.a,e.b,5.5,6.95,e.d,'dim')}],WHITE,'white2');}
    // West side
    wl('W',Wu,B,CH,-1.2,SILL,[[20,21.2],[23,24.2],[26,27.2],[29.5,32.6]].map(([l,r])=>({l,r,f:1.1,h:2.85,cell:r-l>2?'pane':'w1a',q:.25}))); strip('W',Wu,19.6,33,2.85,3.18,.12); sill('W',Wu,B,CH);
    wl('W',Wu,B,CH,BAND,UP,[[19.5,21.1,'w2a'],[23,24.6,'w2b'],[26.5,28.1,'w2a'],[30.5,33.6,'w4']].map(([l,r,cell_])=>({l,r,f:5.5,h:6.95,cell:cell_,bars:cell_==='w4'?[.25,.5,.75]:[.5]})),WHITE);
    // East side towards the balcony
    wl('E',Eu,30,CH,-1.2,SILL); sill('E',Eu,33.6,CH); wl('E',Eu,30,CH,SILL-.3,UP,[],WHITE);
    for(const u of [1.35,20.6]){column(u,36.35,.35,UP+.02,.27,14);m.block(u-.42,35.93,u+.42,36.77,-1,.35,'cope');}
    // White panels between column and wall
    m.block(1.6,36.2,2.7,36.42,3.95,4.75,'white',{under:'white2'}); m.block(18.95,36.2,20.35,36.42,3.95,4.75,'white',{under:'white2'});
    // Planters and steps
    for(const [a,b] of [[2.7,8.55],[14.1,18.7]]){low(a,F-.05,b,37.55,.9);plane([at(a,F,1.05),at(b,F,1.05),at(b,37.4,1.05),at(a,37.4,1.05)],'brown');const n=Math.round((b-a)/.82);for(let i=0;i<n;i++)dome(a+.45+i*(b-a-.9)/(n-1),36.95+.08*(i%2),.5,.46,1.05,.55+.1*hash(i,a*10|0),i%4===3?'clip':'bush');}
    [[8.65,13.2,37.45],[8.3,13.6,37.85],[7.9,14,38.25],[7.5,14.4,38.65]].forEach(([a,b,V],i)=>m.block(a,36.2,b,V,i>2?-1:.3-.19*i,.75-.19*i,'step',{top:'tread'}));
    low(-.35,20,1.1,33.4,.9); for(let i=0;i<9;i++)dome(.4,20.9+i*1.45,.55,.62,1.05,.7,'bush');
    const top=roof(0,16,22.3,37.7,UP);
    post(11.15,26.8,top,top+.75,.03,'iron'); knob(11.15,26.8,top+.75,.09);
    // Two short flues of stone with white hoods
    for(const [u,v,y,Y] of [[2.1,33.9,7.2,9.2],[3.1,7.4,3.2,7.7]]){for(const w of 'SNEW'){const n=w==='S'||w==='N';wl(w,(n?v:u)+(w==='S'||w==='E'?.55:-.55),(n?u:v)-.55,(n?u:v)+.55,y,Y);}
      m.block(u-.7,v-.7,u+.7,v+.7,Y,Y+.12,'white',{under:'white2'});for(const a of [-1,1])for(const b of [-1,1])post(u+a*.4,v+b*.4,Y+.12,Y+.42,.08,'white2');m.block(u-.65,v-.65,u+.65,v+.65,Y+.42,Y+.55,'white',{under:'white2'});}
  }

  // ================ tall chimney
  {
    const [u,v,U,V]=[26.5,30.4,28.8,34.72];
    wl('S',V,u,U,-1.2,TOP);wl('W',u,v,V,-1.2,TOP);wl('E',U,v,V,-1.2,TOP);wl('N',v,u,U,6,TOP);
    m.block(u-.06,v-.06,U+.06,V+.06,TOP,TOP+.16,'cope',{under:'cope2'}); strip('S',V,u-.09,U,SILL,BAND,.09); strip('W',u,33.4,V,SILL,BAND,.09);
    detail(()=>strip('W',u,33.32,33.42,4.7,7.2,.12,'steel'));
  }

  // ================ link with its balcony
  {
    const DECK=4.86;
    wl('S',33,20.4,26.5,-1.2,LOW,[{l:20.75,r:22.3,f:FL,h:2.85,cell:'door'},{l:22.75,r:26.25,f:.9,h:2.95,cell:'pane',bars:[]}]);
    wl('S',30.2,20.4,26.5,DECK-.2,UP,[{l:20.7,r:22.2,f:DECK+.02,h:6.95,cell:'door'},{l:22.8,r:26.3,f:5.1,h:6.95,cell:'pane',bars:[.38]}],WHITE);
    tiledFloor(20.4,30.2,26.5,33.5,DECK); strip('S',33.5,20.5,26.5,DECK-.16,DECK,.04,'steel2');
    lantern(22.5,30.2,6.35,0,1);
    for(const y of [.35,.68,1])tube([21,33.45,DECK+y],[26.45,33.45,DECK+y],.03,'steel');
    for(const u of [22.4,23.7,25,26.4])tube([u,33.45,DECK],[u+.001,33.45,DECK+1],.035,'steel');
  }

  // ================ east wing
  const A=34.6, B=32.3;
  {
    // Ground floor: rubble block, then white walls behind the veranda.
    wl('S',A,28.8,37.3,-1.2,LOW,[[29.7,30.55,'dim'],[31.25,34.85,'w4',[.25,.5,.75]],[35.35,36.2,'dim']].map(([l,r,cell_,bars])=>({l,r,f:1.15,h:2.85,cell:cell_,bars,q:.2})));
    wl('E',37.3,32,A,-1.2,LOW); for(const u of [29.1,29.4,37.15])strip('S',A,u-.05,u+.05,.7,LOW,.1,'brown');
    wl('S',32,37.3,54.3,-1.2,LOW+.05,[[38.3,39.9,'w2a',[.5]],[41.2,43.7,'w3a',[.33,.66]],[46.4,47.4,'w1a',[]],[48.5,50.9,'w3b',[.33,.66]],[52,54,'w2a',[.5]]].map(([l,r,cell_,bars])=>({l,r,f:1.35,h:2.8,cell:cell_,bars})).concat([{l:45,r:46.1,f:FL,h:2.8,cell:'door'}]),WHITE);
    wl('E',54.3,20.3,32,1,LOW,[[22,23.6,'w2a'],[26,27.6,'w2b'],[29.5,30.6,'w1a']].map(([l,r,cell_])=>({l,r,f:1.35,h:2.8,cell:cell_,bars:r-l>1.2?[.5]:[]})),WHITE);
    wl('E',54.3,20.3,34.2,-1.2,1); strip('E',54.3,20.3,34.2,1,1.13,.1);
    tiledFloor(37.3,32,54.3,34.3,FL);
    for(const [a,b] of [[37.3,44.9],[46.3,54.5]])low(a,34.22,b,34.68,1);
    [[34.9,.5],[35.25,.25]].forEach(([V,y])=>m.block(44.95,34.2,46.25,V,-1,y,'step',{top:'tread'}));
    for(const u of [40.4,43.9,47.4,50.85,54.2]){column(u,34.45,1.13,LOW,.19);lantern(u,34.62,2.6,0,1);}
    m.block(37.3,34.3,54.42,34.6,3.02,LOW+.02,'white',{under:'white2'});
    for(let u=37.35;u<54.2;u+=4.25)for(const v of [32,33.15])plane([at(u,v,LOW-.03),at(min(54.3,u+4.25),v,LOW-.03),at(min(54.3,u+4.25),v+1.15,LOW-.03),at(u,v+1.15,LOW-.03)],'timber',[0,-1,0]);
    // Planter before the block, clipped shrubs before the veranda
    low(33.5,34.55,37.25,36.35,.92); plane([at(33.5,34.6,1.06),at(37.25,34.6,1.06),at(37.25,36.35,1.06),at(33.5,36.35,1.06)],'brown');
    for(let i=0;i<8;i++)dome(33.95+(i%4)*.95+.2*(i>>2),35.1+.75*(i>>2),.52,.48,1.05,.5+.2*hash(i,5),i%3===1?'clip':'bush');
    for(const [u,r] of [[42.3,1.1],[48.2,1.5],[50.6,1.4],[52.9,1.2]])dome(u,35.9,r,.72,-.05,.8,'clip');
    // Upper floor in front
    wl('S',A,28.8,40.7,LOW,SILL); sill('S',A,28.8,40.7);
    wl('S',A,28.8,40.7,BAND,UP,[...[[29.65,32.1],[33.35,35.75]].map(([l,r],i)=>({l,r,f:5.55,h:6.9,cell:i?'w3b':'w3a',bars:[.31,.68]})),{l:37.05,r:39.5,f:5.5,h:6.95,q:.3,cell:()=>{}}],WHITE);
    wl('E',40.7,B,A,4.2,SILL); sill('E',40.7,B,A); wl('E',40.7,B,A,BAND,UP,[{l:32.55,r:34.05,f:5.5,h:6.95,q:.3,cell:()=>{}}],WHITE);
    // Loggia in the corner
    wl('S',B,37.05,40.4,5.45,7,[{l:38.6,r:40.1,f:5.5,h:6.8,cell:'door',q:.1}],P1('white2')); wl('E',37.05,B,34.3,5.45,7,[],P1('white2')); wl('N',34.3,39.5,40.4,5.45,7,[],P1('white2')); wl('W',40.4,34.05,34.3,5.45,7,[],P1('white2'));
    flatRect(37.05,B,40.4,34.3,5.5,'cope2'); flatRect(37.05,B,40.4,34.3,6.95,'timber',-1);
    // Set back part
    wl('S',B,40.7,47.8,4.2,SILL); sill('S',B,40.7,47.8);
    wl('S',B,40.7,47.8,BAND,UP-.2,[[41.25,43.1,'w2a',[.5]],[44.3,46.6,'w3b',[.31,.68]]].map(([l,r,cell_,bars])=>({l,r,f:5.55,h:6.9,cell:cell_,bars})),WHITE);
    wl('E',47.8,22.6,B,4.2,UP-.2,[{l:27.5,r:29.1,f:5,h:6.85,cell:'door'},{l:24.5,r:26.3,f:5.55,h:6.85,cell:'w2b',bars:[.5]}],WHITE); lantern(47.8,30.4,6.2,1,0);
    // Open terrace at the east end
    tiledFloor(47.8,23.6,51,32.6,4.95);
    for(const [w,c,a,b] of [['S',32.7,47.8,51.1],['E',51.1,23.5,32.7],['N',23.5,47.8,51.1]]){wl(w,c,a,b,4.4,5.3);strip(w,c,a-.08,b+.08,5.3,5.42,.08,'cope',-.35);const I={S:'N',N:'S',E:'W'}[w];wl(I,c+(w==='N'?.3:-.3),a,b-.3,4.9,5.32,[],P1('cope2'));}
  }

  // ================ drive side
  {
    // Upper walls
    wl('N',18,1.3,20.4,4,SILL); sill('N',18,1.3,20.4); wl('N',18,1.3,20.4,BAND,UP,[[2.5,4.1,'w2a'],[8,9.6,'w2b'],[13.6,16,'w3a'],[17.6,19.4,'w2b']].map(([l,r,cell_])=>({l,r,f:5.5,h:6.95,cell:cell_,bars:cell_[1]==='3'?[.31,.68]:[.5]})),WHITE);
    wl('N',18,20.4,43.6,4,UP,[[22,23.8,'w2a'],[25.6,28.4,'w3b'],[31.4,33,'w2a'],[35.4,37,'w2b'],[39.6,41.2,'w2a']].map(([l,r,cell_])=>({l,r,f:5.45,h:6.9,cell:cell_,bars:cell_[1]==='3'?[.31,.68]:[.5]})),WHITE);
    wl('E',43.6,18,22.6,4,UP,[],WHITE); wl('N',22.6,43.6,47.8,4,UP,[{l:45,r:46.6,f:5.5,h:6.8,cell:'w2a',bars:[.5]}],WHITE);
    // Ground floor from the north-west arm to the east end
    const small=a=>a.map(([l,r,cell_='w1a'])=>({l,r,f:1.45,h:2.75,cell:cell_,bars:r-l>1.3?[.5]:[]}));
    const lowWall=(w,c,a,b,h)=>{wl(w,c,a,b,-1.2,1);strip(w,c,a,b,-1.1,.38,.05,'base');strip(w,c,a,b,1,1.12,.08);wl(w,c,a,b,1.12,LOW+.05,small(h),WHITE);};
    lowWall('W',.9,.7,18,[[2.6,4.2,'w2a'],[10.6,12.2,'w2b'],[14.6,15.7]]); lowWall('N',.7,.9,10.6,[[2.4,4,'w2a'],[7,8.6,'w2b']]);
    lowWall('E',10.6,.7,17.4,[[2.2,3.8,'w2a'],[6.2,7.8,'w2b'],[12,13.1]]); lowWall('N',17.4,10.6,23.6,[[14,15.6,'w2a'],[18.4,20,'w2b']]);
    lowWall('N',15.6,30.4,45.8,[[32,33],[33.6,34.6],[38,39.6,'w2b'],[42.6,43.6],[44.1,45.1]]); lowWall('E',45.8,15.6,20.3,[[17,18]]); lowWall('N',20.3,45.8,54.3,[[47.4,49,'w2a'],[51,52.6,'w2b']]);
    // Veranda round the inner corner
    low(12.25,.7,12.7,14.95,1); low(12.25,14.95,22.9,15.4,1); tiledFloor(10.6,.7,12.25,17.4,FL); tiledFloor(12.25,15.4,23.6,17.4,FL);
    for(const [u,v,a,b] of [[12.47,.95,1,0],[12.47,5.5,1,0],[12.47,10.1,1,0],[12.47,15.17,0,-1],[17.3,15.17,0,-1],[22,15.17,0,-1]]){column(u,v,1.13,LOW,.19);lantern(u+a*.17,v+b*.17,2.6,a,b);}
    // Hall behind the porch
    wl('N',17.4,23.6,30.4,0,LOW+.05,[{l:24.1,r:29.9,f:FL,h:3,cell:'hall',q:.2}]); wl('E',23.6,17.35,17.4,0,LOW); wl('W',30.4,15.6,17.4,0,LOW+.05,[],WHITE);
    tiledFloor(23.6,14.2,30.4,17.4,FL); [[13.85,.56],[13.5,.37],[13.15,.18]].forEach(([v,y])=>m.block(23.9,v,30.1,17,-1,y,'step',{top:'tread'})); wl('N',14.2,23.6,30.4,-1,FL,[],P1('step'));
    // Porch: round columns on piers of rubble
    for(const u of [24,30])for(const v of [6.3,12.6]){
      const r=.42; for(const [w,c,a] of [['S',v+r,u],['N',v-r,u],['E',u+r,v],['W',u-r,v]])wl(w,c,a-r,a+r,-1,1.9);
      m.block(u-.52,v-.52,u+.52,v+.52,1.9,2.04,'cope',{under:'cope2'}); turned(u,v,[[.25,2.04],[.23,3.7]],'white',12);
    }
    const y=3.7, o=[23.2,5.3,30.8,14.6], W=3.8, T=y+TRIM, h=T+W*.42;
    edge([[23.2,18],[23.2,5.3],[30.8,5.3],[30.8,18]],y,false); flatRect(23.2,5.3,30.8,17.4,y,'under',-1);
    for(let u=23.9;u<30;u+=2.05)for(let v=6;v<13.9;v+=2)plane([at(u,v,y-.02),at(u+2.05,v,y-.02),at(u+2.05,v+2,y-.02),at(u,v+2,y-.02)],'timber',[0,-1,0]);
    detail(()=>{for(const u of [25.5,27,28.5])for(const v of [8,10.5])plane([at(u-.09,v-.09,y-.04),at(u+.09,v-.09,y-.04),at(u+.09,v+.09,y-.04),at(u-.09,v+.09,y-.04)],'light',[0,-1,0]);});
    m.slope(side(23.2,5.3,30.8,5.3),[[0,0],[W,W],[2*W,0]],T,.42,TILE); m.slope(side(30.8,5.3,30.8,18),[[0,0],[W,W],[12.7,W],[12.7,0]],T,.42,TILE); m.slope(side(23.2,18,23.2,5.3),[[0,0],[0,W],[12.7-W,W],[12.7,0]],T,.42,TILE);
    cap([23.2,5.3,T],[27,9.1,h],'green',.16); cap([30.8,5.3,T],[27,9.1,h],'green',.16); cap([27,9.1,h],[27,18,h],'green',.16); knob(27,9.1,h,.18); knob(23.2,5.3,T); knob(30.8,5.3,T);
  }

  // ================ lower roofs
  {
    const T=LOW+TRIM, h=r=>T+r*PITCH;
    // South and east
    slope([55.3,37],[20.6,37],[[0,0],[4.7,4.7],[14.6,4.7],[14.6,0]]); slope([55.3,37],[20.6,37],[[14.6,0],[14.6,2.45],[28.8,2.45],[28.8,0]]); slope([55.3,37],[20.6,37],[[28.8,0],[28.8,3.6],[34.7,3.6],[34.7,0]]);
    slope([55.3,19.3],[55.3,37],[[0,0],[4.3,4.3],[13.4,4.3],[17.7,0]]); slope([43.4,19.3],[55.3,19.3],[[0,0],[0,4.3],[7.6,4.3],[11.9,0]]);
    slope([46.8,14.6],[46.8,19.3],[[0,0],[3.4,3.4],[8,3.4],[8,0]]); slope([9.7,14.6],[46.8,14.6],[[0,0],[0,3.4],[33.7,3.4],[37.1,0]]);
    plane([at(20.6,37,LOW),at(20.6,37,T),at(20.6,33.4,h(3.6)),at(20.6,33.4,LOW)],'white2',[-1,0,0]);
    edge([[46.8,14.6],[46.8,19.3],[55.3,19.3],[55.3,37],[20.6,37]],LOW,false); edge([[13.1,14.6],[23.2,14.6]],LOW,false); edge([[30.8,14.6],[46.8,14.6]],LOW,false);
    flatRect(20.6,31.5,55.3,37,LOW,'under',-1); flatRect(45,19.3,55.3,31.5,LOW,'under',-1); flatRect(13.1,14.6,46.8,19.3,LOW,'under',-1);
    for(const [p,q] of [[[55.3,37],[51,32.7]],[[55.3,19.3],[51,23.6]]]){cap([...p,T],[...q,h(4.3)],'green',.16);knob(...p,T);} cap([46.8,14.6,T],[43.6,17.8,h(3.2)],'green',.16); knob(46.8,14.6,T);
    // North-west arm
    const W=6.55, r=T+W*PITCH;
    slope([0,-.2],[13.1,-.2],[[0,0],[W,W],[13.1,0]]); slope([13.1,-.2],[13.1,18],[[0,0],[W,W],[18.2,W],[18.2,0]]); slope([0,18],[0,-.2],[[0,0],[0,W],[18.2-W,W],[18.2,0]]);
    edge([[0,18],[0,-.2],[13.1,-.2],[13.1,14.6]],LOW,false); flatRect(0,-.2,13.1,18,LOW,'under',-1);
    cap([0,-.2,T],[W,W-.2,r],'green',.16); cap([13.1,-.2,T],[W,W-.2,r],'green',.16); cap([W,W-.2,r],[W,18,r],'green',.16); for(const p of [[0,-.2],[13.1,-.2]])knob(...p,T); knob(W,W-.2,r,.2);
    plane([at(0,18,LOW),at(0,18,T),at(1.3,18,h(1.3)),at(1.3,18,LOW)],'white2',[0,0,1]);
  }
  // Upper roofs of the middle and the east wing
  roof(10,16.6,45.2,31.4,UP-.04,.33); roof(27.3,21.3,43,35.5,UP-.05); roof(30,21.3,49.7,33.4,UP-.2);

  // ================ terrace, basin, hedge
  const C=[27,39.7], arcs=(r,a,b,n)=>Array.from({length:n+1},(_,i)=>{const t=(a+(b-a)*i/n)*PI/180;return [C[0]+r*cos(t),C[1]+r*sin(t)];});
  {
    tiledFloor(20.5,33,33.4,37.2,FL); wl('S',37.2,20.5,33.4,-1.2,FL); 
    [[37.55,.56],[37.9,.37],[38.25,.18]].forEach(([v,y])=>m.block(31.95,37.1,33.35,v,-1,y,'step',{top:'tread'}));
    const o=[[31.7,37.2],...arcs(4.7,0,180,16),[22.3,37.2]], i=[[31.25,37.65],...arcs(4.25,0,180,16),[22.75,37.65]], n=o.length, R=1.06, Wt=.84, e=[[31.75,37.2],...arcs(4.76,0,180,16),[22.25,37.2]];
    for(let q=0;q<n;q++){const p=(q+1)%n, s=side(...o[q],...o[p]), L=s.length, t=side(...i[p],...i[q]);
      const f=side(...e[q],...e[p]);
      area(s,0,L,-1,.93,0,RUB); f.surface(0,f.length,.93,R,0,uv('cope')); t.surface(0,t.length,.5,R,0,uv('cope2'));
      if(q<n-1)plane([at(...o[q],.93),at(...o[p],.93),at(...e[p],.93),at(...e[q],.93)],'cope2',[0,-1,0]); plane([at(...e[q],R),at(...e[p],R),at(...i[p],R),at(...i[q],R)],'cope');
      const w=([a,b])=>uv('water',(a-22.7)/8.7,(a-22.7)/8.7,(b-37.6)/6.5,(b-37.6)/6.5)[0]; plane([at(...C,Wt),at(...i[q],Wt),at(...i[p],Wt)],[w(C),w(i[q]),w(i[p])]);
    }
    // Low stepped stone in the water
    for(const [a,b,y,Y] of [[2.1,1.95,.7,.98],[1.6,1.45,.98,1.12],[1.1,.6,1.12,1.32]]){turned(...C,[[a,y],[a-.04,Y-.02],[b-.3,Y]],'cope',10);} plane(Array.from({length:10},(_,q)=>at(C[0]+.4*cos(q*PI/5),C[1]+.4*sin(q*PI/5),1.31)).slice(0,4),'cope2');
    // Clipped hedge round the basin and before the west column
    const hedge=(a,b,y)=>{for(let q=0;q+1<a.length;q++){const s=side(...a[q],...a[q+1]),L=s.length,t=side(...b[q+1],...b[q]);
        put(s,0,L,-.3,y-.1,0,'clip',0,min(1,L/1.8),0,.7);put(t,0,t.length,-.3,y-.1,0,'clip',0,min(1,L/1.8),0,.7);
        const mid=(f)=>[a[f],b[f]].map(([u,v],i,[g,h])=>[g[0]+(h[0]-g[0])*(i?.88:.12),g[1]+(h[1]-g[1])*(i?.88:.12)]), [p,P_]=mid(q), [r,R_]=mid(q+1), hu=uv('clip',0,1,.8,.1);
        plane([at(...a[q],y-.1),at(...a[q+1],y-.1),at(...r,y),at(...p,y)],hu); plane([at(...p,y),at(...r,y),at(...R_,y),at(...P_,y)],hu); plane([at(...P_,y),at(...R_,y),at(...b[q+1],y-.1),at(...b[q],y-.1)],hu);}
      for(const [f,g] of [[0,1],[a.length-1,a.length-2]])plane([at(...a[f],-.3),at(...a[f],y-.1),at(...b[f],y-.1),at(...b[f],-.3)],'clip',[a[f][0]-a[g][0],0,a[f][1]-a[g][1]]);};
    hedge([[33.2,38.7],...arcs(6.3,0,128,14),[16.6,41.6]],[[32,38.7],...arcs(5,0,128,14),[16.6,40]],.72);
    hedge([[21.8,40],[16.4,40]],[[21.8,38.9],[16.4,38.9]],.95);
  }

  // ================ steel stair on the lawn front
  {
    const LY=4.15, path=Array.from({length:9},(_,i)=>{const t=i/8;return [12.7+(21.2-12.7)*t,38.95-.15*sin(t*PI)*-1-1.35*t*t,i?.55+(LY-.55)*t:.55];});
    const nrm=i=>{const a=path[max(0,i-1)],b=path[min(8,i+1)],l=hypot(b[0]-a[0],b[1]-a[1]);return [-(b[1]-a[1])/l,(b[0]-a[0])/l];};
    const off=(i,d,y=0)=>{const n=nrm(i),p=path[i];return [p[0]+n[0]*d,p[1]+n[1]*d,p[2]+y];}, w=.68;
    for(let i=0;i<8;i++){
      for(const q of [-1,1]){
        const a=off(i,q*w),b=off(i+1,q*w),a2=off(i,q*(w-.07)),b2=off(i+1,q*(w-.07)),n=nrm(i), S=(p,y)=>at(p[0],p[1],p[2]+y);
        plane([S(a,-.24),S(a,.05),S(b,.05),S(b,-.24)],'steel',[n[0]*q,0,n[1]*q]); plane([S(a2,-.05),S(a2,.05),S(b2,.05),S(b2,-.05)],'steel2',[-n[0]*q,0,-n[1]*q]); plane([S(a,.05),S(b,.05),S(b2,.05),S(a2,.05)],'steel');
        for(const y of [1,.85])tube(off(i,q*w,y),off(i+1,q*w,y),.028,'steel'); detail(()=>tube(off(i,q*w,.3),off(i+1,q*w,.3),.02,'steel'));
        detail(()=>{for(const t of [0,.5]){const p=a.map((v,e)=>v+(b[e]-v)*t);post(p[0],p[1],p[2]+.03,p[2]+1,.025,'steel2');}});
      }
      plane([off(i,-w),off(i,w),off(i+1,w),off(i+1,-w)].map(p=>at(p[0],p[1],p[2]-.24)),'steel2',[0,-1,0]);
      for(let j=0;j<3;j++){ // three steps to a length
        const T=t=>[0,1].map(e=>off(i,e?w-.06:-w+.06).map((v,f)=>v+(off(i+1,e?w-.06:-w+.06)[f]-v)*t)), [a,b]=T(j/3),[c,d]=T((j+1)/3), y0=a[2]-.12, y1=c[2]-.12;
        plane([at(a[0],a[1],y0),at(a[0],a[1],y1),at(b[0],b[1],y1),at(b[0],b[1],y0)],'steel2',[-1,0,0]); plane([at(a[0],a[1],y1),at(b[0],b[1],y1),at(d[0],d[1],y1),at(c[0],c[1],y1)],'carpet');
      }
    }
    // Foot, landing and the bridge to the balcony
    m.block(12.2,38.3,13.6,39.65,-1,.2,'steel2'); m.block(12.75,38.35,13.7,39.6,.2,.52,'steel2',{top:'carpet'});
    m.block(21.1,36.9,23.2,38.35,LY-.3,LY,'steel',{top:'carpet',under:'steel2'}); m.block(21.6,33.4,23.1,36.95,4.55,4.8,'steel',{top:'carpet',under:'steel2'}); m.block(21.6,36.6,23.1,37.25,LY,LY+.32,'steel2',{top:'carpet'});
    for(const [u,v] of [[21.5,37],[23.05,37],[21.5,38.2],[23.05,38.2]])post(u,v,-1,LY-.3,.07,'steel2');
    for(const y of [2.3,2.55])tube([21.5,38.2,y],[23.05,38.2,y],.04,'steel');
    for(const y of [1,.55]){tube([21.1,38.32,LY+y],[23.15,38.32,LY+y],.03,'steel');tube([23.15,38.32,LY+y],[23.15,37,LY+y],.03,'steel');tube([23.1,37,4.8+y],[23.1,33.5,4.8+y],.03,'steel');tube([21.6,36.9,4.8+y],[21.6,33.5,4.8+y],.03,'steel');}
    for(const [u,v,y] of [[21.15,38.32,LY],[22.2,38.32,LY],[23.15,38.32,LY],[23.12,37,LY],[23.1,35.2,4.8],[21.6,36.9,4.8],[21.6,35.2,4.8]])post(u,v,y,y+1,.03,'steel');
  }

  const asset=await pack(k,png), local=r=>r.map(p=>P(...p)).map(([a,b])=>[fix(a-x),fix(b-z)]);
  const body=(u,v,U,V,h,low_=-4)=>({pts:local([[U,V],[u,V],[u,v],[U,v]]),low:low_,h});
  const coll=[{pts:local([[19,36.35],[2.6,36.35],[1.3,34.95],[1.3,18],[20.4,18],[20.4,34.95]]),low:-4,h:7.6},body(4,20,18.3,33.7,8.8),body(8,23.7,14.3,30,10.2),
    body(.9,.7,10.6,18,3.6),body(26.5,30.4,28.8,34.72,TOP),body(20.4,18,43.6,30.2,7.6),body(23,21.5,42,26.5,9),body(20.4,30.2,26.5,33.4,4.86),body(28.8,30.2,40.7,34.6,7.6),body(31,25,39.3,31.8,9),
    body(40.7,22.6,47.8,32.3,7.4),body(47.8,20.3,54.3,32,4.95),body(45.8,20.3,47.8,22.6,3.8),body(30.4,15.6,45.8,18,3.8),body(10.6,17.4,30.4,18,3.8),
    body(37.3,32,54.3,34.3,FL),body(37.3,34.2,44.9,34.7,1.13),body(46.3,34.2,54.5,34.7,1.13),body(33.5,34.6,37.25,36.35,1.05),
    body(20.5,33,33.4,37.2,FL),body(31.95,37.2,33.35,37.9,.4),body(2.7,36.35,8.55,37.55,1.03),body(14.1,36.35,18.7,37.55,1.03),body(-.35,20,1.1,33.4,1.03),body(8.65,36.3,13.2,37.45,FL),body(8.3,37.45,13.6,37.85,.56),body(7.9,37.85,14,38.25,.37),
    body(10.6,.7,12.25,17.4,FL),body(12.25,15.4,23.6,17.4,FL),body(12.25,.7,12.7,15.4,1.13),body(12.7,14.95,22.9,15.4,1.13),body(23.6,14.2,30.4,17.4,FL),body(23.9,13.85,30.1,14.2,.56),body(23.9,13.5,30.1,13.85,.37),
    ...[24,30].flatMap(u=>[6.3,12.6].map(v=>body(u-.42,v-.42,u+.42,v+.42,3.7))),body(23.2,5.3,30.8,17.4,4.2,3.7),
    ...[1.35,20.6].map(u=>body(u-.3,36.05,u+.3,36.65,7.4)),...[40.4,43.9,47.4,50.85,54.2].map(u=>body(u-.2,34.25,u+.2,34.65,3.25)),
    {pts:local([[31.7,37.2],...arcs(4.7,0,180,10),[22.3,37.2]]),low:-4,h:1.06},
    ...Array.from({length:8},(_,i)=>{const u=12.7+8.5*i/8,U=12.7+8.5*(i+1)/8,v=38.95-1.35*((i+.5)/8)**2+.1,h=.55+3.6*(i+1)/8-.1;return body(u,v-.68,U,v+.68,h,i<1?-4:h-.6);}),body(21.1,36.9,23.2,38.35,4.15,3.8),body(21.6,33.4,23.1,36.95,4.8,4.4)];
  const grey=0x8b8880, pale=0xb0afa8, green=0x35564f, F=(u,v,U,V,h,c,low_)=>farBlock(local([[U,V],[u,V],[u,v],[U,v]]),h,c,low_);
  const far=[F(1.3,18,20.4,36.35,5.1,grey),F(1.3,18,20.4,36.35,7.4,pale,5.1),F(.2,16.2,22.1,37.5,8.3,green,7.4),F(4,20,18.3,33.7,9.8,green,8.3),F(8,23.7,14.3,30,11.2,green,9.8),
    F(26.5,30.4,28.8,34.72,TOP+.1,grey),F(20.4,18,40.7,30.2,7.4,pale),F(28.8,30.2,40.7,34.6,5.1,grey),F(28.8,30.2,40.7,34.6,7.4,pale,5.1),F(40.7,22.6,47.8,32.3,7.3,pale),F(20.6,17,43,35.2,8.2,green,7.35),F(43,21.5,49.5,33.2,8.1,green,7.2),F(24,20.5,41,31.5,9.6,green,8.2),
    F(.9,.7,11,18,3.3,pale),F(.2,0,12.9,18,4.6,green,3.3),F(20.4,15.6,54.3,34.4,3.3,pale),F(20.6,15,45.8,36.8,4.2,green,3.3),F(45.8,19.6,55.1,36.8,4.6,green,3.3),F(23.4,5.6,30.6,15,4.9,green,3.7),F(23.6,5.9,24.4,13,3.7,grey),F(29.6,5.9,30.4,13,3.7,grey),F(23,37.2,31,43,1,grey)];
  return {asset,coll,far};
}
