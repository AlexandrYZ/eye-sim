import { opticsOf } from "../src/eye/optics.ts";
import { scaFromPower, sphereToC20 } from "../src/eye/zernike.ts";
import { Engine, type SourceImage } from "../src/optics/simulate.ts";
import { deutanColorMatrix } from "../src/preview/color-vision.ts";
import { applyPreset, cloneState } from "../src/state.ts";

function assert(cond: boolean, message: string): void {
  if (!cond) throw new Error(message);
}

function bars(n: number): SourceImage {
  const r = new Float32Array(n * n);
  const g = new Float32Array(n * n);
  const b = new Float32Array(n * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const on = Math.floor(x / 4) % 2 === 0 && y > n * 0.25 && y < n * 0.75;
      const v = on ? 1 : 0.05;
      const p = y * n + x;
      r[p] = v;
      g[p] = v;
      b[p] = v * 0.9;
    }
  }
  return { n, rev: 1, r, g, b };
}

function variance(rgba: Uint8ClampedArray): number {
  let sum = 0;
  let sum2 = 0;
  const n = rgba.length / 4;
  for (let i = 0; i < rgba.length; i += 4) {
    const y = (0.2126 * rgba[i] + 0.7152 * rgba[i + 1] + 0.0722 * rgba[i + 2]) / 255;
    sum += y;
    sum2 += y * y;
  }
  const mean = sum / n;
  return sum2 / n - mean * mean;
}

const emme = opticsOf(cloneState());
assert(emme.ok, "schematic eye traces");
assert(Math.abs(emme.eyeS) < 0.15, `relaxed eye should be near emmetropia, got ${emme.eyeS.toFixed(3)} D`);

const myopic = cloneState();
myopic.axial = 25.1;
const my = opticsOf(myopic);
assert(my.eyeS < -2.5, `longer eye should be myopic, got ${my.eyeS.toFixed(3)} D`);

const corrected = cloneState(myopic);
corrected.glassesS = Math.round(my.eyeS * 4) / 4;
const fix = opticsOf(corrected);
assert(Math.abs(fix.resS) < 0.35, `glasses should cancel myopia, residual ${fix.resS.toFixed(3)} D`);

const near = cloneState();
near.stimulus = 3;
near.response = 0;
const read = opticsOf(near);
assert(read.eyeS > 2.5 && read.eyeS < 3.4, `unaccommodated near demand should be about +3 D, got ${read.eyeS.toFixed(3)}`);

const old = cloneState();
old.age = 70;
old.response = 4;
const pres = opticsOf(old);
assert(pres.accUsed < 1, `age 70 cannot accommodate 4 D, used ${pres.accUsed.toFixed(2)}`);

assert(Math.abs(sphereToC20(-1) - 1.299) < 0.02, "1 D of myopia is about +1.3 µm of Z20");
const back = scaFromPower(-2, 0.5, 0);
assert(Math.abs(back.c + 1) < 1e-6 && Math.abs(back.s + 1.5) < 1e-6, `power vector round-trip s=${back.s} c=${back.c}`);

const engine = new Engine();
const src = bars(64);
const sharpState = cloneState();
sharpState.spectral = false;
sharpState.lambda = 555;
sharpState.age = 20;
sharpState.cataract = 0;
const sharp = engine.compute(sharpState, src);
assert(sharp.stats.strehl > 0.45, `emmetropic Strehl should be high, got ${sharp.stats.strehl.toFixed(3)}`);

const blurState = cloneState(sharpState);
blurState.axial = 25.4;
const blur = engine.compute(blurState, { ...src, rev: 2 });
const sharpVar = variance(sharp.rgba);
const blurVar = variance(blur.rgba);
assert(blur.stats.strehl < sharp.stats.strehl * 0.5, "defocus should drop Strehl");
assert(blurVar < sharpVar * 0.85, `blur should lower contrast (${blurVar.toFixed(4)} vs ${sharpVar.toFixed(4)})`);

const flat = engine.compute(applyPreset({ id: "diffraction", patch: { pupilMm: 3, flatWave: true, spectral: false, lambda: 555, age: 20 } }), {
  ...src,
  rev: 3,
});
assert(flat.stats.strehl > 0.8, `flat wavefront Strehl ${flat.stats.strehl.toFixed(3)}`);

const identity = [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0];
assert(deutanColorMatrix(0).every((value, i) => value === identity[i]), "0% deutan transform is identity");
assert(deutanColorMatrix(50)[0] === 0.547494, "50% uses the tabulated Machado coefficient");
assert(Math.abs(deutanColorMatrix(55)[0] - 0.523179) < 1e-6, "55% interpolates between the 50% and 60% matrices");
assert(deutanColorMatrix(100)[0] === 0.367322, "100% uses the deuteranopia matrix");
for (let level = 0; level <= 100; level++) {
  const matrix = deutanColorMatrix(level);
  for (const i of [0, 5, 10]) {
    assert(Math.abs(matrix[i] + matrix[i + 1] + matrix[i + 2] - 1) < 2e-6, `deutan preserves gray at ${level}%`);
  }
}

console.log(
  `ok  emmetropia ${emme.eyeS.toFixed(2)} D  myopia ${my.eyeS.toFixed(2)} D  strehl ${sharp.stats.strehl.toFixed(2)} → ${blur.stats.strehl.toFixed(3)}  contrast ${sharpVar.toFixed(4)} → ${blurVar.toFixed(4)}`,
);
console.log("ok  Machado deutan matrices");
