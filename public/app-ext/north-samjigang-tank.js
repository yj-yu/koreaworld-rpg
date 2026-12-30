// The low blue liner, dark fish and orange totes follow the farm
// photograph. The planks, hose and staged net are estimates.
import {rod} from './north-moorings.js';
import {series,water,swirl,foil,crate,seine,earth} from './north-samjigang-paint.js';

const {sin,cos,PI}=Math;
const tau=PI*2,ash=0xbda47c,slate=0x424849,iron=0x858681;
const blue=0x2978be,light=0x57a8e5,lap=0x1c5284;
export const tank=[3.82,-22.81];
const level=.701;
const [x,z]=tank;

function drum(kit,y){
  const n=32;
  function loop(h,r,slack=0){
    return Array.from({length:n},(_,j)=>{
      const a=-j*tau/n,w=r+slack*sin(j*3.17);
      return [w*cos(a),h+slack*cos(j*1.766),w*sin(a)];
    });
  }
  const wall=[loop(-.097,1.47),loop(.018,1.554),loop(.292,1.593,.019),
    loop(.704,1.581,.013),loop(.776,1.612),loop(.826,1.588),
    loop(.842,1.554),loop(.826,1.513),loop(.751,1.511),loop(.19,1.437),
    loop(.104,1.411)];
  const colors=[lap,0xd6d8e6,0xedfafb,lap,blue,light,blue,blue,lap,0x174374];
  kit.place(x,y,z,0);
  for(let j=0;j<n;j++){
    const k=(j+1)%n;
    const print=[foil[0]+(j%4)*foil[2]/4,foil[1],foil[2]/4,foil[3]];
    for(let i=0;i<wall.length-1;i++){
      const a=wall[i],b=wall[i+1];
      kit.face(a[j],a[k],b[k],b[j],colors[i],i===1||i===2?print:null,.813);
    }
    const row=wall.at(-1);
    kit.face([0,.104,0],row[j],row[k],null,0x274f72);
    if(j%2===0){
      const a=-j*tau/n,u=1.619*cos(a),v=1.619*sin(a);
      rod(kit,[u,-.081,v],[u,.788,v],.0182,iron);
      rod(kit,[u,.761,v],[u*.977,.803,v*.977],.024,slate);
    }
  }
}

export function boxOfFish({box,front},x,y,z){
  box(x,y+.151,z,.519,.302,.363,0xe46523,crate);
  for(const h of [.052,.289])box(x,y+h,z,.537,.037,.379,0xf47f2c);
  box(x,y+.314,z,.48,.019,.331,0xa94821);
  for(const k of [-1,1]){
    box(x+k*.253,y+.323,z,.025,.034,.365,0xfa913a);
    box(x,y+.32,z+k*.175,.483,.039,.026,0xfa913a);
  }
  front(x,y+.245,z+.185,.165,.041,0x392c22);
}

// A mesh hanging on two stakes. The top line sags between the floats,
// the lower line has been gathered up loosely from the ground.
function screen(kit){
  for(const u of [-1.6,1.6]){
    kit.box(u,.597,0,.073,1.274,.073,0x9a8158);
    kit.box(u,1.078,0,.078,.079,.078,0xc0b692);
  }
  const hi=t=>[1.596*t,.815+.248*t*t,.09*(1-t*t)];
  const lo=t=>[1.569*t,.115+.169*t*t+.061*cos(8*t),.18+.161*sin(5*t)];
  for(let i=0;i<16;i++){
    const a=2*i/16-1,b=a+.125,p=hi(a),q=hi(b);
    const u=lo(a),v=lo(b);
    kit.face(u,v,q,p,0x657575,[seine[0]+(i%4)*28,seine[1],28,47]);
    rod(kit,p,q,.012,0xc26639);rod(kit,u,v,.009,slate);
    if(i%2)kit.barrel(p[0],p[2],[[p[1]-.05,.026,0xd96630],[p[1],.057,0xf47533],
      [p[1]+.057,.031]],6);
  }
}

function inlet(kit){
  // Cased intake, narrow return hose and a plank chute to the bed.
  kit.box(0,.093,0,.751,.171,.541,0x6b7165);
  kit.box(.067,.351,.028,.493,.392,.371,0x3c837d);
  kit.box(.059,.611,.03,.541,.145,.422,0x954535);
  kit.barrel(.17,.054,[[.679,.072,slate],[.724,.068]],8);
  for(let i=0;i<5;i++)kit.box(.096,.271+i*.047,.221,.334,.023,.038,slate);
  for(const k of [-1,1]){
    kit.box(.443*k,.361,0,.05,.725,.052,slate);
    kit.box(.443*k,.704,0,.053,.047,.471,slate);
    kit.box(1.508,.408,k*.259,.119,.833,.073,ash);
    rod(kit,[.993,.741,k*.278],[2.553,.389,k*.278],.061,ash);
  }
  rod(kit,[-.444,.711,.215],[.442,.711,.215],.024,slate);
  for(let j=0;j<4;j++){
    const v=(j-1.5)*.129;
    rod(kit,[.941,.672,v],[2.58,.294,v],.0625,j%2?0xe5d9af:0xffeccc);
  }
  const pipe=[[.216,.432,0],[.589,.653,0],[.805,.797,0],[1.19,.799,0],[1.338,.755,0]];
  for(let i=1;i<pipe.length;i++)rod(kit,pipe[i-1],pipe[i],.047,0x3e5350);
}

// Contact marks in wet earth under the tank, storage bins and wheels.
// Sample the local grade on both edges of the mark.
export function mark(kit,ground,u,v,w,d,dark=.64){
  const n=13;
  const p=(i,f)=>{
    const a=tau*i/n,k=f*(1+.071*cos(a*7));
    const x=u+w*k*cos(a),z=v+d*k*sin(a);
    return [x,ground(x,z)+.086+.016*(1-f),z];
  };
  for(let i=0;i<n;i++){
    const a=p(i,.56),b=p(i+1,.56);
    kit.face(a,b,p(0,0),null,0x716858,earth);
    kit.face(a,b,p(i+1,1),p(i,1),0xd8d5bb,earth,dark);
  }
}

export function* basin(kit,ground,block){
  const y=ground(x,z)+.074;
  mark(kit,ground,x,z,1.922,1.981,.344);
  mark(kit,ground,10.746,-22.35,.716,.508);
  drum(kit,y);
  block(x,z,1.624,1.624,.919,0,16);
  yield;
  kit.place(7.533,ground(7.533,-19.595)+.064,-19.595,-6);
  screen(kit);
  block(7.533,-19.595,1.615,.127,1.295,-6);
  kit.place(10.746,ground(10.746,-22.35)+.064,-22.35,0);
  inlet(kit);
  block(10.746,-22.35,.458,.296,.808);
  block(12.48,-22.35,.848,.321,.789);
  yield;
  kit.place(0,0,0,0);
  const route=[[5.27,-21.963,.48],[5.882,-21.696,.141],[6.643,-21.488,.105],
    [7.748,-21.485,.1],[9.767,-21.707,.11],[10.064,-21.963,.15],[10.443,-22.35,.44]];
  let last;
  for(const [u,v,h]of route){
    const p=[u,ground(u,v)+h,v];
    if(last)rod(kit,last,p,.035,0x295559);
    last=p;
  }
  for(const [u,v,a,count]of [[5.815,-23.265,10,2],[6.015,-23.799,0,1],[3.175,-24.886,27,1]]){
    const y=ground(u,v)+.063;
    kit.place(0,0,0,0);
    mark(kit,ground,u,v,.44,.301);
    kit.place(u,y,v,a);
    for(let i=0;i<count;i++)boxOfFish(kit,0,i*.319,0);
    block(u,v,.269,.189,.072+.332*count,a);
  }
  kit.place(0,0,0,0);
}

// Each back curves through the waterline. Leave gaps so the scoop
// can dip into the tank. Use a flatter, wider profile at the head.
function fish(kit,dark,bend,marked){
  const profile=[[-.287,.043,.009,.028],[-.183,.021,.012,.007],
    [-.059,.062,.041,0],[.071,.073,.059,0],[.139,.059,.068,.009],
    [.213,.041,.054,.015],[.239,.019,.024,.018]];
  function p(i,j){
    const [u,h,r,t]=profile[i],a=j*tau/6;
    return [u,t+sin(a)*h,cos(a)*r+(i<3?bend*(2-i)*.5:0)];
  }
  for(let j=0;j<6;j++){
    for(let i=0;i<6;i++){
      const c=i===0?0x57584e:j===1?dark:j===2?0x717775:j>=3?0xc7b698:0x5d6569;
      kit.face(p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j),c,null,.773);
    }
    kit.face(p(6,j),[.248,.013,0],p(6,j+1),null,0x534e43);
  }
  for(const k of [-1,1]){
    const fin=[.104,.027,.046*k];
    kit.face(fin,[.081,.015,.103*k],[-.01,.017,.086*k],null,0x726e5a);
    if(marked){
      const root=[.221,.031,.042*k],tip=[.166,.047,.094*k];
      rod(kit,root,tip,.0038,0x484742);
      rod(kit,tip,[.083,.009,.14*k],.0031,0x383732);
      kit.box(.179,.056,.039*k,.012,.009,.011,0x211f1b);
    }
  }
  kit.face([-.154,.027,bend*.45],[.041,.105,.004],[.087,.046,0],null,0x56574e);
}

export function* pool(kit,ground){
  const y=ground(x,z)+.074+level;
  kit.place(x,y,z,0);
  for(let i=0;i<32;i++){
    const pt=a=>[1.511*cos(a),0,-1.511*sin(a)];
    kit.face([0,0,0],pt(tau*i/32),pt(tau*(i+1)/32),null,0xabc0cd,water);
  }
  kit.place(0,0,0,0);
}

export function* stock(kit,ground,groups){
  const y=ground(x,z)+.074+level;
  const rand=series(34413);
  for(let j=0;j<5;j++){
    groups.push(['shoal'+j,[x,y,z],kit.count]);
    const r=.143+j*.284,n=2+j*3;
    for(let i=0;i<n;i++){
      const a=tau*(i+.37*j+.128*rand())/n;
      const u=r*cos(a),v=r*sin(a);
      if((u-.465)**2+(v+.594)**2<.226)continue;
      const f=a*360/tau+(j%2?88:-94)+rand()*22;
      kit.place(x+u,y-.031+rand()*.046,z+v,f);
      fish(kit,[0x404141,0x4e575c,0x765b47,0x354347][(j+3*i)%4],rand()*.204-.102,j>=2);
      if((3*i+j)%5===1){
        kit.place(x+u,y+.009+j*.002,z+v,f);
        kit.face([-.368,0,.23],[.343,0,.23],[.343,0,-.23],[-.368,0,-.23],
          0xa7c3c3,swirl);
      }
    }
    yield;
  }
  kit.place(0,0,0,0);
}
