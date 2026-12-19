import { languageSelect, savedLocale } from "../ui/language.ts";
import "@fontsource-variable/manrope";
import { t, type MessageKey } from "../i18n.ts";
import { publicFile } from "../public-url.ts";
import { deutanColorMatrix } from "./color-vision.ts";
import { depthMasks, drawDepthMap, estimateDepth, loadDepth } from "./depth.ts";
import { icon, logo } from "./icons.ts";
import "./preview.css";

const conditions = {
  myopia: "preview.myopia",
  hyperopia: "preview.hyperopia",
  astigmatism: "preset.astigmatism",
  cataract: "preset.cataract",
  tunnel: "preview.tunnel",
  color: "preview.color",
} as const;
type Condition = keyof typeof conditions;
const scenes = ["mountains", "city", "book", "night"] as const;
type Scene = typeof scenes[number] | "upload";

let locale = savedLocale();
let condition: Condition = "myopia";
let scene: Scene = "mountains";
let photoUrl: string | undefined;
let uploadId = 0;
let depthJob: AbortController | undefined;

const app = document.querySelector<HTMLElement>("#app")!;
const label = (key: MessageKey) => `<span data-key="${key}"></span>`;
const sceneUrl = (name: Scene) => publicFile(`scenes/${name}.webp`);

app.innerHTML = `
  <header>
    <div class="wrap bar">
      <div class="brand">${logo}${label("app.title")}</div>
      <label class="language">${icon("globe")}</label>
      <a class="lab play" href="?play">${icon("day")}${label("play.link")}</a>
      <a class="lab" href="?lab">${icon("sliders")}${label("preview.lab")}</a>
    </div>
  </header>
  <main class="wrap">
    <div class="intro">
      <div><h1>${label("preview.title")}</h1><p>${label("preview.lead")}</p></div>
      <button id="reset">${icon("reset")}${label("preview.reset")}</button>
    </div>
    <div class="simulator">
      <section class="viewer">
        <div class="picture">
          <div class="surface">
            <img class="source" alt="" draggable="false" fetchpriority="high">
            <div class="effect" aria-hidden="true">
              <img class="soft" alt="" draggable="false">
              <img class="filtered" alt="" draggable="false">
            </div>
            <canvas class="depth-overlay" aria-hidden="true"></canvas>
            <div class="divider"><span>${icon("compare")}</span></div>
            <input id="compare" type="range" min="0" max="100" value="50">
          </div>
          <div class="tag before">${label("preview.original")}</div>
          <div class="tag after"></div>
          <div class="tag depth-legend">${label("preview.depthLegend")}</div>
          <label id="depth-view">
            <input id="show-depth" type="checkbox" role="switch">
            ${label("preview.depthMap")}
          </label>
          <button id="expand">${icon("expand")}</button>
        </div>
        <div class="scenes" role="group">
          ${scenes.map(name => `<button data-scene="${name}">
            <img src="${sceneUrl(name)}" alt="">${label(`preview.${name}`)}
          </button>`).join("")}
          <button data-scene="upload" aria-describedby="upload-note">${icon("upload")}${label("preview.upload")}</button>
          <input type="file" id="file" accept="image/*" hidden>
          <p class="upload-note" id="upload-note">${label("preview.uploadNote")}</p>
        </div>
        <p class="error" role="alert"></p>
      </section>
      <section class="controls">
        <h2 id="conditions">${label("preview.condition")}</h2>
        <div class="choices" role="radiogroup" aria-labelledby="conditions">
          ${Object.entries(conditions).map(([id, name]) => `
            <label class="choice">
              <i class="symbol ${id}" aria-hidden="true"></i>${label(name)}
              <input type="radio" name="condition" value="${id}">
            </label>`).join("")}
        </div>
        <div class="intensity">
          <div class="strength-value">
            <label for="strength">${label("preview.strength")}</label>
            <output for="strength"></output>
          </div>
          <input id="strength" type="range" min="0" max="100" value="60">
        </div>
        <p class="hint" aria-live="polite"></p>
      </section>
    </div>
    <footer>${icon("info")}${label("preview.note")}</footer>
  </main>
  <svg aria-hidden="true" style="position:absolute; width:0; height:0">
    <defs>
      <!-- Normalize blur at the frame boundary where filter samples can be transparent. -->
      <filter id="defocus" x="0%" y="0%" width="100%" height="100%">
        <feGaussianBlur edgeMode="duplicate"/>
        <feComponentTransfer><feFuncA type="linear" slope="0" intercept="1"/></feComponentTransfer>
      </filter>
      <filter id="soft-focus" x="0%" y="0%" width="100%" height="100%">
        <feGaussianBlur edgeMode="duplicate"/>
        <feComponentTransfer><feFuncA type="linear" slope="0" intercept="1"/></feComponentTransfer>
      </filter>
      <filter id="streak" x="0%" y="0%" width="100%" height="100%">
        <feGaussianBlur edgeMode="duplicate"/>
        <feComponentTransfer><feFuncA type="linear" slope="0" intercept="1"/></feComponentTransfer>
      </filter>
      <filter id="lens-scatter" x="0%" y="0%" width="100%" height="100%" color-interpolation-filters="linearRGB">
        <feGaussianBlur in="SourceGraphic" edgeMode="duplicate" result="core"/>
        <feGaussianBlur in="SourceGraphic" edgeMode="duplicate" result="halo"/>
        <feComposite in="core" in2="halo" operator="arithmetic"/>
        <feColorMatrix type="saturate" values="1"/>
        <feComponentTransfer>
          <feFuncR type="linear"/><feFuncG type="linear"/><feFuncB type="linear"/>
          <feFuncA type="linear" slope="0" intercept="1"/>
        </feComponentTransfer>
      </filter>
      <filter id="deutan" x="0%" y="0%" width="100%" height="100%" color-interpolation-filters="linearRGB">
        <feColorMatrix type="matrix"/>
      </filter>
    </defs>
  </svg>`;

const picture = app.querySelector<HTMLElement>(".picture")!;
const surface = picture.querySelector<HTMLElement>(".surface")!;
const effect = surface.querySelector<HTMLElement>(".effect")!;
const depthOverlay = surface.querySelector<HTMLCanvasElement>(".depth-overlay")!;
const showDepth = picture.querySelector<HTMLInputElement>("#show-depth")!;
const before = picture.querySelector<HTMLElement>(".before")!;
const after = picture.querySelector<HTMLElement>(".after")!;
const original = picture.querySelector<HTMLImageElement>(".source")!;
const filtered = effect.querySelector<HTMLImageElement>(".filtered")!;
const soft = effect.querySelector<HTMLImageElement>(".soft")!;
const softFocus = app.querySelector("#soft-focus feGaussianBlur")!;
const compare = app.querySelector<HTMLInputElement>("#compare")!;
const strength = app.querySelector<HTMLInputElement>("#strength")!;
const expand = app.querySelector<HTMLButtonElement>("#expand")!;
const file = app.querySelector<HTMLInputElement>("#file")!;
const radios = app.querySelectorAll<HTMLInputElement>('[name="condition"]');
const thumbnails = app.querySelectorAll<HTMLButtonElement>("[data-scene]");
const error = app.querySelector<HTMLElement>(".error")!;
const defocus = app.querySelector("#defocus feGaussianBlur")!;
const streak = app.querySelector("#streak feGaussianBlur")!;
const [scatterCore, scatterHalo] = app.querySelectorAll("#lens-scatter feGaussianBlur");
const scatterMix = app.querySelector("#lens-scatter feComposite")!;
const saturation = app.querySelector("#lens-scatter feColorMatrix")!;
const [transmitRed, transmitGreen, transmitBlue] = app.querySelectorAll("#lens-scatter feComponentTransfer > *");
const colorMatrix = app.querySelector("#deutan feColorMatrix")!;

function translate() {
  document.documentElement.lang = locale;
  document.title = `${t(locale, "preview.title")} · ${t(locale, "app.title")}`;
  for (const node of app.querySelectorAll<HTMLElement>("[data-key]")) {
    node.textContent = t(locale, node.dataset.key as MessageKey);
  }
  app.querySelector<HTMLAnchorElement>('a[href="?lab"]')!.title = t(locale, "preview.lab");
  app.querySelector<HTMLAnchorElement>("a.play")!.title = t(locale, "play.link");
  app.querySelector(".scenes")!.setAttribute("aria-label", t(locale, "preview.scenes"));
  compare.setAttribute("aria-label", t(locale, "preview.compare"));
  if (error.textContent) error.textContent = t(locale, "file.bad");
  refreshLabels();
}

function refreshLabels() {
  original.alt = t(locale, `preview.${scene}`);
  after.textContent = t(locale, conditions[condition]);
  const hint = t(locale, `hint.${condition}`);
  const needsDepth = showDepth.checked || condition === "myopia" || condition === "hyperopia";
  const status = picture.dataset.depth;
  picture.toggleAttribute("data-show-depth", showDepth.checked && status === "ready");
  let message = hint;
  if (needsDepth && status === "loading" && (scene === "upload" || showDepth.checked)) {
    message = t(locale, "hint.depthLoading");
  } else if (needsDepth && status === "failed") {
    message = t(locale, showDepth.checked ? "hint.depthMapFailed" : "hint.depthFailed");
  }
  app.querySelector(".hint")!.textContent = message;
  expand.title = t(locale, picture.classList.contains("expanded") ? "preview.close" : "preview.expand");
  expand.setAttribute("aria-label", expand.title);
  updateSplit();
}

async function prepareDepth(name: Scene) {
  const job = new AbortController();
  depthJob = job;
  picture.dataset.depth = "loading";
  refreshLabels();
  try {
    const map = name === "upload" ? await estimateDepth(original, job.signal) : await loadDepth(name);
    if (job.signal.aborted) return;
    drawDepthMap(depthOverlay, map);
    const masks = depthMasks(map, name === "book");
    for (const id of ["myopia", "hyperopia"] as const) {
      soft.style.setProperty(`--${id}`, masks[id].soft);
      filtered.style.setProperty(`--${id}`, masks[id].strong);
    }
    picture.dataset.depth = "ready";
  } catch {
    if (job.signal.aborted) return;
    picture.dataset.depth = "failed";
  }
  refreshLabels();
  updateEffect();
}

function showScene(name: Scene, url = sceneUrl(name)) {
  depthJob?.abort();
  depthJob = undefined;
  delete picture.dataset.depth;
  if (photoUrl && photoUrl !== url) URL.revokeObjectURL(photoUrl);
  photoUrl = name === "upload" ? url : undefined;
  scene = name;
  picture.dataset.scene = scene;
  original.src = soft.src = filtered.src = url;
  for (const button of thumbnails) {
    button.setAttribute("aria-pressed", String(button.dataset.scene === scene));
  }
  error.textContent = "";
  refreshLabels();
  updateEffect();
}

function updateEffect() {
  const percent = strength.valueAsNumber;
  const amount = percent / 100;
  const maxBlur = surface.clientWidth / 64;
  const radius = amount * maxBlur;
  picture.dataset.condition = condition;
  effect.hidden = amount === 0;
  picture.style.setProperty("--amount", String(amount));

  const usesDepth = condition === "myopia" || condition === "hyperopia";
  if (!depthJob && (usesDepth || showDepth.checked)) void prepareDepth(scene);
  if (usesDepth) {
    softFocus.setAttribute("stdDeviation", String(radius * 0.24));
    defocus.setAttribute("stdDeviation", String(picture.dataset.depth === "ready" ? radius : radius * 0.65));
  } else if (condition === "astigmatism") {
    streak.setAttribute("stdDeviation", `${radius * 1.4} ${radius * 0.12}`);
  } else if (condition === "cataract") {
    const scattered = amount * 0.65;
    scatterCore.setAttribute("stdDeviation", String(radius * 0.32));
    scatterHalo.setAttribute("stdDeviation", String(maxBlur * 2));
    scatterMix.setAttribute("k2", String(1 - scattered));
    scatterMix.setAttribute("k3", String(scattered));
    saturation.setAttribute("values", String(1 - amount * 0.35));
    transmitRed.setAttribute("slope", String(1 - amount * 0.10));
    transmitGreen.setAttribute("slope", String(1 - amount * 0.20));
    transmitBlue.setAttribute("slope", String(1 - amount * 0.48));
  } else if (condition === "color") {
    colorMatrix.setAttribute("values", deutanColorMatrix(percent).join(" "));
  }

  strength.style.setProperty("--progress", strength.value + "%");
  app.querySelector("output")!.value = strength.value + "%";
  strength.setAttribute("aria-valuetext", strength.value + "%");
}

function updateSplit() {
  picture.style.setProperty("--split", compare.value + "%");
  compare.setAttribute("aria-valuetext", compare.value + "%");
  const split = surface.clientWidth * compare.valueAsNumber / 100;
  before.style.visibility = split < before.offsetWidth + before.offsetLeft + 4 ? "hidden" : "visible";
  after.style.visibility = surface.clientWidth - split < after.offsetWidth + before.offsetLeft + 4 ? "hidden" : "visible";
}

function conditionFromQuery(): Condition {
  const value = new URLSearchParams(location.search).get("condition");
  if (value && Object.hasOwn(conditions, value)) return value as Condition;
  return "myopia";
}

function applyCondition(next: Condition) {
  uploadId++;
  condition = next;
  for (const radio of radios) radio.checked = radio.value === next;
  strength.value = strength.defaultValue;
  compare.value = compare.defaultValue;
  showScene(scenes[0]);
}

function reset() {
  showDepth.checked = false;
  applyCondition("myopia");
}

async function upload(image: File) {
  const id = ++uploadId;
  const url = URL.createObjectURL(image);
  try {
    const test = new Image();
    test.src = url;
    await test.decode();
    if (id !== uploadId) return;
    showScene("upload", url);
  } catch {
    if (id === uploadId) error.textContent = t(locale, "file.bad");
  } finally {
    if (url !== photoUrl) URL.revokeObjectURL(url);
  }
}

for (const button of thumbnails) {
  button.onclick = () => {
    const name = button.dataset.scene as Scene;
    if (name === "upload") return file.click();
    uploadId++;
    showScene(name);
  };
}
file.onchange = () => {
  if (file.files?.[0]) void upload(file.files[0]);
  file.value = "";
};
picture.ondragover = event => event.preventDefault();
picture.ondrop = event => {
  event.preventDefault();
  const image = event.dataTransfer?.files[0];
  if (image) void upload(image);
};

for (const radio of radios) {
  radio.onchange = () => {
    condition = radio.value as Condition;
    refreshLabels();
    updateEffect();
  };
}
compare.oninput = updateSplit;
strength.oninput = updateEffect;
showDepth.onchange = () => {
  refreshLabels();
  updateEffect();
};
function updatePhotoSize() {
  if (!original.naturalWidth) return;
  const aspect = original.naturalWidth / original.naturalHeight;
  surface.style.setProperty("--aspect", String(aspect));
  // The model rounds to multiples of 14. Match the exact object-fit crop.
  const photoWidth = Math.max(surface.clientWidth, surface.clientHeight * aspect);
  surface.style.setProperty("--photo-width", `${photoWidth}px`);
  const photoHeight = Math.max(surface.clientHeight, surface.clientWidth / aspect);
  surface.style.setProperty("--photo-height", `${photoHeight}px`);
}

original.onload = updatePhotoSize;
new ResizeObserver(() => {
  updatePhotoSize();
  updateEffect();
  updateSplit();
}).observe(surface);
app.querySelector<HTMLButtonElement>("#reset")!.onclick = reset;
app.querySelector(".language")!.append(languageSelect(locale, next => {
  locale = next;
  translate();
}));

function toggleExpanded() {
  const expanded = picture.classList.toggle("expanded");
  document.body.classList.toggle("viewing", expanded);
  for (const node of app.querySelectorAll<HTMLElement>("header,.intro,.scenes,.controls,footer")) {
    node.inert = expanded;
  }
  expand.innerHTML = icon(expanded ? "shrink" : "expand");
  refreshLabels();
  expand.focus({ preventScroll: true });
}
expand.onclick = toggleExpanded;
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && picture.classList.contains("expanded")) toggleExpanded();
});

translate();
applyCondition(conditionFromQuery());
