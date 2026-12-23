// Chimchon, Pyongbu line. Public sources and limits in NORTH_PHOTOS.md.
// Local u follows the road to the east, v points at the hut. The track
// crosses obliquely. Keep wheel contact and the two footways separate.
import { workshop, footprint } from './north-display-kit.js';

const {sin,cos,PI,abs,max}=Math;
const rad=PI/180,road=14, c=cos(road*rad),s=sin(road*rad);
const chalk=0xeeeada,steel=0x59605e,shadow=0x313a3a,ink=0x20282b,verm=0xb63824;
const stone=0xa79e8e,bright=0xf8f6ea,brass=0xb98852,red=0xa83221;
const base=7;
const grain=0x8d6b4f;
const uv=i=>[16+32*i,128,0,0];
const world=(u,v)=>[u*c-v*s,u*s+v*c];
const directions=[-1,1];
function set(kit,u,v,y,turn=0){
  const [x,z]=world(u,v);
  kit.place(x,y,z,road+turn);
}
function boxAt(kit,u,v,y,w,d,h,col,turn=0){
  set(kit,u,v,y,turn);
  kit.box(0,h/2,0,w,h,d,col);
}
function bound(site,u,v,y,w,d,h,turn=0){
  const [x,z]=world(u,v);
  return footprint({x:site.x+x,z:site.z+z,y,angle:road+turn},w/2,-d/2,d/2,h);
}

// The x and z slopes here are from the track endpoints stored at 0.1 m.
const axes=[[-42.2,49],[-47.6,54.8]].map(([x,z])=>{
  const len=Math.hypot(x,z);
  return [(x*c+z*s)/len,(z*c-x*s)/len];
});
const axis=t=>axes[t<0?0:1];
function local(t,n){
  const [a,b]=axis(t);
  return [a*t+b*n,b*t-a*n];
}
// The deck falls 6.7 mm per metre toward the south-west. Crossfall
// matches the asphalt. Ease both approaches back under the existing road.
function level(t,n){
  const p=max(0,abs(n)-1.68);
  return 7.186-.0067*t+.0073*n-.054*p;
}
// The door is on the east face. A negative door offset in the facade's
// local x direction becomes a positive v after the quarter turn.
const hutU=-14.24,hutV=11.72,slab=6.83,doorV=.644;
const landing=.628,run=.298,rise=.178,nose=2.69,halfStep=.716;
function porch(u,v){
  if(Math.abs(u)<=2.559&&Math.abs(v)<=2.1415)return slab+landing;
  if(Math.abs(v-doorV)>halfStep||u<2.559)return;
  // Adjacent caps overlap. Use the upper front edge at each joint.
  for(let i=0;i<4;i++)if(u<=nose+run*i+.1805)return slab+landing-rise*i;
}
function surface(site){
  function floor(x,z){
    const dx=x-site.x,dz=z-site.z;
    const u=dx*c+dz*s,v=dz*c-dx*s;
    if(v>8.05)return porch(u-hutU,v-hutV);
    const [a,b]=axis(-.445*u+.895*v),t=a*u+b*v,n=b*u-a*v;
    if(abs(v)>8.05||abs(n)>5.7)return;
    return level(t,n);
  }
  return {x0:site.x-21,x1:site.x+12,z0:site.z-12,z1:site.z+13,floor};
}
function deck(kit){
  set(kit,0,0,0);
  const at=(t,n,h=0)=>{
    // Fit the panel ends to the oblique kerbs. Keep the seams in
    // the middle straight. The apron ends just below the asphalt.
    if(abs(t)>4.2){
      const [a,b]=axis(t);
      const edge=((t>0?8.05:-8.05)+a*n)/b;
      const ratio=(abs(t)-4.2)/5.25;
      t+=ratio*(edge-(t>0?9.45:-9.45));
    }
    const [u,v]=local(t,n);
    return [u,level(t,n)+h,v];
  };
  function strip(l,r,b,f,h,col,shade){
    kit.face(at(b,l,h),at(f,l,h),at(f,r,h),at(b,r,h),col,null,shade);
  }
  for(let j=-9;j<9;j++){
    const b=j*1.05,f=b+1.05;
    const y=j%2===0?0xafa999:0xb6ad9d;
    for(const d of directions){
      const pair=(a,z,h,col,l=b,r=f)=>strip(...(d<0?[-z,-a]:[a,z]),l,r,h,col);
      pair(1.68,5.7,0,0x716e66);
      // Radial seams between the fitted approach slabs.
      pair(1.69,5.684,.003,j%3?0x77746e:0x736f69,b+.011,f-.011);
      pair(.56,.86,0,shadow);
      pair(.615,.651,.006,0x756353);
      pair(.79,.835,.006,0x756353);
      pair(.85,1.68,0,steel);
      pair(.858,1.67,.008,y,b+.009,f-.009);
      pair(1.515,1.576,.009,0x928979,b+.009,f-.009);
      for(const q of [b+.18,f-.18])pair(1.073,1.14,.011,steel,q-.034,q+.034);
    }
    strip(-.57,.57,b,f,0,steel);
    strip(-.56,.56,b+.009,f-.009,.009,y,.94);
    for(const x of [-.44,.44])strip(x-.038,x+.038,b+.098,b+.162,.012,steel);
  }
  // Side faces terminate below the grass. The motor lanes are unobstructed.
  for(const t of [-9.45,9.45]){
    for(const [a,b] of [[-5.7,-1.68],[-1.68,1.68],[1.68,5.7]]){
      const l=t>0?a:b,r=t>0?b:a;
      kit.face(at(t,l,-.35),at(t,r,-.35),at(t,r),at(t,l),stone);
    }
  }
}

// Fill a prism between two parallel contours. Both outlines, including
// their winding, are kept so the back of each crossbuck is readable as metal.
function plate(kit,x,y,z,halfW,halfH,d,angle,col){
  const cs=cos(angle),sn=sin(angle);
  const edge=(u,v,q)=>[x+cs*u-sn*v,y+sn*u+cs*v,z+q];
  const ring=q=>[edge(-halfW,-halfH,q),edge(halfW,-halfH,q),edge(halfW,halfH,q),edge(-halfW,halfH,q)];
  const a=ring(d/2),b=ring(-d/2);
  kit.face(...a,col);kit.face(b[1],b[0],b[3],b[2],col);
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    kit.face(a[i],b[i],b[j],a[j],col);
  }
}
const lettering={
  gi:'015157 9099',cha:'2131 0353 232508 2558 7079 7494',
  jo:'0191 414306 4396 4648 0898',sim:'202305 2345 7075 1777791917',
};
function letter(kit,name,x,y,z,turn,w){
  const cs=cos(turn),sn=sin(turn);
  for(const line of lettering[name].split(' ')){
    let old;
    for(let j=0;j<line.length;j+=2){
      const u=(Number(line[j])-4.5)*w/9,v=(4.5-Number(line[j+1]))*w/9;
      const a=x+cs*u-sn*v,b=y+sn*u+cs*v;
      if(old){
        const dx=a-old[0],dy=b-old[1],sz=.073*w/Math.hypot(dx,dy);
        const X=dy*sz,Y=-dx*sz;
        kit.face([old[0]+X,old[1]+Y,z],[a+X,b+Y,z],[a-X,b-Y,z],[old[0]-X,old[1]-Y,z],ink);
      }
      old=[a,b];
    }
  }
}
function crossbuck(kit){
  kit.barrel(0,0,[[-.29,.166,stone],[.13,.166,steel],[.173,.075,chalk],[3.17,.057]],8);
  for(const d of directions){
    const z=.098-d*.023;
    plate(kit,0,2.87,z,.872,.151,.039,d*PI/4,steel);
    plate(kit,0,2.87,z+.022,.861,.141,.008,d*PI/4,bright);
  }
  // Read down each board, from the right. Painted strokes stay
  // independent of device fonts and language settings.
  for(const [key,x,y,turn] of [['gi',1,1,-1],['cha',-1,-1,-1],['jo',-1,1,1],['sim',1,-1,1]]){
    letter(kit,key,x*.391,2.87+y*.391,.13-x*y*.023,turn*PI/4,.205);
  }
  for(const y of [2.79,2.95])kit.box(0,y,.156,.032,.032,.024,steel);
  for(const y of [1.17,2.58,2.87])kit.box(0,y,-.029,.164,.05,.16,steel);
  for(const j of [-1,1])lamp(kit,j);
}

function lamp(kit,d){
  const x=.243*d,y=2.073;
  kit.box(0,y,-.037,.624,.063,.089,steel);
  const p=(i,r,z)=>[x+cos(PI*i/8)*r,y+sin(PI*i/8)*r,z];
  for(let i=0;i<16;i++){
    const j=i+1;
    kit.face([x,y,-.105],p(j,.153,-.105),p(i,.153,-.105),null,ink);
    for(const [r,z,b,v,col] of [[.153,-.105,.19,.036,ink],[.19,.036,.178,.076,steel],[.178,.076,.146,.074,ink]]){
      kit.face(p(i,r,z),p(j,r,z),p(j,b,v),p(i,b,v),col);
    }
    kit.face(p(i,.146,.074),p(j,.146,.074),[x,y,.105],null,0x591c16,uv(d<0?1:2));
    if(i<8){
      const lip=k=>p(k,.178,.135+sin(PI*k/8)*.126);
      kit.face(p(i,.178,.076),p(j,.178,.076),lip(j),lip(i),shadow);
      kit.face(p(i,.178,.076),lip(i),lip(j),p(j,.178,.076),ink);
    }
  }
}

function motor(kit){
  kit.box(0,-.05,0,.596,.43,.642,stone);
  kit.box(0,.203,0,.413,.115,.463,shadow);
  for(let j=0;j<5;j++)kit.box(0,.343+.154*j,0,.336,.155,.376,j%2?red:chalk);
  kit.box(0,1.057,.029,.607,.411,.396,steel);
  kit.box(0,1.274,.029,.663,.054,.418,ink);
  kit.box(-.013,1.072,.245,.519,.319,.033,stone);
  kit.box(-.013,1.075,.269,.466,.282,.028,steel);
  for(let i=-1;i<=1;i++)kit.box(.123,.987+i*.046,.29,.118,.017,.03,shadow);
  for(const d of directions){
    kit.box(d*.215,1.155,.29,.032,.032,.025,brass);
    kit.box(d*.128,.256,.174,.055,.052,.059,steel);
  }
  kit.box(0,1.127,-.23,.115,.115,.17,ink);
}

// A single pivot carries both the striped tube and its short counterweight.
function barrier(kit,side){
  const u=-10.81*side,v=5.87*side;
  const [x,z]=world(u,v),angle=road+(side===1?90:-90),y=side===1?6.994:7.272;
  set(kit,u,v,y,angle-road);
  motor(kit);
  set(kit,u,v,y+1.127,angle-road);
  const begin=kit.count;
  const span=5.86;
  for(let i=0;i<12;i++){
    const col=(i%2?bright:verm);
    const b=-i*span/12,f=-(i+1)*span/12;
    const corner=(v,k)=>[v,(.065+.004*v)*cos(k*PI/3),-.277+(.065+.004*v)*sin(k*PI/3)];
    for(let j=0;j<6;j++){
      kit.face(corner(b,j),corner(b,j+1),corner(f,j+1),corner(f,j),col,null,.95);
    }
  }
  kit.box(-span,.001,-.277,.073,.104,.104,verm);
  kit.box(.328,0,-.277,1.19,.118,.121,shadow);
  kit.box(.744,0,-.277,.39,.326,.26,steel);
  kit.box(.727,0,-.277,.071,.347,.271,ink);
  for(const d of directions)kit.box(.055,.044*d,-.277,.774,.036,.159,red);
  kit.box(0,0,-.348,.198,.196,.068,stone);
  kit.box(0,0,-.395,.113,.121,.052,ink);
  kit.box(0,0,-.433,.06,.064,.043,brass);
  return {begin,end:kit.count,x,y:y+1.127,z,c:cos(angle*rad),s:sin(angle*rad)};
}
function verge(kit,bounds,site){
  for(const d of directions){
    const u=-12.28*d,v=6.09*d,y=d===1?6.986:7.283;
    set(kit,u,v,y,d===1?90:-90);
    crossbuck(kit);
    bounds.push(bound(site,u,v,y,.31,.31,3.46));
    bounds.push(bound(site,-10.81*d,5.87*d,d===1?6.994:7.272,.656,.625,1.35));
    // Concrete edge posts in the photograph follow the outer verge.
    for(let i=0;i<5;i++){
      const a=-d*(12.45+i*2.17),b=d*(i<2?8.59:8.78),h=base-.07+.01*a-.003*b;
      boxAt(kit,a,b,h-.34,.152,.164,1.014,chalk);
      boxAt(kit,a,b,h+.569,.158,.17,.061,red);
      boxAt(kit,a,b,h+.677,.142,.154,.025,stone);
    }
  }
}

// A timber window casement, with the inside sill and the strips of
// glass visible between the painted rails. No photographic textures.
function windowBay(kit,x,y,z,w,h){
  kit.box(x,y,z,w+.119,h+.125,.057,0xc4bfb0);
  kit.box(x,y,z+.04,w,h,.059,shadow);
  const a=w/2-.048,t=h/2-.051;
  for(const j of directions){
    const d=x+a*.5*j;
    kit.box(d,y,z+.064,a-.026,t*2,.017,0x394e50);
    const left=d-a/2+.016,right=d+a/2-.016;
    for(const [b,u,col] of [[-t,-.15,0x334444],[-.15,.26,0x51605b],[.29,t,0x849598]]){
      kit.face([left,y+b,z+.079],[right,y+b,z+.079],[right,y+u,z+.079],[left,y+u,z+.079],col,uv(3),.56);
    }
    kit.box(d,y+.267,z+.093,a,.041,.041,bright);
    kit.box(x+j*a,y,z+.094,.044,h-.012,.05,chalk);
    kit.box(x,y+j*t,z+.091,w,.055,.068,chalk);
    kit.box(x+j*.044,y-.143,z+.133,.017,.087,.029,brass);
  }
  kit.box(x,y,z+.114,.054,h,.051,0xd2d2c4);
  kit.box(x,y-h/2-.065,z+.089,w+.25,.087,.218,0xb5afa0);
  kit.box(x,y+h/2+.071,z+.05,w+.212,.053,.147,chalk);
}
function cabin(kit,bounds,site){
  // A raised white square west of the line, clear of both pavements.
  const a=hutU,b=hutV;
  set(kit,a,b,slab);
  kit.box(0,.113,0,4.93,.847,4.127,0x928f87,null,.75);
  kit.box(0,.56,0,5.118,.136,4.283,0xccc5b3);
  kit.box(0,1.947,0,3.885,2.689,3.077,0xece9df,null,.81);
  kit.box(0,.79,0,3.947,.326,3.12,0x999a8d);
  kit.box(0,.989,0,4.009,.084,3.152,bright);
  kit.box(0,3.18,0,4.04,.118,3.189,0xaca796);
  kit.box(0,3.268,0,4.115,.094,3.268,chalk);
  for(const d of directions){
    set(kit,a,b,slab);
    for(const j of directions){
      kit.box(1.929*d,2.055,1.512*j,.135,2.168,.121,0xe0dbcb);
    }
    set(kit,a,b,slab,d===1?0:180);
    if(d===1)windowBay(kit,0,2.013,1.556,1.33,1.17);
    else for(const u of [-.835,.835])windowBay(kit,u,2.081,1.556,1.258,1.259);
  }
  set(kit,a,b,slab,90);
  windowBay(kit,0,2.081,1.957,1.442,1.259);
  set(kit,a,b,slab,-90);
  windowBay(kit, .707,2.067,1.957,1.02,1.239);
  kit.box(-doorV,1.763,1.985,1.121,2.28,.12,0xd5d2c0);
  kit.box(-doorV,1.715,2.047,1.002,2.182,.038,ink);
  kit.box(-doorV,1.702,2.072,.942,2.097,.031,0x819588);
  kit.box(-doorV,1.153,2.096,.751,.751,.033,steel);
  for(let i=0;i<5;i++)kit.box(-.944+.15*i,1.153,2.126,.141,.722,.033,0x718677);
  kit.box(-doorV,2.221,2.094,.741,.858,.037,0x3e5253,null,.56);
  kit.box(-doorV,2.221,2.127,.038,.862,.028,0xabb0a2);
  kit.box(-doorV,2.221,2.127,.742,.044,.028,0xabb0a2);
  kit.box(-.287,1.638,2.113,.07,.189,.037,shadow);
  kit.box(-.345,1.654,2.159,.164,.034,.082,brass);
  for(let i=0;i<4;i++){
    const h=landing-rise*i,p=nose+run*i;
    kit.box(-doorV,h-.17,p-.02,1.38,.30,.321,stone);
    kit.box(-doorV,h-.0235,p,2*halfStep,.047,.361,chalk);
  }
  // Stop at the wall and both rails. Leave the steps and the landing
  // in front of the door open. The base wraps around the stair well.
  bounds.push(bound(site,a,b,slab-.175,4.11,3.18,4.56));
  bounds.push(bound(site,a,b-2.036,slab-.175,4.8,.07,1.64));
  bounds.push(bound(site,a-2.355,b,slab-.175,.07,4.12,1.64));
  bounds.push(bound(site,a,b+2.067,slab-.175,5.12,.15,landing+.175));
  for(const d of directions){
    const end=d*2.14,edge=doorV+d*halfStep;
    bounds.push(bound(site,a+2.48,b+(end+edge)/2,slab-.175,.16,abs(end-edge),landing+.175));
  }
  // Low painted railing around the viewing platform.
  set(kit,a,b,slab);
  for(let i=-3;i<=3;i++){
    kit.box(i*.785,1.021,-2.036,.052,.839,.052,steel);
    kit.box(i*.785,.678,-2.036,.108,.099,.099,steel);
  }
  for(const y of [.957,1.43]){
    kit.box(0,y,-2.036,4.771,.049,.052,0xd3d4c8);
    kit.box(-2.355,y,0,.052,.049,4.112,0xd3d4c8);
  }
  for(const z of [-1,0,1,2])kit.box(-2.355,1.019,z,.052,.821,.052,steel);
}

function roof(kit){
  set(kit,hutU,hutV,slab);
  const cap=0xcfc7ad;
  kit.box(0,3.31,0,4.852,.127,3.984,0x6d604e);
  kit.box(0,3.368,0,4.923,.091,4.066,0xf8efd7);
  kit.box(0,3.412,0,5.021,.056,4.114,0xb2ab98);
  // The four surfaces share hip lines. Fine standing seams and
  // alternating matt panels give the roof a visible crown at a distance.
  for(let k=0;k<4;k++){
    const long=k%2===0,front=long?2.063:2.514,half=long?2.514:2.063;
    const lip=long?.451:0,depth=long?0:.451;
    set(kit,hutU,hutV,slab,90*k);
    const pt=(x,t,h=0)=>[x*(half*(1-t)+lip*t),3.437+.969*t+h,front*(1-t)+depth*t];
    const n=long?20:17;
    for(let j=0;j<n;j++){
      const a=2*j/n-1,b=2*(j+1)/n-1;
      const col=[0x997863,0x9c7c68,0x916f59,0x917761][(j+3*k)%4];
      kit.face(pt(a,0),pt(b,0),pt(b,1),lip?pt(a,1):null,col,null,.79);
      if(j!==0){
        const l=pt(a,0),h=pt(a,.924),w=.014;
        const u=[l[0],l[1]+.025,l[2]],v=[h[0],h[1]+.021,h[2]];
        kit.face([l[0]-w,l[1],l[2]],u,v,[h[0]-w,h[1],h[2]],0x765c4c);
        kit.face(u,[l[0]+w,l[1],l[2]],[h[0]+w,h[1],h[2]],v,0xbd9981);
      }
    }
    for(const d of directions){
      const a=pt(d,0,.054),b=pt(d,1,.054);
      const u=pt(d,0,.092),v=pt(d,1,.092);
      a[0]-=.145*d;b[0]-=.145*d;
      if(d<0)kit.face(u,a,b,v,cap);
      else kit.face(a,u,v,b,cap);
      kit.face(pt(d,0),pt(d,0,.093),pt(d,1,.093),pt(d,1),cap);
    }
    const r=long?8:7;
    for(let j=-r;j<=r;j++)kit.box(j*half/(r+1),3.217,front-.225,.071,.092,.412,grain);
    if(long){
      kit.box(0,3.39,front+.032,5.046,.077,.098,0xc7c6b7);
      kit.box(2.024,1.87,1.679,.094,2.526,.094,0xb5b5ad);
      for(const h of [.91,2.759])kit.box(2.024,h,1.679,.143,.044,.139,steel);
      plate(kit,1.717,3.187,1.686,.391,.047,.11,.417,0xb5b5ad);
    }
  }
  set(kit,hutU,hutV,slab);
  kit.box(0,4.443,0,1.045,.134,.213,cap);
}

function makeMotion(geometry,arms){
  const {position,normal}=geometry.attributes;
  const first=arms[0].begin*3;
  const points=position.array.slice(first),normals=normal.array.slice(first);
  let last=-1;
  return fraction=>{
    if(last===fraction)return;
    last=fraction;
    const angle=(fraction-1)*PI*.485;
    const ca=cos(angle),sa=sin(angle);
    // Rotate both booms about their own hinge. Reuse the rest pose,
    // never the last frame, even after an interrupted closing cycle.
    for(const a of arms){
      for(let i=a.begin*3;i<a.end*3;i+=3){
        const j=i-first;
        const x=points[j]-a.x,y=points[j+1]-a.y,z=points[j+2]-a.z;
        const u=x*a.c+z*a.s,du=(ca-1)*u-sa*y;
        position.array[i]=points[j]+du*a.c;
        position.array[i+1]=a.y+sa*u+ca*y;
        position.array[i+2]=points[j+2]+du*a.s;
        const nx=normals[j],ny=normals[j+1],nz=normals[j+2];
        const nu=nx*a.c+nz*a.s,dn=(ca-1)*nu-sa*ny;
        normal.array[i]=Math.max(-127,Math.min(127,Math.round(nx+dn*a.c)));
        normal.array[i+1]=Math.max(-127,Math.min(127,Math.round(sa*nu+ca*ny)));
        normal.array[i+2]=Math.max(-127,Math.min(127,Math.round(nz+dn*a.s)));
      }
    }
    for(const data of [position,normal]){
      data.clearUpdateRanges();data.addUpdateRange(first,points.length);data.needsUpdate=true;
    }
  };
}

export function createScenery({T,scene,collider,sites:[site]}){
  const bounds=[],tread=surface(site);
  const steady=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let closed=false,mesh,turn,lights,lastLamp=-1;
  function* build(){
    const kit=workshop(T,256,uv(0));
    deck(kit);
    yield;
    cabin(kit,bounds,site);
    yield;
    roof(kit);
    yield;
    verge(kit,bounds,site);
    yield;
    const arms=directions.map(d=>barrier(kit,d));
    const geo=kit.finish();
    turn=makeMotion(geo,arms);
    // Include the upright tips as well as the roof and lowered arms.
    geo.boundingBox.max.y=max(geo.boundingBox.max.y,14.5);
    geo.boundingBox.getBoundingSphere(geo.boundingSphere);
    lights=new T.DataTexture(new Uint8Array(64),16,1);
    const material=new T.MeshLambertMaterial({vertexColors:true,emissive:0xffffff,emissiveMap:lights});
    mesh=new T.Mesh(geo,material);
    mesh.name='KP Chimchon hut';
    mesh.position.set(site.x,0,site.z);
    mesh.receiveShadow=true;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    watch();
    scene.add(mesh);
    collider?.addExtra(bounds);
  }
  function watch(hour){
    if(!mesh||closed)return;
    const crossings=scene.userData.trainsApi?.()?.crossings;
    const gate=crossings?.list?.find(entry=>entry.chimchon);
    turn(gate?.a??0);
    const h=hour??globalThis.__game?.clockH?.()??12;
    const night=h<6||h>=18;
    const on=gate?.on||gate?.a>.2;
    const side=!on?0:steady?.matches?3:1+(Math.floor(performance.now()/500)%2);
    const state=side+(night?4:0);
    if(state===lastLamp)return;
    lastLamp=state;
    const pixels=lights.image.data;
    pixels.fill(0);
    if(side&1)pixels.set([255,13,1,255],4);
    if(side&2)pixels.set([255,13,1,255],8);
    if(night)pixels.set([89,59,23,255],12);
    lights.needsUpdate=true;
  }
  const job=build();
  let ready;
  if(globalThis.__koopWork)ready=globalThis.__koopWork.run(job);
  else while(!job.next().done){ /* source-only clients */ }
  return {ready,watch,surface:tread,dispose(){
    if(closed)return;
    closed=true;
    if(!mesh){job.return();return;}
    collider?.removeExtra(bounds);
    scene.remove(mesh);
    mesh.geometry.dispose();mesh.material.dispose();lights.dispose();
    mesh=turn=lights=null;
  }};
}
