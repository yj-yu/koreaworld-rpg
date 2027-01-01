// Placement and record shared by the nine places of the houses5 group. The seat comes from the ground that the game streams.
import { finish } from '../churches-east/parts-finish.mjs';

export { anchor, start } from '../civic-west/parts-site.mjs';

const TOWN = {
  busan: ['부산 동구', 'Dong-gu, Busan'], jangheung: ['장흥', 'Jangheung'], gimje: ['김제', 'Gimje'], suncheon: ['순천', 'Suncheon'], daejeon: ['대전 중구', 'Jung-gu, Daejeon'],
  wonju: ['원주', 'Wonju'], yongin: ['용인', 'Yongin'], uljin: ['울진', 'Uljin'],
};

export function publish(k, { place, record, documented, estimated, ...site }) {
  const [gu, enGu] = TOWN[place];
  return finish(k, { gu, enGu, near: 1500, ...site, notes: `${documented} Source: Korea Heritage Service open API (https://www.khs.go.kr), record ${record}; official photographs were compared by eye only. Estimated: ${estimated}` });
}
