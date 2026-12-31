export const cuts=[[-.722,.054,.049],[-.61,0,.057],[-.243,0,.046],
    [.204,0,.046],[.631,0,.062],[.776,.029,.063],[.892,.102,.039]];

const contacts=[];
for(const [f,h,w]of cuts)if(h===0){
  for(const x of [-.176,.176])contacts.push([x-w,f],[x+w,f]);
}

// Align a rigid pair of skis with the local cross slope as well as
// the fall line. Lift to the highest contact under either running edge
// where two triangles meet, using the raised ends only for the bend.
export function board(T){
  const across=new T.Vector3(),up=new T.Vector3(),front=new T.Vector3();
  return function plant(ground,{u,v,du,dv},mat){
    const lateral=(ground(u+.28*dv,v-.28*du)-ground(u-.28*dv,v+.28*du))/.56;
    const pitch=(ground(u+.62*du,v+.62*dv)-ground(u-.62*du,v-.62*dv))/1.24;
    front.set(du,pitch,dv).normalize();
    across.set(dv,lateral,-du);
    up.crossVectors(front,across).normalize();
    across.crossVectors(up,front);
    let h=-Infinity;
    for(const [w,f]of contacts){
      const y=ground(u+w*across.x+f*front.x,v+w*across.z+f*front.z);
      h=Math.max(h,y-f*front.y-w*across.y);
    }
    mat.makeBasis(across,up,front);
    mat.setPosition(u,h+.004,v);
  };
}
