// Jukrim-dong Cathedral, Chuncheon (Yaksagogae-gil 23), begun in April 1949
// (corner stone), damaged in the war, consecrated in June 1956.
// Site: the regional map has a plan of 552 m2 with a nave of 12.5 m, a tower
// stub at the south-west end, two arms and an apse at the north-east end. Two
// published points lie 30 m from it, and the lawn before it has the same axis.
// Eleven photographs on Wikimedia Commons (Jukrimdong Cathedral 2020-08-01, 001
// to 012) show the front, both flanks, the back and the inside. Cameras were
// fitted to three of them with the plan as scale: heights of the front, tower,
// arms and apse are good to about 0.3 m, places along the flanks to about 1 m.
// Estimates: the whole scale (plan of the map), the ends of the porches on the
// south-east flank, the second and third window before each arm, the back of
// the tower below the roof, leads of the windows, lit windows at night.
// The real hilltop is level, the ground data of the game climbed 8 m from the front
// to the apse: the installer cuts a terrace into it, its height is an estimate.
// The place is outside the city tiles: scripts/regional-landmarks/gangwon/
// juklim-cathedral.mjs installs it as a regional landmark.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { farBlock, fix } from './shared.mjs';
import { masonry } from './masonry.mjs';

const {floor,min,max,cos,sin,abs,hypot,PI,round}=Math;
// Metres east and south of 37.8766 N, 127.72694 E to the middle of the nave front.
export const ANCHOR=[37.8766,127.72694], FRONT=[11.8,11];
const E=[.795,-.6066], R=[.6066,.795];          // along the nave to the apse, to the right as seen from the front
export const AXIS=2.35;                          // the tower axis stands this far before the nave front
const N=6.25, L=33.4, PITCH=.6, EAVE=7.3;        // half width and length of the nave
const T=2.45, TV=4.8, TB=-.1;                    // half width of the tower, its front and back
const BAY=[3,6.5,13.6,20.6,24.1,27.6], PORCH=[10.7,17.1], ARM=[29,33.4];
const TERRACE=[-8.6,-8,8.6,7.6], TREAD=.34;

// site: x, z of the tower axis, base: floor above the ground there, drop: ground before the steps under the floor.
export const plan=site=>(u,v)=>[site.x+R[0]*u-E[0]*(v-AXIS), site.z+R[1]*u-E[1]*(v-AXIS)];

export async function build(site) {
  const P=plan(site), B=site.base;
  const k=kit(site,[['dress',[148,147,140]],['dress2',[138,137,130]],['shade',[84,83,79]],['black',[36,37,39]],['bronze',[116,102,76]],['white',[176,178,176],[40,37,30]]],.9,256,500);
  const {cell,png,put,detail,face}=k;
  const plain=new Set(['dress','dress2','shade','black','bronze','white','dark']);
  const uv=(name,...a)=>{const c=k.uv(name,...a);if(!plain.has(name)||a.length)return c;const o=[0,1].map(i=>(c[0][i]+c[2][i])/2);return c.map(()=>o);};
  const m=masonry({...k,uv},P,B), {at,dir,side,plane,sheet,flat,area,slope,block,wall}=m;
  const box=(s,l,r,y,Y,d,D,c)=>s.extrusion(l,r,B+y,B+Y,d,D,uv(c));

  // Rock faced granite with a smooth margin, twelve courses of 0.345 m, 4.14 m square.
  const W=240, H=20, rows=Array.from({length:12},(_,b)=>{
    const list=[]; let a=0;
    while(a<W){let w=hash(b*5+a,3)<.28?16+floor(hash(a,b)*6):34+floor(hash(b*7+a,4)*16);if(W-a-w<16)w=W-a;list.push([a,w]);a+=w;}
    return {list,shift:floor(hash(b,77)*W)};
  });
  cell('stone',0,0,252,252,(u,v,I,J)=>{
    const i=(I+W-4)%W, j=(J+W-4)%W, b=floor(j/H), {list,shift}=rows[b], X=(i+shift)%W, [a,w]=list.find(([a,w])=>X<a+w);
    const l=X-a, t=j%H, id=a*3+b*101, h=hash(id,1), tone=h>.94?[139,130,115]:mix([116,116,112],[141,140,133],hash(id,2));
    if(l<1||t<1)return pair([98,95,88],[3,3,3]);
    if(l<3||l>=w-2||t<3||t>=H-2)return pair(mix([150,149,142],tone,.25).map(c=>c*(.96+.08*hash(i,j))),[4,4,4]);
    const lump=.82+.17*hash((i>>1)+id,j>>1)+.17*hash((i>>2)+7*id,j>>2), edge=t===3?1.12:t>=H-4?.74:l===3?1.06:l>=w-4?.86:1;
    return pair(tone.map(c=>c*lump*edge*(.92+.16*hash(i,j))),[4,4,4]);
  });
  // Dressed jamb, nine blocks high.
  cell('quoin',254,0,24,184,(u,v,i,j)=>pair((j%20===0?[106,104,98]:mix([134,133,127],[149,147,140],hash(floor(j/20),4))).map(c=>c*(.96+.07*hash(i,j))),[4,4,4]));
  cell('plinth',254,186,124,34,(u,v,i,j)=>{const r=floor(j/15), a=(i+r*22)%40;return pair((j%15===0||a===0?[96,94,89]:mix([133,132,126],[147,145,138],hash(floor((i+r*22)/40),r+6))).map(c=>c*(.94+.1*hash(i,j))),[4,4,4]);});
  // Sheet metal with standing seams, 2.7 m wide.
  cell('metal',280,0,64,64,(u,v,i,j)=>{const a=i%10;return pair([60,61,63].map(c=>c*(a===0?1.35:a===1?.6:.93+.1*hash(floor(i/10),j>>4)+.03*hash(i,j))),[3,3,4]);});
  cell('slate',280,66,64,64,(u,v,i,j)=>{const r=floor(j/6), e=(i+r%2*5)%10;
    return pair([66,68,73].map(c=>c*(j%6===5?.7:j%6===0?1.12:e===0?.82:.92+.14*hash(floor((i+r%2*5)/10),r))),[3,3,4]);});
  // Dark stained glass with pale leads that run like branches, 1 by 3.2 m.
  cell('glass',346,0,44,124,(u,v,i,j)=>{
    const f=i<3||i>36||j>116||abs(j-92)<2||abs(j-40)<1;
    const wave=(a,b,c,s)=>abs(i-(a+b*sin(j/c+s)+j*.05))<.75, across=(a,b,c)=>abs(j-(a+b*sin(i/9+c)+i*.35))<.75;
    const bar=wave(8,5,17,0)||wave(20,6,23,2)||wave(29,5,14,4)||across(14,6,1)||across(30,7,3)||across(56,8,5)||across(74,6,2)||across(103,5,4);
    const q=hash(floor((i+4*sin(j/17))/9),floor((j+i*.3)/17)), hue=q<.5?[172,132,82]:q<.72?[142,92,64]:q<.86?[112,116,118]:[178,152,106];
    return pair(f?[30,30,31]:bar?[92,94,94]:mix([50,57,62],[30,35,39],min(1,v+.3*q)),f?[6,5,4]:bar?[14,11,8]:hue.map(c=>c*(.5+.25*v)));
  });
  cell('louvre',392,0,28,124,(u,v,i,j)=>pair(i<2||i>21?[92,93,92]:[118,120,119].map(c=>c*(j%6<2?.62:j%6===2?1.12:1)),[3,3,3]));
  cell('mould',392,186,116,34,(u,v,i,j)=>pair(mix([126,125,119],[142,141,134],hash(floor(i/28),6)).map(c=>c*(i%28===0?.72:1)*(j<1?1.12:j<12?1:j===12||j===13?.6:j<24?.86-.012*(j-14):j===24?.55:.8)*(.95+.09*hash(i,j))),[4,4,4]));
  // Double door of dark wood under a round light.
  cell('door',422,0,60,124,(u,v,i,j)=>{
    const a=i<28?i:55-i;
    if(j<32)return pair(i%9===0||j%11===0||j>29?[34,30,28]:[66,72,76],i%9===0||j%11===0||j>29?[10,7,5]:[146,113,71]);
    const x=a-3, y=(j-34)%28, panel=x>3&&x<20&&y>4&&y<24, rim=panel&&(x===4||x===19||y===5||y===23);
    if(a>24&&a<27&&j>66&&j<92)return pair([132,128,118],[22,18,13]);
    return pair(a>=27?[26,18,16]:rim?[44,28,23]:panel?[70,42,34]:[58,36,30],[9,6,4]);
  });
  // Porch door, one leaf with six panels.
  cell('leaf',464,126,44,58,(u,v,i,j)=>{
    if(j<11)return pair(j<1||j>9||i<2||i>37?[30,30,31]:(i+j)%7===0||i%8===0?[120,122,122]:[46,52,56],j>9?[6,5,4]:(i+j)%7===0?[12,9,7]:[170,130,80]);
    const y=(j-12)%15, x=i<20?i:39-i, p=x>4&&x<18&&y>2&&y<13;return pair(p?[58,40,34]:[42,33,30],[6,5,4]);});
  // Pale glass behind a net of bars.
  cell('rose',280,132,52,52,(u,v,i,j)=>{const X=i-23.5,Y=j-23.5,r=hypot(X,Y),t=((Math.atan2(Y,X)/PI*6)+12.5)%1;
    const bar=[6,12.5,18.5].some(q=>abs(r-q)<.8)||r>6&&abs(t-.5)<7/(r*6)||r<6&&(abs(X)<.8||abs(Y)<.8)||r>22;return pair(bar?[74,80,82]:[132,152,160],bar?[22,18,13]:[140,118,84]);});
  cell('pave',348,126,60,58,(u,v,i,j)=>{const r=floor(j/9), a=(i+r%2*9)%18, d=a===0||j%9===0;return pair([108,109,108].map(c=>c*(d?.8:.9+.16*hash(floor((i+r%2*9)/18),r)+.05*hash(i,j))),[4,4,4]);});

  const STONE=['stone',4.14,4.14,4.14,4.14,4/248], METAL=['metal',2.7,2.7], PLINTH=['plinth',3,.75], FOOT=.66, LOW=-3.6, UP=.6;       // stone starts at UP behind the flat courses
  const st=(s,l,r,y,Y,d=0)=>area(s,l,r,y,Y,d,STONE);
  const poly=(s,pts,d=0,skin=STONE)=>sheet(flat(s,d),pts,...skin);
  const way=(s,a,h,o)=>{const p=s.p(0,0,0),q=s.p(a,h,o);return q.map((v,i)=>v-p[i]);};
  const q=(s,pts,name,w)=>plane(pts.map(([a,h,d])=>s.p(a,B+h,d)),name,way(s,...w));
  const turn=(s,a,d,b,D)=>{const f=(a,b)=>{const [e,,g]=s.p(a,0,b);return [e,g];};return k.strip(f(a,d),f(b,D));};
  // Two flat courses round the foot. Below the floor the wall goes on.
  const foot=(s,l,r,d=0)=>{ sheet((m,y)=>s.p(m,B+FOOT-1.5+y,d+.09),[[l,0],[l,1.5],[r,1.5],[r,0]],...PLINTH); s.surface(l,r,B+LOW,B+FOOT-1.5,d+.09,uv('dress2')); s.cap(l,r,B+FOOT,d,d+.09,uv('dress')); };
  const string=(s,l,r,y,Y,D,d=0,name='dress')=>box(s,l,r,y,Y,d,D,name);
  // Moulded course: a square lip over a hollow, stones of 1.4 m.
  const mould=(s,l,r,y,Y,D)=>{ area(s,l,r,y,Y,D,['mould',5.6,Y-y]); const c=uv('dress2'); s.cap(l,r,B+Y,0,D,c); s.cap(l,r,B+y,D,0,uv('shade')); s.end(l,B+y,B+Y,0,D,c); s.end(r,B+y,B+Y,D,0,c); };
  // Stepped buttress on a strip, a sloping stone on every step.
  const butt=(s,c,w,y,stages,feet=false)=>{
    const l=c-w, r=c+w;
    if(feet){const D=stages[0][1]; foot(s,l-.09,r+.09,D); for(const t of [turn(s,r,D,r,0),turn(s,l,0,l,D)])foot(t,0,D);}
    stages.forEach(([Y,D],i)=>{
      st(s,l,r,y,Y,D); st(turn(s,r,D,r,0),0,D,y,Y); st(turn(s,l,0,l,D),0,D,y,Y);
      const E2=stages[i+1]?.[1]??0, h=(D-E2)*.75+.08, a=l-.06, b=r+.06, F=D+.08;
      q(s,[[a,Y,F],[b,Y,F],[b,Y+h,E2],[a,Y+h,E2]],'dress',[0,1,1]); q(s,[[a,Y-.13,F],[b,Y-.13,F],[b,Y,F],[a,Y,F]],'dress',[0,0,1]);
      q(s,[[a,Y-.13,0],[b,Y-.13,0],[b,Y-.13,F],[a,Y-.13,F]],'shade',[0,-1,0]);
      for(const e of [-1,1]){const g=e<0?a:b; q(s,[[g,Y-.13,E2],[g,Y-.13,F],[g,Y,F],[g,Y+h,E2]],'dress2',[e,0,0]);if(E2)q(s,[[g,Y-.13,0],[g,Y-.13,E2],[g,Y+h,E2],[g,Y+h,0]],'dress2',[e,0,0]);
        if(E2)q(s,[[g,Y+h,0],[g,Y+h,E2],[e<0?l:r,Y+h,E2],[e<0?l:r,Y+h,0]],'dress',[0,1,0]);}
      y=Y;
    });
  };
  // Ring of cut stones in two shades between radii r and R.
  const vous=(s,c,y,r,R,D,n,from=0,to=PI,lip=false)=>{
    const p=(a,e,d)=>s.p(c-e*cos(a),B+y+e*sin(a),d);
    for(let i=0;i<n;i++){const a=from+(to-from)*i/n,b=from+(to-from)*(i+1)/n,w=(i*4+3)%9, t=[(20*w+20)/180,20*w/180], g=uv('dress2');
      face([p(a,r,D),p(a,R,D),p(b,R,D),p(b,r,D)],[[0,0],[1,0],[1,1],[0,1]].map(([x,y])=>uv('quoin',x,x,t[y],t[y])[0])); face([p(a,R,D),p(a,R,0),p(b,R,0),p(b,R,D)],g);
      if(lip)face([p(a,r,0),p(a,r,D),p(b,r,D),p(b,r,0)],g);}
  };
  const key=(s,c,y,Y,w,W2,D)=>{ q(s,[[c-w,y,D],[c+w,y,D],[c+W2,Y,D],[c-W2,Y,D]],'dress',[0,0,1]); q(s,[[c-W2,Y,0],[c+W2,Y,0],[c+W2,Y,D],[c-W2,Y,D]],'dress',[0,1,0]); q(s,[[c-w,y,0],[c+w,y,0],[c+w,y,D],[c-w,y,D]],'shade',[0,-1,0]);
    for(const e of [-1,1])q(s,[[c+e*w,y,0],[c+e*w,y,D],[c+e*W2,Y,D],[c+e*W2,Y,0]],'dress2',[e,0,0]); };
  // Picture under a round head. w, h: size of the drawing.
  const pane=(s,o,name,w,h,n=8)=>{const {c,w:a,f,h:top,d}=o,r=a/2,sp=top-r, pts=[[w/2-r,0]];
    for(let i=0;i<=n;i++){const t=PI*i/n;pts.push([w/2-r*cos(t),sp-f+r*sin(t)]);} pts.push([w/2+r,0]);
    sheet((q,y)=>s.p(c-w/2+q,B+f+y,d),pts,name,w,h);};
  // Round headed opening with its frame of cut stone.
  const arched=(c,w,f,h,{name='glass',size=[w,h-f],band=.3,D=.05,sill=true,keyed=.42,deep=.32,n=8}={})=>({c,w,f,h,rise:w/2-.001,n,q:deep,draw:(s,o)=>{
    pane(s,o,name,...size,n); const sp=h-w/2;
    vous(s,c,sp,w/2,w/2+band,D,7);
    for(const e of [-1,1]){const a=e<0?c-w/2-band:c+w/2; put(s,a,a+band,B+f,B+sp,D,'quoin',0,1,1-min(1,(sp-f)/3.1),1);
      if(e<0)s.end(a,B+f,B+sp,0,D,uv('dress2'));else s.end(a+band,B+f,B+sp,D,0,uv('dress2'));}
    if(keyed)key(s,c,h-.02,h+keyed,.1,.17,D+.08);
    if(sill)string(s,c-w/2-.2,c+w/2+.2,f-.17,f,.16);
  }});
  // Wall square of 2.1 m with a round window of radius r.
  const oculus=(s,c,y,a,r)=>{
    const n=24, e=t=>[cos(t),sin(t)], out=t=>{const [x,z]=e(t),f=a/max(abs(x),abs(z));return [c+x*f,y+z*f];}, inn=t=>{const [x,z]=e(t);return [c+x*r,y+z*r];};
    for(let i=0;i<n;i++){const g=2*PI*i/n,h=2*PI*(i+1)/n, A=inn(g),C=inn(h);
      poly(s,[A,out(g),out(h),C].reverse()); q(s,[[...A,0],[...C,0],[...C,-.26],[...A,-.26]],'dress2',[c-(A[0]+C[0])/2,y-(A[1]+C[1])/2,0]);}
    const disc=Array.from({length:n},(_,i)=>{const t=-2*PI*i/n;return [r+r*cos(t),r+r*sin(t)];});
    sheet((p,h)=>s.p(c-r+p,B+y-r+h,-.26),disc,'rose',2*r,2*r);
    vous(s,c,y,r,r+.42,.07,20,0,2*PI);
    for(const [x,z] of [[0,1],[0,-1],[1,0],[-1,0]]){const w=x?.36:.17,h=x?.17:.36;string(s,c+x*(r+.45)-w,c+x*(r+.45)+w,y+z*(r+.45)-h,y+z*(r+.45)+h,.13);}
  };
  // Gable that stands over a roof, with its coping: outline [m, y] from left to right along the strip.
  const gable=(s,base,pts,deep=.42,over=.09,t=.17)=>{
    const lo=pts[0][0], hi=pts.at(-1)[0];
    for(let i=1;i<pts.length;i++){const [a,b]=[pts[i-1],pts[i]]; if(b[0]-a[0]<.01)continue;
      poly(s,[[a[0],base],a,b,[b[0],base]]);
      q(s,[[a[0],base,-deep],[...a,-deep],[...b,-deep],[b[0],base,-deep]],'dress2',[0,0,-1]);
      const f=(p,h,o)=>[p[0]+(p===pts[0]?-over:p===pts.at(-1)?over:0),p[1]+h,o], O=over, I=-deep-over;
      q(s,[f(a,0,O),f(b,0,O),f(b,t,O),f(a,t,O)],'dress',[0,0,1]); q(s,[f(a,t,O),f(b,t,O),f(b,t,I),f(a,t,I)],'dress',[0,1,0]);
      q(s,[f(a,0,I),f(b,0,I),f(b,t,I),f(a,t,I)],'dress2',[0,0,-1]); q(s,[f(a,0,O),f(b,0,O),f(b,0,0),f(a,0,0)],'shade',[0,-1,0]);}
    for(const [p,e,g] of [[pts[0],-1,lo],[pts.at(-1),1,hi]]){
      q(s,[[g,base,0],[g,p[1],0],[g,p[1],-deep],[g,base,-deep]],'dress2',[e,0,0]);
      q(s,[[g+e*over,p[1],over],[g+e*over,p[1]+t,over],[g+e*over,p[1]+t,-deep-over],[g+e*over,p[1],-deep-over]],'dress',[e,0,0]);}
  };

  // Nave.
  const lamp={size:[.98,3.2]};
  const front=side(N,0,-N,0), back=side(-N,-L,N,-L), flank={1:side(N,-L,N,0),'-1':side(-N,0,-N,-L)}, on=(e,s)=>e>0?L-s:s;
  for(const e of [-1,1]){
    const [l,r]=e>0?[0,N-T]:[N+T,2*N];
    wall(front,l,r,UP,EAVE,[arched(N-e*4.35,1.05,2.2,5.45,{size:[1.08,3.3],band:.36})],STONE,'dress'); foot(front,l,r);
    mould(front,e>0?-.14:l,e>0?r:r+.14,7.02,7.3,.14);
    butt(front,N-e*(N-.42),.42,UP,[[4.9,.55],[6.6,.3]],true);
    st(back,e>0?N+3.2:0,e>0?2*N:N-3.2,UP,EAVE); foot(back,e>0?N+3.2:0,e>0?2*N:N-3.2); mould(back,e>0?N+3.2:-.14,e>0?2*N+.14:N-3.2,7.02,7.3,.14);
    butt(back,N+e*(N-.42),.42,UP,[[4.5,.5],[6.6,.28]],true);
  }
  const top=u=>7.92+PITCH*(5.55-abs(u));
  gable(front,EAVE,[[0,7.92],[.7,7.92],[N-T,top(T)]]); gable(front,EAVE,[[N+T,top(T)],[2*N-.7,7.92],[2*N,7.92]]);
  gable(back,EAVE-.02,[[-.12,EAVE],[N,top(0)],[2*N+.12,EAVE]]);
  for(const e of [-1,1]){
    const s=flank[e];
    wall(s,0,L,UP,EAVE,BAY.map(b=>arched(on(e,b),.95,2.15,5.25,lamp)),STONE,'dress'); foot(s,0,L);
    mould(s,.0,L,7.02,7.22,.12);
    butt(s,on(e,.5),.42,UP,[[4.9,.55],[6.6,.3]],true);
    for(const b of [4.75,8.55,12.7,15.1,19.25,22.35,25.85])butt(s,on(e,b),.36,UP,[[4.9,.52],[6.55,.28]],true);
    butt(s,on(e,L-.0-.42),.42,4.9,[[6.6,.28]]);
    // Roof plane, dark gutter, small dormers.
    const o=e>0?side(N+.28,-L+.42,N+.28,-.42):side(-N-.28,-.42,-N-.28,-L+.42), y0=EAVE-.02, run=N+.28;
    slope(o,[[0,0],[0,run],[o.length,run],[o.length,0]],y0,PITCH,METAL);
    box(o,0,o.length,y0-.13,y0+.03,-.3,.1,'black');
    for(const b of BAY.filter((_,i)=>i===1||i===2||i===3||i===5)){
      const w=.7, h=1.08, a=1.25, y=y0+PITCH*a, c=e>0?L-.42-b:b-.42, f=(m,H,d)=>[c+m,y+H,d];
      q(o,[f(-w,0,-a),f(w,0,-a),f(0,h,-a)],'black',[0,0,1]); q(o,[f(-w*.72,.12,-a+.03),f(w*.72,.12,-a+.03),f(0,h-.24,-a+.03)],'white',[0,0,1]);
      for(const g of [-1,1])q(o,[f(g*(w+.06),-.06,-a+.1),f(0,h+.06,-a+.1),f(0,h+.06,-a-(h+.06)/PITCH)],'black',[g,.7,0]);
    }
  }

  // Arms and porches: low rooms with a gable at the end.
  const annex=(e,uo,s0,s1,Y,peak,{end=null,face:hole=null})=>{
    const w=s1-s0, tip=e>0?side(uo,-s1,uo,-s0):side(-uo,-s0,-uo,-s1);
    const fore=e>0?side(uo,-s0,N,-s0):side(-N,-s0,-uo,-s0), rear=e>0?side(N,-s1,uo,-s1):side(-uo,-s1,-N,-s1), l=uo-N;
    wall(tip,0,w,end===null||end.sill?UP:-.2,Y,end?[end(w/2)]:[],STONE,'dress'); 
    wall(fore,0,l,UP,Y,hole?[hole(e>0?uo-9.95:9.95-N)]:[],STONE,'dress'); st(rear,0,l,UP,Y);
    for(const s of [fore,rear])foot(s,0,l);
    if(end===null||end.sill)foot(tip,-.09,w+.09); else for(const g of [-1,1])foot(tip,g<0?-.09:w/2+.75,g<0?w/2-.75:w+.09);
    mould(tip,-.16,w+.16,Y,Y+.3,.16); mould(fore,e>0?-.16:0,e>0?l:l+.16,Y,Y+.24,.13); mould(rear,e>0?0:-.16,e>0?l+.16:l,Y,Y+.24,.13);
    gable(tip,Y+.3,[[0,Y+.78],[.42,Y+.78],[w/2,peak],[w-.42,Y+.78],[w,Y+.78]],.38,.08,.15);
    const p=(peak-.2-Y-.24)/(w/2+.15);
    for(const s of [fore,rear]){const h=w/2+.15, o=k.strip([s.p(0,0,.15)[0],s.p(0,0,.15)[2]],[s.p(l,0,.15)[0],s.p(l,0,.15)[2]]), lip=(s===fore)===(e>0);
      slope(o,[[lip?.38:0,0],[lip?.38:0,h],[lip?l:l-.38,h],[lip?l:l-.38,0]],Y+.26,p,METAL); box(o,lip?.38:0,lip?l:l-.38,Y+.15,Y+.28,-.1,.06,'black');}
  };
  const light=c=>arched(c,1,1.75,4.1,{band:.36,size:[1.02,2.4]}); light.sill=true;
  const small=c=>arched(c,.85,1.75,4.05,{size:[.88,2.35]});
  const gate=c=>arched(c,.98,.2,3.15,{name:'leaf',size:[1,2.96],band:.36,sill:false,deep:.24});
  for(const e of [-1,1]){
    annex(e,11.75,...ARM,4.6,6.3,{end:light,face:small});
    PORCH.forEach((c,i)=>{annex(e,8.2,c-1.7,c+1.7,4.55,6.2,{end:i?gate:null});
      if(i){const s=e>0?side(8.2,-c-1.7,8.2,-c+1.7):side(-8.2,-c+1.7,-8.2,-c-1.7);string(s,.9,2.5,LOW,.2,.26);string(s,.8,2.6,LOW,.02,.62);}});
  }

  // Apse: five sides of an octagon.
  {
    const c=[[-3.2,-L],[-3.2,-37.73],[-1.33,-39.6],[1.33,-39.6],[3.2,-37.73],[3.2,-L]];
    c.slice(1).forEach((p,i)=>{const s=side(...c[i],...p), l=s.length, x=.41;
      wall(s,0,l,UP,8.1,i%2?[arched(l/2,.8,1.65,4.8,{band:.32,size:[.82,3.16]})]:[],STONE,'dress'); foot(s,-.04,l+.04);
      mould(s,-.1*x,l+.1*x,6.12,6.36,.1); mould(s,-.1*x,l+.1*x,8.1,8.34,.1);
      const o=k.strip(...[0,l].map(a=>{const [e,,g]=s.p(a,0,.3);return [e,g];})), r=3.5, end=i===0||i===4, z=r*Math.tan(PI/8);
      const a=i===0?0:-.3*x, b=i===4?l:l+.3*x, A=k.strip(...[a,b].map(a=>{const [e,,g]=s.p(a,0,.3);return [e,g];})), M=A.length;
      slope(A,end?(i?[[0,0],[z,r],[M,r],[M,0]]:[[0,0],[0,r],[M-z,r],[M,0]]):[[0,0],[M/2,r],[M,0]],8.34,PITCH,METAL);
      box(A,0,M,8.24,8.42,-.3,.08,'black');
      if(i===2){const w=.86,h=1.5,d=-.9,y=8.34+PITCH*.9,f=(m,H,e)=>[M/2+m,y+H,e];
        q(A,[f(-w,0,d),f(w,0,d),f(0,h,d)],'black',[0,0,1]);
        sheet((m2,y2)=>A.p(M/2-.62+m2,B+y+.12+y2,d+.03),[[0,0],[.62,1.08],[1.24,0]],'louvre',1.24,2.6);
        for(const g of [-1,1])q(A,[f(g*(w+.06),-.06,d+.1),f(0,h+.06,d+.1),f(0,h+.06,d-2.55)],'black',[g,.7,0]);}
    });
    plane([at(-3.4,-L-.02,8.3),at(3.4,-L-.02,8.3),at(0,-L-.02,10.4)],'shade',dir(0,1));
  }

  // Tower.
  const faces=[[side(T,TV,-T,TV),'f'],[side(-T,TV,-T,TB),'l'],[side(-T,TB,T,TB),'b'],[side(T,TB,T,TV),'r']], TOP=17.25;
  for(const [s,o] of faces){
    const l=s.length, c=o==='b'||o==='f'?T:o==='r'?2.2-TB:TV-2.2, from=o==='b'?9:o==='f'?0:UP;
    if(o==='f'){
      const door={c,w:2,f:.1,h:3.7,rise:.999,n:12,q:.7,draw:(s,h)=>{pane(s,h,'door',2.02,3.62,12);
        vous(s,c,2.7,1,1.72,.09,13); for(const e of [-1,1]){const a=e<0?c-1.72:c+1;put(s,a,a+.72,B+.1,B+2.7,.09,'quoin',0,1,.16,1);if(e<0)s.end(a,B+.1,B+2.7,0,.09,uv('dress2'));else s.end(a+.72,B+.1,B+2.7,.09,0,uv('dress2'));}
        detail(()=>vous(s,c,2.7,1.72,1.84,.16,13,0,PI,true));
        key(s,c,3.72,4.86,.16,.25,.24); string(s,c-.32,c+.32,4.74,4.9,.3);
        detail(()=>{string(s,c-.035,c+.035,4.05,4.6,.29,0,'dress2');string(s,c-.13,c+.13,4.34,4.41,.29,0,'dress2');});}};
      wall(s,0,l,from,8.35,[door],STONE,'dress'); for(const g of [0,1])foot(s,g?c+1.74:0,g?l:c-1.74);
    } else if(o==='b')st(s,0,l,from,12);
    else {wall(s,0,l,from,8.35,[arched(c,.88,2.3,5.6,{size:[.9,3.3]})],STONE,'dress'); foot(s,0,l);}
    if(o!=='b'){st(s,0,c-1.05,8.35,10.45);st(s,c+1.05,l,8.35,10.45);oculus(s,c,9.4,1.05,.8);st(s,0,l,10.45,12);}
    const bell=e=>arched(l/2+e*.62,.84,13.3,16,{name:'louvre',size:[.86,2.7],band:e?.2:.2,sill:false,keyed:.34,deep:.26});
    wall(s,0,l,12,TOP,[bell(-1),bell(1)],STONE,'dress'); string(s,l/2-1.35,l/2+1.35,13.12,13.3,.16);
    if(o!=='b')mould(s,-.0,l,7.02,7.28,.12); mould(s,0,l,11.92,12.16,.13);
    // Corner buttresses.
    for(const e of [-1,1]){
      const inner=o==='b'||o==='l'&&e>0||o==='r'&&e<0;
      butt(s,l/2+e*(l/2-.38),.38,inner?(o==='b'?9.2:9.9):UP,inner?[[11.75,.42],[17.1,.2]]:[[5.95,.62],[11.75,.5],[17.1,.2]],!inner);
    }
    mould(s,-.24,l+.24,17.2,17.5,.24); string(s,-.34,l+.34,17.5,17.66,.34); box(s,-.42,l+.42,17.66,17.8,-.2,.42,'black');
  }
  // Rain pipes on the back of the tower and at the front end of the flanks.
  detail(()=>{const s=faces[2][0];for(const a of [.95,s.length-.95])box(s,a-.06,a+.06,10.3,17.6,.0,.14,'black');
    for(const e of [-1,1]){const c=on(e,1.25);box(flank[e],c-.05,c+.05,-.4,7.1,.02,.14,'black');}});
  // Spire: a square with cut corners.
  {
    const cv=(TV+TB)/2, y=17.8, Y=25, r=2.62, c=[[1,.6],[.6,1],[-.6,1],[-1,.6],[-1,-.6],[-.6,-1],[.6,-1],[1,-.6]], n=4;
    plane([at(-T-.4,cv-2.85,y),at(T+.4,cv-2.85,y),at(T+.4,cv+2.85,y),at(-T-.4,cv+2.85,y)],'black');
    for(let i=0;i<8;i++){const [a,b]=[c[i],c[(i+1)%8]],w=hypot(a[0]-b[0],a[1]-b[1])*r;
      for(let j=0;j<n;j++){const f=j/n,g=(j+1)/n*(j===n-1?.98:1),p=(d,t)=>at(d[0]*r*(1-t),cv+d[1]*r*(1-t),y+(Y-y)*t),U=(e,t,v)=>uv('slate',.5+e*w*(1-t)/6.8,.5,v,0)[0];
        const v0=1,v1=.04;plane([p(a,f),p(b,f),p(b,g),p(a,g)],[U(-1,f,v0),U(1,f,v0),U(1,g,v1),U(-1,g,v1)],dir(a[0]+b[0],a[1]+b[1],.3));}
      // Lead roll on each edge.
      detail(()=>{const [x,z]=a,l=hypot(x,z),t=[-z/l*.05,x/l*.05],p=(e,h,o)=>at((x*r)*(1-h)*o+t[0]*e,cv+(z*r)*(1-h)*o+t[1]*e,y+(Y-y)*h);
        plane([p(-1,0,1.0),p(1,0,1.0),p(1,.97,1.0),p(-1,.97,1.0)].map((v,i)=>[v[0]+R[0]*x*.05-E[0]*z*.05,v[1]+.02,v[2]+R[1]*x*.05-E[1]*z*.05]),'black',dir(x,z,.3));});}
    m.turned(0,cv,[[.1,24.75],[.17,24.95],[.21,25.1],[.14,25.27],[.045,25.35]],'black',8);
    const bar=(u0,v0,u1,v1,y0,y1)=>block(u0,v0,u1,v1,y0,y1,'bronze',{under:'bronze'}), g=.038;
    bar(-g,cv-g,g,cv+g,25.3,27.4); bar(-.6,cv-g,.6,cv+g,26.52,26.6);
    detail(()=>{for(const [u,y0] of [[-.6,26.56],[.6,26.56],[0,27.36]])bar(u-.07,cv-.05,u+.07,cv+.05,y0-.07,y0+.07);
      for(const a of [1,3,5,7]){const X=cos(a*PI/4),Z=sin(a*PI/4);plane([at(0,cv+.03,26.5),at(X*.3+.02,cv+.03,26.56+Z*.3),at(X*.3-.02,cv+.03,26.6+Z*.3)],'bronze',dir(0,1));plane([at(0,cv-.03,26.5),at(X*.3+.02,cv-.03,26.56+Z*.3),at(X*.3-.02,cv-.03,26.6+Z*.3)],'bronze',dir(0,-1));}});
  }

  // Paved forecourt, level with the door, and broad steps down to the lawn.
  const [u0,v0,u1,v1]=TERRACE, STEPS=max(1,Math.ceil((site.drop+.1)/.16)), rise=(site.drop+.1)/STEPS;
  {
    const c=[[u1,v1],[u0,v1],[u0,v0],[u1,v0]];
    c.forEach((p,i)=>{const s=side(...p,...c[(i+1)%4]);st(s,0,s.length,-2.6,-.14);string(s,-.05,s.length+.05,-.14,.02,.05);});
    const pave=(a,b,A,C)=>sheet((m,h)=>at(m,h,.02),[[a,b],[a,C],[A,C],[A,b]].map(([m,h])=>[m,h]),'pave',2.7,2.6);
    pave(u0,.0,u1,v1); pave(u0,v0,-N,0); pave(N,v0,u1,0);
    for(let i=1;i<STEPS+1;i++)block(-2.6,v1-.1,2.6,v1+TREAD*i,-rise*(i+1),-rise*i,i%2?'dress':'dress2');
    // Stone walk over the lawn, laid on the ground of the game: rows [v, height at u -1.8, height at u 1.8]
    for(let i=1;i<(site.walk||[]).length;i++){const [v,a,b]=site.walk[i-1],[V,c,d]=site.walk[i],q=[[-1.8,v,a],[-1.8,V,c],[1.8,V,d],[1.8,v,b]];
      sheet((m,h)=>{const t=(h-v)/(V-v),w=(m+1.8)/3.6;return at(m,h,(a+(c-a)*t)*(1-w)+(b+(d-b)*t)*w);},q.map(([m,h])=>[m,h]),'pave',2.7,2.6);
      for(const [n,y,Y] of [[-1,a,c],[1,b,d]]){const p=[at(1.8*n,v,y),at(1.8*n,V,Y),at(1.8*n,V,Y-.3),at(1.8*n,v,y-.3)];plane(n>0?p:p.reverse(),'shade',dir(n,0));}
    }
    // Threshold with its dark ramp.
    block(-1.7,TV,1.7,TV+.45,-.1,.1,'dress2'); plane([at(-1.5,TV+.45,.1),at(1.5,TV+.45,.1),at(1.5,TV+1.7,.03),at(-1.5,TV+1.7,.03)],'black');
  }

  const rel=(...p)=>p.map(([u,v])=>{const [a,b]=P(u,v);return [fix(a-site.x),fix(b-site.z)];}), quad=(u,v,U,V)=>rel([U,V],[u,V],[u,v],[U,v]);
  const body=(pts,h)=>({pts,h:fix(B+h)});
  const coll=[body(quad(-T-.55,TB,T+.55,TV+.55),17.6),body(quad(-N,-L,N,0),EAVE),body(rel([3.2,-L],[-3.2,-L],[-3.2,-37.73],[-1.33,-39.6],[1.33,-39.6],[3.2,-37.73]),8.3),
    ...[-1,1].flatMap(e=>[[11.75,...ARM,5.2],...PORCH.map(c=>[8.2,c-1.7,c+1.7,5.1])].map(([u,a,b,h])=>body(quad(min(e*u,e*N),-b,max(e*u,e*N),-a),h))),
    body(quad(...TERRACE),.02),...Array.from({length:STEPS},(_,i)=>body(quad(-2.6,v1+TREAD*i,2.6,v1+TREAD*(i+1)),-rise*(i+1)))].filter(c=>c.h>.05);
  const GREY=0x8d8c86, ROOF=0x3c3d3f, far=[], b=(u,v,U,V,y,Y,col)=>far.push(['b',...farBlock(quad(u,v,U,V),B+Y,col,y===null?-4:B+y)]);
  b(-T-.4,TB,T+.4,TV+.4,null,17.6,GREY); b(-N,-L,N,0,null,EAVE,GREY); b(-3.1,-39.1,3.1,-L,null,8.3,GREY);
  b(-11.75,-ARM[1],11.75,-ARM[0],null,5.6,GREY); for(const c of PORCH)b(-8.2,-c-1.7,8.2,-c+1.7,null,5.6,GREY); b(...TERRACE,null,.02,0x7c7d7b);
  const [ax,az]=rel([0,(TV+TB)/2])[0], ry=Math.atan2(-R[1],R[0]);
  // A four sided frustum takes the distance to its corners over the square, so the nave roof is one, too.
  const [mx,mz]=rel([0,-L/2])[0], k2=Math.SQRT2; far.push(['f',mx,fix(B+EAVE),mz,fix(N*k2),fix(L/2*k2),.15,fix(L/2*k2),3.8,4,fix(ry),ROOF]);
  far.push(['f',ax,fix(B+17.6),az,3.9,3.9,.17,.17,7.4,4,fix(ry),ROOF]);
  b(-.06,2.29,.06,2.41,24.9,27.4,0x74664c);
  return {asset:await pack(k,png),coll,far};
}
