// Placement and record shared by the eight sites of the civic-east group.
import { finishSite } from '../../../lib/modern-kit.mjs';

export { anchor, sides, start } from '../civic-west/parts-site.mjs';

const TOWN = { sangju: ['상주', 'Sangju'], cheongdo: ['청도', 'Cheongdo'], anseong: ['안성', 'Anseong'], tongyeong: ['통영', 'Tongyeong'], ulju: ['울산 울주군', 'Ulju, Ulsan'], taebaek: ['태백', 'Taebaek'], mungyeong: ['문경', 'Mungyeong'] };

export function publish(k, { town, record, documented, estimated, ...site }) {
  const [gu, enGu] = TOWN[town];
  return finishSite(k.b, { gu, enGu, near: 1500, ...site, notes: `${documented} Source: Korea Heritage Service open API (https://www.khs.go.kr), record ${record}; official photographs were compared by eye only. Estimated: ${estimated}` });
}
