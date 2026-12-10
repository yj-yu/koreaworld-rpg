// 문장부호 검사(tests/community-oss.mjs 5번)와 자동 교정(scripts/strip-middle-dot.mjs)이 함께 보는 텍스트 파일 범위.
export const TEXT_EXTS = new Set(['.html', '.js', '.mjs', '.cjs', '.json', '.md', '.yml', '.yaml', '.css', '.txt', '.py', '.ps1', '.sh', '.svg']);
export const SKIP_DIRS = new Set(['.git', 'node_modules', 'dist']);
