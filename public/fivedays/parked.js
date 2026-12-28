// Cars leave the ground of a market the evening before. The bays of the open blocks (public/props/block-yards.js, scene.userData.aptStalls) are drawn by the parked
// vehicles of the traffic: the ones under a stall are taken out of the lists for the day and put back afterwards.
const CLEAR = 3.4; // metres from the middle of a stall to that of a bay

export function createParked(scene) {
  let taken = []; // [list, bay]
  let seen = null;
  let day = '';
  const tell = () => { scene.userData.aptStallsV = (scene.userData.aptStallsV | 0) + 1; seen = scene.userData.aptStallsV; };

  function putBack() {
    if (!taken.length) return;
    for (const [list, bay] of taken) list.push(bay);
    taken = [];
    tell();
  }

  return {
    get count() { return taken.length; },
    /** places: [{ x, z }] that have to be free, key: changes with them. An empty list gives the bays back */
    update(places, key) {
      const lists = scene.userData.aptStalls;
      if (!lists || (key === day && seen === scene.userData.aptStallsV)) return;
      if (key !== day) putBack();
      day = key;
      seen = scene.userData.aptStallsV;
      let found = false;
      for (const list of places.length ? lists.values() : []) {
        for (let i = list.length - 1; i >= 0; i--) {
          if (!places.some(p => Math.hypot(p.x - list[i].x, p.z - list[i].z) < CLEAR)) continue;
          taken.push([list, ...list.splice(i, 1)]);
          found = true;
        }
      }
      if (found) tell();
    },
    dispose() { putBack(); day = ''; },
  };
}
