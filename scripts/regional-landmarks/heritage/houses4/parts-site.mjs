// Placement and record shared by the eight houses of the houses4 group. The seat comes from the ground that the game streams.
import { finish } from '../churches-east/parts-finish.mjs';

export { anchor, start } from '../civic-west/parts-site.mjs';

const TOWN = { iksan: ['익산', 'Iksan'], jeongeup: ['정읍', 'Jeongeup'], gimje: ['김제', 'Gimje'], suncheon: ['순천', 'Suncheon'], gongju: ['공주', 'Gongju'], ulleung: ['울릉', 'Ulleung'], geochang: ['거창', 'Geochang'], busan: ['부산 동구', 'Dong-gu, Busan'] };

export function publish(k, { place, record, documented, estimated, ...site }) {
  const [gu, enGu] = TOWN[place];
  return finish(k, { gu, enGu, near: 1500, ...site, notes: `${documented} Source: Korea Heritage Service open API (https://www.khs.go.kr), record ${record}; official photographs were compared by eye only. Estimated: ${estimated}` });
}
