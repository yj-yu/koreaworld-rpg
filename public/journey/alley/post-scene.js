import { kit } from './props.js';
import { lightAt, facing } from './lamplight.js';

// Paint the next sweep, like the numeric map. Only light up landings
// that the ray test reaches, including the tops of tall objects.
export function postScene(T, world, block) {
  const models = [];
  function model(build) {
    const m = kit(T);
    build(m);
    m.finish();
    models.push(m);
    world.add(m.group);
    return m.group;
  }
  const slot = block.byId.get(block.guest.at);
  model(m => {
    const x = slot.x - .36, y = slot.y, z = slot.z - .27;
    m.box(0x463c39, x, y, z, .14, .53, .16);
    m.box(0xbb3529, x, y + .45, z, .54, .53, .34);
    m.box(0xf65334, x, y + .98, z, .61, .08, .42);
    m.box(0x241c30, x, y + .81, z + .173, .39, .07, .02);
    m.box(0xffebce, x, y + .57, z + .175, .31, .13, .02);
    for (const l of block.post.lamps) {
      m.pipe(0x364162, .074, [l.x, 0, l.z], [l.x, l.y, l.z]);
      m.box(0x586377, l.x, 0, l.z, .44, .28, .44);
    }
  });
  const heads = block.post.lamps.map(l => {
    const head = model(m => {
      m.box(0x374255, 0, -.17, 0, .6, .34, .38);
      m.box(0xffde75, .32, -.14, 0, .06, .28, .32);
      for (const sign of [-1, 1]) {
        const angle = sign * l.half * Math.PI / 180;
        m.pipe(0xfdeca2, .018, [.32, 0, 0], [.32 + Math.cos(angle) * .6, -.14, Math.sin(angle) * .6]);
      }
    });
    head.position.set(l.x, l.y, l.z);
    return head;
  });
  const letters = block.post.letters.map(({ at }) => {
    const p = block.byId.get(at);
    const group = model(m => {
      m.box(0xfff2c2, 0, 0, 0, .55, .34, .06);
      for (const x of [-.26, .26]) m.pipe(0x956943, .014, [x, .33, .036], [0, .15, .036]);
      m.ball(0xc53841, 0, .15, .054, .09);
    });
    group.position.set(p.x, p.y + .06, p.z - .28);
    group.rotation.x = -.53;
    return group;
  });
  const material = new T.MeshBasicMaterial({ color: 0xffcb41 });
  const ring = new T.RingGeometry(.31, .38, 24);
  const spots = block.pads.map(p => {
    const spot = new T.Mesh(ring, material);
    spot.position.set(p.x, p.y + .03, p.z);
    spot.rotation.x = -Math.PI / 2;
    world.add(spot);
    return spot;
  });
  return {
    draw(state) {
      const turn = state.turn + Number(!state.result);
      heads.forEach((h, i) => {
        const f = facing(block.post.lamps[i], turn);
        h.rotation.y = -Math.atan2(f.z, f.x);
      });
      letters.forEach((letter, i) => { letter.visible = !(state.found & (1 << i)); });
      spots.forEach((spot, i) => {
        spot.visible = !state.result && lightAt(block, block.pads[i].id, turn) === 'lit';
      });
    },
    dispose() {
      for (const m of models) m.dispose();
      material.dispose();
      ring.dispose();
    },
  };
}
