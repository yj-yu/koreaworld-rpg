// Four independent parcels beside the west end of Tower Palace.
// The shop shell, street signs and real elevation of each door stay in
// the worker. All rooftop and facade coordinates use that door's lot.
import assert from 'node:assert/strict';
import { officeKit } from './teheran-office.mjs';
import { roofTerraces } from './roof-terraces.mjs';
import { dogokPodium } from './dogok-tower.mjs';
import { dogokGlass } from './dogok-west-glass.mjs';
import { academySuite } from './academy-suite.mjs';
import { acrovill,acrotel } from './acrovill.mjs';

export async function dogokWest(site){
  const {wing}=site;
  const kit=officeKit(site,dogokGlass(wing));
  const base=wing==='S'?9.24:wing==='C'?7.72:7.43;
  const coll=[],walls=[],far=[];
  const porch=dogokPodium(kit,site,base,coll);
  coll[0].lift=false;
  const pitch=wing==='C'?2.31:wing==='S'?2.71:2.89;
  const draw=wing==='S'?academySuite:wing==='C'?acrotel:acrovill;
  draw({...kit,...roofTerraces(kit,coll,far,walls),site,base,pitch});
  assert.equal(Math.max(...coll.map(t=>t.h)),site.h);
  return {asset:await kit.finish(),coll,far,walls,porch};
}
