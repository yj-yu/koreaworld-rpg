import { BufferAttribute, BufferGeometry, Vector3 } from 'three';

// A single indexed mesh for a whole mid-distance instance. Dimensions
// are fractions of the height supplied by the terrain worker. Vary the
// skirt elevations so the tree's existing random yaw changes its profile.
export function midTreeGeometry() {
  const radial = new Vector3();
  const points = [], normals = [], colours = [], uv = [], triangles = [];
  function layer(tip, light, rim, foliage = true) {
    const apex = points.length / 3;
    points.push(...tip);
    colours.push(...light);
    // Smooth the needles over their UV seam. The stem tip faces into
    // the shaded canopy so the snow shader leaves the bark clear.
    normals.push(0, foliage ? 1 : -1, 0);
    // The stem samples the woody junction in the shared pine texture.
    if (foliage) uv.push(128, 192);
    else uv.push(128, 122);
    const seam = foliage && rim.length % 2 === 1 ? 1 : 0;
    for (let i = 0; i < rim.length + seam; i++) {
      const [x, y, z, r, g, b] = rim[i % rim.length];
      points.push(x, y, z);
      radial.set(x - tip[0], 0, z - tip[2]);
      radial.y = radial.lengthSq() / (tip[1] - y);
      radial.normalize().toArray(normals, normals.length);
      colours.push(r, g, b);
      if (foliage) uv.push(i % 2 ? 236 : 19, 37);
      else uv.push(128, 122);
      if (i < rim.length) triangles.push(apex, apex + 1 + i, apex + 1 + (seam ? i + 1 : (i + 1) % rim.length));
    }
  }

  // Tuck a tapered trunk into the soil. Its top stays inside the crown
  // when wind deflects the higher vertices.
  layer([.006, .69, -.008], [46, 24, 16], [
    [0, -.11, .033, 40, 16, 12],
    [.03, -.11, -.017, 32, 14, 10],
    [-.03, -.11, -.017, 38, 15, 12],
  ], false);
  layer([.006, .72, -.008], [26, 39, 24], [
    [.025, .25, .277, 11, 18, 12],
    [.273, .285, .012, 14, 23, 16],
    [-.04, .31, -.272, 10, 17, 13],
    [-.264, .235, -.024, 15, 24, 17],
  ]);
  layer([-.017, 1, -.001], [42, 52, 32], [
    [.117, .463, .177, 18, 25, 16],
    [.126, .531, -.192, 15, 23, 14],
    [-.214, .51, -.026, 19, 24, 16],
  ]);

  const mesh = new BufferGeometry();
  mesh.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
  mesh.setAttribute('color', new BufferAttribute(new Uint8Array(colours), 3, true));
  mesh.setAttribute('uv', new BufferAttribute(new Uint8Array(uv), 2, true));
  mesh.setIndex(triangles);
  mesh.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3));
  return mesh;
}
