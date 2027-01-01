// The round lawn lies on a slope between the residential entrances.
// Split each paving strip on the actual terrain triangles. A horizontal
// disk would be buried at one end and float at the other.
import {readFileSync} from 'node:fs';
import {Vector3} from 'three';
import {decodeTerrainTile,quadFlip} from '../../src/chunk-format.js';

function clip(poly,a,b){
  const side=([x,z])=>(b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0]);
  const result=[];
  let p=poly.at(-1),u=side(p);
  for(const q of poly){
    const v=side(q);
    if((u<0)!==(v<0)){
      const t=u/(u-v);
      result.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])]);
    }
    if(v>=0)result.push(q);
    p=q;u=v;
  }
  return result;
}

function surfaces(k){
  const {x,z,ry,ground}=k.site,c=Math.cos(ry),s=Math.sin(ry),base=ground(x,z);
  const {heights,cover,x0,z0,cell,n}=decodeTerrainTile(readFileSync('public/chunks/height_3_9.bin'));
  const world=([u,v])=>[x+c*u+s*v,z+c*v-s*u];
  const level=(u,v)=>ground(...world([u,v]))-base;
  const ix=([a])=>Math.floor((a-x0)/cell),iz=([,b])=>Math.floor((b-z0)/cell);
  function pave(plan,lift,tint,split=false){
    const points=plan.map(world);
    const columns=points.map(ix),rows=points.map(iz);
    const corner=([a,b])=>[c*(a-x)-s*(b-z),ground(a,b)-base+lift,s*(a-x)+c*(b-z)];
    function patch(a,b,d){
      let poly=points;
      for(const [u,v] of [[a,b],[b,d],[d,a]]){
        if(poly.length<3)return;
        poly=clip(poly,u,v);
      }
      // A clipped lawn can contain a long arc. Use its centroid to
      // avoid shading wedges. Splitting a shared edge on only one side
      // would leave a crack when positions are quantised.
      if(split&&poly.length>3){
        const center=[0,1].map(j=>poly.reduce((s,p)=>s+p[j],0)/poly.length);
        poly=[center,...poly,poly[0]];
      }
      for(let m=1;m+1<poly.length;m++){
        const p=poly[0],q=poly[m],r=poly[m+1];
        const area=(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
        if(Math.abs(area)<.0006)continue;
        // Discard sub-centimetre tips that would quantise to one vertex.
        if([[p,q],[q,r],[r,p]].some(([a,b])=>Math.hypot(a[0]-b[0],a[1]-b[1])<.009))continue;
        const vertices=(area>0?[p,r,q]:[p,q,r]).map(corner);
        k.face(vertices,tint);
      }
    }
    for(let i=Math.min(...columns);i<=Math.max(...columns);i++){
      for(let j=Math.min(...rows);j<=Math.max(...rows);j++){
        const l=x0+i*cell,t=z0+j*cell;
        const a=[l,t],b=[l+cell,t],d=[l,t+cell],e=[l+cell,t+cell];
        if(quadFlip(heights,cover,j*n+i,n)){
          patch(a,b,e);patch(a,e,d);
        }else{
          patch(a,b,d);patch(e,d,b);
        }
      }
    }
  }
  return {pave,level};
}

// Stems, seat supports and seat tops keep the original collision rings.
// Crown axes and the shadow of each planting bed vary at the vertex level.
const {sin,cos,PI,min,max,hypot}=Math;
const tau=2*PI;
const lawn=[-20.4,48.7];
const planting=[[-46,45],[-42,54],[-37,65],[-31,69],[-20,70],[-12,68],
  [1,59],[2,53],[.41,42],[-10,28],[-35,32],[-2,63]];
const seats=[[-27,68],[-17,68],[-17,29],[-41.2,49]];
const up=new Vector3(0,1,0);
function tone(rgb,t){
  const channel=n=>min(255,max(0,Math.round((rgb>>>n&255)*t)));
  return channel(16)*65536+channel(8)*256+channel(0);
}
const field=(x,z)=>.046*sin(x*.69+cos(z*1.24))+.038*cos(z*.94-x*.66)+.024*sin(x*2.41+z*1.39);

// Use an irregular lower skirt, a staggered shoulder and an off-centre
// top. The normals curve across neighbouring faces, so the outline can
// read as a tuft without a flat-shaded polygon at every change in colour.
function tuft(k,x,y,z,rx,ry,rz,a,n,rgb){
  const c=cos(a),s=sin(a);
  const at=(u,v,w)=>[x+c*rx*u-s*rz*w,y+v*ry,z+s*rx*u+c*rz*w];
  const top=at(.12,.99,-.12),base=at(-.13,-.84,.11);
  const ring=(lift,twist,r)=>Array.from({length:n},(_,j)=>{
    const t=a+j*tau/n+twist,R=r+.094*sin(23*t+5*a);
    return at(R*cos(t),lift+.17*sin(11*t-a),R*sin(t));
  });
  const low=ring(-.32,0,.99),upper=ring(.436,2.62/n,.896);
  const paint=(u,v,w)=>{
    const d=(v-y)/ry;
    const normal=new Vector3((u-x)/rx,d*1.31,(w-z)/rz).normalize();
    const colour=tone(rgb,.868+.322*d+.071*sin(u*5.7+v*2.3-w*2.7));
    return {normal,color:colour};
  };
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    k.face([low[j],base,low[i]],paint);
    k.face([low[i],upper[i],low[j]],paint);
    k.face([low[j],upper[i],upper[j]],paint);
    k.face([upper[i],top,upper[j]],paint);
  }
}

function tree(k,x,z,level,i){
  const y=level(x,z),a=i*2.399;
  k.volume(k.rect(x-.19,x+.19,z-.19,z+.19),y-.27,y+3.61);
  const pine=![1,3,6,11].includes(i);
  const h=(pine?7.89:6.97)+1.08*sin(1.81*i+.34);
  const bark=pine?0x625041:0x766350;
  const trunk=[[0,0,-.27,.264],[.081*cos(a),.092*sin(a),1.4,.181],
    [-.075*cos(a),-.13*sin(a),3.39,.146],[.25*cos(a),.27*sin(a),h-.72,.069]];
  function offset(height){
    const j=height>3.39?2:height>1.4?1:0;
    const [u,v,b]=trunk[j],[U,V,B]=trunk[j+1],t=(height-b)/(B-b);
    return [u+(U-u)*t,v+(V-v)*t];
  }
  const rings=trunk.map(([dx,dz,lift,r])=>
    k.circle(x+dx,z+dz,r,5).map(([u,v])=>[u,y+lift,v]));
  for(let m=1;m<rings.length;m++){
    const A=rings[m-1],B=rings[m];
    const mat=(u,v,w)=>{
      const [du,dw]=offset(v-y);
      return {normal:new Vector3(u-x-du,.012,w-z-dw).normalize(),
        color:tone(bark,.87+.12*sin(14*u-5*w)+.12*(v-y)/h)};
    };
    for(let j=0;j<A.length;j++)k.face([A[j],B[j],B[(j+1)%A.length],A[(j+1)%A.length]],mat);
  }

  // Deliberately offset the limbs. Pines have low, wide, interrupted
  // shelves with daylight between them. The other crowns are rounder.
  const leaf=pine?[0x507047,0x496742,0x44674d,0x57714c][i%4]
    :i===1||i===11?0x956338:0x758340;
  function arm(j,count,extra){
    const t=a+j*2.39+(extra ? .78 : 0),dx=cos(t),dz=sin(t);
    const dist=(pine?2.39:1.68)+.37*sin(t*4.1);
    const bottom=pine?4.04:4.57;
    const b=bottom+(h-bottom)*(j+(extra ? .31 : 0))/count;
    const tip=[x+dist*dx,y+b,z+dist*dz];
    const lift=b-(pine?1.46:1.01);
    const [du,dw]=offset(lift);
    const socket=(u,v,w,r)=>[0,1,2].map(i=>{
      const angle=i*tau/3;
      const across=sin(angle)*r,along=cos(angle)*r;
      return [u+dx*along*.52-dz*across,v-.84*along,w+dz*along*.52+dx*across];
    });
    const L=socket(x+du,y+lift,z+dw,.143);
    const R=socket(...tip,.069);
    for(let m=0;m<3;m++){
      const next=(m+1)%3;
      k.face([L[m],R[m],R[next],L[next]],bark);
    }
    const width=extra?1.44:2.26;
    tuft(k,...tip,width+.24*sin(t),pine?(extra ? .81 : 1.16):1.79,width*.86,t,pine||extra?5:6,
      tone(leaf,.9+.108*j));
    if(!extra&&j<2){
      // Offset lobes break up the silhouette on the two lowest shelves.
      const sign=(i+j)%2?1:-1;
      tuft(k,tip[0]+1.16*dx-sign*dz,tip[1]+.23,tip[2]+1.16*dz+sign*dx,
        1.31,pine ? .83 : 1.22,1.16,t+1.21,pine?4:5,tone(leaf,1.076));
    }
  }
  const count=pine?4:3;
  for(let j=0;j<count;j++)arm(j,count,false);
  tuft(k,x+.26*cos(a),y+h,z+.27*sin(a),2.64,pine?1.34:1.74,2.35,a+.71,pine?6:7,tone(leaf,1.105));
  k.detail(()=>{
    arm(0,3,true);
    arm(1,3,true);
  });
}


// Planting follows the dense eastern and southern edges seen from
// above. The beds taper to the pavement at the open approaches and
// break behind the seats. Irregular sections follow the local DEM.
function banks(k,level){
  const arcs=[[1,45,22.76],[54,73,21.74],[84,99,21.64],[114,145,23.16],
    [155,172,22.8],[179,197,25.41],[216,239,22.87],[287,310,23.38],[331,352,22.23]];
  for(const [start,stop,r] of arcs){
    const count=Math.ceil((stop-start)/3.86);
    const section=i=>{
      const a=(start+(stop-start)*i/count)*PI/180;
      const t=min(1,i*.75,(count-i)*.75);
      const center=r+.41*cos(11*a),width=min(center-18.64,3.42+.39*sin(29*a));
      const crown=.34+.067*sin(47*a);
      return [[-1,-.159],[-.73,.23+.04*cos(32*a)],[.13*cos(21*a),crown],
        [.69,.19+.068*sin(19*a)],[1,-.16]].map(([u,h])=>{
        const d=center+width*u*(.41+.59*t);
        const x=lawn[0]+d*cos(a),z=lawn[1]+d*sin(a);
        return [x,level(x,z)+(h+.14)*t-.14,z];
      });
    };
    const paint=(a,y,b)=>{
      const dx=a-lawn[0],dz=b-lawn[1],d=hypot(dx,dz);
      const t=(d-r)/2.98,h=y-level(a,b);
      return {normal:new Vector3(dx*t/d,1,dz*t/d).normalize(),
        color:tone(0x536436,.67+.88*h+field(a,b))};
    };
    let A=section(0);
    for(let i=1;i<=count;i++){
      const B=section(i);
      for(let j=0;j<4;j++){
        k.face([A[j],B[j],B[j+1]],paint);
        k.face([A[j],B[j+1],A[j+1]],paint);
      }
      A=B;
    }
  }
}

function bed(k,x,z,level,i){
  const d=hypot(x-lawn[0],z-lawn[1]);
  const u=(x-lawn[0])/d,v=(z-lawn[1])/d;
  for(const s of [-1,1]){
    const a=x-v*s*1.61,b=z+u*s*1.61;
    if(seats.some(([p,q])=>Math.abs(p-a)<2.8&&Math.abs(q-b)<1.56))continue;
    const height=.387+.096*sin(i+s);
    tuft(k,a,level(a,b)+.253,b,1.76,height,1.27,Math.atan2(u,-v),5,
      [0x778442,0x5a733c,0x667f3b][(i+s+4)%3]);
  }
}

function bench(k,x,z,level){
  const y=level(x,z),metal=0x3e4541;
  const paint=[0x996440,0xa16b46,0x945f3d,0xaa734e];
  for(const d of [-1.14,1.14]){
    const u=x+d;
    const support=k.rect(u-.13,u+.13,z-.31,z+.31);
    k.volume(support,level(u,z)-.2,y+.38);
    // Narrow, recessed steel feet and a bearer sit inside each support.
    for(const t of [-.215,.215]){
      const v=z+t;
      k.block(u-.112,u+.112,v-.072,v+.072,level(u,v)-.16,y+.36,metal);
    }
    k.block(u-.13,u+.13,z-.308,z+.308,y+.321,y+.465,metal,0x59605a);
  }
  k.volume(k.rect(x-1.5,x+1.5,z-.34,z+.34),y+.37,y+.55);
  for(let j=0;j<4;j++){
    const a=z-.34+j*.17,b=a+.154;
    k.block(x-1.5,x+1.5,a,b,y+.455,y+.55,0x74472f,paint[j]);
    k.detail(()=>{
      // Edge highlights and the line of dark steel fixings show the
      // timber joint without using a separate texture.
      k.roof(k.rect(x-1.49,x+1.49,a,a+.015),y+.557,0xbf8e69);
      for(const d of [-1.14,1.14]){
        const u=x+d;
        k.roof(k.rect(u-.019,u+.019,a+.058,a+.096),y+.56,0x594337);
      }
    });
  }
}

export function courtyard(k){
  const {pave,level}=surfaces(k);
  const [x,z]=lawn;
  const shade=(u,v)=>{
    let light=1;
    for(const [a,b] of planting){
      const dx=u-a,dz=v-b;
      light=min(light,.73+.0048*(dx*dx+dz*dz));
    }
    return light;
  };
  const lawnColour=(u,y,v)=>{
    const r=hypot(u-x,v-z);
    const edge=1-.19*max(0,(r-13.85)/1.25);
    const green=.67*field(u,v)+.034*sin(u*.4-v*.13);
    return {normal:up,color:tone(0x788e46,(.98+green)*shade(u,v)*edge)};
  };
  const stone=rgb=>(u,y,v)=>({normal:up,color:tone(rgb,shade(u,v)*(1+.39*field(u,v)))});
  function band(x,z,r,t,y,color){
    const a=k.circle(x,z,r,40),b=k.circle(x,z,t,40);
    for(let i=0;i<40;i++){
      const j=(i+1)%40;
      const tint=typeof color==='function'?color:stone(tone(color,1+.031*sin(i*11.34)));
      pave([a[i],a[j],b[j],b[i]],y,tint);
    }
  }
  pave(k.circle(x,z,13.85,40),.055,lawnColour,true);
  band(x,z,13.85,15.1,.055,lawnColour);
  band(x,z,15.1,15.45,.063,0x938e7e);
  band(x,z,15.45,18.1,.05,0xb4ad97);
  band(x,z,18.1,18.4,.057,0x8f8979);
  // The smaller loop encroaches on the lawn by the northern approach.
  pave(k.circle(-26.3,36.7,4.94,28),.074,stone(0xb2aa97));
  band(-26.3,36.7,3.72,4.04,.086,0x837e71);
  pave(k.circle(-26.3,36.7,3.28,24),.086,stone(0x697f44));

  banks(k,level);
  for(const [i,[u,v]] of planting.entries()){
    tree(k,u,v,level,i);
    bed(k,u,v,level,i);
  }
  for(const [u,v] of seats)bench(k,u,v,level);
}
