// The hem travels with the knees. Three rigid cross sections keep
// the pleats continuous while the stride widens through a turn.
const {PI,cos,sin,sqrt,sign,min,max,abs}=Math;
const rows=[.025,-.123,-.269,-.281];
const navy=[0x3c4756,0x454e60,0x737b8e];
function corner(t){
  return sign(t)*sqrt(abs(t));
}
export function pleats(k,part){
  part('belt');part('seam');part('hem');
  function p(i,j){
    const a=2*PI*i/40,r=i%2?1.055:1;
    return [r*corner(cos(a)),rows[j],r*corner(sin(a))];
  }
  for(let j=0;j<3;j++)for(let i=0;i<40;i++){
    k.face(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),navy[j],null,.78);
  }
}
// Cross-section vertices at a shared edge must have the same joint
// on both triangles. The three sections have an identity bind pose.
export function seams(mesh,groups,index=1){
  const hem=groups.findIndex(row=>row[0]===index+'/hem');
  const {position,skinIndex}=mesh.geometry.attributes;
  const start=groups[hem][2];
  for(let i=start;i<position.count&&skinIndex.getX(i)===hem;i++){
    const y=position.getY(i);
    skinIndex.setX(i,y>0?hem-2:y>-.19?hem-1:hem);
  }
}

export function drape(j){
  const a=j.shin1.position,b=j['shin-1'].position,h=j.body.position.y;
  j.belt.position.set(0,h,0);j.belt.scale.set(.139,1,.167);
  function layer(joint,d,r){
    const s=min(1,d/(h-a.y)),t=min(1,d/(h-b.y));
    const x=a.x*s,y=b.x*t;
    const u=.094+(a.z-.094)*s,v=-.094+(b.z+.094)*t;
    joint.position.set((x+y)*.5,h,(u+v)*.5);
    joint.scale.set(max(.157,r+abs(x-y)*.52),1,max(.199,r+(u-v)*.5));
  }
  layer(j.seam,.123,.114);
  layer(j.hem,.276,.126);
}
