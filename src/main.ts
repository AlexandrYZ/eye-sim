import "@fontsource/spectral/400.css";
import "@fontsource/spectral/600.css";
import { accommodativeAmplitude } from "./eye/refraction.ts";
import { formatNum, formatRx, formatSigned, t, type Locale, type MessageKey } from "./i18n.ts";
import { drawScene, type SceneKind } from "./scene/draw.ts";
import { PRESETS, applyPreset, cloneState, stateFromJson, type EyeState } from "./state.ts";
import type { SimFrame, SourceImage } from "./optics/simulate.ts";
import { readBool, readNumber, sections, visibleGroups, writeBool, writeNumber, type PanelMode, type SectionDef, type SliderDef } from "./ui/schema.ts";
import EngineWorker from "./sim/worker.ts?worker";
import "./style.css";

const LOCALE_KEY = "eye-sim-locale";
const MODE_KEY = "eye-sim-mode";
const SCENE = 1024;

type SceneMode = SceneKind | "photo";

function requireApp(): HTMLElement {
  const found = document.querySelector<HTMLElement>("#app");
  if (!found) throw new Error("missing #app");
  return found;
}

const app = requireApp();

let locale: Locale = localStorage.getItem(LOCALE_KEY) === "en" ? "en" : "ru";
let panelMode: PanelMode = localStorage.getItem(MODE_KEY) === "advanced" ? "advanced" : "simple";
let state = cloneState();
let sceneMode: SceneMode = "chart";
let photo: ImageBitmap | null = null;
let photoName = "";
let rev = 1;
let seq = 0;
let latest = 0;
let running = false;
let dirty = false;
let lastFrame: SimFrame | null = null;
let activePreset = "emmetrope";

const worker = new EngineWorker();

const els = {
  title: el("h1"),
  lead: el("p"),
  eyeLabel: el("span"),
  eyeValue: el("span", "quiet-num"),
  resLabel: el("span"),
  resValue: el("span", "residual"),
  strehlLabel: el("span"),
  strehlValue: el("span", "quiet-num"),
  rmsLabel: el("span"),
  rmsValue: el("span", "quiet-num"),
  busy: el("p", "status"),
  hint: el("p", "hint"),
  drop: el("p", "drop-hint"),
  note: el("p", "note"),
  view: document.createElement("canvas"),
  pupil: document.createElement("canvas"),
  wave: document.createElement("canvas"),
  psf: document.createElement("canvas"),
  pupilCap: el("figcaption"),
  waveCap: el("figcaption"),
  psfCap: el("figcaption"),
  pupilFig: document.createElement("figure"),
  waveFig: document.createElement("figure"),
  psfFig: document.createElement("figure"),
};

els.view.className = "view";
els.view.width = SCENE;
els.view.height = SCENE;
for (const canvas of [els.pupil, els.wave, els.psf]) {
  canvas.width = 128;
  canvas.height = 128;
}

const sceneButtons = new Map<SceneMode, HTMLButtonElement>();
const presetButtons = new Map<string, HTMLButtonElement>();
const sliderInputs = new Map<string, HTMLInputElement>();
const sliderValues = new Map<string, HTMLElement>();
const toggleInputs = new Map<string, HTMLInputElement>();
const textNodes: Array<{ node: HTMLElement; key: MessageKey }> = [];

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  return node;
}

function bindText(node: HTMLElement, key: MessageKey): HTMLElement {
  textNodes.push({ node, key });
  return node;
}

function sliderMarkup(def: SliderDef, host: HTMLElement): void {
  const wrap = el("label", "slider");
  const name = el("span", "name");
  bindText(name, def.label);
  const val = el("span", "val");
  const input = document.createElement("input");
  input.type = "range";
  input.min = String(def.min);
  input.max = String(def.max);
  input.step = String(def.step);
  input.value = String(readNumber(state, def.path));
  input.setAttribute("aria-label", def.path);
  wrap.append(name, val, input);
  host.append(wrap);
  sliderInputs.set(def.path, input);
  sliderValues.set(def.path, val);
  input.addEventListener("input", () => {
    writeNumber(state, def.path, Number(input.value));
    activePreset = "";
    renderValues();
    schedule();
  });
}

function toggleMarkup(path: keyof EyeState, label: MessageKey, host: HTMLElement): void {
  const wrap = el("label", "toggle");
  const name = el("span");
  bindText(name, label);
  const input = document.createElement("input");
  input.type = "checkbox";
  input.checked = readBool(state, path);
  wrap.append(name, input);
  host.append(wrap);
  toggleInputs.set(path, input);
  input.addEventListener("change", () => {
    writeBool(state, path, input.checked);
    activePreset = "";
    renderValues();
    schedule();
  });
}

function build(): void {
  const top = el("header", "top");
  const brand = el("div", "brand");
  bindText(els.title, "app.title");
  bindText(els.lead, "app.lead");
  brand.append(els.title, els.lead);

  const locales = el("div", "locales");
  for (const code of ["ru", "en"] as const) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.locale = code;
    bindText(button, code === "ru" ? "locale.ru" : "locale.en");
    button.addEventListener("click", () => setLocale(code));
    locales.append(button);
  }
  brand.append(locales);

  const readouts = el("div", "readouts");
  const eye = el("div");
  bindText(els.eyeLabel, "readout.eye");
  els.eyeLabel.className = "k";
  eye.append(els.eyeLabel, els.eyeValue);
  const residual = el("div");
  bindText(els.resLabel, "readout.residual");
  els.resLabel.className = "k";
  residual.append(els.resLabel, els.resValue);
  const strehl = el("div");
  bindText(els.strehlLabel, "readout.strehl");
  els.strehlLabel.className = "k";
  strehl.append(els.strehlLabel, els.strehlValue);
  const rms = el("div");
  bindText(els.rmsLabel, "readout.rms");
  els.rmsLabel.className = "k";
  rms.append(els.rmsLabel, els.rmsValue);
  readouts.append(residual, eye, strehl, rms);
  const side = el("div", "head-side");
  top.append(brand, side);

  const work = el("div", "work");
  const stage = el("div", "stage");
  bindText(els.drop, "scene.drop");
  const insets = el("div", "insets");
  els.pupilFig.className = "inset";
  els.waveFig.className = "inset";
  els.psfFig.className = "inset";
  bindText(els.pupilCap, "inset.pupil");
  bindText(els.waveCap, "inset.wave");
  bindText(els.psfCap, "inset.psf");
  els.pupilFig.append(els.pupil, els.pupilCap);
  els.waveFig.append(els.wave, els.waveCap);
  els.psfFig.append(els.psf, els.psfCap);
  insets.append(els.pupilFig, els.waveFig, els.psfFig);
  stage.append(els.view, els.drop, insets);
  stage.addEventListener("dragover", (event) => {
    event.preventDefault();
    stage.classList.add("drag");
  });
  stage.addEventListener("dragleave", () => stage.classList.remove("drag"));
  stage.addEventListener("drop", (event) => {
    event.preventDefault();
    stage.classList.remove("drag");
    const file = event.dataTransfer?.files?.[0];
    if (file) void useFile(file);
  });

  const controls = el("div", "controls");
  controls.append(sceneSection(), presetSection());
  bindText(els.note, "app.note");
  controls.append(els.note, els.busy);
  mountGroups(controls);
  side.append(readouts, modeControl(controls));

  const shell = el("div", "shell");
  const workStage = stage;
  work.append(workStage, controls);
  shell.append(top, work);
  app.replaceChildren(shell);
}

function modeControl(controls: HTMLElement): HTMLLabelElement {
  const label = el("label", "mode");
  const name = el("span");
  bindText(name, "mode.advanced");
  const input = document.createElement("input");
  input.type = "checkbox";
  input.checked = panelMode === "advanced";
  label.classList.toggle("on", input.checked);
  label.append(name, input);
  input.addEventListener("change", () => {
    panelMode = input.checked ? "advanced" : "simple";
    localStorage.setItem(MODE_KEY, panelMode);
    label.classList.toggle("on", input.checked);
    mountGroups(controls);
    applyTexts();
    renderValues();
  });
  return label;
}

function mountGroups(controls: HTMLElement): void {
  for (const node of [...controls.querySelectorAll<HTMLElement>("[data-group]")]) {
    for (let i = textNodes.length - 1; i >= 0; i--) {
      if (node.contains(textNodes[i].node)) textNodes.splice(i, 1);
    }
    node.remove();
  }
  for (const path of [...sliderInputs.keys()]) {
    if (path === "fov" || path === "exposure") continue;
    sliderInputs.delete(path);
    sliderValues.delete(path);
  }
  toggleInputs.clear();
  for (const section of visibleGroups(panelMode)) {
    controls.insertBefore(groupBlock(section), els.note);
  }
}

function groupBlock(section: SectionDef): HTMLElement {
  const block = document.createElement("details");
  block.open = true;
  block.dataset.group = section.id;
  const summary = document.createElement("summary");
  bindText(summary, section.title);
  block.append(summary);
  if (section.lead) {
    const lead = el("p", "lead");
    bindText(lead, section.lead);
    block.append(lead);
  }
  if (section.id === "eye") block.append(els.hint);
  for (const toggle of section.toggles ?? []) toggleMarkup(toggle.path, toggle.label, block);
  for (const slider of section.sliders ?? []) sliderMarkup(slider, block);
  if (section.id === "view") block.append(fileRow());
  return block;
}

function sceneSection(): HTMLElement {
  const block = document.createElement("details");
  block.open = true;
  const summary = document.createElement("summary");
  bindText(summary, "scene.title");
  const lead = el("p", "lead");
  bindText(lead, "scene.lead");
  const choices = el("div", "choices");
  const photoButton = document.createElement("button");
  photoButton.type = "button";
  bindText(photoButton, "scene.photo");
  const file = document.createElement("input");
  file.type = "file";
  file.accept = "image/*";
  file.hidden = true;
  photoButton.addEventListener("click", () => file.click());
  file.addEventListener("change", () => {
    const picked = file.files?.[0];
    if (picked) void useFile(picked);
    file.value = "";
  });
  choices.append(photoButton);
  sceneButtons.set("photo", photoButton);
  for (const kind of ["chart", "lights", "grid"] as const) {
    const button = document.createElement("button");
    button.type = "button";
    bindText(button, `scene.${kind}` as MessageKey);
    button.addEventListener("click", () => {
      sceneMode = kind;
      rev += 1;
      renderValues();
      schedule();
    });
    sceneButtons.set(kind, button);
    choices.append(button);
  }
  const body = el("div");
  sliderMarkup(
    { path: "fov", label: "scene.fov", min: 4, max: 40, step: 0.2, digits: 1, unit: "unit.deg" },
    body,
  );
  sliderMarkup(
    { path: "exposure", label: "scene.exposure", min: -3, max: 3, step: 0.05, digits: 2, unit: "unit.ev" },
    body,
  );
  block.append(summary, lead, choices, file, body);
  return block;
}

function presetSection(): HTMLElement {
  const block = document.createElement("details");
  block.open = true;
  const summary = document.createElement("summary");
  bindText(summary, "presets.title");
  const choices = el("div", "choices");
  for (const preset of PRESETS) {
    const button = document.createElement("button");
    button.type = "button";
    bindText(button, `preset.${preset.id}` as MessageKey);
    button.addEventListener("click", () => {
      state = applyPreset(preset);
      activePreset = preset.id;
      syncControls();
      schedule();
    });
    presetButtons.set(preset.id, button);
    choices.append(button);
  }
  block.append(summary, choices);
  return block;
}

function fileRow(): HTMLElement {
  const row = el("div", "file-row");
  const save = document.createElement("button");
  save.type = "button";
  bindText(save, "view.export");
  save.addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "eye.json";
    a.click();
    URL.revokeObjectURL(url);
  });
  const load = document.createElement("button");
  load.type = "button";
  bindText(load, "view.import");
  const file = document.createElement("input");
  file.type = "file";
  file.accept = "application/json,.json";
  file.hidden = true;
  load.addEventListener("click", () => file.click());
  file.addEventListener("change", () => {
    const picked = file.files?.[0];
    file.value = "";
    if (!picked) return;
    void picked.text().then((text) => {
      try {
        const next = stateFromJson(JSON.parse(text));
        if (!next) {
          els.busy.textContent = t(locale, "file.badjson");
          return;
        }
        state = next;
        syncControls();
        schedule();
      } catch {
        els.busy.textContent = t(locale, "file.badjson");
      }
    });
  });
  row.append(save, load, file);
  return row;
}

function setLocale(next: Locale): void {
  locale = next;
  localStorage.setItem(LOCALE_KEY, next);
  document.documentElement.lang = next;
  applyTexts();
  renderValues();
  if (sceneMode === "chart") {
    rev += 1;
    schedule();
  }
}

function applyTexts(): void {
  for (const item of textNodes) item.node.textContent = t(locale, item.key);
  document.title = t(locale, "app.title");
  for (const button of document.querySelectorAll<HTMLButtonElement>("[data-locale]")) {
    button.setAttribute("aria-pressed", String(button.dataset.locale === locale));
  }
}

function valueText(path: string, value: number): string {
  if (path === "stimulus") {
    if (value < 0.08) return t(locale, "distance.far");
    const cm = 100 / value;
    return `${formatNum(locale, cm, 0)} ${t(locale, "unit.cm")} · ${formatNum(locale, value, 2)} ${t(locale, "unit.d")}`;
  }
  const def = findSlider(path);
  const digits = def?.digits ?? 2;
  const unit = def ? t(locale, def.unit) : "";
  const body = path === "glassesS" || path === "glassesC" || path === "corneaCyl"
    ? formatSigned(locale, value, digits)
    : formatNum(locale, value, digits);
  if (def?.unit === "unit.deg") return `${body}°`;
  return unit ? `${body} ${unit}` : body;
}

function findSlider(path: string): SliderDef | undefined {
  if (path === "fov") return { path, label: "scene.fov", min: 4, max: 40, step: 0.2, digits: 1, unit: "unit.deg" };
  if (path === "exposure") return { path, label: "scene.exposure", min: -3, max: 3, step: 0.05, digits: 2, unit: "unit.ev" };
  for (const section of sections) {
    const found = section.sliders?.find((slider) => slider.path === path);
    if (found) return found;
  }
  return undefined;
}

function renderValues(): void {
  for (const [path, node] of sliderValues) node.textContent = valueText(path, readNumber(state, path));
  const response = sliderInputs.get("response");
  if (response) response.max = String(Math.max(8, accommodativeAmplitude(state.age)));
  const amp = accommodativeAmplitude(state.age);
  els.hint.textContent = t(locale, "readout.acc", { n: formatNum(locale, amp, 2) });
  for (const [mode, button] of sceneButtons) button.setAttribute("aria-pressed", String(mode === sceneMode));
  for (const canvas of [els.pupilFig, els.waveFig, els.psfFig]) {
    /* visibility follows the toggles; frames still update */
  }
  for (const [id, button] of presetButtons) button.setAttribute("aria-pressed", String(id === activePreset));
  els.drop.textContent = sceneMode === "photo" && photoName ? photoName : t(locale, "scene.drop");
  els.pupilFig.hidden = !state.showPupil;
  els.waveFig.hidden = !state.showWave;
  els.psfFig.hidden = !state.showPsf;
  paintStats();
}

function syncControls(): void {
  for (const [path, input] of sliderInputs) input.value = String(readNumber(state, path));
  for (const [path, input] of toggleInputs) input.checked = readBool(state, path as keyof EyeState);
  renderValues();
}

function paintStats(): void {
  const stats = lastFrame?.stats;
  if (!stats) return;
  els.eyeValue.textContent = formatRx(locale, stats.eyeS, stats.eyeC, stats.eyeAxis);
  els.resValue.textContent = formatRx(locale, stats.resS, stats.resC, stats.resAxis);
  els.strehlValue.textContent = formatNum(locale, stats.strehl, 2);
  els.rmsValue.textContent = `${formatNum(locale, stats.rmsUm, 2)} ${t(locale, "unit.um")}`;
  if (!stats.ok) els.busy.textContent = t(locale, "readout.badeye");
}

function paintFrame(frame: SimFrame): void {
  lastFrame = frame;
  blit(els.view, frame.rgba, frame.sceneN);
  blit(els.pupil, frame.pupil, 128);
  blit(els.wave, frame.wave, 128);
  blit(els.psf, frame.psf, 128);
  if (!running) els.busy.textContent = frame.stats.ok ? "" : t(locale, "readout.badeye");
  paintStats();
}

function blit(canvas: HTMLCanvasElement, pixels: Uint8ClampedArray, n: number): void {
  if (canvas.width !== n) {
    canvas.width = n;
    canvas.height = n;
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.putImageData(new ImageData(new Uint8ClampedArray(pixels), n, n), 0, 0);
}

function linear(channel: number): number {
  const x = channel / 255;
  return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
}

let sourceCache: SourceImage | null = null;

function currentSource(): SourceImage {
  if (sourceCache && sourceCache.rev === rev && sourceCache.n === SCENE) return sourceCache;
  sourceCache = raster(SCENE);
  return sourceCache;
}

function raster(n: number): SourceImage {
  const canvas = document.createElement("canvas");
  canvas.width = n;
  canvas.height = n;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("no canvas");
  if (sceneMode === "photo" && photo) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(photo, 0, 0, n, n);
  } else {
    drawScene(ctx, n, sceneMode === "photo" ? "chart" : sceneMode, locale);
  }
  const data = ctx.getImageData(0, 0, n, n).data;
  const r = new Float32Array(n * n);
  const g = new Float32Array(n * n);
  const b = new Float32Array(n * n);
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    r[p] = linear(data[i]);
    g[p] = linear(data[i + 1]);
    b[p] = linear(data[i + 2]);
  }
  return { n, rev, r, g, b };
}

async function squareBitmap(raw: ImageBitmap): Promise<ImageBitmap> {
  const side = Math.min(raw.width, raw.height);
  const sx = (raw.width - side) / 2;
  const sy = (raw.height - side) / 2;
  if (raw.width === SCENE && raw.height === SCENE) return raw;
  try {
    const sized = await createImageBitmap(raw, sx, sy, side, side, {
      resizeWidth: SCENE,
      resizeHeight: SCENE,
      resizeQuality: "high",
    });
    if (sized.width === SCENE && sized.height === SCENE) return sized;
    sized.close();
  } catch {
    // The canvas path below covers browsers that ignore resizeQuality.
  }
  const a = document.createElement("canvas");
  const b = document.createElement("canvas");
  a.width = side;
  a.height = side;
  const actx = a.getContext("2d");
  if (!actx) throw new Error("no canvas");
  actx.imageSmoothingEnabled = true;
  actx.imageSmoothingQuality = "high";
  actx.drawImage(raw, sx, sy, side, side, 0, 0, side, side);
  let cw = side;
  let src = a;
  let dst = b;
  while (cw > SCENE * 2) {
    const next = Math.max(SCENE, Math.round(cw / 2));
    dst.width = next;
    dst.height = next;
    const dctx = dst.getContext("2d");
    if (!dctx) throw new Error("no canvas");
    dctx.imageSmoothingEnabled = true;
    dctx.imageSmoothingQuality = "high";
    dctx.drawImage(src, 0, 0, cw, cw, 0, 0, next, next);
    cw = next;
    const swap = src;
    src = dst;
    dst = swap;
  }
  if (cw !== SCENE) {
    dst.width = SCENE;
    dst.height = SCENE;
    const dctx = dst.getContext("2d");
    if (!dctx) throw new Error("no canvas");
    dctx.imageSmoothingEnabled = true;
    dctx.imageSmoothingQuality = "high";
    dctx.drawImage(src, 0, 0, cw, cw, 0, 0, SCENE, SCENE);
    src = dst;
  }
  return createImageBitmap(src);
}

async function useFile(file: File): Promise<void> {
  try {
    const raw = await createImageBitmap(file, { imageOrientation: "from-image" });
    const sized = await squareBitmap(raw);
    if (sized !== raw) raw.close();
    photo?.close();
    photo = sized;
    photoName = file.name;
    sceneMode = "photo";
    rev += 1;
    els.busy.textContent = "";
    renderValues();
    schedule();
  } catch {
    els.busy.textContent = t(locale, "file.bad");
  }
}

function schedule(): void {
  dirty = true;
  pump();
}

function pump(): void {
  if (running || !dirty) return;
  dirty = false;
  running = true;
  const source = currentSource();
  const my = ++latest;
  seq = my;
  els.busy.textContent = t(locale, "readout.busy");
  worker.postMessage({ type: "compute", seq: my, state: cloneState(state), source });
}

worker.onmessage = (event: MessageEvent<{ seq: number; frame: SimFrame }>) => {
  running = false;
  if (event.data.seq === latest) {
    paintFrame(event.data.frame);
    if (!dirty) els.busy.textContent = event.data.frame.stats.ok ? "" : t(locale, "readout.badeye");
  }
  pump();
};

worker.onerror = () => {
  running = false;
  els.busy.textContent = t(locale, "readout.badeye");
};

build();
document.documentElement.lang = locale;
applyTexts();
renderValues();

void document.fonts.ready.then(() => schedule());
