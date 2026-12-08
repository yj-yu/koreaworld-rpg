#!/usr/bin/env node
/**
 * scripts/audit-streetview.mjs — Headless Day/Sunset/Night Visual Audit Runner
 *
 * Usage:
 *   node scripts/audit-streetview.mjs [--out=/tmp/seoulworld-audit] [--district=종로구,중구]
 *                                     [--only=gwanghwamun,ddp] [--tods=0,2] [--width=1280] [--height=720] [--hud]
 *
 * TOD indices (src/environment.js): 0=noon, 1=sunset, 2=night, 3=morning
 * Screenshots are ALWAYS written to an external directory (default /tmp/seoulworld-audit), never inside the repo.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const DIST = path.resolve('dist');
const TOD_NAMES = ['noon', 'sunset', 'night', 'morning'];

export const VIEWPOINTS = [
  {
    id: 'gwanghwamun',
    district: '종로구',
    name: '광화문·경복궁',
    lat: 37.57505,
    lon: 126.97690,
    bearing: 0,
    eyeH: 2.2,
    pitch: 6,
    fov: 58,
    snap: 0,
  },
  {
    id: 'cheongwadae',
    district: '종로구',
    name: '청와대 본관',
    lat: 37.58565,
    lon: 126.97480,
    bearing: 0,
    eyeH: 2.5,
    pitch: 6,
    fov: 60,
    snap: 0,
  },
  {
    id: 'city-hall',
    district: '중구',
    name: '서울시청·서울도서관',
    lat: 37.56547,
    lon: 126.97790,
    bearing: 0,
    eyeH: 2.2,
    pitch: 16,
    fov: 62,
    snap: 0,
  },
  {
    id: 'ddp',
    district: '중구',
    name: '동대문디자인플라자(DDP)',
    lat: 37.56595,
    lon: 127.00802,
    bearing: 60,
    eyeH: 2.5,
    pitch: 8,
    fov: 65,
    snap: 0,
  },
  {
    id: 'coex',
    district: '강남구',
    name: '코엑스·트레이드타워',
    lat: 37.51180,
    lon: 127.06210,
    bearing: 231,
    eyeH: 2.5,
    pitch: 22,
    fov: 65,
    snap: 20,
  },
  {
    id: 'namsan-tower',
    district: '용산구',
    name: '남산서울타워',
    // 기존 시점은 임도 중심선에서 61m 벗어나 원뿔 수관 밑면을 올려다봤다.
    lat: 37.549845,
    lon: 126.987631,
    bearing: 18,
    eyeH: 2.5,
    pitch: 28,
    fov: 70,
    snap: 0,
  },
  {
    id: 'seoul-station',
    district: '용산구',
    name: '서울역·문화역284',
    lat: 37.55530,
    lon: 126.97210,
    bearing: 270,
    eyeH: 2.2,
    pitch: 8,
    fov: 60,
    snap: 0,
  },
  // SENTINEL-14a: down-angled fixed views for foreground surface comparisons.
  ...[
    ['nowon-estate', '노원구', '하계동 단지', 37.63882, 127.06522, 95],
    ['gangseo-estate', '강서구', '마곡동 단지', 37.56272, 126.82875, 105],
    ['songpa-estate', '송파구', '문정동 단지', 37.48727, 127.12895, 120],
  ].map(([id, district, name, lat, lon, bearing]) =>
    ({ id, district, name, lat, lon, bearing, eyeH: 15, pitch: -34, fov: 62, snap: 0 })),
  {
    id: 'teheran-ro',
    district: '강남구',
    name: '테헤란로 (역삼·선릉)',
    lat: 37.5015,
    lon: 127.0396,
    bearing: 68,
    eyeH: 1.65,
    pitch: 8,
    fov: 50,
    snap: 15,
  },
  {
    id: 'yeouido',
    district: '영등포구',
    name: '여의도 금융가 (여의대로)',
    lat: 37.5218,
    lon: 126.9242,
    bearing: 28,
    eyeH: 2.2,
    pitch: 14,
    fov: 60,
    snap: 15,
  },
  {
    id: 'teheran-ro-skyline',
    district: '강남구',
    name: '테헤란로 스카이라인·옥상 조망',
    lat: 37.5015,
    lon: 127.0396,
    bearing: 68,
    eyeH: 135,
    pitch: -28,
    fov: 58,
    snap: 0,
  },
  {
    id: 'roundabout',
    district: '광진구',
    name: '구의·아차산 회전교차로',
    lat: 37.54725,
    lon: 127.09755,
    bearing: 90,
    eyeH: 1.65,
    pitch: 2,
    fov: 50,
    snap: 0,
  },
  // T20 9차: 서남·서북·동북·동남부 잔여 8개 구 (역/광장 중심 좌표는 공개 지도 기준, snap=도로 스냅 반경 m)
  ...[
    ['magoknaru', '강서구', '마곡나루역', 37.56700, 126.82720, 90, 2.2, 6, 62, 15],
    ['botanic-park', '강서구', '서울식물원', 37.56950, 126.83500, 0, 2.2, 6, 62, 0],
    ['sindorim', '구로구', '신도림역', 37.50880, 126.89130, 0, 2.2, 8, 62, 15],
    ['gocheok-dome', '구로구', '고척스카이돔', 37.49600, 126.86710, 0, 2.2, 12, 62, 15],
    ['botanic-greenhouse', '강서구', '서울식물원 온실(호수원 남측)', 37.56815, 126.83500, 0, 2.2, 12, 62, 0],
    ['botanic-greenhouse-interior-east', '강서구', '서울식물원 온실 내부 동측(SENTINEL-14d 바닥 돌출 검수)', 37.569385, 126.834900, 90, 3.0, -8, 62, 0],
    ['botanic-greenhouse-roof', '강서구', '서울식물원 온실 오목 지붕(식물문화센터 북측 상공)', 37.57035, 126.83575, 210, 75, -32, 62, 0],
    ['peace-gate', '송파구', '올림픽공원 세계평화의문(평화의광장 동측)', 37.51844, 127.11583, 250, 2.2, 10, 62, 0],
    ['dream-forest-tower', '강북구', '북서울꿈의숲 전망대(동측 잔디 진입로)', 37.62050, 127.03990, 250, 2.2, 14, 62, 0],
    ['dream-forest-tower-air', '강북구', '북서울꿈의숲 전망대 캔틸레버·경사 엘리베이터(북서 상공)', 37.62120, 127.03720, 140, 55, -14, 62, 0],
    ['peace-gate-flame', '송파구', '세계평화의문 성화대(서측 진입축)', 37.51815, 127.11482, 70, 2.2, 8, 62, 0],
    ['gasan-digital', '금천구', '가산디지털단지역', 37.48150, 126.88270, 180, 2.2, 8, 62, 15],
    ['geumcheon-office', '금천구', '금천구청역', 37.45570, 126.89440, 0, 2.2, 6, 62, 15],
    ['omokgyo', '양천구', '오목교역·목동', 37.52430, 126.87500, 0, 2.2, 10, 62, 15],
    ['mokdong-stadium', '양천구', '목동운동장', 37.52900, 126.88140, 0, 2.2, 8, 62, 15],
    ['yeonsinnae', '은평구', '연신내역', 37.61900, 126.92100, 0, 2.2, 6, 62, 15],
    ['eunpyeong-hanok', '은평구', '은평한옥마을·북한산', 37.64250, 126.93300, 0, 2.5, 10, 65, 0],
    ['suyu', '강북구', '수유역', 37.63800, 127.02570, 0, 2.2, 6, 62, 15],
    ['dream-forest', '강북구', '북서울꿈의숲', 37.62060, 127.04080, 0, 2.2, 6, 62, 0],
    ['changdong', '도봉구', '창동역', 37.65310, 127.04770, 0, 2.2, 6, 62, 15],
    ['dobongsan', '도봉구', '도봉산역·도봉산', 37.68950, 127.04580, 315, 2.5, 12, 65, 15],
    ['cheonho', '강동구', '천호역', 37.53860, 127.12360, 0, 2.2, 6, 62, 15],
    ['amsa-site', '강동구', '암사동 선사유적지', 37.56080, 127.13020, 0, 2.2, 6, 62, 0],
  ].map(([id, district, name, lat, lon, bearing, eyeH, pitch, fov, snap]) =>
    ({ id, district, name, lat, lon, bearing, eyeH, pitch, fov, snap })),
  {
    id: 'gangseo-botanic',
    district: '강서구',
    name: '서울식물원·마곡나루',
    lat: 37.56950,
    lon: 126.83500,
    bearing: 180,
    eyeH: 4.0,
    pitch: -5,
    fov: 68,
    snap: 0,
  },
  {
    id: 'guro-gdigital',
    district: '구로구',
    name: '구로디지털단지·도림천',
    lat: 37.48530,
    lon: 126.90160,
    bearing: 315,
    eyeH: 2.5,
    pitch: 6,
    fov: 65,
    snap: 20,
  },
  {
    id: 'geumcheon-anyang',
    district: '금천구',
    name: '안양천·가산디지털단지',
    lat: 37.47950,
    lon: 126.87500,
    bearing: 0,
    eyeH: 6.0,
    pitch: -10,
    fov: 68,
    snap: 0,
  },
  {
    id: 'yangcheon-lake',
    district: '양천구',
    name: '서서울호수공원',
    lat: 37.52760,
    lon: 126.83050,
    bearing: 90,
    eyeH: 5.0,
    pitch: -8,
    fov: 68,
    snap: 0,
  },
  {
    id: 'eunpyeong-hanok-east',
    district: '은평구',
    name: '은평한옥마을·북한산',
    lat: 37.64120,
    lon: 126.93830,
    bearing: 90,
    eyeH: 3.0,
    pitch: 10,
    fov: 65,
    snap: 15,
  },
  {
    id: 'gangbuk-dream',
    district: '강북구',
    name: '북서울꿈의숲',
    lat: 37.62050,
    lon: 127.04100,
    bearing: 300,
    eyeH: 6.0,
    pitch: -4,
    fov: 68,
    snap: 0,
  },
  {
    id: 'dobong-changdong',
    district: '도봉구',
    name: '창동역',
    lat: 37.65320,
    lon: 127.04770,
    bearing: 270,
    eyeH: 2.5,
    pitch: 8,
    fov: 65,
    snap: 20,
  },
  {
    id: 'gangdong-river',
    district: '강동구',
    name: '천호대교·광진교 한강',
    lat: 37.54250,
    lon: 127.11450,
    bearing: 320,
    eyeH: 14.0,
    pitch: -10,
    fov: 68,
    snap: 0,
  },
];

function parseArgs(argv) {
  const opts = {
    out: '/tmp/seoulworld-audit',
    districts: null,
    only: null,
    shots: null,
    tods: [0, 2],
    width: 1280,
    height: 720,
    eyeH: null,
    fov: null,
    keepHud: false,
  };
  for (const arg of argv) {
    if (arg.startsWith('--out=')) opts.out = path.resolve(arg.slice(6));
    else if (arg.startsWith('--district=')) opts.districts = arg.slice(11).split(',').map(s => s.trim()).filter(Boolean);
    else if (arg.startsWith('--only=')) opts.only = arg.slice(7).split(',').map(s => s.trim()).filter(Boolean);
    else if (arg.startsWith('--shots=')) {
      opts.shots = arg.slice(8).split(',').map(s => {
        const [id, todStr] = s.trim().split(':');
        const tod = Number(todStr);
        return id && Number.isInteger(tod) && tod >= 0 && tod <= 3 ? { id: id.trim(), tod } : null;
      }).filter(Boolean);
    } else if (arg.startsWith('--tods=') || arg.startsWith('--tod=')) {
      const raw = arg.split('=')[1];
      opts.tods = raw.split(',').map(s => Number(s.trim())).filter(n => Number.isInteger(n) && n >= 0 && n <= 3);
    } else if (arg.startsWith('--width=')) opts.width = Math.max(320, Number(arg.slice(8)) || 1280);
    else if (arg.startsWith('--height=')) opts.height = Math.max(240, Number(arg.slice(9)) || 720);
    else if (arg.startsWith('--eyeH=')) {
      const v = Number(arg.slice(7));
      if (Number.isFinite(v) && v > 0) opts.eyeH = v;
    } else if (arg.startsWith('--fov=')) {
      const v = Number(arg.slice(6));
      if (Number.isFinite(v) && v >= 15 && v <= 120) opts.fov = v;
    } else if (arg === '--hud') opts.keepHud = true;
    else if (arg === '--help' || arg === '-h') {
      console.log('Usage: node scripts/audit-streetview.mjs [--out=/tmp/seoulworld-audit] [--district=종로구,중구] [--only=gwanghwamun,ddp] [--shots=city-hall:0,teheran-ro:1,teheran-ro:2] [--tods=0,2] [--eyeH=1.65] [--fov=50] [--width=1280] [--height=720] [--hud]');
      process.exit(0);
    }
  }
  if (!opts.tods.length) opts.tods = [0, 2];
  return opts;
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.bin': 'application/octet-stream',
  '.glb': 'model/gltf-binary',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
};

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!fs.existsSync(path.join(DIST, 'index.html'))) {
    console.error('Error: dist/index.html not found. Run `npm run build` first.');
    process.exit(1);
  }

  let selected;
  if (opts.shots && opts.shots.length) {
    const byId = new Map(VIEWPOINTS.map(v => [v.id, v]));
    const grouped = new Map();
    for (const s of opts.shots) {
      const vp = byId.get(s.id);
      if (!vp) continue;
      let entry = grouped.get(s.id);
      if (!entry) {
        entry = { ...vp, tods: [] };
        grouped.set(s.id, entry);
      }
      if (!entry.tods.includes(s.tod)) entry.tods.push(s.tod);
    }
    selected = [...grouped.values()];
  } else {
    selected = VIEWPOINTS;
    if (opts.districts) selected = selected.filter(v => opts.districts.includes(v.district));
    if (opts.only) selected = selected.filter(v => opts.only.includes(v.id));
  }
  if (!selected.length) {
    console.error('Error: No viewpoints matched filter.');
    process.exit(1);
  }
  if (opts.eyeH !== null || opts.fov !== null) {
    selected = selected.map(v => ({
      ...v,
      eyeH: opts.eyeH !== null ? opts.eyeH : v.eyeH,
      fov: opts.fov !== null ? opts.fov : v.fov,
    }));
  }

  fs.mkdirSync(opts.out, { recursive: true });

  const server = http.createServer((req, res) => {
    const urlPath = (req.url || '/').split('?')[0];
    const filePath = path.join(DIST, urlPath === '/' ? 'index.html' : urlPath);
    if (!filePath.startsWith(DIST) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  });

  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const url = `http://127.0.0.1:${port}/`;

  const payload = JSON.stringify({
    url,
    outDir: opts.out,
    width: opts.width,
    height: opts.height,
    keepHud: opts.keepHud,
    tods: opts.tods,
    todNames: TOD_NAMES,
    viewpoints: selected,
  });

  const pyScript = `
import json, os, sys
from playwright.sync_api import sync_playwright

cfg = json.loads(sys.argv[1])
errors = []

launch_kwargs = {
    "headless": True,
    "args": [
        "--use-gl=angle",
        "--use-angle=swiftshader",
        "--enable-unsafe-swiftshader",
        "--ignore-gpu-blocklist",
        "--no-sandbox",
    ],
}
if os.path.exists("/usr/bin/google-chrome"):
    launch_kwargs["executable_path"] = "/usr/bin/google-chrome"

rows = []

with sync_playwright() as p:
    browser = p.chromium.launch(**launch_kwargs)
    page = browser.new_page(viewport={"width": cfg["width"], "height": cfg["height"]})
    page.route("https://cdn.jsdelivr.net/**", lambda route: route.fulfill(status=200, body="", content_type="text/css"))
    page.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
    page.on("console", lambda m: errors.append("console.error: " + m.text) if m.type == "error" else None)

    page.goto(cfg["url"], wait_until="domcontentloaded", timeout=20000)
    page.wait_for_function("() => window.__game && document.getElementById('start').style.display === 'block'", timeout=30000)
    page.evaluate("""(keepHud) => {
        const el = document.getElementById('loading');
        if (el) el.style.display = 'none';
        if (!keepHud) {
            for (const id of ['topbar', 'hud', 'jump', 'credit', 'mini', 'keys', 'toast', 'controls', 'mobile-ui']) {
                const n = document.getElementById(id);
                if (n) n.style.display = 'none';
            }
        }
    }""", cfg["keepHud"])

    page.evaluate("""async () => {
        const g = window.__game;
        await g.streamer.ensurePbrTextures?.();
        await g.ensureAll?.();
        g.tick(3, 1/60);
    }""")

    for vp in cfg["viewpoints"]:
        err_before = len(errors)
        shot_info = page.evaluate("""async (vp) => {
            const g = window.__game;
            const info = await g.shot(vp.lat, vp.lon, vp.bearing, vp.eyeH, vp.pitch, vp.fov, vp.snap);
            for (let i = 0; i < 80; i++) {
                g.streamer.flushCommits(0);
                let cur = g.streamer.stats();
                if (cur.inFlight === 0 && cur.queued === 0 && cur.commitQueueLen === 0 && cur.zeroHitch.signQueue === 0) {
                    g.streamer.update(g.st.pos, null, true, g.camera);
                    cur = g.streamer.stats();
                    if (cur.inFlight === 0 && cur.queued === 0 && cur.commitQueueLen === 0 && cur.zeroHitch.signQueue === 0) break;
                }
                await new Promise(r => setTimeout(r, 40));
            }
            return info;
        }""", vp)

        for tod in vp.get("tods", cfg["tods"]):
            tod_name = cfg["todNames"][tod]
            metrics = page.evaluate("""(tod) => {
                const g = window.__game;
                g.env.applyTod(tod);
                g.tick(3, 1/60);
                g.renderer.render(g.scene, g.camera);
                const s = g.streamer.stats();
                const lm = g.landmarks?.stats?.() || {};
                return {
                    drawCalls: g.renderer.info.render.calls,
                    triangles: g.renderer.info.render.triangles,
                    near: s.near,
                    mid: s.mid,
                    nearVis: lm.nearVis || 0,
                    textures: g.renderer.info.memory.textures,
                    where: (document.getElementById('where') || {}).textContent || '',
                };
            }""", tod)
            out_file = os.path.join(cfg["outDir"], f"{vp['id']}_{tod_name}.png")
            page.screenshot(path=out_file, timeout=90000)
            rows.append({
                "id": vp["id"],
                "district": vp["district"],
                "name": vp["name"],
                "tod": tod,
                "todName": tod_name,
                "file": out_file,
                "groundY": shot_info.get("ground", 0),
                "x": shot_info.get("x", 0),
                "z": shot_info.get("z", 0),
                "insideBuilding": bool(shot_info.get("insideBuilding", False)),
                "movedOut": shot_info.get("movedOut", 0),
                "drawCalls": metrics["drawCalls"],
                "triangles": metrics["triangles"],
                "near": metrics["near"],
                "mid": metrics["mid"],
                "nearVis": metrics["nearVis"],
                "textures": metrics["textures"],
                "where": metrics["where"],
                "consoleErrors": len(errors) - err_before,
            })

    browser.close()

print(json.dumps({"rows": rows, "errors": errors}, ensure_ascii=False))
`;

  let parsed;
  try {
    const out = await new Promise((resolve, reject) => {
      const child = spawn(process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3'), ['-c', pyScript, payload], {
        stdio: ['ignore', 'pipe', 'pipe'],
      });
      let stdout = '';
      let stderr = '';
      child.stdout.on('data', d => { stdout += d.toString(); });
      child.stderr.on('data', d => { stderr += d.toString(); });
      child.on('error', reject);
      child.on('close', (code) => {
        if (code !== 0) reject(new Error(`playwright exited ${code}: ${stderr || stdout}`));
        else resolve(stdout);
      });
    });
    parsed = JSON.parse(out.trim().split('\n').pop());
  } finally {
    server.close();
  }

  const summaryPath = path.join(opts.out, 'summary.json');
  fs.writeFileSync(summaryPath, JSON.stringify({
    generatedAt: new Date().toISOString(),
    outDir: opts.out,
    tods: opts.tods,
    totalErrors: parsed.errors.length,
    errors: parsed.errors,
    shots: parsed.rows,
  }, null, 2));

  console.log(`\nStreetview Audit Summary (${parsed.rows.length} shots -> ${opts.out})`);
  console.log('--------------------------------------------------------------------------------------------');
  console.log('ID              | District | TOD    | DC  | Near/Mid | GroundY | LM Near | Err | File');
  console.log('--------------------------------------------------------------------------------------------');
  for (const r of parsed.rows) {
    console.log(
      `${r.id.padEnd(15)} | ${r.district.padEnd(6)} | ${r.todName.padEnd(6)} | ${String(r.drawCalls).padStart(3)} | ` +
      `${String(r.near).padStart(3)}/${String(r.mid).padEnd(4)} | ${String(r.groundY).padStart(7)} | ` +
      `${String(r.nearVis).padStart(7)} | ${String(r.consoleErrors).padStart(3)} | ${path.basename(r.file)} | ${r.where || ''}` +
      (r.insideBuilding ? ' | ⚠ camera inside/against building (walls culled)' : '') +
      (r.movedOut ? ` | ↪ moved ${r.movedOut}m out of building` : '')
    );
  }
  const inside = parsed.rows.filter(r => r.insideBuilding);
  if (inside.length) console.log(`[T34] ${inside.length} shot(s) placed the camera inside or within 0.3m of a building: ${[...new Set(inside.map(r => r.id))].join(', ')} — move the viewpoint or use snap.`);
  console.log('--------------------------------------------------------------------------------------------');
  console.log(`Total console/page errors: ${parsed.errors.length}`);
  console.log(`Summary JSON: ${summaryPath}`);

  if (parsed.errors.length > 0) {
    console.error('\nErrors captured:');
    for (const e of parsed.errors) console.error(' -', e);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
