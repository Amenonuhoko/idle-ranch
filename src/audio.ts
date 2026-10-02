// Sound and vibration. Every sound is synthesised with WebAudio (no audio files), sound is OFF until the player turns it on,
// vibration is a separate switch, and everything stops while the app is in the background.
export type Sfx = 'click' | 'plant' | 'harvest' | 'coin' | 'buy' | 'levelup' | 'claim' | 'sticker' | 'discover' | 'heart' | 'hatch' | 'eggready' | 'error' | 'gift';

interface Settings { sound: boolean; haptics: boolean; hinted: boolean }
const KEY = 'idle-ranch-settings';

function load(): Settings {
  try { return { sound: false, haptics: true, hinted: false, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return { sound: false, haptics: true, hinted: false }; }
}
const settings: Settings = load();
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* storage blocked */ } };

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
const listeners: (() => void)[] = [];

/** Creates the audio context on demand. Only call from a player action: browsers refuse to start audio otherwise. */
function ensure(): AudioContext | null {
  if (!settings.sound) return null;
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = 0.55; // phone speakers are small; 0.7 was rated a little loud (4 of 5) so this is eased down
      const comp = ctx.createDynamicsCompressor();
      master.connect(comp).connect(ctx.destination);
      // iPhones only open audio after a sound has been played from a tap: play one silent sample straight away
      const silent = ctx.createBufferSource();
      silent.buffer = ctx.createBuffer(1, 1, 22050);
      silent.connect(ctx.destination);
      silent.start(0);
    }
    if (ctx.state !== 'running') void ctx.resume(); // also covers iOS's "interrupted"

    return ctx;
  } catch { return null; }
}

/** One soft note: a sine or triangle with a quick attack and a decay. */
function tone(freq: number, at: number, dur: number, type: OscillatorType = 'sine', vol = 1, slideTo?: number) {
  const c = ensure();
  if (!c || !master) return;
  const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at;
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

const N = { C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880, C6: 1046.5, E6: 1318.5, G6: 1568, B6: 1975.5 };
/** Each species has its own pentatonic note, so tapping creatures plays little tunes. */
const SPECIES_NOTE: Record<string, number> = { slime: N.C5, dragon: N.D5, unicorn: N.E5, phoenix: N.G5, frost_drake: N.A5, moss_drake: N.D5 * 0.75, sun_unicorn: N.C6, ash_phoenix: N.G5 * 0.75, mint_slime: N.C5 * 1.25, rose_slime: N.E5 * 1.5 };

const SOUNDS: Record<Sfx, () => void> = {
  click: () => tone(640, 0, 0.05, 'sine', 0.5),
  plant: () => { tone(330, 0, 0.14, 'triangle', 0.7, 440); },
  harvest: () => { tone(N.C5, 0, 0.14, 'triangle', 0.7); tone(N.E5, 0.07, 0.18, 'triangle', 0.7); },
  coin: () => { tone(N.E6, 0, 0.08, 'sine', 0.5); tone(N.B6, 0.06, 0.16, 'sine', 0.5); },
  buy: () => { tone(N.C5, 0, 0.1, 'triangle', 0.7); tone(N.G5, 0.08, 0.16, 'triangle', 0.7); },
  levelup: () => { [N.C5, N.E5, N.G5, N.C6].forEach((f, i) => tone(f, i * 0.09, 0.28, 'triangle', 0.8)); tone(N.E6, 0.4, 0.5, 'sine', 0.5); },
  claim: () => { tone(N.G5, 0, 0.12, 'triangle', 0.7); tone(N.C6, 0.1, 0.3, 'triangle', 0.7); },
  sticker: () => { tone(N.A5, 0, 0.12, 'sine', 0.6); tone(N.E6, 0.1, 0.3, 'sine', 0.6); },
  discover: () => { [N.C6, N.E6, N.G6].forEach((f, i) => tone(f, i * 0.08, 0.25, 'sine', 0.6)); },
  heart: () => { tone(N.E5, 0, 0.16, 'sine', 0.6); tone(N.G5, 0.12, 0.24, 'sine', 0.6); },
  hatch: () => { tone(300, 0, 0.1, 'triangle', 0.7, 600); [N.C6, N.E6, N.G6, N.C6 * 2].forEach((f, i) => tone(f, 0.1 + i * 0.07, 0.3, 'sine', 0.5)); },
  eggready: () => { tone(880, 0, 0.7, 'sine', 0.5); tone(1320, 0, 0.5, 'sine', 0.3); },
  error: () => tone(220, 0, 0.14, 'triangle', 0.6, 160),
  gift: () => { [N.G5, N.C6, N.E6].forEach((f, i) => tone(f, i * 0.1, 0.3, 'triangle', 0.7)); },
};

export const audio = {
  get sound() { return settings.sound; },
  get haptics() { return settings.haptics; },
  /** Plays a named sound if sound is on. */
  sfx(name: Sfx) { if (settings.sound && !document.hidden) SOUNDS[name](); },
  /** The note of a creature species. */
  note(species: string) { if (settings.sound && !document.hidden) tone(SPECIES_NOTE[species] ?? N.C5, 0, 0.3, 'sine', 0.7); },
  /** Short vibration (milliseconds or a pattern) where the device supports it. */
  haptic(pattern: number | number[]) { if (settings.haptics) { try { navigator.vibrate?.(pattern); } catch { /* not supported */ } } },
  setSound(on: boolean) { settings.sound = on; store(); if (on) { ensure(); SOUNDS.buy(); } else if (ctx) void ctx.suspend(); listeners.forEach((f) => f()); }, // a clear chime confirms it is on
  /** For the one-time tip: has the player been told where the sound switch is? */
  get hinted() { return settings.hinted; },
  markHinted() { settings.hinted = true; store(); },
  /** 'running', 'suspended', or 'off' (for checking that the audio really started). */
  state() { return settings.sound ? ctx?.state ?? 'not started' : 'off'; },
  setHaptics(on: boolean) { settings.haptics = on; store(); if (on) audio.haptic(25); listeners.forEach((f) => f()); },
  /** Called whenever a switch changes (to redraw the button and the settings sheet). */
  onChange(fn: () => void) { listeners.push(fn); },
};

// a tap anywhere wakes the audio again if the phone put it to sleep (iOS does this)
document.addEventListener('pointerdown', () => { if (settings.sound && ctx && ctx.state !== 'running') void ctx.resume(); }, { capture: true, passive: true });
// nothing plays and nothing is held open while the app is in the background
document.addEventListener('visibilitychange', () => { if (ctx) { if (document.hidden) void ctx.suspend(); else if (settings.sound) void ctx.resume(); } });
