import {random,dial,mat,boards,harvest,stack,roll,packet} from './north-musan-paint.js';

const chalk=0xeee9d8,ink=0x303b3e,tin=0xa0abad;
const fabrics=[0x9e5654,0x577a85,0x817190,0xe4be74,0x455869];
const grain=[0xefe8cf,0xce9b43,0xbf5944,0x9ba75e,0xb88659];
const ends=[[-30.21,-15.06],[-12.31,-3.01],[2.97,12.25],[15.04,29.16]];
const desk=.936;

function scales(k,x,z,back=false){
  const sea=0x467f76;
  k.box(x,.975,z,.488,.078,.483,sea);
  k.barrel(x,z,[[1.01,.201,sea],[1.209,.146,ink],[1.245,.161,sea],[1.32,.079]],9);
  k.place(x,0,z,back?180:0);
  k.box(0,1.209,.167,.296,.296,.114,sea);
  k.front(0,1.209,.227,.267,.267,0xffffff,dial);
  k.place(0,0,0,0);
  k.barrel(x,z,[[1.32,.07,tin],[1.379,.17,tin],[1.42,.23,ink],
    [1.434,.23,tin],[1.434,.211,0xc4d2d0],[1.376,.14]],10);
}

// The mouths vary in colour and height, with a folded cuff and a
// rounded heap inside. A scoop rests across one of the open sacks.
function sacks(k,x,z,i){
  const n=i%5,g=grain[n],b=desk+.41+(i%3)*.056;
  const paper=[0xe7e6d8,0xce8a8a,0xe9be9a,0xe3d6bd,0xccceb9][n];
  k.barrel(x,z,[[desk,.166,paper],[desk+.137,.229,paper],
    [b-.09,.208,paper],[b-.063,.231,paper],[b,.228,chalk],
    [b,.192,g],[b+.073,.044]],8);
  if(i===0){
    k.box(x-.004,b+.078,z-.038,.147,.076,.155,tin);
    k.box(x+.136,b+.101,z-.038,.165,.041,.048,ink);
  }
}

function fish(k,x,v){
  const n=0xc6af80;
  for(let i=0;i<6;i++){
    const u=x+.143*i;
    const h=2.149-(i%3)*.097+.049*Math.cos(x*5+i*13);
    k.box(u,(h+2.388)/2,v,.014,2.388-h,.014,n);
    const neck=[u,h,v],l=[u-.054,h-.117,v],r=[u+.055,h-.117,v],tail=[u+.018,h-.371,v-.021];
    const p=[u,h-.163,v+.041],q=[u,h-.167,v-.038];
    for(const [t,left,right] of [[p,r,l],[q,l,r]]){
      k.face(left,neck,t,null,0x858978);
      k.face(t,neck,right,null,n);
      k.face(t,right,tail,null,0xebdfb7);
      k.face(left,t,tail,null,0x949077);
    }
    k.face(tail,[u-.041,h-.433,v-.046],[u+.076,h-.433,v-.041],null,n);
  }
}

function produce(k,x,z,i){
  k.box(x,1.027,z,1.279,.181,.713,0xc29365,boards);
  const shade=[0x814f30,0xac422b,0x778543,0xd2b174][i];
  const a=x-.62,b=x+.62,u=z+.33,v=z-.33;
  k.face([a,1.124,u],[b,1.124,u],[b,1.124,v],[a,1.124,v],shade,harvest);
  for(let j=0;j<9;j++){
    const p=x+(j%3-1)*.337+(j%2)*.079,q=z+(Math.floor(j/3)-1)*.194;
    const h=i===2?.213:.119,r=i===2?.118:.104;
    k.barrel(p,q,[[1.121,r*.81,shade],[1.121+h*.65,r,i===2?0xbacc75:shade],[1.121+h,r*.47]],5);
    if(i===2)k.face([p-r,1.236,q],[p+.035,1.28,q+r],[p,1.411,q+r],null,0x608245);
  }
}

function coats(k,x,z){
  for(let j=-1;j<=1;j++){
    const u=x+.685*j,col=fabrics[j+2];
    k.box(u,2.286,z,.025,.192,.022,tin);
    k.box(u,2.187,z,.401,.033,.061,0x885e42);
    k.box(u,1.83,z,.439,.672,.075,col,roll);
    for(const n of [-1,1]){
      const l=u+n*.196,r=u+n*.294;
      k.face([l,2.166,z],[r,2.042,z],[r+n*.068,1.632,z+.04],[l+n*.019,1.641,z+.04],col);
    }
    k.box(u,1.797,z+.041,.019,.542,.017,chalk);
    k.face([u-.126,2.172,z+.046],[u,2.035,z+.071],[u+.121,2.172,z+.046],null,0xefe6cf);
  }
}

function pots(k,x,z){
  for(let i=0;i<6;i++){
    const a=x+(i%3-1)*.47,b=z+Math.floor(i/3)*.468;
    const glaze=[0x926648,0xb27b54,0x644739][i%3];
    k.barrel(a,b,[[desk,.139,glaze],[1.124,.211,glaze],[1.322,.169,glaze],
      [1.363,.137,ink],[1.405,.163,glaze],[1.428,.055]],7);
  }
}

function bundles(k,x,v,i){
  for(let j=0;j<5;j++){
    const w=.771-j*.038,u=x+.027*(j%2);
    k.box(u,desk+.063+j*.126,v,w,.124,.617,fabrics[(i+j)%5],j%2?roll:mat);
  }
}

// A partly covered block, a crate, adjoining packets and a few bare
// places. Keep the stock attached to the bench top at 0.933 metres.
function ordinary(k,r,l,h,z,i,j){
  const n=Math.floor((h-l)/2.63);
  for(let t=0;t<n;t++){
    const x=l+(h-l)*(t+.5)/n,d=.26+r()*.476;
    if(r()<.144)continue;
    if(r()<.264){
      const color=[0x687077,0x668a8f,0x7a7768][(i+t+j)%3];
      k.box(x,desk+d*.5,z,1.963,d,1.565,color);
      k.box(x,desk+d,z,2.024,.082,1.619,color);
      k.box(x-.23,desk+d*.5+.047,z,.072,d+.041,1.647,0xcbb88c);
    }else{
      const n0=(j+i+t)%4;
      k.box(x,desk+.17,z+.561,1.936,.34,.613,chalk,i<3?stack:packet);
      k.box(x,desk+.217,z-.534,1.91,.434,.631,n0?0xf8eed4:0xa7bbc6,i<2?stack:boards);
      if(t===1||t===4)k.box(x+.457,desk+.34+d/2,z+.564,.751,d,.454,0xffefcb,packet);
    }
  }
}

// Wrapped cakes and wire scourers in shallow trays at the end
// of the sundries row. Leave gaps where the concrete shows through.
function sundries(k,z){
  for(const [x,w] of [[-3.928,1.044],[-4.959,.853]]){
    k.box(x,.971,z,w,.07,.516,0xad7a51,boards);
    for(const n of [-1,1]){
      k.box(x,1.031,z+n*.249,w,.094,.024,0xc59d73);
      k.box(x+n*(w*.5-.017),1.031,z,.034,.094,.486,0x986f51);
    }
  }
  for(let i=0;i<4;i++){
    const color=[0x518e83,0x9b5251,0xe0ac47,0x6f85af][i];
    const x=-4.276+i*.233;
    for(let j=0;j<3-(i%2);j++){
      const v=z-.002+.014*((i+j)%3-1);
      k.box(x,1.047+j*.084,v,.217,.082,.348,color);
      k.box(x,1.048+j*.084,v,.11,.086,.353,0xf3dc97);
      k.front(x,1.048+j*.084,v+.18,.061,.044,color);
    }
  }
  for(const a of [-.241,0,.241]){
    const x=-4.959+a;
    for(const n of [-1,1]){
      const v=z+.101*n;
      k.barrel(x,v,[[1.006,.059,ink],[1.052,.094,tin],[1.11,.08,0x707f88],
        [1.134,.044,0x404951],[1.102,.022]],7);
    }
  }
}

export function* stock(k){
  const r=random(173713);
  for(let i=0;i<7;i++){
    const z=-28.5+8.4*i;
    for(const [j,[l,h]] of ends.entries()){
      if(j===0||j===3)ordinary(k,r,l,h,z,i,j);
      else if(j===1)ordinary(k,r,l,-7.7,z,i,j);
      else ordinary(k,r,8.21,h,z,i,j);
    }
    yield;
    if(i===6){
      for(let j=0;j<7;j++){
        sacks(k,-3.676-j*.552,z+.599,j);
        sacks(k,3.685+j*.555,z+.599,j+2);
      }
      scales(k,7.457,z+.568);
      scales(k,-4.883,z-.591,true);
    }else if(i===5){
      for(let n=0;n<4;n++)produce(k,(n%2?1:-1)*(3.973+Math.floor(n/2)*1.587),z+.5,n);
      sacks(k,-6.749,z+.516,1);
      sacks(k,6.419,z+.633,3);
    }else if(i===4){
      pots(k,-4.191,z+.037);
      pots(k,4.368,z-.624);
      k.box(6.634,1.24,z,2.136,.611,1.6,0xeee1cc,packet);
    }else if(i===3){
      for(const x of [-7.01,-5.851,-4.424,3.69,5.027,6.236]){
        fish(k,x,z+.029);
        k.box(x+.362,1.031,z+.433,1.107,.19,.821,0x9b7c63,boards);
      }
    }else if(i===2){
      pots(k,4.38,z);
      sundries(k,z-.543);
      bundles(k,-4.112,z+.461,2);
      bundles(k,-5.002,z+.43,3);
    }else if(i===1){
      for(const n of [-1,1]){
        k.box(n*5.079,1.119,z+.623,3.199,.364,.686,0xece8dd,stack);
        k.box(n*5.536,1.481,z+.621,2.285,.356,.684,0xefd1ac,stack);
      }
    }else{
      for(const n of [-1,1]){
        coats(k,n*5.033,z+.017);
        for(let j=0;j<4;j++)bundles(k,n*(3.887+j*.933),z+.559,j);
      }
    }
    yield;
  }
}
