// Observation points on the eastern edge of one in-game road in Seogwipo.
// OSM via Overture, ODbL 1.0: public/data/grounds/orchards_-3_29.bin
// and public/korea/r_-3_29.bin. Row centres, crop and appearance are
// simulated. See scripts/bake-grounds-orchards.mjs and LICENSE-DATA.md.
// treeX/treeZ locate the row patch, never the player's walking target.
export const VISIT_SITES = [
  {
    id: 'a', name: '서귀포 감귤밭 남쪽', en: 'Seogwipo citrus, South',
    x: -33167.1, z: 472429, treeX: -33161.6, treeZ: 472429,
    seed: 772024, look: 14, fruit: 5,
  },
  {
    id: 'b', name: '서귀포 감귤밭 중간', en: 'Seogwipo citrus, Middle',
    x: -33175.5, z: 472321, treeX: -33173.2, treeZ: 472320.5,
    seed: 508456, look: 14, fruit: 5,
  },
  {
    id: 'c', name: '서귀포 감귤밭 북쪽', en: 'Seogwipo citrus, North',
    x: -33184.2, z: 472211, treeX: -33183, treeZ: 472210.8,
    seed: 892334, look: 14, fruit: 5,
  },
];
