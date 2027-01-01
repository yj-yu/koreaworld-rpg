// Seconds since the scene started. Re-entering a park after a mesh eviction
// must land on the same phase as a continuously visible ride.
const stroke = 40, gravity = 9.81, freeFall = 2.3;
const descent = 2 * stroke / (gravity * freeFall);
const braking = gravity * freeFall / (descent - freeFall);

function dropHeight(time) {
  // Three launches and a loading pause. The timing is illustrative.
  const cycle = time % 70;
  if (cycle >= 36) return 0;
  const t = cycle % 12;
  if (t < 3) return stroke * (1 - Math.cos(Math.PI * t / 3)) / 2;
  if (t < 5) return stroke;
  const d = t - 5;
  if (d < freeFall) return stroke - gravity * d * d / 2;
  if (d < descent) return braking * (descent - d) ** 2 / 2;
  return 0;
}

export function updateParkRide(carriage, ride, seconds) {
  if (carriage.parkStep) return carriage.parkStep(dropHeight); // nearby park synchronises the existing mesh and its occupied seats
  if (ride === 'carousel') carriage.rotation.y = (seconds % 22) * (Math.PI / 11);
  if (ride === 'shot-drop') carriage.position.y = dropHeight(seconds);
}
