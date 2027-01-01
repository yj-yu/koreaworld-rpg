import { BoxGeometry, InstancedMesh, Matrix4, MeshStandardMaterial } from '../three-ns.js';

// Only the boulevard pool uses these plates. The forest and park pools
// share its trunk models but need exposed soil. Dimensions are estimates.
export function boulevardGrates(root, coll, heightAt, night) {
  const plate = new BoxGeometry(1.28, .084, 1.28);
  const iron = new MeshStandardMaterial({ color: 0x575652, roughness: .72, metalness: .35 });
  if (night) iron.emissive = night; // the road's own night fill, so the iron is not pitch black on lit paving
  iron.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', /* glsl */ `
      #include <color_fragment>
      #ifdef USE_UV
      vec2 p = vUv-.5;
      float r = length(p);
      float edge = max(abs(p.x),abs(p.y));
      float detail = 1.-smoothstep(.009,.04,length(fwidth(p)));
      float spokes = abs(fract(atan(p.y,p.x)*5.093+.5)-.5);
      float ribs = abs(fract(r*21.)-.5);
      float slots = smoothstep(.12,.22,spokes)*smoothstep(.19,.28,ribs);
      float frame = smoothstep(.455,.46,edge);
      vec3 steel = diffuseColor.rgb * mix(.55,1.-.91*slots+.25*frame,detail);
      vec3 earth = vec3(.037,.021,.01)*smoothstep(.09,.31,r);
      diffuseColor.rgb = mix(earth,steel,smoothstep(.24,.249,r));
      #endif`).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance*=min(diffuseColor.rgb/.17,1.);');
  };
  iron.defines.USE_UV = 1;
  const mesh = new InstancedMesh(plate, iron, 512);
  mesh.name = 'boulevard-grates';
  mesh.count = 0;
  mesh.receiveShadow = true;
  root.add(mesh);
  const matrix = new Matrix4();
  return (trees, px, pz) => {
    let n = 0;
    for (const t of trees) {
      if (n === mesh.instanceMatrix.count) break;
      if (t.soil || (t.x-px)**2 + (t.z-pz)**2 > 150**2 || coll.kindAt(t.x,t.z) === 1) continue;
      const pavement = coll.sidewalkAt(t.x,t.z);
      const y = pavement > -1e8 ? pavement : heightAt(t.x,t.z);
      if (!Number.isFinite(y) || Math.abs(y - t.y) > .4) continue;
      // Shear the thin slab onto the local crossfall without tilting the trunk.
      const dx = (heightAt(t.x+.6,t.z)-heightAt(t.x-.6,t.z))/1.2;
      const dz = (heightAt(t.x,t.z+.6)-heightAt(t.x,t.z-.6))/1.2;
      matrix.makeRotationY(t.yaw || 0).setPosition(t.x,y-.019,t.z);
      const e = matrix.elements;
      e[1] = dx*e[0]+dz*e[2]; e[9] = dx*e[8]+dz*e[10];
      mesh.setMatrixAt(n++, matrix);
    }
    mesh.count = n;
    mesh.visible = n > 0;
    mesh.instanceMatrix.needsUpdate = true;
    if (n) mesh.computeBoundingSphere();
  };
}
