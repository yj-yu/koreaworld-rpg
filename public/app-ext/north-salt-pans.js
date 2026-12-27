// Road 51, Kwangryangman Salt Pans. The large banks follow two rows
// of pale marks on the satellite view. Small pans and sluice spacing
// are inferred from photographs of the Nampo salt works.
import {footprint,workshop} from './north-display-kit.js';
import {west,east,near,far,crossing,line,bed} from './north-salt-bed.js';
import {rod} from './north-moorings.js';

const {sin,cos,abs,PI,min,max,floor,ceil,round}=Math;
const white=0xffffff,heap=0xfff9e7,ice=0xdadfe0,chalk=0xe7e1c9;
const ash=0x92867c,shale=0x74675d,umber=0x624630,bark=0x895733,wood=0xae7d52;
const black=0x372f2b,iron=0x494a47,rust=0x9e4927,reeds=0x978150;
const clay=[15,15,210,97],stones=[254,8,132,60],plank=[255,82,132,39];
const salt=[404,6,101,68],sides=[-1,1],start=-9.159;
const stacks=[-191.64,-184.29,-169.066,-158.762,-142.976,-131.536,
  -115.971,-105.861,-89.287,-77.211,-65.991,-54.158];
const lanes=[-82.63,7.37,89.95];
const rows=[-72.436,-123.946,-151.033,-177.572];

// Shared by the walking surface and the rendered slopes. A crossing
// always takes the higher of its two strips. Widths are in metres.
function ridges(){
  const along=[],across=[];
  function strip(list,t,w,h,a,b,toe=.321){
    list.push({t,w:w*.5,h,a,b,toe});
  }
  for(const k of [west,east])strip(along,k,2.13,2.168,far-1.05,near+1.05,.523);
  for(const k of [near,far])strip(across,k,2.59,2.148,west-1.147,east+1.147,.524);
  strip(across,line,5.85,2.186,west-.843,east+.984,.536);
  strip(along,crossing,4.631,2.214,far-.91,-10.811,.589);
  // The last boards cover the 24 cm lip of the road shoulder.
  strip(along,crossing,4.654,2.263,-11.491,start,.441);
  strip(along,48.818,1.917,2.137,far+.417,near-.583,.392);
  for(const [i,t] of rows.entries())strip(across,t,i===2?1.611:.746,i===2?2.109:2.067,west+.17,east-.216);
  for(const u of [-103.668,-61.27,-15.126,28.122,69.717,111.177])
    strip(along,u,.694,2.092,far+.471,near-.442);
  // The side channels pass between two narrow, parallel levees.
  for(const t of lanes)for(const k of sides)
    strip(along,t+1.263*k,.986,2.117,far+.647,near-.672);
  return {along,across};
}

function profile(list,t,i,y){
  for(let n=0;n<list.length;n++){
    const s=list[n];
    if(i<s.a||i>s.b)continue;
    const d=abs(t-s.t)-s.w;
    if(d>s.toe)continue;
    const h=d<=0?s.h:s.h+(bed-s.h)*d/s.toe;
    if(y==null||h>y)y=h;
  }
  return y;
}

function* sheet(T){
  const w=512,h=128,data=new Uint8Array(w*h*4).fill(255);
  let seed=591;
  function noise(){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/4294967296-.5;
  }
  function ink([x,y,dx,dz],paint){
    for(let j=-5;j<dz+5;j++)for(let i=-5;i<dx+5;i++){
      const k=4*((h-1-j-y)*w+i+x);
      const u=(i+dx)%dx/dx,v=(j+dz)%dz/dz;
      let [r,g,b,t]=paint(u,v);
      data[k]=max(0,min(255,r+t));
      data[k+1]=max(0,min(255,g+t));
      data[k+2]=max(0,min(255,b+t));
    }
  }
  const lip=x=>abs(x-round(x));
  ink(clay,(u,v)=>{
    const p=noise(),q=noise(),m=cos(v*25.13+.41*sin(u*31.416));
    const rut=abs(abs(v-.5)-.209-.008*sin(2*PI*u));
    const track=rut<.042?1:rut<.051? .38:0;
    const grain=sin(u*144.52+cos(v*12.56)*2)+cos(v*31.416+sin(u*56.55));
    const a=grain*3.31+(p*30+q*32)*(1-.51*track)+m*6+18*track;
    return p>.467&&track===0?[163,151,132,a]:[126,101,82,a];
  });
  yield;
  ink(stones,(u,v)=>{
    const x=11*u+floor(4*v)*.5;
    const a=lip(x),b=lip(v*4+.07*sin(u*18.85));
    const crack=a<.046||b<.058||a+b<.208;
    const rock=sin(floor(4*v)*96.74+53*floor(x)+738)*16;
    const crust=v<.14+cos(x*3.43)*.08;
    return [114,90,76,rock+noise()*47+(crust?42:0)-(crack?34:0)];
  });
  ink(plank,(u,v)=>{
    const t=lip(6*u);
    const g=sin(62*u+sin(v*12.56)*.887);
    return [140,104,72,g*8+noise()*26+(t<.041?-49:0)];
  });
  yield;
  ink(salt,(u,v)=>[233,226,214,noise()*42+noise()*34+sin(u*23+cos(v*21))*6]);
  const map=new T.DataTexture(data,w,h);
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;map.anisotropy=4;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

// Build a trapezoid with the same shoulder and toe as the collider.
function bank(kit,{t,w,h,a,b,toe},long){
  const pt=(u,y,v)=>long?[t-v,y,u]:[u,y,t+v];
  const ramp=b===start;
  const n=ceil((b-a)/(w<.489?6.31:4.312)),r=w+toe;
  for(let i=0;i<n;i++){
    const l=a+(b-a)*i/n,q=a+(b-a)*(i+1)/n;
    const color=i%9===4?0xebeadb:i%5===2?0xf6f4eb:white;
    kit.face(pt(l,h,w),pt(q,h,w),pt(q,h,-w),pt(l,h,-w),color,ramp?plank:clay);
    for(const k of sides){
      const m=k>0?l:q,f=k>0?q:l;
      kit.face(pt(m,bed,k*r),pt(f,bed,k*r),pt(f,h,k*w),pt(m,h,k*w),color,stones,.58);
    }
  }
  for(const k of sides){
    const p=k>0?b:a;
    kit.face(pt(p,bed,k*r),pt(p,bed,-k*r),pt(p,h,-k*w),pt(p,h,k*w),white,stones,.67);
  }
}

// Salt scraped into rough heaps along the sides of each channel.
// Separate rings define the broad, wet base and the small broken peak.
function mound(kit,x,y,z,r,h,index){
  const n=8,phase=index*2.398;
  function mark(i,j){
    const a=i*PI*2/n+phase,c=cos(a),s=sin(a);
    const d=r*(1+.129*sin(3*a)+.042*cos(4*a));
    if(j===0){
      const slope=min(1,max(0,(abs(c*d)-.493)/.321));
      return [x+c*d,y-.026-(y-bed)*slope,z+s*d*1.088];
    }
    if(j===1)return [x+c*d*.879,y+h*(.191+.042*sin(a*2)),z+s*d*.983];
    return [x+c*d*.374+.095*r,y+h*(.821+.081*cos(a*4.01)),z+s*d*.344];
  }
  for(let i=0;i<n;i++){
    const c=i%2===0?heap:white,k=(i+1)%n;
    const a=mark(i,0),b=mark(k,0),u=mark(i,1),v=mark(k,1);
    const p=mark(i,2),q=mark(k,2),top=[x+.146*r,y+h,z+.046];
    kit.face(b,a,u,null,chalk,salt,.709);
    kit.face(b,u,v,null,ice,salt,.78);
    kit.face(v,u,p,null,c,salt,.907);
    kit.face(v,p,q,null,c,salt);
    kit.face(q,p,top,null,white,salt);
  }
}

// Squared pine posts, angled outriggers and wires along a sluice.
function linework(kit,u){
  const {box}=kit;
  const y=2.117;
  let head;
  for(const [i,v] of stacks.entries()){
    const x=u-1.036;
    const h=y+1.72+sin(u*3.321+i*17.419)*.138;
    box(x,(h+y)*.5,v,.106,h-y+.025,.096,i%4?bark:wood);
    box(x,h-.127,v,.168,.065,.15,iron);
    box(x+.636,h-.246,v,1.425,.089,.087,i%3?bark:rust);
    const down=y-.05;
    box(x+1.27,(down+h-.248)*.5,v,.079,h-.248-down,.073,wood);
    box(x+.674,y+.068,v,1.445,.077,.176,ash);
    const bar=(a,b,w,color)=>rod(kit,a,b,w,color);
    bar([x,y+.069,v],[x+1.263,y+.543,v],.031,chalk);
    if(i%2===1){
      const f=t=>[x,head[1]*(1-t)+(h-.122)*t-.739*t*(1-t),head[2]+(v-head[2])*t];
      for(let k=0;k<4;k++)bar(f(k*.25),f((k+1)*.25),.011,black);
    }
    head=[x,h-.122,v];
  }
}

// The Nampo panorama shows a pair of lines following one bank. Set the
// feet in the outer edge of the bank, leaving its middle clear.
function utilities(kit,bound){
  const {box,barrel}=kit;
  const station=[-18.19,-53.526,-86.35,-118.942,-157.433,-192.999];
  const x=crossing+2.142;
  let previous;
  for(const [i,z] of station.entries()){
    const h=8.87+.187*sin(12.89*i+1.91);
    barrel(x,z,[[1.744,.141,shale],[2.879,.114,iron],[2.932,.119,bark],
      [h-.243,.078,umber],[h,.076]],7);
    box(x,h-.288,z,1.413,.081,.127,i%3===0?iron:umber);
    box(x,h-.327,z,.191,.249,.162,black);
    for(const k of sides){
      const u=x+k*.551;
      rod(kit,[x,h-.797,z],[u,h-.306,z],.023,iron);
      barrel(u,z,[[h-.261,.036,black],[h-.123,.039,ice],[h-.103,.078,chalk],
        [h-.062,.048,black],[h-.041,.073,white],[h,.035]],6);
      if(previous){
        const [v,b]=previous;
        const at=f=>[u,b+(h-b)*f-1.941*f*(1-f),v+(z-v)*f];
        for(let j=0;j<9;j++)rod(kit,at(j/9),at((j+1)/9),.012,black);
      }
    }
    previous=[z,h];
    bound(x,z,.236,.236,h-bed);
  }
  for(const k of sides){
    for(let j=0;j<3;j++){
      const u=crossing+k*2.193,v=-13.281-9.831*j;
      box(u,2.44,v,.237,.841,.23,shale);
      box(u,2.693,v,.251,.682,.246,chalk);
      box(u,2.797,v,.261,.121,.25,k===1&&j===0?rust:iron);
      bound(u,v,.241,.23,1.228);
    }
  }
}

// Low sluice gates. The three wheels, plank heights and small details
// of the ironwork are estimates, not a survey of the working valves.
function sluice(kit,u,v,bound){
  const {box,barrel}=kit;
  for(const k of sides){
    const x=u+.764*k;
    box(x,2.012,v,.362,.86,.821,ash);
    box(x,2.338,v,.431,.129,.9,shale);
    box(x,2.529,v,.136,.758,.206,umber);
    box(x,2.718,v,.157,.07,.233,iron);
    for(let j=0;j<2;j++)box(x-k*.136,2.151,v+(j?1:-1)*.124,.128,.687,.072,wood);
  }
  for(let j=0;j<4;j++)box(u,1.886+j*.128,v,1.373,.123,.114,j%2?bark:wood,plank);
  box(u,2.91,v,1.773,.139,.162,bark);
  box(u,2.956,v,.306,.189,.214,iron);
  barrel(u,v,[[2.237,.04,iron],[3.146,.041,shale],[3.18,.068,iron],
    [3.28,.067,black],[3.31,.044]],7);
  const pt=(a,d)=>[u+.254*cos(a),3.227+d,v+.254*sin(a)];
  for(let j=0;j<12;j++){
    const a=PI*j/6;
    rod(kit,pt(a,0),pt(a+PI/6,0),.023,rust);
    if(j%3===0)rod(kit,pt(a,0),[u,3.226,v],.017,rust);
  }
  rod(kit,pt(PI/6,0),pt(PI/6,.119),.02,iron);
  bound(u,v,1.973,.898,1.6);
}

function tools(kit,bound){
  const {box,barrel}=kit;
  const u=crossing+2.171,z=-18.19;
  // A long-handled scraper and a bucket left against the first pole.
  box(u,2.322,z+.621,.071,.183,1.131,wood);
  rod(kit,[u,2.321,z+.621],[u-.042,3.964,z-.394],.025,umber);
  rod(kit,[u,2.312,z+.191],[u-.011,2.75,z+.35],.018,bark);
  rod(kit,[u,2.312,z+1.04],[u-.011,2.75,z+.35],.018,bark);
  bound(u,z+.624,.231,1.121,1.147);
  const x=u+.017,v=z-1.224;
  barrel(x,v,[[2.211,.184,iron],[2.261,.187,ash],[2.532,.211,iron],
    [2.554,.217,shale],[2.571,.21,ash],[2.569,.188,iron],
    [2.396,.147,black],[2.378,.137]],11);
  for(let j=0;j<8;j++){
    const at=i=>[x+.221*cos(i*PI/8),2.492+.24*sin(i*PI/8),v];
    rod(kit,at(j),at(j+1),.01,iron);
  }
  bound(x,v,.417,.414,.793);
}

// Tufts on the road bank and isolated clumps on the high shoulders.
// Taper individual leaves so they can be seen in profile too.
function rushes(kit){
  const clumps=[];
  for(const k of sides){
    for(let i=0;i<14;i++){
      const v=-12.16-2.143*i+.776*cos(i*13+k);
      clumps.push([crossing+k*2.586,v]);
    }
  }
  for(const t of [-117.757,-86.03,-65.782,-19.523,25.77,41.744,68.514,104.265,128.721])
    clumps.push([t,near+1.521],[t-.71,near+1.547]);
  for(const [x,z]of clumps){
    const r=abs(sin(z*74+x)),h=.248+.321*r;
    for(let j=0;j<13;j++){
      const a=j*2.393+r*3.14,c=cos(a),s=sin(a);
      const u=x+c*.194*cos(a*12),v=z+s*.279;
      const y=2.022+h*(.695+.3*sin(a*7));
      const k=j%5===1?0xb8a476:j%3?reeds:0x716d4e;
      kit.face([u-.021*c,1.861,v-.021*s],[u+.021*c,1.861,v+.021*s],
        [u-.176*s,y,v+.176*c],null,k,null,.586);
    }
  }
}

// Scattered pieces of salt under the heaps and rounded stones laid
// into the two edges of the main bank. Leave the wheel tracks open.
function loose(kit){
  function lump(x,y,z,w,h,c){
    const p=[x+w*.16,y+h,z+.07*w];
    const a=[x-w,y,z-.51*w],b=[x+.79*w,y,z-.77*w];
    const d=[x+w,y,z+.38*w],e=[x-.81*w,y,z+.84*w];
    for(const [l,r] of [[a,b],[b,d],[d,e],[e,a]])
      kit.face(r,l,p,null,c,null,.67);
  }
  for(const t of lanes)for(const [i,v] of stacks.entries())for(const k of sides){
    const ix=i*7+k*3+23*lanes.indexOf(t);
    const q=t+1.263*k,z=v+.272*sin(ix*.79);
    for(let j=0;j<4;j++){
      const w=.062+.031*cos(ix+j*4.32);
      lump(q+.327*sin(ix+2.466*j),2.108,z+(j%2?1:-1)*(.511+.165*j),w,w,heap);
    }
  }
  for(let i=0;i<172;i++){
    const k=i%2?1:-1,v=near+(start-near)*Math.pow(i/172,.75);
    const x=crossing+k*(2.164+.061*sin(i*13.31));
    const w=.074+.052*cos(i*.952);
    if(abs(v+18)<2.6||v> -11.567)continue;
    lump(x,2.205,v,w,w*1.04,i%3===1?shale:ash);
  }
}

export function createScenery({T,scene,sites:[site],collider}){
  const {x,z,angle}=site,a=angle*PI/180,c=cos(a),s=sin(a);
  const {along,across}=ridges(),bounds=[];
  const surface=footprint({...site,y:bed},east+3,far-2,start,.554);
  let mesh,gone=false;
  surface.floor=(px,pz)=>{
    if(!mesh)return;
    const u=(px-x)*c+(pz-z)*s,v=(pz-z)*c-(px-x)*s;
    if(u<west-2||u>east+2||v>start||v<far-2)return;
    return profile(across,v,u,profile(along,u,v));
  };
  function bound(u,v,width,depth,h){
    const p={x:x+c*u-s*v,z:z+s*u+c*v,y:bed,angle};
    bounds.push(footprint(p,width*.5,-depth*.5,depth*.5,h));
  }
  function* build(){
    const kit=workshop(T,128,[482,104,0,0]);
    kit.place(0,0,0,angle);
    for(const item of along){bank(kit,item,true);yield;}
    for(const item of across){bank(kit,item,false);yield;}
    for(const [j,u] of lanes.entries()){
      linework(kit,u);
      yield;
      for(const [i,v] of stacks.entries()){
        bound(u-.397,v,1.476,.155,2.224);
        for(const k of sides){
          const ix=7*i+3*k+23*j;
          const r=.492+.105*sin(ix*.677),h=.503+.13*cos(ix);
          const x=u+1.263*k,z=v+.272*sin(ix*.79);
          mound(kit,x,2.117,z,r,h,ix);
          bound(x,z,1.453*r,1.574*r,h+.289);
        }
      }
      yield;
    }
    utilities(kit,bound);
    tools(kit,bound);
    for(const u of lanes)sluice(kit,u,near-2.719,bound);
    yield;
    rushes(kit);
    loose(kit);
    yield;
    const map=yield* sheet(T);
    const mat=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide});
    mesh=new T.Mesh(kit.finish(),mat);
    mesh.name='KP Kwangryangman salt pans';
    mesh.position.set(x,0,z);mesh.receiveShadow=true;mesh.castShadow=true;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    scene.add(mesh);
    collider?.addExtra(bounds);
  }
  const job=build();
  let ready;
  if(globalThis.__koopWork)ready=globalThis.__koopWork.run(job);
  else while(!job.next().done){ /* synchronous source viewer */ }
  return {ready,surface,dispose(){
    if(gone)return;
    gone=true;
    if(!mesh){job.return();return;}
    collider?.removeExtra(bounds);
    scene.remove(mesh);
    globalThis.__koopRest?.discard(mesh.geometry);
    mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose();
    mesh=null;
  }};
}
