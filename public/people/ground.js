// Sky light a person keeps off the ground: dark right under the soles, faint under the legs and trunk. The body is a
// few balls, and a ball of radius r at height h hides r^2 h / d^3 of the sky from a spot at distance d. Sun shadows are
// separate and come from the game's own shadow map.
export const BALLS = [['Foot', 'L', .085], ['Toe', 'L', .07], ['LowerLeg', 'L', .062], ['UpperLeg', 'L', .10], ['Foot', 'R', .085], ['Toe', 'R', .07], ['LowerLeg', 'R', .062], ['UpperLeg', 'R', .10], ['Chest', '', .15]];
export const REACH = 1;          // half width of the square, metres

// Where the balls are, four numbers each: x, z, height, radius. Relative to the person's own spot on the ground.
export function balls(bones, inverse, v, out) {
  BALLS.forEach(([name, side, r], i) => {
    v.setFromMatrixPosition(bones[side ? `${name}.${side}` : name].matrixWorld).applyMatrix4(inverse);
    out[i * 4] = v.x; out[i * 4 + 1] = v.z; out[i * 4 + 2] = Math.max(Math.min(r, .05), v.y); out[i * 4 + 3] = r;
  });
  return out;
}

export const SHADE = `
float skyLost(vec2 p, vec4 b) { vec2 e = p - b.xy; float d2 = dot(e, e) + b.z * b.z; return b.w * b.w * b.z / (d2 * sqrt(d2)); }
// The shoe spans the ankle and toe. At toe-off only the end still touching
// the pavement should leave a tight shadow. The leg keeps its broad penumbra.
float sole(vec2 p, vec4 heel, vec4 toe) {
  vec2 axis = toe.xy - heel.xy;
  float t = clamp(dot(p - heel.xy, axis) / max(dot(axis, axis), .0001), -.22, 1.18);
  vec2 offset = p - heel.xy - t * axis;
  float u = clamp(t, 0., 1.);
  float lift = mix(heel.z - .09, toe.z - .05, u);
  float width = mix(.066, .079, u);
  return (1. - smoothstep(.008, .095, lift)) * (1. - smoothstep(.0004, width * width, dot(offset, offset)));
}`;

export const groundAlpha = b => `
  float open = 1.;
  for (int i = 0; i < ${BALLS.length}; i++) open *= 1. - min(.95, skyLost(vSpot, ${b}[i]));
  float contact = max(sole(vSpot, ${b}[0], ${b}[1]), sole(vSpot, ${b}[4], ${b}[5]));
  vec2 rim = 1. - smoothstep(vec2(${(REACH * .6).toFixed(2)}), vec2(${REACH.toFixed(2)}), abs(vSpot));
  diffuseColor.a = (1. - open * (1. - .76 * contact)) * .9 * rim.x * rim.y;`;

export function createGround(THREE) {
  const plane = new THREE.BufferGeometry(), R = REACH;
  plane.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-R, 0, -R, -R, 0, R, R, 0, R, R, 0, -R]), 3)); plane.setIndex([0, 1, 2, 0, 2, 3]);
  return {
    make(person) {
      const list = new Float32Array(BALLS.length * 4), inverse = new THREE.Matrix4(), v = new THREE.Vector3();
      const m = new THREE.MeshBasicMaterial({ color: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
      m.name = 'people-ground'; m.customProgramCacheKey = () => 'people-ground';
      m.onBeforeCompile = sh => {
        sh.uniforms.uBalls = { value: list }; sh.vertexShader = 'varying vec2 vSpot;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot = position.xz;');
        sh.fragmentShader = `uniform vec4 uBalls[${BALLS.length}]; varying vec2 vSpot;${SHADE}\n` + sh.fragmentShader.replace('#include <color_fragment>', groundAlpha('uBalls'));
      };
      const mesh = new THREE.Mesh(plane, m); mesh.name = 'ground'; mesh.position.y = .006; mesh.renderOrder = 2; person.group.add(mesh);
      return { mesh, settle() { person.group.updateMatrixWorld(true); inverse.copy(person.group.matrixWorld).invert(); balls(person.bones, inverse, v, list); const lift = .006 - mesh.position.y; if (lift) for (let i = 2; i < list.length; i += 4) list[i] += lift; }, dispose() { m.dispose(); mesh.removeFromParent(); } };
    },
  };
}
