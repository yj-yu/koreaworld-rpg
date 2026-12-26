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
];
