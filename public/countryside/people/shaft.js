// The left hand on a long tool whose end is on the ground, for poses.js and sport/poses.js.
const { acos, cos, sin } = Math;

/** r: the right hand, `long`: metres from it to the end of the tool, pSwing: how far that points to the left, up: metres of the left hand above the right one */
export function shaft(r, long, pSwing, up, lift = 0) {
  const pTool = acos((r[1] - lift) / long);
  const l = [r[0] + .03 - up * sin(pTool) * sin(pSwing), r[1] + up * cos(pTool), r[2] - up * sin(pTool) * cos(pSwing)];
  return { r, l, pTool, pSwing };
}
