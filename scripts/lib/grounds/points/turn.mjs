// Which way a thing of the map faces: told by its tag, to the path beside it, or to the water behind the path
import { isWet } from '../../country/town-ground.mjs';
import { facing } from '../standing/across.mjs';
import { directionOf } from '../standing/views.mjs';

const VIEW = [14, 22, 32]; // metres at which water is looked for

export const yawOf = degrees => Math.PI - degrees * Math.PI / 180;

/** To the nearest place of the way beside it. A thing on its way looks across it */
export function toWay({ x, z, way, seed }, [a, b] = [x, z]) {
  if (!way) return seed(8) * 2 * Math.PI;
  const [dx, dz] = [x + way.x - a, z + way.z - b];
  if (Math.hypot(dx, dz) > .3) return facing(dx, dz);
  const side = seed(7) < .5 ? -1 : 1;
  return facing(-way.uz * side, way.ux * side);
}

/** The way a seat looks: to the water if there is some before or behind it, else to its path */
export function outlook(item) {
  const yaw = toWay(item);
  for (const turn of [0, Math.PI]) {
    const [dx, dz] = [Math.sin(yaw + turn), Math.cos(yaw + turn)];
    if (VIEW.some(r => isWet(item.x + dx * r, item.z + dz * r))) return yaw + turn;
  }
  return yaw;
}

/** { yaw, told } of a thing with a direction tag, or with what else() answers */
export function turned(item, other = toWay) {
  const told = directionOf(item.tags.direction?.split(';')[0]);
  return told === null ? { yaw: other(item), told: false } : { yaw: yawOf(told), told: true };
}
