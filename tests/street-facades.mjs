// The material bakes use the existing wall, glass and shop materials.
// Check repeatable shader generation and cell isolation after compression.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { MeshStandardMaterial, ShaderChunk, ShaderLib, Texture } from 'three';
import { prepareLandmarkMaterial, tracePass } from '../src/surface-highlights.js';
import { applyShopRooms } from '../scripts/patches/shop-rooms.mjs';
import { applyStreetFacades, localReflection } from '../scripts/patches/street-facades.mjs';
import { applyFacadeOpenings } from '../scripts/patches/facade-openings.mjs';

const read = path => readFileSync(new URL('../public/' + path, import.meta.url));
const state = JSON.parse(read('data/streamer-shaders.json'));
const { ui, shop, wall, px } = state;
const slot = ui.pbrM.find(([name,key]) => name === 'shop' && key === 'roughnessMap');
assert.ok(slot && ui.pbr[slot[2]] === 'shop_rooms_albedo');
assert.deepEqual(ui.pbr.filter(name => name.startsWith('shop_')),['shop_rooms_albedo']);
assert.ok(shop[1][1].includes('vec2(mod(id,3.),4.-floor(id/3.))'));
assert.ok(shop[1][1].includes('textureGrad(roughnessMap,uv,') && shop[1][1].includes('#ifdef USE_ROUGHNESSMAP'));
assert.ok(!/shSeg\(|shGlyph\(/.test(JSON.stringify(shop)), 'the actual shop sign atlas owns lettering');
assert.ok(shop[2][1].includes('roughnessFactor=mix('));
const atlas=read('textures/' + ui.pbr[slot[2]] + '.webp');
assert.ok(atlas.length <= 128 * 1024, 'room atlas transfer bound');
const {data,info}=await sharp(atlas).removeAlpha().raw().toBuffer({resolveWithObject:true});
assert.deepEqual([info.width,info.height,info.channels],[864,800,3]);
const rooms=[];
for (let i=0;i<15;i++) {
  const ox=288*(i%3), oy=160*Math.floor(i/3);
  const light=(x,y)=>{
    const p=((oy+y)*info.width+ox+x)*3;
    return .299*data[p]+.587*data[p+1]+.114*data[p+2];
  };
  let error=0;
  for (let y=6;y<154;y++) {
    error+=Math.abs(light(2,y)-light(6,y))+Math.abs(light(285,y)-light(281,y));
  }
  for (let x=6;x<282;x++) {
    error+=Math.abs(light(x,2)-light(x,6))+Math.abs(light(x,157)-light(x,153));
  }
  assert.ok(error/(2*(148+276))<6, 'edge padding for room '+(i+1));
  const samples=[];
  for (let y=10;y<150;y+=6) for (let x=8;x<280;x+=6) samples.push(light(x,y));
  assert.ok(Math.max(...samples)-Math.min(...samples)>100, 'lit interior with depth');
  for (const prev of rooms) {
    const distance=samples.reduce((d,v,j)=>d+Math.abs(v-prev[j]),0)/samples.length;
    assert.ok(distance>15, 'visibly distinct room '+(i+1));
  }
  rooms.push(samples);
}

// The upper blinds and emitted light must use the same tagged bay across
// the old 15 m, 22 m, 25 m and 33 m hash boundaries, even well off origin.
assert.ok(wall[1][1].includes('w1=t45Sample(wCl.x,wCl.y,wCl.z+203)'));
assert.ok(wall[5][1].includes('int wSd=wCl.x;') && !wall[5][1].includes('floor(vR01W'));
assert.ok(px[4][1].includes('int pSd=tgd?wCl.x:'));
assert.ok(px[4][1].includes('t45Sample(pSd,pBay,pRow+203)') && !px[4][1].includes('pxH(cid'));
// Panes close to the viewer read the live strip through a cubic B-spline. Run its own expressions on one axis:
// two bilinear taps must give the weights of the four texels, and never reach into the next face.
{
  const expr=name=>localReflection.match(new RegExp('vec2 '+name+'=([^;]+);'))[1];
  const spline=new Function('at','f',`const far=${expr('far')},low=${expr('low')},high=${expr('high')};return {far,low,high}`);
  const line=(row,x)=>{const i=Math.floor(x-.5),f=x-.5-i;return row(i)*(1-f)+row(i+1)*f;};
  for(let f=0;f<1;f+=1/16){
    const at=20,{far,low,high}=spline(at,f);
    const want=[(1-f)**3,3*f**3-6*f*f+4,-3*f**3+3*f*f+3*f+1,f**3].map(v=>v/6);
    want.forEach((w,k)=>{
      const texel=i=>+(i===at-1+k);
      const got=line(texel,low)*(1-far)+line(texel,high)*far;
      assert.ok(Math.abs(got-w)<1e-5,`B-spline weight ${k} at ${f}: ${got} for ${w}`);
    });
  }
  assert.ok(localReflection.includes('low.x=max(low.x,id*size.y+.5)') && localReflection.includes('high.x=min(high.x,(id+1.)*size.y-.5)'), 'stay on one face');
  assert.ok(localReflection.includes('span<24.?smoothBlock('), 'four taps only close to the viewer');
}
// The street reflection is packed in the R and B planes of the original
// roughness slot. An ordinary greyscale export would turn all panes white.
const glass = ui.pbrM.filter(([name,key]) => name === 'glass' && key === 'roughnessMap');
assert.equal(glass.length,1);
assert.equal(ui.pbr[glass[0][2]],'glass_rough');
const probe = read('textures/glass_rough.webp');
assert.ok(probe.length <= 10*1024, 'reflection transfer bound');
const image = await sharp(probe).raw().toBuffer({resolveWithObject:true});
assert.deepEqual([image.info.width, image.info.height, image.info.channels],[512,256,3]);
let walls=0, sky=0, lit=0, dark=0;
for(let i=0; i<image.data.length; i+=3) {
  const day=image.data[i], night=image.data[i+2];
  assert.equal(image.data[i+1],239,'roughness must not track the reflected scene');
  if(day<150) walls++;
  if(day>240) sky++;
  if(night>150 && day<240) lit++;
  if(night<15) dark++;
}
assert.ok(walls>20000 && sky>20000 && lit>500 && lit<10000 && dark>50000);
// Test the shader contract with the installed renderer. It must still
// fetch roughness once after the UV override, supplying both light maps.
const standard = ShaderLib.standard.fragmentShader;
assert.ok(standard.includes('#include <color_fragment>') &&
  standard.indexOf('#include <color_fragment>') < standard.indexOf('#include <roughnessmap_fragment>'));
assert.deepEqual(px.slice(1,3).map(p=>p[0]),['color_fragment','roughnessmap_fragment']);
assert.match(ShaderChunk.roughnessmap_fragment,/texelRoughness\s*=\s*texture2D\(\s*roughnessMap,\s*vRoughnessMapUv\s*\)/);
assert.ok(px[0][1].includes('#ifdef USE_ROUGHNESSMAP') && px[0][1].includes('vec2 glassUV('));
assert.ok(px[1][1].includes('#define vRoughnessMapUv gProbeUV') && px[1][1].includes('gProbeUV=glassUV(gEye'));
assert.ok(px[2][1].includes('#undef vRoughnessMapUv') && px[2][1].includes('skyGlass(texelRoughness.rb,'));
for (const [,body] of px) assert.doesNotMatch(body.replace(/textureLod\(panorama,(?:uv|low|high|vec2\([^)]*\)),0\.\)/g,'').replace('textureSize(panorama,0)',''),/\btexture\w*\s*\(/, 'reuse the standard roughness sample');
assert.ok(px[1][1].includes('#else\ngReflect=skyGlass(gEye'), 'textureless glass retains the analytic sky');
assert.ok(px[4][1].includes('if(tgd&&pRow==0&&d2<19600.)'), 'entrance detail only at street level nearby');
for (const hook of [px,wall]) {
  assert.ok(hook[0][1].includes('vec3 skyGlass('));
  assert.ok(hook[1][1].includes('skyGlass('));
  assert.ok(hook.find(([k]) => k === 'emissivemap_fragment')[1].includes('/* dayReflection */'));
}
// Separating the frame from the glass must also exclude masonry and light.
assert.match(wall[1][1], /wWm\*=1\.-\.985\*wTrim/);
assert.match(wall[1][1], /stMix=.*\(1\.-wTrim\)/);
assert.ok(px[1][1].includes('gPm*=1.-.95*visible;'));
// The sill profile must survive the masonry pass and the live panorama
// must follow the pane tilt, without moving the actual window grid.
const colour=wall[1][1];
assert.ok(colour.indexOf('/* sillEdge */')>colour.indexOf('/* /masonry */'));
assert.ok(colour.includes('wTrim=max(wTrim,cap*clear)'));
assert.ok(wall[2][1].includes('sillProfile.x'));
assert.ok(px[1][1].includes('paneTilt=bow') && px[2][1].includes('vPxW,paneN,'));
// The live reflection may end with horizontal reach only. A cut by height
// above the centre, or at the upper and lower edge of the strip, leaves a
// band of reflecting storeys that follows the player up and down a tower.
{
  assert.ok(localReflection.includes('float reach=dot(offset.xz,offset.xz);'));
  assert.doesNotMatch(localReflection,/length\(offset\)/);
  assert.equal(localReflection.match(/return fallback;/g).length,3,'no capture, out of reach, or faded out');
  const lines=localReflection.split('\n').filter(l => /steep/.test(l)).join('\n')
    .replace(/float /g,'let ').replace(/coord\.y/g,'y').replace(/\b(max|min|abs|sign)\(/g,'Math.$1(');
  assert.equal(lines.split('\n').length,2);
  const row=new Function('y',lines+'\nreturn y;');
  let last=-1;
  for (let i=-4000;i<=4000;i++) {
    // The tangent of the elevation, far past the 45 degrees captured.
    const y=row(i/100);
    assert.ok(Math.abs(y)<1 && y>last,'every ray keeps its own row inside the strip');
    if (Math.abs(i)<=50) assert.equal(y,i/100,'unchanged up to 27 degrees');
    last=y;
  }
}

// How far the live reflection reaches depends on where the mirrored ray
// leads. One fade for every pane swept on and off the windows of the street
// being walked. A distant pane that faces the centre would show whatever
// stands by the centre many times too large, so only that one fades early.
{
  const pick=name => localReflection.split('\n').find(l => l.includes('float '+name+'='));
  const body=['span','away','weight','back','wall'].map(pick).join('\n').replace(/float /g,'let ');
  assert.equal(body.split('\n').length,5);
  const S=(a,b,x) => { const t=Math.min(1,Math.max(0,(x-a)/(b-a))); return t*t*(3-2*t); };
  const run=new Function('smoothstep','mix','min','max','sqrt','pane','reach','a','b',
    body+'\nreturn {weight,wall,root:b*b+a*(wall-reach)};');
  // d: metres from the centre. turn: 0 leads straight away from it, 180 back through it.
  const pane=(d,turn) => run(S,(x,y,t) => x+(y-x)*t,Math.min,Math.max,Math.sqrt,1,d*d,1,d*Math.cos(turn*Math.PI/180));
  for (let turn=0;turn<=180;turn+=5) {
    let last=1;
    for (let d=1;d<=160;d++) {
      const {weight,wall,root}=pane(d,turn);
      assert.ok(root>0,'every pane has a point on the cylinder');
      assert.ok(weight<=last+1e-9,'never brighter farther away');
      if (d<=16) assert.equal(weight,1,'full within 16 m');
      if (d<=36) assert.ok(Math.abs(wall-1444)<.01,'the 38 m cylinder up to 36 m');
      if (d>=150) assert.equal(weight,0,'150 m is the end');
      last=weight;
    }
  }
  assert.ok(pane(30,0).weight===1 && pane(60,20).weight===1,'a glancing facade keeps its reflection along the street');
  assert.ok(pane(100,20).weight>.5);
  assert.ok(pane(30,180).weight>.7 && pane(45,180).weight>.3,'a facing pane fades more slowly than before');
  assert.equal(pane(70,180).weight,0,'a distant pane that faces the centre keeps the fallback');
  assert.equal(pane(70,95).weight,0,'so does one whose ray turns back at all');
  assert.equal(pane(80,0).wall,9*6400,'cut at three times the distance of the pane');
  assert.equal(pane(80,180).wall,1444,'a ray back through the centre leaves by the far wall');
}

// The four directions share one image. Check that the projected road gap
// remains open and each strip has both buildings and sky after compression.
const frontage = read('textures/gangnam_frontage.webp');
assert.ok(frontage.length < 96 * 1024);
const elevations = await sharp(frontage).greyscale().raw().toBuffer({resolveWithObject:true});
assert.deepEqual([elevations.info.width,elevations.info.height], [1024,1024]);
for (let i=0; i<4; i++) {
  const side = elevations.data.subarray(i*256*1024,(i+1)*256*1024);
  assert.ok(side[140*1024+512] > 220);
  const occupied = side.filter(v => v < 200).length;
  assert.ok(occupied > 20000 && occupied < side.length/2);
}
const map = new Texture();
for (const [name, texture, enabled] of [
  ['Sky glazing',map,true], ['Sky glazing',null,false], ['Station screens',map,false],
]) {
  const material = new MeshStandardMaterial({name});
  prepareLandmarkMaterial(material,undefined,undefined,texture);
  const pass = {...ShaderLib.standard,uniforms:{}};
  material.onBeforeCompile(pass);
  assert.equal(pass.fragmentShader.includes('#define STREET_GLASS'),enabled);
  assert.equal(pass.uniforms.uFrontage?.value,enabled ? map : undefined);
  if (enabled) {
    assert.ok(pass.fragmentShader.includes('float centre = sampledDiffuseColor.g;'));
    assert.ok(pass.fragmentShader.includes('texture2D(map,vMapUv-dx)'));
    assert.ok(pass.fragmentShader.includes('texture2D(map,vMapUv+dy)'));
    const { origin } = JSON.parse(read('chunks/manifest.json'));
    const site = JSON.parse(read('data/landmarks-meta.json')).meta.find(m=>m.id==='gangnam-crossing');
    const anchor = pass.fragmentShader.match(/at -= vec3\(([.\d,]+)\)/)[1].split(',').map(Number);
    assert.ok(Math.abs(anchor[0] - (site.lon-origin.lon)*origin.kx) < .01);
    assert.ok(Math.abs(anchor[2] - (origin.lat-site.lat)*origin.kz) < .01);
    assert.ok(Math.abs(anchor[1] - JSON.parse(read('data/world-static.json')).landmarkDemY[site.id]) < .01);
    assert.ok(pass.fragmentShader.includes(Math.cos(site.ry).toFixed(6).slice(1)));
  }
}
// Test both atlas layouts plus a material with no office grid. The exported
// V coordinate starts at the ceiling, unlike the two street shaders.
for (const id of ['gangnam-crossing', 'gangnam-avenue', 'gangnam-teheran', 'meritz-tower']) {
  const glass = new MeshStandardMaterial({name:'Sky glazing', map});
  prepareLandmarkMaterial(glass,undefined,undefined,map,id);
  const pass = {...ShaderLib.standard, uniforms:{}};
  glass.onBeforeCompile(pass);
  assert.equal(pass.uniforms.uTrace,tracePass);
  assert.equal(pass.uniforms.uCrossingAtlas.value,id==='gangnam-crossing');
  assert.ok(pass.fragmentShader.includes('uvRoom.y=1.-uvRoom.y;'));
  assert.ok(pass.fragmentShader.includes('coord=uvRoom*grid;'));
  const actual=Array.from(pass.uniforms.uStrips.value);
  if (id==='gangnam-crossing') {
    const source = readFileSync(new URL('../scripts/blender/station_gangnam_crossing.py',import.meta.url),'utf8');
    const strips = source.split('GLASS = {')[1].split('}')[0];
    const grid = [...strips.matchAll(/\), (\d+), (\d+), \d+\),/g)].flatMap(([,rows,bays])=>[+bays,+rows]);
    assert.equal(grid.length,14);
    assert.deepEqual(actual,grid);
  } else if (id==='gangnam-avenue') {
    assert.deepEqual(actual.slice(0,4),[16,11,17,17]);
    assert.deepEqual(pass.uniforms.uStrip.value,[512,4,520,504]);
  } else if (id==='gangnam-teheran') {
    assert.deepEqual(actual.slice(0,8),[28,18,20,11,20,11,14,2]);
  } else assert.ok(actual.every(n=>n===0));
}
for (const hook of [wall,px]) {
  assert.equal(hook[0][1].split('vec3 officeInterior(').length,2);
  assert.ok(hook[1][1].includes('officeInterior('));
}
const repeat=structuredClone(state);
applyShopRooms(repeat);
applyStreetFacades(repeat,(pair,id,code)=>{
  const a=pair[1].indexOf('/* '+id+' */'), b=pair[1].indexOf('/* /'+id+' */');
  assert.ok(a>=0 && b>a && pair[1].lastIndexOf('/* '+id+' */')===a);
  assert.equal(pair[1].slice(a+id.length+6,b).trim(),code.trim().replace(/^ +/gm,''));
});
applyFacadeOpenings(repeat.wall); // cuts its openings inside the section above
assert.ok(JSON.stringify(repeat)===JSON.stringify(state), 'a second material bake is stable');
console.log('[PASS] Stable tagged windows, 15 distinct rooms, 6px texture guards, '+atlas.length+' bytes');
