"""python design/build.py doc | post | answers
doc: render DESIGN.md. post: post one wall card per section. answers: pull answers from the wall, then render."""
import json, os, shutil, sys, urllib.request

D = os.path.dirname(os.path.abspath(__file__))
WALL = "http://127.0.0.1:8798"
WALL_ASSETS = r"C:\Users\Scy\Documents\Projects\approval-wall\data\assets"
sys.path.insert(0, D)
from questions import SECTIONS  # noqa: E402


def api(path, body=None):
    req = urllib.request.Request(WALL + path, data=json.dumps(body).encode() if body is not None else None,
                                 headers={"Content-Type": "application/json"})
    return json.load(urllib.request.urlopen(req))


def load(name, default):
    p = os.path.join(D, name)
    return json.load(open(p, encoding="utf-8")) if os.path.exists(p) else default


def label(opt, rec):
    return opt["label"] + (" ★" if opt["id"] in rec else "")


def as_list(x):
    return x if isinstance(x, list) else ([x] if x else [])


def render_doc(answers):
    out = [open(os.path.join(D, "head.md"), encoding="utf-8").read(), "\n# Part 1: Decisions\n"]
    log = []
    for n, s in enumerate(SECTIONS, 1):
        out.append(f"\n## Chapter {n}: {s['title']}\n\n{s['doc']}\n")
        for q in s["qs"]:
            a = answers.get(s["id"], {}).get(q["id"])
            rec = as_list(q["rec"])
            out.append(f"\n### {n}.{q['id']}: {q['prompt']}\n\n*{q['why']}*\n")
            for op in q["options"]:
                out.append(f"- **{op['label']}**{' ★' if op['id'] in rec else ''}" + (f": {op['detail']}" if op["detail"] else ""))
            names = {op["id"]: op["label"] for op in q["options"]}
            if a is not None and a != [] and a != "":
                shown = ", ".join(names.get(x, x) for x in as_list(a)) if q["type"] != "text" else a
                out.append(f"\n> **Decided:** {shown}\n")
                log.append(f"| {n}.{q['id']} | {shown} | answered |")
            else:
                dflt = ", ".join(names[r] for r in rec) if rec else "(open, no default)"
                out.append(f"\n> **Open.** Default if skipped: {dflt}\n")
                log.append(f"| {n}.{q['id']} | {dflt} | default |")
    out.append("\n" + open(os.path.join(D, "tail.md"), encoding="utf-8").read())
    out.append("\n| Question | Value | Source |\n|---|---|---|\n" + "\n".join(log) + "\n")
    p = os.path.join(os.path.dirname(D), "DESIGN.md")
    open(p, "w", encoding="utf-8").write("\n".join(out))
    return p, len(log)


def post(only=None):
    p, _ = render_doc(load("answers.json", {}))
    asset = "idle-ranch-design-draft0.md"
    shutil.copy(p, os.path.join(WALL_ASSETS, asset))
    cards = load("cards.json", {})
    for n, s in enumerate(SECTIONS, 1):
        if only and s["id"] != only:
            continue
        n = s.get("tag") or n
        items = [{"id": "intro", "type": "info", "prompt": f"{n}: {s['title']}",
                  "body": s["doc"] + "\n\n★ marks my recommendation. Skip a question and I take the ★. "
                          "Use the comment box on any question for anything else."}]
        if n == 1:
            items[0]["assets"] = [{"file": asset, "type": "text", "label": "Full design document (draft 0)"}]
        for q in s["qs"]:
            rec = as_list(q["rec"])
            it = {"id": q["id"], "type": q["type"], "prompt": q["prompt"], "help": q["why"], "optional": True, "comment": True}
            if q["type"] != "text":
                it["options"] = [{"id": op["id"], "label": label(op, rec), "detail": op["detail"]} for op in q["options"]]
            if q["max"]:
                it["max"] = q["max"]
            items.append(it)
        r = api("/api/changes", {
            "title": f"Idle Ranch design {n}: {s['title']}",
            "project": "idle-ranch", "subject": s["title"], "tldr": s["tldr"][:160],
            "summary": s["doc"], "where": "local", "kind": "other", "applied": False,
            "next": "I merge your answers into DESIGN.md and use them for the next cards and the build. "
                    "Skipped questions take my recommendation.",
            "items": items})
        cards[s["id"]] = r.get("id") or r.get("change", {}).get("id")
        print(n, s["id"], cards[s["id"]], list(r)[:4])
    json.dump(cards, open(os.path.join(D, "cards.json"), "w"), indent=1)


def answers():
    cards, got = load("cards.json", {}), load("answers.json", {})
    lst = api("/api/changes")
    lst = lst.get("changes", lst) if isinstance(lst, dict) else lst
    byid = {c["id"]: c for c in lst}
    for sec, cid in cards.items():
        c = byid.get(cid)
        if c and c.get("status") == "answered":
            got[sec] = {k: v for k, v in c.get("answers", {}).items() if k != "intro"}
            for k, v in (c.get("comments") or {}).items():
                got[sec][k + "_comment"] = v
    json.dump(got, open(os.path.join(D, "answers.json"), "w"), indent=1)
    print(render_doc({s: {k: v for k, v in a.items() if not k.endswith("_comment")} for s, a in got.items()}))


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "doc"
    if cmd == "doc":
        print(render_doc(load("answers.json", {})))
    elif cmd == "post":
        post(sys.argv[2] if len(sys.argv) > 2 else None)
    elif cmd == "answers":
        answers()
