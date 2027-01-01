// Metres east and south from the existing landmark anchor.
// OpenStreetMap contributors (ODbL). The service lane differs in the
// game tile, so the upper outline begins above a recessed ground floor.
// See audit/regional-landmarks/jeju-city.md for the survey and estimates.
export const id = 'jeju-dream-tower';
export const podium = [ // way 842319126
  [-50.7, -58.9], [-58.5, -54.6], [-66.7, -45.4], [-70.1, -37.9], [-73.2, -29.4],
  [-73.2, -23.5], [-60.3, 13.5], [-46.9, 46.2], [-42.4, 50.2], [-37.3, 49.5],
  [-30.7, 44.5], [-33.3, 58.2], [-13.9, 60.4], [6.8, 58.7], [29.6, 52.6],
  [43.5, 45.3], [35.9, 30.9], [49.2, 15.2], [52.5, 3.7], [57.2, -11.9],
  [59.4, -36.5], [57.7, -58.2], [52.6, -77.9], [40.1, -73], [25.8, -79.1],
  [19.8, -63.3], [18.4, -56.1], [-1.5, -57.6],
];
export const low = [...podium.slice(0, 11),
  [-33.3, 58.2], [-14.3, 60], [2, 58.5], [21.8, 49], [24.2, 41],
  [36.6, 31.2],
  ...podium.slice(17)];
export const east = [ // way 1577671881
  [15.7, -18], [31.8, -19.4], [34.4, -7.3], [40.7, -7.2], [37.8, -2],
  [52.5, 3.7], [57.2, -11.9], [59.4, -36.5], [57.7, -58.2], [52.6, -77.9],
  [40.1, -73], [25.8, -79.1], [19.8, -63.3], [18.4, -56.1], [16.8, -47.9],
  [15.1, -29.7],
];
export const south = [ // way 1577671882
  [17.3, 10.6], [6.2, 11.8], [-10.7, 16.4], [-24.8, 21.9], [-38.7, 30.7],
  [-30.7, 44.5], [-33.3, 58.2], [-13.9, 60.4], [6.8, 58.7], [29.6, 52.6],
  [43.5, 45.3], [35.9, 30.9], [31.4, 34.7], [30.3, 28.3], [18.5, 27.4],
];

export const jets = [[-34, -68, .39, 3.13], [-6, -73, .76, 3.49], [1, -66, .67, 1.9]];
export const rim = (x, z, r, n) => Array.from({ length: n }, (_, i) => {
  const t = 2 * Math.PI * i / n;
  return [x + r * Math.cos(t), z + r * Math.sin(t)];
});

// The upper floor can project over the delivery loop. It has neither
// a visible wall nor a ground collision across the road.
export const collision = [
  { pts: low, h: 62 },
  { pts: podium, low: 12.5, h: 62 },
  { pts: east, low: 62, h: 169 },
  { pts: south, low: 62, h: 169 },
  ...jets.map(([x, z, y, r]) => ({
    pts: rim(x, z, r, 12).map(v => v.map(a => +a.toFixed(2))), h: +(y + .76).toFixed(2),
  })),
];
