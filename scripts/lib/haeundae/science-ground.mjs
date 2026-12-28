// Keep the existing 197/262 site. The portal was over 2 m below the
// detailed terrain and floating above the overview slope. Both now rest on
// the adjoining courtyard sample, at (197190, 262120) in world metres.
import {readFileSync,writeFileSync} from 'node:fs';
import {id} from './science-entry.mjs';

export function sciencePads() {
  // Rows use 10 m steps south and east from (197190,262110). Only the
  // centres supporting the two paving rectangles and their link are level.
  const q=13*105+21;
  const cells=[];
  for(const [j,a,b] of [[-4,-5,-2],[-3,-6,-2],[-2,-6,-2],[-1,-6,-2],[-1,0,1],[0,-6,3],[1,-6,3],[2,-1,3],[3,-1,3]])
    for(let i=a;i<=b;i++)if(j!==1||i)cells.push([105*(j-1)+i,0]);
  // Blend back into the unmodified hillside only when it is present.
  // This reference is set by the previous row. Heights in decimetres.
  const banks=[
    [-5,-5,-17,-17,-17,-17],[-4,-6,-17],[-4,-1,-17],
    [-3,-7,-17],[-3,-1,-17],[-2,-7,-14],[-2,-1,-14,-17,-16],
    [-1,-1,-8],[-1,2,-6,-2],
    [1,-7,3],[1,4,9],
    [2,-6,12,14,14,14,11],[2,4,11],
    [3,-5,32,31,25,15],[3,4,13],
    [4,-4,46,39,30,19,18,18,18,18,20],
    [5,-3,56,47,39,37,36,35,34,35],
    [6,-2,68,60,57,54,52,47],
    [7,-1,82,78,74],
  ].flatMap(([j,a,...h])=>h.map((n,i)=>[105*j+a+i,n]));
  return [[197,262,q+105,cells],[197,262,q,banks,1]];
}

export function registerScience(geometry) {
  const atlas=new URL('../../../public/data/korea-atlas.json',import.meta.url);
  const catalog=new URL('../../../public/data/landmarks-meta.json',import.meta.url);
  const file=readFileSync(catalog,'utf8'), terrain=readFileSync(atlas,'utf8');
  const found=JSON.parse(file).meta.filter(m=>m.id===id);
  if(found.length!==1||found[0].ry||found[0].yOff||found[0].glb!=='models/heroes/'+id+'.glb')
    throw Error('Unexpected science museum placement');
  const prev=JSON.parse(terrain).cfg.pads, pads=sciencePads();
  const overlap=prev.filter(([x,z])=>x===197&&z===262);
  const next=[...prev];
  if(!overlap.length)next.push(...pads);
  else if(JSON.stringify(overlap)!==JSON.stringify(pads))
    throw Error('Check neighbouring Gijang grades first');
  const replace=(text,a,b)=>{
    const token=JSON.stringify(a);
    if(text.split(token).length!==2)throw Error('Unexpected science museum register format');
    return text.replace(token,JSON.stringify(b));
  };
  const updated=replace(file,found[0],{...found[0],...geometry});
  const graded=replace(terrain,prev,next);
  if(updated!==file)writeFileSync(catalog,updated);
  if(graded!==terrain)writeFileSync(atlas,graded);
}
