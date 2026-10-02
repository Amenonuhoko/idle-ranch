"""Round 2: merged ranch confirmation and creature book layout."""
import json
from wall_post import opt, post, img

P = "idle-ranch"
cards = {}
cards["confirm"] = post({
    "title": "Idle Ranch look: confirm the merged ranch screen", "subject": "Ranch screen look",
    "tldr": "Your three picks merged into one screen: winding path, inked creatures, peach and lavender, day and night. Confirm or tell me what to change.",
    "summary": "Calls I made when merging: path stops stay as circular plots; creatures use the inked style with a slightly thinner outline at small size; "
               "palette is peach and lavender with the night strength you chose; UI chrome (HUD, tabs) stays light at night for readability; "
               "accent is the coral from the palette. Placeholder font until the font card.",
    "next": "Lock these as colour and style tokens, then build the ranch scene in PixiJS from them.",
    "where": "local", "kind": "image",
    "items": [{"id": "intro", "type": "info", "prompt": "Ranch screen: day and night", "body": "Same screen at day and night. Pins on the day image are optional.",
               "assets": [img("ranch-day", "Day"), img("ranch-night", "Night")]},
              {"id": "mark", "type": "annotate", "prompt": "Pin anything that looks off (optional)", "optional": True, "assets": [img("ranch-day", "Day")]},
              {"id": "ok", "type": "approve", "prompt": "Is this the look to build? (Yes means go ahead)"},
              {"id": "why", "type": "text", "prompt": "What should change?", "showIf": {"item": "ok", "equals": "rejected"}}]},
    project=P, subject="Ranch screen look", kind="image")

cards["dex"] = post({
    "process": "choose-direction", "title": "Idle Ranch: how does the Creature Book look?", "subject": "Creature Book layout",
    "tldr": "The collection screen for 100+ creatures: A grid, B list, C field-guide pages. Pick the main view and what tapping a creature opens.",
    "summary": "Same creatures, inked style, peach and lavender palette. Unfound creatures show as silhouettes so there is always something to chase. Nine creatures here are placeholders for the real catalogue.",
    "next": "Build the chosen Creature Book layout and detail view.",
    "items": [{"id": "dir", "type": "pick", "prompt": "Main view?", "comment": True, "options": [
                  opt("a", "A. Grid of cards (my pick)", "Most creatures per screen, silhouettes tease what you have not found.", ("dex-a", "A")),
                  opt("b", "B. List", "Clearest facts per row (rarity, seen, bred), but about 8 per screen.", ("dex-b", "B")),
                  opt("c", "C. Field-guide pages", "One creature per page with habitat and breeding hints. Charming, slowest to browse.", ("dex-c", "C"))]},
              {"id": "detail", "type": "pick", "prompt": "When you tap a creature?", "options": [
                  {"id": "page", "label": "Open its field-guide page (my pick)", "detail": "The C layout as the detail view, with breeding hints."},
                  {"id": "sheet", "label": "A bottom sheet over the grid", "detail": "Quick stats without leaving the list."},
                  {"id": "none", "label": "Nothing, the grid is enough", "detail": "Details live elsewhere."}]},
              {"id": "borrow", "type": "text", "prompt": "Anything to borrow or change?", "optional": True}]},
    project=P, subject="Creature Book layout", kind="image")
json.dump(cards, open("cards_round2.json", "w"), indent=1)
