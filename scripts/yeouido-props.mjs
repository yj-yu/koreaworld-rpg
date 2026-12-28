// Run once with the pre-refinement bake directory, after writing YDM1.
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {heightAt} from './bake-props.mjs';
import cells from '../public/hanriver/yeouido-grid-data.js';
import {tileHeight} from '../public/hanriver/yeouido-grid.js';
const coarse=new Map(cells.map(([i,j,h])=>[i*2048+j,h]));
const src=process.argv[2];
if(!src)throw Error("Expected a baseline chunks directory");
const paths=new Set(['bake.json']);
for(const [i,j] of cells)paths.add('bake_'+Math.floor(i/20)+'_'+Math.floor(j/20)+'.json');
for(const name of paths){
  const data=JSON.parse(readFileSync(join(src,name)));
  let count=0;
  for(const r of data){
    const [,x,y,z]=r,i=Math.floor(x/50),j=Math.floor(z/50);
    if(x<-6150||x>-2750||z<3300||z>5750)continue;
    const h=coarse.get(i*2048+j);
    if(!h)continue;
    const old=tileHeight(h,x-i*50,z-j*50);
    if(Math.abs(y-old)>1.5)continue;
    const next=Math.round((heightAt(x,z)+y-old)*10)/10;
    if(next!==y){r[2]=next;count++;}
  }
  if(count)writeFileSync(new URL('../public/chunks/'+name,import.meta.url),JSON.stringify(data));
  console.log(name,count);
}

// Reproject the existing parking layout and routes without moving their XY geometry.
import data from '../public/hanriver/yeouido-data.js';
import {createPathSampler} from './yeouido-path-height.mjs';
const buffer=name=>Uint8Array.from(readFileSync(new URL('../public/chunks/'+name,import.meta.url))).buffer;
const sample=await createPathSampler(buffer,JSON.parse(new TextDecoder().decode(buffer('manifest.json'))));
const round=n=>Math.round(n*1000)/1000;
function point(row,i=0){
  row[i+1]=round(heightAt(row[i],row[i+2]));
}
function grid(rows,x,z){
  rows.forEach((row,j)=>row.forEach((_,i)=>row[i]=round(heightAt(x+i*10,z+j*10))));
}
grid(data.grid,-4200,4060);
for(const site of data.sites)grid(site.grid,site.x0,site.z0);
for(const row of [...data.bays,...data.aisles,data.gate,...data.verge]){
  point(row);
  const [x,,z,a]=row,c=Math.cos(a),s=Math.sin(a);
  row[4]=round((heightAt(x+c,z-s)-heightAt(x-c,z+s))/2);
  row[5]=round((heightAt(x+2*s,z+2*c)-heightAt(x-2*s,z-2*c))/4);
}
for(const row of [...data.lot.flat(),...data.trees,...data.borderTrees,...data.bank,...data.mats,...data.shades,...data.beds])point(row);
for(const row of data.signs)point(row,1);
for(const [k,path] of data.paths.entries()){
  const height=await sample(7+k);
  for(let i=0;i<path.length;i++){
    const a=path[Math.max(i-1,0)],b=path[Math.min(i+1,path.length-1)];
    const yaw=Math.atan2(b[0]-a[0],b[2]-a[2]),[x,,z]=path[i];
    for(const side of [1,-1])path[i][side===1?4:5]=height(x-side*.568*Math.cos(yaw),z+side*.568*Math.sin(yaw));
    path[i][1]=round((path[i][4]+path[i][5])/2);
  }
}
const file=new URL('../public/hanriver/yeouido-data.js',import.meta.url);
const prefix=readFileSync(file,'utf8').split('export default ')[0];
writeFileSync(file,prefix+'export default '+JSON.stringify(data)+';\n');
