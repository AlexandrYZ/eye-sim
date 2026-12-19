export type Rect = { left: number; right: number; back: number; front: number };
export type Position = { x: number; z: number };

export const bounds: Rect = { left: -18, right: 20.5, back: -7, front: 12 };
const radius = 0.3;

export function walk(pos: Position, yaw: number, forward: number, right: number, distance: number, walls: Rect[]) {
  const scale = distance / Math.max(1, Math.hypot(forward, right));
  const dx = (right * Math.cos(yaw) - forward * Math.sin(yaw)) * scale;
  const dz = (-forward * Math.cos(yaw) - right * Math.sin(yaw)) * scale;
  const clear = (x: number, z: number) =>
    x >= bounds.left + radius &&
    x <= bounds.right - radius &&
    z >= bounds.back + radius &&
    z <= bounds.front - radius &&
    walls.every((w) => x <= w.left - radius || x >= w.right + radius || z <= w.back - radius || z >= w.front + radius);
  // Resolve axes separately so a diagonal step slides along a facade.
  const steps = Math.max(1, Math.ceil(distance / radius));
  for (let i = 0; i < steps; i++) {
    if (clear(pos.x + dx / steps, pos.z)) pos.x += dx / steps;
    if (clear(pos.x, pos.z + dz / steps)) pos.z += dz / steps;
  }
}
