// Five park visitors. The first two sit on the pond side of the game.
// Each local X axis points towards the middle of the playing mat.
import { add, mix, oval, joint, taper, portrait } from './north-janggi-coats.js';
import { rings } from './north-arm-poses.js';
import { rod } from './north-moorings.js';

const {PI,sin,cos}=Math;
const both=[-1,1],ink=0x24262b,sole=0x292a2b,tie=0x473c3c;
const shirt=0xc3c8cc,light=0xd0cbb8,brass=0xb59459;
const visitors=[
  // X, Z, turn, coat, edging, trousers, shoes, hair, skin
  [-.418,-1.225,71.1,0x243044,0x313e52,0x242e40,0x505864,0x686767,0xb57f62],
  [.539,-1.287,112.4,0x635f60,0x736f6e,0x575659,0x383230,0x353337,0xc48a6a],
  [-1.27,-.997,41.4,0x6d6860,0x867e72,0x584635,0x25252b,0x353439,0xbd805d],
  [-.684,1.236,-63.6,0x1b2639,0x243349,0x242839,0x252529,0x4f4b4a,0xb78362],
  [.579,1.25,-114.7,0x6a767b,0x87999b,0x484647,0x3b3733,0xb6b8b4,0xb27559]
];

function foot(kit,x,z,shoe,laces){
  // A low heel and rounded toe. Keep the front edge just above the
  // ground and lay each lace across the instep.
  const heel=[x-.063,.069,z],tip=[x+.194,.049,z];
  taper(kit,heel,tip,[[0,.025,.022],[.05,.06,.046,shoe],[.43,.057,.048,shoe],
    [.787,.044,.056,shoe],[.96,.038,.043,shoe],[1,.014,.014,shoe]],8);
  rings(kit,[[x+.062,.001,z,.127,.05],[x+.062,.017,z,.131,.055,sole],
    [x+.058,.026,z,.123,.053,laces?0x8f9492:sole]],10);
  for(let i=0;i<3;i++){
    const h=.116-.009*i;
    rod(kit,[x+.061+.018*i,h,z-.023],[x+.059+.018*i,h,z+.022],.0029,laces?shirt:ink);
  }
}

function trouser(kit,hip,knee,ankle,col){
  taper(kit,hip,knee,[[-.108,.04,.036],[.072,.11,.092,col],[.684,.116,.106,col],
    [.923,.096,.089,col],[1.113,.072,.063,col],[1.162,.014,.011,col]],7);
  taper(kit,knee,ankle,[[-.13,.043,.041],[-.029,.094,.097,col],
    [.31,.091,.082,col],[.728,.076,.069,col],[.781,.081,.069,col],
    [.864,.076,.065,col],[.868,.045,.048,ink],[1,.045,.042,ink]],7);
}

function legs(kit,j,suit){
  const {trousers,shoe}=suit;
  for(const k of both){
    const footX=j===2 ? .084*k:j===0 ? .474:.198+.064*k;
    const width=j===2 ? .149:j===0 ? .072:.159;
    const ankle=[footX,.077,k*width],hip=[0,suit.h,k*.099];
    const knee=j===2?[footX*.628+.023,.489,k*.119]:j===0?[.282,.481,k*.124]:[.417,.488,k*.192];
    trouser(kit,hip,knee,ankle,trousers);
    foot(kit,footX,k*width,shoe,j===0);
  }
  if(j===0)rings(kit,[[0,.001,0,.126,.155],[0,.036,0,.147,.169,trousers],
    [.016,.112,0,.151,.193,trousers],[.034,.169,0,.137,.175,trousers]],10);
}

function arm(kit,a,b,p,suit,shirtCuff=false){
  const {coat,panel,skin}=suit;
  taper(kit,a,b,[[-.188,.038,.041],[-.051,.092,.093,panel],
    [.217,.087,.089,coat],[.884,.073,.081,coat],[1.108,.063,.062,coat],
    [1.145,.016,.019,coat]],7);
  const t=shirtCuff ? .672 : .836;
  taper(kit,b,p,[[-.116,.038,.042],[0,.084,.078,coat],
    [.35,.077,.075,coat],[.412,.083,.082,panel],[t,.065,.063,coat],
    [t+.04,.046,.049,coat],[.906,.041,.046,shirtCuff?shirt:panel],
    [.93,.037,.038,ink],[1.06,.036,.031,skin]],7,[0,1,.32]);
}

function grasp(kit,base,across,col){
  const palm=add(base,.022,-.011,across*.067);
  joint(kit,base,palm,.037,.034,col,undefined,7);
  for(let i=0;i<4;i++){
    const p=add(palm,.009*(i-1),.013*(i-2),0);
    joint(kit,p,add(p,-.023,-.006,across*(.048-.004*i)),.011,.007,col,undefined,5);
  }
  joint(kit,add(palm,.021,.006,-across*.033),add(palm,.017,.02,.011*across),.013,.01,col,undefined,5);
}

function coatFront(kit,suit,j){
  const {coat,panel,skin,h}=suit;
  const lean=suit.a,stand=j===2;
  // The same reference line runs from the belt to the shoulders.
  // Upright coats get a ribbed hem. Open jackets show the shirt.
  const set=(t,u,z)=>[lean*t+u,h+t*.449,z];
  const edge=(t,w,d,c)=>[...set(t,0,0),w,d,c];
  rings(kit,[edge(-.169,.15,.193),edge(-.08,.163,.203,coat),
    edge(-.033,.159,.201,stand?panel:coat),edge(.323,.145,.192,coat),
    edge(.767,.152,.205,coat),edge(.921,.142,.206,panel),
    edge(1.034,.113,.183,coat),edge(1.117,.079,.088,panel)],12);
  if(stand){
    for(let i=0;i<2;i++)rings(kit,[edge(-.14+.042*i,.157,.199),edge(-.13+.042*i,.161,.201,panel)],12);
  }
  const tint=j===0||stand?ink:j===1?tie:shirt;
  const seam=[.065,.332,.583].map(t=>set(t,.155,.011));
  for(let i=1;i<seam.length;i++)rod(kit,seam[i-1],seam[i],.003,stand?light:ink);
  if(stand){
    rod(kit,set(.582,.156,.011),set(.805,.162,.011),.0034,light);
    rod(kit,set(.737,.164,.011),set(.806,.166,.011),.0065,light);
  }else{
    for(let i=0;i<3;i++)oval(kit,set(.172+i*.162,.154,.008),.007,.008,.008,ink,5);
  }
  // Shape the shirt across both halves of the chest, and turn the
  // lapels back over it. On the standing visitor the zip rises higher.
  for(const k of both){
    const t=(a,b,c)=>set(a,b,k*c);
    const u=t(1.084,-.027,.077),v=t(.97,.124,.116),w=t(1.086,.12,.056);
    const p=stand?t(.802,.163,.006):t(.568,.156,.003);
    const n=stand?t(.894,.161,.034):t(.781,.16,.041);
    const m=t(stand ? .894 : .783,.16,0),r=t(.915,.158,0),f=t(.925,.152,.079);
    kit.face(p,m,n,null,tint);
    kit.face(n,m,r,null,tint);
    kit.face(n,r,f,null,tint);
    kit.face(f,r,w,null,tint);
    kit.face(w,r,t(1.039,.144,0),null,tint);
    kit.face(u,v,w,null,panel);
    kit.face(w,v,t(.893,.161,.076),null,panel);
    kit.face(w,t(.893,.161,.076),n,null,panel);
    kit.face(t(.878,.153,.084),t(.766,.153,.119),p,null,panel);
    kit.face(t(.878,.153,.084),p,n,null,panel);
    if(stand||j===1)rod(kit,t(.068,.105,.14),t(.308,.076,.162),.004,ink);
  }
  if(j===3){
    const knot=set(.932,.161,0);
    oval(kit,knot,.013,.023,.017,tie,7);
    kit.face(set(.618,.166,-.009),set(.618,.166,.009),
      set(.884,.167,.014),set(.884,.167,-.014),tie);
  }
  const pin=set(.725,.137,-.106);
  oval(kit,pin,.006,.011,.008,brass,6);
  oval(kit,add(pin,.004,0,0),.004,.007,.006,0x8c3028,6);
  joint(kit,[lean,h+.405,0],add(suit.head,-.017,-.034,0),.07,.063,skin);
}

function watching(kit,suit,j){
  const {skin,h,a}=suit;
  for(const k of both){
    const start=[a,h+.411,k*.187];
    if(j===2){
      const wrist=[-.184,.937,k*.084];
      arm(kit,start,[-.094,1.114,.237*k],wrist,suit);
      grasp(kit,wrist,-k,skin);
    }else if(j===0){
      // Both arms around the shins. Hands meet beyond the knees.
      const wrist=[.479+k*.012,.199+.017*k,k*.082];
      arm(kit,start,[.283,.332,k*.263],wrist,suit);
      grasp(kit,wrist,-k,skin);
    }else if(j===3&&k===1){
      const wrist=add(suit.head,.042,-.211,.093);
      arm(kit,start,[.446,.568,.233],wrist,suit,true);
      const p=add(wrist,-.014,.061,-.012);
      joint(kit,wrist,p,.034,.038,skin,undefined,7);
      for(let i=0;i<4;i++){
        const q=add(p,-.016+i*.014,.012,.009);
        joint(kit,q,add(q,-.026,.028,-.022),.011,.009,skin,undefined,5);
      }
      joint(kit,add(p,.029,-.017,0),add(p,.02,.017,-.016),.011,.009,skin);
    }else{
      const elbow=[.413,h+.239,k*.228];
      const wrist=j===1?[.43+.049*k,.358+k*.049,k*.076]:j===3?[.518,.377,-.183]:[.378+k*.015,.47+k*.017,k*.084];
      arm(kit,start,elbow,wrist,suit,j===3);
      grasp(kit,wrist,-k,skin);
    }
  }
  if(j===1){
    // A folded blue cloth held in the lower hand.
    const a=[.403,.25,-.154],b=[.462,.283,.065];
    taper(kit,a,b,[[0,.021,.019],[.074,.058,.04,0x284775],
      [.35,.042,.029,0x30508f],[.463,.034,.039,0x37588e],
      [.88,.035,.043,0x253967],[1,.016,.013,0x23335d]],7,[1,0,0]);
    for(const q of [.025,.039]){
      rod(kit,add(a,.042,.012,q),add(a,.049,-.021,q-.008),.0036,0x8f9dba);
    }
    rod(kit,add(a,.049,.009,.012),add(b,.028,-.017,-.021),.006,0x3a5881);
  }
}

function look(kit,suit,j){
  const {head,hair}=suit;
  const pitch=[.418,.658,.737,.69,.764][j],c=cos(pitch),s=sin(pitch);
  const at=(u,y,z)=>add(head,c*u+s*y,c*y-s*u,z);
  portrait(kit,head,pitch,suit,j===0||j===3);
  if(j===1){
    // Soft crown with a dark band, a curved pale peak and a top button.
    let prior;
    for(const [h,w,d,col] of [[.024,.119,.104],[.055,.126,.106,0x585557],
      [.094,.136,.112,0xb8b4a9],[.131,.112,.096,0xd0c9b8],[.151,.027,.019,light]]){
      const ring=[];
      for(let i=0;i<12;i++){
        const t=-i*PI/6;
        ring.push(at(w*cos(t)-.008,h-.009*cos(t),d*sin(t)));
      }
      if(prior)for(let k=0;k<12;k++){
        const n=(k+1)%12;
        kit.face(prior[k],prior[n],ring[n],null,col);
        kit.face(prior[k],ring[n],ring[k],null,col);
      }
      prior=ring;
    }
    for(let i=1;i<prior.length-1;i++)kit.face(prior[0],prior[i],prior[i+1],null,light);
    for(let i=-4;i<4;i++){
      const brim=(t,r)=>at(.058+r*cos(t*.269),.052-.009*r/.142-.002*t*t,.101*sin(t*.269));
      kit.face(brim(i,.024),brim(i+1,.024),brim(i+1,.128),null,0xd5cebe);
      kit.face(brim(i,.024),brim(i+1,.128),brim(i,.128),null,0xd5cebe);
    }
    oval(kit,at(-.009,.154,0),.013,.008,.013,light,7);
  }
  if(j===4){
    for(let i=0;i<9;i++){
      const t=PI*i*2/9;
      oval(kit,at(.077*cos(t)-.021,.078,.067*sin(t)),.044,.058,.041,
        i%2?hair:0xc7c9c5,6);
    }
  }
}

export function* spectators(kit,block){
  for(const [j,[u,v,angle,coat,panel,trousers,shoe,hair,skin]] of visitors.entries()){
    const h=[.131,.331,.924,.321,.312][j],a=[.114,.197,.076,.186,.167][j];
    const head=[a+(j===2 ? .083 : j===0 ? .089 : .129),h+(j===2 ? .657 : j===0 ? .605 : .637),0];
    const suit={coat,panel,trousers,shoe,hair,skin,a,h,head};
    if(j===1)suit.fringe=null;
    if(j===4){suit.fringe=0xc5c6c3;suit.temples=0xbabab6;}
    kit.place(u,0,v,angle);
    legs(kit,j,suit);
    coatFront(kit,suit,j);
    yield;
    watching(kit,suit,j);
    yield;
    look(kit,suit,j);
    const standing=j===2;
    const reach=standing ? .04:j===0 ? .26:.214;
    const d=angle*PI/180;
    block(u+cos(d)*reach,v+sin(d)*reach,standing ? .274 : j===0 ? .432 : .407,.296,head[1]+.132,angle);
    yield;
  }
}
