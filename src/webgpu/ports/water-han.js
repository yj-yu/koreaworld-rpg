// The Han river. The fragment comes from hanWater.f of streamer-shaders.json. Its vertex stage is written here:
// it holds a constant table of the banks, and finds the closest bridge for each corner.
import { If, Loop, abs, float, int, modelViewProjection, positionWorld, uniformArray, uv, varyingProperty } from 'three/tsl';
import { DepthTexture, Vector4 } from 'three/webgpu';
import { arrayNode, portText } from './water-glsl.js';

// The river reflects the last finished picture (src/hanriver.js riverMirror, pipeline.js leaves it in scene.userData.mirror).
// Pictures here start at the top, those of WebGL at the bottom.
const FROM_TOP = [['textureLod(uMirrorDepth,at,0.).x', 'texelFetch(uMirrorDepth,ivec2(vec2(at.x,1.-at.y)*vec2(textureSize(uMirrorDepth,0))),0).x'],
  ['textureLod(uMirror,clamp(uv,vec2(.003),vec2(.997,.985)),0.)', 'textureLod(uMirror,vec2(0.,1.)+vec2(1.,-1.)*clamp(uv,vec2(.003),vec2(.997,.985)),0.)'],
  // The colours of the water are the ones on the screen. With the film curve at the end of the picture they need the
  // way back through it, or the river turns darker and bluer than in the WebGL renderer.
  ['c=uMirrorInfo.z>.5?min(c,vec3(6.))*.8:c*c;', '#ifdef FILM\nc=filmed(c);c*=c;\n#else\nc=min(c,vec3(6.))*.8;\n#endif'],
  ['col=col*col*(.92+.59*min(col,vec3(1.)));', '#ifdef FILM\ncol=unfilmed(min(col,vec3(1.)));\n#else\ncol=col*col*(.92+.59*min(col,vec3(1.)));\n#endif']];
// The film curve (ACES as in Three) with the screen's own curve on top, and its way back, fitted to within .01 for greys.
const FILM = `#ifdef FILM
uniform float uExposure;
vec3 filmed(vec3 c){
  c=min(c,vec3(64.))*uExposure/.6;
  c=vec3(dot(c,vec3(.59719,.35458,.04823)),dot(c,vec3(.076,.90834,.01566)),dot(c,vec3(.0284,.13383,.83777)));
  c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081);
  c=clamp(vec3(dot(c,vec3(1.60475,-.53108,-.07367)),dot(c,vec3(-.10208,1.10813,-.00605)),dot(c,vec3(-.00327,-.07276,1.07602))),0.,1.);
  return max(1.055*pow(c+1.e-6,vec3(.41667))-.055,vec3(0.));
}
vec3 unfilmed(vec3 c){return c*(.4045+c*(-.2797+c*.1964))/(1.-.9394*c)*.6/uExposure;}
#endif
`;
export function portHan(material) {
  for (const [from, to] of FROM_TOP) {
    if (!material.fragmentShader.includes(from)) throw Error('water-han: the mirror of the river reads its picture in another way now');
    material.fragmentShader = material.fragmentShader.replace(from, to);
  }
  material.fragmentShader = material.fragmentShader.replace('#ifdef RIVER_MIRROR', () => FILM + '#ifdef RIVER_MIRROR');
  // There is no cached noise lattice here: the same values are computed in place.
  portText(material, {
    light: true,
    // The kind of a texture is fixed when the shader is built, before there is a picture.
    prepare({ renderer }) {
      const u = material.uniforms;
      if (u.uMirrorDepth) u.uMirrorDepth.value ||= new DepthTexture(1, 1);
      if (!renderer.main) return; // tests compare linear colour
      material.defines.FILM = 1; u.uExposure ||= { get value() { return renderer.toneMappingExposure; } };
    },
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
