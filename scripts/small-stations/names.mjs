// Keep the source qualifier only when abbreviating would produce a namesake.
// Compare across the timetable, including stations without a house mesh.
export function stationEnglish(stations) {
  const seen = new Set(), duplicates = new Set();
  const labels = stations.map(([, , , en]) => {
    const short = en.replace(/ \(.*\)/, '');
    if (seen.has(short)) duplicates.add(short);
    seen.add(short);
    return short;
  });
  return labels.map((label, i) => duplicates.has(label) ? stations[i][3] : label);
}
