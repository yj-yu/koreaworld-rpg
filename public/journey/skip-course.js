// Both scoring and drawing use the same list of contacts. The first
// contact is the landing. A skip needs a second contact with the water.
// Estimate the open lane from land cover, not the expensive mesh query.
export function course(x, z, ray, power, count, wet) {
  const distance = Math.hypot(ray.dx, ray.dz);
  const speed = 10 + 7 * power;
  const dx = ray.dx / distance, dz = ray.dz / distance;
  let time = Math.max(.22, distance / speed);
  let radius = distance;
  const contacts = [{ x: x + ray.dx, z: z + ray.dz, time }];
  for (let i = 0; i < count; i++) {
    const dt = (.25 + .08 * power) * .9 ** i;
    const length = speed * .85 ** (i + 1) * dt;
    // A narrow spit between two wet endpoints must also stop the
    // throw. At most five probes per hop, and none while just walking.
    const samples = Math.ceil(length);
    for (let j = 1; j <= samples; j++) {
      const r = radius + length * j / samples;
      if (!wet(x + dx * r, z + dz * r)) return contacts;
    }
    radius += length;
    time += dt;
    contacts.push({ x: x + dx * radius, z: z + dz * radius, time });
  }
  return contacts;
}

// Look down the two neighbouring bearings as well as the original ray.
// Pick the longest open lane on windup, when the actor turns to aim.
// Keep the original on ties, so long open shores cost one trace.
export function aim(x, z, ray, wet, limit) {
  let best = ray;
  let length = course(x, z, ray, 1, limit, wet).length;
  if (length > limit) return best;
  for (const sign of [-1, 1]) {
    const dx = (ray.dx - sign * ray.dz) * Math.SQRT1_2;
    const dz = (ray.dz + sign * ray.dx) * Math.SQRT1_2;
    if (!wet(x + dx, z + dz)) continue;
    const alternative = { dx, dz };
    const size = course(x, z, alternative, 1, limit, wet).length;
    if (size > length) {
      length = size;
      best = alternative;
    }
    if (length > limit) break;
  }
  return best;
}
