// These meshes already incorporate the slope at multiple points, so a
// single terrain sample must never displace them. This includes the wall
// crossings over streams, and the Parnas steps fitted to the 28 m datum
// in scripts/fit-parnas.mjs. Magic Island and its castle stand in the lake,
// with water instead of ground under their origin. Use the same rule at bake time and at load.
export function hasFixedGround(id) {
  return /^(samseong-parnas|magic-(island|castle))$/.test(id) || id.startsWith('hanyang-wall-');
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
