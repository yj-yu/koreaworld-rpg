// Where each picture lies on the one page of the training site: [x, y, width, height] in pixels
export const PAGE = [1024, 512];
export const CELL = { town: [512, 192, 512, 64], site: [0, 192, 512, 64], reception: [0, 256, 256, 64], gear: [256, 256, 256, 64], screen: [512, 256, 256, 64], range: [768, 256, 256, 64], cpr: [0, 320, 256, 64], flag: [256, 320, 96, 64], slider: [352, 320, 80, 64], pane: [432, 320, 112, 96], glass: [0, 384, 154, 128], shut: [154, 384, 154, 128] };
for (let i = 0; i < 9; i++) CELL['sign' + i] = [i % 4 * 256, (i >> 2) * 64, 256, 64];
