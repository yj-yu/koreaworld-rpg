// Depth of the city's walls and glass, drawn before anything has a colour.
//
// The wall shader is the longest one of the game, and buildings stand behind buildings: at Gangnam every pixel of the
// city was coloured about twice, in an alley of Hongdae almost three times, and only the nearest colour is seen. With the
// depth there first, the card throws the hidden pixels away before their shader runs.
//
// Where a wall is cut open it must not be covered, or the sky would show through the hole. A wall is open where uv.y is
// below zero (src/streamer.js t45v) and at the windows that public/props-ext/facade-relief.js fills with real parts. Which
// piece is a window is for the wall shader to say, so its own lines up to that question run here too, and nothing after.
import { NodeMaterial } from 'three/webgpu';
import { Discard, Fn, attribute, vec4 } from 'three/tsl';
import { portPatched } from '../ports/facade-patch.js';
import { patchOf } from '../ports/patch-source.js';

export const COVERS = new Set(['wall', 'glass']);
const END = '/* /relief openings */', ASKS = /edgeX>frame&&wFu\.y>sill&&wFu\.y<lintel&&reliefCell\(floor\(vR01W\.xz\*\.03125\)\)/;
// Windows a little larger and cells with a rim of five centimetres: two shaders may round a point on the edge differently.
const ASKED = 'edgeX>frame-.002&&wFu.y>sill-.002&&wFu.y<lintel+.002&&(reliefCell(floor((vR01W.xz-.05)*.03125))||reliefCell(floor((vR01W.xz+.05)*.03125)))';

// The wall shader up to its openings, or null for a wall without any.
export function openings(source) {
  const at = source.indexOf(END);
  if (at < 0 || !ASKS.test(source)) return null;
  const main = source.search(/void\s+main\s*\(/), head = source.slice(0, at).replace(ASKS, ASKED), body = source.slice(main, at);
  const count = c => body.split(c).length - 1, ifs = body.match(/^[ \t]*#if/gm)?.length - (body.match(/^[ \t]*#endif/gm)?.length || 0);
  // Closes the braces and the #ifdef that stand open at the cut, back to the body of main().
  return head + '}'.repeat(count('{') - count('}') - 1) + '\n#endif'.repeat(ifs || 0) + '\nif(tG>.5)discard;\n}';
}

export function coverOf(name, material, renderer) {
  const cover = new NodeMaterial();
  Object.assign(cover, { name: 'cover ' + name, side: material.side, colorWrite: false, lights: false, fog: false });
  // A little behind the surface itself, which is drawn with the same points but another shader.
  Object.assign(cover, { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 });
  if (name === 'glass') { cover.fragmentNode = vec4(0); return cover; }
  let ask = () => Discard(attribute('uv', 'vec2').y.lessThan(0));
  const shader = patchOf(material, renderer);
  if (shader) {
    shader.fragmentShader = openings(shader.fragmentShader);
    // A wall that cannot be read this way is drawn without a cover: slower, never wrong.
    if (!shader.fragmentShader) { console.warn('[webgpu] no cover for ' + name); return null; }
    // The first lines still name the values of the wall, although no colour comes of them.
    for (const k of ['color', 'emissive', 'emissiveIntensity', 'roughness', 'metalness', 'normalScale']) cover[k] = material[k];
    portPatched(cover, shader, material);
    cover.outputNode = null;
    ask = builder => cover.setupDiffuseColor(builder);
  }
  cover.fragmentNode = Fn(builder => { ask(builder); return vec4(0); })();
  return cover;
}
