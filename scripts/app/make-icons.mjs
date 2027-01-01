// 앱 아이콘과 스토어 그림 만들기 (PWA, 안드로이드, 맥/PC). 원본은 아래 SVG 하나, 결과 PNG는 저장소에 둔다.
// 사용: node scripts/app/make-icons.mjs
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const R = '#CD2E3A', B = '#0047A0';
// 로딩 화면(index.html #ld-tg)과 같은 태극, 반지름 50
const TG = `<circle r="50" fill="${R}"/><path d="M0-50A25 25 0 0 0 0 0A25 25 0 0 1 0 50A50 50 0 0 1 0-50Z" fill="${B}"/>`;
// 태극(국기 방향, 위 빨강 아래 파랑) 위에 KO-OP 글자. pad는 maskable 안전 영역용 여백 비율
const icon = (pad = 0, round = true) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16213a"/><stop offset="1" stop-color="#070a12"/></linearGradient></defs>
<rect width="1024" height="1024" rx="${round ? 224 : 0}" fill="url(#g)"/>
<g transform="translate(512 ${430 + pad * 40}) scale(${1 - pad})">
<g transform="scale(5) rotate(-56.31)">${TG}</g>
<circle r="250" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width="16"/>
</g>
<text x="512" y="${860 - pad * 120}" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="${170 * (1 - pad)}" fill="#fff" letter-spacing="6">KO-OP</text>
</svg>`;

const feature = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 500" width="1024" height="500">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#16213a"/><stop offset="1" stop-color="#070a12"/></linearGradient></defs>
<rect width="1024" height="500" fill="url(#g)"/>
<g transform="translate(230 250)"><g transform="scale(3) rotate(-56.31)">${TG}</g><circle r="150" fill="none" stroke="#fff" stroke-width="10"/></g>
<text x="440" y="250" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="120" fill="#fff">KO-OP</text>
<text x="444" y="320" font-family="Arial, sans-serif" font-size="34" fill="#c7d2e6">Open-data 3D open world of Korea</text>
</svg>`;

const out = [
  ['public/icons/icon-192.png', icon(), 192],
  ['public/icons/icon-512.png', icon(), 512],
  ['public/icons/maskable-512.png', icon(0.22, false), 512],
  ['public/icons/apple-touch-icon.png', icon(0, false), 180],
  ['apps/desktop/build/icon.png', icon(0.06), 1024],
  ['apps/store/play-icon-512.png', icon(0, false), 512],
  ...[['mdpi', 48], ['hdpi', 72], ['xhdpi', 96], ['xxhdpi', 144], ['xxxhdpi', 192]].map(([d, s]) => [`apps/android/app/src/main/res/mipmap-${d}/ic_launcher.png`, icon(0.1, false), s]),
];
let pw; try { pw = await import('playwright'); } catch { pw = createRequire(import.meta.url)(execSync('npm root -g').toString().trim() + '/playwright'); }
const b = await pw.chromium.launch();
const p = await b.newPage();
for (const [f, svg, s] of out) {
  mkdirSync(dirname(f), { recursive: true });
  await p.setViewportSize({ width: s, height: s });
  await p.setContent(`<style>*{margin:0}svg{width:${s}px;height:${s}px;display:block}</style>${svg}`);
  await p.screenshot({ path: f, omitBackground: true });
}
await p.setViewportSize({ width: 1024, height: 500 });
mkdirSync('apps/store', { recursive: true });
await p.setContent(`<style>*{margin:0}</style>${feature}`);
await p.screenshot({ path: 'apps/store/play-feature-1024x500.png' });
await b.close();
console.log('icons', out.length + 1);
