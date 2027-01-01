// Rimhan-ri. The gardens, rear walls and lanes are estimated.
// Only these front courts and the path down to the road load on approach.
import {workshop,footprint,plotHeight} from './north-display-kit.js';
import {paving,sheet} from './north-sinuiju-kit.js';
import {fitted,stair,depth} from './north-rimhan-steps.js';

const {abs,PI,cos,sin,min,max,floor,round}=Math;
const rad=PI/180,atlas=96,sides=[-1,1],blank=[499,89,0,0];
const perforated=[3,3,208,71],leaves=[218,3,45,71],kerb=[3,81,128,12],track=[270,3,239,43];
const footpath=[270,53,152,39],rail=[429,53,78,23],grass=[138,81,105,12];

// Five courses. The dark underside of a projecting brick remains visible
// from the back of the garden. Paint the returns in the same atlas.
function* materials(T){
  const {area,finish}=sheet(T,atlas,592);
  yield* area(perforated,(x,y,n)=>{
    const j=floor(y/14),x1=x+(j&1)*13,i=floor(x1/26);
    const u=x1%26,v=y%14;
    const w=(i*7+j*3)%9;
    const stain=sin(x*.071+y*.16)+sin(y*.114-x*.083),tone=181+n*14+3*w-4*stain;
    if(x>9&&x<199&&j<5&&u>18){
      if(v>1&&v<13&&u>19&&u<25)return [103,0,0,0,0];
      return [107+7*n,12,-12,-27];
    }
    if(v<2||u===0||y===70)return [194+n*21,-2,-7,-14];
    const b=tone+(v===2?29:v>11?-34:0)+(u===1?12:0);
    return [b,12,-33-w*2,-57-w];
  });
  // One short spray. Three pairs of leaves grow either side of a vein.
  yield* area(leaves,(x,y,n)=>{
    const u=(x-22)/21,v=1-y/70;
    const axis=.111*sin(v*4.6),q=abs(u-axis);
    const stem=q<.029+.022*(1-v);
    const j=3.7*(v-.38*q);
    const extent=1-1.7*max(0,v-.553);
    const phase=j-floor(j);
    const vein=abs(phase-.45-.061*sin(4*u));
    if(!stem&&(j<0||q>extent||vein>.054+.36*sin(PI*min(1,q/extent))**.825))
      return [93,0,0,0,0];
    const b=stem?227:183+32*v+21*n+28*sin(phase*PI)+24*sin(PI*q);
    return [b,0,2,-11];
  });
  yield* area(kerb,(x,y,t)=>{
    const a=(!((x+2)%32)||y===0)?-47:y===1?13:0;
    return [205+a+9*t+9*sin(.52*x),0,-2,-7];
  });
  yield* area(track,(x,y,t)=>{
    // The centre strip of the compacted lane still carries short grass.
    const mid=2.6*sin(x*.026)+.81*sin(x*.21),v=abs(y-21-mid);
    const rut=min(1,max(0,1-abs(v-8.1)*.29));
    const edge=v-16.8-2.24*t;
    const dirt=175+25*t+5*sin(y*.36+x*.051)+3*cos(x*.169)+28*rut;
    const a=(v<3+2*t||v>12.44+t*2)?.971:.118;
    if(edge>1.9)return [124,0,0,0,0];
    if(edge>0&&t<-.13)return [151,-9,-4,-38];
    const grit=t>.928?33:0;
    return [dirt+grit,7-18*a,-14,-44-19*a];
  });
  yield* area(footpath,(x,y,t)=>{
    const a=abs(y-19),s=182+15*t+4*sin(x*.155+y*.17);
    if(a>17.78+t*1.42)return [115,0,0,0,0];
    return [s+12*max(0,1-a/12),8,-18,-39];
  });
  yield* area(rail,(x,y,n)=>{
    const bar=y===1||y===2||y===19||y===20||x%7===0;
    return [162+22*n,0,-2,-7,bar?255:0];
  });
  yield* area(grass,(x,y,n)=>{
    const p=x+y*.13+.22*cos(x*.618);
    return [181+38*sin(1.831*p)+19*n+2.58*(6-y),-5,0,-41,y>2+n*2.27+2.08*cos(2.37*p)?255:0];
  });
  return finish();
}

// x along the footpath, z towards the cultivated plots. Both gates of
// a low house lead to separate doors. The wider arch has a shared gate.
const courts=[
  [-74.1,.015,1],[-49.91,-.058,1],[-25.7,.066,0],[0,0,0],
  [25.7,-.066,0],[51.4,-.132,0],[23.205,23.744,2],[52.402,23.431,2]
];
const gate=(type)=>type===1?7.482:8.528;
const front=type=>type===0?12.35:type===1?10.85:10.72;
const width=type=>type===0?10.265:type===1?10.952:11.226;
const chalk=0xefece1,white=0xfffdf3,grey=0xb9b5a9;
function walls(k,ground,bounds,x,z,type){
  const w=width(type),v=front(type),door=gate(type);
  const post=.244,back=type?-2.54:-.27;
  const railTop=type?1.059:.858;
  function row(a,b,v,turn=0){
    const len=b-a;
    const count=max(1,round(len/3.246));
    const step=len/count,cs=turn?0:1,sn=turn?1:0;
    const u0=x+cs*a-sn*v,v0=z+cs*v+sn*a;
    k.place(u0,0,v0,turn);
    const way=t=>ground(u0+cs*t,v0+sn*t);
    const postAt=(u,h,y)=>{
      // The underside of a cap and the base of its post are buried.
      // Chamfer the coping so the lip still catches light from behind.
      const ring=(v,r)=>[[u-r,v,r],[u+r,v,r],[u+r,v,-r],[u-r,v,-r]];
      const bottom=ring(y,post/2),top=ring(h,post/2);
      const lip=ring(h-.019,.158),flat=ring(h+.127,.126);
      for(let i=0;i<4;i++){
        const j=(i+1)%4;
        k.face(bottom[i],bottom[j],top[j],top[i],chalk,null,.696);
        k.face(lip[i],lip[j],flat[j],flat[i],white,null,.748);
      }
      k.face(...flat,white);
    };
    let prev=way(0);
    for(let i=0;i<count;i++){
      const a=i*step,b=a+step,u=(a+b)/2,h=way(u),next=way(b);
      // Stagger the top course over the changes in height. The lower
      // plinth meets the slope without tilting the brick pattern.
      const y=max(h,prev,next)+railTop;
      const base=y-(type?.649:.495);
      const l=a+post*.492,r=b-post*.492;
      const bottom=min(h,prev,next)-.16;
      postAt(a,max(y,i?max(way(a-step*.49),way(a-step))+railTop:y)+.04,prev-.155);
      if(i===count-1&&!turn)postAt(b,y+.04,next-.155);
      const warm=type===1?0xffefe5:0xf4e6d9;
      k.front(u,(base+y)/2,0,r-l,y-base,warm,perforated,.917);
      for(const d of sides){
        const t=.083*d;
        k.face([l,bottom,t],[r,bottom,t],[r,base,t],[l,base,t],chalk,kerb,.661);
      }
      k.face([l,base,.084],[r,base,.084],[r,base,-.084],[l,base,-.084],grey);
      k.face([l,y,.05],[r,y,.05],[r,y+.087,.05],[l,y+.087,.05],chalk);
      k.face([r,y,-.05],[l,y,-.05],[l,y+.087,-.05],[r,y+.087,-.05],chalk);
      k.face([l,y+.087,.06],[r,y+.087,.06],[r,y+.087,-.06],[l,y+.087,-.06],white);
      prev=next;
    }
    const low=min(way(0),way(len),way(len*.5)),high=max(way(0),way(len),way(len*.5))+railTop+.235;
    bounds(u0+cs*len*.5,v0+sn*len*.5,turn,len/2+.131,-.117,.117,low,high);
  }
  for(const d of sides){
    row(back,v,-w*d,90);
    const t=type?door+1.015:1.866;
    row(d<0?-w:t,d<0?-t:w,v);
  }
  if(!type)return;
  row(-door+1.015,door-1.015,v);
  // The painted metal divider splits the paired gardens in the photo.
  k.place(x,0,z+4.36,90);
  const len=v-4.36,h=ground(x,z+4.36),y=ground(x,z+v);
  const mid=ground(x,z+4.36+len/2);
  for(let i=0;i<2;i++){
    const a=i*len/2,b=a+len/2,c=i?mid:h,e=i?y:mid;
    k.face([a,c,0],[b,e,0],[b,e+.531,0],[a,c+.531,0],0xbac4be,rail);
    k.box(a,c+.23,0,.046,.651,.048,0x778180);
  }
  bounds(x,z+4.36+len/2,90,len/2,-.045,.045,min(h,y,mid),max(h,y,mid)+.62);
}

function* lanes(floor){
  // The mapped road cuts across the west end of the lane.
  // Start under the raised shoulder so both wheel tracks meet the road.
  const axis=u=>16.17+.39*sin(.077*u)+.29*sin(.173*u)+.0126*max(0,-83-u)**2;
  const drift=u=>2.12+.176*sin(.213*u);
  yield* floor.strip(-112.66,69.83,u=>axis(u)-drift(u),u=>axis(u)+drift(u),0xfff9ef,track,.024,8.35);
  yield* floor.strip(16.68,39.13,v=>67.04+.74*cos(v*.34),v=>70.48+.73*cos(v*.34),0xf2ebda,track,.029,7.74,true);
  yield* floor.strip(3.627,69.25,u=>38.24+.31*cos(u*.193),u=>40.868+.314*cos(u*.193),0xe7dbc9,footpath,.023,4.65);
  // A turned bed inside each fence. A narrow band of packed earth
  // continues past each pair of doors, behind the low garden divider.
  for(const [x,z,type] of courts){
    const w=width(type);
    const y=z+(type?5.13:8.112),v=z+front(type)-.473;
    for(const d of sides){
      const a=type?x+d*.454:x+d*3.177,b=type?x+d*(gate(type)-1.022):x+d*(w-.401);
      yield* floor.strip(min(a,b),max(a,b),()=>y,()=>v,0xd5c0a9,footpath,.018,4.07);
    }
    const start=z+(type?4.303:7.408);
    for(const d of sides){
      const u=x+d*(type?gate(type):1.523);
      const mid=z+front(type);
      const end=type===2?38.692:axis(u)-1.551;
      const line=v=>type?u+.059*sin(v*2.9):u-d*min(.714,max(0,.221*(v-start-.779)));
      const spread=v=>.63+(v>mid?.169:.023);
      yield* floor.strip(start,end,v=>line(v)-spread(v),v=>line(v)+spread(v),0xf2eee5,footpath,.032,3.22,true);
    }
    yield;
  }
}

function* headland(k,ground){
  k.place(0,0,0,0);
  for(let i=0;i<212;i++){
    const u=i*.741-90.22,v=i%2===0?13.69:18.592;
    const a=u+.284*cos(42.3*i),b=v+.177*sin(8.83*i);
    if(courts.some(([x,z,t])=>z<5&&abs(abs(a-x)-(t?gate(t):.56))<1.456))continue;
    const w=.44+.211*cos(4*i),h=.137+.103*sin(i*1.56);
    const l=ground(a-w,b)-.036,r=ground(a+w,b)-.036;
    k.face([a-w,l,b],[a+w,r,b],[a+w+.04,r+h,b+.073],[a-w+.04,l+h,b+.073],0xedebc6,grass);
    if(i%29===0)yield;
  }
}

// The saplings beside the gates have three stakes knotted around a
// narrow trunk. Their shadows and the clay pots stay in the same draw.
function* orchards(k,ground,bounds){
  const shoots=[];
  k.place(0,0,0,0);
  let seed=171821;
  const r=()=>(seed=seed*48271%2147483647)/2147483647;
  const p=(x,z)=>[x,ground(x,z),z];
  function twig(A,B,w,colour,q=1){
    function pt(a,j,t){
      const f=j*2*PI/3;
      return [a[0]+cos(f)*w*t,a[1],a[2]+sin(f)*w*t];
    }
    for(let i=0;i<3;i++)k.face(pt(A,i,1),pt(A,i+1,1),pt(B,i+1,q),pt(B,i,q),colour,null,.731);
  }
  for(const [u,v,t] of courts)for(const d of sides){
    const x=u+d*(t?3.13+1.7*r():5.13+2.93*r()),z=v+front(t)-1.694-.868*r();
    const [,h]=p(x,z),size=1.702+.794*r(),kick=r()*6.24;
    const root=[x,h-.136,z];
    const b=[x+.046,h+size*.583,z-.085],top=[x+.14,h+size,z+.18];
    twig(root,b,.049,0x634634,.76);
    twig(b,top,.037,0x6f5231,.26);
    for(let i=0;i<3;i++){
      const a=kick+2.0944*i,c=cos(a),s=sin(a);
      const base=p(x+.392*c,z+.392*s);
      base[1]-=.074;
      twig(base,[x-.031*c,h+size*.481,z-.061-.031*s],.029,0xc19a69);
    }
    const knot=h+size*.44;
    k.box(x+.023,knot,z-.047,.134,.069,.131,0x463526);
    bounds(x,z,0,.162,-.165,.164,h,size+h);
    shoots.push([b,top]);
    for(let j=0;j<5;j++){
      const a=kick+j*2.4,kickoff=.129*j;
      const foot=b.map((n,i)=>n*(1-kickoff)+top[i]*kickoff);
      const R=size*(.154+r()*.18)*(1-.35*kickoff);
      const end=[foot[0]+cos(a)*R,foot[1]+size*(.172+r()*.122),foot[2]+sin(a)*R];
      twig(foot,end,.029,0x72543c,.285);
      shoots.push([foot,end]);
    }
    yield;
  }
  for(const [u,v,t] of courts){
    if(!t)continue;
    const x=u+(u>0?5.112:-4.417),z=v+5.529,y=ground(x,z);
    k.barrel(x,z,[[y-.087,.169,0x533728],[y+.114,.226,0x74402c],
      [y+.351,.298,0x864e35],[y+.569,.205,0x533728],[y+.607,.235,0x45332c],
      [y+.638,.209,0x533728],[y+.68,.106]],9);
    bounds(x,z,0,.218,-.221,.22,y,y+.658);
  }
  return shoots;
}

// Colour only the leaf vertices. Stems, gate posts and the garden beds
// do not change on the first day of a new season.
function* branches(k,shoots){
  const palette=[0x7e9945,0x638443,0x85a045,0xa9bd5a];
  let n=0;
  for(const [a,b] of shoots){
    for(let j=0;j<6;j++){
      const t=.318+.138*j,angle=n*.721+j*2.399;
      const c=cos(angle),s=sin(angle);
      const size=.327+.106*cos(n*32.19+j*4.25);
      const q=(u,v)=>{
        const length=v*size,w=u*size*.334;
        return [a[0]*(1-t)+b[0]*t+c*length-s*w,
          a[1]*(1-t)+b[1]*t+(.49+.257*sin(j*12+n))*length-.051*u,
          a[2]*(1-t)+b[2]*t+s*length+c*w];
      };
      k.face(q(-1,-.031),q(1,-.031),q(1,1),q(-1,1),palette[(n+j)%4],leaves,.77);
    }
    if(n++%8===7)yield;
  }
}

export function createScenery({T,scene,terrain,collider,sites:[site]}){
  const {x,y,z,angle}=site;
  const a=angle*rad,c=cos(a),s=sin(a);
  const world=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
  // Derive all 52 flights from the same quantised footprints as the
  // worker. A chunk can leave or be replaced while the lane stays loaded.
  const [mx,mz]=world(8,-42);
  const surface=footprint({x:mx,z:mz,y,angle},178,-99,95,22);
  const bin=(i,j)=>i*65536+j,treads=new Map();
  let west,east,grade;
  function indexSteps(walls){
    if(!walls)return;
    for(const {pts,k,win} of walls){
      const type=win===22?0:win===10?1:win===8?2:-1;
      if(k!==2||type<0)continue;
      const frame=fitted(pts,type);
      if(!frame)continue;
      const {x,z,c,s}=frame;
      const at=(u,v)=>[Math.fround(x+c*u-s*v),Math.fround(z+c*v+s*u)];
      const read=(u,v)=>grade(...at(u,v));
      for(const d of sides){
        const flight=stair(type,d,read);
        const [a,b]=at(flight.u,flight.run);
        const row={...flight,x:a,z:b,c,s};
        for(let i=floor((a-1.6)/8);i<=floor((a+1.6)/8);i++)
          for(let j=floor((b-1.6)/8);j<=floor((b+1.6)/8);j++){
            const k=bin(i,j);
            if(!treads.has(k))treads.set(k,[]);
            treads.get(k).push(row);
          }
      }
    }
  }
  surface.floor=(a,b)=>{
    if(!mesh||!collider?.byChunk)return;
    const l=collider.byChunk.get('-61,-54'),r=collider.byChunk.get('-60,-54');
    if(l!==west||r!==east){
      west=l;east=r;
      treads.clear();
      indexSteps(l);indexSteps(r);
    }
    const list=treads.get(bin(floor(a/8),floor(b/8)));
    if(!list)return;
    for(const {x,z,c,s,count,rise,top,half} of list){
      const u=(a-x)*c+(b-z)*s,v=(b-z)*c-(a-x)*s;
      if(abs(u)<=half&&v>=0&&v<count*depth)return top-floor(v/depth)*rise;
    }
  };
  const solids=[];
  function bounds(u,v,t,w,l,r,low,high){
    const [px,pz]=world(u,v);
    solids.push(footprint({x:px,z:pz,y:y+low,angle:angle+t},w,l,r,high-low));
  }
  let gone=false,mesh,job,map,bare,first,summer;
  function* build(ground){
    const k=workshop(T,atlas,blank);
    const floor=paving(k,ground,world,atlas);
    yield* lanes(floor);
    for(const [u,v,t] of courts){
      walls(k,ground,bounds,u,v,t);
      yield;
    }
    const shoots=yield* orchards(k,ground,bounds);
    const winter=k.count;
    yield* headland(k,ground);
    first=k.count*3;
    yield* branches(k,shoots);
    map=yield* materials(T);
    const mat=new T.MeshLambertMaterial({map,vertexColors:true,alphaTest:.44,side:T.DoubleSide});
    const geometry=k.finish();
    floor.align(geometry);
    bare=geometry.index.array.indexOf(winter);
    summer=geometry.attributes.color.array.slice(first);
    mesh=new T.Mesh(geometry,mat);
    mesh.name='KP Rimhan courts';
    mesh.position.set(x,y,z);
    mesh.rotation.y=-angle*rad;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    scene.add(mesh);
    collider?.addExtra(solids);
  }
  const ready=Promise.all([terrain(-31,-27),terrain(-30,-27)]).then(([west,east])=>{
    if(gone||!west||!east)return;
    const left=plotHeight(-31,-27,west),right=plotHeight(-30,-27,east);
    grade=(a,b)=>(a< -30000?left:right)(a,b);
    job=build((u,v)=>grade(...world(u,v))-y);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* tests and preview */ }
  });
  let last,day,phase;
  function watch(read){
    if(!mesh||!read)return;
    const now=Date.now(),today=floor((now+32400000)/86400000);
    if(read===last&&today===day)return;
    last=read;day=today;
    const {k,a}=read(now,37.806,14.5);
    const g=mesh.geometry;
    g.setDrawRange(0,k==='bare'?bare:g.index.count);
    if(k==='bare')return;
    const turn=k==='autumn'?(a??1):k==='spring'?-1:0;
    if(turn===phase)return;
    phase=turn;
    const tint=turn<0?[1.36,1.24,1.166]:[1+turn*1.68,1-turn*.31,1-turn*.52];
    const col=g.attributes.color;
    for(let i=0;i<summer.length;i++)col.array[first+i]=min(65535,round(summer[i]*tint[i%3]));
    col.addUpdateRange(first,summer.length);
    col.needsUpdate=true;
  }
  return {ready,surface,watch,dispose(){
    if(gone)return;
    gone=true;job?.return();
    if(mesh){
      collider?.removeExtra(solids);
      scene.remove(mesh);
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.dispose();
    }
    west=east=grade=null;
    treads.clear();map?.dispose();
    mesh=job=map=summer=null;
  }};
}
