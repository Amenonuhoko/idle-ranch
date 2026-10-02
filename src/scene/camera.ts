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

  constructor(private cam: THREE.PerspectiveCamera, private host: HTMLElement) {}

  private fit(): number {
    const hfov = 2 * Math.atan(Math.tan(rad(this.cam.fov) / 2) * this.cam.aspect);
    return Math.max(FIT_WIDTH / (2 * Math.tan(hfov / 2)), 22);
  }

  /** Moves the camera to the current state. Call after any size change. */
  apply() {
    const d = this.fit() * this.zoom, cp = Math.cos(this.pitch);
    this.cam.position.set(this.target.x + d * cp * Math.sin(this.yaw), this.target.y + d * Math.sin(this.pitch), this.target.z + d * cp * Math.cos(this.yaw));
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

  /** Jumps to the next preset view; returns its name. */
  nextView(): string {
    this.viewIndex = (this.viewIndex + 1) % VIEWS.length;
    const v = VIEWS[this.viewIndex];
    // turn the short way round
    this.tYaw += Math.atan2(Math.sin(v.yaw - this.tYaw), Math.cos(v.yaw - this.tYaw));
    this.tPitch = v.pitch; this.tZoom = v.zoom; this.tTarget.set(0, 0, 0.3);
    this.vYaw = this.vPitch = 0;
    return v.name;
  }

  /** Cuts straight to preset `i`, no glide (screenshots). */
  setView(i: number, zoom = VIEWS[i].zoom, at: [number, number] = [0, 0.3]) {
    const v = VIEWS[this.viewIndex = i];
    this.yaw = this.tYaw = v.yaw; this.pitch = this.tPitch = v.pitch; this.zoom = this.tZoom = zoom;
    this.target.set(at[0], 0, at[1]); this.tTarget.copy(this.target);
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

  /** Returns true if this release was a tap (short, still, one finger). */
  up(e: PointerEvent): boolean {
    const wasTap = this.pointers.size === 1 && !this.multi && !this.moved && performance.now() - this.startT < 500;
    this.pointers.delete(e.pointerId);
    return wasTap;
  }

  wheel(e: WheelEvent) { this.tZoom *= Math.exp(e.deltaY * 0.001); }

  private pan(dx: number, dy: number) {
    const upp = (FIT_WIDTH * this.zoom) / (this.host.clientWidth || 1);
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw)), fwd = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    this.tTarget.addScaledVector(right, -dx * upp).addScaledVector(fwd, (dy * upp) / Math.max(0.35, Math.sin(this.pitch)));
  }
}
