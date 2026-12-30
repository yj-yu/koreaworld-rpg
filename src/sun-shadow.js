import { Vector3 } from './three-ns.js';

// Leave a 4 m margin in the scaled span. Small bumps around a height boundary
// must not alternate the map resolution on consecutive frames.
export function shadowSpan(altitude, last) {
  // The last step is centred on 780 and clipped to 760.
  const wanted = 140 + altitude * 1.4;
  return last >= 140 && Math.abs(wanted - (last === 760 ? 780 : last)) <= 24 ? last : Math.min(760, 140 + Math.round(altitude * 1.4 / 40) * 40);
}

const right = new Vector3(), up = new Vector3();

// The player and sun define this grid. Orbiting, looking straight down and
// turning back must all request the same depth map. Round on the two axes of
// the light's image. Rounding world XYZ leaves fractional texels on both.
export function placeSun(sun, dir, x, y, z, ground, altitude, half, flying) {
  const center = sun.userData.shadowAnchor ??= new Vector3();
  // Keep the current floor in halls and streets. On high rooftops ease the
  // anchor back to the street over 25 m rather than dropping it in one step.
  center.set(x, flying ? ground : Math.min(y, ground + Math.max(0, 50 - altitude)), z);
  sun.userData.shadowAltitude = altitude;
  right.crossVectors(sun.up, dir).normalize();
  up.crossVectors(dir, right);
  const texel = 2 * half / sun.shadow.mapSize.width, a = center.dot(right), b = center.dot(up);
  const at = sun.target.position.copy(center);
  at.addScaledVector(right, Math.round(a / texel) * texel - a).addScaledVector(up, Math.round(b / texel) * texel - b);
  sun.position.copy(at).addScaledVector(dir, 600 + half);
}
