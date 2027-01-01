import { createCat } from '../../street/cat.js';
import { COATS } from '../cat-core.js';
import { lit } from './escort.js';

export function nightMarket(m, block) {
  const nest = block.byId.get(block.basket);
  const { x, y, z } = nest;
  m.ball(0xffbf66, x, y + .04, z, 1.12, .12, .94);
  m.ball(0x937452, x, y + .07, z, .99, .12, .81);
  m.ball(0xe8a393, x, y + .11, z, .84, .09, .68);
  for (let i = 0; i < 24; i++) {
    const a = i * Math.PI / 12;
    m.ball(i % 2 ? 0xb78249 : 0xffc781, x + .49 * Math.cos(a),
      y + .105, z + .39 * Math.sin(a), .14, .19, .14);
  }
  for (let i = -6; i <= 6; i++) {
    const h = 2.8 + .012 * i * i;
    const u = i * .79;
    const v = -3.25;
    if (i < 6) m.pipe(0x382d30, .017, [u, h, v], [u + .79, 2.8 + .012 * (i + 1) ** 2, v]);
    m.pipe(0x443437, .023, [u, h, v], [u, h - .17, v]);
    if ((block.sourceId ?? block.id) === 'bakery') {
      m.ball(0xffca72, u, h - .25, v, .31, .22, .18);
      for (const d of [-.07, 0, .07]) m.box(0xf9e9ae, u + d, h - .28, v + .083, .03, .1, .02);
    } else if ((block.sourceId ?? block.id) === 'tide') {
      m.ball(0x97dbe8, u, h - .25, v, .32, .18, .12);
      m.ball(0x4ca6b4, u - .18, h - .25, v, .09, .21, .08);
      m.ball(0x32272d, u + .08, h - .23, v + .06, .036);
    } else {
      m.ball(i % 2 ? 0xff8c72 : 0xffdb8a, u, h - .3, v, .31, .4, .31);
      for (const dy of [.14, .49]) m.box(0x673446, u, h - dy, v, .16, .04, .16);
      m.pipe(0xef705c, .026, [u, h - .48, v], [u, h - .67, v]);
    }
  }
}

export function companion(T, world, block) {
  const body = new T.Group();
  body.name = 'alley-kitten';
  body.scale.setScalar(.68);
  world.add(body);
  const rig = createCat(T, body, COATS.find(c => c.id === 'calico'),
    { x: 0, y: 0, z: 0 }, () => 0, () => false);
  const lamps = block.pads.filter(p => p.lamp).map(p => {
    const ring = new T.Mesh(new T.RingGeometry(.32, .41, 32),
      new T.MeshBasicMaterial({ side: T.DoubleSide }));
    ring.position.set(p.x, p.y + .025, p.z);
    ring.rotation.x = -Math.PI / 2;
    world.add(ring);
    return { p, ring };
  });
  function draw(state, motion, dt) {
    const adult = block.byId.get(state.at);
    const pad = block.byId.get(state.kitten);
    const together = adult === pad;
    const p = motion ?? pad;
    const dx = motion ? .19 * (motion.progress ?? 0) : together ? .19 : 0;
    body.position.set(p.x + dx, p.y + (state.result === 'home' ? .14 : 0), p.z);
    body.rotation.set(motion?.pitch ?? 0, motion?.yaw ??
      (together ? -.43 : Math.atan2(adult.x - pad.x, adult.z - pad.z)), 0, 'YXZ');
    rig.x = rig.z = rig.y = rig.yaw = 0;
    rig.speed = rig.v = motion?.speed ?? 0;
    rig.to = rig.v ? { x: 0, z: 3 } : null;
    if (!rig.v) rig.set('sit');
    rig.step(Math.min(dt, .04));
    body.translateZ(-rig.z * body.scale.z);
    for (const { p, ring } of lamps) {
      ring.material.color.setHex(lit(p, state.turn + 1) ? 0xffce61 : 0x59566d);
    }
  }
  return {
    draw,
    reveal(id, state, dt) {
      body.visible = id !== null;
      if (body.visible) draw({ ...state, kitten: id, result: null }, null, dt);
    },
    dispose() {
      rig.free();
      for (const { ring } of lamps) {
        ring.geometry.dispose();
        ring.material.dispose();
      }
    },
  };
}
