"""Post a wall card with pictures or videos from design/shots (made by ?shot and __ranch.snap / rec, see README).
Usage: python design/mockups/wall_shots.py card.json   (the JSON is a card body; a "file" of "@name.png" or "@name.mp4"
is copied into the wall's asset folder under a fresh name)."""
import json, os, shutil, sys, time
import wall_post as w

SHOTS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "shots")
WALL_ASSETS = r"C:\Users\Scy\Documents\Projects\approval-wall\data\assets"


def asset(a):
    """Copies the file into the wall's asset folder under a fresh name (the upload route refuses PNGs this large)."""
    name = a["file"][1:]
    fresh = f"idle_ranch_{int(time.time())}_{name}"
    shutil.copy(os.path.join(SHOTS, name), os.path.join(WALL_ASSETS, fresh))
    return {"type": "video" if name.endswith((".mp4", ".webm")) else "image", **a, "file": fresh}


def walk(o):
    if isinstance(o, dict):
        if isinstance(o.get("file"), str) and o["file"].startswith("@"):
            return asset(o)
        return {k: walk(v) for k, v in o.items()}
    return [walk(v) for v in o] if isinstance(o, list) else o


if __name__ == "__main__":
    body = walk(json.load(open(sys.argv[1], encoding="utf-8")))
    w.post(body, project="idle-ranch")
