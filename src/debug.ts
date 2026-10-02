// Test and review tools: the ?stats readout and the dev-only capture hook used for wall screenshots. Nothing here affects play.
import type { World } from './scene/world.ts';

/** ?stats: what the renderer is doing right now (fps, draw calls, triangles, textures, JS heap). */
export function statsOverlay(root: HTMLElement, world: World) {
  const el = document.createElement('pre');
  el.style.cssText = 'position:absolute;left:8px;bottom:90px;z-index:9;margin:0;padding:6px 8px;border-radius:8px;background:#2c1f3acc;color:#fff;font:11px/1.35 monospace;pointer-events:none';
  root.appendChild(el);
  let frames = 0, last = performance.now();
  world.onFrame(() => {
    frames++;
    const now = performance.now();
    if (now - last < 500) return;
    const i = world.info(), heap = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize;
    el.textContent = `${Math.round((frames * 1000) / (now - last))} fps  q${world.quality()}  ${i.ms.toFixed(1)} ms\n${i.calls} calls  ${i.triangles} tris\n${i.textures} tex  ${i.geometries} geo${heap ? `\n${(heap / 1048576).toFixed(1)} MB heap` : ''}`;
    frames = 0; last = now;
  });
}

/** Dev server only: `__ranch.snap('name')` saves the canvas as design/shots/name.png, `__ranch.rec('name', 10)` a 10 s video,
 *  `__ranch.bench()` times frames. They drive the frames themselves, so they also work while the preview pane is hidden. */
export function captureHook(world: World, extra: object) {
  const post = (name: string, b: Blob) => fetch(`/__save?name=${name}`, { method: 'POST', body: b }).then((r) => `${name} ${r.status}`);
  const ch = new MessageChannel(); // a timer that is not throttled in a hidden page
  const soon = () => new Promise<void>((r) => { ch.port1.onmessage = () => r(); ch.port2.postMessage(0); });
  (window as unknown as { __ranch: object }).__ranch = {
    world, ...extra,
    snap: (name: string) => new Promise((res) => { world.step(0); world.canvas.toBlob((b) => res(post(`${name}.png`, b!))); }),
    /** Records `sec` seconds in real time. `each(elapsed)` runs before every frame, for staging things. */
    async rec(name: string, sec: number, each?: (elapsed: number) => void) {
      world.stop();
      const type = MediaRecorder.isTypeSupported('video/mp4') ? 'video/mp4' : 'video/webm';
      const stream = world.canvas.captureStream(0), track = stream.getVideoTracks()[0] as CanvasCaptureMediaStreamTrack;
      const r = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 5e6 }), parts: Blob[] = [];
      r.ondataavailable = (e) => parts.push(e.data);
      const done = new Promise<void>((res) => { r.onstop = () => res(); });
      r.start();
      const t0 = performance.now();
      for (let last = t0, now = t0; now - t0 < sec * 1000; now = performance.now()) {
        if (now - last >= 33) { each?.((now - t0) / 1000); world.step(Math.min((now - last) / 1000, 0.1), now / 1000); track.requestFrame(); last = now; }
        await soon();
      }
      r.stop();
      await done;
      return post(`${name}.${type.slice(6)}`, new Blob(parts, { type }));
    },
    /** Saves any object as design/shots/name.glb (used to test the model path with the placeholders). */
    async exportGlb(name: string, o: object) {
      const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
      const buf = (await new GLTFExporter().parseAsync(o as never, { binary: true })) as ArrayBuffer;
      return post(`${name}.glb`, new Blob([buf]));
    },
    /** Rough allocation check: bytes of JS heap allocated per frame, averaged over `n` undrawn frames (only meaningful as a before/after comparison). */
    alloc(n = 2000) {
      world.stop();
      const heap = () => (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? 0;
      let t = performance.now() / 1000;
      let grown = 0, prev = heap(); // sum of the rises only, so a garbage collection in the middle does not hide the allocation
      for (let i = 0; i < n; i++) { world.step(1 / 30, (t += 1 / 30), false); const h = heap(); if (h > prev) grown += h - prev; prev = h; }
      return Math.round(grown / n);
    },
    /** Average CPU milliseconds per frame over `n` frames (simulation and draw submission; the GPU's own time is not included). */
    bench(n = 150) {
      world.stop();
      let t = performance.now() / 1000;
      const t0 = performance.now();
      for (let i = 0; i < n; i++) world.step(1 / 30, (t += 1 / 30));
      return { ...world.info(), ms: (performance.now() - t0) / n, heapMB: ((performance as unknown as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? 0) / 1048576 };
    },
  };
}
