// Alternating leaves curve out from successive joints. Shorter
// blades surround the tassel. A low ear points up from the stalk.
const {sin,cos,PI}=Math;

function leaf(k,r,x,y,z,a,length,width,up,tone){
  const c=cos(a),s=sin(a),twist=(r()-.5)*1.52;
  const p=(t,w)=>{
    const roll=t*twist,h=(up*t*1.71-1.114*t*t)*length;
    const v=width*w,d=t*length;
    return [x+c*d-s*v*cos(roll),y+h+sin(roll)*v,z+s*d+c*v*cos(roll)];
  };
  const rise=p(.26,-.79),edge=p(.26,.79),b=p(.63,-1),d=p(.63,1);
  k.face(p(0,0),rise,edge,null,tone);
  k.face(rise,b,d,edge,tone,null,.88);
  k.face(b,p(1,0),d,null,tone);
}

const cream=0xffe5a4;
export function stalk(k,r,x,base,z,h){
  const dx=(r()-.5)*.17,dz=(r()-.5)*.135;
  const p=(t,v=0,w=0)=>[x+t*dx+w,base+h*t,z+t*dz+v];
  const rind=0xb2bd86;
  for(const [u,v]of [[.019,0],[0,.019]]){
    k.face(p(0,u,v),p(0,-u,-v),p(.929,-u*.43,-v*.43),p(.929,u*.43,v*.43),rind);
  }
  const side=r()*6.28;
  for(let i=0;i<9;i++){
    const t=.185+i*.081;
    const a=side+i*PI+r()*.8;
    const len=(.4+.254*sin(t*4.47)+.053*r())*h*.452;
    const shade=[0xc4caba,0xc9cbbd,0xf2f6e9,0xb1bfab][i%4];
    leaf(k,r,...p(t),a,len,.044+.033*r(),.514+.436*t,shade);
  }
  for(let j=-2;j<=2;j++){
    const a=j*1.673,b=j*.058;
    const t=.996-.017*Math.abs(j);
    k.face(p(.896),p(.943,.011+.53*b,.012+b*.232),p(t,b,b*.558),null,cream);
  }
  const a=side+.435,c=cos(a),s=sin(a);
  const j=(t,l,w)=>p(t,s*l+c*w,c*l-s*w);
  for(const sign of [-1,1]){
    k.face(j(.451,0,0),j(.487,.089,.037*sign),j(.543,.134,-.02*sign),
      j(.53,.063,-.037*sign),0xdee2a1);
  }
  k.face(j(.511,.117,.019),j(.516,.123,-.021),j(.569,.166,0),null,0xe4b05d);
}
