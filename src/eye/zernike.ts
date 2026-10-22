/** OSA / ANSI Zernike polynomials, pupil radius normalised to ρ. θ from +x toward +y. */

export const HOA_KEYS = [
  "defocus",
  "sph",
  "astig0",
  "astig45",
  "comaX",
  "comaY",
  "trefX",
  "trefY",
] as const;

export type HoaKey = (typeof HOA_KEYS)[number];
export type Hoa = Record<HoaKey, number>;

export function zeroHoa(): Hoa {
  return {
    defocus: 0,
    sph: 0,
    astig0: 0,
    astig45: 0,
    comaX: 0,
    comaY: 0,
    trefX: 0,
    trefY: 0,
  };
}

/** Coefficients in micrometres over a 6 mm reference pupil. R is 3 mm. */
const R_REF = 3;

export function sphereToC20(mDioptres: number): number {
  return (-mDioptres * R_REF * R_REF) / (4 * Math.sqrt(3));
}

export function jacksonToAstig(j0: number, j45: number): { astig0: number; astig45: number } {
  const scale = (R_REF * R_REF) / (2 * Math.sqrt(6));
  return { astig0: -j0 * scale, astig45: -j45 * scale };
}

/** Minus-cylinder sph / cyl / axis from a power vector. */
export function scaFromPower(m: number, j0: number, j45: number): { s: number; c: number; axis: number } {
  const c = -2 * Math.hypot(j0, j45);
  let axis = (Math.atan2(j45, j0) * 180) / Math.PI / 2;
  if (c === 0) axis = 0;
  axis = ((axis % 180) + 180) % 180;
  const s = m - c / 2;
  return { s, c, axis };
}

export function powerFromCyl(cyl: number, axisDeg: number): { j0: number; j45: number } {
  const a = (axisDeg * Math.PI) / 180;
  return {
    j0: -(cyl / 2) * Math.cos(2 * a),
    j45: -(cyl / 2) * Math.sin(2 * a),
  };
}

export function wavefrontUm(rho: number, theta: number, c: Hoa, c20Clin: number, c22: number, c2m2: number, c40Anatomy: number): number {
  const r2 = rho * rho;
  const r3 = r2 * rho;
  const r4 = r2 * r2;
  const z20 = Math.sqrt(3) * (2 * r2 - 1);
  const z22 = Math.sqrt(6) * r2 * Math.cos(2 * theta);
  const z2m2 = Math.sqrt(6) * r2 * Math.sin(2 * theta);
  const z31 = Math.sqrt(8) * (3 * r3 - 2 * rho) * Math.cos(theta);
  const z3m1 = Math.sqrt(8) * (3 * r3 - 2 * rho) * Math.sin(theta);
  const z33 = Math.sqrt(8) * r3 * Math.cos(3 * theta);
  const z3m3 = Math.sqrt(8) * r3 * Math.sin(3 * theta);
  const z40 = Math.sqrt(5) * (6 * r4 - 6 * r2 + 1);
  return (
    (c20Clin + c.defocus) * z20 +
    (c22 + c.astig0) * z22 +
    (c2m2 + c.astig45) * z2m2 +
    c.comaX * z31 +
    c.comaY * z3m1 +
    c.trefX * z33 +
    c.trefY * z3m3 +
    (c40Anatomy + c.sph) * z40
  );
}

/**
 * Corneal asphericity plus the young lens's partial compensation.
 * About +0.05 µm at Q = −0.26 and age 25, over the 6 mm reference pupil.
 */
export function anatomicalSpherical(corneaQ: number, age: number, accommodation: number): number {
  const cornea = 0.45 * (corneaQ - -0.52);
  const lens = -0.07 * Math.max(0, 1 - age / 100);
  const acc = -0.012 * accommodation;
  return cornea + lens + acc;
}
