// Geometry and hitch shared by Jeungak and Migok. X increases from
// the muzzle towards the tailboard. Each site supplies its own terrain
// profile, wagon, driver, load and wood grain.
import {footprint,plotHeight,workshop} from './north-display-kit.js';
import {rings} from './north-arm-poses.js';
import {rod} from './north-moorings.js';

const {PI,sin,cos,floor,hypot,abs}=Math;
const tau=PI*2,side=[-1,1],white=[475,32,0,0];
const black=0x171416,heel=0x443b33,horn=0xd4ba8f,linen=0xe3dbc5;
const oak=0x94663d,rope=0xb18954;
const ash=0x84725b,steel=0x585853,rim=0x7d7369,tin=0x9a9586;
const chestnut={warm:0x71432a,coat:0x513527,deep:0x392521,dusk:0x261a18,
  muzzle:0x433332,sun:0x633e27,fold:0x462d21,throat:0x34211c,
  hip:0x4c3023,lip:0x3a2e2b,brow:0x382624,cheek:0x392621,lid:0x513324};

// Cross sections along X for the flank and muzzle, along Z for the
// horns, hubs and ears. Split non-planar panels before making normals.
export function sweep(kit,rows,n,axis='x',shades){
  const turn=axis==='x'?1:axis==='y'?2:0;
  let last;
  for(const [i,[x,y,z,r,h,col]]of rows.entries()){
    const points=Array.from({length:n},(_,j)=>{
      const v=[x,y,z],a=j*tau/n;
      v[turn]+=r*cos(a);
      v[(turn+1)%3]+=h*sin(a);
      return v;
    });
    for(let j=0;j<n;j++){
      const k=(j+1)%n;
      if(last){
        const ink=shades?.(i,(j+.5)*tau/n)??col;
        kit.face(last[j],last[k],points[k],null,ink);
        kit.face(last[j],points[k],points[j],null,ink);
      }else kit.face([x,y,z],points[k],points[j],null,col);
      if(i===rows.length-1)kit.face([x,y,z],points[j],points[k],null,col);
    }
    last=points;
  }
}

export function bead(kit,x,y,z,w,h,d,col,n=8){
  const rows=[];
  for(const t of [-1.407,-.801,0,.801,1.407])
    rows.push([x+w*sin(t),y,z,h*cos(t),d*cos(t),col]);
  sweep(kit,rows,n);
}

export function tieLine(kit,points,r,col){
  for(let i=1;i<points.length;i++)rod(kit,points[i-1],points[i],r,col);
}

function ox({warm,coat,deep,dusk,muzzle,sun:sunny,fold,throat,hip,lip,brow,cheek,lid}){
  function trunk(kit){
    // Neck, withers, barrel and pin bones. The back line drops just
    // behind the shoulders, then rises to a lighter ridge over each hip.
    const rows=[
      [-2.124,1.004,0,.154,.157,deep],
      [-1.968,1.035,0,.226,.188,deep],
      [-1.792,1.064,0,.264,.233,dusk],
      [-1.651,1.029,0,.354,.271,deep],
      [-1.531,.943,0,.479,.294,deep],
      [-1.409,.954,0,.488,.319,deep],
      [-1.287,1.012,0,.456,.358,coat],
      [-1.148,1.026,0,.414,.366,coat],
      [-.974,.982,0,.409,.379,coat],
      [-.739,.965,0,.423,.404,coat],
      [-.497,.993,0,.395,.385,coat],
      [-.347,1.052,0,.372,.348,coat],
      [-.188,1.016,0,.404,.381,coat],
      [-.011,1.022,0,.369,.362,coat],
      [.118,1.048,0,.294,.303,coat],
      [.186,1.076,0,.192,.217,deep],
      [.213,1.082,0,.096,.115,deep]
    ];
    sweep(kit,rows,20,'x',(i,t)=>{
      const sun=cos(t);
      if(sun<-.47||i<5)return sun<-.641?dusk:deep;
      if(sun>.917&&i>6)return warm;
      if(sun>.53)return sunny;
      if(i===7||i===11||sun<-.02)return fold;
      return coat;
    });
    // Fold of loose skin from the throat to the brisket.
    sweep(kit,[
      [-2.036,.865,0,.045,.057,dusk],[-1.807,.769,0,.118,.076,deep],
      [-1.712,.674,0,.148,.067,deep],[-1.537,.6,0,.175,.103,dusk],
      [-1.336,.611,0,.091,.135,dusk]
    ],10);
    for(const k of side){
      tieLine(kit,[[-1.586,.682,.242*k],[-1.624,.81,.267*k],
        [-1.691,.914,.241*k],[-1.722,.996,.241*k]],.012,throat);
      bead(kit,-.457,.606,k*.054,.17,.059,.086,deep);
    }
  }

  function splitHoof(kit,u,y,v){
    for(const f of side){
      const p=v+.036*f;
      rings(kit,[
        [u-.027,y-.006,p,.087,.033,heel],[u-.035,y+.019,p,.089,.036,black],
        [u-.026,y+.064,p,.078,.034,heel],[u-.007,y+.099,p,.059,.031,0x635345]
      ],8);
    }
    for(const f of side)bead(kit,u+.063,y+.118,v+.024*f,.016,.021,.014,heel,5);
  }

  function leg(kit,ground,k,fore){
    const u=fore?-1.361+k*.094:-.147-k*.137,v=k*(fore? .238:.256);
    const h=ground(u-.041,v);
    splitHoof(kit,u,h,v);
    // Front knee below the breast. The rear leg has a forward stifle,
    // a backward hock and a narrow cannon above the fetlock.
    const shank=[
      [u,h+.076,v,.056,.046,black],[u+.023,.151,v,.057,.051,dusk],
      [u+.024,.209,v,.041,.043,dusk],
      [u+(fore? .024:.079),.352,v,.044,.043,dusk]
    ];
    const top=fore?[
      [u+.024,.438,v,.074,.062,deep],[u+.036,.489,v,.074,.067,dusk],
      [-1.314+.05*k,.607,v,.105,.084,deep],[-1.295,.743,v,.124,.107,dusk],
      [-1.338,.9,v,.166,.117,deep],[-1.293,1.075,v,.177,.146,coat],
      [-1.218,1.25,v*.84,.121,.102,coat]
    ]:[
      [u+.117,.447,v,.073,.058,deep],[u+.106,.502,v,.09,.066,deep],
      [u+.032,.605,v,.113,.089,dusk],[-.184-.081*k,.734,v,.195,.134,deep],
      [-.226-.047*k,.844,v,.236,.152,hip],[-.169,1.014,v,.246,.133,coat],
      [-.181,1.197,v*.95,.222,.114,sunny],[-.184,1.322,v*.76,.138,.081,coat]
    ];
    rings(kit,shank.concat(top),12);
  }

  function face(kit){
    sweep(kit,[
      [-2.561,.771,0,.086,.105,muzzle],[-2.52,.789,0,.122,.143,lip],
      [-2.421,.81,0,.121,.139,dusk],[-2.318,.897,0,.144,.133,deep],
      [-2.216,.983,0,.191,.172,brow],[-2.153,1.035,0,.222,.181,deep],
      [-2.057,1.062,0,.226,.19,dusk],[-1.967,1.079,0,.145,.179,deep]
    ],16);
    for(const f of side){
      bead(kit,-2.144,.94,.143*f,.131,.131,.067,cheek,10);
      bead(kit,-2.225,1.036,.164*f,.042,.027,.017,0x110e0d);
      bead(kit,-2.229,1.036,.175*f,.027,.019,.013,0x5e3821);
      bead(kit,-2.235,1.037,.184*f,.019,.011,.007,black);
      bead(kit,-2.246,1.045,.19*f,.0048,.0036,.0036,linen,5);
      tieLine(kit,[[-2.273,1.061,.145*f],[-2.224,1.085,.184*f],[-2.161,1.106,.184*f]],.013,lid);
      bead(kit,-2.548,.799,f*.094,.022,.029,.032,0x161312);
      bead(kit,-2.464,.872,f*.074,.039,.019,.034,muzzle);
      // Dark horn base, ivory tip.
      const hornRows=[
        [-2.081,1.189,f*.104,.061,.054,0x5a4838],
        [-2.071,1.211,f*.172,.063,.049,0x927559],
        [-2.052,1.235,f*.239,.041,.036,horn],
        [-2.036,1.265,f*.278,.023,.027,0xe0cb9d],
        [-2.042,1.323,f*.31,.006,.008,0xcaa262]
      ];
      sweep(kit,f>0?hornRows:hornRows.reverse(),9,'z');
    }
    for(let i=-6;i<=6;i++){
      const x=-2.166+.015*cos(i*23),t=i*.019;
      kit.face([x+.043,1.264,t-.031],[x+.028,1.257,t+.016],
        [x-.071,1.129+.052*abs(i)/6,t-.021],null,i%3?dusk:deep);
    }
    // A brass nose ring and a halter tied to the crosspiece.
    let a=[-2.565,.753,0];
    for(let i=1;i<=16;i++){
      const t=tau*i/16;
      const b=[-2.565-.021*(1-cos(t)),.675+.078*cos(t),.074*sin(t)];
      rod(kit,a,b,.008,i%7===1?0xf7ce73:0xb7813b);
      a=b;
    }
    for(const f of side){
      tieLine(kit,[[-2.57,.751,.021*f],[-2.489,.781,.144*f],
        [-2.394,.871,.142*f],[-2.213,1.094,.171*f],[-2.046,1.218,.112*f],
        [-1.806,1.338,.236*f]],.009,f>0?0x657562:rope);
    }
  }

  function flick(kit,t){
    for(const f of side){
      const bend=t*(f<0? .82:1);
      const ears=[
        [-2.003,1.134,f*.138,.042,.046,dusk],
        [-1.991+.017*bend,1.126,f*.213,.062,.073,deep],
        [-1.971+.043*bend,1.106+.055*bend,f*.302,.046,.068,coat],
        [-1.951+.064*bend,1.072+.091*bend,f*.374,.011,.023,deep]
      ];
      sweep(kit,f>0?ears:ears.slice().reverse(),9,'z',(i,a)=>cos(a)<-.56?0x78483e:deep);
    }
    sweep(kit,[
      [-2.541,.685-t*.013,0,.014,.081,black],[-2.493,.671-t*.019,0,.033,.104,muzzle],
      [-2.361,.694-t*.016,0,.058,.105,dusk],[-2.144,.859,0,.072,.135,deep]
    ],10);
  }

  function tail(kit,t){
    rings(kit,[
      [.343,.274,.064+.291*t,.017,.02,dusk],
      [.301,.38,.097+.305*t,.053,.049,black],
      [.263,.547,.12+.257*t,.031,.032,dusk],
      [.226,.641,.109+.223*t,.021,.022,dusk],
      [.246,.888,.047+.118*t,.023,.026,deep],
      [.235,1.113,.019+.062*t,.036,.034,deep],
      [.105,1.302,0,.048,.045,coat]
    ],9);
  }

  return {trunk,leg,face,flick,tail};
}

export function wheel(kit,axle,y,z){
  const dusk=0x261a18;
  const N=36,profile=[
    [.556,-.037,steel],[.577,-.041,rim],[.593,-.038,tin],
    [.611,-.033,rim],[.612,.033,rim],[.593,.038,tin],
    [.577,.041,rim],[.556,.037,steel]
  ];
  function point(j,r,w){
    const a=tau*j/N;
    return [axle+r*cos(a),y+r*sin(a),z+w];
  }
  for(let i=0;i<N;i++){
    for(let j=0;j<profile.length;j++){
      const [r,w,col]=profile[j], [a,b]=profile[(j+1)%profile.length];
      kit.face(point(i,r,w),point(i,a,b),point(i+1,a,b),point(i+1,r,w),
        i%5===3&&j===3?0x6a5a47:col,null,.913);
    }
    if(i%2===0)rod(kit,point(i,.058,i%4? .041:-.041),point(i,.569,0),.012,0x563e31);
  }
  sweep(kit,[
    [axle,y,z-.139,.061,.061,steel],[axle,y,z-.097,.071,.071,ash],
    [axle,y,z-.084,.112,.112,dusk],[axle,y,z-.047,.112,.112,steel],
    [axle,y,z+.046,.096,.096,dusk],[axle,y,z+.092,.116,.116,steel],
    [axle,y,z+.103,.074,.074,dusk],[axle,y,z+.14,.062,.062,ash]
  ],12,'z');
  for(const f of side)bead(kit,axle,y,z+.143*f,.027,.027,.011,tin,6);
}

function hitch(kit,pole=0x54834e,paint=0x3b7158){
  const dusk=0x261a18;
  const neck=-1.795,h=1.397;
  sweep(kit,[
    [neck,h-.051,-.728,.071,.079,ash],
    [neck,h-.033,-.488,.079,.082,oak],
    [neck,h,-.254,.088,.086,0xb68e5c],
    [neck,h,.254,.085,.083,0xc59d6c],
    [neck,h-.03,.49,.08,.076,0xb38a58],
    [neck,h-.049,.728,.071,.078,oak]
  ],10,'z');
  for(const f of side){
    const z=.598*f;
    // Pole, lashings and U-shaped bow. The poles pass outside the
    // shoulder and rest below the ends of the yoke.
    const ends=[[neck,1.167,z],[-1.604,1.128,z],[.021,.652,z],[1.748,.492,z]];
    tieLine(kit,ends,.035,pole);
    rod(kit,[neck-.071,1.175,z],ends[0],.036,paint);
    for(let j=-1;j<=1;j++){
      const q=z+.019*j;
      tieLine(kit,[[neck+.093,1.183,q],[neck+.05,1.439,q],
        [neck-.079,1.425,q],[neck-.057,1.159,q],[neck+.093,1.183,q]],.009,j?dusk:rope);
    }
    const loop=[[neck,1.472,.31*f],[neck-.058,1.378,.324*f],
      [neck-.133,1.085,.316*f],[neck-.113,.846,.302*f],
      [neck-.128,.752,.207*f],[neck-.147,.734,0]];
    tieLine(kit,loop,.021,0xb89259);
    for(let j=0;j<3;j++){
      const v=(.315+.02*j)*f;
      tieLine(kit,[[neck+.08,1.333,v],[neck+.05,1.462,v],
        [neck-.074,1.459,v],[neck-.093,1.298,v]],.009,rope);
    }
  }
}


// Driver outfits bracket the shared geometry. Change the index range
// once a day without uploading a second copy of the ox or the cart.
function driverClothes(g,first,last){
  const a=g.index.array;
  const start=a.indexOf(first),end=a.indexOf(last);
  let day;
  return ()=>{
    const t=Date.now()+32400000,d=floor(t/86400000);
    if(d===day)return;
    const month=new Date(t).getUTCMonth();
    if(month<4||month>8)g.setDrawRange(start,a.length-start);
    else g.setDrawRange(0,end);
    day=d;
  };
}

export function oxCart({T,scene,terrain,collider},
    {x,z,angle,prefix,coat=chestnut,pole,paint,texture,load,grade,outfit}){
  const t=angle*PI/180,c=cos(t),s=sin(t);
  const tx=floor(x/1000),tz=floor(z/1000),bounds=[];
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let job,cart,ears,dress,gone=false;
  function watch(hour,pos,ms=performance.now()){
    if(!cart)return;
    const h=hour??globalThis.__game?.clockH?.()??12;
    const present=h>=7&&h<18;
    const dx=pos?pos.x-x:Infinity,dz=pos?pos.z-z:Infinity;
    if(present!==cart.visible){
      // A player may be standing on the verge when the cart arrives.
      if(present&&pos&&abs(dx*c+dz*s)<3.28&&abs(dz*c-dx*s)<1.64)return;
      cart.visible=ears.visible=present;
      if(present)collider?.addExtra(bounds);
      else collider?.removeExtra(bounds);
    }
    if(!present)return;
    dress?.();
    const awake=dx*dx+dz*dz<62*62&&!reduced?.matches;
    const m=ears.morphTargetInfluences;
    m[0]=awake?(.5+.5*cos(ms*.00542))**8:0;
    m[1]=awake?cos(ms*.00371)*(.5+.5*cos(ms*.00142))**3:0;
  }
  function* build(tile){
    const surface=plotHeight(tx,tz,tile);
    const at=grade?grade(surface):(u,v)=>surface(x+c*u-s*v,z+s*u+c*v);
    const y=at(0,0);
    const level=(u,v)=>at(u,v)-y;
    function bound(u,v,w,l,h){
      bounds.push(footprint({x:x+c*u-s*v,z:z+s*u+c*v,y,angle},w/2,-l/2,l/2,h));
    }
    const frame=workshop(T,64,white);
    if(outfit){outfit(frame,false);yield;}
    const first=frame.count;
    const {trunk,leg,face,flick,tail}=ox(coat);
    trunk(frame);
    yield;
    for(const k of side){
      leg(frame,level,k,true);leg(frame,level,k,false);
      yield;
    }
    face(frame);hitch(frame,pole,paint);
    yield;
    yield* load(frame,level);
    const last=frame.count;
    if(outfit){outfit(frame,true);yield;}
    const pose=(a,b)=>{
      const k=workshop(T,64,white);
      flick(k,a);tail(k,b);
      return k.finish();
    };
    const moving=pose(0,0);
    moving.morphTargetsRelative=true;
    moving.morphAttributes.position=[];
    for(const [a,b] of [[1,0],[0,1]]){
      const g=pose(a,b),offset=g.attributes.position;
      const base=moving.attributes.position;
      for(let i=0;i<offset.array.length;i++)offset.array[i]-=base.array[i];
      moving.morphAttributes.position.push(offset);
      g.dispose();
    }
    moving.computeBoundingBox();moving.computeBoundingSphere();
    const mat=new T.MeshLambertMaterial({map:texture(T),side:T.DoubleSide,vertexColors:true});
    cart=new T.Mesh(frame.finish(),mat);
    if(outfit)dress=driverClothes(cart.geometry,first,last);
    ears=new T.Mesh(moving,mat);
    cart.name=prefix+' ox cart';
    ears.name=prefix+' ox at rest';
    bound(-2.19,0,.83,.713,1.33);
    bound(-.752,0,2.168,1.345,1.49);
    bound(1.563,-.051,2.201,1.908,1.654);
    for(const m of [cart,ears]){
      m.position.set(x,y,z);m.rotation.y=-t;
      m.castShadow=m.receiveShadow=true;
      m.updateMatrix();m.matrixAutoUpdate=m.visible=false;
      scene.add(m);
    }
    // Only mount on a custom road surface after its owning view is ready.
    if(!grade)watch(undefined,globalThis.__game?.st?.pos);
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
    if(!cart){job?.return();return;}
    if(cart.visible)collider?.removeExtra(bounds);
    for(const m of [cart,ears]){
      scene.remove(m);
      globalThis.__koopRest?.discard?.(m.geometry);
      m.geometry.dispose();
    }
    cart.material.map.dispose();cart.material.dispose();
    cart=ears=job=dress=null;
  }};
}
