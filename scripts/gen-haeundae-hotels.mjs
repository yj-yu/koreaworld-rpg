// node scripts/gen-haeundae-hotels.mjs [haeundae-westin-josun ...]
// Then run node scripts/regional-landmarks/register-bespoke.mjs.
import { finishSite } from './lib/modern-kit.mjs';
import { westin } from './lib/haeundae/westin.mjs';
import { grandJosun } from './lib/haeundae/grand-josun.mjs';
import { paradise } from './lib/haeundae/paradise.mjs';
import { pale } from './lib/haeundae/pale-de-cz.mjs';

const hotels = [westin, grandJosun, paradise, pale];
const chosen = new Set(process.argv.slice(2));
const all = !chosen.size;
for (const build of hotels) {
  const { b, d, finish, site } = build();
  if (!all && !chosen.delete(site.id)) continue;
  await finishSite(b, {
    gu: '부산 해운대구', enGu: 'Haeundae-gu, Busan',
    night: 1.24, near: 1450, groundsByOutline: true, ...site,
  }, { d, finish });
}
if (chosen.size) throw Error('Unknown hotel ' + [...chosen].join(', '));
