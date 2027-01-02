// Runs only in the local game, after the other viewport has asked for
// YRD1. Never replay a bell strike, a wish or a picnic decision here.
export function installYards() {
  const rigs=new WeakMap();
  function pose(T,part,attr,point) {
    if (!attr || !part?.rest || !Number.isInteger(part.from) || part.from<0 || part.n<3 ||
        part.rest.length!==part.n*3 || part.from+part.n>attr.count) return;
    const at=(i,p)=>p.fromBufferAttribute(attr,i+part.from);
    const saved=(i,p)=>p.fromArray(part.rest,i*3);
    const axis=(read,i,j,k)=>{
      const a=read(i,new T.Vector3()),x=read(j,new T.Vector3()).sub(a).normalize();
      const z=x.clone().cross(read(k,new T.Vector3()).sub(a));
      if (!(z.lengthSq()>1e-6)) return;
      z.normalize();
      const basis=new T.Matrix4().makeBasis(x,z.clone().cross(x),z);
      return new T.Quaternion().setFromRotationMatrix(basis).normalize();
    };
    let rig=rigs.get(part);
    if (!rig) {
      // Choose a long baseline and the point furthest off it once,
      // independently of triangle order and the current motion.
      const v=new T.Vector3();
      function far(first,line) {
        const a=saved(first,new T.Vector3());
        let best=0,score=0;
        for (let n=0;n<part.n;n++) {
          const d=saved(n,v).sub(a);
          const value=(line?d.cross(line):d).lengthSq();
          if (value>score) {best=n;score=value;}
        }
        return best;
      }
      const i=far(0),j=far(i),line=saved(j,new T.Vector3()).sub(saved(i,v)).normalize();
      const k=far(i,line);
      const rest=axis(saved,i,j,k);
      if (!rest) return;
      rig={i,j,k,inverse:rest.invert(),pivot:saved(i,new T.Vector3())};
      rigs.set(part,rig);
    }
    if (rig.attr!==attr || rig.version!==attr.version) {
      const q=axis(at,rig.i,rig.j,rig.k);
      if (!q) return;
      q.multiply(rig.inverse);
      const p=at(rig.i,new T.Vector3()).sub(rig.pivot.clone().applyQuaternion(q));
      Object.assign(rig,{attr,version:attr.version,p,q:q.toArray()});
    }
    const {p,q}=rig;
    // The source puts the unlit wish lantern below the map.
    if (!(p.y>-400)) return;
    const centre=point(p.x,p.y,p.z);
    if (centre.every(x=>Math.abs(x)<4000) && q.every(Number.isFinite)) return {centre,q};
  }
  globalThis.__koopYards=(g,point)=>{
    const live=g.places?.live;
    if (!live?.get) return;
    const entry=live.get('bongeunsa-yard'),park=live.get('forest-park')?.part;
    if (!entry?.part?.W && !park?.B) return;
    let mats,flow,poses;
    const phase=park?.mat?.water?.map?.offset?.y;
    if (park?.B?.still?.visible && Array.isArray(park.B.mats) &&
        Number.isFinite(phase) && phase>=0 && phase<=1) {
      mats=0;
      for (const mat of park.B.mats) if (mat.on!==false && Number.isInteger(mat.i) && mat.i>=0 && mat.i<16) mats|=1<<mat.i;
      flow=phase;
    }
    const soft=entry?.K?.meshes?.find(o=>o.name==='place-bongeunsa-yard-glow');
    const movers=entry?.part?.W?.movers;
    if (soft?.visible && movers) {
      const attr=soft.geometry.attributes.position;
      poses=['log','ladle','lamp','chime'].map(name=>pose(g.THREE,movers[name],attr,point));
    }
    if (poses || mats!==undefined) return {mats,flow,poses};
  };
}
