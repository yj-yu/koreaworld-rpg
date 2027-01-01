// Kumgwang Temple, Uiju. Three separately searchable groups share one
// hillside court. Bay widths follow the architectural descriptions. The
// site axis, levels, separation and small rear buildings are estimated.
import { TEX, PI, sin, cos, tint, mix } from './model-kit.mjs';

const pair=[-1,1], up=([x,y,z],v)=>[x,y+v,z];
const rng=s=>()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
const uv=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
const art=(t,x,y,w,h)=>[t,[uv(x,y+h),uv(x+w,y+h),uv(x+w,y),uv(x,y)]];
const hall=(...a)=>art(TEX.tower,...a), edge=(...a)=>art(TEX.station,...a), gate=(...a)=>art(TEX.clock,...a);
const mainSign=hall(4,4,152,42), postBoard=hall(162,4,19,109), lotus=hall(187,5,62,62);
const opening=hall(4,52,68,118), lattice=hall(77,52,79,118), red=hall(162,120,89,49);
const ends=hall(186,73,64,39), blueBand=hall(4,176,152,33), redBand=hall(4,214,152,36), buds=hall(162,176,89,74);
const tiles=edge(4,4,126,124), halfTiles=edge(4,4,63,124), stones=edge(135,4,116,124);
const soil=edge(4,134,126,116), boards=edge(135,134,116,55), lime=edge(135,195,116,55);
const gateSign=gate(4,4,247,44), blue=gate(4,54,117,53), roses=gate(126,54,125,53);
const dragon=gate(4,113,130,137), music=gate(139,113,112,71), grain=gate(139,191,112,59);
const all=(m,fn)=>{for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>fn(i));};
const line=(r,n)=>Array.from({length:n+1},(_,i)=>r*(i*2/n-1));
function front(m,x,z,w,y,t,c,p) {
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,t,z],[x-w/2,t,z],c,...p);
}
function flat(m,x,z,w,d,y,c,p) {
  m.face([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],c,...p);
}
function surround(m,w,d,b,t,c,p,size=3) {
  all(m,i=>{
    const a=i%2?d:w,z=(i%2?w:d)/2,n=m.near?Math.max(1,Math.round(a/size)):1;
    for(let j=0;j<n;j++)front(m,((j+.5)/n-.5)*a,z,a/n,b,t,c,p);
  });
}
function terrace(m,x,z,w,d,b,t,c,p=soil,wall=stones) {
  m.tread(x,z,w,d,t);
  m.frame(x,z,0,()=>{
    surround(m,w,d,b,t,p===boards?0xac8064:0xded3bc,wall);
    const nx=m.near?Math.ceil(w/(p===boards?3.7:5)):1,nz=m.near?Math.ceil(d/(p===boards?1.48:4.8)):1;
    for(let j=0;j<nx;j++)for(let k=0;k<nz;k++)
      flat(m,w*((j+.5)/nx-.5),d*((k+.5)/nz-.5),w/nx,d/nz,t,c,p);
  });
}
// Narrow kerbs only on closed edges. The walker probes half a metre
// above its feet, so an unguarded two-step drop can otherwise be crossed
// sideways. The open ends and every landing retain their true elevations.
function edgeStop(m,x,z,w,d,y) {
  m.rect(x,z,w,d,y+.257);
}
function margin(m,w,d,y,entry,w0,rear) {
  for(const s of pair){
    edgeStop(m,s*(w*.5-.043),0,.084,d,y);
    const a=entry+s*w0*.5,b=s*w*.5;
    edgeStop(m,(a+b)*.5,d*.5-.043,Math.abs(a-b),.084,y);
  }
  if(rear)for(const s of pair) {
    const a=rear[0]+s*rear[1]*.5,b=s*w*.5;
    edgeStop(m,(a+b)*.5,-d*.5+.043,Math.abs(a-b),.084,y);
  }else edgeStop(m,0,-d*.5+.043,w,.084,y);
}
function flight(m,x,z,w,y,n,d=.52,step=.16) {
  for(let j=0;j<n;j++) {
    const h=y-(j+1)*step,a=z+j*d,t=a+d,b=h-step-.036;
    const shade=tint(0xd4caba,j%4===0?.93:1);
    m.tread(x,a+d*.5,w,d,h);
    flat(m,x,a+d*.5,w,d,h,shade,lime);
    front(m,x,t,w,b,h,tint(shade,.79),lime);
    for(const s of pair){
      const q=x+s*w*.5;
      if(h>.244||j>0||n>2)edgeStop(m,q-s*.029,a+d*.5,.057,d,h);
      m.face([q,b,a],[q,b,t],[q,h,t],[q,h,a],0x8a7b67,...lime);
    }
    if(!m.near)continue;
    const u=x+sin(j*1.74)*w*.234;
    m.face([u-.032,h+.017,a],[u+.014,h+.017,a],[u+.044,h+.017,t],[u+.012,h+.017,t],0x7b7061);
    front(m,u+.028,t+.014,.028,b+.04,h,0x554a39,grain);
    front(m,x,t+.018,w,h-.043,h,0xc6b094,lime);
  }
}
function worn(m,x,z,rx,rz,b,t,c,rand,n=6) {
  const q=Array.from({length:n},(_,i)=>{
    const a=2*PI*i/n,f=rand()*.28+.76;
    return [x+rx*f*cos(a),b+(t-b)*(.49+rand()*.46),z+rz*f*sin(a)];
  });
  for(let i=0;i<n;i++){
    const a=q[i],d=q[(i+1)%n];
    m.face([a[0],b,a[2]],[d[0],b,d[2]],d,a,tint(c,.74+.23*rand()));
    m.tri(d,a,[x+rx*.11,t,z-rz*.04],tint(c,.91+.14*rand()));
  }
}
function curb(m,x,z,w,y,seed,large=false) {
  if(!m.near)return;
  const rand=rng(seed),n=Math.ceil(w/(large?.74:.49));
  for(let i=0;i<n;i++){
    const u=x+w*((i+.5)/n-.5),v=z+.04*rand();
    worn(m,u,v,w/n*.57,.112+rand()*.076,y-.17,y+(large?.13:.048)+.047*rand(),
      tint(0xaa9d88,.88+rand()*.18),rand);
  }
}
function blockPost(m,x,z,r,h,low) {
  m.block(line(PI,8).slice(0,-1).map(a=>[x+r*cos(a),z+r*sin(a)]),h,low);
}
function column(m,x,z,r,b,t,mode='hall',visible=false,low) {
  const lower=mode==='pier',thick=mode==='hall',n=m.near?10:5;
  const foot=lower?r+.132:r+.071,h=b+(lower?.415:.147);
  const c=lower?0xa26559:thick?0x963d32:0x9e5041,head=r*(lower?.83:thick?.95:.83);
  if(visible)blockPost(m,x,z,foot,t,low);
  if(!m.near){
    m.ring(x,z,r,r,b,head,head,t,c,n,null);
    return;
  }
  m.ring(x,z,foot,foot,b-.01,foot-.033,foot-.033,h,lower?0xa99a80:0xb5a891,8,0xd1c3ac,.12);
  const v=(i,a,y)=>[x+a*cos(2*PI*i/n),y,z+a*sin(2*PI*i/n)];
  for(let j=0;j<n;j++){
    const mid=h+(t-h)*.45;
    if(lower){
      m.face(v(j+1,r,h),v(j,r,h),v(j,mixR(r,head),mid),v(j+1,mixR(r,head),mid),0xc8baac,...lime);
      m.face(v(j+1,mixR(r,head),mid),v(j,mixR(r,head),mid),v(j,head,t),v(j+1,head,t),0xf2edda,...red);
    }else m.face(v(j+1,r,h),v(j,r,h),v(j,head,t),v(j+1,head,t),thick?0xe3c1ab:0xf3d6cb,...red);
  }
  if(!lower)m.ring(x,z,head+.013,head+.013,t-.225,head+.013,head+.013,t-.123,0x536054,10,null);
}
function mixR(a,b){return a+(b-a)*.45;}
function board(m,x,z,w,y,t,p) {
  m.box(x,z,w,.097,y,t,0x533928);
  front(m,x,z+.086,w-.021,y+.014,t-.014,0xfff8ec,p);
}
function leafDoors(m,x,z,w,b,h,p,n=2) {
  const c=p===opening?0xc6ab96:0xd4c8aa;
  if(!m.near){
    front(m,x,z,w,b,b+h,c,p);
    return;
  }
  const half=w/n;
  for(let j=0;j<n;j++) {
    const a=x-w/2+(j+.5)*half;
    front(m,a,z,half,b,b+h,0xfff8eb,p);
    m.box(a,z+.052,.056,.069,b,b+h,0x563a31);
    m.box(a-half*.5+.034,z+.052,.069,.082,b,b+h,0x633e2f);
    m.box(a+half*.5-.03,z+.059,.06,.072,b,b+h,0x653c2e);
    for(const v of [.186,.914])m.box(a,z+.044,half-.152,.042,b+v*h,b+v*h+.049,0x624031);
  }
}
function bay(m,x,z,w,y,h,n=2,p=opening) {
  const apron=p===opening?.116:.225;
  front(m,x,z,w,y,y+h,0xac856a,boards);
  const a=y+apron,t=y+h-.104;
  leafDoors(m,x,z+.047,w-.093,a,t-a,p,n);
  if(!m.near)return;
  m.box(x,z+.055,w-.036,.134,y+.024,a+.027,0x754936);
  for(const s of pair)m.box(x+s*(w/2-.053),z+.105,.121,.156,y,y+h,0x844334);
}


// The lower slopes share their four hip curves. Above the hip a triangular
// timber end fills the recess. Chilsong has two unbroken slopes instead.
function roof(m,sx,sz,y,rise,tip,style) {
  const gable=style==='plain',small=gable||style==='rear';
  const double=style==='sanctuary'||style==='pavilion';
  const near=m.near,hipX=gable?sx:sx-Math.min(2.33,.52*sz),hipZ=gable?0:.487*sz;
  const cap=small?.139:.197,high=y+rise+tip*.37;
  const tile=style==='sanctuary'?0xe9e6df:style==='west'?0xd3cfbe:0xdadbd5;
  const lead=0x686861,edge=0x898576;
  const base=y-(small?.326:double?.49:.41);
  m.rect(0,0,sx*2,sz*2,high+(near?.41:.35),base);
  function slope(side,u,q) {
    const f=u**4;
    const a=[u*(side?sz:sx),y+tip*f,side?sx:sz];
    const b=[u*(side?hipZ:hipX),y+rise*(gable?1:.397)+tip*f*(gable?.37:.28),side?hipX:hipZ];
    const c=[u*hipX,y+rise+tip*.37*f,0];
    const v=q<=1?mix(a,b,q):mix(b,c,q-1);
    v[1]-=(q>1?.096:gable?.148:.114)*Math.abs(sin(PI*q));
    return v;
  }
  const ridgeHeight=u=>y+rise+tip*.37*u**4;
  all(m,i=>{
    const side=i%2===1;
    if(gable&&side)return;
    const r=side?sz:sx,N=near?2*Math.max(3,Math.round(r/(small?1.46:1.01))):small?4:6;
    const last=side||gable?1:2,p=q=>q<=1?.13:.097;
    const under=double?.34:small?.23:.269;
    const at=(u,q)=>slope(side,u,q);
    for(let j=0;j<N;j++) {
      const a=j*2/N-1,b=(j+1)*2/N-1;
      for(let l=0;l<last;l++){
        const levels=near&&!small?2:1;
        for(let k=0;k<levels;k++){
          const q=l+k/levels,t=l+(k+1)/levels;
          const A=at(a,q),B=at(b,q),C=at(b,t),D=at(a,t);
          m.face(A,B,C,D,tint(tile,(j+l)%3===1?.957:1),...(near&&!small?halfTiles:tiles));
          if(near||l===0)
            m.face(up(B,-p(q)),up(A,-p(q)),up(D,-p(t)),up(C,-p(t)),0x75513c,...grain);
        }
      }
      const A=at(a,0),B=at(b,0);
      m.face(up(A,-.132),up(B,-.132),B,A,lead);
      if(!near)continue;
      m.face(up(A,-under),up(B,-under),up(B,-.132),up(A,-.132),0xe2dec8,...ends);
      if(!small){
        const v=.19,H=at(a,v),I=at(b,v);
        m.face(up(A,-under),up(B,-under),up(I,-under),up(H,-under),0xb49e88,...(double?blueBand:redBand));
      }
    }

    // The kiln tiles and decorated rafter tails are legible from below
    // the front eave. Other pitches keep the courses in the drawn finish.
    if(near&&!small){
      const close=i===0||style==='pavilion'&&i===2;
      const n=N*(close?3:2);
      for(let k=0;k<n;k++){
        const u=(k+.5)*2/n-1,A=at(u,0);
        const heel=[A[0],A[1]-.16-under*.75,A[2]+.05];
        const seat=up(at(u,.82),-.467);
        m.beam(heel,seat,close?.12:.108,double?0x657568:0x785441);
        if(!close)continue;
        front(m,heel[0],heel[2]+.027,.132,heel[1]-.066,heel[1]+.066,0xf4e9cb,lotus);
        if(double){
          const E=at(u,.37);
          m.beam(up(A,-.24),up(E,-.297),.095,0x654333);
        }
        const path=[0,.5,1,1.5,2].map(t=>at(u,t));
        for(let j=0;j<4;j++){
          const P=path[j],Q=path[j+1],w=.061-j*.0047;
          for(const s of pair) {
            const a=q=>[q[0]+s*w,q[1]+.009,q[2]];
            m.face(a(P),a(Q),up(Q,.082),up(P,.082),s>0?0x858278:0xa79f89);
          }
        }
        m.tri([A[0]-.069,A[1]-.04,A[2]+.019],[A[0]+.069,A[1]-.04,A[2]+.019],
          [A[0],A[1]+.08,A[2]+.019],0x7f7b6b);
      }
    }
    if(side||gable)return;
    for(const s of pair) {
      const v=q=>at(s,q);
      const A=v(0),B=v(1);
      if(!near){m.beam(up(A,.063),up(B,.063),.211,edge);continue;}
      const C=v(.5);
      for(const [u,t]of [[A,C],[C,B]]) {
        m.beam(up(u,.066),up(t,.066),.181,lead);
        m.beam(up(u,.197),up(t,.197),.086,edge);
      }
      m.beam(up(A,-under),up(B,-.41),.2,0x714737);
      m.beam(up(A,.122),[A[0]+s*.146,A[1]+.334,A[2]+.153],.137,edge);
    }
  });
  const steps=near?10:4;
  for(let i=0;i<steps;i++) {
    const r=k=>[hipX*k,ridgeHeight(k)+.064,0];
    const A=r(i*2/steps-1),B=r((i+1)*2/steps-1);
    m.beam(A,B,cap,lead);
    if(near)m.beam(up(A,.137),up(B,.137),cap*.58,edge);
  }
  for(const s of pair)m.frame(0,0,s*PI/2,()=>{
    const ex=gable?sz:hipZ;
    const oak=style==='pavilion'||style==='rear'?0xe0d8bd:0xa24f3d;
    const bottom=u=>gable?y-.24:slope(true,u,1)[1]-.084;
    const top=u=>slope(false,1,(1-Math.abs(u))+(gable?0:1))[1];
    const n=near?10:4;
    for(let i=0;i<n;i++){
      const a=2*i/n-1,b=2*(i+1)/n-1;
      const A=[a*ex,bottom(a),hipX],B=[b*ex,bottom(b),hipX];
      const D=[a*ex,top(a),hipX],C=[b*ex,top(b),hipX];
      m.face(A,B,C,D,oak,...lime);
      if(near){
        m.beam(D,C,.151,edge);
        const out=q=>[q[0],q[1]-.154,q[2]+.021];
        m.beam(out(D),out(C),.124,0x6f4834);
        if(!gable&&i>0&&i<n-1)front(m,A[0],hipX+.024,.07,A[1],D[1]-.123,0x885039,grain);
      }
    }
    if(near&&!small){
      const h=bottom(0)+.052;
      m.beam([-ex,h,hipX],[ex,h,hipX],.132,0x795037);
      const width=Math.min(1.45,ex*.86);
      for(let i=0;i<4;i++)front(m,0,hipX+.097,width*(1-i*.169),h+.07+i*.085,h+.118+i*.085,0x483d33,grain);
    }
    m.box(0,hipX,.17,.243,high-.11,high+.314,lead);
    if(near)m.beam([0,high+.183,hipX-.105],[0,high+.369,hipX+.148],.129,edge);
  });
}

// Lotus-shaped arm ends, shallow main lintel and paired flower blocks.
function bracket(m,x,z,y,count,plinth=true) {
  if(plinth)m.box(x,z,.342,.37,y,y+.149,0x7f4635);
  for(let k=0;k<count;k++) {
    const v=y+.151+k*.168,u=z+.19+k*.219,w=.481+k*.267;
    m.box(x,z+.11+k*.116,.158,.55+.273*k,v,v+.138,k%2?0x56614c:0x774936);
    m.box(x,u,w,.16,v+.045,v+.183,0x815040);
    front(m,x,u+.111,w,v+.056,v+.182,0xead0ab,k%2?blueBand:redBand);
    const d=u+.233;
    for(const s of pair) {
      const a=x+s*.104;
      m.face([a,v,d-.21],[a,v+.055,d+.063],[a,v+.218,d+.111],[a,v+.143,d-.21],0xebbe92,...buds);
    }
    m.face([x-.104,v+.055,d+.063],[x+.104,v+.055,d+.063],[x+.104,v+.218,d+.111],
      [x-.104,v+.218,d+.111],0xffedb8,...lotus);
  }
}
function support(m,xs,z,y,style,omit,side=false) {
  const a=xs[0],b=xs.at(-1),w=b-a,x=(a+b)/2;
  const deep=style==='front',high=style==='gate',n=deep?3:style==='back'?1:2;
  m.box(x,z,w+.27,.316,y,y+.25,0x844432);
  if(!m.near)return;
  const t=y+(deep?.828:high?.684:.608);
  m.box(x,z+.16,w+.284,.255,t,t+.131,0x594336);
  for(let i=0;i<xs.length-1;i++){
    const left=xs[i],span=xs[i+1]-left,u=left+span*.5;
    front(m,u,z+.193,span,y+.016,y+.242,0xfcdfbc,blueBand);
    front(m,u,z+.325,span,t+.012,t+.116,0xecd3b1,redBand);
    if(deep) {
      for(const f of [.347,.653])bracket(m,left+span*f,z,y+.22,n);
    }else{
      const flowers=high?2:1;
      for(let k=1;k<=flowers;k++) {
        const v=left+span*k/(flowers+1);
        m.face([v-.19,y+.25,z+.14],[v+.19,y+.25,z+.14],[v+.405,t,z+.14],[v-.405,t,z+.14],
          0xf3c89a,...buds);
        front(m,v,z+.159,.294,y+.264,t-.016,0xe5d3a1,lotus);
      }
    }
  }
  for(const u of xs)if(u!==omit)bracket(m,u,z,y+.219,n,!side||u!==a&&u!==b||u===0);
}
function inscription(m,posts,z,b,y) {
  for(const x of posts)board(m,x,z,.287,b+.185,y-.017,postBoard);
}


function clump(m,x,z,rx,rz,b,t,c,seed) {
  const n=m.near?7:5,rand=rng(seed),a=(t-b)*.42;
  const p=line(PI,n).slice(0,-1).map(u=>{
    const q=.82+rand()*.33;
    return [x+cos(u)*rx*q,b+a*(.84+rand()*.33),z+sin(u)*rz*q];
  });
  for(let k=0;k<n;k++){
    const A=p[k],B=p[(k+1)%n];
    m.tri(A,B,[x-rx*.12,b,z],tint(c,.6+.17*rand()));
    m.tri(B,A,[x+rx*.09,t,z+rz*.21],tint(c,.9+.22*rand()));
  }
}
function tree(m,x,z,b,h,seed,kind) {
  const rand=rng(seed),cypress=kind==='cedar',pine=kind==='pine';
  const radius=h*(pine?.024:.019);
  blockPost(m,x,z,radius+.126,b+h*(pine?.69:.77));
  const crown=kind==='broad'?0x648045:pine?0x3e5e41:0x4a642f;
  const lean=pine?-.073:.017;
  m.beam([x,b-.384,z],[x+lean*h,b+.77*h,z+.018*h],radius*1.53,0x594338,m.near?7:4);
  if(cypress){
    // The dense lower boughs also limit the third-person boom.
    blockPost(m,x,z,h*.2,b+.84*h,b+1.17);
    blockPost(m,x,z,h*.118,b+h*.44);
    const rows=m.near?9:4;
    for(let j=0;j<rows;j++) {
      const q=j/rows,s=h*(.19+q*.68);
      const w=h*(.087+.13*sin((q+.15)*PI))*(1-q*.53);
      clump(m,x+lean*s,z+.013*s,w,w*.86,b+s,b+Math.min(h,s+h*(.32-q*.105)),
        tint(crown,.84+rand()*.32),seed+j*8);
      if(m.near){
        const a=j*2.19;
        clump(m,x+lean*s+w*.62*cos(a),z+w*.58*sin(a),w*.54,w*.47,b+s+.09,b+s+h*.202,
          tint(crown,.94+rand()*.18),seed+j*41);
      }
    }
    return;
  }
  const n=m.near?16:6;
  for(let i=0;i<n;i++){
    const q=(i+.27)/n,r=h*(pine?.35:.31)*(1-.6*q)*(.83+.29*rand()),a=i*2.41+seed;
    const stem=h*(.29+q*.43),X=x+lean*stem,Z=z+stem*.022;
    const u=X+r*cos(a),v=Z+r*sin(a),t=b+stem+(.065+.15*q)*h;
    const A=[X,b+stem,Z],B=[u,t,v];
    m.beam(A,B,radius*(1-q*.49)*.51,0x694939);
    if(m.near)for(const s of pair){
      m.beam(mix(A,B,.76),[u+cos(a+s)*.09*h,t+.086*h,v+sin(a+s)*.09*h],.079,0x674939);
    }
    const leaves=()=>{
      const w=h*(.184-q*.058)*(m.near?1:1.46);
      clump(m,u,v,w,w*.86,t-.034*h,Math.min(b+h,t+w*(pine?.58:1.24)),tint(crown,.87+.31*rand()),seed+i*3);
      if(m.near)clump(m,u+r*.13*cos(a-1),v+r*.18*sin(a-1),w*.81,w*.72,t-.019*h,t+w*(pine?.69:1.01),crown,seed+i*19);
    };
    if(pine)leaves();else m.foliage(leaves);
  }
  const tip=()=>clump(m,x+h*lean*.8,z+.019*h,h*.147,h*.128,b+.756*h,b+h,crown,seed+317);
  if(pine)tip();else m.foliage(tip);
}
function garden(m,x,z,w,d,y,seed,shrubs=4) {
  const rand=rng(seed);
  m.frame(x,z,0,()=>{
    const base=y+.047;
    m.turf(()=>flat(m,0,0,w,d,base,0x878e50,[TEX.paint]));
    if(m.near){
      for(const s of pair)curb(m,0,s*d*.5,w,y,seed*(s+2));
      for(let i=0;i<Math.min(16,Math.floor(w*4));i++) {
        const u=(rand()-.5)*(w-.4),v=(rand()-.5)*(d-.3);
        const top=base+.045+rand()*.12;
        m.foliage(()=>{
          for(let j=0;j<3;j++){
            const a=j*2.1;
            m.tri([u-.086,base,v],[u+.08,base,v+.061],[u+.12*cos(a),top+.063*j,v+.12*sin(a)],
              tint(0x7c873d,.87+rand()*.32));
          }
        });
      }
    }
    for(let j=0;j<shrubs;j++){
      const u=w*((j+.47)/shrubs-.5),v=(rand()-.5)*(d-.72);
      const r=.34+rand()*.21,t=y+r*(1.03+.47*rand());
      blockPost(m,u,v,r,t+.271);
      if(m.near)for(const s of pair)m.beam([u,y,v],[u+.22*s,t-.105,v+.137],.043,0x756049);
      m.foliage(()=>clump(m,u,v,r,r*.87,base,t,tint(0x6e823f,.9+rand()*.24),seed+j*8));
    }
  });
}
function tablet(m,x,z,high) {
  const r=high?.332:.198,h=high?1.862:1.17;
  m.rect(x,z,r*2+.24,.574,h+.146);
  m.box(x,z,2*r+.267,.571,0,.16,0x898271,TEX.stone,2,2);
  const color=high?0x545957:0x958e71;
  if(!high){
    m.ring(x,z,r,r,.16,r*.95,r*.95,h,color,8,0xacaa92);
    return;
  }
  const rim=Array.from({length:9},(_,i)=>{
    const a=i*PI/8;
    return [x+r*cos(a),h-.126+.126*sin(a)];
  });
  const edge=(k,v)=>[rim[k][0],rim[k][1],z+v*.109];
  for(let j=0;j<8;j++){
    m.face(edge(j,-1),edge(j,1),edge(j+1,1),edge(j+1,-1),0x747469);
    for(const s of pair){
      const a=edge(j,s),b=edge(j+1,s);
      m.face([a[0],.154,a[2]],[b[0],.154,b[2]],b,a,color,...lime);
    }
  }
  for(const s of pair)m.face([x+r*s,.154,z-.109],[x+r*s,.154,z+.109],
    [x+r*s,h-.126,z+.109],[x+r*s,h-.126,z-.109],0x575d59);
  if(m.near)for(let i=0;i<6;i++){
    const y=.29+i*.166;
    front(m,x-.014,z+.128,.102,y,y+.101,0x858477,stones);
  }
}


// The small gabled hall is tentatively identified as Chilsong. The other
// building visible uphill from Chongun is left unnamed.
function annex(m,plain) {
  const y=plain?.64:.48,x=plain?2.325:3.31,z=plain?1.3:1.84;
  const a=line(x,plain?2:3),top=y+(plain?2.14:2.26);
  const w=x*2+2.44,d=z*2+2.35;
  terrace(m,0,0,w,d,-.032,y,0xd5c3ab);
  margin(m,w,d,y,plain?1.16:0,plain?1.74:2.03);
  flight(m,plain?1.16:0,d/2,plain?1.74:2.03,y,plain?3:2);
  m.rect(0,0,x*2+.36,z*2+.412,top+.53);
  surround(m,2*x-.034,z*2-.078,y,top+.29,0xe4d2b4,lime);
  for(const s of pair)for(const u of a)column(m,u,z*s,.143,y,top+.051,'small');
  for(let i=0;i<a.length-1;i++)bay(m,(a[i]+a[i+1])/2,z,a[i+1]-a[i]-.127,y,top-y,plain?1:2,lattice);
  all(m,i=>{
    const X=i%2?z:x,Z=i%2?x:z;
    m.box(0,Z,X*2+.24,.185,top-.065,top+.221,0x8a4737);
    if(!m.near)return;
    const n=i%2?1:a.length-1;
    for(let j=0;j<n;j++){
      const u=X*(2*(j+.5)/n-1);
      front(m,u,Z+.143,X*2/n,top-.033,top+.184,0xdabc97,redBand);
    }
    if(i%2)m.box(0,Z,.147,.16,y,top-.05,0x834535);
    m.box(0,Z,X*2,.167,y+.197,y+.298,0x75523c);
  });
  roof(m,x+(plain?.715:1.05),z+(plain?1.02:1.15),top+.42,plain?1.28:1.55,plain?.228:.392,plain?'plain':'rear');
}

export function kumgwangHall(m) {
  const y=1.12,x=4.625,z=3,r=.228,h=3.33;
  const xs=[-x,-1.68,1.68,x];
  terrace(m,0,0,13.5,9.36,-.053,y,0xd4c5ae,lime);
  margin(m,13.5,9.36,y,0,2.26);
  flight(m,0,4.68,2.26,y,6);
  for(const s of pair) {
    const u=s*3.96;
    front(m,u,4.708,5.51,.905,1.116,0xf1e4d2,lime);
    if(m.near){
      curb(m,u,4.68,5.44,.199,s+45);
      for(let k=0;k<3;k++){
        const x=s*(1.93+1.31*k);
        front(m,x,4.734,.103,.956,1.037,0x403935,grain);
      }
    }
  }
  // Ten round columns. The side returns change from the deep front
  // brackets to the simpler rear supports halfway along each wall.
  m.rect(0,0,9.812,6.613,5.43);
  surround(m,x*2-.065,5.86,y,h+.765,0xac7258,boards);
  for(const s of pair){
    for(const u of xs)column(m,u,z*s,r,y,h+.098);
    column(m,x*s,0,r,y,h+.089);
  }
  for(let i=0;i<3;i++)bay(m,(xs[i]+xs[i+1])*.5,z,xs[i+1]-xs[i]-.208,y,h-y,2);
  support(m,xs,z,h,'front');
  m.frame(0,0,PI,()=>support(m,xs,z,h,'back'));
  for(const s of pair)m.frame(0,0,s*PI/2,()=>{
    support(m,s>0?[0,z]:[-z,0],x,h,'front',undefined,true);
    support(m,s>0?[-z,0]:[0,z],x,h,'back',0,true);
    for(const k of pair){
      const u=k*1.5;
      front(m,u,x+.02,2.65,y+.157,h-.059,0xd9bfa3,k===s?roses:boards);
      if(m.near){
        front(m,u,x+.048,2.63,y+.251,h-.691,0xd4c8b0,blue);
        m.box(u,x+.043,2.68,.144,h-.79,h-.668,0x844b3a);
      }
    }
  });
  if(m.near){
    inscription(m,xs,z+.268,y,h);
    m.frame(0,0,PI,()=>{
      for(let i=0;i<3;i++){
        const u=(xs[i]+xs[i+1])/2,w=xs[i+1]-xs[i];
        front(m,u,z+.031,w-.326,y+.186,h-.23,0xd2ae83,boards);
        m.box(u,z+.042,w-.282,.14,h-.358,h-.242,0x7b4032);
      }
    });
  }
  all(m,i=>{
    const a=i%2?z:x,b=i%2?x:z;
    const n=i%2?2:3;
    for(let j=0;j<n;j++){
      const u=a*(2*(j+.5)/n-1);
      front(m,u,b-.012,2*a/n,h+.262,5.53,0x95775d,redBand);
    }
    m.box(0,b+.465,a*2+.851,.263,4.284,4.537,0x6a4e34);
    if(m.near)front(m,0,b+.612,a*2+.771,4.298,4.525,0xc8ac82,blueBand);
  });
  board(m,0,3.998,2.26,3.385,4.262,mainSign);
  roof(m,6.451,4.73,5.084,2.533,.74,'sanctuary');

  m.frame(-11.22,-2.1,0,()=>annex(m,true));
  m.frame(12.81,-1.54,0,()=>annex(m,false));
  for(const s of pair) {
    garden(m,s*4.115,6.443,5.51,3.019,0,48+s,4);
    tree(m,s*5.062,7.526,0,s>0?6.583:6.93,25+s,'cedar');
    tablet(m,s*3.091,8.067,s===1);
  }
  if(m.near){
    for(let i=0;i<4;i++){
      const z=8.023+.617*i,w=1.58+.114*sin(i*2.3);
      flat(m,sin(i)*.079,z,w,.58,.024,0xe1cdad,soil);
    }
    for(const s of pair)for(let j=0;j<5;j++){
      const x=s*(1.135+.066*sin(j*1.75)),v=5.019+j*.585;
      worn(m,x,v,.164,.296,-.031,.134,0xaea189,rng(5166+s*53+j));
    }
  }
}


// Facing verandas. Across Paekhwa's full-width centre opening a single
// longitudinal beam replaces the middle post. The opposite elevation
// retains six intervals. Chongun uses five narrower spans.
function cloister(m,west) {
  const x=west?8.55:7.32,z=west?4.9:3.68,levels=west?4:3,step=west?.48:.32;
  const frontRow=west?[-8.55,-5.7,-2.85,2.85,5.7,8.55]:line(x,5);
  const backRow=line(x,west?6:5);
  const depth=2*z/levels,door=z-depth,y=step+.16,h=y+(west?2.69:2.54);
  const trim=west?.394:.47,w=2*x+1.05,d=2*z+.76;
  terrace(m,0,0,w,d,-.057,step,0xcbbcaa,lime);
  margin(m,w,d,step,0,west?3.22:2.16,west?[4.337,1.823]:null);
  flight(m,0,z+.38,west?3.22:2.16,step,west?2:1);
  terrace(m,0,(z+door)/2+.024,w-.36,depth+.332,step-.031,y,0xf2d3b5,boards,grain);
  // The side panels stop at the columns. They do not close the porch.
  const end=y+.284;
  const inset=west?2.092:0;
  const rear=z-inset;
  m.rect(0,(door-rear)/2,x*2+.471,rear+door+.463,h+.83);
  m.frame(0,(door-rear)/2,0,()=>surround(m,x*2-.13,rear+door-.138,step,h+.412,0xe1cfb4,lime));
  m.rect(0,0,x*2+.682,2*z+.778,h+1.073,h-(west?.213:.057));
  if(west) {
    // In the side view the four northern rear bays are in deep shadow.
    // A recessed wall retains the visible row of posts at the eaves.
    const dz=-z+inset*.5;
    m.rect(-5.7,dz,5.976,inset+.49,h+.81);
    m.rect(8.55,dz,.36,inset+.43,h+.83);
    m.frame(-5.7,dz,0,()=>surround(m,5.564,inset-.088,step,h+.505,0xe5d7b6,lime));
    terrace(m,2.85,dz-.049,11.379,inset+.344,step-.02,y,0xbca990,boards,grain);
    flat(m,2.85,dz,11.42,inset,h+.089,0x925f46,grain);
    m.frame(0,0,PI,()=>{
      flight(m,-4.337,z+.38,1.823,step,2);
      terrace(m,-4.337,z+2.296,2.075,1.755,-.19,0,0xcdb590);
    });
  }
  for(const u of frontRow)column(m,u,z,.179,y,h+.06,'porch',true);
  for(const u of backRow) {
    column(m,u,-z,.174,step,h+.064,'porch',west&&u> -2.87);
    column(m,u,door,.148,y,h+.059,'porch');
  }
  for(let j=0;j<backRow.length-1;j++) {
    const a=backRow[j],b=backRow[j+1],u=(a+b)/2,width=b-a;
    const latticeBay=west?j>0&&j<5:j===0||j===3;
    bay(m,u,door,width-.161,y,h-y-.216,2,latticeBay?lattice:opening);
    if(m.near)front(m,u,door+.067,width-.297,h-.212,h-.039,0xc0ab81,blueBand);
    m.frame(0,0,PI,()=>{
      const X=-u;
      if((west&&j<2)||(!west&&j===0)){
        front(m,X,z+.02,width-.254,step+.11,h-.043,0xf8dab6,lime);
        if(j===1)leafDoors(m,X,z+.054,width*.56,end,h-end-.159,opening,1);
        return;
      }
      front(m,X,rear+.012,width-.213,step+.053,h-.043,west?0x66543e:0xc49779,grain);
      front(m,X,rear+.038,width-.305,end+.23,h-.397,west?0x675a47:0xe9ddbe,lattice);
      if(m.near) {
        m.box(X,rear+.059,width-.197,.153,end+.044,end+.237,0x8a4332);
        m.box(X,rear+.049,width-.227,.142,h-.432,h-.323,0x704636);
      }
    });
  }
  for(const s of pair)m.frame(0,0,s*PI/2,()=>{
    const ends=line(z,levels);
    for(let i=1;i<levels;i++) {
      const u=ends[i];
      if(Math.abs(u-s*door)>.08)column(m,u,x,.171,step,h+.06,'porch');
    }
    const south=west?s===1:s===-1;
    for(let i=0;i<levels;i++){
      const u=(ends[i+1]+ends[i])*.5;
      const porch=s*u>door;
      if(porch&&!south)continue;
      const light=south&&!west,baseColor=light?0xeddfc7:south?0xe1ba96:0xe1ceae;
      const bottom=porch?y:step;
      if(porch) m.rect(u,x,depth,.357,h+.51);
      front(m,u,x+.014,depth-.104,bottom,h,baseColor,light?blue:lime);
      front(m,u,x+.04,depth-.203,h-.777,h-.084,0xe6c9a4,roses);
      if(m.near) {
        front(m,u,x+.058,depth-.192,bottom+.157,h-.85,baseColor,light?blue:south?boards:lime);
        m.box(u,x+.055,depth-.15,.154,h-.855,h-.736,0x8a4336);
        m.box(u,x+.052,depth-.154,.152,bottom+.084,bottom+.2,0x7e4135);
      }
    }
    support(m,ends,x,h,'edge',undefined,true);
  });
  support(m,frontRow,z,h,'edge');
  m.frame(0,0,PI,()=>support(m,backRow,z,h,'back'));
  if(west) {
    m.box(0,z,6.02,.399,h-.156,h+.111,0x6c4234);
    front(m,0,z+.217,5.69,h-.123,h+.072,0xc7ac8d,blueBand);
  }
  const eave=h+.993;
  all(m,i=>{
    const a=i%2?z:x,b=i%2?x:z,N=i%2?levels:frontRow.length-1;
    for(let j=0;j<N;j++)
      front(m,a*(2*(j+.5)/N-1),b+.019,a*2/N,h+.235,eave+.3,0x9f815e,redBand);
  });
  if(m.near){
    const n=west?12:10;
    for(const u of line(x,n))m.box(u,(z+door)*.5,.136,depth+.187,h+.106,h+.376,0x674836);
    for(let i=0;i<n/2;i++)
      flat(m,x*((i+.5)*4/n-1),(z+door)*.5,x*4/n,depth,h+.303,0xb19678,boards);
  }
  roof(m,x+1.38,z+1.49,eave,west?3.147:2.71,west?.67:.535,west?'west':'east');
  for(const s of pair) {
    const u=s*(x*.651);
    if(m.near) {
      const k=west?3.67:3.18;
      front(m,u,z+trim,k,.04,step-.03,0xdcc5ac,stones);
    }
  }
}


// A thin fringe of pine and deciduous growth inside the cleared terrain
// tiles. Individual trunks follow the sampled ground around the cut.
function verge(m,x,z,b,h,seed,pine) {
  const rand=rng(seed),radius=.091+h*.007;
  const root=[x,b-.374,z],fork=[x+.146,b+h*.53,z-.139];
  blockPost(m,x,z,.247,b+h*.74);
  m.beam(root,fork,radius*1.73,0x5d4935);
  const n=m.near?4:1;
  for(let j=0;j<n;j++) {
    const q=j/n,t=seed*.15+j*2.37;
    const d=m.near?h*.168*(1-q):0;
    const u=fork[0]+d*cos(t),v=fork[2]+d*sin(t);
    const c=tint(pine?0x3f5a42:0x5d713d,.81+.18*q+.21*rand());
    const r=h*(m.near?.223:.297)*(1-q*.32);
    const a=b+h*(m.near?.417+q*.339:.391);
    if(m.near)m.beam(mix(root,fork,.685+.096*j),[u,a+h*.11,v],.083,0x644e38);
    const cap=()=>clump(m,u,v,r,r*.924,a,Math.min(b+h,a+h*(m.near?.331:.6)),c,seed+j*7);
    if(pine)cap();else m.foliage(cap);
  }
}
function woodline(m) {
  const trees=[
    [-24.5,8,-1.52],[-22.3,1.25,-.47],[-25.5,-10,-.1],[-22.81,-16.25,-.1],
    [-20.7,-23.8,-.1],[-15.3,-27.7,-.1],[-12.39,-22.3,-.1],[-8.34,-24.37,.16],
    [-4.8,-28.3,.34],[-3.14,-23.7,-.1],[3.67,-27.5,.1],[10.04,-23.41,-.1],
    [13.38,-27.56,1.04],[16.94,-22.65,-.1],[21.44,-18.53,-.1],[24.22,-11.17,-.09],
    [21.54,-6.25,-.1],[24.8,-2.44,-.24],[21.5,5.29,-.95],[20.9,11.6,-1.59],
    [-18.99,12.33,-2.16],[14.9,14.55,-3.02],[-16.5,18.3,-2.99]
  ];
  for(const [i,[x,z,b]]of trees.entries()){
    const h=Math.min(8.05-b,7.41+sin(i*2.85));
    verge(m,x,z,b,h,i*43+5,i%3===0);
  }
  for(const s of pair){
    const left=s<0;
    const rng0=rng(349+s);
    const bound=left?-.3:1.31;
    for(let i=0;i<11;i++){
      const a=i*1.93-18.97,b=a+1.85;
      if(left&&a>-6&&a<-.88)continue;
      const u=19.76*s,t=.042;
      const P=[u,t,a],Q=[u,t,b],R=[u-s*(.642+rng0()*1.44+bound),t,b-.088];
      const S=[u-s*(.654+rng0()*1.32+bound),t,a+.137];
      m.turf(()=>m.face(P,Q,R,S,tint(0x878d57,.92+rng0()*.126)));
    }
  }
  m.turf(()=>{
    const rand=rng(6654);
    for(let i=0;i<10;i++) {
      const u=-19.747+i*3.95,v=u+3.936;
      const x=u+rand()*.168,z=-19.95;
      m.face([u,.048,z],[v,.048,z],[v-.048,.048,z+.763+rand()],[x,.048,z+.551+rand()],0x788245);
    }
  });
}

export function kumgwangCourt(m) {
  woodline(m);
  terrace(m,0,-5.574,39.56,29.108,-3.473,0,0xd6c3a2);
  // Low stacked retaining courses follow the fall of the valley on the
  // two sides. A single platform carries all five upper approaches.
  for(const s of pair){
    edgeStop(m,s*14.38,8.975,10.72,.427,0);
    edgeStop(m,s*19.732,-.21,.082,17.92,.052);
    garden(m,s*5.26,5.766,1.824,1.71,0,716+s,2);
    if(s<0)garden(m,-17.58,-12.41,3.18,2.094,0,744+s,3);
    else garden(m,16.625,-10.44,4.38,.984,0,744+s,2);
    if(m.near) {
      const x=s*14.37;
      curb(m,x,8.964,10.716,0,703+s,true);
      for(let j=0;j<13;j++){
        const u=s*(9.417+.8*j),h=-.272-.061*cos(j);
        worn(m,u,8.971,.47,.135,h-.19,h+.164,0xb6a48f,rng(17+j+s*16));
      }
    }
  }
  m.frame(-13.78,-.283,-PI/2,()=>cloister(m,true));
  m.frame(12.64,.612,PI/2,()=>cloister(m,false));
  // Earthen tracks are broader at the junctions, with a few flat stones.
  if(m.near){
    const rand=rng(1780);
    for(let i=0;i<8;i++){
      const z=-4.8+i*1.785,w=1.218+rand()*.413;
      const u=.13*sin(i*1.23),v=z+1.62;
      m.face([u-w,.021,v],[u+w,.021,v-.138],[u+w*.82,.021,z+.05],[u-w*.84,.021,z],
        tint(0xead5b5,.936+rand()*.055),...soil);
    }
    for(let i=0;i<21;i++) {
      const x=(i%2?1:-1)*(2+rand()*4.61),z=(rand()-.5)*7.84+.448;
      const a=rand()*PI;
      m.frame(x,z,a,()=>flat(m,0,0,.153+rand()*.41,.093+rand()*.19,.017,
        tint(0xc3ac86,.9+rand()*.163),lime));
    }
  }
}


// The side flights meet at the lower ledge. The retaining wall behind
// the columns closes the undercroft. There is no axial route uphill.
function gateStairs(m) {
  terrace(m,0,-1.74,11.92,4.76,-3.446,0,0xd3bda0);
  for(const s of pair)edgeStop(m,s*5.91,-1.74,.085,4.76,0);
  front(m,0,.678,11.841,-2.234,-.049,0xece1cf,lime);
  terrace(m,0,2.61,11.92,3.94,-3.461,-2.24,0xd6c7ad);
  if(!m.near)front(m,0,4.604,11.875,-3.303,-2.34,0xbdb49d,lime);
  edgeStop(m,0,4.53,11.91,.099,-2.24);
  if(m.near){
    const rand=rng(205);
    let height=-2.876;
    for(let i=0;i<27;i++){
      const x=-5.94+.44*i,v=height;
      height=-2.763-.32*rand();
      m.face([x,v,4.611],[x+.44,height,4.611],[x+.44,-2.343,4.611],[x,-2.343,4.611],
        tint(0xd2c7b3,.934+rand()*.088),...lime);
      worn(m,x+.19,4.594,.27,.117,v-.071,v+.123,0xa09983,rand);
    }
    curb(m,0,4.608,11.51,-3.103,13,true);
  }
  // A 20 cm stone footing runs along each outside edge. The tops of
  // the flanks sit below the treads so the walking width stays clear.
  for(const s of pair){
    const x=7.24*s;
    for(const [a,b,n]of [[-4.12,0,13],[4.58,-2.24,5]]) {
      flight(m,x,a,2.56,b,n);
      const end=a+n*.52,drop=n*.16;
      for(const side of pair){
        const u=x+side*1.273;
        if(side===-s&&a<0)continue;
        m.face([u,-3.46,a],[u,-3.46,end],[u,b-drop-.163,end],[u,b-.163,a],0xd9c7a9,...stones);
      }
      if(m.near)for(let j=0;j<n;j++){
        const y=b-(j+1)*.16;
        worn(m,x+1.293*s,a+.255+j*.52,.167,.304,y-.271,y+.091,0xb5ac97,rng(519+j*24+s));
      }
    }
    terrace(m,x,3.61,2.56,1.94,-3.384,-2.24,0xd1c0a6,lime);
    edgeStop(m,x+s*1.238,3.61,.074,1.94,-2.24);
    if(m.near) {
      front(m,x,4.602,2.49,-2.497,-2.264,0xa7947a,stones);
      m.box(s*5.8,1.593,.263,1.854,-2.27,-1.948,0xa49273,TEX.stone);
      edgeStop(m,s*5.8,1.593,.263,1.854,-1.939);
    }
  }
  terrace(m,0,9.569,17.108,4.778,-3.425,-3.101,0xd8c09f);
  for(const s of pair) {
    garden(m,3.39*s,7.941,3.964,1.271,-3.092,822+s,2);
  }
  // A short worn path disappears into the natural valley floor. Its
  // heights follow the two terrain triangles across the change in grade.
  const edge=[
    [-2.73,2.45,11.954,-3.15,-3.15],[-2.28,1.86,13.07,-3.17,-3.17],
    [-2.17,1.37,14.65,-3.183,-3.17],[-2.32,1.19,16.405,-3.219,-3.16],
    [-2.87,.588,17.73,-3.25,-3.18],[-3.16,-.831,19.044,-3.286,-3.232],
    [-3.66,-1.714,20.345,-3.32,-3.29],[-4.667,-3.065,21.51,-3.39,-3.346]
  ];
  for(let i=1;i<edge.length;i++){
    const [x,u,z,a,b]=edge[i-1],[X,U,Z,A,B]=edge[i];
    m.face([X,A,Z],[U,B,Z],[u,b,z],[x,a,z],tint(0xd3bd99,1-.036*i),...soil);
  }
  if(m.near){
    const rand=rng(1851);
    for(const s of pair)for(let i=0;i<16;i++){
      const x=s*(2.65+rand()*6.53),z=11.74+rand()*.73;
      worn(m,x,z,.22+rand()*.183,.147+rand()*.27,-3.39,-3.035+rand()*.063,
        tint(0x948168,.97+rand()*.21),rand);
    }
  }
  tree(m,-11.587,10.074,-3.283,11.107,121,'pine');
  tree(m,11.54,10.416,-3.236,8.72,325,'broad');
}
function upperDeck(m) {
  const y=.18,b=-.111;
  m.tread(0,-1.254,10.866,3.796,y);
  m.loft(0,2.038,10.866,2.802,y,-.202);
  m.frame(0,.144,0,()=>surround(m,10.864,6.59,b,y,0xb4795e,grain));
  flat(m,0,.144,10.864,6.59,b,0x9d7354,boards);
  if(m.near){
    for(let i=0;i<4;i++)for(let j=0;j<4;j++)
      flat(m,(i-1.5)*2.716,(j-1.5)*1.648+.144,2.716,1.648,y,0xf1d7af,boards);
    for(let j=0;j<=8;j++) {
      const u=-5.164+j*1.291;
      m.box(u,2.062,.154,2.723,-.206,-.081,0x663f2b);
    }
  }else flat(m,0,.144,10.864,6.592,y,0xebcaa6,boards);
  for(const x of [-5,-5/3,5/3,5]){
    column(m,x,2.85,.244,-2.24,b,'pier',true);
    if(m.near){
      m.box(x,2.85,.59,.65,-.34,-.101,0x893e32);
      for(const s of pair)m.beam([x,s*.083-.377,2.85],[x+s*.59,-.115,2.85],.199,0x944534);
    }
  }
}
function railing(m,w,z) {
  const d=.113;
  // Allow for the low third-person view across a sloping rail.
  m.rect(0,z+.073,w,.284,1.456,.145);
  m.box(0,z,w,d,.195,.341,0x596861);
  m.beam([-w/2,.875,z+.103],[w/2,.875,z+.103],.09,0x704633,6);
  if(!m.near){
    m.box(0,z,w,.105,.334,.599,0xb4a27e);
    return;
  }
  const n=Math.max(3,Math.round(w/.883));
  for(const x of line(w*.48,n)){
    m.beam([x,.218,z],[x,.864,z+.107],.079,0xc4b99a);
    m.box(x,z+.016,.144,.142,.331,.521,0x9b9d89);
    m.box(x,z+.07,.122,.128,.693,.769,0x725143);
  }
  front(m,0,z+.076,w-.048,.314,.619,0xd6c9a3,blue);
  m.box(0,z+.064,w-.048,.081,.573,.652,0x6b6652);
  for(let j=0;j<n;j++){
    const x=w*.96*((j+.5)/n-.5);
    front(m,x,z+.101,.089,.405,.465,0x2a302e,grain);
  }
}
function ceiling(m,h) {
  m.rect(0,0,10.012,5.719,h+.968,h-.023);
  flat(m,0,0,10.04,5.74,h+.512,0xa08464,grain);
  flat(m,0,0,3.061,2.652,h+.462,0xf7d5ab,dragon);
  if(!m.near)return;
  const side=3.118,flank=1.383;
  for(const s of pair){
    for(let i=0;i<2;i++)for(let j=0;j<2;j++){
      const x=s*(1.572+.78+1.56*i),z=(j-.5)*1.339;
      flat(m,x,z,1.514,1.302,h+.477,0xd5af83,lotus);
    }
    const x=s*side;
    m.box(x,0,.103,2.75,h+.322,h+.512,0x774832);
    m.box(x,0,side,.152,h+.325,h+.518,0x713724);
  }
  all(m,i=>{
    const a=i%2?flank:side*1.5,b=i%2?side*1.5:flank;
    const ex=i%2?2.89:5.018,ez=i%2?5.018:2.89,n=i%2?2:6;
    m.box(0,b,2*a+.106,.138,h+.297,h+.543,0x784734);
    for(let k=0;k<n;k++) {
      const p=k*2/n-1,q=p+2/n;
      const A=[ex*p,h+.136,ez],B=[ex*q,h+.136,ez];
      const C=[a*q,h+.471,b],D=[a*p,h+.471,b];
      m.face(A,B,C,D,0xeec99d,...((i+k)%2?music:roses));
      m.beam(up(A,-.05),up(D,-.04),.093,0x60503c);
    }
  });
  for(const x of pair)m.box(x*1.557,0,.124,2.746,h+.309,h+.527,0x864632);
}
export function kumgwangGate(m) {
  gateStairs(m);
  upperDeck(m);
  const y=.18,h=2.915,z=2.85,x=5;
  const xs=line(x,3);
  for(const s of pair) {
    for(const u of xs)column(m,u,s*z,.181,y,h+.111,'porch',true,.096);
    column(m,x*s,0,.184,y,h+.109,'porch',true,.058);
  }
  railing(m,10.591,3.243);
  for(const s of pair)m.frame(0,0,s*PI/2,()=>{
    m.rect(0,x,z*2+.242,.358,h+.583,.121);
    for(const k of pair){
      const u=k*z/2;
      m.box(u,x,z-.053,.115,y,h+.056,0x96724f);
      for(const t of pair){
        front(m,u,x+t*.09,z-.235,y+.052,h-1.02,0xe5e4ce,blue);
        front(m,u,x+t*.097,z-.242,h-.957,h-.084,0xf4d9bd,roses);
      }
      m.box(u,x,z-.105,.216,h-1.076,h-.931,0x97463a);
      if(m.near){
        for(let j=1;j<4;j++)m.box(u+z*(j/4-.5),x,.073,.229,h-1.018,h-.065,0x974834);
        m.box(u,x,z-.141,.22,y+.06,y+.157,0x814336);
      }
    }
    support(m,[-z,0,z],x,h,'gate',undefined,true);
    railing(m,5.78,5.231);
  });
  for(const a of [0,PI])m.frame(0,0,a,()=>{
    support(m,xs,z,h,'gate');
    if(m.near)inscription(m,xs,z+.211,y,h);
    // The shutters sit against the last upright on each side.
    for(const s of pair) {
      const u=s*4.518;
      m.rect(u,z,.611,.271,h,.112);
      m.box(u,z,.611,.107,y,h,0x875241);
      leafDoors(m,u,z+.095,.559,y+.119,h-y-.159,lattice,1);
      front(m,u,z-.091,.561,y+.119,h-.043,0xecd4ae,lattice);
    }
  });
  m.rect(0,3.553,3.241,.183,3.685,2.874);
  board(m,0,3.505,3.236,2.901,3.672,gateSign);
  all(m,i=>{
    const a=i%2?z:x,b=i%2?x:z;
    front(m,0,b-.138,2*a,h+.236,h+1.467,0x8b6b54,blueBand);
    m.box(0,b+.375,a*2+.72,.214,h+.657,h+.898,0x6f5135);
    if(m.near)front(m,0,b+.503,2*a+.49,h+.689,h+.871,0xcab18f,redBand);
  });
  ceiling(m,h);
  roof(m,6.74,4.62,4.147,2.426,.782,'pavilion');
}
