import sys, json, time
from playwright.sync_api import sync_playwright
# [MOBILE-DC] 모바일 프로필(844x390, 터치, DPR 2 요청, ?touch=1&lowspec=1 → DPR 1, 그림자 끔, 저화질 LOD) 장면 Draw Call 측정.
# 5개 구 대표 지점에서 걷기 카메라 4방향(또는 aerial: 150m, 내려다보기 20도)을 렌더하고
# renderer.renderBufferDirect를 감싸 객체(이름, 부모 이름), 종류, 재질별 호출 수를 센다. 결과는 out.json (인자로 준 경로).
# 사용: npm run build → python -m http.server 4795 --bind 127.0.0.1 --directory dist (측정 후 바로 종료)
#       python scripts/mobile-dc-probe.py "http://127.0.0.1:4795/?touch=1&lowspec=1[&arch=1]" out.json [aerial]
# 헤드리스 브라우저 1개만 띄우고 끝나면 닫는다.
url, out = sys.argv[1], sys.argv[2]
AERIAL = len(sys.argv) > 3 and sys.argv[3] == "aerial"
POINTS = [["강남 강남역", 37.49795, 127.02758], ["종로 종각", 37.57020, 126.98270], ["마포 홍대입구", 37.55710, 126.92450],
          ["노원 노원역", 37.65560, 127.06140], ["관악 신림역", 37.48420, 126.92970]]
JS = r"""async ([lat, lon, aerial]) => {
  const g = window.__game, O = g.manifest?.origin || { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
  const x = (lon - O.lon) * O.kx, z = (O.lat - lat) * O.kz;
  const idle = s => s.inFlight === 0 && s.queued === 0 && s.commitQueueLen === 0;
  g.setMode('walk'); await g.teleport(x, z);
  for (let i = 0; i < 400; i++) { g.tick(1, 1/60); g.streamer.flushCommits(0); if (idle(g.streamer.stats()) && i > 20) break; await new Promise(r => setTimeout(r, 100)); }
  const r = g.renderer, orig = r.renderBufferDirect.bind(r), res = [];
  for (const yaw of [0, Math.PI / 2, Math.PI, 1.5 * Math.PI]) {
    if (aerial) await g.shot(lat, lon, yaw * 180 / Math.PI, 150, -20, 65); else { g.st.camYaw = yaw; g.st.camPitch = 0.12; }
    for (let i = 0; i < 30; i++) { g.tick(1, 1/60); g.streamer.flushCommits(0); }
    for (let i = 0; i < 40 && !idle(g.streamer.stats()); i++) { g.tick(1, 1/60); g.streamer.flushCommits(0); await new Promise(r => setTimeout(r, 100)); }
    const by = {};
    r.renderBufferDirect = function (cam, scene, geo, mat, obj, grp) {
      let n = obj.name, p = obj.parent; while (!n && p && p !== g.scene) { n = p.name ? p.name + '>' : ''; p = p.parent; }
      const key = `${n || '(unnamed)'}|${obj.isInstancedMesh ? 'IM' : obj.isBatchedMesh ? 'BM' : obj.type}|${mat.type}`;
      by[key] = (by[key] || 0) + 1; return orig(cam, scene, geo, mat, obj, grp);
    };
    g.renderer.render(g.scene, g.camera);
    r.renderBufferDirect = orig;
    res.push({ yaw: +yaw.toFixed(2), calls: r.info.render.calls, tris: r.info.render.triangles, by });
  }
  if (aerial) g.endShot();
  const s = g.streamer.stats();
  return { x: Math.round(x), z: Math.round(z), near: s.near, mid: s.mid, dpr: r.getPixelRatio(), shadows: r.shadowMap.enabled, low: g.mobile.lowSpecActive, res };
}"""
with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    ctx = b.new_context(viewport={"width": 844, "height": 390}, is_mobile=True, has_touch=True, device_scale_factor=2)
    pg = ctx.new_page()
    pg.route("https://cdn.jsdelivr.net/**", lambda r: r.fulfill(status=200, body="", content_type="text/css"))
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(url, wait_until="domcontentloaded")
    pg.wait_for_function("() => window.__game && document.getElementById('start').style.display === 'block'", timeout=240000)
    pg.wait_for_function("() => __game.mobile.enabled && __game.mobile.lowSpecActive", timeout=60000)
    pg.evaluate("async () => { const el=document.getElementById('loading'); if(el) el.style.display='none'; try { await __game.ensureAll?.(); } catch (e) {} }")
    allr = {}
    for name, lat, lon in POINTS:
        try:
            r = pg.evaluate(JS, [lat, lon, AERIAL]); allr[name] = r
            print(name, [q["calls"] for q in r["res"]], "near", r["near"], "mid", r["mid"], flush=True)
        except Exception as e:
            print(name, "ERR", str(e)[:200], flush=True)
    json.dump({"points": allr, "errors": errs[:10]}, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("errors", errs[:3]); b.close()
