// The beach side of Majon Guest House. Between the entrance and the
// shore is a mapped lane. Keep the two landings off that carriageway.
import {footprint,plotHeight,workshop} from './north-display-kit.js';

const {PI,sin,cos,min,max,hypot,abs,ceil,floor,round}=Math;
const rad=PI/180,tau=PI*2,sides=[-1,1];
const centre=-2.708,half=2.287,back=11.388,lip=17.021;
const count=16,run=.578,rise=.16,toe=lip+count*run;
const granite=0x887d6e,grout=0x746755,cement=0x9e9486;
const stone=[0x958576,0xa59884,0x94816c,0x7a7368,0xb8ac96];
const rail=0x688b82,oxide=0x89583b,pale=0xb9c6b8;

function step(u,v){
  if(v>=.052&&v<=3.816&&abs(u-centre)<=3.458)return v<=1.896? .169:.073;
  if(v<back||v>toe||abs(u-centre)>half)return;
  return -.064-rise*(v<=lip?0:min(count,ceil((v-lip)/run)));
}

function stairs({kit,wall}){
  const {face,front,box}=kit;
  const tread=(u,w,v,d,h,col)=>face([u-w,h,v+d],[u+w,h,v+d],[u+w,h,v],[u-w,h,v],col);
  for(const [v,d] of [[1.896,1.844],[3.816,1.92]]){
    const h=step(centre,v);
    box(centre,h-.155,v-d/2,6.916,.31,d,0xb7b9ae);
    front(centre,h-.031,v+.013,6.937,.033,0xe5e6de);
    for(let j=-3;j<4;j++)tread(centre+j*.935,.009,v-d+.028,d-.057,h+.004,cement);
  }
  // A short paved apron spans the uneven verge above the first riser.
  const h=step(centre,back),b=centre-half,r=centre+half;
  for(let j=0;j<6;j++){
    const v=back+(lip-back)*j/6;
    tread(centre,half,v,(lip-back)/6,h,j&1?0xaaa395:0xa8a091);
    const offset=j%2?.357:0;
    for(let i=-2;i<=2;i++)tread(centre+i*.806+offset,.009,v,.931,h+.005,grout);
    tread(centre,half,v,.017,h+.004,grout);
  }
  front(centre,h-.355,back,2*half,.71,granite);
  for(let i=0;i<count;i++){
    const v=lip+i*run,y=h-(i+1)*rise;
    front(centre,y+rise*.5,v,2*half,rise,stone[(i*3)%5],null,.52);
    tread(centre,half,v,run,y,i%3?0x958a7a:cement);
    // Gunmetal nosings with an uneven line of surviving limewash.
    front(centre,y+rise-.026,v+.009,2*half,.046,0xada99d);
    if(i%4!==3)front(centre+.224*sin(i*2),y+rise-.013,v+.017,1.16+.759*cos(i),.02,0xd9d9c9);
    tread(centre+.531*sin(i*1.7),.011,v+.02,run-.03,y+.004,grout);
  }
  front(centre,h-count*rise-.181,toe,2*half,.362,granite);
  for(const k of sides){
    const a=k<0?b:r,e=a+.237*k;
    for(const [v,f,y,t]of [[back,lip,h,h],[lip,toe,h,h-count*rise]]){
      // The edge caps follow the pitch. Set the lower face into the bank.
      for(const u of [a,e])face([u,y-1.359,v],[u,t-1.359,f],[u,t+.156,f],[u,y+.156,v],
        granite,null,.47);
      face([a,y+.156,v],[e,y+.156,v],[e,t+.156,f],[a,t+.156,f],0xafa897);
      for(const u of [a-.013*k,e+.013*k]){
        face([u,y+.082,v],[u,t+.082,f],[u,t+.16,f],[u,y+.16,v],cement);
      }
    }
    for(const [v,y]of [[back,h],[toe,h-count*rise]])front((a+e)/2,y-.241,v,.238,.792,cement);
    // A painted handrail stops at the first step.
    for(let j=0;j<4;j++){
      const v=back+.381+1.654*j;
      box((a+e)/2,h+.547,v,.065,.822,.061,rail);
      box((a+e)/2,h+.206,v,.115,.114,.102,oxide);
    }
    for(const dy of [.586,.959])box((a+e)/2,h+dy,14.236,.074,.056,5.074,rail);
    wall((a+e)/2,back,.116,lip,h+1);
    wall((a+e)/2,lip,.116,toe,h+.16);
  }
}

// The far corner of the last riser used to meet sand before the near
// corner. Fit a sloping slab below it, split on the same diagonal for
// the drawing and for the walking height.
const end=toe+1.323,divisions=8,span=2*half/divisions;
function apron({ground,kit:{face}}){
  const top=-.064-count*rise,left=centre-half;
  const seat=Array.from({length:divisions+1},(_,i)=>ground(left+span*i,end)+.015);
  for(let i=0;i<divisions;i++){
    const a=left+i*span,b=a+span;
    const A=[a,top,toe],B=[b,top,toe],C=[a,seat[i],end],D=[b,seat[i+1],end];
    face(C,B,A,null,cement);
    face(C,D,B,null,cement);
    if(!i||i===divisions-1){
      const p=i?D:C,q=i?B:A;
      const down=([x,h,z])=>[x,h-.477,z];
      face(down(p),down(q),q,p,granite);
    }
  }
  return (u,v)=>{
    if(v<=toe)return step(u,v);
    if(v>end||abs(u-centre)>half)return;
    const k=(u-left)/span,i=min(divisions-1,max(0,floor(k)));
    const s=k-i,t=(v-toe)/(end-toe);
    return top+(seat[i]-top)*t+(seat[i+1]-seat[i])*max(0,s+t-1);
  };
}


// An inclined face built from local stone and a continuous concrete cap.
// Sample the terrain along each stretch. The east end climbs the dune.
function* bank({kit:{face},ground,block}){
  const profile=(u,v,t)=>[u,ground(u,v)-.234+t*.911,v-.268*t];
  for(const k of sides){
    let a;
    for(let i=0;i<=23;i++){
      const u=centre+k*(half+.221+i*1.376);
      const v=toe-.128-i*.106-.317*sin(i*.512);
      const b=[u,v];
      if(a){
        const l=k<0?b:a,r=k>0?b:a;
        const p=(x,y,z=0)=>{
          const u=l[0]+x*(r[0]-l[0]),v=l[1]+x*(r[1]-l[1]);
          const t=profile(u,v,y);
          t[1]=(1-x)*profile(...l,y)[1]+x*profile(...r,y)[1];
          t[2]+=z;
          return t;
        };
        face(p(0,0),p(1,0),p(1,.946),p(0,.946),grout,null,.58);
        face(p(0,.896,.059),p(1,.896,.059),p(1,1,.059),p(0,1,.059),cement);
        face(p(0,1,.059),p(1,1,.059),p(1,1,-.422),p(0,1,-.422),0xb1a48e);
        face(p(0,0,-.422),p(1,0,-.422),p(1,1,-.422),p(0,1,-.422),stone[3],null,.57);
        for(let row=0;row<2;row++){
          const y=.255+row*.331;
          for(let j=0;j<3;j++){
            const x=j/3,seed=i*41+17*row+3*j+floor(5*cos(i*j+31*row))+5;
            const c=stone[seed%stone.length];
            const e=.064+.046*sin(seed*16.78),f=.274+.039*cos(seed*.956);
            const v0=p(x+e,y,.018),v1=p(x+f,y+.016,.016);
            const v2=p(x+.316,y+.212,.016),v3=p(x+.241,y+.313,.024);
            const v4=p(x+.026,y+.261,.015),v5=p(x+.006,y+.147,.012);
            face(v0,v1,v2,v3,c,rock,.801);
            face(v3,v4,v5,v0,c,rock,.92);
          }
        }
        const du=r[0]-l[0],dz=r[1]-l[1];
        block((r[0]+l[0])/2,(r[1]+l[1])/2-.294,hypot(du,dz)/2,.308,
          p(.5,1)[1],Math.atan2(dz,du)/rad);
      }
      a=b;
      if((i&7)===7)yield;
    }
  }
}

// One small linear mask. The hanging sprays have long thin gaps near
// their tips. A second swatch breaks up the edges of the high branches.
// The upper right corner stays white for unprinted geometry.
const sprays=[5,5,219,241],broad=[244,7,179,237],rock=[443,89,62,149];
function* swatches(T){
  const map=new Uint8Array(256*128*4);
  map.fill(255);
  let state=137;
  const grain=()=>((state=Math.imul(1664525,state)+1013904223)>>>8)/16777216;
  for(let x=0;x<256;x++){
    const phase=.336*sin(.273*x)+.265*sin(.65*x);
    for(let y=0;y<128;y++){
      const p=4*((127-y)*256+x);
      const t=y/128,g=grain(),j=grain();
      let tint,opacity=255;
      if(x<116){
        // Long curved ribs with interrupted strands. The small fronds
        // follow each rib, with more sky showing through at the tips.
        const a=x+2.1*sin(t*5+x*.156)+.843*sin(t*14+x*.028);
        const ribs=.582*sin(a*.498)+.483*sin(a*1.94)+.379*sin(a*2.68);
        const leaflet=.414*sin(.826*y-1.327*a)+.386*sin(.57*a+.653*y);
        const light=ribs+leaflet+phase+.274*cos(.753*a+.16*y);
        const edge=max(0,(x-90)/23,(22-x)/23,(123-x-y*.906)/22);
        tint=158+47*light+73*g;
        if(j*.71+light<1.23*t-.621+edge*.832)opacity=0;
      }else if(x<216){
        // Small clumps and gaps break up the outline against the sky.
        const curl=sin(.208*x-.109*y)+cos(.226*y+.236*x);
        const patch=sin(.41*x-.537*y)+sin(.825*x+.337*y)+.7*cos(.24*x+.27*y);
        const edge=max(0,(x-194)/19,(147-x)/23,4.2*t-3.2,1-4.4*t,(226-x-y*.73)/22);
        tint=157+32*patch+14*curl+77*g;
        if(j+.224*patch+.191*curl<.117+.556*edge+.19*t)opacity=0;
      }else if(y>34){
        tint=168+68*g+24*sin(x*.89+y*.44)+16*sin(x*2.216-y*.164);
      }else continue;
      map[p]=map[p+1]=map[p+2]=min(255,max(24,tint));
      map[p+3]=opacity;
    }
    if(x%16===15)yield;
  }
  const sheet=new T.DataTexture(map,256,128);
  sheet.magFilter=T.LinearFilter;
  sheet.minFilter=T.LinearMipmapLinearFilter;
  sheet.generateMipmaps=true;sheet.needsUpdate=true;
  return sheet;
}


// A tapered three or four sided branch. The same frame follows the
// sloped steel spars of the parasol without flattening vertical runs.
function rod({face},p,q,r,t,col,n=3){
  const x=q[0]-p[0],y=q[1]-p[1],z=q[2]-p[2];
  const d=hypot(x,z),length=hypot(d,y);
  const a=d?z/d:1,b=d?-x/d:0;
  const point=(o,k,i)=>{
    const u=k*cos(tau*i/n),v=k*sin(tau*i/n)/length;
    return [o[0]+u*a+v*y*b,o[1]+v*d,o[2]+u*b-v*y*a];
  };
  let A=point(p,r,0),B=point(q,t,0);
  for(let j=1;j<=n;j++){
    const C=point(p,r,j),D=point(q,t,j);
    face(A,C,D,B,col,null,.78);
    A=C;B=D;
  }
}

// Summer photographs also show a turquoise mast without the canopy.
// The outer hoop has slipped on the side towards the sand.
function frame({kit,ground,block}){
  const {barrel,face}=kit,u=-14.351,v=30.962,y=ground(u,v);
  const blue=0x348b9b,cyan=0x66afbb,metal=0xc1bfae;
  const centre=y+2.114;
  barrel(u,v,[[y-.21,.082,blue],[y+.113,.066,oxide],[y+.176,.062,cyan],
    [y+1.286,.066,blue],[y+1.339,.075,oxide],[y+1.398,.062,blue],
    [centre-.164,.058,metal],[centre-.138,.105,cyan],[centre+.03,.092,cyan],
    [centre+.064,.047,metal]],9);
  block(u,v,.084,.082,centre+.06,0,2.43);
  const pt=(i,t)=>{
    const a=tau*i/16;
    const down=max(0,sin(a-.229))**3;
    return [u+cos(a)*2.14*t,centre-.466*t*t-.421*t*down,v+sin(a)*2.084*t];
  };
  for(let i=0;i<16;i++){
    const p=(j,f)=>pt(i+j,f);
    for(let j=0;j<4;j++)
      rod(kit,p(0,j/4),p(0,(j+1)/4),.021,.017,(i+j*7)%9?metal:oxide);
    for(const t of [.682,1])rod(kit,p(0,t),p(1,t),.014,.015,i%5===3?oxide:pale);
    if(i%2===0)rod(kit,[u,centre-.455,v],p(0,.536),.012,.013,metal);
    const [x,h,z]=p(0,1),f=i%3===1? .084:.034;
    face([x-.027,h,z],[x+.027,h,z],[x-.02,h-f,z+.013],null,i%2?cyan:oxide);
  }
  for(let j=0;j<5;j++){
    const a=1.13+j*2.186,p=(k,b)=>[u+.068*cos(k),y+j*.281+b,v+.068*sin(k)];
    const A=p(a,.28),B=p(a+.501,.305),C=p(a+.348,.369),D=p(a-.166,.351);
    face(A,B,C,null,oxide);
    face(A,C,D,null,oxide);
  }
}

function sand({kit:{face},ground}){
  // Pale shell halves above the water line. Keep their convex ridges
  // close to the actual triangles of the beach.
  for(let i=0;i<37;i++){
    const u=-23+.548*i+.335*cos(23*i),v=29.761+2.65*sin(4.42*i)+.83*cos(2.68*i);
    const t=4.235*i,w=.058+.024*sin(i*13),h=.024+.01*cos(.88*i);
    const y=ground(u,v);
    const pt=(a,b,d)=>{
      const x=u+w*(a*cos(t)-b*sin(t)),z=v+w*(b*cos(t)+a*sin(t));
      return [x,ground(x,z)+d,z];
    };
    const f=pt(0,-.786,.005),r=[u,y+h,v];
    for(let j=0;j<4;j++){
      const p=k=>pt(sin(k*.632-1.264),cos(k*.632-1.264),.005);
      const c=i%5===1?0x625347:j%2?0xcdb59a:0xe3daca;
      if(!j)face(f,p(0),r,null,c);
      if(j===3)face(p(4),f,r,null,c);
      face(p(j),p(j+1),r,null,c);
    }
  }
  // Two impressions per foot. The heel, arch and outside of the ball
  // alternate as the walker turns from the water towards the stairs.
  for(let i=0;i<18;i++){
    const k=i%2?-1:1,t=.109*i;
    const u=-11.696+6.583*sin(t)+.53*t,v=34.025-5.8*(1-cos(t));
    function point(x,z,dy=.006){
      const dx=x*k+k*.098;
      const a=u+z*cos(t)+dx*sin(t),b=v-z*sin(t)+dx*cos(t);
      return [a,ground(a,b)+dy,b];
    }
    const [gold,shade]=i%3?[0xd2b087,0x9c805f]:[0xd9bd91,0xaa8d6b];
    for(const f of [0,.161]){
      const r=f? .059:.041;
      face(point(-r,f-.022),point(-r,f+.039),point(.026,f+.062),point(r,f-.02),shade);
      face(point(-r,f-.023),point(r,f-.021),point(r*.55,f-.035),point(-r*.47,f-.046),gold);
    }
    face(point(.038,.012),point(.059,.153),point(.028,.142),point(.014,.011),shade);
    for(let j=0;j<3;j++){
      const x=j*.031-.043;
      face(point(x,.227),point(x+.012,.253),point(x+.024,.235),null,shade);
    }
  }
}

// Low trailing foliage falls over the masonry in the beach views.
// On the taller, open trees the foliage is confined to the forks.
// Positions, species and the bare winter silhouette are inferred.
const bark=0x685441,wood=0x8e806c;
const needle=[0x617a36,0x859947,0x526d3f,0x869d4e,0x62834b];
const leaf=[0x769246,0x869949,0x64843d,0x548843,0x97a04d];
function branch(p,a,d,h){
  return [p[0]+d*cos(a),p[1]+h,p[2]+d*sin(a)];
}

function spray({face},p,a,f,col){
  const top=branch(p,a,-.12*f,f*(.176+.114*cos(a*4.72)));
  const end=branch(p,a,.374*f,-1.355*f);
  function strand(i){
    const t=i*tau/4,b=a+t;
    const e=.443+.092*sin(t+a)+.073*cos(t*2-a);
    const high=branch(p,b,f*e,f*(.084*cos(3*t+a)-.033+.086*sin(2*t+a)));
    const low=branch(branch(p,a,.298*f,-.719*f),b,.328*f,f*.246*sin(2*t+a));
    const tassel=branch(low,b,.221*f,-f*(.627+.739*cos(t+a)**2));
    return [high,low,tassel];
  }
  let [u,v]=strand(0);
  for(let j=1;j<=4;j++){
    const [x,y,t]=strand(j);
    face(u,x,top,null,col,broad,.91);
    face(y,v,u,null,col,sprays,.576);
    face(x,y,u,null,col,sprays,.763);
    face(end,v,y,null,col,sprays,.469);
    face(t,y,u,null,col,sprays,.63);
    u=x;v=y;
  }
}
function trailing({kit,ground,block},x,z,h,seed){
  const y=ground(x,z);
  const root=[x,y-.199,z];
  const trunk=branch(root,seed,.081,h*.368);
  const fork=branch(trunk,seed+.718,.129,h*.385);
  const peak=branch(fork,seed,.237,h*.264);
  rod(kit,root,trunk,.141,.103,bark,5);
  rod(kit,trunk,fork,.116,.069,wood,4);
  rod(kit,fork,peak,.079,.03,bark);
  block(x,z,.128,.126,y+1.584,0,1.942);
  const shade=i=>needle[(i+seed)%5];
  for(let j=0;j<7;j++){
    const angle=seed+2.39996*j;
    const reach=h*(.335+.105*cos(j*4.36+seed));
    const t=branch(trunk,angle,.436*reach,.22*h);
    const p=branch(t,angle+.18,.557*reach,h*(.201+.193*sin(7.44*j+seed)));
    rod(kit,trunk,t,.067,.056,bark);
    rod(kit,t,p,.059,.021,wood);
    spray(kit,p,angle,h*(.284+.058*sin(seed*j)),shade(j));
    const q=branch(t,angle-.514,reach*.443,h*(.106+.031*cos(j)));
    spray(kit,q,angle-.605,h*.298,shade(j+3));
  }
  for(let j=0;j<5;j++){
    const a=seed+j*tau/5;
    const p=branch(trunk,a,h*.291,.105*h);
    rod(kit,trunk,p,.046,.021,bark);
    spray(kit,p,a,h*(.286+.053*sin(j)),shade(j+4));
  }
  for(let j=0;j<2;j++){
    const a=seed+j*PI;
    spray(kit,branch(peak,a,.141*h,-.04*h),a,h*.271,shade(2*j));
  }
}

function tree({kit,ground,block},buds,x,z,h,seed){
  const y=ground(x,z),root=[x,y-.311,z];
  const trunk=branch(root,seed,.236,h*.274);
  const fork=branch(trunk,seed-1,.404,h*.237);
  rod(kit,root,trunk,.195,.144,bark,6);
  rod(kit,trunk,fork,.153,.109,wood,6);
  block(x,z,.177,.175,y+2.25,0,2.517);
  for(let i=0;i<5;i++){
    const angle=2.39996*i+seed;
    const reach=h*(.211+.105*cos(3*i+seed));
    const p=i===0?trunk:fork;
    const q=branch(p,angle,.584*reach,.22*h);
    const t=branch(q,angle+.36,.411*reach,h*(.157+.053*sin(4.34*i+seed)));
    rod(kit,p,q,.099,.062,wood,4);
    rod(kit,q,t,.068,.034,bark);
    const r=branch(t,angle-.736,.164*reach,.091*h);
    rod(kit,t,r,.039,.016,wood);
    buds.push([r,angle,1.46+.311*sin(3.496*i+seed),leaf[i]]);
    for(let j=-1;j<=1;j++){
      const a=angle+1.01*j;
      const f=branch(t,a,.7+.32*sin(i*3+j),.633+.261*j);
      const g=branch(f,a-.782,.317,.326);
      rod(kit,t,f,.038,.022,bark);
      rod(kit,f,g,.021,.008,wood);
      buds.push([g,a,.961+.226*cos(i+j+seed),leaf[(i+j+3)%5]]);
    }
  }
}

function crown({face},p,a,f,col){
  const up=branch(p,a,.209,.531*f),low=branch(p,a,-.123,-.447*f);
  function end(i){
    return branch(p,a+tau*i/7,f*(1.116+.33*sin(i*5.52+a)),f*.233*sin(3.464*i+a));
  }
  let u=end(0);
  for(let i=1;i<=7;i++){
    const v=end(i%7);
    face(u,v,up,null,col,broad,.769);
    face(low,v,u,null,col,broad,.556);
    if(i%2===0){
      const t=branch(v,a+tau*i/7,.418*f,-.152*f);
      face(u,t,up,null,col,broad,.664);
    }
    u=v;
  }
}

function* details(ctx){
  frame(ctx);
  yield;
  sand(ctx);
  yield;
  const bushes=[
    [-29.714,20.571,4.243],[-24.719,16.32,5.52],[-21.76,21.56,3.119],
    [-17.661,22.556,6.316],[-14.382,16.353,4.321],[-11.149,23.823,4.812],
    [-7.795,23.642,3.876],[-6.747,15.983,3.187],[1.364,24.434,5.092],
    [4.292,18.254,4.264],[9.571,22.661,3.811],[15.278,15.253,4.154],
    [22.425,20.935,3.971],[28.143,17.955,4.149]
  ];
  for(const [i,args] of bushes.entries()){
    trailing(ctx,...args,i+57);
    yield;
  }
  const buds=[];
  for(const args of [[-21.213,19.14,8.845,2],[2.689,15.711,9.18,3],
    [8.129,17.421,8.78,5],[23.183,17.623,9.292,7]]){
    tree(ctx,buds,...args);
    yield;
  }
  return function* leaves(){
    for(let j=0;j<buds.length;j++){
      crown(ctx.kit,...buds[j]);
      if(j%16===15)yield;
    }
  };
}

export function createScenery({T,scene,sites:[site],terrain,collider}){
  const {x,y,z,angle,lat}=site,a=angle*rad,c=cos(a),s=sin(a);
  const tx=floor(x/1000),tz=floor(z/1000);
  const local=(u,v,t=y,r=0)=>({x:x+u*c-v*s,z:z+u*s+v*c,y:t,angle:angle+r});
  const surface=footprint(local(centre,0,y-3),3.468,.052,end,3.179);
  const solids=[];
  let mesh,floorAt,level,job,gone=false,first,summer,bare;
  surface.floor=(px,pz)=>{
    if(!mesh)return;
    const u=(px-x)*c+(pz-z)*s,v=(pz-z)*c-(px-x)*s;
    const h=floorAt(u,v);
    if(h!=null&&y+h>level(px,pz))return y+h;
  };
  function* build(tile){
    level=plotHeight(tx,tz,tile);
    const ground=(u,v)=>level(x+u*c-v*s,z+u*s+v*c)-y;
    const kit=workshop(T);
    const wall=(u,b,w,f,top)=>solids.push(footprint(local(u,0,y-3.4),w,b,f,3.4+top));
    const block=(u,v,w,d,t,r=0,height=1.418)=>solids.push(footprint(local(u,v,y+t-height,r),w,-d,d,height));
    const ctx={kit,ground,block,wall};
    floorAt=apron(ctx);
    stairs(ctx);
    yield* bank(ctx);
    const addLeaves=yield* details(ctx);
    first=kit.count*3;
    if(addLeaves)yield* addLeaves();
    yield;
    const map=yield* swatches(T);
    const g=kit.finish();
    bare=g.index.array.indexOf(first/3);
    if(bare<0)bare=g.index.count;
    const colors=g.attributes.color;
    if(colors.array.length>first)summer=colors.array.slice(first);
    const mat=new T.MeshLambertMaterial({map,alphaTest:.421,vertexColors:true,side:T.DoubleSide});
    mesh=new T.Mesh(g,mat);
    mesh.position.set(x,y,z);
    mesh.rotation.y=-a;
    mesh.name='KP Majon beach';
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    scene.add(mesh);
    collider?.addExtra(solids);
  }
  const ready=terrain(tx,tz).then(tile=>{
    if(gone||!tile)return;
    job=build(tile);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* synchronous source viewer */ }
  });
  let last,day,phase;
  function watch(read){
    if(!mesh||!read||!summer)return;
    const now=Date.now(),today=floor((now+32400000)/86400000);
    if(read===last&&day===today)return;
    last=read;day=today;
    const {k,a}=read(now,lat,13);
    const g=mesh.geometry;
    g.setDrawRange(0,k==='bare'?bare:g.index.count);
    if(k==='bare')return;
    const turn=k==='autumn'?(a??1):k==='spring'?-1:0;
    if(turn===phase)return;
    phase=turn;
    const tint=turn<0?[1.26,1.22,1.136]:[1+turn*2.17,1-turn*.39,1-turn*.68];
    const col=g.attributes.color;
    for(let i=0;i<summer.length;i++)col.array[first+i]=min(65535,round(summer[i]*tint[i%3]));
    col.addUpdateRange(first,summer.length);col.needsUpdate=true;
  }
  return {ready,surface,watch,dispose(){
    if(gone)return;
    gone=true;job?.return();
    if(mesh){
      collider?.removeExtra(solids);
      scene.remove(mesh);
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.material.map.dispose();mesh.geometry.dispose();mesh.material.dispose();
    }
    level=floorAt=job=mesh=summer=null;
  }};
}
