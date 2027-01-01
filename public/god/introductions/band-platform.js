// World coordinates for each guest, in a shallow arc around the host.
// Keep the lane in front free for the player. Check each footprint because
// a free centre can still put the keyboard over a kerb or into a wall.
export function platforms(at, parts, clear, height) {
  const result = [];
  const floor = height(at.x, at.z);
  const cs = Math.cos(at.yaw), sn = Math.sin(at.yaw);
  const slots = [[-1.65, 0], [1.65, 0], [0, -1.8], [-1.65, -1.8], [1.65, -1.8],
    [-3.3, -.5], [3.3, -.5], [-3.3, -2.3], [3.3, -2.3]];
  for (const [u, v] of slots) {
    if (result.length === parts.length) break;
    const x = at.x + cs * u + sn * v, z = at.z - sn * u + cs * v;
    const y = height(x, z);
    if (!Number.isFinite(y) || Math.abs(y - floor) > .36) continue;
    const yaw = at.yaw - Math.atan2(u, 5 - v);
    const free = [[0, 0], [-.6, .54], [.6, .54], [-.6, -.38], [.6, -.38]].every(([a, b]) => {
      const px = x + Math.cos(yaw) * a + Math.sin(yaw) * b;
      const pz = z - Math.sin(yaw) * a + Math.cos(yaw) * b;
      return clear(px, pz) && Math.abs(height(px, pz) - y) < .12;
    });
    if (free) result.push({ part: parts[result.length], x, y, z, yaw });
  }
  return result;
}

const coat = [0, 0xbd5347, 0x3e87ac, 0x6858a1, 0x347b5a, 0xda7b32];
const hair = [0, 0x2a2429, 0x492a25, 0x4f3925, 0x261d32, 0x2a2121];
const skin = 0xf7c495, iron = 0x323344, brass = 0xffc652, wood = 0x9d5631, white = 0xfff7e7;

function model(part) {
  const boxes = [];
  function box(color, x, y, z, w, h, d, roll = 0, move = 0) {
    boxes.push({ color, x, y, z, w, h, d, roll, move });
  }
  for (const side of [-1, 1]) {
    box(iron, side * .12, .39, 0, .17, .74, .2);
    box(white, side * .12, .06, .055, .18, .12, .31);
    box(coat[part], side * .27, 1.1, .08, .13, .34, .18, side * .16);
  }
  box(coat[part], 0, .99, 0, .44, .62, .29);
  box(skin, 0, 1.51, 0, .37, .4, .34, 0, 1);
  box(hair[part], 0, 1.7, -.02, .41, .17, .4, 0, 1);
  for (const side of [-1, 1]) box(iron, side * .088, 1.53, .18, .04, .045, .025, 0, 1);
  switch (part) {
    case 1:
      box(wood, -.13, .82, .28, .21, .16, .24);
      box(wood, -.13, 1.24, .26, .04, .86, .04);
      box(white, -.08, 1.21, .3, .012, .78, .012);
      box(brass, -.13, 1.55, .26, .22, .032, .042);
      box(white, .08, 1, .34, .84, .025, .025, -.12, 2);
      box(skin, .36, .96, .32, .12, .12, .12, 0, 2);
      box(skin, -.17, 1.29, .28, .13, .12, .1);
      break;
    case 2:
      for (const side of [-1, 1]) {
        box(iron, side * .24, .39, .36, .045, .78, .045);
        box(coat[part], side * .24, .78, .36, .42, .28, .36);
        box(white, side * .24, .94, .36, .44, .05, .38);
        box(skin, side * .28, 1.08, .22, .11, .11, .12, 0, side * 3);
        box(brass, side * .24, 1.06, .35, .03, .03, .33, 0, side * 3);
      }
      break;
    case 3:
      box(wood, -.18, .92, .25, .42, .43, .14, .48);
      box(iron, .16, 1.11, .25, .94, .1, .08, .48);
      box(brass, .54, 1.31, .25, .2, .13, .1, .48);
      box(white, .08, 1.07, .32, .89, .025, .02, .48);
      box(skin, -.2, .96, .36, .13, .14, .1, 0, 3);
      box(skin, .32, 1.19, .32, .12, .13, .09);
      break;
    case 4:
      for (const side of [-1, 1]) {
        box(iron, 0, .43, .36, .07, 1.1, .08, side * .67);
        box(skin, side * .21, 1, .34, .14, .09, .16, 0, side * 3);
      }
      box(iron, 0, .85, .36, 1.1, .13, .34);
      box(white, 0, .93, .36, .99, .04, .31);
      for (const x of [-4, -3, -1, 0, 1, 3, 4]) box(iron, x * .1, .96, .3, .045, .035, .17);
      break;
    case 5:
      for (const side of [-1, 1]) {
        box(skin, side * .29, 1.17, .23, .13, .14, .15, 0, side * 4);
        box(wood, side * .29, 1.27, .24, .045, .25, .05, 0, side * 4);
        box(brass, side * .29, 1.41, .24, .17, .15, .15, 0, side * 4);
        box(white, side * .29, 1.34, .24, .2, .03, .18, 0, side * 4);
      }
  }
  return boxes;
}

export function ensemble(T, scene, spots) {
  const boxes = spots.flatMap(spot => model(spot.part).map(box => ({ spot, box })));
  const mesh = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshStandardMaterial({ roughness: .84 }), boxes.length);
  mesh.name = 'journey-guest-band';
  const obj = new T.Object3D(), color = new T.Color();
  function pose(beat, init = false) {
    const wave = Math.cos(beat * Math.PI);
    boxes.forEach(({ spot, box }, i) => {
      if (!init && !box.move) return;
      const { x, y, z, yaw } = spot;
      const cs = Math.cos(yaw), sn = Math.sin(yaw);
      const u = box.x + (box.move === 2 ? wave * .095 : 0);
      const lift = box.move === 1 ? .024 * wave * wave :
        Math.abs(box.move) === 3 ? (.055 - Math.sign(box.move) * wave * .055) :
        Math.abs(box.move) === 4 ? .16 * Math.sign(box.move) * wave : 0;
      obj.position.set(x + u * cs + box.z * sn, y + box.y + lift, z - u * sn + box.z * cs);
      obj.rotation.set(0, yaw, box.roll);
      obj.scale.set(box.w, box.h, box.d);
      obj.updateMatrix();
      mesh.setMatrixAt(i, obj.matrix);
      if (init) mesh.setColorAt(i, color.setHex(box.color));
    });
    mesh.instanceMatrix.needsUpdate = true;
  }
  pose(0, true);
  mesh.computeBoundingSphere();
  mesh.boundingSphere.radius += .2;
  scene.add(mesh);
  return {
    pose,
    dispose() {
      scene.remove(mesh);
      mesh.geometry.dispose();
      mesh.material.dispose();
      mesh.dispose();
    },
  };
}
