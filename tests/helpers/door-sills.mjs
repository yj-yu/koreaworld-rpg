// Read the entrance in the delivered collision data and hit the actual
// GLB, including its quantisation. The two lifts on a shared lot may
// front streets with very different grades.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {heightAt} from '../../scripts/bake-props.mjs';

const {meta}=JSON.parse(readFileSync('public/data/landmarks-meta.json'));

export function checkSills(sites,site,point,ray,count=1,centres=[0]){
  const [id]=[...sites].find(([,s])=>s===site);
  const {coll}=meta.find(t=>t.id===id);
  const entrances=coll.filter(t=>{
    if(t.pts?.length!==4||!Number.isInteger(t.lift))return false;
    const [a,b,c]=t.pts;
    const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
    return Math.abs(length(a,b)-11.2)<.004&&Math.abs(length(b,c)-.912)<.004;
  });
  assert.equal(entrances.length,count,id+' fitted entrances');
  for(const {pts,low} of entrances){
    const [a,,q,r]=pts.map(p=>point(...p));
    const centre=r.clone().lerp(q,.5);
    const inward=a.sub(r).normalize(),along=q.sub(r).normalize();
    for(const offset of centres)for(const side of [-1,1])for(const x of [.12,.29,.46,.62,.77,.91]){
      const u=offset+side*x;
      const wall=centre.clone().addScaledVector(along,u);
      const plate=wall.clone().addScaledVector(inward,-.035);
      const grade=heightAt(plate.x,plate.z);
      assert.ok(centre.y+low<grade,id+' collision starts above grade');
      // Near the paving the ray must meet the projecting trim. Just
      // above it the first visible material must be the door glass.
      for(const [y,plane] of [[.02,plate],[.092,plate],[.146,wall]]){
        const start=wall.clone().addScaledVector(inward,-1).setY(grade+y);
        const hit=ray(start,inward);
        const gap=Math.hypot(hit.x-plane.x,hit.z-plane.z);
        assert.ok(gap<.009,id+' at '+u+' m, height '+y+' m, error '+gap);
      }
    }
  }
}
