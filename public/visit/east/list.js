// Sights of Gyeongsang and Gangwon: where a module wakes, metres from the point. Positions are map coordinates of the landmark models of this
// repository or of OpenStreetMap contributors (ODbL); what stands where inside a sight, and which places are estimates: <sight>/plan.js.
export const EAST = [
  ['gaetbae', 38.202971, 128.592581, 320, () => import('./gaetbae/index.js')],          // Sokcho: the ferry one pulls oneself
  ['hourglass', 37.68664, 129.03782, 420, () => import('./hourglass/index.js')],        // Jeongdongjin: the hourglass of one year
  ['homigot', 36.076781, 129.568731, 460, () => import('./homigot/index.js')],          // Pohang: first sunrise, the hand in the sea
  ['ganjeolgot', 35.35925, 129.36095, 460, () => import('./ganjeolgot/index.js')],      // Ulsan: the great letter box
  ['drones', 35.153903, 129.120119, 900, () => import('./drones/index.js')],            // Busan Gwangalli: lights over the bay on Saturdays
  ['hahoe', 36.5408, 128.5205, 900, () => import('./hahoe/index.js')],                  // Andong: mask play, fire over the river
  ['jinju', 35.18894, 128.0826, 520, () => import('./jinju/index.js')],                 // Jinju: lanterns on the Namgang
  ['icefish', 38.1049, 127.71092, 420, () => import('./icefish/index.js')],             // Hwacheon: fishing through the ice in January
  ['snowfest', 37.11934, 128.95018, 380, () => import('./snowfest/index.js')],          // Taebaeksan: snow figures, a block to carve, sleds
  ['moonbridge', 36.57657, 128.761, 640, () => import('./moonbridge/index.js')],        // Andong: light on Woryeonggyo, moon boats, fountain
  ['danoje', 37.74854, 128.89612, 380, () => import('./danoje/index.js')],              // Gangneung: Dano by the lunar calendar
  ['dive', 37.193484, 127.743667, 6000, () => import('./dive/index.js')],               // Chungju Angseong: a tandem skydive from the drop zone's aircraft
  ['zip', 37.36213, 128.63561, 2600, () => import('./zip/index.js')],                  // Jeongseon Byeongbangchi: the zip wire down to the Donggang
  ['surf', 37.9754, 128.7602, 900, () => import('./surf/index.js')],                   // Yangyang Jukdo beach: rent a board, paddle out, catch a wave
  ['para', 36.9674, 128.3838, 5200, () => import('./para/index.js')],                   // Danyang Yangbangsan: a tandem paraglider from the summit to the river
  ['sail', 35.15999, 129.13724, 700, () => import('./sail/index.js')],                 // Busan Suyeong Bay: hire a dinghy and sail it with the wind of the day
  ['horse', 33.38364, 126.73655, 700, () => import('./horse/index.js')],              // Jeju Gasi-ri: ride a Jeju horse at a walk, trot and canter
  ['para-okmasan', 36.318, 126.635, 5200, () => import('./para/index.js').then(m => m.site('okmasan'))],  // Boryeong Okmasan: the same flight from the summit to the west foot
  ['ski', 37.6274, 128.6771, 4800, () => import('./ski/index.js')],                    // Pyeongchang Yongpyong: skis or a board, lifts, the mapped runs
  // the same module at the other ski resorts, some of them outside these two regions (middle and reach: scripts/ski/resort.py)
  ...[['phoenix', 37.57905, 128.3159, 1700], ['vivaldi', 37.64156, 127.68597, 1400], ['high1', 37.19111, 128.82958, 2900], ['edenvalley', 35.42404, 128.98491, 1300], ['konjiam', 37.33403, 127.28646, 1500],
    ['elysian', 37.8177, 127.58713, 1300], ['muju', 35.87702, 127.74106, 2400], ['oakvalley', 37.40509, 127.81537, 1300], ['jisan', 37.21372, 127.34316, 1200],
    ['alpensia', 37.65279, 128.67254, 1200], ['wellihilli', 37.48524, 128.24666, 1500]]
    .map(([id, lat, lon, reach]) => ['ski-' + id, lat, lon, reach + 2200, () => import('./ski/index.js').then(m => m.resort(id))]),
];
