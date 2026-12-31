import * as T from 'three';

// Estimated loose snow in metres. Keep deposits in the original direction of
// the pavement, so turning the shovel never mirrors the banks already laid down.
const samples = 74, flow = 22;
const noise = n => {
  const k = Math.sin(n * 127.1) * 43758.5453;
  return k - Math.floor(k);
};
function deposits(path) {
  const seed = path.x * 3.1 + path.z;
  const banks = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < samples; i++) {
      const key = seed + side * (i + 1);
      const along = (i + .25 + .5 * noise(key)) * 10 / samples;
      const lump = .24 + .49 * noise(key + 121) + .22 * Math.sin(along * 4 + side);
      const across = side * (.465 + .13 * noise(key + 242));
      banks.push({ along, across, lump, skew: noise(key + 363), scatter: noise(key + 484) });
    }
  }
  return banks;
}

export function snowBanks(scene) {
  const geo = new T.IcosahedronGeometry(1, 1);
  // Break the sphere's outline without splitting coincident vertices.
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const r = .9 + .21 * noise(x + y * 3 + z * 7);
    p.setXYZ(i, x * r, y * r, z * r);
  }
  const snow = new T.InstancedMesh(geo, new T.MeshStandardMaterial({ roughness: 1 }), 3 * 2 * (2 * samples + flow));
  snow.name = 'Shovelled snow';
  snow.frustumCulled = false;
  snow.receiveShadow = true;
  snow.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const matrix = new T.Matrix4(), tint = new T.Color();
  let count = 0;
  scene.add(snow);

  function draw(path, front, turn, cover) {
    const { x, z, u, v, heights, time } = path;
    const yaw = Math.atan2(u, v), bankYaw = path.reverse ? Math.PI : 0;
    const depth = Math.sqrt(cover);
    function mound(along, across, y, w, h, d, angle, light) {
      const j = Math.max(0, Math.min(9, Math.floor(along)));
      const floor = T.MathUtils.lerp(heights[j], heights[j + 1], along - j);
      // Only yaw changes. Compose the three scaled axes directly for this batch.
      const c = Math.cos(yaw + angle), s = Math.sin(yaw + angle);
      matrix.set(
        w * c, 0, d * s, x + (along - 5) * u + across * v,
        0, h, 0, floor + y,
        -w * s, 0, d * c, z + (along - 5) * v - across * u,
        0, 0, 0, 1
      );
      snow.setMatrixAt(count, matrix);
      snow.setColorAt(count++, tint.setRGB(.82 * light, .89 * light, .97 * light));
    }

    // A finished bank stays fixed even as the worker turns. Copy its packed
    // instances since the number of moving clumps before it can still change.
    const start = count;
    if (path.settled && Math.abs(path.settled.cover - cover) < .01) {
      snow.instanceMatrix.array.set(path.settled.matrices, count * 16);
      snow.instanceColor.array.set(path.settled.colours, count * 3);
      count += path.settled.colours.length / 3;
    } else {
      for (const b of path.banks ??= deposits(path)) {
        const along = path.reverse ? 10 - b.along : b.along;
        const across = path.reverse ? -b.across : b.across;
        const filled = T.MathUtils.smoothstep(front - along, -.03, .36);
        const amount = path.repeat ? 1 : filled;
        if (!amount) continue;
        const h = depth * amount * (.033 + .116 * b.lump);
        mound(along, across, -.01, .105 + .084 * b.lump, h, .155 + .16 * b.skew,
          bankYaw + b.skew - .5, .71 + .29 * b.lump);
        // The outer slope crumbles into smaller pieces on either side of the crest.
        const radius = .022 + .065 * b.scatter;
        mound(along + (path.reverse ? -.075 : .075) * b.skew, across + (b.scatter > .42 ? .15 : -.06) * Math.sign(across),
          -.006, radius, radius * amount * depth * .78, radius * 1.2, bankYaw + b.skew * 4, .8 + .15 * b.skew);
      }
      if (path.repeat) {
        path.settled = {
          cover,
          matrices: snow.instanceMatrix.array.slice(start * 16, count * 16),
          colours: snow.instanceColor.array.slice(start * 3, count * 3)
        };
      }
    }

    // Loose snow rolls out from the centre, curls around each tip, then
    // slows relative to the ground and sinks into the stationary bank.
    const load = depth * (1 - T.MathUtils.smoothstep(turn, 0, .45));
    if (!load) return;
    for (const side of [-1, 1]) {
      for (let i = 0; i < flow; i++) {
        const k = i + (side === 1 ? flow : 0);
        const t = ((i + .4 * noise(k)) / flow + time * .72) % 1;
        const spill = T.MathUtils.smoothstep(t, .58, 1);
        const amount = load * T.MathUtils.smoothstep(t, 0, .13) * (1 - T.MathUtils.smoothstep(t, .83, 1));
        if (!amount) continue;
        const across = side * (.62 * t + .055 * Math.sin(Math.PI * t));
        const along = front + .075 + .075 * noise(k + 33) - .28 * spill;
        const h = amount * (.035 + .097 * noise(k + 67));
        mound(along, across, h * .12, .048 + .08 * noise(k + 48), h, .062 + .077 * noise(k + 71),
          side * t * 3, .76 + .22 * noise(k + 99));
      }
    }
  }
  return {
    begin() { count = 0; },
    draw,
    finish() {
      snow.count = count;
      snow.visible = count > 0;
      if (count) snow.instanceMatrix.needsUpdate = snow.instanceColor.needsUpdate = true;
    },
    dispose() {
      snow.removeFromParent();
      snow.dispose();
      geo.dispose();
      snow.material.dispose();
    }
  };
}
