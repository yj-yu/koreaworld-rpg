// Cook on the front ring beside the stirring hand. Both grips and the steam
// use the same pot even when the counter faces a different wall.
export function setPot(THREE, room, at) {
  const { burners } = room.built;
  if (!burners?.length) return;
  const s = Math.sin(at.yaw), c = Math.cos(at.yaw);
  const distance = r => Math.hypot(r.x - at.x + .14 * c - .45 * s, r.z - at.z - .14 * s - .45 * c);
  const ring = burners.reduce((a, b) => distance(a) < distance(b) ? a : b);
  const mesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 16),
    new THREE.MeshStandardMaterial({ roughness:.45 }), 15);
  mesh.name = 'home-stew';
  mesh.position.copy(room.O);
  mesh.position.x += ring.x;
  mesh.position.y += ring.y + .002;
  mesh.position.z += ring.z;
  mesh.rotation.y = at.yaw;
  const m = new THREE.Matrix4(), color = new THREE.Color(), size = new THREE.Vector3();
  let n = 0;
  function layer(x, y, z, radius, h, tint, depth = radius, yaw = 0) {
    m.makeRotationY(yaw).scale(size.set(radius, h, depth)).setPosition(x, y, z);
    mesh.setMatrixAt(n, m);
    mesh.setColorAt(n++, color.setHex(tint));
  }
  // Enamel pot, metal rim and a handle on the cook's left.
  layer(0, .002, 0, .117, .004, 0xd9411d);
  layer(0, .01, 0, .112, .02, 0x302629);
  layer(0, .052, 0, .12, .088, 0x982d24);
  layer(0, .097, 0, .125, .006, 0xc6c5b6);
  layer(0, .10, 0, .12, .004, 0x372521);
  layer(0, .103, 0, .11, .003, 0xbd3b0e);
  // Angle it towards the cook so the far edge of a deep counter is in reach.
  const angle = .4, x = Math.cos(angle), z = -Math.sin(angle);
  layer(.14 * x, .072, .14 * z, .037, .018, 0x9d9b8e, .02, angle);
  layer(.224 * x, .072, .224 * z, .09, .029, 0x30272b, .022, angle);
  for (const sign of [-1, 1]) {
    layer(sign * .078, .107, .025, .02, .01, 0xffd794, .014);
    layer(sign * .038, .107, .071, .015, .011, 0x49912a, .008);
    layer(sign * .052, .106, -.058, .014, .008, 0xffb536);
  }
  const hand = new THREE.Vector3(), base = new THREE.Vector3(), shaft = new THREE.Vector3();
  const up = new THREE.Vector3(0,1,0), q = new THREE.Quaternion();
  const world = v => v.applyQuaternion(mesh.quaternion).add(mesh.position);
  const handle = world(new THREE.Vector3(.225 * x, .073, .225 * z));
  const pose = { do:'stirPot', arg:{}, at:{ hand, handle } };
  const spoon = n++;
  mesh.setColorAt(spoon, color.setHex(0x88522b));
  mesh.count = n;
  function step(t) {
    const x = .048 * Math.cos(t * 3.6), z = .048 * Math.sin(t * 3.6);
    base.set(x, .087, z);
    hand.set(x - .072, .216, z - .119);
    shaft.subVectors(hand, base);
    size.set(.006, shaft.length() + .056, .006);
    q.setFromUnitVectors(up, shaft.normalize());
    base.addScaledVector(shaft, size.y / 2);
    mesh.setMatrixAt(spoon, m.compose(base, q, size));
    mesh.instanceMatrix.needsUpdate = true;
    world(hand);
  }
  step(0);
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(.07,.12,0), .37);
  room.scene.add(mesh);
  return {
    pose, step, centre:mesh.position,
    steam:[ring.x, ring.y + .11, ring.z, .145],
    clear() {
      mesh.removeFromParent();
      mesh.dispose();
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  };
}

// A home-cooked Korean meal. Loaded on the first manual cook, never by the
// schedule. The runner, vase, light and table already belong to the room.
export function setTable(THREE, room) {
  const { table, spots } = room.built;
  const chairs = spots.filter(s => s.seat && /^chair/.test(s.id));
  const host = chairs.find(s => s.id === 'chair0');
  // Three shared plates, then one setting per diner. All pieces share a
  // tapered shape and one draw. Coordinates are metres from the tabletop.
  const sides = 21, perSeat = 14;
  const unit = new THREE.CylinderGeometry(1, .73, 1, 16);
  // A little shade at the foot of each dish without casting more shadows.
  const p = unit.attributes.position, tones = new Uint8Array(3 * p.count);
  for (let j = 0; j < p.count; j++) tones.fill(p.getY(j) < 0 ? 115 : 255, 3 * j, 3 * j + 3);
  unit.setAttribute('color', new THREE.BufferAttribute(tones, 3, true));
  const mesh = new THREE.InstancedMesh(unit, new THREE.MeshStandardMaterial({
    vertexColors:true, roughness:.55,
  }), sides + perSeat * chairs.length);
  mesh.name = 'home-meal';
  mesh.position.copy(room.O);
  mesh.position.x += table.x;
  mesh.position.y += table.h;
  mesh.position.z += table.z;
  mesh.receiveShadow = true;
  const m = new THREE.Matrix4(), color = new THREE.Color(), scale = new THREE.Vector3();
  const porcelain = 0xe7eeee, steel = 0xabb8bd;
  let i = 0;
  function piece(x, y, z, radius, height, tint, depth = radius, along = false) {
    if (along) m.makeRotationX(Math.PI / 2);
    else m.identity();
    m.scale(scale.set(radius, height, depth));
    m.setPosition(x, y + (along ? 0 : height / 2), z);
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i++, color.setHex(tint));
  }
  // The last shared dish uses the staple brought home. Every serving
  // reuses the same seven instances as a plate of omelette.
  function dish(x, kind) {
    if (kind === 'milk') {
      // A glass of milk, two blue bands around a white enamel tumbler.
      piece(x, 0, 0, .036, .008, 0x254775);
      piece(x, .008, 0, .037, .089, 0xd0e9ff);
      piece(x, .069, 0, .037, .013, 0x257ace);
      piece(x, .087, 0, .038, .004, 0x257ace);
      piece(x, .097, 0, .038, .004, 0xd4e4f2);
      piece(x, .101, 0, .034, .001, 0xfff8e9);
      piece(x - .016, .102, .005, .011, .001, 0xffffff, .004);
    } else if (kind === 'apple' || kind === 'tofu') {
      const apple = kind === 'apple';
      piece(x, 0, 0, .073, .021, porcelain);
      for (const side of [-1, 0, 1]) {
        piece(x + .032 * side, .021, 0, .018, .024, apple ? 0xce291a : 0xffefd2, .045);
        piece(x + .032 * side, .045, 0, apple ? .017 : .008, .002, apple ? 0xfff3c4 : 0x803614, apple ? .041 : .02);
      }
    } else if (kind === 'eggs') {
      piece(x, 0, 0, .071, .018, 0x385f74);
      for (const s of [-1, 1]) {
        piece(x + s * .028, .018, 0, .034, .01, 0xfffcdd, .046);
        piece(x + s * .028, .028, 0, .019, .009, 0xff8d14);
        piece(x + s * .028, .037, .006, .008, .002, 0xffbf40);
      }
    } else if (kind === 'noodles') {
      piece(x, 0, 0, .078, .061, 0xe2ab3c);
      piece(x, .061, 0, .069, .005, 0xbf4116);
      for (let j = -1; j <= 1; j++) piece(x + j * .011, .066, .021 * j, .042, .006, 0xffda6e, .007);
      piece(x + .029, .072, .005, .012, .004, 0x7db54b);
      piece(x - .036, .073, -.018, .009, .003, 0x4f8e32);
    } else if (kind === 'rice') {
      // A raised metal bowl of freshly cooked rice for second helpings.
      piece(x, 0, 0, .052, .009, steel);
      piece(x, .009, 0, .072, .063, 0x8e999d);
      piece(x, .072, 0, .074, .005, steel);
      piece(x, .077, 0, .07, .009, 0xfff9e9);
      piece(x, .086, 0, .057, .009, 0xfffcf3);
      piece(x, .095, 0, .042, .006, 0xfffcf3);
      piece(x, .101, 0, .024, .004, 0xfffcf3);
    } else return false;
    return true;
  }
  // Kimchi, greens and rolled omelette on the cloth between the diners.
  for (const [x, food, top] of [[.16,0xb53513,0xf27532],[0,0x315838,0x78a543],[-.16,0xe29f2b,0xffdb62]]) {
    if (x < 0 && dish(x, room.kitchen?.ingredient)) continue;
    piece(x, .001, 0, .066, .023, porcelain);
    piece(x, .024, 0, .056, .003, food);
    if (x < 0) {
      for (const s of [-1, 1]) {
        piece(x + s * .022, .027, 0, .021, .013, top, .032);
        piece(x + s * .022, .04, 0, .012, .001, food, .019);
      }
      piece(x + .02, .041, -.006, .005, .001, 0x67894b);
    } else {
      piece(x - .006, .027, -.022, .037, .008, top, .015);
      piece(x + .008, .027, .019, .034, .013, top, .018);
      piece(x + .012, .028, -.004, .029, .015, food, .008);
      piece(x - .022, .035, -.008, .006, .005, x ? 0xffbf73 : 0xbada72, .022);
      piece(x + .013, .04, .015, .013, .003, x ? 0x537632 : 0xf0dc92, .004);
    }
  }
  // The restaurant gesture supplies a grip and an axis. Move the two
  // instances belonging to this spoon, leaving the rest of the table still.
  const hands = [];
  let pose, grip, axis, X, Y, P;
  function placeSpoon(at, dir) {
    X.set(dir.z, 0, -dir.x).normalize();
    Y.crossVectors(dir, X);
    P.subVectors(at, mesh.position).addScaledVector(dir, .035);
    mesh.setMatrixAt(this.index, m.makeBasis(X, dir, Y.negate()).scale(scale.set(.004,.16,.003)).setPosition(P));
    P.addScaledVector(dir, .1);
    mesh.setMatrixAt(this.index + 1, m.makeBasis(X, Y.negate(), dir).scale(scale.set(.017,.005,.026)).setPosition(P));
    mesh.instanceMatrix.needsUpdate = true;
  }
  // Inverse of own() in people/player.js. The family rig already gives
  // placeSpoon world coordinates. The player's rig includes their scale.
  function playerGrip(host, body) {
    if (this.arg.weight < .98) return;
    const k = body.scale.x * host.scale.x;
    grip.fromArray(this.arg.grip).multiplyScalar(k).add(body.position).applyQuaternion(host.quaternion).add(host.position);
    axis.fromArray(this.arg.axis).applyQuaternion(host.quaternion);
    this.arg.place(grip, axis);
  }
  function pickUp(seat, guest, x, z) {
    if (!grip) [grip,axis,X,Y,P] = Array.from({ length:5 }, () => new THREE.Vector3());
    const s = { index:i, guest, home:true, tableY:mesh.position.y, side:-1, weight:0, lift:0, place:placeSpoon,
      x:mesh.position.x + x, y:mesh.position.y + .065, z:mesh.position.z + z };
    hands.push(s);
    if (guest) guest.spoon = s;
    else pose = { do:'spoon', arg:s, at:{ tip:s }, table:table.h, sit:seat.h, tableYaw:seat.yaw, placeSpoon:playerGrip };
  }
  function putDown() {
    for (const s of hands) {
      const q = s.guest;
      if (q?.spoon === s) q.spoon = null;
      if (q?.lk?.spoon === s) q.lk.spoon = null;
    }
    hands.length = 0;
    pose = null;
  }
  function place({ seat }, eating, guest) {
    const s = Math.sign(table.z - seat.z), x = seat.x - table.x, z = -.213 * s;
    // Looking toward the centre, rice on the left, soup and utensils on the right.
    const rice = x + .091 * s, soup = x - .06 * s;
    piece(rice, 0, z, .061, .057, 0x668994);
    piece(rice, .045, z, .06, .003, 0x334f6c);
    piece(rice, .057, z, .061, .005, porcelain);
    piece(rice, .062, z, .054, .007, 0xfff9e9);
    piece(rice, .069, z, .044, .005, 0xfff9e9, .039);
    piece(soup, 0, z, .074, .053, 0x404d53);
    piece(soup, .053, z, .065, .003, 0xa33816);
    piece(soup + .022, .056, z - .014, .014, .004, 0xffdeb3, .01);
    piece(soup - .012, .056, z + .02, .017, .004, 0x527742, .007);
    piece(soup - .024, .056, z - .014, .009, .003, 0xa9be56);
    const spoon = x - .169 * s;
    if (eating) pickUp(seat, guest, soup, z);
    piece(spoon, .003, -.232 * s, .004, .16, steel, .003, true);
    piece(spoon, .001, -.133 * s, .017, .005, steel, .026);
    for (const offset of [.2, .215]) piece(x - offset * s, .003, z, .003, .211, steel, .003, true);
  }
  // Update only on a seat change. A family member still on the way to the
  // chair has a place set, but has not eaten yet.
  let hostSeat = host.seat;
  function arrange(player) {
    const eating = !!(player || (pose && room.act?.fx === 'eat'));
    putDown();
    if (player) hostSeat = player.seat;
    i = sides;
    for (const sp of chairs) {
      if (sp.seat === hostSeat) place(sp, eating);
      else {
        const f = room.fam.find(f => !f.leaving && (f.seat === sp || f.goal?.sp === sp));
        if (f) place(sp, eating && !!f.q, f.q);
      }
    }
    mesh.count = i;
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    mesh.boundingSphere = null;
  }
  arrange();
  room.scene.add(mesh);
  return {
    mesh, arrange,
    get pose() { return pose; },
    // Stagger the first bite a little. Use the existing five-second action
    // clock. The gesture eases the hand between the soup and the mouth.
    bite(t) {
      for (let j = 0; j < hands.length; j++) {
        const u = t - .23 * j;
        hands[j].weight = Math.max(0, Math.min(1, u / .42));
        hands[j].lift = Math.max(0, Math.min(1, (u - .45) / 1.1, (3.55 - u) / 1.2));
      }
    },
    steam:[host.seat.x - .06, table.h + .058, table.z - .213, .075],
    clear() {
      putDown();
      mesh.removeFromParent();
      mesh.dispose();
      mesh.geometry.dispose();
      mesh.material.dispose();
    },
  };
}
