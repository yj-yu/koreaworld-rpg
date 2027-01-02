// The original index owns the 500 m chunk attribution and local offsets.
// Read only its immutable data. No player, actor or gameplay collision.
import {make as smallParks} from '../../../public/props/small-parks.js';
import {SMALL_PARKS} from '../../../public/props/small-parks-data.js';
import {manifest} from './terrain.mjs';

export const parkOwners=smallParks({}).index(SMALL_PARKS);
const index=new Map();
// The garden floor uses an exact five-metre disk and a short transition.
// Each live 0.5 m cell may place a tip .25*sqrt(2)+.044+.009 m away
// including wind. Exclude that cell as a unit, preserving all 12 tufts
// and their source seed everywhere else, including on revisits.
const radius=5.34,tip=.41,half=5.75,reach=radius+tip+half;
for(const [key,parks] of parkOwners) {
  if(manifest.chunks[key]) continue;
  for(const pk of parks) for(const [type,x,z] of pk.props) {
    if(type>1 || !pk.ring.length) continue;
    for(let i=Math.floor((x-reach)/1000);i<=Math.floor((x+reach)/1000);i++)
      for(let j=Math.floor((z-reach)/1000);j<=Math.floor((z+reach)/1000);j++) {
        const tile=i+','+j;
        if(!index.has(tile)) index.set(tile,[]);
        index.get(tile).push({x,z,r:radius});
      }
  }
}

export function parkHubs(tx,tz) { return index.get(tx+','+tz); }

// Called only after validating a complete field and before invoking the
// original meadow generator. Never edit an upstream sample or height.
export function clearParkMeadow(cx,cz,cover) {
  const list=parkHubs(Math.floor(cx/1000),Math.floor(cz/1000));
  if(!list) return;
  for(const {x,z,r} of list) {
    if(Math.abs(x-cx)>reach || Math.abs(z-cz)>reach) continue;
    for(let i=0;i<24;i++) {
      const dx=cx+i*.5-half-x,limit=(r+tip)**2-dx*dx;
      if(limit<=0) continue;
      for(let j=0;j<24;j++) if((cz+j*.5-half-z)**2<limit) cover[i*25+j]=0;
    }
  }
}
