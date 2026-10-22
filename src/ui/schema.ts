import type { HoaKey } from "../eye/zernike.ts";
import type { MessageKey } from "../i18n.ts";
import type { EyeState } from "../state.ts";

export type SliderDef = {
  path: string;
  label: MessageKey;
  min: number;
  max: number;
  step: number;
  digits: number;
  unit: MessageKey;
};

export type ToggleDef = {
  path: keyof EyeState;
  label: MessageKey;
};

export type SectionDef = {
  id: string;
  title: MessageKey;
  lead?: MessageKey;
  sliders?: SliderDef[];
  toggles?: ToggleDef[];
};

const hoa = (key: HoaKey, label: MessageKey): SliderDef => ({
  path: `hoa.${key}`,
  label,
  min: -1.5,
  max: 1.5,
  step: 0.01,
  digits: 2,
  unit: "unit.um",
});

export const sections: SectionDef[] = [
  {
    id: "pupil",
    title: "pupil.title",
    lead: "pupil.lead",
    sliders: [
      { path: "pupilMm", label: "pupil.diameter", min: 1.5, max: 8, step: 0.05, digits: 2, unit: "unit.mm" },
      { path: "pupilDx", label: "pupil.dx", min: -1.5, max: 1.5, step: 0.02, digits: 2, unit: "unit.mm" },
      { path: "pupilDy", label: "pupil.dy", min: -1.5, max: 1.5, step: 0.02, digits: 2, unit: "unit.mm" },
    ],
  },
  {
    id: "cornea",
    title: "cornea.title",
    lead: "cornea.lead",
    sliders: [
      { path: "corneaR", label: "cornea.r", min: 6.5, max: 9, step: 0.02, digits: 2, unit: "unit.mm" },
      { path: "corneaQ", label: "cornea.q", min: -0.8, max: 0.4, step: 0.01, digits: 2, unit: "unit.none" },
      { path: "corneaCyl", label: "cornea.cyl", min: -6, max: 6, step: 0.05, digits: 2, unit: "unit.d" },
      { path: "corneaAxis", label: "cornea.axis", min: 0, max: 180, step: 1, digits: 0, unit: "unit.deg" },
    ],
  },
  {
    id: "lens",
    title: "lens.title",
    lead: "lens.lead",
    sliders: [
      { path: "lensRa", label: "lens.ra", min: 6, max: 14, step: 0.05, digits: 2, unit: "unit.mm" },
      { path: "lensRp", label: "lens.rp", min: -8.5, max: -4.5, step: 0.05, digits: 2, unit: "unit.mm" },
      { path: "lensT", label: "lens.t", min: 3.2, max: 5.5, step: 0.02, digits: 2, unit: "unit.mm" },
      { path: "lensN", label: "lens.n", min: 1.38, max: 1.46, step: 0.001, digits: 3, unit: "unit.none" },
    ],
  },
  {
    id: "eye",
    title: "eye.title",
    lead: "eye.lead",
    sliders: [
      { path: "axial", label: "eye.axial", min: 20, max: 28, step: 0.02, digits: 2, unit: "unit.mm" },
      { path: "acd", label: "eye.acd", min: 2.2, max: 4.5, step: 0.02, digits: 2, unit: "unit.mm" },
      { path: "age", label: "eye.age", min: 10, max: 85, step: 1, digits: 0, unit: "unit.years" },
      { path: "stimulus", label: "eye.stimulus", min: 0, max: 6, step: 0.05, digits: 2, unit: "unit.d" },
      { path: "response", label: "eye.response", min: 0, max: 8, step: 0.05, digits: 2, unit: "unit.d" },
      { path: "cataract", label: "eye.cataract", min: 0, max: 1, step: 0.01, digits: 2, unit: "unit.none" },
      { path: "yellow", label: "eye.yellow", min: 0, max: 1, step: 0.01, digits: 2, unit: "unit.none" },
    ],
  },
  {
    id: "glasses",
    title: "glasses.title",
    lead: "glasses.lead",
    sliders: [
      { path: "glassesS", label: "glasses.s", min: -12, max: 12, step: 0.25, digits: 2, unit: "unit.d" },
      { path: "glassesC", label: "glasses.c", min: -6, max: 6, step: 0.25, digits: 2, unit: "unit.d" },
      { path: "glassesA", label: "glasses.a", min: 0, max: 180, step: 1, digits: 0, unit: "unit.deg" },
    ],
  },
  {
    id: "hoa",
    title: "hoa.title",
    lead: "hoa.lead",
    sliders: [
      hoa("defocus", "hoa.defocus"),
      hoa("sph", "hoa.sph"),
      hoa("astig0", "hoa.astig0"),
      hoa("astig45", "hoa.astig45"),
      hoa("comaX", "hoa.comaX"),
      hoa("comaY", "hoa.comaY"),
      hoa("trefX", "hoa.trefX"),
      hoa("trefY", "hoa.trefY"),
    ],
  },
  {
    id: "spectrum",
    title: "spectrum.title",
    lead: "spectrum.lead",
    toggles: [{ path: "spectral", label: "spectrum.on" }],
    sliders: [
      { path: "lca", label: "spectrum.lca", min: 0, max: 2, step: 0.02, digits: 2, unit: "unit.none" },
      { path: "lambda", label: "spectrum.lambda", min: 420, max: 680, step: 1, digits: 0, unit: "unit.nm" },
    ],
  },
  {
    id: "view",
    title: "view.title",
    toggles: [
      { path: "flatWave", label: "view.flat" },
      { path: "showPupil", label: "view.pupil" },
      { path: "showWave", label: "view.wave" },
      { path: "showPsf", label: "view.psf" },
      { path: "psfLog", label: "view.log" },
    ],
  },
];

export type PanelMode = "simple" | "advanced";

const SIMPLE_PATHS = new Set<string>([
  "pupilMm",
  "corneaCyl",
  "corneaAxis",
  "age",
  "stimulus",
  "response",
  "glassesS",
  "glassesC",
  "glassesA",
]);

export function visibleGroups(mode: PanelMode): SectionDef[] {
  if (mode === "advanced") return sections;
  const groups: SectionDef[] = [];
  for (const section of sections) {
    const sliders = section.sliders?.filter((slider) => SIMPLE_PATHS.has(slider.path));
    const toggles = section.toggles?.filter((toggle) => SIMPLE_PATHS.has(toggle.path));
    if ((sliders?.length ?? 0) === 0 && (toggles?.length ?? 0) === 0) continue;
    const group: SectionDef = { id: section.id, title: section.title };
    // The eye lead describes axial length, which the short panel hides.
    if (section.lead && section.id !== "eye") group.lead = section.lead;
    if (sliders && sliders.length > 0) group.sliders = sliders;
    if (toggles && toggles.length > 0) group.toggles = toggles;
    groups.push(group);
  }
  return groups;
}

export function readNumber(state: EyeState, path: string): number {
  if (path.startsWith("hoa.")) return state.hoa[path.slice(4) as HoaKey];
  return state[path as keyof EyeState] as number;
}

export function writeNumber(state: EyeState, path: string, value: number): void {
  if (path.startsWith("hoa.")) state.hoa[path.slice(4) as HoaKey] = value;
  else (state[path as keyof EyeState] as number) = value;
}

export function readBool(state: EyeState, path: keyof EyeState): boolean {
  return Boolean(state[path]);
}

export function writeBool(state: EyeState, path: keyof EyeState, value: boolean): void {
  (state[path] as boolean) = value;
}
