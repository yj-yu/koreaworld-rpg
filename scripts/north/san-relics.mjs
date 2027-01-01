// Two distinct mountain sites. The four-bay Neungin hermitage stands on
// a stepped ledge. At Mahayon the clearing, stonework and three documented
// tablets survive. The disputed footprint of the lost hall is left open.
import { TEX, PI, TAU, cos, sin, max, min, abs, tint, mix } from './model-kit.mjs';

const sides=[-1,1],seq=n=>Array.from({length:n},(_,i)=>i);
const noise=i=>sin(26.931*i+cos(14.274*i+.405)*10.191);
const uv=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
const patch=(x,y,w,h)=>[uv(x,y+h),uv(x+w,y+h),uv(x+w,y),uv(x,y)];
const cell=TEX.arch,stone=patch(4,4,78,70),rubbing=patch(89,4,60,70),band=patch(155,4,28,70);
const lime=patch(190,4,62,70),turf=patch(4,82,74,46),soil=patch(86,82,71,46),wall=patch(165,82,87,46);
const tiles=patch(5,136,69,56),peony=patch(83,136,71,24),paint=patch(83,168,71,24);
const paper=patch(162,136,35,56),lattice=patch(205,136,47,56),flower=patch(4,200,52,52);
const mask=patch(64,200,44,52),flutes=patch(116,200,49,52),grain=patch(173,200,79,52);
const ash=0xd9d7cd,bark=0x604538,red=0x943d2d,rust=0x76372a;
const at=(p,h)=>[p[0],h,p[2]];
const quad=(m,a,b,c,d,col,skin=lime)=>m.face(a,b,c,d,col,cell,skin);
const front=(m,x,z,w,y,h,col,skin=lime)=>quad(m,[x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],col,skin);

function slab(m,x,z,w,d,y,h,col,skin=lime,top=col,cap=skin) {
  const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2;
  const p=[[a,y,e],[b,y,e],[b,y,c],[a,y,c]],q=p.map(v=>at(v,h));
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    quad(m,p[i],p[j],q[j],q[i],i%2?tint(col,.91):col,skin);
  }
  quad(m,...q,top,cap);
}

// A course of uneven granite steps. The bevels, central seams and lightly
// chipped leading corners stay inside each step's walkable rectangle.
function stairs(m,x,z,w,d,top,low,n,seed,rough=true) {
  for(let i=0;i<n;i++){
    const a=z+d*i/n,b=z+d*(i+1)/n,h=top+(low-top)*(i+1)/n;
    const irregular=m.near&&rough;
    const width=w+(irregular?.095*noise(i+seed):0),j=x+(irregular?.055*noise(i+seed*2):0);
    const l=j-width/2,r=j+width/2,c=tint(0xdbd9d1,1+.073*noise(36+i+seed));
    m.tread(j,(a+b)/2,width+.042,b-a,h);
    if(!m.near){
      m.face([l,h,a],[r,h,a],[r,h,b],[l,h,b],c);
      m.face([l,h,b],[r,h,b],[r,h-.22,b],[l,h-.22,b],tint(c,.74));
      continue;
    }
    const split=j+(i%2-.5)*w*.26+.176*noise(i*4+seed),kick=.042+.018*noise(i*2+seed);
    for(const [u,v]of [[l,split-.013],[split+.013,r]]){
      const cut=u===l?kick:.031,tail=v===r?.041:kick;
      const pts=[[u,a],[v,a],[v,b-tail],[v-tail,b],[u+cut,b],[u,b-cut]];
      const center=[(u+v)/2,h,(a+b)/2];
      const rim=pts.map(([x,z])=>[x,h,z]);
      const lip=pts.map(([x,z])=>[x+Math.sign(x-center[0])*.024,h-.046,z+(z>a?.025:0)]);
      const c1=tint(c,u===l?.944:1.015);
      for(let k=0;k<6;k++){
        const t=(k+1)%6;
        m.tri(rim[k],rim[t],center,c1,cell,grain);
        if(!k)continue;
        quad(m,rim[k],rim[t],lip[t],lip[k],tint(c1,1.05));
        quad(m,lip[k],lip[t],at(lip[t],h-.488),at(lip[k],h-.488),tint(c1,.85),stone);
      }
    }
    m.box(split,(a+b)/2,.044,b-a,h-.176,h-.033,0x605b53);
  }
}

function ledge(m,x,z,rx,rz,bottom,top,c,seed,block=true) {
  const n=m.near?(rx<.86?6:8):5,level=(s,h,k,tilt)=>seq(n).map(i=>{
    const a=TAU*i/n+seed,b=s*(1+.102*noise(i+seed));
    return [x+rx*b*cos(a),h+k*noise(seed+7*i),z+rz*(b*sin(a)+tilt)];
  });
  if(block)m.block(seq(8).map(i=>[x+rx*cos(i*PI/4),z+rz*sin(i*PI/4)]),top);
  const height=top-bottom;
  const layers=m.near?[[.93,bottom,0,0],[1.02,bottom+height*.553,height*.104,-.066],
    [.872,top-height*.16,height*.051,.04],[.62,top,0,0]]:[[.98,bottom,0,0],[.73,top,0,0]];
  let a;
  for(const [j,b]of layers.map(t=>level(...t)).entries()){
    if(a)for(let i=0;i<n;i++){
      const u=(i+1)%n;
      quad(m,a[i],a[u],b[u],b[i],tint(c,.715+.098*j+.074*noise(i+seed)),stone);
    }
    a=b;
  }
  for(let i=0;i<n;i++)m.tri(a[i],a[(i+1)%n],[x,top,z],tint(c,1.09),cell,stone);
}

function turned(m,x,z,rings,c,n,skin=lime) {
  let a;
  for(const [h,r,shade=1]of rings){
    const b=seq(n).map(i=>[x+r*cos(i*TAU/n),h,z+r*sin(i*TAU/n)]);
    if(a)for(let i=0;i<n;i++){
      const k=(i+1)%n;
      quad(m,a[i],a[k],b[k],b[i],tint(c,shade),skin);
    }
    a=b;
  }
  for(let i=0;i<n;i++)m.tri(a[i],a[(i+1)%n],[x,a[0][1],z],c,cell,skin);
}



function leaves(m,x,y,z,r,h,spin,col) {
  const n=m.near?7:5;
  const skirt=seq(n).map(i=>{
    const a=TAU*i/n+spin,b=r*(1+.174*noise(spin+i));
    return [x+b*cos(a),y+h*.22*noise(i*32+spin),z+.86*b*sin(a)];
  });
  const crown=[x+r*.136,y+h,z-r*.136];
  for(let i=0;i<n;i++){
    const a=skirt[i],b=skirt[(i+1)%n];
    m.tri(a,b,[x,y-h*.65,z],tint(col,.72));
    if(!m.near)m.tri(b,a,crown,col);
    else {
      const u=mix(a,crown,.32),v=mix(b,crown,.32);
      u[1]+=.27*h;v[1]+=.27*h;
      quad(m,b,a,u,v,tint(col,1+.073*noise(i+spin)),turf);
      m.tri(v,u,crown,tint(col,1.07));
    }
  }
}

// The thick, fissured trunks keep a crown of pines when the broadleaves
// lose their foliage. Branch tips sit in separate, asymmetric sprays.
function forest(m,trees){
  for(const [i,[x,z,y,h,evergreen]]of trees.entries()){
    const r=h*(evergreen?.017:.012),u=h*.036*noise(i+5),v=h*.035*noise(7-i);
    const start=[x,y-h*.216,z],mid=[x+u,y+h*.48,z+v],end=[x+.57*u,y+h*.915,z+v*1.297];
    const col=evergreen?[0x465c3b,0x3d613e,0x3a5941][i%3]:[0x7e9546,0x567534,0x75814d][i%3];
    if(!m.near){
      m.beam(start,end,r*2,bark);
      leaves(m,mid[0],y+.667*h,mid[2],h*.279,h*.373,i,col);
      continue;
    }
    m.rect(x+u*.233,z+v*.233,r*2.7+abs(u)*.57,r*2.7+abs(v)*.57,y+h*.864);
    const base=[x,y+h*.033,z],n=7;
    let a;
    for(const [p,d]of [[start,r*1.58],[base,r*1.164],[mid,r*.762],[end,r*.372]]){
      const b=seq(n).map(j=>[p[0]+d*cos(TAU*j/n),p[1],p[2]+d*sin(TAU*j/n)]);
      if(a)for(let j=0;j<n;j++){
        const k=(j+1)%n;
        quad(m,a[j],a[k],b[k],b[j],tint(0xd5cbc1,.879+.112*noise(7*i+j)),flutes);
      }
      a=b;
    }
    if(evergreen)for(let j=0;j<4;j++){
      const t=i+j*1.537;
      m.beam([x,y+r*1.77,z],[x+r*3.98*cos(t),y-.15,z+r*3.98*sin(t)],r,bark);
    }
    const branches=[];
    for(let j=0;j<7;j++){
      const a=(61*i+j)*2.3998,r=h*(.219-.015*j);
      const p=mix(mid,end,j*.119),q=[p[0]+r*cos(a),p[1]+h*(.023+.019*j),p[2]+r*sin(a)];
      const elbow=mix(p,q,.585);elbow[1]-=r*.24;
      m.beam(p,elbow,r*.084,bark);m.beam(elbow,q,r*.058,bark);
      branches.push([...q,r,a]);
    }
    const fill=()=>{
      for(const [j,[a,b,c,r,spin]]of branches.entries()){
        leaves(m,a,b,c,r,r*(evergreen?.482:.896),spin,tint(col,.87+.028*j));
        if(j<3)leaves(m,a+r*.52*sin(spin),b+.227*r,c-.56*r*cos(spin),r*.572,r*.352,spin+5,tint(col,1.14));
      }
      leaves(m,...end,h*.122,h*.169,i,tint(col,1.091));
    };
    if(evergreen)fill();
    else m.foliage(fill);
  }
}

function tuft(m,x,z,y,r,id,color=0x557136) {
  if(!m.near)return;
  for(let i=0;i<7;i++){
    const a=id+i*2.3998,d=r*(.814+noise(i+id*4)*.194);
    const u=cos(a),v=sin(a);
    const base=[x,y-.065,z],tip=[x+u*d,y+d*.616,z+v*d];
    const dir=s=>[x+u*d*.553+v*d*.193*s,y+d*.865,z+v*d*.553-u*d*.193*s];
    m.tri(base,dir(1),dir(-1),tint(color,.833));
    m.tri(tip,dir(-1),dir(1),tint(color,1.13));
  }
}

function brush(m,groves) {
  if(!m.near)return;
  for(const [i,[x,z,y,r]]of groves.entries()){
    m.foliage(()=>{
      for(let j=0;j<3;j++){
        const a=i+j*2.0944;
        leaves(m,x+.44*r*cos(a),y+r*.382,z+r*.32*sin(a),r*.732,r*(.58+.18*noise(i+j)),a,
          [0x637b42,0x778343,0x587a3e,0x537240][(i+j)%4]);
      }
    });
    m.rect(x,z,r*1.46,r*1.357,y+r*1.04);
    tuft(m,x+.85*r,z+.31*r,y,r*.618,i);
  }
}



// Neungin. The ridge has two recessed gables. The hips below their sills
// and both main slopes share the same edge curve so the four seams close.
function hermitageRoof(m) {
  const w=7.918,d=6.443,y=4.61,rise=2.775,joint=.561;
  const levels=m.near?[0,.141,.344,joint,.768,1]:[0,.266,joint,1];
  const main=(u,t,s)=>{
    const tip=u**4,rake=3.172*(1-(1-min(1,t/joint))**1.362);
    return [(w-rake)*u,y+rise*(.34*t+.66*t*t)+.724*tip*(1-.526*t),
      s*(1-t)*(d+.186*tip*(1-t))];
  };
  const hip=(u,t,s)=>{
    const [x,h,z]=main(s,t,1),k=(1-u*u)*(1-t/joint)**2;
    return [x-s*.152*k,h-.59*k,z*u];
  };
  function surface(sample,rows,n,frontEdge,flies) {
    const strip=t=>seq(n+1).map(i=>sample(2*i/n-1,t));
    const drop=flies?.39:.235;
    const seat=p=>[p[0]*.691,4.593+(p[1]-y)*.148,p[2]*.672];
    let a=strip(0);
    for(let i=0;i<n;i++){
      const p=a[i],q=a[i+1],u=at(p,p[1]-.124),v=at(q,q[1]-.124);
      m.face(p,q,v,u,0x443831);
      if(!m.near)continue;
      const j=at(p,p[1]-drop),k=at(q,q[1]-drop);
      quad(m,u,v,k,j,0xffe7d1,paint);
      const inner=seat(p),end=seat(q);
      quad(m,j,k,end,inner,0xb59c77,lime);
      const edge=p=>[p[0]*.89,4.062,p[2]*.875];
      quad(m,inner,end,edge(end),edge(inner),0xffe6ba,peony);
    }
    for(const t of rows.slice(1)){
      const b=strip(t);
      for(let i=0;i<n;i++)quad(m,a[i],a[i+1],b[i+1],b[i],tint(0xe1e4e1,1+.051*noise(t*73+i)),tiles);
      a=b;
    }
    if(!m.near)return;
    const count=n*5;
    for(let i=0;i<count;i++){
      if(!frontEdge&&i%2)continue;
      const u=2*(i+.53)/count-1,p=sample(u,0),b=sample(u,.167);
      const dx=b[0]-p[0],dz=b[2]-p[2],k=1/Math.hypot(dx,dz);
      const move=(q,x,h,z=0)=>[q[0]+k*(x*dz+z*dx),q[1]+h,q[2]+k*(z*dz-x*dx)];
      let prev;
      for(const t of rows){
        const v=sample(u,t),l=move(v,-.072,.026),c=move(v,0,.102),r=move(v,.072,.026);
        if(prev){
          m.face(prev[0],prev[1],c,l,0x797b78);
          m.face(prev[1],prev[2],r,c,0x454948);
        }else{
          const q=move(v,0,-.054);
          m.tri(l,c,q,0xc3bcaa);m.tri(c,r,q,0x928e84);
        }
        prev=[l,c,r];
      }
      // The back slope stops at the single row of rounded rafters. On the
      // other three faces, rectangular flying rafters continue to the eave.
      const inner=at(seat(p),seat(p)[1]-.13);
      const head=move(p,0,-drop-.028,flies?.395:-.059);
      const joint=mix(head,inner,.257);
      m.beam(inner,joint,.16,0xd9c6a3,6);
      m.beam(joint,head,.166,0x953b28,6);
      const tip=move(head,0,0,-.018);
      const cap=(q,rx,h,skin)=>quad(m,move(q,-rx,-h),move(q,rx,-h),move(q,rx,h),move(q,-rx,h),0xffeac4,skin);
      cap(tip,.089,.09,flower);
      quad(m,move(head,-.071,-.091),move(head,.071,-.091),move(joint,.071,-.086),move(joint,-.071,-.086),0xffeac4,peony);
      if(flies){
        const out=move(p,0,-.282,-.044),back=move(joint,0,.106);
        m.beam(out,back,.135,0xb45531);
        cap(move(out,0,0,-.016),.074,.074,flower);
        quad(m,move(out,-.062,-.105),move(out,.062,-.105),move(back,.062,-.119),move(back,-.062,-.119),0xffdfcf,paint);
      }
    }
  }
  for(const s of sides){
    surface((u,t)=>main(u,t,s),levels,m.near?10:5,s>0,s>0);
    surface((u,t)=>hip(u,t,s),levels.filter(t=>t<=joint),m.near?8:3,false,true);
    const peak=main(s,1,1),edge=main(s,joint,1),base=edge[1]-.115;
    const center=[peak[0],base,0];
    for(const end of sides){
      let prev=main(s,joint,end);
      m.tri(at(prev,base),prev,center,rust,cell,flutes);
      for(const t of levels.filter(t=>t>joint)){
        const q=main(s,t,end);
        m.tri(prev,q,center,0xb97754,cell,flutes);
        if(m.near){
          m.beam(at(prev,prev[1]-.105),at(q,q[1]-.105),.201,0xe6d8b9);
          m.beam(at(prev,prev[1]+.088),at(q,q[1]+.088),.226,0x716f66);
        }
        prev=q;
      }
      if(!m.near)continue;
      let a;
      for(const t of levels.filter(t=>t<=joint)){
        const p=main(s,t,end),b=at(p,p[1]+.118);
        if(a)m.beam(a,b,.234,0x767465,6);
        a=b;
      }
      for(let i=1;i<6;i++){
        const p=main(s,joint+(1-joint)*i/6,end),x=p[0]+s*.061;
        m.beam([x,base,p[2]],[x,p[1]-.16,p[2]],.064,0x64382b);
      }
    }
    if(m.near){
      const x=peak[0]+s*.085;
      m.beam([x,base,edge[2]],[x,base,-edge[2]],.179,rust);
      m.beam([x,base,0],[x,peak[1]-.129,0],.173,red);
    }
  }
  const n=m.near?12:4;
  for(let i=0;i<n;i++){
    const a=main(2*i/n-1,1,1),b=main(2*(i+1)/n-1,1,1);
    m.beam(at(a,a[1]+.119),at(b,b[1]+.119),.288,0x7f7968);
    if(m.near)m.beam(at(a,a[1]+.287),at(b,b[1]+.287),.114,0xaaa190);
  }
  if(m.near)for(const s of sides){
    const p=main(s,1,1);
    turned(m,p[0],0,[[p[1]+.14,.194],[p[1]+.302,.163,.86],[p[1]+.456,.091]],0x8a8576,7);
  }
}


// The projecting arms are assembled in layers from the post toward the
// eaves. Only the lower face and the curved outer end carry the floral paint.
function bracket(m,x,frontRow,full){
  m.frame(x,0,0,()=>{
    const width=full?1:.71;
    m.box(0,.072,.426*width,.467,3.518,3.784,0x6c3125);
    front(m,0,.328,.423*width,3.551,.183,0xffedce,peony);
    for(let j=0;j<(full?3:2);j++){
      const y=3.714+.218*j,w=(.725+j*.437)*width,z=.229+.308*j;
      m.box(0,z,w,.21,y+.147,y+.293,0x195046);
      front(m,0,z+.125,w,y+.144,.157,0xffe3ba,j===1?peony:paint);
      for(const s of sides){
        const a=s*w*.32;
        m.box(a,z,.148,.236,y+.035,y+.151,0x873625);
        front(m,a,z+.14,.157,y+.038,.105,0xf0d9b4,flower);
      }
      const nose=[0,y+.223,z+.377],neck=[0,y+.056,z+.129];
      m.beam([0,y+.125,-.053],neck,.158,0x74382c);
      m.beam(neck,nose,.151,0xae3c22,6);
      const p=(s,u)=>[s*.084,u[1]-.109,u[2]+.028];
      quad(m,p(-1,neck),p(1,neck),p(1,nose),p(-1,nose),0xffe6ca,peony);
      front(m,0,nose[2]+.032,.169,y+.14,.164,0xfff0d1,frontRow?flower:paint);
    }
  });
}

function timberWall(m,w,bays,kind) {
  const dx=w/bays;
  for(let i=0;i<bays;i++){
    const x=(i+.5)*dx-w/2,span=dx-.314;
    const face=kind==='front',door=face||kind==='side'&&i===1;
    front(m,x,.057,span,1.668,1.817,face?0xf0edeb:0xe0d6be,paper);
    if(!m.near)continue;
    // The narrow lattice panels are staggered between the white paper bays.
    const u=x+(i===0||!face?0:i===1?.579:i===2?.53:.04);
    if(door){
      const col=i===0?0x95633d:0x532d26;
      m.box(u,.095,.762,.096,1.606,3.514,col);
      front(m,u,.164,.637,1.908,1.46,i===0?0xfff3d7:0xdac6b5,lattice);
      front(m,u,.163,.597,1.702,.153,0xc59164,flutes);
      for(const v of [1.85,2.44,3.354])m.box(u,.155,.726,.084,v,v+.061,col);
      for(const s of sides)m.box(u+s*.357,.132,.067,.115,1.659,3.449,tint(col,.788));
      const handle=u+.229;
      m.disc(handle,.213,.046,2.276,2.364,0x322924,6);
      m.beam([handle,2.322,.251],[handle,2.228,.263],.04,0xcc9645);
    }else m.box(x,.1,.074,.088,1.611,3.527,rust);
    for(const [y,h]of [[1.552,.132],[3.44,.156],[3.61,.186],[4.073,.347]]){
      const z=y>4?.619:.094;
      m.box(x,z,dx,.246,y,y+h,y>4?rust:red);
      if(y>3.52)front(m,x,z+.144,dx,y,h,0xffe2c4,y>4?paint:peony);
    }
    if(face){
      front(m,x,.885,.543,4.091,.386,0xffe7cc,mask);
      bracket(m,x,false,false);
    }
  }
  for(let j=0;j<=bays;j++){
    const x=j*dx-w/2;
    // Return elevations share their corner posts with the long faces.
    if(kind!=='side'||(j&&j<bays)){
      if(!m.near)m.box(x,0,.317,.343,1.555,4.111,red);
      else{
        turned(m,x,0,[[1.544,.243],[1.656,.233,.931],[1.714,.18]],0xccbba5,8,grain);
        turned(m,x,0,[[1.672,.189],[3.477,.159,.953],[3.74,.19,.786]],red,10);
        m.box(x,0,.379,.36,3.659,4.159,0x803b28);
      }
    }
    if(m.near)bracket(m,x,kind==='front',kind!=='back');
  }
}

function neunginHall(m){
  m.rect(0,0,9.806,7.716,8.18);
  m.box(0,0,9.403,7.317,1.546,4.375,rust);
  m.box(0,0,9.924,8.031,4.028,4.819,0x523322);
  for(const s of sides){
    m.frame(0,s*3.65,s<0?PI:0,()=>timberWall(m,9.4,4,s>0?'front':'back'));
    m.frame(s*4.7,0,-s*PI/2,()=>timberWall(m,7.3,3,'side'));
  }
  hermitageRoof(m);
}

function foundation(m){
  // The lower ledge meets the graded hillside via a shallow flight and a
  // steeper flight. Their final narrow landing blends back into the slope.
  m.tread(0,9.275,16.26,7.93,.16);
  slab(m,0,9.275,16.26,7.93,-1.06,.16,0xd1c9b8,wall,0xd0c2ab,soil);
  if(m.near){
    for(let i=0;i<6;i++)for(let j=0;j<3;j++){
      const x=(i-2.5)*2.71,z=5.31+(j+.5)*(7.93/3),w=1.355,d=7.93/6;
      const col=tint(0xe7ddca,.961+.059*noise(19*i+j));
      quad(m,[x-w,.183,z+d],[x+w,.183,z+d],[x+w,.183,z-d],[x-w,.183,z-d],col,
        (i===0||i===5)&&j!==0?turf:soil);
    }
    for(const s of sides)for(let i=0;i<5;i++){
      const x=(i-2)*3.22;
      if(s===1&&x<-.7&&x>-6.8)continue;
      if(s===1)front(m,x,13.269,3.22,-.948,1.071,tint(ash,.95+.081*noise(i)),wall);
      else front(m,x,5.284,3.22,-.956,1.056,ash,wall);
    }
  }
  stairs(m,-4.5,13.24,2.74,6.33,.16,-.912,6,7);
  stairs(m,-4.5,19.57,2.31,10.04,-.912,-5.944,28,53);
  stairs(m,-4.5,29.61,2.27,.5,-5.944,-6.12,1,71);

  m.tread(0,0,13.36,10.66,1.56);
  slab(m,0,0,13.32,10.62,-.543,1.234,0xeee5cf,wall);
  slab(m,0,0,13.295,10.594,1.211,1.448,0xebdbc3,grain);
  slab(m,0,0,13.362,10.66,1.435,1.56,0xe6decd,lime);
  if(m.near){
    for(let i=0;i<4;i++){
      const x=(i-1.5)*3.33;
      front(m,x,5.333,3.33,.102,1.106,tint(0xf4ebdc,.962+.072*noise(i)),wall);
      for(let j=0;j<2;j++){
        const u=x+(j-.5)*1.665;
        front(m,u,5.323,1.641,1.218,.193,tint(ash,.951+.036*noise(i+j)),grain);
      }
    }
    for(const x of [.412,3.41]){
      front(m,x,5.365,.229,1.035,.313,0x362f2b);
      front(m,x,5.382,.17,1.056,.259,0x171614);
      m.box(x,5.368,.322,.108,1.35,1.429,0xd6c0a3);
    }
  }
  if(m.near)for(let i=0;i<18;i++){
    const x=(i-8.5)*.726;
    if(x>-2.764&&x<.34)continue;
    const y=.65+.065*noise(i*5);
    ledge(m,x,5.294,.445,.185,.042,y,tint(ash,.97+.064*noise(i)),85+i,false);
    if(i===9||i===13){m.rect(x,5.375,.817,.26,.761);continue;}
    ledge(m,x,5.272,.431,.17,y-.045,1.216+.047*noise(i+6),0xe6ded0,17+i,false);
    m.rect(x,5.375,.817,.26,1.21);
  }
  stairs(m,-1.232,5.33,2.214,3.42,1.56,.16,8,18,false);
}


// Pale, fractured fins above the tree line. The base of each fin extends
// below the rising DEM. An inset and a projecting course break up the face.
function ridge(m,x,z,y,w,d,h,tilt,seed) {
  const n=m.near?8:5;
  m.block(seq(8).map(i=>[x+w*.904*cos(i*PI/4),z+d*.991*sin(i*PI/4)]),y+h);
  const rows=m.near?[[0,1.06],[.482,.889],[.651,.684],[.729,.741],[.93,.382],[1,.221]]:
    [[0,1],[.622,.742],[1,.227]];
  let prev;
  for(const [a,k]of rows){
    const p=seq(n).map(i=>{
      const t=TAU*i/n+seed,v=k*(1+.144*noise(i+seed));
      return [x+tilt*a+w*v*cos(t),y+h*(a+.063*noise(i*2+seed+a)),z+d*(v*sin(t)-.23*a)];
    });
    if(prev)for(let i=0;i<n;i++){
      const j=(i+1)%n,v=noise(seed*3+i*11+a);
      const c=tint(0xe3e4df,.721+.279*a+.116*v);
      quad(m,prev[i],prev[j],p[j],p[i],c,v<-.63?stone:grain);
      if(m.near&&a>.6&&v<-.1){
        const outward=q=>[q[0]+(q[0]-x-tilt*a)*.027,q[1],q[2]+(q[2]-z)*.027];
        const u=outward(mix(prev[i],prev[j],.213)),v=outward(mix(p[i],p[j],.25));
        const r=outward(mix(prev[i],prev[j],.29));
        m.tri(u,v,r,0x8a8477);
      }
    }
    prev=p;
  }
  for(let i=0;i<n;i++)m.tri(prev[i],prev[(i+1)%n],[x+tilt,y+h,z-.23*d],0xdad8c7);
}

export function neunginHermitage(m){
  foundation(m);
  neunginHall(m);
  ridge(m,-13.63,-20.21,-.3,6.91,5.937,21.14,1.919,1.916);
  ridge(m,-7.67,-19.275,.02,5.84,5.326,16.83,.767,5.117);
  ridge(m,-1.576,-21.1,.091,6.57,5.22,16.702,1.872,2.334);
  ridge(m,6.212,-19.43,.187,6.307,5.481,17.94,1.118,4.24);
  if(m.near){
    ridge(m,-15.39,-16.54,-.392,3.377,3.895,13.91,1.247,2.44);
    ridge(m,-11.78,-17.60,-.252,2.938,3.791,19.233,2.307,9.431);
    ridge(m,-2.447,-17.93,-.646,3.757,3.37,12.86,-1.685,3.324);
    ridge(m,10.815,-18.95,.637,4.242,4.517,15.85,1.071,6.916);
    for(let j=0;j<14;j++){
      const x=-14.1+j*2.042,z=-10.916+.835*noise(j);
      ledge(m,x,z,1.422+.218*noise(j*2),1.61,-.372,1.719+.92*noise(j+6),0xc4c3a8,j*2.34);
    }
    for(const s of sides)for(let j=0;j<13;j++){
      const z=13.743+j*1.336,x=-4.5+s*(1.98+.166*noise(j));
      const y=z<19.57?.16-(z-13.24)*.169:-.912-(z-19.57)*.501;
      ledge(m,x,z,.583+.07*noise(j+17),.83,y-1.322,y+.248+.116*noise(j+3*s),0xcfc4ae,22+j+s*41);
      if(j%3!==1)tuft(m,x+.312*s,z-.348,y+.074,.27+.109*noise(j),j+13*s);
    }
    for(let j=0;j<15;j++){
      const x=-7.691+j*1.1;
      if(x>-6.65&&x<-2.882)continue;
      const y=.091+.061*noise(4*j);
      ledge(m,x,13.201,.722,.229,-.717,y,0xd2c7b3,j+25,false);
      tuft(m,x+.191,13.492,-.431,.404,j);
    }
    for(let i=0;i<24;i++){
      const x=(i%2===0?1:-1)*(7.32+.387*noise(i)),z=-4.72+(i>>1)*.839;
      tuft(m,x,z,.009,.398+.181*noise(i+12),i);
    }
  }
  forest(m,[
    [6.892,11.947,.182,15.79,true],[-10.35,.793,0,11.55,true],[9.747,-5.805,.089,13.58,true],
    [-12.784,-8.233,.111,9.37,false],[-6.033,-8.661,0,10.87,false],[-1.453,-9.445,0,9.262,false],
    [4.745,-9.242,.191,8.39,false],[12.193,2.46,.136,8.47,false],
    [-9.815,13.3,-.611,8.315,true],[-12.762,6.616,-.006,9.371,false],
    [5.849,18.529,-1.14,9.325,false],[-10.631,24.934,-4.37,11.237,true],
    [1.923,27.861,-5.756,9.37,true],
  ]);
  brush(m,[[-10.56,-4,.12,1.1],[-9.981,4.345,0,1.21],[-10.514,8.217,0,1.21],
    [-9.997,11.663,-.254,1.115],[4.265,15.16,-.692,1.427],
    [2.274,15.316,-.689,1.28],[1.083,14.72,-.566,.754],[7.118,16.124,-.774,1.487],
    [-8.334,15.61,-.781,1.518],[-12.041,11.36,-.242,2.345],[-11.08,7.369,.024,1.846],[10.913,6.21,.021,1.394],[9.85,3.313,.011,1.281],
    [-6.272,-8.171,0,1.384],[-1.067,-7.511,0,1.12],[2.673,-8.46,.034,1.566],
    [7.701,-7.14,.016,1.458],[7.245,14.387,-.578,1.366],[-8.631,18.417,-1.14,1.475],
    [1.668,19.163,-1.32,1.395],[-9.532,26.537,-4.927,1.231]]);
}


// Mahayon. Two of the freestanding monuments have a scalloped cloud-shaped
// head with a raised mask. The middle monument has a carved roof instead.
function cloudHead(m,y,scale) {
  const half=m.near?[[.129,.742],[.235,.697],[.295,.643],[.337,.565],[.426,.508],
    [.467,.417],[.464,.334],[.525,.257],[.531,.166],[.483,.081],[.386,.034]]:
    [[.277,.663],[.493,.347],[.481,.063]];
  const rim=[[0,.824],...half,[0,.016],...half.map(([x,h])=>[-x,h]).reverse()];
  const pt=(x,h,z)=>[scale*x,y+scale*h,scale*z];
  const outline=(r,z)=>rim.map(([x,h])=>pt(x*r,.33+(h-.33)*r,z));
  const color=0xd2b898;
  let prev;
  for(const [k,z]of (m.near?[[.937,-.252],[1,-.199],[1,.194],[.936,.258]]:[[1,-.216],[1,.22]])){
    const ring=outline(k,z);
    if(prev)for(let i=0;i<ring.length;i++){
      const j=(i+1)%ring.length;
      quad(m,prev[i],prev[j],ring[j],ring[i],tint(color,.991+.034*noise(i)),grain);
    }
    if(k<1||!m.near){
      for(let i=0;i<ring.length;i++){
        m.tri(ring[i],ring[(i+1)%ring.length],pt(0,.33,z),tint(color,.893+.065*noise(i)),cell,grain);
      }
    }
    prev=ring;
  }
  if(!m.near)return;
  // Cross-section of a chiseled scroll: a shadow side, a narrow bright ridge,
  // and a worn shoulder returning to the face.
  function curl(path,r,shade,side=1) {
    let prev;
    for(let i=0;i<path.length;i++){
      const [x,h]=path[i],[a,b]=path[max(0,i-1)],[u,v]=path[min(path.length-1,i+1)];
      const f=r/Math.hypot(u-a,v-b),dx=(v-b)*f,dy=(a-u)*f;
      const e=(t,k)=>pt(x+t*dx,h+t*dy,k*side);
      const p=[e(-1,.261),e(0,.3),e(1,.261)];
      if(prev){
        quad(m,prev[0],prev[1],p[1],p[0],tint(shade,.52),grain);
        quad(m,prev[1],prev[2],p[2],p[1],tint(shade,1.22),grain);
      }
      prev=p;
    }
  }
  function bead(x,h,z,r,k,c,n=8) {
    const row=seq(n).map(i=>pt(x+r*cos(i*TAU/n),h+r*sin(i*TAU/n),z));
    for(let i=0;i<n;i++)m.tri(row[i],row[(i+1)%n],pt(x,h,z+k),tint(c,1+.13*sin(i*TAU/n)),cell,grain);
  }
  for(const s of sides){
    const flip=q=>q.map(([x,h])=>[x*s,h]);
    const brow=flip([[.034,.448],[.119,.516],[.204,.523],[.281,.49],[.337,.421],[.293,.358],[.209,.384]]);
    const wave=flip([[.021,.143],[.16,.124],[.269,.197],[.364,.236],[.427,.202],[.379,.137],[.316,.148]]);
    const cloud=flip([[0,.594],[.084,.562],[.138,.617],[.203,.612],[.236,.56]]);
    curl(brow,.028,0xe3caac);
    curl(wave,.032,0xd7b792);
    curl(cloud,.031,color);
    curl(wave,.027,0xd1b08a,-1);
    curl(brow,.028,0xcdae8c,-1);
    curl(flip([[0,.188],[.107,.203],[.222,.287],[.337,.295],[.358,.341]]),.031,color);
    curl(flip([[.013,.357],[.052,.421],[.106,.455],[.183,.411]]),.022,0xdcbe95);
    curl(flip([[.084,.265],[.161,.239],[.235,.238],[.307,.276]]),.018,0xe9ccab);
    bead(.111*s,.382,.26,.068,.035,0x8b7358);
    bead(.111*s,.382,.275,.041,.021,0xf0d7af,6);
    bead(.089*s,.28,.26,.051,.022,0x8c7158,6);
  }
  for(const side of sides){
    const edge=outline(.919,.278*side),ridge=outline(.843,.285*side),groove=outline(.773,.266*side);
    for(let j=0;j<rim.length;j++){
      const k=(j+1)%rim.length;
      quad(m,edge[j],edge[k],ridge[k],ridge[j],0xe8cbac,grain);
      quad(m,ridge[j],ridge[k],groove[k],groove[j],0x91765a,stone);
    }
  }
  bead(0,.675,.261,.079,.063,0xd7b685);
  bead(0,.332,.261,.091,.081,0xe6c4a3);
  bead(0,.208,.265,.064,.06,0xdec2a1);
}

function stoneCanopy(m,y) {
  // The carved stone roof follows both axes of the tablet. Its shoulders
  // turn up at the corners and the small central gables continue the ridge.
  const edge=(u,v,k)=>{
    const turn=u**4+v**4;
    return [u*(.567+.066*k),y+.02+.176*k+turn*(.039+.039*k),v*(.335+.052*k)];
  };
  const count=m.near?8:4;
  for(const s of sides){
    const row=(t,u)=>mix(edge(u,s,1),[u*.336,y+.476+.067*u**4,0],t);
    const side=(t,u)=>mix(edge(s,u,1),[s*.336,y+.543,0],t);
    for(let i=0;i<count;i++){
      const a=2*i/count-1,b=a+2/count;
      for(const q of [(u,k)=>edge(u,s,k),(u,k)=>edge(s,u,k)]){
        const p=q(a,0),r=q(b,0),end=q(b,1),beg=q(a,1);
        m.tri(p,r,[0,y-.013,0],0x968573,cell,grain);
        quad(m,p,r,end,beg,0xcebeac,grain);
      }
      const u=row(0,a),v=row(0,b),p=row(.58,a),q=row(.58,b);
      p[1]-=.066*(1-a**4);q[1]-=.066*(1-b**4);
      quad(m,u,v,q,p,0xbdb6a9,grain);
      quad(m,p,q,row(1,b),row(1,a),0xd6c9b4,grain);
      m.tri(side(0,a),side(0,b),side(1,0),0xcebdab,cell,grain);
      if(!m.near)continue;
      m.beam([u[0],u[1],u[2]+s*.008],[v[0],v[1],v[2]+s*.008],.057,0xd7c4ad);
      m.beam(side(0,a),side(0,b),.057,0xc9baac);
    }
    if(!m.near)continue;
    for(const a of sides){
      const l=edge(s,a,1),u=mix(l,side(1,0),.61);
      m.beam(l,u,.082,0xc7bba9);
      m.beam(u,side(1,0),.088,0xd3bdab);
      m.beam(l,[l[0]+.041*s,l[1]+.104,l[2]+.023*a],.07,0xd3c8b9);
    }
    m.beam([0,y+.51,0],[s*.339,y+.582,0],.09,0xe0cdb8);
  }
}

function tablet(m,x,z,a,foot,h,w,d,kind){
  const y=foot+h,light=kind===2;
  ledge(m,x,z,kind===0?1.315:1.047,kind===2?.782:.96,-.269,foot,
    kind===2?0xb7aa96:0xb1a899,kind+1.494);
  m.frame(x,z,a,()=>{
    m.rect(0,0,w,d,y);
    const side=light?0xcbbfaa:0x373747,frontColor=light?0xe8dcc6:0x3f414e;
    const corners=[[-w/2+.031,d/2],[w/2-.031,d/2],[w/2,d/2-.031],[w/2,-d/2+.031],
      [w/2-.031,-d/2],[-w/2+.031,-d/2],[-w/2,-d/2+.031],[-w/2,d/2-.031]];
    for(let i=0;i<8;i++){
      const [u,v]=corners[i],[r,s]=corners[(i+1)%8],l=[u,foot-.032,v],p=[r,foot-.032,s];
      const c=i%2?side:i%4?tint(side,.836):frontColor;
      quad(m,l,p,at(p,y+.064),at(l,y+.064),c,light?lime:grain);
    }
    if(m.near){
      if(light){
        for(const k of [0,.129]){
          const n=k?6:12;
          for(let j=0;j<n;j++){
            const a=foot+h*.145+j*.079;
            const x=k+.014*noise(j+3);
            front(m,x,d*.5+.015,.064,a,.029,tint(0xd1bfae,1+.076*noise(j)),grain);
            front(m,x-.021,d*.5+.019,.026,a+.024,.046,tint(0xd3c7b8,1+.122*noise(j)),grain);
          }
        }
      }else for(const sign of sides){
        m.frame(0,0,sign>0?0:PI,()=>{
          front(m,0,d/2+.016,w-.087,foot+.034,h-.083,0xf2efeb,sign>0&&kind===1?band:rubbing);
          front(m,0,d/2+.018,w-.069,y-.066,.081,0x393740,grain);
        });
        m.frame(0,0,sign*PI/2,()=>{
          front(m,0,w/2+.017,d-.085,foot+.049,h*.841,0xbfbfcb,rubbing);
        });
      }
    }
    if(kind===1)stoneCanopy(m,y);
    else cloudHead(m,y,light?.798:1);
  });
}


function bells(m,x,z,y,a) {
  const c=0x4f7944;
  tuft(m,x,z,y,.289,a,c);
  const tip=[x+.142*cos(a),y+.413,z+.142*sin(a)];
  m.beam([x,y-.054,z],tip,.031,c);
  m.foliage(()=>{
    for(let i=0;i<3;i++){
      const u=a+i*2.39;
      const p=[tip[0]+.081*cos(u),tip[1]-.026*i,tip[2]+.081*sin(u)];
      m.beam(tip,p,.029,c);
      const bell=seq(5).map(j=>[p[0]+.055*cos(u+TAU*j/5),p[1]-.129,p[2]+.055*sin(u+TAU*j/5)]);
      for(let j=0;j<5;j++){
        const b=bell[j],d=bell[(j+1)%5];
        const q=mix(p,b,.35),r=mix(p,d,.35);
        m.tri(p,q,r,0x554985);
        m.face(q,b,d,r,j%2?0x8060aa:0x9578b5);
        const e=mix(b,d,.5);
        m.tri(b,d,at(e,e[1]-.034),0xb795cf);
      }
    }
  });
}

function meadow(m) {
  const y=1.068;
  m.tread(0,0,11.82,17.72,y);
  slab(m,0,0,11.79,17.69,-.404,y-.043,0x877c67,stone);
  const tile=(x,z,w,d,h,col,tex)=>{
    quad(m,[x-w,h,z+d],[x+w,h,z+d],[x+w,h,z-d],[x-w,h,z-d],col,tex);
  };
  if(m.near){
    for(let i=0;i<6;i++)for(let j=0;j<9;j++){
      const k=i+6*j,x=(i-2.5)*1.97,z=(j-4)*17.72/9;
      tile(x,z,.985,17.72/18,y,tint(0xdbe3cc,.91+.095*noise(k)),turf);
      if(i===0||i===5||j===8)continue;
      for(let a=0;a<5;a++)tuft(m,x+.873*noise(k*2+a),z+.855*noise(k+7*a),y,.177+.051*noise(k-a),k+a,
        a%2?0x758b3d:0x4d6e32);
    }
  }else tile(0,0,5.91,8.86,y,0xc9d1b2,turf);

  function facing(length){
    const count=length>14?8:6;
    for(let j=0;j<4;j++){
      const n=count+j%2;
      let l=-length/2;
      for(let i=0;i<n;i++){
        const r=i===n-1?length/2:((i+1)/n-.5)*length+.174*noise(j*4+i);
        const h=y-j*.267;
        slab(m,(l+r)*.5,-.113,r-l-.025,.267+.041*noise(i*3+j),h-.292,h-.024,
          tint(0xe5dfd7,.941+.079*noise(i+j*7)),grain);
        l=r;
      }
    }
  }
  for(const s of sides){
    if(m.near){
      m.frame(0,8.86*s,s<0?PI:0,()=>facing(11.82));
      m.frame(5.91*s,0,-s*PI/2,()=>facing(17.72));
    }
    // Pairs of displaced rails stand free of the approach and the stairs.
    const x=4.046*s,z=9.786,a=.041*s;
    m.frame(x,z,a,()=>{
      for(const side of sides){
        const h=side*s>0?.741:.657;
        m.frame(1.096*side,0,side*.087,()=>{
          slab(m,0,0,.263,.341,-.173,h,ash,stone);
          m.rect(0,0,.27,.349,h);
        });
      }
      m.rect(0,-.121,2.137,.319,.586);
      slab(m,0,-.121,2.137,.319,.367,.586,ash,grain);
      if(m.near){
        for(const side of sides)slab(m,side*.806,-.131,.316,.256,-.106,.423,ash,stone);
        tuft(m,1.251,.142,0,.41,18+s);
      }
    });
  }
  const post=(x,z,i)=>{
    const h=y+.157+.036*noise(i+4),w=.58+.056*noise(i*7);
    const u=x+.069*noise(i*6),v=z+.064*noise(i+6);
    m.frame(u,v,.074*noise(i+2),()=>{
      m.tread(0,0,w,.536,h);
      slab(m,0,0,w,.536,y-.046,h,tint(ash,.982+.066*noise(i)),grain);
      if(m.near){
        front(m,0,.283,w-.04,h-.092,.074,0xa8a291,stone);
        tuft(m,w*.604,.196,y,.244,i+12);
      }
    });
  };
  for(const s of sides){
    for(let i=0;i<7;i++)post(s*5.124,(i-3)*2.567,i+14+s*6);
    for(let i=-1;i<2;i++)post(3.416*s,i*7.664,i+42+s);
    post(s*1.708,-7.659,27+s);
  }
  post(0,-7.659,61);
  if(m.near)for(const s of sides)for(let j=0;j<38;j++){
    const x=s*(5.269+.461*noise(j+s)),z=7.984*noise(j+36*s);
    tuft(m,x,z,y,.246+.028*noise(j*12),j);
  }

  m.tread(0,11.983,4.256,1.308,.12);
  slab(m,0,11.983,4.256,1.308,-.144,.12,0xcbbaa2,stone,0xdbd2af,soil);
  stairs(m,0,8.86,3.637,2.481,y,.12,5,198);
}

// Irregular edge of the russet, worn clearing. The strip runs between the
// tablet group and the wooded bank and ends against the old stair landing.
function path(m) {
  const stations=[
    [-2.521,-1.616,35.449],[-3.105,-1.348,32.421],[-3.67,-1.612,29.173],[-3.68,-2.01,25.67],[-4.03,-1.152,24.158],[-5.16,.352,23.1],[-6.461,1.068,22.38],
    [-7.529,1.634,21.18],[-7.346,1.968,20.294],[-7.994,2.122,19.58],[-7.812,2.662,18.999],
    [-7.51,2.398,18.36],[-.813,2.197,17.66],[-.52,1.95,16.889],[-.658,2.136,16.193],
    [-.811,2.111,15.045],[-1.268,1.964,13.914],[-2.361,2.01,12.97],[-1.816,2.121,12.364],
  ];
  let prev;
  for(const [l,r,z]of stations){
    const h=.043-max(0,z-26.06)*.101;
    const p=seq(4).map(i=>[l+(r-l)*i/3,h,z]);
    if(prev)for(let j=0;j<3;j++)quad(m,prev[j],prev[j+1],p[j+1],p[j],
      tint(0xeae5d6,.975+.038*noise(z+j)),soil);
    prev=p;
    if(m.near)for(const x of [l,r]){
      const f=x<0?-1:1;
      for(let j=0;j<5;j++){
        const u=x+f*(.074+.12*noise(7+j*4+z)),v=z+.569*noise(26*z+j);
        const a=[u,h,v],b=[u+.24*f,h,v+.18];
        m.tri(a,b,[u+.27*f,h,v-.086],0xc2ce9e,cell,turf);
      }
    }
  }
}

export function mahayonSteles(m){
  meadow(m);
  path(m);
  tablet(m,-6.681,18.294,-.286,.819,1.689,.681,.329,0);
  tablet(m,-5.162,16.938,-.274,.946,1.481,.533,.242,1);
  tablet(m,-1.612,17.184,.336,.651,1.341,.533,.274,2);
  for(const [j,[x,z,w,d,h]]of [
    [-7.938,18.076,.967,.924,.633],[-5.366,18.019,.784,.631,.547],
    [-4.437,17.883,.643,.621,.417],[-3.665,17.862,.723,.537,.564],
    [-2.776,17.691,.634,.481,.458],[-1.991,15.991,1.073,.872,.731],
    [-3.409,16.468,.818,.783,.512],[-6.813,16.714,1.067,1.028,.839],
    [-8.561,20.05,.897,.965,.421],[4.488,21.495,.837,.638,.51],
  ].entries()){
    if(!m.near&&j>4)break;
    ledge(m,x,z,w,d,-.158,h,0xb3a18d,52+j);
    if(!m.near)continue;
    const u=x+w*(.264+.432*noise(j+9)),v=z+d*(.763+.149*noise(j+31));
    const r=.371+.124*noise(j*13),k=.226+.115*noise(j*8);
    ledge(m,u,v,r,.344+.061*noise(j+4),-.102,k,0xbab09c,36+j);
    tuft(m,u-r*.86,v+.042,.038,.269+.092*noise(j*2),j);
    if(j%2)tuft(m,u+r*.815,v-.114,.094,.331,j,0x839546);
  }
  if(m.near){
    for(const [i,[x,z,w,h]]of [[-4.938,18.349,.322,.305],[-4.105,18.317,.398,.322],
      [-3.042,18.156,.439,.297],[-2.681,18.191,.302,.225]].entries()){
      ledge(m,x,z,w,w*.715,-.09,h,0xccb69a,i+36.27);
      tuft(m,x+w*.575,z+.138,.078,.228,i);
    }
  }
  forest(m,[
    [-7.747,14.133,.056,12.463,true],[-1.393,14.372,.043,12.863,true],
    [-9.877,18.275,.016,13.18,false],[-6.615,12.767,.046,9.616,false],
    [-11.816,22.037,.023,10.133,true],[5.227,18.003,.039,11.272,false],
    [7.413,23.572,-.058,11.43,true],[4.143,25.413,-.012,9.471,false],
    [-7.851,24.815,-.041,11.291,false],[-12.961,7.153,.17,11.456,true],
    [9.224,8.411,-.052,10.061,false],[-8.974,-3.583,.037,11.953,false],
    [8.744,-4.132,.058,11.829,true],[-5.147,-12.481,.034,12.561,false],
    [4.763,-11.922,.024,9.539,true],[-9.742,29.852,-.532,10.56,true],
    [-12.748,15.133,.07,10.459,true],[-10.221,5.286,.141,8.217,false],
    [8.447,14.108,-.182,11.103,true],[1.71,-14.571,.635,7.119,false],
  ]);
  brush(m,[[-9.772,15.731,.073,1.45],[-7.367,15.042,.041,1.852],[-5.914,15.306,.016,1.169],
    [-3.648,15.048,0,1.393],[-2.071,14.367,.03,1.36],[-8.356,19.374,.026,1.167],
    [4.682,15.296,.035,1.26],[5.569,19.083,.032,1.311],[-9.351,21.808,.06,1.366],
    [-7.391,22.661,.035,1.218],[5.911,23.67,-.04,1.321],[-5.374,25.014,-.013,1.088],
    [-10.824,12.976,.044,2.294],[-12.327,10.368,.181,1.762],
    [-7.378,7.764,.071,1.71],[-7.804,5.958,.039,1.267],[-8.879,3.136,.017,1.653],
    [-3.566,13.67,.017,1.826],[-8.929,23.175,.013,1.781],[-8.936,26.872,-.138,1.107],
    [4.592,24.759,-.012,1.417],[4.229,28.624,-.336,1.317],[3.63,30.912,-.619,1.415],
    [7.223,3.068,.028,1.061],[-7.518,2.617,.043,1.151],[6.62,-10.054,.03,1.447]]);
  if(!m.near)return;
  // Young trees and drooping sprays behind the tablets close the gaps below
  // the high canopy without obscuring the standing stones or the path.
  for(const [i,[x,z,h]]of [[-8.358,15.615,5.69],[-10.238,11.244,4.86],
    [-3.966,14.137,5.428],[-2.519,13.131,6.48],[-11.671,18.112,6.92],
    [-6.539,12.629,5.86],[4.314,16.14,5.682]].entries()){
    m.rect(x,z,.228,.228,h);
    m.beam([x,-.33,z],[x,h,z],.112,bark,5);
    for(let j=0;j<9;j++){
      const a=2.4*j+.072*i,r=1.519-.124*j,t=h*(.233+j*.084);
      const u=x+cos(a)*r,v=z+sin(a)*r;
      m.beam([x,t,z],[u,t+.617,v],.063,bark);
      leaves(m,u,t+.649,v,r*.942+.421,.67+.222*noise(i*6+j),a,
        [0x4e7939,0x426f3a,0x547839,0x3d673d][(i+j)%4]);
    }
    leaves(m,x,h-.133,z,.671,.691,i,0x5c834c);
  }
  for(const s of sides){
    for(let j=0;j<22;j++){
      const a=s*(3.941+1.618*noise(38+j)),z=9.764+1.106*noise(33-j);
      tuft(m,a,z,0,.358,j);
    }
    for(let j=0;j<6;j++){
      const x=s*(2.566+j*.43);
      bells(m,x,10.595+.267*noise(j),.025,j*4+s);
    }
    for(let j=0;j<18;j++)tuft(m,s*(6.557+.297*noise(j)),8.694*noise(j+16),.029,.415,j*4);
  }
}
