// The cross rails follow the middle ditch. The chalk marks on the
// posts, offset piles and low paired flumes come from the two views
// of the pans south of the railway.
import {random,salt,beam} from './north-hwado-paint.js';

const {cos,sin,PI}=Math;
const tau=PI*2,sides=[-1,1],pine=0x866044,raw=0x926744,tar=0x443e37;
const lime=0xe2d9be,iron=0x575448,night=0x54483d;

function cone(k,x,z,height,radius,seed,n){
  const r=random(seed),base=.039;
  const top=[x+radius*(r()-.5)*.281,base+height,z+radius*(r()-.5)*.274];
  const edge=[],lip=[];
  const ink=[0xfbf9ee,0xf9f6e8,0xf3ebd5,0xfcfaf3];
  for(let i=0;i<n;i++){
    const a=i*tau/n+.019*seed,u=cos(a)*radius,v=sin(a)*radius;
    const s=.913+.188*r();
    edge.push([x+u*s,base,z+v*s*1.23]);
    lip.push([x+u*.772,base+height*(.157+.147*r()),z+v*.949]);
  }
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    k.face(edge[j],edge[i],lip[i],lip[j],0xe9e0cd,salt,.742);
    k.face(lip[j],lip[i],top,null,ink[(i+seed)%4],salt,.926);
  }
}

function pile(k,block,x,z,h,w,i,near=false){
  cone(k,x,z,h,w,i,near?13:8);
  block(x,z,w*1.549,w*1.907,h);
  if(!near)return;
  // Crystals scraped down the outside of the pile.
  const r=random(91+i);
  for(let j=0;j<17;j++){
    const a=r()*tau,b=w*(.799+r()*.461);
    const u=x+cos(a)*b,v=z+1.19*sin(a)*b;
    const d=.027+.127*r(),p=[u,.057+d*.264,v];
    k.face([u-d,.049,v-.67*d],[u,.049,v+d],[u+d,.049,v-.83*d],p,
      j%3?0xeee4d1:0xfffcf6);
  }
}

function winch(k,block,z,h){
  const x=-.994;
  block(x,z,.219,.263,h);
  k.box(x,.681,z,.203,1.061,.209,lime,beam);
  k.box(x,1.105+(h-1.105)*.5,z,.179,h-1.105,.186,pine,beam);
  k.box(-.21,h-.234,z,1.811,.147,.162,pine,beam);
  for(const i of [-1,1]){
    k.box(x,h-.231,z+i*.092,.207,.219,.032,iron);
    k.front(x,h-.231,z+i*.117,.071,.071,0xb2aa92);
    // Thin diagonal supports are split about the pole.
    const v=z+i*.049;
    k.face([x,1.074,v],[x-.068,1.024,v],[.34,.15,v],[.421,.15,v],lime);
  }
  k.box(-.239,.153,z,1.75,.114,.127,lime,beam);
  k.front(-.287,h-.257,z+.085,1.416,.038,raw);
  // Cord, cleat and small sluice board. Neither side lane closes.
  k.box(.463,h-.231,z,.076,.288,.179,night);
  k.box(.469,(h+.069)/2,z,.024,h-.598,.024,tar);
  k.box(.478,.294,z,.087,.247,.095,lime);
  k.box(.019,.097,z,1.293,.128,.184,lime,beam);
  k.box(.015,.066,z+.144,1.298,.118,.129,night);
}

function smallPost(k,x,z){
  k.box(x,.927,z,.125,1.803,.152,raw,beam);
  k.front(x,.397,z+.081,.134,.735,lime);
  k.box(x+.483,1.721,z,1.213,.149,.121,pine);
}

export function* flumes(k,block){
  let i=0;
  for(const n of sides){
    let last;
    for(const [j,v] of [10.78,25.26,40.79,57.26].entries()){
      const z=v*n,h=2.583+.107*(j%3);
      winch(k,block,z,h);
      if(last){
        const a=last[0],b=last[1];
        // Sag gently between supports.
        const line=t=>[-1.017,b+t*(h-b)-.214*sin(PI*t),a+t*(z-a)];
        for(let l=0;l<4;l++){
          const p=line(l/4),q=line((l+1)/4);
          k.face(p,q,[q[0],q[1]-.023,q[2]],[p[0],p[1]-.023,p[2]],night);
        }
      }
      last=[z,h];
      for(const s of sides){
        const x=s*(3.551+.164*(j%2));
        pile(k,block,x,z-.317*s,.699+.142*(i%3),.91+(i%2)*.076,91+i++,j<2);
      }
    }
    yield;
  }
  for(const x of [-110,-55,55,110]){
    for(const j of [-1,1]){
      for(const [i,d] of [14.281,31.226,52.447].entries()){
        const z=j*d;
        if(i===1){
          smallPost(k,x-.62,z);
          block(x-.62,z,.197,.203,1.83);
        }
        if(!(i===2&&x<0&&j===1))
          pile(k,block,x+(i%2?2.68:-2.402),z,.954+(x===55?.496:.217),1.39,43+i);
      }
    }
    yield;
  }
}
