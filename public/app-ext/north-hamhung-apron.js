// The footpath and the near carriageway diverge slightly. Span
// the low strip between them and tuck the far end under the road.
const lip=12.486;
export function* aprons(k,strips,ground){
  function jamb(u,y){
    const v=13.226-.01781*u;
    return {u,v,y,top:ground(u,v)+.222};
  }
  for(let i=0;i<strips.length;i++){
    const edge=strips[i],u=i-34;
    const y=edge.base+(edge.gap?.093:.152),r=edge.slope*.5;
    const a=jamb(u,y-r),b=jamb(u+1,y+r);
    const A=[u,a.y,lip],B=[u,a.top,a.v],C=[u+1,b.top,b.v],D=[u+1,b.y,lip];
    k.face(D,A,B,C,i%7?0x999384:0x918b7f);
    for(const [l,t]of [[A,B],[C,D]]){
      k.face([l[0],l[1]-.25,l[2]],[t[0],t[1]-.25,t[2]],t,l,0x7b7469);
    }
    edge.ends=[a,b];
    if(i%7===0)yield;
  }
}
export function grade(edge,x,z){
  const [a,b]=edge.ends,u=x-a.u,r=a.v-lip,s=b.v-lip;
  const w=r*(1-u)+s*u,v=z-lip;
  if(v>w)return;
  if(v<=r*(1-u)){
    const f=v/r;
    return a.y*(1-u-f)+a.top*f+b.y*u;
  }
  const g=(w-v)/s;
  return a.top*(1-u)+b.top*(u-g)+b.y*g;
}
