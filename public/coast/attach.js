// Reuse the existing worker and collision queries. A fixed deck is also
// a surface below one metre, where walking deliberately ignores flat roofs.
import { aside } from '../lib/aside.js';
import { solidsOf } from '../traffic-ext/moving-solids.js';
import { survey, surfaces, retire } from './assemble.js';

function draw(THREE, scene, { id, x, z }, data, sections, finish) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(data.pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(data.normals, 3, true));
  geo.setAttribute('color', new THREE.BufferAttribute(data.colors, 3, true));
  geo.setIndex(new THREE.BufferAttribute(data.indices, 1));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(...data.center), data.radius);
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: data.roughness, side: data.side });
  if (data.finish) {
    // A single opaque draw retains the glass and painted steel's different
    // responses to light. Other drawings still use the stock program.
    geo.setAttribute('aRoughness', new THREE.BufferAttribute(data.finish, 1, true));
    mat.onBeforeCompile = s => {
      s.vertexShader = 'attribute float aRoughness; varying float vRoughness;\n' + s.vertexShader
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRoughness = aRoughness;');
      s.fragmentShader = 'varying float vRoughness;\n' + s.fragmentShader
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = vRoughness;');
    };
    mat.customProgramCacheKey = () => 'survey-roughness';
  }
  const mesh = new THREE.Mesh(geo, mat);
  if (finish && data.paving) {
    try { finish(mat, data.paving); }
    catch (e) { geo.dispose(); mat.dispose(); throw e; }
  }
  return show(mesh, scene, id, x, data.y, z, sections);
}

function show(mesh, scene, id, x, y, z, sections) {
  const { geometry: geo, material: mat } = mesh;
  mesh.name = 'coast-' + id + (sections ? sections.join('') : '');
  if (sections) mesh.userData.sections = sections;
  mesh.position.set(x, y, z);
  mesh.receiveShadow = true;
  // A moored ship stays in the near sun cache until this site leaves.
  mesh.castShadow = id === 'jangsa';
  function release() {
    mesh.removeFromParent();
    globalThis.__koopRest?.discard?.(geo);
    geo.dispose();
    mat.dispose();
  }
  try { scene.add(mesh); }
  catch (e) { release(); throw e; }
  return release;
}

export function install(THREE, scene, g, site, data, renderSite, bindRock) {
  const detach = mount(g, site, data, scene.userData);
  let clear, off;
  try {
    clear = renderSite ? renderSite(THREE, scene, site, data, draw)
      : draw(THREE, scene, site, data, site.id === 'line' ? [site.section] : null);
    if (data.rock) off = bindRock?.(g.streamer.korea, site, data, g.st);
  } catch (error) { clear?.(); detach(); throw error; }
  return leaving => {
    if (!clear) return;
    off?.();
    detach(leaving);
    if (renderSite) clear(leaving); else clear();
    clear = null;
  };
}

// A terrain refinement must not bring a visitor back up after a dive.
const landed = new WeakSet();

function mount(g, site, { datum, walls, floors, axis, y, fill, grove }, view) {
  const { id, x, z } = site;
  const coll = g.streamer.collider;
  const decks = floors.length && solidsOf(coll);
  let deck, releaseTrees, pruned, removed = false;
  function dispose(leaving) {
    if (removed) return;
    removed = true;
    if (pruned && view?.prunedTree === pruned) delete view.prunedTree;
    releaseTrees?.();
    if (deck) decks.remove(deck);
    if (!walls.length) return;
    if (!leaving) return coll.removeExtra(walls);
    const batch = leaving.walls.get(coll);
    if (batch) batch.push(...walls);
    else leaving.walls.set(coll, walls.slice());
  }
  try {
    coll.addExtra(walls);
    if (grove) {
      releaseTrees = g.streamer.addTrees(grove.kind, grove.mats, grove.bounds, grove.reach);
      // Short crowns keep the street model even right beside the benches.
      // The shared tree pools copy the world matrices without moving them.
      const { kind, mats } = grove;
      pruned = (species, tx, tz) => {
        if (kind !== species) return false;
        for (let i = 12; i < mats.length; i += 16) {
          if (mats[i] === tx && mats[i + 2] === tz) return true;
        }
        return false;
      };
      if (view) view.prunedTree = pruned;
    }
    if (decks) {
      deck = decks.add(floors);
      if (Number.isFinite(datum)) {
        deck.site = site;
        deck.datum = datum;
      }
      decks.move(deck, x, 0, z, axis?.[0] ?? 0, axis?.[1] ?? 1);
      // A walk starting inside a just-loaded low stage would otherwise
      // be pushed off the edge one tick before surfaceAt can lift it.
      const st = g.st, p = st.pos;
      if (st.mode === 'walk' && !st.seat && !st.metro && p) {
        // A walk-in may be passing below the bridge. Only a direct arrival
        // still at the exact requested point gets the same height as a
        // teleport with the bridge already in view.
        const trip = st.tpFrom;
        const arriving = (id === 'sorae' || id === 'oryukdo') && trip?.[4] === p.x && trip[5] === p.z && !landed.has(trip);
        if (arriving) landed.add(trip);
        if (st.onGround || arriving && st.vy <= 0) {
          // A rigid multi-storey building may move farther than a
          // storey in either direction. Match the occupied floor on
          // the old and new surveys before applying the step limit.
          if (deck.site && st.onGround) {
            const old = decks.list.find(b => b !== deck && b.site === site && b.on);
            if (old && Math.abs(decks.topOf(old, p.x, p.z, p.y + .02) - p.y) <= .02) {
              const aim = p.y + datum - old.datum;
              const next = decks.topOf(deck, p.x, p.z, aim + .02);
              if (Math.abs(next - aim) <= .02) { p.y = next; return dispose; }
              // Only the shore end of the Jangsa gangway moves. Follow
              // its slope where each survey has just one floor.
              if (id === 'jangsa') {
                const only = (d, y) => decks.topOf(d, p.x, p.z, Infinity) === y &&
                  !Number.isFinite(decks.topOf(d, p.x, p.z, y - .02));
                const was = decks.topOf(old, p.x, p.z, p.y + .02);
                const top = decks.topOf(deck, p.x, p.z, Infinity);
                if (Number.isFinite(top) && only(old, was) && only(deck, top)) { p.y = top; return dispose; }
              }
            }
          }
          // The pond can load before the Tri-bowl plates. At Pier 5 the
          // first tile may be water. Lift only as far as the quay there,
          // never to a flight of stairs above the visitor.
          // The Udo plinth is closed to the ground. Its seaward rim
          // stands up to 3.67 m above the sampled cliff on a late visit.
          // The single layer of paddies may cover up to 3.73 m of slope.
          // At the tower keep this below the gap to the next turn.
          const step = id === 'darang' || id === 'wolmi' || id === 'udo-light' ? 4
            : id === 'jangtae' || id === 'tribowl' ? 2.1 : 1.2;
          const from = Math.max(p.y, g.heightAt(p.x, p.z));
          let limit = id === 'shrimp' ? Math.max(from + step, y) : from + step;
          // A filled island can arrive after the visitor. Resolve the
          // buried position only inside its footprint, never below a span.
          if (fill && from < y) {
            const [fx, fz] = axis || [0, 1];
            const dx = p.x - x, dz = p.z - z;
            const u = dx * fz - dz * fx, v = dx * fx + dz * fz;
            if (u >= fill[0] && u <= fill[1] && v >= fill[2] && v <= fill[3]) limit = y + step;
          }
          const top = decks.topOf(deck, p.x, p.z, arriving ? Infinity : limit);
          if (top > p.y) {
            p.y = top;
            if (arriving) { st.onGround = true; st.vy = 0; }
          }
        }
      }
    }
    return dispose;
  } catch (error) { dispose(); throw error; }
}

// Only support the visible landmark. Follow the real near group and
// its elevation, including replacements and its own visibility boundary.
async function landmark(game, id, name, module) {
  const [lm, { support }] = await Promise.all([game.ensureLandmarks(), module]);
  let remove, group, at, collider;
  function dispose(leaving) {
    remove?.(leaving);
    group = at = remove = collider = null;
  }
  return {
    dispose,
    update(g) {
      const entry = lm.get(name);
      const live = entry?.nearLoaded && entry.nearGroup;
      if (!live?.visible || g !== game) return dispose();
      const owner = g.streamer.collider, p = live.position;
      if (group === live && collider === owner && at.equals(p)) return;
      dispose();
      remove = mount(g, {id, x: p.x, z: p.z}, surfaces(p, support(entry)));
      group = live;
      at = p.clone();
      collider = owner;
    },
  };
}

export function visit({ THREE, sceneryKit }, scene, { id, section, x, z, origin }, game, current) {
  if (id === 'lookout') return landmark(game, id, 'incheon-wolmi-observatory', import('./wolmi-lookout.js'));
  if (id === 'tribowl') return landmark(game, id, 'songdo-tri-bowl', import('./tribowl.js'));
  const site = { id, section, x, z, origin };
  // The west facades meet the main landmark, not the raw terrain.
  // Its near group can disappear while the worker is building a visit.
  const hall = id === 'nodeul-hall' ? () => {
    const island = game.landmarks?.get?.('nodeul-island');
    if (island?.nearLoaded && island.nearGroup?.visible) return island.y;
  } : null;
  let points, ready, renderSite, bindRock, shore, previous, remove, collider, disposed = false, busy = false, retry = 0;
  function valid(g, owner) {
    return !disposed && g.streamer?.collider === owner && current() && (!hall || Number.isFinite(hall()));
  }
  function changed(read, old) {
    if (!old) return true;
    for (let i = 0; i < points.length; i++) {
      const [u,v] = points[i];
      if (Math.abs(read(u, v) - old[i]) > .018) return true;
    }
    return false;
  }
  function refresh(g, owner) {
    if (!valid(g, owner)) return;
    const read = hall ?? g.streamer.terrainHeightAt ?? g.heightAt;
    // Four independently refined tiles meet under the terraces. A stale
    // field may hang nine metres above the ground across a mixed seam.
    const aligned = !ready || ready({x, z, height: read});
    if (aligned && owner === collider && !changed(read, previous)) return;
    if ((id === 'darang' || hall) && remove) {
      remove();
      remove = previous = collider = null;
    }
    if (!aligned) return;
    const heights = Float64Array.from(points, ([u,v]) => read(u,v));
    return build(g, owner, heights);
  }
  async function build(g, owner, heights) {
    const data = await aside(new URL('./assemble.js', import.meta.url), 'assemble', [String(sceneryKit), site, heights]);
    // The detailed terrain may arrive between the fast tile and this mesh.
    if (!valid(g, owner)) return retire(data);
    const read = hall ?? g.streamer.terrainHeightAt ?? g.heightAt;
    if (changed(read, heights) || (id === 'darang' && !ready({x, z, height: read}))) return retire(data);
    const next = install(THREE, scene, g, site, data, renderSite, bindRock);
    remove?.();
    remove = next;
    previous = heights;
    collider = owner;
  }
  async function start(g, owner) {
    // Load the local finish alongside its survey, on the first approach.
    const view = hall ? import('./nodeul-floor.js') :
      id === 'silo' || id === 'line' ? import('./line-view.js') : null;
    const [layout, module] = await Promise.all([survey(site), view]);
    if (disposed) return;
    renderSite = module?.joinLine ?? module?.courtyard;
    ({points, ready, bindRock, shore} = layout);
    return refresh(g, owner);
  }
  function failed(error) {
    if (disposed) return;
    retry = Date.now() + 15000;
    console.warn('[coast]', id, error);
  }
  return {
    // Called at most once for a slow walking arrival. No second worker
    // request. A finished visit replaces both the picture and its floor.
    land(g) {
      const owner = g.streamer.collider;
      if (!shore || remove || !valid(g, owner) || !g.streamer.korea) return;
      const {mesh, rock} = shore(THREE, x, z);
      const {attributes, index} = mesh.geometry;
      const y = mesh.position.y;
      const clear = show(mesh, scene, id, x, y, z);
      try {
        const off = bindRock(g.streamer.korea, site,
          { pos: attributes.position.array, indices: index.array, rock, y }, g.st);
        remove = () => { off(); clear(); };
        collider = owner;
      } catch (e) { clear(); throw e; }
    },
    update(g) {
      if (disposed || !sceneryKit) return;
      if (hall && !Number.isFinite(hall())) {
        remove?.();
        remove = previous = collider = null;
        return;
      }
      if (collider && collider !== g.streamer.collider) { remove?.(); remove = previous = collider = null; }
      if (busy || retry > Date.now() || g.streamer.groundReady?.(x,z) === false) return;
      // At steady elevation the shared street tick needs no async task.
      try {
        const job = points ? refresh(g, g.streamer.collider) : start(g, g.streamer.collider);
        if (!job) return;
        busy = true;
        return job.catch(failed).finally(() => { busy = false; });
      } catch (error) { failed(error); }
    },
    dispose(leaving) { disposed = true; remove?.(leaving); remove = previous = points = collider = null; },
  };
}
