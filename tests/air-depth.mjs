// Protect nearby lettering, grade into the skyline and retain distant relief.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ShaderChunk, MathUtils } from 'three';
import { waveLake } from '../src/tree-wind.js';
import { fogChunk, lakeDepth } from '../scripts/patches/air-depth.mjs';
import { minifyGLSL } from '../scripts/vite-glsl-minify.mjs';

const data = name => JSON.parse(readFileSync(new URL('../public/data/'+name+'.json',import.meta.url)));
const {ui:{fogFragment},lake} = data('streamer-shaders');
const source = ShaderChunk.fog_fragment;
const shipped = minifyGLSL(source,false);
assert.notEqual(source, shipped);
for (const input of [source,shipped]) {
  const actual = fogChunk(input);
  assert.equal(actual, fogFragment);
  assert.ok(actual.includes('fgC=mix(fogColor') && actual.includes('mix(gl_FragColor.rgb,fgC,fogFactor)'));
  assert.ok(actual.includes('#ifdef FOG_EXP2') && actual.includes('fogDensity*fogDensity'));
  assert.ok(!/uniform|texture2D|discard/.test(actual));
}
const wet = waveLake(lake[1]);
assert.ok(wet.includes(lakeDepth) && wet.includes('ic=uIce') && wet.includes('uWave'));
assert.ok(fogFragment.includes(lakeDepth.replaceAll('dm','vFogDepth').replaceAll('fg','fogFactor').replaceAll('uFogFar','fogFar').replaceAll('uFogNear','fogNear')));

const [,nearLimit,weight,scale] = /vFogDepth-([\d.]+),0\..*?fogFactor\+=([\d.]+)\*b\*b\*gap\/\(gap\+([\d.]+)\*fogFar/.exec(fogFragment).map(Number);
for (const {id,fogNear,fogFar} of data('world-static').todPresets) {
  let prev=0, peak=0;
  for (let d=0;d<=fogFar+50;d++) {
    const base=MathUtils.smoothstep(d,fogNear,fogFar);
    const gap=Math.max(0,d-nearLimit);
    const extra=weight*(1-base)**4*gap/(gap+scale*fogFar), result=base+extra;
    if(d<=55||d>=fogFar) assert.equal(result,base);
    assert.ok(result>=prev-1e-10 && result<=1 && result-prev<.0005,id+' at '+d);
    if(d>=.65*fogFar) assert.ok(extra<.006,'distant relief '+id+' '+d);
    peak=Math.max(peak,extra);
    prev=result;
  }
  assert.ok(peak>.08 && peak<.14,id+' excess coverage '+peak);
}

// Terrain and the far skyline receive the twilight correction. The regular fog depth
// curve above still applies unchanged to signs, water and nearby detail.
const {terrain,hlod} = data('streamer-shaders');
assert.equal(terrain[0].split('#define KR_RIDGE\n').length, 2);
assert.ok(terrain[0].includes('uNight') && terrain[0].includes('vTrW') && terrain[1].includes('wM='));
assert.equal(hlod[1].split('#define KR_SKYLINE\n').length, 2);
assert.ok(hlod[1].includes('vHw.y') && hlod[1].includes('uNight'));
assert.ok(fogFragment.includes('#if (defined(KR_RIDGE)||defined(KR_SKYLINE))&&!defined(FOG_EXP2)'));
assert.ok(fogFragment.includes('float h=vTrW.y;') && fogFragment.includes('float h=vHw.y;'));
assert.ok(fogFragment.includes('float rise=(h-cameraPosition.y)/(1.+vFogDepth);'));
const numbers = pattern => {
  const match = pattern.exec(fogFragment);
  assert.ok(match, 'review twilight shader, '+pattern);
  return match.slice(1).map(Number);
};
// The view ray integral must be continuous at the horizon, including a
// perfectly horizontal view. Check against numerical integration both ways.
const [height] = numbers(/density=exp2\(-max\(cameraPosition.y,0.\)\/([.\d]+)\)/);
const [limit,taylor,log2] = numbers(/column=abs\(h\)<([.\d]+)\?1.-([.\d]+)\*h:\(1.-exp2\(-h\)\)\/\(([.\d]+)\*h\)/);
assert.ok(fogFragment.includes('amount=smoothstep(55.,340.,vFogDepth)'));
for (const dy of [-950,-330,-3,0,3,330,950]) {
  const h = dy / height;
  const integral = Math.abs(h)<limit ? 1-taylor*h : (1-2**(-h))/(log2*h);
  let expected = 0;
  for (let i=0; i<512; ++i) expected += 2**(-h*(i+.5)/512)/512;
  assert.ok(Math.abs(integral-expected)<.00001, 'aerosol density at '+dy);
}
const [start,end,roll,peak] = numbers(/uNight>([.\d]+)&&uNight<([.\d]+)\)\{\s*float fade=1\.-([.\d]+)\*abs\(uNight-([.\d]+)\)/);
const [lo,hi] = numbers(/level=smoothstep\(([.\d]+),([.\d]+),h\)\*\(1\.-wM\)/);
const [bottom,top] = numbers(/slope=smoothstep\((-?[.\d]+),(-?[.\d]+),rise\)/);
const [wallNear,wallFar] = numbers(/level=smoothstep\(([.\d]+)\*fogFar,([.\d]+)\*fogFar,vFogDepth\)/);
const [cool,low,high] = numbers(/cool=([.\d]+)\*\(1\.-smoothstep\(([.\d]+),([.\d]+),rise\)\)/);
const [shade,dim,sun] = numbers(/cool=mix\(([.\d]+),cool,smoothstep\(([.\d]+),([.\d]+),directionalLights\[0\]\.color\.r\)\)/);
const hue = numbers(/fgC\*=1\.-k\*\(vec3\(([.\d]+),([.\d]+),([.\d]+)\)\+cool\)/);
const [reach,veil] = numbers(/scale=fogFar\+([.\d]+)\*vFogDepth;[\s\S]*?fogFactor\*=scale\/\(scale\+([.\d]+)\*k\*fogFactor\*fogFar\)/);
const presets = data('world-static').todPresets;
const {fogNear:near,fogFar:far,nightFactor:twilight} = presets.find(p=>p.id==='sunset');
const S = MathUtils.smoothstep;
const kAt = (n,y,eye,depth,water=0) => n>start && n<end ?
  (1-roll*Math.abs(n-peak))*S(y,lo,hi)*(1-water)*S((y-eye)/(1+depth),bottom,top) : 0;
for (const {id,nightFactor:n} of presets) assert.equal(kAt(n,650,85,6300), id==='sunset'?1:0, id);
assert.equal(kAt(twilight,650,85,6300,1),0,'water');
assert.equal(kAt(twilight,650,1800,6300),0,'view down from above');
assert.equal(kAt(twilight,4,2,6300),0,'shore');
for (const n of [start,end]) assert.ok(Math.abs(1-roll*Math.abs(n-peak))<1e-7,'continuous time blend');
assert.equal(S(1800,wallNear*far,wallFar*far),0,'keep near buildings');
assert.equal(S(8700,wallNear*far,wallFar*far),1,'distant skyline');
for (const k of [0,.5,1]) {
  let prev=0;
  for (let z=0; z<=24000; ++z) {
    const f=S(z,near,far), g=Math.max(z-nearLimit,0);
    const old=f+weight*(1-f)**4*g/(g+scale*far);
    const t=far+reach*z, a=old*t/(t+veil*k*old*far);
    assert.ok(a>=prev-1e-10 && a<=1 && a-prev<.0005, 'twilight depth '+z);
    if (!k || z<=55) assert.ok(Math.abs(old-a)<1e-10);
    if (k===1 && (z===6300 || z===13000)) {
      assert.ok(a>.5 && a<.85,'retain detail while fading distant relief');
      // sRGB luma with a representative dark surface. Sky samples are
      // from the two same-camera captures, not a general sky model.
      const fog=[184,137,137], base=[47,39,34];
      const rise=(z===6300 ? 654-86 : 404-153)/(1+z);
      const coolingAt = direct => MathUtils.lerp(shade,cool*(1-S(rise,low,high)),S(direct,dim,sun));
      const cooling=coolingAt(2.65);
      assert.equal(cooling, coolingAt(2.65*.65), 'dust alone keeps the warm haze');
      const luma=base.reduce((sum,c,i)=>sum+[.2126,.7152,.0722][i]*
        (c*(1-a)+fog[i]*(1-hue[i]-cooling)*a),0);
      if (z===6300) {
        // 85% cloud cover in the same view. Pale granite used to read
        // brighter than the sky when the overcast dimmed the sun.
        const cloud=coolingAt(2.65*(1-.8*.85));
        const rock=[147,132,115], haze=[165,148,149];
        const gray=rock.reduce((sum,c,i)=>sum+[.2126,.7152,.0722][i]*
          (c*(1-a)+haze[i]*(1-hue[i]-cloud)*a),0);
        assert.ok(gray>84 && gray<100, 'granite under cloud '+gray);
      }
      assert.ok(luma>(z===6300?82:68) && luma<(z===6300?102:94), 'ridge and sky stay distinct');
    }
    prev=a;
  }
}
console.log('[PASS] Development and packed fog agree, including lake ice, close signs and clear ridges');
