// A person pulling a loaded handcart along the shopfront at Hyesan.
// Based on a photograph in the October 2013 series cited in
// docs/NORTH_PHOTOS.md#hyesan-baggage. The route and the face are invented.
import { workshop } from './north-display-kit.js';
import { rod } from './north-moorings.js';
import { rings } from './north-arm-poses.js';
import { skinned, reach, features, contacts, pavement } from './north-pedestrian.js';
import { rolling, chassis, cargo } from './north-hyesan-handcarts.js';

const {sqrt,min,max,abs,PI,hypot,cos,sin,atan2}=Math;
const tau=PI*2,sides=[-1,1],limit=t=>min(1,max(0,t));
const tyre=0x222627,dull=0x575e5a,wood=0x875739,rail=0xd29b62;
const radius=.351,track=.575,grip=1.839,span=.418,axle=[0,radius,0];
const stance=1.914,hip=.904,shoulder=1.321,leader=.156;
const stride=.982,thigh=.427,shin=.414,ankle=.117,upper=.314,fore=.278;

function wheel(k,s){
  const at=(i,r,d)=>{
    const a=tau*i/36;
    return [s*(track+d),radius+r*sin(a),r*cos(a)];
  };
  const cross=(i,p,q,tone)=>{
    const [r,d]=p,[u,f]=q;
    k.face(at(i,r,d),at(i+1,r,d),at(i+1,u,f),at(i,u,f),tone);
  };
  for(let i=0;i<36;i++){
    cross(i,[.35,-.031],[.35,.031],tyre);
    cross(i,[.35,.031],[.341,.042],0x303331);
    cross(i,[.35,-.031],[.34,-.046],0x373836);
    cross(i,[.34,-.046],[.279,-.048],tyre);
    cross(i,[.279,-.048],[.254,-.044],0x8a8681);
    cross(i,[.253,-.044],[.254,.044],dull);
    if(i%2===1){
      k.face(at(i,.351,.031),at(i+.112,.351,.031),at(i+.374,.351,-.029),at(i+.266,.351,-.029),0x41433f);
      rod(k,at(i,.041,-.002),at(i,.271,-.021),.005,0x64665f);
    }
  }
  rolling(k,s);
}

function bed(k){
  for(const s of sides){
    const bar=(x,y,z,u,h,v,r,c)=>rod(k,[s*x,y,z],[s*u,h,v],r,c);
    bar(.53,radius,0,.645,radius,0,.027,dull);
    k.box(s*.375,.392,0,.079,.087,1.562,dull);
    k.box(s*.491,.578,0,.032,.205,1.533,wood);
    bar(.464,.445,.477,.421,.822,1.69,.032,0xa8a39b);
    bar(.421,.822,1.69,span,.829,1.977,.035,tyre);
    bar(.325,.401,.667,.335,.009,.753,.019,dull);
    // A brace above each hub and a raised lip behind the shafts.
    for(const j of sides){
      k.box(s*.495,.616,j*.725,.041,.411,.053,dull);
      k.box(s*.444,.579,j*.725,.052,.316,.066,0x9a9589);
      bar(.466,.399,.198*j,.49,.772,.724*j,.011,dull);
    }
    for(const y of [.812,1.204]){
      k.box(s*.466,y,0,.038,.034,1.398,wood);
      k.box(0,y,s*.68,.948,.034,.038,wood);
    }
  }
  rod(k,[-.554,radius,0],[.554,radius,0],.041,dull);
  for(let j=-3;j<=3;j++)k.box(j*.136,.463,0,.127,.055,1.577,j%2?0x885531:rail);
  k.box(0,.592,-.754,.973,.206,.06,wood);
  chassis(k,true);
}

function bale(k,s,i){
  const x=s*.229,z=i*.457,h=i<0?1.51:s<0?1.378:1.408;
  const c=i<0?0xe7b63b:s<0?0xad3f34:i?0xc66a4b:0xcd5140;
  const pt=([y,w,d],j)=>[x+.231*w*cos(j*tau/10),y,z+.231*d*sin(j*tau/10)];
  const p=[[.491,.84,.83],[.573,1,1],[h-.073,.96,.936],[h,.694,.657],[h+.059,.213,.27]];
  for(let j=0;j<10;j++){
    for(let n=1;n<p.length;n++){
      const a=p[n-1],b=p[n];
      const x0=32+(n===2?222:0),du=(n===2?202:141)/(h-.646);
      const left=x0+du*(a[0]-.573),right=x0+du*(b[0]-.573);
      k.face(pt(a,j),pt(b,j),pt(b,j+1),pt(a,j+1),c,[left,4,right-left,55],n===3?1:.961);
    }
    k.face(pt(p[4],j),[x,h+.057,z],pt(p[4],j+1),null,c);
  }
}

// The photograph shows a broad red band against the lower row of sacks.
// Follow the uprights so it is taut across the open end of the bed.
function webbing(k){
  const path=[];
  for(const s of sides){
    for(const [x,z,h] of [[.456,-.729,.967],[.492,-.704,.969],
      [.51,-.57,.974],[.509,-.104,.967],[.506,.36,.979],
      [.512,.53,.978],[.491,.692,.981],[.459,.729,.98]]){
      path.push([s*x,h,s*z]);
    }
  }
  const edge=([x,h,z],r,t=1)=>[t*x,h+r,t*z];
  for(let i=0;i<path.length;i++){
    const a=path[i],b=path[(i+1)%path.length];
    k.face(edge(a,0),edge(b,0),edge(b,.043),edge(a,.043),0xb83045,[17,8,197,41]);
    for(const h of [.003,.039]){
      rod(k,edge(a,h,1.004),edge(b,h,1.004),.002,h===.003?0x812237:0xe07065);
    }
  }
  k.box(-.001,.998,-.737,.082,.067,.012,0x646566);
  k.box(-.001,.998,-.746,.049,.046,.008,0x9b2d3d);
  const strip=[[.063,1.018,-.741],[.048,.966,-.756],[.077,.891,-.751],[.077,.836,-.765]];
  for(let i=1;i<strip.length;i++){
    const p=strip[i-1],q=strip[i],left=([x,y,z])=>[x-.039,y,z];
    k.face(p,q,left(q),left(p),0x992736);
  }
}

const plum=0x59344a,hem=0x331e30,light=0x774660,trim=0xa46f7a;
const cotton=0x6b5f42,khaki=0x776645,fold=0x54472f,stitch=0x9d875d;
const hair=0x201c20,curl=0x33262d,skin=0xd79e79,palm=0xbd815f,hide=0x362824;

function* weave(T){
  const pixels=new Uint8Array(512*64*4).fill(255);
  let j=3729;
  for(let y=0;y<64;y++){
    if(y%16===0)yield;
    for(let x=0;x<480;x++){
      const i=4*(y*512+x);
      j=(Math.imul(j,1664525)+1013904223)>>>0;
      const v=247-(j>>>28)-8*((x+y*2)%4===0)-7*sin(x*.361+cos(.127*y));
      const stripe=y<3||y>60;
      pixels[i]=v;pixels[i+1]=v-(stripe?31:4);pixels[i+2]=v-(stripe?21:2);
    }
  }
  const map=new T.DataTexture(pixels,512,64);
  map.needsUpdate=true;map.generateMipmaps=true;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

function cloth(k,rows,n){
  // One continuous rib pattern over a sequence of tapered sections.
  const top=rows.at(-1),bottom=rows[0];
  const at=([x,h,r,,d=r],i)=>[x+r*cos(i*tau/n),h,d*sin(-i*tau/n)];
  const v=p=>62-60*(p[1]-bottom[1])/(top[1]-bottom[1]);
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    for(let a=1;a<rows.length;a++){
      const p=rows[a-1],q=rows[a];
      const tile=[4+460*i/n,v(q),460/n,v(p)-v(q)];
      k.face(at(p,i),at(p,j),at(q,j),null,q[3],tile,.92);
      k.face(at(q,j),at(q,i),at(p,i),null,q[3],[tile[0]+tile[2],v(p),-tile[2],-tile[3]],.972);
    }
    k.face([top[0],top[1],0],at(top,i),at(top,j),null,top[3]);
    k.face([bottom[0],bottom[1],0],at(bottom,j),at(bottom,i),null,bottom[3]);
  }
}

function jacket(k){
  const rows=[
    [-.014,.817,.159,.192,hem],[-.012,.85,.165,.195,plum],[0,.88,.173,.2,hem],
    [.007,.896,.173,.206,light],[.023,.99,.149,.18,plum],
    [.056,1.118,.143,.177,plum],[.09,1.192,.15,.192,0x4c2d40],
    [.13,1.259,.154,.216,plum],[.15,1.323,.137,.207,plum],
    [.158,1.356,.11,.174,light],[.179,1.384,.087,.113,plum],
    [.191,1.391,.077,.093,hem]
  ];
  cloth(k,rows.map(([x,y,w,d,col])=>[stance+x,y,w,col,d]),22);
  const centre=([x,y,r],z=0)=>[stance+x+r+.0021,y,z];
  for(let i=1;i<rows.length;i++){
    const p=rows[i-1],q=rows[i];
    k.face(centre(p,-.015),centre(q,-.015),centre(q,.015),centre(p,.015),hem);
    rod(k,centre(p),centre(q),.0017,trim);
    if(i===8)k.box(...centre(p,.004),.007,.027,.012,0xb69979);
  }
  // Small slash pockets on the outside of each hip.
  for(const s of sides){
    const point=(u,y,z)=>[stance+u,y,s*z];
    const a=point(.097,.915,.173),b=point(.159,1.039,.116);
    rod(k,a,b,.011,hem);
    rod(k,point(.093,.917,.181),point(.148,1.047,.13),.006,light);
    for(let i=0;i<7;i++){
      const u=stance-.081+.023*i;
      k.box(u,.853,s*(.203-.002*(i-3)**2),.008,.036,.003,0x63394d);
    }
  }
  rings(k,[[stance+.156,1.341,0,.082,.074],
    [stance+.192,1.389,0,.066,.059,palm],[stance+.216,1.465,0,.062,.054,skin]],14);
  rings(k,[[stance+.17,1.347,0,.118,.118],
    [stance+.181,1.367,0,.12,.129,hem],[stance+.186,1.378,0,.115,.126,plum],
    [stance+.195,1.416,0,.102,.103,0x3e293f],
    [stance+.198,1.42,0,.101,.097,light],[stance+.201,1.427,0,.089,.088,hem]],19);
}

function fingers(k,s){
  const middle=[grip,.829,s*span];
  const at=(x,y,z)=>[middle[0]+x,middle[1]+y,middle[2]+s*z];
  const join=(a,b,r,c)=>rod(k,at(...a),at(...b),r,c);
  const wrist=at(-.056,.057,-.012);
  rings(k,[[grip-.04,.842,s*(span-.01),.024,.018],
    [grip-.042,.869,s*(span-.012),.041,.034,palm],
    [grip-.046,.889,s*(span-.011),.037,.031,skin],
    [grip-.057,.903,s*(span-.01),.027,.026,skin]],10);
  rod(k,wrist,at(.019,.042,.004),.029,skin);
  rod(k,at(-.041,.049,.007),at(.039,.04,.014),.025,skin);
  for(let i=0;i<4;i++){
    const x=i*.021-.032,tip=i===3? .004:-.011;
    const nodes=[[x,.051,.008],[x,.038,.037],[x,.008,.049],
      [x,-.016,.048],[x,-.039,.029],[x,-.045,tip]];
    for(let v=1;v<nodes.length;v++)join(nodes[v-1],nodes[v],.0107,v<4?skin:palm);
    join([x-.004,-.027,.042],[x+.003,-.036,.033],.004,0xdfab91);
  }
  join([-.029,.046,-.013],[.022,.027,-.047],.015,skin);
  join([.022,.027,-.047],[.042,-.005,-.044],.012,palm);
}

function arm(k,above){
  const d=above?upper:fore;
  cloth(k,above?[
    [0,-d-.044,.046,hem],[0,-d-.006,.061,plum],[0,-d+.045,.067,plum],
    [0,-d+.075,.07,0x442334],[0,-d+.094,.07,plum],[0,-.061,.079,plum],
    [0,-.016,.084,light],[0,.022,.075,plum],[0,.055,.049,plum],[0,.063,.024,light]
  ]:[
    [0,-d-.013,.038,hem],[0,-d+.032,.046,plum],[0,-d+.044,.056,light],
    [0,-d+.054,.058,hem],[0,-d+.072,.062,light],[0,-d+.151,.068,plum],
    [0,-.094,.063,0x512a3b],[0,-.062,.068,light],[0,.004,.061,plum],[0,.019,.046,hem]
  ],14);
}

function trousers(k,above,s){
  const d=above?thigh:shin;
  cloth(k,above?[
    [.016,-d-.042,.058,fold],[.004,-d-.02,.068,khaki],
    [0,-d+.015,.079,cotton],[0,-d+.024,.084,stitch],
    [0,-.284,.084,khaki],[0,-.189,.094,khaki],[-.011,-.084,.104,cotton],
    [-.014,.017,.114,khaki],[-.016,.081,.101,fold]
  ]:[
    [0,-d-.044,.074,fold],[0,-d-.024,.08,0x483e2a],[0,-d-.011,.082,khaki],
    [.01,-d+.021,.083,cotton],[.004,-d+.056,.079,fold],
    [0,-.259,.075,khaki],[-.01,-.143,.08,cotton],[0,-.027,.076,khaki],[0,.022,.063,fold]
  ],15);
  const a=above?[[.016,-d+.016,.079],[0,-.191,.093],[-.014,.021,.112]]:
    [[0,-d-.018,.079],[.011,-.31,.077],[-.012,-.131,.08],[0,-.01,.073]];
  const out=([x,y,z],i)=>[x+.009*i,y,s*z];
  for(let n=1;n<a.length;n++)for(const i of sides){
    rod(k,out(a[n-1],i),out(a[n],i),.0019,i>0?fold:stitch);
  }
}

function shoe(k,s){
  const rows=[[.046,.002,.137,.054,tyre],[.047,.017,.139,.055,tyre],
    [.047,.024,.138,.054,0x866e56],[.047,.03,.137,.054,hide],
    [.049,.057,.127,.049,0x563634],[.021,.086,.095,.044,hide],
    [0,.127,.062,.043,0x463131],[0,.15,.055,.038,hide]];
  rings(k,rows.map(([x,h,w,d,c])=>[x,h-ankle,0,w,d,c]),16);
  const at=(x,y,z)=>[x,y-ankle,s*z];
  for(let i=0;i<12;i++){
    const t=(i-3)*.182;
    rod(k,at(.049+.131*sin(t),.042,.051*cos(t)),
      at(.049+.131*sin(t+.181),.042,.051*cos(t+.181)),.002,0x9d7558);
  }
  for(let i=0;i<4;i++){
    k.box(.057+i*.013,.094-.006*i-ankle,0,.005,.006,.064,tyre);
  }
}

function head(k){
  const x=stance+.224;
  features(k,x,hair,skin,palm,.109);
  // A sweep of hair over each ear and a loose tail behind the collar.
  const row=(i,j,edge=0)=>{
    const a=-tau*i/28,c=cos(a),s=sin(a),n=[0,.24,.55,.79,.942,.994][j];
    const part=.014*sin(2*a+.282)*n;
    const y=1.44+.119*max(0,c)**3+.019*cos(a)*cos(a)+.01*sin(11*a);
    const r=[.948,1.061,1.018,.861,.484,.167][j]+edge+.022*sin(9*a+n);
    return [x-.013+c*.117*r-.014*(1-c),y+(1.671-y)*n,.105*s*r+part];
  };
  for(let i=0;i<28;i++){
    const j=(i+1)%28;
    for(let n=0;n<5;n++){
      const a=row(i,n),b=row(i,n+1),p=row(j,n),q=row(j,n+1);
      const t=i%4===2?curl:hair;
      k.face(a,b,q,null,t);k.face(q,p,a,null,t);
    }
    k.face([x-.061,1.513,0],row(i,0),row(j,0),null,hair);
    k.face([x-.021,1.671,0],row(i,5),row(j,5),null,hair);
    if(!(i%2))for(let y=0;y<3;y++){
      rod(k,row(i,y,.04),row(i,y+1,.04),.0019,curl);
    }
  }
  rings(k,[[x-.194,1.462,0,.041,.057],[x-.155,1.49,0,.062,.071,curl],
    [x-.133,1.526,0,.058,.072,hair],[x-.137,1.556,0,.044,.052,curl]],15);
  rings(k,[[x-.207,1.464,0,.039,.052],[x-.208,1.482,0,.052,.061,hem],
    [x-.192,1.501,0,.048,.063,light],[x-.169,1.518,0,.04,.056,hem]],14);
}

function tail(k){
  const x=stance-.004;
  const shape=[
    [-.084,1.151,-.017,.026,.039],[-.086,1.194,-.02,.038,.062],
    [-.079,1.242,-.012,.05,.073],[-.068,1.295,-.004,.061,.077],
    [-.062,1.326,.002,.066,.082],[-.041,1.371,.009,.062,.073],
    [-.026,1.403,.008,.064,.074],[-.01,1.441,.004,.061,.072],
    [.018,1.489,0,.052,.057],[.03,1.51,0,.036,.046]
  ];
  rings(k,shape.map(([a,h,z,w,d],i)=>[x+a,h,z,w,d,i<2?0x2c2024:hair]),18);
  for(let i=-8;i<=8;i++){
    const strand=([a,h,z,w,d],j)=>{
      const s=.214*i+.062*sin(1.78*h+i)+.096*sin(.89*j+i);
      const tip=j===0? .023+.034*cos(i*4.428):0;
      return [x+a-(w+.005)*cos(s),h-tip,z+(d+.004)*sin(s)];
    };
    for(let j=1;j<shape.length;j++){
      const a=strand(shape[j-1],j-1),b=strand(shape[j],j);
      rod(k,a,b,j===1? .0029:.0038,i%3?curl:0x47313b);
    }
  }
}

function* model(T){
  const k=workshop(T,64,[502,32,0,0]),groups=[];
  const at=(name,v=[0,0,0])=>groups.push([name,v,k.count]);
  // The shared barrow is drawn with the shafts on +z. Point them down
  // the walk (+x). Put the wrists in the same local frame as the grips.
  at('load',axle);
  k.place(0,0,0,-90);
  bed(k);
  yield;
  for(const s of sides)for(let i=-1;i<=1;i++)bale(k,s,i);
  yield* cargo(k,0,true);
  webbing(k);
  k.place(0,0,0,0);
  for(const s of sides)fingers(k,s);
  yield;
  for(const s of sides){
    k.place(0,0,0,-90);
    at('hub'+s,[0,radius,s*track]);wheel(k,-s);
    yield;
  }
  k.place(0,0,0,0);
  at('body',[stance,hip,0]);jacket(k);
  yield;
  at('head',[stance+.212,1.427,0]);head(k);
  at('tail',[stance+.011,1.477,0]);tail(k);
  yield;
  for(const s of sides){
    at('arm'+s);arm(k,true);
    at('sleeve'+s);arm(k,false);
    yield;
    at('thigh'+s);trousers(k,true,s);
    at('shin'+s);trousers(k,false,s);
    at('shoe'+s);shoe(k,s);
    yield;
  }
  const map=yield* weave(T);
  return skinned(T,k,groups,map,'KP Hyesan shopfront barrow',new T.Vector3(.731,.831,0),2.123);
}

function haul(T,{joints:j,root}){
  const bend=reach(T),target=new T.Vector3();
  const {load,body,head,tail}=j;
  const move=(joint,p,h,z)=>joint.position.set(stance+p*u-h*v,y+p*v+h*u,shift+z);
  let y,shift,u,v;
  return (floor,dist,clock,moving=1)=>{
    const a=floor(0,-track),b=floor(0,track),mid=(a+b)*.5;
    const phase=dist/stride+.024,balance=sin(tau*phase);
    y=floor(stance,0)-mid+.889+.026*balance*balance;
    shift=.021*balance;
    if(!Number.isFinite(mid+y))return;
    const sway=.009*sin(clock*3.561),pitch=.056+.003*balance+.2*(y-.9);
    const lean=-.044+.016*cos(phase*tau*2)+sway;
    u=cos(lean);v=sin(lean);
    const roll=atan2(a-b,2*track);
    load.rotation.set(roll,0,pitch);
    body.rotation.z=lean;
    body.position.set(stance,y,shift);
    move(head,.212,1.427-hip,0);
    const look=.218*sin(clock*.641)+.127*balance;
    head.rotation.set(0,look,lean+.088-.024*balance,'YZX');
    move(tail,.011,1.477-hip,.194*sin(look));
    tail.rotation.set(-.139*balance,look,lean-.166-.088*cos(phase*tau*2));
    for(const s of sides){
      const rim=j['hub'+s],shoe=j['shoe'+s],leg=j['thigh'+s];
      rim.position.set(0,radius+(s>0?b:a)-mid,track*s*cos(roll));
      rim.rotation.set(roll,0,-dist/radius);
      const f=(phase+(s<0? .5:0))%1;
      const swing=limit((f-.569)/.431),air=moving*sin(PI*swing);
      const x=stance+(.2845-f+swing*swing*(3-2*swing))*stride,z=.102*s;
      const toe=floor(x+.173,z),heel=floor(x-.079,z);
      const tilt=atan2(toe-heel,.252)-.277*air*sin(tau*swing);
      const foot=max(heel+.079*sin(tilt),toe-.173*sin(tilt));
      if(!Number.isFinite(foot))return;
      shoe.position.set(x,foot-mid+ankle*cos(tilt)+.082*air+.001,z);
      shoe.rotation.z=tilt;
      leg.position.set(stance,y,shift+.094*s);
      bend(leg,j['shin'+s],shoe.position,thigh,shin,1,0,.094*s);
      const arm=j['arm'+s];
      move(arm,leader,shoulder-hip,s*.191);
      target.set(grip-.056,.886-radius,s*(span-.012));
      target.applyQuaternion(load.quaternion).add(load.position);
      bend(arm,j['sleeve'+s],target,upper,fore,-1,.139,.218*s);
    }
    root.updateMatrixWorld(true);
    return mid;
  };
}

// The 3 m pavement has a different bearing to the shop. Offset the
// wheels towards the shop and leave a metre on the road side for passing.
function animate(T,site,rig){
  const {mesh,joints}=rig,{x,y,z,angle,collider}=site;
  const pose=haul(T,rig);
  const shade=contacts(T,mesh,8,'KP Hyesan delivery shadows');
  const start=-42.12,end=41.82,grade=-.01762,run=hypot(1,grade);
  const a=angle*PI/180,bearing=a+atan2(grade,1),c=cos(bearing),s=sin(bearing);
  const originX=x+start*cos(a)-(9.784+grade*start)*sin(a);
  const originZ=z+start*sin(a)+(9.784+grade*start)*cos(a);
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const home=31.5*stride,length=(end-start)*run;
  let prev,clock=0,dist=home,speed=0,wait=5.3,stop,moving=0;
  mesh.rotation.y=-bearing;
  // Four samples follow the sloped walk through the seam between chunks.
  // Use the section under each wheel and the one just beyond the feet.
  let wx,wz,left,right,frontLeft,frontRight;
  const road=(u,v)=>{
    const h=collider?.roadAt(wx+c*u-s*v,wz+s*u+c*v,y+.409,y+.202);
    return h>=y+.165&&h<=y+.296?h:NaN;
  };
  const floor=(u,v)=>{
    const f=u/2.432;
    const lo=left+(frontLeft-left)*f,hi=right+(frontRight-right)*f;
    return (lo+hi)*.5+(hi-lo)*v/(2*track);
  };
  function contactsAt(mid,alpha){
    if(!shade.begin(alpha))return;
    shade.patch(floor,mid,.021,0,.967,.678,64);
    shade.patch(floor,mid,stance-.036,0,.497,.288,67);
    for(const s of sides){
      const {x,y,z}=joints['shoe'+s].position;
      const w=limit(1-(y-ankle+mid-floor(x,z))/.084);
      shade.patch(floor,mid,x+.113,z,.128,.063,198*w);
      shade.patch(floor,mid,x-.033,z,.077,.056,154*w);
      shade.patch(floor,mid,0,s*track,.219,.103,184);
    }
    shade.finish();
  }
  return (now,pos,hour)=>{
    const dt=prev==null?0:max(0,min(.125,(now-prev)*.001));
    prev=now;
    const game=globalThis.__game;
    hour??=game?.clockH?.()??12;
    const sky=game?.weather?.mode;
    mesh.visible=false;
    if(!pos||hour<7||hour>=18||sky==='storm'||sky==='snow'||sky==='rain')return;
    const quiet=reduced?.matches,travel=quiet?home:dist;
    wx=originX+c*travel;wz=originZ+s*travel;
    const px=pos.x-wx,pz=pos.z-wz,front=px*c+pz*s,side=pz*c-px*s;
    const range=hypot(px,pz);
    if(!quiet){
      clock+=dt;wait=max(0,wait-dt);
      if(front<-.97||front>4.097||abs(side)>1.069)stop=undefined;
      else if(stop==null){
        const step=stride*.5;
        stop=front<3.14||speed<.03?dist:Math.ceil((dist+.018)/step)*step;
      }
      const target=wait>0?0:stop==null?1.067:min(1.067,sqrt(4.6*max(0,stop-dist)));
      speed+=max(-2.4*dt,min(1.14*dt,target-speed));
      dist+=speed*dt;
      if(stop!=null&&dist>=stop){dist=stop;speed=0;}
      // If someone steps into the shafts' path mid-stride, put the
      // raised foot down without letting the load slide into them.
      moving=limit(moving+dt*(speed>.01?6:-4.5));
      if(dist>length){dist=speed=moving=0;stop=undefined;wait=14;}
    }
    const alpha=limit(min(travel/5.7,(length-travel)/5.7,(114-range)/19));
    if(!alpha)return;
    left=road(0,-track);right=road(0,track);
    frontLeft=road(2.432,-track);frontRight=road(2.432,track);
    if(!Number.isFinite(left+right+frontLeft+frontRight))return;
    const mid=pose(floor,travel,quiet?0:clock,quiet?0:moving);
    if(mid==null)return;
    mesh.position.set(wx,mid,wz);
    mesh.material.opacity=alpha;
    mesh.visible=true;
    mesh.castShadow=range<62;
    contactsAt(mid,alpha*limit((52-range)/13));
  };
}

export function createScenery({T,scene,sites:[site],collider}){
  const view=pavement({T,scene,sites:[{...site,collider}]},model,animate);
  return {ready:view.ready,dispose:view.dispose,frame(ms,pos,hour){
    view.frame(ms,pos,hour);
  }};
}
