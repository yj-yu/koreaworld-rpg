// Where a ground lies in the world: from the frame of its model (data/grounds) to the frame of the mesh, which has its origin in the middle of the pitch or at home plate
//   and its axes along those of the world.
const { PI, atan2, cos, sin } = Math;

/** entry: the landmark in the game { x, y, z, ry, yOff }, row: the ground of the data */
export function createPlace(entry, row) {
  const ry = entry.ry || 0;
  const [c, s] = [cos(ry), sin(ry)];
  const heading = (row.dir || 0) * PI / 180 - ry;
  const [cu, su] = [cos(heading), sin(heading)];
  const [ax, , az] = row.at;
  const pair = [0, 0];
  return {
    x: entry.x + ax * c + az * s,
    z: entry.z - ax * s + az * c,
    /** height of the grass; the game may still seat the model on finer ground */
    get y() { return entry.y + (entry.yOff || 0) + row.at[1]; },
    /** u along the pitch or towards centre field, v to the right of it -> x, z in the frame of the mesh. The pair is used again by the next call */
    flat(u, v) {
      pair[0] = u * cu - v * su;
      pair[1] = u * su + v * cu;
      return pair;
    },
    /** turn round the vertical of something that looks along a heading from u to v */
    yaw: dir => atan2(cos(heading + dir), sin(heading + dir)),
    /** a point of the model */
    point([x, y, z]) { const [dx, dz] = [x - ax, z - az]; return [dx * c + dz * s, y - row.at[1], dz * c - dx * s]; },
  };
}
