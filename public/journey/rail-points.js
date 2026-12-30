// Preserve saved station indices. Search and stamp destinations use the same
// entrance offsets, stored in station order in two sparse lists.
export function eachRailPoint({ stations, exits, fronts }, visit) {
  // Small station fronts use one unsigned index and two metre offsets
  // biased by 128. Keep the sparse list transient and in station order.
  const doors = fronts ? atob(fronts) : '';
  let cursor = 0, door = 0;
  stations.forEach(([name, lat, lon], i) => {
    if (exits?.[cursor] === i) {
      lat += exits[cursor + 1] / 1e6;
      lon += exits[cursor + 2] / 1e6;
      cursor += 3;
    } else if (doors.charCodeAt(door) === i) {
      lon += (doors.charCodeAt(door + 1) - 128) / 88237.38064104556;
      lat -= (doors.charCodeAt(door + 2) - 128) / 110950;
      door += 3;
    }
    visit(name, lat, lon, i);
  });
}
