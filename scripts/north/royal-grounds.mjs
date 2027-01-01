// Two hillside courts, as preserved. Local metres are east and south before
// the site rotation. All surface patterns are drawn in cell 7 of treasures.
import { PI, TAU, cos, sin, min, max, abs, mix, turn, tint, TEX } from './model-kit.mjs';

const signs=[-1,1],series=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const white=0xffffff,silver=0xd5d4ca,shade=0x63635b,pale=0xf8f3e5;
const root=0x655442,hay=0xbca35b,dust=0xa4976b;
const jade=0x365535,oak=0x759043,fern=0x718447,sprig=0x92a050;
const granite=[193,5,57,87],faceStone=[155,100,96,53],ash=[96,161,74,90];
const turf=[4,148,84,103],straw=[179,161,72,90];
const title=[5,6,76,132],reverse=[86,6,61,132],marker=[153,6,33,86];
const half=PI/2;
function random(u,v=0){
  const a=sin(u*121.219+v*83.811+.741)*21398.153;
  return a-Math.floor(a);
}
function uv([x,y,w,h],a,b){
  return [(x+a*w-2.304)/251.392,1-(y+(1-b)*h-2.304)/251.392];
}
const quad=(x,z,w,d,y)=>[[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],
  [x+w/2,y,z-d/2],[x-w/2,y,z-d/2]];
function skin(m,p,c,mat,flip=false){
  if(!m.near||!mat){m.face(...p,c);return;}
  const a=flip?1:0;
  m.face(...p,c,TEX.tower,[uv(mat,a,0),uv(mat,1-a,0),uv(mat,1-a,1),uv(mat,a,1)]);
}
function sheet(m,x,z,w,d,y,c,mat){
  skin(m,quad(x,z,w,d,y),c,mat);
}
function belt(m,p,q,c,mat){
  for(let i=0;i<p.length;i++){
    const j=(i+1)%p.length;
    skin(m,[p[i],p[j],q[j],q[i]],c,mat,i%2);
  }
}
function cap(m,p,c,mat){
  if(p.length===4){skin(m,p,c,mat);return;}
  for(let j=2;j<p.length;j++)m.tri(p[0],p[j-1],p[j],c);
}
function polar(x,z,y,r,a){return [x+r*sin(a),y,z+r*cos(a)];}
function ellipse(x,z,h,w,d,n,a){
  return series(n,i=>[x+w*sin(a+TAU*i/n),h,z+d*cos(a+TAU*i/n)]);
}
// Each row gives absolute elevation, radii and optional offsets of its centre.
function carve(m,x,z,rows,c,n=8,mat=granite,start=0,lid=true){
  let p;
  for(const [y,w,d=w,dx=0,dz=0,col=c] of rows){
    const q=ellipse(x+dx,z+dz,y,w,d,n,start);
    if(p)belt(m,p,q,col,mat);
    p=q;
  }
  if(lid)cap(m,p,c,mat);
}
function stone(m,x,z,w,d,lo,hi,c,mat=granite,bevel=.036,lean=0){
  const a=quad(x,z,w,d,lo);
  let b=quad(x+lean,z,w,d,hi);
  if(m.near&&min(bevel,w*.19,d*.19,(hi-lo)*.42)>.026){
    const u=min(bevel,w*.19,d*.19,(hi-lo)*.42);
    const edge=quad(x+lean,z,w,d,hi-u);
    b=quad(x+lean,z,w-1.72*u,d-1.72*u,hi);
    belt(m,a,edge,c,mat);
    belt(m,edge,b,tint(c,1.034));
  }else belt(m,a,b,c,mat);
  cap(m,b,c,mat);
}
function spot(m,x,y,z,w,d,c,n=7){
  const p=series(n,i=>{
    const a=TAU*i/n,r=.829+.26*random(i,x+z);
    return [x+w*sin(a)*r,y,z+d*cos(a)*r];
  });
  cap(m,p,c);
}
function stem(m,a,b,c,w=.048,n=4){m.beam(a,b,w,c,n);}
function streak(m,a,b,width,c){
  const u=b[0]-a[0],v=b[1]-a[1],k=width*.5/(Math.hypot(u,v)||1);
  const q=(p,i)=>[p[0]-i*k*v,p[1]+i*k*u,p[2]];
  m.face(q(a,-1),q(b,-1),q(b,1),q(a,1),c);
}
function crease(m,coords,width,c){
  for(let i=1;i<coords.length;i++)streak(m,coords[i-1],coords[i],width,c);
}
function grass(m,x,z,y,w,h,id,n=5,c=sprig){
  if(!m.near)return;
  for(let i=0;i<n;i++){
    const a=i*2.412+id,k=.23+.79*random(i,id),r=w*.396*k;
    const u=x+r*cos(a),v=z+r*sin(a),q=.039+.043*random(i+12,id);
    const p=[u-q*sin(a),y-.042,v+q*cos(a)],b=[u+q*sin(a),y-.041,v-q*cos(a)];
    const top=[u+.83*r*cos(a),y+h*(.61+.44*random(i+3,id)),v+.81*r*sin(a)];
    m.tri(p,b,top,tint(c,.74+.49*random(id,i)));
  }
}
// The oblique parts of the crowns are modelled as separate radial sprays.
function crown(m,x,y,z,w,h,d,c,id,broad){
  const n=7;
  const top=[x+.128*w*sin(id),y+h*.611,z+.144*d*cos(id)];
  const bottom=[x,y-h*.392,z];
  const edges=series(n,j=>{
    const a=TAU*j/n+id,k=.792+.341*random(j,id);
    return [x+w*sin(a)*k,y+h*(random(id,j)-.558)*.397,z+d*cos(a)*k];
  });

  for(let j=0;j<n;j++){
    const p=edges[j],q=edges[(j+1)%n];
    m.tri(top,p,q,m.near?tint(c,.916+.161*random(id,j+2)):c);
    m.tri(bottom,q,p,tint(c,broad?.732:.766));
  }
}
function grove(m,x,z,y,h,i,broad=false){
  const a=i*2.38,w=h*(.0186+.004*random(i));
  const lean=h*.099*cos(a),shift=h*.118*sin(a);
  const p=[x,y-.462,z],u=[x+lean*.49,y+h*.356,z+shift*.51];
  const v=[x+lean*.517,y+h*.496,z+shift*.769],b=[x+lean,y+h*.872,z+shift];
  const color=tint(broad?oak:jade,.848+.322*random(i,h));
  m.rect(x+lean*.133,z+shift*.13,w*2.54+abs(lean)*.373,w*2.54+abs(shift)*.376,y+.584*h);
  stem(m,p,u,root,w*2.3,m.near?5:4);
  stem(m,u,v,0x735635,w*1.82);
  stem(m,v,b,0x74533c,w*1.28);
  if(m.near)for(let j=0;j<3;j++)stem(m,[x,y+.321,z],polar(x,z,y-.212,w*2.99,a+j*2.09),root,w*.815,3);
  for(let j=0;j<6;j++){
    const r=a+j*2.417,k=j*.166;
    const v0=mix(u,b,k),reach=h*(.236-.033*j)*(broad?1.18:1);
    const X=v0[0]+reach*cos(r),Z=v0[2]+reach*sin(r);
    const Y=y+h*(.445+.091*j);
    if(m.near||broad)stem(m,v0,[X,Y,Z],0x73513c,w*(.839-.116*j),3);
    const radius=h*(.24-.018*j)*(broad?1.21:1);
    const leaf=()=>crown(m,X,Y,Z,radius,h*(broad?.361:.243),radius*.934,
      tint(color,.852+.047*j),i*1.34+j,broad);
    if(broad)m.foliage(leaf);else leaf();
  }
}
function bush(m,x,z,y,w,h,i,c=oak){
  if(h>.61)m.rect(x,z,w*1.34,w*1.18,y+h*.86);
  if(!m.near){
    crown(m,x,y+h*.337,z,w,h,w*.856,c,i,true);return;
  }
  for(let j=0;j<3;j++){
    const a=i+TAU*j/3,b=.53+.27*random(i,j);
    crown(m,x+w*.42*cos(a),y+b*h*.456,z+w*.39*sin(a),w*.663,
      h*b*1.249,w*.621,tint(c,.85+.207*random(j,i)),i+j,true);
  }
}
// The paired mounds are 7.410 m apart. The local origin lies midway between
// the mapped circular outlines. The ceremonial building below is gone.
const Hx=-1.848,Hz=-28.094;
const halls=[[-6.77,6.817,0],[6.817,12.661,-.195],[12.661,17.817,-.396]];
const rim=13.114;
function turfDeck(m,x0,x1,z0,z1,y,c,step=3.11){
  const w=x1-x0,d=z1-z0;
  m.tread((x0+x1)/2,(z0+z1)/2,w,d,y);
  if(!m.near){sheet(m,(x0+x1)/2,(z0+z1)/2,w,d,y,c);return;}
  const nx=Math.ceil(w/step),nz=Math.ceil(d/step);
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    sheet(m,x0+(i+.5)*w/nx,z0+(j+.5)*d/nz,w/nx,d/nz,y,
      tint(c,.983+.034*random(i+.74,j+z1)),turf);
  }
}
function drip(m,x0,x1,z,y,h,n,seed){
  if(!m.near){
    m.face([x0,y-h,z],[x1,y-h,z],[x1,y,z],[x0,y,z],0xbcb49e);return;
  }
  let p=x0;
  for(let i=0;i<n;i++){
    const q=i===n-1?x1:p+(x1-p)/(n-i)*(.759+.393*random(i,seed));
    const a=y-.033*random(seed,i),b=.142+.062*random(i,seed+11);
    stone(m,(p+q)*.5,z+.002,q-p-.018,b,y-h-.089,a,tint(white,.76+.203*random(i+12,seed)),ash,.026);
    p=q;
  }
}
function insideSlope(m,x,z,w,d,y,t,steps){
  if(!m.near)return;
  for(let j=0;j<steps;j++){
    m.tread(x,z+d*(j+.5)/steps,w,d/steps,y+(t-y)*(j+.5)/steps);
  }
}
function hurungCourt(m){
  // Low interrupted kerbs at the upper and middle grades. Grass has crept
  // across the centre. The lowest line is visible across the entire court.
  for(const [i,[a,b,y]] of halls.entries()){
    const t=i===2?-.546:halls[i+1][2];
    const c=[0xa6b657,0xa5b657,0xa8b559][i];
    turfDeck(m,-rim,rim,a,b,y,c);
    const gap=i===0?6.71:5.864;
    m.face([-rim,t-.029,b],[rim,t-.029,b],[rim,y,b],[-rim,y,b],0x948e61);
    if(i<2){
      drip(m,-rim,-gap,b,y+.013,y-t,7,i+31);
      drip(m,gap,rim,b,y+.018,y-t,7,i+49);
    }else drip(m,-rim,rim,b,y+.02,y-t,21,75);
    // Rounded turf shoulders ease into the hillside.
    for(const s of signs){
      const u=s*rim,v=s*(rim+1.618);
      const n=6,start=i?a+.719:a;
      skin(m,[[u,y,start],[u,y,b],[v,-.544,b],[v,-.544,start]],tint(c,.98),turf);
      if(i){
        const upper=halls[i-1][2];
        skin(m,[[u,upper,a],[u,y,start],[v,-.544,start],[v,-.544,a]],c,turf);
        m.tri([u,upper,a],[u,y,a],[u,y,start],0x96915e);
      }
      for(let j=0;j<n;j++){
        const f=(j+.5)/n,x=u+(v-u)*f,w=abs(v-u)/n,lo=y-(.544+y)*f;
        m.tread(x,(start+b)*.5,w,b-start,lo);
        if(i){
          const upper=halls[i-1][2];
          insideSlope(m,x,a,w,start-a,upper-(.544+upper)*f,lo,2);
        }
      }
    }
  }
  // The rear merges with the crest. No conjectural enclosing wall.
  const a=halls[0][0],b=a-1.523;
  skin(m,[[-rim,0,a],[rim,0,a],[rim,-.533,b],[-rim,-.533,b]],0xa2b456,turf);
  insideSlope(m,0,b,2*rim,a-b,-.533,0,5);
  for(const s of signs){
    const u=s*rim,v=s*(rim+1.618);
    skin(m,[[u,0,a],[u,-.533,b],[v,-.54,b],[v,-.544,a]],0x9aad59,turf);
    for(let j=0;j<4;j++)for(let i=0;i<4;i++){
      const x=(j+.5)/4,z=(i+.5)/4;
      m.tread(u+(v-u)*x,a+(b-a)*z,abs(v-u)/4,(a-b)/4,-.537*max(x,z));
    }
  }
  // The lowest stones project slightly in front of the earth.
  const lo=halls[2][1];
  skin(m,[[-rim,-.745,lo+.423],[rim,-.745,lo+.423],[rim,-.523,lo],[-rim,-.523,lo]],0x989955,turf);
  if(!m.near)return;
  for(const [j,[p,q,y]] of halls.entries()){
    for(let i=0;i<64;i++){
      const x=(i%2?1:-1)*(1.21+11.69*random(i+1,j+.58)),z=p+(q-p-.67)*random(i,j+4);
      grass(m,x,z,y,.186,.068+random(i+8,j)*.083,137*j+i,3,i%4?fern:hay);
    }
  }
}
function humped(m,x,z,y,rs,h,colour,n,id,dry=false){
  // Each ring has its own hue. Offset the tips of the grass dome a little
  // while leaving the stone foot and the measured radius intact.
  const rows=[[0,1],[.139,.984],[.36,.923],[.576,.821],[.756,.67],[.897,.495],[.976,.278]];
  let p;
  for(const [j,[rise,r]] of rows.entries()){
    if(!m.near&&j%2)continue;
    const q=series(n,i=>{
      const a=i*TAU/n+PI/n,w=r*rs*(1+rise*.044*(random(i+id,1)-.49));
      return [x+w*sin(a)+.083*rise*sin(id),y+h*rise+(j?(.058*random(i,id+j)-.029):0),
        z+w*cos(a)+.137*rise*cos(id)];
    });
    if(p)for(let i=0;i<n;i++){
      const k=(i+1)%n;
      const c=tint(colour,.904+.031*j+.077*random(i,j+id));
      const mat=dry&&(j===1||j===5&&random(i,id)>.548)?straw:turf;
      skin(m,[p[i],p[k],q[k],q[i]],c,mat,i%2);
    }
    p=q;
  }
  for(let i=0;i<n;i++){
    m.tri(p[i],p[(i+1)%n],[x+.073,y+h,z+.059],tint(colour,1.022),m.near?TEX.tower:0,
      [uv(turf,0,0),uv(turf,1,0),uv(turf,.5,1)]);
  }
}
function throne(m,x,z){
  // The open slab rides on four low carved feet, casting a distinct gap.
  m.rect(x,z,2.423,1.52,.669);
  if(!m.near){
    stone(m,x,z,2.432,1.515,.136,.678,0xd2cbbc);return;
  }
  for(const i of signs)for(const j of signs){
    const u=x+i*.876,v=z+j*.462;
    carve(m,u,v,[[-.057,.194],[.074,.214],[.208,.217],[.286,.173],[.372,.214]],silver,7,ash);
    if(j===1){
      for(const s of signs)stem(m,[u+s*.049,.185,v+.197],[u+s*.116,.211,v+.178],shade,.032,3);
    }
  }
  spot(m,x,.017,z,1.25,.78,0x78774a);
  stone(m,x,z,2.423,1.513,.348,.669,pale,granite,.047);
  m.face(...quad(x,z,2.423,1.513,.348).reverse(),0x908a77);
}
function lantern(m,x,z,y){
  m.rect(x,z,.833,.829,y+1.22);
  if(!m.near){
    stone(m,x,z,.623,.623,y,y+.778,silver);
    belt(m,quad(x,z,.998,.998,y+.738),quad(x,z,.106,.106,y+1.116),0xc0b7a5);return;
  }
  stone(m,x,z,.745,.745,y-.03,y+.149,white,ash);
  stone(m,x,z,.629,.629,y+.142,y+.211,silver,granite,.027);
  stone(m,x,z,.478,.478,y+.208,y+.491,white);
  stone(m,x,z,.627,.627,y+.467,y+.566,silver,ash);
  stone(m,x,z,.539,.539,y+.556,y+.798,white,granite,.016);
  for(let j=0;j<4;j++)m.frame(x,z,j*half,()=>{
    m.face([-.101,y+.594,.276],[.101,y+.594,.276],[.101,y+.768,.276],[-.101,y+.768,.276],0x60574d);
  });
  const ends=quad(x,z,1.06,1.06,y+.821);
  const points=[];
  for(let i=0;i<4;i++){
    const a=ends[i],b=ends[(i+1)%4],mid=mix(a,b,.5);
    points.push([a[0],a[1]+.041,a[2]],[mid[0],mid[1]-.021,mid[2]]);
  }
  const p=points.map(([u,h,v])=>[u,h-.099,v]);
  const q=points.map(([u,h,v])=>[x+(u-x)*.144,y+1.142,z+(v-z)*.144]);
  belt(m,p,points,0xaea99a,ash);
  belt(m,points,q,white,granite);
  for(let i=0;i<8;i+=2)stem(m,points[i],q[i],0xaca999,.054);
  carve(m,x,z,[[y+1.102,.149],[y+1.168,.109],[y+1.243,.049]],silver,6);
}
function pillar(m,x,z,id){
  m.rect(x,z,.602,.606,1.627);
  if(!m.near){
    stone(m,x,z,.353,.353,0,1.553,silver);return;
  }
  carve(m,x,z,[[-.09,.372],[.101,.362],[.162,.298],[.213,.263],[.295,.268],
    [.322,.193],[1.23,.164],[1.267,.217],[1.336,.216],[1.371,.173],
    [1.423,.154],[1.468,.184],[1.579,.163],[1.644,.072]],white,8,ash,PI/8);
  for(const a of [0,PI])m.frame(x,z,a,()=>{
    const h=1.118+(id>0?.013:0);
    stem(m,[-.077,h,.162],[.078,h+.026,.177],0xafa898,.058,4);
    stem(m,[.069,h+.031,.178],[.049,h-.047,.171],shade,.042,3);
  });
}
function screen(m,x,id){
  if(!m.near){
    carve(m,x,0,[[-.1,3.53],[.973,3.48]],0xc4a18a,12,null,PI/12,false);return;
  }
  // Upright joints and projecting heads divide the warm granite drum into
  // twelve bays. The lower edge of the turf hangs over two courses of stone.
  for(let i=0;i<12;i++)m.frame(x,0,i*PI/6,()=>{
    const c=tint(white,.88+.12*random(i,id));
    const row=(z,t,a,b,tone,mat)=>{
      const p=[[-z*.26795,a,z],[z*.26795,a,z],[t*.26795,b,t],[-t*.26795,b,t]];
      skin(m,p,tone,mat,i%2);
    };
    row(3.464,3.463,-.106,.148,silver,faceStone);
    row(3.463,3.316,.148,.217,0xe1d4c5,faceStone);
    row(3.316,3.313,.217,.649,c,faceStone);
    row(3.313,3.452,.649,.704,0xb7a493,faceStone);
    row(3.452,3.451,.704,.889,0xf2e3cd,faceStone);
    row(3.451,3.321,.889,.948,0xd6c8b8,faceStone);
    const y=.234+.019*random(i,3);
    stone(m,0,3.319,1.296,.078,y,.628,pale,granite,.026);
    for(const s of signs)stone(m,s*.714,3.329,.092,.089,.206,.654,silver,faceStone,.026);
    m.frame(0,0,PI/12,()=>{
      stone(m,0,3.412,.296,.204,.106,.726,silver,faceStone,.029);
      stone(m,0,3.508,.318,.296,.672,.958,white,faceStone,.064);
    });
    for(let j=0;j<5;j++){
      const u=(j-2)*.274+.071*sin(i+j);
      m.tri([u-.129,.94,3.426],[u+.162,.95,3.429],[u-.041,.791+.132*random(i,j),3.497],0x91703f);
    }
  });
}
function wornPost(m,x,z,h,w,id,old){
  const c=tint(white,.87+.13*random(id,3)),a=old?.031*sin(id):0;
  if(!m.near){stone(m,x,z,w,w,-.07,h,0xafa99d);return;}
  if(!old){
    const rows=[[-.048,.168],[.104,.184],[.19,.159],[.237,.124],
      [h*.57,.116],[h*.626,.181],[h*.732,.183],[h*.83,.143]];
    carve(m,x,z,rows,c,7,ash,0,false);
    stone(m,x,z,.302,.302,h*.783,h,c,granite,.049,.023*sin(id));
  }else{
    const p=quad(x,z,w,w,-.074),edge=quad(x+a,z,w-.034,w-.028,h-.045);
    const top=quad(x+a,z,w-.109,w-.102,h);
    for(const [j,v]of edge.entries()){
      const dy=.054*random(id,j);
      v[1]-=dy;top[j][1]-=dy;
    }
    belt(m,p,edge,c,ash);
    belt(m,edge,top,pale,granite);
    cap(m,top,silver,ash);
  }
}
function rail(m,x,z,r,index,id,old=false){
  const p=index.map(i=>polar(x,z,0,r,TAU*(i+.5)/12));
  for(const [j,i] of index.entries()){
    const [X,,Z]=p[j],h=old?1.093+.134*random(j):.738+.123*random(i,id);
    const chipped=old?i===8:i===(id<0?9:1);
    if(old)m.frame(X,Z,-(i+.5)*PI/6,()=>wornPost(m,0,0,chipped?h*.586:h,.39,i+id,true));
    else wornPost(m,X,Z,chipped?h*.586:h,.329,i+id,false);
    const next=(j+1)%p.length;
    if((index[next]+12-i)%12!==1)continue;
    const a=old?.53:.477;
    const q=p[next],mid=mix(p[j],q,.5),u=mid[0],v=mid[2];
    const lost=old?[2,8,9,10,11].includes(i):
      (id<0?[5,8,9,11]:[1,4,8,11]).includes(i);
    if(!m.near){
      if(old&&!lost){
        const [ax,,az]=p[j],[bx,,bz]=p[next];
        m.face([ax,a-.094,az],[bx,a-.094,bz],[bx,a+.094,bz],[ax,a+.094,az],0xa7a39a);
      }
      continue;
    }
    const Y=lost?a*(.337+.367*random(i,id)):a-.034;
    if(!old){
      carve(m,u,v,[[-.055,.128],[.131,.135],[Y,.144]],silver,6,ash);
    }else stone(m,u,v,.238,.248,-.069,Y,silver,ash,.033);
    const A=[X,a,Z],B=[q[0],a+(old?.067:.036)*sin(id+i),q[2]];
    if(!lost){
      const end=chipped?mix(A,B,.869):B;
      if(old){
        const angle=Math.atan2(q[2]-Z,q[0]-X);
        const ring=p=>series(8,j=>{
          const b=TAU*j/8,off=.119*cos(b);
          return [p[0]-off*sin(angle),p[1]+.12*sin(b),p[2]+off*cos(angle)];
        });
        belt(m,ring(A),ring(end),white,ash);
      }else stem(m,A,end,tint(silver,.899+.11*random(i,id)),.143,6);
      if(!old)stem(m,[u,Y-.089,v],[u,Y+.036,v],0xdbd2bf,.257,6);
    }else if(!old&&random(i,id)>.63){
      const end=mix(A,B,.316);
      end[1]-=.134;
      stem(m,A,end,0xa6a69c,.134,5);
    }
  }
}
function guardian(m,x,z,a,i,ram,broken){
  const k=broken?.716:1;
  m.frame(x,z,-a,()=>{
    if(!m.near){
      stone(m,0,0,.541,1.013,-.026,k*(ram?.671:.562),0xb1ada2);return;
    }
    m.rect(0,.022,.618,1.227,.96*k);
    const c=tint(white,.792+.174*random(i,7));
    const y=ram?.614:.468;
    carve(m,0,0,[[-.064,.302,.565],[.077,.302,.564],
      [y*.48,.241,.53],[y,.281,.512],[y+.12*k,.212,.398]],c,7,ash);
    for(const s of signs){
      const u=s*.176;
      carve(m,u,.282,[[.003,.101,.159],[y*.393,.112,.131],[y-.02,.086,.134]],c,5,ash);
      if(!broken){
        streak(m,[u-.031,.086,.441],[u+.017,y*.566,.421],.032,shade);
        const v=y+(ram?.162:.1);
        stem(m,[s*.094,v,.352],[s*.18,v+.133,.307],silver,.098,4);
      }
    }
    if(!broken){
      const t=y+(ram?.227:.159);
      carve(m,0,.349,[[y*.81,.148,.148],[y+.044,.188,.222],[t,.183,.19],[t+.073,.081,.113]],c,6,granite);
      carve(m,0,.532,[[y-.014,.104,.116],[y+.111,.151,.104],[t,.124,.087]],silver,5,ash);
      for(const s of signs){
        streak(m,[s*.064,t-.022,.574],[s*.118,t+.01,.534],.038,0x646157);
        if(ram){
          const u=s*.184;
          const horn=[[u*.61,t+.062,.424],[u,t+.113,.381],[u*1.158,t+.016,.291],[u*.936,t-.066,.358]];
          for(let j=1;j<horn.length;j++)stem(m,horn[j-1],horn[j],pale,.069,4);
        }
      }
      if(!ram){
        stem(m,[0,.47,-.466],[.161,.334,-.515],silver,.102);
        stem(m,[.161,.334,-.515],[.249,.319,-.304],silver,.079);
      }
    }else{
      carve(m,0,.427,[[.134,.131,.157],[y-.053,.194,.182],[y+.074,.164,.115]],c,6,ash);
    }
  });
}
function pair(m,s){
  const x=s*3.705;
  screen(m,x,s);
  humped(m,x,0,.855,3.487,2.506+(s>0?-.056:0),s>0?0x809540:0x84934a,m.near?36:14,s*3.185);
  if(m.near){
    m.block(series(16,i=>{
      const [u,,v]=polar(x,0,0,4.147,TAU*i/16);
      return [u,v];
    }),3.354);
    for(let i=0;i<84;i++){
      const r=3.414+.065*random(i,s),[u,,v]=polar(x,0,0,r,TAU*i/84);
      grass(m,u,v,.884,.144,.197,s*19+i,3,i%3?fern:hay);
    }
  }
  rail(m,x,0,3.992,series(12,i=>i).filter(i=>s>0?![8,9].includes(i):![2,3].includes(i)),s);
  for(const [i,t] of [38,63,89,114,139,165,190,215].entries()){
    const a=s*t*PI/180,[u,,v]=polar(x,0,0,4.968,a);
    guardian(m,u,v,a,i+s*13,i%2===1,i===1||i===6);
  }
  throne(m,x,4.831);
  lantern(m,x,8.61,-.195);
  pillar(m,9.348*s,5.259,s);
}
function face(m,c,id,armed,y){
  const w=armed?.226:.193;
  carve(m,0,.037,[[y+1.11,w*.68,.16],[y+1.282,w,.227],[y+1.457,w,.22],[y+1.524,w*.843,.197]],c,9,granite);
  for(const s of signs){
    carve(m,s*w,.054,[[y+1.195,.041,.054],[y+1.362,.052,.093],[y+1.431,.04,.051]],silver,6,ash);
    const u=s*.094;
    stem(m,[s*.025,y+1.388,.257],[s*.143,y+1.394+.013*sin(id),.202],pale,.051);
    streak(m,[u-s*.041,y+1.341,.267],[u+s*.038,y+1.36,.227],.028,0x56554d);
    carve(m,u,.194,[[y+1.168,.059,.082],[y+1.28,.097,.069],[y+1.331,.061,.039]],c,6,granite);
  }
  carve(m,0,.244,[[y+1.247,.072,.066],[y+1.292,.062,.084],[y+1.394,.032,.031]],pale,5,granite);
  const v=armed?y+1.149:y+1.195;
  for(const s of signs){
    stem(m,[s*.006,y+1.229,.263],[s*.16,v,.206],0xa5a395,.056);
    if(armed)stem(m,[s*.158,y+1.147,.21],[s*.137,y+1.101,.203],silver,.048);
  }
  streak(m,[-.063,y+1.166,.268],[.056,y+1.162,.268],.026,shade);
  if(armed){
    carve(m,0,.016,[[y+1.408,.272,.254],[y+1.495,.267,.261],[y+1.592,.206,.206],
      [y+1.665,.122,.127],[y+1.696,.054,.064]],c,8,ash);
    for(let i=-2;i<=2;i++){
      const a=i*.663;
      stem(m,polar(0,.016,y+1.466,.257,a),polar(0,.016,y+1.633,.154,a),silver,.044,3);
    }
  }else{
    stone(m,0,0,.424,.415,y+1.422,y+1.621,c,ash,.045);
    stone(m,0,-.062,.383,.281,y+1.596,y+1.842,c,ash,.049,.019*cos(id));
    for(let j=0;j<2;j++){
      streak(m,[-.159,y+1.466+.079*j,.214],[.155,y+1.473+.079*j,.214],.027,0x908a7b);
    }
  }
}
function official(m,x,z,y,s,armed,i){
  m.frame(x,z,s*half,()=>{
    m.rect(0,0,.86,.796,y+(armed?1.714:1.84));
    if(!m.near){
      stone(m,0,0,.678,.624,y,y+1.153,0xbdbbb2);
      stone(m,0,.035,.426,.469,y+.992,y+(armed?1.701:1.84),0xcac7bd);return;
    }
    // The officials face each other in two ranks. Their tablet, crossed
    // cuffs and square cap differ from the short helmet and sword grip.
    const c=tint(white,.874+.113*random(i,s));
    stone(m,0,0,.824,.739,y-.061,y+.083,c,ash,.034);
    if(armed){
      carve(m,0,0,[[y+.06,.311,.238],[y+.397,.352,.297],[y+.722,.338,.266],
        [y+.914,.312,.26],[y+1.012,.376,.327],[y+1.171,.197,.193]],c,9,granite);
      for(const a of signs){
        const u=a*.205;
        carve(m,u,.085,[[y+.028,.137,.192],[y+.176,.114,.18],
          [y+.287,.093,.132],[y+.513,.148,.168]],c,6,ash);
        carve(m,u,.181,[[y+.063,.153,.167],[y+.142,.119,.122]],silver,6,ash);
        carve(m,u*.75,.039,[[y+.427,.212,.299],[y+.507,.236,.287],[y+.632,.193,.244]],pale,6,ash);
      }
      for(const f of [.686,.767,.847,.926]){
        stem(m,[-.247,y+f,.197],[.232,y+f,.198],0xb0aa98,.048,4);
      }
      // A continuous lower relief fills the gap below the pommel.
      stone(m,0,.291,.112,.081,y+.078,y+.748,silver,ash,.035);
      stone(m,0,.306,.239,.104,y+.624,y+.688,pale,granite,.018);
      stem(m,[0,y+.667,.332],[0,y+.884,.333],silver,.076);
    }else{
      carve(m,0,-.028,[[y+.069,.369,.367],[y+.247,.337,.311],
        [y+.739,.302,.268],[y+.966,.327,.274],[y+1.054,.299,.243],
        [y+1.177,.172,.17]],c,9,ash);
      for(const a of signs){
        crease(m,[[a*.293,y+.144,.192],[a*.182,y+.39,.257],[a*.055,y+.877,.278]],.042,0x958b77);
        crease(m,[[a*.234,y+.142,.243],[a*.13,y+.347,.298],[a*.022,y+.788,.276]],.049,silver);
        stem(m,[a*.04,y+.923,.313],[a*.24,y+1.101,.177],pale,.058);
        carve(m,a*.166,.175,[[y+.038,.122,.166],[y+.165,.108,.136]],c,6,ash);
      }
      stone(m,0,.288,.142,.069,y+.758,y+1.155,silver,ash,.027,.014);
    }
    for(const a of signs){
      const r=a*.263;
      const A=[r,y+1.006,.023],B=[a*.31,y+.733,.138],C=[a*.145,y+.867,.313];
      stem(m,A,B,c,.187,6);
      stem(m,B,C,c,.201,6);
      stem(m,mix(B,C,.712),mix(B,C,.907),silver,.226,7);
      carve(m,a*.083,.296,[[y+.756,.086,.109],[y+.869,.117,.121],[y+.934,.093,.084]],c,6,granite);
      if(!armed) {
        carve(m,a*.244,.093,[[y+.291,.106,.151],[y+.461,.138,.175],
          [y+.777,.14,.192],[y+.856,.121,.153]],c,6,granite);
      }
    }
    face(m,c,i,armed,y);
  });
}
function mount(m,x,z,y,s,i){
  m.frame(x,z,s*half,()=>{
    const broken=i===1||i===3;
    const h=broken?.976:1.113;
    m.rect(0,0,.696,1.741,y+h);
    if(!m.near){
      stone(m,0,0,.532,1.338,y+.127,y+.946,0x9b9d98);return;
    }
    const c=tint(white,.771+.148*random(s,i));
    // Both the coarse outlines and the narrow slots between the legs are
    // visible. Several old necks end in worn stumps.
    carve(m,0,-.052,[[y+.363,.198,.54],[y+.522,.287,.711],[y+.742,.302,.726],
      [y+.897,.232,.656],[y+.953,.128,.474]],c,9,ash);
    for(const a of signs){
      for(const b of signs){
        const u=a*.132,v=b*.497-.072;
        carve(m,u,v,[[y-.047,.105,.136],[y+.139,.096,.128],[y+.317,.074,.092],
          [y+.43,.114,.105],[y+.622,.137,.168]],c,6,ash);
      }
      const v=a*.489-.059;
      stone(m,0,v,.121,.171,y-.03,y+.521,tint(c,.68),ash,.058);
    }
    for(const s0 of signs){
      const u=s0*.116;
      stem(m,[u,y+.787,-.566],[u*.421,y+.693,-.773],c,.148,5);
    }
    stem(m,[0,y+.688,-.774],[.044,y+.202,-.701],silver,.133,5);
    carve(m,0,.465,[[y+.471,.226,.157],[y+.725,.251,.227],[y+h,.189,.154,0,.025]],c,8,ash);
    if(!broken){
      carve(m,0,.687,[[y+.627,.118,.105,0,.057],[y+.761,.152,.142,0,.022],
        [y+.947,.171,.221],[y+1.041,.133,.154,0,-.035]],c,7,granite);
      for(const a of signs){
        stem(m,[a*.062,y+.979,.491],[a*.121,y+1.173,.514],silver,.084,4);
        streak(m,[a*.073,y+.926,.85],[a*.116,y+.934,.792],.035,shade);
      }
    }else{
      stone(m,0,.598,.189,.138,y+.672,y+.893,c,ash,.068);
    }
  });
}
function lowerTablet(m,x,z,y){
  m.frame(x,z,1.232,()=>{
    m.rect(0,0,1.476,.973,y+3.128);
    stone(m,0,0,1.449,.928,y-.286,y+.943,white,granite,.042);
    const a=y+.943,t=y+2.696;
    const panel=quad(0,0,.879,.351,a);
    const q=quad(0,0,.879,.351,t);
    for(let j=0;j<4;j++){
      const i=(j+1)%4,ink=j===0?title:reverse;
      skin(m,[panel[j],panel[i],q[i],q[j]],j%2||!m.near?0x333949:white,j%2?null:ink);
    }
    // Shallow stone roof, a bowed soffit and two rectangular ridge lugs.
    const point=(u,v,h)=>{
      const up=.107*u*u-.026;
      return [u*.819,t+up+h,v*.567];
    };
    const n=m.near?8:2;
    for(let j=0;j<n;j++){
      const a=2*j/n-1,b=2*(j+1)/n-1;
      skin(m,[point(a,1,-.013),point(b,1,-.013),point(b,-1,-.013),point(a,-1,-.013)],silver,ash);
      for(const s of signs){
        skin(m,[point(a,s,-.013),point(b,s,-.013),point(b,s,.136),point(a,s,.136)],white,granite);
        skin(m,[point(a,s,.136),point(b,s,.136),point(b,0,.236),point(a,0,.236)],white,granite);
      }
    }
    for(const a of signs){
      skin(m,[point(a,1,-.013),point(a,-1,-.013),point(a,-1,.136),point(a,1,.136)],white,ash);
      m.tri(point(a,1,.136),point(a,-1,.136),point(a,0,.236),silver);
      if(m.near)stone(m,a*.39,0,.144,.218,t+.188,t+.436,pale,ash,.031);
    }
  });
}
function columnFoot(m,x,z,y,i){
  const w=.361+.026*random(i,x);
  if(!m.near){
    stone(m,x,z,.687,.628,y-.11,y+.146,0xbdb6a8);return;
  }
  const p=series(7,j=>polar(x,z,y-.079,w*(1.05+.23*random(j,i)),TAU*j/7));
  const top=series(7,j=>polar(x+.02,z,y+.138+.037*sin(j+i),w*(1.02+.16*random(i,j)),TAU*j/7));
  belt(m,p,top,silver,ash);
  cap(m,top,0xb6aea3,granite);
  carve(m,x,z,[[y+.095,.326],[y+.167,.311],[y+.194,.264]],pale,11,granite);
  m.tread(x,z,.632,.63,y+.18);
  for(let j=0;j<4;j++){
    const [u,,v]=polar(x,z,0,w+.114,i+j*1.547);
    grass(m,u,v,y,.14,.161,i+j,4,j%2?fern:hay);
  }
}
function sapling(m,x,z,y,h,i){
  const c=tint(0x4e6b35,.823+random(i,7)*.277);
  if(m.near){
    m.rect(x,z,.336,.326,y+h*.789);
    stem(m,[x,y-.163,z],[x,y+h*.742,z],0x6d5845,.064,3);
    const w=h*(.159+.042*random(i));
    carve(m,x,z,[[y+h*.153,w*.695],[y+h*.33,w],[y+h*.69,w*.64]],c,6,null,0,false);
    const p=ellipse(x,z,y+h*.69,w*.64,w*.64,6,0);
    for(let j=0;j<6;j++)m.tri(p[j],p[(j+1)%6],[x,y+h,z],c);
  }else{
    const w=h*.184;
    m.tri([x-w,y,z],[x+w,y,z],[x,y+h,z],c);
    m.tri([x,y,z-w],[x,y,z+w],[x,y+h,z],c);
  }
}
// A small copy of the 10 m ground grid after grading. Use its own triangle
// split for near-only grass. No extra plane, road or walkable overlay on
// the hillside. Ground samples are relative to the two court datums.
function hillside(x0,z0,rows,angle=0){
  return (x,z)=>{
    const [a,b]=turn(x,z,angle);
    const u=(x0+a)*.1,v=(z0+b)*.1;
    const i=Math.floor(u),j=Math.floor(v),dx=u-i,dz=v-j;
    const lo=rows[j],hi=rows[j+1];
    return dx+dz<1?lo[i]*(1-dx-dz)+dx*lo[i+1]+dz*hi[i]
      :hi[i+1]*(dx+dz-1)+(1-dx)*hi[i]+(1-dz)*lo[i+1];
  };
}
const forecourt=hillside(35.2121,-10.2901,[
  [-1.65,-.55,-.55,-.55,-.55,-.55],
  [-1.55,-.75,-.55,-.55,-.55,-.55],
  [-3.75,-2.95,-2.35,-1.75,-1.25,-.65],
  [-7.15,-4.25,-3.75,-3.75,-3.45,-2.95],
  [-8.85,-6.55,-4.25,-3.75,-3.75,-3.85],
  [-9.85,-9.45,-8.95,-7.85,-6.55,-5.65]
],14.796*PI/180);
function hillGrass(m){
  if(!m.near)return;
  for(let i=0;i<451;i++){
    const x=(i%2?1:-1)*(.49+12.343*random(i+26,165)),z=18.79+31*random(i,181);
    const y=forecourt(x,z),h=.067+.048*random(i,328),w=.162+.109*random(i,48);
    if(y-forecourt(x,z+.62)>.137)continue;
    const c=[0x819247,0x8c9e4b,0x7f9846,0xa2a04a,0xb1a35b][i%5];
    grass(m,x,z,y,w,h,i+315,4,c);
    if(i%3)continue;
    grass(m,x-w*.76,z-.198,forecourt(x-w*.76,z-.198),w*.76,h*1.147,i+518,4,c);
    grass(m,x+w*.51,z+.34,forecourt(x+w*.51,z+.34),w*.6,h*.873,i+915,3,fern);
  }
}
function grounds(m){
  hillGrass(m);
  // Lower court. Four visible footings and a projected pair preserve the
  // outline of the T-shaped ceremonial building without restoring the hall.
  lowerTablet(m,20.783,50.011,-4.719);
  for(const [i,[x,z,y]]of [
    [-4.823,43.439,-3.887],[-1.618,43.438,-3.815],[1.617,43.438,-3.856],
    [4.836,43.447,-3.81],[-1.587,47.14,-3.994],[1.607,47.154,-4.014]
  ].entries())columnFoot(m,x,z,y,i);
  for(const [i,[x,z,y,h]]of [
    [14.77,20.87,-0.806,1.56],[14.7,22.28,-0.9,1.34],[15.23,26.51,-1.052,1.54],
    [15.23,27.92,-1.212,1.43],[15.65,29.33,-1.533,0.94],[15.69,32.15,-2.176,1.5],
    [16.06,33.56,-2.497,1.5],[16.27,34.97,-2.818,1.08],[16.17,36.38,-3.145,0.95],
    [16.77,39.2,-3.436,1.54],[16.86,42.02,-3.55,0.8],[17.25,43.43,-3.593,1.34],
    [17.19,44.84,-3.655,1.56],[17.7,47.66,-3.838,0.78],[-14.78,62.15,-8.495,0.63],
    [-12.83,62.04,-8.532,1.39],[-10.87,62.33,-8.686,1.53],[-6.97,62.37,-8.492,1.18],
    [-5.01,61.99,-8.455,1.58],[2.8,62.35,-8.837,1.41],[4.75,61.92,-8.629,0.65],
    [6.7,62.35,-8.571,1.38],[10.61,62.18,-8.276,0.95],[14.52,61.98,-7.907,1.58],
    [16.47,62.37,-7.806,1.22],[20.37,62.33,-7.499,1.52],[-15.13,43.117,-4.053,1.84],
    [-15.294,39.616,-3.465,1.17],[-14.924,34.319,-2.663,1.1],[-15.615,31.462,-2.059,1.795]
  ].entries())sapling(m,x,z,y,h,i+5);
  // Behind the two mounds there is a close screen of pine trees. The
  // outside edges have more deciduous growth and low understorey.
  for(const [i,[x,z,y,h]]of [
    [-15.93,-5.537,-0.55,6.17],[-11.489,-8.951,-0.55,8.633],[-7.374,-9.566,-0.534,7.521],
    [-2.341,-10.338,-0.524,8.724],[1.833,-9.432,-0.55,8.041],[6.373,-10.881,-0.55,9.826],
    [10.417,-8.456,-0.55,7.976],[13.972,-7.677,-0.55,9.437],[17.221,-5.838,-0.55,9.84],
    [-17.797,-0.45,-0.55,9.162],[19.815,-0.17,-0.55,8.187],[-18.663,6.27,-0.55,7.011],
    [-16.753,11.42,-0.55,6.83],[17.643,5.93,-0.536,8.534],[17.061,10.528,-0.55,7.941],
    [-3.735,-15.156,-0.386,8.329],[-20.83,-6.01,-0.55,8.744],[10.481,-14.462,-0.358,8.714],
    [23.329,7.392,-0.432,8.912],[-9.313,-12.001,-.55,8.583],[-5.782,-13.301,-.459,9.482],
    [1.264,-11.883,-.506,8.216],[3.941,-12.782,-.353,9.223],[8.77,-11.315,-.55,7.419]
  ].entries())grove(m,x,z,y,h,i+6,[0,6,8,10,11,13,17].includes(i));
  for(const [i,[x,z,y,w,h]]of [
    [-15.544,2.576,-0.55,1.531,1.24],[-14.218,-9.612,-0.55,1.249,1.19],[-6.228,-10.624,-0.493,1.505,1.815],
    [4.526,-9.362,-0.55,1.778,1.572],[16.975,-1.007,-0.55,1.458,1.21],[16.139,2.682,-0.55,1.319,1.627],
    [15.987,8.295,-0.55,1.884,2.136],[-16.83,14.563,-0.55,1.16,0.984]
  ].entries())bush(m,x,z,y,w,h,i+6,i%3?oak:fern);
}
export function hurung(m){
  m.frame(Hx,Hz,0,()=>{
    hurungCourt(m);
    for(const s of signs){
      pair(m,s);
      for(const [i,z]of [8.573,11.147,14.182,16.693].entries()){
        const armed=i>1,y=armed?-.396:-.195;
        const x=armed?9.786:8.671;
        official(m,s*x,z,y,s,armed,i);
        mount(m,s*(x+1.873),z-.196,y,s,i);
      }
    }
    grounds(m);
  });
}
// Kyongrung. Only the upper bed is complete. The lower alignments are
// shallow, discontinuous and extensively overgrown in the field views.
const meadow=hillside(18.7496,15.517,[
  [-.38,-.18,-.18,-.18,-1.08,-3.38],
  [-.48,-.18,-.18,-.18,-1.18,-4.28],
  [-.68,-.78,-.78,-.78,-.88,-5.08],
  [-1.08,-1.18,-1.18,-1.18,-1.28,-5.78],
  [-1.88,-2.18,-2.18,-2.18,-2.18,-6.98],
  [-2.58,-3.08,-3.08,-3.08,-3.48,-8.58],
  [-1.08,-2.48,-3.68,-4.58,-5.78,-8.98]
]);
function ashlar(m,x,z,w,d,y,h,id,c=white){
  if(!m.near){stone(m,x,z,w,d,y,h,0xaaa799);return;}
  const q=quad(x,z,w,d,y);
  const p=quad(x,z,w-.032,d-.021,h-.053);
  const v=quad(x,z,w-.099,d-.097,h);
  for(let i=0;i<4;i++){
    const dy=.064*random(id,i),dx=.069*random(i,id)-.034;
    p[i][0]+=dx;v[i][0]+=dx;
    p[i][1]-=dy;v[i][1]-=dy;
    q[i][2]+=.038*(random(i+3,id)-.5);
  }
  const col=tint(c,.805+.195*random(id,71));
  belt(m,q,p,col,ash);
  belt(m,p,v,col,granite);
  cap(m,v,col,ash);
  // Missing flakes at the ends of several beds.
  if(random(id,48)<.42){
    const a=random(31,id);
    const f=(u,v)=>[x+w*(u-.5),y+(h-y)*v,z+d*.5+.026];
    const u=.091+.806*a;
    m.tri(f(u-.063,.17),f(u+.046,.33),f(u,.53),tint(col,.621));
  }
}
function rockFace(m,lo,hi,z,b,t,n,id){
  let x=lo;
  for(let i=0;i<n;i++){
    const w=(hi-x)/(n-i)*(i===n-1?1:.818+.371*random(id,i));
    ashlar(m,x+w*.5,z+.046*(random(i,id)-.5),w-.018,.445,b-.047,t+.027,id+i);
    x+=w;
  }
}
function crownBed(m){
  turfDeck(m,-6.154,6.154,-5.809,5.799,0,0xa5a35f,2.336);
  // The north lip is flush with the hillside. Short, graded turf
  // seams meet the slope while the south retaining face is impassable.
  skin(m,[[-6.154,0,-5.809],[6.154,0,-5.809],[6.154,-.187,-6.621],[-6.154,-.187,-6.621]],
    0xa39e54,turf);
  insideSlope(m,0,-6.621,12.308,.812,-.187,0,3);
  m.rect(0,2.167,12.351,7.564,.047);
  skin(m,[[-6.154,-1.085,5.618],[6.154,-1.085,5.618],[6.154,-.022,5.618],
    [-6.154,-.022,5.618]],0x635343,ash);
  if(m.near){
    rockFace(m,-6.154,6.154,5.787,-.947,-.671,8,106);
    rockFace(m,-6.154,6.154,5.764,-.677,-.343,7,126);
    rockFace(m,-6.154,6.154,5.781,-.347,.024,10,146);
  }else{
    stone(m,0,5.783,12.318,.472,-.922,.015,0xc4bdb1);
  }
  for(const s of signs){
    const x=s*6.154;
    // Low returns peter out on the uphill side.
    skin(m,[[x-s*.175,-1.013,-5.809],[x-s*.175,-1.013,5.749],[x-s*.175,0,5.749],[x-s*.175,0,-5.809]],0x786446,ash);
    m.tri([x,0,-5.809],[x,-.19,-5.809],[x,-.187,-6.621],fern);
    if(!m.near)continue;
    for(let i=0;i<10;i++){
      const z=-5.19+i*1.132;
      m.frame(x-s*.11,z,-s*half,()=>{
        const floor=meadow(x,z);
        ashlar(m,0,0,1.102,.247,max(floor-.177,-.413),.055,i+91*s);
        if(floor<-.312)ashlar(m,0,.024,1.124,.268,floor-.135,-.351,i+68*s);
      });
    }
  }
}
function brokenCourt(m){
  // The east return is two courses tall. The inner rectangle has lost
  // nearly all its edges. Leave both the middle and the west edge open.
  if(m.near){
    rockFace(m,6.18,11.31,5.489,-.94,-.541,4,207);
    rockFace(m,6.18,11.31,5.471,-.546,-.224,5,217);
    rockFace(m,6.897,11.574,11.741,-1.211,-.792,4,282);
    rockFace(m,6.919,11.552,11.712,-.807,-.49,3,304);
  }else{
    stone(m,8.75,5.48,5.15,.413,-.951,-.213,0xb8b5af);
    stone(m,9.22,11.73,4.65,.395,-1.18,-.493,0xbdbbb1);
  }
  m.rect(8.747,5.481,5.161,.474,-.22);
  m.rect(9.226,11.728,4.717,.493,-.489);
  // End blocks and an exposed slab survive in the lateral recess.
  for(const [j,[x,z,w,d,a,h]]of [
    [11.523,9.861,.322,3.426,.13,.165],[11.587,7.02,.269,1.381,.131,.127],
    [7.04,10.384,.347,1.15,.061,.213],[7.08,7.562,.274,1.512,-.251,.164],
    [8.365,8.175,.947,1.415,.017,.084],[10.614,6.426,.345,.856,-.621,.154],
    [6.913,6.41,.334,.553,.188,.156],[6.414,11.93,.741,.326,.246,.163],
    [5.391,12.231,1.316,.352,.07,.158],[4.028,12.346,1.27,.301,-.127,.127],
    [2.346,12.388,1.581,.331,.082,.148],[.659,12.406,.884,.349,-.037,.127],
    [-.593,12.356,1.368,.331,.147,.138],[-2.589,12.31,1.719,.423,.031,.204],
    [-4.919,12.442,.467,.247,-.441,.126],[-5.811,12.527,.617,.276,-.219,.123]
  ].entries()){
    if(!m.near&&j>6&&j!==13)continue;
    const floor=meadow(x,z);
    m.frame(x,z,a,()=>{
      ashlar(m,0,0,w,d,floor-.193,floor+h,238+j);
      if(h>=.142)m.tread(0,0,w,d,floor+h-.038);
    });
  }
}
function survivingScreen(m){
  // A thin, weathered plinth below the grass, without reinstating the lost
  // upper wall. There is no doorway or entrance to the burial chamber.
  if(m.near){
    for(let i=0;i<12;i++)m.frame(0,0,i*PI/6,()=>{
      const face=(z,a,b,c,mat)=>{
        const u=z*.26795-.015;
        skin(m,[[-u,a,z],[u,a,z],[u,b,z],[-u,b,z]],c,mat,i%2);
      };
      face(3.766,-.113,.139,0xcebea2,ash);
      face(3.853,.164,.348,0xe0c6a2,granite);
      face(3.741,.129,.177,0x594d3d,ash);
      face(3.722,.341,.396,0xb09a7a,ash);
      sheet(m,0,3.744,2.027,.241,.346,0x998765,granite);
      for(let j=0;j<6;j++){
        const u=(j-2.5)*.325+.084*sin(j+i);
        m.tri([u-.205,.432,3.955],[u+.172,.396,3.96],[u,.291+.068*random(i,j),3.987],
          j%2?fern:0x9a884f);
      }
    });
  }else carve(m,0,0,[[-.057,3.976],[.408,3.941]],0xb5a98f,12,null,PI/12,false);
  const n=m.near?36:16;
  humped(m,0,0,.328,3.967,1.981,0x91954e,n,2.322,true);
  if(!m.near)return;
  for(let i=0;i<171;i++){
    const a=i*2.417,t=.094+.842*random(2,i),r=3.939*t;
    const [x,,z]=polar(0,0,0,r,a),y=.321+1.981*Math.sqrt(1-t*t);
    grass(m,x,z,y-.036,.271,.172+.114*random(i,3),i,5,[fern,hay,dust,0x998954][i%4]);
  }
  m.block(series(24,i=>{
    const [x,,z]=polar(0,0,0,4.691,TAU*i/24);return [x,z];
  }),2.358);
}
function seatedStone(m,a,i){
  const [x,,z]=polar(0,0,0,4.957,a),worn=i===1||i===3;
  m.frame(x,z,-a,()=>{
    const c=tint(white,.912+.073*random(i,27));
    m.rect(0,0,.567,.578,worn?.694:.889);
    if(!m.near){
      stone(m,0,0,.426,.482,-.029,worn?.601:.804,0xaaa99e);return;
    }
    // Some very worn, seated animal stones remain outside the railing.
    carve(m,0,0,[[-.092,.27,.241],[.201,.268,.232],[.375,.241,.18],
      [.511,.192,.172,.016,.024],[worn?.588:.689,.151,.146,.026,.042]],c,8,ash);
    for(const s of signs){
      carve(m,.143*s,.137,[[-.035,.072,.105],[.154,.063,.077],
        [.326,.082,.09,0,-.041],[.41,.091,.079,0,-.052]],silver,6,ash);
      stem(m,[.073*s,.226,.18],[.082*s,.061,.193],shade,.037,4);
      stem(m,[.16*s,.427,.149],[.191*s,.324,.19],0xadaca5,.043,4);
    }
    if(!worn){
      carve(m,.02,.07,[[.531,.121,.139],[.654,.179,.174],[.792,.164,.166],
        [.859,.097,.113]],c,10,ash);
      carve(m,.02,.18,[[.542,.122,.084],[.634,.153,.117],[.7,.101,.038]],silver,7,granite);
      for(const s of signs){
        streak(m,[s*.031+.02,.724,.241],[s*.102+.02,.737,.194],.043,0x656863);
      }
    }
    for(let j=0;j<5;j++)grass(m,.31*cos(j),.31*sin(j),0,.177,.148,i+j,6,j%2?hay:fern);
  });
}
function sockets(m){
  if(!m.near)return;
  for(const i of [2,8,9,10,11]){
    const a=TAU*(i+.5)/12;
    for(const side of [0,1]){
      const j=a+side*PI/6;
      const [x,,z]=polar(0,0,.53,4.488,j);
      // Recess left in a post after a horizontal bar was lost.
      const b=side?j-half:j+half;
      const h=.519+.028*sin(i);
      const [u,,v]=polar(x,z,h,.155+(side?-1:1)*.0146*sin((i+side)%12+3),b);
      m.frame(u,v,-b,()=>{
        const p=series(9,t=>[.126*sin(TAU*t/9),h+.13*cos(TAU*t/9),.056]);
        const q=series(9,t=>[.104*sin(TAU*t/9),h+.102*cos(TAU*t/9),.037]);
        belt(m,p,q,0xa9a59e);
        cap(m,q,0x84827b);
      });
    }
  }
}
function attendant(m,x,z,angle,height,i){
  const y=meadow(x,z),h=height,c=i===0?0xf1dfc9:0xd4cec5;
  m.frame(x,z,angle,()=>{
    m.rect(0,0,.653,.812,y+h);
    if(!m.near){
      stone(m,0,0,.603,.611,y-.115,y+h,0xbab4a8);return;
    }
    // Two lower bodies and a rounded, headless guardian. The items in
    // front of the robes are explicitly partial, with no invented faces.
    const left=.041*cos(i);
    const p=ellipse(0,0,y-.18,.348,.317,9,0);
    const q=ellipse(left,-.017,y+h*.762,.329,.318,9,0);
    const a=ellipse(left,-.018,y+h*.912,.317,.296,9,0);
    const b=ellipse(left,-.033,y+h,i?.279:.189,i?.246:.161,9,0);
    for(const [j,t]of b.entries()){
      t[1]+=(i?.096:.043)*(random(j,i)-.535);
      if(i&&j>3)t[1]-=.047;
    }
    belt(m,p,q,c,granite);
    belt(m,q,a,c,granite);
    belt(m,a,b,c,ash);
    cap(m,b,c,ash);
    for(const s of signs){
      stem(m,[s*.117,y+.014,.305],[s*.132,y+h*.637,.287],0xb0a48d,.049);
      stem(m,[s*.131,y+.027,.281],[s*.159,y+h*.513,.245],0x847765,.031);
    }
    if(!i){
      stone(m,left,.307,.126,.116,y+h*.284,y+h*.771,pale,granite,.037);
      for(const s of signs){
        const h1=y+.811+s*.057;
        stem(m,[s*.178,h1,.214],[s*.057,y+.649,.339],c,.154,6);
        stem(m,[s*.07,h1-.119,.339],[s*.021,h1-.127,.336],silver,.127,5);
        stem(m,[s*.236,y+.639,.139],[s*.144,y+.45,.234],silver,.113,5);
      }
      crease(m,[[-.172,y+h*.917,.209],[.02,y+h*.833,.314],[.205,y+h*.919,.209]],.041,0xb2a792);
      stem(m,[-.023,y+.61,.365],[.118,y+.637,.356],0x9a8c7d,.046);
    }else{
      stone(m,.011,.287,.129,.107,y+h*.566,y+h*.966,white,ash,.041);
      stone(m,-.008,.314,.186,.164,y+h*.439,y+h*.583,silver,ash,.032);
    }
    for(let n=0;n<9;n++){
      const [x,,z]=polar(0,0,0,.378,n*TAU/9);
      grass(m,x,z,y,.191,.17+.044*random(i,n),i+n,5,n%2?hay:fern);
    }
  });
}
function smallMarker(m,x,z,h,red){
  const y=meadow(x,z);
  const c=red?0xedece6:0xaaa89d;
  m.frame(x,z,red?-.162:.09,()=>{
    const w=red?.292:.258,d=red?.204:.226;
    m.rect(0,0,w+.022,d+.034,y+h);
    const p=quad(0,0,w,d,y+(red?.033:-.16)),q=quad(.046,0,w,d,y+h);
    q[0][1]-=.019;q[1][1]-=.051;
    for(let j=0;j<4;j++){
      const i=(j+1)%4,r=red&&j===0;
      skin(m,[p[j],p[i],q[i],q[j]],r&&m.near?white:c,r?marker:granite);
    }
    cap(m,q,c,ash);
    if(m.near){
      if(red)ashlar(m,0,0,.517,.368,y-.092,y+.089,388);
      else stone(m,.041,0,.29,.264,y+h-.117,y+h+.029,silver,ash,.031);
    }
  });
}
function brush(m){
  for(const [j,[x,z,y,h]]of [
    [-15.727,1.122,-.522,5.72],[-13.124,-7.417,-.311,6.57],[-9.446,-10.441,-.201,6.87],
    [-5.319,-10.433,-.18,5.13],[-1.13,-9.905,-.18,5.97],[3.589,-11.245,-.18,6.673],
    [8.562,-10.412,-.18,5.69],[11.417,-8.969,-.195,7.41],[15.717,-8.496,-.597,8.475],
    [17.644,-5.787,-.817,9.46],[16.31,.787,-.941,7.072],[18.141,4.828,-.863,8.249],
    [17.458,9.943,-1.06,5.21],[-15.126,8.774,-.888,6.742],[-17.155,13.447,-1.055,7.321],
    [-3.031,-14.818,-.18,6.246]
  ].entries())grove(m,x,z,y,h,j+9,j%3!==1);
  for(const [j,[x,z,y,w,h]]of [
    [-12.414,-4.229,-0.316,1.73,1.39],[-8.65,-9.424,-0.18,1.918,1.24],[-6.124,-10.322,-0.18,1.766,1.63],
    [-3.364,-9.937,-0.18,1.816,1.653],[0.711,-10.219,-0.18,1.324,1.867],[4.321,-9.932,-0.18,1.422,1.134],
    [6.562,-9.912,-0.18,1.733,1.361],[10.719,-9.448,-0.18,1.541,1.751],[14.963,-8.194,-0.524,1.517,1.772],
    [15.981,-3.331,-0.784,1.209,1.436],[16.619,0.439,-0.955,2.126,1.762],[16.183,3.886,-0.847,1.499,2.109],
    [16.423,7.287,-0.944,1.387,1.374],[16.582,10.834,-1.087,1.249,1.037],[-13.379,3.728,-0.688,1.721,1.37],
    [-15.93,11.212,-0.977,2.861,1.577]
  ].entries())bush(m,x,z,y,w,h,j+91,j%4?0x597034:0x938833);
  if(!m.near)return;
  const tones=[0x889546,0xa99c58,fern,0xb99e5c,0x958847];
  for(let j=0;j<267;j++){
    const x=11.84*(random(j,73)-.5),z=11.121*(random(j,65)-.5);
    if(Math.hypot(x,z)<3.955)continue;
    const d=max(abs(x),abs(z)),h=d>5.212?.146:.208;
    grass(m,x,z,0,.335,h,j,5,tones[j%5]);
  }
  // Coarse bunch grass among the remaining kerbs and across the clearing.
  // No paving is visible along the approach.
  for(let i=0;i<816;i++){
    const x=-12.035+26.58*random(i,137),z=-6.887+28.43*random(i,375);
    if(abs(x)<6.327&&abs(z)<6.336)continue;
    const y=meadow(x,z),h=.079+.084*random(i,76),w=.207+.167*random(i,349);
    grass(m,x,z,y,w,h,623+i,5,tones[i%5]);
    if(i%3===0){
      const u=x+.215,v=z+.173;
      grass(m,u,v,meadow(u,v),w*.81,h,317+i,4,tones[(2+i)%5]);
    }
  }
  for(const [j,[x,z,h]]of [
    [4.648,3.978,.237],[-4.675,4.216,.349],[4.528,-3.078,.321],[-3.712,-4.618,.291],
    [1.923,-4.663,.321],[-3.437,-3.703,.227],[4.865,.493,.219],[-5.017,.87,.253]
  ].entries())bush(m,x,z,.032,.352,h,j+137,j%2?0x6e853e:0x517334);
  for(const [j,[x,z,h,w]]of [
    [5.984,10.447,.522,.379],[7.194,7.392,.319,.281],[11.024,6.38,.569,.439],
    [11.881,8.368,.763,.475],[6.312,11.461,.418,.323],[-10.783,-4.998,.346,.406],
    [-10.682,2.481,.547,.367],[-13.617,4.911,.851,.806],[-13.114,10.725,.716,.634]
  ].entries())bush(m,x,z,meadow(x,z)+.018,w,h,j+217,j%2?0x607a39:0x526232);
}
export function kyongrung(m){
  crownBed(m);
  brokenCourt(m);
  survivingScreen(m);
  rail(m,0,0,4.488,series(12,i=>i),3,true);
  sockets(m);
  for(const [i,a]of [39,141,218,322].entries())seatedStone(m,a*PI/180,i);
  attendant(m,4.903,7.211,1.434,1.381,0);
  attendant(m,5.323,10.292,1.489,.847,1);
  attendant(m,-5.325,10.258,-1.677,.763,2);
  smallMarker(m,-5.749,12.632,.722,true);
  smallMarker(m,-1.547,13.379,.688,false);
  brush(m);
}
