import { SHOW_R } from './busk-core.js';

// The notebook registers a factory only after an explicit invitation.
// The world never imports the notebook. A visit owns its scene and audio.
export let invitation = null;

export function invite(factory) {
  invitation = factory;
}

export function guestStage() {
  let current = null, active = null, host = null;

  function drop() {
    active?.dispose();
    active = current = host = null;
  }

  function update(site, game, ground, beat) {
    if (!site || site.d > SHOW_R || !invitation) {
      if (current) drop();
      return;
    }
    if (host !== site || current !== invitation) {
      drop();
      host = site;
      current = invitation;
      active = current(site, game, ground(site.at.x, site.at.z));
    }
    active?.pose(beat);
  }

  return {
    update, drop,
    get count() { return active?.count || 0; },
    schedule(...args) { active?.schedule(...args); },
  };
}
