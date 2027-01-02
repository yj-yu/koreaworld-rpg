import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { execFileSync } from 'node:child_process';
const root = new URL('../', import.meta.url).pathname;
const server = spawn('python3', ['-m', 'http.server', '4174', '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
try {
  await new Promise(resolve => setTimeout(resolve, 400));
  const html = execFileSync('chromium', ['--headless', '--no-sandbox', '--disable-gpu', '--dump-dom', 'http://127.0.0.1:4174/tests/field-shipment-plan-sync.html'], { encoding: 'utf8', timeout: 30000 });
  const match = html.match(/<main id="result">([\\s\\S]*?)<\\/main>/);
  assert.ok(match, 'browser result marker missing');
  const data = JSON.parse(match[1]);
  assert.equal(data.ok, true, data.error || 'browser flow failed');
  assert.equal(data.cash, 54000);
  assert.equal(data.marketId, 'm-15');
  assert.equal(data.status, 'settled');
  console.log('field-shipment-plan-sync-ui: ok', JSON.stringify(data));
} finally { server.kill('SIGTERM'); }
