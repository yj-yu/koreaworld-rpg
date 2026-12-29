import { sculpt } from '../../public/nature/kit.js';
import * as village from '../../public/countryside/village/index.js';
import { layCommon } from '../../public/countryside/village/plan.js';

// Run the real site generator, using the same collision boxes as nature.
// Only publish it after the last piece has been drawn.
export function buildRing(v, env, game, collider) {
  return buildCommon(v,env,game,collider,'ring');
}

export async function buildCommon(v, env, game, collider, kind, pending) {
  const [sido, county, town] = v.area.split('|');
  env.villages = { near: () => [v], town: () => ({ sido,county,town }) };
  const data = village.load();
  const site = village.sites(data,v.x,v.z,600,env).find(s => s.from);
  if (!site) throw Error('No shared place');
  const built = game.scene.userData.nature.built;
  const key = 'village:' + site.k;
  const out = {
    far:sculpt(), near:sculpt(), coll:[], text(){}, crown(){}, path(){},
    solid(x,z,r,top) {
      out.coll.push({ pts:new Float32Array([x-r,z-r,x+r,z-r,x+r,z+r,x-r,z+r]),
        x0:x-r,z0:z-r,x1:x+r,z1:z+r,top });
    },
  };
  for (const _ of village.build(site,env,out)) {}
  if (!site.place) return;
  const piece = layCommon(site.place,v,site.customs).find(p => p.kind === kind);
  if (!piece) throw Error('Missing ' + kind);
  const look = (x=piece.x,z=piece.z) => village.sites(data,x,z,240,env);
  look();
  if (data.nearby.length || data.boards.length) throw Error('Available before publishing');
  built.set(key,{ coll:out.coll, version:site.version });
  collider.extra.push(...out.coll);
  look();
  pending?.(data,look);
  if (kind === 'board') await import('../../public/countryside/village/notice.js');
  await import('../../public/countryside/village/rest.js');
  await new Promise(resolve => setTimeout(resolve,0));
  look();
  return { [kind]:piece,look,key,data,away:() => village.away(data) };
}
