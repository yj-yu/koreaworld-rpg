// Preserve saved station indices. Search and stamp destinations use the same
// entrance offsets, stored in station order as sparse microdegree triples.
export function eachRailPoint({ stations, exits }, visit) {
  let cursor = 0;
  stations.forEach(([name, lat, lon], i) => {
    if (exits?.[cursor] === i) {
      lat += exits[cursor + 1] / 1e6;
      lon += exits[cursor + 2] / 1e6;
      cursor += 3;
    }
    visit(name, lat, lon, i);
  });
}
