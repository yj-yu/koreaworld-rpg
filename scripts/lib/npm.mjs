import path from 'node:path';

// How to start npm with spawn. On Windows npm is a .cmd file, which Node does not start without a shell, so its script is
// started with this Node instead: const [bin, first] = npm; spawn(bin, [...first, 'run', name]).
export const npm = process.platform !== 'win32' ? ['npm', []]
  : [process.execPath, [process.env.npm_execpath || path.join(path.dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js')]];
