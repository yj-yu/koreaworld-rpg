// Android Device Streaming or an explicitly selected local test device. No changes to the deployed game.
import { execFile, execFileSync } from 'node:child_process';
import { promisify, parseArgs } from 'node:util';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, delimiter } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { preview } from 'vite';
import { trackStorage } from './lib/gl-storage.mjs';
import { locations, measure, openScene } from './lib/render-probe.mjs';
import { gpuTimer, summarize } from './lib/render-samples.mjs';
import { evaluate, withReservation } from './lib/mobile-device.mjs';

const str = { type: 'string' }, flag = { type: 'boolean' };
const { values: args } = parseArgs({ options: {
  project: str, device: str, serial: str, seconds: str, scenes: str, rounds: str, caps: str, quality: str,
  minutes: str, out: str, smoke: flag, emulator: flag, local: flag, 'reuse-build': flag, projects: flag, models: flag, help: flag
} });
const project = args.project || process.env.ANDROID_STREAM_PROJECT;
const model = args.device || process.env.ANDROID_STREAM_DEVICE;
const sdk = process.env.ANDROID_HOME ||= process.env.ANDROID_SDK_ROOT ||
  join(homedir(), process.platform === 'darwin' ? 'Library/Android/sdk' : 'Android/Sdk');
process.env.PATH = [join(homedir(), '.local/bin'), join(sdk, 'platform-tools'), process.env.PATH].join(delimiter);
if (!process.env.JAVA_HOME && process.platform === 'darwin') {
  const jdk = '/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home';
  if (existsSync(join(jdk, 'bin/java'))) process.env.JAVA_HOME = jdk;
}
const exec = promisify(execFile);
const controller = new AbortController();
const { signal } = controller;
const run = async (cmd, argv, timeout = 60000, cleanup = false) => {
  const { stdout, stderr } = await exec(cmd, argv, { timeout, signal: cleanup ? undefined : signal, maxBuffer: 4e6 });
  return (stdout + (cmd === 'android' ? '\n' + stderr : '')).trim();
};
const remote = (...argv) => run('android', ['device', 'remote', ...argv, '--project=' + project],
  argv[0] === 'connect' ? 150000 : 45000, ['disconnect', 'remove', 'create', 'list'].includes(argv[0]));
const adb = (...argv) => run('adb', argv);
const devices = async () => (await adb('devices')).split('\n').flatMap(l => l.match(/^(\S+)\s+device$/)?.slice(1) || []);
const apkDir = 'apps/android/app/build/outputs/apk/debug';
const pkg = 'io.github.yjyu.koop.bench';
const quality = args.quality || 'low', seconds = Number(args.seconds ?? (args.smoke ? 3 : 8));
const rounds = Number(args.rounds ?? 1), minutes = Number(args.minutes ?? 8);
const scenes = args.scenes?.split(',') || (args.smoke ? ['gangnam'] : Object.keys(locations));
const caps = (args.caps || (args.smoke ? '30' : '30,60')).split(',').map(Number);
const out = args.out || 'out/mobile-benchmark/' + new Date().toISOString().replace(/[:.]/g, '-');
const report = { complete: false, date: new Date().toISOString(), quality, seconds, scenes, caps, rounds, runs: [] };

function save() {
  writeFileSync(join(out, 'runs.json'), JSON.stringify(report));
  const rows = report.runs.map(r => r.summary);
  if (rows.length) writeFileSync(join(out, 'summary.csv'),
    [Object.keys(rows[0]), ...rows.map(row => Object.values(row))].map(row => row.join(',')).join('\n') + '\n');
}

async function bench(serial, port) {
  const phone = (...argv) => adb('-s', serial, ...argv);
  const shell = (...argv) => phone('shell', ...argv);
  const simulated = serial.startsWith('emulator-') || await shell('getprop', 'ro.kernel.qemu') === '1' ||
    await shell('getprop', 'ro.boot.qemu') === '1';
  if (simulated !== !!args.emulator) throw Error('Use --emulator only for emulator plumbing tests');
  report.kind = simulated ? 'emulator' : args.serial ? 'connected' : 'google';
  report.device = await shell('getprop', 'ro.product.model');
  report.api = await shell('getprop', 'ro.build.version.sdk');
  if (!args.serial && report.api !== model.split('/')[1]) throw Error('Unexpected Android API level');
  if ((await shell('pm', 'list', 'packages', pkg)).split('\n').includes('package:' + pkg))
    throw Error('Benchmark package already installed. Refusing to replace it.');
  console.log(report.kind, report.device, 'API', report.api);
  let reverse, forward, installed = false;
  try {
    // Google Device Streaming does not support reverse port forwarding.
    if (port) {
      reverse = await phone('reverse', 'tcp:0', 'tcp:' + port);
      if (!/^\d+$/.test(reverse)) throw Error('ADB reverse failed');
    }
    const install = await phone('install', '-t', apkDir + '/app-debug.apk');
    if (!install.includes('Success')) throw Error(install);
    installed = true;
    const base = reverse ? 'http://127.0.0.1:' + reverse + '/' : 'https://yj-yu.github.io/koreaworld-rpg/';
    report.source = reverse ? 'local build' : base;
    const url = base + '?source=app&server=off&lang=ko&sw=0&gl=1&season=summer&lat=37.4985&lon=127.0274';
    await shell('am', 'start', '-W', '-n', pkg + '/io.github.yjyu.koop.MainActivity', '-e', 'url', "'" + url + "'");
    const pid = await shell('pidof', pkg);
    if (!/^\d+$/.test(pid)) throw Error('Missing benchmark process');
    forward = await phone('forward', 'tcp:0', 'localabstract:webview_devtools_remote_' + pid);
    if (!/^\d+$/.test(forward)) throw Error('ADB forward failed');
    const page = (expr, ms = 90000) => evaluate(forward, expr, AbortSignal.any([signal, AbortSignal.timeout(ms)]));
    async function until(expr, stage) {
      let last;
      for (let i = 0; i < 150; i++) {
        signal.throwIfAborted();
        try { if (await page(expr, 5000)) return; } catch (e) { last = e.message; }
        await wait(800, undefined, { signal });
      }
      throw Error('Timed out at ' + stage + ': ' + last);
    }
    await until('location.href === "file:///android_asset/packs.html" && document.readyState==="complete" && !!document.getElementById("play")', 'app');
    const preload = `
      if (window === top && location.href.startsWith(${JSON.stringify(base)})) {
        (${trackStorage})();
        localStorage.setItem('seoulworld.ui.v1', JSON.stringify({q:'${quality}',guide:1}));
        Math.random = (s => () => (s = s * 16807 % 2147483647) / 2147483647)(42);
        const error = console.error;
        console.error = (...a) => {
          if (a[1]?.stack && !window.__benchError) window.__benchError = a[1].stack.slice(0, 1000);
          error.apply(console, a);
        };
      }`;
    const start = Date.now();
    await evaluate(forward, 'setTimeout(()=>koopFiles.call("play",""), 50); true',
      AbortSignal.any([signal, AbortSignal.timeout(90000)]), preload);
    await until('window.__game && document.getElementById("start")?.style.display==="block"', 'start');
    report.startButtonMs = Date.now() - start;
    console.log('Starting the game');
    await page('document.getElementById("start").click()');
    await until('window.__game?.worldFrames > 10 && getComputedStyle(document.querySelector("#loading")).display==="none"', 'world');
    report.worldReadyMs = Date.now() - start;
    report.browser = await page(`(() => {
      document.getElementById('uc-skip')?.click();
      if (window.__koopApp !== 'android' || !window.__game.mobile?.enabled) throw Error('Mobile mode missing');
      if (!!window.__koopLite !== ${quality === 'lite'} || (window.__koopLite && !window.__koopLite.plain))
        throw Error('Requested graphics preset did not load');
      window.createTimer = ${gpuTimer};
      window.benchOpen = ${openScene};
      window.benchMeasure = ${measure};
      return { build:localStorage.getItem('koop.build'), ua:navigator.userAgent, viewport:[innerWidth,innerHeight], dpr:devicePixelRatio, defaultCap:window.__game.st.fpsCap };
    })()`);
    console.log(report.browser);
    for (let round = 1; round <= rounds; round++) for (const live of scenes) for (const cap of (round % 2 ? caps : caps.toReversed())) {
      console.log('Preparing', live, cap);
      const info = await page('benchOpen(' + JSON.stringify({ location: locations[live], quality, cap, emulator: simulated }) + ')');
      const spec = { mobile: true, name: live, live };
      const sample = await page('benchMeasure(' + JSON.stringify({ spec, quality, size: info.size, seconds, warm: 2 }) + ')', (seconds + 130) * 1000);
      const actual = await page('window.__game.st.fpsCap');
      if (actual !== cap) throw Error('Frame limit changed during measurement');
      const summary = { kind: report.kind, scene: live, round, cap, quality, width: sample.width, height: sample.height,
        ...summarize(sample.frames), storageMiB: (sample.buffers + sample.textures) / 1048576 };
      for (const k in summary) if (typeof summary[k] === 'number') summary[k] = +summary[k].toFixed(3);
      report.runs.push({ ...info, ...sample, summary });
      save();
      console.log(live, cap, summary.fps, 'FPS, p95', summary.p95, 'ms, GPU', summary.gpu50 ?? 'unavailable');
    }
  } catch (error) {
    if (forward && !signal.aborted) {
      const trace = await evaluate(forward, 'window.__benchError', AbortSignal.timeout(3000)).catch(() => null);
      if (trace) console.error(trace);
    }
    throw error;
  } finally {
    const clean = (...argv) => run('adb', ['-s', serial, ...argv], 20000, true).catch(e => console.warn(e.message));
    if (forward) await clean('forward', '--remove', 'tcp:' + forward);
    if (reverse) await clean('reverse', '--remove', 'tcp:' + reverse);
    if (installed) await clean('uninstall', pkg);
  }
}

async function main() {
  if (args.help || (!args.serial && !args.projects && !args.models && (!project || !model))) {
    console.log(`npm run bench:mobile -- --projects
npm run bench:mobile -- --project ID --models
npm run bench:mobile -- --project ID --device CODENAME/API [--smoke] [--minutes 8]
npm run bench:mobile -- --serial SERIAL [--emulator] [--local] [--scenes gangnam,highway] [--caps 30,60,0] [--quality lite|low|med|high]
Remote reservations use Google device minutes. Check quota before starting.`);
    if (!args.help) process.exitCode = 1;
    return;
  }
  if (args.projects) return console.log(await run('android', ['device', 'remote', 'projects', '--all']));
  if (args.models && !project) throw Error('--models requires --project ID');
  if (args.models) return console.log(await remote('models'));
  if ((args.local && !args.serial) || (args['reuse-build'] && !args.local) || !args.serial && (!project || !/^[\w.-]+\/\d+$/.test(model) || args.emulator) ||
      args.serial && (args.device || args.project) || !['lite', 'low', 'med', 'high'].includes(quality) ||
      scenes.some(k => !Object.hasOwn(locations, k)) || !/^(30|60|0)(,(30|60|0))*$/.test(args.caps ?? '30') ||
      !(seconds >= 2 && seconds <= 120 && minutes >= 1 && minutes <= 30) || !Number.isInteger(rounds) || rounds < 1 || rounds > 20)
    throw Error('Invalid options. See --help');
  if (existsSync(out)) throw Error('Use a fresh output directory');
  if (args.serial && !(await devices()).includes(args.serial)) throw Error('Device not connected');
  if (args.local && !args['reuse-build']) {
    for (const task of ['shaders', 'build']) execFileSync('npm', ['run', task], { stdio: 'inherit' });
  }
  execFileSync(process.env.GRADLE || 'gradle', ['-p', 'apps/android', '-PmobileBench', 'assembleDebug'], { stdio: 'inherit' });
  if (JSON.parse(readFileSync(apkDir + '/output-metadata.json')).applicationId !== pkg)
    throw Error('Not the isolated benchmark APK');
  if (!args.serial) report.requestedModel = model;
  report.runnerCommit = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  mkdirSync(out, { recursive: true });
  if (args.local && !existsSync('dist/index.html')) throw Error('Missing dist/index.html');
  const server = args.local && await preview({ configFile: false, logLevel: 'error', preview: { host: '127.0.0.1', port: 0 } });
  const use = serial => bench(serial, server && server.httpServer.address().port);
  const timer = setTimeout(() => controller.abort(Error('Device time limit reached')), minutes * 60000);
  for (const event of ['SIGINT', 'SIGTERM']) process.on(event, () => controller.abort(Error('Interrupted')));
  try {
    if (args.serial) await use(args.serial);
    else await withReservation({ remote, devices, model, use, signal });
    signal.throwIfAborted();
    report.complete = true;
  } catch (error) {
    report.failure = signal.aborted ? signal.reason.message : error.message;
    throw error;
  } finally {
    clearTimeout(timer);
    if (server) await server.close();
    save();
    console.log('Results:', out);
  }
}
main().catch(e => { if (e.stdout) console.error(e.stdout.trim().slice(0, 900)); console.error(e.stack); process.exitCode = 1; });
