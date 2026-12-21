// Probe the top drawn layer at each survey point. The web test and
// the native region reader use the same locations and expected paint.
import assert from 'node:assert/strict';

export function checkSamgakji(layers) {
  // Four B3 arrows on either side, including the outer lane
  // south of the junction and the centre lane to its north.
  for(const [x,z] of [[-492.53,3626.41],[-490.03,3628.22],[-487.31,3630.34],[-483.92,3632.69],
    [-481.82,3590.8],[-484.21,3588.97],[-486.92,3586.99],[-479.1,3592.78]])
    assert.ok(layers(x,z)[0]?.[0]>=10,'arrow belongs on asphalt at '+[x,z]);
  for(const [x,z,a,b] of [[-495.1,3618.3,-479.4,3630.5],[-480.3,3597.3,-492.1,3588.5]]) {
    const length=Math.hypot(a-x,b-z);
    for(let d=.13;d<length;d+=.5) {
      const hit=layers(x+(a-x)*d/length,z+(b-z)*d/length);
      assert.deepEqual(hit[0],[3,62],'visible white stop bar at '+[x,d]);
      assert.equal(hit.filter(([code])=>code===3).length,1,'one stop bar at '+[x,d]);
      assert.ok(hit.some(([code])=>code>=10),'supported bar at '+[x,d]);
    }
  }
  // Independent B2 cuts through 501, 504 and both boundaries of 505.
  for(const [x,z,blue] of [[-474.04,3588.63,3],[-473.39,3589.12,3],[-476.74,3586.61,65],
    [-470.82,3591.05,62],[-467.47,3593.56,62],[-443.32,3546.68,3],[-442.64,3547.19,3],
    [-446.14,3544.56,65],[-440.11,3549.08,62],[-438.33,3550.42,62]])
    assert.deepEqual(layers(x,z)[0],[3,blue],'measured paint at '+[x,z]);
}
