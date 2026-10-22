/**
 * Corneal-plane refractive error of a relaxed schematic eye.
 *
 * Single corneal surface, homogeneous lens, vitreous. Object vergence is
 * solved so the image lands on the retina: that vergence is the far-point
 * correction in dioptres. Negative means myopia.
 *
 * Lengths in millimetres, vergence in dioptres.
 */

export type Schematic = {
  corneaR: number;
  acd: number;
  lensRa: number;
  lensRp: number;
  lensT: number;
  lensN: number;
  axial: number;
};

export type TraceResult = {
  /** Far-point correction at the cornea, dioptres. */
  farM: number;
  /** Vitreous length, millimetres. */
  vitreous: number;
  ok: boolean;
};

const N_AQ = 1.336;
const N_VIT = 1.336;

/** Image vergence after the lens minus the vergence the retina requires. */
export function focusError(L0: number, eye: Schematic): number | null {
  const tA = eye.acd / 1000;
  const tL = eye.lensT / 1000;
  const tV = eye.axial / 1000 - tA - tL;
  if (tV < 0.004 || eye.corneaR <= 0.5 || eye.lensRa === 0 || eye.lensRp === 0) return null;
  const rc = eye.corneaR / 1000;
  const ra = eye.lensRa / 1000;
  const rp = eye.lensRp / 1000;
  let L = L0;
  let Lp = L + (N_AQ - 1) / rc;
  const denA = 1 - (tA / N_AQ) * Lp;
  if (Math.abs(denA) < 1e-8) return null;
  L = Lp / denA;
  Lp = L + (eye.lensN - N_AQ) / ra;
  const denL = 1 - (tL / eye.lensN) * Lp;
  if (Math.abs(denL) < 1e-8) return null;
  L = Lp / denL;
  Lp = L + (N_VIT - eye.lensN) / rp;
  return Lp - N_VIT / tV;
}

export function traceEye(eye: Schematic): TraceResult {
  const vitreous = eye.axial - eye.acd - eye.lensT;
  if (focusError(0, eye) === null) return { farM: 0, vitreous, ok: false };
  let lo = -25;
  let hi = 25;
  for (let i = 0; i < 56; i++) {
    const mid = 0.5 * (lo + hi);
    const err = focusError(mid, eye);
    if (err === null) return { farM: 0, vitreous, ok: false };
    if (err > 0) hi = mid;
    else lo = mid;
  }
  return { farM: 0.5 * (lo + hi), vitreous, ok: true };
}

/** Hofstetter's minimum accommodative amplitude, dioptres. */
export function accommodativeAmplitude(age: number): number {
  return Math.max(0.25, 15 - 0.25 * age);
}

/**
 * Thibos 1992 longitudinal chromatic aberration, dioptres.
 * Zero is near 590 nm; blue is more myopic (negative).
 */
export function chromaticDefocus(lambdaNm: number): number {
  const um = lambdaNm / 1000;
  return 1.68524 - 0.63346 / (um - 0.2141);
}
