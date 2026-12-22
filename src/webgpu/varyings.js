// WebGPU passes at most 16 values from the vertex to the fragment stage, one of them taken by the side of the face.
// Three gives every value a place of its own, even a single number. The game's car shaders have more than that, and a
// shader over the limit draws nothing. This lays all numbers of one kind end to end, four to a place, as WebGL does.
const SIZE = { float: 1, vec2: 2, vec3: 3, vec4: 4 }, AXES = 'xyzw';
export const PLACES = 15;
// Three also sends the way to the camera, which is the view position with its sign turned.
const TOWARDS = 'v_positionViewDirection', VIEW = 'v_positionView';

const how = v => v.interpolationType ? ` @interpolate( ${v.interpolationType}${v.interpolationSampling ? ', ' + v.interpolationSampling : ''} )`
  : /^(int|uint|ivec|uvec)/.test(v.type) ? ' @interpolate( flat, either )' : '';
const vec = n => n > 1 ? `vec${n}<f32>` : 'f32';

// places: [{ how, type, from: [names of numbers] }], whole: { name: where the fragment stage finds it }
export function shareVaryings(varyings, typeOf = t => t) {
  const kinds = new Map(), places = [], whole = {}, sent = varyings.filter(v => v.needsInterpolation), view = sent.some(v => v.name === VIEW);
  for (const v of sent) {
    if (v.name === TOWARDS && view) { whole[TOWARDS] = `- ${VIEW}`; continue; }
    const size = SIZE[v.type], key = how(v);
    if (!size) { places.push({ how: key, type: typeOf(v.type), from: [v.name] }); whole[v.name] = 'place' + (places.length - 1); continue; }
    if (!kinds.has(key)) kinds.set(key, []);
    kinds.get(key).push({ name: v.name, size });
  }
  for (const [key, list] of kinds) {
    // Whole fours first, so that only small ones are cut in two.
    list.sort((a, b) => b.size - a.size);
    const first = places.length, numbers = list.flatMap(v => v.size === 1 ? [v.name] : [...AXES.slice(0, v.size)].map(a => v.name + '.' + a));
    for (let i = 0; i < numbers.length; i += 4) { const from = numbers.slice(i, i + 4); places.push({ how: key, type: vec(from.length), from }); }
    let at = 0;
    for (const v of list) {
      const cuts = [];
      for (let i = 0; i < v.size; i++, at++) {
        const p = first + (at >> 2), axis = AXES[at & 3], last = cuts.at(-1);
        if (last?.p === p) last.axes += axis; else cuts.push({ p, axes: axis });
      }
      const text = cuts.map(({ p, axes }) => 'place' + p + (places[p].from.length > 1 ? '.' + axes : ''));
      whole[v.name] = text.length > 1 ? `${vec(v.size)}( ${text.join(', ')} )` : text[0];
    }
  }
  // The turned view position is read after the view position itself.
  if (whole[TOWARDS]) { const t = whole[TOWARDS]; delete whole[TOWARDS]; whole[TOWARDS] = t; }
  return { places, whole };
}

// Read the fullest shaders in the console as __koopPlaces. Counted with the fallback too, so that a test without
// WebGPU sees a shader that would go missing with it.
const seen = globalThis.__koopPlaces = new Map();
const count = (builder, { places }) => {
  const m = builder.material, name = m?.name || builder.object?.name || m?.type || 'compute', n = places.length;
  if (n > PLACES && !(seen.get(name) > PLACES)) console.error(`[webgpu] ${name} passes ${n} values to its pixels, ${PLACES} fit`);
  seen.set(name, Math.max(seen.get(name) || 0, n));
};

export function installVaryings(backend) {
  const create = backend.createNodeBuilder;
  if (!backend.isWebGPUBackend) {
    backend.createNodeBuilder = function (...args) {
      const builder = create.apply(this, args), own = builder.getVaryings;
      builder.getVaryings = function (stage) { if (stage === 'fragment') count(this, shareVaryings(this.varyings)); return own.call(this, stage); };
      return builder;
    };
    return;
  }
  backend.createNodeBuilder = function (...args) {
    const builder = create.apply(this, args), vertex = builder._getWGSLVertexCode, fragment = builder._getWGSLFragmentCode;
    const typeOf = t => builder.getType(t), share = () => shareVaryings(builder.varyings, typeOf);
    const located = places => places.map((s, i) => `@location( ${i} )${s.how} place${i} : ${s.type}`);
    let fixed = [];
    builder.getVaryings = function (stage) {
      if (stage !== 'vertex' && stage !== 'fragment') return '';
      const { places } = share();
      if (stage === 'fragment') { const own = this.getBuiltins(stage); return [...located(places), ...(own ? [own] : [])].join(',\n\t'); }
      this.getBuiltin('position', 'builtinClipSpace', 'vec4<f32>', 'vertex');
      const vars = this.vars.vertex;
      for (const v of this.varyings) if (!v.needsInterpolation && !vars.includes(v)) vars.push(v);
      const own = this.getBuiltins(stage);
      fixed = [...own.matchAll(/\)\s*(\w+)\s*:/g)].map(m => m[1]);
      // The vertex code fills the first struct by name. The second one is what leaves the stage.
      const named = this.varyings.filter(v => v.needsInterpolation).map(v => `${v.name} : ${typeOf(v.type)}`);
      return this._getWGSLStruct('VaryingsStruct', '\t' + [...named, own.replace(/@invariant\s*|@builtin\([^)]*\)\s*/g, '')].join(',\n\t'))
        + this._getWGSLStruct('PlacesStruct', '\t' + [...located(places), own].join(',\n\t'));
    };
    builder._getWGSLVertexCode = function (data) {
      const shared = share(), of = n => 'varyings.' + n;
      count(this, shared);
      const fill = shared.places.map(({ type, from }, i) => `places.place${i} = ${from.length > 1 ? `${type}( ${from.map(of).join(', ')} )` : of(from[0])};`);
      return vertex.call(this, data).replace(') -> VaryingsStruct {', ') -> PlacesStruct {')
        .replace(/return varyings;\s*\}\s*$/, () => ['var places : PlacesStruct;', ...fill, ...fixed.map(n => `places.${n} = varyings.${n};`), 'return places;'].join('\n\t') + '\n\n}\n');
    };
    builder._getWGSLFragmentCode = function (data) {
      const open = Object.entries(share().whole).map(([name, from]) => `let ${name} = ${from};`).join('\n\t');
      return fragment.call(this, { ...data, flow: open + '\n\n\t' + data.flow });
    };
    return builder;
  };
}
