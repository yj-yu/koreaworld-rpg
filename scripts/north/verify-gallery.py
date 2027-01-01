"""Playwright check for the optional gallery. Pass a local game URL as argv[1]."""

from sys import argv
from urllib.parse import urljoin, urlsplit
from playwright.sync_api import sync_playwright


def check(page, url):
    viewers, files = [], []
    errors = []

    def request(req):
        name = urlsplit(req.url).path.split('/')[-1]
        if name == 'north-study.js':
            viewers.append(name)
        elif name.startswith('north-') and name.endswith('-study.js'):
            files.append(name)

    page.on('request', request)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(240_000)
    page.goto(urljoin(url.rstrip('/') + '/', '?lang=ko&spawn=default'), wait_until='domcontentloaded')
    page.wait_for_function('window.__game && document.getElementById("start").style.display==="block"')
    # Limit the graphics load on software WebGL. The exhibits use their
    # own renderer and the game still renders every world frame.
    page.evaluate('__game.renderer.setPixelRatio(.3)')
    page.locator('#ld-north').click()
    page.locator('#ld-north[aria-pressed=true]').wait_for()
    page.locator('#start').click()
    page.wait_for_function("document.getElementById('loading').style.display==='none'")
    assert page.evaluate("!!__game.streamer.korea?.north?.has(__game.st.pos.x,__game.st.pos.z)")
    print('Ready in the North', flush=True)
    page.keyboard.press('Slash')
    page.locator('#sw-list [data-tour=gallery]').click()
    page.locator('#sw-list [data-tour="9"][aria-pressed=true]').wait_for()
    cards = page.locator('#sw-list [data-i]')
    n = cards.count()
    assert n >= 6 and not viewers and not files, (n, viewers, files)

    print('Sites with exhibits', n, flush=True)
    for i in range(n):
        cards.nth(i).click()
        trigger = page.locator('#up-detail details[open] button')
        trigger.wait_for()
        assert len(files) == i
        trigger.click()
        canvas = page.locator('#kr-exhibit canvas')
        page.wait_for_function("""document.querySelector('#kr-exhibit canvas') &&
            !document.querySelector('#kr-exhibit .feedback').textContent""")
        assert len(viewers) == 1 and len(files) == len(set(files)) == i + 1, (i, viewers, files)
        ctx = canvas.evaluate_handle("c=>c.getContext('webgl2')")
        frame = page.evaluate('__game.worldFrames')
        if not i:
            # Reopening the details dialog while its previous close event
            # is queued must keep the newly opened exhibit in the foreground.
            trigger.evaluate("b=>b.closest('dialog').dispatchEvent(new Event('close'))")
            assert page.locator('#kr-exhibit').evaluate('d=>d.open')
            before = canvas.screenshot()
            canvas.press('ArrowRight')
            assert canvas.screenshot() != before
            canvas.press('Home')
        next_view = page.locator('#kr-exhibit .next')
        next_view.click()
        assert page.locator('#kr-exhibit select').input_value() == '1'
        assert page.evaluate('__game.worldFrames') == frame
        if i % 2:
            page.locator('#kr-exhibit .close').click()
        else:
            page.keyboard.press('Escape')
        page.locator('#kr-exhibit').wait_for(state='detached')
        assert trigger.evaluate('b=>b===document.activeElement')
        assert ctx.evaluate('gl=>gl.isContextLost()')
        ctx.dispose()
        page.wait_for_function('n=>__game.worldFrames>n', arg=frame)
        page.locator('#up-close').click()
        print('ok', files[-1], flush=True)

    page.keyboard.press('Escape')
    page.locator('#sw-srch.open').wait_for(state='detached')
    assert not errors, errors


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=['--use-angle=swiftshader-webgl', '--enable-unsafe-swiftshader'])
        try:
            check(browser.new_page(viewport={'width': 990, 'height': 740}), argv[1])
        finally:
            browser.close()
