// Myohyang and Kumgang. Footprints follow the OSM eaves, in local metres.
// Roof sections, timber joints, unseen elevations and platform heights are estimates.
// The two courts use different door carvings, glazes, pagodas and circulation.
import { DEG, PI, TAU, abs, cos, max, min, mix, round, sin, TEX, tint } from './model-kit.mjs';
import { burnish } from './bronze.mjs';
import { pohyonEdge, pyohunEdge } from './temple-edge.mjs';

const timber=0x88382f, red=0x9f402e, lacquer=0x712b22, beam=0x355b55, pine=0x618477;
const ash=0xbfb297, granite=0xb1aa9b, clay=0xe1d8bf, slate=0x48505b, ivory=0xf2e8ce;
const both=[-1,1];
const at=(m,x,z,deg,fn)=>m.frame(x,z,deg*DEG,fn);
const up=(p,h)=>[p[0],p[1]+h,p[2]];

// Match the temple cell in the regional atlas. Each patch has its own inset.
function patch(x,y,w,h) {
  const point=(u,v)=>[(u/256-.009)/.982,1-(v/256-.009)/.982];
  return [point(x,y+h),point(x+w,y+h),point(x+w,y),point(x,y)];
}
const brass=patch(3.5,4,53,129), lattice=patch(61.5,4,53,129), transom=patch(66,10,44,75);
const lotus=patch(121,4,128,32), endgrain=patch(121,41,128,20), corbel=patch(120,67,46,63);
const ceramic=patch(171,67,80,24);
function panel(m,x,z,w,y,t,uv,c=0xffffff) {
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,t,z],[x-w/2,t,z],c,TEX.arch,uv);
}
function board(m,index,z,y,w) {
  if(!m.near || index==null)return;
  const h=w*(index===11?.97:.36);
  const uv=patch(4+index%4*63,140+Math.floor(index/4)*38,58,34);
  m.box(0,z,w+.1,.14,y-.06,y+h+.06,0xa07248);
  panel(m,0,z+.09,w,y,y+h,uv);
}

// A paljak has a short hip below an upright wooden gable. The tile surface,
// hip ridges and lifted eaves share knots so they stay joined in both LODs.
function roof(m,w,d,y,h,{gable=false,glazed=false,color=slate,fine=false}={}) {
  const W=w/2,D=d/2,detail=m.near&&fine,fold=.49;
  const inset=gable?0:min(W*.49,D*.5),n=detail?12:m.near?6:4;
  const t=detail?[0,.22,fold,.74,1]:[0,fold,1];
  const thick=min(.27,h*.1),tile=glazed?0x885c52:color;
  const rise=v=>y+h*v*(.58+.42*v);
  const tip=v=>h*(.22-.113*v);
  const edge=(s,v)=>[s*(W-inset*min(1,v/fold)),rise(v)+tip(v)*s**4,D*(1-v)];
  const hip=(s,v)=>[s*D*(1-v),rise(v)+tip(v)*(s**4+(1-s**4)*v/fold),W-inset*v/fold];
  const dark=tint(color,.72);
  function slope(p,count,rows){
    for(let i=0;i<count;i++){
      const s=i*2/count-1,r=(i+1)*2/count-1;
      for(let j=1;j<=rows;j++){
        const a=p(s,t[j-1]),b=p(r,t[j-1]),c=p(r,t[j]),e=p(s,t[j]);
        if(m.near&&glazed)m.face(a,b,c,e,0xffffff,TEX.arch,ceramic);
        else m.face(a,b,c,e,tile,TEX.tile);
      }
      if(!m.near)continue;
      const a=p(s,0),b=p(r,0),a1=up(a,-thick),b1=up(b,-thick);
      const inner=q=>[q[0]*.65,y-.64,q[2]*.65];
      const c=inner(b),e=inner(a);
      m.face(a1,b1,b,a,dark);
      if(detail) {
        const u=up(a1,-.2),v=up(b1,-.2);
        m.face(u,v,b1,a1,0xf8f1e7,TEX.arch,endgrain);
        m.face(e,c,v,u,0x989275);
        for(let k=0;k<6;k++){
          const a=k/6,b=a+.058;
          m.face(up(mix(e,c,a),-.05),up(mix(e,c,b),-.05),up(mix(u,v,b),-.025),up(mix(u,v,a),-.025),beam);
        }
      } else m.face(e,c,b1,a1,pine);
    }
  }
  for(const dir of [0,180])at(m,0,0,dir,()=>{
    slope(edge,n,t.length-1);
    if(!gable)at(m,0,0,90,()=>slope(hip,detail?8:4,t.indexOf(fold)));
    if(m.near){
      if(dir===0)for(let i=0;i<n;i++){
        m.beam(up(edge(i*2/n-1,1),.07),up(edge((i+1)*2/n-1,1),.07),.24,dark);
      }
      for(const sign of both)for(let j=1;j<t.length;j++){
        const a=edge(sign,t[j-1]),b=edge(sign,t[j]);
        m.beam(up(a,.06),up(b,.06),.18,dark);
        if(detail)m.beam(up(a,.15),up(b,.15),.075,0x8e8780);
      }
      if(detail){
        const [x,h]=edge(1,1);
        m.box(x,0,.18,.31,h,h+.29,dark);
        m.beam([x-.23,h+.15,0],[x+.06,h+.27,0],.13,0x81766c);
        for(const sign of both){
          const [u,b,v]=edge(sign,0);
          m.disc(u,v,.112,b-.15,b+.19,dark,8);
          m.disc(u,v,.083,b+.18,b+.24,0xa59a86,6);
        }
      }
    }
  });
  // Vertical bargeboards under the two ends of the ridge.
  for(const dir of [-90,90])at(m,0,0,dir,()=>{
    const a=gable?0:t.indexOf(fold),x=W-inset;
    const verge=v=>[D*(1-v),rise(v)+tip(v),x];
    const base=verge(t[a])[1]-(gable?h*.48:.07);
    for(const side of both)for(let j=a+1;j<t.length;j++){
      const l=verge(t[j-1]),r=verge(t[j]);l[0]*=side;r[0]*=side;
      m.face([l[0],base,x],[r[0],base,x],r,l,timber);
      if(m.near)m.beam([l[0],l[1]-.11,x],[r[0],r[1]-.11,x],.17,beam);
    }
    if(!m.near)return;
    const span=verge(t[a])[0];
    m.box(0,x,2*span,.13,base-.07,base+.09,beam);
    if(detail)for(let i=-5;i<=5;i++){
      const q=i*span/6,f=1-abs(q)/D;
      m.box(q,x+.03,.09,.09,base,rise(f)+tip(f)-.1,0x935237);
    }
  });
}

function stair(m,x,z,w,from,to,n,run=.46) {
  const rise=(to-from)/n;
  if(!m.near)return m.box(x,z+n*run/2,w,n*run,from-.12,(from+to)*.5,ash);
  for(let i=0;i<n;i++){
    const t=to-i*rise,c=z+(i+.5)*run;
    m.box(x,c,w,run,from-.1,t,i%2?0xb5ad9e:0xc2baa9);
    const u=[x-w/2,t-.06,c+run/2+.025],v=[x+w/2,t-.06,c+run/2+.025];
    m.face(u,v,up(v,.06),up(u,.06),0xcac0ac);
    m.tread(x,c,w,run,t);
  }
}
function plinth(m,w,d,base,y,steps,width=3.3) {
  m.box(0,0,w,d,base-.55,y-.09,ash,TEX.stone,1.12,.36);
  m.box(0,0,w+.1,d+.1,y-.09,y,granite,0,1,1,clay);
  m.tread(0,0,w+.1,d+.1,y);
  if(steps)stair(m,0,d/2+.05,width,base,y,steps);
}

function post(m,x,z,r,y,t,c,open) {
  if(open)m.rect(x,z,2*r,2*r,t);
  if(!m.near)return m.box(x,z,2*r,2*r,y,t,c);
  m.ring(x,z,r*1.08,r*1.08,y,r,r,t,c,8,null);
  m.ring(x,z,r*1.19,r*1.19,t-.24,r*1.16,r*1.16,t,pine,8,null);
  if(open)m.box(x,z,2.5*r,2.5*r,y,y+.16,granite);
}

// Stepped cantilever brackets and a painted lintel projected from each bay.
function brackets(m,w,z,n,y,t,detail) {
  m.box(0,z,w+.45,.45,y,y+.29,beam);
  if(!m.near)return;
  for(let i=0;i<n;i++)panel(m,((i+.5)/n-.5)*w,z+.24,w/n,y,y+.29,lotus);
  const count=n*(detail?4:1),levels=detail?3:2;
  for(let i=0;i<=count;i++){
    const x=(i/count-.5)*w;
    for(let j=0;j<levels;j++){
      const h=(t-y-.28)/levels,b=y+.28+j*h,depth=.36+j*(detail?.3:.24);
      const p=[x-.16,b,z+depth],q=[x+.16,b,z+depth];
      const a=[x-.16,b,z-.19],d=[x+.16,b,z-.19];
      m.face(p,q,up(q,h),up(p,h),0xf8efdc,TEX.arch,corbel);
      m.face(a,p,up(p,h),up(a,h),pine);
      m.face(q,d,up(d,h),up(q,h),pine);
      m.face(a,d,q,p,j%2?pine:lacquer);
      if(detail){
        const f=up(p,h*.63),g=up(q,h*.63);
        m.face([x-.42,f[1],p[2]-.11],[x+.42,f[1],p[2]-.11],
          [x+.54,g[1]+.085,p[2]-.08],[x-.54,g[1]+.085,p[2]-.08],j%2?0xb38154:0x9c4b35);
      }
    }
  }
  m.box(0,z+.36,w+.65,.46,t-.15,t+.08,beam);
  for(let i=0;i<n;i++)panel(m,((i+.5)/n-.5)*w,z+.61,w/n,t-.15,t+.08,lotus);
}

function ceiling(m,w,d,eave,base,n,k,fine) {
  m.box(0,0,w*1.12,d*1.12,eave-.73,eave+.25,beam,0,1,1,pine);
  for(const dir of [0,180])at(m,0,0,dir,()=>brackets(m,w,d/2,n,base,eave-.56,fine));
  for(const dir of [-90,90])at(m,0,0,dir,()=>brackets(m,d,w/2,k,base,eave-.56,false));
  if(!m.near)return;
  for(let i=1;i<n;i++){
    const x=(i/n-.5)*w;
    m.box(x,0,.27,d,eave-.93,eave-.72,0x714332);
  }
  for(let i=1;i<k;i++){
    const z=(i/k-.5)*d;
    m.box(0,z,w,.31,eave-.99,eave-.78,pine);
  }
}

// Only a shallow glimpse through the open leaves of the central hall is visible.
function altar(m,x,z,y,w) {
  at(m,x,z-1.06,0,()=>{
    const gilt=0xb28442;
    m.box(0,-.51,w,.15,y,y+2.98,0x211b19);
    m.box(0,-.13,w-.15,.87,y,y+.74,0x3a3323);
    m.box(0,-.13,w-.08,.95,y+.7,y+.79,0x854837);
    panel(m,0,.33,w-.19,y+.29,y+.65,lotus,0x917148);
    m.ring(0,-.03,.57,.29,y+.79,.47,.22,y+.97,0x977449,8);
    m.ring(0,-.03,.52,.29,y+.98,.6,.33,y+1.08,0xae8244,8);
    m.ring(0,-.04,.35,.22,y+1.03,.25,.18,y+1.63,gilt,8,null);
    m.ring(0,-.04,.25,.18,y+1.63,.14,.1,y+1.72,gilt,8);
    m.ring(0,-.01,.125,.12,y+1.69,.176,.15,y+1.85,0xc49956,8);
    m.ring(0,-.01,.17,.17,y+1.85,.17,.17,y+1.96,0xc49956,8,null);
    m.ring(0,-.01,.19,.18,y+1.95,.096,.11,y+2.1,0x322922,8);
    m.disc(0,-.01,.065,y+2.1,y+2.16,0x30221d,6);
    for(const s of both){
      m.beam([s*.43,y+1.18,.04],[-s*.2,y+1.16,.2],.21,gilt,6);
      m.beam([s*.21,y+1.59,0],[s*.34,y+1.25,.09],.17,0x986535,6);
      m.beam([s*.34,y+1.25,.09],[s*.035,y+1.3,.22],.12,gilt,6);
      m.box(s*.16,0,.064,.07,y+1.75,y+1.86,0xa27633);
      m.box(s*.069,.143,.061,.024,y+1.83,y+1.858,0x593b1e);
      m.disc(s*.87,.1,.081,y+.79,y+1.21,0x81562e,6);
      m.disc(s*.87,.1,.037,y+1.21,y+1.53,0xdfb57c,6);
    }
  });
}

function front(m,w,z,n,y,t,{principal=false,glazed=false,shrine=false,porch=0}) {
  const span=w/n,doors=principal?(glazed?3:4):shrine&&!porch?1:2;
  const h=t-y,low=y+.22,high=t-(glazed?.91:.14);
  for(let i=0;i<n;i++){
    const x=((i+.5)/n-.5)*w,size=shrine?min(1.67,span*.48):span-(principal?.74:.58);
    if(!m.near){
      m.box(x,z+.07,size,.12,low,high,glazed?0x684034:0x45524c);
      continue;
    }
    const opening=glazed&&i>0&&i<n-1;
    if(!opening){
      m.box(x,z,size+.21,.14,low-.09,t-.05,glazed?0x813d31:ivory);
      m.box(x,z+.07,size+.06,.09,low-.03,high+.03,0x382820);
    }
    const width=size/doors;
    if(opening){
      altar(m,x,z,y+.16,size);
      for(const s of both)m.box(x+s*(size/2+.17),z-.76,.36,1.63,low-.1,high+.1,0x643128);
      m.box(x,z+.17,size,.09,low,low+.13,0x966049);
    }
    for(let j=0;j<doors;j++){
      const u=x+(j-(doors-1)/2)*width;
      if(opening&&j!==1) {
        // Pair of outward-folded shutters either side of the open central bays.
        const sign=j===0?-1:1;
        at(m,x+sign*size/2,z+.2,-sign*109,()=>{
          m.box(-sign*width*.5,0,width,.12,low,high,0xe2dfcd);
          m.rect(-sign*width*.5,0,width,.12,high);
          m.box(-sign*width*.5,0,width+.02,.15,low,low+.44,0x93432c);
          m.box(-sign*width*.5,0,width+.03,.16,low+.08,low+.14,0xe7be69);
          panel(m,-sign*width*.5,.09,width,low,high,brass);
        });
      } else if(!(opening&&i===Math.floor(n/2))) {
        panel(m,u,z+.18,width-.025,low,high,glazed?brass:lattice);
      }
    }
    if(glazed){
      const y0=high+.17;
      m.box(x,z+.1,size,.11,y0,t-.17,0xdcceb7);
      for(const s of both)panel(m,x+s*size/4,z+.19,size*.48,y0+.04,t-.21,transom);
    }
    if(shrine)for(const s of both)m.box(x+s*size*.5,z+.18,.09,.16,low,low+h*.93,timber);
  }
}

function hall(m,w,d,n,{base=0,steps=4,rise=2.7,shaft=3.1,cap=1.5,boardId,porch=0,
  principal=false,glazed=false,shrine=false,gable=false,color=slate,bays=2,width}={}) {
  const W=width??w*(principal?.68:.75),D=d*(principal?.61:.68),r=principal?.27:.19;
  const floor=base+steps*.18,head=floor+shaft,eave=head+cap;
  const apron=min(D+2.6,d-.4),wood=principal&&!glazed?0x74342e:timber;
  plinth(m,W+1.8,apron,base,floor,porch?0:steps,principal?3.8:2.45);
  m.box(0,0,W+.45,D+.45,floor,floor+.16,wood);
  const inset=glazed&&m.near?1.75:0;
  m.box(0,-inset/2,W-.12,D-.12-inset,floor+.16,head+.24,shrine?0xcfd7cc:clay);
  if(inset){
    m.box(0,D/2-.88,W,1.76,head-.92,head+.18,0x603b33);
    for(const s of both)m.box(s*W*.4,D/2-.93,W/n,1.74,floor+.16,head,clay);
  }
  m.box(0,0,W-.04,D-.04,head+.17,eave-.57,0x314a41);
  if(m.near)for(let i=0;i<n;i++){
    const x=((i+.5)/n-.5)*W;
    panel(m,x,D/2+.05,W/n,head+.24,eave-.59,lotus,0xa69277);
  }
  m.rect(0,0,W+.28,D+.28,eave+rise);
  for(const dir of [0,180])at(m,0,0,dir,()=>{
    for(let i=0;i<=n;i++)post(m,(i/n-.5)*W,D/2,r,floor+.13,head+.15,wood,false);
    if(dir===0)front(m,W,D/2,n,floor,head,{principal,glazed,shrine,porch});
    else if(m.near)m.box(0,D/2,W,.19,floor+.64,floor+.74,wood);
  });
  if(m.near)for(const dir of [-90,90])at(m,0,0,dir,()=>{
    for(let i=1;i<bays;i++)post(m,(i/bays-.5)*D,W/2,r,floor+.11,head+.15,wood,false);
    m.box(0,W/2,D,.2,head-.18,head,wood);
    if(!principal)m.box(0,W/2,D,.13,head-1.08,head-.97,wood);
  });
  ceiling(m,W,D,eave,head,n,bays,principal);
  board(m,boardId,D/2+1.2,head+.14,boardId===11?1.41:principal?3.24:1.88);
  at(m,0,porch/2,0,()=>roof(m,w,d+porch,eave,rise,{fine:principal||shrine,glazed,gable,color}));
}

function rail(m,w,y,z,n) {
  m.box(0,z,w,.14,y,y+.2,0xb86556);
  m.box(0,z,w+.11,.16,y+.76,y+.86,0xd68b76);
  if(m.near){
    m.box(0,z,w,.12,y+.45,y+.53,lacquer);
    for(let i=0;i<=n;i++){
      const x=(i/n-.5)*w;
      m.box(x,z,.14,.18,y,y+.91,0xb76452);
      if(i<n)m.box(x+w/n/2,z,.09,.11,y+.19,y+.46,pine);
    }
  }
  m.rect(0,z,w,.15,y+.91);
}

function pavilion(m,large) {
  const w=large?30.2:14.35,d=large?18.2:9.1,n=large?5:3,k=large?3:2;
  const W=large?23.9:10.4,D=large?12.1:5.6,deck=large?14.5:6.35;
  const y=large?1.8:.88,head=y+(large?3.28:2.68),eave=head+(large?1.84:1.38);
  const apron=W+1,opening=large?4.4:3.1;
  // The front rests on stone piers. The back of Manse meets the upper court.
  for(let i=0;i<=n;i++)for(const sign of both)m.box((i/n-.5)*W,sign*D/2,.55,.55,-.48,y-.2,granite);
  m.box(0,0,apron,deck,y-.31,y,0x9e5141,0,1,1,0xb7805c);
  m.tread(0,0,apron,deck,y);
  stair(m,0,deck/2,opening,0,y,large?10:5);
  at(m,0,0,180,()=>stair(m,0,deck/2,opening,large?1.5:0,y,large?2:5));
  for(let i=0;i<=n;i++)for(let j=0;j<=k;j++){
    if(j&&j<k&&i&&i<n)continue;
    post(m,(i/n-.5)*W,(j/k-.5)*D,large?.28:.21,y,head+.15,red,true);
  }
  const span=(apron-opening)/2;
  for(const sign of both){
    at(m,sign*(opening+span)/2,0,0,()=>rail(m,span,y,deck/2-.09,large?8:3));
    at(m,sign*(apron/2-.09),0,90,()=>rail(m,deck-.19,y,0,large?9:4));
  }
  ceiling(m,W,D,eave,head,n,k,large);
  board(m,large?1:9,D/2+1.17,head+.11,large?2.9:1.82);
  roof(m,w,d,eave,large?4.1:2.16,{fine:true,color:large?0x394960:slate});
  m.rect(0,0,apron,deck,eave+(large?4.1:2.16),eave-1);
  if(m.near)for(let i=1;i<deck/.52;i++){
    const z=deck/2-i*.52;
    m.face([-apron/2,y+.027,z],[apron/2,y+.027,z],[apron/2,y+.027,z+.032],[-apron/2,y+.027,z+.032],0x804738);
  }
}

// Seated, armoured guardians inside the two upper gates. Each pair faces the aisle.
function guardian(m,i) {
  const coat=[0x8b4133,0x335e72,0x486655,0x882627][i],gold=0xd6ac5e;
  const face=[0xd6a56e,0xc08b5e,0xbcb08b,0x7899a0][i];
  m.box(0,0,1.25,1.04,.45,.86,0x754335);
  m.ring(0,0,.74,.6,.8,.42,.34,2.27,coat,8);
  m.disc(0,.12,.34,2.16,2.82,face,8);
  m.ring(0,.1,.42,.4,2.73,.26,.26,3.12,gold,8);
  for(const s of both){
    m.disc(s*.32,.35,.23,.64,1.4,0x353d46,6);
    m.disc(s*.47,.09,.25,1.66,2.21,gold,6);
    m.beam([s*.45,2.03,.09],[s*.41,1.53,.68],.32,coat,6);
    m.box(s*.13,.46,.17,.05,2.48,2.55,0x432426);
    m.beam([s*.18,2.85,.08],[s*.42,3.24,.1],.14,gold);
  }
  m.ring(0,0,.62,.55,1.4,.59,.51,1.52,gold,8);
  m.box(.47,.61,.07,.07,.91,2.76,0xd3b78a);
  m.box(.47,.61,.18,.17,2.7,2.91,gold);
  if(i%2)m.disc(-.31,.63,.2,1.41,1.8,0x8b9878,8);
}

function gate(m,w,d,id,base=0) {
  const large=id===2,outer=id===7;
  const W=w*.72,D=d*.62,pass=large?4.15:3.21,span=(W-pass)/2;
  const y=base+(outer?.18:.36),head=y+(large?3.67:3.19),eave=head+(large?1.76:1.52);
  plinth(m,W+.52,D+.62,base,y,outer?1:2,pass);
  at(m,0,0,180,()=>stair(m,0,D/2+.36,pass,base,y,outer?1:2));
  for(const s of both){
    const x=s*(pass+span)/2;
    m.rect(x,0,span,D+.3,eave+2);
    if(outer){
      m.box(x,0,span,D,y,head,clay);
    } else {
      m.box(s*(W/2-.12),0,.24,D,y,head,clay);
      m.box(x,0,span,D-.19,y,y+.41,lacquer);
      at(m,s*pass/2,0,s*90,()=>rail(m,D-.12,y+.4,0,6));
      if(m.near)for(const dz of both)at(m,s*(pass/2+1.29),dz*D*.23,s*90,()=>guardian(m,(s+1)+(dz+1)/2));
    }
    for(const dz of both){
      const z=dz*D/2;
      m.box(x,z,span,.2,y,head,clay);
      m.box(x,z,span,.27,y+1.39,y+1.55,timber);
      m.box(x,z,span,.29,y,y+.16,timber);
      for(const u of [s*W/2,s*pass/2])post(m,u,z,.25,y,head+.12,red,false);
    }
    if(!outer)post(m,s*pass/2,0,.21,y,head+.16,red,false);
  }
  ceiling(m,W,D,eave,head,3,2,true);
  if(m.near)for(let i=0;i<6;i++){
    const z=(i/6-.5)*D;
    m.face([-pass/2,eave-1.08,z],[-pass/2,eave-1.08,z+D/6],[pass/2,eave-1.08,z+D/6],[pass/2,eave-1.08,z],0xffe8ce,TEX.arch,lotus);
  }
  board(m,id,D/2+1.21,head+.01,large?2.19:1.78);
  roof(m,w,d,eave,large?2.88:2.25,{fine:true,gable:!large});
  m.rect(0,0,W,D,eave+2.25,eave-1.08);
}

// A dressed course is [height, apothem, colour, corner lift, wear].
// Only the bands by a lifted or chipped arris need divisions. Fan back to
// the flat faces of the shaft so adjacent courses share the same edges.
function courses(m,n,rows,depth=1) {
  const cut=([,,,lift,wear])=>!m.near||!(lift||wear)?1:n===8?4:wear>.018?8:6;
  const end=rows.at(-1),scale=1/cos(PI/n);
  const point=([y,r,,lift=0,wear=0],i,u)=>{
    const a=(2*i-1)*PI/n,b=(2*i+1)*PI/n;
    const angle=(i+u)*TAU/n;
    const fleck=m.near?(.47*sin(angle*5+y*4)+.25*sin(angle*11-y))*wear:0;
    const R=(r-abs(fleck)*.69)*scale;
    return [R*(sin(a)*(1-u)+sin(b)*u),y+fleck+lift*(m.near?(2*u-1)**4:.35),
      R*depth*(cos(a)*(1-u)+cos(b)*u)];
  };
  for(let i=0;i<n;i++){
    for(let j=1;j<rows.length;j++){
      const a=rows[j-1],b=rows[j],l=cut(a),h=cut(b),k=max(l,h);
      for(let v=0;v<k;v++){
        const u=v/k,w=(v+1)/k;
        const c=k===1?b[2]:tint(b[2],1+(.044+2*(b[4]||0))*sin(3.7*i+4.7*v+11.2*b[0]));
        if(l===1&&h>1){
          m.tri(point(a,i,u<.5?0:1),point(b,i,w),point(b,i,u),c);
          if(!v)m.tri(point(a,i,0),point(a,i,1),point(b,i,.5),c);
        } else if(h===1&&l>1){
          m.tri(point(a,i,u),point(a,i,w),point(b,i,u<.5?0:1),c);
          if(!v)m.tri(point(a,i,.5),point(b,i,1),point(b,i,0),c);
        } else m.face(point(a,i,u),point(a,i,w),point(b,i,w),point(b,i,u),c);
      }
    }
    m.tri([0,end[0],0],point(end,i,0),point(end,i,1),end[2]);
  }
}

// Folded stone petals follow the slope of the carving, so the same relief
// can turn down under the cornice or turn up toward the next stone.
function lotusBand(m,n,count,y,r,t,s,c) {
  if(!m.near)return;
  const pitch=2*Math.tan(PI/n)/count,len=Math.hypot(t-y,s-r);
  const ny=(r-s)*(t<y?-1:1)/len,nz=abs(t-y)/len;
  for(let i=0;i<n;i++)m.frame(0,0,i*TAU/n,()=>{
    for(let j=0;j<count;j++){
      const p=(x,v,lift)=>{
        const radius=r+(s-r)*v;
        return [(x+j+.5-count/2)*pitch*radius,y+(t-y)*v+ny*lift,radius+nz*lift];
      };
      const bud=p(0,.027,0),vein=p(0,.281,.054),tip=p(0,.968,0);
      for(const d of both){
        const a=p(d*.296,.13,.017),b=p(d*.423,.364,.016),k=p(d*.33,.703,.009);
        m.tri(bud,a,vein,tint(c,.916));
        m.tri(a,b,vein,tint(c,1.053));
        m.tri(b,k,vein,tint(c,d<0?1.102:.946));
        m.tri(k,tip,vein,tint(c,.826));
        m.tri(a,b,p(d*.489,.083,0),tint(c,.783));
      }
    }
  });
}

// Narrow grooves and worn rows suggest the inscriptions without claiming
// a transcription of the damaged characters.
function groove(m,z,points,w,c) {
  for(let i=1;i<points.length;i++){
    const [x,y]=points[i-1],[u,v]=points[i],k=w*.5/Math.hypot(u-x,v-y);
    const a=(v-y)*k,b=(x-u)*k;
    m.face([x-a,y-b,z],[x+a,y+b,z],[u+a,v+b,z],[u-a,v-b,z],c);
  }
}
function strokes(m,z,w,y,t,n,c) {
  if(!m.near)return;
  for(let j=0;j<n;j++){
    const x=w*((j+.5)/n-.5);
    for(let h=t-.024,i=0;h>y+.026;i++,h-=.051){
      const fleck=cos(i*2.34-j*7.1);
      if(fleck>.875)continue;
      const a=x-.013,b=x+.012,hue=tint(c,1+fleck*.069);
      if(fleck<-.27)m.tri([a,h,z],[b,h+.007,z],[x,h-.026,z],hue);
      else m.face([a,h,z],[b,h+.013,z],[b,h-.021,z],[a,h-.026,z],hue);
    }
  }
}

// Discontinuous mineral stains collect against the edge of the next stone.
function weathering(m,w,z,y,h,c,seed) {
  for(let j=0;j<9;j++){
    const s=seed+j*18.38,x=w*.756*cos(s),b=.025+.012*(1+sin(5*s));
    const a=j%3?y:y+h,t=a+(j%3?1:-1)*(.031+.01*(1+sin(s*2)));
    m.tri([x-b,a,z],[x+b,a,z],[x+b*.61,t,z],tint(c,.915+.086*sin(3*s)));
    if(!(j%2))m.tri([x-b,a,z],[x+b*.61,t,z],[x-b,t*.84+a*.16,z],tint(c,.968+.104*sin(3*s)));
  }
}
function pagodaFence(m,n,r,y) {
  const w=2*r*Math.tan(PI/n);
  for(let i=0;i<n;i++)m.frame(0,0,i*TAU/n,()=>{
    m.box(0,r,w,.055,y+.47,y+.53,lacquer);
    m.box(-w/2,r,.07,.07,y,y+.58,lacquer);
    if(!m.near)return;
    m.box(0,r,w,.055,y+.07,y+.11,lacquer);
    const k=n===8?2:4;
    for(let j=0;j<k;j++){
      const a=(j/k-.5)*w,b=a+w/k;
      m.box((a+b)/2,r,(b-a)*.51,.05,y+.33,y+.37,lacquer);
      for(const s of [.25,.75])m.box(a+(b-a)*s,r,.04,.05,y+.11,y+.35,lacquer);
      m.box(a,r,.055,.055,y+.11,y+.47,lacquer);
    }
  });
}
// Pohyon Sokka. The modern height including the rebuilt finial is 8.58 m.
// Both passes use the same roof dimensions to seat the corner pendants.
const sokkaPaving=1.58;
function sokkaStoreys(draw) {
  let y=sokkaPaving+1.34;
  for(let j=0;j<13;j++){
    const h=.528-j*.016,r=.474-j*.02,lip=.676-j*.026,lift=.052-j*.0015;
    draw(y,h,r,lip,lift,j);
    y+=h;
  }
  return y;
}
function sokka(m) {
  const y=sokkaPaving,stone=0xc7ac8f,shade=0x867561,rim=0xe1caa8;
  m.ring(0,0,2.472,2.472,y-.044,2.472,2.472,y+.034,0x766655,8,0x71704d,PI/8);
  // The round apron runs into two grass courts. A flush band of setts
  // and clipped shrubs curve around the paving, clear of both axes.
  if(m.near)for(let i=0;i<64;i++){
    const a=TAU*i/64,b=TAU*(i+1)/64,t=(a+b)*.5;
    const p=(u,r,h)=>[r*cos(u),y+h,r*sin(u)];
    if(abs(cos(t))<.395)continue;
    m.face(p(a,6.34,.023),p(b,6.34,.023),p(b,6.723,.023),p(a,6.723,.023),i%2?0xa49a8c:0xb2a699);
    m.face(p(a,6.723,.024),p(b,6.723,.024),p(b,6.846,.024),p(a,6.846,.024),0xd7c8ae);
    const x=7.144*cos(t),z=7.144*sin(t);
    if(abs(z+1.8)<1.65)continue;
    m.ring(x,z,.385,.36,y-.065,.262,.233,y+.126,i%2?0x475e36:0x49613c,7,0x58744a,t);
  }
  pagodaFence(m,8,2.2,y+.027);
  // Three octagonal steps, a reversed lotus and a single panelled waist.
  const foot=[[y+.02,1.184],[y+.194,1.184,0xb19b80],[y+.21,1.042,rim],
    [y+.358,1.042,stone],[y+.38,.914,rim],[y+.526,.914,0xb4a087],
    [y+.558,.828,rim],[y+.732,.648,stone],[y+1.069,.648,0xa99175],
    [y+1.132,.798,shade],[y+1.242,.798,rim],[y+1.34,.541,stone]];
  courses(m,8,foot);
  lotusBand(m,8,3,y+.56,.828,y+.724,.652,stone);
  if(m.near)for(let i=0;i<8;i++)m.frame(0,0,i*PI/4,()=>{
    for(const s of both)m.box(s*.225,.656,.065,.048,y+.727,y+1.084,0xc9b28f);
    for(const t of [.762,1.02])m.box(0,.652,.418,.052,y+t,y+t+.044,t<1?0xc9ad88:0x8e775e);
    for(const [w,t]of [[1.184,.06],[1.042,.233],[.914,.409]]){
      const x=.162*sin(i+t*9);
      groove(m,w+.021,[[x,y+t],[x+.016,y+t+.112]],.026,shade);
    }
  });
  sokkaStoreys((base,h,r,lip,lift,j)=>{
    const warm=tint(stone,1.005+.049*cos(j*3.7)),eave=base+h*.626;
    if(m.near){
      // The flared underside climbs in two steps. A narrow rim and
      // shallow hollow above it rise independently at the eight corners.
      courses(m,8,[[base,r],[base+h*.43,r,warm],
        [base+h*.435,r+.038,shade],[base+h*.517,r+.038,0xb8a283],
        [base+h*.521,r+.074,shade],[eave,r+.074,0xb59a78],
        [eave,lip,0x83684f,lift],[eave+.051,lip,rim,lift+.015],
        [base+h*.799,lip-.053,warm,lift*.5],[base+h*.955,r,rim],[base+h,r-.01,stone]]);
      for(let i=0;i<8;i++)m.frame(0,0,i*PI/4,()=>{
        const w=r*Math.tan(PI/8),t=base+h*.432,f=min(.047,.33*w);
        for(const s of both){
          const x=s*(w-f),u=s*(w-.009),z=r+.028;
          m.face([x,base,z],[u,base,z],[u,t,z],[x,t,z],tint(warm,1.043));
          m.face([x,base,r],[x,base,z],[x,t,z],[x,t,r],shade);
        }
        const edge=w-f;
        m.face([-edge,t-.041,r+.02],[edge,t-.041,r+.02],[edge,t,r+.02],[-edge,t,r+.02],tint(warm,.744));
      });
    }else{
      courses(m,8,[[base,r],[base+h*.458,r,warm],[eave,lip,shade,lift],
        [eave+.055,lip,rim,lift],[base+h,r-.01,warm]]);
    }
  });
  const corners=Array.from({length:8},(_,i)=>[(2.248/cos(PI/8))*cos(i*PI/4+PI/8),
    (2.248/cos(PI/8))*sin(i*PI/4+PI/8)]);
  m.block(corners,y+.602);
  m.rect(0,0,2.368,2.368,y+8.58);
}

function sokkaMetal(m) {
  const patina=0x4f5142,bronze=0x7c6948,iron=0x373936;
  const t=sokkaStoreys((base,h,r,lip,lift,j)=>{
    if(!m.near)return;
    const y=base+h*.626+lift,z=lip/cos(PI/8)-.016;
    for(let i=0;i<8;i++)m.frame(0,0,(i+.5)*PI/4,()=>{
      // Link, flared bell and a thin hanging sail at every corner.
      m.face([-.017,y-.079,z],[.017,y-.079,z],[.017,y+.026,z],[-.017,y+.026,z],iron);
      m.face([0,y-.079,z-.018],[0,y-.079,z+.018],[0,y+.026,z+.018],[0,y+.026,z-.018],iron);
      m.ring(0,z,.053,.053,y-.148,.033,.033,y-.064,patina,6,patina);
      m.ring(0,z,.063,.063,y-.174,.053,.053,y-.148,bronze,6,null);
      const a=.67*sin(5*i+3*j),x=.038*cos(a),d=.038*sin(a);
      const tip=[-.011,y-.274+j*.0022,z+.016],head=[0,y-.147,z];
      m.tri(head,[-x,y-.219,z-d],tip,bronze);
      m.tri(head,tip,[x,y-.219,z+d],patina);
    });
  });
  const spike=sokkaPaving+8.58;
  if(!m.near){
    courses(m,8,[[t-.02,.113],[t+.719,.082,iron],[t+.84,.239,iron],
      [t+.954,.217,patina],[t+1.06,.053,iron],[spike,.041,iron]]);
    return;
  }
  // Spaced rings around the finial's spindle and open braces under the hood.
  const rings=[[t-.04,.147],[t+.055,.144,bronze],[t+.092,.068,iron]];
  for(let i=0;i<9;i++){
    const r=.119-i*.003,v=t+.105+i*.07;
    rings.push([v,r,patina],[v+.027,r,bronze],[v+.049,.069,iron]);
  }
  rings.push([t+.74,.08,patina],[t+.79,.125,bronze],[t+.909,.13,iron],
    [t+.92,.225,patina,.031],[t+.976,.232,bronze,.039],[t+1.047,.069,patina],[t+1.093,.033,iron]);
  courses(m,8,rings);
  for(let i=0;i<8;i++)m.frame(0,0,i*PI/4,()=>{
    const foot=[0,t+.806,.099],rim=[0,t+.947,.238];
    m.beam(foot,rim,.034,patina);
    m.beam(rim,[0,t+.761,.249],.033,iron);
    m.beam([0,t+.85,.244],[.091,t+.925,.162],.031,bronze);
  });
  m.disc(0,0,.021,t+1.076,spike,iron,4);
  for(const [q,r]of [[1.136,.071],[1.293,.044],[1.401,.047]]){
    m.ring(0,0,.024,.024,t+q-r,r,r,t+q,bronze,8,null);
    m.ring(0,0,r,r,t+q,.024,.024,t+q+r,patina,8,null);
  }
}

// A large incised flower on each face of the upper die, three smaller
// ones on the lower die. Paired scrolls turn in at the base of each bud.
function daboBlossom(m,x,z,y,w,h) {
  const path=[[.063,.187],[.076,.257],[.128,.242],[.101,.164],[.143,.108],[.21,.073],
    [.326,.074],[.435,.17],[.478,.324],[.478,.72],[.443,.856],[.337,.928],[.134,.928],[0,.887]];
  for(const s of both){
    const p=path.map(([u,v])=>[x+u*s*w,y+v*h]);
    groove(m,z+.024,p,.029,0x80796d);
    if(h>.5)groove(m,z+.029,p.slice(5,-2).map(([u,v])=>[u-.036*s,v+.026]),.023,0xaaa89b);
  }
}
function daboBase(m) {
  const slab=0x938f86,stone=0xa09c92,grey=0xa9a799,shadow=0x666054;
  courses(m,4,[[.047,1.775],[.206,1.775,slab],[.226,1.478,grey],
    [.49,1.478,stone],[.522,1.156,grey],[.567,1.16,shadow],[.846,1.16,slab],
    [.888,1.266,shadow],[.947,1.266,grey],[1.047,1.032,stone],[1.086,.759,slab],
    [1.846,.759,0xa29f95],[1.976,.975,slab],[2.046,.975,grey],
    [2.066,.876,slab],[2.184,.671,stone],[2.226,.552,grey]]);
  if(!m.near)return;
  lotusBand(m,4,10,.943,1.266,1.042,1.04,stone);
  lotusBand(m,4,8,1.975,.973,1.848,.759,slab);
  lotusBand(m,4,8,2.064,.879,2.182,.672,stone);
  for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
    for(const j of [-1,0,1])daboBlossom(m,j*.744,1.16,.563,.732,.285);
    daboBlossom(m,0,.759,1.086,1.437,.76);
    weathering(m,.761,.778,1.091,.742,stone,i*3+.14);
    weathering(m,1.163,1.18,.572,.256,slab,i+4);
    weathering(m,1.478,1.497,.227,.261,stone,i+2);
    // The long granite slabs, repairs and vertical fracture in the front face.
    for(const [r,y,t,joints]of [[1.775,.069,.21,[-.92,.16,1.01]],
      [1.478,.22,.494,[-.755,.031,.885]],[1.16,.56,.85,[-.109,.586]],[.759,1.086,1.849,[.012]]]){
      for(const a of joints){
        const x=a*(i%2?1:-1);
        groove(m,r+.024,[[x,y],[x+.031,(t+y)*.5],[x-.019,t]],.031,shadow);
      }
    }
    if(i===0){
      groove(m,.783,[[.703,1.385],[.61,1.404],[.55,1.502]],.027,shadow);
      groove(m,1.185,[[-.117,.658],[-.271,.641],[-.305,.574]],.035,shadow);
    }
  });
}

// The open south niche is cut through the front skin. Its inner surfaces
// and a chipped sill replace the former flat black plate.
function daboNiche(m,base,t,r) {
  const lintel=base+.512,inner=r-.252,c=0x9d988c,side=0x777066;
  for(const d of both){
    const x=d*.235;
    m.face([r*d,base,r],[x,base,r],[x,t,r],[r*d,t,r],c);
    m.face([x,base,r],[x,base,inner],[x,lintel,inner],[x,lintel,r],side);
    m.face([r*d,base,-r],[r*d,base,r],[r*d,t,r],[r*d,t,-r],0xaca899);
    m.face([x,base,r],[x+d*.053,base,r+.024],[x+d*.053,t,r+.024],[x,t,r],0xb7ae99);
  }
  m.face([-.235,lintel,r],[.235,lintel,r],[.235,t,r],[-.235,t,r],c);
  m.face([-.235,lintel,r],[.235,lintel,r],[.235,lintel,inner],[-.235,lintel,inner],0x50463a);
  m.face([-.235,base,inner],[.235,base,inner],[.235,lintel,inner],[-.235,lintel,inner],0x403930);
  m.face([-r,base,-r],[r,base,-r],[r,t,-r],[-r,t,-r],0x9f998e);
  if(!m.near)return;
  m.ring(-.043,inner+.081,.182,.095,base,.118,.058,base+.109,0x52493c,6,0x5b5042);
  m.ring(-.069,inner+.084,.099,.077,base+.094,.057,.046,base+.185,0x40382f,5,0x615749);
  strokes(m,-r-.024,.672,base+.078,t-.048,13,0x837e70);
  for(let i=1;i<4;i++)m.frame(0,0,i*PI/2,()=>weathering(m,r,r+.018,base,t-base,c,i+5));
}

// Pohyon Dabo. Eight roofs remain above nine bodies. E0023608 records
// the loss of the ninth stone. The tower stands six metres
// above the paving. The two foundation courses span 3.55 m at ground level.
function dabo(m) {
  const paving=.06,stone=0xa19e94,shade=0x726a5d,rim=0xb6b3a6;
  m.box(0,0,8.4,8.4,-.19,paving,0xa9a298);
  m.tread(0,0,8.4,8.4,paving);
  if(m.near)for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
    const w=i%2?2.04:4.2;
    m.wall([-w,.077,2.04],[w,.077,2.04],[-w,.077,4.2],[w,.077,4.2],
      0xb3ada3,TEX.paving,round(w*4),4);
  });
  m.box(0,0,4,4,paving,.093,0x6a6d4b);
  pagodaFence(m,4,2.01,paving);
  daboBase(m);
  // Levels at the springing of the eaves were scaled separately to the
  // frontal view. The bottom storey is deep enough to house the niche.
  const stages=[
    [2.226,2.936,.482,.679],[3.272,3.427,.454,.634],[3.778,3.898,.417,.594],
    [4.21,4.331,.378,.546],[4.632,4.739,.338,.506],[5.01,5.108,.303,.463],
    [5.338,5.425,.268,.411],[5.64,5.721,.229,.371],[5.911,6.008,.19]
  ];
  for(let j=0;j<8;j++){
    const [base,t,r,lip]=stages[j],[top,,above]=stages[j+1];
    const col=tint(stone,1+.043*cos(7*j));
    const face=[];
    if(!j)daboNiche(m,base,t,r);
    else face.push([base,r]);
    face.push([t,r,col]);
    if(m.near){
      const step=(lip-r)*.178;
      for(let k=1;k<=3;k++){
        const x=r+k*step;
        face.push([t+.022*(k-1),x,shade],[t+.022*k,x,tint(stone,.898)]);
      }
      const e=t+.074,lift=.054-j*.003;
      face.push([e,lip,shade,lift],[e+.053,lip,col,lift+.018,.015],
        [e+.084,lip-.07,rim,lift*.68],[top-.047,above+.042,stone],[top,above+.021,rim]);
    }else face.push([t+.068,lip,shade],[t+.139,lip,stone],[top,above+.021,rim]);
    courses(m,4,face);
    // Bare suspension holes survive where the bells are gone.
    if(m.near)for(const x of both)for(const z of both)
      m.disc(x*(lip-.04),z*(lip-.04),.025,t+.087,t+.117-j*.001,0x514b40,5);
  }
  const [y,t,r]=stages[8];
  courses(m,4,[[y,r],[t,r,stone,0,.014],[t+.023,.203,shade,0,.014],[paving+6,.109,rim]]);
  m.rect(0,0,4.08,4.08,paving+.58);
  m.rect(0,0,3.55,3.55,paving+6);
}

// Pyohun. A single ground slab, short plain bodies, seven battered roof
// stones and a broken crown. Heights are estimates from the court views.
function pyohunPagoda(m) {
  const sand=0xc7b597,shade=0x816b54,cream=0xe1d2b9;
  courses(m,4,[[-.095,.943],[.197,.943,0x9e896e,0,.017],[.229,.908,sand]]);
  // Bottom of the body, springing, half width of body and eave, corner rise.
  const tiers=[
    [.229,.542,.522,.809,.043],[.962,1.237,.447,.712,.067],
    [1.568,1.817,.371,.626,.102],[2.109,2.344,.309,.524,.068],
    [2.674,2.862,.257,.459,.056],[3.16,3.314,.202,.385,.094],
    [3.563,3.715,.164,.341,.053],[3.962,4.019,.152]
  ];
  for(let j=0;j<7;j++){
    const [base,t,r,lip,lift]=tiers[j],[top,,above]=tiers[j+1];
    const col=tint(sand,.96+j*.018),light=tint(cream,1+j*.006);
    const edge=t+.087,rise=max(.094,(top-edge)*.433);
    // One slipped course and an unusually pale third roof are visible
    // above the entrance axis. Accumulate neither twist nor displacement.
    at(m,j===4?-.029:0,j===1?.024:0,[0,1.38,-1.2,.26,1.57,-.72,.4][j],()=>{
      const cap=[[base,r],[t,r-.011,col]];
      if(m.near){
        cap.push([t+.046,r+.057,shade],[edge,lip-.052,0x997e5d,lift*.74,.021],
          [edge+.039,lip,j===2?0xa59882:0xaa967e,lift,.021],
          [edge+rise,lip-.01,j===2||j===5?0xded7c8:0xc1b393,lift,.022],
          [edge+rise+.031,lip-.062,light,lift*.76,.02],[top-.039,above+.094,col],
          [top,above+.024,light]);
      }else cap.push([edge,lip,shade,lift],[edge+rise,lip,light,lift],[top,above+.026,col]);
      courses(m,4,cap);
      if(m.near&&j<4)for(let i=0;i<4;i++)m.frame(0,0,i*PI/2,()=>{
        weathering(m,r,r+.017,base,t-base,col,4*i+j+.05);
        if(j<3)weathering(m,lip*.83,lip+.012,edge+.05,rise-.059,j===2?0xcac4b5:0xaf9f85,7*j+i);
      });
    });
  }
  courses(m,4,[[3.962,.15],[4.006,.157,shade],[4.107,.229,sand],[4.182,.228,cream,0,.016],
    [4.194,.116,shade],[4.347,.13,0xbbab91,0,.017],[4.4,.071,cream]]);
  m.rect(0,0,1.94,1.94,4.4);
}

function border(m,x,z,w,y,flowers) {
  const leaf=flowers?0x778342:0x4d683f;
  m.box(x,z,w,.62,y,y+.23,leaf);
  if(!m.near)return;
  const n=Math.ceil(w/.72);
  for(let i=0;i<n;i++){
    const v=x+((i+.5)/n-.5)*w;
    const h=y+.32+.08*sin(i*5);
    m.ring(v,z,.44,.41,y+.18,.2,.18,h,i%2?leaf:tint(leaf,.84),5);
    if(flowers)m.box(v,z+.21,.31,.27,h-.08,h+.05,i%3?0xb93534:0xd67435);
  }
}

// Individual pines at the garden edges. Keep branches above the footpaths.
function gardenPine(m,x,z,y,h,angle) {
  at(m,x,z,angle,()=>{
    const bark=0x614433,r=h*.028;
    m.rect(0,0,r*2,r*2,y+h*.57);
    m.beam([0,y-.61,0],[.16,y+h*.57,.02],r*2,bark,6);
    m.beam([.16,y+h*.57,.02],[-.28,y+h*.96,.14],r*1.21,bark);
    if(!m.near){
      m.ring(0,0,h*.33,h*.32,y+h*.56,h*.12,h*.13,y+h,0x38593b,7);
      return;
    }
    for(let i=0;i<6;i++){
      const a=i*2.31,spread=(5-i)*h*.048;
      const u=cos(a)*spread,v=sin(a)*spread,t=y+h*(.53+.08*i);
      const c=[0x3c5733,0x456438,0x556e3c][i%3];
      m.beam([i<3?.14:-.16,t-.49,0],[u,t,v],r*.69,bark);
      m.ring(u,v,h*.2,h*.16,t-.17,h*.11,h*.09,t+h*.094,c,7,tint(c,1.11),a);
    }
  });
}

function upperCourt(m) {
  const y=1.5;
  m.box(0,9.5,39,46,-.58,y,0xad9f88,TEX.stone,1.45,.45,0xd3c1a5);
  m.tread(0,9.5,39,46,y);
  // Side steps give a second route up the terrace outside the pavilion.
  for(const s of both)at(m,19.5*s,18,-90*s,()=>stair(m,0,0,4.6,0,y,9));
  for(const s of both){
    // The stair landings and the east promenade cross the grass plots.
    m.box(8.3*s,13.07,12.2,6.94,y,y+.034,0x87924f);
    m.box(8.3*s,23.03,12.2,7.14,y,y+.034,0x87924f);
    border(m,8.5*s,10.41,11.5,y+.04,true);
    border(m,9.754*s,26.17,9.381,y+.04,false);
    at(m,14.41*s,13.505,90,()=>border(m,0,0,5.89,y+.04,true));
    at(m,14.41*s,23.035,90,()=>border(m,0,0,6.97,y+.04,true));
  }
  m.disc(-.5,19.8,6.88,y+.04,y+.077,0xdacbb4,30);
  at(m,-.5,19.8,0,()=>sokka(m));
  hall(m,28.7,16,5,{base:y,steps:6,shaft:3.94,cap:2.23,rise:4.29,principal:true,glazed:true,boardId:0,bays:3});
  at(m,-.7,39.2,0,()=>pavilion(m,true));
  at(m,.4,56.3,0,()=>dabo(m));
}

// Smaller service quarters have unpainted walls, a lower ridge and sparse joinery.
function quarters(m,x,z,w,d,angle,base=0) {
  at(m,x,z,angle,()=>{
    const W=w*.78,D=d*.72,y=base+.29,eave=y+3.14;
    m.box(0,0,W+.36,D+.49,base-1.4,y,granite,TEX.stone);
    m.box(0,0,W,D,y,eave,clay);
    m.rect(0,0,W+.32,D+.46,eave+1.65);
    if(m.near){
      const n=max(2,round(W/3.1));
      for(let i=0;i<n;i++){
        const a=((i+.5)/n-.5)*W;
        m.box(a,D/2,W/n*.74,.12,y+.28,y+2.38,timber);
        for(const s of both)panel(m,a+s*W/n*.157,D/2+.09,W/n*.305,y+.38,y+2.28,lattice);
      }
      m.box(0,0,W+.1,D+.15,y+2.59,eave,pine);
    }
    roof(m,w,d,eave,min(w*.22,1.79),{gable:true,color:0x5e605b});
  });
}

function stele(m,x,z,y,angle,covered) {
  at(m,x,z,angle,()=>{
    const r=covered?1:.67;
    m.box(0,0,1.8*r,1.2*r,y-.63,y+.37,0x908a7b);
    m.box(0,0,1.27*r,.46*r,y+.37,y+2.5*r,0x615f59);
    m.box(0,0,1.68*r,.73*r,y+2.5*r,y+2.73*r,0x827b72);
    m.rect(0,0,1.8*r,1.2*r,y+2.73*r);
    if(covered){
      for(const a of both)for(const b of both)post(m,a*2.1,b*1.71,.21,y,y+3.5,timber,true);
      m.box(0,0,4.7,3.88,y+3.38,y+3.78,beam);
      roof(m,8.6,6.2,y+3.68,1.82);
    }
  });
}

// Small tiled wall and closed timber gate immediately west of Kwanum Hall.
function courtyardGate(m) {
  at(m,48.6,-.9,3.3,()=>{
    for(const [x,w] of [[-7.1,11.6],[5.2,7.8]]){
      m.box(x,0,w,.48,-.49,.88,0x978b79,TEX.stone,.63,.26);
      m.box(x,0,w,.51,.88,1.25,0xb09560);
      m.rect(x,0,w,.55,1.41);
      for(const s of both){
        const z=.39*s;
        m.wall([-w/2+x,1.24,z],[w/2+x,1.24,z],[-w/2+x,1.47,0],[w/2+x,1.47,0],slate,TEX.tile,w*4,2);
      }
      m.box(x,0,w,.16,1.42,1.53,0x4b4945);
      border(m,x,.67,w,.02,false);
    }
    m.box(0,0,2.69,.54,-.12,.29,ash);
    m.rect(0,0,2.85,.68,2.69);
    for(const s of both){
      m.box(s*.67,0,1.3,.13,.27,2.24,lacquer);
      post(m,s*1.34,.11,.17,0,2.36,red,false);
      if(m.near)m.disc(s*.18,.12,.052,1.14,1.27,0xba894a,6);
    }
    brackets(m,2.68,.18,1,2.03,2.66,false);
    roof(m,4.05,2.36,2.68,.92,{gable:true});
  });
}

function archives(m) {
  // Kwanum's recorded 31.95 m frontage joins a five-bay main hall to a
  // lower four-bay gabled wing. The porch follows the separate OSM part.
  at(m,75.7,-4.3,4.3,()=>{
    at(m,-7.22,0,0,()=>hall(m,23.8,12.7,5,{width:19.2,bays:4,steps:3,shaft:3.41,cap:1.87,
      rise:3.77,shrine:true,porch:4.1,color:0x615a52}));
    at(m,8.76,-1.05,0,()=>hall(m,18.6,12.7,4,{width:12.75,bays:3,steps:3,shaft:2.51,cap:1.29,
      rise:2.12,gable:true,color:0x65645d}));
  });
  at(m,67.9,3,4.3,()=>{
    m.box(0,0,20.9,5.1,-.42,.58,0xa5684c);
    m.tread(0,0,20.9,5.1,.58);
    stair(m,0,2.55,3.8,0,.58,3);
    for(let i=0;i<=5;i++)post(m,(i-2.5)*3.84,1.12,.24,.58,4.36,timber,true);
    brackets(m,19.2,1.12,5,4.16,5.17,true);
    board(m,4,2.23,4.21,2.39);
    m.box(0,0,21.1,4.21,5.14,5.31,beam);
    m.rect(0,0,21.1,4.21,5.31,5.14);
    for(const s of both)border(m,s*6.37,3.09,7.97,0,true);
  });
  courtyardGate(m);
  const base=4.5;
  at(m,134.8,9.1,14.3,()=>{
    hall(m,18.1,11.3,3,{base,steps:5,shrine:true,boardId:5,bays:3,gable:true});
    for(let i=0;i<=3;i++)post(m,(i-1.5)*4.525,4.75,.18,base+.9,base+4.24,timber,true);
  });
  // The adjacent Suchung shrine, western gate and stele have a separate model.
  // Three interlocking sections of the sutra repository, with projecting gables.
  at(m,151,56.5,6.5,()=>{
    const opts={base,steps:6,rise:2.83,cap:1.83,color:0x487c73};
    at(m,-3.1,-7.5,0,()=>hall(m,23.2,12.5,5,{...opts,boardId:8}));
    at(m,-2.3,6.7,90,()=>hall(m,16.65,10.4,3,{...opts,rise:2.37}));
    at(m,8.2,6,0,()=>hall(m,13,12.8,3,{...opts,rise:2.69}));
  });
}

export function pohyon(m) {
  upperCourt(m);
  at(m,.6,79.5,1.7,()=>gate(m,18.1,14.3,2));
  at(m,.1,110.6,2.1,()=>gate(m,11.8,10.4,3));
  at(m,1.6,175.7,-1.2,()=>gate(m,12.1,8.1,7,-3.5));
  for(let i=0;i<5;i++){
    stele(m,-7-3*i,167,-3.5,-18+i*7,false);
    stele(m,-7.4-3*i,157,-3.5,-21+i*4,false);
  }
  archives(m);
  for(const p of [[8.8,62,0,7.64,40],[-15.4,58,0,9.1,125],[-8.9,95,0,6.83,5],
    [8.1,103.5,0,8.2,75],[-10.7,121,0,8.82,138],[23.82,24.6,0,9.4,97],[128,63.7,4.5,4.3,75]]){
    gardenPine(m,...p);
  }
  // Keep surrounding OSM outbuildings in the mountain vernacular.
  for(const p of [
    [49.7,-14.8,14.2,7,3.2],[-34.7,147.8,11.9,7.1,90.7,-3.5],[-41,65.4,12.9,7.6,92.1],
    [-39.5,88.3,18.2,9.5,2.5],[-27.6,62.7,16.7,12.3,-90.5],[-33.7,5.6,11.6,6.8,-2.2],
    [-46.2,54.9,17,14.3,95],[35.5,164.2,18.3,13.6,5.9,-3.5],
    [82.5,100.2,23.3,14.3,2.1]
  ])quarters(m,...p);
  // Keep the metal at the end of both the inline and deferred meshes.
  pohyonEdge(m);
  const start=m.data.length;
  at(m,-.5,19.8,0,()=>sokkaMetal(m));
  burnish(m,start);
  // The hexagonal Dharani pillar and Yujom bell stand on the east walk.
}

// Pyohun rebuilding stele (1864). The modern front view shows a bare
// stone and a low identification marker. The two plinths, 1.58 x .56 x
// .22 m shaft and .30 m cap follow the Encyclopedia of Korean Culture.
function rebuildingStele(m) {
  const grey=0x888982,edge=0xa5a69f,ink=0x696c66;
  courses(m,4,[[-.24,.589],[.105,.589,0x797971],[.12,.551,grey],
    [.128,.527,ink],[.308,.523,0x83847c],[.367,.466,edge],[.37,.306,grey]],.673);
  // The narrow bevel runs all the way around the shaft.
  const outline=[[-.253,.11],[.253,.11],[.28,.083],[.28,-.083],
    [.253,-.11],[-.253,-.11],[-.28,-.083],[-.28,.083]];
  for(let i=0;i<8;i++){
    const [x,z]=outline[i],[u,v]=outline[(i+1)%8];
    m.face([x,.37,z],[u,.37,v],[u,1.95,v],[x,1.95,z],i%2?edge:grey);
  }
  m.face([-.287,1.95,-.166],[.287,1.95,-.166],[.287,1.95,.166],[-.287,1.95,.166],ink);
  courses(m,4,[[1.95,.287],[2.012,.407,ink,.026],[2.069,.477,0x807f76,.057],
    [2.154,.465,edge,.071,.016],[2.188,.297,grey,.024],[2.25,.107,edge]],.581);
  m.rect(0,0,1.19,.83,2.25);
  if(m.near){
    strokes(m,.132,.429,.49,1.82,10,0x797a72);
    weathering(m,.238,.129,.37,1.57,0x82837a,3.7);
    for(const s of both){
      groove(m,.131,[[s*.245,.44],[s*.245,1.86]],.02,edge);
      groove(m,.133,[[s*.239,.445],[0,.445]],.025,ink);
      groove(m,.132,[[s*.24,1.857],[0,1.857]],.023,ink);
      groove(m,.37,[[s*.435,.156],[s*.414,.272],[s*.422,.317]],.025,ink);
    }
    // Small losses interrupt both margins of the stone.
    m.tri([-.249,1.57,.134],[-.22,1.65,.134],[-.253,1.715,.134],0x93968e);
    m.tri([.253,.684,.136],[.234,.537,.136],[.253,.419,.136],0x747467);
    m.tri([-.204,1.397,.142],[-.123,1.427,.142],[-.181,1.469,.142],0x919589);
  }
  // Pines shade the earth shoulder behind the exposed stele. The small
  // stones and trunks stay outside its walkable perimeter.
  for(const [x,z,h,a]of [[-3.38,-3,6.31,51],[.128,-4.26,7.72,118],[2.17,-3.46,6.83,9]])
    gardenPine(m,x,z,0,h,a);
  for(const [x,z,w,h]of [[-2.61,-4.45,1.06,1.18],[-1.135,-3.87,.826,.918],[1.174,-3.79,.71,.846]]){
    m.ring(x,z,w,.586,-.134,w*.71,.494,h*.72,0x4e623d,7,0x627344,x);
    if(m.near)for(let j=-1;j<=1;j++){
      const a=x+j*w*.513;
      m.ring(a,z+.12,w*.602,.537,h*.41,w*.267,.25,h-.207*j*j,
        j?0x5a6c3e:0x607544,6,0x76854a,j+x);
    }
    m.rect(x,z,w*1.92,1.06,h);
  }
  if(m.near){
    for(let i=0;i<18;i++){
      const x=-3.95+.368*i,z=-3.142+.412*sin(i*.63),r=.32+.13*sin(i*2.34);
      m.ring(x,z,r,r*.74,-.082,r*.61,r*.58,.148+.07*cos(i),i%2?0x837862:0x71695b,6,0x978f7c,i);
    }
  }
  at(m,-.956,.409,2,()=>{
    m.box(0,0,.466,.343,-.116,.09,0x727570);
    m.box(0,0,.216,.134,.09,1.166,0xa4a6a0);
    courses(m,4,[[1.166,.108],[1.223,.039,0xc2c0b4]],.7);
    if(m.near){
      // A short modern identification in red, 표훈사중창비. Stroke
      // coordinates use the model's 2 cm grid in lieu of another atlas.
      const letters=[
        [[0,0,7,0],[1,0,1,3],[5,0,5,3],[0,3,7,3],[2,5,2,7],[4,5,4,7],[0,7,7,7]],
        [[1,0,6,0],[1,2,2,1,4,1,5,2,4,3,2,3,1,2],[0,4,7,4],[3,4,3,6],[1,5,1,7,6,7]],
        [[2,0,1,4,0,5],[1,3,3,5],[5,0,5,6],[5,3,7,3]],
        [[0,0,7,0],[3,0,1,2],[3,0,5,2],[0,3,7,3],[3,3,3,5],[1,6,2,5,4,5,5,6,4,7,2,7,1,6]],
        [[1,0,3,0],[0,2,4,2],[2,2,0,4],[2,2,4,4],[5,0,5,4],[5,2,7,2],[1,6,2,5,4,5,5,6,4,7,2,7,1,6]],
        [[0,0,0,5,3,5,3,0],[0,2,3,2],[5,0,5,6]]
      ];
      letters.forEach((glyph,j)=>{
        for(const s of glyph){
          const path=[];
          for(let i=0;i<s.length;i+=2)path.push([s[i]*.02-.052,1.13-(9*j+s[i+1])*.02]);
          groove(m,.088,path,.022,0x984334);
        }
      });
    }
    m.rect(0,0,.473,.353,1.223);
  });
}

export function pyohun(m) {
  // Panya, Ryongsan and Myongbu sit on adjacent platforms above a sandy forecourt.
  m.box(13,2,49.6,34,-.47,.058,0xd5c3a2);
  m.tread(13,2,49.6,34,.058);
  at(m,12.3,-20.9,0,()=>hall(m,22.2,15.5,3,{principal:true,boardId:11,steps:9,shaft:3.06,
    rise:3.52,cap:2.38,bays:3,color:0x7e796d}));
  for(const [x,z,w,boardId] of [[-4.9,-20.6,12.3,5],[29.8,-20.5,13.1,6]]){
    at(m,x,z,0,()=>hall(m,w,9.1,3,{steps:5,shaft:2.74,cap:1.52,rise:1.92,
      boardId,shrine:true,gable:true,color:0x776f62}));
  }
  for(const x of [2.17,22.33]){
    m.box(x,-20.32,3.46,10.88,-.34,.9,ash,TEX.stone,1.12,.34);
    m.tread(x,-20.32,3.46,10.88,.9);
  }
  // Rubble retaining walls stop either side of the path to Chilsong.
  for(const [x,w] of [[4,32],[32.3,12.6]]){
    m.box(x,-32.13,w,.88,-.47,1.45,0x968773,TEX.stone,.82,.38);
    m.box(x,-32.13,w+.17,.98,1.45,1.62,granite);
    m.rect(x,-32.13,w,.93,1.62);
  }
  for(const p of [[-11.6,-31,0,8.2,78],[2.12,-32.9,0,8.55,93],[37.9,-30.5,0,9.8,127],
    [40.4,3.5,0,7.1,51],[-12.6,11.94,0,8.44,155],[-26.12,25.88,0,6.7,37]])gardenPine(m,...p);
  // The raised strips of grass flank the central sandy court. Their
  // shallow coping stays below a single step on the side approaches.
  for(const s of both){
    const x=12.25+s*17.43;
    m.box(x,1,12.96,23.5,.058,.094,0x778748);
    if(m.near){
      for(const z of [-10.76,12.76])m.box(x,z,13.04,.154,.058,.119,0x837b65);
      m.box(x-s*6.48,1,.147,23.42,.058,.119,0x96896d);
    }
  }
  at(m,12.25,2,0,()=>pyohunPagoda(m));
  at(m,11.8,23.3,-.8,()=>pavilion(m,false));
  at(m,1.3,30.9,-2,()=>rebuildingStele(m));
  at(m,31.2,17.9,.6,()=>hall(m,20.2,10.9,5,{steps:3,shaft:2.76,cap:1.41,rise:2.27,
    gable:true,color:0x615c54}));
  at(m,-31.7,38.6,-89.6,()=>hall(m,12.7,10,3,{steps:6,boardId:10,shrine:true,color:0x635e55}));
  at(m,23.6,-39,.9,()=>hall(m,5.4,4.2,1,{steps:2,shaft:2.37,cap:1.13,rise:1.34,
    gable:true,color:0x776f62}));
  pyohunEdge(m);
}

export const templeCraft = {
  at, roof, hall, rail, stair, post, brackets, panel, plinth, gardenPine, gate, quarters, stele, border, altar,
};
