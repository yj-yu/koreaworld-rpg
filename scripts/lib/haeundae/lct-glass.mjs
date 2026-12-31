// LCT curtain wall. Bake the transoms, blinds and room groups here. The
// game only changes the emissive gain on an ordinary pair of glTF maps.
import { PNG } from 'pngjs';
import { GLASS, GLOW, mulberry32 } from '../leveled-kit.mjs';

const WIDTH = 256, HEIGHT = 512, BAYS = 32;
const SWATCH = { crown: .25, room: .61, cool: .75, beacon: .91 };

function maps(letter, rows) {
  const home = letter !== 'hotel', pitch = home ? 6 : 5;
  const day = new PNG({ width: WIDTH, height: HEIGHT });
  const night = new PNG({ width: WIDTH, height: HEIGHT });
  const rand = mulberry32(210307 + rows);
  const put = (img, x, y, rgb) => {
    img.data.set([...rgb, 255], (y * WIDTH + x) * 4);
  };
  // A cyan and a violet screen, warm stair treads, cooler mechanical
  // floor beacons and red obstruction lights. Keep a margin for filtering.
  const crown = letter === 'b' ? [177, 100, 254] : [122, 204, 245];
  for (let y = 0; y < HEIGHT - pitch * rows; y++) for (let x = 0; x < WIDTH; x++) {
    put(day, x, y, [255, 255, 255]);
    put(night, x, y, x < 128 ? crown : x < 174 ? [252, 218, 170] : x < 214 ? [168, 220, 240] : [255, 64, 34]);
  }
  for (let f = 0; f < rows; f++) {
    let run = 0, light;
    const service = home ? [38, 62].includes(f + 9) : [20, 21, 48, 49, 76, 95, 96, 97].includes(f + 3);
    for (let bay = 0; bay < BAYS; bay++) {
      if (!run) {
        run = rand() < .6 ? 2 : 3;
        const on = !service && rand() < (home ? .076 : f < 17 ? .31 : .097);
        const tone = rand(), power = .34 + .55 * rand();
        const rgb = tone > .84 ? [195, 224, 246] : tone > .32 ? [255, 218, 161] : [244, 181, 123];
        light = on ? rgb.map(v => v * power) : null;
      }
      run--;
      const blind = rand() < .35 ? 1 + Math.floor((pitch - 2) * rand()) : 0;
      const shade = service ? -10 : Math.floor(rand() * 17) - 8;
      for (let i = 0; i < 8; i++) for (let j = 0; j < pitch; j++) {
        const x = bay * 8 + i, y = HEIGHT - f * pitch - j - 1;
        const sash = !i || i === 4, covered = blind >= pitch - j;
        const value = shade + (covered ? 18 : 0) + (j === 1 ? -9 : 0);
        const glass = [76 + value, 111 + value, 134 + value];
        put(day, x, y, !j ? [102, 129, 148] : sash ? [63, 86, 104] : glass);
        put(night, x, y, !j || !light ? [1, 3, 5] : light.map(v => v * (sash ? .12 : covered ? .22 : j === 1 ? .56 : 1)));
      }
    }
  }
  return [day, night].map(img => PNG.sync.write(img, { colorType: 2 }));
}

export function curtainWall(letter, rows) {
  const home = letter !== 'hotel', pane = home ? GLASS : GLOW;
  const v = floor => 1 - (floor * (home ? 6 : 5) + (floor === 0 ? .5 : floor === rows ? -.5 : 0)) / HEIGHT;
  // Corners run bottom left, top left, top right, bottom right, viewed
  // from the facade. Texture rows count upward from the first occupied floor.
  function glass(k, corners, color, left, right, lo = 0, hi = rows) {
    if (!k.pushQuad(pane, ...corners, color)) throw Error('Collapsed glass bay');
    const uv = k.buckets[pane].uv ??= [];
    uv.push(left / BAYS, v(lo), left / BAYS, v(hi), right / BAYS, v(hi), right / BAYS, v(lo));
  }
  function light(k, corners, color, type = 'room') {
    if (!k.pushQuad(GLOW, ...corners, color)) throw Error('Collapsed light');
    const uv = k.buckets[GLOW].uv ??= [];
    for (let i = 0; i < 4; i++) uv.push(SWATCH[type], 7 / HEIGHT);
  }
  function finish(doc) {
    const [day, night] = maps(letter, rows).map(img => doc.createTexture().setMimeType('image/png').setImage(img));
    for (const m of doc.getRoot().listMaterials()) {
      if (m.getName().endsWith('_glow') || home && m.getName().endsWith('_water')) {
        m.setBaseColorTexture(day).setEmissiveTexture(night).setEmissiveFactor([1, 1, 1]);
      }
    }
  }
  return { glass, light, finish };
}
