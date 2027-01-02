// Coordinates are screen units with y increasing downwards. Angles
// are signed and measured from the normal toward the tangent.
export const rad = Math.PI / 180;
export const epsilon = 1e-8;

export function snell(incident, from, to) {
  const ratio = Math.sin(incident) * from / to;
  if (Math.abs(ratio) > 1 + epsilon) return null;
  return Math.asin(Math.min(1,Math.max(-1,ratio)));
}

export function critical(from,to) {
  return from > to ? Math.asin(to/from) : null;
}

export const dot = (a,b) => a.x*b.x + a.y*b.y;
export const minus = (a,b) => ({ x:a.x-b.x,y:a.y-b.y });
export const along = (p,d,t) => ({ x:p.x+d.x*t,y:p.y+d.y*t });
export const compass = angle => ({ x:Math.cos(angle),y:Math.sin(angle) });

export function turn(ray, normal, from, to) {
  // Unit normal points from incoming medium to outgoing medium.
  // Conserve the tangential component of the optical wave vector.
  const tangent = { x:-normal.y,y:normal.x };
  const sine = dot(ray,tangent);
  const theta = Math.atan2(sine,dot(ray,normal));
  const next = snell(theta,from,to);
  const reflected = next === null;
  const direction = reflected ? along(ray,normal,-2*dot(ray,normal)) :
    along({ x:normal.x*Math.cos(next),y:normal.y*Math.cos(next) },tangent,Math.sin(next));
  return { direction, theta, next, reflected };
}

export function frameHit(origin, ray, xMin, xMax, yMin, yMax) {
  const tx = Math.abs(ray.x) < epsilon ? Infinity : ((ray.x > 0 ? xMax : xMin)-origin.x)/ray.x;
  const ty = Math.abs(ray.y) < epsilon ? Infinity : ((ray.y > 0 ? yMax : yMin)-origin.y)/ray.y;
  return along(origin,ray,Math.min(tx,ty));
}
