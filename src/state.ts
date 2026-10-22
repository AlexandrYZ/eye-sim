import { HOA_KEYS, zeroHoa, type Hoa, type HoaKey } from "./eye/zernike.ts";

export type EyeState = {
  pupilMm: number;
  pupilDx: number;
  pupilDy: number;
  corneaR: number;
  corneaQ: number;
  corneaCyl: number;
  corneaAxis: number;
  acd: number;
  lensRa: number;
  lensRp: number;
  lensT: number;
  lensN: number;
  stimulus: number;
  response: number;
  axial: number;
  age: number;
  cataract: number;
  yellow: number;
  glassesS: number;
  glassesC: number;
  glassesA: number;
  hoa: Hoa;
  spectral: boolean;
  lca: number;
  lambda: number;
  fov: number;
  exposure: number;
  flatWave: boolean;
  showPupil: boolean;
  showWave: boolean;
  showPsf: boolean;
  psfLog: boolean;
};

export const DEFAULT_STATE: EyeState = {
  pupilMm: 4,
  pupilDx: 0,
  pupilDy: 0,
  corneaR: 7.8,
  corneaQ: -0.26,
  corneaCyl: 0,
  corneaAxis: 90,
  acd: 3.6,
  lensRa: 10.2,
  lensRp: -6,
  lensT: 3.6,
  lensN: 1.42,
  stimulus: 0,
  response: 0,
  axial: 23.78,
  age: 28,
  cataract: 0,
  yellow: 0,
  glassesS: 0,
  glassesC: 0,
  glassesA: 0,
  hoa: zeroHoa(),
  spectral: true,
  lca: 1,
  lambda: 550,
  fov: 12,
  exposure: 0,
  flatWave: false,
  showPupil: true,
  showWave: true,
  showPsf: true,
  psfLog: true,
};

export type Preset = {
  id: string;
  patch: Partial<Omit<EyeState, "hoa">> & { hoa?: Partial<Hoa> };
};

export const PRESETS: Preset[] = [
  { id: "emmetrope", patch: {} },
  { id: "myopia", patch: { axial: 25.05, pupilMm: 4.5 } },
  { id: "hyperopia", patch: { axial: 22.85 } },
  { id: "astigmatism", patch: { corneaCyl: -1.75, corneaAxis: 15, pupilMm: 4.5 } },
  { id: "presbyopia", patch: { age: 64, stimulus: 3, response: 3, pupilMm: 3.2 } },
  {
    id: "keratoconus",
    patch: {
      corneaR: 6.7,
      corneaQ: -0.7,
      corneaCyl: -4,
      corneaAxis: 55,
      pupilMm: 5,
      hoa: { comaY: 0.55, comaX: 0.2, trefX: 0.35, astig45: 0.15 },
    },
  },
  { id: "cataract", patch: { age: 76, cataract: 0.72, yellow: 0.55, pupilMm: 3.2, lensN: 1.44 } },
  { id: "diffraction", patch: { pupilMm: 2.5, flatWave: true, cataract: 0, yellow: 0 } },
];

export function cloneState(state: EyeState = DEFAULT_STATE): EyeState {
  return {
    ...state,
    hoa: { ...state.hoa },
  };
}

export function applyPreset(preset: Preset): EyeState {
  const next = cloneState(DEFAULT_STATE);
  const { hoa, ...rest } = preset.patch;
  Object.assign(next, rest);
  if (hoa) {
    for (const key of HOA_KEYS) {
      const value = hoa[key as HoaKey];
      if (value !== undefined) next.hoa[key as HoaKey] = value;
    }
  }
  return next;
}

export function stateFromJson(raw: unknown): EyeState | null {
  if (!raw || typeof raw !== "object") return null;
  const base = cloneState();
  const record = raw as Partial<EyeState>;
  for (const key of Object.keys(base) as (keyof EyeState)[]) {
    if (key === "hoa") continue;
    const value = record[key];
    if (typeof value === typeof base[key]) {
      (base[key] as EyeState[typeof key]) = value as EyeState[typeof key];
    }
  }
  if (record.hoa && typeof record.hoa === "object") {
    for (const key of HOA_KEYS) {
      const value = record.hoa[key];
      if (typeof value === "number" && Number.isFinite(value)) base.hoa[key] = value;
    }
  }
  return base;
}
