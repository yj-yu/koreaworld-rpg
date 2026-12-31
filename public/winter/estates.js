import {shops} from './shops.js';
export function estates(c,make){
  const pair=[-.46,.46].map(lane=>shops(c,make,'estateEntries',lane));
  return {update(dt){for(const a of pair)a.update(dt);},
    sample(s,x,y,z){for(const a of pair)a.sample(s,x,y,z);},
    dispose(){for(const a of pair)a.dispose();}};
}
