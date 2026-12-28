"""Draws the App Store header and search results pictures: python3 header.py <folder to write>. Needs playwright, Chrome and opencv-python-headless.
The calendar is the app's own page, drawn from ../web. Apple's sizes, and the middle areas that are never cropped, are in SAFE."""
import base64, http.server, json, os, sys, threading
import cv2, numpy as np
from playwright.sync_api import sync_playwright
OUT = sys.argv[1]; GUIDE = '--guide' in sys.argv; HERE = os.path.dirname(os.path.abspath(__file__)); WEB = os.path.join(HERE, '..', 'web'); os.makedirs(OUT, exist_ok=True)
SAFE = {'header': (1920, 823, 548.5, 246.5, 823, 330.5), 'search': (1920, 1280, 418, 382.5, 1084, 515)}   # width, height, safe left, top, width, height: half size, drawn at 2x
b64 = lambda p: base64.b64encode(open(p, 'rb').read()).decode()
face = ''.join(f"@font-face{{font-family:'{f}';font-weight:{w};src:url(data:font/woff2;base64,{b64(os.path.join(WEB, 'fonts', n))})}}" for f, w, n in (('B', 700, 'barlow-condensed-latin-700-normal.woff2'), ('B', 600, 'barlow-condensed-latin-600-normal.woff2'), ('P', 500, 'ibm-plex-sans-latin-500-normal.woff2')))
CYCLE = ['D', 'D', 'A', 'A', 'N', 'N', 'off', 'off', 'off', 'off']
TYPES = {'D': ('#2563c9', '#fff', '0700'), 'A': ('#d9911a', '#111418', '1400'), 'N': ('#6b42b8', '#fff', '2100')}
MOON = '<svg class="moon" viewBox="0 0 100 100"><path fill="#f6e6c0" d="M62 8a44 44 0 1 0 30 58A37 37 0 0 1 62 8z"/></svg>'

def tiles(b):
    """One picture for each of the 30 days before the dates and the cycle line up again"""
    css = f"""<!DOCTYPE html><meta charset=utf-8><style>{face} *{{margin:0;box-sizing:border-box}} body{{width:1140px}}
#a{{display:grid;grid-template-columns:repeat(6,184px);gap:6px}} .t{{height:264px;border-radius:22px;padding:16px 18px;font-family:B}} .t b{{display:block;font:500 34px/1.2 P;opacity:.85}}
.t i{{display:block;font:700 98px/1 B;text-align:center;margin-top:14px;transform:scaleY(1.3)}} .t s{{display:block;font:500 34px/1 P;text-decoration:none;text-align:center;margin-top:24px}} .o{{background:#f2f4f8;color:#5b6472}} .o i{{font-size:62px;margin-top:34px}}</style><div id=a>"""
    for n in range(30):
        v = CYCLE[n % 10]
        css += f'<div class="t o"><b>{n+1}</b><i>Off</i></div>' if v == 'off' else f'<div class=t style="background:{TYPES[v][0]};color:{TYPES[v][1]}"><b>{n+1}</b><i>{v}</i><s>{TYPES[v][2]}</s></div>'
    g = b.new_context(viewport=dict(width=1140, height=1400), device_scale_factor=2).new_page(); g.set_content(css); g.evaluate('document.fonts.ready'); g.wait_for_timeout(200)
    out = []
    for e in g.locator('.t').all():
        i = cv2.imdecode(np.frombuffer(e.screenshot(omit_background=True), np.uint8), cv2.IMREAD_UNCHANGED).astype(np.uint16); i[..., :3] = i[..., :3] * i[..., 3:] // 255; out.append(i.astype(np.uint8))
    return out
def floor(sheet, w, h):
    """A calendar laid flat and running to the horizon, drawn at four times the page size and shrunk to twice"""
    S = 4; W, H = w * S, int(h * S); img = np.zeros((H, W, 4), np.uint8); near, cw, rh, gap = h * 1.16 * S, 200 * S, 282 * S, .08; d = 760 * S
    px = lambda c, z: W / 2 + (c * cw) * d / (d + z); py = lambda z: near * d / (d + z)
    for r in range(33, -1, -1):
        z0, z1 = r * rh + rh * gap / 2, (r + 1) * rh - rh * gap / 2; k = d / (d + z0); half = int(W / 2 / (cw * d / (d + z1))) + 2
        for c in range(-half - 1, half + 1):
            l, rt = c + gap / 2, c + 1 - gap / 2; q = np.float32([[px(l, z1), py(z1)], [px(rt, z1), py(z1)], [px(rt, z0), py(z0)], [px(l, z0), py(z0)]])
            x0, x1 = max(0, int(q[:, 0].min())), min(W, int(q[:, 0].max()) + 2); y0, y1 = max(0, int(q[:, 1].min())), min(H, int(q[:, 1].max()) + 2)
            if x1 <= x0 or y1 <= y0: continue
            t = sheet[(r * 7 + c + 3) % 30]; tw = max(8, int((rt - l) * cw * k)); th = max(8, int(q[3, 1] - q[0, 1]) * 2)
            if tw < t.shape[1] or th < t.shape[0]: t = cv2.resize(t, (min(tw, t.shape[1]), min(th, t.shape[0])), interpolation=cv2.INTER_AREA)
            m = cv2.getPerspectiveTransform(np.float32([[0, 0], [t.shape[1], 0], [t.shape[1], t.shape[0]], [0, t.shape[0]]]), q - np.float32([x0, y0]))
            o = cv2.warpPerspective(t, m, (x1 - x0, y1 - y0), flags=cv2.INTER_LINEAR); cv2.add(img[y0:y1, x0:x1], o, img[y0:y1, x0:x1])
    i = cv2.resize(img, (w * 2, H // 2), interpolation=cv2.INTER_AREA).astype(np.float32); i[..., :3] = np.divide(i[..., :3] * 255, i[..., 3:], out=np.zeros_like(i[..., :3]), where=i[..., 3:] > 0)
    return base64.b64encode(cv2.imencode('.png', np.clip(i, 0, 255).astype(np.uint8))[1].tobytes()).decode()
def scene(w, h, horizon, inner, land):
    return f"""<!DOCTYPE html><meta charset=utf-8><style>{face}
*{{margin:0;box-sizing:border-box}} body{{width:{w}px;height:{h}px;overflow:hidden;position:relative;background:#0a1029;color:#fff}}
.sky{{position:absolute;inset:0 0 auto 0;height:{horizon}px;background:linear-gradient(#080d20 0%,#141d45 38%,#3b2c62 68%,#a2566a 87%,#f7b489 100%)}}
.glow{{position:absolute;left:50%;top:{horizon}px;width:{w*1.1}px;height:{h*.55}px;transform:translate(-50%,-50%);background:radial-gradient(closest-side,rgba(255,214,160,.75),rgba(247,180,137,.28) 45%,transparent)}}
.land{{position:absolute;left:0;right:0;top:{horizon}px;bottom:0;overflow:hidden;background:linear-gradient(#e7a283 0%,#7d4a72 9%,#2b2558 30%,#0c1230 75%)}}
.land img{{position:absolute;left:0;top:0;width:100%}}
.fade{{position:absolute;left:0;right:0;top:{horizon}px;height:{(h-horizon)*.42}px;background:linear-gradient(rgba(247,184,143,1),rgba(200,115,110,.55) 30%,transparent)}}
.star{{position:absolute;border-radius:50%;background:#fff}} .moon{{position:absolute}}
h1{{font:700 100px/.98 B;letter-spacing:-.5px;position:absolute}}
.card{{position:absolute;border-radius:34px;box-shadow:0 40px 90px rgba(5,8,25,.55)}}</style>
<div class=sky></div>{stars(w, horizon)}<div class=glow></div><div class=land><img src="data:image/png;base64,{land}"></div><div class=fade></div>{inner}"""
def stars(w, horizon):
    out, x = [], 7
    for i in range(70):
        x = (x * 1103515245 + 12345) % 2**31; a = x / 2**31; x = (x * 1103515245 + 12345) % 2**31; b = (x / 2**31) ** 1.5
        out.append(f'<div class=star style="left:{a*w:.0f}px;top:{b*horizon*.7:.0f}px;width:{1.5+i%3*.7}px;height:{1.5+i%3*.7}px;opacity:{(1-b)*(.35+i%4*.15):.2f}"></div>')
    return ''.join(out)
def calendar(b):
    """The real calendar page with an invented roster, photographed large"""
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def __init__(s, *a, **k): super().__init__(*a, directory=WEB, **k)
        def log_message(s, *a): pass
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Quiet); threading.Thread(target=srv.serve_forever, daemon=True).start()
    T = lambda i, n, c, s, l, off=False: dict(id=i, name=n, label=i, color=c, start=s, len=l, off=off, leave=off, rules=[])
    data = dict(v=1, people=[dict(id='a', name='Alex')], types=[T('D', 'Day', '#2563c9', '07:00', 8), T('A', 'Afternoon', '#d9911a', '14:00', 10), T('N', 'Night', '#6b42b8', '21:00', 10), T('T', 'Training', '#0f8b8d', '08:00', 8), T('AL', 'Annual Leave', '#1f8a52', '', None, True)],
        patterns=dict(a=[dict(id='p', start='2027-01-28', slots=CYCLE)]), overrides=dict(a={**{f'2027-03-{d}': 'AL' for d in range(20, 26)}, '2027-03-10': 'T'}), notes={'2027-03-09': 'Swap with Sam'}, settings=dict(weekStart=1))
    g = b.new_context(viewport=dict(width=430, height=1400), device_scale_factor=5).new_page()
    g.add_init_script(f"window.__boot={json.dumps(dict(saved=dict(roster=json.dumps(data)), version='1'))};window.webkit={{messageHandlers:{{app:{{postMessage:()=>Promise.resolve(true)}}}}}}")
    g.goto(f'http://127.0.0.1:{srv.server_port}/index.html'); g.wait_for_timeout(500); g.evaluate("goMonth(2027,2)"); g.wait_for_timeout(1200)
    g.add_style_tag(content='#main{background:var(--bg)}'); box = g.locator('.grid').bounding_box(); pad = 14
    png = g.screenshot(clip=dict(x=box['x'] - pad, y=box['y'] - pad + 4, width=box['width'] + pad * 2, height=box['height'] + pad * 2 - 4)); srv.shutdown()
    return base64.b64encode(png).decode()
def guide(n): _, _, x, y, w, h = SAFE[n]; return f'<div style="position:absolute;left:{x}px;top:{y}px;width:{w}px;height:{h}px;outline:3px dashed #0f0"></div>' if GUIDE else ''
if __name__ == '__main__':
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome')); cal = calendar(b); sheet = tiles(b)
        # The App Store mirrors the header's top edge behind the status bar, and puts buttons in both top corners: keep the moon central
        art = {
            'header': (590, '<style>h1{left:0;right:0;top:250px;text-align:center;font-size:126px;text-shadow:0 4px 40px rgba(8,13,32,.5)} .moon{left:892px;top:70px;width:136px}</style>' + MOON + '<h1>Every shift,<br>for years ahead</h1>'),
            'search': (925, f'<style>h1{{left:418px;top:398px;font-size:150px;text-shadow:0 4px 40px rgba(8,13,32,.5)}} .moon{{left:424px;top:225px;width:120px}} .card{{left:916px;top:384px;width:586px}}</style>{MOON}<h1>Set your<br>pattern<br>once</h1><img class=card src="data:image/png;base64,{cal}">'),
        }
        for n, (horizon, inner) in art.items():
            w, h = SAFE[n][:2]; g = b.new_context(viewport=dict(width=w, height=h), device_scale_factor=2).new_page()
            g.set_content(scene(w, h, horizon, inner + guide(n), floor(sheet, w, h - horizon))); g.evaluate('document.fonts.ready'); g.wait_for_timeout(400); g.screenshot(path=os.path.join(OUT, n + '.png'))
        b.close()
