"""What the App Store and website pictures share: the app's own page, open in Chrome, so its skies, figures and lettering are the real ones."""
import base64, functools, http.server, os, threading
HERE = os.path.dirname(os.path.abspath(__file__)); WEB = os.path.join(HERE, '..', 'web')
b64 = lambda p: base64.b64encode(open(p, 'rb').read()).decode()
FACE = ''.join(f"@font-face{{font-family:'{f}';font-weight:{w};src:url(data:font/woff2;base64,{b64(os.path.join(WEB, 'fonts', n))})}}" for f, w, n in (('B', 700, 'barlow-condensed-latin-700-normal.woff2'), ('B', 600, 'barlow-condensed-latin-600-normal.woff2'), ('P', 500, 'ibm-plex-sans-latin-500-normal.woff2'), ('P', 600, 'ibm-plex-sans-latin-600-normal.woff2')))
WHO = ['spirit', 'police', 'paramedic', 'nurse', 'doctor', 'worker', 'office', 'retail']
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
def chrome(p): return p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox'])
def app(browser, **size):
    """The app's page. Returns it with a bridge that answers yes to everything"""
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=WEB)); threading.Thread(target=srv.serve_forever, daemon=True).start()
    g = browser.new_context(color_scheme='light', **size).new_page(); g.home = f'http://127.0.0.1:{srv.server_port}/index.html'
    return g
def colours(g, phase, look='{}'):
    """[top, middle, horizon, far hills, near hills], or the fog scene's longer list for Philosophical"""
    return g.evaluate(f"(l=>isScene(l)?sceneColours('{phase}',false):skyColours('{phase}',l,false))(cleanLook({look}))")
def figure(g, who, sex, shade, much): return g.evaluate(f"Figures.draw('{who}','{sex}','{shade}',{much})")
def emblem(size, watch=0): return f'<svg width="{size}" height="{size}" viewBox="0 0 40 40">' + ''.join(ARCS[i].replace('#', '#ffd98a' if i == watch else '#ffffff').replace('@', '1' if i == watch else '.45') for i in range(4)) + '<path transform="translate(19.3 20.7) rotate(-35)" fill="#ffd98a" d="M3.9 -6.4A7.5 7.5 0 1 0 3.9 6.4A6.4 6.4 0 0 1 3.9 -6.4z"/></svg>'
def _arcs():
    import math
    out = []
    for i in range(4):
        s = -math.pi / 2 + i * math.pi / 2; a, b = s + .27, s + math.pi / 2 - .27; q = lambda t: f'{20 + 15.5 * math.cos(t):.2f} {20 + 15.5 * math.sin(t):.2f}'
        out.append(f'<path d="M{q(a)}A15.5 15.5 0 0 1 {q(b)}" fill="none" stroke="#" stroke-opacity="@" stroke-width="3.6" stroke-linecap="round"/>')
    return out
ARCS = _arcs()
def stars(w, h, n=70, seed=7, size=1.5):
    out, x = [], seed
    for i in range(n):
        x = (x * 1103515245 + 12345) % 2**31; a = x / 2**31; x = (x * 1103515245 + 12345) % 2**31; b = (x / 2**31) ** 1.4
        out.append(f'<circle cx="{a * w:.0f}" cy="{b * h:.0f}" r="{(1 + i % 4 * .4) * w / 1320 * size:.2f}" opacity="{(.35 + i % 5 * .13) * (1 - b * .75):.2f}"/>')
    return f'<g fill="#fff">{"".join(out)}</g>'
