// A loaded theme belongs to one nature scene. Importing a cached module
// must not share its meshes or lamp uniform between two scene lifetimes.
export function animatedTheme(create, step) {
  const load = () => ({ renderer: null, scene: null, lamps: null });
  const standalone = load(); // direct sites(null, ...) callers without a loader

  function away(data) {
    const owner = data ?? standalone;
    const renderer = owner.renderer;
    owner.renderer = owner.scene = owner.lamps = null;
    renderer?.dispose();
  }

  function sites(data, x, z, r, env) {
    const owner = data ?? standalone;
    const game = globalThis.__game;
    if (owner.scene !== game.scene) away(owner);
    if (!owner.renderer) {
      owner.renderer = create(env, game.scene, owner.source);
      owner.scene = game.scene;
    }
    if (step) step(owner.renderer, x, z, game);
    else {
      owner.lamps ||= game.scene.getObjectByName('streetlight-pools')?.material?.uniforms?.uGlow;
      owner.renderer.tick(x, z, owner.lamps?.value || 0);
    }
    return [];
  }

  return { load, sites, away };
}
