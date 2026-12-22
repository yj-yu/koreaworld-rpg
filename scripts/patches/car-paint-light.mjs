// Rebuild with node scripts/patches/car-paint-light.mjs --write.
// Keep traffic glass, lamp masks and signal positions in the existing draw.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { minifyGLSL } from '../vite-glsl-minify.mjs';

// A signed 16-bit vector, in metres at 1/512 resolution, plus illuminance.
// The same uniform scale is used for both packed and high detail instances.
// Subtract the vertex offset in world space before rotating into view space.
const marker = '\n/* street lamp reflection */\n';
export const paintChunks = [
  'attribute vec4 aPool;varying vec4 vPool;',
  'vPool=vec4(mat3(viewMatrix)*(aPool.xyz/512.-mat3(instanceMatrix)*p),aPool.w/512.);',
  'varying vec4 vPool;',
  minifyGLSL(`
// Use the installed luminaires on opaque paint and glazing. Lamp masks and bus LEDs remain untouched.
if(n>=.05&&vPool.w>0.&&(k<.5||abs(k-6.)<.2)){
  vec3 V=normalize(vViewPosition);
  vec3 L=normalize(vPool.xyz);
  float nl=max(dot(normal,L),0.);
  float nv=clamp(dot(normal,V),0.,1.);
  float f=(1.-nv)*(1.-nv);
  float gl=pow(max(dot(normal,normalize(V+L)),0.),38.);
  vec3 T=vec3(1.,.734,.451);
  float a=vPool.w;
  vec3 c=diffuseColor.rgb;
  vec3 lamp=T*a*(c*(.84*nl+.26)+.047*nl+(.56+f)*gl);
  vec3 R=reflect(-V,normal);
  float yr=dot(R,viewMatrix[1].xyz);
  float wall=max(0.,1.-abs(yr-.20)*2.);
  float trim=max(0.,1.-abs(yr-.27)*21.);
  float pane=.5+.5*dot(R,L);
  vec3 strip=mix(vec3(.29,.53,.92),T,pane*pane);
  vec3 bounce=(.12+.64*f)*strip*(wall*wall+.82*trim);
  vec3 sheen=sqrt(a)*(bounce+.12*c+vec3(.042,.072,.105)*(.34+f));
#ifdef CAR_CABIN
  // under a clear coat (car-coat.mjs) the lamp is a small bright point, and the lacquer mirrors the street by itself
  lamp=T*a*(c*(.84*nl+.26)+.9*pow(max(dot(normal,normalize(V+L)),0.),420.));
  sheen=sqrt(a)*.12*c;
#endif
  totalEmissiveRadiance+=(lamp+sheen)*n*smoothstep(.25,.67,p.y);
}`, false).trim(),
];
export function applyPaintLight(data) {
  const parts = data.veh;
  if (parts[0].split('float aSig;').length !== 2 || !parts[1].includes('vec3 p=position') ||
      !parts[2].includes('uNight') || !parts[3].includes('vec3 p=vP.xyz')) {
    throw Error('Vehicle paint shader changed');
  }
  for (let i = 0; i < paintChunks.length; i++) {
    const [base, tail, duplicate] = parts[i].split(marker);
    if (duplicate != null || /[av]Pool/.test(base) || tail != null && !tail.includes('vPool')) {
      throw Error('Duplicate or incomplete paint shader in part ' + i);
    }
    parts[i] = base + marker + paintChunks[i];
  }
  return data;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = new URL('../../public/data/traffic-meta.json',import.meta.url);
  const raw = readFileSync(file,'utf8'), data = JSON.parse(raw);
  if (JSON.stringify(data) !== raw) throw Error('Unexpected traffic metadata encoding');
  const next = JSON.stringify(applyPaintLight(data));
  if (next !== raw) {
    if (!process.argv.includes('--write')) throw Error('Rebuild car paint with --write');
    writeFileSync(file, next);
  }
}
