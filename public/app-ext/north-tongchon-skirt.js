const {sin,cos,PI,min,max,abs}=Math;
const ash=0x666065,fold=0x514c51;

export function pleats(k,add){
  add('waist');add('knees');add('hem');
  for(let j=0;j<32;j++){
    const p=(i,h)=>{
      const a=(j+i)*PI/16,r=1-((i+j)%2)*.084;
      return [r*cos(a),h,r*sin(a)];
    };
    const bands=[[-.655,-.627,fold],[-.627,-.582,0x7b737a],[-.582,-.346,j%2?ash:fold],
      [-.346,-.041,j%2?ash:0x59555d],[-.041,.026,fold]];
    for(const [a,b,col] of bands)k.face(p(1,a),p(0,a),p(0,b),p(1,b),col,null,.833);
  }
}

// Three fabric rings expand around the knees and ankles, with a narrow
// cuff still hanging clear of both shoes on the return turn.
export function drape(mesh,j){
  const {skinIndex:id,position:p}=mesh.geometry.attributes;
  const first=mesh.skeleton.bones.indexOf(j.hem);
  for(let i=0;i<id.count;i++)if(id.getX(i)===first){
    const h=p.getY(i);
    id.setX(i,h>-.22?first-2:h>-.54?first-1:first);
  }
  return (angle,sway)=>{
    const c=cos(angle),s=sin(angle),hip=j.jacket.position;
    function pose(name,h,a,b,rise,width){
      const joint=j[name];
      const local=q=>s*(q.x-hip.x)+c*(q.z-hip.z);
      const l=local(a),r=local(b),along=.463*(l+r);
      const side=(a.x-b.x)*c-(a.z-b.z)*s;
      joint.position.set(hip.x+s*along+c*sway,hip.y+rise,hip.z+c*along-s*sway);
      joint.rotation.set(0,angle,0);
      joint.scale.set(max(width,abs(side)*.627+.102),1,h+.521*abs(l-r));
    }
    j.waist.position.copy(hip);
    j.waist.rotation.set(0,angle,0);
    j.waist.scale.set(.205,1,.166);
    pose('knees',.176,j['calf-1'].position,j.calf1.position,0,.236);
    pose('hem',.193,j['foot-1'].position,j.foot1.position,
      max(-.018,min(.028,.765-hip.y+.5*(j['foot-1'].position.y+j.foot1.position.y))),.262);
  };
}
