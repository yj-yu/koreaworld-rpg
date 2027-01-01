// The stair windows return down both cheeks of each projecting bay.
const tint=[0x646c70,0x586470,0x777e7e,0x686c71,0x5f686a,0x878882,0x5e6870];
export function flats({i,w,band,pane,roof},east){
  const core=east&&i%6===2,front=east&&!core;
  const tone=core?0xadafae:front?0x969ca0:0xa7a9a9;
  band(0,w,-2,roof,0,tone);
  band(0,w,roof-.42,roof,.081,0xcbcbc3,true);
  if(w<4.8)return;
  const n=core?2:Math.max(1,Math.round(w/(front?6.95:6.6)));
  for(let j=0;j<13;j++){
    const h=7.55+j*3.61;
    for(let q=0;q<n;q++){
      const x=(q+.5)*w/n;
      const half=core?1.48:front?w*.439/n:Math.min(1.74,w*.367/n);
      pane(x-half,x+half,h+.81,h+2.85,.074,tint[(j*17+i*13+q*5)%7]);
    }
  }
  if(core){
    band(w*.5-1.21,w*.5+1.21,7.2,roof-.49,.081,0x959899,true);
    for(const u of [.12,w-.12])band(u-.11,u+.11,6.4,roof-.5,.135,0xc5c6c3,true);
  }
  if(!east&&w>9.8){
    band(w/2-1.09,w/2+1.09,-1.4,4.45,.121,0x4d595c,true);
    band(w/2-1.51,w/2+1.51,4.45,4.88,.38,0xd2c7ad,true);
  }
}

function sidewalk(u){
  return u<0?Math.max(-1,Math.min(0,(u+35)*.012)):
    Math.min(2.1,Math.max(0,(u-68)*.025));
}

export function business({i,u,w,band,pane,roof},kind){
  const marble=0xb5a796,cap=0xe1d6c4;
  band(0,w,-2,roof,0,kind?0x3d6255:i<66?marble:0xa69f96);
  band(0,w,roof-.295,roof,.055,cap,true);
  if(!kind)return;
  const h=.65+sidewalk(u+w*.5);
  const trim=kind===4?0xd5cec3:kind===3?0xc6bcae:marble;
  band(0,w,4.46,6.95,.081,trim);
  band(0,w,4.46,4.79,.157,0x86776a,true);
  band(0,w,6.65,6.88,.189,cap,true);
  for(const u of [0,w-.46])band(u,u+.46,-1.5,5.1,.163,trim,true);
  if(kind===4){
    pane(3.17,w-3.17,-.21,3.84,.142,0x322e2e);
  }else if(kind===2){
    pane(w*.5-1,w*.5+1,h-1,4.15,.104,0x312e30);
  }else{
    const n=Math.max(1,Math.round(w/4.3));
    for(let j=0;j<n;j++){
      const x=w*(j+.5)/n,r=Math.min(2,w*.391/n);
      pane(x-r,x+r,h,4.02,.109,0x3c3e3e);
    }
  }
}
