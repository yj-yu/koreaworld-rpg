// Both arms point back towards the beach at an angle to the long piers.
// Use the same mitres for the slabs and the walk so even a walk along
// the wet edge cannot drop through a seam.
import { rod, ring } from './north-moorings.js';
import { coping, wall, rock, rubber } from './north-sinpho-paint.js';

const west={left:0,right:6.6,tip:-37,half:4.6,bend:x=>128.6-.269*x};
const east={left:72.9,right:79.5,tip:-68,half:8.2,bend:x=>173.2-.233*x};
const arms=[west,east],land=12;
const steel=0x676968,cream=0xfff9ea,cement=0xc9bcaa,iron=0x403e39,rust=0x8d5534;
const {abs,hypot,ceil,atan2,cos,sin,PI}=Math;

export const y=2.048;
export function floorAt(x,z){
  if(z<=land){
    if(z>=-52&&x>=-34&&x<=102)return y+.0053*Math.min(40,land-z);
    return;
  }
  for(const {left,right,tip,half,bend} of arms){
    if(x>right||x<tip)continue;
    const end=bend(x);
    if(z<=end+half&&(x>=left||z>=end-half))return y;
  }
}

function bollard(k,x,z){
  k.box(x,y+.047,z,.445,.094,.465,rust);
  k.barrel(x,z,[[y+.081,.144,iron],[y+.32,.116,iron],
    [y+.35,.182,rust],[y+.409,.176]],8);
}

// Cast concrete tetrahedra occur in piles along the open side of the
// outer arm. A truncated leg uses two rings around its own axis.
function armour(k,x,h,z,a,s){
  for(let i=0;i<4;i++){
    const b=a+i*PI*2/3,p=i===3?1:-1/3,q=i===3?0:Math.sqrt(8)/3;
    const c=cos(b),d=sin(b);
    function corner(j,top){
      const t=j*PI/2+.32,r=s*(top ? .236 : .383),u=r*cos(t),v=r*sin(t);
      const w=top?1.028*s:.058*s;
      return [x+(q*w-p*u)*c-v*d,h+p*w+q*u,z+(q*w-p*u)*d+v*c];
    }
    for(let j=0;j<4;j++)
      k.face(corner(j,false),corner(j+1,false),corner(j+1,true),corner(j,true),cement,rock,.71);
    k.face(corner(0,true),corner(1,true),corner(2,true),corner(3,true),cream,rock);
  }
}

export function* quay(k,block){
  function top(x,u,a,b,c,d,h=y,j=y){
    k.face([x,j,b],[u,j,d],[u,h,c],[x,h,a],cream,coping);
  }
  function side(x,z,u,v,band=false,h=y,j=y){
    const n=ceil(hypot(u-x,v-z)/5.4);
    for(let i=0;i<n;i++){
      const p=i/n,q=(i+1)/n;
      const a=x+p*(u-x),b=z+p*(v-z),c=x+q*(u-x),d=z+q*(v-z);
      const e=h+p*(j-h),f=h+q*(j-h),t=band ? .217 : 0;
      k.face([a,-.39,b],[c,-.39,d],[c,f-t,d],[a,e-t,b],cream,wall,.79);
      if(band)k.face([a,e-t,b],[c,f-t,d],[c,f,d],[a,e,b],cream,rubber);
    }
  }
  for(let i=0;i<16;i++){
    const a=-52+i*4,b=a+4,h=floorAt(0,a),j=floorAt(0,b);
    for(let x=-34;x<102;x+=8)top(x,x+8,a,b,a,b,h,j);
    side(-34,a,-34,b,false,h,j);
    side(102,a,102,b,false,h,j);
  }
  side(-34,-52,102,-52,false,floorAt(0,-52),floorAt(0,-52));
  for(const [x,u] of [[-34,0],[6.6,72.9],[79.5,102]])
    side(x,land,u,land,true);
  yield;

  for(const arm of arms){
    const {left:l,right:r,tip,half,bend}=arm,t=bend(l)-half,b=bend(r)-half;
    const n=ceil((t-land)/5.5),eastSide=arm===east;
    for(let i=0;i<n;i++){
      const at=(j,end)=>land+j/n*(end-land);
      top(l,r,at(i,t),at(i+1,t),at(i,b),at(i+1,b));
    }
    side(l,land,l,t,eastSide);
    side(r,land,r,b,!eastSide);
    const m=ceil((r-tip)/6),rows=eastSide?3:2;
    for(let i=0;i<m;i++){
      const x=tip+(r-tip)*i/m,u=tip+(r-tip)*(i+1)/m;
      const at=(j,w)=>bend(w)-half+j/rows*2*half;
      for(let j=0;j<rows;j++)top(x,u,at(j,x),at(j+1,x),at(j,u),at(j+1,u));
    }
    side(r,b,r,b+2*half);
    side(tip,bend(tip)-half,tip,bend(tip)+half);
    side(tip,bend(tip)-half,l,t);
    side(tip,bend(tip)+half,r,b+2*half);
    yield;

    // Raised outer wall with flush expansion joints. The lower kerb on
    // the inside leaves the mooring hardware within reach.
    const outer=eastSide?r-.307:l+.307,inner=eastSide?l+.17:r-.17;
    const end=eastSide?b+2*half:t;
    k.box(outer,y+.479,(end+land)/2,.56,.96,end-land,cement,wall);
    k.box(outer,y+.988,(end+land)/2,.602,.076,end-land,cream);
    block(outer,(end+land)/2,.601,end-land,y,1.013);
    for(let z=20;z<end-1;z+=6.18)
      k.box(outer,y+.484,z,.566,.973,.027,iron);
    // The short crossarms show up against the water from the yard.
    // Set the foot on the cap, clear of the pedestrian strip.
    for(let z=23;z<end-2;z+=23.6){
      const h=y+1.025;
      k.box(outer,h+.068,z,.35,.135,.372,steel);
      k.box(outer,h+.884,z,.096,1.616,.098,iron);
      k.box(outer,h+1.506,z,1.14,.075,.083,steel);
      for(const s of [-1,1]){
        k.box(outer+s*.453,h+1.562,z,.198,.086,.131,iron);
        k.box(outer+s*.453,h+1.486,z,.176,.069,.113,0xd3c7a1);
      }
    }
    const finish=eastSide?t:b;
    for(let z=land;z<finish;z+=5){
      const len=Math.min(4.94,finish-z);
      k.box(inner,y+.046,z+len/2,.28,.092,len,cement);
    }
    for(const sign of [-1,1]){
      const start=tip,stop=sign<0?l:r;
      const a=bend(start)+(half-.309)*sign,d=bend(stop)+(half-.309)*sign;
      const theta=atan2(d-a,stop-start),width=hypot(stop-start,d-a);
      const x=(stop+start)/2,z=(a+d)/2,high=eastSide&&sign===1;
      const h=high?1.02:.39,angle=theta*180/PI;
      k.place(x,0,z,angle);
      k.box(0,y+h/2,0,width,h,.515,cement,wall);
      k.box(0,y+h+.011,0,width,.085,.553,cream);
      k.place(0,0,0,0);
      block(x,z,width,.556,y,h+.06,angle);
    }
    // Join the low parapets around the exposed elbow as well.
    if(!eastSide){
      k.box(r-.182,y+.195,b+half,.331,.39,2*half,cement);
      block(r-.182,b+half,.331,2*half,y,.39);
    }
    k.box(tip+.308,y+.31,bend(tip),.575,.62,half*2,cement);
    block(tip+.308,bend(tip),.575,half*2,y,.62);
    // Fix the float to the inside of the raised wall.
    const dir=eastSide?-1:1;
    const z=eastSide?65.66:112.81;
    ring(k,outer+dir*.414,y+.526,z,.299,.073,true,true);
    for(const side of [-1,1])
      k.box(outer+dir*.363,y+.42,z+side*.326,.193,.08,.065,steel);
    for(let z=22.7;z<finish-2;z+=11.8){
      const dx=eastSide?-1:1;
      bollard(k,inner-.45*dx,z);
      if(z>37){
        const x=inner+.316*dx;
        ring(k,x,1.09,z,.371,.107,false,true);
        for(const sign of [-1,1])
          rod(k,[x,1.385,z+sign*.198],[x-.472*dx,2.156,z+sign*.183],.022,iron);
      }
    }
    yield;
  }
  for(let i=0;i<72;i++){
    const x=east.tip+2.1*i;
    armour(k,x,.739+.43*sin(i*17),east.bend(x)+9.17+cos(i)*.59,i*2.37,1.38+.392*sin(i*9));
    if(i%3!==1)armour(k,x+.56,.183,east.bend(x)+10.95,1-i,.983);
    if(i%24===23)yield;
  }
}
