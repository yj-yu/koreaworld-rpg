// The sights of Jeolla and Chungcheong: [id, latitude, longitude, metres at which it wakes, loader]. Positions: OpenStreetMap contributors (ODbL) and the
// landmarks of the map. This list is all that the rest of the game loads; every place is fetched when the player comes near.
export const WEST = [
  ['gochang', 35.42975, 126.70495, 460, () => import('./gochang/index.js')],          // Gochang Eupseong: round the wall with a stone on the head
  ['nagan', 34.9071, 127.3399, 330, () => import('./nagan/index.js')],                // Naganeupseong: new thatch for the winter
  ['tapsa', 35.75822, 127.41136, 220, () => import('./tapsa/index.js')],              // Maisan Tapsa: ice that grows upward in the bowls of water
  ['gwanghallu', 35.40283, 127.37925, 230, () => import('./gwanghallu/index.js')],    // Gwanghalluwon in Namwon: the swing
  ['gyeongam', 35.98130, 126.73462, 260, () => import('./gyeongam/index.js')],        // Gyeongam-dong railway village in Gunsan: rails between the houses
  ['gongsan', 36.46447, 127.12385, 240, () => import('./gongsan/index.js')],          // Gongsanseong in Gongju: change of the guard, roast chestnuts
];
