// A long wing or approach can lie outside the main clearance circle.
// Add small circles along it, leaving neighbouring gardens and parking
// intact. Offsets are metres in the same local frame as the GLB.
import fs from 'node:fs';
import {parseExact} from './json-merge.mjs';
import {toWorld} from './modern-kit.mjs';

// bake-gardens keeps its clearings together just before the last
// circle. Put new sections at the front and update old ones in place.
export function putTreeCircles(circles,rows){
  const added=new Map();
  for(const row of rows){
    const label=row[3],i=circles.findIndex(c=>c[3]===label);
    if(i<0)added.set(label,row);
    else circles[i]=row;
  }
  circles.unshift(...added.values());
}

export function clearLandmarkTrees({name,x,z,ry},sections){
  const file='public/data/landmark-tree-clear.json';
  const clear=parseExact(fs.readFileSync(file,'utf8'));
  const {origin}=JSON.parse(fs.readFileSync('public/chunks/manifest.json','utf8'));
  putTreeCircles(clear.circles,sections.map(([u,v,r,section])=>{
    const [a,d]=toWorld(u,v,ry);
    return [+(origin.lat-(z+d)/origin.kz).toFixed(7),
      +(origin.lon+(x+a)/origin.kx).toFixed(7),r,name+' '+section];
  }));
  fs.writeFileSync(file,JSON.stringify(clear,null,2)+'\n');
}
