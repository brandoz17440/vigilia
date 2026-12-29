"""Draws the skies the widgets show before the app has drawn its own: python3 art.py. Needs playwright and Chrome. Uses the app's own drawing code."""
import base64, functools, http.server, os, threading
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'Shared', 'Art'); os.makedirs(OUT, exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=os.path.join(HERE, '..', 'web'))); threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    g = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox']).new_page(color_scheme='light')
    g.goto(f'http://127.0.0.1:{srv.server_port}/index.html')
    for phase in ('dawn', 'day', 'dusk', 'night'):
        for wide in (False, True):
            d = base64.b64decode(g.evaluate(f"artPicture('{phase}', {str(wide).lower()})")); open(os.path.join(OUT, f"sky-{phase}-{'wide' if wide else 'tall'}.jpg"), 'wb').write(d)
