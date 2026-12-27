// These meshes already incorporate the slope at multiple points, so a
// single terrain sample must never displace them. This includes the wall
// crossings over streams, and the Parnas steps fitted to the 28 m datum
// in scripts/fit-parnas.mjs. Magic Island and its castle stand in the lake,
// with water instead of ground under their origin. Donhwamun stands on its terrace
// (public/palaces/terrace.js), 0.7 m above the soil. The ground of the palaces
// follows the floors of their halls (scripts/palaces/read-hall-floors.mjs), so the halls must not follow the ground in turn. Use the same rule at bake time and at load.
export function hasFixedGround(id) {
  return /^(samseong-parnas|magic-(island|castle)|changdeokgung-donhwamun|palace-(gyeongbokgung|changdeokgung|huwon|changgyeonggung|deoksugung|jongmyo))$/.test(id) || id.startsWith('hanyang-wall-');
}

// Floating models and bridges measured from sea level also keep the source datum.
export function usesSourceHeight(site) {
  return !!site.water || !!site.seaLevel || hasFixedGround(site.id);
}

// Stairs and bridges can put the walkable approach above the model origin.
// Sample world dx,dz at the entrance. Preserve the source datum until ready.
export function approachHeight(site, heightAt, ready) {
  const offset = site.groundOffset;
  const x = site.x + (offset?.[0] ?? 0), z = site.z + (offset?.[1] ?? 0);
  if (ready && !ready(x, z)) return null;
  const height = heightAt(x, z);
  return height == null ? null : height - (offset?.[2] ?? 0);
}
