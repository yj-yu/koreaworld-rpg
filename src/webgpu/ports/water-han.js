// The Han river. The fragment comes from hanWater.f of streamer-shaders.json. Its vertex stage is written here:
// it holds a constant table of the banks, and finds the closest bridge for each corner.
import { If, Loop, abs, float, int, modelViewProjection, positionWorld, uniformArray, uv, varyingProperty } from 'three/tsl';
import { Vector4 } from 'three/webgpu';
import { arrayNode, portText } from './water-glsl.js';

export function portHan(material) {
  // There is no cached noise lattice here: the same values are computed in place.
  portText(material, {
    vertex() {
      const U = material.uniforms, bridges = +material.defines.NB;
      const banks = [...material.vertexShader.match(/section\[\d+\]=[^;]*;/)[0].matchAll(/vec4\(([-\d.,]+)\)/g)].map(m => new Vector4(...m[1].split(',').map(Number)));
      varyingProperty('vec4', 'g_vBank').assign(uniformArray(banks, 'vec4').element(int(uv().y.add(.5))));
      varyingProperty('vec3', 'g_vW').assign(positionWorld);
      varyingProperty('float', 'g_vU').assign(uv().x);
      const a = arrayNode(U.uA, 'vec4', bridges).n, b = arrayNode(U.uB, 'vec4', bridges).n, best = float(1e8).toVar(), index = float(0).toVar();
      Loop(bridges, ({ i }) => {
        const A = a.element(i).toVar(), B = b.element(i).toVar(), d = abs(positionWorld.x.sub(A.x).sub(A.z.mul(B.x.add(B.y)).mul(.5))).toVar();
        If(d.lessThan(best), () => { best.assign(d); index.assign(float(i)); });
      });
      varyingProperty('float', 'g_vIndex').assign(index);
      return modelViewProjection;
    },
  });
}
