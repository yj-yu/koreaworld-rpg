// The day market. Each top is centred on a real counter position
// computed by the market builder. Orient +z towards the customer.
import {rod} from './north-moorings.js';

const {PI,sin,cos,abs,floor,hypot}=Math;
const white=0xffffff,chalk=0xefe4cb,yellow=0xf1b74e,cream=0xe6d290;
const steel=0x9ea9ae,teal=0x316678,navy=0x1b3748,rose=0xc95345;
const bark=0x6e432a,tan=0xa0693b,wood=0xd39b5a,toast=0xbd743c;
const brass=0xc88233,dark=0x422f29,leaf=0x547638;
const cloth=[340,136,164,48],timber=[203,92,145,29],sides=[-1,1];
const ticket=i=>[9+81*i,139,69,42];
const lettering={
  "과": ["111100010","000100010","000100010","000100010","010100011","010000010","111111010","000000010","000000010"],
  "일": ["011100010","100010010","100010010","011100010","000000000","011111110","000000010","011111110","010000000","011111110"],
  "남": ["100000100","100000100","100000111","111110100","000000100","011111110","010000010","010000010","011111110"],
  "새": ["001001001","001001001","001001001","001001001","001001111","010101001","010101001","100011001","100011001"],
  "빵": ["101010100","111110100","101010111","111110100","000000100","001111100","010000010","010000010","001111100"],
  "옷": ["001111100","010000010","010000010","001111100","000010000","111111111","000010000","000101000","011000110"],
  "감": ["111110100","000010100","000010111","000010100","000000100","011111110","010000010","010000010","011111110"]
};

export function stallCards(ink){
  ink(cloth,(u,v)=>{
    const a=7*u+.5*floor(v*2),b=v*2;
    const x=a-floor(a)-.5,y=b-floor(b)-.5;
    const t=Math.atan2(y,x),r=hypot(x,y);
    const rib=cos(a*64)*6+cos(b*82)*9;
    if(r<.073)return [167,128,48,rib];
    if(r<.213+.057*cos(5*t))return [255,241,226,rib];
    if(abs(r-.36)<.018||abs(y)>.45)return [91,136,131,rib];
    return [181,197,217,rib];
  });
  // Painted boards over the four stalls. Assemble the bitmap stamps
  // directly, just as on the covers at the outdoor bookstall.
  const boards=[
    [lettering.과,lettering.일],[lettering.남,lettering.새],
    [lettering.빵],[lettering.옷,lettering.감]
  ];
  for(const [i,title]of boards.entries()){
    const h=title.length===1?9:19;
    ink(ticket(i),(u,v)=>{
      const x=Math.floor(u*23)-(23-h)/2,y=Math.floor(v*14)-2;
      const b=title[x>=10?1:0]?.[y]?.[x%10];
      if(b==='1')return [132,32,27,0];
      return [248,240,206,0];
    });
  }
}

function placard(kit,i){
  const {box}=kit;
  box(0,1.862,-.263,1.834,.047,.052,teal);
  for(const k of sides){
    box(k*.363,1.811,-.345,.02,.146,.021,navy);
    box(k*.363,1.861,-.304,.041,.036,.106,teal);
  }
  box(0,1.524,-.346,1.124,.498,.07,navy);
  kit.front(0,1.524,-.308,1.076,.441,white,ticket(i));
  for(const k of sides)box(.548*k,1.524,-.307,.019,.438,.012,yellow);
}

// Tapered profiles for enamel basins, fruit, loaves and jars.
// Use the same number of sides between adjacent rings.
function lathe(kit,x,y,z,w,h,d,profile,n=7){
  let prev;
  const {face}=kit;
  for(const [t,r,col] of profile){
    const row=[];
    for(let k=0;k<n;k++){
      const a=k*PI*2/n;
      row.push([x+r*w*cos(a),y+h*t,z-r*d*sin(a)]);
    }
    if(prev)for(let k=0;k<n;k++){
      const j=(k+1)%n;
      face(prev[k],prev[j],row[j],row[k],col,null,.818);
    }
    prev=row;
  }
  const [t,,color]=profile.at(-1);
  for(let j=0;j<n;j++)face(prev[j],prev[(j+1)%n],[x,y+h*t,z],null,color);
}

function tray(kit,x,z,w,d,high,paint){
  const {box}=kit,c=paint||wood;
  box(x,.024,z,w,.042,d,c,timber);
  for(const k of sides){
    box(x+k*(w*.5-.011),high*.5,z,.026,high,d,c,timber);
    box(x,high*.5,z+k*(d*.5-.013),w,high,.028,c,timber);
  }
}

function crate(kit,x,z,w,d){
  const {box}=kit;
  box(x,.033,z,w,.062,d,tan,timber);
  for(const k of sides){
    for(const q of sides){
      box(x+k*(w*.5-.046),.126,z+q*(d*.5-.035),.046,.248,.036,tan);
      for(const j of [.093,.173])box(x+k*(w*.5-.045),j,z+q*d*.5,.021,.024,.019,bark);
    }
    for(const j of [.116,.204]){
      box(x,j,z+k*(d*.5-.011),w,.067,.022,wood,timber);
      box(x+k*(w*.5-.011),j,z,.024,.067,d,wood,timber);
    }
  }
}

function basin(kit,x,z,r,paint){
  lathe(kit,x,0,z,r,.147,r,[[0,.677],[.22,.719,paint],[.831,.973,paint],
    [.874,1.036,white],[1,1.018,navy],[.974,.901,white],[.409,.736,cream]],12);
}

function produce(kit,x,type,open){
  if(open)basin(kit,x,0,.316,type%2?teal:white);
  else crate(kit,x,0,.74,.659);
  const bright=[0xb72c24,0xf4c134,0xe9602d,0xadc437][type];
  const light=[0xc54b2c,0xedbb4a,0xe28c1c,0x85953a][type];
  function fruit(u,y,v,i){
    const d=.079+.006*sin(i),color=i%4===1?light:bright;
    const h=type===1? .177:.146;
    if(y>.19){
      const r=type===1? .492:.858;
      lathe(kit,u,y,v,d,h,d,[[0,.611],[.344,1,color],[.815,r,color],[1,.404,color]],8);
      kit.box(u,y+h+.011,v,.012,.04,.011,bark);
      const s=sin(4.78*i)<0?-1:1;
      kit.face([u,y+h+.009,v],[u+.063*s,y+h+.039,v+.032],
        [u+.044*s,y+h+.028,v-.018],null,leaf);
    }else lathe(kit,u,y,v,d,h,d,[[0,.617],[.513,1,color],[1,.561,color]],6);
  }
  if(open){
    fruit(x,.067,0,11);
    for(let j=0;j<7;j++)fruit(x+.179*cos(j*2*PI/7),.077,.179*sin(j*2*PI/7),j);
    for(let j=0;j<3;j++)fruit(x+.091*cos(j*2*PI/3),.206,.091*sin(j*2*PI/3),j+3);
  }else{
    for(let i=0;i<4;i++)for(let j=-1;j<=1;j++)
      fruit(x+.155*(i-1.5),.065,.166*j,3*i+j);
    for(let i=-1;i<=1;i++)for(const k of sides)fruit(x+.16*i,.199,.084*k,2*i+k);
  }
}

function kitchen(kit,k){
  if(k===0){
    produce(kit,-.397,2,true);
    produce(kit,.366,3,false);
    return;
  }
  for(const q of sides){
    const x=.379*q;
    tray(kit,x,0,.709,.654,.101,0x837248);
    if(q<0){
      for(let j=-1;j<=1;j++)for(const s of sides){
        const y=.052,u=x+.207*j,v=s*.134;
        lathe(kit,u,y,v,.104,.218,.115,[[0,.723],[.331,1,0x6a8b31],
          [.837,.864,0x86a044],[1,.4,0xadc560]],8);
        rod(kit,[u-.064,y+.061,v+.083],[u-.013,y+.21,v+.042],.019,0xcfd4a4);
        rod(kit,[u+.041,y+.043,v-.091],[u-.032,y+.183,v-.084],.017,0xcfd4a4);
      }
    }else{
      // Graded ears with the husks folded back.
      for(let j=0;j<7;j++){
        const u=x+(j-3)*.077,y=.101+.052*(j%2),a=[u,y,-.188];
        const b=[u+.018,y+.022,.215];
        rod(kit,a,b,.032,j%3===2?0xf2dc69:yellow);
        rod(kit,[u,y+.006,-.265],a,.026,leaf);
        kit.face([u-.048,y,-.201],[u+.049,y,-.197],[u+.031,y+.119,.046],null,0x84a250);
      }
    }
  }
}

// Round loaves with scored crusts, steamed buns in shallow basins,
// braided biscuits and low trays of sliced bread.
function bakery(kit,j){
  const {box}=kit;
  if(j===2){
    for(const s of sides){
      const x=.373*s;
      basin(kit,x,0,.316,s<0?rose:teal);
      for(let i=0;i<10;i++){
        const v=i%7*2.094,u=i<7? .173:.081;
        const a=i<7?i*PI*2/7:v;
        const y=i<7? .083:.181;
        lathe(kit,x+cos(a)*u,y,u*sin(a),.084,.11,.087,
          [[0,.774],[.473,1.017,cream],[1,.441,s>0?white:chalk]],7);
      }
    }
  }else if(j===3){
    tray(kit,0,0,1.576,.67,.066,white);
    for(let i=0;i<7;i++){
      const u=(i-3)*.212;
      for(const k of sides){
        const z=k*.147;
        lathe(kit,u,.054,z,.09,.112,.131,[[0,.891],[.474,1,toast],[1,.691,0xdb9443]],7);
        for(const a of [-.045,.043])rod(kit,[u-.061,.165,z+a-.026],[u+.053,.165,z+a+.013],.009,cream);
      }
    }
  }else if(j===4){
    for(const s of sides){
      const x=.391*s;
      tray(kit,x,0,.743,.611,.059,cream);
      for(let i=0;i<7;i++)for(let a=0;a<3;a++){
        const u=x+(i-3)*.095,v=(a-1)*.174;
        box(u,.107,v,.083,.118,.135,a===1?0xbd6e31:toast);
        box(u,.161,v,.066,.019,.112,i%2===0?0xe6b955:0xf5d785);
      }
    }
  }else{
    for(const k of sides){
      const v=k*.157;
      tray(kit,0,v,1.521,.293,.058,steel);
      for(let j=-3;j<=3;j++){
        const x=j*.207;
        lathe(kit,x,.044,v,.093,.165,.121,
          [[0,.689],[.272,.952,0xe9c57a],[.713,1,0xd29446],[1,.701,toast]],7);
        box(x,.214,v,.071,.012,.131,cream);
      }
    }
  }
}

function provisions(kit,j){
  const {box}=kit;
  const cols=[teal,white,0x578076,rose];
  for(const k of sides){
    const x=k*.386;
    const body=j===0?0x7c3427:j===1?0x664327:k===1?0x759061:0x4a592d;
    tray(kit,x,0,.737,.672,.079,wood);
    for(let i=-1;i<=1;i++)for(const q of sides){
      const u=x+.211*i,v=.151*q;
      const lid=cols[(i+3+j)%4];
      const h=.346+.042*k;
      lathe(kit,u,.042,v,.089,h,.09,[[0,.951],
        [.688,1,body],[.819,.682,body],[.912,.598,brass],[1,.674,lid]],7);
      kit.front(u,.042+h*.447,v+.091,.102,.092,chalk);
      kit.front(u,.041+h*.476,v+.093,.079,.027,lid);
    }
  }
}

// Mechanical counter scale. The tray clears the red pointer.
function scale(kit,u){
  const {box}=kit;
  box(u,.044,0,.432,.08,.42,navy);
  box(u,.183,-.037,.279,.269,.266,teal);
  box(u,.428,-.079,.094,.267,.11,steel);
  box(u,.571,-.079,.488,.064,.316,steel);
  for(const k of sides)box(u+.228*k,.604,-.079,.03,.055,.317,steel);
  const pt=(j,r,z)=>[u+r*cos(j*PI/10),.323+r*sin(j*PI/10),z];
  for(let j=0;j<20;j++){
    kit.face([u,.323,.048],pt(j+1,.189,.048),pt(j,.189,.048),null,teal);
    kit.face([u,.323,.246],pt(j,.179,.246),pt(j+1,.179,.246),null,chalk);
    kit.face(pt(j,.189,.237),pt(j,.189,.048),pt(j+1,.189,.048),pt(j+1,.189,.237),navy);
    kit.face(pt(j,.178,.246),pt(j,.189,.237),pt(j+1,.189,.237),pt(j+1,.178,.246),teal);
    if(j<14||j>16)rod(kit,pt(j,.133,.249),pt(j,.16,.249),.006,dark);
  }
  rod(kit,[u,.322,.253],pt(14,.141,.253),.008,rose);
  box(u,.323,.254,.037,.035,.032,dark);
}

function crockery(kit,j){
  for(let i=-2;i<=2;i++){
    const x=.314*i;
    const color=[teal,rose,0x92a7ae,0x4b8d7a,0xe7d5bd][(i+2+j)%5];
    const h=.136+.024*(i+2);
    lathe(kit,x,.001,0,.144,h,.149,[[0,.673],[.633,.967,color],
      [.916,1.014,white],[1,1.046,navy],[.973,.939,cream],[.556,.671,white]],8);
  }
}

// Rolled cloth faces the aisle. Alternate folds of blue, mulberry,
// jade and ochre show the end and sleeve of each bolt.
function fabric(kit,j){
  const palette=[0x274765,0x849cad,0x813b54,0x488389,0xffefdc,0xe6af61,0x7d4053,0x92b7a9];
  const {box}=kit;
  for(let i=-2;i<=2;i++){
    const n=3+(i+2+j)%2;
    const x=.302*i;
    for(let k=0;k<n;k++){
      const y=.041+k*.081,col=palette[(j+2*i+6+k)%8];
      box(x,y,0,.279,.079,.622,col,cloth);
      box(x+.076,y,.313,.036,.073,.013,cream);
    }
  }
  for(const q of sides){
    const y=1.181;
    rod(kit,[q*.704,y,-.249],[q*.704,y-.562,-.231],.022,wood);
    box(q*.704,.341,-.231,.046,.651,.044,wood);
  }
  box(0,1.171,-.249,1.448,.037,.039,wood);
  for(let i=0;i<4;i++){
    // Fold the front samples back up over the rail where the clerk
    // is showing a longer piece, keeping the view across the table.
    const h=j===5&&i<3? .129+.051*i:i%2===1? .638:.474;
    const u=.339*(i-1.5);
    const col=palette[(i+j+6)%8];
    box(u,1.169-h*.5,-.223,.309,h,.054,col,cloth);
    box(u,1.19-h,-.194,.306,.029,.013,white);
    for(const v of sides)box(u+v*.101,1.178,-.227,.026,.051,.069,tan);
  }
}

// Deep bins and scoops for beans and cereals.
function bins(kit,j){
  const {box}=kit;
  for(let i=-1;i<=1;i++){
    const u=.482*i,h=.188+.051*sin(4*j+i);
    const col=[0x762f21,0xf2dcb2,0xc0ab67,0x792e20][i+1+j%2];
    tray(kit,u,0,.464,.678,.182,j%2===1?tan:wood);
    box(u,.145,0,.415,.084,.619,col);
    lathe(kit,u,.165,0,.211,h,.311,[[0,.942],[.461,.637,col],[.632,.113,col]],8);
    if(i===0){
      const b=.17+h*.532;
      rod(kit,[u,b,.094],[u+.251,b+.128,.246],.017,teal);
      box(u+.014,b,.095,.098,.047,.103,steel);
    }
  }
}

function bundles(kit,j){
  const {box}=kit;
  for(let i=0;i<6;i++){
    const u=(i-2.5)*.255;
    const colour=[navy,teal,rose,cream,0x678633,0xaf6d27][(i+j)%6];
    for(let m=0;m<=2;m++){
      const b=m-1,h=m===0? .277:m===1? .232:.181;
      box(u,h*.5,b*.217,.209,h,.159,colour);
      box(u,h,b*.217,.198,.024,.13,cream);
      kit.front(u,h*.582,b*.217+.081,.169,h*.441,white);
      kit.front(u,h*.582,b*.217+.083,.135,h*.175,colour);
    }
  }
}

export function* stock(kit,orient,counters){
  for(const [i,[u,y,v,k,j]]of counters.entries()){
    // A slot is clear of the steel at both ends. Rotate the whole
    // tray so its label, lip and price scale all face the same way.
    orient(kit,u,y,v,k);
    if(u<0&&k>0){
      if(j===5||j===2)placard(kit,j===5?0:1);
      if(j===5){
        produce(kit,-.379,0,false);
        scale(kit,.443);
      }else if(j===4){
        produce(kit,-.373,3,true);
        produce(kit,.357,1,false);
      }else if(j===1)bins(kit,0);
      else if(j===0)bins(kit,1);
      else kitchen(kit,j%2);
    }else if(u>0&&k<0){
      if(j===4)placard(kit,2);
      if(j>=2)bakery(kit,j);
      else if(j===0)bundles(kit,2);
      else bins(kit,3);
    }else if(u<0){
      if(j<2)crockery(kit,j);
      else if(j===3||j===5)provisions(kit,j-3);
      else bins(kit,j);
    }else{
      if(j===5)placard(kit,3);
      if(j===5||j===4||j===1)fabric(kit,j);
      else if(j===0)crockery(kit,0);
      else bundles(kit,j);
    }
    if(i%3===2)yield;
  }
}
