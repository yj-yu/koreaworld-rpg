// Shared ground placement. A missing nearby road (e.g. a wide plaza)
// keeps the usual short forward offset and the same collision recovery.
export function placeVehicle(st, nearest, surfaceAt, coll, plane = false) {
  const { car, pos } = st;
  const r = (plane && coll.lineup?.(pos.x, pos.z)) || nearest(pos.x, pos.z, 60);
  if (r) {
    car.pos.set(r.x, 0, r.z);
    car.yaw = Math.atan2(-r.dx, -r.dz);
  } else {
    car.pos.set(pos.x + Math.sin(st.yaw) * 3, 0, pos.z + Math.cos(st.yaw) * 3);
    car.yaw = st.yaw;
  }
  car.pos.y = surfaceAt(car.pos.x, car.pos.z, pos.y + 2);
  coll.push(car.pos, 1.6, car.pos.y + .6);
}

export function stepOut(st, surfaceAt, coll, side = 2.2) {
  const { car, pos } = st, deck = coll.solids?.under(car.pos); // 배 갑판에서는 옆 차와 뱃전 사이로, 위층이 아닌 같은 층에 내린다
  if (deck) side = Math.min(side, 1.5);
  pos.set(car.pos.x - Math.cos(car.yaw) * side, 0, car.pos.z + Math.sin(car.yaw) * side);
  // A helicopter can be parked on a roof.
  pos.y = Math.max(surfaceAt(pos.x, pos.z, car.pos.y, deck ? .6 : undefined), coll.roofAt?.(pos.x, pos.z, car.pos.y) ?? -Infinity);
  coll.push(pos, .4, pos.y + .5);
}
