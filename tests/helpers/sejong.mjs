// Independent B2 cross sections in game metres on the eastern side
// of Gwanghwamun Square. Apply the same probes to drawn web triangles
// and the final PC packets, after clipping the 3 m dashes.
import assert from 'node:assert/strict';

export function checkSejong(layers) {
  function at(x,z,k,b) {
    const stack=layers(x,z),name='Sejong-daero '+[x,z];
    if(k===0)assert.ok(stack[0]?.[0]>=10,'clear asphalt at '+name);
    else if(b==null)assert.equal(stack[0]?.[0],k,name);
    else assert.deepEqual(stack[0],[k,b],name);
  }
  // B2 501 first, then the actual 503, 505 and 506 dividers.
  // Three to four lanes on the west, four to three on the east.
  for(const [z,l,r,solid,dashed] of [
    [-657,-70.3,-69.82,[-66.84,-63.85,-60.84],[-76.3,-73.32]],
    [-641,-70.03,-69.53,[],[-76.03,-73.03,-66.56,-63.54,-60.51]],
    [-585,-69.06,-68.58,[],[-75.05,-72.06,-65.6,-62.61,-59.62]],
    [-569,-68.9,-68.4,[-74.88,-71.84],[-65.44,-62.43,-59.43]],
    [-537,-68.96,-68.38,[-65.45,-62.45,-59.47],[-74.93,-71.94]],
    [-513,-69.21,-68.71,[],[-75.16,-72.19,-65.68,-62.71,-59.67]],
    [-481,-70.28,-69.77,[],[-76.69,-73.52,-66.69,-63.6]],
    [-457,-71.26,-70.74,[-81.38,-77.88,-74.57],[-67.5,-64.23]]
  ]) {
    at(l,z,3,3);at(r,z,3,3);at((l+r)/2,z,0);
    for(const x of solid)at(x,z,3,62);
    for(const x of dashed)at(x,z,4,62);
  }
  // One painted interval should cross the oblique road seam without
  // resetting, leaving short paint stubs or losing a whole approach.
  for(const z of [-545.8,-545.3,-545.15,-545.04,-544.93,-544.6,-543.3]) {
    for(const x of [-68.94,-68.38])at(x,z,3,3);
    for(const x of [-74.91,-71.91])at(x,z,4,62);
  }
  for(const x of [-74.91,-71.91])for(const z of [-546.5,-542.5])at(x,z,0);
  // One stop bar. Leave asphalt clear beyond it, up to the crossing.
  for(const [z,side,xs] of [[-546.9,-1,[-65.44,-62.44,-59.45]],[-565.7,1,[-74.87,-71.84]]])
    for(const x of xs) {
      at(x,z,3,62);
      for(const d of [.55,2,4])at(x,z+side*d,0);
    }
  for(const [x,z] of [[-66.7,-559.1],[-66.2,-555.9],[-68.6,-674.1],[-69.1,-677.4]])
    for(const d of [-8,0,8])at(x+d,z,2.25);
  // Both B3 534 strips share the 4096 vertex budget with these lanes.
  for(const [x,z] of [[-66.9,-553.29],[-76.8,-850.74]])
    for(const d of [-8,0,8])at(x+d,z,7);
  // The fourth lane opens out of the A4 kerb and the two pavement
  // strips must meet on the corner without covering the split crossing.
  for(const [x,z] of [[-60.3,-450],[-59.7,-477],[-54.7,-531],[-55.34,-612],[-56.48,-666]]) {
    at(x+.46,z,1);at(x-.52,z,0);
  }
  for(const p of [[-57,-438],[-57,-436],[-57,-434],[-57,-432],[-54,-431]])at(...p,1);
}
