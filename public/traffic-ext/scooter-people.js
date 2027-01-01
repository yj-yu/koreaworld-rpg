// The people on the delivery scooters of the traffic (src/traffic/index.js), drawn with the realistic people. street.js loads this only
// with them; without it the traffic draws its own plain rider. Saddle, grips and footboard are those of the scooter model.
import { fitCyclist, riderGroup } from './cycle-rider.js';
import { loadPerson, releaseCitizen } from '../npc/citizen-double.js';

export const SCOOTER = { saddle: [.79, -.085], grip: [.275, 1.022, .358], peg: [.19, .393, .30], lean: .75 };
const HELMET = ['#eceeee', '#1b1c1f', '#b8201f', '#1f4f9c', '#5d6268'], JACKET = ['#23262b', '#2f3b4d', '#3a4a3c', '#4a3230', '#55585d'], REST = 3;

// Every scooter keeps its rider: a riding helmet (two in five closed, the rest open with the shield up), a dark jacket and gloves of
// nobody's brand. Ages and shares are estimates.
export function dress(id) {
  return look => {
    const q = look.hashOf(id), age = 21 + q % 34, female = q % 100 < 8, profile = look.archAvatar({ uuid: id, age }, female ? 'kr-youth-f' : 'kr-youth-m'), top = JACKET[(q >>> 8) % 5];
    if (look.seasonOf(new Date(Date.now() + 324e5).getUTCMonth() + 1) === 'w') profile.trim = 'puffer'; else delete profile.trim; Object.assign(profile, { top: female ? 'f-casual-top' : 'm-casual-top', legs: female ? 'f-casual-legs' : 'm-casual2-legs' }); Object.assign(profile.colors, { top, bottom: '#25272c', shoes: '#1a1b1e' });
    return { profile, opts: { id, age, gear: { hat: [(q >>> 12) % 5 < 2 ? 'full' : 'ride', HELMET[(q >>> 4) % 5]], sleeve: top, gloves: '#1d1f22' } } };
  };
}

export function createScooterPeople({ THREE, scene }) {
  const all = new Map(), bikes = new Set(); let riders = null, frame = 0;          // key: kind of scooter and its place in the traffic
  function person(im, i) {
    const n = { o: riderGroup(THREE, 'scooter-rider'), at: 0, thrown: false }; scene.add(n.o); all.set(im.name + i, n);
    loadPerson(n, dress(im.name + '-' + i)).then(() => { if (n.closed || !n.d) return; n.d.step(0); n.pose = fitCyclist(THREE, n.d.obj, SCOOTER); n.pose?.(0); n.d.still?.(); if (n.d.away === null) n.d.away = { clip: 'sit', hips: SCOOTER.saddle[0] + .07 }; });
    return n;
  }
  // Says whether somebody sits on scooter i, whose matrix is m. While the shape is on its way the scooter still has its plain rider.
  function seat(im, i, m) {
    if (!bikes.has(im)) { bikes.add(im); im.people = i => take(im.name + i); } const n = all.get(im.name + i) || person(im, i); n.at = frame; if (n.failed || !n.pose || n.thrown) return n.thrown;
    m.decompose(n.o.position, n.o.quaternion, n.o.scale); n.o.scale.setScalar(1); n.o.visible = true; return true;
  }
  // The rider is knocked off (road-effects.js moves them) and comes back to the saddle afterwards.
  function take(key) { const n = all.get(key); if (!n?.pose || !n.o.visible) return null; n.thrown = true; return { n, o: n.o, back() { n.thrown = n.o.visible = false; n.o.rotation.set(0, 0, 0); if (!n.closed) scene.add(n.o); } }; }
  return {
    // once a frame: takes the saddles of a new traffic, and hides whoever was not on the road since
    step() {
      frame++; if (!riders?.parent || frame % 120 === 1) { const r = scene.getObjectByName('scooter-riders'); if (r && r !== riders) { riders = r; r.seat = seat; } }
      for (const [i, n] of all) { if (n.thrown) continue; if (n.at < frame - REST) n.o.visible = false; if (n.at < frame - 1800) { releaseCitizen(n); all.delete(i); } }
    },
    dispose() { if (riders?.seat === seat) riders.seat = null; for (const im of bikes) im.people = null; for (const n of all.values()) releaseCitizen(n); all.clear(); }, get count() { return all.size; },
  };
}
