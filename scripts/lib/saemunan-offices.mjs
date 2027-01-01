// Saemunan-ro, west to east. The site on the bend is the only one
// rotated away from the street grid. Keep the fitted door, collision
// outline, office windows and rooftop equipment in the same frame.
import assert from 'node:assert/strict';
import { officeKit } from './teheran-office.mjs';
import { dogokPodium } from './dogok-tower.mjs';
import { roofTerraces } from './roof-terraces.mjs';
import { saemunanGlass } from './saemunan-glass.mjs';
import { saemunanLobby } from './saemunan-lobby.mjs';
import { saemunanRoof } from './saemunan-roofs.mjs';
import { heungkuk,concordian } from './saemunan-west.mjs';
import { sTower,officia } from './saemunan-east.mjs';

export async function saemunanOffice(site){
  const {wing,base,h}=site;
  const kit=officeKit(site,saemunanGlass(wing));
  const coll=[],walls=[],far=[];
  const porch=dogokPodium(kit,site,base,coll);
  coll[0].lift=false;
  const frame={...kit,...roofTerraces(kit,coll,far,walls),site};
  const fit={H:heungkuk,C:concordian,S:sTower,O:officia};
  saemunanLobby(frame,coll[0].pts,porch);
  fit[wing](frame);
  saemunanRoof(frame);
  assert.equal(Math.max(...coll.map(t=>t.h)),h);
  return {asset:await kit.finish(),coll,far,walls,porch};
}
