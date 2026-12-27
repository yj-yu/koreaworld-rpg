// Jeungak Market, Onchon. The front and plot follow w1084120853.
// The entry, paired counters and trusses draw on views at other markets.
import {footprint,plotHeight,workshop} from './north-display-kit.js';
import {stallCards,stock} from './north-jeungak-stalls.js';
import {marketDay} from './north-jeungak-vendors.js';
import {rod} from './north-moorings.js';

const {sin,cos,abs,PI,min,max,floor,round}=Math;
const sides=[-1,1],white=0xffffff,cream=0xebe2c6,sand=0xc7b99f;
const blue=0x335d72,steel=0x557b80,azure=0x487e95,navy=0x243f4b;
const tin=0xa9b7b9,zinc=0xc6cbca,slate=0x627477,brass=0xd99d49;
const mortar=0x7c7970,grey=0x9f9d90,stone=0xb4ab96,chalk=0xf1ece0;
const red=0x94211d,dark=0x5e1d13,gold=0xffdc76,brown=0x614537;
const blocks=[10,9,149,71],sheets=[175,9,152,71],flooring=[344,9,151,71];
const rust=[10,93,174,28],grain=[203,92,145,29];
const half=10.391,back=-8.717,front=8.748,gate=7.392;

function* sheet(T){
  const data=new Uint8Array(512*192*4).fill(255);
  let seed=328;
  function noise(){
    seed=Math.imul(seed,1664525)+1013904223>>>0;
    return seed/4294967296-.5;
  }
  function ink([x,y,w,h],sample){
    for(let i=-6;i<w+6;i++)for(let j=-6;j<h+6;j++){
      const u=(i+w)%w/w,v=(j+h)%h/h;
      const [r,g,b,q]=sample(u,v);
      const k=4*((191-j-y)*512+i+x);
      data[k]=max(0,min(255,r+q));
      data[k+1]=max(0,min(255,g+q));
      data[k+2]=max(0,min(255,b+q));
    }
  }
  const dist=t=>abs(t-round(t));
  ink(blocks,(u,v)=>{
    const y=v*7,x=6*u+(floor(y)%2)*.5;
    const edge=dist(y)<.071||dist(x)<.029;
    const a=16*sin(floor(y)*13+floor(x)*8.578)+noise()*37;
    return edge?[139,134,128,noise()*25]:[192,185,168,a];
  });
  ink(flooring,(u,v)=>{
    const seam=min(dist(2*u),dist(2*v))<.019;
    const fleck=noise(),wear=8*cos(v*13+2*sin(u*12))+6*sin(v*12.6)*cos(25*u);
    return [177,169,151,noise()*21+wear+(seam?-37:fleck>.467?25:fleck<-.467?-29:0)];
  });
  yield;
  ink(sheets,(u,v)=>{
    const ridge=sin(2*PI*10*u),seam=v>.946?19:v>.922?-32:0;
    const crack=cos(42.7*u+8*v)+noise()*2.299+cos(19.4*u);
    const q=21*ridge+seam+noise()*14;
    if(crack>2.726&&(v>.756||v<.101))return [218,148,101,q];
    return [222,222,222,q];
  });
  ink(rust,(u,v)=>{
    const a=sin(v*13)*cos(u*87)+noise()*3.36;
    return a>1.047?[178,116,79,24*noise()]:[205,222,215,noise()*42];
  });
  ink(grain,(u,v)=>[213,198,172,15*cos(37*v+2*sin(u*13))+noise()*36]);
  stallCards(ink);
  const map=new T.DataTexture(data,512,192);
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;map.anisotropy=4;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.needsUpdate=true;return map;
}

// Keep the two sloping rows of stalls on the terrain. The last few
// metres rise gently onto the sidewalk at the front of the plot.
// The player and stall feet sample the triangles as they are drawn.
function paving(kit,level){
  const nx=20,nz=20,dx=2*half/nx,dz=(front-back)/nz,w=nx+1;
  const levels=new Float32Array((nx+1)*(nz+1));
  const point=(i,j)=>{
    const u=i*dx-half,v=back+dz*j;
    const h=.071+.198*min(1,max(0,(v-5.16)/2.122));
    return [u,levels[j*w+i]=level(u,v)+h,v];
  };
  const [x,y,l,h]=flooring;
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    const a=point(i,j+1),b=point(i+1,j+1),c=point(i+1,j),d=point(i,j);
    const uv=[x+i%2*l*.5,y+(1-j%2)*h*.5,l*.5,h*.5];
    kit.face(a,b,c,d,white,uv);
    const low=([u,y,v])=>[u,y-.311,v];
    function edge(a,b){
      kit.face(b,a,low(a),low(b),mortar);
    }
    if(!i)edge(d,a);
    if(!j)edge(c,d);
    if(i===nx-1)edge(b,c);
    if(j===nz-1)edge(a,b);
  }
  return (u,v)=>{
    if(abs(u)>half||v<back||v>front)return;
    const x=(u+half)/dx,z=(v-back)/dz;
    const i=min(nx-1,floor(x)),j=min(nz-1,floor(z)),k=i+j*w;
    const a=x-i,b=z-j,p=levels;
    return a+b<1?p[k]*(1-a-b)+p[k+1]*a+p[k+w]*b
      :p[k+w+1]*(a+b-1)+p[k+w]*(1-a)+p[k+1]*(1-b);
  };
}

// Raised lettering on an enamel lintel. Separate the three parts of
// each syllable so the bottom circles remain legible from the street.
function sign(kit,y){
  const {box}=kit,z=gate+.245;
  box(0,y,gate,5.713,1.041,.412,dark);
  box(0,y,z-.051,5.625,.916,.073,red);
  for(const s of sides){
    box(0,y+.47*s,gate,5.836,.072,.536,brown);
    box(0,y+.423*s,z,5.546,.018,.017,brass);
    box(2.757*s,y,z,.019,.86,.017,brass);
    for(let j=0;j<3;j++)box(s*(2.052+j*.215),y,z,.137,.029,.032,brass);
  }
  let base;
  const mark=(x,h,d)=>[base+.069*x,y+.068*h,z+d];
  const path=(...q)=>{
    for(let j=2;j<q.length;j+=2){
      const a=mark(q[j-2],q[j-1],.034),b=mark(q[j],q[j+1],.034);
      rod(kit,a,b,.038,gold);
      for(const p of [a,b])box(...p,.073,.073,.075,gold);
    }
  };
  function circle(x,h,w,r){
    const q=[];
    for(let j=0;j<=12;j++)q.push(x+w*cos(j*PI/6),h+r*sin(j*PI/6));
    path(...q);
  }
  // 증
  base=-1.374;
  path(-3.43,4.695,3.43,4.695);
  path(-3.64,1.783,-.401,4.633,3.541,1.783);
  path(-4.1,.583,4.1,.583);
  circle(0,-2.676,2.797,1.687);
  // 악
  base=-.458;
  circle(-1.517,2.339,2.16,2.103);
  path(2.42,4.984,2.42,-.39);
  path(2.42,2.313,4.406,2.313);
  path(-2.972,-1.79,2.531,-1.79,2.531,-4.763);
  // 시
  base=.458;
  path(-3.96,-2.518,-1.453,3.809);
  path(-1.588,2.473,1.127,-2.384);
  path(3.336,4.774,3.336,-4.769);
  // 장
  base=1.374;
  path(-3.837,4.375,.626,4.375);
  path(-4.109,.33,-1.734,4.327,.879,.297);
  path(2.704,4.892,2.704,-.391);
  path(2.704,2.324,4.383,2.324);
  circle(-.077,-2.796,2.573,1.732);
}

// Render the three rear walls in level bays with stepped copings.
// The front wall is low, with the fence and open gates above it.
function surround(kit,ground,bound){
  const {box}=kit;
  function wall(x,z,size,n,side,low){
    const d=size/n,p=t=>side?[x,z+t]:[x+t,z];
    function block(t,y,w,h,l,col,art){
      const [u,v]=p(t);box(u,y,v,side?l:w,h,side?w:l,col,art);
    }
    for(let i=0;i<=n;i++){
      const t=d*(i-n*.5),[u,v]=p(t),h=ground(u,v)+(low?1.497:1.967);
      block(t,h-1.096,.274,2.186,.268,stone);
      block(t,h-.047,.304,.11,.301,grey);
      block(t,h+.034,.321,.061,.322,slate);
      if(i===n)break;
      const k=t+d*.5,H=ground(...p(k))+(low? .72:1.79);
      block(k,H-.521,d,1.045,.161,low?cream:white,blocks);
      // A rendered plinth under each high run follows the steps.
      if(!low){
        block(k,H-1.541,d,1.027,.171,i%3===2?stone:sand,blocks);
        block(k,H-1.042,d,.071,.193,mortar);
      }
      block(k,H+.014,d,.084,.206,mortar);
      if(low){
        for(const tall of [.153,.671])block(k,H+tall,d,.041,.064,blue);
        for(let m=-4;m<=4;m++)block(k+.229*m,H+.409,.026,.783,.031,steel);
      }
    }
    const [u,v]=p(0);
    bound(u,v,side? .285:size+.256,side?size+.256:.285,2.109);
  }
  for(const k of sides){
    wall(k*10.171,-.631,15.857,8,true,false);
    wall(k*6.32,gate,7.632,4,false,true);
  }
  wall(0,-8.532,20.336,10,false,false);
}

function entrance(kit,ground,bound){
  const {box}=kit,y=ground(0,gate)+3.263;
  for(const k of sides){
    const x=2.437*k,b=ground(x,gate);
    box(x,b+.223,gate,.781,.63,.739,mortar);
    box(x,b+.57,gate,.752,.095,.703,stone);
    box(x,(b+.588+y-.61)*.5,gate,.59,y-b-1.198,.593,cream);
    box(x,y-.693,gate,.668,.152,.672,stone);
    box(x,y-.571,gate,.728,.112,.731,slate);
    box(x,y-.59,gate,.707,.033,.755,cream);
    box(x,b+1.477,gate+.299,.347,1.333,.027,sand);
    box(x,b+1.477,gate+.316,.274,1.251,.022,chalk);
    bound(x,gate,.772,.722,3.81);
    // Both iron leaves are folded back against the inside of the fence.
    const u=x+k*1.454,z=gate-.292;
    box(u,b+.544,z,2.15,.511,.093,azure,grain);
    for(const h of [.328,.804,1.683])box(u,b+h,z,2.171,.053,.137,navy);
    for(let j=-6;j<7;j++){
      const a=u+.171*j;
      box(a,b+1.22,z,.036,.981,.046,blue);
      if(abs(j)>5)box(a,b+.774,z,.059,1.319,.119,blue);
    }
    box(u+k*.911,b+.973,z,.181,.112,.124,brass);
    bound(u,z,2.126,.142,1.719);
  }
  sign(kit,y);
  box(0,y+.552,gate,6.115,.108,.77,navy);
  for(const k of sides){
    rod(kit,[-3.124,y+.641,gate+k*.432],[3.124,y+.641,gate+k*.432],.044,steel);
    kit.face([-3.1,y+.641,gate+k*.431],[3.1,y+.641,gate+k*.431],
      [3.1,y+.803,gate],[-3.1,y+.803,gate],tin,sheets);
  }
  box(0,y+.789,gate,6.139,.064,.081,blue);
}

// Six bays per row. Leave a continuous seller aisle between the two
// counters, with the steel posts buried in their backs.
function counters(kit,ground,x,bound,bays){
  const {box}=kit,z=-.841;
  for(const k of sides){
    const u=x+k*1.195;
    for(let j=0;j<6;j++){
      const v=z+(j-2.5)*1.831;
      const y=ground(u,v)+.82;
      bays.push([u,y,v,k,j]);
      box(u,y-.448,v,.701,.871,1.811,stone,blocks);
      box(u,y-.641,v,.745,.151,1.817,slate);
      box(u,y-.41,v,.745,.35,1.741,cream);
      box(u+k*.38,y-.424,v,.021,.291,1.646,j%3===1?steel:azure,grain);
      box(u,y-.135,v,.766,.136,1.819,blue);
      box(u,y-.045,v,.879,.089,1.824,chalk,grain);
      box(u+k*.429,y-.008,v,.036,.087,1.829,grey);
      for(const t of sides)box(u,y+.026,v+t*.88,.863,.064,.033,tin);
      if(j%2===0)box(u-k*.426,y+.086,v,.031,.195,1.744,stone);
    }
    bound(u,z,.889,10.982,1.041);
  }
}

function truss(kit,ground,x,v,h){
  const {box}=kit;
  box(x,h-.026,v,5.226,.103,.078,blue);
  box(x,h-.066,v,3.517,.049,.141,navy);
  box(x,h+.375,v,.075,.801,.078,blue);
  for(const k of sides){
    const a=x+k*.932,y=ground(a,v),col=k<0?blue:azure;
    box(a,(y+h)*.5,v,.116,h-y,.113,col);
    box(a,h-.233,v,.143,.325,.151,steel);
    const f=t=>[x+k*t,h+.793-.274*t,v];
    rod(kit,f(0),f(2.634),.043,col);
    rod(kit,[a,h-.62,v],[x+k*1.671,h-.019,v],.027,navy);
    rod(kit,[a,h-.657,v],[x,h-.053,v],.024,steel);
    rod(kit,f(.031),[a,h-.012,v],.026,steel);
    rod(kit,f(.953),[x+k*1.69,h-.022,v],.025,blue);
    rod(kit,[a,h,v],f(.932),.027,col);
    rod(kit,f(1.68),[x+k*1.692,h-.014,v],.023,col);
    box(x+k*.928,h-.077,v,.259,.084,.196,navy);
    for(const q of sides)
      box(x+k*.929,h-.214,v+.083*q,.054,.046,.018,tin);
  }
}

function awning(kit,ground,x,bound){
  const {box}=kit,h=ground(x,-.691)+2.887;
  const l=-6.785,r=5.103,m=(l+r)*.5;
  // Short pitches to the gutters with slats beneath and a second lip
  // over the overlaps. The courses have individual stains and repairs.
  for(const k of sides){
    for(let j=0;j<4;j++){
      const a=.429+j*.696;
      box(x+k*a,h+.834-a*.274,m,.072,.074,r-l-.047,steel);
    }
    for(let i=0;i<11;i++){
      const v0=l+i*(r-l)/11,v1=l+(i+1)*(r-l)/11;
      const tint=i===3&&k===1||i===8&&k===-1?0xa0afaf:i%3===0?tin:zinc;
      const at=(t,v,y=0)=>[x+k*t,h+.911-.274*t+y,v];
      kit.face(at(0,v0),at(0,v1),at(2.784,v1),at(2.784,v0),tint,sheets,.918);
      rod(kit,at(.028,v0),at(2.762,v0),.014,slate);
      for(let j=0;j<4;j++){
        const d=.235+.66*j,v=v0+.114;
        box(...at(d,v),.051,.031,.053,mortar);
      }
      for(const v of [v0,v1])box(...at(2.777,v,-.105),.081,.224,.048,steel);
    }
    // Folded flashing and a narrow U-section zinc gutter.
    const a=x+k*2.711;
    box(a,h+.057,m,.044,.207,r-l+.163,slate,rust);
    box(a+k*.113,h-.049,m,.239,.038,r-l+.161,slate);
    box(a+k*.211,h+.019,m,.043,.172,r-l+.162,tin,rust);
    for(const z of [l,r]){
      box(a+k*.114,h+.026,z,.201,.166,.043,steel);
      const p=[x,h+.9,z],q=[x+k*2.799,h+.138,z];
      rod(kit,p,q,.047,blue);
      kit.face(p,q,[x,h+.138,z],null,zinc,sheets);
    }
    // Bring the drain back to a post behind the last counter, keeping
    // both the customer aisle and the rear cross passage unobstructed.
    const v=l+.251,b=x+1.172*k,y=ground(b,v),mouth=a+k*.132;
    rod(kit,[mouth,h-.009,v],[mouth,h-.231,v],.063,slate);
    rod(kit,[mouth,h-.206,v],[b,h-.421,v],.061,tin);
    kit.barrel(b,v,[[y-.031,.078,slate],[y+.331,.088,blue],
      [y+.381,.074,slate],[h-.366,.066]],8);
    for(const j of [.153,1.18,2.296])
      box(b,y+j,v,.157,.041,.143,blue);
    bound(b,v,.173,.173,2.524);
  }
  box(x,h+.917,m,.213,.071,r-l+.109,tin,rust);
  for(let j=0;j<=6;j++)truss(kit,ground,x,m+(j-3)*1.831,h);
}

export function createScenery({T,scene,sites:[site],collider,terrain}){
  const {x,z,angle}=site,tx=floor(x/1000),tz=floor(z/1000);
  const a=angle*PI/180,c=cos(a),s=sin(a),bounds=[];
  const surface=footprint({...site,y:17.64},half,back,front,1.884);
  const people=[],still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let mesh,goods,customers,traders,job,ground,gone=false;
  function watch(hour,pos,ms=performance.now()){
    if(!goods)return;
    const h=hour??globalThis.__game?.clockH?.()??12;
    const open=h>=7&&h<18;
    if(open!==goods.visible){
      goods.visible=customers.visible=traders.visible=open;
      if(open)collider?.addExtra(people);
      else collider?.removeExtra(people);
    }
    if(!open)return;
    const active=pos&&(pos.x-x)**2+(pos.z-z)**2<77**2&&!still?.matches;
    const weights=traders.morphTargetInfluences;
    weights[0]=active? .5+.5*sin(ms*.00188):.5;
    weights[1]=active? .5+.5*cos(ms*.00234):.5;
  }
  surface.floor=(px,pz)=>{
    if(!mesh)return;
    return ground(c*(px-x)+s*(pz-z),c*(pz-z)-s*(px-x));
  };
  function* build(tile){
    const blank=[451,101,0,0],bays=[];
    const kit=workshop(T,192,blank),read=plotHeight(tx,tz,tile);
    kit.place(0,0,0,angle);
    ground=paving(kit,(u,v)=>read(x+c*u-s*v,z+s*u+c*v));
    function bound(u,v,w,d,h,list=bounds){
      const p={x:x+c*u-s*v,z:z+s*u+c*v,y:ground(u,v),angle};
      const b=footprint(p,w*.5,-d*.5,d*.5,h);
      // Long walls span several cells on the sloping plot.
      b.low-=.041*w;b.top+=.041*w;
      list.push(b);
    }
    yield;
    surround(kit,ground,bound);
    yield;
    entrance(kit,ground,bound);
    yield;
    for(const k of sides){
      const x=k*4.968;
      counters(kit,ground,x,bound,bays);
      yield;
      awning(kit,ground,x,bound);
      yield;
    }
    const tables=workshop(T,192,blank);
    const orient=(kit,u,y,v,k)=>kit.place(c*u-s*v,y,s*u+c*v,angle-90*k);
    yield* stock(tables,orient,bays);
    const actor=(u,v,w,d,h)=>bound(u,v,w,d,h,people);
    const [buyers,sellers]=yield* marketDay(T,site,ground,actor,blank);
    const map=yield* sheet(T);
    const mat=new T.MeshLambertMaterial({vertexColors:true,map,side:T.DoubleSide});
    function place(geometry,name){
      const m=new T.Mesh(geometry,mat);
      m.position.set(x,0,z);m.name=name;
      m.receiveShadow=true;m.castShadow=true;
      m.updateMatrix();m.matrixAutoUpdate=false;
      scene.add(m);
      return m;
    }
    mesh=place(kit.finish(),'KP Jeungak Market');
    goods=place(tables.finish(),'KP Jeungak stalls');
    customers=place(buyers,'KP Jeungak shoppers');
    traders=place(sellers,'KP Jeungak vendors');
    collider?.addExtra(bounds);collider?.addExtra(people);
  }
  const ready=terrain(tx,tz).then(tile=>{
    if(gone)return;
    job=build(tile);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* synchronous source viewer */ }
  });
  return {ready,surface,watch,dispose(){
    if(gone)return;
    gone=true;
    if(!mesh){job?.return();return;}
    collider?.removeExtra(bounds);
    if(goods.visible)collider?.removeExtra(people);
    for(const m of [mesh,goods,customers,traders]){
      scene.remove(m);
      globalThis.__koopRest?.discard(m.geometry);
      m.geometry.dispose();
    }
    mesh.material.map.dispose();mesh.material.dispose();
    goods=mesh=ground=customers=traders=null;
  }};
}
