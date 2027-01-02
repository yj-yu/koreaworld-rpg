// Trusted checkout inputs for the editor graphs. Both UBT and the source
// archive read these paths. World.json carries only their digest.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root=fileURLToPath(new URL('../../../',import.meta.url));
export const hanShaders=[
  ...[0,1,2,3].map(i=>'data/shaders/streamer-shaders/hanWater.concrete.'+i+'.glsl'),
  'public/app-ext/han-river.js','public/app-ext/mapo-bridge.js',
  'data/shaders/streamer-shaders/hanWater.f.glsl',
  ...[0,1].map(i=>'data/shaders/streamer-shaders/hanWater.beam.'+i+'.glsl'),
];

export function hanRevision(folder=root) {
  const text=hanShaders.map(path=>readFileSync(join(folder,path),'utf8').replace(/^\uFEFF/,'').replaceAll('\r\n','\n'));
  return createHash('sha256').update(text.join('\n')).digest('hex').slice(0,16);
}
