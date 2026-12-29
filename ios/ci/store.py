"""Sets the photographs of the app into the App Store pictures: python3 store.py <folder of photographs> <folder to write>. Needs playwright and Chrome.
Behind each phone is the app's own sky at the hour in the photograph."""
import os, sys
from playwright.sync_api import sync_playwright
import brand
SRC, OUT = sys.argv[1:3]; os.makedirs(OUT, exist_ok=True)
SHOTS = [  # photograph, headline, line beneath, time of day, look, needs Plus
    ('store-1-calendar', 'Set your pattern once', 'Every shift, for years ahead', 'day', '{}', False),
    ('store-2-compare', 'See when you’re both off', 'Line up two rosters and find the days you share', 'dusk', '{}', True),
    ('store-3-notes', 'Notes with your shifts', 'Add pictures, search them, see what’s next', 'day', '{"theme":"morning"}', False),
    ('store-4-widgets', 'Your week, at a glance', 'Widgets that follow the sun, day and night', 'night', '{}', False),
    ('store-5-figure', 'Who keeps your watch?', 'Eight figures to choose from, female or male', 'dawn', '{"theme":"philosophical"}', True),
    ('store-6-look', 'Make it yours', 'Themes, photos, fonts and app icons', 'day', '{"theme":"evening"}', True),
    ('store-7-picture', 'Send a clean copy', 'A week, a month, or up to a year', 'day', '{"theme":"gum"}', False),
    ('store-8-leave', 'Plan leave together', 'See the days your leave overlaps', 'night', '{}', True),
]
# The widgets are cut out of the sheet the app draws them on (ci/shots.sh). In pixels: from left, from top, width, height, to left, to top
CUTS = [(114, 189, 1092, 1146, 114, 520), (114, 1377, 1092, 510, 114, 1718), (114, 1929, 510, 510, 114, 2280), (696, 1929, 510, 510, 696, 2280)]
def find(name): return next(os.path.join(SRC, name + e) for e in ('.png', '.jpg') if os.path.exists(os.path.join(SRC, name + e)))
def data(name): f = find(name); return f"data:image/{'png' if f.endswith('png') else 'jpeg'};base64,{brand.b64(f)}"
def sky(g, phase, look):
    c = brand.colours(g, phase, look); own = 'philosophical' in look; far, near = (c[5], c[6]) if own else (c[3], c[4])
    return f"""<svg style="position:absolute;inset:0" width="1320" height="2868" viewBox="0 0 1320 2868"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{c[0]}"/><stop offset=".5" stop-color="{c[1]}"/><stop offset=".8" stop-color="{c[2]}"/></linearGradient></defs>
<rect width="1320" height="2868" fill="url(#s)"/>{brand.stars(1320, 1500) if phase == 'night' else ''}<path fill="{far}" d="M0 2210C190 2090 420 2200 680 2150S1130 2010 1320 2110V2868H0z"/><path fill="{near}" d="M0 2500C260 2380 470 2500 760 2440S1160 2380 1320 2430V2868H0z"/></svg>"""
def page(g, name, head, line, phase, look, plus):
    if 'widgets' in name:
        pic = data(name); body = ''.join(f'<div class="w" style="left:{l}px;top:{t}px;width:{w}px;height:{h}px;border-radius:72px;background:url({pic}) -{x}px -{y}px / 1320px 2868px"></div>' for x, y, w, h, l, t in CUTS)
    else:
        top = 760 if 'figure' in name else 520; body = f'<img class="phone" style="top:{top}px" src="{data(name)}">'
        if 'figure' in name:   # all eight, standing on the phone
            body = f'<svg style="position:absolute;left:0;top:{top - 262}px" width="1320" height="260" viewBox="0 0 1320 260">' + ''.join(f'<g transform="translate({250 + i * 117} 247) scale(2.15)">{brand.figure(g, w, "fm"[i % 2], "#1b2140", .08)}</g>' for i, w in enumerate(brand.WHO)) + '</svg>' + body
    return f"""<!DOCTYPE html><meta charset=utf-8><style>{brand.FACE}
*{{margin:0;box-sizing:border-box}} body{{width:1320px;height:2868px;overflow:hidden;color:#fff;text-align:center;font-family:P;position:relative}}
h1{{position:relative;font:700 136px/1 B;padding:150px 40px 0;letter-spacing:-.5px}} p{{position:relative;font-size:50px;line-height:1.3;color:rgba(255,255,255,.9);margin-top:26px}} .tag{{position:absolute;top:70px;left:0;right:0;font-size:40px;z-index:1;color:rgba(255,255,255,.88)}}
.phone{{position:absolute;left:130px;width:1060px;border-radius:92px;box-shadow:0 0 0 14px rgba(8,10,20,.94),0 60px 120px rgba(5,8,20,.5)}}
.w{{position:absolute;box-shadow:0 30px 70px rgba(0,0,0,.45)}}</style>{sky(g, phase, look)}{'<div class=tag>With Vigilia Plus</div>' if plus else ''}<h1>{head}</h1><p>{line}</p>{body}"""
if __name__ == '__main__':
    with sync_playwright() as p:
        b = brand.chrome(p); a = brand.app(b); a.goto(a.home); g = b.new_page(viewport={'width': 1320, 'height': 2868})
        for i, s in enumerate(SHOTS, 1):
            try: find(s[0])
            except StopIteration: print('no photograph:', s[0]); continue
            g.set_content(page(a, *s)); g.evaluate('document.fonts.ready'); g.wait_for_timeout(300); g.screenshot(path=os.path.join(OUT, f'{i}.png')); print(i, s[1])
        b.close()
