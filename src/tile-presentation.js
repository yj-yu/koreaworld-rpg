import { prepareStands } from './tree-shadows.js';

// CPU road queries must see the new tile immediately. Keep only the last
// *drawn* generation as a stand-in until all of its replacement is on the GPU.
export function isTilePresented(tile) {
  return !!tile && (!tile.waiting || !!tile.back);
}

export function attachTrees(h) {
  h.p.hs.add(h);
  h.p.scan = true;
}

// Only a visible patch could have contributed matrices to the previous
// draw. Removing a waiting or culled tree must not repack the entire city.
export function detachTrees(h) {
  if (h.p.hs.delete(h) && h.on) {
    h.on = false;
    if (h.p.im?.treeSlot?.startsWith('far')) {
      // Revisit this patch on reattachment. Its neighbours can reuse
      // their tests if the camera and the level of detail haven't moved.
      h.checked = 0;
      h.p.scan = true;
    } else h.p.d = 1;
  }
}

// During a staged upload the patches have left their pools. Include
// them when a railway arrives before the tile is drawn.
export function* waitingTrees(tiles) {
  for (const e of tiles.values()) if (e.waiting)
    for (const h of e.group.userData.shell) if (h.p) yield h;
}

export function createTilePresentation(scene, pool, free, dispose, mask) {
  const staged = [];
  function remove(e) {
    const node = e.group || e.mesh;
    node.removeFromParent();
    free(node);
    dispose(e.group || e.mesh.geometry);
    if (e.lakeMesh) {
      e.lakeMesh.removeFromParent();
      dispose(e.lakeMesh.geometry);
    }
  }

  function replace(e, previous, size) {
    const node = e.group || e.mesh, ranges = node.userData.shell;
    if (previous?.waiting) {
      e.back = previous.back;
      previous.back = null;
      remove(previous);
    } else if (previous) {
      e.back = previous;
      // Outside the query root so signs, rooftops and roads aren't counted twice.
      scene.add(previous.group || previous.mesh);
      if (previous.lakeMesh) scene.add(previous.lakeMesh);
    }

    const reveal = () => {
      if (e.back) { remove(e.back); e.back = null; }
      if (e.waiting) {
        e.waiting = false;
        node.visible = true;
        if (e.lakeMesh) e.lakeMesh.visible = true;
        for (const h of ranges) {
          if (h.p) attachTrees(h); // treeFill publishes it when in view
          else h.ok = 1;
        }
      }
      if (ranges) pool?.shown?.(ranges, node.userData.det);
      mask(e, true);
    };
    if (!ranges?.some(h => h.q)) return reveal();
    e.waiting = true;
    node.visible = false;
    if (e.lakeMesh) e.lakeMesh.visible = false;
    for (const h of ranges) if (h.p) { detachTrees(h); staged.push(e, h); }
    pool.stage(ranges, e.tx, e.tz, size, reveal);
  }

  function evict(e) {
    remove(e);
    if (e.back) { remove(e.back); e.back = null; }
    mask(e, false);
  }
  // One patch a call at least, then more only inside the given time.
  function prepare(ms, now = () => performance.now()) {
    const end = now() + ms;
    while (staged.length) {
      const h = staged.pop(), e = staged.pop();
      if (!e.waiting) continue;
      prepareStands(h);
      if (now() >= end) break;
    }
  }
  return { replace, evict, prepare };
}
