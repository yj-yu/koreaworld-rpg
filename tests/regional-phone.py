"""Run the bus app standalone or with --world. Add --cross for a two-area journey."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import sys
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright

PUBLIC = Path(__file__).resolve().parents[1] / 'public'
WORLD = '--world' in sys.argv
CROSS = '--cross' in sys.argv
DATA = PUBLIC / 'data/regional-transit'


class Handler(SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'

    def log_message(self, *args):
        pass

    def do_GET(self):
        if not WORLD and self.path == '/':
            self.send_response(200)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.send_header('Connection', 'close')
            self.end_headers()
            ui = (PUBLIC.parent / 'src/ui/ui.css').read_bytes()
            self.wfile.write(b'<!doctype html><html lang="ko"><meta name="viewport" content="width=device-width,initial-scale=1">'
                             b'<style>*{box-sizing:border-box}' + ui + b'</style><body class="mb-touch"></body></html>')
        else:
            super().do_GET()


def check(browser, url):
    page = browser.new_page(viewport={'width': 360, 'height': 740}, has_touch=True)
    page.set_default_timeout(12000)
    errors = []
    requests = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('requestfailed', lambda req: print(req.url, req.failure) if '.js' in req.url and '.json' not in req.url else None)
    page.on('request', lambda request: requests.append(request.url))
    page.route('https://cdn.jsdelivr.net/**', lambda route: route.fulfill(body='', content_type='text/css'))
    page.goto(url + ('?lang=ko&lowspec=1&touch=1' if WORLD else ''), wait_until='domcontentloaded')
    regions = json.loads((DATA / 'index.json').read_text('utf8'))['regions']
    def area(name):
        key = next(r['id'] for r in regions if r['name'] == name)
        return json.loads((DATA / (key + '.json')).read_text('utf8'))

    if CROSS:
        pack = area('영덕')
        start = next(s for s in pack['stops'] if s['id'] == 'n11717565611')
        target = next(s for s in area('울진')['stops'] if s['id'] == 'n11677616072')
    else:
        pack = area('경주')
        route = next(r for r in pack['routes'] if len(r['stops']) >= 4)
        start, target = [pack['stops'][i] for i in route['stops'][:2]]
    if WORLD:
        page.set_default_timeout(90000)
        page.wait_for_function("window.__game && document.querySelector('#start').style.display === 'block'")
        page.click('#start')
        page.wait_for_function("window.__game.worldFrames > 16")
        page.evaluate("""async stop => {
            const game = window.__game;
            const o = game.manifest.origin;
            game.setMode('walk');
            game.clockH = () => 10;
            const [x,z] = stop.shelter || [(stop.lon-o.lon)*o.kx, (o.lat-stop.lat)*o.kz];
            await game.safeTeleport(x,z,stop.name);
            (await game.phone()).go('bus');
        }""", start)
    else:
        mock_boot = """async stop => {
            const { createPhone } = await import('/phone/phone.js');
            const origin = {lat:37.5665, lon:126.978, kx:88237.38064104556, kz:110950};
            const [x,z] = stop.shelter || [(stop.lon-origin.lon)*origin.kx,(origin.lat-stop.lat)*origin.kz];
            const pos = {x,z};
            const G = window.__game = {
              clockH: () => 10, manifest: {origin, places:[]}, st:{pos, mode:'walk'},
              renderer:{domElement:document.body}, traffic:{}, map:{}, weather:{},
              ensureQuests:async () => ({state:{won:0}, addWon:()=>false})
            };
            window.trips = [];
            if (!localStorage.getItem('seoulworld-rpg.phone.v1'))
              localStorage.setItem('seoulworld-rpg.phone.v1', JSON.stringify({gift:1}));
            const phone = await createPhone({G, toast:console.log,
              safeTeleport:async (x,z,name) => {trips.push(name); Object.assign(pos,{x,z});}});
            window.phone = phone;
            phone.go('bus');
        }"""
        page.evaluate(mock_boot, start)
        assert not any('regional-transit' in r or 'seoul-bus-real' in r for r in requests)

    def click(text):
        page.locator('#ph').get_by_text(text, exact=True).first.click()

    def search(stop):
        field = page.locator('#ph [data-regional] input')
        field.wait_for()
        page.locator('#ph').get_by_text('철도역', exact=True).wait_for()
        assert 'undefined' not in page.locator('#ph').inner_text()
        field.fill(stop['id'])
        field.press('Enter')
        page.locator('#ph .row').filter(has_text=stop['id']).first.click()

    try:
        click('지역 버스와 환승')
        click(pack['name'])
        search(start)
        click('환승 안내')
        page.get_by_text('택시 앱 열기', exact=True).wait_for()
        page.locator('#ph .ph-h button').first.click()
        if not WORLD and not CROSS:
            # Street traffic already has a rider. The separate phone trip
            # must not be able to teleport the same player simultaneously.
            page.evaluate('window.__game.traffic.riding = {}')
            click('목적지 찾기')
            search(target)
            button = page.locator('#ph').get_by_text('대기 후 승차', exact=True)
            button.wait_for()
            assert button.is_disabled()
            page.evaluate('window.__game.traffic.riding = null')
            page.locator('#ph .ph-h button').first.click()
        click('목적지 찾기')
        if CROSS:
            click('다른 지역에서 목적지 찾기')
            click('울진')
        search(target)
        if CROSS:
            page.locator('#ph').get_by_text('총 소요 시간', exact=True).wait_for()
            assert '10:53' in page.locator('#ph').inner_text()
            click('대기 후 승차')
            click('다음 정류장으로')
            click('하차')
            if not WORLD:
                page.locator('#ph').get_by_text('경로 다시 찾기', exact=True).wait_for()
                assert page.evaluate('trips') == ['금음1리']
                assert len([r for r in requests if '/data/regional-transit/osm-' in r]) == 2
                requests.clear()
                page.reload(wait_until='domcontentloaded')
                page.evaluate(mock_boot, next(s for s in pack['stops'] if s['id'] == 'n11717270880'))
                click('지역 버스와 환승')
                click('환승 이어가기')
            click('경로 다시 찾기')
            page.locator('#ph').get_by_text('대기 후 승차', exact=True).wait_for()
            assert '10:53' in page.locator('#ph').inner_text()
        click('대기 후 승차')
        click('다음 정류장으로')
        click('하차')
        page.get_by_text('목적지 찾기', exact=True).wait_for()
        if WORLD:
            delta = page.evaluate('''stop => {
                const game = window.__game, o = game.manifest.origin;
                const [x,z] = stop.shelter || [(stop.lon-o.lon)*o.kx, (o.lat-stop.lat)*o.kz];
                return Math.hypot(game.st.pos.x-x,game.st.pos.z-z);
            }''', target)
            assert delta < 65, delta
            print('World distance from target in metres', delta)
        else:
            assert page.evaluate('trips') == [target['name']]
        saved = page.evaluate("JSON.parse(localStorage.getItem('seoulworld-rpg.phone.v1'))")
        assert not saved.get('pendingRegional')
        journal = saved['regional']['trips']
        assert journal[1 if CROSS else 0]['from'] == start['name']
        if CROSS:
            assert journal[0]['transfer'] and journal[0]['region'] == '울진'
            assert journal[1]['region'] == '영덕'
            click('목적지 찾기')
            click('버스 여행 기록')
            page.locator('#ph').get_by_text('다른 지역 노선으로 환승', exact=True).wait_for()
        assert not page.evaluate("document.querySelector('.ph-c').scrollWidth > document.querySelector('.ph-c').clientWidth + 1")
        if not WORLD:
            page.evaluate("dispatchEvent(new CustomEvent('koop:body', {detail:{id:'me'}}))")
            page.locator('#ph').get_by_text('지역 버스와 환승', exact=True).wait_for()
            assert page.evaluate("JSON.parse(localStorage.getItem('seoulworld-rpg.phone.v1')).regional.trips") == journal
        assert not errors, errors
        packs = [r for r in requests if '/data/regional-transit/osm-' in r]
        assert len(packs) == (2 if CROSS else 1), packs
        print('PASS regional phone, 360x740, search, ride, alight and save, packs', len(packs))
    except Exception:
        print(errors, page.locator('#ph').inner_text()[:500])
        raise
    finally:
        page.close()


if __name__ == '__main__':
    ThreadingHTTPServer.request_queue_size = 128
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=str(PUBLIC.parent / 'dist' if WORLD else PUBLIC))) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        with sync_playwright() as engine:
            options = {} if Path(engine.chromium.executable_path).exists() else {'channel': 'chrome'}
            if WORLD:
                options = {'args': ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
                                    '--ignore-gpu-blocklist']}
            browser = engine.chromium.launch(**options)
            try:
                check(browser, 'http://127.0.0.1:%s/' % server.server_port)
            finally:
                browser.close()
                server.shutdown()
