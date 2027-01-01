// Junghung Temple, Nunghan Fortress and the south gate of Kapsan.
// Dimensions in metres. The ridgeline, hidden sides and paths are estimates.
import {PI, TAU, sin, cos, abs, min, max, hypot, mix, tint} from './model-kit.mjs';

const both=[-1,1], white=0xfffefb;
const ink=0x272425,red=0x88352b,pine=0x305844,cream=0xe8d6b1,tile=0x555550;
const uv=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
const cut=(i,x,y,u,v)=>[i,[uv(x,v),uv(u,v),uv(u,y),uv(x,y)]];
const mask=(...a)=>cut(13,...a),stone=(...a)=>cut(14,...a),tower=(...a)=>cut(15,...a);
const wreath=mask(4,4,151,42),links=mask(158,4,252,42);
const trim=mask(4,49,147,81),bands=mask(153,49,252,81),petal=mask(4,87,123,138);
const roundel=mask(130,93,169,132),wing=mask(176,87,252,138);
const lattice=mask(5,145,48,251),door=mask(55,145,104,251),heart=mask(110,145,152,251);
const dragon=mask(158,145,252,196),bud=mask(158,202,252,251);
const shale=stone(4,4,145,111),quartz=stone(151,4,252,111);
const turf=stone(4,117,115,179),sand=stone(121,117,180,179),bark=stone(187,118,251,178);
const blocks=stone(4,185,135,252),lime=stone(141,185,252,252);
const board=tower(149,4,252,46),diagonal=tower(149,52,252,105);
const lotus=tower(4,112,137,151),streak=tower(143,112,252,151);
const timber=tower(4,157,88,251),boards=tower(94,157,158,251),fierce=tower(164,156,252,252);
const turn=([id,a])=>[id,[a[1],a[0],a[3],a[2]]];
const spin=([id,a])=>[id,[a[3],a[0],a[1],a[2]]];
const soft=k=>sin(12.61*k+5.28*cos(k*9.3));
const shift=([x,y,z],a,b,d)=>[x+a,y+b,z+d];
const lift=([x,y,z],h)=>[x,y+h,z];
const line=(a,b,n,f)=>{for(let j=0;j<n;j++)f(a+(b-a)*j/n,a+(b-a)*(j+1)/n,j)};
const face=(m,a,b,c,d,col,skin)=>skin?m.face(a,b,c,d,col,...skin):m.face(a,b,c,d,col);
function panel(m,x,z,w,b,t,col,skin) {
  const l=x-w/2,r=x+w/2;
  face(m,[l,b,z],[r,b,z],[r,t,z],[l,t,z],col,skin);
}
function floor(m,x,z,w,d,y,col,skin) {
  const l=x-w/2,r=x+w/2,a=z-d/2,b=z+d/2;
  face(m,[l,y,b],[r,y,b],[r,y,a],[l,y,a],col,skin);
}
function slab(m,x,z,w,d,b,t,col,skin,top,cover,base) {
  const a=x-w/2,e=x+w/2,f=z+d/2,g=z-d/2;
  const rim=[[a,b,f],[e,b,f],[e,b,g],[a,b,g]];
  const cap=rim.map(([u,,v])=>[u,t,v]);
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    face(m,rim[i],rim[j],cap[j],cap[i],tint(col,[1,.91,.85,.95][i]),skin);
  }
  if(top)face(m,...cap,top,cover);
  if(base)m.face(...rim.reverse(),base);
}
function rough(m,x,z,w,d,b,h,col,k,detail=m.near) {
  const n=detail?7:4;
  const rim=(i,r,rate)=>{
    const a=TAU*i/n+k;
    const f=r*(1+.158*soft(k+2.4*i));
    return [x+.5*w*cos(a)*f,b+h*rate,z+.5*d*sin(a)*f];
  };
  const apex=[x-.122*w*soft(k+.87),b+h,z+.101*d*soft(k+1.3)];
  const foot=i=>rim(i,.889,-.25);
  const belly=i=>rim(i,1,.41+.142*soft(i+k));
  const shoulder=i=>rim(i,.746,.81+.087*soft(i+k*2));
  for(let j=0;j<n;j++){
    const i=(j+1)%n,a=foot(j),e=foot(i),u=belly(j),v=belly(i);
    const side=tint(col,.835+.13*soft(3*j+k));
    face(m,a,e,v,u,side,detail?quartz:null);
    if(detail){
      const p=shoulder(j),q=shoulder(i);
      face(m,u,v,q,p,tint(col,.92+.099*soft(j+k)),quartz);
      m.tri(p,q,apex,tint(col,1+.114*soft(j-k)),...quartz);
    } else m.tri(u,v,apex,tint(col,1.073));
  }
}
// Clusters sit below the sightline and leave a dormant centre in winter.
function plant(m,x,z,b,w,h,k,col,flower=false) {
  const n=m.near?6:4;
  const tuft=(x,z,r,height,phase)=>{
    const edge=j=>{
      const t=j*TAU/n+phase;
      return [x+r*cos(t),b+height*(.313+.171*soft(k+j)),z+r*sin(t)];
    };
    const high=[x+r*.146,b+height,z+r*.101];
    const low=[x,b-.047,z];
    for(let j=0;j<n;j++){
      const a=edge(j),c=edge((j+1)%n);
      m.tri(a,c,high,tint(col,.927+.174*soft(phase+3*j)));
      if(m.near)m.tri(c,a,low,tint(col,.73));
      if(m.near&&flower&&(j+k)%3<1){
        const p=shift(mix(a,high,.686),.039*cos(j*TAU/n+phase),.03,.039*sin(j*TAU/n+phase));
        const v=.056+.017*soft(j+k);
        m.tri(shift(p,-v,0,-v),shift(p,v,0,v),shift(p,.012,.084,-.01),k%2?0xe5c969:0xdf6450);
        m.tri(shift(p,0,0,-v),shift(p,-v,v,v),shift(p,v,v*.51,v),k%2?0xe9e5b6:0xcd3938);
      }
    }
  };
  m.foliage(()=>{
    if(!m.near){tuft(x,z,w*.5,h,k);return;}
    tuft(x,z,w*.371,h,k);
    for(const s of both)tuft(x+s*w*.277,z+s*.113*w,w*.233,h*(.619+s*.134),k+4*s);
  });
  if(m.near&&h>.53)m.beam([x,b-.23,z],[x,b+h*.693,z+.04],.046,0x64533a,3);
}
// Keep winter wood and evergreen needles when the broad leaves fall.
function crown(m,x,z,b,h,w,k,col,pine=false,full=true) {
  const move=([a,u,v],dx,dy,dz)=>[a+dx,u+dy,v+dz];
  const foot=[x,b-.292,z],joint=[x+.024*h*soft(k),b+h*.414,z+.022*h*soft(k+.6)];
  const tip=move(joint,.095*w*soft(k-1),h*(pine?.487:.321),.087*w*soft(k-3));
  const leaves=f=>pine?f():m.foliage(f);
  if(m.near)m.rect(x,z,max(.17,h*.044),max(.17,h*.044),b+h*.664);
  const tuft=(p,w,t,y,s)=>{
    const n=full&&m.near?6:4;
    const rim=Array.from({length:n},(_,i)=>{
      const r=w*(.97+.172*soft(i+s)),a=TAU*i/n+s;
      return move(p,r*cos(a),t*.216*soft(i*7+s),r*sin(a));
    });
    const top=move(p,w*.086,t,-w*.082),low=lift(p,-t*.721);
    for(let i=0;i<n;i++){
      const a=rim[i],q=rim[(i+1)%n];
      m.tri(a,q,top,tint(y,1.13+.126*soft(i+s)));
      m.tri(q,a,low,tint(y,.78+.146*soft(3*i+s)));
    }
  };
  if(!m.near){
    // Two crossing wedges for the trunk preserve both side views.
    m.tri(move(foot,-h*.032,0,0),move(foot,h*.032,0,0),tip,0x51432d);
    m.tri(move(foot,0,0,-h*.032),move(foot,0,0,h*.032),tip,0x59462e);
    leaves(()=>{
      if(!full){
        // Reuse the short, offset crown envelope on the distant slope.
        tuft(lift(tip,pine?-.21*h:0),w,pine?.332*h:.272*h,col,k);
        for(const s of both){
          const d=k+2.411*s;
          const end=move(tip,.579*w*sin(d),(-.187+.085*s)*h,.649*w*cos(d));
          tuft(end,w*(pine?.578:.666),h*.169,tint(col,.971+.132*s),k+s);
        }
        return;
      }
      const n=6;
      const at=t=>mix(joint,tip,t);
      const head=lift(tip,h*(pine?.132:.228)),butt=lift(joint,h*(pine?-.038:.012));
      const ring=(j,upper)=>{
        const a=j*TAU/n+k;
        const r=w*(upper?(pine?.802:1.165):1.246)*(1+.122*soft(j%n+k));
        return move(at(upper?.839:.234),r*cos(a),.04*h*soft(k+3*(j%n)),r*sin(a));
      };
      for(let j=0;j<n;j++){
        const a=ring(j,false),c=ring(j+1,false),u=ring(j,true),v=ring(j+1,true);
        m.tri(u,v,head,tint(col,1.115+.073*soft(j)));
        m.face(a,c,v,u,tint(col,.979+.122*soft(j+k)));
        m.tri(c,a,butt,tint(col,.771));
      }
    });
    return;
  }
  if(!full){
    m.beam(foot,tip,.048*h,0x55442d,3);
    leaves(()=>tuft(lift(tip,pine?-.21*h:0),w,pine?.332*h:.272*h,col,k));
    if(m.near)for(const s of both){
      const d=k+2.411*s;
      const end=move(tip,.579*w*sin(d),(-.187+.085*s)*h,.649*w*cos(d));
      m.beam(mix(foot,tip,.517),end,.021*h,0x65503c,3);
      leaves(()=>tuft(end,w*(pine?.578:.666),h*.169,tint(col,.971+.132*s),k+s));
    }
    return;
  }
  m.beam(foot,joint,.046*h,0x564733,5);
  m.beam(joint,tip,.032*h,0x625039);
  const n=pine?14:7;
  for(let j=0;j<n;j++){
    const t=j/n,a=j*2.44+k,q=mix(joint,tip,t*.97);
    const r=w*(.727+.226*sin(j+k))*(1-t*(pine?.63:.22));
    const end=move(q,r*cos(a),h*(pine?.048:.128),r*sin(a));
    const crook=move(mix(q,end,.46),-.053*w*sin(a),-h*.066,.048*w*cos(a));
    m.beam(q,crook,max(.039,h*.022),0x564432,3);
    m.beam(crook,end,max(.037,h*.015),0x58442e,3);
    const hue=tint(col,.91+t*.245+.089*soft(k+j));
    leaves(()=>{
      tuft(end,w*(pine?.6:.69)*(1-t*.32),h*(pine?.108:.154),hue,k+j);
      if(j%2)tuft(move(end,-w*.32*sin(a),-.041*h,w*.32*cos(a)),w*.415,h*(pine?.069:.108),tint(hue,.94),k+j+.6);
    });
  }
  leaves(()=>tuft(tip,w*(pine?.34:.68),h*(pine?.136:.239),tint(col,1.12),k+84));
}

// Each side, gable, corner beam and row of clay tiles shares the same
// curved hip. The short lower skirt at Kapsan stops at the upper storey.
function canopy(m,w,d,eave,rise,lip,hip,kind) {
  const near=m.near,skirt=kind==='skirt',hall=kind==='hall',porch=kind==='porch';
  const x=w/2,z=d/2,breakAt=skirt?1:hip?.57:0;
  const bands=near?(porch?[0,.48,1]:skirt?[0,.54,1]:[0,.268,breakAt,.79,1]):skirt?[0,1]:porch?[0,1]:[0,breakAt,1];
  const rim=hall?0x947f63:porch?0x898783:0xe6dabe;
  const beam=porch?0x62412f:hall?0x7e362f:0x87352b;
  const thick=porch?.159:hall?.211:.25;
  const fall=t=>rise*t*(.526+.474*t);
  const shoulder=t=>x-(hip?min(1,t/breakAt)*hip:0);
  const bend=(u,v)=>lip*u*u*u*u*(1-v*(skirt?1:.685));
  const reach=t=>z-(skirt?z-2.18:z)*t;
  const p=(u,t,f)=>[shoulder(t)*u,eave+fall(t)+bend(u,t),f*reach(t)];
  const edge=(u,t,f)=>[f*shoulder(t),eave+fall(t)+bend(1,t)-lip*(1-u**4)*(1-t/breakAt),u*reach(t)];
  const point=(side,u,t,f)=>side?edge(u,t,f):p(u,t,f);
  const field=(side,u,v,t,s)=>{
    const pos=(q,h)=>point(side,q,h,s);
    const a=pos(u,t),b=pos(v,t),depth=bands[bands.indexOf(t)+1];
    const r=pos(u,depth),q=pos(v,depth);
    const span=hypot(a[0]-b[0],a[2]-b[2]);
    const n=min(10,max(1,Math.round(span/(hall?.27:.314))));
    const rows=min(10,max(1,Math.round(hypot(a[0]-r[0],a[2]-r[2])/.237)));
    const col=tint(0xf8f5e9,.958+.041*soft(11*u+2*t+side));
    if(near)m.face(a,b,q,r,col,...tower(3.42,3.52,3+14*n,3+rows*10.28));
    else m.face(a,b,q,r,tile);
    const back=pt=>lift(pt,-thick);
    if(near&&t<.53){
      const ink=porch?timber:hall?trim:lotus;
      m.face(back(a),back(b),back(q),back(r),hall?0xabb7a5:0xbaa58f,...ink);
    }
    if(t!==0)return;
    const push=(v,h,off)=>side?shift(v,s*off,h,0):shift(v,0,h,s*off);
    face(m,back(a),back(b),b,a,near?0xc8afa0:0x544d40,near?(porch?timber:trim):null);
    if(!near)return;
    for(let i=0;i<n;i++){
      const l=u+(v-u)*i/n,r=u+(v-u)*(i+1)/n;
      const mid=l+(r-l)*.783;
      const tip=pos(mid,0);
      const go=(ratio,h,off)=>push(pos(l+(r-l)*ratio,0),h,off);
      const col=tint(hall?0xaea58f:0x87918b,.93+.11*soft(tip[0]+tip[2]));
      const front=go(.78,.078,.078),left=go(.476,-.016,.072),right=go(1,-.016,.078),low=go(.78,-.103,.079);
      // Roll, cap and joining pan. Two facets still catch side light.
      const q=push(pos(mid,depth*.649),.035,0);
      m.face(left,front,right,low,col);
      m.tri(left,front,q,tint(col,.756));
      m.tri(front,right,q,tint(col,.561));
      const a=go(.013,-.034,.022),b=go(.263,-.109,.033),c=go(.47,-.034,.022);
      m.face(a,b,lift(b,-.043),lift(a,-.041),col);
      m.face(b,c,lift(c,-.041),lift(b,-.043),tint(col,.819));
      if(porch)continue;
      const aa=go(.09,-thick-.107,-.044),bb=go(.63,-thick-.107,-.044);
      const tc=min(.478,1.154/z),tl=thick+.171;
      const l2=lift(pos(l+(r-l)*.09,tc),-tl);
      const r2=lift(pos(l+(r-l)*.63,tc),-tl);
      const endA=lift(aa,.127),endB=lift(bb,.127);
      m.face(aa,bb,endB,endA,white,...roundel);
      m.face(aa,bb,r2,l2,0xeed7cb,...spin(petal));
      m.face(endA,aa,l2,lift(l2,.137),0x8b452d);
      m.face(bb,endB,lift(r2,.137),r2,0x974434);
      if(i%2===0){
        const e=go(.783,-thick-.18,-.413),f=lift(pos(mid,min(.68,1.98/z)),-thick-.217);
        m.beam(e,f,.144,beam);
        const panel=(t,y)=>side?shift(e,.026*s,y,t):shift(e,t,y,.026*s);
        m.face(panel(-.073,-.071),panel(.073,-.071),panel(.073,.071),panel(-.073,.071),white,...roundel);
      }
    }
    if(porch)return;
    const u0=push(a,-thick-.093,-.421),v0=push(b,-thick-.093,-.421);
    m.face(u0,v0,lift(v0,.183),lift(u0,.183),white,...trim);
  };
  for(const s of both){
    const nx=near?porch?2:hall?8:10:4,nz=near?hall?6:8:4;
    for(const side of [false,true]){
      if(side&&!hip)continue;
      for(let l=0;l<bands.length-1;l++){
        if(side&&bands[l]>=breakAt)break;
        line(-1,1,side?nz:nx,(a,b)=>field(side,a,b,bands[l],s));
      }
    }
    if(!skirt){
      const outer=p(s,breakAt,1),inner=p(s,breakAt,-1);
      const middle=[outer[0],outer[1],0];
      m.face(lift(inner,-thick),lift(outer,-thick),outer,inner,beam);
      if(near&&!porch)m.beam(shift(outer,.039*s,-.196,0),shift(inner,.039*s,-.196,0),.183,beam);
      for(const f of both){
        for(let j=bands.indexOf(breakAt);j<bands.length-1;j++){
          const a=p(s,bands[j],f),b=p(s,bands[j+1],f);
          if(near)m.tri(a,b,middle,0xd59878,...boards);
          else m.tri(a,b,middle,beam);
          if(near)m.beam(shift(a,s*.059,-.108,0),shift(b,s*.059,-.108,0),porch?.113:.194,beam);
          if(near)m.beam(lift(a,.063),lift(b,.063),porch?.142:.213,rim);
        }
        if(near&&!porch){
          for(let i=1;i<=6;i++){
            const t=breakAt+(1-breakAt)*i/7,q=p(s,t,f);
            const u=shift(q,.028*s,0,0);
            if(u[1]-middle[1]>.205)m.beam([u[0],middle[1]-.048,u[2]],lift(u,-.106),.088,0xcec097);
          }
        }
      }
    }
    if(!hip)continue;
    for(const f of both){
      for(let j=0;j<bands.indexOf(breakAt);j++){
        const a=p(s,bands[j],f),b=p(s,bands[j+1],f);
        if(near){
          m.beam(lift(a,-thick-.187),lift(b,-thick-.18),.243,beam);
          const band=(q,i,t)=>shift(q,s*t,.066+i,-f*t);
          m.face(band(a,0,.138),band(b,0,.138),band(b,.178,.102),band(a,.178,.102),rim);
          m.face(band(b,0,-.138),band(a,0,-.138),band(a,.178,-.102),band(b,.178,-.102),tint(rim,.902));
          m.face(band(a,.178,.102),band(b,.178,.102),band(b,.178,-.102),band(a,.178,-.102),tint(rim,.819));
        }
        if(near||!j)m.beam(lift(a,.04),lift(b,.04),near?.224:.313,rim);
      }
      if(near){
        const c=p(s,0,f),q=shift(c,.07*s,.328,.073*f);
        m.beam(lift(c,-.074),q,.144,rim);
        m.disc(q[0],q[2],.087,q[1]-.043,q[1]+.039,0x524d45,6);
      }
    }
  }
  if(skirt)return;
  line(-1,1,near?8:2,(a,b)=>{
    const x=p(a,1,1),z=p(b,1,1),h=porch?.129:hall?.246:.342;
    if(!near){m.beam(lift(x,.075),lift(z,.075),h,rim);return;}
    for(const s of both){
      const q=(p,v)=>shift(p,0,h*v,s*h*(.54-.154*v));
      m.face(q(x,-.227),q(z,-.227),q(z,1),q(x,1),rim);
    }
    m.beam(lift(x,h),lift(z,h),porch?.122:.169,hall?0x756c5f:0x746d5c);
    if(!porch&&(a===-1||b===1)){
      const f=a<0?-1:1,pt=f<0?x:z;
      m.beam(lift(pt,.017),shift(pt,.091*f,h+.183,0),.196,rim);
    }
  });
}

// Slightly swollen red columns with individual stone shoes.
function column(m,x,z,y,t,r,stand=true) {
  if(!m.near){
    const q=r*1.76;
    m.box(x,z,q,q,y,t,red);return;
  }
  const d=t-y,foot=stand?.104:.038;
  if(stand)m.ring(x,z,r*1.36,r*1.36,y-.014,r*1.27,r*1.27,y+foot,0x968e7e,9,0xbeb7a3);
  const levels=[[foot,1.002],[d*.32,1.093],[d*.768,.982],[d,.937]];
  for(let i=1;i<levels.length;i++){
    const [b,u]=levels[i-1],[h,v]=levels[i];
    m.ring(x,z,r*u,r*u,y+b,r*v,r*v,y+h,tint(0x8c3429,.81+.081*i),10,null);
  }
  m.box(x,z,r*2.22,r*2.22,t-.054,t+.032,0x642c24);
}

// A salmi arm has a raised tip with pale sides and a recessed vermilion
// centre. Its curved silhouette is visible both head on and from the side.
function arm(m,x,z,b,length,w,style) {
  const rich=style==='corner',hall=style!=='gate';
  const a=[z,z+length*.48,z+length*.752,z+length*.906,z+length];
  const h=hall?.183:.216;
  const lo=[b,b+.005,b-.046,b+.022,b+.139],hi=[b+h,b+h,b+h-.045,b+h+.019,b+.253];
  const n=rich?5:3,levels=rich?[0,1,2,3,4]:[0,2,4];
  for(let i=1;i<n;i++){
    const j=levels[i-1],k=levels[i];
    const q=(s,j,h)=>[x+s*w*.5,h,a[j]];
    for(const s of both)m.face(q(s,j,lo[j]),q(s,k,lo[k]),q(s,k,hi[k]),q(s,j,hi[j]),white,...wing);
    const lowColor=hall?cream:0xc38859;
    m.face(q(-1,j,lo[j]),q(1,j,lo[j]),q(1,k,lo[k]),q(-1,k,lo[k]),lowColor);
    m.face(q(1,j,hi[j]),q(-1,j,hi[j]),q(-1,k,hi[k]),q(1,k,hi[k]),pine);
    const mid=j=>[x,lo[j]-.037,a[j]];
    for(const s of both)m.face(q(s*.614,j,lo[j]-.017),q(s*.614,k,lo[k]-.017),mid(k),mid(j),0xb03728);
  }
  panel(m,x,a[4],w,lo[4],hi[4],hall?0xe9c190:0x7c573d);
  panel(m,x,a[4]+.023,w*.662,lo[4]-.012,hi[4]-.017,0xc5382a);
}

// The temple has three successive arms, with a fourth on the corners.
// Kapsan has the shorter paired projections and lotus infill.
function brackets(m,x,z,b,length,style,faceFull=true) {
  const gate=style==='gate',rich=style==='corner',n=rich?4:gate?2:3;
  const y=b+(rich?.071:0);
  const foot=rich?.462:gate?.427:.274;
  if(!m.near)return;
  slab(m,x,z,foot,.347,y-.14,y+.111,white,links,0x51593d,null,0x7c4536);
  for(let i=0;i<n;i++){
    const height=y+(gate?.26:.18)*i+.051,span=length*(1-(n-i-1)*(gate?.335:.218));
    const u=z+span*.596;
    if(faceFull)arm(m,x,z,height,span,(gate?.153:.113)+.043*i,style);
    else {
      const pt=[x,height+.042,z],q=[x,height+.115,z+span];
      m.beam(pt,q,.148,pine);panel(m,x,q[2]+.063,.16,q[1]-.087,q[1]+.102,0xe6bd83);
    }
    if(i===0&&!faceFull)continue;
    const size=foot+.162+.047*i;
    const a=height+.073;
    slab(m,x,u,size,.205,a,a+.108,white,gate?streak:bands,pine,null,0x936a4c);
    if(faceFull)for(const side of both){
      const tx=x+side*(size*.5-.098);
      m.box(tx,u,.111,.151,a+.119,a+.168,pine);
      panel(m,tx,u+.101,.123,a+.108,a+.18,white,links);
    }
  }
  const top=y+(gate?.26:.18)*n+.123;
  slab(m,x,z+length*.903,gate?.707:.619,.23,top,top+.099,white,gate?lotus:trim,pine,null,red);
  if(gate&&faceFull){
    panel(m,x,z+length+.064,.278,top-.224,top+.045,white,fierce);
  }
}

// The small light openings in the upper band alternate with painted flames.
function upperBand(m,x,z,w,b,gate) {
  const center=w*.5;
  const pier=(y,u,h,d,skin,col=white)=>slab(m,x,z+y,w,d,b+u,b+u+h,col,skin,pine,null,0x63382b);
  if(!m.near){m.box(x,z,w,.215,b,b+(gate?.806:1.013),pine);return;}
  pier(0,0,.237,.246,gate?lotus:wreath);
  pier(.021,.246,.094,.229,gate?streak:links);
  if(gate){
    pier(-.093,.344,.321,.115,diagonal,0x939580);
    pier(.038,.673,.167,.253,trim);
    if(w>2)for(const s of both){
      const u=x+s*center*.521,y=b+.387;
      panel(m,u,z+.063,.534,y,y+.392,0xfefbf0,lotus);
    }
    return;
  }
  m.box(x,z-.061,w-.018,.085,b+.349,b+1.018,0x3e7459);
  const bays=Math.max(2,Math.round(w/.896));
  line(x-center,x+center,bays,(l,r,i)=>{
    const u=(l+r)*.5,a=.194,y=b+.357;
    const skin=i%2===0?bud:null;
    const top=[u,y+.411,z+.062];
    const left=[u-a,y,z+.062],right=[u+a,y,z+.062];
    if(skin)m.tri(left,right,top,white,skin[0],[skin[1][0],skin[1][1],uv(205,203)]);
    else m.tri(left,right,top,0x18221e);
    for(const p of [left,right])m.beam(p,top,.038,0xe1c791);
    panel(m,u,z+.08,.497,y+.475,y+.692,white,i?dragon:turn(dragon));
  });
  pier(-.038,.963,.142,.307,trim);
}

// The crossed outer stack is narrower than the central corner timber.
// Its projecting leaves are not flat repeats of a beam texture.
function petals(m) {
  for(const s of both){
    for(let i=0;i<4;i++){
      const x=.114+i*.016,z=.47+.273*i,y=3.426+.241*i;
      const w=.741+.13*i;
      const p=(a,h,d=0)=>[s*(x+w*a),y+h,z+.183*a+d];
      const seq=[[0,.032],[.29,-.011],[.47,-.09],[.69,-.084],[.865,.066],[1,.155]];
      for(let j=1;j<seq.length;j++){
        const a=seq[j-1],b=seq[j],u=p(...a),v=p(...b),w=p(...a,-.114),q=p(...b,-.114);
        const A=lift(u,j===1?.266:.198),B=lift(v,j===seq.length-1?.081:.197);
        m.face(u,v,B,A,white,...wing);
        m.face(u,w,q,v,0x336749);
        m.face(A,B,shift(B,0,0,-.114),shift(A,0,0,-.114),0x284f35);
        const j1=h=>shift(u,0,h,.019),j2=h=>shift(v,0,h,.019);
        m.face(j1(-.008),j2(-.008),j2(.061),j1(.061),cream);
        m.face(shift(u,0,.016,.042),shift(v,0,.016,.042),shift(v,0,.047,.042),shift(u,0,.047,.042),0xb64232);
      }
    }
  }
}

// Broad unlettered doors and exposed joists. The three forward bays span
// 6.45 m between post centres. The depth and side returns are inferred.
function doors(m,w,n,front) {
  if(!m.near){
    panel(m,0,.04,w,1.095,2.918,front?0xd4d8bc:0xb4b098,front?lattice:boards);
    return;
  }
  const l=w*.5-.113,stain=0x2b553d;
  m.box(0,.006,2*l,.082,1.111,2.963,0x182d22);
  if(!front){
    slab(m,0,.112,2*l-.043,.064,1.146,2.91,0xb5c0a5,boards);
    panel(m,0,.167,2*l-.17,1.632,2.617,0xe6d6bc,door);
    for(const x of [-l+.067,l-.067])m.box(x,.172,.11,.103,1.129,2.916,0x613326);
    for(const y of [1.52,2.687])m.box(0,.17,l*2-.078,.105,y,y+.087,0x803525);
    return;
  }
  for(const s of both)m.box(s*(l-.061),.146,.06,.104,1.116,2.851,0xe6e4d7);
  m.box(0,.179,l*2-.074,.105,2.868,2.923,0xf6efe0);
  line(-l+.09,l-.09,n,(a,b,j)=>{
    const x=(a+b)/2,w=b-a-.012,z=.143+.011*(j%2);
    slab(m,x,z,w,.069,1.109,2.864,0x294c3a,null,0x41604b);
    const outer=z+.055;
    panel(m,x,outer,w-.093,1.365,2.652,white,lattice);
    for(const s of both)m.box(x+s*(w*.5-.037),outer+.013,.047,.065,1.133,2.833,stain);
    for(const y of [1.348,1.893,2.171,2.63])m.box(x,outer+.031,w-.078,.067,y,y+.046,stain);
    panel(m,x,outer+.003,w-.129,1.165,1.312,0xb0b69f,door);
    panel(m,x,outer+.01,w-.119,2.711,2.806,0x98bba4,links);
    if(j===0){
      m.box(b-.113,outer+.053,.067,.033,1.767,1.843,0x8d7149);
      m.disc(b-.113,outer+.087,.027,1.772,1.837,0x775032,5);
    }
  });
}

function geungnak(m){
  const deck=1.076,cap=2.927;
  const grid=[-3.225,-1.329,1.329,3.225],depth=[-2.29,-.801,.801,2.29];
  const pineBeam=0x335240;
  slab(m,-.309,.171,7.651,6.275,.901,deck,0x765539,timber,0xd2bca3,timber,0x462822);
  m.tread(-.309,.171,7.651,6.275,deck);
  m.rect(0,0,6.657,4.913,5.68);
  if(m.near){
    for(const x of [-4.044,...grid,3.383]){
      for(const z of [-2.762,.014,2.884]){
        m.box(x,z,.164,.168,.629,.95,0x472d25);
        slab(m,x,z,.241,.244,.584,.693,white,quartz,0xa68869);
      }
      m.box(x,.219,.166,6.21,.8,.935,0x553631);
    }
    panel(m,-.311,3.339,7.559,.938,1.054,0xd8c9ae,timber);
    for(const z of [-2.74,2.95])m.box(-.311,z,7.557,.116,.719,.834,0x43322a);
    m.box(0,0,6.034,4.129,.959,4.711,0x2e3326);
  }
  for(const s of both){
    for(let j=0;j<4;j++){
      const x=grid[j];
      column(m,x,s*2.29,deck-.04,3.064,.169,false);
      if(j>0&&j<3)column(m,3.225*s,depth[j],deck-.041,3.052,.143,false);
    }
    // Rear and short elevations retain the same bay divisions without
    // claiming the presence of extra doorways hidden from the camera.
    for(const side of [false,true])m.frame(0,0,side?-s*PI/2:s===1?0:PI,()=>{
      const front=!side&&s===1;
      const at=side?3.225:2.29,run=side?depth:grid;
      for(let j=0;j<3;j++){
        const w=run[j+1]-run[j],x=(run[j]+run[j+1])*.5;
        m.frame(x,at-.086,0,()=>doors(m,w,j===1?3:2,front));
        upperBand(m,x,at,w-.177,cap,false);
        const n=front&&j===1?2:1;
        for(let i=0;i<n;i++){
          const u=run[j]+w*(i+1)/(n+1);
          brackets(m,u,at+.023,3.579,1.164,'hall',front||side);
        }
      }
      for(const x of run)brackets(m,x,at+(side?.072:.026),side?3.68:3.627,side?1.225:1.291,'hall',front||side);
      const w=run.at(-1)*2;
      if(m.near){
        m.box(0,at-.123,w+.014,.197,2.947,3.164,0x4c4939);
        for(const x of run){
          if(side&&abs(x)===2.29)continue;
          const span=abs(x)>1.5?.413:.289;
          slab(m,x,at+.042,span,.324,2.893,3.33,white,links,0x64332b,null,0x653626);
          m.box(x,at+.489,.249,1.284,4.153,4.372,0x496650);
        }
        const beam=w+1.94;
        slab(m,0,at+.94,beam,.352,4.214,4.542,white,trim,0x886d4e,null,0x5b674e);
        m.box(0,at+1.238,beam+.514,.165,4.411,4.929,pineBeam);
        line(-beam/2,beam/2,side?4:5,(a,b,i)=>{
          panel(m,(a+b)*.5,at+1.379,b-a,4.4,4.604,white,i%2?petal:bands);
          panel(m,(a+b)*.5,at+1.383,b-a,4.611,4.819,white,trim);
        });
      }
    });
  }
  if(m.near){
    for(const s of both)for(const q of both)m.frame(s*3.225,q*2.29,-Math.atan2(s,q),()=>{
      brackets(m,0,.217,3.627,1.986,'corner');
      petals(m);
      m.box(0,1.418,.239,2.19,4.716,5.021,0x78462e);
      panel(m,0,.412,.424,3.073,3.534,white,fierce);
    });
    // Pale angled prop visible against the right pair of screens.
    m.beam([2.541,deck,2.591],[2.955,2.073,2.427],.047,0xe1dac1);
  }else m.box(0,0,8.35,6.48,3.874,5.056,pineBeam);
  canopy(m,10.82,8.636,4.831,1.437,.681,2.416,'hall');
}

function rockGarden(m){
  // Two courses of fieldstones, a centre break and a short rise onto
  // the timber veranda. The facing stones never replace the walking top.
  const terrace=(x,z,w,d,y,b,wall,top)=>{
    slab(m,x,z,w,d,b,y,0xdacfc2,wall,top===turf?0x7d9455:white,top);
    m.tread(x,z,w,d,y);
  };
  terrace(0,.572,12.82,10.48,.164,-.178,shale,turf);
  terrace(0,.548,11.83,9.705,.32,.141,shale,turf);
  terrace(-.14,.323,10.712,9.354,.477,.292,quartz,turf);
  terrace(-.197,.128,10.091,8.928,.636,.452,shale,sand);
  // Each rise leaves a safe landing between the roof posts.
  for(let i=0;i<2;i++){
    const t=.784+.146*i,z=3.32+(1.5-i)*.434;
    slab(m,0,z,1.476-.046*i,.437+.064*i,i?.739:.414,t,white,quartz,0xb7b19d);
    m.tread(0,z,1.476-.046*i,.434,t);
  }
  if(m.near)for(const s of both){
    for(let i=0;i<13;i++){
      const x=s*(.958+.349*i);
      rough(m,x,4.591+.054*soft(x),.416,.327,.409,.266+.089*soft(6*x),0xe3e4dd,x);
      rough(m,x*1.193,5.799+.074*soft(i),.51,.394,-.034,.237+.057*soft(5*x),0xe7e6cd,-x);
      if(i%2===0)plant(m,x*1.127,5.303,.237,.937,.275+.097*soft(i+17),i+17*s,0x5c7944);
    }
    for(let i=0;i<18;i++){
      const z=-4.216+i*.483;
      rough(m,5.084*s-.193,z,.473,.52,.269,.341+.105*soft(i),0xdcd5c8,i*4.73+s);
      if(i%3===2)plant(m,5.586*s,z,.266,.844,.44,i*5+s,0x4a6b37);
    }
  }
  // The forested slope meets an unpaved clearing in front of the steps.
  const row=[[-9.9,4.575],[-7.825,5.616],[-8.56,9.921],[-6.722,12.517],[-4.985,14.552],[-2.643,16.49],[-2.216,18.329],[-2.81,20.416]];
  const right=[[8.51,4.53],[8.192,5.318],[9.018,9.931],[7.113,12.559],[8.714,14.552],[6.147,16.547],[5.93,18.36],[5.912,20.424]];
  for(let i=1;i<row.length;i++){
    const v=([x,z])=>[x,.04,z];
    const a=v(row[i-1]),b=v(right[i-1]),c=v(right[i]),d=v(row[i]);
    if(m.near){
      line(0,1,3,(p,q,j)=>m.face(mix(d,c,p),mix(d,c,q),mix(a,b,q),mix(a,b,p),tint(0xf7e7cf,.985+.021*soft(i+j)),...sand));
    }else m.face(d,c,b,a,0xb69975);
  }
}

export function samsuJunghung(m){
  rockGarden(m);
  geungnak(m);
  const pines=[
    [-16.7,-8.6,.04,10],[-14.6,-16,.38,12],[-10.9,-11.2,.01,12.63],[-7.8,-14.9,.08,10.21],
    [-3.42,-13.67,.13,12.68],[-.48,-15.69,.31,9.24],[4.28,-13.6,.13,13.42],[7.9,-14.35,.15,10.1],
    [11,-11.7,0,12.5],[16,-14.2,.07,9.75],[13.4,-6.43,.01,10.75],[-14.18,-1.21,0,7.66],
    [14.77,3.03,0,8.78],[18.2,8.1,-.02,9.78],[-18.4,8.96,-.01,9.1],[-16.25,15.42,-.01,7.51],
    [17,18.31,-.16,7.14],[12.57,20.61,-.16,7.87],[-12.4,18.14,-.02,8.11],[-9.2,-20.85,1.77,15.3],
    [-2.1,-20.8,1.71,12.65],[6.82,-19.7,1.41,14.7]
  ];
  pines.forEach(([x,z,y,h],i)=>{
    const fir=i%3!==0;
    crown(m,x,z,y,h,2.32+.43*soft(i),18+i,tint(fir?0x204e39:0x49743d,1+.18*soft(8*i)),fir,i<13);
  });
  for(let i=0;i<18;i++){
    const x=(i-8.5)*1.38,z=-8.64+.869*soft(i),h=1.615+.576*soft(i*5);
    if(m.near||i%3===0)rough(m,x,z,1.87,2.4,-.251,h,m.near?0x9d9f8c:0x756f60,i);
    if(m.near||i%2)plant(m,x,z-.4,.17,2.77,h+1.12,39+i,0x376533);
    if(m.near||i%2===0)plant(m,x,z-2.105,.058,4.317,4.97+1.108*soft(i+34),109+i,0x2e5537);
  }
  if(!m.near)return;
  // Dense rock and brush immediately behind the hall screen the rear track.
  m.rect(0,-9.061,23.31,4.451,2.68);
  for(const s of both)for(let i=0;i<21;i++){
    const x=s*(10.516+1.131*soft(i+s)),z=-7.937+1.245*i;
    const y=z>16?-.106:0;
    if(i%2===0)rough(m,x,z,1.58,1.746,y-.175,.716+.349*soft(x),0xcac3aa,3*i+s);
    plant(m,x,z,y,2.429+soft(x),1.286+.528*soft(z),i+s*21,0x335b35);
    if(i<10||i>14)plant(m,x-.982*s,z+.563,y,1.682,.821+.315*soft(i),i*3,0x4c7744,i%5===1);
  }
}
// Local elevation samples from the existing ten metre terrain. A shallow
// ragged turf layer is buried around the perimeter of the grassy outcrop.
const knoll=[
 [-98.44,0.88,6.26,1],
 [-90.56,-0.88,12.4,1],
 [-92.28,-3.68,-1.62,1],
 [-84.4,-4.72,4.52,1],
 [-96.7,0.22,20.28,1],
 [-94.98,-0.38,34.32,1],
 [-88.82,-1.5,26.44],
 [-82.68,-2.62,18.56],
 [-76.52,-5.74,10.68],
 [-78.24,-8.56,-3.36,1],
 [-70.36,-8.88,2.8,1],
 [-87.1,-5.3,40.48,1],
 [-80.94,-5.66,32.6,1],
 [-74.8,-6.0,24.72,1],
 [-68.64,-7.56,16.84],
 [-62.48,-9.12,8.96],
 [-64.2,-12.0,-5.08,1],
 [-56.32,-10.68,1.08,1],
 [-73.06,-9.8,38.76,1],
 [-66.92,-9.38,30.88,1],
 [-60.76,-9.38,23.0,1],
 [-54.6,-9.38,15.12],
 [-48.44,-9.38,7.24],
 [-50.16,-12.24,-6.8,1],
 [-42.28,-9.38,-0.64,1],
 [-52.88,-11.18,29.16,1],
 [-46.72,-9.62,21.28],
 [-40.56,-8.06,13.4],
 [-34.4,-6.5,5.52],
 [-36.12,-10.44,-8.52,1],
 [-28.24,-6.9,-2.36,1],
 [-59.02,-12.74,37.04,1],
 [-57.3,-18.12,51.08,1],
 [-51.14,-16.12,43.2],
 [-45.0,-13.0,35.32],
 [-38.84,-9.88,27.44],
 [-32.68,-6.74,19.56],
 [-26.52,-3.62,11.68],
 [-20.36,-3.38,3.8],
 [-22.1,-7.3,-10.24,1],
 [-14.22,-3.12,-4.08,1],
 [-55.58,-24.68,65.1,1],
 [-49.42,-21.96,57.22,1],
 [-43.26,-19.24,49.34],
 [-37.12,-15.34,41.46],
 [-30.96,-11.44,33.58],
 [-24.8,-7.52,25.7],
 [-18.64,-3.62,17.82],
 [-12.48,-2.46,9.94],
 [-6.34,-1.3,2.06],
 [-8.06,-2.88,-11.96,1],
 [-0.18,-0.16,-5.82,1],
 [-41.54,-25.8,63.38,1],
 [-35.38,-22.38,55.5,1],
 [-29.24,-17.68,47.62,1],
 [-23.08,-13.0,39.74],
 [-16.92,-8.3,31.86],
 [-10.76,-3.62,23.98],
 [-4.6,-1.56,16.1],
 [1.56,0.5,8.22],
 [7.7,2.56,0.34],
 [5.98,1.0,-13.7,1],
 [13.86,4.62,-7.54,1],
 [-27.5,-25.5,61.66,1],
 [-21.36,-20.02,53.78,1],
 [-15.2,-14.56,45.9,1],
 [-9.04,-9.08,38.02],
 [-2.88,-3.62,30.14],
 [3.28,-0.66,22.26],
 [9.44,2.32,14.38],
 [15.58,5.28,6.5],
 [21.74,8.26,-1.38],
 [20.02,5.0,-15.42,1],
 [27.9,8.94,-9.26,1],
 [-7.32,-16.12,52.06,1],
 [-1.16,-9.88,44.18,1],
 [5.0,-3.62,36.3],
 [11.16,0.26,28.42],
 [17.32,4.12,20.54],
 [23.46,8.0,12.66],
 [29.62,11.88,4.78],
 [35.78,12.88,-3.1],
 [34.06,9.62,-17.14,1],
 [41.94,13.88,-10.98,1],
 [6.72,-12.56,50.34,1],
 [12.88,-6.12,42.46,1],
 [19.04,-1.66,34.58],
 [25.2,2.82,26.7],
 [31.34,7.28,18.82],
 [37.5,11.76,10.94],
 [43.66,13.26,3.06],
 [49.82,14.76,-4.82],
 [48.1,14.88,-18.86,1],
 [55.98,16.26,-12.7,1],
 [20.76,-8.62,48.62,1],
 [26.92,-3.56,40.74,1],
 [33.08,1.5,32.86],
 [39.22,6.56,24.98],
 [45.38,11.62,17.1],
 [51.54,13.62,9.22],
 [57.7,15.62,1.34],
 [63.86,17.62,-6.54],
 [62.14,17.76,-20.58,1],
 [70.02,19.62,-14.42,1],
 [34.8,-5.46,46.88,1],
 [40.96,0.2,39.0,1],
 [47.1,5.84,31.12],
 [53.26,11.5,23.24,1],
 [59.42,14.0,15.36,1],
 [65.58,16.5,7.48,1],
 [71.74,19.0,-0.4],
 [77.9,21.5,-8.28],
 [76.16,16.0,-22.3,1],
 [84.04,17.44,-16.16,1],
 [48.84,-1.12,45.16,1],
 [54.98,5.12,37.28,1],
 [73.46,17.38,13.64,1],
 [79.62,20.38,5.76,1],
 [85.78,23.38,-2.12,1],
 [81.34,17.62,19.8,1],
 [87.5,21.2,11.92,1],
];
const facets=[
[0,1,2],[2,1,3],[4,5,6],[4,6,1],[1,6,7],[1,7,3],[3,7,8],
[3,8,9],[9,8,10],[5,11,6],[6,11,12],[6,12,7],[7,12,13],[7,13,8],
[8,13,14],[8,14,10],[10,14,15],[10,15,16],[16,15,17],[12,18,13],[13,19,14],
[14,19,20],[14,20,15],[15,20,21],[15,21,17],[17,21,22],[17,22,23],[23,22,24],
[20,25,21],[21,25,26],[21,26,22],[22,26,27],[22,27,24],[24,27,28],[24,28,29],
[29,28,30],[31,32,33],[31,33,25],[25,33,34],[25,34,26],[26,34,35],[26,35,27],
[27,35,36],[27,36,28],[28,36,37],[28,37,30],[30,37,38],[30,38,39],[39,38,40],
[32,41,42],[32,42,33],[33,42,43],[33,43,34],[34,43,44],[34,44,35],[35,44,45],
[35,45,36],[36,45,46],[36,46,37],[37,46,47],[37,47,38],[38,47,48],[38,48,40],
[40,48,49],[40,49,50],[50,49,51],[42,52,43],[43,52,53],[43,53,44],[44,53,54],
[44,54,45],[45,54,55],[45,55,46],[46,55,56],[46,56,47],[47,56,57],[47,57,48],
[48,57,58],[48,58,49],[49,58,59],[49,59,51],[51,59,60],[51,60,61],[61,60,62],
[53,63,54],[54,64,55],[55,64,65],[55,65,56],[56,65,66],[56,66,57],[57,66,67],
[57,67,58],[58,67,68],[58,68,59],[59,68,69],[59,69,60],[60,69,70],[60,70,62],
[62,70,71],[62,71,72],[72,71,73],[65,74,66],[66,74,75],[66,75,67],[67,75,76],
[67,76,68],[68,76,77],[68,77,69],[69,77,78],[69,78,70],[70,78,79],[70,79,71],
[71,79,80],[71,80,73],[73,80,81],[73,81,82],[82,81,83],[75,84,76],[76,84,85],
[76,85,77],[77,85,86],[77,86,78],[78,86,87],[78,87,79],[79,87,88],[79,88,80],
[80,88,89],[80,89,81],[81,89,90],[81,90,83],[83,90,91],[83,91,92],[92,91,93],
[85,94,86],[86,94,95],[86,95,87],[87,95,96],[87,96,88],[88,96,97],[88,97,89],
[89,97,98],[89,98,90],[90,98,99],[90,99,91],[91,99,100],[91,100,93],[93,100,101],
[93,101,102],[102,101,103],[95,104,96],[96,104,105],[96,105,97],[97,105,106],[97,106,98],
[98,106,107],[98,107,99],[99,107,108],[99,108,100],[100,108,109],[100,109,101],[101,109,110],
[101,110,103],[103,110,111],[103,111,112],[112,111,113],[105,114,106],[106,114,115],[106,115,107],
[109,116,110],[110,116,117],[110,117,111],[111,117,118],[111,118,113],[117,119,120],[117,120,118],
];
function meadow(m) {
  const near=m.near;
  // Keep the same boundary in both meshes. The fine pass adds the
  // low ground cover and split clumps seen below the exposed boulders.
  m.turf(()=>{
    for(const [i,j,k] of facets) {
      const xyz=index=>{
        const [x,y,z,edge]=knoll[index];
        return [x,y+(edge?-.039:.064),z,edge||0];
      };
      const a=xyz(i),b=xyz(j),c=xyz(k);
      if(knoll[i][3]&&knoll[j][3]&&knoll[k][3])continue;
      const sub=(p,q,r)=>{
        const put=(s,i)=>{
          const edge=min(1,s[3]*1.41);
          const c=mix([86,119,58],[169,196,149],edge);
          const hue=tint((Math.round(c[0])<<16)+(Math.round(c[1])<<8)+Math.round(c[2]),.998+.088*soft(s[0]*.177+s[2]*.165));
          m.vertex(s,hue,near?turf[0]:0,near?turf[1][i]:[.5,.5]);
        };
        put(p,0);put(q,1);put(r,2);
      };
      const n=m.near?3:1;
      const sample=(u,v)=>a.map((d,i)=>d+(b[i]-d)*u+(c[i]-d)*v);
      const at=(u,v)=>sample(u/n,v/n);
      for(let u=0;u<n;u++)for(let v=0;v<n-u;v++){
        sub(at(u,v),at(u+1,v),at(u,v+1));
        if(u+v+2<=n)sub(at(u+1,v+1),at(u,v+1),at(u+1,v));
      }
      if(!m.near)continue;
      const count=abs(a[0])<58&&a[2]>4?14:4;
      for(let s=0;s<count;s++){
        const seed=i*123+j*14+k+31*s;
        const u=.5+.495*soft(seed),v=(1-u)*(.52+.455*soft(seed+6));
        const p=sample(u,v);
        const h=.19+.132*soft(s+k+i);
        const shade=tint(0x5b823a,.911+.209*soft(3*s+i+k));
        for(const side of both){
          const dx=side*.223,dz=.239;
          const left=shift(p,dx,-.147,dz),right=shift(p,-dx,-.147,-dz);
          const centre=shift(p,h*.28,h,h*soft(seed+4));
          m.tri(left,right,centre,shade);
          if(h>.25)m.tri(left,p,shift(p,-dx*.94,h*.72,dz),tint(shade,1.24));
        }
      }
    }
  });
}
const outcrops=[
  [-76,29.2,-6.6,4,3.71,2.2],
  [-68,26.4,-8.6,3.4,3.4,2.1],
  [-56,30.7,-11.4,3.73,4.11,2.14],
  [-48.781,21.1,-9.75,4.52,4.62,2.54],
  [-34.91,29.987,-10.47,3.8,4.24,3.22],
  [-31.823,20.73,-7.01,4.77,3.47,3.61],
  [-23.47,14.88,-3.88,3.586,2.79,2.52],
  [-25.8,21.65,-6.46,2.36,2.51,1.32],
  [-4.04,11.577,-1.17,2.32,1.8,1.22],
  [7.11,14.383,1.56,4.852,3.44,3.38],
  [8.927,15.6,1.97,3.935,2.96,2.16],
  [8.78,12.79,2.22,2.64,2.62,1.62],
  [15.31,18.213,3.76,3.58,2.98,2.26],
  [16.22,20.144,3.79,3.25,3.44,1.97],
  [17,22.31,3.35,4.789,4.65,4.18],
  [25.72,22.236,4.7,5.36,5.02,3.27],
  [31.2,21.352,6.17,4.571,3.39,3.47],
  [35.4,15.77,9.38,5.89,4.47,3.87],
  [37.3,18.97,8.53,5.32,5.57,4.31],
  [46.82,11.1,12.66,4.34,3.49,2.79],
  [51.02,10.4,13.37,4.67,3.78,2.86],
  [64,7.2,16.19,3.16,2.86,1.72],
  [67.386,9.1,16.66,4.27,3.12,2.37],
  [78,11.1,18.87,3.414,2.83,2.43],
  [-74,-0.272,-8.79,3.883,3.2,2.6],
  [-58,-3.87,-12.15,4.332,4.45,3.51],
  [-33.4,-4.712,-8.79,4.057,3.53,3.46],
  [-16.9,-9.03,-5.37,3.95,2.69,2.88],
  [2.03,-12.422,-0.24,2.88,2.84,1.9],
  [25,-15.777,6.59,3.87,3.38,2.32],
  [54,-18.7,15.88,4.733,4.85,2.71],
  [69.5,-18.373,18.19,3.89,3.63,3.05],
  [-5.318,23.311,-2.82,3.34,3.52,2.9],
  [-12.146,20.941,-3.44,3.67,2.77,2.05],
  [-14.186,18.85,-3.4,2.07,1.67,1.71],
  [-4.172,21.431,-2.37,2.08,1.96,1.64],
  [-21.34,19.67,-4.84,1.56,1.37,1.1],
  [-7.771,13.062,-1.9,2.37,2.66,1.55],
  [-7.252,14.701,-1.94,1.84,1.61,1.4],
  [2.75,23.51,-1.05,2.219,2.37,1.91],
  [3.825,22.146,-0.49,2.4,2.2,1.23],
  [5.78,20.22,0.35,2.25,1.63,1.14],
  [-38.3,18.715,-8.27,2.769,1.89,2.09],
  [-42,30.02,-11.09,3.17,2.68,1.69],
  [1.388,29.33,-2.65,2.718,2.84,2.0],
  [-4.024,31.11,-4.42,2.317,2.11,1.93],
  [-18.337,16.276,-3.51,1.81,1.31,1.23],
];
const footstones=[
  [-80,19.05,-3.83],
  [-76,17.95,-5.7],
  [-72,16.71,-6.75],
  [-68,16.23,-7.72],
  [-64,15.97,-8.68],
  [-60,15.77,-9.27],
  [-56,15.07,-9.34],
  [-52,14.02,-9.4],
  [-48,13.4,-9.47],
  [-44,12.53,-8.71],
  [-40,12.85,-7.93],
  [-36,11.76,-7.08],
  [-32,11.04,-5.87],
  [-28,10.06,-4.26],
  [-24,9.41,-3.54],
  [-20,9.1,-3.47],
  [-16,7.89,-2.89],
  [-12,6.41,-2.43],
  [-8,5.6,-1.67],
  [-4,5.32,-0.84],
  [0,3.8,0.08],
  [4,3.65,1.32],
  [8,2.97,2.51],
  [12,1.86,4.04],
  [16,2.32,5.52],
  [20,2.29,7.32],
  [24,2.37,9.13],
  [28,1.6,10.81],
  [32,1.23,12.17],
  [36,0.8,12.55],
  [40,0.6,13.04],
  [44,-0.3,13.53],
  [48,-0.59,14.13],
  [52,-1.08,14.79],
  [56,-2.04,15.57],
  [60,-1.87,16.39],
  [64,-2.41,17.23],
  [68,-1.73,18.18],
  [72,-2.48,19.26],
  [76,-1.9,20.29],
  [80,-0.92,21.32],
  [84,-0.05,22.54],
];

// A surviving ridge section, not a complete circuit. Each station gives
// eastward distance in the local frame, alignment and height of the crest.
// The two eroded ends meet the existing ground without a level plateau.
const profile=[
  [-100,16,1.04],[-92,17,.96],[-84,16,.6],[-76,14,-1.38],[-68,12,-3.34],[-56,11,-4.77],
  [-44,9,-4.23],[-30,7,-.62],[-17,4,1.8],[0,0,4.93],[14,-2,9.48],[28,-2,14.43],
  [36,-3,17.38],[48,-5,19.2],[61,-6,21.73],[74,-6,23.26],[86,-4,23.82],[92,2.85,24.59]
];
function rampart(m,a,b,k) {
  const p=t=>mix(a,b,t);
  const section=(t,s,h,lateral=0)=>{
    const [x,z,y]=p(t);
    return [x,y-h,z+s*(1.878+h*.16+lateral)];
  };
  const width=b[0]-a[0],near=m.near;
  const n=near?max(2,Math.round(width/4.097)):1;
  const bottom=7.364;
  // A dark continuous backing supports projecting dressed stones. Lay the
  // irregular outer courses into the sloping bedding in alternating bonds.
  for(const side of both){
    line(0,1,n,(u,v,i)=>{
      const pt=(q,h,o)=>section(q,side,h,o);
      const rows=near?2:1;
      line(0,bottom,rows,(y,h,j)=>{
        const tone=tint(0xe6e2db,.739+.085*soft(i+side*5.54+k+j));
        face(m,pt(u,h),pt(v,h),pt(v,y),pt(u,y),near?tone:0x5a5856,near?shale:null);
      });
      if(!near)return;
      const mid=p((u+v)*.5);
      const levels=side===1&&abs(mid[0])<42?13:7;
      for(let j=0;j<levels;j++){
        const depth=j*.347+.072;
        const slabs=5;
        for(let l=0;l<slabs;l++) {
          const seed=k*293+j*39+l+5.76*side+114*i;
          if(soft(seed)>(j<2?-.169:side===1?-.544:-.92))continue;
          const pos=q=>u+(v-u)*q/slabs;
          const off=(j%2)*.411;
          const p0=pos(l+off+.062),p1=min(v-.001,pos(l+off+.93));
          const d=.058+.086*abs(soft(seed+7));
          const back=h=>pt(h,depth+.038,-.02);
          const l1=pt(p0,depth+.063,d),l2=pt(p0,depth+.286,d*.781);
          const r1=pt(p1,depth+.078,d*.91),r2=pt(p1,depth+.286,d*.81);
          const col=tint(0xdbd8cf,.719+.139*soft(seed+.04));
          m.face(l2,r2,r1,l1,col,...quartz);
          m.face(l1,r1,back(p1),back(p0),tint(col,.843));
          m.face(l1,back(p0),pt(p0,depth+.301,-.022),l2,tint(col,.581));
          m.face(r1,back(p1),pt(p1,depth+.305,-.021),r2,tint(col,.538));
        }
      }
    });
  }
  if(k===0||k===profile.length-2){
    const t=k?1:0;
    m.face(section(t,1,bottom),section(t,-1,bottom),section(t,-1,0),section(t,1,0),0x858484);
  }
  m.turf(()=>{
    line(0,1,n,(u,v)=>{
      const l=section(u,-1,0),r=section(u,1,0),A=section(v,-1,0),B=section(v,1,0);
      if(!near)return m.face(l,r,B,A,0x778349);
      const mid=q=>.496+.031*sin(q*.632);
      for(const s of both){
        const k=mid(l[0]),j=mid(A[0]);
        m.face(mix(l,r,k+s*.163),s===1?r:l,s===1?B:A,mix(A,B,j+s*.163),0x637e39,...turf);
      }
      m.face(mix(l,r,mid(l[0])-.163),mix(l,r,mid(l[0])+.163),
        mix(A,B,mid(A[0])+.163),mix(A,B,mid(A[0])-.163),0x8f9765,...turf);
    });
  });
  // Low shoulder stones and vegetation reflect the surviving parapet
  // traces. No gate or tower has been extrapolated from historic accounts.
  if(k>=1&&k<=profile.length-3){
    const count=near?Math.round(width/1.024):max(1,Math.round(width/5.496));
    for(let i=0;i<count;i++){
      const j=k*13+i,s=(i+k)%3===0?-1:1;
      const [x,z,y]=p((i+.511)/count);
      const height=.379+.312*abs(soft(2*j));
      if(near&&(i+3*k)%4===0)rough(m,x,z+s*1.459,.793,.645,y-.162,height+.145,0xafa995,j*19);
      const col=i%2?0x587037:0x45622d;
      if(near)plant(m,x,z+s*1.525,y-.109,1.33,height,j,col);
      else plant(m,x,z+s*1.2,y-.144,3.88,.796,j,col);
    }
  }
  if(!near)return;
  const steps=max(2,Math.ceil(abs(a[2]-b[2])/.169),Math.ceil(abs(b[1]-a[1])/.349));
  line(0,1,steps,(u,v)=>{
    const [x,z,y]=p((u+v)*.5);
    m.tread(x,z,width/steps+.008,3.572,y+.018);
    // The battered face below the walking top prevents a lateral snap
    // from the lower path. Each end tapers naturally into the ridge.
    m.rect(x,z,width/steps+.007,5.178,y-.217);
  });
}
export function nunghanWall(m){
  meadow(m);
  for(let i=1;i<profile.length;i++)rampart(m,profile[i-1],profile[i],i-1);
  outcrops.forEach(([x,z,y,w,d,h],i)=>{
    const k=19.37*i;
    rough(m,x,z,w,d,y-.33,h,m.near?0xddd9c9:0x978f80,k);
    m.rect(x,z,.68*w,.693*d,y+.764*h);
    if(!m.near)return;
    const e=i%2===0?1:-1;
    rough(m,x+w*.158,z+d*.127,w*.57,d*.73,y-.12,h*.76,0xc9c9c1,k+.214);
    rough(m,x-w*.272,z-d*.144,w*.41,d*.424,y-.229,h*.866,0xe1ddca,k+.714);
    for(let t=0;t<4;t++){
      const x2=x+w*(.374*soft(8*t+k)),z2=z+e*d*(.373+.133*soft(k+t));
      plant(m,x2,z2,y-.147,1.428,.814+.138*soft(k-t),t+i,0x4e703b);
    }
  });
  if(!m.near)return;
  footstones.forEach(([x,z,y],i)=>{
    const k=5.814*i;
    if(i%3!==2)rough(m,x,z,1.22,.997,y-.213,.803+.217*soft(k),0xe1dbcd,k);
    plant(m,x,z,y-.123,1.941+.452*soft(x),1.126+.443*soft(z),i,0x4a6232,i%4===1);
    for(let j=0;j<3;j++){
      const a=x+.826*soft(j+i*4.31);
      const b=z+.583*soft(i+j+.17);
      rough(m,a,b,.45,.58,y-.11,.533+.087*soft(a),0xbab9a6,k+j,false);
    }
  });
}

// Kapsan. Dressed volcanic stone for the battered platform and a much
// lighter granite arch. The gallery above and the passage beneath it
// occupy the same plot. Neither walking level may replace the other.
const H=4.58,R=1.765,spring=1.856,D=5.746,L=9.951;
function gateway(m) {
  const n=m.near?24:10,depth=y=>D+.179*(1-y/H);
  const o=R+.413;
  const span=y=>L+.416*(1-y/H);
  const arch=(t,r,s,offset=0)=>{
    const y=spring+sin(t)*r;
    return [cos(t)*r,y,s*(depth(y)+offset)];
  };
  const stone=(r,s)=>[r,H,s*D];
  for(const s of both){
    const count=m.near?4:1;
    const height=m.near?2:1;
    for(const f of both){
      const side=(u,y)=>[f*(o+(span(y)-o)*u),y,s*depth(y)];
      line(0,1,count,(a,b,i)=>{
        line(-.196,H,height,(y,t,j)=>{
          const col=tint(0xe9e7e2,.962+.035*soft(i+j+s+f));
          face(m,side(a,y),side(b,y),side(b,t),side(a,t),m.near?col:0x817d74,m.near?blocks:null);
        });
        // Return wall of the gate opening.
        const pt=(u,r,v)=>[f*u,r,v*depth(r)];
        if(s===-1)return;
        const u=2*a-1,v=2*b-1;
        const x=(h,k)=>pt(R,h,k);
        face(m,x(-.18,u),x(-.18,v),x(spring,v),x(spring,u),m.near?0x969086:0x534f49,m.near?blocks:null);
      });
      const at=(p,y,s)=>[f*p,y,s*(depth(y)+.06)];
      const piers=m.near?4:1;
      line(-.161,spring,piers,(u,v,j)=>{
        const l=at(R,u,s),r=at(o,u,s),q=at(o,v,s),p=at(R,v,s);
        face(m,l,r,q,p,m.near?tint(0xf8ebce,.936+.062*soft(j)):0xd7cebb,m.near?quartz:null);
        if(!m.near)return;
        m.face(l,p,shift(p,0,0,-.12*s),shift(l,0,0,-.12*s),0xb4a88e);
        m.face(r,q,shift(q,0,0,-.146*s),shift(r,0,0,-.146*s),0xc1bba6);
      });
      if(m.near){
        const x=(o+.245)*f;
        slab(m,x,s*(D+.187),.522,.313,-.184,1.012,0xede4cf,quartz,0xc8bb9e);
        m.rect(x,s*(D+.186),.506,.362,1.023);
      }
    }
    line(0,PI,n,(a,b,i)=>{
      const x=arch(a,R,s,.06),u=arch(b,R,s,.06),q=arch(a,o,s,.06),v=arch(b,o,s,.06);
      const l=arch(a,o,s),r=arch(b,o,s);
      const tone=(i===n/2||i===n/2-1)?0xffedd2:tint(0xfff2e2,.933+.067*soft(i*3));
      face(m,x,q,v,u,m.near?tone:0xd8ceba,m.near?quartz:null);
      face(m,l,r,stone(r[0],s),stone(l[0],s),m.near?0xd4cec5:0x827a73,m.near?stonePatch(i):null);
      if(m.near){
        m.face(q,v,r,l,0xb9ae97);
        const nearArc=t=>arch(t,R,s,-.331);
        m.face(x,u,nearArc(b),nearArc(a),0xb4a891);
        if(i>0){
          const p=arch(a,o,s,.083),t=arch(a,R,s,.083);
          const z=pt=>shift(pt,.038*sin(a),-.038*cos(a),0);
          m.face(p,t,z(t),z(p),0x9a8c74);
        }
      }
      if(s<0)return;
      const p=(q,t)=>{
        const r=arch(t,R,1,m.near?-.331:.06);
        return [r[0],r[1],r[2]*q];
      };
      line(-1,1,m.near?3:1,(l,r,j)=>{
        face(m,p(l,a),p(r,a),p(r,b),p(l,b),m.near?(j===1?0x767268:0x999386):0x4c4840,m.near?blocks:null);
      });
    });
    const pt=(u,y)=>[s*span(y),y,u*depth(y)];
    line(-1,1,m.near?4:1,(a,b)=>face(m,pt(a,-.196),pt(b,-.196),pt(b,H),pt(a,H),m.near?0xd3d1c8:0x71695f,m.near?blocks:null));
    // Collision ring of each battered cheek, up to its upper paving.
    m.tread(s*(L+R)*.5,0,L-R,D*2,H);
    for(const d of both)m.rect(s*(L+R+.215)*.5,d*(D+.048),L-R+.215,.227,H-.21);
  }
  m.loft(0,0,2*R+.018,2*D+.01,H,spring+R+.032);
  // Shallow bands under the shoulders trim the camera to the curve.
  for(const s of both)m.rect(s*(R-.178),0,.357,2*D,3.596,2.431);
  const panels=m.near?6:1;
  line(-L,L,panels,(a,b,i)=>{
    line(-D,D,m.near?4:1,(p,q,j)=>{
      floor(m,(a+b)/2,(p+q)/2,b-a,q-p,H,tint(0xd6cab4,.993+.035*soft(j+4*i)),m.near?sand:null);
    });
  });
  if(m.near){
    for(const s of both)m.box(0,s*(D+.036),L*2+.104,.188,H-.143,H+.026,0xd6caaf);
    // A continuous compacted surface through the vault.
    line(-D-.632,D+.632,5,(u,v)=>floor(m,0,(u+v)/2,2*R+.381,v-u,.085,0xc0af90,sand));
    m.tread(0,0,2*R,D*2+1.23,.085);
  }
}
function stonePatch(i) {
  const w=2.6+10.8*abs(sin(PI*(i+.5)/24));
  return stone(8,185,8+w,251);
}

function stairs(m) {
  const run=6.63,half=1.22,count=25;
  m.turf(()=>{
    for(const s of both){
      const v=L+run;
      for(const f of both){
        const z=4.689*f;
        const lower=[s*v,-.018,z],upper=[s*L,H,z],left=[s*v,-.018,f*half],right=[s*L,H,f*half];
        face(m,lower,upper,right,left,m.near?0x5f823d:0x626f39,m.near?turf:null);
      }
    }
  });
  for(const f of both){
    const x=q=>f*(L+run*(1-q));
    const height=q=>-.019+(H+.019)*q;
    if(m.near)line(0,1,count,(q,a,i)=>{
      const y=(i+1)*H/count,z=i*H/count;
      const left=x(q),right=x(a);
      m.face([left,z,-half],[left,z,half],[left,y,half],[left,y,-half],0xd3cfc4,...quartz);
      floor(m,(left+right)/2,0,abs(left-right),half*2,y,0xf7f1e8,quartz);
      m.tread((left+right)/2,0,abs(left-right),half*2+.065,y);
      for(const s of both)m.tri([left,z,s*half],[right,y,s*half],[left,y,s*half],0x9c907e);
    });
    else m.face([x(0),-.016,half],[x(0),-.016,-half],[x(1),H,-half],[x(1),H,half],0xacaa97);
    for(const s of both){
      const z=4.689*s;
      const a=[x(0),-.023,z],b=[x(1),H,z],c=[x(1),-.24,z];
      const d=shift(a,0,0,s*.289),e=shift(b,0,0,s*.289),p=shift(c,0,0,s*.289);
      if(m.near){
        const bottom=q=>[x(q),-.258,s*4.978];
        const top=q=>[x(q),height(q),s*4.978];
        line(0,1,3,(u,v,i)=>m.face(bottom(u),bottom(v),top(v),top(u),tint(0xded6c6,.962+.028*soft(i)),...blocks));
        m.beam(lift(mix(d,e,.012),.102),lift(mix(d,e,.988),.102),.158,0xeddec2);
        m.beam(lift(a,.051),lift(b,.051),.133,0xe1d3b8);
        m.face(a,b,e,d,0xe5d7b8);
        const inStart=[x(0),.058,s*(half+.045)],inEnd=[x(1),H+.052,s*(half+.045)];
        m.beam(inStart,inEnd,.13,0xddceb3);
      }else m.tri(d,e,p,0x76726e);
      // Sloped wing stones intercept the player away from the steps.
      line(0,1,5,(a,b)=>{
        const d=abs(x(b)-x(a));
        m.rect((x(a)+x(b))*.5,s*3.138,d+.038,3.593,height(b)+.112);
      });
    }
    // The top side stair is shorter than the width of the gallery.
    for(const s of both){
      const w=L-7.862;
      m.rect(f*(L-w/2),s*(D-.313),w,.622,H+.351,H-.13);
    }
  }
}

// White joints, socket stones and real openings through the breastwork.
// The middle merlons have a low slit between two higher ones.
function breastwork(m,f) {
  const half=7.89,z=f*5.062,base=H+.038;
  const pieces=[[-half,-7.296],[-6.971,-3.781],[-3.489,-.204],[.204,3.489],[3.781,6.971],[7.296,half]];
  if(!m.near){
    m.box(0,z,half*2,.453,H,H+1.165,0x7a7870);
    return;
  }
  slab(m,0,z,half*2,.491,H-.007,H+.198,0xf5eddb,lime,0xb8aa91);
  m.rect(0,z,half*2,.489,H+1.205,H-.023);
  const strip=(a,b,y,t)=>{
    const width=b-a,x=(a+b)*.5;
    const skin=stone(141,186,141+max(2.3,min(110,width*27.1)),186+min(65,(t-y)*49));
    slab(m,x,z,width,.424,base+y,base+t,white,skin);
  };
  for(const [a,b]of pieces){
    const x=(a+b)/2,w=b-a;
    if(w<1)strip(a,b,.151,1.166);
    else{
      let first=a;
      for(const j of [-1,0,1]){
        const center=x+w*.262*j;
        const width=j===0?.317:.242;
        const low=j===0?.298:.706,high=j===0?.66:.983;
        const l=center-width/2,r=center+width/2;
        strip(first,l,.173,1.141);
        strip(l,r,.173,low);
        strip(l,r,high,1.141);
        const skin=0x64594d;
        for(const s of both)m.face([center+s*width*.5,base+low,z-.213],[center+s*width*.5,base+low,z+.213],
          [center+s*width*.5,base+high,z+.213],[center+s*width*.5,base+high,z-.213],skin);
        floor(m,center,z,width,.424,base+low,0xb3a991);
        floor(m,center,z,width,.424,base+high,0x524238);
        first=r;
      }
      strip(first,b,.173,1.141);
    }
    slab(m,x,z,w+.073,.533,base+1.114,base+1.226,0xdbcbae,null,0xe9debe);
  }
}
function sideDoor(m,s){
  const x=7.664*s;
  for(const f of both){
    const z=3.578*f;
    m.box(x,z,.425,2.902,H,H+1.237,0x76695f);
    m.rect(x,z,.436,2.899,H+1.19,H-.018);
    if(m.near){
      m.frame(x,z,-s*PI/2,()=>{
        panel(m,0,.238,2.887,H+.024,H+1.17,white,lime);
        panel(m,0,-.244,2.887,H+.026,H+1.161,white,lime);
        m.box(0,0,2.962,.517,H+1.194,H+1.277,0xded1ac);
      });
    }
  }
  // A short tiled passage is visible behind the stone stairs on the east.
  // The west pendant and its rear timbers are reconstructed by symmetry.
  m.frame(x,0,-s*PI/2,()=>{
    if(!m.near){
      m.box(0,0,4.11,1.53,H+1.73,H+2.294,0x5e3e2e);
      m.box(0,0,4.62,2.06,H+2.28,H+2.504,0x4c4c47);
      return;
    }
    for(const f of both){
      const z=1.591*f;
      m.box(z,0,1.048,1.503,H,H+2.247,0xd4ccb5);
      m.rect(z,0,1.107,1.548,H+2.172,H-.032);
      for(const q of both){
        m.box(z,q*.764,.891,.123,H+.054,H+2.265,0xe3ddce);
        m.box(z,q*.798,.958,.156,H+.812,H+.93,0x693125);
        for(const i of both)m.box(z+i*.484,q*.772,.144,.165,H-.021,H+2.361,0x543124);
      }
      m.box(f*1.024,0,.082,1.589,H-.023,H+2.26,0x5e352c);
    }
    m.box(0,0,4.293,1.798,H+2.194,H+2.537,0x693e2c);
    m.rect(0,0,4.25,1.786,H+2.607,H+2.186);
    m.frame(0,0,PI/2,()=>canopy(m,2.931,4.778,H+2.531,.635,.169,0,'porch'));
  });
}

function rail(m) {
  const y=H+.191;
  // Timber edge around the raised north bay, below the ladder.
  slab(m,0,-2.594,4.421,2.297,H-.031,y,white,quartz,white,timber);
  m.rect(0,-2.5,4.452,2.531,H+1.213,H-.027);
  m.box(0,-1.408,4.45,.176,y,y+.297,0x772b24);
  m.box(0,-1.387,4.555,.202,y+.851,y+.938,0x964032);
  m.box(0,-1.397,4.542,.234,y+.924,y+1.016,0x775027);
  for(let j=0;j<12;j++){
    const x=(j-5.5)*.374;
    m.box(x,-1.394,.128,.175,y+.193,y+.904,0x662b23);
    m.box(x,-1.353,.165,.208,y+.305,y+.592,0x275246);
    panel(m,x,-1.221,.168,y+.338,y+.54,white,roundel);
    m.box(x,-1.38,.188,.217,y+.753,y+.872,0xb6843e);
  }
  for(const s of both){
    m.beam([s*.636,y,-1.958],[s*.636,H+3.642,-3.571],.132,0x703424);
    m.box(2.155*s,-2.57,.148,2.35,y+.793,y+.905,0x76372a);
  }
  line(0,1,10,(a,b)=>m.box(0,-1.962-b*1.58,1.304,.209,y+3.25*b,y+3.25*b+.076,0x6f4730));
}

function upstairs(m) {
  const high=8.387;
  const beam=0x6f3027;
  // Views from below show short beams, painted coffers and the north bay.
  if(m.near){
    for(const s of both){
      for(const x of [2.372,6.018]){
        m.box(x*s,0,.318,8.21,7.073,7.415,beam);
        m.frame(x*s,0,-PI/2,()=>panel(m,0,.178,8.151,7.115,7.391,white,streak));
      }
    }
    for(let i=0;i<5;i++){
      const z=(i-2)*1.822;
      m.box(0,z,12.455,.241,7.421,7.678,0x602a21);
      for(const f of both)panel(m,0,z+.143*f,12.401,7.446,7.656,white,trim);
    }
    for(let i=0;i<6;i++)for(let j=0;j<4;j++){
      const x=(i-2.5)*2.034,z=(j-1.5)*1.822;
      floor(m,x,z,1.964,1.794,7.626,tint(0xd4d2b5,.906+.084*soft(i+j)),i%2===0?lotus:wreath);
      m.box(x+.994,z,.076,1.806,7.568,7.773,0x6a3123);
    }
    rail(m);
  }
  m.box(0,0,12.192,7.586,7.73,high,0x572c22);
  m.rect(0,0,13.663,8.264,11.8,7.049);
  // Entasis, paired brackets, horizontal rails and open upper screens.
  for(const up of [false,true]){
    const X=up?4.763:6,Z=up?2.544:3.75;
    const b=up?high:H,t=up?10.26:6.872;
    const front=[-X,up?-2.131:-2.372,up?2.131:2.372,X],side=[-Z,-Z/3,Z/3,Z];
    for(const f of both){
      for(const x of front){
        column(m,x,Z*f,b-.021,t,up?.161:.203);
        if(!up)m.rect(x,Z*f,.416,.416,t+.341,H-.036);
      }
      for(const z of [side[1],side[2]]){
        column(m,X*f,z,b-.021,t+.037,up?.154:.197);
        if(!up)m.rect(X*f,z,.436,.421,t+.364,H-.039);
      }
      for(const lateral of [false,true])m.frame(0,0,lateral?-f*PI/2:f===1?0:PI,()=>{
        const grid=lateral?side:front,w=lateral?Z:X,at=lateral?X:Z;
        const outward=up?.98:1.09;
        for(let i=0;i<3;i++){
          const x=(grid[i]+grid[i+1])/2,r=grid[i+1]-grid[i];
          if(up){
            slab(m,x,at-.08,r-.127,.158,b-.008,b+1.256,0xe6e0c6,boards,0x70392b);
            panel(m,x,at+.045,r-.206,b+1.257,t+.079,white,diagonal);
            if(m.near){
              m.box(x,at+.066,r-.184,.162,b+1.196,b+1.302,0x5b362e);
              m.box(x,at+.091,r-.203,.192,b+1.324,b+1.402,0xa0734f);
            }
          }
          if(m.near)upperBand(m,x,at,r-.273,t-.198,true);
          if(!lateral&&m.near){
            const u=t+.281;
            slab(m,x,at+.286,.617,.268,u,u+.238,white,lotus,pine,null,0x7d422b);
            panel(m,x,at+.449,.366,u-.04,u+.248,white,fierce);
          }
        }
        if(!m.near){
          m.box(0,at,w*2+.418,.673,t-.15,t+(up?.912:.817),0x385248);
          return;
        }
        for(const x of grid){
          const corner=abs(x)===w;
          const height=t+.076+(lateral?.065:0);
          const full=!lateral||!corner;
          brackets(m,x,at+(.126+(lateral?.066:0)),height,corner?outward*1.127:outward,'gate',full);
          if(corner&&!lateral)m.frame(x,at,-Math.sign(x)*PI/4,()=>{
            brackets(m,0,.263,height+.106,1.635,'gate');
            m.box(0,1.271,.262,2.327,height+.611,height+.892,0x71322c);
          });
        }
        slab(m,0,at-.129,2*w+.427,.24,t-.206,t+.106,0x702d23,streak,0x465c3c,null,0x663622);
        const depth=up?.921:1.019,span=w+depth;
        slab(m,0,at+depth,2*span+.25,.337,t+.582,t+.794,white,lotus,0x713322,null,0x425640);
        m.box(0,at+depth,2*span+.48,.375,t+.798,t+1.352,0x563327);
        line(-span,span,lateral?4:6,(a,b,j)=>{
          panel(m,(a+b)/2,at+depth+.218,b-a,t+.812,t+.99,white,j%2?bands:trim);
        });
      });
    }
  }
  if(m.near){
    // Small dragon heads carried past the front beam.
    for(const s of both){
      const x=s*2.073;
      slab(m,x,3.162,.312,1.726,10.456,10.815,white,petal,0x8a7047,null,0x453222);
      m.box(x,3.947,.384,.461,10.467,10.783,0xb99849);
      panel(m,x,4.209,.375,10.518,10.822,white,dragon);
      for(const q of both){
        m.beam([x+q*.146,10.808,3.907],[x+q*.226,10.941,3.651],.057,0xeece83);
        m.disc(x+q*.102,4.161,.057,10.754,10.862,0xf0e9bd,6);
      }
    }
  }
  canopy(m,17.462,11.567,8.108,1.141,.586,4.137,'skirt');
  canopy(m,15.013,9.514,11.258,1.401,.731,3.195,'gate');
  const y=10.333,z=3.894;
  m.box(0,z,2.571,.177,y-.514,y+.511,0x6b2c24);
  panel(m,0,z+.125,2.521,y-.451,y+.462,white,board);
  if(m.near)for(const s of both)m.box(s*.931,z-.271,.123,.612,y+.073,y+.164,0x452a24);
}

function tablet(m){
  // The short light tablet sits on an irregular stone over a low mound.
  // The photograph is insufficient to transcribe its small lettering.
  m.frame(-8.115,7.827,0,()=>{
    m.rect(0,0,2.501,1.591,2.974);
    m.turf(()=>m.ring(0,0,1.918,1.341,.032,1.12,.76,.438,0x54723b,m.near?10:6,0x658349));
    const edge=[[ -1.172,.402],[-.68,2],[.888,2.436],[1.028,.817],[.788,.407]];
    // Front tablet, tapered side stones and bevel.
    const p=(i,z)=>[edge[i][0],edge[i][1],z];
    for(let i=0;i<edge.length;i++){
      const j=(i+1)%edge.length;
      m.face(p(i,-.388),p(i,.408),p(j,.408),p(j,-.388),0xd4c8b1);
      for(const z of [-.388,.408])m.tri(p(i,z),p(j,z),[0,1.263,z],0xddd1bb);
    }
    slab(m,-.183,.296,1.245,.45,.922,2.958,0xf6e7cd,quartz,0xf4e9d2);
    if(m.near){
      m.box(-.183,.534,1.161,.106,1.026,2.89,0xdecdb7);
      panel(m,-.183,.606,1.053,1.077,2.843,0xf5e2cc);
      for(let j=0;j<11;j++){
        const x=.047*soft(j);
        panel(m,-.181+x,.633,.854-.109*soft(j+1),1.241+.134*j,1.271+.134*j,0xa3937c);
      }
    }
    for(const s of both){
      m.box(s*1.851,0,.143,2.567,.046,.179,0xbfb39c);
      m.box(0,s*1.286,3.787,.177,.039,.19,0xc6bda2);
    }
  });
}

function garden(m) {
  // A low white boundary appears as a picket fence in the oblique view.
  // Only the lateral portions are used. The middle stays open to walkers.
  for(const s of both){
    const x=s*15.221;
    const z=16.031;
    if(m.near){
      m.box(x,z,18.276,.178,.031,.197,0xdcd2bd);
      m.rect(x,z,18.276,.207,.216);
      m.box(4.892*s,14.481,.164,3.103,.021,.181,0xe2dcc6);
      m.box(5.492*s,12.975,1.349,.173,.038,.196,0xd8ccb8);
      for(const h of [.314,.685])m.box(x,z,.057+18.262,.088,h,h+.104,0xd9d1ba);
      for(let j=0;j<73;j++){
        const u=x-9.041+.251*j;
        const y=j%12===0?1.022:.967,w=j%12===0?.104:.069;
        m.box(u,z+.078,w,.064,.192,y,0xded9c9);
        m.tri([u-w/2,y,z+.127],[u+w/2,y,z+.127],[u,y+.083,z+.127],0xf8e9d1);
      }
      m.rect(x,z,18.276,.244,1.091);
    }else m.box(x,z,18.216,.192,.122,.478,0xb7b19e);
    const pines=[[13.148,12.16,.006,3.713],[17.242,-12,.019,5.3],[21.375,-5.26,.066,4.376]];
    for(const [x,z,y,h]of pines)crown(m,s*x,z,y,h,h*.262,x+4*s,0x365936,true,false);
    for(let j=0;j<6;j++){
      const x=s*(11.394+j*2.096),z=14.692+.208*soft(j+s);
      plant(m,x,z,.02,1.177,.742+.157*soft(j),j,0x486633);
    }
  }
  // Sparse foreground willow and a second younger tree on the approach.
  crown(m,-4.927,9.216,.023,5.685,1.174,8,0x8e9d48,false);
  crown(m,17.839,8.792,.051,4.877,1.127,27,0x6d8b44,false);
  if(m.near){
    m.foliage(()=>{
      for(let i=0;i<23;i++){
        const a=2.411*i,x=-4.914+1.134*sin(a),z=9.205+1.083*cos(a),h=4.093+.59*soft(i);
        const y=h-(1.686+.481*soft(i+1));
        const u=x+.346*sin(a+.16),v=z+.331*cos(a+.25);
        m.tri([x,h,z],[u,y,v],[x+.152,h-.26,z+.147],tint(0x819446,1+.141*soft(i)));
      }
    });
  }
  line(2.975,9.728,m.near?10:5,(a,b,i)=>{
    const x=(a+b)*.5;
    plant(m,x,6.783,.017,(b-a)*1.492,1.274+.214*soft(i),i+3,0x385636,true);
    if(m.near)plant(m,x,7.425,.052,b-a,.693+.153*soft(i+1),i,0x476030,true);
  });
  m.rect(6.35,7.027,6.942,1.241,1.192);
  if(!m.near){
    floor(m,0,11.943,12.036,11.112,.056,0xb59d7e);
    m.turf(()=>{
      for(const s of both)floor(m,s*14.955,12.299,17.26,8.736,.043,0x607e49);
    });
    return;
  }
  // Earth on the forecourt and flanking planted strips beside the portal.
  line(-6.018,6.018,4,(x,q)=>line(D+.65,17.461,3,(z,v)=>{
    floor(m,(x+q)/2,(z+v)/2,q-x,v-z,.056,0xf7e6cf,sand);
  }));
  m.tread(0,11.943,11.994,11.192,.056);
  for(const s of both)m.turf(()=>{
    const x=s*14.955;
    line(7.932,16.667,2,(z,q)=>{
      line(-8.63,8.63,4,(x0,x1,i)=>{
        floor(m,x+(x0+x1)/2,(z+q)/2,x1-x0,q-z,.043,tint(0x75965a,.985+.031*soft(i)),turf);
      });
    });
  });
}
export function kapsanJinbuk(m){
  gateway(m);
  stairs(m);
  for(const f of both){
    breastwork(m,f);
    sideDoor(m,f);
  }
  upstairs(m);
  garden(m);
  tablet(m);
}
