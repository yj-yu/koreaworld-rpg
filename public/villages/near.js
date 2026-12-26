// Which old trees and villages stand near the player: the list public/nature asks for twice a second.
import { gameNow } from '../lib/game-day.js';
import { createHamlets } from './hamlets.js';
import * as trees from './trees.js';

const { hypot } = Math;

export async function open(env) {
  const [heritage, counties] = await Promise.all([env.json('villages/heritage.json'), env.json('nature/farmland.json')]);
  const hamlets = createHamlets(env, counties);
  const standing = heritage.trees.map(tree => {
    const [x, z] = env.xz(tree.lat, tree.lon);
    return { tree, x, z, r: 14 };
  });
  const list = [];
  return {
    hamlets,
    sites(x, z, reach) {
      list.length = 0;
      trees.clearFar(x, z);
      for (const s of standing) {
        if (hypot(s.x - x, s.z - z) - s.r > reach) continue;
        s.dress = trees.dressOf(s.tree, gameNow());
        s.k = 'now:tree' + s.tree.no + s.dress;
        list.push(s);
      }
      list.push(...hamlets.sites(x, z, reach));
      return list;
    },
    build: (site, env_, out) => (site.tree ? trees : hamlets).build(site, env, out),
    leave() {
      trees.clearFar(0, 0, -1);
      hamlets.leave();
    },
  };
}
