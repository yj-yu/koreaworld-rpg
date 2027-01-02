// Main pitch and two smaller roofs meeting it in valleys. The raised
// eaves return above the recessed doors at both ends.
export const bays=[[1.78,6.035],[10.43,15.2]],plate=3.04;
export const run=4.075,pitch=.505,crown=plate+run*pitch;
export const lip=.288,apex=r=>plate+r*pitch;

export function mainRoof({face},red){
  const left=-lip,right=16.75+lip,edge=plate-lip*pitch;
  const plane=(l,r,y,z)=>[[l,y,z],[r,y,z]];
  const L=plane(left,right,edge,-lip),M=plane(left,right,crown,run);
  const F=plane(left,right,edge,run*2+lip);
  face([L[0],M[0],M[1],L[1]],red);
  face([M[0],F[0],F[1],M[1]],red);
  for(const x of [0,16.75]){
    const tri=[[x,plate,0],[x,plate,run*2],[x,crown,run]];
    face(x?tri.reverse():tri,0xf3e3c7);
  }
  for(const [l,r]of bays){
    const x=(l+r)*.5,R=(r-l)*.5,y=apex(R);
    const f=9.36+lip,v=run*2-R;
    // The shingles lie just above the lower course right to the valley.
    const peak=[x,y,f],end=[x,y,v];
    for(const sign of [-1,1]){
      const u=x+sign*(R+lip);
      const a=[[u,edge,f],peak,end,[u,edge,run*2+lip]];
      face(sign>0?a.reverse():a,red);
    }
    face([[l,plate,9.36],[r,plate,9.36],[x,y,9.36]],0xf7e6c8);
  }
}

export function finish(storey,p,coll,place,top,D){
  const {x,y,z,s,c,rear}=place;
  const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
  storey.hit(0,0,1,1,top);
  const part=coll[coll.length-1];
  Object.assign(part,{pts:p,x0:Infinity,z0:Infinity,x1:-Infinity,z1:-Infinity});
  for(let j=0;j<p.length;j+=2){
    part.x0=Math.min(part.x0,p[j]);part.x1=Math.max(part.x1,p[j]);
    part.z0=Math.min(part.z0,p[j+1]);part.z1=Math.max(part.z1,p[j+1]);
  }
  part.ridge=[...at(0,D),...at(rear?16.92:16.75,D),pitch*D,D,0];
  if(rear)return;
  part.kangbuk=[x,y,z,c,s,place.id];
  // A player landing on a cross gable stands on the higher of
  // the two intersecting planes. Do not fill in the centre recess.
  for(const [l,r]of bays){
    const d=(r-l)*.5,u=(l+r)*.5;
    storey.hit(u,7.43,r-l,3.86,apex(d),plate-.19);
    coll[coll.length-1].ridge=[...at(u,9.36),...at(u,5.5),d*pitch,d,0];
  }
}
