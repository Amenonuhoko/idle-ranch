"""Exports game art from the mockup generator into ../../public/art: ranch-bg.svg (scene without creatures), one svg per creature, ranch.json (creature placements)."""
import json, os
import gen

OUT = os.path.join(os.path.dirname(gen.HERE), "..", "public", "art")
os.makedirs(OUT, exist_ok=True)
gen.CUR = "ink"
gen.NOCRE = []
p = gen.PAL["dusk"]
bg = gen.scene_c(p)
svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="390" height="800" viewBox="0 0 390 800" font-family="{gen.FONT}">{bg}</svg>'
open(os.path.join(OUT, "ranch-bg.svg"), "w", encoding="utf-8").write(svg)
json.dump({"width": 390, "height": 800, "creatures": gen.NOCRE, "nodes": gen.NODES}, open(os.path.join(OUT, "ranch.json"), "w"), indent=1)
gen.NOCRE = None
for kind in gen.KIND:
    open(os.path.join(OUT, kind + ".svg"), "w", encoding="utf-8").write(gen.cre_svg(kind, "ink", 240))
print("exported", sorted(os.listdir(OUT)))
