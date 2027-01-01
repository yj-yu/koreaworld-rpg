// node scripts/textures/build-surface-scans.mjs [directory with cached JPEGs]
// Each 2 m patch (4 m for asphalt) retains its relative RGB, cavity shading,
// normal and roughness. Local mean normalization keeps distant mips neutral.
import { bakeAtlas } from './scan-atlas.mjs';
const scans = [
  [
    "leafy_grass",
    [
      "cfa40bc9d9417d1852db8753a8d5917f110c40101179f63543c382e39bc05e4a",
      "832328216adc0a7e1f70a31d5ee48c9ab7f2152d83816122736cf42ac4b2ebd6",
      "95432451cb2693794459fe7ea339ea9ffdb5959c40373740f80a4aa1703f089d"
    ]
  ],
  [
    "forest_leaves_03",
    [
      "9e6604b5958dfa46a6353a8358774e0d35dc0b8dd4c926570eef3134d7d9d92c",
      "b3055048b1f1ef26cd2b42ce7abea1e17f875e8fd31e449fe132546ab102f9d9",
      "6e712345b46d7642f11f83dfd71b61dd810dc217300e0e5ef1d3862aff38856a"
    ]
  ],
  [
    "asphalt_04",
    [
      "837a78bb1e94864c221f847c85480484e953a9ee958772481dd2c501e18def2e",
      "18b91c2a6d83a8fbaa8d7fe84e80a66bd6451e4ec2774a09bf4429498c8f3912",
      "35f582fb66d223d242d294616aec5749affdc6ca0a97067311cd6f247f7ef081"
    ]
  ],
  [
    "concrete_wall_006",
    [
      "fea247dd085cd05d8deb335234c834764d622029da351f8bcc8913935316bacd",
      "4ff16bb96fc2df3ef71d22007151aff1d8bf7cb10a493d3f8e973213a99dd428",
      "b5ab58c363e1802611c30bc456066d32b3f9b9697fb73d6acc983b8390a662ac"
    ]
  ]
];
await bakeAtlas(scans, 'scan', 1024, '1k');
