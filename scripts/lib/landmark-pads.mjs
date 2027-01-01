import fs from 'node:fs';
import {parseExact} from './json-merge.mjs';

// Each pad belongs to a terrain tile and uses one vertex as a datum.
// Preserve its place in the array, the other sites' numeric literals,
// and the atlas writer's choice of a final newline.
export function withLandmarkPads(source,rows){
  const atlas=parseExact(source),pads=atlas.cfg.pads;
  const key=row=>JSON.stringify(row.slice(0,3));
  for(const row of rows){
    const id=key(row);
    const i=pads.findIndex(p=>key(p)===id);
    pads[i<0?pads.length:i]=row;
  }
  return JSON.stringify(atlas)+(source.endsWith('\n')?'\n':'');
}

export function writeLandmarkPads(rows){
  const file='public/data/korea-atlas.json',source=fs.readFileSync(file,'utf8');
  const next=withLandmarkPads(source,rows);
  if(next!==source)fs.writeFileSync(file,next);
}
