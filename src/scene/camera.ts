import * as THREE from 'three';

const FIT_WIDTH = 12.5; // world units that fit across the screen at zoom 1
const rad = THREE.MathUtils.degToRad;
const PITCH = [rad(14), rad(78)] as const;
const ZOOM = [0.45, 1.35] as const;

export const VIEWS = [
  { name: 'Front', yaw: 0, pitch: rad(40), zoom: 1 },
  { name: 'Corner', yaw: rad(45), pitch: rad(34), zoom: 0.85 },
  { name: 'Top down', yaw: 0, pitch: rad(74), zoom: 1.05 },
  { name: 'Low', yaw: rad(-30), pitch: rad(17), zoom: 0.7 },
];

/** Orbit camera for touch and mouse. One finger orbits, two fingers pinch to zoom, twist to turn and drag to pan; the wheel zooms.
 *  Motion is damped toward targets, so view presets glide and a flick keeps turning for a moment. */
export class CameraRig {
  // starts on the Corner view, the one the owner liked best
  private yaw = VIEWS[1].yaw; private pitch = VIEWS[1].pitch; private zoom = VIEWS[1].zoom;
  private tYaw = VIEWS[1].yaw; private tPitch = VIEWS[1].pitch; private tZoom = VIEWS[1].zoom;
  private vYaw = 0; private vPitch = 0;
  private target = new THREE.Vector3(0, 0, 0.3);
  private tTarget = new THREE.Vector3(0, 0, 0.3);
  private pointers = new Map<number, { x: number; y: number }>();
  private startPos = { x: 0, y: 0 }; private startT = 0; private multi = false; private moved = false;
  private viewIndex = 1;
  private lastTap = { x: 0, y: 0, t: 0 };
  private back: { x: number; z: number; zoom: number } | null = null; // where a double-tap focus returns to

  constructor(private cam: THREE.PerspectiveCamera, private host: HTMLElement) {}

  private fit(): number {
    const hfov = 2 * Math.atan(Math.tan(rad(this.cam.fov) / 2) * this.cam.aspect);
    return Math.max(FIT_WIDTH / (2 * Math.tan(hfov / 2)), 22);
  }

  /** Moves the camera to the current state. Call after any size change. */
  apply() {
    const d = this.fit() * this.zoom, cp = Math.cos(this.pitch);
    // never lower than 2.5: the limits already keep it about 4 up, this is the guard if they are ever loosened
    this.cam.position.set(this.target.x + d * cp * Math.sin(this.yaw), Math.max(2.5, this.target.y + d * Math.sin(this.pitch)), this.target.z + d * cp * Math.cos(this.yaw));
    this.cam.lookAt(this.target);
  }

  update(dt: number) {
    if (this.pointers.size === 0) { // coast after a flick
      this.tYaw += this.vYaw * dt; this.tPitch += this.vPitch * dt;
      const f = Math.exp(-4 * dt); this.vYaw *= f; this.vPitch *= f;
    }
    this.tPitch = THREE.MathUtils.clamp(this.tPitch, PITCH[0], PITCH[1]);
    this.tZoom = THREE.MathUtils.clamp(this.tZoom, ZOOM[0], ZOOM[1]);
    this.tTarget.x = THREE.MathUtils.clamp(this.tTarget.x, -5, 5);
    this.tTarget.z = THREE.MathUtils.clamp(this.tTarget.z, -6, 6);
    const k = 1 - Math.exp(-10 * dt);
    this.yaw += (this.tYaw - this.yaw) * k; this.pitch += (this.tPitch - this.pitch) * k; this.zoom += (this.tZoom - this.zoom) * k;
    this.target.lerp(this.tTarget, k);
    this.apply();
  }

  /** Glides to the next preset view; returns its name. */
  nextView(): string { this.viewIndex = (this.viewIndex + 1) % VIEWS.length; return this.home(); }

  /** Glides back to the current preset: undoes zoom, pan and a double-tap focus. Returns its name. */
  home(): string {
    const v = VIEWS[this.viewIndex];
    // turn the short way round
    this.tYaw += Math.atan2(Math.sin(v.yaw - this.tYaw), Math.cos(v.yaw - this.tYaw));
    this.tPitch = v.pitch; this.tZoom = v.zoom; this.tTarget.set(0, 0, 0.3);
    this.vYaw = this.vPitch = 0; this.back = null;
    return v.name;
  }

  /** Cuts straight to preset `i`, no glide (screenshots). */
  setView(i: number, zoom = VIEWS[i].zoom, at: [number, number] = [0, 0.3]) {
    const v = VIEWS[this.viewIndex = i];
    this.yaw = this.tYaw = v.yaw; this.pitch = this.tPitch = v.pitch; this.zoom = this.tZoom = zoom;
    this.target.set(at[0], 0, at[1]); this.tTarget.copy(this.target);
    this.apply();
  }

  /** Double-tap: glide in on a spot of the field. Double-tap again to glide back to where the view was. */
  focus(x: number, z: number) {
    if (this.back) { this.tTarget.set(this.back.x, 0, this.back.z); this.tZoom = this.back.zoom; this.back = null; return; }
    this.back = { x: this.tTarget.x, z: this.tTarget.z, zoom: this.tZoom };
    this.tTarget.set(x, 0, z); this.tZoom = Math.min(this.tZoom, 0.5);
    this.vYaw = this.vPitch = 0;
  }

  /** The view as plain numbers, to remember between sessions; `restore` takes them back (and ignores anything odd). */
  save() { return { yaw: this.tYaw, pitch: this.tPitch, zoom: this.tZoom, view: this.viewIndex }; }
  restore(o: unknown) {
    const v = o as { yaw: number; pitch: number; zoom: number; view: number } | null;
    if (!v || ![v.yaw, v.pitch, v.zoom, v.view].every(Number.isFinite)) return;
    this.yaw = this.tYaw = v.yaw;
    this.pitch = this.tPitch = THREE.MathUtils.clamp(v.pitch, PITCH[0], PITCH[1]);
    this.zoom = this.tZoom = THREE.MathUtils.clamp(v.zoom, ZOOM[0], ZOOM[1]);
    this.viewIndex = Math.abs(Math.round(v.view)) % VIEWS.length;
    this.apply();
  }

  /** Back to the Corner view. */
  reset() { this.viewIndex = 0; this.nextView(); }

  // ---- gestures: down and move feed the rig; up reports whether the touch was a tap ----
  down(e: PointerEvent) {
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.pointers.size === 1) { this.startPos = { x: e.clientX, y: e.clientY }; this.startT = performance.now(); this.multi = false; this.moved = false; this.vYaw = this.vPitch = 0; }
    else this.multi = true;
  }

  move(e: PointerEvent) {
    const p = this.pointers.get(e.pointerId);
    if (!p) return;
    const before = [...this.pointers.values()].map((q) => ({ ...q }));
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (Math.hypot(e.clientX - this.startPos.x, e.clientY - this.startPos.y) > 8) this.moved = true;
    if (this.pointers.size === 1) {
      if (!this.moved) return;
      if (e.pointerType === 'mouse' && (e.shiftKey || e.buttons === 2)) this.pan(dx, dy);
      else {
        const dY = -dx * 0.007, dP = dy * 0.005;
        this.tYaw += dY; this.tPitch += dP;
        this.vYaw = dY * 30; this.vPitch = dP * 30; // flick speed, per second
      }
    } else if (this.pointers.size === 2) {
      const a = before, b = [...this.pointers.values()];
      const d0 = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y), d1 = Math.hypot(b[0].x - b[1].x, b[0].y - b[1].y);
      if (d0 > 10 && d1 > 10) this.tZoom *= d0 / d1;
      this.tYaw -= Math.atan2(b[1].y - b[0].y, b[1].x - b[0].x) - Math.atan2(a[1].y - a[0].y, a[1].x - a[0].x); // twist turns the view
      this.pan(((b[0].x + b[1].x) - (a[0].x + a[1].x)) / 2, ((b[0].y + b[1].y) - (a[0].y + a[1].y)) / 2);
    }
  }

  /** What this release was: a 'tap' (short, still, one finger), the second tap of a 'double' tap in the same place, or '' for a drag. */
  up(e: PointerEvent): '' | 'tap' | 'double' {
    const now = performance.now(), wasTap = this.pointers.size === 1 && !this.multi && !this.moved && now - this.startT < 500;
    this.pointers.delete(e.pointerId);
    if (!wasTap) return '';
    const double = now - this.lastTap.t < 320 && Math.hypot(e.clientX - this.lastTap.x, e.clientY - this.lastTap.y) < 30;
    this.lastTap = { x: e.clientX, y: e.clientY, t: double ? 0 : now };
    return double ? 'double' : 'tap';
  }

  wheel(e: WheelEvent) { this.tZoom *= Math.exp(e.deltaY * 0.001); }

  private pan(dx: number, dy: number) {
    const upp = (FIT_WIDTH * this.zoom) / (this.host.clientWidth || 1);
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw)), fwd = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    this.tTarget.addScaledVector(right, -dx * upp).addScaledVector(fwd, (dy * upp) / Math.max(0.35, Math.sin(this.pitch)));
  }
}
