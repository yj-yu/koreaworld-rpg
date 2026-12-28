// An oncoming vehicle can force a different alley exit after the usual
// start of the turn. The longitudinal coordinate has already advanced,
// while the world pose is still at the start of this step. Start there
// instead of sampling a new curve several metres into its approach.
// Reuse laneP's scratch buffer. Ordinary turns still sample the lane.
export function alleyTurnEntry(point, motion, remaining, nominal, dt) {
  const before = remaining + motion[1] * dt;
  // Keep the ordinary curve when the car can still reach its approach
  // within one step, including the lane correction of 3 m/s.
  if (!(before > 0 && before + (motion[1] + 3) * dt < nominal)) return nominal;
  point[6] = motion[4];
  point[7] = motion[6];
  point[2] = motion[7];
  point[3] = motion[8];
  return before;
}
