// node tests/pc-rail-sites.mjs [--country]
// Test real owner tiles without opening a browser or writing user data.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { tramGrade } from '../public/app-ext/north-world.js';
import { buildRuns } from '../public/props-ext/trains.js';
import { openingOf } from '../public/structs/rail-bores/openings.js';
import { pierSite } from '../public/metro/metro-clearance.js';
import { railSites } from '../tools/pc/world/rail-sites.mjs';
import { railFixture } from './pc-rail-fixture.mjs';

const country=process.argv.includes('--country');
const near=(a,b,e=.00001)=>Math.abs(a-b)<=e;
const edgeKey=(i,p,axis)=>[p.pos[3*i+2-axis],p.pos[3*i+1],p.uv[2*i],p.uv[2*i+1],p.siteTags[2*i]];
function inspectParts(parts,tx,tz,heightAt) {
  const edges=[[],[],[],[]],hash=createHash('sha256');
  let triangles=0,bytes=0,heads=0,under=0;
  for(const {key,part:p} of parts) {
    const {pos,norm,col,idx,uv,siteTags}=p,n=pos.length/3;
    const fence=key==='railway-fence';
    assert.ok(fence || key==='railways');
    for(const a of [pos,norm,col,idx,uv,siteTags]) {
      for(const x of a) if(!Number.isFinite(x)) assert.fail('Nonfinite rail attribute');
      bytes+=a.byteLength;
      hash.update(a);
    }
    for(let i=0;i<n;i++) {
      const q=i*3,r=i*2;
      assert.ok(near(Math.hypot(norm[q],norm[q+1],norm[q+2]),1));
      assert.equal(siteTags[r],fence?60:59);
      if(fence) assert.ok(uv[r+1]>5.1&&uv[r+1]<8.9);
    }
    triangles+=idx.length/3;
    for(let j=0;j<idx.length;j+=3) {
      const a=idx[j],b=idx[j+1],c=idx[j+2];
      assert.ok(a<n&&b<n&&c<n&&a!==b&&a!==c&&b!==c);
      if([a,b,c].every(i=>uv[2*i+1]>9.22 && uv[2*i+1]<9.4)) {
        const mid=k=>(pos[3*a+k]+pos[3*b+k]+pos[3*c+k])/3;
        if(mid(1)<heightAt(tx*1000+mid(0),tz*1000+mid(2))-.01) under++;
        heads++;
      }
      for(let k=0;k<3;k++) {
        const i=idx[j+k],l=idx[j+(k+1)%3];
        for(let axis=0;axis<=2;axis+=2) {
          const v=pos[3*i+axis];
          if((v!==0&&v!==1000)||v!==pos[3*l+axis]) continue;
          edges[axis+(v?1:0)].push(JSON.stringify([edgeKey(i,p,axis),edgeKey(l,p,axis)].sort()));
        }
      }
    }
  }
  return {triangles,bytes,heads,under,hash:hash.digest('hex'),edges:edges.map(list=>list.sort())};
}
function checkSite(key,tx,tz,s) {
  const {rail,routes,scene,heightAt,streamer,parts,stats}=s;
  assert.ok(!rail.busy && rail.version>0);
  assert.ok(scene.children.every(o=>['railways','railway-masts','railway-wires'].includes(o.name)));
  const result=inspectParts(parts,tx,tz,heightAt);
  const inside=(x,z)=>Math.floor(x/1000)===tx&&Math.floor(z/1000)===tz;
  const x=tx*1000+500,z=tz*1000+500;
  const piers=rail.piersNear(x,z,708).filter(([u,v])=>inside(u,v));
  for(const [u,v] of piers) assert.ok(pierSite(streamer,u,v,heightAt(u,v),1),'Pier enters road');
  if(key==='0_6') {
    assert.equal(piers.length,9,'Dongjak viaduct');
    assert.ok(rail.deckNear(190,6864,20));
    assert.equal(result.under,0);
  }
  const expected={'182_271':6,'182_272':0,'40_136':5,'-17_269':9,'119_159':4,'145_187':0,'146_187':0};
  if(key in expected) {
    const lines=routes.lines;
    assert.ok(buildRuns(lines).length,'Original operating path');
    // A train follows the centre of its own drawn track, including over
    // an elevated deck. Its reference point is 1.44 m above that line.
    let poses=0;
    for(const line of lines) for(let i=1;i<line.length;i++) {
      const a=line[i-1],b=line[i],x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
      if(!inside(x,z)) continue;
      const y=(a[2]+b[2])/2,yaw=-Math.atan2(b[1]-a[1],b[0]-a[0]);
      assert.ok([1,2].some(kind=>{
        const p=rail.trainPose({x,z,kind,yaw});
        return p&&Math.hypot(p.x-x,p.z-z,p.y-y-1.44)<.005;
      }),'Train moved off its original grade');
      poses++;
    }
    assert.ok(poses>900);
    const platforms=routes.platforms.filter(([u,v])=>inside(u,v));
    assert.equal(platforms.length,expected[key]);
    for(const [u,v,,,length,y] of platforms) {
      const slab=rail.slabAt(u,v);
      assert.ok(length>0&&slab&&near(slab[0],y,.051),'Platform and train elevations');
    }
    assert.equal(result.under,0,'Regional rail head centre below terrain');
    result.poses=poses;
    result.platforms=platforms.length;
  }
  if(key==='32_143') {
    const b=rail.bores.find(b=>b.t.nm==='사진포터널');
    assert.ok(b&&b.lines.length&&b.lines.every(l=>l.runs.length>1));
    const opening=openingOf(b);
    assert.ok(opening.cuts.some(([rows])=>rows.some(([a,c])=>inside(a,c))));
    assert.ok(opening.Y.every(Number.isFinite));
    for(const line of b.lines) assert.ok(routes.lines.includes(line.runs));
  }
  if(key==='37_-180') assert.ok(routes.north?.length>0);
  if(key==='-111_-163') {
    let embedded=0,kerbs=0;
    for(const row of routes.trams) {
      // Repeat the original street-height query, including its one-sample
      // hold at either edge of a kerb where the road itself has ended.
      const before=row.map(([u,v,y,kind])=>[u,v,kind===1?y:heightAt(u,v)-.31,kind]);
      tramGrade(before,x,z,Infinity,streamer.collider);
      for(const [i,s] of row.entries()) {
        if(!inside(s[0],s[1])) continue;
        assert.equal(s[8],before[i][8]);
        assert.equal(s[9],before[i][9]);
        assert.equal(s[2],before[i][2]);
        if(s[8]!==2) continue;
        if(s[9]===undefined) kerbs++;
        else assert.ok(Number.isFinite(streamer.collider.roadAt(s[0],s[1],heightAt(s[0],s[1])+.45)));
        embedded++;
      }
    }
    assert.ok(embedded>500&&kerbs>0,'Tram alignment to the original street');
    result.embedded=embedded;
  }
  if(key==='-1_1') assert.ok(parts.some(p=>p.key==='railway-fence'));
  if(key!=='169_-22') assert.ok(result.heads>100 && result.triangles>1000);
  return {...result,...stats};
}

const f=await railFixture(),results=new Map();
try {
  const absent={...f.map,ground(){assert.fail('Terrain requested far from rails');}};
  assert.deepEqual(await railSites({tx:431,tz:36,map:absent}),[]);
  const keys=['182_271','182_272','0_6','32_143'];
  if(country) keys.push('181_272','40_136','40_137','145_187','146_187','119_159',
    '-17_269','169_-22','-1_1','-1_2','37_-180','37_-179','36_-180','-111_-163');
  for(const key of keys) {
    const [tx,tz]=key.split('_').map(Number);
    const site=await f.cell(tx,tz);
    let read,started=performance.now();
    const parts=await site.draw(s=>{
      const ms=Math.round(performance.now()-started);
      read={ms,...checkSite(key,tx,tz,s)};
    });
    if(key==='169_-22') {
      assert.equal(parts.length,0,'No invented street-level platform over Gangneung');
      continue;
    }
    assert.ok(read);
    const {edges,hash,...summary}=read;
    results.set(key,edges);
    console.log(key,JSON.stringify(summary));
    if(key==='182_272') {
      const repeated=await site.draw();
      assert.equal(inspectParts(repeated,tx,tz,()=>-Infinity).hash,hash,'Repeat build must be identical');
    }
  }
  const pairs=[['182_271','182_272',2]];
  if(country) pairs.push(['181_272','182_272',0],['40_136','40_137',2],['145_187','146_187',0],
    ['-1_1','-1_2',2],['37_-180','37_-179',2],['36_-180','37_-180',0]);
  let compared=0;
  for(const [a,b,d] of pairs) {
    const first=results.get(a)[d+1],second=results.get(b)[d];
    assert.ok(first.length>100,a+' to '+b);
    assert.equal(first.length,second.length,a+' to '+b);
    for(let i=0;i<first.length;i++) assert.equal(first[i],second[i],a+' to '+b);
    compared+=first.length;
  }
  console.log('Original rail sites OK',keys.length,'cells,',compared,'seam edges');
} finally {f.close();}
