// Offline sections. Start on B2 501 and take the normal there. A2 lane
// centres on opposite sides must bracket that same median at the same level.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { python } from './python.mjs';

const ref='657649b55caa501460f009686f20dc0753d8617b';
const {abs,hypot}=Math;

export function survey(x,z,radius,root,layers='A2,B2') {
  const args=['scripts/hd-survey.py',...root?['--root',root]:['--ref',ref],
    '--world',x,z,'--radius',radius,'--layers',layers,'--format','game'];
  const {features}=JSON.parse(execFileSync(python,args.map(String),{
    encoding:'utf8',maxBuffer:16<<20,env:{...process.env,PYTHONUTF8:'1'}}));
  function feature(id) {
    const found=features.filter(f=>f.properties.id===id);
    assert.equal(found.length,1,id);
    const [{properties:p,geometry:{coordinates}}]=found;
    assert.equal(coordinates.length,1);
    return {p,points:coordinates[0]};
  }
  function line(id) {
    const record=feature(id);
    assert.deepEqual(record.p.warnings,[],id);
    return record;
  }
  // A single flagged jump may have a continuous parallel reference.
  // Keep XY and the source flags intact. Reject other warnings and
  // require a gentle corrected grade even outside the repaired span.
  function level(id,reference) {
    const {p,points}=feature(id);
    assert.deepEqual(p.warnings,['steep_step']);
    const flat=points.map(([x,z,h])=>{
      const y=reference(x,z,h);
      assert.ok(abs(y-h)<.27,id);
      return [x,z,y];
    });
    for(let i=1;i<flat.length;i++) {
      const [x,z,h]=flat[i-1],[X,Z,H]=flat[i];
      assert.ok(abs(H-h)<.08*hypot(X-x,Z-z),id);
    }
    return {p,points:flat};
  }
  function lanes(ids,number) {
    let end;
    const points=[];
    for(const id of ids) {
      const {p,points:q}=line(id);
      assert.equal(p.layer,'A2');
      assert.equal(+p.laneno,number);
      if(end) {
        assert.equal(p.fromnodeid,end,'Disconnected A2 link '+id);
        const [a,b,h]=points.at(-1),[u,v,y]=q[0];
        assert.ok(hypot(a-u,b-v,h-y)<.15,'Discontinuous A2 route '+id);
      }
      end=p.tonodeid;
      points.push(...q.slice(points.length?1:0));
    }
    return points;
  }
  function paired(forward,backward) {
    const marks=ids=>features.filter(f=>+f.properties.kind===501 &&
      ids.includes(f.properties.r_linkid)).map(f=>line(f.properties.id).points);
    return [marks(forward),marks(backward)];
  }
  return {lanes,paired,line,level};
}

function intersect(path,x,z,u,v) {
  for(let i=1;i<path.length;i++) {
    const [a,b,h]=path[i-1],[c,d,y]=path[i];
    const p=(a-x)*u+(b-z)*v,q=(c-x)*u+(d-z)*v;
    if(p*q>0 || p===q)continue;
    const t=p/(p-q);
    return [(b-z+(d-b)*t)*u-(a-x+(c-a)*t)*v,h+t*(y-h),Math.sign(q-p)];
  }
}

export function sections([forward,backward],marks) {
  // x is monotone on this bend. In the short unpainted crossing, interpolate
  // the axis only, between the two innermost connected A2 tracks.
  function axis(x) {
    const [a,b]=marks.map(group=>group.map(path=>intersect(path,x,0,1,0)).find(Boolean));
    const [f,g]=[forward,backward].map(paths=>intersect(paths[0],x,0,1,0));
    assert.ok(f && g && f[0]>g[0] && f[2]===1 && g[2]===-1,'Direction at '+x);
    if(!a || !b) {
      assert.ok(abs(f[1]-g[1])<.7 && f[0]-g[0]<5.6,'Divided road at '+x);
      return (f[0]+g[0])/2;
    }
    assert.ok(a[0]>=b[0] && a[0]-b[0]<1.4 && a[0]<f[0] && b[0]>g[0] &&
      abs(a[1]-b[1])<.7,'501 pair at '+x);
    return (a[0]+b[0])/2;
  }

  return x=>{
    const z=axis(x),dz=axis(x+3)-axis(x-3),len=hypot(6,dz),u=6/len,v=dz/len;
    let height;
    function offsets(paths,dir) {
      return paths.map(path=>{
        const hit=intersect(path,x,z,u,v);
        assert.ok(hit && hit[2]===dir && dir*hit[0]>0,'Missing lane at '+x);
        height??=hit[1];
        assert.ok(abs(hit[1]-height)<.85,'Different grade at '+x);
        return dir*hit[0];
      });
    }
    return {x,z,u,v,right:offsets(forward,1),left:offsets(backward,-1)};
  };
}
