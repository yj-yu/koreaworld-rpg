#!/usr/bin/env node
// 한국 로컬 PC 원클릭 공공데이터 수집 & GitHub 자동 동기화 스크립트
// (해외 클라우드 VM에서 IP 차단된 브이월드 API 및 서울 열린데이터광장 8088 포트 데이터를 내 PC에서 한 번에 받아 반영)
//
// 사용법 (내 컴퓨터 터미널에서 아래 1줄 실행):
//   VWORLD_API_KEY="키" SEOUL_OPEN_API_KEY="키" DATA_GO_KR_API_KEY="키" node scripts/harvest-kr-local.mjs --push

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';

const AUTO_PUSH = process.argv.includes('--push');

function run(cmd, args, env = process.env) {
  console.log(`\n▶ 실행: ${cmd} ${args.join(' ')}`);
  const r = spawnSync(cmd, args, { stdio: 'inherit', env });
  if (r.status !== 0) {
    console.warn(`⚠️ ${args[0]} 종료 코드 ${r.status} (건너뛰고 다음 단계 진행)`);
    return false;
  }
  return true;
}

console.log('=== Seoul World RPG 한국 로컬 공공데이터 원클릭 수집기 ===');

if (process.env.VWORLD_API_KEY && fs.existsSync('scripts/fetch-vworld.mjs')) {
  run('node', ['scripts/fetch-vworld.mjs']);
} else {
  console.log('ℹ️ VWORLD_API_KEY 미설정 — 브이월드 API 수집 생략');
}

if (process.env.SEOUL_OPEN_API_KEY && fs.existsSync('scripts/fetch-seoul-open.mjs')) {
  run('node', ['scripts/fetch-seoul-open.mjs']);
} else {
  console.log('ℹ️ SEOUL_OPEN_API_KEY 미설정 — 서울 열린데이터광장 수집 생략');
}

if (process.env.DATA_GO_KR_API_KEY && fs.existsSync('scripts/fetch-shops.mjs')) {
  run('node', ['scripts/fetch-shops.mjs']);
} else {
  console.log('ℹ️ DATA_GO_KR_API_KEY 미설정 — 소상공인 상가 수집 생략');
}

if (AUTO_PUSH) {
  console.log('\n▶ 최신 main 리베이스 및 수집 결과 검증...');
  run('git', ['pull', '--rebase', 'origin', 'main']);
  if (fs.existsSync('scripts/build-chunks.mjs')) run('node', ['scripts/build-chunks.mjs']);
  run('npm', ['run', 'build']);
  console.log('\n✅ 로컬 빌드 완료! 변경된 공개 가공 산출물(public/chunks 등)만 확인 후 git push 하세요 (API 키/.env 커밋 절대 금지).');
}
