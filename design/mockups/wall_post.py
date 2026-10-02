"""Helpers for posting image-based decision cards to the Approval Wall (local, http://127.0.0.1:8798).
Copy next to your PNGs (default folder ./out). Example at the bottom shows a layout card using the kept 'choose-direction' format."""
import base64, json, os, urllib.request

WALL = "http://127.0.0.1:8798"
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")

def call(path, body=None):
    req = urllib.request.Request(WALL + path, data=json.dumps(body).encode() if body is not None else None, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)

_up = {}
def img(name, label=None):
    """Upload out/<name>.png once, return an asset dict for a card or option."""
    if name not in _up:
        _up[name] = call("/api/assets", {"data": base64.b64encode(open(os.path.join(OUT, name + ".png"), "rb").read()).decode()})["file"]
    return {"file": _up[name], "type": "image", "label": label or name}

def opt(i, label, detail, *imgs):
    """One option; imgs are (png name, label) pairs. Show warning AND quiet states as two images on one option."""
    return {"id": i, "label": label, "detail": detail, "assets": [img(n, l) for n, l in imgs]}

def post(body, project, **extra):
    """body needs title, subject, tldr (<=160 chars), summary, next. Returns the card id."""
    r = call("/api/changes", {"project": project, "where": "local", "kind": "image", **extra, **body})
    print(r["id"]); return r["id"]

if __name__ == "__main__":   # example
    post({"process": "choose-direction", "title": "App: which layout?", "subject": "Window layout",
          "tldr": "Pick the overall layout: A tiles or B list.", "summary": "Both show the same real data.", "next": "Build the chosen layout.",
          "fill": {"dir": {"prompt": "Which layout?", "comment": True, "options": [
              opt("a", "A. Tiles", "Scan every number.", ("L-a", "A")), opt("b", "B. List (my pick)", "Who is responsible.", ("L-b", "B"))]}}}, project="my-app")
