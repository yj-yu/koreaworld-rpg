// WebGPU gives one shader 8,192 bytes for the variables that Three makes for its intermediate results. Safari refuses a shader
// with more, and whatever it draws is missing. Chrome does not check it. The ground and the walls had 9,600 to 10,800 bytes,
// so on an iPhone the street stood without roads, pavements and houses. Most of these variables are given a value once and only
// read after that. Such a value needs no variable: it becomes a `let`, which has no limit and leaves the compiler less to do.
export const ROOM = 8192;
const SIZES = { f32: 4, i32: 4, u32: 4, bool: 4, 'vec2<f32>': 8, 'vec2<i32>': 8, 'vec2<u32>': 8, 'mat2x2<f32>': 16, 'mat3x3<f32>': 48, 'mat4x4<f32>': 64 };
export const sizeOf = type => {
  const list = /^array<\s*(.+?)\s*,\s*(\d+)u?\s*>$/.exec(type = type.trim());
  return list ? Math.max(4, sizeOf(list[1])) * list[2] : SIZES[type] ?? 16;
};
// Bytes of all variables that belong to the whole shader.
export const privateBytes = code => [...code.matchAll(/^\s*var<private>\s+\w+\s*:\s*([^;=]+)/gm)].reduce((n, m) => n + sizeOf(m[1]), 0);

const ENTRY = /@(?:vertex|fragment)\s*\nfn main\(/;
const DECLARED = /^var<private> (\w+) : ([^;=]+);[ \t]*$/gm, WORD = /[A-Za-z_]\w*/g;

export function leanShader(code) {
  const start = code.search(ENTRY);
  if (start < 0) return code;
  const head = code.slice(0, start), vars = new Map();
  for (const [, name, type] of head.matchAll(DECLARED)) if (!type.startsWith('array')) vars.set(name, { type, at: 0, block: null, ok: true });
  if (!vars.size) return code;
  // A function that reads one of them without a value or a variable of its own by that name shares it with main.
  for (const text of head.split(/^fn /m).slice(1)) {
    const own = new Set([...text.matchAll(/\b(?:var|let|const)\s+(\w+)/g)].map(m => m[1]));
    for (const [, name] of text.slice(0, text.indexOf('{')).matchAll(/(\w+)\s*:/g)) own.add(name);
    for (const [name] of text.matchAll(WORD)) if (!own.has(name) && vars.has(name)) vars.get(name).ok = false;
  }
  // Three writes one statement to a line. The first line that names a variable must give it its value, no later line may
  // change it, and every line that reads it must lie in the same block or deeper.
  const lines = code.slice(start).split('\n');
  let block = { up: null };
  const inside = (b, home) => { for (; b; b = b.up) if (b === home) return true; return false; };
  lines.forEach((line, i) => {
    const text = line.replace(/\/\/.*$/, ''), set = /^\s*(\w+) = (.*);\s*$/.exec(text);
    // Braces in front of a name on its line count before it, those behind it after.
    let from = 0;
    const walk = to => { for (; from < to; from++) if (text[from] === '{') block = { up: block }; else if (text[from] === '}') block = block.up || block; };
    for (const m of text.matchAll(WORD)) {
      const v = vars.get(m[0]);
      if (!v || text[m.index - 1] === '.') continue;
      walk(m.index);
      if (!v.block) {
        if (set && set[1] === m[0] && text.search(/\S/) === m.index) { v.block = block; v.at = i; } else v.ok = false;
      } else if (v.at === i || !inside(block, v.block) || /^(?:\.\w+|\[[^\]]*\])*\s*(?:[-+*/%&|^]|<<|>>)?=(?!=)|^\s*(?:\+\+|--)/.test(text.slice(m.index + m[0].length)) || /&\s*$/.test(text.slice(0, m.index)) && !/&&\s*$/.test(text.slice(0, m.index))) v.ok = false;
    }
    walk(text.length);
  });
  const gone = new Set();
  for (const [name, v] of vars) if (v.ok) {
    gone.add(name); // never read or set at all: only the declaration goes
    if (v.block) lines[v.at] = lines[v.at].replace(name + ' =', () => `let ${name} : ${v.type} =`);
  }
  return head.replace(DECLARED, (line, name) => gone.has(name) ? '' : line).replace(/\n{3,}/g, '\n\n') + lines.join('\n');
}

// Read the fullest shader in the console as __koopRoom.
export function leanShaders(backend) {
  const make = backend.createProgram, fullest = globalThis.__koopRoom = { bytes: 0, name: '' };
  backend.createProgram = function (program) {
    const { code } = program, bytes = privateBytes(program.code = leanShader(code));
    if (bytes > fullest.bytes) Object.assign(fullest, { bytes, name: program.name });
    if (bytes > ROOM) console.error(`[webgpu] ${program.name}: ${bytes} bytes of variables, ${ROOM} fit`);
    // Three finds the program again by the text it wrote.
    try { return make.call(this, program); } finally { program.code = code; }
  };
}

// A browser may refuse a shader that others take. Three writes a line to the console and the thing is never drawn.
// refused: called once with the name of the first one.
export function watchShaders(backend, refused) {
  const make = backend.createRenderPipeline, stats = { asked: 0, made: 0, failed: 0, slowest: 0, busy: 0 }; // times in ms, busy: with at least one shader being built
  let open = 0, since = 0;
  backend.createRenderPipeline = function (object, promises) {
    const { pipeline } = object, name = object.material?.name || object.material?.type || '', at = performance.now();
    const look = () => { if (this.get(pipeline).error && !stats.failed++) refused(name); };
    stats.asked++;
    make.call(this, object, promises && { push: p => {
      promises.push(p);
      if (!open++) since = at;
      p.then(() => {
        const t = performance.now();
        stats.made++; stats.slowest = Math.max(stats.slowest, t - at);
        if (!--open) stats.busy += t - since;
        look();
      });
    } });
    if (!promises) setTimeout(look, 3000);
  };
  return stats;
}
