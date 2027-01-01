import { depthAt, flooded } from './high-water.js';
import { kit } from './props.js';

function lifeboat(T) {
  const m = kit(T);
  const orange = 0xde6027, rope = 0xfbe4aa;
  m.box(0x4c595e, 0, -.04, 0, 1.35, .12, .71);
  for (const side of [-1, 1]) {
    m.pipe(orange, .112, [-.61, .12, side * .38], [.61, .12, side * .38]);
    m.pipe(orange, .112, [side * .62, .12, -.38], [side * .62, .12, .38]);
    for (const x of [-.5, .5]) {
      m.ball(orange, side * .62, .12, x * .76, .22);
      m.pipe(rope, .118, [x - .035, .12, side * .38], [x + .035, .12, side * .38]);
    }
    m.box(0xfbc379, side * .29, .12, 0, .2, .04, .61);
  }
  m.pipe(0x4c595e, .025, [-.48, .16, -.3], [-.48, .84, -.3]);
  m.box(0xffefbb, -.35, .64, -.3, .26, .18, .02);
  m.box(0xe05a41, -.35, .69, -.287, .13, .04, .02);
  m.finish();
  return m;
}

function passenger(T, kind) {
  const m = kit(T);
  const chick = kind === 'chick', rabbit = kind === 'rabbit';
  const fur = chick ? 0xffd653 : rabbit ? 0xeee5d2 : 0xc59264;
  const dark = 0x43333a;
  m.ball(fur, 0, .13, 0, .26, .24, .34);
  m.ball(fur, 0, .25, .12, .27, .25, .23);
  for (const side of [-1, 1]) {
    const x = side * .068;
    m.ball(dark, x, .275, .212, .036);
    if (rabbit) {
      m.ball(fur, x, .446, .09, .086, .26, .08);
      m.ball(0xebaba7, x, .45, .115, .044, .19, .048);
    } else if (chick) {
      m.ball(0xffac40, x * 1.65, .136, -.035, .08, .13, .215);
    } else {
      m.ball(0x745045, x * 1.82, .235, .073, .1, .203, .13);
      m.pipe(0xb34642, .014, [x, .155, .161], [0, .13, .19]);
    }
    m.ball(chick ? 0xef8f42 : fur, x, .031, .11, .082, .062, .14);
  }
  m.ball(chick ? 0xeb7638 : dark, 0, .218, .243, .078, .046, chick ? .11 : .048);
  m.ball(fur, 0, .156, -.157, .104);
  m.finish();
  return m;
}

export function floodScene(T, world, block) {
  const { boat, animals, switchAt } = block.flood;
  const water = kit(T);
  water.box(0x437f9b, 0, -.09, 0, 11.6, .09, 7.71);
  for (let i = 0; i < 31; i++) {
    const x = ((i * 37) % 107 - 53) / 10;
    const z = ((i * 29) % 71 - 35) / 10;
    water.box(i % 2 ? 0x73b7cd : 0x549ab9, x, .002, z, .29 + (i % 4) * .11, .009, .035);
  }
  water.finish();
  const dinghy = lifeboat(T);
  const target = block.byId.get(boat);
  dinghy.group.position.set(target.x, target.y, target.z);
  const stranded = animals.map(a => passenger(T, a.kind));
  const pump = kit(T);
  pump.box(0x4b4c59, 0, 0, 0, .24, .17, .23);
  pump.ball(0xffba4b, 0, .2, 0, .19, .1, .19);
  pump.finish();
  const button = block.byId.get(switchAt);
  pump.group.position.set(button.x + .24, button.y, button.z - .18);
  const pieces = [water, dinghy, pump, ...stranded];
  for (const item of pieces) world.add(item.group);

  function draw(state) {
    const depth = depthAt(block, state.turn, state.pump);
    water.group.visible = depth >= 0;
    water.group.position.y = depth / 100;
    pump.group.visible = !state.used;
    let seat = 0;
    for (const [i, animal] of animals.entries()) {
      const { group } = stranded[i];
      const at = block.byId.get(animal.at);
      if (state.found & (1 << i)) {
        group.position.set(target.x - .35 + seat * .35, target.y + .16, target.z - .175);
        group.rotation.y = -.3;
        group.visible = true;
        seat++;
      } else {
        group.position.set(at.x - .19, at.y, at.z + .09);
        group.rotation.y = state.at === at.id ? 1.3 : .16;
        group.visible = state.turn >= animal.from && !flooded(at, depth);
      }
    }
  }
  return { draw, dispose() { for (const item of pieces) item.dispose(); } };
}
