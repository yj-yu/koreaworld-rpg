// Placement and record shared by the sites of the civic3 group.
import { finishSite } from '../../../lib/modern-kit.mjs';

export { anchor, sides, start } from '../civic-west/parts-site.mjs';

const TOWN = {
  daejeon: ['대전 동구', 'Dong-gu, Daejeon'], busan: ['부산 동구', 'Dong-gu, Busan'], daegu: ['대구 중구', 'Jung-gu, Daegu'], yeosu: ['여수', 'Yeosu'],
  gwangyang: ['광양', 'Gwangyang'], gimje: ['김제', 'Gimje'], buyeo: ['부여', 'Buyeo'], seogwipo: ['서귀포', 'Seogwipo'],
};

export function publish(k, { town, record, documented, estimated, ...site }) {
  const [gu, enGu] = TOWN[town];
  return finishSite(k.b, { gu, enGu, near: 1500, ...site, notes: `${documented} Source: Korea Heritage Service open API (https://www.khs.go.kr), record ${record}; official photographs were compared by eye only. Estimated: ${estimated}` });
}
