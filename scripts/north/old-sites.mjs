// The exhibition park in Rangnang and the vaulted icehouse at Haeju.
// Local +Z points out of the principal door in both models.
import { TEX, PI, TAU, DEG, tint, mix, turn } from './model-kit.mjs';

const { sin, cos, abs, min, max, floor, round, sqrt, hypot }=Math;
const span=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const both=[-1,1];
const court=TEX.arch,ice=TEX.dorm;
const rubble=[4,4,174,118],granite=[187,4,64,118],courses=[4,130,248,60],flags=[4,198,137,53],sod=[149,199,102,52];
const plaque=[5,4,246,46],tiles=[4,57,140,80],pane=[152,57,65,80],sign=[224,57,27,80];
const bricks=[4,144,147,107],marble=[159,144,92,58],grass=[159,209,92,42];
function value(seed,j=0) {
  const n=sin(879*seed+31.42*j+.87)*49576.57;
  return n-floor(n);
}
const uv=([x,y,w,h],u,v)=>[(x+w*u-2.304)/251.392,1-(y+h*v-2.304)/251.392];
const patch=(r,u=0,v=0,w=1,h=1)=>[uv(r,u,v+h),uv(r,u+w,v+h),uv(r,u+w,v),uv(r,u,v)];
function panel(m,x,z,w,y,t,color,cell,r) {
  const l=x-w/2,h=x+w/2;
  m.face([l,y,z],[h,y,z],[h,t,z],[l,t,z],color,cell,patch(r));
}
function pave(m,l,r,a,b,y,t,c,cell,R,u=1,v=1) {
  for(let i=0;i<u;i++)for(let j=0;j<v;j++){
    const x=l+i*(r-l)/u,X=l+(i+1)*(r-l)/u,z=a+j*(b-a)/v,Z=a+(j+1)*(b-a)/v;
    const h=y+j*(t-y)/v,H=y+(j+1)*(t-y)/v;
    m.face([x,H,Z],[X,H,Z],[X,h,z],[x,h,z],c,cell,patch(R));
  }
}
function leafMass(m,x,y,z,w,h,d,color,seed,n=6) {
  const rings=[[-.77,.62],[-.12,1],[.58,.74]].map(([r,t],j)=>span(n,i=>{
    const a=seed+TAU*(i+.11*j)/n,R=t*(.8+.29*value(40+seed,i+7*j));
    return [x+w*R*cos(a),y+h*(r+.19*value(seed+31,i+11*j)),z+d*R*sin(a)];
  }));
  for(let i=0;i<n;i++){
    const k=(i+1)%n,c=tint(color,.9+.14*value(seed+8,i));
    if(m.near){
      m.tri([x,y-h,z],rings[0][i],rings[0][k],tint(c,.66));
      for(let j=0;j<2;j++)m.face(rings[j][k],rings[j][i],rings[j+1][i],rings[j+1][k],tint(c,j?1.01:.83));
      m.tri(rings[2][k],rings[2][i],[x+w*.07,y+h,z-d*.14],tint(c,1.14));
    }else{
      m.tri([x,y-h,z],rings[1][i],rings[1][k],tint(c,.77));
      m.tri(rings[1][k],rings[1][i],[x,y+h,z],c);
    }
  }
}
function tree(m,x,y,z,h,seed,pine=false) {
  const col=pine?0x405a39:0x6b863e,bark=pine?0x594537:0x5c5042;
  const top=[x+h*.026*cos(seed),y+h*.865,z+h*.052*sin(seed)];
  const root=[x,y-.46,z];
  m.beam(root,top,h*.032,bark,m.near?7:4);
  m.rect(x,z,h*.044,h*.044,y+h*.77);
  const count=m.near?(pine?9:6):3;
  const height=m.near?.448:.456;
  for(let j=0;j<count;j++){
    const a=seed+j*2.4,u=j/(count-1),p=mix(root,top,.37+.57*u);
    const len=h*(pine?.208:.255)*(.92+.17*value(seed,j))*(1-u*.76);
    const q=[p[0]+len*cos(a),y+h*(height+u*.543),p[2]+len*sin(a)];
    if(m.near){
      const t=mix(p,q,.57);
      t[1]+=h*(pine?-.041:.096);
      m.beam(p,t,h*.019,tint(bark,.93));
      m.beam(t,q,h*.011,bark);
      if(!pine){
        const e=[q[0]+h*.086*sin(a),q[1]+h*.168,q[2]+h*.115*cos(a)];
        m.beam(t,e,h*.013,tint(bark,1.14));
        m.beam(e,[e[0]+h*.065,e[1]+h*.047,e[2]-h*.046],.047,bark);
      }
    }
    const leaf=()=>{
      const r=h*(m.near?pine?.142:.193:.236)*(1-u*.19);
      leafMass(m,q[0],q[1]+h*(pine?.042:.098),q[2],r,r*(pine?.471:1.02),r*.92,
        tint(col,.79+.34*value(seed+11,j)),seed+j,m.near?6:4);
    };
    if(pine)leaf();else m.foliage(leaf);
  }
}

// Each rib is a band of tapering voussoirs. The surfaces between ribs
// sit farther out from the centre line, exposing both edges from below.
const half=14.15,spread=9.48,radius=2.25,shoulder=2.76;
const depthAt=z=>(half-z)/28.3;
const spring=z=>2.084+1.72*depthAt(z)+.48*sin(PI*depthAt(z));
function archPoint(z,r,t) {
  return [-r*cos(PI*t),spring(z)+1.04*r*sin(PI*t),z];
}
function vault(m) {
  const n=m.near?17:9;
  function lining(z,Z,r,scale,index) {
    const tone=scale*(1-.193*sin(PI*depthAt((z+Z)/2)));
    const wall=m.near?5:1;
    for(const s of both)for(let j=0;j<wall;j++){
      const position=(v,i)=>[s*r,-.34+(spring(v)+.34)*i/wall,v];
      const p=position(z,j),q=position(Z,j),u=position(z,j+1),v=position(Z,j+1);
      const c=tint(0xaea28f,tone*(.82+.17*value(index+s,j)+.03*j));
      m.face(...(s>0?[q,p,u,v]:[p,q,v,u]),c,ice,patch(granite));
      if(m.near&&j>0){
        const a=[p[0]-s*.038,p[1],z],b=[a[0],q[1],Z];
        m.face(a,b,[b[0],b[1]+.035,Z],[a[0],a[1]+.035,z],tint(c,.55));
      }
    }
    for(let i=0;i<n;i++){
      const p=archPoint(z,r,i/n),q=archPoint(z,r,(i+1)/n);
      const u=archPoint(Z,r,i/n),v=archPoint(Z,r,(i+1)/n);
      const c=tint(0xcbbaa7,tone*(.81+.22*value(index,i)));
      m.face(p,u,v,q,c,ice,patch(granite));
      if(m.near&&i>0&&r===radius){
        const a=archPoint(z,r-.019,i/n),b=archPoint(Z,r-.019,i/n);
        m.face(a,b,archPoint(Z,r-.019,i/n+.0044),archPoint(z,r-.019,i/n+.0044),tint(c,.52));
      }
    }
  }
  function band(z,dir,edge) {
    const inside=radius,outside=edge?shoulder:2.59;
    const hue=edge?0xe5dac9:dir>0?0xa59b86:0xb7a894;
    for(let i=0;i<n;i++){
      const kerf=m.near?.00416:0;
      const project=(v,t)=>archPoint(z,v,t);
      const u=i/n,v=(i+1)/n;
      const c=tint(hue,.846+value(i,z)*.17);
      const a=project(inside,u),b=project(inside,v),p=project(outside,u),q=project(outside,v);
      const join=kerf?project(inside,u+kerf):a,end=kerf?project(outside,u+kerf):p;
      if(kerf)m.face(a,join,end,p,tint(c,.48));
      m.face(...(dir>0?[join,b,q,end]:[b,join,end,q]),c,ice,patch(granite));
      if(edge&&m.near){
        const dz=.079+.052*value(z,i);
        const stone=(r,t)=>archPoint(z+dir*dz,r,t);
        const h=stone(inside+.022,u+.0032),k=stone(inside+.022,v-.0032);
        const A=stone(outside-.036*value(i,12),u+.0032),B=stone(outside-.036*value(i+1,12),v-.0032);
        m.face(...(dir>0?[h,k,B,A]:[k,h,A,B]),c,ice,patch(granite));
        m.face(a,b,k,h,tint(c,.68));
        m.face(q,p,A,B,tint(c,.84));
        m.face(a,h,A,p,tint(c,.55));
        m.face(b,q,B,k,tint(c,.72));
      }
    }
    for(const s of both) {
      const y=edge&&dir<0?1.85:-.32,top=spring(z);
      const count=edge?5:m.near?4:1;
      for(let j=0;j<count;j++){
        const h=y+(top-y)*j/count,H=y+(top-y)*(j+1)/count;
        const c=tint(hue,.825+.201*value(j+41,s+z));
        const center=s*(inside+outside)/2;
        if(edge&&m.near){
          const d=.11+.039*value(j,s);
          const w=outside-inside+.11*value(j,z);
          m.box(center,z+dir*(d*.5+.018),w,d,h,H-.022,c);
        }
        const x=center-(outside-inside)*.5*dir,X=center+(outside-inside)*.5*dir;
        m.face([x,h,z],[X,h,z],[X,H,z],[x,H,z],tint(c,.69),ice,patch(granite));
      }
    }
  }
  if(m.near){
    const unit=(28.3-1.05)/11;
    for(let i=0;i<12;i++){
      const z=half-i*unit,Z=z-1.05;
      band(z,1,i===0);
      band(Z,-1,i===11);
      lining(z,Z,radius,1.04,i+21);
      if(i<11)lining(Z,z-unit,2.59,.789,i+81);
    }
  }else{
    band(half,1,true);
    band(-half,-1,true);
    lining(half,-half,radius,.688,93);
  }
  m.rect(0,0,4.5,28.3,7.31,3.84);
  for(const s of both)m.rect(s*(spread+radius)*.5,0,spread-radius,28.3,6.89);
}
function bankHeight(x,z) {
  const q=depthAt(z);
  return 6.48+1.34*q+.621*sin(q*PI)-.522*(sqrt(x*x+.82)-.9055);
}
function front(m,dir) {
  const z=half*dir,n=m.near?17:9;
  const row=dir<0?1.47:-.46;
  const wall=(a,b,c,d)=>{
    const pts=(dir>0?[a,b,c,d]:[b,a,d,c]).map(([x,y,z])=>[x,y,z-dir*.041]);
    const r=m.near?granite:rubble;
    const col=m.near?0x9a9283:0xded7c3;
    m.face(...pts,col,ice,pts.map(([x,y])=>uv(r,(x+spread)/(spread*2),(8.3-y)/8.98)));
  };
  const crown=x=>[x,bankHeight(x,z),z];
  for(let i=0;i<n;i++){
    const a=archPoint(z,shoulder,i/n),b=archPoint(z,shoulder,(i+1)/n);
    wall(a,b,crown(b[0]),crown(a[0]));
  }
  for(const s of both){
    const side=s*shoulder,end=s*spread,a=min(side,end),b=max(side,end);
    wall([a,-.69,z],[b,-.69,z],crown(b),crown(a));
  }
  if(!m.near)return;
  // Bulging fieldstone faces set into the joints. Larger foundation stones
  // sit on either side of the dressed arch and diminish towards the ridge.
  const springY=spring(z);
  let y=row,seed=dir*1674;
  for(let j=0;y<bankHeight(0,z)-.05;j++){
    const small=y>row+1.81;
    const h=(small?.241:.474)+value(j,z)*.115;
    const top=y+h;
    const opening=y<springY?shoulder:sqrt(max(0,shoulder**2-((y-springY)/1.04)**2));
    let limit=spread;
    while(limit>.21&&bankHeight(limit,z)<top-.052)limit-=.065;
    for(const s of both){
      const a=opening+.019,range=limit-a-.017;
      if(range<.27)continue;
      const n=max(1,round(range/(small?.716:1.212)));
      let left=a;
      for(let i=0;i<n;i++){
        const r=value(++seed,1),q=value(seed,2),f=value(seed,3);
        const right=a+(i+1+(i===n-1?0:(q-.5)*.404))*range/n;
        const start=y+.013+.032*q,end=top-.012-.021*r;
        const x=s*(left+right)/2,w=right-left-.034;
        const d=.042+.082*f;
        const corners=[[.013,.71],[.068,.26],[.24,.023],[.79,.038],[.99,.24],[.96,.81],[.71,.967],[.118,.96]];
        const pts=corners.map(([u,v],k)=>[x+w*(u-.5+.08*(value(seed,k+1)-.5)),
          start+(end-start)*v,z+dir*d*(.19+.415*value(seed,k+101))]);
        const color=tint([0xb9aa90,0xb6aa9b,0xbeb09e,0xaf9d86,0x998e81,0xaa9a83][floor(6*r)],.907+.135*q);
        const center=[x+w*(f-.5)*.172,start+h*.449,z+dir*d*1.09];
        for(let k=0;k<8;k++){
          const l=pts[k],t=pts[(k+1)%8],list=dir>0?[l,t,center]:[t,l,center];
          const hue=tint(color,k<3?.815:k>4?1.063:.987);
          m.tri(...list,hue,ice,list.map(([u,v])=>uv(granite,.5+.87*(u-x)/w,.986-.91*(v-y)/h)));
        }
        left=right;
      }
    }
    y=top;
  }
}
function cover(m) {
  front(m,1);
  front(m,-1);
  const stations=m.near?[-half,-12.04,-8.1,-4.14,0,4.14,8.1,12.04,half]:[-half,0,half];
  const across=m.near?[-spread,-7.02,-4.94,-2.76,-1.48,-.67,0,.67,1.48,2.76,4.94,7.02,spread]:
    [-spread,-2.76,0,2.76,spread];
  for(let j=1;j<stations.length;j++){
    const a=stations[j-1],b=stations[j];
    for(const s of both){
      const z=s>0?b:a,Z=s>0?a:b;
      const x=spread*s,h=bankHeight(x,z),H=bankHeight(x,Z);
      const A=[x,-.83,z],B=[x,-.83,Z],C=[x,H,Z],D=[x,h,z];
      m.face(A,B,C,D,0xc9c1aa,ice,patch(courses));
      if(m.near){
        m.beam(D,C,.109,0x887965);
        const n=round(abs(z-Z)/.814);
        for(let i=0;i<n;i++){
          const t=(i+.5)/n,u=z+t*(Z-z),v=h+t*(H-h)-.16;
          m.box(x,u,.266,abs(Z-z)/n-.047,v-.08,v+.154,tint(0xab9d89,.807+.23*value(j,i*s)));
        }
      }
    }
    m.turf(()=>{
      for(let i=1;i<across.length;i++){
        const x=across[i-1],X=across[i];
        const top=(u,v)=>[u,bankHeight(u,v)+(abs(u)<spread?.058:0),v];
        const color=tint(j%3===0?0x9aab5d:0xa8ac65,.921+.068*value(i+14,j)+.046*sin(.71*i+1.25*j));
        m.face(top(x,b),top(X,b),top(X,a),top(x,a),color,ice,patch(sod));
      }
    });
  }
  // Thin irregular turves break the outline just above the masonry.
  if(m.near)m.turf(()=>{
    for(const dir of both)for(let i=0;i<86;i++){
      const x=(i-42.5)*.214,z=dir*(half-.031),seed=108+dir*27+i;
      const w=.076+.122*value(seed,2),h=.058+.139*value(seed,3);
      const left=[x-w,bankHeight(x-w,z)-.036,z],right=[x+w,bankHeight(x+w,z)-.043,z];
      const p=[x+(value(seed)-.5)*.144,bankHeight(x,z)+h,z-dir*.061];
      const c=tint(0xb5b578,.796+.312*value(seed,7));
      m.tri(...(dir>0?[left,right,p]:[right,left,p]),c);
    }
  });
  // The two reported air holes have shallow stone rims. Their positions
  // along the crown and the thickness of their curbs are estimates.
  for(const z of [-5.2,5.24]){
    const y=bankHeight(0,z);
    m.box(0,z,.729,.715,y-.13,y+.091,0x302d25);
    if(m.near)for(const s of both){
      m.box(s*.356,z,.127,.794,y-.164,y+.173,0xa69b82);
      m.box(0,z+s*.349,.563,.14,y-.104,y+.171,0xbdad99);
    }
  }
}

function icePath(m) {
  const fall=z=>.13+(half-z)*.041;
  const end=-11.35,north=-14.15;
  const a=fall(end),b=fall(half);
  const feet=m.near?8:2;
  for(let i=0;i<feet;i++){
    const z=end+(half-end)*i/feet,Z=end+(half-end)*(i+1)/feet;
    const hue=abs((i+.5)/feet-.5);
    pave(m,-2.63,2.63,z,Z,fall(z),fall(Z),tint(0xaba493,.642+.574*hue),ice,flags);
  }
  for(let i=0;i<22;i++){
    const len=(half-end)/22,z=end+(i+.5)*len;
    m.tread(0,z,5.26,len+.016,fall(z));
  }
  // Seven steps rise at the north end. The paving stops at the court.
  const landing=2.034;
  for(let i=1;i<=7;i++){
    const height=a+(landing-a)*i/7,z=end+(north-end)*(i-.5)/7;
    const lower=a+(landing-a)*(i-1)/7;
    m.box(0,z,5.28,.4,lower-.178,height,tint(0xad9e88,.861+.092*value(i,71)));
    m.tread(0,z,5.28,.409,height);
    if(m.near)m.box(0,z+.184,4.48,.084,height-.115,height-.029,0xc3b297);
  }
  pave(m,-2.46,2.46,-19.54,north,landing,landing,0xeae2d2,ice,flags,1,2);
  m.tread(0,-16.845,4.919,5.397,landing);
  for(const s of both){
    m.frame(s*2.47,-16.85,s*PI/2,()=>{
      panel(m,0,0,5.4,1.082,landing,0xe1d9cc,ice,courses);
      m.box(0,0,5.39,.189,landing-.14,landing+.109,0xafa38e);
    });
  }
  const cutoff=25.24,t=-.12;
  pave(m,-2.23,2.23,half,cutoff,b,t,0xfff8ee,ice,flags,1,m.near?5:2);
  for(let i=0;i<7;i++){
    const d=(cutoff-half)/7;
    m.tread(0,half+d*(i+.5),4.46,d+.019,b+(t-b)*(i+.5)/7);
  }
  for(const s of both){
    const x=2.254*s;
    const p=[x,b,half],q=[x,t,cutoff],u=[x,b-.34,half],v=[x,t-.34,cutoff];
    m.face(...(s>0?[v,u,p,q]:[u,v,q,p]),0x988d7c);
    m.beam(p,q,.125,0xd2c5b4);
    const count=m.near?12:4;
    for(let i=0;i<count;i++){
      const f=(i+.5)/count,z=14.84+6.38*f;
      const h=.456+.058*sin(f*PI*3+s)-.119*f;
      const color=tint(0x667538,.9+value(s,i)*.18);
      leafMass(m,s*2.816,h,z,.563,.587,5.63/count,color,s*21+i,6);
    }
    m.rect(s*2.752,18.02,.975,6.44,1.102);
    if(m.near)for(let j=0;j<5;j++){
      const z=15.53+j*1.28,a=3.991+s*.034+.302*value(s,j);
      m.box(s*a,z,.56,.146,-.33,.052-.036*j,tint(0xa79d88,1+.154*value(j,9)));
    }
    tree(m,s*6.26,.04,18.93+s*1.28,7.83+s*.77,26+s);
    tree(m,s*8.506,-.04,17.341+s*1.63,6.71-s*.51,41+s*2);
  }
}
export function haejuIce(m) {
  vault(m);
  cover(m);
  icePath(m);
}
// The three gables, the projecting central portico and the offset of the
// stepped plinth follow the orange-roofed outline of the museum itself.
const red=0x984b3e,wood=0x743b34,rust=0x884638,shadow=0x522f2b;
const cream=0xf4e2bc,rail=0xe8e1d2,base=0xc7c2b3,stone=0xd5cfbe;
const deck=1.84,balcony=6.42,offset=.758;
const outer=21.36,wing=13.43,portico=16.62,inner=11.01;

function straightRail(m,x,z,L,a,h,upper=false) {
  m.frame(x,z,a,()=>{
    const count=max(1,round(L/(upper?1.53:2.09)));
    const cap=h+(upper?.847:.981),lo=h+(upper?.148:.225);
    const color=upper?0xe6c993:rail;
    if(!upper)m.rect(0,0,L,.281,cap+.15);
    if(!m.near){
      m.box(0,0,L,.173,cap-.17,cap,color);
      for(const s of both)m.box((L*.5-.104)*s,0,.185,.21,h,cap+.08,color);
      return;
    }
    m.box(0,0,L,.18,h-.026,lo,color);
    m.box(0,0,L,.197,cap-.144,cap,color);
    const width=upper?.128:.219;
    for(let j=0;j<=count;j++){
      const u=(L-.172)*(j/count-.5);
      m.box(u,0,width,.224,lo-.034,cap+.074,color);
      if(!upper)m.box(u,0,.288,.307,cap+.042,cap+.164,0xeee7d6);
      if(j<count&&upper){
        const v=u+.5*(L-.172)/count;
        m.box(v,0,.088,.129,lo-.041,cap-.072,tint(color,.892));
      }
    }
  });
}
function stairs(m,x,z,L,w,main) {
  const n=10,baseY=.046;
  const unit=(deck-baseY)/n;
  for(let j=0;j<n;j++){
    const h=deck-j*unit;
    const q=z+L*(j+.5)/n;
    m.box(x,q+(j===0?.032:0),w,L/n-(j===0?.064:0),-.241,h,tint(stone,.95+.06*value(j,x)));
    m.tread(x,q,w,L/n+.014,h);
    if(m.near){
      m.box(x,q+L/n*.47,w-.046,.096,h-.075,h-.019,0xc0bdb4);
      if(main)for(const s of both){
        const u=x+s*(w*.239+.056*(j%2));
        m.face([u-.02,h+.021,q+L/n*.46],[u+.02,h+.021,q+L/n*.46],
          [u+.02,h+.021,q-L/n*.46],[u-.02,h+.021,q-L/n*.46],0x948f81);
      }
    }
  }
  for(const s of both){
    const u=x+s*w*.5;

    m.rect(u,z+L/2,.276,L+.12,deck+1.071);
    const top=main?1.003:.887;
    const p=[u,deck+top,z],q=[u,baseY+top,z+L];
    m.beam(p,q,.206,rail);
    m.beam([u,deck+.193,z],[u,baseY+.193,z+L],.205,rail);
    const count=m.near?(main?4:3):1;
    for(let j=0;j<=count;j++){
      const f=j/count,h=deck+(baseY-deck)*f,a=z+f*L;
      const d=j===0||j===count?.263:.194;
      m.box(u,a,d,d,h-.285,h+top+.11,rail);
      if(m.near&&d>.2)m.box(u,a,d+.061,d+.061,h+top+.043,h+top+.16,0xf0ece5);
    }
  }
}
function podium(m) {
  const left=-outer+offset,right=outer+offset;
  for(const [l,r,d] of [[left,-inner,wing],[-inner,inner,portico],[inner,right,wing]]){
    const x=(l+r)*.5,w=r-l;
    m.tread(x,0,w,2*d,deck);
    m.box(x,0,w,2*d,-.475,deck-.158,base);
    m.box(x,0,w+.126,2*d+.1,deck-.193,deck,rail);
    if(m.near){
      m.box(x,0,w+.158,2*d+.245,-.127,.241,0xb5b0a4);
      for(const z of [-d,d]){
        m.box(x,z,w,.133,.544,.647,stone);
        m.box(x,z,w,.124,1.158,1.214,0xdad5ca);
      }
      const n=Math.round(w/1.91),a=round(d/.96);
      for(let i=1;i<n;i++){
        const u=l+i*w/n;
        pave(m,u-.017,u+.017,-d,d,deck+.023,deck+.023,0xb9b4a8,court,marble);
      }
      for(let j=1;j<a;j++){
        const z=-d+2*d*j/a;
        for(const s of both){
          const A=s<0?l:max(l,18.08),B=s<0?min(r,-16.61):r;
          if(B>A&&abs(z)<10.4)pave(m,A,B,z-.019,z+.019,deck+.025,deck+.025,0xb4b0a4,court,marble);
        }
        if(abs(z)>=10.4)pave(m,l,r,z-.019,z+.019,deck+.039,deck+.039,0xb9b5aa,court,marble);
      }
    }
  }
  // Outer stone balustrade with one broad central and two narrower stairs.
  for(const s of both){
    const x=s*outer+offset;
    const L=abs(x)-inner;
    straightRail(m,x-s*.16,0,2*wing-.24,PI/2,deck);
    straightRail(m,s*(inner-.145),-(portico+wing)*.5,portico-wing-.057,PI/2,deck);
    straightRail(m,s*(inner-.158),(portico+wing)*.5,portico-wing-.047,PI/2,deck);
    straightRail(m,x-s*L*.5,-wing+.16,L-.32,0,deck);
    straightRail(m,x-s*(L-2.64)*.5,wing-.147,L-2.923,0,deck);
    straightRail(m,s*(inner+3.58)*.5,portico-.143,inner-3.819,0,deck);
    stairs(m,s*(inner+1.199),wing,3.94,2.338,false);
  }
  straightRail(m,0,-portico+.156,inner*2-.114,0,deck);
  stairs(m,0,portico,4.613,6.926,true);
}
function timber(m,x,z,main) {
  const thick=main?.365:.268;
  const column=main?red:wood;
  m.rect(x,z,2.18*thick,2.18*thick,11.423);
  if(main){
    m.ring(x,z,thick*1.045,thick*1.045,deck+.184,thick,thick,11.407,column,m.near?10:6,null);
  }else m.box(x,z,.471,.496,deck,10.934,column);
  m.box(x,z,2.51*thick,2.51*thick,deck-.042,deck+.265,0xd4cabc);
  if(!m.near)return;
  m.box(x,z,2.25*thick,2.25*thick,deck+.207,deck+.347,0xb4a992);
  const e=main?10.788:10.453;
  for(let i=0;i<3;i++){
    m.box(x,z,thick*(2.44+i*1.13),thick*(2.12+i*.58),e+i*.189,e+.219+i*.189,tint(wood,.981-.079*i));
  }
  m.box(x,z,.845,.69,5.413,5.636,rust);
  m.box(x,z,1.145,.89,5.597,5.8,shadow);
  if(main)for(const s of both){
    m.beam([x+s*.307,e+.068,z],[x+s*.706,e+.542,z+.338],.157,rust);
    m.box(x+s*.513,z+.228,.162,1.15,e+.327,e+.651,0x854837);
  }
}
function glazing(m,x,w,z,level,door=false) {
  const lo=level+(door?.03:.675),hi=level+(door?3.451:3.406);
  const n=door?5:w>4?4:3,unit=(w-.14)/n;
  m.box(x,z+.026,w,.151,lo-.081,hi+.137,shadow);
  if(!m.near){
    panel(m,x,z+.131,w-.204,lo,hi,0xd6dae5,court,pane);
    return;
  }
  for(let i=0;i<n;i++){
    const u=x+(-.5*n+.5+i)*unit;
    panel(m,u,z+.123,unit-.123,lo+.094,hi-.021,tint(0xf1e6dc,.82+.146*value(i+level,x)),court,pane);
    m.box(u+unit*.5,z+.142,.086,.112,lo,hi,wood);
    if(door){
      m.box(u,z+.151,unit-.075,.113,lo+.038,lo+.67,wood);
      m.box(u,z+.212,unit-.238,.067,lo+.157,lo+.518,shadow);
      if(i>0&&i<4)m.beam([u+.201,lo+.914,z+.242],[u+.201,lo+1.465,z+.242],.048,0xbe9c61);
    }
  }
  m.box(x,z+.181,w+.038,.166,hi-.099,hi+.047,wood);
  if(!door)m.box(x,z+.116,w+.194,.276,lo-.116,lo+.044,0x8f5140);
}
function facades(m) {
  const w=34.4,d=20.8;
  m.box(offset,0,w,d,deck-.101,11.55,cream);
  m.rect(offset,0,w+.485,d+.485,18.361);
  m.rect(offset,0,40.15,24.43,16.8,5.524);
  m.rect(0,0,21.036,30.78,18.5,5.524);
  for(const [x,z,a,count,W] of [[offset,d/2,0,7,w],[offset,-d/2,PI,7,w],[w/2+offset,0,-PI/2,4,d],[-w/2+offset,0,PI/2,4,d]]){
    m.frame(x,z,a,()=>{
      const front=a===0;
      const points=front?[-w/2,-13.41,-10.19,-3.37,3.37,10.19,13.41,w/2].map((x,i)=>x-(i>1&&i<6?offset:0)):
        span(count+1,j=>W*(j/count-.5));
      for(let i=0;i<count;i++){
        const a=points[i],b=points[i+1],u=(a+b)*.5,win=b-a;
        const door=front&&i===3;
        for(const h of [deck,balcony])glazing(m,u,win*(door?.897:.768),0,h,door&&h===deck);
        m.box(a,0,.328,.537,deck,11.603,red);
        if(m.near){
          m.box(u,.085,win-.12,.257,9.997,10.139,wood);
          for(const s of both)m.beam([u,11.017,.152],[u+s*(win*.355),10.113,.152],.114,wood);
        }
      }
      m.box(0,.116,W,.224,5.336,5.631,wood);
      m.box(0,.202,W,.239,11.018,11.557,shadow);
    });
  }
  for(const s of both){
    for(const x of [-10.2,-3.37,3.37,10.2])timber(m,x,s*14.023,true);
    for(const a of both)for(const u of [14.418,19.12])timber(m,a*u+offset,s*11.829,false);
    for(const z of [-6.11,0,6.11])timber(m,s*19.12+offset,z,false);
    m.box(0,s*14.013,21.184,.838,5.641,6.054,wood);
    m.box(0,s*14.058,21.242,.878,10.62,11.623,wood);
    m.box(offset,s*11.811,w+4.806,.578,10.804,11.322,wood);
    m.box(offset+s*19.12,0,.814,24.332,10.579,11.372,wood);
  }
  // The projecting gallery on the first storey is viewed from the court.
  // The stairs inside the building have not been surveyed.
  const width=40.82,depth=12.847,b=10.763,f=15.571;
  for(const [l,r,z]of [[offset-width/2,-b,depth],[-b,b,f],[b,offset+width/2,depth]]){
    const w=r-l,x=(l+r)/2;
    m.box(x,0,w,z*2,5.913,balcony,rust);
    for(const s of both){
      m.box(x,s*z,w+.062,.186,6.091,6.471,wood);
      straightRail(m,x,s*(z-.149),w-.142,0,balcony,true);
    }
  }
  for(const s of both){
    straightRail(m,offset+s*(width/2-.114),0,depth*2-.182,PI/2,balcony,true);
    for(const r of both)straightRail(m,s*(b-.118),r*(depth+f)/2,f-depth-.264,PI/2,balcony,true);
  }
  m.box(0,0,20.707,28.718,11.503,11.974,0xcab893);
  m.box(0,14.787,4.861,.401,9.16,10.81,0xa49f72);
  m.box(0,15.015,4.6,.138,9.361,10.691,0x524a39);
  panel(m,0,15.115,4.622,9.386,10.648,0xffffff,court,plaque);
  if(m.near){
    for(const s of both)m.box(s*2.41,14.917,.127,.712,9.093,10.926,0xa7a579);
    for(let i=-11;i<=11;i++){
      const x=.197*i,y=10.748;
      m.tri([x-.069,y+.059,15.068],[x,y-.034,15.068],[x+.069,y+.059,15.068],0x797348);
    }
  }
}
function roofRange(m,x,w,d,eave,rise,central,outside) {
  m.frame(x,0,0,()=>{
    const U=m.near?max(4,round(w/2.71)):(central?4:2),V=m.near?5:2;
    const y=(u,t)=>eave+rise*max(0,1-t)**1.115+
      (central?.822:.641)*(.49+.51*t)*(central?abs(2*u/w):max(0,outside*2*u/w))**7;
    const p=(u,t,s,h=0)=>[u,y(u,t)+h,s*t*d];
    for(const s of both)for(let i=0;i<U;i++){
      const x=s*w*(i/U-.5),X=s*w*((i+1)/U-.5);
      for(let j=0;j<V;j++){
        const t=j/V,T=(j+1)/V;
        const c=tint(central?0xffecde:0xffe1d6,.943+.064*value(i+1,j+3));
        m.face(p(x,T,s),p(X,T,s),p(X,t,s),p(x,t,s),c,court,patch(tiles));
        if(m.near&&(j===V-1||i===0||i===U-1)){
          m.face(p(x,T,s,-.211),p(x,t,s,-.211),p(X,t,s,-.211),p(X,T,s,-.211),0xdacdb0);
        }
      }
      m.face(p(x,1,s,-.279),p(X,1,s,-.279),p(X,1,s),p(x,1,s),0x70382a);
      if(m.near){
        m.beam(p(x,1,s,-.019),p(X,1,s,-.019),.132,0xa6573d,5);
        const count=round(abs(X-x)/.471);
        for(let l=0;l<count;l++){
          const u=x+(X-x)*(l+.5)/count;
          m.beam(p(u,.829,s,-.281),p(u,1.009,s,-.258),.172,wood);
        }
      }
      if(s>0)m.beam(p(x,0,s,.094),p(X,0,s,.094),.364,0x95472f,m.near?8:4);
    }
    for(const a of both){
      const x=w*a/2,face=x-a*(central?.654:.954),g=10.728;
      for(const s of both)for(let j=0;j<V;j++){
        const t=j/V,T=(j+1)/V;
        const edge=p(x,t,s),near=p(x,T,s);
        const mid=p(face,t,s,-.137),out=p(face,T,s,-.137);
        const l=[face,g,mid[2]],r=[face,g,out[2]];
        m.face(...(s*a>0?[l,mid,out,r]:[r,out,mid,l]),cream);
        m.face(edge,near,p(x,T,s,-.318),p(x,t,s,-.318),rust);
        m.beam(p(x,t,s,.044),p(x,T,s,.044),.218,0xa85538);
        if(m.near){
          m.beam(mid,out,.307,0x703935);
          m.beam(p(x,t,s,-.268),p(x,T,s,-.268),.199,wood);
        }
      }
      if(!central&&outside===a){
        m.box(face,0,.576,d*2-.348,g-.324,g+.27,wood);
        for(const z of [0,-.47,.47])m.box(face,z*d,.373,.337,g,y(face,abs(z))-.139,red);
        m.box(face,0,.492,d*1.18,g+1.36,g+1.661,rust);
      }
      if(m.near){
        const end=p(x,0,1,.2);
        m.beam(end,[x+a*.385,end[1]+.16,0],.243,0x96462c);
      }
    }
  });
}
function pavement(m) {
  const apron=(x,z,w,d,nu,nv)=>{
    const y=.139;
    const a=x-w/2,b=z-d/2;
    const stone=0xd7caba;
    if(m.near){
      for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
        const l=a+w*i/nu,r=l+w/nu,q=b+d*j/nv,s=q+d/nv;
        const tone=tint(stone,.942+.054*value(l,q));
        pave(m,l+.014,r-.014,q+.01,s-.01,y,y,tone,court,marble);
      }
      pave(m,a,a+w,b,b+d,.115,.115,0x958f80,court,marble);
    }else pave(m,a,a+w,b,b+d,y,y,stone,court,marble);
    m.tread(x,z,w,d,y);
  };
  apron(0,20.391,46.673,7.524,19,4);
  for(const s of both){
    const w=23.334-inner+s*offset;
    apron(-offset+s*(inner+w/2),15.027,w,3.199,5,2);
  }
  apron(-.776,30.591,14.86,12.871,6,5);
  // A short fringe of evergreens outside the two formal beds.
  for(const [x,y,z,h,i]of [[-27.66,-.03,13.42,5.85,5],[-29.56,-.19,16.13,7.06,6],[-31.34,-.39,21.64,4.76,7],[33.44,.228,19.194,5.24,13],[34.38,.22,12.98,6.35,14]]){
    tree(m,x,y,z,h,i,true);
  }
}
function distantHall(m) {
  for(const [x,w,z]of [[0,40.76,wing],[-offset,21.9,portico]]){
    m.box(x,0,w,z*2,-.345,deck,rail);
    for(const s of both){
      m.face([x-w/2,deck+.654,s*z],[x+w/2,deck+.654,s*z],[x+w/2,deck+.924,s*z],[x-w/2,deck+.924,s*z],rail);
    }
  }
  m.box(-offset,18.834,6.981,4.56,-.274,1.038,stone);
  m.box(0,0,34.42,20.81,deck-.073,11.496,cream);
  for(const s of both){
    m.frame(0,0,s>0?0:PI,()=>{
      const c=-s*offset;
      const posts=[-19.12,-14.41,c-10.19,c-3.37,c+3.37,c+10.19,14.41,19.12];
      for(let i=0;i<posts.length;i++){
        const x=posts[i],z=i>1&&i<6?14.14:11.84;
        m.face([x-.313,deck,z],[x+.313,deck,z],[x+.313,11.64,z],[x-.313,11.64,z],red);
        if(i===0)continue;
        const l=max(-16.84,posts[i-1]+.62),r=min(16.84,x-.63);
        for(const h of [deck,balcony])panel(m,(l+r)/2,10.461,r-l,h+.524,h+3.44,0xf9eedc,court,pane);
      }
      m.frame(17.27,0,-PI/2,()=>{
        for(const t of [-7.82,-2.6,2.6,7.82])for(const h of [deck,balcony])panel(m,t,0,4.102,h+.604,h+3.416,0xfff4ec,court,pane);
      });
    });
  }
  for(const [x,w,d] of [[0,40.87,25.78],[-offset,21.366,31.08]]){
    m.box(x,0,w,d,5.937,balcony,wood);
    m.box(x,0,w-.14,d-.28,7.019,7.236,0xdcc39b);
    m.box(x,0,w-.29,d-.75,10.499,11.678,wood);
  }
  m.box(-offset,14.817,4.866,.358,9.139,10.759,0x999574);
  panel(m,-offset,15.026,4.57,9.251,10.637,0xffffff,court,plaque);
}

function museum(m) {
  if(!m.near)distantHall(m);
  m.frame(-offset,0,0,()=>{
    if(m.near){podium(m);facades(m);}
    const central=22.21;
    roofRange(m,0,central,16.544,11.84,6.956,true,0);
    for(const s of both){
      const w=outer-central/2+s*offset;
      roofRange(m,s*(central+w)/2,w,13.372,11.364,5.941,false,s);
    }
  });
}
function lawns(m) {
  for(const [x,z] of [[-16.39,29.64],[14.78,30.82]]){
    m.frame(x,z,.012,()=>{
      m.turf(()=>pave(m,-4.741,4.741,-4.541,4.541,.094,.094,0x98a957,court,grass,2,2));
      for(const s of both){
        m.box(s*4.751,0,.124,9.131,-.203,.139,rail);
        m.box(0,s*4.568,9.484,.119,-.183,.159,stone);
      }
      const n=m.near?14:6;
      for(let i=0;i<n;i++){
        const a=TAU*i/n;
        leafMass(m,1.744*cos(a),.256,1.402*sin(a),m.near?.641:.96,.282,m.near?.535:.923,
          tint(0x638143,.89+.146*value(i,x)),i+9,5);
      }
      m.rect(0,0,4.19,3.799,.664);
    });
  }
}
// Eight full-size outdoor reconstructions. The centres and entrance notches
// come from the landscaped footprints, not a claimed location of a find.
// x, z, base, radius, height, heading of the cut, slope in X and Z.
const exhibits=[
  [39.522,-54.770,2.4,11.02,5.72,99.416,0,0],
  [69.425,-38.655,2.933,10.94,5.25,155.775,.027,-.017],
  [85.321,-77.021,3.878,10.56,4.98,144.187,-.008,-.016],
  [126.074,-137.639,5.252,12.95,5.87,166.94,.018,-.032],
  [79.087,-122.505,4.305,14.18,6.26,91.762,.019,.008],
  [138.705,-94.529,3.95,10.34,4.74,88.354,-.003,-.032],
  [118.56,-56.49,3.051,9.51,4.64,120.433,-.016,-.027],
  [106.286,-22.662,2.494,9.65,4.5,117.848,-.011,-.006]
];
const plane=(u,v,x,z,heading)=>{
  const p=turn(x,z,heading);
  return p[0]*u+p[1]*v;
};
function display(m,data,id) {
  const [x,z,y,r,h,angle,gx,gz]=data;
  m.frame(x,z,angle*DEG,()=>{
    const slope=(u,v)=>plane(gx,gz,u,v,angle*DEG);
    const part=id===0,cut=part?1.497:1.264;
    const color=[0x92a159,0x87994c,0x96a458,0x98a758,0x95a756,0x96a453,0x8ea34f,0x9ba456][id];
    const n=m.near?24:10;
    const layers=m.near?[[1,-.06],[.952,.041],[.823,.208],[.69,.394],[.514,.623],[.362,.777],[.193,.92],[.087,.982]]:
      [[1,-.065],[.514,.623],[.166,.94]];
    const rings=layers.map(([R,H],j)=>{
      const circle=r*R,half=Math.asin(min(.363,cut/circle));
      return span(n+1,i=>{
        const a=half+(TAU-2*half)*i/n;
        const X=sin(a)*circle,Z=cos(a)*circle;
        const rough=i>0&&i<n?.035*sin(2*a+id)+.021*value(j+19,i):0;
        return [X,y+h*H+slope(X,Z)*R+rough,Z];
      });
    });
    const cap=[0,y+h,0],lintel=m.near?4:1;
    const end=rings[lintel][0][2];
    m.turf(()=>{
      for(let j=1;j<rings.length;j++){
        const last=rings[j-1],next=rings[j];
        for(let i=0;i<n;i++){
          const c=tint(color,.969+.047*value(i+id,j)+.034*sin(TAU*i/n+id));
          m.face(last[i],last[i+1],next[i+1],next[i],c,court,patch(grass));
        }
        if(j>lintel)m.face(last[n],last[0],next[0],next[n],color,court,patch(grass));
      }
      const top=rings.at(-1);
      for(let i=0;i<=n;i++)m.tri(top[i],top[(i+1)%(n+1)],cap,tint(color,.975+.057*value(id,i)));
    });
    const floor=y+(part?.128:.089);
    for(let j=1;j<=lintel;j++)for(const side of [0,n]){
      const A=rings[j-1][side],B=rings[j][side];
      const under=p=>[p[0],min(y-.52+slope(p[0],p[2]),floor-.5),p[2]];
      m.face(under(A),under(B),B,A,0xded6bf,court,patch(marble));
      if(m.near)m.beam(A,B,.143,stone);
    }
    const z0=rings[0][0][2];
    const a=rings[lintel][0],b=rings[lintel][n];
    const top=part?y+2.94:min(y+2.854,a[1]-.066,b[1]-.066);
    m.face([-cut,top,end],[cut,top,end],a,b,base,court,patch(marble));
    if(part){
      for(let i=0;i<n;i++){
        const strips=[rings[0][i],rings[0][i+1],rings[lintel][i+1],rings[lintel][i]];
        m.block(strips.map(([x,,z])=>[x,z]),top+.674);
      }
      chamber(m,floor,end,z0);
    }else{
      const foot=y+.109+slope(0,z0);
      m.block(rings[0].map(([x,,z])=>[x,z]),y+h);
      const A=[-cut,foot,z0],B=[cut,foot,z0],C=[cut,top,end],D=[-cut,top,end];
      m.face(A,B,C,D,0xe6e9e8,court,patch(marble));
      m.face([-cut,y-.69,end],[cut,y-.69,end],C,D,0x615f56);
      if(m.near){
        m.beam(A,B,.202,0x8e9290);
        m.beam(C,D,.214,0xf0eee6);
        for(const f of [0,.5,1])m.beam(mix(A,B,f),mix(D,C,f),f===.5?.074:.148,0xa7a9a3);
        m.beam(mix(A,D,.62),mix(B,C,.62),.045,0xced0cd);
      }
    }
  });
}
function archway(m,h,z,w,top,back=false) {
  const count=m.near?17:7;
  const mid=h+1.743,r=.932,R=1.137,face=z+.044;
  const point=(rad,i,d)=>[-rad*cos(PI*i/count),mid+.822*rad*sin(PI*i/count),d];
  for(let j=0;j<count;j++){
    const a=point(r,j,face),b=point(r,j+1,face),A=point(R,j,face),B=point(R,j+1,face);
    const c=tint(0xad7e59,.881+.182*value(j,z));
    m.face(a,b,B,A,c,court,patch(bricks,.13,.175,.06,.178));
    if(!back)m.face(a,point(r,j,z-.388),point(r,j+1,z-.388),b,tint(c,.724));
    const U=point(R,j,z),V=point(R,j+1,z);
    m.face(U,V,[V[0],top,z],[U[0],top,z],0xf6dfbe,court,patch(bricks,(j%13)/14,.1,1/14,.47));
    m.face(A,B,V,U,tint(c,.779));
  }
  for(const s of both){
    const x=s*(w+R)*.5;
    const split=h+1.364;
    panel(m,x,z,w-R,h-.149,split,0xeddac8,court,bricks);
    panel(m,x,z,w-R,split,top,0xe4c9af,court,bricks);
    if(!back)m.box(s*(R+r)*.5,z-.171,R-r,.446,h-.122,mid,0xad8866);
    panel(m,s*(R+r)*.5,face+.046,R-r,h-.028,mid,0xb19474,court,bricks);
  }
}
// A single representative, entered brick-chamber display. The corbelled
// vault and pierced wall are based on interior views of the reproductions.
function chamber(m,h,Z,edge) {
  const r=1.222,D=2.047,Y=h+2.91,L=Z-D;
  const back=-1.985;
  const a=1.498;
  pave(m,-a,a,D,edge+.097,h,h,0xd5bea2,court,marble,1,1);
  m.tread(0,(D+edge+.097)*.5,a*2,edge+.097-D+.021,h);
  m.tread(0,(D+back)*.5,4.265,D-back+.012,h);
  for(const s of both){
    m.rect(s*(r+.107),D+L/2,.214,L+.333,Y);
    m.rect(s*1.57,(Z+edge)/2,.267,edge-Z+.19,Y);
    m.rect(s*2.26,.035,.254,4.303,Y+.454);
    m.rect(s*1.538,D-.172,1.205,.417,Y);
  }
  m.rect(0,back-.121,4.62,.265,Y+.206);
  m.rect(0,(Z+back)*.5,4.624,Z-back,h+5.422,h+2.294);
  m.box(0,Z+.051,2.991,.388,Y-.104,Y+.119,rail);
  for(const s of both){
    m.box(s*1.36,Z+.123,.273,.344,h-.135,Y,stone);
    m.beam([s*1.46,h+.037,edge],[s*1.46,Y,Z+.165],.113,0xa6a298);
    const x=s*r;
    for(let j=0;j<2;j++){
      const a=h-.079+j*1.168,b=a+1.168;
      m.face([x,a,Z],[x,a,D],[x,b,D],[x,b,Z],0xeeceac,court,patch(bricks));
    }
  }
  if(!m.near){
    m.box(0,.02,4.23,4.08,h-.083,Y,0x734a33);
    m.box(0,D+.099,2.526,.305,h-.015,h+2.751,0x543827);
    return;
  }
  // Alternating headers, stretchers and narrow beds on a curved intrados.
  const p=(j,z)=>[-r*cos(PI*j/13),h+2.251+.551*sin(PI*j/13),z];
  for(let j=0;j<13;j++){
    const color=tint(0xe3c7a9,.877+.126*value(41,j));
    m.face(p(j,Z),p(j,D),p(j+1,D),p(j+1,Z),color,court,patch(bricks,0,(j%9)/10,1,.092));
    m.face(p(j,Z),p(j+1,Z),[p(j+1,Z)[0],Y,Z],[p(j,Z)[0],Y,Z],0xc1b299);
  }
  for(const s of both){
    for(let j=0;j<5;j++){
      const z=D+(j+.5)*L/5;
      m.box(s*(r-.035),z,.076,.107,h+.015,h+2.198,0x87624b);
    }
  }
  const width=2.136;
  archway(m,h,D,width,Y);
  // Both sides of the arch must be visible while leaving the exhibit.
  m.frame(0,D-.344,PI,()=>archway(m,h,0,width,Y,true));
  for(const s of both){
    const x=s*width;
    for(let i=0;i<2;i++){
      const a=back+(D-back)*i/2,b=back+(D-back)*(i+1)/2;
      for(let j=0;j<2;j++){
        const l=h-.074+(Y-h+.074)*.5*j,t=l+(Y-h+.074)*.5;
        m.face([x,l,a],[x,l,b],[x,t,b],[x,t,a],0xf6e4ce,court,patch(bricks));
      }
    }
  }
  for(const x of [-width/2,width/2]){
    panel(m,x,back,width,h-.052,h+1.364,0xe7d1b3,court,bricks);
    panel(m,x,back,width,h+1.364,Y,0xe0c4a8,court,bricks);
  }
  for(let i=0;i<7;i++)for(let j=0;j<7;j++){
    const w=2*width/7,d=(D-back)/7,a=-width+i*w,b=back+j*d;
    pave(m,a+.012,a+w-.014,b+.013,b+d-.012,h,h,tint(0xd0ae8b,.908+.142*value(i,j)),court,marble);
  }
  pave(m,-width,width,back,D,h-.031,h-.031,0x70513b,court,marble);
  const line=(i,t)=>[width*(1-.901*t)*cos(PI*(i+.5)/2)*sqrt(2),Y+(1-(1-t)**1.843)*1.614,
    (i%4<2?D:back)*(1-.892*t)];
  for(let i=0;i<4;i++)for(let j=0;j<8;j++){
    const a=j/8,b=(j+1)/8;
    const c=tint(0xeacba9,.916+.061*value(9+i,j));
    m.face(line(i,a),line(i+1,a),line(i+1,b),line(i,b),c,court,patch(bricks,.05,(j%4)/5,.782,.132));
  }
  m.face(...span(4,j=>line(j,1)),0xe5c596,court,patch(bricks,.142,.048,.57,.491));
}
function parkMarker(m,x,z,Y) {
  m.frame(x,z,1.402,()=>{
    m.rect(0,0,1.02,.484,Y+1.645);
    m.box(0,0,1.142,.725,Y-.166,Y+.149,0xb6916d);
    const rings=[
      [.109,.419,.225,0],[.463,.402,.214,-.023],[.991,.425,.196,.013],
      [1.437,.433,.221,0],[1.572,.39,.195,.015],[1.616,.285,.142,.038]
    ].map(([h,w,d,a])=>[[-w+a,Y+h,d],[w+a,Y+h,d],[w+a,Y+h,-d],[-w+a,Y+h,-d]]);
    for(let j=1;j<rings.length;j++)for(let i=0;i<4;i++){
      const next=(i+1)%4;
      m.face(rings[j-1][i],rings[j-1][next],rings[j][next],rings[j][i],
        tint(0xc7a07c,.925+.096*value(i,j)),court,patch(marble));
    }
    m.face(...rings.at(-1),0xd1b28e);
    if(!m.near)return;
    panel(m,0,.238,.371,Y+.277,Y+1.412,0xf0e7df,court,sign);
    m.beam([-.256,Y+.301,.232],[-.233,Y+1.06,.229],.031,0x6c4937);
    m.beam([-.233,Y+1.06,.229],[-.302,Y+1.37,.229],.038,0x7c533d);
    m.beam([.292,Y+.537,.231],[.431,Y+.473,.237],.047,0x5f4232);
  });
}

// Two red arcs at the edge of the games lawn. Each access break stays
// wide enough for the path through the turf circle and the outside walk.
function theatre(m) {
  m.frame(-52.25,-93.57,0,()=>{
    const low=2.24,front=6.33,outer=8.866,rise=.177;
    const p=(a,r,y)=>[sin(a)*r,y,cos(a)*r];
    const rim=a=>outer+.095+3.42*max(0,cos(a-4.22))**3;
    const seats=(a,b,segments,deep)=>{
      const n=m.near?segments:Math.ceil(segments*.56);
      for(let i=0;i<n;i++){
        const u=DEG*(a+(b-a)*i/n),v=DEG*(a+(b-a)*(i+1)/n),mid=(u+v)/2;
        const t=(v-u)/2,bank=low+5*rise;
        const total=m.near?5:2;
        for(let j=0;j<total;j++){
          const r=front+(outer-front)*j/total,R=front+(outer-front)*(j+1)/total;
          const h=low+5*rise*j/total,H=low+5*rise*(j+1)/total;
          const hue=tint(j%2?0xb76b50:0xb66448,.959+.066*value(i,j));
          m.face(p(u,r,h),p(u,r,H),p(v,r,H),p(v,r,h),tint(hue,.82));
          const hem=m.near&&deep?r+.062:r;
          m.face(p(u,R,H),p(v,R,H),p(v,hem,H),p(u,hem,H),hue);
          if(m.near){
            m.frame(0,0,-mid,()=>m.tread(0,(r+R)*.5*cos(t),2*R*sin(t)+.03,(R-r)*cos(t)+.021,H));
            if(deep)m.face(p(u,hem,H),p(v,hem,H),p(v,r,H),p(u,r,H),0xd49079);
          }
          if(i===0||i===n-1){
            const a=i===0?u:v;
            m.face(p(a,r,2.019),p(a,R,2.019),p(a,R,H),p(a,r,H),tint(hue,.834));
          }
        }
        const A=deep?rim(u):outer+.129,B=deep?rim(v):outer+.129;
        const edge=[p(u,A,bank),p(v,B,bank),p(v,outer,bank),p(u,outer,bank)];
        m.face(...edge,0xab5a48);
        m.face(p(u,A,1.88),p(v,B,1.88),edge[1],edge[0],0x8a4a3c);
        if(i===0)m.face(p(u,A,1.88),edge[0],edge[3],p(u,outer,1.88),0x8b483a);
        if(i===n-1)m.face(p(v,B,1.88),edge[1],edge[2],p(v,outer,1.88),0x894635);
        m.block(edge.map(([x,,z])=>[x,z]),bank+.229);
        if(deep&&m.near){
          const u0=mix(edge[0],edge[1],.032),u1=mix(edge[0],edge[1],.968);
          const len=hypot(u1[0]-u0[0],u1[2]-u0[2]);
          const count=max(2,round(len/.717));
          for(let j=0;j<count;j++){
            const p=mix(u0,u1,(j+.5)/count);
            m.frame(p[0],p[2],Math.atan2(u1[2]-u0[2],u1[0]-u0[0]),()=>{
              m.box(0,0,len/count-.067,.294,bank-.07,bank+.22,tint(0xb16d53,.851+.149*value(j,i)));
            });
          }
        }
      }
    };
    seats(3.5,108.12,8,false);
    seats(134.82,336.84,15,true);
    const sides=m.near?42:18;
    m.tread(0,0,12.68,12.68,low);
    for(let i=0;i<sides;i++){
      const u=TAU*i/sides,v=TAU*(i+1)/sides;
      m.turf(()=>{
        const r=5.367;
        m.tri([0,low,0],p(u,r,low),p(v,r,low),0x6b9448,court,[uv(grass,.5,.5),
          uv(grass,.5+.489*sin(u),.5+.49*cos(u)),uv(grass,.5+.489*sin(v),.5+.49*cos(v))]);
      });
      m.face(p(u,front+.012,low),p(v,front+.012,low),p(v,5.367,low),p(u,5.367,low),
        tint(0xe2dac8,.934+.062*value(i,63)),court,patch(marble));
      m.face(p(u,front,1.959),p(v,front,1.959),p(v,front,low),p(u,front,low),stone);
    }
  });
  for(const [x,z,y,h,seed] of [[-64,-81,2.1,4.6,129],[-69,-86,2.05,5.8,138],[-47,-105,2.1,6.73,149],[-34,-103,2.11,4.87,127],[-26,-54,.9,5.64,114]]){
    tree(m,x,y,z,h,seed);
  }
}

export function rakrang(m) {
  theatre(m);
  museum(m);
  lawns(m);
  pavement(m);
  exhibits.forEach((row,i)=>display(m,row,i));
  parkMarker(m,11.77,-54.61,2.218);
  let seed=27;
  for(const [x,z,y,h,pine] of [
    [12.9,-57.68,2.3,5.47,true],[17.8,-47.97,2.29,4.872,true],
    [23.31,-62.16,2.4,6.244,false],[34.6,-29.79,1.02,7.406,false],
    [51.7,-33.8,2.24,5.871,true],[62.25,-9,2.32,5.476,false],
    [99.6,-134.39,4.67,6.611,false]
  ])tree(m,x,y,z,h,seed++,pine);
}
