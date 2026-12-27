// Three local vendors and two shoppers. Distances are in metres from
// the centre of the entrance, in the same frame as the sloping paving.
import {workshop} from './north-display-kit.js';
import {rings,arm} from './north-arm-poses.js';
import {rod} from './north-moorings.js';

const {PI,sin,cos,abs}=Math;
const ink=0x252224,navy=0x344254,slate=0x606e7c,silver=0xb7bdc3;
const white=0xf3f0df,blue=0x306080,leaf=0x819157,linen=0xe2d2aa;
const ochre=0xc67f2b,straw=0xe2b45f,ribbon=0xb82935,rust=0xae5036;
const black=0x2b2523,brown=0x42322c,rose=0xc77085,aqua=0x4dacc2;
const cloth=[340,136,164,48],wood=[203,92,145,29];
const sides=[-1,1];
const people=[
  // x, z, direction, shirt, trousers, apron or jacket, skin, hair
  [-4.431,3.489,1,rose,navy,aqua,0xedb387,black],
  [4.428,-1.598,-1,white,slate,white,0xe4aa7d,brown],
  [5.511,3.973,1,0x91b8b7,slate,0x6384a6,0xeab589,black],
  [-3.047,3.673,-1,0x939a70,0x545969,leaf,0xd59a6d,0x312f2d],
  [3.048,-2.046,1,0x99533d,navy,0xad6940,0xd79b72,brown]
];

function face(kit,i,x,y,skin,hair){
  const {box}=kit;
  rings(kit,[[x-.056,y-.108,0,.081,.071],[x-.041,y-.019,0,.063,.068,skin],
    [x+.018,y-.014,0,.071,.064,skin],[x+.024,y+.052,0,.112,.094,skin],
    [x+.014,y+.13,0,.12,.111,skin],[x-.006,y+.169,0,.122,.109,hair],
    [x-.028,y+.215,0,.106,.096,hair],[x-.037,y+.242,0,.064,.072,hair]],10);
  for(const k of sides){
    box(x-.001,y+.071,k*.097,.044,.059,.019,skin);
    // Curve the eyes around the cheek to keep
    // the gaze visible in the shade of the canopy.
    const h=.085+(i===1? .001:i===3?-.003:0);
    const eye=(w,d,u=0)=>[x+.143-.374*w+u,y+h+d,k*w];
    const tint=i===3?0xe8bc9a:0xffe1be;
    kit.face(eye(.022,0),eye(.043,.009),eye(.065,.002),null,tint);
    kit.face(eye(.022,0),eye(.043,-.006),eye(.065,.002),null,tint);
    kit.face(eye(.036,.007,.002),eye(.051,.007,.002),
      eye(.049,-.005,.002),eye(.037,-.005,.002),ink);
    kit.face(eye(.044,.005,.003),eye(.048,.003,.003),eye(.046,-.001,.003),null,white);
    rod(kit,eye(.02,.023,-.003),eye(.049,.027,-.003),.0039,hair);
    rod(kit,eye(.049,.027,-.003),eye(.069,.021,-.003),.0031,hair);
    const tip=[x+.153,y+.057,0],base=[x+.132,y+.049,.015*k];
    kit.face([x+.135,y+.092,0],base,tip,null,skin);
    kit.face([x+.131,y+.044,0],base,tip,null,i===3?0xa9684d:0xc28260);
    rod(kit,[x+.12,y+.026,0],[x+.113,y+(i===3? .027:.031),k*.022],.0037,i===3?brown:0x8f4039);
    box(x-.002,y+.136,k*.103,.092,.052,.021,hair);
  }
  if(i!==3){
    rings(kit,[[x-.126,y-.02,0,.049,.066],[x-.123,y+.064,0,.061,.102,hair],
      [x-.085,y+.163,0,.088,.119,hair],[x-.062,y+.201,0,.082,.083,hair]],8);
  }
  if(i===1){
    // Pleated food counter cap. The pale skirt follows the hairline.
    rings(kit,[[x-.026,y+.149,0,.156,.134],[x-.026,y+.182,0,.161,.152,linen],
      [x-.061,y+.259,0,.171,.151,white],[x-.052,y+.294,0,.122,.112,white]],14);
    for(let j=0;j<22;j++){
      const a=j*PI/11;
      box(x-.034+.159*cos(a),y+.157+.008*sin(3*a),.144*sin(a),.029,.041,.031,white);
    }
  }else if(i===3){
    rings(kit,[[x,y+.139,0,.129,.113],[x-.012,y+.181,0,.152,.119,slate],
      [x-.029,y+.257,0,.129,.117,slate],[x-.047,y+.27,0,.065,.061,navy]],9);
    box(x+.14,y+.143,0,.137,.018,.209,navy);
    box(x+.14,y+.152,0,.135,.008,.21,slate);
    box(x+.128,y+.188,0,.012,.037,.05,navy);
  }else if(i===4){
    rings(kit,[[x-.151,y+.026,0,.053,.047],[x-.179,y+.103,0,.07,.079,hair],
      [x-.161,y+.157,0,.048,.046,hair]],7);
    box(x-.151,y+.098,0,.05,.084,.141,rust);
  }else{
    // A raised fringe and short rolls at the temples.
    for(let j=0;j<5;j++){
      const v=(j-2)*.043;
      const u=x+.054-abs(v)*.491;
      rings(kit,[[u,y+.134,v,.032,.024],[u,y+.179,v,.076,.046,hair],
        [u-.033,y+.211+.019*cos(j),v,.072,.052,hair],
        [u-.059,y+.244,v,.041,.02,hair]],6);
    }
  }
}

function suit(kit,i,x,y){
  const {box}=kit;
  const [,,,shirt,pants,apron,skin,hair]=people[i],tall=i===3;
  for(const k of sides){
    const a=.077*k,v=.116*k;
    rings(kit,[[a+.058,.003,v,.14,.064],[a+.063,.037,v,.141,.071,black],
      [a+.057,.087,v,.132,.066,tall?brown:ink],[a+.016,.137,v,.077,.068,black]],7);
    rings(kit,[[a,.083,v,.081,.074],[a+.006,.171,v,.091,.076,pants],
      [a+.021,.441,v,.089,.078,pants],[a*.61+.043,.552,v,.091,.079,pants],
      [a*.422,.743,v*.851,.109,.099,pants],[0,.868,v*.76,.119,.101,pants]],8);
  }
  rings(kit,[[0,.816,0,.141,.159],[-.021,.866,0,.156,.198,pants],
    [-.016,.913,0,.162,.203,shirt],[.033,1.028,0,.132,.171,shirt],
    [x,y-.093,0,.158,.199,shirt],[x,y,0,.134,.213,shirt],
    [x+.013,y+.064,0,.089,.136,shirt]],9);
  // Flat white collars, coloured piping and a small identification card.
  for(const k of sides){
    const tip=[x+.137,y-.083,k*.042];
    const col=i===1?blue:i===3?slate:linen;
    kit.face([x-.044,y+.067,k*.101],[x+.085,y+.024,k*.136],tip,null,col);
    kit.face([x+.089,y+.024,k*.139],[x+.119,y-.036,k*.132],tip,null,col);
  }
  if(i<3){
    const p=(k,u,h,w)=>[u,h,k*w];
    for(const k of sides){
      rod(kit,[x+.066,y+.051,k*.116],[x+.151,y-.116,k*.117],.021,apron);
      rod(kit,[-.124,.954,k*.139],[.167,.956,k*.127],.012,apron);
    }
    const hem=[[x+.157,y-.106,.138],[.211,1.092,.124],[.183,.95,.161],
      [.153,.731,.203],[.187,.597,.204]];
    for(let j=1;j<hem.length;j++){
      const a=hem[j-1],b=hem[j];
      kit.face(p(1,...b),p(-1,...b),p(-1,...a),p(1,...a),apron,null,.86);
    }
    box(.197,.783,0,.024,.082,.189,i===1?linen:navy);
    box(.202,.832,0,.025,.017,.201,apron);
    for(const k of sides){
      rod(kit,[.195,.745,.097*k],[.207,.826,.097*k],.004,linen);
      rod(kit,[.178,.639,0],[.179,.637,.189*k],.005,linen);
      rod(kit,[.184,.657,0],[.184,.656,.19*k],.003,i===1?blue:navy);
    }
    box(x+.182,y-.157,.084,.019,.094,.057,white);
    box(x+.192,y-.136,.084,.012,.029,.031,blue);
  }else{
    for(let k=-1;k<=1;k++){
      const u=x*.557+.119+(k<0?-.012:.015);
      box(u,1.084+k*.096,0,.019,.018,.019,linen);
    }
    for(const k of sides)box(.129,.949,.161*k,.081,.088,.048,apron);
  }
  face(kit,i,x+.094,y+.112,skin,hair);
}

function basket(kit,handle){
  const [x,y,z]=handle;
  rings(kit,[[x,y-.497,z,.161,.106],
    [x,y-.455,z,.181,.128,straw],[x,y-.291,z,.214,.141,ochre],
    [x,y-.27,z,.221,.148,straw],[x,y-.279,z,.193,.128,linen],
    [x,y-.349,z,.167,.096,brown]],11);
  for(const k of sides){
    for(let j=-2;j<=2;j++){
      const a=.061*j,d=.137-.026*abs(j);
      rod(kit,[x+.84*a,y-.471,z+d*k*.813],[x+a,y-.296,z+d*k],.008,straw);
    }
    rod(kit,[x+k*.196,y-.269,z],[x+k*.139,y-.045,z],.014,ochre);
    rod(kit,[x+k*.139,y-.045,z],handle,.014,straw);
  }
  for(let j=-1;j<=1;j++){
    const u=x+.101*j;
    rings(kit,[[u,y-.374,z,.069,.062],[u,y-.296,z,.074,.071,leaf],
      [u,y-.217+.017*j,z,.035,.038,0x85a34b]],6);
  }
}

function bag(kit,grip){
  const {box}=kit;
  const [u,h,v]=grip;
  box(u,h-.382,v,.342,.309,.167,0x833736,cloth);
  for(const k of sides){
    const x=u+.142*k;
    box(x,h-.389,v,.026,.312,.172,brown);
    rod(kit,[x,h-.249,v],grip,.01,black);
  }
  box(u,h-.52,v,.361,.046,.173,brown);
  box(u,h-.232,v,.344,.037,.176,brown);
  box(u,h-.264,v+.089,.063,.048,.018,straw);
}

function swatch(kit,l,r){
  // Fold the end of a bolt over both hands. The bottom edge falls
  // clear of the counter and the rest of the cloth on display.
  const [u,v,w,h]=cloth;
  function point(i,j){
    const t=i/8,a=i*PI*.75;
    return [l[0]+(r[0]-l[0])*t+.012+.034*cos(a)-.034*j,
      l[1]+(r[1]-l[1])*t-.034*sin(t*PI)-j*.132,
      l[2]+(r[2]-l[2])*t+.013*j];
  }
  for(let j=0;j<3;j++)for(let k=0;k<8;k++){
    const tex=[u+k*w/8,v+j*h/3,w/8,h/3];
    kit.face(point(k,j+1),point(k+1,j+1),point(k+1,j),point(k,j),linen,tex);
  }
}

// Two short movements. A hand carries an apple towards the tray of
// the scale. The bread seller turns a pair of tongs over a basin.
function tend(kit,i,h,t){
  const {box}=kit,shirt=people[i][3],skin=people[i][6];
  const x=i===3? .079:i===4? .042:.117+.036*t;
  const y=(i===3?1.39:i===4?1.291:1.314)-t*.027;
  suit(kit,i,x,y);
  let l,r;
  if(i===0){
    const u=.454+t*.116,z=-.162-.032*t;
    l=[u,h+.724-.04*t,z];
    r=[.386,h+.177,.228];
    const p=u+.083,b=h+.638-.032*t;
    rings(kit,[[p,b,z,.042,.043],[p,b+.041,z,.071,.067,ribbon],
      [p,b+.112,z,.068,.064,ribbon],[p,b+.14,z,.034,.037,rust]],9);
    box(p,b+.15,z,.013,.037,.012,brown);
  }else if(i===1){
    l=[.369+t*.083,h+.451-.079*t,-.191];
    r=[.356,h+.18,.226];
    for(const k of sides){
      const p=[.679+t*.026,h+.392-.058*t,-.226+k*(.058-.031*t)];
      rod(kit,l,p,.009,silver);
      box(...p,.051,.034,.012,silver);
    }
  }else if(i===2){
    l=[.271,1.321,-.232];r=[.307,1.198,.196];
    swatch(kit,l,r);
  }else if(i===3){
    l=[.18,.889,-.331];r=[.503,1.236,.102];
    basket(kit,l);
    box(r[0]+.047,r[1]+.014,r[2],.116,.016,.066,linen);
    box(r[0]+.059,r[1]+.028,r[2],.093,.015,.058,leaf);
  }else{
    l=[.294,1.172,-.193];r=[.118,.862,.322];
    bag(kit,r);
  }
  arm(kit,[x,y-.021,-.189],l,-1,shirt,skin);
  arm(kit,[x,y-.024,.189],r,1,shirt,skin);
}

export function* marketDay(T,site,ground,block,blank){
  const {angle}=site,c=cos(angle*PI/180),s=sin(angle*PI/180);
  function figure(kit,i,t){
    const [u,v,k]=people[i];
    const h=ground(u,v);
    kit.place(c*u-s*v,h,c*v+s*u,k>0?angle:angle+180);
    const y=i===0?ground(-3.773,3.7365):ground(3.773,-1.7565);
    tend(kit,i,y+.82-h,t);
  }
  const still=workshop(T,192,blank);
  for(let i=2;i<people.length;i++){
    figure(still,i,0);
    yield;
  }
  for(const [u,v]of people)block(u,v,.266,.389,1.687);
  function pose(a,b){
    const kit=workshop(T,192,blank);
    figure(kit,0,a);figure(kit,1,b);
    return kit.finish();
  }
  const moving=pose(0,0);
  moving.morphTargetsRelative=true;
  moving.morphAttributes.position=[];
  for(const [a,b] of [[1,0],[0,1]]){
    yield;
    const g=pose(a,b),p=g.attributes.position;
    const base=moving.attributes.position;
    for(let j=0;j<p.array.length;j++)p.array[j]-=base.array[j];
    moving.morphAttributes.position.push(p);
    g.dispose();
  }
  moving.computeBoundingBox();moving.computeBoundingSphere();
  return [still.finish(),moving];
}
