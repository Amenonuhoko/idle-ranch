"""Writes mockup pages (one standalone .html each, inline SVG, no network) next to this file. Then run render.ps1.
Same data in every option; only one axis changes per card. Round 1: scene layout, creature style, palette."""
import os, random

HERE = os.path.dirname(os.path.abspath(__file__))
FONT = "'Segoe UI','Trebuchet MS',sans-serif"  # stand-in: the real font is its own card

PAL = {
    "butter": dict(name="Butter and sage", bg="#cfe3b4", g2="#bcd79b", path="#f1deb0", water="#a9d6d9", field="#dfbf8a", furrow="#c9a06a",
                   fence="#a47c55", roof="#d97b66", wall="#fbf1dc", stone="#b8b3a6", stone2="#9d9788", tree="#7fb069", tree2="#6a9a58",
                   ink="#5b4636", ui="#fff9ec", card="#ffffff", accent="#e9a23b", text="#4a3b2d", muted="#8a7a68"),
    "dusk": dict(name="Peach and lavender", bg="#d6e2bd", g2="#c4d3a8", path="#f6d9c4", water="#b7cbe8", field="#e7c4a4", furrow="#cfa383",
                 fence="#9c7a8c", roof="#a98bc4", wall="#fdf0ea", stone="#c4bcc8", stone2="#a79fb0", tree="#8db58a", tree2="#76a07a",
                 ink="#5a4658", ui="#fff4ee", card="#ffffff", accent="#e98a8a", text="#4d3b4a", muted="#8e7a8a"),
    "terra": dict(name="Terracotta and moss", bg="#bdd29e", g2="#a8c186", path="#e8cba3", water="#8fc1c4", field="#d6a06a", furrow="#b9804a",
                  fence="#8f6444", roof="#c8654a", wall="#f6e8d0", stone="#aaa595", stone2="#8c8776", tree="#6f9f5a", tree2="#5b8a49",
                  ink="#4f3a2a", ui="#f8efdc", card="#fffaf0", accent="#cf6a3c", text="#43342a", muted="#85735f"),
}

KIND = {
    "dragon": dict(body="#8fcf9a", belly="#e6f4c6", acc="#f2a65a", name="Ember Drake"),
    "unicorn": dict(body="#fdf0f5", belly="#ffffff", acc="#f4b6d2", name="Pearl Unicorn"),
    "phoenix": dict(body="#f6a56b", belly="#ffd9a0", acc="#e8604c", name="Cinder Phoenix"),
    "slime": dict(body="#c7b5ee", belly="#e7defa", acc="#ffd166", name="Moon Slime"),
    "dragon2": dict(base="dragon", body="#9fcdf2", belly="#e6f3ff", acc="#6fa3d8", name="Frost Drake"),
    "dragon3": dict(base="dragon", body="#c3cf72", belly="#f3f4cf", acc="#d89a4a", name="Moss Drake"),
    "unicorn2": dict(base="unicorn", body="#fff1c4", belly="#ffffff", acc="#ffcf7a", name="Sun Unicorn"),
    "phoenix2": dict(base="phoenix", body="#b9b8da", belly="#e6e5f4", acc="#7b79b0", name="Ash Phoenix"),
    "slime2": dict(base="slime", body="#a8e0c6", belly="#d6f3e6", acc="#ffa0b0", name="Mint Slime"),
    "slime3": dict(base="slime", body="#f4b5c8", belly="#fbdce6", acc="#ffd166", name="Rose Slime"),
}
CUR = "blob"
NODES = []  # stop positions recorded by scene_c for the game
NOCRE = None  # set to a list to collect creature placements instead of drawing them

# ---------------- creatures (viewBox 0 0 120 120) ----------------
STY = {  # head radius, body rx, ry, body y, head y, outline, halo
    "blob": dict(hr=24, brx=33, bry=26, by=86, hy=58, ol=None, halo=False, eye=3.2),
    "ink": dict(hr=27, brx=31, bry=24, by=88, hy=56, ol="#5b4636", halo=False, eye=3.6),
    "sticker": dict(hr=36, brx=24, bry=16, by=100, hy=58, ol=None, halo=True, eye=5.2),
}


def creature(kind, style, halo=False):
    k, s = KIND[kind], STY[style]
    kind = k.get("base", kind)
    hr, hy, by, brx, bry = s["hr"], s["hy"], s["by"], s["brx"], s["bry"]
    st = (' stroke="#fff" stroke-width="12" stroke-linejoin="round"' if halo else
          f' stroke="{s["ol"]}" stroke-width="3.4" stroke-linejoin="round"' if s["ol"] else "")
    f = (lambda c: "#fff") if halo else (lambda c: c)
    def E(cx, cy, rx, ry, c, rot=0): return f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{f(c)}"{st} transform="rotate({rot} {cx} {cy})"/>'
    def C(cx, cy, r, c): return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{f(c)}"{st}/>'
    def P(d, c): return f'<path d="{d}" fill="{f(c)}"{st}/>'
    back, front = "", ""
    if kind == "dragon":
        back += E(60 - brx - 4, by - 8, 13, 8, k["acc"], -35) + E(60 + brx + 4, by - 8, 13, 8, k["acc"], 35)
        back += P(f"M{60+brx-4} {by+8} Q{60+brx+26} {by+16} {60+brx+20} {by-6} Q{60+brx+8} {by+2} {60+brx-6} {by-6}Z", k["body"])
        back += "".join(P(f"M{x-5} {by-bry+3} L{x} {by-bry-7} L{x+5} {by-bry+3}Z", k["acc"]) for x in (46, 60, 74))
        front += P(f"M{60-hr*.62} {hy-hr*.55} L{60-hr*.4} {hy-hr*1.3} L{60-hr*.1} {hy-hr*.85}Z", k["acc"])
        front += P(f"M{60+hr*.62} {hy-hr*.55} L{60+hr*.4} {hy-hr*1.3} L{60+hr*.1} {hy-hr*.85}Z", k["acc"])
        snout = (E(60, hy + hr * .42, hr * .5, hr * .3, k["belly"]) + C(55, hy + hr * .4, 1.6, "#5b4636") + C(65, hy + hr * .4, 1.6, "#5b4636"))
    elif kind == "unicorn":
        back += E(60 + brx + 6, by - 2, 9, 14, "#8fd3e8", 20) + E(60 + brx + 2, by + 4, 8, 12, k["acc"], 20)
        front += P(f"M{60-hr*.7} {hy-hr*.5} L{60-hr*.75} {hy-hr*1.1} L{60-hr*.3} {hy-hr*.8}Z", k["acc"])
        front += P(f"M{60+hr*.7} {hy-hr*.5} L{60+hr*.75} {hy-hr*1.1} L{60+hr*.3} {hy-hr*.8}Z", k["acc"])
        front += P(f"M{60-6} {hy-hr*.8} L60 {hy-hr*1.75} L{60+6} {hy-hr*.8}Z", "#ffd166")
        front += f'<path d="M{60-4} {hy-hr*1.1} L{60+4} {hy-hr*1.2} M{60-3} {hy-hr*1.45} L{60+3} {hy-hr*1.52}" stroke="#e9a23b" stroke-width="2" fill="none"/>' if not halo else ""
        front += C(60 - hr * .85, hy - hr * .2, hr * .26, "#f4b6d2") + C(60 - hr * .92, hy + hr * .15, hr * .24, "#ffd166") + C(60 - hr * .8, hy + hr * .48, hr * .22, "#8fd3e8")
        snout = E(60, hy + hr * .45, hr * .5, hr * .3, "#ffe3ee") + C(55, hy + hr * .45, 1.4, "#c58aa5") + C(65, hy + hr * .45, 1.4, "#c58aa5")
    elif kind == "phoenix":
        back += E(60 - brx - 6, by - 6, 16, 9, k["acc"], -40) + E(60 + brx + 6, by - 6, 16, 9, k["acc"], 40)
        back += E(60, by + bry + 2, 6, 14, k["acc"]) + E(48, by + bry, 6, 13, "#ffb347", 28) + E(72, by + bry, 6, 13, "#ffb347", -28)
        front += "".join(P(f"M{60+dx-6} {hy-hr*.8} Q{60+dx} {hy-hr*(1.6+h)} {60+dx+6} {hy-hr*.8}Z", c) for dx, h, c in ((-9, .0, "#e8604c"), (0, .25, "#ff8a4c"), (9, 0, "#e8604c")))
        snout = P(f"M{60-6} {hy+hr*.28} L60 {hy+hr*.62} L{60+6} {hy+hr*.28}Z", "#ffd166")
    else:  # slime
        back += E(60, hy + hr * .5, hr + 14, hr * .95, k["body"])
        front += E(60 - hr * .55, hy - hr * .2, hr * .26, hr * .14, "#ffffff", -25) if not halo else ""
        front += P(f"M60 {hy-hr*1.2} l3 7 7 .5 -5.5 5 2 7.5 -6.5 -4 -6.5 4 2 -7.5 -5.5 -5 7 -.5Z", k["acc"])
        snout = ""
    parts = back + E(60, by, brx, bry, k["body"]) + E(60, by + 3, brx * .6, bry * .6, k["belly"]) + C(60, hy, hr, k["body"])
    if kind == "slime":
        parts = back
    parts += front
    if halo:
        return parts
    ex, ey, er = hr * .42, hy + hr * .05, s["eye"]
    face = C(60 - ex, ey, er, "#4a3b2d") + C(60 + ex, ey, er, "#4a3b2d") + C(60 - ex + er * .35, ey - er * .35, er * .35, "#fff") + C(60 + ex + er * .35, ey - er * .35, er * .35, "#fff")
    face += E(60 - ex - hr * .3, ey + er * 2.1, er * 1.3, er * .8, "#ff9db0") + E(60 + ex + hr * .3, ey + er * 2.1, er * 1.3, er * .8, "#ff9db0")
    face = face.replace(st, "") if st else face  # features carry no outline
    face += snout.replace(st, "") if st and snout else snout
    return parts + face


def cre_svg(kind, style, size=120):
    inner = ""
    if STY[style]["halo"]:
        inner += creature(kind, style, halo=True) + '<ellipse cx="60" cy="114" rx="30" ry="4" fill="#00000018"/>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="{size}" height="{size}">{inner}{creature(kind, style)}</svg>'


def cre_g(kind, x, y, s, style=None):  # creature placed inside a scene
    style = style or CUR
    if NOCRE is not None:
        NOCRE.append({"kind": kind, "x": x, "y": y, "s": s})
        return ""
    return f'<g transform="translate({x - 60 * s} {y - 100 * s}) scale({s})">{creature_with_halo(kind, style)}</g>'


def creature_with_halo(kind, style):
    return (creature(kind, style, halo=True) if STY[style]["halo"] else "") + creature(kind, style)


# ---------------- scene pieces ----------------
def tree(p, x, y, s=1):
    return (f'<ellipse cx="{x}" cy="{y+16*s}" rx="{15*s}" ry="{5*s}" fill="#0000001a"/><rect x="{x-3*s}" y="{y+2*s}" width="{6*s}" height="{14*s}" rx="2" fill="{p["fence"]}"/>'
            f'<circle cx="{x}" cy="{y-6*s}" r="{15*s}" fill="{p["tree2"]}"/><circle cx="{x-5*s}" cy="{y-10*s}" r="{11*s}" fill="{p["tree"]}"/>')


def fence(p, x, y, w, h):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="14" fill="{p["g2"]}" stroke="{p["fence"]}" stroke-width="5" stroke-dasharray="3 9" stroke-linecap="round"/>'


def crops(p, x, y, w, h):
    r = f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="12" fill="{p["field"]}"/>'
    for i in range(int(h // 22)):
        yy = y + 14 + i * 22
        r += f'<line x1="{x+10}" y1="{yy}" x2="{x+w-10}" y2="{yy}" stroke="{p["furrow"]}" stroke-width="3" stroke-linecap="round"/>'
        for j in range(int((w - 30) // 18)):
            r += f'<circle cx="{x+20+j*18}" cy="{yy-5}" r="5" fill="{p["tree"]}"/>'
    return r


def house(p, x, y, w, h):
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="10" fill="{p["wall"]}" stroke="{p["fence"]}" stroke-width="3"/>'
            f'<rect x="{x-6}" y="{y-4}" width="{w+12}" height="{h*.55}" rx="10" fill="{p["roof"]}"/>'
            f'<line x1="{x}" y1="{y+h*.27}" x2="{x+w}" y2="{y+h*.27}" stroke="#ffffff55" stroke-width="3"/>'
            f'<rect x="{x+w/2-8}" y="{y+h*.62}" width="16" height="{h*.38}" rx="4" fill="{p["fence"]}"/>')


def quarry(p, x, y, w, h):
    r = f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="14" fill="{p["stone"]}"/>'
    for i, (dx, dy, s) in enumerate(((.22, .4, 1), (.55, .3, 1.3), (.75, .62, .9), (.35, .72, .8))):
        cx, cy = x + w * dx, y + h * dy
        r += f'<polygon points="{cx-14*s},{cy+10*s} {cx-8*s},{cy-12*s} {cx+10*s},{cy-10*s} {cx+16*s},{cy+10*s}" fill="{p["stone2"]}"/><polygon points="{cx-8*s},{cy-12*s} {cx+10*s},{cy-10*s} {cx+2*s},{cy-2*s}" fill="#ffffff44"/>'
    return r


def pond(p, cx, cy, rx, ry):
    return (f'<ellipse cx="{cx}" cy="{cy}" rx="{rx+6}" ry="{ry+6}" fill="{p["path"]}"/><ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{p["water"]}"/>'
            f'<path d="M{cx-rx*.5} {cy} q{rx*.15} -6 {rx*.3} 0 M{cx+rx*.1} {cy+ry*.35} q{rx*.15} -6 {rx*.3} 0" stroke="#ffffff99" stroke-width="3" fill="none" stroke-linecap="round"/>')


def tufts(p, x0, y0, x1, y1, n, seed):
    rnd, out = random.Random(seed), ""
    for _ in range(n):
        x, y = rnd.uniform(x0, x1), rnd.uniform(y0, y1)
        out += f'<path d="M{x} {y} l-3 -7 M{x} {y} l0 -9 M{x} {y} l3 -7" stroke="{p["g2"]}" stroke-width="2.5" stroke-linecap="round" fill="none"/>'
    return out


def label(p, x, y, text):
    w = 8.2 * len(text) + 20
    return f'<g><rect x="{x-w/2}" y="{y-12}" width="{w}" height="24" rx="12" fill="{p["card"]}" opacity=".92"/><text x="{x}" y="{y+5}" text-anchor="middle" font-size="12.5" font-weight="700" fill="{p["text"]}">{text}</text></g>'


# ---------------- UI chrome ----------------
ICONS = {
    "Ranch": '<path d="M4 11 12 4l8 7v9H4z" /><path d="M10 20v-6h4v6"/>',
    "Creatures": '<circle cx="12" cy="13" r="7"/><circle cx="9.5" cy="12" r="1" fill="currentColor"/><circle cx="14.5" cy="12" r="1" fill="currentColor"/><path d="M8 6 6 3M16 6l2-3"/>',
    "Breed": '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.500-7 10-7 10z"/>',
    "Skills": '<path d="M12 21V11M12 11 7 6M12 11l5-5M12 16l-4-3M12 16l4-3"/><circle cx="7" cy="5" r="1.6"/><circle cx="17" cy="5" r="1.6"/><circle cx="12" cy="3.500" r="1.6"/>',
    "Shop": '<path d="M5 8h14l-1 12H6z"/><path d="M9 8a3 3 0 0 1 6 0"/>',
}


def hud(p, w=390):
    coin = f'<circle cx="0" cy="0" r="9" fill="#ffd166" stroke="#e9a23b" stroke-width="2"/><circle cx="0" cy="0" r="4.500" fill="none" stroke="#e9a23b" stroke-width="1.800"/>'
    star = '<path d="M0 -9 2.600 -3 9 -2.400 4.200 1.800 5.600 8 0 4.800 -5.600 8 -4.200 1.800 -9 -2.400 -2.600 -3Z" fill="#f2a65a"/>'
    pill = lambda x, wd: f'<rect x="{x}" y="38" width="{wd}" height="30" rx="15" fill="{p["card"]}" opacity=".95"/>'
    return (f'<text x="22" y="26" font-size="13" font-weight="700" fill="{p["text"]}">9:41</text>'
            f'{pill(14, 118)}<g transform="translate(32 53)">{coin}</g><text x="48" y="58" font-size="14.500" font-weight="800" fill="{p["text"]}">12.4M</text>'
            f'{pill(140, 70)}<g transform="translate(158 53)">{star}</g><text x="172" y="58" font-size="14.500" font-weight="800" fill="{p["text"]}">38</text>'
            f'<rect x="{w-104}" y="38" width="90" height="30" rx="15" fill="{p["card"]}" opacity=".95"/><text x="{w-59}" y="58" text-anchor="middle" font-size="13" font-weight="700" fill="{p["muted"]}">Dusk 6:12</text>')


def tabbar(p, y, w=390, active="Ranch"):
    out = f'<rect x="0" y="{y}" width="{w}" height="78" fill="{p["card"]}"/><line x1="0" x2="{w}" y1="{y}" y2="{y}" stroke="{p["g2"]}" stroke-width="2"/>'
    for i, (n, ic) in enumerate(ICONS.items()):
        cx, on = 39 + i * 78, n == active
        col = p["accent"] if on else p["muted"]
        out += (f'<g transform="translate({cx-12} {y+12})" fill="none" stroke="{col}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">{ic}</g>'
                f'<text x="{cx}" y="{y+52}" text-anchor="middle" font-size="11.500" font-weight="{800 if on else 600}" fill="{col}">{n}</text>')
        if on:
            out += f'<rect x="{cx-16}" y="{y+2}" width="32" height="4" rx="2" fill="{col}"/>'
    return out


def page(name, body, w=390, h=800, p=None):
    p = p or PAL["butter"]
    html = (f'<!doctype html><meta charset="utf-8"><body style="margin:0;width:max-content;background:{p["ui"]};font-family:{FONT}">'
            f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" style="display:block">{body}</svg>'
            '<script>document.documentElement.setAttribute("data-wh",document.body.offsetWidth+"x"+document.body.offsetHeight)</script>')
    open(os.path.join(HERE, name + ".html"), "w", encoding="utf-8").write(html)


def night(p, y0, y1, w=390):
    return (f'<rect x="0" y="{y0}" width="{w}" height="{y1-y0}" fill="#3a4fa8" opacity=".6" style="mix-blend-mode:multiply"/>'
            f'<rect x="0" y="{y0}" width="{w}" height="{y1-y0}" fill="#f0a84a" opacity=".07" style="mix-blend-mode:screen"/>')


# ---------------- three scene layouts, same data ----------------
def scene_a(p):  # patchwork meadow
    s = f'<rect width="390" height="800" fill="{p["bg"]}"/>' + tufts(p, 10, 90, 380, 720, 40, 1)
    for y in (160, 320, 480, 640):
        s += f'<rect x="0" y="{y}" width="390" height="14" fill="{p["path"]}" opacity=".7"/>'
    s += f'<rect x="187" y="80" width="14" height="640" fill="{p["path"]}" opacity=".7"/>'
    s += fence(p, 18, 82, 164, 70) + cre_g("dragon", 62, 138, .62) + cre_g("dragon", 130, 142, .5) + label(p, 100, 160 - 0, "Dragon Den") if False else ""
    s += fence(p, 18, 90, 162, 130) + cre_g("dragon", 66, 180, .8) + cre_g("dragon", 134, 190, .6) + label(p, 99, 208, "Dragon Den")
    s += fence(p, 208, 90, 164, 130) + cre_g("unicorn", 290, 186, .85) + label(p, 290, 208, "Unicorn Meadow")
    s += crops(p, 18, 250, 162, 130) + label(p, 99, 366, "Wheat Field")
    s += house(p, 240, 270, 90, 70) + label(p, 285, 366, "Workshop")
    s += pond(p, 99, 462, 54, 32) + tree(p, 40, 430, 1) + tree(p, 160, 440, .9) + label(p, 99, 520, "Pond")
    s += fence(p, 208, 410, 164, 130) + cre_g("phoenix", 262, 500, .8) + cre_g("slime", 330, 506, .6) + label(p, 290, 528, "Ember Roost")
    s += quarry(p, 18, 580, 354, 110) + label(p, 195, 676, "Quarry")
    return s


def scene_b(p):  # floating island
    s = f'<rect width="390" height="800" fill="{p["water"]}"/>'
    for (x, y, r) in ((50, 130, 30), (340, 200, 24), (40, 650, 26), (350, 690, 34)):
        s += f'<ellipse cx="{x}" cy="{y}" rx="{r*1.6}" ry="{r*.5}" fill="#ffffff" opacity=".35"/>'
    for (x, y, rx) in ((90, 100, 40), (310, 120, 50), (60, 420, 30), (340, 520, 38)):
        s += f'<path d="M{x-rx} {y} q{rx/2} -8 {rx} 0 t{rx} 0" stroke="#ffffff88" stroke-width="3" fill="none" stroke-linecap="round"/>'
    blob = ((195, 230, 110), (120, 320, 96), (270, 320, 96), (195, 420, 134), (130, 520, 100), (260, 520, 100), (195, 610, 86))
    s += "".join(f'<circle cx="{x}" cy="{y+10}" r="{r+12}" fill="#00000014"/>' for x, y, r in blob)
    s += "".join(f'<circle cx="{x}" cy="{y}" r="{r+9}" fill="{p["path"]}"/>' for x, y, r in blob)
    s += "".join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{p["bg"]}"/>' for x, y, r in blob) + tufts(p, 90, 150, 300, 660, 28, 2)
    s += fence(p, 108, 160, 122, 90) + cre_g("dragon", 148, 226, .65) + cre_g("dragon", 200, 230, .5) + label(p, 169, 252, "Dragon Den")
    s += tree(p, 276, 200, 1) + tree(p, 306, 236, .85) + tree(p, 250, 250, .8)
    s += fence(p, 52, 310, 112, 90) + cre_g("unicorn", 108, 386, .7) + label(p, 108, 412, "Unicorn Meadow")
    s += crops(p, 220, 320, 110, 88) + label(p, 275, 424, "Wheat Field")
    s += house(p, 150, 438, 76, 58) + label(p, 188, 518, "Workshop")
    s += pond(p, 298, 496, 40, 26) + label(p, 298, 536, "Pond")
    s += fence(p, 66, 480, 90, 86) + cre_g("phoenix", 98, 556, .6) + cre_g("slime", 134, 560, .45) + label(p, 111, 582, "Ember Roost")
    s += quarry(p, 150, 566, 98, 62) + label(p, 199, 650, "Quarry")
    return s


def scene_c(p):  # winding path with plots as stops
    s = f'<rect width="390" height="800" fill="{p["bg"]}"/>' + tufts(p, 10, 90, 380, 720, 44, 3)
    d = "M90 150 C 200 130, 330 150, 300 240 S 120 290, 110 350 S 330 390, 290 450 S 90 490, 100 560 S 300 590, 280 630"
    s += f'<path d="{d}" fill="none" stroke="{p["path"]}" stroke-width="44" stroke-linecap="round"/><path d="{d}" fill="none" stroke="#ffffff66" stroke-width="4" stroke-dasharray="2 12" stroke-linecap="round"/>'
    def node(x, y, inner, name):
        NODES.append({"name": name, "x": x, "y": y, "r": 44})
        return f'<circle cx="{x}" cy="{y}" r="50" fill="{p["card"]}" opacity=".55"/><circle cx="{x}" cy="{y}" r="44" fill="{p["g2"]}" stroke="{p["fence"]}" stroke-width="4" stroke-dasharray="2 8" stroke-linecap="round"/>{inner}{label(p, x, y+64, name)}'
    s += node(90, 150, cre_g("dragon", 72, 176, .62) + cre_g("dragon", 112, 180, .5), "Dragon Den")
    s += node(300, 240, f'<g transform="translate(272 218) scale(.62)">{crops(p, 0, 0, 90, 70)}</g>', "Wheat Field")
    s += node(110, 350, f'<g transform="translate(88 330) scale(.6)">{house(p, 0, 0, 74, 56)}</g>', "Workshop")
    s += node(290, 450, cre_g("unicorn", 290, 476, .75), "Unicorn Meadow")
    s += node(100, 560, f'<g transform="translate(72 538) scale(.62)">{quarry(p, 0, 0, 90, 66)}</g>', "Quarry")
    s += node(280, 630, cre_g("phoenix", 262, 656, .62) + cre_g("slime", 302, 660, .5), "Ember Roost")
    s += pond(p, 66, 690, 36, 22) + tree(p, 40, 470, 1) + tree(p, 350, 330, .9) + tree(p, 48, 270, .8) + tree(p, 340, 700, .8)
    return s


def full_screen(p, scene):
    return scene(p) + f'<rect width="390" height="78" fill="{p["ui"]}" opacity=".0"/>' + hud(p) + tabbar(p, 722)


# ---------------- creature sheets ----------------
def sheet(style):
    p = PAL["butter"]
    names = {"blob": "Soft blobs: round, no outline, tiny features", "ink": "Inked: warm brown outline, crisp accessories", "sticker": "Stickers: huge heads, white die-cut border"}
    body = f'<rect width="390" height="480" fill="{p["ui"]}"/>'
    cardfill = "#cfe0b8" if style == "sticker" else p["card"]
    for i, kind in enumerate(KIND):
        x, y = 8 + (i % 2) * 190, 14 + (i // 2) * 210
        body += f'<rect x="{x}" y="{y}" width="176" height="196" rx="20" fill="{cardfill}"/><g transform="translate({x+8} {y+6})">{cre_svg(kind, style, 160)}</g>'
        body += f'<text x="{x+88}" y="{y+184}" text-anchor="middle" font-size="14" font-weight="800" fill="{p["text"]}">{KIND[kind]["name"]}</text>'
    body += f'<text x="195" y="466" text-anchor="middle" font-size="12.500" fill="{p["muted"]}">{names[style]}</text>'
    return body


# ---------------- palette vignettes ----------------
def vignette(pk, dark):
    p = PAL[pk]
    s = f'<rect width="390" height="620" fill="{p["ui"]}"/>' + f'<rect x="0" y="76" width="390" height="330" fill="{p["bg"]}"/>' + tufts(p, 10, 90, 380, 400, 16, 5)
    s += f'<rect x="0" y="236" width="390" height="14" fill="{p["path"]}" opacity=".8"/>'
    s += fence(p, 18, 92, 160, 130) + cre_g("dragon", 66, 182, .8) + cre_g("slime", 134, 188, .6)
    s += crops(p, 204, 92, 168, 100) + house(p, 262, 270, 90, 66) + pond(p, 90, 320, 52, 30) + tree(p, 190, 300, 1) + tree(p, 30, 270, .9)
    if dark:
        s += night(p, 76, 406) + '<rect x="276" y="296" width="14" height="14" rx="4" fill="#ffd27a"/><rect x="324" y="296" width="14" height="14" rx="4" fill="#ffd27a"/>'
    s += hud(p)
    s += (f'<rect x="14" y="418" width="362" height="112" rx="22" fill="{p["card"]}"/>'
          f'<g transform="translate(22 430)">{cre_svg("dragon", "blob", 80)}</g>'
          f'<text x="112" y="456" font-size="17" font-weight="800" fill="{p["text"]}">Ember Drake</text><text x="112" y="476" font-size="12.500" fill="{p["muted"]}">Level 4 · Common · +24K/min</text>'
          f'<rect x="112" y="488" width="150" height="10" rx="5" fill="{p["g2"]}"/><rect x="112" y="488" width="96" height="10" rx="5" fill="{p["tree"]}"/>'
          f'<rect x="274" y="482" width="90" height="38" rx="19" fill="{p["accent"]}"/><text x="319" y="506" text-anchor="middle" font-size="14" font-weight="800" fill="#fff">Feed</text>')
    s += tabbar(p, 542)
    return p, s


def ranch_final(dark):
    p = PAL["dusk"]
    sc = scene_c(p)
    if dark:
        win = lambda x, y: f'<rect x="{x}" y="{y}" width="7.5" height="7.5" rx="2" fill="#ffd27a"/>'
        sc += night(p, 0, 722) + win(94, 350) + win(126, 350) + "".join(f'<circle cx="{x}" cy="{y}" r="2.500" fill="#ffd27a"/>' for x, y in ((60, 190), (330, 210)))
    return sc + hud(p) + tabbar(p, 722)


def dex_hud(p, title, sub):
    return (f'<rect width="390" height="800" fill="{p["ui"]}"/>' + hud(p) +
            f'<text x="20" y="108" font-size="22" font-weight="800" fill="{p["text"]}">{title}</text>'
            f'<text x="370" y="108" text-anchor="end" font-size="14" font-weight="700" fill="{p["muted"]}">{sub}</text>'
            f'<rect x="20" y="120" width="350" height="8" rx="4" fill="{p["g2"]}"/><rect x="20" y="120" width="105" height="8" rx="4" fill="{p["accent"]}"/>')


DEX = ["dragon", "unicorn", "phoenix", "slime", "dragon2", "unicorn2", "phoenix2", "slime2", "dragon3", "slime3", "?", "?"]
RAR = {"dragon": 1, "unicorn": 2, "phoenix": 2, "slime": 1, "dragon2": 2, "unicorn2": 3, "phoenix2": 3, "slime2": 1, "dragon3": 1, "slime3": 2}


def stars(p, x, y, n):
    return "".join(f'<circle cx="{x+i*12}" cy="{y}" r="4" fill="{p["accent"] if i < n else p["g2"]}"/>' for i in range(3))


def silhouette(kind, size, x, y):
    return f'<g transform="translate({x} {y})" style="filter:brightness(0) opacity(.18)">{cre_svg(kind, CUR, size)}</g>'


def dex_a(p):  # grid of cards
    s = dex_hud(p, "Creature Book", "34 / 120")
    for i, k in enumerate(DEX):
        x, y = 16 + (i % 3) * 118, 148 + (i // 3) * 140
        s += f'<rect x="{x}" y="{y}" width="110" height="130" rx="18" fill="{p["card"]}"/>'
        if k == "?":
            s += silhouette("dragon", 86, x + 12, y + 6) + f'<text x="{x+55}" y="{y+118}" text-anchor="middle" font-size="13" font-weight="800" fill="{p["muted"]}">???</text>'
        else:
            s += f'<g transform="translate({x+12} {y+6})">{cre_svg(k, CUR, 86)}</g><text x="{x+55}" y="{y+108}" text-anchor="middle" font-size="12" font-weight="800" fill="{p["text"]}">{KIND[k]["name"]}</text>{stars(p, x+37, y+120, RAR[k])}'
    return s + tabbar(p, 722, active="Creatures")


def dex_b(p):  # list rows
    s = dex_hud(p, "Creature Book", "34 / 120")
    for i, k in enumerate(DEX[:8]):
        y = 144 + i * 72
        s += f'<rect x="16" y="{y}" width="358" height="64" rx="16" fill="{p["card"]}"/>'
        if k == "?":
            s += silhouette("dragon", 52, 24, y + 6) + f'<text x="90" y="{y+38}" font-size="15" font-weight="800" fill="{p["muted"]}">??? · not found yet</text>'
        else:
            s += (f'<g transform="translate(24 {y+6})">{cre_svg(k, CUR, 52)}</g><text x="90" y="{y+28}" font-size="15" font-weight="800" fill="{p["text"]}">{KIND[k]["name"]}</text>'
                  f'{stars(p, 92, y+46, RAR[k])}<text x="364" y="{y+28}" text-anchor="end" font-size="12" fill="{p["muted"]}">Seen 12 · Bred 3</text>'
                  f'<rect x="{290}" y="{y+36}" width="68" height="20" rx="10" fill="{p["g2"]}"/><text x="324" y="{y+50}" text-anchor="middle" font-size="11" font-weight="700" fill="{p["text"]}">{"Fire" if "phoenix" in k or "dragon"==k else "Meadow"}</text>')
    return s + tabbar(p, 722, active="Creatures")


def dex_c(p):  # field guide page
    s = dex_hud(p, "Field Guide", "Page 1 of 34")
    s += f'<rect x="16" y="144" width="358" height="420" rx="24" fill="#fffaf0" stroke="{p["fence"]}" stroke-width="2"/><rect x="16" y="144" width="358" height="420" rx="24" fill="none" stroke="#00000010" stroke-width="10"/>'
    s += f'<ellipse cx="195" cy="360" rx="120" ry="100" fill="{p["bg"]}"/><g transform="translate(75 220)">{cre_svg("dragon", CUR, 240)}</g>'
    s += (f'<text x="195" y="190" text-anchor="middle" font-size="22" font-weight="800" fill="{p["text"]}">Ember Drake</text>{stars(p, 177, 208, 1)}'
          f'<text x="36" y="500" font-size="13.500" fill="{p["text"]}">Habitat: sunny meadows   Diet: warm hay</text>'
          f'<text x="36" y="522" font-size="13.500" fill="{p["muted"]}">Hums when happy. Sneezes sparks near wheat.</text>'
          f'<text x="36" y="548" font-size="12.500" font-weight="700" fill="{p["accent"]}">Breeds with: Pearl Unicorn, Cinder Phoenix</text>')
    s += f'<path d="M30 354 l-10 8 10 8 M360 354 l10 8 -10 8" stroke="{p["muted"]}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
    for i, k in enumerate(DEX[:6]):
        s += f'<rect x="{16+i*60}" y="588" width="54" height="54" rx="14" fill="{p["card"]}" stroke="{p["accent"] if i == 0 else "none"}" stroke-width="3"/><g transform="translate({20+i*60} 592)">{cre_svg(k, CUR, 46)}</g>'
    s += "".join(f'<circle cx="{175+i*14}" cy="672" r="3.500" fill="{p["accent"] if i == 0 else p["g2"]}"/>' for i in range(3))
    return s + tabbar(p, 722, active="Creatures")


if __name__ == "__main__":
    CUR = "ink"
    page("ranch-day", ranch_final(False), p=PAL["dusk"])
    page("ranch-night", ranch_final(True), p=PAL["dusk"])
    for k, fn in (("a", dex_a), ("b", dex_b), ("c", dex_c)):
        page(f"dex-{k}", fn(PAL["dusk"]), p=PAL["dusk"])
    CUR = "blob"  # round 1 pages below, unchanged
    for k, fn in (("a", scene_a), ("b", scene_b), ("c", scene_c)):
        page(f"scene-{k}", full_screen(PAL["butter"], fn))
    for sty in STY:
        page(f"style-{sty}", sheet(sty), h=480)
    for pk in PAL:
        for dark in (False, True):
            p, s = vignette(pk, dark)
            page(f"pal-{pk}-{'night' if dark else 'day'}", s, h=620, p=p)
    print(len([f for f in os.listdir(HERE) if f.endswith('.html')]), "pages")
