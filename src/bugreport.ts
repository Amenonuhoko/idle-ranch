// The bug report menu (Settings, "Report a bug"): what the player types plus the facts needed to find the bug (app build, device, screen,
// graphics, ranch state, the script errors of this visit, the save), handed to the phone's share sheet or copied to the clipboard.
// There is no server: the report travels as plain text in whatever app the player picks, so nothing leaves the phone unless they send it.
import type { Producer, State } from './game/economy.ts';
import { cropOf, type Crop } from './game/crops.ts';
import { levelOf } from './game/progress.ts';
import { fmt } from './game/format.ts';
import type { World } from './scene/world.ts';
import type { Sheet } from './ui/sheet.ts';

export interface BugDeps {
  state: State;
  producers: Producer[];
  crops: Crop[];
  world: World;
  sheet: Sheet;
  toast: (text: string) => void;
  /** Writes the game to storage (a no-op in ?demo). Runs before a "Reload view" so a reload never loses progress. */
  save: () => void;
  /** The "Settings" back button: reopen the sheet this one was opened from. */
  onBack: () => void;
}

const MAX_ERRORS = 6;
const errors: string[] = [];
const startedAt = Date.now();
const note = (line: string) => { errors.push(new Date().toISOString().slice(11, 19) + ' ' + line.replace(/\s+/g, ' ').slice(0, 300)); if (errors.length > MAX_ERRORS) errors.shift(); };

/** Keeps the last few script errors of this visit so a report can carry them. Call once, before anything else runs. */
export function watchErrors() {
  window.addEventListener('error', (e) => {
    const stack = (e.error as { stack?: string } | undefined)?.stack;
    note(stack ? stack.split('\n').slice(0, 2).join(' ') : `${e.message} (${e.filename.replace(location.origin, '')}:${e.lineno}:${e.colno})`);
  });
  window.addEventListener('unhandledrejection', (e) => {
    const r = e.reason as { stack?: string; message?: string } | undefined;
    note('unhandled: ' + (r?.stack?.split('\n').slice(0, 2).join(' ') || r?.message || String(e.reason)));
  });
}

/** The graphics chip and driver as the browser names them (Firefox hides this and gives a generic name). */
function renderer(canvas: HTMLCanvasElement): string {
  try {
    const gl = (canvas.getContext('webgl2') ?? canvas.getContext('webgl')) as WebGLRenderingContext | null;
    if (!gl) return 'no WebGL';
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    return String(gl.getParameter(dbg ? dbg.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  } catch { return 'unknown'; }
}

/** Everything attached to a report, one fact a line. Shown to the player before sending. */
export function facts(d: BugDeps): string {
  const { state } = d;
  const info = d.world.info();
  const installed = matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  const tz = -new Date().getTimezoneOffset() / 60;
  const plots = state.plots.map((p, i) => `${i + 1} ${cropOf(d.crops, p)?.name ?? 'bare'}`).join(', ') || 'none';
  const owned = d.producers.filter((p) => state.owned[p.id]).map((p) => `${p.name} ${state.owned[p.id]}`).join(', ') || 'none';
  const ranks = Object.values(state.skills).reduce((a, b) => a + b, 0);
  return [
    `App: Idle Ranch ${__APP_VERSION__}, built ${__BUILD_TIME__}, ${installed ? 'installed' : 'in the browser'}${navigator.onLine ? '' : ', offline'}${location.search ? ', address ' + location.search : ''}`,
    `Device: ${navigator.userAgent}`,
    `Screen: ${innerWidth}x${innerHeight} at ${devicePixelRatio}x (${screen.width}x${screen.height} screen), ${innerWidth > innerHeight ? 'landscape' : 'portrait'}`,
    `Graphics: ${renderer(d.world.canvas)}; quality ${d.world.quality()} of 2, ${info.calls} draw calls, ${info.triangles} triangles, ${info.ms.toFixed(1)} ms a frame`,
    `Time: ${new Date().toISOString()} (UTC${tz >= 0 ? '+' : ''}${tz}), app open for ${Math.round((Date.now() - startedAt) / 1000)} s`,
    `Ranch: level ${levelOf(state.xp).level}, ${fmt(state.coins)} coins, ${state.rep} rep, ${state.plots.length} plots (${plots}), creatures: ${owned}, ${state.eggs.length} eggs, ${ranks} skill ranks`,
    'Errors this visit:' + (errors.length ? '\n  ' + errors.join('\n  ') : ' none'),
    `Save: ${JSON.stringify(state)}`,
  ].join('\n');
}

export const reportText = (d: BugDeps, what: string) => `Idle Ranch bug report\n\n${what || '(no description)'}\n\n${facts(d)}\n`;

/** The sheet. `attached` is fixed while the sheet is open so a redraw never wipes what the player typed. */
export function bugView(attached: string): string {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const share = typeof navigator.share === 'function';
  return '<h2>Report a bug</h2><button class="back" data-act="settings">&lsaquo; Settings</button>' +
    '<p class="soon">Describe what happened and what you expected instead. The details below are attached so it can be found and fixed.</p>' +
    '<textarea id="bugText" class="bugtext" rows="4" maxlength="2000" placeholder="What happened? What did you expect?"></textarea>' +
    '<div class="buys">' + (share ? '<button data-act="bugsend"><b>Share</b><span>to any app</span></button>' : '') +
    '<button data-act="bugcopy"><b>Copy</b><span>to the clipboard</span></button></div>' +
    '<details class="attached"><summary>What is attached</summary><pre>' + esc(attached) + '</pre></details>';
}

export function setupBugReport(d: BugDeps) {
  const { sheet } = d;
  let attached = '';
  // The graphics context can be taken away by the phone (memory pressure, backgrounding). three.js restores it by itself where the browser allows (Android did,
  // research/phone/pixel9a.md), so this only makes it visible: a line in the report, a toast, and a way to reload by hand if the view stays blank.
  // preventDefault is what lets the browser restore the context at all.
  let lossSheet = false;
  const lossView = () => '<h2>The view stopped</h2><div class="welcome"><p>The phone took the graphics away. Your ranch is saved.</p><button class="collect" data-act="reloadview">Reload view</button></div>';
  d.world.canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    note('webgl context LOST');
    try { d.save(); } catch { /* the reload button saves again */ }
    d.toast('The view stopped. Your ranch is saved.');
    lossSheet = true;
    sheet.open(lossView);
  });
  d.world.canvas.addEventListener('webglcontextrestored', () => {
    note('webgl context restored');
    d.toast('View restored');
    if (lossSheet && document.querySelector('#sheet [data-act="reloadview"]')) sheet.close(); // only the context-loss view; a sheet the player opened since stays
    lossSheet = false;
  });
  const typed = () => (document.getElementById('bugText') as HTMLTextAreaElement | null)?.value.trim() ?? '';
  const copy = async (text: string): Promise<boolean> => {
    try { await navigator.clipboard.writeText(text); return true; } catch { /* no clipboard API or no permission: the old way below */ }
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch { return false; }
  };
  const send = async (viaShare: boolean) => {
    const text = reportText(d, typed());
    if (viaShare && typeof navigator.share === 'function') {
      try { await navigator.share({ title: 'Idle Ranch bug report', text }); d.toast('Shared. Thank you!'); sheet.close(); return; }
      catch (e) { if ((e as { name?: string }).name === 'AbortError') return; /* the player changed their mind; anything else falls back to copying */ }
    }
    if (await copy(text)) d.toast('Copied. Paste it to whoever gave you the game.');
    else d.toast('Could not copy. Open "What is attached" and copy the text by hand.');
  };
  const open = () => { attached = facts(d); sheet.open(() => bugView(attached)); };
  return {
    open,
    /** Sheet button actions of this menu. Returns true if handled. */
    handle(act: string): boolean {
      if (act === 'bug') { open(); return true; }
      if (act === 'settings') { d.onBack(); return true; }
      if (act === 'reloadview') { d.save(); location.reload(); return true; }
      if (act === 'bugsend' || act === 'bugcopy') { void send(act === 'bugsend'); return true; }
      return false;
    },
  };
}
