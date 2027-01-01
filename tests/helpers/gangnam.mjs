// B2 cross sections in metres, rotated with Gangnam-daero. Check the
// web triangles and the PC packets after the dash gaps have been cut.
import assert from 'node:assert/strict';

export function checkGangnam(layers) {
  const u=Math.sin(.36),v=Math.cos(.36);
  function at(x,z,blue,type=3) {
    const a=4377+x*v+z*u,b=7605+z*v-x*u;
    const [hit]=layers(a,b);
    const label='Gangnam Station '+[x,z];
    if(blue==null)assert.ok(hit?.[0]>=10,'clear asphalt at '+label);
    else assert.deepEqual(hit,[type,blue],label);
  }
  // Each direction has a staggered bus stop, a blue boundary, a yellow pair,
  // four solid dividers and a narrow white B2 531 on the far side.
  for(const [z,l,r,b,solids] of [
    [-50,2.92,3.77,-.32,[-12.23,-9.22,-6.28,-3.21,6.97,7.25]],
    [-42,2.97,3.84,-.28,[-12.2,-9.17,-6.23,-3.21,7.02,7.45]],
    [-33,3.05,3.89,-.25,[-12.16,-9.14,-6.18,-3.15,7.1,7.64]],
    [-25,3.01,3.93,-.22,[-12.11,-9.07,-6.13,-3.1,7.17,7.83]],
    [27,-.37,.31,3.46,[6.43,9.32,12.24,15.12,-4.29,-3.59]],
    [33,-.33,.35,3.5,[6.49,9.36,12.26,15.14,-4.14,-3.53]],
    [42,-.23,.45,3.6,[6.57,9.44,12.3,15.21,-3.82,-3.4]],
    [46,-.2,.46,3.63,[6.59,9.47,12.33,15.24,-3.69,-3.37]]
  ]) {
    for(const x of [l,r,b,...solids]) {
      const color=x===b?65:x===l||x===r?3:62;
      for(const dx of [-.035,.035])at(x+dx,z,color);
    }
    at((l+r)/2,z);
    at((solids[4]+solids[5])/2,z);
  }
  for(const [z,b,...xs] of [[-21,-.25,-12.08,-9.07,-6.09,-3.08],[22,3.55,6.4,9.3,12.18,15.08]]) {
    at(b,z,65);
    for(const x of xs)at(x,z,62);
  }
  // Check opposing dashes across several complete 8 m periods.
  for(const [z,xs] of [
    [-30,[10.63,13.45]],[35,[-10.05,-7.07]],[61,[-12.29,-9.35,-6.43,6.63,9.49,12.43,15.29]]
  ])for(const x of xs)at(x,z,62,4);
  for(const [z,xs] of [[-33,[10.55,13.38]],[38,[-9.97,-6.99]],[58,[6.62,9.48,12.39,15.31]]])
    for(const x of xs)at(x,z);
  // The two A058 median guides follow B2 525 from the blue stop ends
  // to the opposite 531 tips. The old straight chords ran up to 1.8 m
  // to one side. Sample both ends as well as the middle of each curve.
  for(const [x,z] of [
    [-.62,-15.57],[-1.24,-7.6],[-1.86,.38],[-2.48,8.35],[-3.1,16.33],[-3.59,24.31],
    [3.94,16.31],[4.7,8.35],[5.45,.38],[6.11,-7.59],[6.74,-15.57]
  ])at(x,z,65,4);
  // A yellow endpoint cannot overwrite the tip of a white bus stop.
  for(const [a,b,c,d] of [[4371.7,7582.3,4368.7,7583.5],[4386.4,7629.1,4389.4,7628]])
    for(const t of [.02,.5,.98])assert.deepEqual(layers(a+(c-a)*t,b+(d-b)*t)[0],[3,62]);
}
