// Static landmarks. One distance check per place on the shared street clock.
// Each section covers at most 514 m from its centre. The extra range keeps
// the track ahead in view without waking the whole line from the mainland.
import { followNearby } from '../lib/nearby.js';

// Keep the lighthouse and museum 1,162 m apart in separate views, as
// well as the stage and the eastern section 1,495 m apart. In each pair
// both entry distances plus the one active exit margin fit between them.
const sites = [
  ['tribowl', 37.39429, 126.63484, 115],
  ['nodeul-hall', 37.518141, 126.958036, 200],
  ['shrimp', 37.3938862015903, 126.733752629943, 380],
  ['nodeul-east', 37.516730642992336, 126.96060794325489, 255],
  ['yangnim', 35.14023478, 126.91686832, 320],
  ['sapgyo-deck', 36.89256539, 126.82319996, 385],
  ['windmills', 37.409625, 126.74714, 370],
  ['jangtae', 36.217786, 127.337302, 520],
  ['darang', 34.72738328, 127.895978292, 635],
  ['sorae', 37.39644615, 126.7390031, 540],
  ['jangsa', 36.27960972, 129.37784777, 480],
  ['oido', 37.34563, 126.68747, 505],
  ['oryukdo', 35.091417, 129.126833, 880],
  ['seuldo', 35.478158253, 129.431013447, 430],
  ['oasis', 37.3405024, 126.6880488, 470],
  ['naksansa-gwaneum', 38.12649, 128.62847, 420],
  ['gohado', 34.777924275, 126.3592348, 480],
  ['museum', 37.33553, 126.69096, 515],
  ['yeonhwajeong', 35.84909482, 127.12333331, 520],
  ['sihwa', 37.312811, 126.609269, 900],
  ['lookout', 37.4696027, 126.6053179, 95],
  ['gagwonsa', 36.835157, 127.19688, 340],
  ['udo-light', 33.49295, 126.966, 420],
  ['silo', 37.4764053, 126.6079051, 575, 'silo'],
  ['wolmi', 37.471793, 126.595781, 465],
  ['line', 37.4769392, 126.6114356, 880, 0],
  ['line', 37.4766217, 126.6018494, 865, 1],
  ['line', 37.4722243, 126.5989266, 915, 2],
  ['line', 37.4718970, 126.6047035, 980, 3],
];
function inRange(p, pos) {
  const margin = p.entered ? 125 : 0;
  if ((p.x - pos.x) ** 2 + (p.z - pos.z) ** 2 <= (p.r + margin) ** 2) return true;
  return !!p.view && (p.view.x - pos.x) ** 2 + (p.view.z - pos.z) ** 2 <= (220 + margin) ** 2;
}

export function createCoast(deps, scene) {
  let places, origin, game;
  // A metro trip can drop four sections and a stage together. Filter the
  // world collision list once per owner, synchronously before travel resumes.
  const leaving = { walls: new Map(), redraw: new Set() };
  function close(p) {
    p.entered = false;
    p.visit?.dispose(leaving);
    p.visit = null;
  }
  function flush() {
    if (!leaving.walls.size && !leaving.redraw.size) return;
    for (const [owner, walls] of leaving.walls) owner.removeExtra(walls);
    leaving.walls.clear();
    for (const redraw of leaving.redraw) redraw();
    leaving.redraw.clear();
  }
  function clear() { places?.forEach(close); flush(); }
  function enter(p, g, now, arriving) {
    const turn = p.entered = { arriving };
    turn.ready = import('./attach.js').then(async m => {
      if (p.entered !== turn) return;
      const current = () => p.entered === turn && g === globalThis.__game && g.manifest.origin === now &&
        !g.st?.metro && g.st?.pos && (turn.arriving?.() || inRange(p, g.st.pos));
      if (!current()) return close(p);
      const visit = await m.visit(deps, scene, p, g, current);
      if (p.entered !== turn) return visit.dispose();
      if (!current()) { visit.dispose(); return close(p); }
      p.visit = visit;
      return p.visit.update(g);
    }).catch(error => {
      if (p.entered !== turn) return;
      close(p);
      flush();
      p.retry = Date.now() + 15000;
      console.warn('[coast]', p.id, error);
    }).finally(() => {
      if (p.entered === turn && turn.arriving && (!turn.arriving() || g.st.metro)) {
        close(p); flush();
      }
      // Keep the destination guard through the landing callback, even
      // when the worker reports a missing file before its timeout.
      if (!turn.wait) turn.arriving = null;
      turn.ready = null;
    });
    return turn.ready;
  }
  // The 10 m grid is deliberately below the rock. When starting on it,
  // await the very same worker job the street tick would normally request.
  // The old location stays live until the new floor is ready.
  function prepare(x, z, current) {
    if (!connect() || game.st?.metro || !current()) return;
    const p = places.find(p => p.id === 'oryukdo');
    if (!p || x < p.x - 55 || x > p.x + 76 || z < p.z - 136 || z > p.z - 28 ||
        p.retry > Date.now() || game.streamer.groundReady?.(p.x, p.z) === false) return;
    if (!p.entered) enter(p, game, origin, current);
    const turn = p.entered;
    if (!turn.ready) return;
    turn.arriving = current;
    if (turn.wait) return turn.wait;
    // The lighthouse file might be slow. Keep the same worker job and
    // use its island survey until the complete model takes over.
    let timer;
    const timeout = new Promise(done => { timer = setTimeout(done, 1800); });
    turn.wait = Promise.race([turn.ready, timeout]).finally(() => {
      clearTimeout(timer);
      if (p.entered === turn && turn.arriving?.()) {
        try { p.visit?.land?.(game); }
        catch (e) { console.warn('[coast]', p.id, e); }
      }
      turn.wait = turn.arriving = null;
    });
    return turn.wait;
  }
  function connect(below) {
    const g = globalThis.__game, now = g?.manifest?.origin;
    if (below || !now || !g?.heightAt || !g.streamer?.collider || g.scene && g.scene !== scene) {
      clear();
      return false;
    }
    if (origin !== now || game !== g) {
      clear();
      game = g;
      origin = now;
      const { lon, lat, kx, kz } = now;
      places = sites.map(([id, a, b, r, section]) => ({
        id, section, x: (b - lon) * kx, z: (lat - a) * kz, r,
        origin: { lon, lat, kx, kz },
      }));
      // The book spines can also be seen from the mountain terrace 789 m
      // away. Both circles stop short of the western stage even on return.
      places.find(p => p.id === 'silo').view = places.find(p => p.id === 'lookout');
    }
    return true;
  }
  function scan(pos, below) {
    if (!connect(below)) return false;
    const g = game, now = origin;
    let active = false;
    for (const p of places) {
      if (!inRange(p, pos)) {
        if (p.entered && !p.entered.arriving?.()) close(p);
        continue;
      }
      active = true;
      if (p.visit) { p.visit.update(g); continue; }
      if (p.entered || p.retry > Date.now()) continue;
      enter(p, g, now);
    }
    flush();
    return active;
  }
  const stop = followNearby(scene, { period: .7, scan });
  scene.userData.prepareCoast = prepare;
  return { dispose() {
    if (scene.userData.prepareCoast === prepare) delete scene.userData.prepareCoast;
    stop(); clear();
  } };
}
