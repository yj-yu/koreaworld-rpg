// Kosan Fruit Farm. The worker reaches for the low spur over the lane
// in the second eastern row. See docs/NORTH_PHOTOS.md#kosan-picking.
import { workshop, footprint, plotHeight } from './north-display-kit.js';
import { rod } from './north-moorings.js';
import { rings } from './north-arm-poses.js';
import { skinned, reach, features, heels, pavement, contacts } from './north-pedestrian.js';

const {PI,cos,sin,floor,min,max}=Math,tau=2*PI;
const sides=[-1,1],origin=[14.437,14.542];
const rose=0xe593ac,blush=0xf3b8ca,shadow=0xb35e7a,piping=0x7b3d57;
const hair=0x241f24,skin=0xe9ac82,palm=0xc48762,white=0xffede5;
const cane=0xca9350,ochre=0xca872c,rope=0xe7b76d,straw=0xf7da9e;
const black=0x29242f,navy=0x354154;
const upper=.324,fore=.307;
const left=[.063,1.331,-.177],right=[.041,1.329,.174];
const shoe1=[.117,0,-.123],shoe2=[-.132,0,.131];
const crop=[.5658,1.8312,-.2541];

function* paint(T){
  const rgba=new Uint8Array(512*128*4).fill(255);
  let seed=2106;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>8)/16777216;
  for(let j=0;j<128;j++){
    for(let i=0;i<422;i++){
      let r,g,b;
      const n=random()-.5;
      if(i<132){
        // Alternate each cane in front of and behind the upright.
        const p=i+1.48*sin(j*.18),q=j+.95*sin(i*.3);
        const a=cos((p-4)*PI/8),bump=cos((q-4)*tau/9.9);
        const f=a*(floor((q-4)/10)%2?1:-1);
        const m=195+n*22+29*f-18*bump+9*cos(q*1.896);
        r=m+22;g=m-5;b=m-31;
        if(bump>.792){r*=.644;g*=.571;b*=.416;}
      }else if(i<310){
        const m=221+16*n+sin((i+j)*PI/2)*9+cos(j*PI/6)*19;
        r=m+9;g=m+3;b=m;
      }else{
        const m=235+25*n+8*sin((j-i)*PI*.5);
        r=m+6;g=m;b=m;
      }
      const p=4*((127-j)*512+i);
      rgba[p]=min(255,r);rgba[p+1]=min(255,g);rgba[p+2]=min(255,b);
    }
    if(j%16===15)yield;
  }
  const map=new T.DataTexture(rgba,512,128);
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

function line(k,points,width,tone){
  for(let i=1;i<points.length;i++)rod(k,points[i-1],points[i],width,tone);
}

function oval(k,x,y,z,w,h,d,c,n=9){
  rings(k,[[x,y-h,z,w*.236,d*.236],[x,y-.534*h,z,.852*w,d*.856,c],
    [x,y,z,w,d,c],[x,y+.621*h,z,.744*w,d*.789,c],
    [x,y+h,z,.24*w,.258*d,c]],n);
}

function suit(k){
  for(const s of sides){
    const foot=s<0?shoe1:shoe2,[x,,z]=foot;
    heels(k,foot);
    const p=.425*x+.048;
    rings(k,[
      [x,.081,z,.049,.044],[x,.177,z,.052,.048,black],
      [x-.007,.163,z,.075,.071,navy],[x,.187,z,.077,.072,navy],
      [x+.006,.208,z,.071,.066,0x30384b],[p-.014,.402,s*.113,.075,.073,navy],
      [p,.468,s*.111,.076,.072,navy],[p-.012,.492,s*.111,.074,.069,0x293447],
      [p-.009,.516,.11*s,.078,.076,navy],[.089*x,.731,.084*s,.098,.084,navy],
      [-.014,.827,.074*s,.084,.078,navy]
    ],12);
    line(k,[[x,.177,z+s*.071],[p,.464,.183*s],[.089*x,.732,.168*s]],.0026,0x2c3041);
  }
  const rows=[
    [-.015,.757,0,.149,.209],[-.014,.771,0,.151,.21,shadow],
    [-.021,.855,0,.148,.197,rose],[-.006,.96,0,.123,.164,rose],
    [.013,1.019,0,.107,.15,rose],[.028,1.093,0,.105,.151,rose],
    [.046,1.199,0,.12,.162,rose],[.046,1.252,0,.117,.162,rose],
    [.039,1.306,0,.103,.182,rose],[.044,1.352,0,.081,.17,blush],
    [.044,1.387,0,.069,.092,rose]
  ];
  rings(k,rows,22);
  const seam=rows.slice(1).map(([x,y,,w])=>[x+w+.002,y,.004]);
  line(k,seam,.0027,piping);
  for(const i of [1,3,5,7,9]){
    const [x,y,z]=seam[i];
    oval(k,x+.003,y,z,.004,.0083,.0083,0x4e3541,6);
    k.box(x+.007,y+.003,z-.001,.0024,.003,.0046,0xf9e5cc);
  }
  // The centre facing wraps to the side at the bottom fastening.
  for(let j=1;j<seam.length;j++){
    const [x,y,z]=seam[j-1],[u,h,v]=seam[j];
    const d=.014-.003*j/9;
    k.face([x,y,z],[x-.0007,y,z-d],[u-.0007,h,v-d],[u,h,v],0xe08aa4);
    rod(k,[x-.0005,y,z-d],[u-.0005,h,v-d],.00085,0xffc9c2);
  }
  // Pointed patch pockets and folded flaps.
  for(const s of sides){
    const a=[.121,.995,.043*s],b=[.083,.992,.128*s];
    const p=[.092,.928,.132*s],q=[.13,.932,.051*s],tip=[.128,.877,.092*s];
    k.face(a,b,p,q,0xda829e);
    k.face(q,p,tip,null,0xe497a9);
    k.face([.129,.965,.048*s],[.089,.959,.128*s],b,a,blush);
    line(k,[a,b],.0027,0xb26684);
    line(k,[q,tip,p],.0017,0xb76580);
    line(k,[[.129,.966,.048*s],[.09,.961,.129*s]],.00122,0xfec2c0);
  }
  rings(k,[[.044,1.346,0,.066,.063],[.054,1.431,0,.048,.048,palm],
    [.076,1.496,0,.054,.047,skin]],12);
  rings(k,[[.045,1.369,0,.075,.073],[.049,1.401,0,.067,.067,shadow],
    [.049,1.405,0,.069,.069,piping],[.049,1.409,0,.066,.066,white]],16);
  for(const s of sides){
    k.face([.116,1.39,.008*s],[.12,1.326,.074*s],[.076,1.375,.073*s],null,blush);
  }
}

function sleeve(k,l,cuff){
  const r=cuff? .061:.073;
  const tiers=cuff?[
    [-l-.003,.38,piping],[-l-.004,.63,rose],[-l+.008,.684,shadow],[-l+.013,.689,piping],
    [-l+.068,.705,blush],[-l+.071,.721,shadow],[-l+.091,.826,rose],
    [-.126,.921,rose],[-.073,.862,0xdb85a3],[-.061,.975,rose],
    [-.006,.936,rose],[.024,.743,rose],[.051,.381,blush]
  ]:[
    [-l-.046,.073,rose],[-l-.044,.412,rose],[-l-.02,.713,rose],[-l+.009,.795,rose],
    [-l+.046,.834,rose],[-l+.062,.773,shadow],[-l+.077,.858,rose],
    [-.097,.979,rose],[-.048,1.078,rose],[.019,1.03,rose],
    [.053,.856,blush],[.068,.533,blush],[.073,.226,rose]
  ];
  rings(k,tiers.map(([y,m,c])=>[0,y,0,r*m,r*m*.987,c]),12);
  if(cuff){
    oval(k,.041,-l+.035,0,.004,.006,.006,0x643844,7);
    for(let i=0;i<12;i++){
      const p=(a,y)=>[.0445*cos(a*PI/6),y,.044*sin(a*PI/6)];
      rod(k,p(i,-l+.059),p(i+.7,-l+.059),.00088,0xffead2);
    }
  }
}

function hat(k){
  const x=.073;
  features(k,x,hair,skin,palm);
  rings(k,[[x-.052,1.425,0,.044,.053],[x-.054,1.47,0,.059,.08,hair],
    [x-.037,1.532,0,.077,.091,hair],[x-.012,1.586,0,.094,.087,hair],
    [x-.016,1.639,0,.075,.072,hair]],16);
  oval(k,x-.136,1.489,0,.049,.057,.052,0x2d2425,12);
  for(const s of sides){
    line(k,[[x+.053,1.578,.067*s],[x+.01,1.555,.082*s],[x,1.515,.084*s]],.007,hair);
    line(k,[[x+.02,1.571,.077*s],[x-.058,1.531,.085*s],[x-.114,1.508,.056*s]],.0032,0x4b3430);
  }
  // A sun hat with a pale, close-woven crown and a scalloped pink brim.
  const crown=[
    [1.573,.115,.109],[1.626,.109,.103,0xffebca],[1.659,.094,.089,white],
    [1.684,.068,.062,0xffeed6],[1.692,.032,.03,white]
  ];
  rings(k,crown.map(([y,w,d,c])=>[x-.014,y,0,w,d,c]),26);
  const pink=0xe94184,magenta=0xb4115b,binding=0xf4759c;
  rings(k,[[x-.014,1.581,0,.118,.112],[x-.014,1.604,0,.116,.11,pink],
    [x-.014,1.607,0,.116,.11,binding]],26);
  // Two rows of stitching run around the band on the crown.
  for(let i=0;i<37;i++){
    for(const y of [1.586,1.601]){
      const p=t=>[x-.014+.1181*cos(t*tau/37),y,.112*sin(t*tau/37)];
      rod(k,p(i),p(i+.61),.00087,0xfec8be);
    }
  }
  const n=32,art=[144,9,152,105];
  function at(i,q,under=0){
    const a=tau*i/n,f=cos(a);
    const h=.026*f+.009*cos(4*a+.74)+.006*sin(7*a)-.021;
    const r=.11+(.108+.008*f)*q;
    return [x-.014+r*f,1.584+q*h-.013*q*(1-q)-.005*under,(r-.005)*sin(a)];
  }
  for(let i=0;i<n;i++){
    for(const side of [0,1]){
      for(let j=0;j<3;j++){
        const r=[0,.446,.918,1],a=r[j],b=r[j+1];
        const tone=j===2?binding:side?magenta:pink;
        const p=at(i,a,side),q=at(i,b,side),u=at(i+1,b,side),v=at(i+1,a,side);
        const [a0,b0,c0,d0]=side?[p,q,u,v]:[v,u,q,p];
        k.face(a0,b0,c0,null,tone,art,.941);
        k.face(a0,c0,d0,null,tone,art,.941);
      }
    }
    k.face(at(i,1,1),at(i+1,1,1),at(i+1,1),at(i,1),binding);
    if(i%2===0)line(k,[at(i,0),at(i,.446),at(i,.918)],.0017,0xf980b1);
  }
  oval(k,x-.095,1.6,.081,.017,.015,.019,binding,8);
  for(const s of sides){
    const p=[x-.095,1.601,.084],u=[p[0]+.033*s,p[1],p[2]+s*.029];
    const top=[u[0],u[1]+.02,u[2]],end=[u[0]-.007,u[1],u[2]+.005];
    k.face(p,top,end,null,0xe64985);
    k.face(p,end,[u[0],u[1]-.017,u[2]],null,0xf080a1);
  }
}

// The dip either side of the stem catches a second rim of light.
function apple(k,x,y,z,r,c,stem=false){
  const n=stem?19:13;
  const tiers=[[-.84,.228],[-.707,.654],[-.262,.937],[.218,1],[.595,.851],[.827,.548],[.854,.292],[.632,.073]];
  const p=(i,j)=>{
    const a=-tau*i/n,[h,w]=tiers[j],t=cos(5*a);
    const s=r*w*(1+.035*t);
    return [x+cos(a)*s,y+r*(h+.059*h*t),z+sin(a)*s];
  };
  for(let i=0;i<n;i++){
    for(let j=0;j<tiers.length-1;j++){
      const tone=j<2?0xb6231e:j>4?0xee743b:i%7===1?0xee4930:c;
      const a=p(i,j),b=p(i+1,j),u=p(i+1,j+1),v=p(i,j+1);
      k.face(a,b,u,null,tone,null,.924);
      k.face(u,v,a,null,tone);
    }
    k.face([x,y-r*.724,z],p(i+1,0),p(i,0),null,0x8f281b);
  }
  rod(k,[x,y+r*.644,z],[x+r*.134,y+1.179*r,z-r*.147],.0024,0x623d23);
  if(stem){
    const from=[x+r*.134,y+1.179*r,z-r*.147];
    line(k,[from,[x+.128,y+.087,z-.042],[.7771,1.717,-.2758]],.0047,0x69442a);
    for(const s of sides){
      const end=[x+.033+s*.103,y+.093+s*.033,z+s*.039];
      const p=[x+.053+s*.044,y+.115+s*.026,z+s*.016];
      const a=[p[0],p[1]-.011,p[2]+.032],b=[p[0],p[1]+.004,p[2]-.037];
      k.face(from,a,p,null,0x97b14b);
      k.face(a,end,p,null,0x8d9a40);
      k.face(from,p,b,null,0x63863a);
      k.face(b,p,end,null,0x6c903a);
    }
  }
}

function basket(k){
  const x=.298,z=.328,n=24;
  const bands=[
    [.524,.132,.117],[.528,.151,.126,ochre],[.546,.153,.128,cane],
    [.556,.15,.126,0x8c5732],[.572,.161,.137,rope],
    [.779,.219,.165,0xffe7b9],[.787,.22,.17,0xa16533],
    [.792,.225,.174,0xe1a234],[.813,.225,.174,0xe6a937],
    [.82,.218,.168,0xf7cd64],[.809,.207,.154,0xe7ae45],
    [.766,.201,.143,0xb27849],[.754,.009,.008,0x825330]
  ];
  const at=(i,j)=>{
    const a=-i*tau/n,[y,w,h]=bands[j];
    return [x+w*cos(a),y,z+h*sin(a)];
  };
  for(let i=0;i<n;i++){
    for(let j=1;j<bands.length;j++){
      const art=j===5?[4+i%2*32,4,32,120]:null;
      k.face(at(i,j-1),at(i+1,j-1),at(i+1,j),at(i,j),bands[j][3],art,.878);
    }
    rod(k,at(i,4),at(i,5),.0022,i%3?cane:straw);
    rod(k,at(i,7),at(i,9),.0034,0xf7c658);
  }
  for(let i=0;i<n;i++)k.face([x,.524,z],at(i,0),at(i+1,0),null,0x935828);
  for(const [a,b,y,r,c] of [
    [-.117,-.044,.813,.049,0xc02b25],[.003,-.057,.803,.059,0xd93422],
    [.115,-.049,.818,.047,0xe24a22],[-.143,.047,.799,.042,0xe68927],
    [-.063,.05,.809,.046,0xd23224],[.049,.056,.814,.055,0xc72820],
    [.146,.039,.813,.046,0xe7a037],[.088,-.002,.883,.048,0xe44026],
    [-.051,-.006,.881,.051,0xd83a22]
  ])apple(k,x+a,y,z+b,r,c);

  // Both ends of the flat cotton sling fasten under the rim.
  const path=[
    [.088,.768,.338],[.079,.821,.334],[-.075,.973,.215],
    [-.092,1.274,.14],[-.023,1.375,.126],[.045,1.405,.132],
    [.116,1.347,.137],[.148,1.218,.211],[.228,1.015,.299],
    [.4,.88,.417],[.449,.817,.447],[.448,.764,.439]
  ];
  for(let i=1;i<path.length;i++){
    const point=(i,s,w)=>{
      const [a,y,b]=path[i],angle=i<2||i>=10? .71:0;
      return [a+w*s*sin(angle),y,b-w*s*cos(angle)];
    };
    const a=point(i-1,-1,.023),b=point(i-1,1,.023);
    const p=point(i,1,.023),q=point(i,-1,.023);
    k.face(a,b,p,null,0xe1af72,[324,5,78,113]);
    k.face(a,p,q,null,0xe1af72,[324,5,78,113]);
    rod(k,a,q,.0022,cane);rod(k,b,p,.0022,straw);
    if(i===7||i===8||i===9){
      rod(k,point(i-1,-1,.014),point(i,-1,.014),.0011,ochre);
      rod(k,point(i-1,1,.014),point(i,1,.014),.0011,ochre);
    }
  }
}

// A tapered finger follows the joints to the pad. Keep the tangent
// perpendicular to the cross section even when the finger curls up.
function digit(k,path,r,thumb=false){
  let prev;
  for(let j=0;j<path.length;j++){
    const [x,y,z]=path[j],a=path[max(0,j-1)],b=path[min(j+1,path.length-1)];
    const t=Math.atan2(b[1]-a[1],b[0]-a[0]);
    const w=r*(j===path.length-1? .469:1-j*.089);
    const row=[];
    for(let i=0;i<6;i++){
      const u=w*cos(i*PI/3);
      row.push([x-u*sin(t),y+u*cos(t),z+w*sin(i*PI/3)]);
    }
    const c=thumb||j%2?skin:0xe0a077;
    if(j)for(let i=0;i<6;i++){
      const f=(i+1)%6;
      k.face(prev[i],prev[f],row[f],null,c);
      k.face(prev[i],row[f],row[i],null,c);
    }
    prev=row;
  }
  for(let j=1;j<5;j++)k.face(prev[0],prev[j],prev[j+1],null,skin);
}

function hand(k,open){
  oval(k,.008,0,0,.04,.027,.026,skin);
  oval(k,.052,.009,0,.052,.025,.041,skin,12);
  if(open){
    oval(k,.085,.019,-.003,.031,.0136,.034,skin,9);
    for(let i=0;i<4;i++){
      const z=[-.031,-.011,.01,.028][i];
      const tip=[.143,.154,.152,.14][i];
      digit(k,[[.073,.017,z],[.104,.02,z*1.13],
        [tip-.021,.036,z*1.2],[tip,.061,z*1.19],
        [tip-.001,.08-.005*i,z*1.17]],.0091-i*.00055);
    }
    digit(k,[[.025,.013,-.018],[.04,.029,-.036],[.054,.047,-.058],
      [.067,.069,-.066],[.079,.09,-.066]],.014,true);
  }else{
    for(let i=0;i<4;i++){
      const y=.034-.017*i,x=.068-.005*i;
      digit(k,[[.049,y*.7,.006],[x+.016,y,.002],[x+.034,y-.004,-.018],
        [x+.027,y-.011,-.043],[x+.004,y-.014,-.052]],.0094-i*.00051);
    }
    digit(k,[[.043,.017,-.014],[.058,.032,-.039],
      [.071,.037,-.055],[.089,.031,-.061]],.015,true);
  }
}

function* model(T){
  const k=workshop(T,128,[479,73,0,0]),parts=[];
  const add=(name,p,local=true)=>{
    parts.push([name,p,k.count]);
    if(local)k.place(...p,0);else k.place(0,0,0,0);
  };
  add('worker',[0,0,0]);
  suit(k);
  yield;
  basket(k);
  yield;
  apple(k,...crop,.064,0xd43426,true);
  add('face',[.055,1.419,0],false);
  hat(k);
  yield;
  for(const s of sides){
    const p=s<0?left:right;
    add('shoulder'+s,p);
    sleeve(k,upper,false);
    add('elbow'+s,[0,-upper,0]);
    sleeve(k,fore,true);
    add('palm'+s,[0,-fore,0]);
    hand(k,s<0);
    yield;
  }
  const map=yield* paint(T);
  return skinned(T,k,parts,map,'KP Kosan apple picker',new T.Vector3(.19,1,0),1.33);
}

function animate(T,site,{mesh,joints,root}){
  const {x,y,z,angle,at,blocks,collider}=site;
  mesh.position.set(x,y,z);
  mesh.rotation.y=-angle*PI/180;
  mesh.updateMatrix();mesh.matrixAutoUpdate=false;
  const shade=contacts(T,mesh,3,'KP Kosan picker shadow');
  shade.begin(.81);
  for(const foot of [shoe1,shoe2])shade.patch(at,y,foot[0]+.055,foot[2],.186,.066,163);
  shade.patch(at,y,.104,.071,.424,.395,93);
  shade.finish();

  const aim=reach(T),reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const rightHand=joints.palm1;
  rightHand.position.set(.154,1.001,.337);
  aim(joints.shoulder1,joints.elbow1,rightHand.position,upper,fore,-1,-.56,.38);
  const grip=joints['palm-1'],head=joints.face;
  const ramp=(t,a,b)=>{
    const k=max(0,min(1,(t-a)/(b-a)));
    return k*k*(3-2*k);
  };
  let fixed=false;
  return (ms,pos,hour)=>{
    const weather=globalThis.__game?.weather?.mode;
    const show=hour>=7&&hour<18&&weather!=='rain'&&weather!=='snow'&&weather!=='storm';
    if(show!==mesh.visible){
      if(show&&pos&&blocks.some(b=>pos.x>b.x0-.43&&pos.x<b.x1+.43&&
        pos.z>b.z0-.43&&pos.z<b.z1+.43))return;
      mesh.visible=show;
      if(show)collider?.addExtra(blocks);
      else collider?.removeExtra(blocks);
    }
    if(!show)return;
    const still=!pos||(x-pos.x)**2+(z-pos.z)**2>35**2||reduced?.matches;
    if(still&&fixed)return;
    fixed=still;
    const t=still?4:ms*.001%8.8;
    const lift=ramp(t,.85,3.28)-ramp(t,5.53,8.21);
    const look=ramp(t,.16,2.33)-ramp(t,5.31,7.87);
    const turn=ramp(t,3.34,4.15)-ramp(t,4.37,5.42);
    const arc=lift*(1-lift);
    // Support the fruit from below, inspect it and return the hand to
    // the basket. The apple stays on the spur throughout the gesture.
    grip.position.set(.197+.28*lift+.51*arc,1.045+.698*lift,-.051-.203*lift-.486*arc);
    grip.rotation.set(-.019*turn,-.289*(1-lift),-.689*(1-lift));
    aim(joints['shoulder-1'],joints['elbow-1'],grip.position,upper,fore,-.68,-.89,-1);
    head.rotation.set(.069*turn,.114+.401*look-.027*turn,-.441+.948*look,'YZX');
    root.updateMatrixWorld(true);
  };
}

export function createScenery({T,scene,sites:[site],terrain,collider}){
  const a=site.angle*PI/180,c=cos(a),s=sin(a),[u,v]=origin;
  const x=site.x+c*u-s*v,z=site.z+s*u+c*v;
  const tx=floor(x/1000),tz=floor(z/1000);
  const blocks=[];
  let view,stopped=false;
  const ready=terrain(tx,tz).then(tile=>{
    if(stopped)return;
    const h=plotHeight(tx,tz,tile);
    const y=h(x,z);
    const at=(u,v)=>h(x+c*u-s*v,z+s*u+c*v);
    const person={x,y,z,angle:site.angle,at,blocks,collider};
    blocks.push(footprint(person,.219,-.203,.222,1.75),
      footprint({x:x+c*.298-s*.328,z:z+c*.328+s*.298,y,angle:site.angle},.219,-.159,.162,.932));
    view=pavement({T,scene,sites:[person]},model,animate);
    return view.ready;
  });
  return {ready,watch(hour,pos,ms=performance.now()){
    view?.frame(ms,pos,hour??globalThis.__game?.clockH?.()??12);
  },dispose(){
    if(stopped)return;
    stopped=true;
    collider?.removeExtra(blocks);
    view?.dispose();
    view=null;
  }};
}
