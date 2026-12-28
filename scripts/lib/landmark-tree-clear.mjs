// A long wing or approach can lie outside the main clearance circle.
// Add small circles along it, leaving neighbouring gardens and parking
// intact. Offsets are metres in the same local frame as the GLB.
import fs from 'node:fs';
import {parseExact} from './json-merge.mjs';
import {toWorld} from './modern-kit.mjs';

export function clearLandmarkTrees({name,x,z,ry},sections){
  const file='public/data/landmark-tree-clear.json';
  const clear=parseExact(fs.readFileSync(file,'utf8'));
  const {origin}=JSON.parse(fs.readFileSync('public/chunks/manifest.json','utf8'));
  for(const [u,v,r,section] of sections){
    const [a,d]=toWorld(u,v,ry);
    const label=name+' '+section;
    const i=clear.circles.findIndex(c=>c[3]===label);
    clear.circles[i<0?clear.circles.length:i]=[
      +(origin.lat-(z+d)/origin.kz).toFixed(7),+(origin.lon+(x+a)/origin.kx).toFixed(7),r,label];
  }
  fs.writeFileSync(file,JSON.stringify(clear,null,2)+'\n');
}
