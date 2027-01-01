import { encodeFrame } from './protocol.mjs';
import { withLayers,skyBlock } from './layers.mjs';
import { windowBlock } from './windows.mjs';

// activities.cpp checks all six permutations against the first pose
// in each test directory, including the original and dressed skaters.
export function writeActivityOrders(frame,ACT1,save) {
  const rainy={...frame,sky:{...frame.sky,weather:'rain',pinned:'night',windowRates:[.1,.2,.3,.4]},
    atmosphere:{density:.625,opacity:.75,film:.5,north:2,east:-3}};
  const WIN1=windowBlock(rainy,true),ATM1=skyBlock(rainy);
  const orders=[{WIN1,ATM1,ACT1},{WIN1,ACT1,ATM1},{ACT1,WIN1,ATM1},
    {ACT1,ATM1,WIN1},{ATM1,ACT1,WIN1},{ATM1,WIN1,ACT1}];
  for (const [j,blocks] of orders.entries()) {
    const mode=['walk','drive','fly'][j%3];
    const mixed=encodeFrame({...rainy,player:{...rainy.player,mode}},902,2);
    save('order'+j+'.kwf',withLayers(mixed,blocks));
  }
}
