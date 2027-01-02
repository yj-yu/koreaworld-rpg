// Serialize just this function into the private game page. The traffic
// manager owns the bays, occupancy, theft, impacts and tile retirement.
export function installParked() {
  globalThis.__koopParked = (rows,vehicle) => {
    for (const a of rows) {
      if (!a?.parked || !a.motion) continue;
      const {im,slot}=a, m=im?.instanceMatrix?.array, j=slot*16;
      // pk0 is the end of the moving fleet, even on low-spec clients.
      // A taxi rank can move a slot independently of its collision record.
      // A rest-area vehicle can leave the lot while retaining its row.
      if (!m || !Number.isInteger(slot) || !(slot>=im.pk0 && slot<im.count) ||
          j+16>m.length || !(m[j]*m[j]+m[j+2]*m[j+2]>1e-6) ||
          !(Math.abs(Math.hypot(m[j+8],m[j+9],m[j+10])-1)<.001) ||
          !Number.isFinite(im.sigA?.[slot])) continue;
      vehicle(a,true);
    }
  };
}
