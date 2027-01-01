// Independent B2 cross sections in game metres on the eastern side
// of Gwanghwamun Square. Apply the same probes to drawn web triangles
// and the final PC packets, after clipping the 3 m dashes.
import assert from 'node:assert/strict';

export function checkSejong(layers) {
  function at(x,z,k,b) {
    const stack=layers(x,z),name='Sejong-daero '+[x,z];
    if(k===0)assert.ok(stack[0]?.[0]>=10,'clear asphalt at '+name);
    // A zebra is 2, or 2.25 where it follows the stripes of its neighbour.
    else if(b==null)assert.equal(k===2 && stack[0]?.[0]===2.25?2:stack[0]?.[0],k,name);
    else assert.deepEqual(stack[0],[k,b],name);
  }
  // B2 501 first, then the actual 503, 505 and 506 dividers.
  // The western third divider ends in the taper by KT. The median
  // grows from two adjacent lines to a 3 m opening by the north stop.
  for(const [z,l,r,solid,dashed] of [
    [-903,-78.79,-78.27,[],[-87.88,-84.77,-81.75,-75.30,-72.26,-69.33,-66.13]],
    [-895,-78.60,-78.09,[],[-87.65,-84.59,-81.58,-75.13,-72.09,-69.14,-65.95]],
    [-887,-78.41,-77.91,[-84.41,-81.40],[-87.44,-74.94,-71.89,-68.96,-65.80]],
    [-879,-78.23,-77.71,[-87.23,-84.23,-81.21],[-74.76,-71.70,-68.74,-65.65]],
    [-871,-78.04,-77.49,[-87.01,-84.06,-81.01],[-74.56,-71.54,-68.56,-65.51]],
    [-863,-77.85,-75.27,[],[-74.40,-71.36,-68.42,-65.35]],
    [-689,-71.66,-71.16,[-77.68,-74.68],[-68.13,-65.15,-62.17]],
    [-697,-72.35,-71.87,[-78.37,-75.35],[-68.84,-65.88,-62.88]],
    [-705,-72.86,-72.34,[-78.86,-75.85],[-69.49,-66.48,-63.54]],
    [-713,-73.18,-72.68,[],[-82.17,-79.18,-76.17,-69.75,-66.77,-63.77]],
    [-721,-73.37,-72.88,[],[-82.37,-79.38,-76.38,-69.93,-66.95,-63.96]],
    [-737,-73.71,-73.21,[],[-82.7,-79.71,-76.7,-70.26,-67.25,-64.24]],
    [-769,-74.34,-73.87,[],[-83.34,-80.33,-77.35,-70.87,-67.86,-64.88]],
    [-785,-74.66,-74.19,[],[-83.66,-80.67,-77.68,-71.21,-68.18,-65.21]],
    [-817,-75.38,-74.86,[],[-84.34,-81.35,-78.35,-71.9,-68.92,-65.93]],
    [-825,-75.56,-75.0,[],[-84.7,-81.74,-78.71,-72.02,-69.12,-66.04]],
    [-833,-75.93,-74.87,[-71.85,-68.86,-65.85],[-85.27,-82.27,-79.27]],
    [-841,-76.61,-74.67,[-71.55,-68.54,-65.54],[-85.85,-82.83,-79.85]],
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
  // The 501 runs up to a yellow cap. Leave the U-turn open, with
  // just the broken white line between its two yellow ends.
  for(const x of [-79.3,-78.6,-77.6,-76.6,-76])at(x,-930.18,3,3);
  for(const x of [-79.36,-75.86])at(x,-929,3,3);
  for(const x of [-78.4,-77.3,-76.4])at(x,-929,0);
  for(const x of [-78.88,-78.35])at(x,-905.98,3,3);
  for(const x of [-74.8,-72.6,-70.7,-67.8,-64.2])at(x,-927.3,3,62);
  for(const [z,xs] of [
    [-919,[-88.34,-85.14,-82.09,-79.16,-75.65,-69.69,-66.49]],
    [-911,[-88.10,-84.95,-81.92,-78.99,-75.48,-72.49,-69.51,-66.31]]
  ])for(const x of xs)at(x,z,4,62);
  // A single phase across the 3.77 m gap between B2 176 and 195.
  for(const z of [-917,-916,-915,-914,-913])for(const x of [-79.1,-75.55,-69.6,-66.4])at(x,z,0);
  for(const [z,x] of [[-929,-63.39],[-919,-63.2],[-911,-63.03],[-903,-62.84],
      [-895,-62.66],[-887,-62.51],[-871,-62.11],[-869,-62.08]]) {
    at(x,z,3,3);
    at(x-.35,z,0);at(x+.35,z,0);
    at(x+.95,z,1);
  }
  // Short city crossings on either side of the A4 refuge. Both
  // original road-width estimates used to paint inside its edge.
  for(const x of [-57.5,-56.5,-55.5]) {
    for(const z of [-879.55,-877,-874.45,-865.7,-863.8,-861.9])at(x,z,2);
    for(const z of [-880.7,-873.4,-871,-868,-866.7,-860.55])at(x,z,1);
  }
  // One painted interval should cross the oblique road seam without
  // resetting, leaving short paint stubs or losing a whole approach.
  for(const z of [-545.8,-545.3,-545.15,-545.04,-544.93,-544.6,-543.3]) {
    for(const x of [-68.94,-68.38])at(x,z,3,3);
    for(const x of [-74.91,-71.91])at(x,z,4,62);
  }
  for(const x of [-74.91,-71.91])for(const z of [-546.5,-542.5])at(x,z,0);
  // One stop bar. Leave asphalt clear beyond it, up to the crossing.
  for(const [z,side,xs] of [
    [-844.55,-1,[-71.42,-68.4,-65.44]],[-683.85,1,[-77.22,-74.21]],
    [-546.9,-1,[-65.44,-62.44,-59.45]],[-565.7,1,[-74.87,-71.84]]
  ])
    for(const x of xs) {
      at(x,z,3,62);
      for(const d of [.55,2,4])at(x,z+side*d,0);
    }
  for(const [x,z] of [[-66.7,-559.1],[-66.2,-555.9],[-68.6,-674.1],[-69.1,-677.4]])
    for(const d of [-8,0,8])at(x+d,z,2);
  // Check both ends, including the former gap in the kerb by 530.
  for(const x of [-74.12,-62.45])at(x,-844.55,3,62);
  for(const z of [-853.8,-858.1])for(const x of [-89.8,-76.3,-62.86])at(x,z,2);
  // Both B3 534 strips share the 4096 vertex budget with these lanes.
  for(const [x,z] of [[-66.9,-553.29],[-76.8,-850.74]])
    for(const d of [-8,0,8])at(x+d,z,7);
  // The fourth lane opens out of the A4 kerb and the two pavement
  // strips must meet on the corner without covering the split crossing.
  for(const [x,z] of [[-60.3,-450],[-59.7,-477],[-54.7,-531],[-55.34,-612],[-56.48,-666]]) {
    at(x+.46,z,1);at(x-.52,z,0);
  }
  for(const p of [[-57,-438],[-57,-436],[-57,-434],[-57,-432],[-54,-431]])at(...p,1);
  for(const [z,w,e] of [[-785,-88.27,-61.63],[-833,-89.8,-62.19],[-845,-90.84,-61.71]]) {
    at(w-.52,z,1);at(w+.46,z,0);
    at(e+.52,z,1);at(e-.46,z,0);
  }
  for(const p of [[-61,-845],[-61,-850],[-60.7,-854],[-60,-858],[-58,-860],[-56,-860]])at(...p,1);

  // Three lanes on the side street. The parallel 501s open to a
  // short cap. Follow both shoulders and the 531 beside the aisle.
  for(const [x,a,b,edge,north] of [
    [-48.4,-689.60,-689.24,-685.83,-696.58],
    [-45,-689.60,-689.25,-685.84,-696.59],
    [-41,-689.62,-689.30,-685.86,-696.62],
    [-38,-689.62,-689.31,-685.88,-696.64],
    [-32,-689.63,-689.31,-685.91,-696.67],
    [-26,-689.67,-689.31,-685.95,-696.69],
    [-22,-689.68,-689.34,-685.97,-696.68],
    [-18,-689.68,-689.38,-685.99,-696.67],
    [-14,-689.70,-689.38,-685.98,-696.67],
    [-8,-689.72,-689.39,-686],[-4,-689.85,-689.40,-685.88],
    [-2,-690.07,-689.41,-685.74],[0,-690.31,-689.42,-685.51],
    [2,-690.63,-689.43,-685.20],[4,-690.99,-689.44,-684.57],
    [5,-691.18,-689.45,-684.16],[6,-691.37,-689.44]
  ]) {
    at(x,a,3,3);at(x,b,3,3);at(x,(a+b)/2,0);
    if(edge!=null)at(x,edge,3,3);
    if(north!=null)at(x,north,3,3);
  }
  at(6.25,-690.4,3,3);
  // Inbound stop and divider. A projected two-way centre would
  // otherwise cross the stop and the outer bars of the B3 zebra.
  for(const p of [[-47.85,-696.1],[-47.23,-692.94],[-46.54,-689.9],[-41,-692.96]])at(...p,3,62);
  for(const p of [[-39,-692.96],[-30,-692.99],[-24,-693],[-14.5,-693.04]])at(...p,4,62);
  for(const p of [[-48,-690.97],[-17,-693.02],[-64.41,-700.15],[-65,-705],[-46,-697]])at(...p,0);
  for(const p of [[-53.1,-691.2],[-54.3,-696.5],[-51.9,-685.8]])at(...p,2);
  for(const x of [5,6,6.6,7,7.5,7.7])at(x,-697.1,1);
  // The western pavement must not extend across the eastern entrance.
  for(const x of [8.45,12.2,16.1])assert.ok(
    !layers(x,-682.2).some(([k])=>k===1 || k===-1),'kerb across the alley at '+x);
}

// The adjacent web tile and PC region own the alley and rotary.
export function checkSejongEast(layers) {
  function at(x,z,k,b) {
    const top=layers(x,z)[0],name='Sejong-daero east '+[x,z];
    if(b==null)assert.equal(k===2 && top?.[0]===2.25?2:top?.[0],k,name);
    else assert.deepEqual(top,[k,b],name);
  }
  for(const x of [7.8,8,9,10])at(x,-697.1,1);
  for(const x of [8.45,9.5,11,12.2,13.5,15,15.7,16.1]) {
    for(const z of [-682.15,-681.3,-680.45])at(x,z,2);
  }
  // Check every bar against the actual aisle, not only the apron.
  // A point in a gap cannot detect a stripe buried by the slope.
  for(let i=-3;i<=3;i++)for(const t of [-.8,0,.8]) {
    const x=12.2+i*.96-.0147*t,z=-681.3+.0147*i*.96+t;
    at(x,z,2);
  }
  for(const x of [22.3,25.6])for(const z of [-693,-690,-686])at(x,z,2);
  for(const p of [[17,-688.67],[17,-689.04],[19,-688.99]])at(...p,3,3);
  for(const p of [[18.45,-685.85],[15.8,-692.3]])at(...p,3,62);
}
