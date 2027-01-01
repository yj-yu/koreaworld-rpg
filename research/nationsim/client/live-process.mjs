// Local integration tests own only the processes they launch. Python on
// Windows cannot receive a catchable SIGTERM from child_process.kill().
import { spawn } from 'node:child_process';
import { python } from '../../../scripts/lib/python.mjs';

export const PY = process.env.NSIM_PY || python;
const children = new Set();

export function killAll() {
  for (const p of children) if (p.exitCode === null && p.signalCode === null) {
    try { p.kill('SIGKILL'); } catch { /* already gone */ }
  }
}
process.on('exit', killAll);

export function run(args, ready, cmd = PY, timeoutMs = 60000, cwd = undefined) {
  const pipe = process.platform === 'win32' && cmd === PY;
  const p = spawn(cmd, pipe ? [...args, '--stop-on-stdin-close'] : args, {
    env: { ...process.env, PYTHONUNBUFFERED: '1', PYTHONUTF8: '1', PYTHONDONTWRITEBYTECODE: '1' },
    stdio: [pipe ? 'pipe' : 'ignore', 'pipe', 'pipe'],
    windowsHide: true, cwd,
  });
  children.add(p);
  const pattern = typeof ready === 'string' ? new RegExp(ready + ' ws://[\\d.]+:(\\d+)\\s') : ready;
  return new Promise((resolve, reject) => {
    let log = '', listening = false;
    const timer = setTimeout(() => {
      reject(new Error(`${args[0]} not ready:\n${log}`));
      p.kill('SIGKILL');
    }, timeoutMs);
    const onData = chunk => {
      log = (log + chunk).slice(-8192);
      const m = !listening && log.match(pattern);
      if (m) {
        clearTimeout(timer);
        listening = true;
        resolve({ p, port: Number(m[1]) });
      }
    };
    for (const stream of [p.stdout, p.stderr]) stream.setEncoding('utf8').on('data', onData);
    p.once('error', err => { clearTimeout(timer); reject(err); });
    p.once('close', (code, signal) => {
      clearTimeout(timer);
      children.delete(p);
      if (!listening) reject(new Error(`${args[0]} exited ${signal ?? code}:\n${log}`));
    });
  });
}

export function runBackbone(args, cwd) {
  return run(args, /nationsim backbone listening http:\/\/127\.0\.0\.1:(\d+) ws:\/\/127\.0\.0\.1:(\d+)/, PY, 15000, cwd);
}

export async function stop(p, timeoutMs = 15000) {
  if (p.exitCode !== null || p.signalCode !== null) throw Error('Service exited before shutdown');
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('Service did not stop in time'));
      p.kill('SIGKILL');
    }, timeoutMs);
    p.once('close', () => { clearTimeout(timer); resolve(); });
    if (p.stdin) p.stdin.end();
    else p.kill('SIGTERM');
  });
}
