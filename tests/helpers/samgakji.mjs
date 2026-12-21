// Probe the top drawn layer at each survey point. The web test and
// the native region reader use the same locations and expected paint.
import assert from 'node:assert/strict';

// Four independent B3198F020114 control points in local metres.
export const samgakjiBox=[[-494.28,3589.98],[-465.56,3611.97],[-478.71,3628],[-506.4,3606.86]];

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
  // 506 solids end at the stop, 503 dashed geometry begins farther
  // upstream.
  for(const [x,z,code] of [[-483.92,3591.22,3],[-486.32,3589.42,3],[-477.43,3582.35,3],
    [-479.82,3580.55,3],[-449.21,3538.51,4],[-446.78,3540.33,4]])
    assert.deepEqual(layers(x,z)[0],[code,62],'surveyed north divider at '+[x,z]);
  // Each painted edge should be on top and owned by one cell.
  for(const [i,[x,z]] of samgakjiBox.entries()) {
    const [a,b]=samgakjiBox[(i+1)%4],d=Math.hypot(a-x,b-z);
    for(const t of [.02,.15,.36,.65,.88,.98]) {
      const p=layers(x+t*(a-x)-.1*(b-z)/d,z+t*(b-z)+.1*(a-x)/d);
      assert.equal(p[0][0],6,'keep-clear edge '+[x,z,t]);
      assert.equal(p.filter(([k])=>k===6).length,1);
    }
  }
  for(let t=8;t<23;t+=2)for(let s=-12;s<=19;s+=2) {
    const hit=layers(-495.78+.6*t+.8*s,3618.58-.8*t+.6*s);
    assert.ok(!hit.some(([k])=>k===2),'no estimated crossing inside 524 '+[t,s]);
  }
}

export function checkStationEdges(p,roadAt) {
  // The incoming half also replaces both procedural divider estimates.
  for(const s of [-11,-6.7])for(const t of [25.5,26.3,29,70]) {
    const x=p[2]+.6*t+.8*s,z=p[3]-.8*t+.6*s;
    const hit=roadAt(x,z);
    for(const i of [hit.face.a,hit.face.b,hit.face.c]) {
      const mask=hit.mask(i);
      assert.ok((mask>>8&255)>=128 && (mask>>16)>=64,'suppress inferred divider at '+[x,z]);
    }
  }
  // Former inside shoulders end in the B3 524 box. Sample both
  // interpolated shader masks at the 52 cm inset and keep both kerbs.
  for(const [t,s] of [[20.5,-2.31],[24,-2.35],[20.5,2.4],[25.5,2.34],[22,-13.89],[22,21.85]]) {
    const x=p[2]+.6*t+.8*s,z=p[3]-.8*t+.6*s;
    const {face,barycoord:w,style,width,code}=roadAt(x,z);
    const blend=fn=>w.x*fn(face.a)+w.y*fn(face.b)+w.z*fn(face.c);
    const inner=Math.abs(s)<10,hw=Math.floor(style/16)*.1;
    assert.ok(Math.abs(blend(i=>width(i)*5)-(inner?-1:1)*(hw-.52))<.06);
    assert.equal(blend(i=>code(i)>>7&1)>=.5,inner,'shoulder mask at '+[x,z]);
  }
}

// Probe the final mesh as well as the pedestrian graph. A retired walk
// must not be left painted on the road and its neighbour must survive.
export function checkStationCrossings(layers) {
  for (const pair of [[-484.81,3610.31],[-473.43,3609.75]]) {
    const stack=layers(...pair);
    assert.ok(stack[0]?.[0]>=10 && stack.every(([code])=>code!==2),'clear junction centre at '+pair);
  }
  assert.equal(layers(-522.97,3580.69)[0]?.[0],2,'keep the nearby side road crossing');
}
