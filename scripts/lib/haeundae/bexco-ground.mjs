// The model anchor is the existing hall centre. The coarse inland slope
// runs five metres above the west doors, while the detailed plaza is nearly
// level. Three entrances share one level with the hall in either case.
// Local design grades in decimetres, not survey data. Each row is
// [10 m steps south, first step east, ...rises from the hall reference].
// Stop inside the square, clear of mapped roads, houses and adjacent roofs.
import { readFileSync, writeFileSync } from 'node:fs';

const coarse = [
  [-4,-9,0,0,0,0],
  [-3,-10,-9,-4,-1,0,0,0],
  [-2,-10,-15,-7,-4,-3,-2,0],
  [-1,-11,-25,-15,0,0,-5,-8,-8,-5],
  [0,-13,-49,-40,-23,0,0,0,-8,-10,-12,-13,-12],
  [1,-13,-58,-36,-21,0,0,0,0,-9,-12,-17,-21],
  [2,-13,-59,-37,-17,0,0,0,0,0,-10,-17,-20,-20],
  [3,-13,-62,-41,-24,-17,0,0,0,0,-9,-12,-17,-21],
  [4,-13,-65,-53,-37,-23,0,0,0,0,0,-10,-16,-19,-19],
  [5,-12,-62,-53,-42,-27,0,0,0,0,-9,-12,-16,-19],
  [6,-9,-34,0,0,0,0,0,-10,-16,-20],
  [7,-8,-34,0,0,0,0,-10,-17,-19,-17],
  [8,-8,-35,0,0,0,0,-9,-12,-16,-17],
  [9,-9,-53,-36,-21,0,0,0,0,-10,-16,-19],
  [10,-10,-67,-53,-36,-18,0,0,0,0,-10,-16,-20],
  [11,-9,-63,-42,-24,-14,0,0,0,-10,-17,-20],
  [12,-9,-67,-53,-35,-16,0,0,0,-10,-18,-22],
  [13,-8,-62,-40,-23,-13,0,-11,-14,-20,-24],
  [14,-8,-65,-51,-35,-21,-14,-17,-22,-26,-25],
  [15,-6,-47,-34,-30,-28,-31,-31],
  [16,-6,-57,-51],
  [16,-3,-42,-38],
];
// On the detailed surface restore the gentle falls and the south garden.
// Anything not specified here is level on that surface.
const edges = [
  [0,-13,-1,-1],
  [1,-13,-1,-1],
  [2,-13,-1,-1],
  [3,-13,-1,-1],
  [4,-13,-1,-1],
  [9,-9,1,1],
  [10,-10,1,1,1],
  [11,-9,1,2,1,2],
  [12,-9,2,4,5,4],
  [13,-8,9,11,9,6],
  [14,-8,15,19,21,11,2,-1,-4,-4,-4],
  [15,-6,30,23,8,-3,-8,-8],
  [16,-6,36,29],
  [16,-3,-4,-12],
];
const cells = rows => rows.flatMap(([j,i,...h]) => h.map((v,k) => [105*j+i+k,v]));

export function bexcoPads() {
  const fine = new Map(cells(edges));
  // The tiles overlap by five rows. Both read the same pair of unmodified
  // samples at (190420,265990) and (190430,265990). A DEM-only second
  // pass replaces the coarse fall. No absolute elevation is baked in.
  return [265,266].flatMap(tz=>{
    const q = (265990 - 1000*tz + 20)/10*105 + 44;
    const section = cells(coarse).filter(([k])=>q+k>=0 && q+k<105*105);
    return [[190,tz,q,section],[190,tz,q+1,section.map(([k])=>[k-1,fine.get(k)??0]),1]];
  });
}

function replace(file, original, next) {
  const text = readFileSync(file,'utf8'), needle=JSON.stringify(original);
  if (text.split(needle).length!==2) throw Error('Unexpected BEXCO registration format');
  const changed = text.replace(needle,JSON.stringify(next));
  if (text!==changed) writeFileSync(file,changed);
}

export function registerBexco(geometry) {
  const file = new URL('../../../public/data/landmarks-meta.json',import.meta.url);
  const atlas = new URL('../../../public/data/korea-atlas.json',import.meta.url);
  const world = new URL('../../../public/data/world-static.json',import.meta.url);
  const id = 'civic-busan-bexco';
  const sites = JSON.parse(readFileSync(world)).heroLandmarks.filter(e=>e.id===id);
  if (sites.length!==1 || !(sites[0].exclusionPoly?.length>=3)) throw Error('Missing BEXCO yard outline');
  const found = JSON.parse(readFileSync(file)).meta.filter(e=>e.id===id);
  if (found.length!==1 || found[0].ry || found[0].yOff) throw Error('Unexpected BEXCO placement');
  const pads = JSON.parse(readFileSync(atlas)).cfg.pads;
  const patches = bexcoPads(), existing = [];
  for (const [tx,tz,q,cells] of patches) {
    const edited = new Set(cells.map(([k])=>q+k));
    for (const [index,[x,z,k,values]] of pads.entries()) {
      if (x!==tx || z!==tz) continue;
      if (k===q) {
        if (values.length!==cells.length || !values.every(([d])=>edited.has(k+d)))
          throw Error('Shared BEXCO terrain anchor');
        existing.push(index);
      } else if (!patches.some(p=>p[0]===x && p[1]===z && p[2]===k)) {
        if (edited.has(k) || values.some(([d])=>edited.has(k+d) || k+d===q))
          throw Error('Overlapping BEXCO terrain');
      }
    }
  }
  const next = [...pads];
  if (!existing.length) next.push(...patches);
  else {
    if (existing.length!==patches.length || existing.some((k,i)=>i && k<=existing[i-1]))
      throw Error('Missing or misordered BEXCO grades');
    existing.forEach((k,i)=>{next[k]=patches[i];});
  }
  replace(atlas,pads,next);
  replace(file,found[0],{...found[0],...geometry});
  // The gallery crosses a chunk edge outside the tree-clear circles.
  // Give block-yards and open-lamps the existing mapped site outline.
  replace(world,sites[0],{...sites[0],excludeYards:true});
}
