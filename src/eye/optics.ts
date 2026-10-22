import { accommodativeAmplitude, chromaticDefocus, traceEye } from "./refraction.ts";
import {
  anatomicalSpherical,
  jacksonToAstig,
  powerFromCyl,
  scaFromPower,
  sphereToC20,
  type Hoa,
} from "./zernike.ts";
import type { EyeState } from "../state.ts";

export type Optics = {
  ok: boolean;
  vitreous: number;
  accAmp: number;
  accUsed: number;
  /** Eye, including corneal cylinder, relative to the object. */
  eyeM: number;
  eyeJ0: number;
  eyeJ45: number;
  eyeS: number;
  eyeC: number;
  eyeAxis: number;
  /** What remains while wearing the entered glasses. */
  resM: number;
  resJ0: number;
  resJ45: number;
  resS: number;
  resC: number;
  resAxis: number;
  c20: number;
  c22: number;
  c2m2: number;
  c40: number;
  hoa: Hoa;
  stray: number;
  /** Per-channel linear transmission, RGB. */
  transmission: [number, number, number];
  /** Wavelengths used for R, G, B. Identical when spectral is off. */
  lambdaNm: [number, number, number];
};

export function mediaTransmission(age: number, yellow: number): [number, number, number] {
  const years = Math.max(0, age - 20) / 70;
  const k = years * 0.55 + yellow * 1.15;
  return [Math.exp(-0.06 * k), Math.exp(-0.38 * k), Math.exp(-1.2 * k)];
}

export function strayFraction(age: number, cataract: number): number {
  const ageTerm = Math.pow(Math.max(age, 0) / 70, 4);
  return Math.min(0.92, 0.035 + 0.22 * ageTerm + 0.78 * cataract);
}

export function opticsOf(state: EyeState): Optics {
  const traced = traceEye({
    corneaR: state.corneaR,
    acd: state.acd,
    lensRa: state.lensRa,
    lensRp: state.lensRp,
    lensT: state.lensT,
    lensN: state.lensN,
    axial: state.axial,
  });
  const accAmp = accommodativeAmplitude(state.age);
  const accUsed = Math.min(Math.max(state.response, 0), accAmp);
  const stimulus = Math.max(0, state.stimulus);
  const eyeJ = powerFromCyl(state.corneaCyl, state.corneaAxis);
  const eyeM = (traced.ok ? traced.farM : 0) + state.corneaCyl / 2 + stimulus - accUsed;
  const glassesJ = powerFromCyl(state.glassesC, state.glassesA);
  const resM = eyeM - (state.glassesS + state.glassesC / 2);
  const resJ0 = eyeJ.j0 - glassesJ.j0;
  const resJ45 = eyeJ.j45 - glassesJ.j45;
  const eyeSca = scaFromPower(eyeM, eyeJ.j0, eyeJ.j45);
  const resSca = scaFromPower(resM, resJ0, resJ45);
  const astig = jacksonToAstig(resJ0, resJ45);
  const lambdaNm: [number, number, number] = state.spectral
    ? [630, 545, 455]
    : [state.lambda, state.lambda, state.lambda];
  return {
    ok: traced.ok,
    vitreous: traced.vitreous,
    accAmp,
    accUsed,
    eyeM,
    eyeJ0: eyeJ.j0,
    eyeJ45: eyeJ.j45,
    eyeS: eyeSca.s,
    eyeC: eyeSca.c,
    eyeAxis: eyeSca.axis,
    resM,
    resJ0,
    resJ45,
    resS: resSca.s,
    resC: resSca.c,
    resAxis: resSca.axis,
    c20: state.flatWave ? 0 : sphereToC20(resM),
    c22: state.flatWave ? 0 : astig.astig0,
    c2m2: state.flatWave ? 0 : astig.astig45,
    c40: state.flatWave ? 0 : anatomicalSpherical(state.corneaQ, state.age, accUsed),
    hoa: state.flatWave
      ? { defocus: 0, sph: 0, astig0: 0, astig45: 0, comaX: 0, comaY: 0, trefX: 0, trefY: 0 }
      : state.hoa,
    stray: state.flatWave && state.cataract === 0 ? strayFraction(state.age, 0) : strayFraction(state.age, state.cataract),
    transmission: mediaTransmission(state.age, state.yellow),
    lambdaNm,
  };
}

/** Extra defocus (dioptres) at a wavelength, scaled by the LCA control. */
export function lcaShift(lambdaNm: number, strength: number, spectral: boolean): number {
  if (!spectral && strength === 0) return 0;
  const delta = chromaticDefocus(lambdaNm) - chromaticDefocus(555);
  return delta * strength;
}
