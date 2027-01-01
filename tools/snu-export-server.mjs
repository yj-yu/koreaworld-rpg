// gwanak-rpg 폴더를 그대로 서빙하고, 페이지가 POST /save?name=파일 로 보낸 내용을 raw/snu/에 저장한다
// 사용: node tools/snu-export-server.mjs <gwanak-rpg 경로>   → http://localhost:5288/index.html
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'); // city 폴더, 어디서 실행해도 같은 곳에 저장
const ROOT = path.resolve(process.argv[2]); const OUT = path.join(HERE, 'raw/snu'); fs.mkdirSync(OUT, { recursive: true });
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json' };
http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (req.method === 'POST' && u.pathname === '/save') {
    const name = path.basename(u.searchParams.get('name') || 'out.bin'); const chunks = [];
    req.on('data', c => chunks.push(c)); req.on('end', () => { fs.writeFileSync(path.join(OUT, name), Buffer.concat(chunks)); res.writeHead(200, { 'Access-Control-Allow-Origin': '*' }); res.end('ok ' + name); console.log('saved', name); });
    return;
  }
  // three r160 예제 모듈을 페이지의 전역 THREE(r160)에 붙여 쓰기
  if (u.pathname.startsWith('/__x/')) {
    const f = path.resolve(HERE, 'raw/three160/node_modules/three/examples/jsm', u.pathname.slice(5));
    let src = fs.readFileSync(f, 'utf8').replace(/from 'three'/g, "from '/__three.js'");
    res.writeHead(200, { 'Content-Type': 'text/javascript' }); return res.end(src);
  }
  if (u.pathname === '/__three.js') {
    const names = new Set();
    for (const f of ['exporters/GLTFExporter.js', 'utils/TextureUtils.js']) {
      const src = fs.readFileSync(path.resolve(HERE, 'raw/three160/node_modules/three/examples/jsm', f), 'utf8');
      const m = src.match(/import\s*{([^}]*)}\s*from 'three'/); if (m) m[1].split(',').map(x => x.trim()).filter(Boolean).forEach(n => names.add(n));
    }
    res.writeHead(200, { 'Content-Type': 'text/javascript' });
    return res.end('const T = window.THREE;\n' + [...names].map(n => `export const ${n} = T.${n};`).join('\n'));
  }
  let f = path.join(ROOT, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('nf'); }
  res.writeHead(200, { 'Content-Type': T[path.extname(f).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(res);
}).listen(5288, () => console.log('serving', ROOT, 'on 5288'));
