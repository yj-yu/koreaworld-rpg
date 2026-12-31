import {fanlight} from './north-kowon-windows.js';
import {crown} from './north-kowon-crown.js';
import {stone,wall} from './north-kowon-paint.js';

const x=22.517,z=-13.262,r=5.1,arc=.157;
const {sin,cos,PI}=Math;
export function* kiosk(k,read,block){
  const y=read(x,z)+.126;
  k.place(x,y,z,0);
  k.box(0,-.139,-.076,5.607,.428,3.784,0x908778,stone);
  k.box(0,1.438,-.168,5.017,2.831,2.883,0x75af9e,wall);
  const ring=(i,h,d)=>[sin(i*arc)*(r+d),h,cos(i*arc)*(r+d)-r+1.793];
  // A convex counter and the projecting eaves follow the same arc.
  function layer(a,b,d,t,hue,cap){
    for(let i=-3;i<=3;i++){
      const l=i-.5,m=i+.5;
      k.face(ring(l,a,d),ring(m,a,d),ring(m,b,t),ring(l,b,t),hue);
      if(cap)k.face(ring(l,b,t),ring(m,b,t),[0,b,-1.719],null,hue);
      if(t>d)k.face(ring(l,a,d),ring(m,a,d),ring(m,a,0),ring(l,a,0),hue);
    }
  }
  layer(.041,2.716,0,0,0x77b4a5);
  layer(-.028,.169,.148,.118,0x7e7563);
  layer(.993,1.036,.365,.365,0x6f6254,true);
  layer(1.037,1.065,.348,.353,0xb9ab90,true);
  layer(2.58,2.859,.111,.442,0x72a898);
  layer(2.859,2.984,.442,.451,0xdad8c7,true);
  k.box(0,2.922,-.177,5.721,.126,3.646,0xded9c9);
  k.box(0,2.816,-.169,5.446,.116,3.401,0x548b7e);
  for(const s of [-1,1]){
    k.box(2.544*s,1.43,-.083,.187,2.726,3.235,0x76ae9e);
    k.box(2.569*s,.137,-.087,.188,.186,3.291,0x887d71);
    k.box(2.632*s,2.636,-.178,.053,.067,3.266,0xb6bbaa);
  }
  // Service door at the back.
  k.box(.452,1.164,-1.674,1.167,2.219,.141,0x5c8172);
  k.box(.451,1.174,-1.762,1.022,2.085,.057,0x98c7b7);
  k.box(.936,1.246,-1.801,.042,.134,.063,0x725540);
  block(x,y-.166,z-.035,5.466,3.66,3.199);
  yield;
  for(let b=-2;b<=2;b++){
    const [u,h,v]=ring(b,0,.018);
    k.place(x+u,y+h,z+v,-b*arc*180/PI);
    fanlight(k,2+b);
    yield;
  }
  k.place(x,y+3.067,z+.91,0);crown(k);
}
