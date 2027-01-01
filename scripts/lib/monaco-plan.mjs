// The street tower has 23 residential storeys above its four-storey base.
// Corner cuts wrap both elevations. Widths and levels are photo estimates.
// Keep this plan in local metres for Blender, rotate it once for the worker.
export function monacoPlan() {
  const slots = {
    sw: [[0,4],[9,13],[18,23]],
    se: [[3,7],[12,16]],
    nw: [[3,7],[12,16]],
    ne: [[0,4],[9,13],[18,23]],
    avenue: [[0,3],[9,13],[18,23]],
    rear: [[4,8],[13,17]],
  };
  const deck = 21.36, step = (105.9-deck)/23;
  const cuts = Object.entries(slots).flatMap(([name,pairs]) => pairs.map(([i,j])=>[name,i,j]));
  const levels = Array.from(new Set(cuts.flatMap(([,i,j]) => [i,j]))).sort((a,b)=>a-b);
  const slabs = levels.slice(0,-1).map((i,k) => {
    const j = levels[k+1], cut = name => slots[name].some(([l,r]) => i>=l && i<r);
    const a = cut('sw'), b = cut('se'), c = cut('nw'), d = cut('ne');
    const x = cut('avenue') ? -3.92 : 19.38, z = cut('rear') ? -2.32 : -12.83;
    // Clockwise when viewed on a north-up map. A datum joint is the same
    // on the adjacent storey, including the shallower office wing at NE.
    const ring = [
      [28.71,d?-8.2:-15.91],[28.71,b?8.84:18.24],
      ...(b ? [[22.78,8.84],[22.78,19.38]] : [[28.41,18.99],[27.83,19.38]]),
      [1.34,19.38], ...(x<0 ? [[1.34,x],[-6.47,x]] : []), [-6.47,19.38],
      ...(a ? [[-23.33,19.38],[-23.33,6.59],[-29.68,6.59]] :
        [[-28.54,19.38],[-29.33,19.03],[-29.68,18.33]]),
      ...(c ? [[-29.68,-10.12],[-22.67,-10.12],[-22.67,-20.95]] :
        [[-29.68,-19.83],[-29.37,-20.57],[-28.59,-20.95]]),
      [-10.83,-20.95],[-10.83,z],[9.78,z],[9.78,-16.82],
      ...(d ? [[22.49,-16.82],[22.49,-8.2]] : [[27.79,-16.82],[28.44,-16.53]]),
    ];
    return {i,j,ring};
  });
  // Each open front bay has a narrow crossing with a guard rail on both sides.
  const walks = [];
  for (const [i,j] of slots.avenue) {
    for (let f = 1; f < j-i; f += 2) {
      walks.push({x:-2.55, z:10.29, y:deck+(i+f)*step, angle:f===1 ? -.28 : .28, w:8.6, d:1.8});
    }
  }
  return {deck,step,cuts,slabs,walks};
}
