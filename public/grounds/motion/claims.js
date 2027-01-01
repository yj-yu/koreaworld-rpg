// The one agreement between the still things of the grounds and those that move: what is taken by the moving mesh (index.js) is left out by the site module that builds
// the thing, and by nobody else. Loaded with every ground, so nothing else belongs in here.
//   moves(site)     asked once at the start of a build: whether its moving parts are to be left out
//   versionOf(...)  the version of a site, which is built anew when it is taken or given back
//   give(...)       what the build hands over in their place: where the thing stands. The moving parts are made in the same slices of time as the site, so both are
//                   ready together, and the mesh of the still things says when it shows the site (env.shown of public/nature/index.js). So there is never a part twice, nor none.
// Without the moving mesh (weak devices, nobody near, not loaded, no room) nothing is taken and every thing stands there whole.
let taken = new Set();
let maker = null;

/** sites: a Set of the objects that the stores hand out. make(site, place): a generator that answers with what moves */
export function take(sites, make) {
  taken = sites;
  maker = make;
}

export const moves = site => taken.has(site);

/** version: of the site while it stands still */
export const versionOf = (site, version) => (moves(site) ? `${version ?? ''}~` : version);

/** place: { x, y, z, yaw } of the frame that the parts are drawn in, and what else the build knows of it */
export function* give(site, out, place) {
  if (maker) out.given = yield* maker(site, place);
}
