// Compare the two worker meshes and the final PC packet with the same
// B2 sections (s along Teheran-ro, t toward the southern pavement).
import assert from 'node:assert/strict';

export function checkTeheran(layers) {
  const u=1/Math.hypot(1,.386),v=-.386*u;
  const at=(s,t,k=3,b=3)=>{
    const [p]=layers(4683.91+s*u-t*v,7486+s*v+t*u);
    const label='Teheran-ro '+[s,t];
    if(!k)assert.ok(p?.[0]>=10,'clear asphalt at '+label);
    else {
      // A zebra is 2, or 2.25 where it follows the stripes of its neighbour.
      assert.equal(k===2 && p?.[0]===2.25?2:p?.[0],k,label);
      if(b!==null)assert.equal(p[1],b,label);
    }
  };
  // Surveyed 501s on both sides. Sample the same stripe densely
  // across both stop ends, the access roads and the tile seam.
  for(const line of [
    [[-226,1.67],[-196,1.89],[-177,2.01],[-173,1.96]],
    [[-164,-2.28],[-115,-2.23],[-66,-2.11],[-31,-2.07],[-23,-2.05]],
    [[-226,2.52],[-196,2.6],[-163,2.73],[-115,2.9],[-66,2.86],[-31,2.82],[-23,2.78]],
    [[23,2.74],[43,2.7],[105,2.67],[160,2.63],[186,2.64]],
    [[241,-2.35],[267,-2.31]],[[235,2.65],[267,2.64]]
  ])for(let i=1;i<line.length;i++) {
    const [s,t]=line[i-1],[S,T]=line[i];
    for(let a=s;a<S;a+=1.75)at(a,t+(T-t)*(a-s)/(S-s));
  }
  for(const s of [-25.84,-25.75,-25.67,-25.63,-25.6,-25.55,-25.48,-25.3,-25]) {
    at(s,-2.06);
    at(s,2.79);
  }
  // There is a 4.8 m central reservation. Neither a third yellow
  // stripe nor an old one-sided crossing may remain here.
  for(const s of [-151,-114,-111,-82,-62,-48,45,83,117,161])at(s,.35,0);
  for(const [s,t] of [[-171,1.09],[-11.81,.66],[11.56,.07],[195.05,1.5],[235,1.35]])at(s,t);
  for(const [s,t] of [[-28,10],[28,-10],[0,29.25],[-40,5.84],[-40,8.93],[-40,12.06]])at(s,t,3,62);
  for(const s of [-47,-39,-31,-23])for(const t of [-11.34+.0024*s,-8.08+.002*s,-5+.002*s])
    at(s,t,4,62);
  for(const s of [-43,-35,-27])for(const t of [-11.42,-8.14,-5.06])at(s,t,0);
  // At the west access road the side strip used to project up to
  // 6 cm above the carriageway. Test the asphalt under the dashes too.
  for(const s of [-114,-112,-111,-110,-108])for(const t of [-15,-13.5,-10,-8.3,-7]) {
    const road=layers(4683.91+s*u-t*v,7486+s*v+t*u).find(([k])=>k>=10);
    assert.ok(road?.[0]>=1280,'continuous main carriageway at '+[s,t]);
  }
  for(const s of [-111,-110])for(const t of [-11.57,-8.29,-5.24])at(s,t,4,62);
  // The 502s alongside the U-turn have type 212 (white dashes).
  for(const s of [201,209,217,225])at(s,2.52,4,62);
  for(const s of [205,213,221])at(s,2.52,0);

  // Four double bands split by two lowered refuges. The ends
  // of the turn box must not cross a walking surface.
  for(const q of [-1,1]) {
    for(const s of [16.6,20.9]) {
      for(const t of [-13,-8,-4,4,9,14]) {
        at(q*s,t,2,null);
      }
      at(q*s,.35,1,null);
    }
    for(const t of [-9,-3,3,9]) {
      at(q*9.55,t,3,62);
      at(q*10.1,t,3,62);
      at(q*9.83,t,0);
    }
  }
  for(const [s,t] of [[-2,-19.1],[-2,20.35],[-111.25,-19.42],[-81.4,21.94],[83.9,20.1],
    [161.4,21.3],[163.2,-19.8],[273.16,-22.07]])at(s,t,2,null);
  for(const [s,t] of [[-2,-22.3],[-2,24.6],[-158,20.7],[-158,24],[-111.45,-22.64],
    [163.1,-23.05],[270.7,20.8],[270.9,24]])at(s,t,2,null);
  for(const s of [-113,-111,-82,83])at(s,s< -100?-9.1:10.5,0);
}
