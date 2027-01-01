// Local guide to the existing skills. Reads paths and Markdown, never executes
// a command from a skill. Run from the repository root.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = file => readFileSync(root + file, 'utf8').replaceAll('\r\n', '\n');
const index = 'docs/GAME-SKILLS.md';
const skills = [
  ['koop-playtest', /^(?:public\/(?:ui|phone|interact|visit|life|people)\/|src\/(?:main|walking|input)|tests\/(?:activity|save-activities|loose-things))/],
  ['koop-collision', /^(?:src\/(?:walking|streamer|props\/)|public\/(?:carjack\/|app-ext\/rooftops|data\/rooftop-props|interact\/(?:loose|vault)|people\/treads|props-ext\/)|scripts\/lib\/(?:park-props|roof-props|facility-props|prop-kit)\/|tests\/(?:street-tops|walking|landmark-slopes|bollards|regress-push|loose-things|promote-local-assets|shade-trees))/],
  ['koop-webgl-performance', /^(?:src\/(?:streamer|chunk|render|props\/|traffic\/)|public\/(?:people|props-ext|app-ext)\/|scripts\/(?:vite|bench-stream-commits|render-benchmark|mobile-benchmark|perf-ab|perf-duel)|vite\.config|tests\/(?:perf|scene-cost|memory-growth|flight-waste|webgpu))/],
  ['real-world-reconstruction', /^(?:src\/landmarks\/|data\/ngii\/|public\/landmarks\/)/],
  ['add-city-rpg', /^(?:public\/data\/.*directory\.json$|src\/districts\.js$|data\/cities\/)/],
  ['korea-game-media', /\.(?:glb|gltf|webp|png|wav|ogg|mp4|webm)$/i],
];
const fileOf = name => '.claude/skills/' + name + '/SKILL.md';
const commands = body => Array.from(body.matchAll(/`([^`\n]+)`/g), m => m[1]);

// Learn exact paths from the examples alongside the broader source patterns.
// These are literal file names. Never expand a glob or run a Markdown snippet.
export function exampleFiles(command) {
  if (/^(?:src|public|scripts|tests)\/[\w./-]+\.[\w-]+$/.test(command) && !command.includes('..')) return [command];
  const [tool, path, mode, ...args] = command.trim().split(/\s+/);
  if (tool !== 'node' || !path) return [];
  if (path === 'scripts/ci-tests.mjs' && mode === 'only')
    return args.every(t => /^[\w.-]+\.mjs$/.test(t)) ? args.map(t => 'tests/' + t) : [];
  return /^(?:tests|scripts)\/[\w./-]+\.[cm]?js$/.test(path) && !path.includes('..') ? [path] : [];
}

export function suggest(files) {
  const home = root.replaceAll('\\', '/');
  const paths = new Set(files.map(f => {
    const path = posix.normalize(f.replaceAll('\\', '/'));
    return path.startsWith(home) ? path.slice(home.length) : path;
  }));
  return skills.filter(([name, pattern]) => {
    const file = fileOf(name);
    if (paths.has(file)) return true;
    for (const path of paths) if (pattern.test(path)) return true;
    return name.startsWith('koop-') && existsSync(root + file)
      && commands(read(file)).some(cmd => exampleFiles(cmd).some(path => paths.has(path)));
  }).map(([name]) => name);
}

function git(...args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 32 << 20 }).split('\0').filter(Boolean);
}
function changed() {
  // A shallow checkout can have a main ref without a common ancestor.
  const files = [
    ...git('diff', '--name-only', '-z', '--cached', '--'),
    ...git('diff', '--name-only', '-z', '--'),
    ...git('ls-files', '--others', '--exclude-standard', '-z'),
  ];
  for (const ref of ['refs/remotes/origin/main', 'refs/heads/main']) {
    const base = spawnSync('git', ['merge-base', 'HEAD', ref], { cwd: root, encoding: 'utf8' });
    if (base.status === 0) return files.concat(git('diff', '--name-only', '-z', base.stdout.trim(), 'HEAD', '--'));
  }
  console.warn('No shared main history. Showing working changes only. / main과 공통 이력이 없어 작업 중인 파일만 확인합니다.');
  return files;
}

// In a sparse checkout a tracked path can be absent on disk.
export function check() {
  const errors = [], guide = read(index), agents = read('AGENTS.md'), scripts = JSON.parse(read('package.json')).scripts;
  const sparse = new Set(git('ls-files', '-t', '-z').filter(line => line.startsWith('S ')).map(line => line.slice(2)));
  function verifyPath(file, target) {
    if (!target || target.startsWith('../') || target.startsWith('/') || !(existsSync(root + target) || sparse.has(target)))
      errors.push(file + ' -> ' + target);
  }
  function links(file, body) {
    for (const [, dest] of body.matchAll(/\]\(([^)]+)\)/g)) {
      if (/^https?:|^#/.test(dest)) continue;
      verifyPath(file, posix.join(dirname(file), dest.split('#')[0]));
    }
  }
  links(index, guide);
  for (const [file, text] of [['AGENTS.md', agents], ['CLAUDE.md', read('CLAUDE.md')]]) {
    for (const lang of ['한국어', 'English']) {
      const target = index + '#' + lang.toLowerCase();
      if (!text.includes('(' + target + ')') || !guide.includes('\n## ' + lang + '\n')) errors.push(file + ' -> ' + target);
    }
  }
  for (const dir of readdirSync(root + '.claude/skills')) {
    if (dir.startsWith('koop-') && !skills.some(([name]) => name === dir)) errors.push('Missing route for ' + dir);
  }
  for (const [name] of skills) {
    const file = fileOf(name);
    if (!guide.includes('(../' + file + ')')) errors.push(index + ' -> ' + name);
    verifyPath(index, file);
    if (!name.startsWith('koop-') || !existsSync(root + file)) continue;
    if (agents.split('(' + file + ')').length < 3) errors.push('AGENTS.md needs both languages for ' + name);
    const body = read(file);
    if (!body.startsWith('---\nname: ' + name + '\ndescription: ') || !body.includes('\n---\n')) errors.push('Metadata in ' + file);
    links(file, body);
    for (const command of commands(body)) {
      if (command.startsWith('npm run ') && !Object.hasOwn(scripts, command.split(' ')[2])) errors.push(file + ' -> ' + command);
      const path = command.split(' ')[0];
      if (/^(?:tests|scripts|public|src)\//.test(path)) verifyPath(file, path);
      if (command.startsWith('node ')) {
        const files = exampleFiles(command);
        if (!files.length) errors.push(file + ' -> ' + command);
        for (const target of files) verifyPath(file, target);
        if (command.startsWith('node scripts/ci-tests.mjs only ')) verifyPath(file, 'scripts/ci-tests.mjs');
      }
    }
  }
  return errors;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === '--help') {
    console.log('node scripts/game-skills.mjs [--changed | --check | path ...]');
    console.log('Find skills by changed files, validate the guide, or pass paths.');
    console.log('변경 파일로 스킬을 찾거나 안내를 점검합니다. 파일 경로도 직접 지정할 수 있습니다.');
    console.log(index);
  } else if (args.length === 1 && args[0] === '--check') {
    const errors = check();
    if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1; }
    else console.log('Game skill links and command paths OK / 게임 스킬 연결과 명령 경로 확인 완료');
  } else {
    const names = args.length ? suggest(args.length === 1 && args[0] === '--changed' ? changed() : args) : skills.map(([name]) => name);
    console.log([index, ...names.map(fileOf)].join('\n'));
  }
}
