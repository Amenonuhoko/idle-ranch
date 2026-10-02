"""Posts the round 1 art cards (scene, creature style, palette)."""
import json
from wall_post import opt, post, img

P = "idle-ranch"
cards = {}


def info(prompt, body):
    return {"id": "intro", "type": "info", "prompt": prompt, "body": body}


tail = [{"id": "borrow", "type": "text", "prompt": "Anything to borrow from the others, or change?", "optional": True}]

cards["scene"] = post({
    "process": "choose-direction", "title": "Idle Ranch art 1/3: how is the ranch laid out?", "subject": "Ranch scene layout",
    "tldr": "Same ranch three ways: A patchwork map, B floating island, C winding path. Pick the layout; creatures and colours come next.",
    "summary": "All three show the same six stops (dragons, unicorn, field, workshop, pond, roost, quarry), the same HUD and the same bottom tabs, "
               "top-down flat vector in warm pastels. Only the layout changes. Creatures and colours are placeholders, decided on the next two cards.",
    "next": "Build the chosen layout as the ranch scene in PixiJS; unlocks add new plots in the same style.",
    "items": [info("What differs", "A: plots on a grid, everything visible at once. B: one island diorama, grows by adding land. C: a winding path, new stops appear as you unlock."),
              {"id": "dir", "type": "pick", "prompt": "Which layout?", "comment": True, "options": [
                  opt("a", "A. Patchwork meadow", "Plots on a grid like a farm-sim map. Scales to lots of content, simplest to tap and cheapest to draw.", ("scene-a", "A")),
                  opt("b", "B. Floating island", "One cosy island that grows. Prettiest at a glance, but limited screen space for 100+ creatures.", ("scene-b", "B")),
                  opt("c", "C. Winding path (my pick)", "A path with plots as stops; scrolls down as you unlock. Suits discovery, few sprites on screen at once.", ("scene-c", "C"))]}] + tail},
    project=P, subject="Ranch scene layout", kind="image")

cards["style"] = post({
    "process": "choose-direction", "title": "Idle Ranch art 2/3: how do the creatures look?", "subject": "Creature style",
    "tldr": "Same four creatures in three drawing styles: soft blobs, inked outline, or die-cut stickers. Pick one.",
    "summary": "Dragon, unicorn, phoenix and slime, drawn in code (SVG) and rasterised for the game. All cute and round as you chose; only the construction differs.",
    "next": "Draw the creature kit (body parts that combine for breeding) in the chosen style.",
    "items": [info("What differs", "Blobs: no outline, tiny features. Inked: warm brown outline, crisp. Stickers: huge heads, white border that pops off any background."),
              {"id": "dir", "type": "pick", "prompt": "Which style?", "comment": True, "options": [
                  opt("blob", "A. Soft blobs", "Gentlest and simplest, but weakest contrast against grass at small size.", ("style-blob", "Soft blobs")),
                  opt("ink", "B. Inked (my pick)", "Strongest silhouette at 50 px in a busy scene, and rarity can tint the outline.", ("style-ink", "Inked")),
                  opt("sticker", "C. Stickers", "Cutest and clearest on any background; bigger heads limit body variety for breeding.", ("style-sticker", "Stickers"))]}] + tail},
    project=P, subject="Creature style", kind="image")

cards["palette"] = post({
    "process": "choose-direction", "title": "Idle Ranch art 3/3: which warm palette, day and night?", "subject": "Colour palette",
    "tldr": "Three warm palettes, each in day and night. Pick one, then how dark night gets.",
    "summary": "The same little ranch, HUD and creature card in each palette at day and at night (the ranch follows your clock). "
               "UI stays light at night so text stays readable.",
    "next": "Put the palette in one set of colour tokens so a later change is one edit.",
    "items": [info("What differs", "Butter and sage: sunny and soft. Peach and lavender: dreamy, a little weird. Terracotta and moss: earthy and richer."),
              {"id": "dir", "type": "pick", "prompt": "Which palette?", "comment": True, "options": [
                  opt("butter", "A. Butter and sage (my pick)", "Closest to Animal Crossing. Sunny, friendly, high readability.", ("pal-butter-day", "Day"), ("pal-butter-night", "Night")),
                  opt("dusk", "B. Peach and lavender", "Dreamier, leans into the mythical creatures.", ("pal-dusk-day", "Day"), ("pal-dusk-night", "Night")),
                  opt("terra", "C. Terracotta and moss", "Earthy and warm, more story-of-seasons.", ("pal-terra-day", "Day"), ("pal-terra-night", "Night"))]},
              {"id": "night", "type": "pick", "prompt": "How dark should night get?", "options": [
                  {"id": "gentle", "label": "Gentle", "detail": "Mostly readable, a soft blue tint."},
                  {"id": "shown", "label": "As shown (my pick)", "detail": "Clearly night, still easy to read."},
                  {"id": "moody", "label": "Dark and moody", "detail": "Deep blue with glowing windows and lights."}]}] + tail},
    project=P, subject="Colour palette", kind="image")

json.dump(cards, open("cards_round1.json", "w"), indent=1)
