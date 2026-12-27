// Small enclosures behind the market. Coordinates are metres along
// the two axes of the market, starting at the centre of each SW wall.
import {footprint,plotHeight,workshop} from './north-display-kit.js';
import {rod} from './north-moorings.js';
import {bicycle} from './north-parked-bike.js';
import {cartPaths} from './north-jeungak-lanes.js';

const {PI,sin,cos,min,max,abs,floor,round,ceil}=Math;
const white=0xffffff,lime=0xeeeae0,putty=0xc0b8a6,ash=0x8f8778;
const iron=0x42403d,rust=0x90442b,blue=0x397077,jade=0x346252,oak=0x784938;
const straw=0xbf9355,reed=0x82613f,tie=0x39281d,bark=0x886342;
const slabs=[5,5,180,110],patch=[192,5,109,110],timber=[308,5,56,110];
const stalks=[371,5,63,110],blade=[441,5,62,110],blank=[231,123,0,0];
const sides=[-1,1];
// Horizontal position, wall angle, width and setback of the fence.
// The short double household plans retain two separate entrances.
const courts=[
  [15.718,-68.291,85.406,12.028,3.913],
  [16.970,-48.601,87.357,13.004,3.970],
  [0.269,-57.759,86.328,15.272,6.441],
  [2.135,-39.263,85.749,12.225,7.205],
  [3.327,-20.770,86.533,14.497,7.303],
  [19.333,-26.942,83.986,15.374,4.931],
  [33.726,-31.000,84.163,16.212,4.743],
  [31.672,-47.425,87.406,14.275,3.949],
  [66.789,-44.808,82.150,13.148,4.982],
  [50.367,-44.169,87.913,14.982,4.890]
];

// Three courses of precast panels, patches of worn limewash and
// individual stalks. The shared sheet leaves a gutter on every side.
function sheet(T){
  const data=new Uint8Array(512*128*4).fill(255);
  const frac=n=>n-floor(n);
  function paint([x,y,w,h],f){
    for(let i=-3;i<w+3;i++)for(let j=-3;j<h+3;j++){
      const a=min(w-1,max(0,i)),b=min(h-1,max(0,j));
      const grain=((a*8191+b*3143+a*b*619)%131-65)*.131;
      const u=a/w,v=b/h;
      const rgb=f(u,v,grain);
      const o=((127-j-y)*512+i+x)*4;
      if(!rgb)data[o+3]=0;
      else for(let i=0;i<3;i++)data[o+i]=max(0,min(255,round(rgb[i])));
    }
  }
  const weather=(u,v,n)=>{
    const a=sin(13*u+v)+.71*sin(u*33-v*2.6)+.433*sin(u*57+v*7);
    const high=sin(163*u+v+2*v*v)+cos(66*u);
    const low=.692+.058*a+.017*high+n*.003;
    const runoff=max(0,.79-v-.15*a)*abs(sin(47*u+v))*9;
    const tint=max(0,v-low)*102+(v>low+.079?15:0);
    const d=n+2.661*a-runoff-tint;
    return [234+d,230+d-.147*tint,218+d-.222*tint];
  };
  paint(slabs,(u,v,n)=>{
    const t=frac(v*3.687+.044);
    const c=weather(u,v,n);
    const f=round(v*3.687)%2===0?1:.97;
    const edge=t<.032? .477:t<.063? .726:t>.954?1.061:1;
    const crack=abs(u-.74-.013*sin(7*v)-.087*max(0,v-.57)-.0011*n);
    const chip=crack<.003&&v>.539&&v<.693? .46:1;
    return c.map(v=>v*f*edge*chip);
  });
  paint(patch,weather);
  paint(timber,(u,v,n)=>{
    const d=217+n+8*sin(u*87+sin(v*7))+22*cos(36*u+2*v)-26*v;
    const seam=frac(u*5);
    if(seam<.074)return [88,77,67];
    if(seam>.924)return [245,239,225];
    return [d+11,d+5,d];
  });
  paint(stalks,(u,v,n)=>{
    const x=frac(9*u+.128*sin(6*v+13*u)+n*.007);
    const d=192+n+21*cos(56*u)+29*x-23*v;
    if(x<.226||v<.083+.065*cos(44*u)+.007*n)return;
    return [d,d*.747,d*.444];
  });
  paint(blade,(u,v,n)=>{
    const a=.422+.076*sin(v*5+u),k=abs(u-a);
    if(k>.423*sin(PI*v)**.554+.007*n)return;
    const g=198+16*sin(k*37)+n+(k<.026?26:0);
    return [g,g+5,g*.853];
  });
  const map=new T.DataTexture(data,512,128);
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

// The base of a panel goes below the lower end of the slope.
// Step the tops at a concrete post, keeping the horizontal seams level.
function enclose(kit,level,block,i,w,d){
  const {box}=kit;
  const h=1.053+.074*(i%4),stepped=i%4!==3;
  const t=w*.5-.179;
  const tint=i===3||i===8?0xf7e9db:white;
  const gaps=w>14?[-w*.129,w*.129]:[w*(i%2?-.051:.06)];
  function pillar(x,z,gate){
    const y=level(x,z),a=gate? .362:.188,b=h+(gate? .338:.166);
    box(x,y+b*.5-.122,z,a,b+.244,a,tint,patch);
    if(gate){
      box(x,y+b+.034,z,a+.062,.089,a+.062,i%4===1?blue:ash);
      box(x,y+b+.089,z,a-.028,.037,a-.028,lime);
    }
  }
  function stretch(a,b,z,side=false){
    const n=ceil((b-a)/2.136);
    const at=p=>side?[z,p]:[p,z];
    function panel(j){
      const r=(b-a)/n,l=a+j*r;
      const u=l+.5*r,[x,v]=at(u);
      const y=level(x,v),low=min(y-.176,level(...at(l))-.096,level(...at(l+r))-.096);
      const height=h+y-low;
      const top=y+h;
      const length=r-.064;
      box(x,low+height*.5,v,side? .131:length,height,side?length:.131,
        tint,stepped?slabs:patch,.762);
      if(!stepped)box(x,top+.013,v,side? .178:length,.052,side?length:.178,ash);
      if(j>0)pillar(...at(l),false);
    }
    for(let j=0;j<n;j++)panel(j);
    block(...at((a+b)*.5),side? .247:b-a+.232,side?b-a+.232:.247,h+.296);
  }
  // Open leaves stand inside the courts, clear of the sixteen paths.
  function leaf(x,k){
    const y=max(level(x,d-.142),level(x,d-1.102))+.062,z=d-.641;
    const v=x-k*.118,H=h+.144;
    const color=[blue,oak,jade,rust,iron][i%5];
    box(v,y+H*.5,z,.062,H,1.087,color,timber);
    for(const j of [.172,H-.168]){
      box(v+k*.039,y+j,z,.047,.083,1.088,color);
      box(v,y+j,d-.15,.241,.072,.103,iron);
    }
    box(v+k*.071,y+.746,z-.376,.066,.159,.048,iron);
    block(v,z,.119,1.149,H+.233);
  }
  for(const k of sides){
    stretch(.054,d,k*t,true);
    pillar(k*t,d,false);
  }
  let left=-t;
  for(const [j,u]of gaps.entries()){
    const a=u-1.176,b=u+1.176;
    stretch(left,a,d);
    pillar(a,d,true);pillar(b,d,true);
    const k=j===0?1:-1;
    if(i%4!==1)leaf(u-k*1.176,k);
    if(i===2||i===7)leaf(u+k*1.176,-k);
    left=b;
  }
  stretch(left,t,d);
}

// Gather last year's maize into tied sheaves. Let the outer layer
// spread at ground level and break up the outline above the binding.
function sheaf(kit,level,block,x,z,seed){
  const y=level(x,z),n=13,h=1.65+.117*(seed%4);
  const pt=(j,r,t)=>{
    const a=j*2*PI/n+.007*t;
    return [x+r*cos(a)+.087*t,y+h*t,z+r*sin(a)+.059*t];
  };
  for(let j=0;j<n;j++){
    const a=pt(j,.581,-.079),b=pt(j+1,.581,-.079);
    const c=pt(j+1,.294,.792),d=pt(j,.294,.792);
    const e=pt(j,.137,1.013),f=pt(j+1,.137,1.013);
    const hue=j%3?reed:straw;
    kit.face(a,b,c,d,hue,null,.691);
    kit.face(d,c,f,e,hue,null,.86);
    kit.face(e,f,pt(j,0,1.096),null,straw);
    for(const k of [.311,.753]){
      const r=.58-.329*k;
      kit.face(pt(j,r,k),pt(j+1,r,k),pt(j+1,r,k+.028),pt(j,r,k+.028),tie);
    }
    for(let i=0;i<2;i++){
      const l=j+i*.417,r=l+.989;
      const height=1.046+.077*sin(j*63+seed+3*i);
      const color=i%2?0xb69f8e:white;
      kit.face(pt(l,.653,-.045),pt(r,.635,-.045),pt(r,.306,.784),pt(l,.306,.784),
        color,stalks,.694);
      kit.face(pt(l,.306,.784),pt(r,.306,.784),pt(r,.451,height+.014),pt(l,.456,height),
        color,stalks,.866);
    }
  }
  block(x,z,1.032,1.054,h);
}

// Dried ears hang from a line under the eaves from harvest into
// winter. The forked husks drape over the cord in small bunches.
function cornLine(kit,y,i){
  const x=i===4?-.127:.074;
  const point=t=>[x+t*1.055,y+2.296-.063*(1-t*t),.39];
  for(const k of sides){
    const [u,v,z]=point(k);
    rod(kit,[u,v+.074,z-.114],[u,v,z],.021,oak);
    rod(kit,point(k),point(0),.009,tie);
  }
  for(let j=0;j<6;j++){
    const s=(j-2.5)*.331;
    const [a,h,v]=point(s);
    for(let r=-1;r<=1;r++){
      const t=j*3+r,phi=sin(t*4.12+i);
      const length=.227+.043*phi;
      const p=(k,d,z)=>[a+r*(.039+d*.076)+z*cos(k*PI*.4),
        h-.042-length*d,v+.046*(1-abs(r))+.052*d*phi+z*sin(k*PI*.4)];
      const c=[0xe7a340,0xfabb35,0xffd151,0xe18d26][(t+1+i)%4];
      for(let k=0;k<5;k++){
        const a=p(k,.216,.052),b=p(k+1,.216,.052);
        const d=p(k,.882,.034),e=p(k+1,.882,.034);
        kit.face(p(k,0,.019),p(k+1,0,.019),b,a,straw);
        kit.face(a,b,e,d,c,null,.89);
        kit.face(d,e,p(k,1,0),null,0xe49227);
      }
      for(const k of sides){
        const tip=[a+.027*k,h+.072,v+.031*k];
        kit.face(p(0,.157,.044),p(3,.157,.042),tip,null,k>0?0xebcc8a:0xc39755);
      }
    }
  }
}

// Narrow raised furrows along one or both sides of the yard. Sample
// each end separately to carry the slope through the vegetable rows.
function ridge(kit,level,u,a,b){
  const n=ceil((b-a)/.792);
  function section(j){
    const v=a+(b-a)*j/n;
    const at=(x,t)=>[u+x,level(u+x,v)+t,v];
    const h=j===0||j===n? .044:.135+.012*sin(9*j+u);
    return [at(-.319,-.079),at(-.186,h),at(.186,h),at(.319,-.079)];
  }
  let last=section(0);
  for(let j=1;j<=n;j++){
    const next=section(j);
    for(let k=0;k<3;k++){
      const c=k===1?0x92704e:k===2?0x735539:0x826045;
      kit.face(last[k],next[k],next[k+1],null,c,null,.913);
      kit.face(last[k],next[k+1],last[k+1],null,c,null,.913);
    }
    last=next;
  }
  for(const i of [0,n])kit.face(...section(i),reed);
}

// A pole from the yard to the tiles. The strings rise over the eave
// without crossing a doorway or the opening leaf of the gate.
function pergola(kit,level,block,x,base,i){
  const width=i%2?2.568:2.761;
  const point=(k,t)=>[x+k*width*.5,base+2.924-.938*t,-.341+2.836*t];
  for(const k of sides){
    const p=point(k,1),[u,,v]=p;
    const y=level(u,v);
    rod(kit,[u,y-.069,v],[u,p[1]+.161,v],.037,bark);
    rod(kit,point(k,.02),p,.042,reed);
    rod(kit,[u,p[1]-.648,v],point(k,.79),.033,straw);
    block(u,v,.123,.126,p[1]-y+.158);
  }
  for(let j=0;j<5;j++){
    const t=.062+j*.234;
    rod(kit,point(-1.064,t),point(1.064,t),j===4? .042:.019,bark);
  }
  for(let j=1;j<4;j++){
    const k=-1+.5*j;
    rod(kit,point(k,.044),point(k,1),.012,i%2?iron:reed);
  }
  return point;
}

// Align each leaf from its stem out to its tip. The second pair
// of vertices can tilt down as the creeper curls over the frame.
function leaf(kit,x,y,z,a,length,rise,w,color){
  const dx=cos(a),dz=sin(a);
  const p=(r,k)=>[x+length*dx*r-w*dz*k,y+rise*r,z+length*dz*r+w*dx*k];
  kit.face(p(0,-1),p(0,1),p(1,1),p(1,-1),color,blade,.571);
}

function greens(kit,level,x,a,b,maize){
  const n=max(3,round((b-a)/.511));
  for(let i=0;i<n;i++){
    const v=a+(i+.514)*(b-a)/n;
    const u=x+.026*sin(11*v),y=level(u,v)+.127;
    const phase=4.37*v+u;
    if(maize){
      const h=1.279+.286*cos(2*phase);
      rod(kit,[u,y-.121,v],[u,y+h,v],.014,0x83983f);
      for(let j=0;j<8;j++){
        const angle=phase+2.392*j;
        // A maize blade first rises from the stalk, then folds over.
        const dx=cos(angle),dz=sin(angle);
        const l=.568+.124*sin(j),base=y+(j+1)*h*.092;
        const p=(t,r)=>[u+l*t*dx+.076*dz*r,
          base+.179*sin(t*PI)+t*(-.19+j*.083),v+l*t*dz-.076*dx*r];
        const color=j%3?0x6c943c:0x85a341;
        const [x0,y0,w,d]=blade;
        for(const t of [0,.5])kit.face(p(t,-1),p(t,1),p(t+.5,1),p(t+.5,-1),color,
          [x0,y0+d*(.5-t),w,.5*d],.746);
      }
      for(let j=0;j<3;j++)leaf(kit,u,y+h-.101,v,phase+2.1*j,.073,.223,.029,straw);
    }else{
      for(let j=0;j<9;j++){
        const c=j<5?0x749340:0xb2c467;
        const angle=phase+2.44*j;
        leaf(kit,u,y-.041,v,angle,j<5? .315:.142,.148+j*.021,.144,c);
      }
    }
  }
}
function canopy(kit,point,i){
  for(const k of sides){
    const [x,y,z]=point(k,1);
    let last=[x,y-2.554,z];
    for(let j=0;j<7;j++){
      const a=2.13*j+i;
      const p=[x+.068*cos(a),y-1.914+j*.349,z+.068*sin(a)];
      rod(kit,last,p,.019,0x517b31);
      leaf(kit,...p,a,.261,.129-.166*sin(a),.176,0x52863a);
      last=p;
    }
  }
  for(let j=0;j<11;j++){
    const a=2.377*j;
    for(let m=0;m<13;m++){
      const r=.017+m*.079;
      const k=(j-5)*.218+.111*sin(a+9*r);
      const [x,y,z]=point(k,r);
      const c=[0x3b702e,0x689131,0x789936,0x5d8c3d][(j+m)%4];
      const angle=a+m*2.03+i*.841;
      leaf(kit,x,y+.149+.086*sin(angle),z,angle,.328,.146*cos(3*r+j),.236,c);
      if(m===12&&j%3!==0){
        const h=.43+.192*cos(j*7.31+i);
        const b=[x+.051*sin(a),y-h,z+.082];
        rod(kit,[x,y+.129,z],b,.011,0x466f37);
        for(const k of sides)leaf(kit,x,y+.086-h*.31,z,1.57+k*1.17,.188,-h*.522,.163,c);
      }
    }
  }
}

export function createScenery({T,scene,terrain,collider,sites:[origin]}){
  const {x,z,angle}=origin,a=angle*PI/180,c=cos(a),s=sin(a);
  const tx=floor(x/1000),tz=floor(z/1000),bounds=[];
  let gone=false,mesh,job,cut,day,season,ears,paths;
  function watch(read,now=Date.now()){
    if(!mesh||!read)return;
    const date=floor((now+32400000)/86400000);
    if(day===date&&read===season)return;
    day=date;season=read;
    const {k}=read(now,38.794,20);
    const g=mesh.geometry;
    const first=k==='bare'||k==='autumn'?0:ears;
    g.setDrawRange(first,(k==='bare'?cut:g.index.count)-first);
    const lanes=paths.mesh.geometry;
    lanes.setDrawRange(0,k==='bare'?paths.cut:lanes.index.count);
  }
  function* build(tile){
    const kit=workshop(T,128,blank);
    const surface=plotHeight(tx,tz,tile);
    // A single index range selects the right season. The middle
    // section (walls, bicycles, furrows and trellises) stays all year.
    for(const i of [2,4,7]){
      const [u,v,r]=courts[i],X=c*u-s*v,Z=c*v+s*u;
      const y=(angle+r)*PI/180;
      kit.place(X,0,Z,angle+r);
      cornLine(kit,surface(x+X+sin(y)*3,z+Z-cos(y)*3),i);
      yield;
    }
    const permanent=kit.count,summer=[];
    for(const [i,[u,v,r,w,d]]of courts.entries()){
      const X=c*u-s*v,Z=c*v+s*u,yaw=angle+r;
      const h=cos(yaw*PI/180),l=sin(yaw*PI/180);
      const level=(p,q)=>surface(x+X+h*p-l*q,z+Z+h*q+l*p);
      const block=(p,q,w,d,height)=>{
        const m={x:x+X+h*p-l*q,z:z+Z+h*q+l*p,y:level(p,q),angle:yaw};
        const b=footprint(m,w*.5,-d*.5,d*.5,height);
        b.low-=.307;b.top+=.202;
        bounds.push(b);
      };
      kit.place(X,0,Z,yaw);
      enclose(kit,level,block,i,w,d);
      if(i===1||i===4){
        const p=i===1?3.121:-4.782,q=d+.427;
        bicycle(kit,level,p,q,i===1?jade:blue);
        block(p,q,1.825,.394,1.16);
      }
      if(i%3===0)sheaf(kit,level,block,w*.5-1.189,d-1.19,i);
      const frame=[1,2,3,6,8].includes(i)?
        pergola(kit,level,block,(w*.5-2.006)*(i===8?1:-1),level(0,-3.12),i):null;
      const beds=[];
      for(const k of sides){
        if(k===1&&(i%3===0||i===1))continue;
        for(const j of [0,1]){
          const a=k*(w*.5-1.096-.809*j),b=.962,c=d-.589;
          ridge(kit,level,a,b,c);
          beds.push([a,b,c,i%3===1&&j===0&&k<0]);
        }
      }
      summer.push(()=>{
        kit.place(X,0,Z,yaw);
        for(const bed of beds)greens(kit,level,...bed);
        if(frame)canopy(kit,frame,i);
      });
      yield;
    }
    const first=kit.count;
    for(const plant of summer){plant();yield;}
    paths=yield* cartPaths(T,origin,surface,courts);
    const mat=new T.MeshLambertMaterial({vertexColors:true,map:sheet(T),side:T.DoubleSide,alphaTest:.406});
    mesh=new T.Mesh(kit.finish(),mat);
    cut=mesh.geometry.index.array.indexOf(first);
    ears=mesh.geometry.index.array.indexOf(permanent);
    mesh.geometry.setDrawRange(ears,mesh.geometry.index.count-ears);
    mesh.position.set(x,0,z);mesh.name='KP Jeungak yards';
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    scene.add(mesh);scene.add(paths.mesh);collider?.addExtra(bounds);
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
    if(!mesh){job?.return();return;}
    collider?.removeExtra(bounds);
    for(const part of [mesh,paths.mesh]){
      scene.remove(part);
      part.geometry.dispose();
      part.material.map.dispose();part.material.dispose();
    }
    mesh=paths=job=null;
  }};
}
