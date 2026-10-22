import type { EyeState } from "../state.ts";

export type Aperture = {
  /** Transmission, row-major, y increases upward. Length n*n. */
  mask: Float32Array;
  n: number;
  /** Pupil-plane window, millimetres. */
  windowMm: number;
};

export function buildAperture(state: EyeState, n: number, windowMm: number): Aperture {
  const mask = new Float32Array(n * n);
  const dx = windowMm / n;
  const radius = state.pupilMm / 2;
  const r2 = radius * radius;
  for (let j = 0; j < n; j++) {
    const y = (j + 0.5 - n / 2) * dx;
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5 - n / 2) * dx;
      const px = x - state.pupilDx;
      const py = y - state.pupilDy;
      if (px * px + py * py > r2) continue;
      mask[j * n + i] = 1;
    }
  }
  return { mask, n, windowMm };
}
