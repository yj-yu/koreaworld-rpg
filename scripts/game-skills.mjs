// Local guide to the existing skills. Reads paths, imports and Markdown, never executes
// a command from a skill. Run from the repository root.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, lstatSync, readFileSync, readdirSync, readlinkSync, realpathSync, statSync } from 'node:fs';
import { dirname, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = file => readFileSync(root + file, 'utf8').replaceAll('\r\n', '\n');
const index = 'docs/GAME-SKILLS.md';
const catalog = '.agents/skills/koop';
const skills = [
  ['koop-playtest', /^(?:public\/(?:ui|phone|interact|visit|journey\/visit|life|people)\/|src\/(?:main|walking|input)|tests\/(?:activity|save-activities|loose-things))/],
  ['koop-visit-state', /^public\/lib\/visitor\.js$/],
  ['koop-collision', /^(?:src\/(?:walking|streamer|props\/)|public\/(?:carjack\/|app-ext\/rooftops|data\/rooftop-props|interact\/(?:loose|vault)|people\/treads|props-ext\/)|scripts\/lib\/(?:park-props|roof-props|facility-props|prop-kit)\/|tests\/(?:street-tops|walking|landmark-slopes|bollards|regress-push|loose-things|promote-local-assets|shade-trees))/],
  ['koop-webgl-performance', /^(?:src\/(?:streamer|chunk|render|props\/|traffic\/)|public\/(?:people|props-ext|app-ext)\/|scripts\/(?:vite|bench-stream-commits|render-benchmark|mobile-benchmark|perf-ab|perf-duel)|vite\.config|tests\/(?:perf|scene-cost|memory-growth|flight-waste|webgpu))/],
  ['koop-scene-lifetime', /^(?:src\/(?:landmarks\/(?:index|merge-glb)|zero-hitch)|public\/lib\/geometry-rest)\.js$/],
  ['koop-north-scenes', /^(?:public\/(?:app-ext\/north-|north\/)|scripts\/north\/|tests\/north-|docs\/NORTH(?:[_.]|$))/],
  ['koop-game-input', /^(?:public\/(?:mobile|pad)\/|src\/mobile-touch\.css$|tests\/(?:mobile-gestures|gamepad|visit-jegi-input)\.mjs$)/],
  ['koop-traffic', /^(?:public\/traffic-ext\/(?:dispatch|bypass|rush|riot-bus|make-way|turn-round|called-taxi)\.js$|tests\/(?:emergency-[\w-]+|helpers\/real-traffic)\.mjs$)/],
  ['real-world-reconstruction', /^(?:src\/landmarks\/|data\/ngii\/|public\/landmarks\/)/],
  ['add-city-rpg', /^(?:public\/data\/.*directory\.json$|src\/districts\.js$|data\/cities\/)/],
  ['korea-game-media', /\.(?:glb|gltf|webp|png|wav|ogg|mp4|webm)$/i],
];
const fileOf = name => '.claude/skills/' + name + '/SKILL.md';
const commands = body => Array.from(body.matchAll(/`([^`\n]+)`/g), m => m[1]);
const npmScript = command => /^(?:BOOT_TRACE=1 )?npm run (\S+)/.exec(command)?.[1];
const runnable = command => /^(?:node|python3) /.test(command) || !!npmScript(command);

// Learn exact paths from the examples alongside the broader source patterns.
// These are literal file names. Never expand a glob or run a Markdown snippet.
export function exampleFiles(command) {
  if (/^(?:src|public|scripts|tests)\/[\w./-]+\.[\w-]+$/.test(command) && !command.includes('..')) return [command];
  const words = command.trim().split(/\s+/);
  if (words[0] === 'node' && words[1] === '--expose-gc') words.splice(1, 1);
  const [tool, path, mode, ...args] = words;
  if (!path || path.includes('..')) return [];
  if (tool === 'python3') return /^(?:scripts|\.claude\/skills\/koop-[\w-]+\/scripts)\/[\w./-]+\.py$/.test(path) ? [path] : [];
  if (tool !== 'node') return [];
  if (path === 'scripts/ci-tests.mjs' && mode === 'only')
    return args.every(t => /^[\w.-]+\.mjs$/.test(t)) ? args.map(t => 'tests/' + t) : [];
  return /^(?:tests|scripts)\/[\w./-]+\.[cm]?js$/.test(path) ? [path] : [];
}

// Only a regular file marked skip-worktree may be absent on purpose.
// Do not recover a user's deletion, follow a link or download a missing blob.
let skipped;
function sparseSource(path) {
  if (!existsSync(root + '.git')) return '';
  if (!skipped) {
    skipped = new Map();
    for (const entry of git('ls-files', '-stz', '--', 'tests/*.mjs', 'public/*.js')) {
      const hit = /^S 100(?:644|755) ([a-f0-9]+) 0\t(.+)$/.exec(entry);
      if (hit) skipped.set(hit[2], hit[1]);
    }
  }
  const oid = skipped.get(path);
  if (!oid) return '';
  const blob = spawnSync('git', ['--no-lazy-fetch', 'cat-file', 'blob', oid], { cwd: root, encoding: 'utf8' });
  return blob.status === 0 ? blob.stdout : '';
}

function localSource(path) {
  const file = root + path;
  const stat = statSync(file, { throwIfNoEntry: false });
  if (!stat) return lstatSync(file, { throwIfNoEntry: false }) ? '' : sparseSource(path);
  if (!stat.isFile()) return '';
  const local = realpathSync(file);
  if (!local.startsWith(root)) return '';
  return readFileSync(local, 'utf8');
}
const usesVisitor = source => /\b(?:from\s*|import\s*\(\s*)['"](?:(?:\.\.\/)+(?:public\/)?|\/)lib\/visitor\.js['"]/.test(source);

// Check the supplied sources only. Never load modules or follow a link outside the checkout.
// Places often reach the same visitor and collision helpers through the place kit (K).
function sourceHints(path, hints, helpers) {
  if (!/^(?:public\/.+\.js|tests\/.+\.mjs)$/.test(path)) return;
  // A shared test procedure can cover many places. Match its name in the guide
  // without opening the helper, following its imports or running any of it.
  if (/^tests\/[\w.-]+\.mjs$/.test(path)) {
    const source = localSource(path);
    if (usesVisitor(source)) hints.add('koop-visit-state');
    for (const [, file] of source.matchAll(/^[ \t]*import\b[^;'"]*\bfrom\s*['"]\.\/(helpers\/[\w-]+\.mjs)['"]/gm))
      helpers.add('tests/' + file);
    return;
  }
  const place = path.startsWith('public/places/');
  const visit = path.startsWith('public/visit/');
  if (!place && hints.has('koop-visit-state') && (!visit || hints.has('koop-collision'))) return;
  const source = localSource(path);
  if (usesVisitor(source))
    hints.add('koop-visit-state');
  if (visit && /\b(?:stage\.wall|solids|addExtra|removeExtra)\s*\(/.test(source)) hints.add('koop-collision');
  if (!place) return;
  if (/\bK\.(?:ask|pay|reward|hold)\s*\(/.test(source)) {
    hints.add('koop-playtest');
    hints.add('koop-visit-state');
  }
  if (/\bK\.prompt\s*\(/.test(source)) hints.add('koop-playtest');
  if (/\b(?:K\.(?:un)?solid|solidsOf)\s*\(/.test(source)) hints.add('koop-collision');
}

function projectPaths(files) {
  const home = root.replaceAll('\\', '/');
  return new Set(files.map(f => {
    const path = posix.normalize(f.replaceAll('\\', '/'));
    return path.startsWith(home) ? path.slice(home.length) : path;
  }));
}

const mentions = (text, paths) => commands(text).some(cmd => exampleFiles(cmd).some(path => paths.has(path)));

// Imports and directories lead to guides. Show an example only when it
// names the file, either directly or through a test command.
export function pathExamples(files) {
  const paths = projectPaths(files), hits = [];
  for (const [name] of skills) {
    const file = fileOf(name);
    if (!name.startsWith('koop-') || !existsSync(root + file)) continue;
    for (const [i, text] of read(file).split('\n').entries()) {
      if (mentions(text, paths))
        hits.push({ file, line: i + 1, text: text.trim() });
    }
  }
  return hits;
}

export function suggest(files) {
  const paths = projectPaths(files);
  const hints = new Set();
  const helpers = new Set();
  for (const path of paths) sourceHints(path, hints, helpers);
  for (const helper of helpers) paths.add(helper);
  return skills.filter(([name, pattern]) => {
    if (hints.has(name)) return true;
    const file = fileOf(name);
    const dir = posix.dirname(file) + '/';
    for (const path of paths) if (path.startsWith(dir) || pattern.test(path)) return true;
    return name.startsWith('koop-') && existsSync(root + file)
      && mentions(read(file), paths);
  }).map(([name]) => name);
}

// A CI log can include a timestamp, a function name and the opening
// brace of a Node assertion. Use the location only as an index into the
// guide. Never read a file named by a pasted stack frame.
function reportedFile(query) {
  const frame = query.trim().replaceAll('\\', '/')
    .replace(/^\d{4}-\d\d-\d\dT[\d:.]+Z\s+/, '')
    .replace(/^at\s+(?:async\s+)?(?:[\w.$<>]+\s+\()?/, '');
  // A CI measurement starts with the test name. Only return examples
  // that explicitly name its file, as for a frame with a line number.
  const tag = /^\[([a-z][a-z0-9-]+)\]\s+\S/.exec(frame)?.[1];
  if (tag) return 'tests/' + tag + '.mjs';
  const match = /^(\S+\.[cm]?js):[1-9]\d*(?::[1-9]\d*)?\)?(?:\s+\{)?$/.exec(frame);
  if (!match) return;
  const path = match[1].replace(/^file:\/\/(?=\/)/, '').replace(/^\/(?=[A-Za-z]:\/)/, '').replace(/^\.\//, '');
  if (/(?:^|\/)(?:\.\.|node_modules)(?:\/|$)/.test(path)) return;
  // Accept direct project paths and absolute locations from other checkouts.
  const file = /^(?:(?:[A-Za-z]:)?\/(?:[\w.%@-]+\/)*)?((?:tests|scripts|src|public)\/[\w./-]+)$/.exec(path)?.[1];
  return file && exampleFiles(file)[0];
}

// Before any edit the only clue can be a player's description. Search the same
// paragraphs the next agent will improve. A match is text, never a command to run.
// Try a complete player report first. If the wording differs, two distinct
// clues must point to the same line before we suggest it.
export function findExamples(query) {
  const cache = new Map();
  // A report typed on a phone can omit spaces. Keep exact hits ahead of this fallback.
  const hits = literalExamples(query, cache, 3);
  if (!hits.length) {
    const file = reportedFile(query);
    if (file) hits.push(...literalExamples(file, cache, 3, { exactPath: true }));
  }
  // Walking assertions end with coordinates. Budget failures end with measured > allowed.
  if (!hits.length) {
    const message = query.trim().replace(/^AssertionError \[ERR_ASSERTION\]:\s*/, '');
    const label = message.replace(/\s+-?\d+(?:\.\d+)?,\s*-?\d+(?:\.\d+)?$/, '')
      .replace(/^([a-z]+ [a-z ]+) \d+(?:\.\d+)? > \d+(?:\.\d+)?$/i, '$1');
    if (label !== query.trim()) hits.push(...literalExamples(label, cache, 3));
  }
  const joined = query.normalize().replace(/\s/g, '');
  if (!hits.length && /^[가-힣]{4,}$/.test(joined)) {
    hits.push(...literalExamples(joined, cache, 3, { compact: true }));
  }
  // A flight report starts with a place and a numeric sample. Keep
  // the place as a clue without admitting paths or URLs as prose.
  const term = query.normalize().trim().toLowerCase().replace(/^([a-z]+): (?=(?:only )?\d)/, '$1 ');
  if (hits.length || !/\s/.test(term) || /[^\p{L}\p{N}\s.,?!'-]/u.test(term)) return hits;
  const clues = new Set(term.split(/[\s.,?!'-]+/).map(word =>
    word.replace(/^([가-힣]{2,}?)(?:뿐만|들도|들이|이랑|이나|에서|으로|하면|로|은|는|이|가|을|를|와|과|에|도|의|만)$/, '$1')
  ).filter(word => /^(?:[가-힣]{2,}|[a-z]{4,}|fun|hud|fps|yut)$/.test(word)
    && !/^(?:게임|만들|this|that|what|when|with|while|next|give|your|have|from|after|before|other|about|where|does|will|would)$/.test(word)));
  if (clues.size < 2 || clues.size > 24) return [];
  const guides = new Map();
  for (const clue of clues) {
    // Keep Korean endings. English words like "fun" must not match "function".
    const word = /^[a-z]+$/.test(clue) && new RegExp('\\b' + clue + '\\b', 'i');
    const found = literalExamples(clue, cache).filter(hit => hit.file !== index && (!word || word.test(hit.text)));
    const frequency = new Set(found.map(hit => hit.file)).size;
    const common = frequency > skills.length / 2;
    for (const hit of found) {
      if (!guides.has(hit.file)) guides.set(hit.file, new Map());
      const lines = guides.get(hit.file);
      if (!lines.has(hit.line)) lines.set(hit.line, { ...hit, matched: [], specific: 0, letters: 0, frequency: 0, first: Infinity, last: 0 });
      const line = lines.get(hit.line);
      if (!common) line.specific++;
      line.matched.push(clue);
      line.letters += clue.length;
      line.frequency += frequency;
      const start = word ? hit.text.search(word) : hit.text.normalize().indexOf(clue);
      line.first = Math.min(line.first, start);
      line.last = Math.max(line.last, start + clue.length);
    }
  }
  // A place in one paragraph and a symptom in another can describe unrelated
  // bugs. Prefer more clues together, then a runnable example, longer
  // matches (환선굴 before 위에) and rarer words (낚시 before 오른) close together.
  const rank = (a, b) => b.matched.length - a.matched.length ||
    Number(b.example) - Number(a.example) || b.letters - a.letters ||
    a.frequency - b.frequency || (a.last - a.first) - (b.last - b.first) ||
    Number(a.text.startsWith('description:')) - Number(b.text.startsWith('description:'));
  // A common term can clarify a nearby place in a runnable example
  // ("평양 모바일 로딩"). Avoid matching unrelated ends of a paragraph.
  const useful = hit => {
    if (hit.matched.length < 2) return false;
    // A partial match in background reading needs a third clue.
    if (!hit.example && hit.matched.length < Math.min(3, clues.size)) return false;
    return hit.specific >= 2 || hit.specific === 1 && hit.example && hit.last - hit.first <= 30;
  };
  const groups = [...guides.values()].map(lines =>
    [...lines.values()].filter(useful).sort(rank)
  ).filter(group => group.length).sort((a, b) => rank(a[0], b[0]));
  const count = groups[0]?.[0].matched.length;
  for (const group of groups) {
    if (group[0].matched.length !== count) break;
    hits.push(...group.slice(0, 3));
  }
  return hits;
}

function literalExamples(query, cache, limit, { compact, exactPath } = {}) {
  const fold = text => compact ? text.normalize().replace(/\s/g, '') : text.normalize().toLowerCase();
  const term = fold(query.trim());
  const paths = exactPath && new Set([query]);
  if (!term) return [];
  const hits = [];
  for (const file of [...skills.map(([name]) => fileOf(name)), index]) {
    if (file === index && (exactPath || hits.length)) break;
    if (!cache.has(file) && !existsSync(root + file)) continue;
    if (!cache.has(file)) cache.set(file, read(file).split('\n'));
    const lines = cache.get(file), matches = [];
    for (const [i, text] of lines.entries()) {
      // The guide can name a symptom in its table that the skill describes in different words.
      if (file === index && !text.includes('](../.claude/skills/')) continue;
      if (exactPath ? !mentions(text, paths) : !fold(text).includes(term)) continue;
      const example = commands(text).some(runnable);
      matches.push({ file, line: i + 1, text: text.trim(), example });
    }
    // Prefer a reproduction step to a mention in the introduction.
    matches.sort((a, b) => Number(b.example) - Number(a.example) ||
      Number(a.text.startsWith('description:')) - Number(b.text.startsWith('description:')));
    hits.push(...matches.slice(0, limit));
  }
  return hits;
}

function git(...args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 32 << 20 }).split('\0').filter(Boolean);
}
// A moved example can break the guide without touching any Markdown. --no-renames
// includes the old path. check() distinguishes a sparse checkout from a removal.
export function needsGuideCheck(files, present = file => existsSync(root + file)) {
  return files.some(file => file === catalog || file === index || file === 'AGENTS.md' || file === 'CLAUDE.md'
    || file === 'package.json' || file === 'scripts/game-skills.mjs'
    || file.startsWith('.claude/skills/koop-') || !present(file));
}

function changed() {
  // A shallow checkout can have a main ref without a common ancestor.
  const files = [
    ...git('diff', '--no-renames', '--name-only', '-z', '--cached', '--'),
    ...git('diff', '--no-renames', '--name-only', '-z', '--'),
    ...git('ls-files', '--others', '--exclude-standard', '-z'),
  ];
  for (const ref of ['refs/remotes/origin/main', 'refs/heads/main']) {
    const base = spawnSync('git', ['merge-base', 'HEAD', ref], { cwd: root, encoding: 'utf8' });
    if (base.status === 0) return files.concat(git('diff', '--no-renames', '--name-only', '-z', base.stdout.trim(), 'HEAD', '--'));
  }
  console.warn('No shared main history. Showing working changes only. / main과 공통 이력이 없어 작업 중인 파일만 확인합니다.');
  return files;
}

// Two valid commands can still disagree after an edit to one translation.
// Compare just the runnable examples in each language. A shared table under
// its own heading is checked once by the ordinary path checks below.
export function languageIssues(body) {
  const examples = new Map(), errors = [];
  for (const section of body.split(/^##[ \t]+/m).slice(1)) {
    const [heading, ...lines] = section.split('\n');
    const lang = heading.trim();
    if (lang !== '한국어' && lang !== 'English') continue;
    const text = lines.join('\n').trim();
    if (text) examples.set(lang, new Set(commands(text).filter(runnable)));
  }
  for (const lang of ['한국어', 'English']) {
    if (!examples.has(lang)) errors.push('Missing section / 빠진 절: ' + lang);
    else if (examples.size === 2) {
      const other = lang === 'English' ? '한국어' : 'English';
      for (const cmd of examples.get(other)) {
        if (!examples.get(lang).has(cmd)) errors.push(lang + ' missing example / 빠진 예제: ' + cmd);
      }
    }
  }
  return errors;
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
  // Check the actual entry point. Git writes the link target as text on
  // checkouts without symlinks. Only accept that form for an indexed link.
  if (!sparse.has(catalog)) {
    const stat = lstatSync(root + catalog, { throwIfNoEntry: false });
    const target = '../../.claude/skills';
    const valid = stat?.isSymbolicLink() ? readlinkSync(root + catalog) === target
      : stat?.isFile() && stat.size === target.length && read(catalog) === target
        && git('ls-files', '-s', '-z', '--', catalog).some(entry => entry.startsWith('120000 '));
    if (!valid) errors.push(catalog + ' -> ' + target);
  }
  // The quick start contains real source paths as well as free-text searches.
  for (const [, args] of guide.matchAll(/^node scripts\/game-skills\.mjs (.+)$/gm)) {
    const words = args.trim().split(/\s+/);
    if (words[0] === '--find') {
      const query = args.slice('--find'.length).trim().replace(/^(['"])(.*)\1$/, '$2');
      if (!findExamples(query).some(hit => hit.example)) errors.push(index + ' -> ' + args);
    } else {
      for (const word of words) if (!word.startsWith('--')) verifyPath(index, word);
    }
  }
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
    for (const issue of languageIssues(body)) errors.push(file + ' -> ' + issue);
    for (const command of commands(body)) {
      const npm = npmScript(command);
      if (npm && !Object.hasOwn(scripts, npm)) errors.push(file + ' -> ' + command);
      const path = command.split(' ')[0];
      if (/^(?:tests|scripts|public|src)\//.test(path)) verifyPath(file, path);
      if (/^(?:node|python3) /.test(command)) {
        const files = exampleFiles(command);
        if (!files.length) errors.push(file + ' -> ' + command);
        for (const target of files) verifyPath(file, target);
        if (command.startsWith('node scripts/ci-tests.mjs only ')) verifyPath(file, 'scripts/ci-tests.mjs');
      }
    }
  }
  return [...new Set(errors)];
}

function reportCheck(verbose = false) {
  const errors = check();
  if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1; }
  else if (verbose) console.log('Game skill links and command paths OK / 게임 스킬 연결과 명령 경로 확인 완료');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === '--help') {
    console.log('node scripts/game-skills.mjs [--find text | --check | [--examples] (--changed | path ...)]');
    console.log('Search by symptom, check the guide, or pass changed paths.');
    console.log('증상이나 변경한 경로로 스킬을 찾고 안내를 점검합니다.');
    console.log('--examples shows source lines for exact paths. / 지정한 파일이 예제에 나오면 그 줄을 보여 줍니다.');
    console.log(index);
  } else if (args[0] === '--find') {
    const term = args.slice(1).join(' ').trim();
    if (!term) {
      console.error('Supply a search term. / 검색어를 입력하세요.');
      process.exitCode = 1;
    } else {
      const hits = findExamples(term);
      console.log(index);
      if (!hits.length) console.log('No matching skill line. Try a shorter phrase. / 일치하는 줄이 없습니다. 더 짧은 말로 검색하세요.');
      if (hits[0]?.matched) console.log('Related examples / 관련 예시');
      for (const hit of hits) console.log(hit.file + ':' + hit.line, hit.text);
    }
  } else if (args.length === 1 && args[0] === '--check') {
    reportCheck(true);
  } else {
    const details = args[0] === '--examples';
    if (details) args.shift();
    if (details && !args.length) {
      console.error('Supply paths or --changed. / 경로나 --changed를 입력하세요.');
      process.exit(1);
    }
    const byDiff = args.length === 1 && args[0] === '--changed';
    const files = byDiff ? changed() : args;
    const names = args.length ? suggest(files) : skills.map(([name]) => name);
    console.log([index, ...names.map(fileOf)].join('\n'));
    if (details) {
      const hits = pathExamples(files);
      if (!hits.length) console.log('No exact path in the examples. / 예제에 해당 경로가 없습니다.');
      for (const hit of hits) console.log(hit.file + ':' + hit.line, hit.text);
    }
    if (byDiff && needsGuideCheck(files)) reportCheck();
  }
}
