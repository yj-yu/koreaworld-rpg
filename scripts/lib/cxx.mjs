// Compiles the small C++ checks of the PC client. Everywhere but on Windows this is c++, or CXX. A Windows PC with Visual Studio
// has no c++ and its compiler is on no PATH, so it is found as the Unreal build finds it, and the few flags in use are put in its words.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/** The words of the Microsoft compiler for these arguments. scratch: where the object file goes */
export function toMsvc(args, scratch) {
  const out = ['/nologo', '/utf-8', '/EHsc', '/W3', '/D_CRT_SECURE_NO_WARNINGS', `/Fo${scratch}\\`];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-o') out.push('/Fe' + args[++i]);
    else if (a.startsWith('-std=')) out.push('/std:' + a.slice(5));
    else if (/^-O[1-3]$/.test(a)) out.push('/O2');
    else if (/^-W/.test(a)) continue; // other compilers check the warnings
    else if (a.startsWith('-')) throw new Error(`Visual Studio has no ${a}. Set CXX to a Clang or GCC.`);
    else out.push(a);
  }
  return out;
}

let studio;
/** The environment in which cl.exe runs, or null without Visual Studio */
function visualStudio() {
  if (studio !== undefined) return studio;
  const home = join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Microsoft Visual Studio', 'Installer'), where = join(home, 'vswhere.exe');
  if (!existsSync(where)) return studio = null;
  const root = execFileSync(where, ['-latest', '-products', '*', '-requires', 'Microsoft.VisualStudio.Component.VC.Tools.x86.x64', '-property', 'installationPath', '-utf8'], { encoding: 'utf8' }).trim().split(/\r?\n/)[0];
  const setup = root && join(root, 'VC', 'Auxiliary', 'Build', 'vcvars64.bat');
  if (!setup || !existsSync(setup)) return studio = null;
  const env = { ...process.env }, path = Object.keys(env).find(k => k.toLowerCase() === 'path') || 'Path';
  env[path] = `${home};${env[path] || ''}`; // vcvars64.bat looks for vswhere there
  const text = execFileSync('cmd.exe', ['/d', '/s', '/c', `"chcp 65001 >nul & call "${setup}" >nul && set"`], { env, encoding: 'utf8', windowsVerbatimArguments: true });
  const found = {};
  for (const line of text.split(/\r?\n/)) { const i = line.indexOf('=', 1); if (i > 0) found[line.slice(0, i)] = line.slice(i + 1); }
  return studio = found;
}

const has = name => { try { execFileSync('where.exe', [name], { stdio: 'ignore' }); return true; } catch { return false; } };

/** args: as for GCC and Clang, among them -o */
export function compile(args, options = {}) {
  if (process.env.CXX || process.platform !== 'win32' || has('c++')) return execFileSync(process.env.CXX || 'c++', args, options);
  const env = visualStudio();
  if (!env) throw new Error('No C++ compiler. Install the C++ tools of Visual Studio 2022 or set CXX.');
  const scratch = mkdtempSync(join(tmpdir(), 'koop-cl-'));
  try {
    const path = Object.keys(env).find(k => k.toLowerCase() === 'path');
    const cl = env[path].split(';').map(d => join(d, 'cl.exe')).find(existsSync);
    // cl prints the name of each file. Show what it says only when it fails.
    return execFileSync(cl, toMsvc(args, scratch), { ...options, env, stdio: 'pipe' });
  } catch (e) {
    if (e.stdout) e.message += '\n' + e.stdout.toString('utf8');
    throw e;
  } finally { rmSync(scratch, { recursive: true, force: true }); }
}
