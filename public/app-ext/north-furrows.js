// Fields next to the Pyongbu crossing at Chimchon. The two visible
// channels follow OSM ways 671539558 and 671539560. Crop, boundaries
// within the arable mask and construction are estimates (NORTH_PHOTOS.md).
import { workshop } from './north-display-kit.js';

const {floor,ceil,round,min,max,abs,hypot,cos,sin,PI}=Math;
const lerp=(a,b,t)=>a+(b-a)*t;
const len=hypot(.654,.7565),tx=.654/len,tz=-.7565/len;
const xy=(t,n)=>[tx*t-tz*n,tz*t+tx*n];

// t follows the rail, positive toward the station. n crosses it toward
// the village lane. Leave room for both shoulders, the crossing hut,
// catenary and the turn onto way 178268358. Each row is the near and
// far edge of one strip, then its crop tint. Dimensions are in metres.
// Each end is [n, t left, t right].
const plots=[
  [-121,-86,-1,-89,-85,-18,.95],
  [-88,-85,-18,-55,-84,-26,.88],
  [-54,-84,-32,-28,-83,-35,1],
  [-27,-83,-31,-8,-83,-23,.85],
  [-119,24,100,-90,9,102,.84],
  [-89,9,102,-61,2,103,.99],
  [-60,4,103,-39,14,103,.91],
  [-38,15,70,-34,16,54,.82],
  [-33,15,42,-27,8,15,.96],
  [-23,28,55,-9,14,44,.87],
  [9,-88,-10,34,-88,-10.7,.97],
  [35,-88,-11,68,-88,-14.3,.85],
  [69,-88,-14.5,103,-87,-18,.95],
  [104,-87,-18,132,-79,-21,.9],
  [9,18,48,27,21,67,.88],
  [28,21,96,45,20,97,1],
  [65,20,97,93,14,98,.89],
  [94,14,98,126,10,93,.97]
];
// Repaint the same small atlas when the crop changes stage.
// White at the left is reserved for the masonry and other fixed parts.
// The rows break up at close range and average away in the mip levels.
const ink=[7,124,0,0],rows=[16,8,216,108],heads=[266,6,232,58];
const soil=[264,73,234,18],water=[264,97,232,25];
const palettes={
  spring:[0x635646,0x837e60,0x8d9d50,0xbaba69],
  summer:[0x273f19,0x5d7830,0x89aa41,0xb3be58],
  autumn:[0x675023,0xb08a38,0xc69631,0xffdf7e],
  bare:[0x69583c,0x93805d,0x847751,0xe3ca91],
};
function paint(texture,season){
  const [a,b,c,d]=palettes[season];
  const tex=texture.image.data;
  let seed=3991;
  const random=()=>((seed=Math.imul(48271,seed)>>>0)/4294967296);
  function mix(x,y,left,right,t,alpha=255){
    const k=(y*256+x)*4;
    tex[k]=lerp(left>>16,right>>16,t);
    tex[k+1]=lerp((left>>8)&255,(right>>8)&255,t);
    tex[k+2]=lerp(left&255,right&255,t);
    tex[k+3]=alpha;
  }
  for(let y=0;y<128;y++){
    const i=(y+116)%108,gust=.48*sin(i*PI/18);
    for(let x=0;x<128;x++){
      if(x<7){mix(x,y,0xffffff,0xffffff,0);continue;}
      const j=(x+100)%108;
      const stripe=cos(j*PI/4.5+gust+.45*random());
      const strength=.51+.19*stripe+.48*(random()-.5)+.055*sin((3*i+j)*PI/27);
      mix(x,y,a,b,strength);
    }
    for(let x=128;x<256;x++){
      if(y<34){
        const ripple=sin(.7*y+.6*cos(x*.21+y*.17)+.24*sin(x*.05));
        mix(x,y,0x749089,0xdde3d8,.55+.18*ripple+.145*(random()-.5));
      }else if(y<59){
        const grit=sin(x*.34+y*.83)+sin(x*.2-y*.46);
        mix(x,y,0x857b68,0xfbf9ed,.69+.38*(random()-.5)+.055*grit);
      }else mix(x,y,a,c,.53,0);
    }
  }
  // Bend the leaves around the stems of neighbouring plants
  // and wrap the tips around both ends of the strip.
  const blade=(x,y,t)=>mix(133+((round(x)+116)%116),round(y),a,c,.36+.62*t);
  for(let hill=0;hill<17;hill++){
    const x=hill*116/17+random()*2,base=61+random()*4;
    for(let j=0;j<9;j++){
      const bow=(random()-.5)*22,h=22+random()*26;
      const tint=.49+.51*random();
      for(let k=0;k<=40;k++){
        const t=k/40;
        const y=base+h*t*(1.55-.62*t)-abs(bow)*t**3*.58;
        const u=x+bow*t*Math.sqrt(t)+2.4*t;
        blade(u,y,tint*(.25+.75*t));
        if(k<8)blade(u+.82,y,tint*(.19+.44*t));
      }
    }
    const bend=3+random()*6;
    for(let j=0;j<=54;j++){
      const t=j/54,x1=x+bend*t**3,y1=base+41*t+5*sin(t*PI)-15*t**8;
      if(j<42)blade(x1,y1,.96);
      else mix(133+round(x1+(j%2))%116,round(y1),c,d,.2+.46*random());
    }
  }
  texture.needsUpdate=true;
}

// Use the same 10 m vertices, decimetre packing and dry triangulation
// as the walker's height sample. This whole site fits one inland tile.
// The cache supplies this tile even on a jump before chunks are ready.
function sampler(site,tx,tz,{heights:h,cover}){
  const x0=site.x-1000*tx+20,z0=site.z-1000*tz+20;
  const read=i=>round(h[i]*10)*.1;
  return function bed(x,z){
    const u=(x0+x)*.1,v=(z0+z)*.1,i=floor(u),j=floor(v),p=j*105+i;
    if(cover[p]===3||cover[p+1]===3||cover[p+105]===3||cover[p+106]===3)
      throw Error('Chimchon land cover changed');
    const fx=u-i,fz=v-j;
    return fx+fz<=1 ? read(p)*(1-fx-fz)+read(p+1)*fx+read(p+105)*fz
      : read(p+106)*(fx+fz-1)+read(p+105)*(1-fx)+read(p+1)*(1-fz);
  };
}

function field(kit,bed,plot,sprouts){
  const [a,b,c,d,e,f,tint]=plot;
  const width=ceil(max(c-b,f-e)/6.8);
  const depth=ceil(hypot(d-a,max(abs(b-e),abs(c-f)))/6.8);
  const at=(i,j)=>{
    const v=j/depth;
    return xy(lerp(lerp(b,e,v),lerp(c,f,v),i/width),lerp(a,d,v));
  };
  const point=(i,j)=>{
    const [x,z]=at(i,j);
    return [x,bed(x,z)+.105,z];
  };
  const strip=(i,j)=>{
    const p=point(i,j),q=point(i,j+1),r=point(i+1,j+1),s=point(i+1,j);
    const shade=round(255*tint)*0x010101;
    kit.face(p,q,r,s,shade,rows,.96);
    // Narrow, leaning bands settle into the field colour away from
    // the road. Vary the ends so no single line marks the last row.
    const [mx,mz]=at(i+.5,j+.5),dist=hypot(mx,mz);
    if(dist>59)return;
    const density=min(1,(62-dist)/28);
    const count=max(3,ceil((d-a)/depth*2.55*density));
    for(let k=0;k<count;k++){
      const v=j+(k+.5)/count;
      for(let l=0;l<2;l++){
        const start=i+l*.5;
        const offset=.25*sin(i*12+k*2.14+j*14)/count;
        sprouts.push([at(start,v),at(start+.5,v+offset),k%2]);
      }
    }
  };
  for(let j=0;j<depth;j++)for(let i=0;i<width;i++)strip(i,j);
  // Mitre the earthen ridges at their corners so the sides stay closed.
  // Traverse in the same winding as the top face.
  const corners=[at(0,0),at(0,depth),at(width,depth),at(width,0)];
  const outward=corners.map(([x,z],i)=>{
    const [u,v]=corners[(i+1)%4],r=.315/hypot(u-x,v-z);
    return [(z-v)*r,(u-x)*r];
  });
  const miters=outward.map(([x,z],i)=>{
    const [u,v]=outward[(i+3)%4],d=1+(u*x+v*z)/(.315*.315);
    return [(x+u)/d,(z+v)/d];
  });
  function rim(index,i,j,u,v,n){
    function edge(k){
      const [dx,dz]=k===0?miters[index]:k===n?miters[(index+1)%4]:outward[index];
      const p=point(i+u*k,j+v*k);
      const [x,y,z]=p;
      return [p,[x+dx*.41,y+.075,z+dz*.41],[x+dx*.86,y+.065,z+dz*.86],[x+dx,y-.3,z+dz]];
    }
    let left=edge(0);
    for(let k=1;k<=n;k++){
      const right=edge(k);
      for(let side=0;side<3;side++)
        kit.face(left[side],left[side+1],right[side+1],right[side],side===1?0x888251:0x65633e,soil);
      left=right;
    }
  }
  rim(0,0,0,0,1,depth);rim(1,0,depth,1,0,width);
  rim(2,width,depth,0,-1,depth);rim(3,width,0,-1,0,width);
}

function tuft(kit,bed,[[x,z],[u,v],side],i){
  const p=bed(x,z)+.045,q=bed(u,v)+.045;
  const t=min(1,max(0,(61-hypot((x+u)/2,(z+v)/2))/35));
  const density=t*t*(3-2*t);
  const height=.084+density*(.388+.052*sin(i*4.092));
  const lean=(side?1:-1)*(.246+.055*cos(i*2.23));
  const top=(x,y,z)=>[x+lean*.75+.032*cos(i*.723),y+height,z+lean*.65];
  kit.face([x,p,z],[u,q,v],top(u,q+.029*sin(i*2.592),v),top(x,p,z),0xfbfdf1,heads,.82);
}

// OSM vertices relative to node 3766185774. The road mesh is wider
// than the photographed road. Tuck the ends under soil before its
// shoulder, and do not draw through the covered part of the channel.
const channels=[
  [[-8.38,-13.2],[-8.929,-25.518],[10.712,-57.383],[48.61,-107.09]],
  [[12.42,15.94],[54.019,60.291],[83.67,91.55]],
];
const lining=[
  [-1.39,-.15,0x776c46],[-.94,.18,0x998363],[-.79,.19,0x8d805e],
  [-.78,.26,0xc8bfa9],[-.61,.26,0x89846f],[-.575,.115,0x5a6247],
  [-.56,.04,0x425043],[-.35,.04,0x637769],[.38,.04,0x465c50],
  [.56,.04,0x626e53],[.575,.115,0x949278],[.61,.26,0xc7bda5],
  [.78,.26,0x8c8158],[.79,.19,0x93805d],[.94,.18,0x796a47],[1.39,-.15],
];

function channel(kit,bed,course,ledges){
  const axis=course.slice(1).map(([x,z],i)=>{
    const dx=x-course[i][0],dz=z-course[i][1],len=hypot(dx,dz);
    return [dx/len,dz/len,len];
  });
  let prev;
  kit.place(0,0,0,0);
  for(let i=0;i<axis.length;i++){
    const [x,z]=course[i],[u,v,length]=axis[i],count=ceil(length/3.1);
    const [r,s]=axis[i+1]??axis[i];
    const scale=1+u*r+v*s;
    for(let j=i?1:0;j<=count;j++){
      const q=length*j/count;
      // Offset the common section at a bend along its bisector.
      const dx=j===count?-(v+s)/scale:-v,dz=j===count?(u+r)/scale:u;
      const end=i===axis.length-1 && j===count;
      const row=lining.map(([w,h])=>{
        const a=x+q*u+w*dx,b=z+q*v+w*dz;
        return [a,bed(a,b)+(end?-.15:h),b];
      });
      if(prev){
        for(let k=0;k<row.length-1;k++){
          const face=lining[k][2];
          if(end){
            kit.face(prev[k],prev[k+1],row[k+1],null,face);
            kit.face(prev[k],row[k+1],row[k],null,face);
          }else kit.face(prev[k],prev[k+1],row[k+1],row[k],face,k>=6 && k<=8?water:soil,(k===3||k===11)?.85:.95);
        }
        if(!end && j%3!==1){
          // Narrow highlights between the two shadowed toes of the banks.
          const p=row[7],a=[p[0]+dx*.15,p[1]+.008,p[2]+dz*.15];
          const edge=(t,n)=>[a[0]+dx*n-u*t,a[1],a[2]+dz*n-v*t];
          kit.face(edge(.16,.02),edge(.16,.36),edge(.12,.43),edge(.12,.04),0x708179);
        }
      }
      prev=row;
    }
  }
  const [x,z]=course[0],[u,v]=axis[0],angle=Math.atan2(-u,v)*180/PI;
  const base=bed(x,z);
  function top(x,z,y,w,d){
    ledges.push({x,z,y,u,v,w:w/2,d:d/2});
  }
  kit.place(x,base,z,angle);
  // Two cheek walls, an inset throat and a weathered concrete lintel.
  kit.box(0,.174,-.15,1.94,.65,.34,0x807f70,soil);
  kit.front(0,.215,.025,1.16,.43,0x252b25);
  kit.box(0,.495,-.09,2.16,.142,.67,0xbab49e,soil);
  top(x-.09*u,z-.09*v,base+.566,2.16,.67);
  for(const side of [-1,1]){
    const k=.76*side;
    kit.box(k,.14,.376,.3,.558,.988,0xa29982);
    kit.box(k,.428,.514,.328,.074,.78,0xc1b9a6);
    kit.box(k,.283,.889,.32,.035,.035,0x827659);
    kit.box(side*.53,.214,.086,.059,.428,.077,0x423931);
    top(x+k*v+.52*u,z-k*u+.52*v,base+.465,.32,.78);
  }
  // A few vertical bars and a narrow ledge below the mouth.
  for(let k=-3;k<=3;k++)kit.box(k*.134,.208,.077,.019,.424,.025,0x52493b);
  kit.box(0,.073,.123,1.16,.092,.28,0x5b6650);

  // Planks laid across both banks. Two rails under the boards, with
  // inset dark heads over the sleepers. The top supports the walker.
  const dist=u<0?7.74:23.4;
  const bx=x+dist*u,bz=z+dist*v,by=bed(bx,bz)+.369;
  kit.place(bx,by,bz,angle);
  top(bx,bz,by,2.74,1.258);
  for(const j of [-1,1])kit.box(0,-.115,j*.46,2.31,.106,.115,0x5b503f);
  for(const side of [-1,1]){
    const k=side*1.17;
    kit.box(k,-.273,0,.414,.352,1.31,0x8f8974,soil);
    kit.box(k,-.119,0,.44,.068,1.335,0xb4ad93,soil);
    const u1=side*1.56;
    kit.box(u1,-.314,0,.416,.263,1.333,0x9d927c,soil);
    top(bx+u1*v,bz-u1*u,by-.1825,.416,1.333);
  }
  for(let j=-3;j<=3;j++){
    const w=2.74+.015*(j%3),t=j*.18;
    kit.box(0,-.04,t,w,.08,.172,j%2?0x6d583f:0x937957,soil);
    for(const side of [-1,1]){
      kit.box(side*.845,.002,t,.022,.006,.023,0x353733);
      kit.box(side*.71,.001,t+.035,.55,.003,.006,0x6d5439);
    }
  }
}

export function createScenery({T,scene,terrain,sites:[site]}){
  const [i,j]=[floor(site.x/1000),floor(site.z/1000)];
  const ledges=[];
  let stopped=false,mesh,job,cut=0,lastDay,readSeason,stage='summer';
  function floorAt(x,z){
    x-=site.x;z-=site.z;
    let y;
    for(const p of ledges){
      const a=x-p.x,b=z-p.z;
      if(abs(a*p.u+b*p.v)<=p.d && abs(a*p.v-b*p.u)<=p.w && !(y>=p.y))y=p.y;
    }
    return y;
  }
  const surface={x0:site.x-12,x1:site.x+32,z0:site.z-24,z1:site.z+36,floor:floorAt};
  function apply(){
    const map=mesh.material.map;
    paint(map,stage);
    mesh.geometry.setDrawRange(0,stage==='bare'||stage==='spring'?cut:mesh.geometry.index.count);
  }
  function watch(season){
    if(!season||stopped)return;
    const now=Date.now(),day=floor((now+32400000)/86400000);
    if(lastDay===day&&season===readSeason)return;
    lastDay=day;readSeason=season;
    const k=season(now,38.608,7).k;
    if(!Object.hasOwn(palettes,k)||k===stage)return;
    stage=k;
    if(mesh)apply();
  }
  function* build(bed){
    const kit=workshop(T,128,ink),sprouts=[],steps=[];
    for(const plot of plots){
      field(kit,bed,plot,sprouts);
      yield;
    }
    for(const course of channels){
      channel(kit,bed,course,steps);
      yield;
    }
    kit.place(0,0,0,0);
    const last=kit.count;
    for(let i=0;i<sprouts.length;i++){
      tuft(kit,bed,sprouts[i],i);
      if(i%90===89)yield;
    }
    const geo=kit.finish();
    yield;
    // The cuts follow complete triangles, including any triangular ends.
    cut=geo.index.array.indexOf(last);
    if(cut===-1)cut=geo.index.count;
    const map=new T.DataTexture(new Uint8Array(256*128*4),256,128);
    map.colorSpace=T.SRGBColorSpace;
    map.generateMipmaps=true;
    map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
    const mat=new T.MeshLambertMaterial({vertexColors:true,map,side:T.DoubleSide,alphaTest:.41});
    mesh=new T.Mesh(geo,mat);
    mesh.name='KP Chimchon irrigation';
    mesh.position.set(site.x,0,site.z);
    mesh.receiveShadow=true;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    apply();
    ledges.push(...steps);
    scene.add(mesh);
  }
  const ready=terrain(i,j).then(data=>{
    if(stopped)return;
    job=build(sampler(site,i,j,data));
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* source-only clients */ }
  });
  return {ready,surface,watch,dispose(){
    if(stopped)return;
    stopped=true;ledges.length=0;
    if(!mesh){job?.return();return;}
    scene.remove(mesh);
    mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose();
    mesh=job=null;
  }};
}
