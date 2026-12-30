import { spawnSync } from 'node:child_process';

// 문장부호 검사(tests/community-oss.mjs 5번)와 자동 교정(scripts/strip-middle-dot.mjs)이 함께 보는 텍스트 파일 범위.
export const TEXT_EXTS = new Set(['.html', '.js', '.mjs', '.cjs', '.json', '.md', '.yml', '.yaml', '.css', '.txt', '.py', '.ps1', '.sh', '.svg']);
export const SKIP_DIRS = new Set(['.git', 'node_modules', 'dist']);

// External data downloads are local inputs. Never rewrite provider documents
// with the source punctuation fixer. Check every tracked or unignored file,
// including files force-added under raw/. In an export without Git, scan all.
export function ignoredRawInputs(root) {
  const git = args => spawnSync('git', args, { cwd: root, encoding: 'utf8', windowsHide: true });
  if (git(['check-ignore', '--quiet', '--', 'raw/']).status !== 0) return false;
  const files = git(['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', 'raw/']);
  return files.status === 0 && files.stdout === '';
}

export function sourceDirectory(root, parent, name) {
  if (SKIP_DIRS.has(name)) return false;
  return !(parent === root && name === 'raw' && ignoredRawInputs(root));
}
