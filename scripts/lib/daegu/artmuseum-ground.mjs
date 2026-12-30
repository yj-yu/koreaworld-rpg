// North-west return of the existing grass roof. The five degrees, roof
// corners and original centre stay in the game's east/south frame.
import {readFileSync, writeFileSync} from 'node:fs';

export const id = 'daegu-art-museum';
const angle = 5 * Math.PI / 180;
const round = n => +n.toFixed(8);
export const plan = {
  angle, floor:-7.4, back:-32.75, west:-38.5, soffit:3.46, doorDepth:.267,
  fins:[-60.58,-55.38,-50.18,-44.98], thickness:.84,
  trees:[[-49.1,-51.6,6.23],[-49.7,-61.9,5.39],[-35.75,-62.99,5.85]],
  court:[-51.2,-32.75,-64.8,-42], path:[-46.6,-38.6,-68,-64.8],
};
export function at(u,v) {
  const c=Math.cos(angle),s=Math.sin(angle);
  return [u*c-v*s, u*s+v*c];
}

// 10 m mesh. Pick a single sample under the lawn wing, in the same tile
// as the doors. The source heights of the detailed and fallback surveys
// differ by over 60 m. Neither a sea-level datum nor the south roof works.
export function galleryPads() {
  const bench=[], bank=[];
  // Column and row here count 10 m steps from (149670,193010).
  const q=98*105+70;
  const row=(cells,z,left,...rise)=>rise.forEach((dm,i)=>
    cells.push([(z+5)*105+left+i-1,dm]));
  // Keep the four returns of the plaza and the narrow north path level.
  for (let z=-7;z<=-4;z++) row(bench,z,-5,0,0,0,0);
  // The rough hillside reaches this lawn from much further downhill.
  // Keep the walking line shallow, then blend back to the flanking bank.
  row(bench,-12,-6,-151,-144,-129,-129,-121);
  row(bench,-11,-6,-124,-112,-94,-96,-97);
  row(bench,-10,-7,-139,-109,-84,-61,-63,-81);
  row(bench,-9,-8,-142,-116,-87,-55,-31,-31,-52,-64);
  row(bench,-8,-8,-119,-90,-60,-30,-14,-14,-24,-41);
  row(bench,-7,-8,-88,-58,-29);
  row(bench,-7,-1,-25);
  row(bench,-6,-8,-86,-56,-27);
  row(bench,-5,-7,-52,-25);
  row(bench,-4,-7,-44,-21);
  row(bank,-12,-6,-101,-89,-83,-84,-87);
  row(bank,-11,-6,-81,-74,-68,-63,-64);
  row(bank,-10,-7,-69,-63,-57,-50,-46,-48);
  row(bank,-9,-8,-63,-56,-50,-39,-30,-26,-25,-31);
  row(bank,-8,-8,-50,-43,-31,-18,-12,-11,-14,-15);
  row(bank,-7,-8,-37,-28,-14);
  row(bank,-7,-1,-5);
  row(bank,-6,-8,-19,-16,-8);
  row(bank,-5,-7,1,0);
  row(bank,-4,-7,20,10);
  // At the opposite corner keep the dry hill out of the roof garden.
  // Use a nearer sample in the east, so this also follows the lower
  // hillside on the detailed map.
  const east=[149,192,100*105+79,[[1,-2],[105,2],[106,4]]];
  const end=[149,192,99*105+81,[[105,-2],[210,9]]];
  return [[149,192,q,bench],[149,192,q,bank,1],east,end];
}

export function galleryAccess() {
  const {west,back,fins,thickness,soffit,court,path,floor}=plan;
  const coll=[];
  const wall=(a,b,c,d,h,lo)=>coll.push([a,b,c,d,h,-angle,...(lo==null?[]:[lo])].map(round));
  const platform=([a,b,c,d])=>({
    pts:[[a,c],[b,c],[b,d],[a,d]].map(p=>at(...p).map(n=>+n.toFixed(4))),
    slope:[floor,0,0],
  });
  // Leave the passage under the eaves open all the way to each leaf.
  wall(back,113,-61,-32.4,4.62);
  // Hold the lens and feet clear of the metal reveals and door pulls.
  wall(back-plan.doorDepth,back,fins[0],fins[2],floor+3.42);
  wall(west,back,-61,-42,4.62,soffit);
  for (const v of fins) wall(west,back,v-thickness/2,v+thickness/2,soffit);
  wall(-61,22,-42,-37.3,15.9);
  wall(-54,14,-37.3,-21,12.6);
  wall(-61,19.5,-21,-16.3,15.9);
  wall(14,34,-31.5,-14,10.1);
  wall(-91.5,37,-14,9.5,13.2);
  wall(-63,24,9.5,15.5,10.6);
  coll.push({pts:[[80,-49],[95,-60],[108.5,-47.5],[93.5,-35]],h:8.6});
  for (const [x,z] of plan.trees)
    wall(x-.65,x+.65,z-.65,z+.65,floor+2.93);
  return {
    coll, viewColl:coll.map((_,i)=>i), plat:[platform(court),platform(path)],walkSlope:true,
    groundOffset:[11.75495666,-51.9485,-7.5],
  };
}

export function registerGallery() {
  const path = name => new URL('../../../public/data/'+name+'.json',import.meta.url);
  const catalog=path('landmarks-meta'), atlas=path('korea-atlas');
  const file=readFileSync(catalog,'utf8'), terrain=readFileSync(atlas,'utf8');
  const rows=JSON.parse(file).meta.filter(m=>m.id===id);
  if (rows.length!==1 || rows[0].ry || rows[0].yOff || rows[0].glb!=='models/heroes/'+id+'.glb')
    throw Error('Unexpected Daegu Art Museum placement');
  const prev=JSON.parse(terrain).cfg.pads, pads=galleryPads();
  const overlap=prev.filter(([x,z])=>x===149&&z===192);
  const next=[...prev];
  if (!overlap.length) next.push(...pads);
  else if (JSON.stringify(overlap)!==JSON.stringify(pads))
    throw Error('Review neighbouring Suseong grades first');
  function change(text,a,b) {
    const token=JSON.stringify(a);
    if (text.split(token).length!==2) throw Error('Unexpected Daegu Art Museum register format');
    return text.replace(token,JSON.stringify(b));
  }
  const updated=change(file,rows[0],{...rows[0],...galleryAccess()});
  const graded=change(terrain,prev,next);
  if (updated!==file) writeFileSync(catalog,updated);
  if (graded!==terrain) writeFileSync(atlas,graded);
}
