// Open steel radio tower and dishes above the office block.
// Model the mast independently of the helipad and the lift.
import { Vector3 } from 'three';
const {cos,sin,PI}=Math;
const dark=0x303e4b,steel=0x73818f,silver=0xb6c2c4;
const axis=new Vector3(0,1,0);
const east=new Vector3(1,0,0);

function tube(kit,start,end,r,tint,n=4){
  const a=new Vector3(...start),b=new Vector3(...end);
  const dir=b.clone().sub(a).normalize();
  const u=dir.clone().cross(Math.abs(dir.y)>.96?east:axis).normalize();
  const v=dir.clone().cross(u);
  const knot=(p,i)=>p.clone().addScaledVector(u,r*cos(i*2*PI/n))
    .addScaledVector(v,r*sin(i*2*PI/n)).toArray();
  for(let i=0;i<n;i++)kit.face([knot(a,i),knot(a,i+1),knot(b,i+1),knot(b,i)],tint);
}

// Dishes face out from the mast. A shallow bowl sits on a pedestal
// with a receiver above the centre and thin radial supports.
function dish(kit,x,z,y,r,a){
  const u=new Vector3(cos(a),0,sin(a));
  const v=new Vector3(-.65*sin(a),.76,.65*cos(a)).normalize();
  const d=v.clone().cross(u),centre=new Vector3(x,y,z);
  const at=(t,b,h)=>centre.clone().addScaledVector(u,t).addScaledVector(v,b)
    .addScaledVector(d,h).toArray();
  const point=(i,h)=>at(r*cos(i*PI/8),r*sin(i*PI/8),h);
  const cap=at(0,0,.68*r);
  for(let i=0;i<16;i++){
    const p=point(i,r*.23),q=point(i+1,r*.23);
    kit.face([at(0,0,0),q,p],0xe0e4de);
    kit.face([at(0,0,-.096),point(i,.23*r-.078),point(i+1,.23*r-.078)],steel);
    kit.face([p,q,point(i+1,.23*r-.078),point(i,.23*r-.078)],silver);
    if(i%4===0)tube(kit,p,cap,.043,dark,3);
  }
  tube(kit,cap,at(0,0,r*.81),r*.078,steel,6);
}

function spire(kit){
  const {site:{tip},rect,solid,volume,proxy,uv}=kit;
  const x=45.21,z=.51;
  solid(rect(42.43,48,-2.39,3.41),104,110.14,steel,silver);
  const corner=(a,y,k)=>[x+cos(a*PI/2+PI/4)*k,y,z+sin(a*PI/2+PI/4)*k];
  const radius=y=>2.28-(y-110.14)*.035;
  const n=10;
  for(let j=0;j<n;j++){
    const a=110.14+j*3,b=a+3;
    for(let i=0;i<4;i++){
      const p=corner(i,a,radius(a)),q=corner(i,b,radius(b)),r=corner(i+1,b,radius(b));
      tube(kit,p,q,.156,silver);
      tube(kit,r,q,.084,steel,3);
      const left=j%2?p:corner(i+1,a,radius(a));
      tube(kit,left,j%2?r:q,.092,dark,3);
    }
  }
  volume(kit.circle(x,z,2.06,10),110.14,140.14);
  proxy([x-1.36,x+1.36,z-1.36,z+1.36,109.97,140.14,steel],0);
  for(const [y,r] of [[111.36,3.76],[131.52,3.38],[137.46,2.92]]){
    const plan=kit.circle(x,z,r,12);
    solid(plan,y-.23,y,dark,steel);
    for(const [i,w] of kit.sides(plan).entries()){
      const point=(s,h)=>w.p(s,h);
      tube(kit,point(0,y+.96),point(w.length,y+.96),.056,silver,3);
      if(i%2===0)tube(kit,point(0,y),point(0,y+.96),.046,steel,3);
    }
  }
  for(const [a,y] of [[0,118],[1.91,122.68],[3.8,126.24],[4.85,128.54]]){
    const p=[x+sin(a)*1.81,y,z-cos(a)*1.81];
    tube(kit,[x,y,z],p,.23,dark);
    dish(kit,p[0],p[2],y,1.17,a);
  }
  const core=rect(x-.35,x+.35,z-.35,z+.35);
  solid(core,110.13,tip-.68,dark,steel);
  for(const w of kit.sides(core))w.surface(0,w.length,tip-.68,tip,0,uv('beacon'));
  kit.roof(core,tip,0xe34e2a);
  volume(core,tip-.68,tip);
  proxy([x-.35,x+.35,z-.35,z+.35,140.14,tip,dark],0);
}

export function broadcastRoof(kit){
  spire(kit);
  const {rect,volume,block}=kit;
  for(const [x,z,r,a] of [[7.1,6.55,2.34,2.57],[8.81,-6.68,2.09,.73],
    [21.22,3.73,3.31,2.68],[20.97,-7.25,1.87,.63],[34.37,-6.19,2.51,.02]]){
    const y=105.1+r;
    block(x-.64,x+.64,z-.64,z+.64,104,y,steel,silver);
    dish(kit,x,z,y,r,a);
    volume(rect(x-r,x+r,z-r,z+r),104,y+.9*r);
  }
}
