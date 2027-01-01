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
    if (h.standView) {
      // The far pool retires missing rows on the next scan. Unchanged
      // neighbours can keep their visibility if the camera stayed put.
      // This handle still needs a fresh test if reattached before the scan.
      h.standView.checked = -1;
      h.p.scan = true;
    } else if (h.p.shadows || h.p.im?.treeFalls?.size || !h.lod?.far) {
      // A distant-only patch never occupied the trunk or crown buffer.
      // On high, keep the recheck in case the shadow centre has moved.
      h.p.d = 1;
    }
  }
}

export function createTilePresentation(scene, pool, free, dispose, mask) {
  const staged = [];
  // A newer tile can overtake one that never made it to the screen.
  // Queue the tile once, so both cancellation and reveal release every
  // remaining stand without retaining the scene until a later tick.
  function unstage(e) {
    if (!e.treeAt) return;
    staged.splice(staged.lastIndexOf(e), 1);
    e.treeAt = 0;
  }
  function remove(e) {
    unstage(e);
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
      const waiting = e.waiting;
      if (waiting) {
        unstage(e);
        e.waiting = false;
        node.visible = true;
        if (e.lakeMesh) e.lakeMesh.visible = true;
      }
      if (ranges) {
        for (const h of ranges) {
          if (h.p) attachTrees(h); // treeFill publishes it when in view
          else if (waiting) h.ok = 1;
        }
        pool?.shown?.(ranges, node.userData.det);
      }
      mask(e, true);
    };
    // A patch can be shown without an upload. Its replacement still
    // retires those rows. Only the far pool has one entry per tree in both LODs.
    let pending = false, trees = 0;
    if (ranges) for (const h of ranges) {
      if (h.q) pending = true;
      if (h.p?.im?.treeSlot?.startsWith('far')) trees += h.a.length / 16;
    }
    e.treeCount = trees;
    if (!pending) return reveal();
    e.waiting = true;
    node.visible = false;
    if (e.lakeMesh) e.lakeMesh.visible = false;
    for (const h of ranges) if (h.p) {
      detachTrees(h);
      if (!e.treeAt && !(h.lod || h).cells) { e.treeAt = ranges.length; staged.push(e); }
    }
    // If a pending generation was overtaken, only the one still on screen
    // will be detached when this upload finishes.
    const back = e.back && (e.back.group || e.back.mesh);
    pool.stage(ranges, e.tx, e.tz, size, reveal, trees + (e.back?.treeCount || 0), back?.userData?.shell?.length);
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
      const e = staged[staged.length - 1];
      const h = (e.group || e.mesh).userData.shell[--e.treeAt];
      if (!e.treeAt) staged.pop();
      if (!h.p || (h.lod || h).cells) continue;
      prepareStands(h);
      if (now() >= end) break;
    }
  }
  return { replace, evict, prepare };
}
