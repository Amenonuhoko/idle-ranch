"""Renders the game's synthesised sounds (src/audio.ts) to WAV files so they can be played on an Approval Wall card.
The recipes below mirror SOUNDS and SPECIES_NOTE in src/audio.ts; keep them in step when a sound changes.
Usage: python render_sfx.py [out_dir]   (default: the wall's data/assets folder)"""
import math, os, struct, sys, wave

RATE = 44100
N = dict(C5=523.25, D5=587.33, E5=659.25, G5=783.99, A5=880, C6=1046.5, E6=1318.5, G6=1568, B6=1975.5)


def tone(buf, freq, at, dur, kind="sine", vol=1.0, slide=None):
    start = int(at * RATE)
    n = int((dur + 0.05) * RATE)
    for i in range(n):
        t = i / RATE
        if start + i >= len(buf):
            break
        f = freq * ((slide / freq) ** min(1.0, t / dur)) if slide else freq
        ph = (f * t) % 1.0 if not slide else (f * t) % 1.0
        s = math.sin(2 * math.pi * ph) if kind == "sine" else 4 * abs(ph - 0.5) - 1  # triangle
        # the browser ramps the gain exponentially: 0.0001 -> vol in 12 ms, then vol -> 0.0001 until dur
        if t < 0.012:
            env = 0.0001 * (vol / 0.0001) ** (t / 0.012)
        elif t < dur:
            env = vol * (0.0001 / vol) ** ((t - 0.012) / (dur - 0.012))
        else:
            env = 0.0
        buf[start + i] += s * env


SOUNDS = {
    "click": [(640, 0, 0.05, "sine", 0.5)],
    "plant": [(330, 0, 0.14, "triangle", 0.7, 440)],
    "harvest": [(N["C5"], 0, 0.14, "triangle", 0.7), (N["E5"], 0.07, 0.18, "triangle", 0.7)],
    "coin": [(N["E6"], 0, 0.08, "sine", 0.5), (N["B6"], 0.06, 0.16, "sine", 0.5)],
    "buy": [(N["C5"], 0, 0.1, "triangle", 0.7), (N["G5"], 0.08, 0.16, "triangle", 0.7)],
    "levelup": [(f, i * 0.09, 0.28, "triangle", 0.8) for i, f in enumerate([N["C5"], N["E5"], N["G5"], N["C6"]])] + [(N["E6"], 0.4, 0.5, "sine", 0.5)],
    "claim": [(N["G5"], 0, 0.12, "triangle", 0.7), (N["C6"], 0.1, 0.3, "triangle", 0.7)],
    "sticker": [(N["A5"], 0, 0.12, "sine", 0.6), (N["E6"], 0.1, 0.3, "sine", 0.6)],
    "discover": [(f, i * 0.08, 0.25, "sine", 0.6) for i, f in enumerate([N["C6"], N["E6"], N["G6"]])],
    "heart": [(N["E5"], 0, 0.16, "sine", 0.6), (N["G5"], 0.12, 0.24, "sine", 0.6)],
    "hatch": [(300, 0, 0.1, "triangle", 0.7, 600)] + [(f, 0.1 + i * 0.07, 0.3, "sine", 0.5) for i, f in enumerate([N["C6"], N["E6"], N["G6"], N["C6"] * 2])],
    "eggready": [(880, 0, 0.7, "sine", 0.5), (1320, 0, 0.5, "sine", 0.3)],
    "error": [(220, 0, 0.14, "triangle", 0.6, 160)],
    "gift": [(f, i * 0.1, 0.3, "triangle", 0.7) for i, f in enumerate([N["G5"], N["C6"], N["E6"]])],
    "note-slime": [(N["C5"], 0, 0.3, "sine", 0.7)],
    "note-dragon": [(N["D5"], 0, 0.3, "sine", 0.7)],
    "note-unicorn": [(N["E5"], 0, 0.3, "sine", 0.7)],
    "note-phoenix": [(N["G5"], 0, 0.3, "sine", 0.7)],
}


def render(name, parts, out_dir, master=0.55):
    length = max(p[1] + p[2] for p in parts) + 0.15
    buf = [0.0] * int(length * RATE)
    for p in parts:
        tone(buf, *p)
    path = os.path.join(out_dir, f"ranch-sfx-{name}.wav")
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE)
        w.writeframes(b"".join(struct.pack("<h", int(max(-1, min(1, math.tanh(x * master * 1.4))) * 30000)) for x in buf))  # tanh stands in for the compressor
    return path


if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else r"C:\Users\Scy\Documents\Projects\approval-wall\data\assets"
    os.makedirs(out, exist_ok=True)
    for k, v in SOUNDS.items():
        print(render(k, v, out))
