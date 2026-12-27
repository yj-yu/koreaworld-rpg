// Hyesan station forecourt. Three handcarts share the axes, contact
// shapes and loads of hyesan-station.mjs. See the luggage photographs
// in docs/NORTH_PHOTOS.md#hyesan-baggage.
import { workshop } from './north-display-kit.js';
import { rod } from './north-moorings.js';

const {sin,cos,PI}=Math,tau=2*PI,pair=[-1,1];
const tin=0x979d99,steel=0x646c6b,bolt=0x9d9382,black=0x262627;
const rim=0xb7afa1,wire=0x777676,leather=0x4b3330;
const cord=0xb1844c,fibre=0xdab780,twist=0xdfd3b1,hemp=0xb49a6c;
const carts=[[29.12,11.16,-1.19,true],[34.77,10.09,-0.36,false],[-26.47,12.73,0.9,true]];

// The 18 flats follow the original tyre. A second set of spokes
// crosses the first and leaves a space for the valve.
export function rolling(k,s){
  const at=(i,r,d)=>{
    const a=tau*i/18;
    return [s*(.575+d),.351+r*sin(a),r*cos(a)];
  };
  const strip=(i,r,d,l,b,c)=>{
    k.face(at(i,r,d),at(i+1,r,d),at(i+1,l,b),at(i,l,b),c,null,.832);
  };
  for(let i=0;i<18;i++){
    strip(i,.343,.038,.337,.047,0x373737);
    strip(i,.337,.047,.321,.052,0x333232);
    strip(i,.321,.052,.282,.052,0x2c2d2d);
    strip(i,.282,.052,.275,.053,0x494647);
    strip(i,.275,.053,.264,.053,rim);
    strip(i,.264,.053,.255,.038,tin);
    strip(i,.255,.038,.255,-.043,steel);
    strip(i,.08,.058,.071,.073,steel);
    strip(i,.071,.073,.038,.073,tin);
    strip(i,.08,.058,.08,-.046,0x4a4d4c);
    if(i%2===0){
      rod(k,at(i+2,.068,.041),at(i+1,.262,-.013),.0042,wire);
      rod(k,at(i-2,.055,-.021),at(i,.262,.027),.0033,rim);
      k.face(at(i,.073,.074),at(i+.42,.073,.074),
        at(i+.35,.061,.076),at(i+.08,.061,.076),black);
    }
  }
  for(let n=0;n<18;n+=3){
    k.face(at(n,.036,.074),at(n+3,.036,.074),at(n+3,.036,.102),at(n,.036,.102),bolt);
    k.face(at(n,.036,.102),at(n+3,.036,.102),at(n,0,.102),null,rim);
  }
  rod(k,at(6.4,.251,.036),at(6.4,.222,.039),.005,black);
  rod(k,at(6.4,.224,.039),at(6.4,.216,.039),.0056,bolt);
}

export function chassis(k,filled){
  for(const s of pair){
    const at=(x,y,z)=>[s*x,y,z];
    const bar=(x,y,z,a,b,c,r,tone)=>rod(k,at(x,y,z),at(a,b,c),r,tone);
    bar(.463,.451,.5,.498,.658,.712,.018,steel);
    bar(.495,.453,.751,.495,.721,.751,.022,steel);
    bar(.49,.419,.367,.47,.524,.767,.014,wire);
    bar(.467,.473,.551,.465,.49,.629,.04,rim);
    bar(.42,.822,1.664,.42,.824,1.711,.039,bolt);
    bar(.418,.829,1.96,.418,.829,1.983,.039,0x383534);
    k.box(...at(.418,.829,1.986),.066,.066,.007,black);
    for(let j=0;j<10;j++){
      const z=1.72+j*.024;
      bar(.385,.845,z,.452,.845,z+.011,.0037,steel);
      bar(.393,.862,z,.445,.862,z+.011,.0033,0x403735);
    }
    for(const v of pair){
      for(const y of [.483,.589,.663,.754]){
        k.box(...at(.518,y,v*.725),.011,.017,.017,bolt);
      }
      k.box(...at(.468,.498,v*.758),.09,.039,.007,tin);
      if(!filled)continue;
      k.box(...at(.449,1.008,v*.659),.03,.476,.036,leather);
      for(const h of [.816,1.207]){
        k.box(...at(.487,h,v*.662),.009,.037,.071,steel);
        k.box(...at(.446,h,v*.701),.073,.037,.009,steel);
        k.box(...at(.493,h,v*.651),.004,.014,.014,bolt);
        k.box(...at(.428,h,v*.708),.014,.014,.004,bolt);
      }
    }
  }
}

// The light plank floor shows most clearly on the empty cart. Keep
// the small end nails under the boards on both loaded carts too.
function boards(k,i,full){
  for(const s of pair){
    const wood=i===1?0x815338:0x825439;
    const faded=i===1?0xcb9972:0xad8050;
    for(let j=0;j<3;j++){
      const y=.511+j*.069;
      const p=(z,h)=>[s*.508,y+h,z];
      k.face(p(-.703,0),p(.697,0),p(.697,.004),p(-.703,.004),wood);
      k.face(p(-.702,.005),p(.69,.005),p(.69,.008),p(-.702,.008),faded);
      for(let t=0;t<4;t++){
        const a=.35*t-.665+.041*cos(43*j+t-2*s),b=a+.21+.067*s;
        const v=.034+.009*cos(t+2*j);
        k.face(p(a,v),p(b,v+.006),p(a+.069,v+.005),null,faded);
      }
    }
    for(const u of [-.4,-.266,-.135,0,.135,.266,.4]){
      k.box(u,.49,s*.668,.013,.003,.013,steel);
      if(full)continue;
      for(let j=0;j<4;j++){
        const z=s*(.011+j*.155+.034*sin(u*4+j)),x=u+.021*sin(39*u+j+2*s);
        k.face([x,.491,z],[x+.012,.491,z+.08*s],[x+.017,.491,z+.133*s],null,wood);
        k.face([x+.01,.491,z],[x+.019,.491,z+.116*s],[x+.012,.491,z+.08*s],null,faded);
      }
    }
    if(!full)continue;
    // One worn webbing belt folded back through a metal buckle.
    const strap=i===2?0x5e3f35:0xa53439;
    const path=[[.039,.721],[.435,.721],[.513,.652],[.527,.38],
      [.527,-.38],[.512,-.648],[.44,-.712],[0,-.718]];
    const p=([x,z],v)=>[s*x,1.004+v,z];
    for(let n=1;n<path.length;n++){
      const a=path[n-1],b=path[n];
      k.face(p(a,0),p(b,0),p(b,.047),p(a,.047),strap,null,.784);
      for(const h of [.006,.041])rod(k,p(a,h),p(b,h),.0019,i===2?cord:0xc76d54);
    }
    k.box(s*.53,1.028,.293,.013,.067,.062,bolt);
    k.box(s*.538,1.028,.293,.004,.049,.045,strap);
    k.box(s*.542,1.028,.294,.004,.061,.008,steel);
    rod(k,[s*.53,1.013,.31],[s*.548,.898,.372],.008,strap);
  }
  if(full)k.box(0,1.028,.721,.091,.048,.009,i===2?0x5e3f35:0xa53439);
}

// Fit the creases to the ten existing facets. Alternate the folds on
// each bag and on the other side of the square.
function folds(k,s,i,which){
  const x=s*.229,z=i*.457,h=i<0?1.51:s<0?1.378:1.408,r=.231;
  const tone=i<0?[0xc78e2c,0xf9cc5b,0xdba331]:
    s<0?[0x7a302c,0xc7533f,0x9e3531]:
    i?[0xa34c34,0xe48762,0xbc5e42]:[0xaa3634,0xe86754,0xbc4337];
  const at=(j,w,t)=>[x+w*cos(tau*j/10),t,z+w*sin(tau*j/10)];
  const mix=(p,q,t)=>p.map((v,k)=>v+t*(q[k]-v));
  for(let j=0;j<10;j++){
    const point=(t,u,p=.002)=>{
      const w=r*(1-.04*t),d=r*(1-.064*t);
      const curve=f=>[x+(w+p)*cos(f*tau/10),.573+t*(h-.646),z+(d+p)*sin(f*tau/10)];
      return mix(curve(j),curve(j+1),u);
    };
    const seed=cos(j*3.4+i*2.999+s+which*.7);
    for(const a of pair){
      const side=a===1;
      const root=side? .978:.021;
      const tip=side? .649+.21*seed:.38-.24*seed;
      const t=side? .64:.36;
      const d=point(root,t),e=point(root,t+.074),f=point(tip,t+seed*.21,.004);
      const g=point(.531*root+.469*tip,t+seed*.126,.01);
      k.face(d,g,f,null,tone[0]);
      k.face(e,g,f,null,tone[1]);
      k.face(d,g,e,null,tone[2]);
    }
    const a=point(.989,.104),b=point(.985,.412);
    const p=at(j,.168,h+.003),q=at(j+.286,.154,h+.004);
    const end=at(j,.056,h+.059);
    k.face(a,p,q,null,tone[1]);
    k.face(a,b,q,null,tone[2]);
    k.face(p,q,end,null,tone[0]);
    k.face(q,at(j+.45,.056,h+.059),end,null,tone[1]);
    if(s>0?j===0||j===9:j===4||j===5){
      const v=point(.945,.502),u=point(.03,.502);
      rod(k,v,u,.003,tone[2]);
      for(let l=0;l<25;l++){
        k.face(point(.024+l*.037,.469,.005),point(.024+l*.037,.49,.005),
          point(.044+l*.037,.49,.005),point(.044+l*.037,.469,.005),tone[1]);
      }
    }
  }
  const link=(a,b,d,c)=>rod(k,a,b,d,c);
  const p=(u,b,v)=>[x+u,h+b,z+v];
  for(let n=0;n<9;n++){
    const e=n*tau/9,f=e+tau/9;
    link(p(.061*cos(e),.06,.058*sin(e)),p(.061*cos(f),.06,.058*sin(f)),.008,twist);
  }
  for(const a of pair){
    const r=a*.048;
    link(p(0,.069,0),p(r,.116,.014),.009,twist);
    link(p(r,.116,.014),p(r*1.4,.103,.036),.009,0xf9efe0);
    link(p(r*1.4,.103,.036),p(.01*a,.072,.018),.009,twist);
    link(p(0,.082,0),p(r,.071,-.041),.008,0xeee7db);
    link(p(r,.071,-.041),p(r*2.1,.043,-.064),.008,twist);
  }
  k.box(x,h+.086,z,.054,.031,.048,0xeee5d5);
}

// Take the weight on the frame below and wrap the free end around
// the timber rail, just outside the gathered cloth.
function lash(k,i,which){
  const z=i*.457;
  for(const s of pair){
    const h=i<0?1.51:s<0?1.378:1.408;
    const lane=(i+which)%2? .072:-.076;
    const a=(x,y,w=0)=>[s*x,y,z+lane+w*s];
    const path=[a(.449,.581),a(.489,.668),a(.511,.827,.007),
      a(.507,1.171,.021),a(.493,1.238,.023),a(.451,h-.034,.028),
      a(.376,h+.008,.009),a(.261,h+.049,0),
      a(.172,h+.046,-.016),a(0,i<0?1.535:1.43)];
    for(let j=1;j<path.length;j++){
      const p=path[j-1],q=path[j];
      rod(k,p,q,.012,cord);
      rod(k,[p[0],p[1]+.008,p[2]+.01],[q[0],q[1]+.008,q[2]+.01],.0045,fibre);
    }
    const wrap=[a(.497,1.177,.017),a(.457,1.165,-.001),a(.438,1.218,-.006),
      a(.455,1.239,-.009),a(.501,1.24,-.021),a(.513,1.186,-.024),
      a(.517,1.165,-.019),a(.526,1.171,.029),a(.512,1.13,.044),
      a(.507,1.047,.035),a(.515,1.004,.039)];
    for(let j=1;j<wrap.length;j++)rod(k,wrap[j-1],wrap[j],.009,j%2?fibre:cord);
  }
}

function coil(k){
  const p=(r,t,y)=>[.017+.25*r*cos(t),.498+y,.008+.469*r*sin(t)];
  for(let j=0;j<8;j++){
    const at=i=>{
      const t=(i-j*.58)*tau/24;
      return p(.62+(j%4)*.105+.016*sin(t*3+j*.818),t,(j<4?0:.028)+.005*cos(j+t*4));
    };
    for(let i=0;i<24;i++)rod(k,at(i),at(i+1),.013,(j+i*2)%7?hemp:cord);
  }
  for(const s of pair){
    for(let n=-1;n<=1;n++){
      const path=[[.162,.496],[.149,.533],[.159,.553],[.246,.551],[.266,.54],[.267,.494]];
      for(let i=1;i<path.length;i++){
        const q=([x,y])=>[s*x+.021,y,.023*n];
        rod(k,q(path[i-1]),q(path[i]),.011,n===1?cord:fibre);
      }
    }
  }
}

export function* cargo(k,which,full){
  boards(k,which,full);
  if(!full){
    coil(k);
    yield;
    return;
  }
  for(let i=-1;i<=1;i++){
    for(const s of pair)folds(k,s,i,which);
    lash(k,i,which);
    yield;
  }
}

export function createScenery({T,scene,sites:[site]}){
  let stopped=false,mesh;
  function* build(){
    const k=workshop(T),a=site.angle*PI/180,c=cos(a),s=sin(a);
    for(const [i,[x,z,turn,full]] of carts.entries()){
      k.place(c*x-s*z,0,c*z+s*x,site.angle+turn*180/PI);
      for(const side of pair){rolling(k,side);yield;}
      chassis(k,full);
      yield;
      yield* cargo(k,i,full);
    }
    mesh=new T.Mesh(k.finish(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
    mesh.name='KP Hyesan freight lashings';
    mesh.position.set(site.x,site.y,site.z);
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    mesh.castShadow=mesh.receiveShadow=true;
    scene.add(mesh);
  }
  const job=build();
  const ready=(async()=>{
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* local viewer */ }
  })();
  return {ready,dispose(){
    if(stopped)return;
    stopped=true;
    if(!mesh){job.return();return;}
    scene.remove(mesh);
    globalThis.__koopRest?.discard?.(mesh.geometry);
    mesh.geometry.dispose();mesh.material.dispose();mesh=null;
  }};
}
