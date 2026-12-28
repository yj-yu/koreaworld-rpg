// The open yards along the lane above Rajin's waterfront. The gate
// centres line up with the doors of the twelve houses. Fence styles,
// wash tubs, clotheslines and their arrangement are regional estimates.
import { footprint, plotHeight, workshop } from './north-display-kit.js';
import { rod, ring } from './north-moorings.js';

const {PI,abs,sin,cos,min,max,hypot,round,floor,ceil}=Math;
const white=0xffffff,pale=0xf3f0e4,ash=0xcac8b9,stone=0x8a867c;
const wine=0x672e24,tan=0xb06b47,cedar=0x784838,wood=0x9e7b55,heat=0x5c3626;
const teal=0x255d53,blue=0x417181,iron=0x46585a,mint=0x4d8982;
const brick=[5,5,179,54],lime=[5,68,179,54],wave=[195,5,151,18];
const picket=[195,31,151,57],sprig=[195,97,39,26],bark=[243,97,54,26],reed=[306,97,40,26];
const fish=[356,5,47,113],shirt=[413,5,42,61],trousers=[463,5,42,61],floral=[413,75,91,45];
const sides=[-1,1];
// Gate centre and foot of each step, left and right setbacks.
const plots=[
  [-43.726,5.772,-43.646,7.359,8.84,11.735],
  [-41.455,-5.871,-41.602,-8.955,8.84,11.735],
  [-12.536,-6.22,-12.833,-12.478,9.345,11.735],
  [-14.918,5.772,-14.824,7.758,9.345,11.735],
  [17.925,5.772,18.012,7.512,6.447,11.735],
  [44.856,5.772,44.908,6.915,9.345,11.735],
  [20.651,-6.22,20.37,-12.135,9.345,11.735],
  [48.001,-6.22,47.629,-14.068,9.345,11.735],
  [91.232,-6.22,91.072,-9.769,9.345,11.735],
  [89.453,6.067,89.747,12.273,9.345,11.047],
  [119.216,-6.22,118.707,-16.437,9.345,11.735],
  [117.981,5.772,118.063,7.492,9.345,11.735]
];

function sheet(T){
  const data=new Uint8Array(512*128*4).fill(255);
  const paint=([x,y,w,h],draw)=>{
    for(let i=-3;i<w+3;i++)for(let j=-3;j<h+3;j++){
      const u=(i+.5)/w,v=(j+.5)/h;
      const grain=((17*i*j+3198*i+731*j+103409)%59-29)*.49;
      const col=draw(u,v,grain),k=((127-y-j)*512+x+i)*4;
      if(!col){data[k+3]=0;continue;}
      for(let a=0;a<3;a++)data[k+a]=min(255,max(0,col[a]));
    }
  };
  const seam=t=>abs(t-round(t));
  for(const tile of [brick,lime])paint(tile,(u,v,g)=>{
    const n=v*10,a=floor(n),b=u*15+(a&1)*.5;
    const joint=seam(b)<.048||seam(n)<.095;
    const edge=seam(b)<.087||seam(n)<.204;
    const drift=12*sin(a*43.33+floor(b)*2.985);
    const k=(edge?-13:4)+g+drift-v*v*15;
    if(joint)return [216+g,202+g,184+g];
    return tile===brick?[167+k,74+.81*k,51+.77*k]:[190+k,181+k,153+k];
  });
  paint(wave,(u,v,g)=>{
    const a=cos(PI*2*u*12);
    if(v<.199+.169*a)return;
    const k=g+a*15+22*cos(5*v)-(v<.376+.159*a?24:0);
    return [48+k*.6,116+k,109+k];
  });
  paint(picket,(u,v,g)=>{
    const t=u*13,x=seam(t);
    if(x>.38||v<x*.176)return;
    const k=g*.76+sin(t*46)*5-v*v*26-(x>.31?33:0);
    return [241+k,232+k,214+k];
  });
  paint(sprig,(u,v,g)=>{
    const d=4.88*(u-.5)**2+4.63*(v-.524)**2;
    const edge=.116*sin(29*u+4*v)+.023*g;
    if(d>.949+edge||d>.18&&g< -9)return;
    const k=208+g-53*d+22*cos(44*u+9*v)+13*cos(28*v);
    return [k,k+4,k-4];
  });
  paint(bark,(u,v,g)=>{
    const x=u+.033*sin(10*v+5*u),a=sin(103*x)*21+14*sin(47*x+6*v)+g;
    return [198+a,181+a,162+a];
  });
  paint(reed,(u,v,g)=>{
    const h=v*10,y=floor(h),k=13*cos(h*6.283)+g;
    const t=seam(5*u+.5*(y&1))<.118;
    return [190+k,140+k,88+k].map(n=>t?n-38:n);
  });
  const folds=(u,v,g)=>222+16*sin(37*u+v)+g*.72-11*v+10*cos(7*u-2*v);
  paint(shirt,(u,v,g)=>{
    const w=abs(u-.5);
    if(v<.081*w || (w<.123&&v<.063)||w>.494-.21*v ||
      (w>.332&&v>.411-.232*w))return;
    const k=folds(u,v,g)+(v>.914?-27:0);
    return [k+7,k+9,k+13];
  });
  paint(trousers,(u,v,g)=>{
    const x=abs(u-.5);
    if(v>.272&&x<(v-.272)*.116||x>.338+v*.117)return;
    const k=folds(u,v,g)+(v<.093?-32:0);
    return [k,k+5,k+9];
  });
  paint(floral,(u,v,g)=>{
    const a=seam(12*u+(floor(v*6)&1)*.5),b=seam(6*v);
    if(a*a+b*b<.058)return [248+g,187+g,133+g];
    const k=folds(u,v,g);
    return [k+9,k-12,k-18];
  });
  paint(fish,(u,v,g)=>{
    const a=.078*sin(v*6.3)*v+.027*sin(13*v),x=abs(u-.5-a);
    const w=v<.16?.079+.238*sin((v+.016)*12):
      v<.8?.099+.174*(1-v)+.127*sin((v-.124)*4.6):.106+1.57*(v-.8);
    if(v<0||x>w||v>.916+x*.179)return;
    const rib=seam(19*v+3*x)<.16;
    const lit=g+24*cos(x*37)-27*x/w-(rib?23:0);
    if(v<.157&&x>.096&&x<.201&&v>.051&&v<.129)
      return x>.174?[200+g,161+g,114+g]:[33,19,12];
    if(v>.803||v<.158||x>.812*w)return [128+lit,89+lit,57+lit];
    if(v<.238&&x<.19)return [113+lit,46+lit,37+lit];
    if(x<.048)return [233+g,217+g,186+g];
    return [242+lit,206+lit,169+lit];
  });
  const map=new T.DataTexture(data,512,128);
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

// The wall follows the grade. Joints are hidden inside the piers.
function fences(kit,level,block,plot,index){
  const [a,b,u,v,left,right]=plot,sign=b<0?-1:1;
  const whitewash=index%4===1||index===10;
  const hue=whitewash?ash:wine,rail=whitewash?blue:teal;
  const to=abs(v-b);
  const l=a-left,r=a+right;
  const turn=b+sign*min(5.57,to+2.59);
  const opening=1.546;
  function pillar(x,z,gate){
    const w=gate?.568:.319,y=level(x,z);
    const h=y+(gate?1.433:1.096);
    kit.box(x,(y+h-.217)/2,z,w,h-y+.22,w,gate?ash:hue);
    kit.box(x,h+.052,z,w+.094,.112,w+.094,rail);
    if(!gate)return;
    kit.box(x,h+.157,z,w,.105,w,mint);
    kit.box(x,y+.234,z,w+.054,.203,w+.054,stone);
    kit.box(x,y+.943,z-sign*.301,w*.627,.246,.061,whitewash?teal:wine);
    kit.box(x,y+.943,z-sign*.339,w*.437,.175,.027,whitewash?mint:tan);
  }
  function wall(x,z,X,Z,side,skip){
    const dx=X-x,dz=Z-z,d=hypot(dx,dz),n=max(1,round(d/3.55));
    const A=dx/d,C=dz/d;
    block((x+X)/2,(z+Z)/2,d+.353,.417,1.29,side);
    for(let j=0;j<n;j++){
      const a=x+dx*j/n,b=z+dz*j/n,c=x+dx*(j+1)/n,e=z+dz*(j+1)/n;
      const L=level(a,b),R=level(c,e);
      const end=(i,h,t)=>i?[c-C*t,R+h,e+A*t]:[a-C*t,L+h,b+A*t];
      function span(y1,y2,d1,d2,col,map,shade){
        kit.face(end(0,y1,d1),end(1,y1,d1),end(1,y2,d2),end(0,y2,d2),col,map,shade);
      }
      for(const s of sides){
        span(-.264,.216,s*.135,s*.135,hue,null,.588);
        span(.215,.892,s*.125,s*.125,white,whitewash?lime:brick,.854);
        span(.842,1.02,s*.171,s*.171,white,wave,.83);
        span(.959,1.049,s*.187,0,rail,null,.716);
      }
      if(!skip||j>0)pillar(a,b,false);
      if(!side&&index%3===1&&j!==1){
        const k=sign*.04;
        for(const y of [1.117,1.389])span(y,y+.083,k,k,wood);
        span(.92,1.582,k-.083*sign,k-.083*sign,white,picket,.773);
      }
    }
    if(side)pillar(X,Z,false);
    else{
      pillar(X,Z,true);
      block(X,Z,.601,.601,1.69,false);
    }
  }
  wall(l,b,a-opening,b,false,false);wall(r,b,a+opening,b,false,false);
  wall(l,b,l,index===4?8.671:turn,true,true);
  wall(r,b,r,turn,true,true);
  // Separate flagstones keep the short path snug against the last
  // stair, also where only one step-length of yard is visible.
  const x=t=>a+(u-a)*t,z=t=>b+(v-b)*t;
  const n=ceil((to+.88)/.612);
  const p=(t,d)=>{
    const X=x(t)+d,Z=z(t);
    return [X,level(X,Z)+.028,Z];
  };
  for(let j=0;j<n;j++){
    const t=(j+.007)/n*(1+.86/to)-.86/to,q=(j+.97)/n*(1+.86/to)-.86/to;
    for(const s of sides)kit.face(p(t,.02*s),p(t,.823*s),p(q,.823*s),p(q,.02*s),
      (j+s+index)%3===0?ash:0xb4ac98);
  }
}

// Pin the top of every panel. The two bend shapes share the same
// vertices so even the pieces nearest the camera stay on the line.
function line(kit,wash,level,block,weights,a,b,w,kind,seed){
  const x=a-w/2,X=a+w/2;
  const l=level(x,b)+2.469,r=level(X,b)+2.469;
  for(const [u,y] of [[x,l],[X,r]]){
    kit.box(u,y-1.283,b,.122,2.935,.125,wood);
    kit.box(u,y+.152,b,.179,.081,.17,iron);
    kit.box(u,y-2.454,b,.254,.451,.222,stone);
    for(const h of [0,.086])kit.box(u,y+h,b,.154,.04,.167,iron);
  }
  block(a,b,w+.241,.435,2.61,false);
  const at=t=>[x+w*t,l+(r-l)*t-.708*t*(1-t),b];
  const n=kind===0?10:6;
  for(let j=0;j<n;j++)rod(kit,at(j/n),at((j+1)/n),.012,heat);
  for(let j=0;j<n;j++){
    const salted=kind===0||kind===2&&j<3;
    const t=(j+.5)/n;
    const [u,y,v]=at(t),k=j+seed;
    const sx=sin(7*k+3),sz=sin(3*k-2);
    const cut=salted?fish:k%5===2?trousers:k%3===0?floral:k%3===1?shirt:null;
    const length=salted?.752+.121*sz:cut===trousers?1.085:cut===shirt?.819:1.15+.121*sx;
    const width=salted?.217+.043*sx:cut===trousers?.49:cut===shirt?.764:.733+.053*sz;
    const shade=salted?[0xeedbc7,0xffefcf,white][k%3]:cut===trousers?0x343545:
      [0xf6ecdc,0xc9cfd6,0xf0d3ce,0x8f332d,0xe2e4ed,0x6398ae,0xffe5b9][k%7];
    const knot=salted?.061:.026;
    if(salted)rod(kit,[u,y+.039,v],[u,y-.186,v],.009,cedar);
    else for(const sign of sides){
      const p=u+sign*width*.329;
      kit.box(p,y-.049,v,.043,.13,.038,k%2?wood:ash);
    }
    const col=salted?2:4,rows=salted?2:3;
    const vertex=(i,m)=>{
      const f=i/col-.5,d=m/rows;
      return [u+width*f+sx*d*.054,y-knot-d*length+.015*f*sz,
        v+.091*sx*d*d+.024*d*sin(11*f+.542*d)];
    };
    const stage=sin(seed+k*2.47);
    for(let q=0;q<col;q++)for(let h=0;h<rows;h++){
      const uv=cut&&[cut[0]+cut[2]*q/col,cut[1]+cut[3]*h/rows,cut[2]/col,cut[3]/rows];
      const bend=side=>[(side/rows)**2*(.093+sz*.034),stage];
      weights.push(bend(h+1),bend(h+1),bend(h),bend(h));
      wash.face(vertex(q,h+1),vertex(q+1,h+1),vertex(q+1,h),vertex(q,h),
        shade,uv,.82+.163*(q%2));
    }
  }
}

// A parked roadster beside a wall, with a rear carrier, chain guard,
// front basket and kickstand. Each wheel touches its own patch of soil.
function bicycle(kit,level,block,x,z,color){
  const a=level(x-.539,z)+.365,b=level(x+.539,z)+.365;
  const p=(u,y,d=0)=>[x+u,(a+b)*.5+(b-a)*u/1.078+y,z+d];
  const tube=(l,r,radius,c)=>rod(kit,p(...l),p(...r),radius,c);
  const silver=0xc3c5bc,black=0x25282b;
  const rear=[-.539,0],axle=[.539,0],seat=[-.21,.491],gear=[-.074,-.049];
  const head=[.325,.54],stem=[.269,.713];
  for(const s of sides){
    const x0=x+s*.539,y=s<0?a:b;
    ring(kit,x0,y,z,.336,.031);
    for(let i=0;i<10;i++){
      const r=PI*i/5;
      const t=j=>[x0+.307*cos(j),y+.307*sin(j),z];
      rod(kit,t(r),t(r+PI/5),.009,silver);
      rod(kit,[x0,y,z+.028*(i%2?1:-1)],t(r),.004,ash);
    }
    const d=s*.051;
    tube([...rear,d],[...seat,d],.013,color);
    tube([...rear,d],[...gear,d],.014,color);
    tube([...axle,d],[.354,.441,d],.014,color);
    tube([-.539,0,d],[-.659,.411,d],.011,iron);
    tube([-.736,.413,d],[-.29,.413,d],.016,black);
    tube([...stem,d],[.224,.71,s*.27],.018,silver);
    tube([.224,.71,s*.27],[.087,.704,s*.27],.021,black);
  }
  tube(gear,head,.023,color);
  tube([.325,.51],seat,.021,color);
  tube(gear,seat,.026,color);
  tube([.364,.437],stem,.022,silver);
  tube(seat,[-.213,.573],.023,silver);
  kit.box(...p(-.218,.552),.272,.065,.175,heat);
  kit.box(...p(-.311,-.073,.068),.616,.108,.034,iron);
  tube([-.074,-.049,.104],[-.153,-.161,.104],.018,silver);
  kit.box(...p(-.153,-.179,.153),.092,.033,.14,black);
  tube([-.158,.04,.032],[-.264,-.397,.261],.014,iron);
  kit.box(...p(.512,.393),.245,.028,.336,black);
  for(const h of [.503,.629]){
    tube([.39,h,-.167],[.39,h,.167],.009,iron);
    tube([.637,h,-.167],[.637,h,.167],.009,iron);
  }
  for(const s of sides){
    for(let k=0;k<4;k++){
      const u=.392+k*.081;
      tube([u,.409,s*.167],[u,.632,s*.167],.007,iron);
    }
    tube([.384,.629,s*.167],[.642,.629,s*.167],.012,black);
  }
  block(x,z,1.86,.587,1.17,false);
}

const greens={spring:0x9cc659,summer:0x75a44f,autumn:0xecad44};

// Cut trunks with upright shoots, as on the road above the harbour.
// Keep the trimmed stubs after leaf fall.
const trunks=[[-49.05,5.189],[-37.9,5.174],[-25.81,5.058],[-10.926,4.984],
  [30.556,4.702],[35.387,4.913],[51.928,4.834],[79.793,-4.91],[99.12,-4.825],[124.285,-4.855]];
function pollard(kit,level,block,boughs,x,z,k){
  const y=level(x,z),h=2.862+.482*cos(k*5),t=sin(k*3.23+.68);
  const stem=(a,r,i)=>{
    const v=2*PI*i/7;
    return [x+t*.189*a/h+cos(v)*r,y+a,z+.13*sin(a)-sin(v)*r];
  };
  const top=stem(h,0,0),base=0x958576,wood=0x7c6656;
  const profile=[[-.22,.218,pale],[.65,.147,base],[h-.217,.118,base],[h,.139]];
  for(let i=0;i<7;i++){
    for(let j=0;j<3;j++){
      const [a,r,col]=profile[j],[b,s]=profile[j+1];
      kit.face(stem(a,r,i),stem(a,r,i+1),stem(b,s,i+1),stem(b,s,i),col,bark,.738);
    }
    kit.face(top,stem(h,.139,i),stem(h,.139,i+1),null,0xc7aa7c);
  }
  for(let j=0;j<5;j++){
    const r=k*33.544+j*1.2572;
    const q=.846+.263*cos(7*r);
    const [u,v,w]=stem(h-.331-.136*sin(17*r),0,0);
    const bud=[u+.421*cos(r),v+.551,w+.421*sin(r)];
    const high=[u+q*cos(r),v+1.403+.36*sin(41*r),w+q*sin(r)];
    rod(kit,[u,v,w],bud,.057,wood);
    rod(kit,bud,high,.029,base);
    const side=[high[0]+.35*sin(r),high[1]-.46,high[2]-.35*cos(r)];
    rod(kit,bud,side,.021,wood);
    boughs.push([...high,r,k],[...side,r+1.55,k]);
  }
  block(x,z,.47,.513,h+.14,false);
}
function clump(kit,[x,y,z,a,k]){
  const s=.927+.241*sin(27*a+k);
  for(let i=0;i<6;i++){
    const r=a+i*2.41,b=.537*s*sin(r),c=.537*s*cos(r);
    const u=x+.341*s*cos(r),v=z+.341*s*sin(r),h=y+.243*sin(3*r);
    const d=(.429+.251*sin(7*r))*s*(i%2?1:-1);
    kit.face([u+b,h-.431*s,v-c],[u-b,h-.431*s,v+c],
      [u-b+d*cos(r),h+.846*s,v+c+d*sin(r)],[u+b+d*cos(r),h+.846*s,v-c+d*sin(r)],
      greens.summer,sprig,.611);
  }
}

// A woven basket and enamel wash tub at the end of a line. The
// corrugated board rests on the lip. Neither enters the gate opening.
function washday(kit,level,block,x,z,k){
  function turn(u,y,profile,tile){
    const p=(j,i)=>{
      const [h,r]=profile[j],a=i*PI/8;
      return [u+r*cos(a),y+h,z-r*sin(a)];
    };
    for(let i=0;i<16;i++){
      const n=profile.length-1;
      for(let j=0;j<n;j++){
        const [,,color]=profile[j];
        kit.face(p(j,i),p(j,i+1),p(j+1,i+1),p(j+1,i),color,color===white?tile:null,.772);
      }
      kit.face([u,y+profile[n][0],z],p(n,i),p(n,i+1),null,profile[n][2]);
    }
  }
  const a=x-.39,b=x+.371,y=level(a,z),h=level(b,z);
  const rim=k?blue:0x9a3029;
  turn(a,y,[[-.081,.198,iron],[.048,.216,pale],[.191,.313,rim],[.214,.334,rim],
    [.236,.314,pale],[.047,.177,0xa0b8ba]]);
  // Both rails and every rib use the same slanted plane.
  const p=(i,j,v=0)=>[a+.018+.922*i-.387*v,y+.109+.387*i+.922*v,z+j];
  for(const side of sides)
    rod(kit,p(-.141,.115*side),p(.451,.115*side),.022,cedar);
  for(let i=0;i<18;i++){
    const v=i*.026-.12;
    rod(kit,p(v,-.106),p(v,.106),.014,i%2?wood:0xbd9061);
  }
  rod(kit,p(.436,-.108),p(.436,.108),.015,cedar);
  turn(b,h,[[-.076,.211,wood],[.043,.217,white],[.388,.289,heat],
    [.404,.301,wood],[.438,.29,wood],[.433,.258,heat],[.279,.218,heat]],reed);
  for(const side of sides){
    const p=t=>[b+.101*cos(t),h+.408+.153*sin(t),z+side*.28];
    for(let j=0;j<7;j++)rod(kit,p(j*PI/7),p((j+1)*PI/7),.013,wood);
  }
  for(let j=0;j<3;j++){
    const col=j===1?(k?0x5686a2:0x91463c):pale,w=j===2?.321:.386;
    kit.box(b+j*.012,h+.334+j*.072,z,w,.079,.267,col);
    for(const s of sides)kit.box(b+j*.012+s*(w/2-.04),h+.377+j*.072,z,.013,.01,.262,k?blue:wine);
  }
  block(x,z,1.469,.718,.559,false);
}

export function createScenery({T,scene,terrain,collider,sites:[origin]}){
  const {x,z,angle}=origin,a=angle*PI/180,c=cos(a),s=sin(a);
  const tx=floor(x/1000),tz=floor(z/1000),bounds=[];
  const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let gone=false,solid,lines,job,first,cut,day,season,stage='summer';
  function watch(pos,read,ms=performance.now()){
    if(!lines)return;
    const now=Date.now(),today=floor((now+32400000)/86400000);
    if(read&&(read!==season||today!==day)){
      day=today;season=read;
      const {k}=read(now,origin.lat,origin.y);
      if(k!==stage){
        const g=solid.geometry;
        stage=k;
        g.setDrawRange(0,k==='bare'?cut:g.index.count);
        if(k!=='bare'){
          const rgb=new T.Color(greens[k]??greens.summer),attr=g.attributes.color;
          for(let j=first;j<attr.count;j++){
            const shade=(j-first)%4<2?.611:1;
            attr.setXYZ(j,shade*rgb.r,shade*rgb.g,shade*rgb.b);
          }
          attr.addUpdateRange(first*3,(attr.count-first)*3);
          attr.needsUpdate=true;
        }
      }
    }
    const dx=pos.x-x,dz=pos.z-z;
    const close=abs(c*dx+s*dz-37)<122&&abs(c*dz-s*dx)<51;
    const t=ms*.001,moving=close&&!still?.matches;
    const weights=lines.morphTargetInfluences;
    weights[0]=moving?.83*sin(1.487*t)+.14*sin(3.22*t):0;
    weights[1]=moving?.581*sin(1.9*t+.18):0;
  }
  function* build(tile){
    const kit=workshop(T,128,[407,124,0,0]),wash=workshop(T,128,[407,124,0,0]);
    kit.place(0,0,0,angle);wash.place(0,0,0,angle);
    const y=plotHeight(tx,tz,tile),level=(u,v)=>y(x+c*u-s*v,z+s*u+c*v);
    function block(u,v,w,d,h,side){
      const m={x:x+c*u-s*v,z:z+s*u+c*v,angle:angle+(side?90:0),y:level(u,v)};
      const p=footprint(m,w*.5,-d*.5,d*.5,h);
      p.low-=.344;p.top+=.34;
      bounds.push(p);
    }
    const weights=[];
    for(const [i,plot]of plots.entries()){
      fences(kit,level,block,plot,i);
      const [u,v]=plot,k=v>0?1:-1;
      if([1,2,6,7,8,9,10].includes(i)){
        const type=i===2||i===8||i===10?0:i===6?2:1;
        line(kit,wash,level,block,weights,u+5.82,v+k*1.783,5.516,type,i);
      }
      if(i===1||i===7||i===9)washday(kit,level,block,u+2.141,v+k*1.762,i===1);
      if(i===1||i===6||i===9)bicycle(kit,level,block,u-4.024,v+k*.821,i===6?blue:teal);
      yield;
    }
    const boughs=[];
    for(const [k,[u,v]]of trunks.entries()){
      pollard(kit,level,block,boughs,u,v,k);
      if(k%3===2)yield;
    }
    first=kit.count;
    for(const bough of boughs)clump(kit,bough);
    const laundry=wash.finish();
    laundry.morphTargetsRelative=true;
    laundry.morphAttributes.position=[0,1].map(i=>{
      const p=new Float32Array(weights.length*3);
      for(const [n,[weight,phase]]of weights.entries()){
        const amount=weight*(i?phase:1);
        p[n*3]=-s*amount;
        p[n*3+1]=i?0:.076*amount;
        p[n*3+2]=c*amount;
      }
      return new T.Float32BufferAttribute(p,3);
    });
    laundry.computeBoundingBox();laundry.computeBoundingSphere();
    const mat=new T.MeshLambertMaterial({vertexColors:true,map:sheet(T),side:T.DoubleSide,alphaTest:.406});
    function place(geo,name){
      const m=new T.Mesh(geo,mat);
      m.position.set(x,0,z);m.name=name;m.receiveShadow=true;
      m.updateMatrix();m.matrixAutoUpdate=false;
      scene.add(m);return m;
    }
    const walls=kit.finish();
    cut=walls.index.array.indexOf(first);
    walls.setDrawRange(0,walls.index.count);
    solid=place(walls,'KP Rajin yards');
    lines=place(laundry,'KP Rajin lines');
    collider?.addExtra(bounds);
  }
  const ready=terrain(tx,tz).then(tile=>{
    if(gone)return;
    job=build(tile);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* synchronous source viewer */ }
  });
  return {ready,watch,dispose(){
    if(gone)return;
    gone=true;
    if(!solid){job?.return();return;}
    collider?.removeExtra(bounds);
    for(const m of [solid,lines]){
      scene.remove(m);
      m.geometry.dispose();
    }
    solid.material.map.dispose();solid.material.dispose();
    lines=solid=job=null;
  }};
}
