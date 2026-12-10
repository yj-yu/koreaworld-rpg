// 커밋된 git 충돌 표시(줄 맨 앞의 7개 '<' 또는 '>')가 텍스트,JSON 파일에 남아 있으면 실패한다.
// asset-sync는 main 푸시 전에, CI는 초반에 실행한다. 바이너리 파일은 git grep -I로 건너뛴다.
// 사용: node scripts/check-conflict-markers.mjs
import { execFileSync } from 'node:child_process';

const L = '<'.repeat(7), R = '>'.repeat(7);
let out = '';
try {
  out = execFileSync('git', ['grep', '-I', '-n', '-E', `^(${L}|${R})( |$)`], { encoding: 'utf8', maxBuffer: 64 << 20 });
} catch (e) {
  if (e.status !== 1) throw e; // 1 = 일치 없음
}
const hits = out.split('\n').filter(Boolean);
if (hits.length) {
  const files = [...new Set(hits.map(h => h.split(':')[0]))];
  console.error(`[FAIL] 커밋된 충돌 표시 ${hits.length}줄, 파일 ${files.length}개:\n  ` + files.slice(0, 40).join('\n  ') + (files.length > 40 ? `\n  ... 외 ${files.length - 40}개` : ''));
  process.exit(1);
}
console.log('[PASS] 충돌 표시 없음');
