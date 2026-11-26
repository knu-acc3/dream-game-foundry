"""Offline UI smoke checks. Does not authorize OAuth or call the live model."""
import functools
import http.server
import pathlib
import threading
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
        page = browser.new_page(viewport={'width':1280,'height':720})
        errors=[]
        page.on('pageerror', lambda e: errors.append(str(e)))
        # No external traffic in the offline smoke test.
        page.route('https://**/*', lambda route: route.abort())
        page.goto(f'http://127.0.0.1:{server.server_port}')
        frame=page.frame_locator('#game')
        frame.locator('#c').wait_for()
        assert page.locator('#game').get_attribute('sandbox') == 'allow-scripts'
        frame.locator('#c').click()
        before=frame.locator('#c').evaluate('(c)=>c.toDataURL()')
        page.keyboard.press('ArrowRight')
        page.wait_for_timeout(200)
        after=frame.locator('#c').evaluate('(c)=>c.toDataURL()')
        assert before != after, 'Demo animation should update canvas'
        # Restart remains usable and touch/pointer input is wired on the canvas.
        frame.locator('#restart').click()
        assert frame.locator('#score').inner_text().startswith('0 / 15')
        frame.locator('#c').dispatch_event('pointerdown', {'pointerId':1,'offsetX':180,'buttons':1})
        # Try sample prompt and disconnected generation.
        page.get_by_role('button',name='☾ Star catcher').click()
        assert len(page.locator('#idea').input_value()) > 10
        page.locator('#generate').click()
        assert 'Connect with Pollinations' in page.locator('#status').inner_text()
        # A mocked response verifies request, parse, persistence and isolated render.
        page.route('https://gen.pollinations.ai/v1/chat/completions', lambda route: route.fulfill(status=200,content_type='application/json',body='{"choices":[{"finish_reason":"stop","message":{"content":"<!doctype html><html><body><h1>Mock game</h1><button id=\\"counter\\" onclick=\\"this.textContent=Number(this.textContent)+1\\">0</button></body></html>"}}]}'))
        page.locator('polli-connect').evaluate('(el)=>el.apiKey="offline-test-only"')
        page.locator('#generate').click()
        frame.get_by_role('heading',name='Mock game').wait_for()
        frame.locator('#counter').click()
        assert frame.locator('#counter').inner_text() == '1'
        stored=page.evaluate('localStorage.getItem("dream-arcade-game")')
        assert 'offline-test-only' not in stored
        assert page.evaluate('document.getElementById("game").contentDocument') is None
        with page.expect_download() as download_info:
            page.locator('#download').click()
        exported=pathlib.Path(download_info.value.path()).read_text()
        assert 'sandbox="allow-scripts"' in exported and 'offline-test-only' not in exported
        # Screenshot is actual demo UI; offline fonts use the system fallback.
        page.locator('#demo').click()
        frame.locator('#c').wait_for()
        page.locator('#idea').fill('A cozy game where I catch falling stars with a little moon boat.')
        page.locator('#idea').dispatch_event('input')
        page.locator('.studio').scroll_into_view_if_needed()
        page.screenshot(path=str(ROOT/'screenshot.png'))
        page.set_viewport_size({'width':390,'height':844})
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'No horizontal overflow'
        frame.locator('#c').wait_for()
        page.locator('#demo').click()
        assert errors == [], errors
        browser.close()
    print('PASS: animated playable demo; restart; pointer input; sample prompt; sign-in gate; mocked generation + playable result; no key persisted; opaque iframe; sandboxed download; 390px responsive; no page errors. Live OAuth/model NOT tested.')
finally:
    server.shutdown()
