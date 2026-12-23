// Manual checks against the rendered source. They stay out of play.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { chromium } from 'playwright';
import sharp from 'sharp';
import { buildShelterGeometry,CANOPY_DX } from '../../../src/props/bus-stops.js';
import { lampParts,LED_Y,SHELTER_LAMP } from '../../../src/props/streetlights.js';
import { localOnly } from './session.mjs';
import { openSource } from './source.mjs';
import { lampGroups,teeId } from './lamps.mjs';
import { shelterId } from './shelter.mjs';
import { encodeMesh } from '../unreal.mjs';
import { surfaceCoordinates } from '../ue-textures.mjs';
import { join } from 'node:path';
import { sceneFiles } from './scenes.mjs';
import { installScenes } from './scene-source.mjs';
import { installStopLetters } from './stop-letters.mjs';
import { streetBlock,GLYPH_CELL } from './street.mjs';
import { installStreet } from './street-source.mjs';
import { worldFrame } from './frame.mjs';
import { withLayers } from './layers.mjs';
import { encodeFrame } from './protocol.mjs';

export async function checkFixtures() {
  const meta=JSON.parse(readFileSync(new URL('../../../public/data/traffic-meta.json',import.meta.url)));
  const g=buildShelterGeometry(meta);
  // Group the web vertices by their authored material, including the route map.
  const original=[],routeMap=9;
  const {aKind,position,normal}=g.attributes;
  for(let i=0;i<position.count;i++) {
    const kind=aKind.getX(i);
    const rim=kind===6 && Math.abs(normal.getZ(i))<.1;
    (original[rim?0:kind]??=[]).push(position.getX(i),position.getY(i),position.getZ(i));
  }
  assert.ok(original[routeMap]?.length,'Missing route map on the source shelter');
  const lenses=lampParts(meta,true).filter(p=>p[8]===2);
  assert.equal(lenses.length,2);
  assert.equal(lenses[0][5],-lenses[1][5]);
  const checked=new Set();
  let vertices=0,pixels=0,worst=0;
  await lampGroups(async (id,tier,entry,category,bytes)=>{
    const mesh=await new NodeIO().readBinary(bytes);
    const root=mesh.getRoot(),nodes=root.listNodes();
    if (id===teeId){
      const led=nodes.find(n=>n.getName()==='led').getMesh().listPrimitives()[0].getAttribute('POSITION');
      for (const row of lenses) {
        let count=0,sum=0;
        for(let j=0;j<led.getCount();j++){
          const [x]=led.getElement(j,[]);
          if(Math.sign(x)===Math.sign(row[5])) {sum+=x;count++;}
        }
        assert.ok(count>0 && Math.abs(sum/count-row[5])<.00001);
      }
      assert.equal(root.listNodes().length,2);
    }
    if (id===shelterId) {
      assert.equal(nodes.length,original.length);
      assert.equal(root.listTextures().length,6,'Install Chromium to audit shelter paint');
      for (const map of root.listTextures()){
        const shade=await sharp(map.getImage()).stats();
        assert.ok(shade.channels.some(c=>c.max-c.min>15),'Flat panel '+map.getName());
        const {width,height}=await sharp(map.getImage()).metadata();
        pixels+=width*height;
      }
      for(const [i,node] of nodes.entries()){
        const prim=node.getMesh().listPrimitives()[0];
        const mat=prim.getMaterial(),coords=surfaceCoordinates(prim);
        assert.ok(original[i]?.length,'Missing source vertices for '+node.getName());
        if (i===routeMap) {
          assert.equal(node.getName(),'canopy-routemap');
          assert.equal(mat.getBaseColorTexture()?.getName(),'canopy-routemap');
          assert.ok(mat.getEmissiveTexture()===mat.getBaseColorTexture(),'Missing illuminated route map');
        }
        const blob=encodeMesh(node,prim,Boolean(mat.getBaseColorTexture()),coords,i===1);
        assert.equal(mat.getAlphaMode()==='BLEND',i===1);
        const emitted=prim.getAttribute('POSITION').getArray();
        if (tier==='base' || i>0) assert.equal(emitted.length,original[i].length);
        else assert.ok(emitted.length>original[i].length);
        if (i===6) {
          const normals=prim.getAttribute('NORMAL');
          for(let j=0;j<normals.getCount();j++) assert.ok(Math.abs(normals.getElement(j,[])[2])>.999);
        }
        const src=original[i];
        // Vertex remapping may reorder the corners. Compare with the
        // actual indexed source surface, including duplicated UV seams.
        const corners=new Set();
        for(let j=0;j<emitted.length;j+=3){
          const [x,y,z]=emitted.subarray(j,j+3);
          corners.add([x,y,z].join());
          const at=16+56*j/3;
          const error=Math.hypot(blob.readFloatLE(at)+z*100,blob.readFloatLE(at+4)-x*100,blob.readFloatLE(at+8)-y*100);
          worst=Math.max(worst,error*10);
          vertices++;
        }
        for(let j=0;j<src.length;j+=3)assert.ok(corners.has(src.slice(j,j+3).join()),node.getName());
      }
    }
    checked.add(id+'/'+tier);
    return {tier};
  });
  assert.equal(checked.size,8);
  assert.ok(worst<.001);
  console.log('[PASS] Stop fixtures, decoded vertices, artwork pixels, worst mm',checked.size,vertices,pixels,worst);
  g.dispose();
}

// Camera travel, road placement and labels run in the original game.
async function inspect({key,lat,lon,cell}) {
  const g=window.__game,o=g.manifest.origin;
  const log=(...args)=>console.log('[stops]',key,...args);
  log('loading traffic');
  await Promise.all([g.ensureTraffic(),g.ensureZones(),g.ensureRooftops()]);
  log('travel');
  const x=(lon-o.lon)*o.kx,z=(o.lat-lat)*o.kz;
  if (await g.safeTeleport(x,z,key,lat,lon)===false)throw Error('Trip refused '+key);
  const {st,scene,streamer,camera}=g;
  const origin=[Math.floor(st.pos.x/1000)*1000,Math.floor(st.pos.z/1000)*1000];
  log('settling',...origin);
  await g.settleScene(15000);
  let stops,twins,rows,board;
  const end=performance.now()+60000;
  let last=0;
  for(;;){
    streamer.update(st.pos,null,true,camera);
    streamer.flushCommits(0);
    g.zones.update(st.pos);
    g.streetlights.update(.08,st.pos,g.env.tod);
    g.busStops.update(.08,st.pos,g.env.tod);
    g.rooftops?.update(.08,st.pos,g.env.tod);
    rows=window.__koopStreet(...origin);
    stops=rows.filter(a=>a[0]===1);
    twins=rows.filter(a=>a[0]===2);
    board=scene.getObjectByName('bus-boards');
    const close=([,n,e])=>Math.hypot(st.pos.x-origin[0]-e/100,st.pos.z-origin[1]+n/100)<600;
    const ready=key==='campus'?twins.length:stops.length && board;
    const now=performance.now();
    if (now>last+5000) {
      log('canopies, doubles, board vertices',stops.length,twins.length,board?.geometry.attributes.position.count||0);
      last=now;
    }
    if (ready && rows.every(close) && !g.busStops.busy && !g.rooftops?.busy || now>end) break;
    await new Promise(r=>setTimeout(r,30));
  }
  const placed=g.busStops.stops,tees=g.streetlights.lamps.filter(p=>p.tee);
  const expected=[];
  for(const [list,src,model] of [[stops,placed,1],[twins,tees,2]])for(let i=0;i<list.length;i++){
    const p=src[i];
    expected.push([model,p.x-origin[0],p.y,p.z-origin[1],p.yaw,p.dim||1]);
  }
  const labels=[];
  if (board){
    const {position:p,uv,color}=board.geometry.attributes;
    const {data,width}=board.material.map.image;
    for(let i=0;i<p.count;i+=4) {
      const u=uv.getX(i)*width,v=uv.getY(i+2)*width;
      let alpha=0;
      for(let row=0;row<cell;row++)for(let j=0;j<cell;j++)alpha+=data[(v+row)*width+u+j];
      labels.push([(origin[1]-p.getZ(i))*100,(p.getX(i)-origin[0])*100,p.getY(i)*100,
        color.getX(i),color.getY(i),color.getZ(i),alpha]);
    }
  }
  return {key,origin,expected,rows,stops:stops.length,twins:twins.length,labels};
}

// Matching the web vertices alone can conceal stale labels on both clients.
// Check the decoded centre of each letter against an actual mounted panel.
function onBoard(shape,offset,labels,at,rows,panels) {
  const xyz=k=>labels.readFloatLE(at+16+4*k)+
    (shape.readFloatLE(offset+4*k)+shape.readFloatLE(offset+112+4*k))/2;
  const nx=shape.readFloatLE(offset+16),nz=-shape.readFloatLE(offset+12);
  for (const [kind,n,e,u,c,s] of rows) {
    if (kind!==1) continue;
    const dx=(xyz(1)-e)/100,dy=(xyz(2)-u)/100,dz=(n-xyz(0))/100;
    const facing=nx*s+nz*c;
    if (Math.abs(facing)<.999) continue;
    for(const [w,h,d,x,y,z] of panels) {
      if (Math.abs(dx*c-dz*s-x)>w/2 || Math.abs(dy-y)>h/2) continue;
      const gap=(dx*s+dz*c-z)*Math.sign(facing)-d/2;
      if (gap>0 && gap<.012) return true;
    }
  }
  return false;
}
function checkBoards(folder,labels,reference,rows) {
  const meta=JSON.parse(readFileSync(new URL('../../../public/data/traffic-meta.json',import.meta.url)));
  const panels=meta.shelterSpecs.filter(q=>[3,4,8,9].includes(q[7]));
  const asset=id=>readFileSync(join(folder,'Scene_'+id+'.ksb'));
  let glyph=0,inked=0,worst=0;
  for(let i=0;i<labels.readUInt32LE(4);i++) {
    const at=16+i*64;
    const shape=asset(labels.readUInt32LE(at+4)),pixels=asset(labels.readUInt32LE(at+8));
    const width=pixels.readUInt32LE(4),height=pixels.readUInt32LE(8);
    assert.equal(pixels.length,16+4*width*height);
    assert.equal(shape.readUInt32LE(4)%4,0);
    for(let k=0;k<shape.readUInt32LE(4);k+=4) {
      const ref=reference[glyph++];
      const offset=16+56*k;
      assert.ok(onBoard(shape,offset,labels,at,rows,panels),'Detached stop lettering '+glyph);
      for(let axis=0;axis<3;axis++) {
        const absolute=labels.readFloatLE(at+16+4*axis)+shape.readFloatLE(offset+4*axis);
        worst=Math.max(worst,Math.abs(ref[axis]-absolute)*10);
      }
      const u=Math.round(shape.readFloatLE(offset+24)*width);
      const v=Math.round(shape.readFloatLE(offset+2*56+28)*height);
      let alpha=0;
      for(let r=0;r<GLYPH_CELL;r++)for(let j=0;j<GLYPH_CELL;j++)
        alpha+=pixels.readUInt8(19+4*((v+r)*width+u+j));
      assert.equal(alpha,ref[6]);
      if (alpha) inked++;
      for(let ch=0;ch<3;ch++){
        const f=ref[3+ch];
        const rgb=Math.round(255*(f<=.0031308?12.92*f:1.055*Math.pow(f,1/2.4)-.055));
        assert.equal(pixels.readUInt8(16+4*(v*width+u)+ch),rgb);
      }
    }
  }
  assert.ok(glyph===reference.length && inked>0 && worst<.1);
  console.log('[PASS] Bus glyphs, inked, max mm',glyph,inked,worst);
}

async function limited(key,task) {
  let timer;
  try {
    return await Promise.race([task(),new Promise((_,reject)=>{
      timer=setTimeout(()=>reject(Error('Street timeout '+key)),180000);
    })]);
  } finally {clearTimeout(timer);}
}

export async function visitFixtures(save,folder) {
  const {url,close}=await openSource();
  let browser,files;
  try {
    browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,
      args:['--use-gl=angle','--use-angle=swiftshader-webgl','--enable-unsafe-swiftshader']});
    const page=await browser.newPage({viewport:{width:960,height:600},locale:'ko-KR',timezoneId:'Asia/Seoul'});
    const errors=[],external=[];
    await localOnly(page,url,external);
    page.setDefaultTimeout(150000);
    page.on('console',m=>{if (m.text().startsWith('[stops]'))console.log(m.text());});
    console.log('[stops] opening source');
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>localStorage.setItem('seoulworld.ui.v1',JSON.stringify({guide:1})));
    await page.goto(url+'?lang=ko',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__game && document.querySelector('#start').style.display==='block');
    await page.evaluate(()=>{
      window.__game.env.setQuality('low');
      window.__game.renderer.setPixelRatio(.25);
    });
    console.log('[stops] starting');
    await page.click('#start');
    await page.waitForFunction(()=>window.__game.worldFrames>1 && getComputedStyle(document.querySelector('#loading')).display==='none');
    if (await page.locator('#uc-skip').isVisible()) await page.click('#uc-skip');
    await page.evaluate(()=>{window.__loopHook=()=>{};});
    assert.ok(await page.evaluate(installStreet));
    assert.ok(await page.evaluate(installStopLetters,GLYPH_CELL));
    assert.ok(await page.evaluate(installScenes));
    files=sceneFiles(folder,page);
    let serial=0;
    for(const [key,lat,lon] of [['city',37.5665,126.978],['campus',37.46645,126.9482],['return',37.5547,126.9706]]) {
      const stats=await limited(key,()=>page.evaluate(inspect,{key,lat,lon,cell:GLYPH_CELL}));
      console.log('Street source',key,stats.stops,stats.twins,stats.labels.length);
      assert.ok(key==='campus'?stats.twins:stats.stops);
      const block=streetBlock(stats.rows);
      let worst=0;
      const byKind=kind=>stats.rows.map((r,i)=>[r,i]).filter(([r])=>r[0]===kind);
      for (const kind of [1,2]){
        const list=byKind(kind),expected=stats.expected.filter(e=>e[0]===kind);
        for(const [j,[,i]] of list.entries()){
          const [,x,y,z,angle,gain]=expected[j],at=16+28*i;
          const [n,e,u,c,s,power]=Array.from({length:6},(_,k)=>block.readFloatLE(at+4+k*4));
          assert.ok(Math.abs(gain-power)<.0001);
          for (const dx of kind===1?[-CANOPY_DX,CANOPY_DX]:[0]){
            const h=kind===1?SHELTER_LAMP[0]:LED_Y;
            const px=e/100+c*dx,py=u/100+block.readFloatLE(kind===1?4:12)/100,pz=-n/100-s*dx;
            const d=Math.hypot(px-x-Math.cos(angle)*dx,py-y-h,pz-z+Math.sin(angle)*dx);
            worst=Math.max(worst,d);
          }
        }
      }
      assert.ok(worst<.005,'Wrong stop light '+key+' '+worst);
      const frame=await page.evaluate(worldFrame);
      assert.deepEqual(frame.tile.map(v=>v*1000),stats.origin);
      let labels;
      if (stats.labels.length) {
        assert.ok(frame.boards?.rows.length);
        files.frame(frame.boards);
        await limited(key+' lettering',()=>files.pending);
        labels=files.frame((await page.evaluate(worldFrame)).boards);
        checkBoards(folder,labels,stats.labels,stats.rows);
      } else assert.equal(key,'campus');
      save(withLayers(encodeFrame(frame,126,++serial),{STR1:block,...(labels && {SGN1:labels})}));
      console.log('[PASS]',key,stats.rows.length,'worst mm',worst*1000);
    }
    assert.deepEqual(errors,[]);
    assert.deepEqual(external,[]);
  } finally {
    try {await files?.close();}
    finally {try {await browser?.close();} finally {await close();}}
  }
}
