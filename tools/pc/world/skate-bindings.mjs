// Inspect only the fitting hooks in the same source that generates the
// live instanced poses. The first row of each part is its own moving pivot.
// No distance, speed, route, collision or timing rule is reconstructed.
import { skateDeck,skateFittings } from '../../../public/app-ext/north-skaters.js';

// The source floats the batch over raised painted lines and uses contact
// decals. The native renderer casts its own shadows on a 2 cm district
// mesh. Resolve the floor once for the entire group, before a close model
// arrives. Never move a web actor or change the surface used by the game.
export function courseSettings(level) {
  if (level!=='full' && level!=='ultra') return level;
  const shift=[false,true].map(inline=>{
    const {surface,draw}=skateDeck(inline);
    return Math.round(surface*50)/50-draw;
  });
  return {level,shift};
}

export function skateBindings(inline) {
  const counts=[0,0,0],people=[];
  let part;
  const store=(type,colour,size)=>{
    if (!part || !Number.isInteger(colour) || colour<0 || colour>0xffffff ||
        !size.every(x=>x>0 && Number.isFinite(x)))
      throw Error('Unknown skate fitting');
    part[type].push({type,index:counts[type]++,colour,size});
  };
  skateFittings(inline,{
    part(id,name,side=0) {
      if (id===people.length && name==='suit' && side===0) people.push({id,inline});
      if (id!==people.length-1 || !people[id] || people[id][name+side]) throw Error('Invalid fitting order');
      people[id][name+side]=part=[[],[],[]];
    },
    ball(x,y,z,w,h,d,c){store(0,c,[w,h,d]);},
    link(x,y,z,a,b,f,w,d,c){store(1,c,[w,Math.hypot(a-x,b-y,f-z),d]);},
    block(x,y,z,w,h,d,c){store(2,c,[w,h,d]);},
    contact(){}
  });
  // An unfamiliar fitting is left entirely to the ordinary batch renderer.
  // Keep attachments, including blades and helmets, atomic for each person.
  return {counts,people:people.filter(knownFittings)};
}

// Check even the slots expected to be empty. If the source adds a piece,
// this person stays in the ordinary draw and all subsequent indices still
// point to the correct rider.
export function knownFittings(p) {
  const matches=(part,balls,links,blocks)=>part?.length===3 &&
    part[0].length===balls && part[1].length===links && part[2].length===blocks;
  if (Object.keys(p).length!==13 || !matches(p.suit0,4,3,0) ||
      !(matches(p.head0,3,0,3) || matches(p.head0,5,0,3)) ||
      !(p.inline ? matches(p.cap0,2,2,2) : matches(p.cap0,0,0,0) || matches(p.cap0,2,0,0))) return false;
  for (const side of [-1,1]) {
    if (!matches(p['face'+side],2,0,0) || !matches(p['arm'+side],3,2,0) ||
        !matches(p['leg'+side],p.inline?2:1,2,0) ||
        !matches(p['skate'+side],p.inline?6:2,0,p.inline?4:6)) return false;
  }
  return true;
}
