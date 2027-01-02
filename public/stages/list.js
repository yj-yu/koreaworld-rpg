// The yards of regular traditional performances outside Seoul: [id, latitude, longitude, metres at which a yard wakes, loader]. All that the rest of the game loads
// of them. Middles as in programme.js (tests/stages.mjs compares them); places after the map of this repository and Korea Tourism Organization open data.
const stage = id => () => import('./site.js').then(m => m.open(id));
export const STAGES = [
  ['stage-anseong', 37.033774, 127.311101, 260, stage('anseong')],
  ['stage-yongin', 37.258776, 127.122519, 260, stage('yongin')],
  ['stage-pyeongtaek', 36.943246, 126.99755, 260, stage('pyeongtaek')],
  ['stage-yangju', 37.785427, 127.033419, 260, stage('yangju')],
  ['stage-incheon', 37.459686, 126.663995, 260, stage('incheon')],
  ['stage-miryang', 35.491764, 128.755070, 260, stage('miryang')],
  ['stage-gangneung', 37.778938, 128.877875, 260, stage('gangneung')],
  ['stage-imsil', 35.537171, 127.154524, 260, stage('imsil')],
  ['stage-buyeo', 36.304193, 126.899745, 260, stage('buyeo')],
];
