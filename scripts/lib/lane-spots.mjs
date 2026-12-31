// Spot heights of the 1:5,000 map (tests/han-bank-anchors.json) that lie on lanes and differ from the lane heights of the HD road map there.
// The ground follows the lanes at these three. y: the height of the road the spot lies on,
// from the crest lines (data/hangang/han-levee.json) or, for the second, the beds fitted to the lanes (han-levee-beds.json).
export const laneSpots = [
  { x: -930.90566, z: 5214.96698, y: 12.5, why: 'a spot on the lanes, not at the lane height of the HD road map' },
  { x: -9449.8625, z: -548.94316, y: 13.4, why: 'a spot on the lanes, not at the lane height of the HD road map' },
  { x: -7731.75614, z: 2244.65805, y: 8.9, why: 'a spot on the lanes, not at the lane height of the HD road map' },
];
