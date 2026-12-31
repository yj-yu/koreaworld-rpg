import {dresses} from './north-taechon-dresses.js';
import {strip} from './north-taechon-paint.js';
// Shallow timber cases in the shop windows. The merchandise is a
// street-level interpretation. No inventory or household is simulated.
const pine=0xbd9366,milk=0xe3ddc3,iron=0x3d5759;
const ink=[0x487584,0xa44b39,0xd1a04d,0x679176,0xb87460,0xbec8b9];

function* stock(k,id,i){
  const slot=(x,y,w,h,col,z=.042,d=.109)=>k.box(x,y+h/2,z,w,h,d,col);
  function shelf(y){
    k.box(0,y-.031,.038,1.736,.062,.179,pine);
    k.front(0,y-.018,.134,1.736,.019,milk);
    for(const x of [-.516,.516]){
      k.front(x,y-.033,.143,.151,.059,0xe0d5b3);
      k.front(x,y-.031,.15,.072,.017,0x715946);
    }
  }
  function books(y,j){
    shelf(y);
    for(let a=0;a<10;a++){
      const x=(a-4.5)*.147,b=(a+i+j*3)%ink.length;
      const h=.182+(b%4)*.028;
      slot(x,y,.14,h,ink[b]);
      if(id===5)k.front(x,y+h*.66,.101,.116,.061,milk);
      else k.front(x,y+h*.43,.101,.051,.167,0xcac395);
    }
  }
  function drinks(y,j){
    shelf(y);
    const labels=[0xe88139,0x77a04c,0x445d49,0x8e4334,0x5d4437,0xc49b56];
    for(let a=0;a<11;a++){
      const x=(a-5)*.14,b=i*3+(a<4?0:a<7?1:2);
      if(j===2){
        const h=a>2&&a<9?.258:.216;
        slot(x,y,.124,h,labels[(b+2)%6]);
        k.front(x,y+h*.65,.102,.093,.043,milk);
        continue;
      }
      const col=labels[(b+j*3)%6],h=.178+.037*((b+j)%2);
      k.barrel(x,.048,[[y,.057,col],[y+h,.057,col],[y+h+.042,.024,0xc2baba],
        [y+h+.078,.024,0xf3d6a2],[y+h+.099,.029]],6);
      k.front(x,y+h*.482,.108,.078,.064,j?0xdc5141:0xe9dba7);
      k.front(x,y+h*.491,.116,.047,.019,j?milk:col);
    }
  }
  function jars(y,j){
    shelf(y);
    for(let a=-3;a<=3;a++){
      const x=a*.194,col=ink[(j+i+a+3)%6],h=.208+((i+j)%2)*.048;
      slot(x,y,.122,h,col);
      k.front(x,y+.021,.102,.118,.019,milk);
      slot(x,y+h,.078,.049,milk);
      k.front(x,y+h*.43,.102,.083,.072,0xe5d7b0);
    }
  }
  if(id===0||id===1||id===4||id===5){
    for(const s of [-1,1])slot(s*.841,.651,.043,1.279,pine,.052,.135);
    const goods=id>=4?books:id?jars:drinks;
    goods(.724,0);
    yield;
    goods(1.123,1);
    if(i%2)goods(1.522,2);
  }else if(id===2){
    // Two mint-green barber mirrors and a ledge of bottles.
    k.front(0,1.578,-.008,1.233,1.123,pine);
    k.front(0,1.578,-.002,1.139,1.052,0x91a9a8);
    k.face([-.53,1.114,.003],[-.316,1.114,.003],[.339,2.052,.003],[.123,2.052,.003],0xb1c6be);
    jars(.945,0);
  }else if(id===3){
    k.box(0,2.063,.054,1.807,.037,.037,iron);
    if(i===1){dresses(k);return;}
    for(let a=-1;a<=1;a++){
      const x=.496*a,col=ink[(i+1+a)%6];
      slot(x,1.911,.031,.149,milk);
      for(const s of [-1,1]){
        k.face([x,1.957,.053],[x+.217*s,1.893,.053],[x+.217*s,1.919,.053],[x,1.984,.053],pine);
      }
      k.face([x-.174,1.194,.065],[x+.174,1.194,.065],[x+.189,1.886,.065],[x-.189,1.886,.065],col);
      for(const s of [-1,1]){
        const p=x+.137*s;
        k.face([p,1.617,.075],[x+.238*s,1.573,.075],[x+.212*s,1.868,.075],[p,1.909,.075],col);
        k.face([x,1.724,.083],[x+.126*s,1.901,.083],[x,1.959,.083],null,milk);
      }
      k.front(x,1.472,.081,.015,.532,0x365359);
    }
  }else if(id===6){
    for(const s of [-1,1]){
      const x=.414*s,y=1.59+.121*s;
      slot(x,y+.341,.031,2.216-y-.341,iron);
      for(let a=0;a<16;a++){
        const p=(j,r,z)=>[x+r*Math.cos(j*Math.PI/8),y+r*Math.sin(j*Math.PI/8),z];
        k.face(p(a,.311,.049),p(a,.372,.049),p(a+1,.372,.049),p(a+1,.311,.049),0x293738);
        k.face(p(a,.372,.049),p(a,.372,-.006),p(a+1,.372,-.006),p(a+1,.372,.049),0x424746);
        k.face(p(a,.024,.028),p(a,.318,.028),p(a+.095,.318,.028),null,0xb2c4be);
      }
      slot(x,y-.043,.086,.086,milk,.027,.079);
    }
  }else{
    for(let a=-1;a<=1;a++){
      const x=a*.535;
      slot(x,.684,.494,.179,pine);
      for(let j=-1;j<=1;j++){
        const col=[0x7f9c4d,0xc97844,0x55935d][(a+1+i)%3];
        k.barrel(x+j*.147,.046,[[.843,.061,col],[.925,.077,col],[.989,.042]],6);
      }
      k.front(x,.804,.105,.486,.016,milk);
    }
  }
}

export function* cases(k,n,index,bay,[x,z,turn,y]){
  for(const side of [-1,1]){
    const id=2*index+(side>0?1:0),offset=side*(n-5)*bay/2;
    const c=Math.cos(turn*Math.PI/180),s=Math.sin(turn*Math.PI/180);
    k.place(x+c*offset,y,z+s*offset,turn);
    const trim=0x355859;
    k.box(0,1.48,.082,.104,1.818,.202,trim);
    for(const sign of [-1,1]){
      k.box(2.017*sign,1.48,.071,.076,1.818,.184,trim);
      k.box(1.829*sign,.626,.081,.274,.128,.177,trim);
    }
    for(const h of [.621,2.351])k.box(0,h,.072,4.111,.076,.221,trim);
    k.box(0,2.193,.129,4.043,.042,.069,milk);
    for(const sign of [-1,1]){
      const u=offset+sign*1.036;
      k.place(x+c*u,y,z+s*u,turn);
      k.front(0,1.406,-.026,1.872,1.523,0x394d50,null,.6);
      if(id!==2)for(const [a,w]of [[-.703,.279],[-.357,.067]]){
        k.face([a,.699,-.011],[a+w,.699,-.011],[a+w+.818,2.154,-.011],[a+.818,2.154,-.011],0x506666,null,.526);
      }
      k.front(0,2.112,.064,1.491,.035,milk,strip);
      k.box(0,2.294,.048,1.969,.095,.129,0x597070);
      yield* stock(k,id,sign>0?1:0);
      yield;
    }
  }
}
