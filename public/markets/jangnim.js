import { maker, geometryOf } from './kit/build.js';
import { windowShop } from './shop-window.js';

// Daega Myeonok, DiningCode NDa4sI9pDE6f. Proportions from the street
// photograph. Dimensions, service hours, price and outdoor seat are estimates.
export const site = {
  id: 'market-jangnim', x: 175415.1, z: 275618.5, yaw: 158 * Math.PI / 180,
  sheets: ['shop', 'daega'], hours: [10, 20],
  build(p, open) {
    const { box, sign } = p;
    const steel = 0xabaeac, shadow = 0x393532, pink = 0x995f58;
    for (const y of [0,3.13]) box(0, y, .21, 6.35, 3.13, .36, pink, { cell: 'daega-tile' });
    // Tiled piers, stone bands and recessed upstairs glazing.
    for (const y of [1.18, 2.65, 5.86]) box(0, y, .41, 6.35, .17, .05, 0xbda693);
    box(0, 4.4, .45, 5.46, 1.46, .11, 0x495155, { cell: 'daega-window' });
    for (const a of [-2.72, -1.31, 1.54, 2.72]) box(a, 4.4, .53, .06, 1.46, .09, steel);
    for (let j = 0; j < 9; j++) box(-2.02, 4.49 + j * .14, .52, 1.33, .049, .03, 0x636368);
    for (const y of [4.42,5.81]) box(0, y, .54, 5.51, .052, .09, steel);
    sign('녹차빈대떡', .12, 5.16, .58, 2.65, .81, '#929c97', '#792724', { face: 3 });
    // Two inks on one fascia, with short colour bars on opposite edges.
    box(0, 2.78, .54, 5.49, 1.66, .28, 0xe9cd95);
    box(0, 3.18, .69, 5.46, 1.19, .04, shadow, { cell: 'daega-board' });
    sign('냉면 밀면', -1.48, 2.99, .81, 2.04, .35, '#edd29c', '#193c79');
    sign('전문점', .24, 2.99, .81, 1.28, .35, '#edd29c', '#932524');
    [0x263f89, 0x298164, 0xffb328, 0xa32421].forEach((c, i) => {
      box(-2.42 + i * .61, 4.37, .84, .61, .065, .02, c);
      box(2.42 - i * .61, 2.79, .73, .61, .055, .02, c);
    });
    box(0, 2.5, .58, 6.33, .23, .46, shadow);
    for (const y of [2.53, 2.67]) box(0, y, .82, 6.33, .027, .03, steel);
    sign('35', -2.94, 2.07, .5, .35, .22, '#223862', '#ffffff');
    box(0, 0, .72, 5.55, .09, .88, 0x938a80);
    p.solid(0, .35, 6.32, .4, 2.5);
    const counter = p.next(-1.87, .72);
    counter.shop('bowl', '대가면옥', 'noodle', 'food',
      { menu: ['물냉면 한 그릇', 8000, 6, 'bowl', '시원한 육수에 면이 쫄깃해요'] }, 1.45);
    if (!open) {
      box(0, .09, .55, 5.43, 2.41, .1, steel, { cell: 'shutter' });
      return;
    }
    box(0, .09, .46, 5.42, 2.4, .1, shadow, { cell: 'daega-glass', lit: .16 });
    for (const a of [-2.69, -1.05, 0, 1.05, 2.69]) box(a, .09, .57, .055, 2.42, .09, shadow);
    for (const a of [-1.87, -.53, .53, 1.87]) {
      const w = Math.abs(a) < 1 ? .99 : 1.58;
      for (let j = 0; j < 6; j++) box(a, .11 + j * .145, .55, w, .137, .03, 0x788184);
      box(a, .99, .56, w, .09, .04, 0xeee9d8);
    }
    for (let i = 0; i < 5; i++) {
      box(-.34 + i * .17, 1.92, .59, .146, .38, .02, 0xefe6cf);
      box(-.34 + i * .17, 2.04, .61, .066, .16, .01, 0x468363);
    }
    box(-1.87, .09, .59, 1.58, .43, .05, pink, { cell: 'daega-tile' });
    for (const x of [-2.68, -1.04, 0, 1.04, 2.68]) box(x+.018, .09, .623, .012, 2.4, .012, steel);
    for (const a of [-.09, .09]) box(a, 1.17, .65, .025, .44, .1, steel);
    sign('밀면 냉면 전문점', -1.87, 1.62, .61, 1.54, .34, '#d5cdb4', '#292532');
    sign('수제', 1.86, 2.01, .61, 1.45, .35, '#d9ceb1', '#23232d');
    sign('만 두', 1.86, 1.53, .61, 1.45, .52, '#d9ceb1', '#961e22');
  },
};

// The street photo shows an unobstructed window. Set out the stool and
// folding table only for the duration of a seated order.
export function create(K) {
  const api = windowShop(K, site, 6.35, 6.26);
  let furniture;
  function pack() {
    furniture?.removeFromParent();
    furniture?.geometry.dispose();
    furniture = null;
  }
  return {
    ...api,
    step(dt) {
      api.step(dt);
      if (!api.orders.meal) { if (furniture) pack(); return; }
      if (furniture) return;
      const { P } = api.orders.meal.a;
      const [x,z] = P.at(0,0), m = maker({ x, y: P.y, z }, site.sheets);
      const steel = [.42,.45,.46], dark = [.047,.042,.038];
      const part = (a,y,f,w,h,d,c) => {
        const [u,v] = P.at(a,f);
        m.box(u, P.y+y, v, P.yaw, w,h,d,c);
      };
      for (const a of [-.59,.59]) part(a,0,1.14,.06,.74,.36,dark);
      part(0,.73,1.14,1.42,.045,.44,steel);
      part(0,0,1.5,.1,.4,.1,dark);
      part(0,.4,1.5,.34,.05,.32,[.4,.04,.02]);
      const shop = K.scene.getObjectByName(site.id);
      furniture = new K.THREE.Mesh(geometryOf(K.THREE,[m.packed()]), shop.material);
      furniture.position.set(x,P.y,z);
      K.scene.add(furniture);
    },
    dispose() { pack(); api.dispose(); },
  };
}
