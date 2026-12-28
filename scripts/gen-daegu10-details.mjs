// Four Daegu landmarks, new in round 10. Run: node scripts/gen-daegu10-details.mjs [id ...]
// The opera house also requires Blender 4.3.2 on PATH for the lobby.
// Outlines: OpenStreetMap (ODbL) and aerial views. Fronts: photos on korean.visitkorea.or.kr.
// Pictures were looked at for shape, proportion and colour only; none is stored here.
// Estimated: heights that no source gives, bay counts, colours, and sides that no photo shows.
import { exportLeveled } from './lib/leveled-kit.mjs';
import { operaHouse } from './lib/daegu10/opera-house.mjs';
import { footballGround } from './lib/daegu10/football-ground.mjs';
import { bellPavilion } from './lib/daegu10/bell-pavilion.mjs';
import { gwanpungnu } from './lib/daegu10/gwanpungnu.mjs';

const MAKE = { 'daegu-opera-house': operaHouse, 'daegu-goseong-football': footballGround, 'daegu-dalgubeol-bell': bellPavilion, 'daegu-gwanpungnu': gwanpungnu };
const want = process.argv.slice(2);
for (const [id, make] of Object.entries(MAKE)) if (!want.length || want.includes(id)) {
  const model = make();
  console.log(JSON.stringify(await exportLeveled(model, id, { finish: model.finish })));
  model.writeWalk?.();
}
