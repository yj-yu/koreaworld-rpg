// Fit each threshold to the local frame of the shipped facade. The outward
// normal determines the view on arrival and which side can open the door.
import { visitor, activityStarts } from '../lib/visitor.js';
import { shapes, sheet } from './shapes.js';

export function gateway(x, z, yaw, half, y, bay, sign) {
  return { x, z, yaw, half, y, bay, sign, nx: Math.sin(yaw), nz: Math.cos(yaw) };
}

function markers(K, { doors, color, mount: [out, up] = [0, 0], forecourt }) {
  const T = K.THREE,
    S = shapes(T);
  const map = sheet(T, 1024, 128 * doors.length, (g, w) => {
    doors.forEach(({ sign }, i) => {
      const y = i * 128;
      g.fillStyle = color;
      g.fillRect(0, y, w, 128);
      g.fillStyle = '#fff';
      g.font = 'bold 70px sans-serif';
      g.textBaseline = 'middle';
      g.textAlign = 'center';
      g.fillText(sign, 512, y + 63, 975);
      g.fillStyle = '#ffcc76';
      g.fillRect(8, y + 6, 10, 116);
    });
  });
  doors.forEach(({ x, z, yaw, y, half, nx, nz }, i) => {
    const width = Math.min(5.4, half * 1.8);
    S.move(x + nx * out, y + up, z + nz * out, yaw);
    S.box(0, 2.91, 0.32, width + 0.13, width / 8 + 0.1, 0.22, '#253744');
    S.face(0, 2.96, 0.439, width, width / 8, 0, [
      0.004,
      1 - (i + 0.97) / doors.length,
      0.996,
      1 - (i + 0.035) / doors.length,
    ]);
    S.box(0, 2.9, 0.425, width - 0.08, 0.028, 0.065, '#fff4d6');
    for (const a of [-1, 1]) {
      S.box(a * (width / 2 - 0.15), 2.89, 0.19 - out / 2, 0.055, 0.07, 0.4 + out, '#849ba5');
      S.box(a * (width / 2 - 0.15), 2.89, 0.36, 0.07, 0.12, 0.04, '#a4c2c7');
    }
  });
  // Thresholds and signs share the sheet's white corner for solid colours.
  forecourt?.(S);
  const material = forecourt
    ? new T.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.58 })
    : new T.MeshBasicMaterial({ map, vertexColors: true });
  const mesh = S.mesh(material, 'entrance-lightbox');
  mesh.castShadow = mesh.receiveShadow = false;
  return K.add(mesh);
}

export function arrivals(K, place, load) {
  const { id, doors, label, name } = place;
  const st = K.g.st;
  let pending = false,
    armed = true,
    hall,
    signs;
  const points = doors.map((d) => {
    const p = { x: K.x + d.x, z: K.z + d.z, r: Math.hypot(d.half, 3.3), icon: '🚪', label };
    const local = () => {
      const dx = K.p.x - p.x,
        dz = K.p.z - p.z;
      return [dx * d.nz - dz * d.nx, dx * d.nx + dz * d.nz];
    };
    const atDoor = () => {
      if (K.closed || hall || !K.onFoot()) return false;
      const [side, depth] = local();
      const m = K.g.landmarks?.get?.(id);
      return (
        m?.nearLoaded &&
        Math.abs(side) < d.half &&
        depth > -0.75 &&
        depth < 3.3 &&
        Math.abs(K.p.y - m.y - d.y) < 1.55
      );
    };
    const walking = () => !st.bike && !st.parkBike && atDoor();
    p.ok = () => !pending && walking();
    p.run = async () => {
      if (!p.ok()) return;
      const current = visitor({ G: () => K.g, signal: K.signal }), trip = st.activityTrip;
      const choice = activityStarts.get(st);
      const canEnter = () => current() && activityStarts.get(st) === choice && st.activityTrip === trip && walking();
      pending = canEnter;
      armed = false;
      try {
        const [{ openHall }, { build }] = await Promise.all([import('./hall.js'), load()]);
        if (!canEnter()) return;
        K.g.hands?.react?.('open_door', { seconds: 0.8 });
        await openHall(K, {
          name,
          guards: true,
          canEnter,
          build: (T, options) => build(T, options, place, d.bay, () => hall),
          onEnter(h) {
            hall = h;
            K.toast(place.welcome);
          },
          onExit() {
            hall = null;
          },
        });
      } catch (e) {
        console.warn('[places]', id, e);
        if (canEnter()) K.toast('문이 열리지 않아요. 잠시 뒤에 다시 와 주세요');
      } finally {
        pending = false;
      }
    };
    // Riding past a door must not pause a rental or open the hall.
    let rider, lastPark;
    function offer() {
      const park = st.parkBike;
      if (!st.bike || !park) return p;
      if (park !== lastPark) {
        lastPark = park;
        const ok = () => !pending && st.bike && st.parkBike === park && atDoor();
        rider = {
          ...p, label: '자전거 세우고 입장', ok,
          run() { if (ok() && park() && !st.bike) return p.run(); },
        };
      }
      return rider;
    }
    const target = { x: p.x + d.nx * 2, z: p.z + d.nz * 2, r: 1, label, via: '정문 앞으로 이동', pauseBike: true };
    return { d, p, offer, local, target };
  });
  return {
    get busy() { return !!(pending && pending()); },
    // Search pins face the entrance from the plaza. Offer just the door
    // in front of that pin, outside the automatic walk-in threshold.
    destination(start) {
      if (K.closed || !start || !K.g.landmarks?.get?.(id)?.nearLoaded) return;
      for (const { d, p, target } of points) {
        const dx = start.x - p.x, dz = start.z - p.z;
        const depth = dx * d.nx + dz * d.nz;
        if (depth > 3.3 && depth < 12 && Math.abs(dx * d.nz - dz * d.nx) < d.half) return target;
      }
    },
    near(x, z, out) {
      for (const { offer } of points) K.prompt(out, offer());
    },
    tick() {
      const m = K.g.landmarks?.get?.(id);
      if (!m?.nearLoaded) {
        if (signs) signs.visible = false;
        return;
      }
      signs ??= markers(K, place);
      signs.visible = true;
      signs.position.set(m.x, m.y, m.z);
      if (hall || pending || !K.onFoot()) return;
      let close = false;
      for (const { d, p, local } of points) {
        const [side, depth] = local();
        if (Math.abs(side) > d.half || depth > 2.8 || depth < -0.75) continue;
        close = true;
        const v = K.g.velVec;
        if (armed && depth < 1.65 && v && v.x * d.nx + v.z * d.nz < -0.18 && p.ok()) {
          p.run();
          break;
        }
      }
      if (!close) armed = true;
    },
    dispose() {
      hall?.exit(true, true);
    },
  };
}
