"""Draws the App Store header and search results pictures: python3 header.py <folder to write> [photographs]. Needs playwright and Chrome.
Sunrise over the fog, with all eight figures on the ridge, drawn by the app's own code. Apple's sizes, and the middle areas that are never cropped, are in SAFE."""
import os, sys
from playwright.sync_api import sync_playwright
import brand
OUT = sys.argv[1]; GUIDE = '--guide' in sys.argv; os.makedirs(OUT, exist_ok=True)
PHOTOS = next((a for a in sys.argv[2:] if not a.startswith('--')), None)
SAFE = {'header': (1920, 823, 548.5, 246.5, 823, 330.5), 'search': (1920, 1280, 418, 382.5, 1084, 515)}   # width, height, safe left, top, width, height: half size, drawn at 2x
SEX = 'fmfmfmfm'
# A mountain line across the whole picture: points from the app's own ridges, stretched and repeated so no two stretches look alike
def ridge(w, y, tall, seed, step=64):
    x, r, pts = -step, seed, []
    while x < w + step * 2:
        r = (r * 1103515245 + 12345) % 2**31; up = r / 2**31; r = (r * 1103515245 + 12345) % 2**31
        pts.append((x, y - up * tall * (1 if len(pts) % 2 else .42))); x += step * (.55 + r / 2**31 * .8)
    return 'M' + 'L'.join(f'{a:.0f} {b:.0f}' for a, b in pts)
def scene(g, w, h, sun, ridges, ground, people, scale, wide=1):
    k = h / 823; X = lambda x: w * (.5 + (x - .5) * wide)   # wide: how far the top of the crag reaches
    c = brand.colours(g, 'dawn', '{"theme":"philosophical"}'); fog = c[3]; sx, sy, sr = sun
    defs = f'<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2550"/><stop offset=".34" stop-color="#5b4f82"/><stop offset=".62" stop-color="#c98a86"/><stop offset=".78" stop-color="#f6c79e"/></linearGradient><radialGradient id="halo"><stop offset=".2" stop-color="#ffe8c4" stop-opacity=".85"/><stop offset=".5" stop-color="#ffd3a4" stop-opacity=".34"/><stop offset="1" stop-color="#ffd3a4" stop-opacity="0"/></radialGradient>'
    body = f'<rect width="{w}" height="{h}" fill="url(#sky)"/>{brand.stars(w, h * .42, 70, size=.95)}<circle cx="{sx}" cy="{sy}" r="{sr * 3.1}" fill="url(#halo)"/><circle cx="{sx}" cy="{sy}" r="{sr}" fill="#fff0d2"/>'
    for i, (y, tall, col, seed) in enumerate(ridges):
        defs += f'<linearGradient id="r{i}" gradientUnits="userSpaceOnUse" x1="0" y1="{y - tall}" x2="0" y2="{y + 90}"><stop offset="0" stop-color="{col}"/><stop offset="1" stop-color="{fog}"/></linearGradient>'
        body += f'<path fill="url(#r{i})" d="{ridge(w, y, tall, seed)}V{h}H-100z"/>'
    gy = ground   # a long crag with flat faces, sinking into the fog at the bottom like the one in the app
    top = [(0, 74), (.05, 58), (.09, 60), (.14, 34), (.19, 26), (.225, 6), (.3, 2), (.42, 0), (.55, 3), (.69, 0), (.775, 4), (.81, 22), (.86, 30), (.905, 56), (.95, 60), (1, 82)]
    line = 'L'.join(f'{X(x):.0f} {gy + y * k:.0f}' for x, y in top)
    defs += f'<linearGradient id="fog" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a98cab" stop-opacity="0"/><stop offset=".5" stop-color="#b595ae" stop-opacity=".5"/><stop offset="1" stop-color="{fog}" stop-opacity=".9"/></linearGradient><linearGradient id="rock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#262a4e"/><stop offset="1" stop-color="#171b36"/></linearGradient>'
    body += f'<path fill="url(#rock)" d="M{line}V{h}H0z"/>'
    for x, y, long, tall in ((.235, 5, .055, 26), (.33, 3, .085, 20), (.455, 1, .07, 24), (.565, 4, .06, 18), (.7, 1, .065, 25), (.152, 38, .05, 28)):
        body += f'<path fill="#514a72" opacity=".75" d="M{X(x):.0f} {gy + y * k:.0f}l{long * w:.0f} {1 * k:.0f}l{-long * w * .3:.0f} {tall * k * .55:.0f}l{-long * w * .34:.0f} {-tall * k * .2:.0f}l{-long * w * .22:.0f} {tall * k * .5:.0f}z"/>'
    for i, x in enumerate(people): body += f'<g transform="translate({x} {gy + 5}) scale({scale})">{brand.figure(g, brand.WHO[i], SEX[i], c[10], .16)}</g>'
    body += f'<rect y="{gy + 30 * k}" width="{w}" height="{h - gy - 30 * k}" fill="url(#fog)"/>'
    return f'<svg style="position:absolute;inset:0" width="{w}" height="{h}" viewBox="0 0 {w} {h}"><defs>{defs}</defs>{body}</svg>'
def guide(n): _, _, x, y, w, h = SAFE[n]; return f'<div style="position:absolute;left:{x}px;top:{y}px;width:{w}px;height:{h}px;outline:3px dashed #0f0"></div>' if GUIDE else ''
def calendar(b):
    """The real calendar page with an invented roster, photographed large"""
    import json
    CYCLE = ['D', 'D', 'A', 'A', 'N', 'N', 'off', 'off', 'off', 'off']
    T = lambda i, n, c, s, l, off=False: dict(id=i, name=n, label=i, color=c, start=s, len=l, off=off, leave=off, rules=[])
    data = dict(v=1, people=[dict(id='a', name='Alex')], types=[T('D', 'Day', '#2563c9', '07:00', 8), T('A', 'Afternoon', '#d9911a', '14:00', 10), T('N', 'Night', '#6b42b8', '21:00', 10), T('T', 'Training', '#0f8b8d', '08:00', 8), T('AL', 'Annual Leave', '#1f8a52', '', None, True)],
        patterns=dict(a=[dict(id='p', start='2027-01-28', slots=CYCLE)]), overrides=dict(a={**{f'2027-03-{d}': 'AL' for d in range(20, 26)}, '2027-03-10': 'T'}), notes={'2027-03-09': 'Swap with Sam'}, settings=dict(weekStart=1))
    g = brand.app(b, viewport=dict(width=430, height=1400), device_scale_factor=4)
    g.add_init_script(f"window.__boot={json.dumps(dict(saved=dict(roster=json.dumps(data)), version='1'))};window.webkit={{messageHandlers:{{app:{{postMessage:()=>Promise.resolve(true)}}}}}}")
    g.goto(g.home); g.wait_for_timeout(500); g.evaluate("goMonth(2027,2)"); g.wait_for_timeout(1400)
    box = g.locator('.grid').bounding_box(); bar = g.locator('.monthbar').bounding_box(); pad = 16
    import base64
    g.add_style_tag(content='.monthbar .iconbtn,.monthbar .btn{visibility:hidden}')
    return base64.b64encode(g.screenshot(clip=dict(x=box['x'] - pad, y=bar['y'] - 6, width=box['width'] + pad * 2, height=box['y'] + box['height'] - bar['y'] + 6 + pad))).decode()
if __name__ == '__main__':
    with sync_playwright() as p:
        b = brand.chrome(p); a = brand.app(b); a.goto(a.home); cal = calendar(b)
        # The App Store mirrors the header's top edge behind the status bar and puts buttons in both top corners, so the words and the figures keep to the middle
        art = {
            'header': (scene(a, 1920, 823, (960, 446, 118), [(560, 96, '#c3a3ae', 11), (600, 92, '#957f9e', 23), (646, 84, '#655c87', 5)], 590, [596 + i * 104 for i in range(8)], 1.52),
                       '<style>h1{left:0;right:0;top:250px;text-align:center;font-size:84px}</style><h1>Every shift, for years ahead</h1>'),
            'search': (scene(a, 1920, 1280, (1210, 560, 190), [(960, 150, '#c3a3ae', 11), (1040, 130, '#957f9e', 23), (1110, 120, '#655c87', 5)], 1150, [300 + i * 188 for i in range(8)], 1.82, 1.4),
                       f'<style>h1{{left:418px;top:402px;font-size:150px}} .card{{left:916px;top:352px;width:586px}} .mark{{position:absolute;left:414px;top:250px}}</style><div class=mark>{brand.emblem(126)}</div><h1>Set your<br>pattern<br>once</h1><img class=card src="data:image/png;base64,{cal}">'),
        }
        for n, (back, inner) in art.items():
            w, h = SAFE[n][:2]; g = b.new_context(viewport=dict(width=w, height=h), device_scale_factor=2).new_page()
            g.set_content(f"<!DOCTYPE html><meta charset=utf-8><style>{brand.FACE}*{{margin:0;box-sizing:border-box}} body{{width:{w}px;height:{h}px;overflow:hidden;position:relative;color:#fff}} h1{{font:700 100px/.98 B;letter-spacing:-.5px;position:absolute;text-shadow:0 3px 30px rgba(20,18,50,.45)}} .card{{position:absolute;border-radius:34px;box-shadow:0 36px 80px rgba(20,18,50,.5)}}</style>{back}{inner}{guide(n)}")
            g.evaluate('document.fonts.ready'); g.wait_for_timeout(400); g.screenshot(path=os.path.join(OUT, n + '.png'))
        b.close()
