import { walk, type Rect } from "./motion.ts";
import type { PerspectiveCamera } from "three";

export function controls(
  canvas: HTMLCanvasElement,
  camera: PerspectiveCamera,
  actions: {
    active: () => boolean;
    pause: () => void;
    use: () => void;
    read: () => void;
    turn: (delta: number) => void;
    inspecting: () => boolean;
    leaveLock: () => void;
  },
) {
  const keys = new Set<string>();
  const stick = document.querySelector<HTMLElement>("#stick")!;
  const knob = stick.firstElementChild as HTMLElement;
  let sx = 0,
    sy = 0,
    step = 0;
  let drag: { id: number; x: number; y: number; travel: number } | undefined;
  let stickId: number | undefined;
  const locked = () => document.pointerLockElement === canvas;
  const clear = () => {
    keys.clear();
    sx = sy = 0;
    drag = stickId = undefined;
    knob.style.transform = "";
  };
  function look(dx: number, dy: number) {
    if (actions.inspecting()) return;
    camera.rotation.y -= dx;
    camera.rotation.x = Math.min(1.38, Math.max(-1.48, camera.rotation.x - dy));
  }
  function capture() {
    if (!matchMedia("(pointer:fine)").matches || !canvas.requestPointerLock || locked()) return;
    try {
      // Drag and arrow controls also work in embedded browsers that deny capture.
      canvas.requestPointerLock()?.catch(() => {});
    } catch {
      /* capture unsupported */
    }
  }
  document.addEventListener("pointerlockchange", () => {
    if (!locked() && actions.active()) actions.pause();
    else if (locked() && !actions.active()) document.exitPointerLock();
  });
  document.addEventListener("mousemove", (e) => {
    if (actions.active() && locked()) look(e.movementX * 0.00235, e.movementY * 0.00235);
  });
  canvas.onpointerdown = (e) => {
    if (!actions.active() || e.button !== 0) return;
    if (locked()) return actions.use();
    canvas.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, travel: 0 };
  };
  canvas.onpointermove = (e) => {
    if (!drag || drag.id !== e.pointerId || locked()) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    drag.travel += Math.hypot(dx, dy);
    look(dx * 0.005, dy * 0.005);
    drag.x = e.clientX;
    drag.y = e.clientY;
  };
  canvas.onpointerup = (e) => {
    if (drag?.id !== e.pointerId) return;
    if (drag.travel < 6) actions.use();
    drag = undefined;
  };
  canvas.onpointercancel = () => {
    drag = undefined;
  };
  function stickMove(e: PointerEvent) {
    if (stickId !== e.pointerId) return;
    const rect = stick.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2,
      y = e.clientY - rect.top - rect.height / 2;
    const length = Math.max(32, Math.hypot(x, y));
    sx = x / length;
    sy = y / length;
    knob.style.transform = `translate(${sx * 32}px,${sy * 32}px)`;
  }
  stick.onpointerdown = (e) => {
    stick.setPointerCapture(e.pointerId);
    stickId = e.pointerId;
    stickMove(e);
  };
  stick.onpointermove = stickMove;
  stick.onlostpointercapture = (e) => {
    if (stickId === e.pointerId) {
      stickId = undefined;
      sx = sy = 0;
      knob.style.transform = "";
    }
  };
  window.addEventListener("blur", () => {
    if (actions.active()) actions.pause();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && actions.active()) actions.pause();
  });
  window.addEventListener("keydown", (e) => {
    if (!actions.active() || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === "Escape" || e.code === "KeyP") return actions.pause();
    if (e.code === "KeyF" && !e.repeat) return actions.read();
    if (e.code === "KeyE" || e.code === "Space") {
      e.preventDefault();
      if (!e.repeat) actions.use();
      return;
    }
    if (actions.inspecting() && (e.code === "ArrowLeft" || e.code === "ArrowRight")) {
      e.preventDefault();
      actions.turn(e.code === "ArrowLeft" ? -1 : 1);
      return;
    }
    if (e.code === "KeyQ" || e.code === "KeyR") actions.turn(e.code === "KeyQ" ? -1 : 1);
    if (e.code.startsWith("Arrow")) e.preventDefault();
    keys.add(e.code);
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));
  const held = (code: string) => Number(keys.has(code));
  return {
    capture,
    clear,
    move(dt: number, walls: Rect[]) {
      look((held("ArrowRight") - held("ArrowLeft")) * dt * 1.9, (held("ArrowDown") - held("ArrowUp")) * dt * 1.5);
      const forward = held("KeyW") - held("KeyS") - sy;
      const right = held("KeyD") - held("KeyA") + sx;
      if (actions.inspecting()) {
        if (!forward && !right) return;
        actions.leaveLock();
      }
      const pos = camera.position;
      const x = pos.x,
        z = pos.z;
      walk(pos, camera.rotation.y, forward, right, dt * (held("ShiftLeft") ? 5.8 : 3.55), walls);
      step += Math.hypot(pos.x - x, pos.z - z) * 2.85;
      pos.y = 1.62 + 0.023 * Math.sin(step);
    },
  };
}
