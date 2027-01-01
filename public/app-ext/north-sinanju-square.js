// Forecourt of Sinanju Chongnyon. All heights are relative to the
// foot of the flight. The diagonal edge follows the first track.
import {footprint,plotHeight,workshop} from './north-display-kit.js';
import {traveller} from './north-sinanju-traveller.js';
import {rod} from './north-moorings.js';
import {luggage} from './north-sinanju-luggage.js';
import {source} from './north-kimchaek-kit.js';

const {PI,cos,sin,abs,min,hypot,floor,ceil,round}=Math;
const sides=[-1,1],tau=2*PI,rad=PI/180;
const landing=1.02,step=.17,going=.396,lip=4.23,toe=lip+going*6;
const back=u=>-49.636+.03474*u,rim=u=>-37.432+.02991*u;
const elevation=u=>landing+min(0,u+88.38)*.00409;
const aprons=[
  [-88.38,-51.82,-4.23],[-51.82,-33.37,-.603],
  [-33.37,33.37,lip],[33.37,60.36,-2.11],[60.36,87.64,-2.093]
];
const stone=0xa3a194,cap=0xd7d5bd,concrete=0xbbbaaa,base=0x797d75;
const brick=0x793a31,dark=0x313b39,cream=0xe7e2cd,iron=0x535f5e;

function pathHeight(u,v){
  if(u< -206.53||u>87.64)return;
  if(u<=63.91&&v>=back(u)&&v<=rim(u))return elevation(u);
  if(u< -88.38||v<(u<=63.91?rim(u):-32.619))return;
  for(const [a,b,front] of aprons)if(u>=a&&u<=b&&v<=front)return landing;
  if(abs(u)<=4.352&&v<=toe&&v>lip)return landing-step*min(5,floor((v-lip)/going));
}

function* platform({kit:{face,box,front},wall}){
  const shades=[0xbbb9ac,0xb8b8aa,0xbfbdb1,0xbdbbae];
  // North of the last column the platform ends, alongside the offices.
  const slabs=[[-206.53,-88.38],[-88.38,63.91]];
  for(const [a,b] of slabs){
    const n=ceil((b-a)/5.42);
    for(let i=0;i<n;i++){
      const x=a+(b-a)*i/n,l=a+(b-a)*(i+1)/n;
      const y=elevation(x),t=elevation(l);
      const p=back(x),q=back(l);
      face([x,y,rim(x)],[l,t,rim(l)],[l,t,q],[x,y,p],shades[i%4]);
      face([l,-1.43,q],[x,-1.43,p],[x,y,p],[l,t,q],stone,null,.418);
      face([l,t-.27,q-.04],[x,y-.27,p-.04],[x,y,p-.04],[l,t,q-.04],cap);
      face([x,y+.012,p+.219],[l,t+.012,q+.219],[l,t+.012,q-.042],[x,y+.012,p-.042],cap);
      if(x< -88.38)face([x,-1.47,rim(x)],[l,-1.47,rim(l)],[l,t,rim(l)],[x,y,rim(x)],base,null,.443);
    }
  }
  for(const e of [-206.53,63.91]){
    const p=back(e),q=rim(e),t=elevation(e),l=e>0?q:p,r=e>0?p:q;
    face([e,-1.5,l],[e,-1.5,r],[e,t,r],[e,t,l],base);
  }
  yield;
  for(const [a,b,f] of aprons){
    const cuts=a<63.91&&b>63.91?[a,63.91,b]:[a,b];
    for(let i=1;i<cuts.length;i++){
      const u=cuts[i-1],v=cuts[i],p=u<63.91?rim(u):-32.619,q=u<63.91?rim(v):-32.619;
      face([u,landing,f],[v,landing,f],[v,landing,q],[u,landing,p],concrete);
      front((u+v)*.5,.133,f,v-u,1.774,base);
      if(u>=63.91)face([v,-.94,q],[u,-.94,p],[u,landing,p],[v,landing,q],concrete);
      for(const [x,k,z] of [[u,-1,p],[v,1,q]]){
        const l=k===1?f:z,r=k===1?z:f;
        face([x,-.821,l],[x,-.821,r],[x,landing,r],[x,landing,l],base);
      }
    }
  }
  for(let i=0;i<6;i++){
    const r=lip+i*going,f=r+going,t=landing-i*step;
    box(0,t*.5-.12,(r+f)*.5,8.708,t+.24,going,shades[i%4]);
    front(0,t-.041,f+.007,8.712,.07,cap);
    for(let j=-3;j<=3;j++){
      const u=j*1.115+(i%2?-.146:.244);
      face([u,t+.004,f],[u+.013,t+.004,f],[u+.013,t+.004,r],[u,t+.004,r],base);
    }
  }
  for(const k of sides){
    const u=k*18.89;
    box(u,.525,lip-.211,28.964,1.917,.492,stone);
    box(u,1.393,lip-.211,28.981,.319,.53,concrete);
    box(u,1.579,lip-.211,29.013,.127,.661,cap);
    front(u,.986,lip+.073,28.949,.224,cap);
    for(let i=0;i<22;i++){
      const x=k*(5.187+i*1.285);
      front(x,.5,lip+.059,.022,.773,base);
      front(x+.056,1.341,lip+.087,.022,.302,stone);
    }
    wall(u,lip-.542,14.491,lip+.114,1.651);
  }
  yield;
}

// Stand-up channel letters above the square. The platform photograph
// has just the first three syllables with a wider gap and no rack.
function lettering(kit,platform){
  const name=platform?'신안주':'신안주청년역';
  const width=platform?1.264:1.061,height=platform?1.426:1.327;
  const gap=width*(platform?1.251:1.048);
  const depth=platform?.079:.162;
  const col=0xa62f20;
  kit.place(0,platform?7.269:6.083,platform?-22.992:2.438,platform?180:0);
  if(!platform){
    for(const y of [.15,.964])kit.box(0,y,-.097,6.57,.059,.077,iron);
    for(let i=-3;i<=3;i++){
      kit.box(i*1.036,.263,-.199,.058,1.34,.058,iron);
      rod(kit,[i*1.036,.761,-.179],[i*1.036,-.368,-.737],.024,iron);
    }
  }
  let L;
  function raised(a,b,c,d){
    const to=(p,t)=>[L+p[0]*width,p[1]*height,t];
    const A=to(a,depth),B=to(b,depth),C=to(c,depth),D=to(d,depth);
    const E=to(a,0),F=to(b,0),G=to(c,0),H=to(d,0);
    kit.face(A,B,C,D,col,null,.826);
    if(!platform)kit.face(F,E,H,G,brick);
    kit.face(B,F,G,C,brick);
    kit.face(E,A,D,H,brick);
    kit.face(D,C,G,H,0xb24b31);
    kit.face(E,F,B,A,0x74261d);
  }
  function ink(x,y,u,v,w=.126){
    const n=w*.5/hypot(u-x,v-y),a=(v-y)*n,b=(x-u)*n;
    raised([x+a,y+b],[u+a,v+b],[u-a,v-b],[x-a,y-b]);
  }
  function loop(x,y,w,h){
    const p=(a,d)=>[x+(w-d)*cos(a),y+(h-d*.88)*sin(a)];
    for(let i=0;i<12;i++){
      const a=i*tau/12,b=(i+1)*tau/12;
      raised(p(a,.13),p(a,0),p(b,0),p(b,.13));
    }
  }
  function foot(){
    ink(.223,.379,.223,.012,.144);
    ink(.208,.067,.947,.067,.135);
  }
  function vertical(){
    ink(.794,.337,.794,.992,.144);
  }
  function double(){
    vertical();
    for(const y of [.579,.809])ink(.56,y,.758,y,.098);
  }
  for(let i=0;i<name.length;i++){
    L=gap*(i-(name.length-1)*.5)-width/2;
    switch(name[i]){
      case '신':
        ink(.352,.936,.085,.491,.151);ink(.293,.873,.587,.469,.151);
        vertical();foot();break;
      case '안':
        loop(.316,.696,.294,.262);vertical();
        ink(.823,.69,1,.69,.131);foot();break;
      case '주':
        ink(.124,.915,.882,.915,.137);
        ink(.504,.916,.126,.535,.154);ink(.455,.859,.875,.545,.154);
        ink(.037,.366,.968,.366,.137);ink(.52,.36,.52,0,.154);break;
      case '청':
        ink(.176,.954,.473,.954,.091);ink(.034,.814,.594,.814,.104);
        ink(.339,.787,.058,.475,.125);ink(.276,.764,.559,.488,.125);
        vertical();ink(.554,.663,.759,.663,.112);loop(.514,.211,.364,.219);break;
      case '년':
        ink(.119,.949,.119,.436,.144);ink(.105,.495,.61,.495,.118);
        double();foot();break;
      case '역':
        loop(.293,.689,.265,.256);double();
        ink(.144,.273,.859,.273,.121);ink(.791,.274,.791,0,.142);break;
    }
  }
  kit.place(0,0,0,0);
}

// Paint the apron finish, hand lettering and framed panel on one
// sheet. The captions omit personal names. The inset
// keeps the light and dark masses, without a likeness.
const enamel=[148,4,355,29],weathered=[148,39,355,29];
const narrow=[[146,78,135,42],[292,78,135,42]],tablet=[445,75,36,49];
const white=[502,103,0,0],light=[499,78,0,0];
function paint(T){
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=128;
  const g=canvas.getContext('2d');
  const rect=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  function disc(c,x,y,w,h){
    g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,tau);g.fill();
  }
  rect('#fff',0,0,512,128);
  rect('#b3b0a2',0,0,135,128);
  const random=source(5713);
  for(const [n,d,a] of [[92,11,.039],[314,3,.09],[3411,1,.19]]){
    g.globalAlpha=a;
    for(let i=0;i<n;i++){
      const v=random();
      rect(v<.18?'#ebe3c2':v<.62?'#636360':'#dedcc9',
        random()*131,random()*128,1+d*random(),.56+d*random());
    }
  }
  g.globalAlpha=1;
  // The two phrases over the baggage doors are legible in the
  // platform photograph. The projecting station names are geometry.
  function type([x,y,w,h],text,size){
    rect('#f6f4e9',x-3,y-3,w+6,h+6);
    g.textAlign='center';g.textBaseline='middle';
    g.font='800 '+size+'px "Noto Serif KR","Batang",serif';
    g.fillStyle='#902b22';g.strokeStyle='#902b22';g.lineWidth=1.05;
    g.fillText(text,x+w*.5,y+h*.551,w-5);
    g.strokeText?.(text,x+w*.5,y+h*.551,w-5);
  }
  type(enamel,'영광스러운 조선로동당 만세!',27);
  type(narrow[0],'결사옹위',33);
  type(narrow[1],'일심단결',33);
  // The long inscription is shortened in the reproduction.
  type(weathered,'위대한 령도자 만세!',27);
  // Anonymous painted bust. A cream surround, dark jacket and
  // several broad areas of colour survive above the fanlight.
  const shape=(col,...p)=>{
    g.fillStyle=col;g.beginPath();g.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
    g.closePath();g.fill();
  };
  rect('#cbb582',442,72,42,55);rect('#eddcbc',445,75,36,49);
  disc('#d3c5a5',463,93,13,14);
  shape('#333635',445,124,445,115,459,107,469,107,480,115,481,124);
  rect('#bd7650',458,99,10,11);
  shape('#f4ebd0',457,106,463,110,469,106,467,124,459,124);
  shape('#222b30',461,110,465,110,464,113,466,123,462,124,462,113);
  shape('#536064',447,116,456,109,454,115,457,116,455,118,460,124,449,121);
  shape('#161f22',479,120,471,109,473,114,470,115,472,117,467,123,478,121);
  disc('#9d593b',463,95,9.13,11.521);
  disc('#cf895a',462,94,9.316,10.417);
  disc('#e4af78',461,94,7.938,9.949);
  disc('#c2885d',471,95,1.884,3.625);
  shape('#332c24',453,96,452,88,454,83,460,80,467,81,472,85,472,93,
    470,95,468,90,464,87,457,87,455,90);
  shape('#575046',454,87,458,83,463,82,469,85,462,84);
  shape('#bb7749',461,91,462,97,459,98,461,93);
  shape('#8c4731',457,100,464,99,461,101,458,101);
  for(const u of [456.89,464.191]){
    disc('#643b2b',u,91.29,2.005,.619);disc('#4c3930',u,93.148,1.561,.641);
    disc('#c77954',u,96.894,1.901,1.132);
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

function nameBoards({kit}){
  for(const k of sides){
    const f=k===1?0:-22.18;
    kit.place(0,0,f,k===1?0:180);
    for(const j of sides){
      const u=j*18.206;
      kit.box(u,13.113,.125,17.744,1.426,.223,cream);
      kit.front(u,13.131,.262,17.581,1.357,0xfffdf6,j===1?enamel:weathered,.966);
      kit.box(u,12.443,.237,17.82,.138,.271,0xc9c6b3);
    }
    kit.front(0,14.478,.869,2.619,3.486,0xfffdf5,tablet);
    kit.place(0,0,0,0);
    lettering(kit,k===-1);
  }
  for(const [i,[x,v]] of [[37.005,-15.932],[-37.005,-19.28]].entries()){
    kit.place(x,0,v,180);
    kit.box(0,5.774,1.876,7.679,1.087,.205,cream);
    kit.front(0,5.791,2.009,5.829,1.051,0xffffff,narrow[i]);
    kit.place(0,0,0,0);
  }
}

// Clip the game's two terrain triangles per 10 m square to the four
// sides of w1415628657. The edge of the avenue is outside the polygon.
const court=[[-34.86,7.16],[-36.07,44.6],[46.3,45.95],[47.5,8.5]];
function clip(row,x,z,u,v){
  const side=p=>(u-x)*(p[2]-z)-(v-z)*(p[0]-x);
  const out=[];
  let p=row[row.length-1],a=side(p);
  for(const q of row){
    const b=side(q);
    if((b<0)!==(a<0))out.push(p.map((f,i)=>f+(q[i]-f)*a/(a-b)));
    if(b<0)out.push(q);
    a=b;p=q;
  }
  return out;
}
function* paving({kit,ground},x,z,c,s){
  const origin=kit.count,uv=[];
  const point=(a,b)=>{
    const u=(a-x)*c+(b-z)*s,v=(b-z)*c-(a-x)*s;
    return [u,ground(u,v)+.027,v];
  };
  function patch(row,i,j){
    for(let k=0;k<4;k++){
      row=clip(row,...court[k],...court[(k+1)%4]);
      if(row.length<3)return;
    }
    for(let n=2;n<row.length;n++){
      const tri=[row[0],row[n-1],row[n]];
      const [[a,,b],[u,,v],[r,,t]]=tri;
      if(abs((u-a)*(t-b)-(v-b)*(r-a))<.0002)continue;
      for(const [u,,v] of tri){
        const p=(u*c-v*s+x-i)/10,q=(v*c+u*s+z-j)/10;
        uv.push((5+(i%20?p:1-p)*118)/512,(5+(j%20?q:1-q)*118)/128);
      }
      kit.face(...tri,null,0xd7d6d0);
    }
  }
  const a=floor(x/10)*10,b=floor(z/10)*10;
  for(let i=a-20;i<a+80;i+=10){
    for(let j=b-80;j<b+60;j+=10){
      const p=point(i,j+10),q=point(i+10,j);
      patch([point(i,j),p,q],i,j);
      patch([point(i+10,j+10),q,p],i,j);
    }
    yield;
  }
  return g=>{
    const data=g.attributes.uv.array;
    for(let i=0;i<uv.length;i++)data[origin*2+i]=round(uv[i]*65535);
  };
}

// Paired lamps flank both entrances. The shallow ticket counter and
// glazed door returns leave the centre of the concourse unobstructed.
function* concourse({kit,block}){
  const {box,front,place,face}=kit;
  const glass=0x688084,frame=0x627471;
  for(const k of sides){
    const v=k===1?0:-22.18;
    place(0,0,v,k===1?0:180);
    box(0,4.746,-.77,7.263,.234,.292,concrete);
    for(let i=-4;i<=4;i++){
      const u=i*.782;
      box(u,5.115,-.732,.757,.511,.071,glass);
      front(u,5.115,-.683,.049,.531,cream);
      for(const l of sides){
        front(u+l*.373,5.115,-.649,.032,.531,cap);
      }
    }
    for(const i of sides){
      const u=i*3.778;
      // Lamps are attached to the outer, projecting piers.
      box(u,4.323,1.487,.161,.37,.079,iron);
      for(const j of sides){
        const p=u+j*.123;
        rod(kit,[u,4.299,1.503],[p,4.308,1.717],.022,iron);
        box(p,4.332,1.708,.164,.071,.143,iron);
        box(p,4.459,1.708,.133,.198,.126,0xffebbf,light);
      }
      box(i*3.383,2.989,-.677,.33,3.993,.43,concrete);
      box(i*3.29,2.374,-1.566,.128,2.619,1.41,frame);
      box(i*3.286,2.625,-1.571,.15,1.703,1.141,glass);
      for(const t of [1.773,2.816,3.433])box(i*3.271,t,-1.577,.186,.078,1.312,cream);
      box(i*3.162,2.015,-2.056,.052,.44,.049,0x9c7950);
    }
    place(0,0,0,0);
    for(const j of sides)block(j*3.335,v-k*1.363,.179,.911,landing,4.854);
    yield;
  }
  for(const u of sides){
    place(u*3.566,0,-11.09,u===1?90:-90);
    for(const q of [-4.254,0,4.254]){
      box(q,2.072,.211,3.331,.119,.405,stone);
      for(const i of [-4,-3,-2,-1,1,2,3,4])front(q+i*.286,3.062,.237,.039,1.818,iron);
      for(const y of [2.648,3.701])front(q,y,.235,2.763,.045,iron);
      // Small sliding tray and the brass edge of the speaking slot.
      box(q,2.174,.302,.491,.067,.218,frame);
      front(q,2.401,.241,.422,.447,dark);
      for(const k of sides)front(q+k*.211,2.401,.252,.033,.449,0x9c7950);
      front(q,2.636,.253,.449,.038,0x9c7950);
      block(u*3.361,-11.09+q*u,.211,1.668,landing,2.209);
    }
    place(0,0,0,0);
    yield;
  }
  for(let i=0;i<5;i++){
    const v=-2.504-4.411*i;
    box(0,5.568,v,7.155,.167,.279,concrete);
    box(0,5.438,v,2.11,.111,.404,iron);
    box(0,5.376,v,1.929,.088,.304,0xf6efd6,light);
    const r=1.836;
    for(const k of sides)face([k*r-.035,1.044,v+2.225],[k*r+.035,1.044,v+2.225],
      [k*r+.035,1.044,v-2.225],[k*r-.035,1.044,v-2.225],stone);
  }
}

// White curbs, clipped evergreens of several heights and small trees
// at the platform windows. Leave the baggage doors and the main walk open.
function* border({kit,block}){
  const {box,front,face}=kit;
  const random=source(1207);
  function bed(x,v,w,d,h){
    block(x,v,w,d,landing,landing+h);
    box(x,landing+h*.5,v,2*w,h,2*d,cream);
    box(x,landing+h-.04,v,w*2+.094,.112,d*2+.092,0xf2f1de);
    const l=x-w+.132,r=x+w-.132,f=v+d-.11,b=v-d+.11;
    const t=landing+h+.025;
    face([l,t,f],[r,t,f],[r,t,b],[l,t,b],0x62523b);
    return t;
  }
  function crown(x,t,z,w,h,d,large){
    const n=large?10:7,p=random()*5;
    let prior=[];
    const colors=[0x1d3724,0x2f512a,0x425c2e,0x607738,0x73884a];
    for(const [j,[a,r]] of [[0,.352],[.179,.926],[.526,1],[.856,.625],[1,.161]].entries()){
      const row=[];
      for(let i=0;i<n;i++){
        const f=p-i*tau/n,m=r*(.893+random()*.173);
        row.push([x+w*m*cos(f)-w*.056*a,t+h*(a+random()*.067),z+d*m*sin(f)]);
      }
      if(j)for(let i=0;i<n;i++){
        const l=(i+1)%n,c=colors[j-1+Number(random()>.62)];
        face(prior[i],prior[l],row[l],null,c,null,.766);
        face(prior[i],row[l],row[i],null,c,null,.833);
      }
      prior=row;
    }
    for(let i=0;i<n;i++)face([x-w*.056,t+h*1.063,z],prior[i],prior[(i+1)%n],null,colors[4]);
  }
  for(const k of sides){
    const z=-26.221;
    let x=7.529*k;
    const t=bed(x,z,3.049,.971,.431);
    rod(kit,[x,t,z],[x+.131*k,t+.963,z],.142,0x493629);
    for(const [i,d] of [-.811,.939].entries()){
      const u=x+k*d;
      rod(kit,[x,t+.263,z],[u,t+.9,z+.095],.076,0x5c4729);
      crown(u,t+.589,z,1.438,1.076-.137*i,1.12,false);
    }
    crown(x+k*.146,t+1.282,z-.08,1.601,1.091,1.118,true);
    yield;
    const u=k*21.37,h=bed(u,z,7.122,.859,.433);
    for(const [i,w]of [15.644,19.33,25.883].entries()){
      const x=k*w,c=i===2;
      rod(kit,[x,h,z],[x+.084,h+1.341,z-.015],c?.165:.093,0x64503a);
      crown(x,h+.251,z,c?1.225:1.039,[1.714,1.995,4.016][i],c?1.144:.91,c);
    }
    for(let i=0;i<27;i++){
      const x=k*(14.696+i*.509);
      const q=.074+random()*.162;
      for(const a of sides)face([x,h,z+a*.097],[x+a*.094,h,z],[x-.189*a,h+q,z-.186],null,0x51662d);
      if(i%6===0)front(x,h+q,z-.195,.116,.08,0xb36b49);
    }
    yield;
  }
}

// The tubes above the passage and the twin jamb lamps all use one
// reserved texel. The falloff is in local metres on the same material.
function lamps(mat){
  mat.emissive.setHex(0xffd393);
  mat.emissiveIntensity=0;
  mat.customProgramCacheKey=()=>'kp-sinanju-lights';
  mat.onBeforeCompile=shader=>{
    const vary='varying vec3 vHallPoint;\nvarying float vTube;\n';
    shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vHallPoint = position;
      vTube = 1. - step(.0001, abs(uv.x - 499./512.) + abs(uv.y - 50./128.));`);
    shader.fragmentShader=vary+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      vec3 p = vec3(abs(vHallPoint.x), vHallPoint.y - 1.04, abs(vHallPoint.z + 11.09));
      vec2 q = p.xz - vec2(3.778,12.8);
      float d = max(p.z - 9.,0.);
      float doors = max(0.,1.-dot(q,q)/23.);
      float hall = max(0.,1.-(p.x*p.x+d*d)/24.);
      float lit = (.161*hall + .212*doors*doors) / (1. + p.y*p.y*.14);
      totalEmissiveRadiance *= vTube + diffuseColor.rgb * lit;`);
  };
}

function speaker(kit,x,y,z,a){
  kit.place(x,y,z,a);
  kit.box(0,.233,0,.1,.57,.083,iron);
  kit.box(0,.59,-.144,.212,.205,.42,iron);
  const p=(i,r,d)=>[r*cos(i*tau/10),.616+r*sin(i*tau/10),d];
  for(let i=0;i<10;i++){
    kit.face(p(i,.109,0),p(i+1,.109,0),p(i+1,.276,.413),p(i,.276,.413),iron);
    kit.face(p(i,.241,.412),p(i+1,.241,.412),p(i+1,.092,.057),p(i,.092,.057),base);
    kit.face(p(i,.241,.413),p(i,.276,.413),p(i+1,.276,.413),p(i+1,.241,.413),stone);
  }
  kit.box(0,.615,.103,.09,.09,.19,dark);
  kit.place(0,0,0,0);
}

function* fittings({kit}){
  const {face,front,box}=kit;
  for(const k of sides){
    const a=k*31.63;
    speaker(kit,a,13.127,-.18,-k*17);
    speaker(kit,a,13.127,-22.04,180+k*29);
    // A sunken horizontal window beside the south wing.
    kit.place(k*30.155,0,0,0);
    front(0,2.451,.213,1.239,.439,iron);
    for(const s of sides)front(s*.306,2.437,.245,.518,.332,0x546969);
    box(0,2.195,.201,1.41,.082,.501,concrete);
    kit.place(0,0,0,0);
    // Shadow joints between the concrete panels along the loading face.
    for(let j=0;j<7;j++){
      const u=k*(10.384+j*3.366);
      const v=-22.364;
      face([u,.991,v],[u-.077,.991,v],[u-.077,4.963,v],[u,4.963,v],concrete);
    }
    yield;
  }
  // Lighter sill runs under the ticket windows. Small brass dividers
  // catch the reflection of the suspended tubes at night.
  for(let j=0;j<11;j++){
    const v=-1.017-j*2.013;
    for(const k of sides){
      box(k*2.527,1.029,v,1.096,.014,1.994,0x929388);
      box(k*1.767,1.033,v,.038,.014,2.009,0xbba16d);
    }
  }
  for(const v of [-.062,-22.103])box(0,1.031,v,6.574,.021,.127,stone);
  // Thin stone facing at the platform edge.
  for(let i=-6;i<=4;i++){
    const x=12*i+3,v=back(x);
    kit.place(x,elevation(x),v,1.9898);
    box(0,-.353,-.031,11.955,.091,.064,0x858578);
    box(0,-.811,-.032,.071,.899,.066,base);
    kit.place(0,0,0,0);
  }
}

// Load the near work as a unit, including its walking surface. Keep
// the flight and paving out of the height index until the mesh is ready.
export function createScenery({T,scene,sites:[site],terrain,collider}){
  const {x,z,y,angle}=site,a=angle*rad,c=cos(a),s=sin(a);
  const origin=(u,v,t=0,d=0)=>({x:x+c*u-s*v,z:z+s*u+c*v,y:y+t,angle:angle+d});
  const hits=[],tx=floor(x/1000),tz=floor(z/1000);
  let mesh,passenger,job,gone=false;
  const surface=footprint(origin(-59.5,0,-2),148,-58,toe,3.02);
  surface.floor=(i,j)=>{
    if(!mesh)return;
    const u=(i-x)*c+(j-z)*s,v=(j-z)*c-(i-x)*s;
    const h=pathHeight(u,v);
    if(h!=null)return y+h;
  };
  const wall=(u,b,w,f,h)=>hits.push(footprint(origin(u,0,-1.534),w,b,f,h+1.534));
  const block=(u,v,w,d,b,t,a=0)=>hits.push(footprint(origin(u,v,b,a),w,-d,d,t-b));
  function* build(tile){
    const read=plotHeight(tx,tz,tile);
    const ground=(u,v)=>read(x+c*u-s*v,z+s*u+c*v)-y;
    const kit=workshop(T,128,white),ctx={kit,ground,wall,block};
    yield* platform(ctx);
    const paved=yield* paving(ctx,x,z,c,s);
    yield* luggage(ctx);
    nameBoards(ctx);
    yield* concourse(ctx);
    yield* border(ctx);
    yield* fittings(ctx);
    yield;
    passenger=yield* traveller({T,scene,collider,origin});
    const map=paint(T);
    const mat=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide});
    lamps(mat);
    mesh=new T.Mesh(kit.finish(),mat);
    paved(mesh.geometry);
    mesh.position.set(x,y,z);
    mesh.rotation.y=-a;
    mesh.name='KP Sinanju square';
    mesh.receiveShadow=mesh.castShadow=true;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    scene.add(mesh);
    collider?.addExtra(hits);
  }
  const ready=terrain(tx,tz).then(tile=>{
    if(gone||!tile)return;
    job=build(tile);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* offline */ }
  });
  function watch(read,hour,pos,now){
    const h=hour??globalThis.__game?.clockH?.()??12;
    if(mesh)mesh.material.emissiveIntensity=h<6||h>=18?1.432:0;
    passenger?.watch(read,h,pos,now);
  }
  return {ready,surface,watch,dispose(){
    if(gone)return;
    gone=true;job?.return();passenger?.dispose();
    if(mesh){
      collider?.removeExtra(hits);
      scene.remove(mesh);globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose();
    }
    job=mesh=null;
  }};
}
