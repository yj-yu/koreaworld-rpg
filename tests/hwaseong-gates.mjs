import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateBytes} from 'gltf-validator';

const {meta}=JSON.parse(readFileSync('public/data/landmarks-meta.json'));
const {heroLandmarks,landmarkDemY}=JSON.parse(readFileSync('public/data/world-static.json'));
const model=bytes=>JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));

for(const [name,yaw,count] of [['janganmun',-2.569329,8],['paldalmun',.015757,22],
  ['hwaseomun',-1.59939,4],['changnyongmun',1.565125,20]]){
  const id='palace-kr-gate-'+name;
  const gate=meta.find(e=>e.id===id),hero=heroLandmarks.find(e=>e.id===id);
  const manifest=JSON.parse(readFileSync('contributions/assets/'+id+'.json'));
  assert.deepEqual(manifest.origin,[hero.lon,hero.lat]);
  assert.deepEqual(manifest.files,[gate.glb]);
  assert.ok(Number.isFinite(landmarkDemY[id]));
  assert.equal(gate.ry,0);
  assert.equal(gate.coll.length,count);
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const blocked=(u,v)=>{
    const x=u*c+v*s,z=v*c-u*s;
    return gate.coll.some(({pts})=>pts.every(([a,b],i)=>{
      const [r,t]=pts[(i+1)%pts.length];
      return (r-a)*(z-b)-(t-b)*(x-a)>=0;
    }));
  };
  for(const {pts} of gate.coll)for(const p of pts)assert.ok(Math.hypot(...p)<gate.r);
  for(const k of [-1,1]){
    assert.ok(blocked(k*5,0));
    const outer=name==='janganmun'?28.41:name==='paldalmun'?22.53:0;
    if(outer)assert.ok(blocked(k*4,outer));
    for(let z=-10;z<=Math.max(10,outer+2);z+=.25)assert.ok(!blocked(k*1.5,z),name+' passage '+z);
  }
  if(name==='changnyongmun'){
    assert.ok(blocked(0,18.5)&&blocked(11.35,8));
    for(let x=-16;x<=0;x+=.25)for(const z of [9,10,11])assert.ok(!blocked(x,z));
  }
  if(name==='paldalmun')assert.ok(blocked(-15,10)&&blocked(15,10));

  const bytes=readFileSync('public/'+gate.glb);
  const result=await validateBytes(bytes);
  assert.equal(result.issues.numErrors+result.issues.numWarnings,0,JSON.stringify(result.issues.messages.slice(0,3)));
  const data=model(bytes),prims=data.meshes.flatMap(m=>m.primitives);
  assert.equal(prims.length,3);
  for(const key of ['Tile courses','Temple plaques','Stone grain','Marble wash'])assert.ok(data.images.some(t=>t.name===key));
  assert.equal(data.materials.filter(m=>m.emissiveTexture).length,2);
  assert.ok(data.materials.some(m=>m.extras?.receiveShadow&&m.emissiveTexture));
  const top=Math.max(...data.nodes.filter(n=>n.mesh!=null).flatMap(n=>data.meshes[n.mesh].primitives.map(p=>
    (n.translation?.[1]??0)+(n.scale?.[1]??1)*data.accessors[p.attributes.POSITION].max[1])));
  assert.ok(Math.abs(top-hero.h)<.1,name+' height '+top);
  const tris=prims.reduce((s,p)=>s+data.accessors[p.indices].count/3,0);
  assert.ok(tris<24000&&bytes.length<=1536*1024);
}
for(let i=1;i<=29;i++){
  const {glb}=meta.find(e=>e.id==='kr-hwaseong-wall-'+i);
  const data=model(readFileSync('public/'+glb)),[m]=data.materials;
  assert.ok(m.extras.receiveShadow&&m.emissiveFactor.every(v=>v>0));
  // lamps in the ground: their pools of light are a picture of their own
  const image=t=>data.images[data.textures[t.index].source];
  assert.match(JSON.stringify(image(m.emissiveTexture)),/glow/i);assert.notDeepEqual(image(m.emissiveTexture),image(m.pbrMetallicRoughness.baseColorTexture));
}
console.log('[PASS] Hwaseong gates, archways, east approach and 29 illuminated wall segments');
