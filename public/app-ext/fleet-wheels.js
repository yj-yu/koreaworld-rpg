// 번들 밖 모듈(public/app-ext, public/app-ext/fleet.js 가 부름)
// FMB는 wheel()의 첫 사각형 정점을 안쪽(.96r)부터 바깥쪽(r)까지 순서대로 담는다.
// 이 두 점은 축 높이 y=r에서 +Z를 향한다. 안쪽 폭 끝과 바깥 숄더 사이의 23mm 오프셋은
// scripts/lib/fleet-bake/models.js의 rx, mid와 같다. 림과 스포크까지 같은 원통 안에 연속으로 놓인다.
// 바퀴마다 형상의 어느 정점이 도는지 찾는다. scripts/lib/fleet-bake/light-cars.js도 이것으로 바퀴를 가른다.
export function findWheels(model) {
  const axle = model.userData.wheelContact, mesh = model.getObjectByName('body');
  if (!axle || !mesh) return;
  const p = mesh.geometry.attributes.position, wheels = [];
  // 소방차의 뒤 두 축, 스쿠터 한 바퀴의 좌우 절반은 원통이 겹쳐 다음 구간 직전에서 끊는다.
  let end = p.count;
  if (axle.rims) {
    // 가벼운 형상은 바퀴를 맨 앞에 차례로 담고 바퀴마다 [축 x, 축 z, 인덱스 수]를 적는다.
    const ix = mesh.geometry.index.array;
    let last = -1, k = 0;
    for (const [x, z, count] of axle.rims) {
      const start = last + 1;
      for (const stop = k + count; k < stop; k++) last = Math.max(last, ix[k]);
      wheels.unshift({ i: start * 3, end: (last + 1) * 3, r: axle.radius, x, z });
    }
    end = 0;
  } else if (axle.rimIndices) {
    // The scooter has two single crowned tyres. FMB2 can cyclically reorder each
    // triangle, but the packed vertices stay in first-use order, one wheel at a time.
    const ix = mesh.geometry.index.array;
    let last = -1;
    for (const z of [axle.rear, axle.front]) {
      const start = last + 1, offset = wheels.length * axle.rimIndices;
      for (let k = offset; k < offset + axle.rimIndices; k++) last = Math.max(last, ix[k]);
      wheels.push({ i: start * 3, end: (last + 1) * 3, r: axle.radius, x: 0, z });
    }
    wheels.reverse();
    end = 0;
  }
  for (let i = end - 4; i >= 0; i--) {
    const r = p.getY(i);
    if (r < .2 || r > .55 || r !== p.getY(i + 3)) continue;
    const z = p.getZ(i + 3) - r, a = p.getX(i), b = p.getX(i + 3);
    if (Math.abs(p.getZ(i) - z - .96 * r) > .001 || Math.abs(b - a) < .05) continue;
    // 승용차(cars.js)는 반지름 r을 함께 적는다. 축 높이에 놓인 바큇살이 우연히 표식과 같은 모양일 때 바퀴를 둘로 나누지 않는다.
    if (axle.r && Math.min(Math.abs(z - axle.front), Math.abs(z - axle.rear)) > .01) continue;
    const x = (a + b + Math.sign(b - a) * .023) / 2;
    if (Math.abs(Math.abs(x) - axle.track / 2) > .05) continue;
    let j = i;
    while (j < end && Math.abs(p.getX(j) - x) <= Math.abs(a - x) + .036 && Math.hypot(p.getY(j) - r, p.getZ(j) - z) <= r + .001) j++;
    wheels.push({ i: i * 3, end: j * 3, r, x: axle.track ? x : 0, z });
    end = i;
  }
  return wheels.length ? { mesh, wheels, end } : undefined;
}
const FLAT = .055; // kerb-ride.js DROP
export function wheelRig(model) {
  const found = findWheels(model);
  if (!found) return;
  const { mesh, wheels, end } = found, base = mesh.geometry.attributes;
  // 캐시의 원형은 그대로 두고 운전 중인 차의 메시 하나만 바꾼다. 그림자에도 같은 변형이 적용된다.
  mesh.geometry = mesh.geometry.clone();
  mesh.userData.sharedGeo = false;
  let dst = mesh.geometry.attributes, angle = 0, last = 0, sprung = 0;
  // ride: 차체가 스프링 위에서 움직인 만큼 {z 높이, p 앞이 들림, q 오른쪽이 들림}. 바퀴는 그만큼 거꾸로 움직여 땅에 남는다
  // flat: 터진 바퀴 [앞왼, 앞오, 뒤왼, 뒤오]. 축이 내려앉고 타이어 밑이 땅에 납작하게 눌린다
  const turn = (travel, steer, ride, flat) => {
    const now = (ride ? ride.z + ride.p * 2 + ride.q * 3 : 0) + (flat ? flat[0] + flat[1] * 2 + flat[2] * 4 + flat[3] * 8 : 0);
    if (!travel && last === steer && Math.abs(now - sprung) < 2e-4) return;
    last = steer; sprung = now;
    angle = (angle + travel / wheels[0].r) % (2 * Math.PI);
    const c = Math.cos(angle), s = Math.sin(angle);
    for (const key of ['position', 'normal']) {
      const src = base[key].array, attr = dst[key], out = attr.array;
      for (const wheel of wheels) {
        const turn = wheel.z > 0 ? steer : 0, u = Math.cos(turn), v = Math.sin(turn);
        const pos = key === 'position', x = pos ? wheel.x : 0, y = pos ? wheel.r : 0, z = pos ? wheel.z : 0;
        const low = pos && ride ? Math.max(-.11, Math.min(.11, ride.z + wheel.z * ride.p - wheel.x * ride.q)) : 0, sag = Math.abs(low) < 5e-4 ? 0 : low;
        const sunk = pos && flat?.[(wheel.z > 0 ? 0 : 2) + (wheel.x < 0 ? 1 : 0)] ? FLAT : 0;
        for (let i = wheel.i; i < wheel.end; i += 3) {
          const a = src[i] - x, b = src[i + 1] - y, d = src[i + 2] - z, f = b * s + d * c;
          out[i] = x + a * u + f * v;
          out[i + 1] = y + b * c - d * s - sag - sunk;
          if (sunk && out[i + 1] < -sag) out[i + 1] = -sag;
          out[i + 2] = z + f * u - a * v;
        }
      }
      attr.clearUpdateRanges();
      attr.addUpdateRange(end * 3, wheels[0].end - end * 3);
      attr.needsUpdate = true;
    }
  };
  turn.radius = wheels[0].r;
  // 찌그러진 사본(car-dents.js)으로 바뀌면 그 형상의 바퀴를 돌린다. 바퀴 정점의 번호는 같다
  turn.aim = geometry => { dst = geometry.attributes; last = NaN; };
  return turn;
}
