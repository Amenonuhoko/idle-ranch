"""M004 direction round: writes one standalone 375x812 page per option next to this file. Then: render.ps1.
Same data in every option (level 12 ranch, Moon Slime x9, 2.51M coins). 3D renders come from the scratch dev server
(?gallery=<id>&turn=0.15 and ?demo&hour=14, saved via window.__ranch.snap) and live in ../out/m004dir/r/."""
import os

HERE = os.path.dirname(os.path.abspath(__file__))
R = "../out/m004dir/r/"
ART = "../../../public/art/"
WORLD = R + "m004dir_world_day.png"

CSS = """
:root{--wood:#c99a6b;--wood2:#bf8f60;--ink:#5b4636;--shadow:#3d2c20;--wt:#fff4ee;--ui:#fff4ee;--card:#fff;--accent:#e98a8a;--accent2:#d06f6f;
--text:#4d3b4a;--muted:#8e7a8a;--g2:#c4d3a8;--tree:#8db58a;--gold:#ffd166;--gold2:#e9a23b;--lav:#c7b5ee}
*{box-sizing:border-box}
html,body{margin:0}
body{width:375px;height:812px;overflow:hidden;position:relative;font-family:'Segoe UI','Trebuchet MS',sans-serif;color:var(--text);background:#d6e2bd}
.world{position:absolute;inset:0;background:url(%WORLD%) center/375px 812px}
.dim{position:absolute;inset:0;background:#2c1f3a55}
.hud{position:absolute;left:12px;right:12px;top:10px;display:flex;gap:7px;z-index:3}
.hud2{top:48px}
.pill{display:flex;align-items:center;gap:6px;height:30px;padding:0 11px;border-radius:15px;background:#fffffff2;font-weight:800;font-size:14px}
.pill small{font-size:11px;color:var(--muted)}
.pill.r{margin-left:auto;color:var(--muted);font-size:12.5px}
.coin{width:17px;height:17px;border-radius:50%;background:var(--gold);border:2.5px solid var(--gold2);box-shadow:inset 0 0 0 2px #fff6}
.xp{width:40px;height:7px;border-radius:4px;background:var(--g2);overflow:hidden}.xp i{display:block;width:26%;height:100%;background:var(--accent)}
.goals{background:var(--accent);color:#fff}
.panel{position:absolute;left:12px;right:12px;background:var(--ui);border:2.5px solid var(--ink);border-radius:14px;box-shadow:0 3px 0 var(--shadow),0 6px 12px #0003;overflow:hidden;z-index:4}
.plank{position:relative;height:52px;display:flex;align-items:center;padding:0 56px 0 16px;font-size:20px;font-weight:800;color:var(--wt);text-shadow:0 1px 0 var(--ink);
border-bottom:2.5px solid var(--ink);background:repeating-linear-gradient(180deg,var(--wood) 0 7px,var(--wood2) 7px 9px)}
.plank:before,.plank:after{content:'';position:absolute;top:7px;width:5px;height:5px;border-radius:50%;background:var(--ink)}.plank:before{left:6px}.plank:after{right:6px}
.x{position:absolute;right:4px;top:4px;width:44px;height:44px;border:2.5px solid var(--ink);border-radius:12px;box-shadow:0 2px 0 var(--shadow);display:grid;place-items:center;
color:var(--wt);font-weight:800;font-size:18px;text-shadow:0 1px 0 var(--ink);background:repeating-linear-gradient(180deg,var(--wood) 0 7px,var(--wood2) 7px 9px);z-index:2}
.crop{position:relative;overflow:hidden;flex:none}
.crop img{position:absolute;display:block}
.round{border-radius:50%}
.btn{border:2.5px solid var(--ink);border-radius:14px;background:var(--accent);color:#fff;font-weight:800;text-shadow:0 1px 0 #0003;box-shadow:0 4px 0 var(--accent2),0 6px 0 var(--ink);
display:flex;flex-direction:column;align-items:center;justify-content:center;position:relative}
.btn.press{transform:translateY(4px);box-shadow:0 0 0 var(--accent2),0 2px 0 var(--ink)}
.note{position:absolute;font-family:'Segoe Print','Comic Sans MS',cursive;font-size:12.5px;line-height:1.25;color:#fff;background:#3b2a45e6;border:2px dashed #ffe9a8;border-radius:12px;padding:6px 9px;z-index:6}
.note b{color:#ffe08a;font-family:'Segoe UI',sans-serif;font-weight:900;margin-right:4px}
.tagline{position:absolute;left:0;right:0;bottom:0;z-index:7;background:#2c1f3aee;color:#ffe9a8;font-weight:800;font-size:12px;text-align:center;padding:7px 10px;letter-spacing:.3px}
svg.ar{position:absolute;inset:0;z-index:5;pointer-events:none}
"""

def page(name, body, wh="375x812"):
    html = f"""<!doctype html><html><head><meta charset="utf-8"><title>{name}</title><style>{CSS.replace('%WORLD%', WORLD)}</style></head>
<body>{body}<script>document.documentElement.setAttribute("data-wh","{wh}")</script></body></html>"""
    open(os.path.join(HERE, name + ".html"), "w", encoding="utf-8").write(html)

def r3d(cid, size, cls="", style=""):
    """A square crop of the gallery render (960px canvas; creature sits in x 255..705, y 0..450)."""
    s = size / 450
    return (f'<div class="crop {cls}" style="width:{size}px;height:{size}px;{style}"><img src="{R}m004dir_r_{cid}.png" '
            f'style="width:{960*s:.1f}px;left:{-255*s:.1f}px;top:{-2*s:.1f}px"></div>')

def hud(day="Day 14:00"):
    return f"""<div class="hud"><div class="pill"><i class="coin"></i>2.51M <small>662/s</small></div><div class="pill">&#9733; 14</div><div class="pill r">{day}</div></div>
<div class="hud hud2"><div class="pill">Lv 12 <span class="xp"><i></i></span></div><div class="pill goals">Goals 2/3</div></div>"""

def tag(text):
    return f'<div class="tagline">{text}</div>'

# ---------------------------------------------------------------- Barn
BARN_WALL = "repeating-linear-gradient(90deg,#b5574a 0 34px,#a64c40 34px 36px)"

def barn_world():
    body = f"""<div class="world" style="filter:blur(2px) brightness(.8)"></div>
<div style="position:absolute;left:0;right:0;top:0;height:470px;background:{BARN_WALL};border-bottom:6px solid #6e3a2f"></div>
<div style="position:absolute;left:0;right:0;top:118px;height:14px;background:#7a4a34;box-shadow:0 4px 0 #0002"></div>
<div style="position:absolute;left:28px;top:150px;width:70px;height:70px;background:#bfe0f5;border:6px solid #f3e3d0;border-radius:6px;box-shadow:inset 0 -18px 0 #9bd18a"></div>
<div style="position:absolute;right:30px;top:150px;width:54px;height:110px;background:repeating-linear-gradient(0deg,#e9c46a 0 6px,#d9a94a 6px 8px);border:3px solid var(--ink);border-radius:8px 8px 4px 4px" title="hay bales"></div>
<div style="position:absolute;left:0;right:0;top:470px;bottom:0;background:repeating-linear-gradient(170deg,#e8cf8e 0 5px,#d9bb74 5px 7px)"></div>
<div style="position:absolute;left:160px;top:136px;width:56px;height:56px;border-radius:50%;background:radial-gradient(#ffe7a0,#ffd16600 70%)"></div>
<svg style="position:absolute;left:96px;top:220px;z-index:2;overflow:visible" width="184" height="250" viewBox="0 0 184 250">
 <path d="M60 20 h64 l10 -16 M60 20 l-10 -16" stroke="#5b4636" stroke-width="4" fill="none"/>
 <rect x="22" y="20" width="140" height="200" rx="16" fill="#d9a066" stroke="#5b4636" stroke-width="4"/>
 <rect x="22" y="20" width="140" height="200" rx="16" fill="url(#pl)" opacity=".35"/>
 <defs><pattern id="pl" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="2" fill="#5b4636"/></pattern></defs>
 <circle cx="92" cy="84" r="44" fill="#fff4ee" stroke="#5b4636" stroke-width="4"/>
 <path d="M92 112 C60 90 64 62 80 62 C88 62 92 70 92 74 C92 70 96 62 104 62 C120 62 124 90 92 112Z" fill="#e98a8a" stroke="#5b4636" stroke-width="3.5"/>
 <path d="M92 84 L118 56" stroke="#5b4636" stroke-width="4" stroke-linecap="round"/>
 <rect x="30" y="146" width="124" height="40" rx="10" fill="#7a4a34" stroke="#5b4636" stroke-width="4"/>
 <text x="92" y="172" text-anchor="middle" font-family="Segoe UI" font-weight="900" font-size="11.5" fill="#ffe9a8">MATCH-O-MATIC</text>
 <rect x="128" y="-6" width="12" height="30" rx="6" fill="#8e7a8a" stroke="#5b4636" stroke-width="3.5"/>
 <circle cx="134" cy="-8" r="11" fill="#e98a8a" stroke="#5b4636" stroke-width="3.5"/>
 <path d="M70 230 q22 22 44 0" fill="#f6e3b8" stroke="#5b4636" stroke-width="4"/>
</svg>
<div style="position:absolute;left:10px;top:300px;z-index:3">
 <div style="width:118px;height:30px;margin:118px 0 0;border-radius:50%;background:#e9c46a;border:3px solid var(--ink);position:absolute"></div>
 {r3d('slime', 130, 'round', 'border:3px solid var(--ink);position:relative')}</div>
<div style="position:absolute;right:10px;top:300px;z-index:3">
 <div style="width:118px;height:30px;margin:118px 0 0;border-radius:50%;background:#e9c46a;border:3px solid var(--ink);position:absolute"></div>
 {r3d('dragon', 130, 'round', 'border:3px solid var(--ink);position:relative')}</div>
<div style="position:absolute;left:150px;top:520px;width:76px;height:40px;border-radius:50%;background:#a9773f;border:3px solid var(--ink);z-index:3"></div>
<div style="position:absolute;left:168px;top:478px;width:40px;height:54px;border-radius:50% 50% 46% 46%/60% 60% 40% 40%;background:radial-gradient(circle at 35% 30%,#fff,#9fcdf2);border:3px solid var(--ink);z-index:4"></div>
<div style="position:absolute;left:186px;top:440px;font-size:22px;color:#e98a8a;z-index:4;text-shadow:0 1px 0 var(--ink)">&#10084;</div>
{hud()}
<div class="note" style="left:12px;top:92px;width:175px"><b>1</b>Tap the barn on the ranch: the roof lifts and the camera drops inside.</div>
<div class="note" style="left:12px;top:575px;width:165px"><b>2</b>Drag two creatures onto the hay pads (or tap two in the field, as now).</div>
<div class="note" style="right:12px;top:575px;width:170px"><b>3</b>Pull the lever: the machine shakes, hearts puff out of the chimney.</div>
<div class="note" style="left:90px;top:665px;width:200px"><b>4</b>An egg rolls into the nest. A hint says what it might be: "Frost Drake?"</div>
<div style="position:absolute;left:12px;bottom:40px;z-index:6" class="btn"><span style="padding:9px 14px;font-size:14px">&#8592; Ranch</span></div>
{tag("A &middot; IN THE WORLD: the 3D barn interior (sketch)")}"""
    page("barn_world", body)

def barn_menu():
    picks = [("slime", "Moon Slime", 9, True), ("dragon", "Ember Drake", 7, True), ("unicorn", "Pearl Unicorn", 4, False),
             ("phoenix", "Cinder Phoenix", 2, False), ("mint_slime", "Mint Slime", 2, False), ("rose_slime", "Rose Slime", 1, False)]
    chips = "".join(
        f'<div style="display:flex;flex-direction:column;align-items:center;gap:2px;width:56px;font-size:10.5px;font-weight:700;text-align:center;line-height:1.1">'
        f'{r3d(c, 50, "round", "border:2.5px solid " + ("var(--accent)" if sel else "var(--ink)") + (";box-shadow:0 0 0 3px #e98a8a66" if sel else ""))}'
        f'<span>{n.split()[0]}<br><small style="color:var(--muted)">x{k}</small></span></div>' for c, n, k, sel in picks)
    body = f"""<div class="world"></div><div class="dim"></div>{hud()}
<div class="panel" style="top:92px;padding-bottom:16px"><div class="plank">The Barn</div><div class="x">&#10005;</div>
 <div style="position:relative;height:250px;background:{BARN_WALL};border-bottom:5px solid #6e3a2f">
  <div style="position:absolute;left:0;right:0;bottom:0;height:56px;background:repeating-linear-gradient(170deg,#e8cf8e 0 5px,#d9bb74 5px 7px)"></div>
  <div style="position:absolute;left:14px;top:22px;text-align:center;color:#fff;font-weight:800;font-size:12px;text-shadow:0 1px 0 var(--ink)">
   {r3d('slime', 104, 'round', 'border:3px solid var(--ink);box-shadow:0 0 0 4px #e98a8a')}<div style="margin-top:6px">Moon Slime</div></div>
  <div style="position:absolute;right:14px;top:22px;text-align:center;color:#fff;font-weight:800;font-size:12px;text-shadow:0 1px 0 var(--ink)">
   {r3d('dragon', 104, 'round', 'border:3px solid var(--ink);box-shadow:0 0 0 4px #e98a8a')}<div style="margin-top:6px">Ember Drake</div></div>
  <div style="position:absolute;left:50%;top:20px;width:90px;margin-left:-45px;text-align:center">
   <div style="width:70px;height:88px;margin:0 auto;border-radius:50% 50% 46% 46%/60% 60% 40% 40%;background:radial-gradient(circle at 35% 30%,#fff,#9fcdf2);border:3px solid var(--ink);display:grid;place-items:center;font-size:30px;font-weight:900;color:#5b4636">?</div>
   <div style="margin-top:6px;background:#fff4ee;border:2px solid var(--ink);border-radius:10px;padding:3px 4px;font-size:11px;font-weight:800">Frost Drake?</div>
  </div>
  <div style="position:absolute;left:120px;top:40px;color:#ffd5d5;font-size:18px;text-shadow:0 1px 0 var(--ink)">&#10084;</div>
  <div style="position:absolute;right:120px;top:52px;color:#ffd5d5;font-size:14px;text-shadow:0 1px 0 var(--ink)">&#10084;</div>
  <div style="position:absolute;left:0;right:0;bottom:12px;text-align:center;font-weight:800;font-size:13px;color:var(--ink)">
   Match <span style="color:#e05a5a;letter-spacing:2px">&#10084;&#10084;&#10084;&#9825;&#9825;</span> &middot; egg in 2 h &middot; 1 in 4 odd colour</div>
 </div>
 <div style="padding:10px 12px 0">
  <div style="font-size:12px;font-weight:800;color:var(--muted);margin-bottom:6px">TAP TWO TO SEAT THEM</div>
  <div style="display:flex;gap:2px;justify-content:space-between">{chips}</div>
  <div class="btn" style="height:58px;margin:16px 0 12px;font-size:19px">Pull the lever!<span style="font-size:11px;font-weight:700;opacity:.9">the machine does a little dance</span></div>
  <div style="display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--muted);font-weight:700">Nests
   <span style="width:34px;height:22px;border-radius:50%;background:#a9773f;border:2.5px solid var(--ink)"></span>
   <span style="width:34px;height:22px;border-radius:50%;background:#e7dccf;border:2.5px dashed #b9a99a"></span>
   <span style="width:34px;height:22px;border-radius:50%;background:#e7dccf;border:2.5px dashed #b9a99a"></span> 1 free, 2 to unlock</div>
 </div></div>
{tag("B &middot; A JUICIER MENU: the matchmaker machine")}"""
    page("barn_menu", body)

# ---------------------------------------------------------------- Shop
def price(text, x, y, name):
    return (f'<div style="position:absolute;left:{x}px;top:{y}px;z-index:5;transform:rotate(-4deg);text-align:center">'
            f'<div style="background:#fff4ee;border:2.5px solid var(--ink);border-radius:8px;padding:2px 7px;font-weight:900;font-size:12px;box-shadow:0 2px 0 var(--shadow)">'
            f'<i class="coin" style="display:inline-block;width:11px;height:11px;border-width:2px;vertical-align:-1px"></i> {text}</div>'
            f'<div style="font-size:10px;font-weight:800;color:#fff;text-shadow:0 1px 2px #000">{name}</div></div>')

def shop_world():
    body = f"""<div class="world"></div>{hud()}
{price('44', 200, 520, 'Moon Slime')}{price('350', 40, 540, 'Ember Drake')}{price('2.33K', 318, 410, 'Pearl Unicorn')}{price('16K', 150, 600, 'Phoenix')}
<div style="position:absolute;left:236px;top:142px;z-index:5;transform:rotate(3deg);background:#fff4ee;border:2.5px solid var(--ink);border-radius:6px;padding:3px 8px;font-weight:900;font-size:12px;box-shadow:0 2px 0 var(--shadow)">FOR SALE &middot; <i class="coin" style="display:inline-block;width:11px;height:11px;border-width:2px;vertical-align:-1px"></i> 1.2M</div>
<svg style="position:absolute;left:176px;top:596px;z-index:4" width="196" height="170" viewBox="0 0 196 170">
 <path d="M8 40 h180 l-10 -32 h-160Z" fill="#fff4ee" stroke="#5b4636" stroke-width="4"/>
 <path d="M26 8 l-10 32 M58 8 l-6 32 M92 8 v32 M126 8 l6 32 M160 8 l10 32" stroke="#e98a8a" stroke-width="12"/>
 <path d="M8 40 h180 l-10 -32 h-160Z" fill="none" stroke="#5b4636" stroke-width="4"/>
 <path d="M8 40 q11 14 22 0 q11 14 22 0 q11 14 22 0 q11 14 22 0 q11 14 22 0 q11 14 22 0 q11 14 22 0 q11 14 22 0" fill="#e98a8a" stroke="#5b4636" stroke-width="3.5"/>
 <rect x="20" y="52" width="10" height="90" fill="#9c7a8c" stroke="#5b4636" stroke-width="3"/><rect x="166" y="52" width="10" height="90" fill="#9c7a8c" stroke="#5b4636" stroke-width="3"/>
 <path d="M80 112 q18 -60 36 0Z" fill="#6d5a8a" stroke="#5b4636" stroke-width="4"/><circle cx="93" cy="92" r="2.5" fill="#ffe08a"/><circle cx="103" cy="92" r="2.5" fill="#ffe08a"/>
 <rect x="10" y="108" width="176" height="40" rx="6" fill="#c99a6b" stroke="#5b4636" stroke-width="4"/>
 <circle cx="164" cy="122" r="5" fill="#ffd166" stroke="#e9a23b" stroke-width="2"/><circle cx="152" cy="128" r="5" fill="#ffd166" stroke="#e9a23b" stroke-width="2"/>
 <text x="98" y="134" text-anchor="middle" font-family="Segoe UI" font-weight="900" font-size="14" fill="#fff4ee">MERCHANT</text>
</svg>
<div style="position:absolute;left:20px;top:640px;z-index:6;max-width:150px;background:#fff;border:2.5px solid var(--ink);border-radius:14px 14px 4px 14px;padding:6px 9px;font-size:12px;font-weight:700">"Fresh slimes! Barely sticky. Don't ask where I get them."</div>
<div class="note" style="left:12px;top:92px;width:200px"><b>1</b>A merchant cart parks by the path. Creatures for sale wander in the pen with price tags.</div>
<div class="note" style="left:14px;top:400px;width:150px"><b>2</b>Tap one to buy it. Hold to buy 10. It hops out of the pen to you.</div>
<div class="note" style="right:10px;top:200px;width:120px"><b>3</b>Land: a FOR SALE sign on each locked plot.</div>
{tag("A &middot; IN THE WORLD: a merchant cart and price tags (sketch)")}"""
    page("shop_world", body)

def shop_menu():
    rows = [("slime", "Moon Slime", "Owned 9 &middot; 1.8/s each", [("x1", "44"), ("x10", "1.04K"), ("Max 55", "2.21M")], "#c7b5ee", -1),
            ("dragon", "Ember Drake", "Owned 7 &middot; 14/s each", [("x1", "350"), ("x10", "8.24K"), ("Max 43", "2.40M")], "#8fcf9a", 1),
            ("unicorn", "Pearl Unicorn", "Owned 4 &middot; 88/s each", [("x1", "2.33K"), ("x10", "54.7K"), ("Max 31", "2.17M")], "#f4b6d2", -1)]
    out = ""
    for cid, name, sub, buys, col, pressed in rows:
        bs = ""
        for i, (a, b) in enumerate(buys):
            pop = '<div style="position:absolute;top:-22px;left:50%;transform:translateX(-50%) rotate(-6deg);font-weight:900;font-size:16px;color:#fff;text-shadow:0 2px 0 var(--ink),0 0 4px var(--ink)">+1!</div>' if i == pressed else ""
            bs += (f'<div class="btn{" press" if i == pressed else ""}" style="flex:1;height:50px;font-size:15px">{pop}{a}'
                   f'<span style="font-size:11px;display:flex;gap:3px;align-items:center"><i class="coin" style="width:10px;height:10px;border-width:2px"></i>{b}</span></div>')
        burst = ""
        if pressed == 1:
            burst = "".join(f'<i class="coin" style="position:absolute;left:{x}px;top:{y}px;width:12px;height:12px;border-width:2px;z-index:3"></i>' for x, y in [(196, 72), (222, 62), (248, 76), (170, 64)])
        out += (f'<div style="position:relative;background:#fff;border:2.5px solid var(--ink);border-radius:16px;padding:10px;margin-bottom:12px;box-shadow:0 3px 0 #e5d6cc">{burst}'
                f'<div style="display:flex;gap:10px;align-items:center;margin-bottom:12px">'
                f'<div style="padding:3px;border-radius:50%;background:{col};border:2.5px solid var(--ink)">{r3d(cid, 58, "round")}</div>'
                f'<div style="flex:1"><div style="font-weight:900;font-size:16px">{name}</div><div style="font-size:12px;color:var(--muted);font-weight:600">{sub}</div></div></div>'
                f'<div style="display:flex;gap:8px">{bs}</div></div>')
    body = f"""<div class="world"></div><div class="dim"></div>{hud()}
<div class="panel" style="top:92px;bottom:20px"><div class="plank">Shop</div><div class="x">&#10005;</div>
 <div style="display:flex;gap:10px;align-items:center;padding:10px 12px;background:repeating-linear-gradient(90deg,#6d5a8a 0 20px,#64527f 20px 22px);border-bottom:2.5px solid var(--ink)">
  <svg width="46" height="46" viewBox="0 0 46 46"><circle cx="23" cy="23" r="21" fill="#4a3d63" stroke="#5b4636" stroke-width="3"/><path d="M8 40 q15 -46 30 0Z" fill="#6d5a8a" stroke="#2c1f3a" stroke-width="3"/><circle cx="19" cy="26" r="2.5" fill="#ffe08a"/><circle cx="27" cy="26" r="2.5" fill="#ffe08a"/></svg>
  <div style="flex:1;background:#fff;border:2.5px solid var(--ink);border-radius:12px 12px 12px 4px;padding:6px 9px;font-size:12px;font-weight:700">"Fresh slimes! Barely sticky. Don't ask where I get them."</div></div>
 <div style="display:flex;gap:8px;padding:12px 12px 10px">
  <div style="flex:1;text-align:center;padding:8px;border:2.5px solid var(--ink);border-radius:12px;font-weight:800;background:#fff;color:var(--muted)">Land</div>
  <div style="flex:1;text-align:center;padding:8px;border:2.5px solid var(--ink);border-radius:12px;font-weight:800;color:var(--wt);text-shadow:0 1px 0 var(--ink);background:repeating-linear-gradient(180deg,#e9a0a0 0 7px,#df9090 7px 9px);box-shadow:0 3px 0 var(--shadow)">Creatures</div></div>
 <div style="padding:6px 12px">{out}</div></div>
{tag("B &middot; A JUICIER MENU: chunky catalogue with a merchant")}"""
    page("shop_menu", body)

# ---------------------------------------------------------------- Creature page
LORE = "Moon Slimes drip off the moon on clear nights and land in whatever bucket you left out. Scholars agree they are not bits of the moon. The slimes disagree, loudly, at 3 a.m."
FACTS = ["Weighs exactly as much as it feels like weighing.", "The star is not attached. Nobody has asked it to explain.", "Glows brighter when you are sad. Studies are ongoing."]

def page_world():
    body = f"""<div class="world" style="background-size:900px 1949px;background-position:-330px -320px;filter:blur(3px)"></div>
<div style="position:absolute;left:17px;top:150px;width:340px;height:340px;z-index:2;-webkit-mask-image:radial-gradient(circle,#000 45%,transparent 68%);mask-image:radial-gradient(circle,#000 45%,transparent 68%)">{r3d('slime', 340)}</div>
<svg class="ar" viewBox="0 0 375 812"><path d="M70 500 q118 60 236 0" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="2 9" stroke-linecap="round"/><path d="M296 488 l12 10 -14 6" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>
<div style="position:absolute;left:12px;top:12px;z-index:4" class="btn"><span style="padding:8px 12px;font-size:14px">&#8592; Ranch</span></div>
<div style="position:absolute;right:12px;top:12px;z-index:4;display:flex;gap:6px"><div class="btn"><span style="padding:8px 12px;font-size:14px">&#8249;</span></div><div class="btn"><span style="padding:8px 12px;font-size:14px">&#8250;</span></div></div>
<div style="position:absolute;left:12px;right:12px;bottom:40px;z-index:4;background:#fff4eef2;border:2.5px solid var(--ink);border-radius:18px;padding:12px 14px;box-shadow:0 3px 0 var(--shadow)">
 <div style="display:flex;align-items:baseline;gap:8px"><b style="font-size:22px">Moon Slime</b><span style="font-size:12px;color:var(--muted);font-weight:700">common &middot; 9 on your ranch &middot; 1.8/s</span></div>
 <p style="margin:6px 0 8px;font-size:13.5px;line-height:1.35">{LORE}</p>
 <div style="font-size:12.5px;background:#fff;border-radius:10px;padding:6px 9px;border:2px dashed #d9c6b8"><b style="color:var(--accent)">Fun fact:</b> {FACTS[0]}</div>
</div>
<div class="note" style="left:14px;top:76px;width:200px"><b>1</b>The camera flies to one of YOUR Moon Slimes on the ranch. Drag to circle it; it reacts.</div>
<div class="note" style="right:12px;top:168px;width:150px"><b>2</b>Swipe for the next one. Unfound ones: a shadow by the barn.</div>
{tag("A &middot; IN THE WORLD: close-up on the live creature (sketch)")}"""
    page("page_world", body)

def page_menu():
    facts = "".join(f'<div style="display:flex;gap:7px;margin-bottom:5px"><span style="flex:none;width:18px;height:18px;border-radius:50%;background:var(--accent);color:#fff;font-size:11px;font-weight:900;display:grid;place-items:center">{i+1}</span><span>{f}</span></div>' for i, f in enumerate(FACTS))
    mates = "".join(f'<div style="display:flex;align-items:center;gap:4px;background:#fff;border:2px solid var(--ink);border-radius:20px;padding:2px 8px 2px 2px;font-size:11px;font-weight:700">{r3d(c, 24, "round")}{n}</div>' for c, n in [("dragon", "Ember Drake"), ("phoenix", "Phoenix"), ("unicorn", "Unicorn")])
    body = f"""<div class="world"></div><div class="dim"></div>
<div class="panel" style="top:40px"><div class="plank">Moon Slime</div><div class="x">&#10005;</div>
 <div style="background:repeating-linear-gradient(0deg,#fffaf2 0 21px,#eadfd2 21px 22px);padding:8px 14px 14px">
  <div style="display:flex;justify-content:space-between;font-size:12.5px;font-weight:800;color:var(--accent)"><span>&#8249; Book</span><span style="color:var(--muted)">No. 001 &middot; common</span></div>
  <div style="position:relative;height:250px;display:grid;place-items:center">
   <div style="position:absolute;bottom:14px;width:210px;height:46px;border-radius:50%;background:#c99a6b;border:3px solid var(--ink);box-shadow:0 5px 0 var(--shadow)"></div>
   <div style="position:relative;top:-6px">{r3d('slime', 210, 'round', 'border:3px solid var(--ink)')}</div>
   <div style="position:absolute;left:0;bottom:-2px;font-size:11px;font-weight:800;color:var(--muted);transform:rotate(-8deg)">&#8634; drag to spin</div>
   <div style="position:absolute;right:0;top:20px;transform:rotate(8deg);border:2.5px solid #e98a8a;color:#e98a8a;border-radius:8px;padding:2px 6px;font-weight:900;font-size:11px">x9 ON RANCH</div>
  </div>
  <div style="display:flex;gap:6px;margin:4px 0 8px">
   <span style="flex:1;text-align:center;padding:6px;border-radius:10px;background:var(--accent);color:#fff;font-weight:800;font-size:13px;border:2px solid var(--ink)">Lore</span>
   <span style="flex:1;text-align:center;padding:6px;border-radius:10px;background:#fff;font-weight:800;font-size:13px;border:2px solid var(--ink)">Facts</span>
   <span style="flex:1;text-align:center;padding:6px;border-radius:10px;background:#fff;font-weight:800;font-size:13px;border:2px solid var(--ink)">Breeding</span></div>
  <p style="margin:0 0 8px;font-size:13.5px;line-height:22px">{LORE}</p>
  <div style="font-size:12.5px;line-height:1.3;transform:rotate(-1deg);background:#fff7c9;border:2px solid #e9d27a;border-radius:6px;padding:7px 8px 3px;box-shadow:0 2px 0 #d9c26a">{facts}</div>
  <div style="font-size:11.5px;font-weight:800;color:var(--muted);margin:10px 0 4px">SAID TO BREED WITH</div>
  <div style="display:flex;gap:5px;flex-wrap:wrap">{mates}</div>
 </div></div>
{tag("B &middot; A JUICIER MENU: journal page, 3D turntable")}"""
    page("page_menu", body)

# ---------------------------------------------------------------- Daily gift
def daily_world():
    coins = "".join(f'<i class="coin" style="position:absolute;left:{x}px;top:{y}px;width:{s}px;height:{s}px;z-index:4"></i>'
                    for x, y, s in [(130, 600, 16), (160, 570, 14), (196, 610, 18), (226, 580, 14), (250, 630, 16), (110, 640, 14), (180, 650, 20), (215, 662, 14), (150, 690, 16)])
    flags = "".join(f'<path d="M{20+i*30} 0 l14 0 -7 18Z" fill="{"#e98a8a" if i == 0 else "#fff4ee"}" stroke="#5b4636" stroke-width="2.5"/>' for i in range(7))
    body = f"""<div class="world"></div>{hud("Day 08:00")}
<svg style="position:absolute;left:120px;top:150px;z-index:4" width="140" height="230" viewBox="0 0 140 230">
 <path d="M40 70 L62 150 M70 64 L70 150 M100 70 L78 150" stroke="#5b4636" stroke-width="2.5"/>
 <ellipse cx="38" cy="48" rx="24" ry="30" fill="#e98a8a" stroke="#5b4636" stroke-width="3.5"/><ellipse cx="70" cy="36" rx="26" ry="32" fill="#ffd166" stroke="#5b4636" stroke-width="3.5"/><ellipse cx="102" cy="48" rx="24" ry="30" fill="#c7b5ee" stroke="#5b4636" stroke-width="3.5"/>
 <ellipse cx="30" cy="38" rx="6" ry="9" fill="#fff8"/><ellipse cx="62" cy="24" rx="6" ry="9" fill="#fff8"/>
 <rect x="38" y="150" width="64" height="58" rx="6" fill="#fff4ee" stroke="#5b4636" stroke-width="3.5"/><rect x="64" y="150" width="12" height="58" fill="#e98a8a" stroke="#5b4636" stroke-width="3"/>
 <path d="M70 150 q-22 -20 -24 0 M70 150 q22 -20 24 0" fill="none" stroke="#e98a8a" stroke-width="5"/>
</svg>
<div style="position:absolute;left:96px;top:330px;z-index:3;font-size:20px;color:#fff;text-shadow:0 0 6px #ffd166">&#10022; &nbsp; &#10022;<br>&nbsp;&nbsp;&#10022;</div>
<div style="position:absolute;left:70px;top:540px;width:240px;height:200px;border-radius:50%;background:radial-gradient(#ffd166aa,#ffd16600 65%);z-index:3"></div>
{coins}
<div style="position:absolute;left:96px;top:520px;z-index:5;font-size:34px;font-weight:900;color:#fff;text-shadow:0 3px 0 var(--ink),0 0 14px #ffd166">+199K</div>
<svg style="position:absolute;left:262px;top:236px;z-index:4" width="115" height="11" viewBox="0 0 230 22"><path d="M0 2 Q115 14 230 2" fill="none" stroke="#5b4636" stroke-width="2"/>{flags}</svg>
<div class="note" style="left:12px;top:92px;width:190px"><b>1</b>Each morning a gift floats in on balloons and drifts over the ranch.</div>
<div class="note" style="right:10px;top:300px;width:110px"><b>2</b>Tap it: pop, pop, pop. The box lands.</div>
<div class="note" style="left:12px;top:676px;width:240px"><b>3</b>Coins rain on the grass and roll to your counter. Streak: one more flag on the barn bunting (7 = big box).</div>
{tag("A &middot; IN THE WORLD: balloon gift over the ranch (sketch)")}"""
    page("daily_world", body)

BOX = '<svg width="{w}" height="{w}" viewBox="0 0 24 24"><rect x="3" y="9" width="18" height="12" rx="2" fill="{f}" stroke="#5b4636" stroke-width="2"/><rect x="2" y="6" width="20" height="5" rx="1.5" fill="{f}" stroke="#5b4636" stroke-width="2"/><rect x="10.5" y="6" width="3" height="15" fill="#e98a8a"/></svg>'

def daily_menu():
    days = ""
    for i in range(7):
        big = i == 6
        st = ("background:#ffd166;" if big else "background:#fff;") + ("box-shadow:0 0 0 3px #e98a8a,0 0 14px #ffd166;" if i == 0 else "")
        days += (f'<div style="flex:{1.6 if big else 1};height:{62 if big else 52}px;border:2.5px solid var(--ink);border-radius:10px;{st}display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:10px;font-weight:800;color:var(--muted)">'
                 f'' + BOX.format(w=30 if big else 22, f='#ffd166' if big else '#fff4ee') + f'{"TODAY" if i == 0 else ("DAY 7" if big else f"DAY {i+1}")}</div>')
    rays = "".join(f'<div style="position:absolute;left:50%;top:50%;width:440px;height:34px;margin:-17px 0 0 -220px;background:linear-gradient(90deg,transparent,#ffe9a855 30%,#ffe9a855 70%,transparent);transform:rotate({a}deg)"></div>' for a in range(0, 180, 22))
    conf = "".join(f'<i style="position:absolute;left:{x}px;top:{y}px;width:8px;height:12px;background:{c};transform:rotate({r}deg);border-radius:2px;z-index:5"></i>'
                   for x, y, c, r in [(60, 150, "#e98a8a", 20), (300, 170, "#c7b5ee", -30), (90, 260, "#ffd166", 50), (280, 280, "#8fcf9a", 10), (40, 330, "#c7b5ee", -10), (330, 350, "#e98a8a", 40), (150, 120, "#8fcf9a", -40), (240, 130, "#ffd166", 70)])
    body = f"""<div class="world"></div><div style="position:absolute;inset:0;background:#2c1f3acc"></div>{hud()}
<div style="position:absolute;left:0;right:0;top:120px;height:330px;overflow:hidden;z-index:2">{rays}</div>{conf}
<div style="position:absolute;left:50%;top:116px;transform:translateX(-50%);z-index:5;padding:8px 30px;font-size:22px;font-weight:900;color:var(--wt);text-shadow:0 2px 0 var(--ink);
 border:2.5px solid var(--ink);border-radius:8px;background:repeating-linear-gradient(180deg,#e9a0a0 0 7px,#df9090 7px 9px);box-shadow:0 3px 0 var(--shadow);white-space:nowrap">Daily gift!</div>
<svg style="position:absolute;left:107px;top:180px;z-index:4" width="160" height="200" viewBox="0 0 160 200">
 <path d="M20 40 l60 -30 60 30 -60 30Z" fill="#fff4ee" stroke="#5b4636" stroke-width="4" transform="rotate(-14 80 40) translate(-6 -18)"/>
 <rect x="22" y="80" width="116" height="100" rx="8" fill="#fff4ee" stroke="#5b4636" stroke-width="4"/>
 <rect x="70" y="80" width="20" height="100" fill="#e98a8a" stroke="#5b4636" stroke-width="3.5"/>
 <circle cx="56" cy="70" r="12" fill="#ffd166" stroke="#e9a23b" stroke-width="3"/><circle cx="80" cy="60" r="14" fill="#ffd166" stroke="#e9a23b" stroke-width="3"/><circle cx="104" cy="72" r="12" fill="#ffd166" stroke="#e9a23b" stroke-width="3"/>
</svg>
<div style="position:absolute;left:0;right:0;top:384px;text-align:center;z-index:5;font-size:44px;font-weight:900;color:#fff;text-shadow:0 3px 0 var(--ink),0 0 18px #ffd166">+199K</div>
<div style="position:absolute;left:0;right:0;top:440px;text-align:center;z-index:5;font-weight:800;color:#ffe9a8">Day 1 of your streak</div>
<div class="panel" style="top:480px;padding:14px 12px 16px"><div style="display:flex;gap:5px;align-items:flex-end">{days}</div>
 <div style="text-align:center;font-size:12.5px;color:var(--muted);font-weight:700;margin:10px 0 12px">Tomorrow's box is bigger. Day 7: the golden crate.</div>
 <div class="btn" style="height:56px;font-size:19px">Collect!</div></div>
{tag("B &middot; A JUICIER MENU: gift box reveal and a 7-day row")}"""
    page("daily_menu", body)

# ---------------------------------------------------------------- Icons
BOOK = [("slime", "Moon Slime"), ("dragon", "Ember Drake"), ("unicorn", "Pearl Unicorn"), ("phoenix", "Cinder Phoenix"), ("mint_slime", "Mint Slime"), ("rose_slime", "Rose Slime")]
SVGART = {"slime": "slime", "dragon": "dragon", "unicorn": "unicorn", "phoenix": "phoenix", "mint_slime": "slime2", "rose_slime": "slime3"}

NEW_SLIME = """<svg viewBox="0 0 120 120" width="{s}" height="{s}"><defs><radialGradient id="g" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#efe6ff"/><stop offset=".55" stop-color="#c7b5ee"/><stop offset="1" stop-color="#9d86d6"/></radialGradient></defs>
<path d="M60 40 Q61 26 58 17" stroke="#5b4636" stroke-width="3.4" fill="none" stroke-linecap="round"/>
<path d="M58 6 l3.2 6.6 7.2.8 -5.4 5 1.6 7.2 -6.6-3.6 -6.6 3.6 1.6-7.2 -5.4-5 7.2-.8Z" fill="#ffd166" stroke="#5b4636" stroke-width="3.2" stroke-linejoin="round"/>
<path d="M18 86 C14 58 32 38 60 38 C88 38 106 58 102 86 C104 96 96 100 90 96 C86 104 76 104 72 98 C66 104 54 104 48 98 C44 104 34 104 30 96 C24 100 16 96 18 86Z" fill="url(#g)" stroke="#5b4636" stroke-width="3.4" stroke-linejoin="round"/>
<ellipse cx="40" cy="54" rx="9" ry="5" fill="#fff" opacity=".85" transform="rotate(-28 40 54)"/>
<ellipse cx="48" cy="70" rx="4.6" ry="6.4" fill="#4a3b2d"/><ellipse cx="74" cy="70" rx="4.6" ry="6.4" fill="#4a3b2d"/><circle cx="49.6" cy="67.4" r="1.8" fill="#fff"/><circle cx="75.6" cy="67.4" r="1.8" fill="#fff"/>
<path d="M56 80 q5 5 10 0" stroke="#4a3b2d" stroke-width="2.6" fill="none" stroke-linecap="round"/>
<ellipse cx="37" cy="80" rx="6" ry="3.4" fill="#ff9db0"/><ellipse cx="85" cy="80" rx="6" ry="3.4" fill="#ff9db0"/>
<circle cx="92" cy="46" r="2" fill="#fff"/><circle cx="98" cy="54" r="1.3" fill="#fff"/></svg>"""

def icons(kind):
    cells = ""
    for i, (cid, name) in enumerate(BOOK):
        if kind == "3d":
            pic = r3d(cid, 86, "", "border-radius:14px")
        else:
            inner = NEW_SLIME.format(s=78) if cid == "slime" else f'<img src="{ART}{SVGART[cid]}.svg" width="78" height="78">'
            pic = (f'<div style="width:86px;height:86px;border-radius:14px;display:grid;place-items:center;background:radial-gradient(circle,#fff 40%,#f6e7f3)">'
                   f'<div style="filter:drop-shadow(2.5px 0 0 #fff) drop-shadow(-2.5px 0 0 #fff) drop-shadow(0 2.5px 0 #fff) drop-shadow(0 -2.5px 0 #fff) drop-shadow(0 3px 3px #0003)">{inner}</div></div>')
        cells += (f'<div style="background:#fff;border:2.5px solid var(--ink);border-radius:16px;padding:5px 5px 6px;text-align:center;font-weight:800;font-size:12.5px;box-shadow:0 3px 0 #e5d6cc">{pic}<div style="margin-top:5px">{name}</div></div>')
    for _ in range(3):
        cells += '<div style="background:#fff;border:2.5px solid #e5d6cc;border-radius:16px;padding:5px;text-align:center;font-weight:800;color:#c9b9c4"><div style="height:86px;border-radius:14px;background:#f1e8ee;display:grid;place-items:center;font-size:30px">?</div><div style="margin-top:5px">???</div></div>'
    shoprow_icon = r3d("slime", 54, "round") if kind == "3d" else f'<div style="filter:drop-shadow(2px 0 0 #fff) drop-shadow(-2px 0 0 #fff) drop-shadow(0 2px 0 #fff) drop-shadow(0 -2px 0 #fff)">{NEW_SLIME.format(s=54)}</div>'
    note = ("Every icon is a still taken from the creature's own 3D model, in the ranch's light. New creatures get an icon for free."
            if kind == "3d" else "Hand-drawn sticker art (Moon Slime redrawn as a sample; the others are today's art in the new sticker frame). Each new creature needs a drawing.")
    label = "A &middot; RENDERED FROM OUR 3D MODELS" if kind == "3d" else "B &middot; NEW ILLUSTRATED 2D ICONS"
    body = f"""<div class="world"></div><div class="dim"></div>{hud()}
<div class="panel" style="top:92px"><div class="plank">Creature Book</div><div class="x">&#10005;</div>
 <div style="padding:10px 12px">
  <div style="font-size:12.5px;color:var(--muted);font-weight:700;margin-bottom:8px">Discovered 6 of 12</div>
  <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">{cells}</div>
  <div style="font-size:11.5px;font-weight:800;color:var(--muted);margin:12px 0 5px">SAME ICON, SMALL (SHOP ROW)</div>
  <div style="display:flex;gap:10px;align-items:center;background:#fff;border:2.5px solid var(--ink);border-radius:14px;padding:6px 10px">{shoprow_icon}<div><b>Moon Slime</b><div style="font-size:12px;color:var(--muted)">Owned 9 &middot; 1.8/s</div></div></div>
  <div style="font-size:12px;line-height:1.35;margin-top:10px;color:var(--text)">{note}</div>
 </div></div>
{tag(label)}"""
    page("icons_" + kind, body)

# ---------------------------------------------------------------- Lore tone
VOICES = {
    "deadpan": ("A &middot; DEADPAN FIELD GUIDE", "A straight-faced naturalist writes down very strange things as plain fact.",
                LORE, FACTS),
    "merchant": ("B &middot; THE MERCHANT'S SALES PITCH", "The mysterious merchant tells you about each creature, and is clearly making some of it up.",
                 "Ah, the Moon Slime! Scooped fresh off the moon by yours truly, with a very long spoon. The moon has not noticed. Please do not tell the moon.",
                 ["Hums lullabies in a language that has not been invented yet.", "Hold one to your ear and you can hear next Tuesday.", "No refunds. It will simply come back."]),
}

def lore(key):
    label, how, text, facts = VOICES[key]
    fx = "".join(f'<div style="display:flex;gap:8px;margin-bottom:8px"><span style="flex:none;width:22px;height:22px;border-radius:50%;background:var(--accent);color:#fff;font-size:12px;font-weight:900;display:grid;place-items:center">{i+1}</span><span>{f}</span></div>' for i, f in enumerate(facts))
    who = ('<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;font-size:12px;font-weight:800;color:var(--muted)">'
           + ('<svg width="34" height="34" viewBox="0 0 46 46"><circle cx="23" cy="23" r="21" fill="#4a3d63" stroke="#5b4636" stroke-width="3"/><path d="M8 40 q15 -46 30 0Z" fill="#6d5a8a" stroke="#2c1f3a" stroke-width="3"/><circle cx="19" cy="26" r="2.5" fill="#ffe08a"/><circle cx="27" cy="26" r="2.5" fill="#ffe08a"/></svg>The merchant says:'
              if key == "merchant" else '<span style="font-size:22px">&#128221;</span>Field notes, Ranch Naturalist Society:') + '</div>')
    quote = ('font-style:italic;' if key == "merchant" else '')
    body = f"""<div class="world"></div><div class="dim"></div>
<div class="panel" style="top:70px"><div class="plank">Moon Slime</div><div class="x">&#10005;</div>
 <div style="padding:12px 16px 16px;background:repeating-linear-gradient(0deg,#fffaf2 0 23px,#eadfd2 23px 24px)">
  <div style="display:flex;justify-content:center;margin:4px 0 10px">{r3d('slime', 150, 'round', 'border:3px solid var(--ink)')}</div>
  {who}
  <div style="font-size:12px;font-weight:900;color:var(--accent);letter-spacing:.5px">LORE</div>
  <p style="margin:4px 0 14px;font-size:15px;line-height:24px;{quote}">{text}</p>
  <div style="font-size:12px;font-weight:900;color:var(--accent);letter-spacing:.5px;margin-bottom:6px">FUN FACTS</div>
  <div style="font-size:14.5px;line-height:1.35;{quote}">{fx}</div>
  <div style="font-size:11.5px;color:var(--muted);margin-top:8px">{how}</div>
 </div></div>
{tag(label)}"""
    page("lore_" + key, body)

if __name__ == "__main__":
    barn_world(); barn_menu(); shop_world(); shop_menu(); page_world(); page_menu(); daily_world(); daily_menu()
    icons("3d"); icons("2d"); lore("deadpan"); lore("merchant")
    print("12 pages written")
