// Both rings of the skirt move over the knees. Keep the waistband
// aligned with the jacket and the lower edge clear of the shins.
const {PI,cos,sin,max,abs}=Math;
export function skirt(k,part,joins,i){
  const top=part('waist'),hem=part('skirt');
  const n=20,tint=[0x344f8e,0x364d79,0x3e5990][i%3];
  const p=(j,y)=>{
    const a=j*2*PI/n,w=j%2?.952:1;
    return [w*cos(a),y,w*sin(a)];
  };
  const start=k.count;
  for(let i=0;i<n;i++){
    k.face(p(i,0),p(i+1,0),p(i+1,1),p(i,1),tint,null,.763);
    k.face(p(i,-.034),p(i+1,-.034),p(i+1,0),p(i,0),0x233968);
    k.face(p(i,-.034),p(i+1,-.034),[0,-.034,0],null,0x152237);
  }
  joins.push([start,k.count,(x,y)=>y>0?top:hem]);
}

export function drape(j){
  const {waist,body,skirt}=j;
  const a=j.shin1.position,b=j['shin-1'].position;
  waist.position.copy(body.position);
  waist.scale.set(.138,.038,.174);
  skirt.position.set((a.x+b.x)*.465,body.position.y-.377,(a.z+b.z)*.5);
  skirt.scale.set(max(.174,.142+abs(a.x-b.x)*.577),1,
    max(.238,.134+abs(a.z-b.z)*.59));
}
