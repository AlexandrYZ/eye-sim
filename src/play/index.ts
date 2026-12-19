import { languageSelect, savedLocale } from "../ui/language.ts";
import "@fontsource-variable/manrope";
import * as T from "three";
import { t, type MessageKey } from "../i18n.ts";
import { icon } from "../preview/icons.ts";
import { symbol } from "./icons.ts";
import { controls } from "./controls.ts";
import { optics } from "./effects.ts";
import { town, stores, kiosk, table, busStops } from "./town.ts";
import { dispose } from "./models.ts";
import { projector, screen } from "./cinema.ts";
import { buildTasks } from "./tasks.ts";
import {
  CONDITIONS,
  KEY_TURN,
  keyFits,
  TASK_LIMIT_MS,
  createSession,
  scoreTask,
  severityAt,
  type Condition,
  type TaskId,
  storyTimes,
} from "./rules.ts";
import "./play.css";

const nameKey = {
  myopia: "preview.myopia",
  hyperopia: "preview.hyperopia",
  astigmatism: "preset.astigmatism",
  cataract: "preset.cataract",
  tunnel: "preview.tunnel",
  color: "preview.color",
} as const;
const locale = savedLocale();
const msg = (key: MessageKey, vars?: Record<string, string>) => t(locale, key, vars);
document.documentElement.lang = locale;
document.title = msg("play.title") + " · " + msg("app.title");
const element = (id: string) => document.getElementById(id)!;
const app = element("app");
const canvas = document.createElement("canvas");
app.append(canvas);
if (!canvas.getContext("webgl2", { antialias: true })) {
  app.innerHTML = `<article>${msg("play.unsupported")} <a href="./">${msg("play.back")}</a></article>`;
} else {
  launch();
}

function launch() {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(64, 1, 0.04, 155);
  camera.rotation.order = "YXZ";
  scene.add(camera);
  const render = optics(renderer, camera);
  const scenery = town(scene);
  let session = createSession(Date.now() % 2 ** 31);
  let objects = buildTasks(session, locale);
  let walls = scenery.walls.concat(objects.walls);
  function mount() {
    scene.add(objects.group);
    objects.stage.group.visible = objects.inbound.visible = false;
    camera.add(objects.ticket, objects.returnTicket, objects.note, objects.key);
    for (const obj of [objects.ticket, objects.returnTicket, objects.note, objects.key])
      obj.traverse((child) => {
        child.castShadow = child.receiveShadow = false;
      });
    renderer.shadowMap.needsUpdate = true;
    app.dataset.seed = String(session.seed);
  }
  mount();
  let condition: Condition = "myopia";
  let phase: "menu" | "active" | "paused" | "ending" | "result" = "menu";
  let index = 0,
    elapsed = 0,
    mistakes = 0,
    keyAngle = 0,
    lastTime = 0;
  let showTasks = true;
  let hasTicket = false;
  let reading = false;
  let inspecting = false;
  let timeLimit = 0;
  const previousPosition = new T.Vector3(),
    previousRotation = new T.Euler();
  const atCafe = new T.Vector3(table.x, 1, table.z),
    station = new T.Vector3(busStops[2], 3.53, -3.9);
  const waypoints: Record<TaskId, T.Vector3> = {
    film: atCafe,
    bus: station,
    returnBus: station,
    keys: atCafe,
    prescription: new T.Vector3(stores[0], 2.45, -5.7),
    wires: new T.Vector3(stores[1], 2.08, -6.3),
    lock: new T.Vector3(stores[3], 1.45, -6.45),
    projector: new T.Vector3(projector.x, 1.3, projector.z + 0.51),
  };
  const id = () => session.tasks[index]?.id;
  const onTrip = () => id() === "bus" || id() === "returnBus";
  const complete = () => index >= session.tasks.length;
  const lock = () => session.tasks.find((task) => task.id === "lock")!;
  const action: Record<TaskId, MessageKey> = {
    film: "play.pickup",
    bus: "play.board",
    returnBus: "play.board",
    wires: "play.connect",
    prescription: "play.takeBottle",
    keys: "play.pickup",
    lock: "play.inspect",
    projector: "play.connect",
  };
  const success: Record<TaskId, MessageKey> = {
    film: "play.pickedFilm",
    bus: "play.arrived",
    returnBus: "play.arrivedHome",
    wires: "play.fixed",
    prescription: "play.pickedBottle",
    keys: "play.found",
    lock: "play.opened",
    projector: "play.lights",
  };
  let assisted = false;
  let free = false,
    strength = 0.25,
    wait = 0,
    feedback = 0;
  let scores: number[] = [];
  let raf = 0;
  const total = () => scores.reduce((a, b) => a + b, 0);
  const hints = `<div class="guide">
    <span><kbd>W A S D</kbd>${msg("play.move")}</span>
    <span class="look">${symbol("mouse")}${msg("play.look")}</span>
    <span><kbd>E</kbd>${msg("play.select")}</span>
    <span><kbd>Esc</kbd>${msg("play.pause")}</span></div>`;
  app.insertAdjacentHTML(
    "beforeend",
    `
    <main id="menu">
      <header><strong>${symbol("eye")}${msg("app.title")}</strong>
        <a href="./">${symbol("back")}${msg("play.back")}</a>
        <label class="language">${icon("globe")}</label></header>
      <section>
        <div class="kicker"><b>3D</b>${msg("play.kicker")}</div>
        <h1>${msg("play.title")}</h1>
        <p>${msg("play.lead")}</p>
        <h3>${msg("play.choose")}</h3>
        <div id="options">${CONDITIONS.map((k) => `<button data-condition="${k}">${symbol(k)}${msg(nameKey[k])}</button>`).join("")}</div>
        <p id="blurb"></p>
        <div class="buttons">
          <button id="start" class="primary">${msg("play.start")}${symbol("arrow")}</button>
          <button id="walk">${symbol("walk")}${msg("play.walk")}</button>
          <small>${msg("play.timed")}</small><small>${msg("play.free")}</small>
        </div>
      </section>
      <footer>${hints}</footer>
    </main>
    <div id="hud" hidden>
      <div id="objective"><div class="meta"><b id="progress"></b><span id="time"></span><span id="points"></span></div>
        <div id="chapter"></div><strong id="instruction"></strong><div id="bar"></div></div>
      <div id="status"><span id="vision"></span><button aria-label="${msg("play.pause")}" id="pause">${symbol("pause")}</button></div>
      <div id="pin"></div><div id="dot"></div><div id="toast" role="status"></div>
      <button id="use"></button><button id="read" hidden></button>
      <div id="rotate"><button id="left" aria-label="${msg("play.left")}">↶<span class="desktop">Q</span></button><span>${msg("play.turn")}</span><button id="right" aria-label="${msg("play.right")}"><span class="desktop">R</span>↷</button></div>
      <div id="stick"><i></i></div>${hints}
    </div>
    <div id="ending" hidden>
      <div class="caption"><strong>${msg("play.ending")}</strong><p id="lastLine"></p></div>
      <button id="summary" class="primary"></button>
    </div>
    <div id="overlay" hidden><article></article></div>`,
  );

  const menu = element("menu"),
    hud = element("hud"),
    overlay = element("overlay");
  const dialog = overlay.querySelector("article")!;
  const pin = element("pin"),
    dot = element("dot"),
    useButton = element("use"),
    readButton = element("read"),
    toast = element("toast");
  const lookHint = hud.querySelector(".look")!;
  function syncLook() {
    const locked = document.pointerLockElement === canvas;
    canvas.style.cursor = locked ? "none" : "grab";
    lookHint.innerHTML = symbol("mouse") + msg(locked ? "play.look" : "play.drag");
  }
  document.addEventListener("pointerlockchange", syncLook);
  const input = controls(canvas, camera, {
    active: () => phase === "active",
    pause,
    use,
    turn,
    read,
    inspecting: () => inspecting,
    leaveLock,
  });
  function select(k: Condition) {
    condition = k;
    for (const button of menu.querySelectorAll<HTMLElement>("[data-condition]")) {
      button.setAttribute("aria-pressed", String(button.dataset.condition === k));
    }
    element("blurb").textContent = msg(`play.blurb.${k}`);
  }
  for (const button of menu.querySelectorAll<HTMLElement>("[data-condition]")) {
    button.onclick = () => select(button.dataset.condition as Condition);
  }
  select(condition);
  menu.querySelector(".language")!.append(languageSelect(locale, () => location.reload()));
  element("start").onclick = () => start(false);
  element("walk").onclick = () => start(true);
  element("pause").onclick = pause;
  useButton.onclick = use;
  readButton.onclick = read;
  element("left").onclick = () => turn(-1);
  element("right").onclick = () => turn(1);

  function resize() {
    const w = innerWidth,
      h = innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65, Math.sqrt(2350000 / (w * h))));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = phase === "menu" ? 58 : Math.min(84, 64 + Math.max(0, 1.3 - camera.aspect) * 24);
    camera.updateProjectionMatrix();
    if (phase === "menu") {
      if (w <= 700) {
        camera.position.set(-2.2, 2.85, 3.8);
        camera.rotation.set(-0.414, 0.108, 0);
      } else {
        camera.position.set(-2.48, 1.44, 2.86);
        camera.rotation.set(0.135, 0.077 + Math.atan(0.245 * camera.aspect), 0);
      }
    }
    if (phase === "ending") {
      const distance = Math.max(2.15, 2.45 / camera.aspect) / Math.tan((camera.fov * Math.PI) / 360);
      camera.position.set(screen.x, screen.y - 0.34, screen.z + distance);
      camera.rotation.set(0, 0, 0);
    }
    positionProps();
    render(scene, condition, phase === "menu" || phase === "ending" ? 0 : strength);
  }
  function home() {
    phase = "menu";
    menu.hidden = false;
    overlay.hidden = hud.hidden = true;
    leaveLock();
    objects.key.visible = objects.ticket.visible = objects.returnTicket.visible = objects.note.visible = false;
    objects.stage.group.visible = false;
    objects.inbound.visible = false;
    objects.outbound.visible = true;
    scenery.setEvening(0);
    renderer.shadowMap.needsUpdate = true;
    resize();
  }
  function start(explore: boolean) {
    leaveLock();
    free = explore;
    showTasks = true;
    for (const group of [objects.group, objects.ticket, objects.returnTicket, objects.note, objects.key])
      dispose(group);
    session = createSession(Date.now() % 2 ** 31);
    objects = buildTasks(session, locale);
    walls = scenery.walls.concat(objects.walls);
    mount();
    index = 0;
    scores = [];
    strength = free ? 0.25 : severityAt(0, 0);
    assisted = false;
    keyAngle = lock().keyAngle;
    hasTicket = false;
    camera.position.set(table.x, 1.62, 6.7);
    camera.rotation.set(0, 0, 0);
    prepare();
    resume();
  }
  function showObjective() {
    const visible = showTasks && !complete();
    objects.ticket.visible = visible && id() === "bus" && hasTicket;
    objects.returnTicket.visible = visible && id() === "returnBus" && hasTicket;
    objects.note.visible = visible && id() === "prescription";
    objects.key.visible = visible && id() === "lock";
    element("rotate").hidden = !inspecting;
    hud.classList.toggle("inspecting", inspecting);
    element("objective").hidden = !visible;
    readButton.hidden = !objects.ticket.visible && !objects.returnTicket.visible && !objects.note.visible;
    if (readButton.hidden) reading = false;
    readButton.innerHTML = `<kbd>F</kbd>${msg(reading ? "play.lower" : "play.read")}`;
    dot.hidden = !visible || inspecting || reading;
    if (!visible) pin.hidden = useButton.hidden = true;
  }
  function read() {
    if (phase !== "active" || wait || readButton.hidden) return;
    reading = !reading;
    if (reading) toast.textContent = "";
    showObjective();
  }
  function prepare() {
    reading = false;
    leaveLock();
    elapsed = mistakes = feedback = wait = 0;
    hasTicket = false;
    if (!complete()) {
      const current = id();
      const evening: Record<TaskId, number> = {
        film: 0,
        bus: 0,
        wires: 0.02,
        prescription: 0.06,
        returnBus: 0.4,
        keys: 0.64,
        lock: 0.78,
        projector: 1,
      };
      scenery.setEvening(evening[current]);
      element("chapter").textContent = storyTimes[current] + "  ·  " + msg(`play.task.${current}`);
      if (current === "returnBus") {
        objects.inbound.visible = true;
        objects.outbound.visible = false;
      }
      if (current === "wires" || current === "keys") {
        input.clear();
        camera.position.set(-5, 1.62, 0.35);
        camera.rotation.set(0, -Math.PI / 2, 0);
      }
      if (current === "projector") {
        objects.stage.group.visible = true;
        walls = walls.concat(objects.stage.walls);
        renderer.shadowMap.needsUpdate = true;
        input.clear();
        camera.position.set(projector.x, 1.62, 1.7);
        camera.rotation.set(-0.08, 0, 0);
      }
      timeLimit = TASK_LIMIT_MS[session.tasks[index].id];
      if (!free) {
        strength = severityAt(index, 0);
        element("time").textContent = msg("play.seconds", { n: String(timeLimit / 1000) });
        element("bar").style.transform = "scaleX(1)";
      }
    }
    toast.textContent = "";
    showObjective();
    element("progress").textContent = complete()
      ? msg("play.walk")
      : msg("play.progress", { n: String(index + 1), count: String(session.tasks.length) });
    if (!complete()) instruction();
    element("points").hidden = element("time").hidden = element("bar").hidden = free;
    element("points").textContent = msg("play.score") + " " + total();
  }
  function stop(next: "paused" | "ending" | "result") {
    cancelAnimationFrame(raf);
    phase = next;
    input.clear();
    if (document.pointerLockElement) document.exitPointerLock();
    hud.hidden = true;
    overlay.hidden = false;
  }
  function resume() {
    phase = "active";
    overlay.hidden = menu.hidden = true;
    hud.hidden = false;
    (document.activeElement as HTMLElement)?.blur();
    syncLook();
    input.capture();
    resize();
    lastTime = performance.now();
    raf = requestAnimationFrame(frame);
  }
  function pause() {
    if (phase !== "active") return;
    stop("paused");
    dialog.innerHTML = `<h2>${msg("play.pause")}</h2>${hints}
      <p class="desktop">${msg("play.help")}</p><p class="touch">${msg("play.touch")}</p>
      ${
        free
          ? `<label>${msg("preview.strength")} <output>${Math.round(strength * 100)}%</output>
        <input type="range" min="0" max="100" value="${Math.round(strength * 100)}"></label>
        ${!complete() ? `<label class="row">${msg("play.errands")}<input type="checkbox" ${showTasks ? "checked" : ""}></label>` : ""}`
          : ""
      }
      <button id="resume" class="primary">${msg("play.resume")}</button>
      <button id="home">${msg("play.home")}</button><small>${msg("play.note")}</small>`;
    const toggle = dialog.querySelector<HTMLInputElement>('input[type="checkbox"]');
    if (toggle)
      toggle.onchange = () => {
        if (!toggle.checked) leaveLock();
        showTasks = toggle.checked;
        showObjective();
      };
    const slider = dialog.querySelector<HTMLInputElement>('input[type="range"]');
    if (slider)
      slider.oninput = () => {
        strength = slider.valueAsNumber / 100;
        dialog.querySelector("output")!.value = slider.value + "%";
        render(scene, condition, strength);
      };
    element("resume").onclick = resume;
    element("home").onclick = home;
  }
  function ending() {
    wait = feedback = 0;
    stop("ending");
    overlay.hidden = true;
    showObjective();
    objects.stage.frame.visible = true;
    element("ending").hidden = false;
    element("lastLine").textContent = msg(assisted ? "play.lastHelp" : "play.lastLine");
    element("summary").textContent = msg(free ? "play.keepWalking" : "play.results");
    element("summary").onclick = () => {
      element("ending").hidden = true;
      if (free) {
        camera.position.set(projector.x, 1.62, 1.7);
        camera.rotation.set(0.16, 0, 0);
        resume();
      } else result();
    };
    element("summary").focus();
    resize();
  }
  function result() {
    stop("result");
    dialog.innerHTML = `<h2>${msg("play.total")} · ${total()} / ${session.tasks.length * 150}</h2>
      ${scores.map((score, i) => `<div class="row"><time>${storyTimes[session.tasks[i].id]}</time>${msg(`play.task.${session.tasks[i].id}`)}<b>${score}</b></div>`).join("")}
      <p>${msg(`play.debrief.${condition}`)}</p>
      <button id="again" class="primary">${msg("play.again")}</button>
      <button id="home">${msg("play.reselect")}</button>
      <a href="./?condition=${condition}">${msg("play.open")}</a>
      <small>${msg("play.note")}</small>`;
    element("again").onclick = () => start(false);
    element("home").onclick = home;
  }
  const ray = new T.Ray(),
    hit = new T.Vector3(),
    waypoint = new T.Vector3();
  function aim() {
    ray.origin.copy(camera.position);
    camera.getWorldDirection(ray.direction);
    let nearest;
    let distance = Infinity;
    const choices = onTrip() && !hasTicket ? [objects.machine] : objects.targets[id()];
    for (const target of choices) {
      if (!ray.intersectBox(target.box, hit)) continue;
      const d = hit.distanceTo(ray.origin);
      if (d < distance && d <= target.range) {
        distance = d;
        nearest = target;
      }
    }
    return nearest;
  }
  function inspectLock() {
    previousPosition.copy(camera.position);
    previousRotation.copy(camera.rotation);
    input.clear();
    inspecting = true;
    camera.position.set(stores[3], 1.45, -5.27);
    camera.rotation.set(0, 0, 0);
    showObjective();
  }
  function leaveLock() {
    if (!inspecting) return;
    inspecting = false;
    camera.position.copy(previousPosition);
    camera.rotation.copy(previousRotation);
    showObjective();
  }
  function turn(delta: number) {
    if (!inspecting || wait || phase !== "active") return;
    toast.textContent = "";
    keyAngle = T.MathUtils.clamp(keyAngle + KEY_TURN.step * delta, KEY_TURN.min, KEY_TURN.max);
  }
  function say(text: string) {
    toast.textContent = text;
    feedback = 1.25;
  }
  function use() {
    if (!showTasks || phase !== "active" || wait || complete()) return;
    if (reading) return read();
    const target = aim();
    if (!target) return;
    if (onTrip() && !hasTicket) {
      hasTicket = true;
      showObjective();
      return;
    }
    if (id() === "lock" && !inspecting) return inspectLock();
    const ok = inspecting ? keyFits(keyAngle, lock().answer) : target.correct;
    if (ok) finish(true);
    else {
      mistakes++;
      say(
        msg(
          inspecting
            ? "play.wrongAngle"
            : id() === "keys"
              ? "play.wrongItem"
              : id() === "film"
                ? "play.wrongReel"
                : "play.missed",
        ) + (free ? "" : "  −25"),
      );
    }
  }
  function finish(ok: boolean) {
    const score = scoreTask(ok, elapsed, mistakes, timeLimit);
    scores.push(score);
    if (reading) {
      reading = false;
      showObjective();
    }
    if (!ok) assisted = true;
    if (id() === "film" || (id() === "keys" && ok)) {
      const item = id() === "film" ? objects.droppedFilm : objects.droppedKeys;
      item.visible = false;
      renderer.shadowMap.needsUpdate = true;
    }
    say(ok ? msg(success[id()]) + (free ? "" : "  +" + score) : msg("play.handoff"));
    wait = 1.65;
    feedback = wait;
  }
  function instruction() {
    const current = id();
    let key: MessageKey = `play.banner.${current}`;
    if (onTrip() && !hasTicket) key = current === "bus" ? "play.banner.ticket" : "play.banner.returnTicket";
    if (onTrip() && hasTicket && camera.position.z < -0.48 && camera.position.x < -1.5) key = "play.banner.bay";
    if (
      (current === "film" || current === "keys") &&
      Math.hypot(table.x - camera.position.x, table.z - camera.position.z) < 3
    )
      key = current === "film" ? "play.banner.reel" : "play.banner.table";
    if (current === "lock" && objects.droppedKeys.visible) key = "play.banner.spare";
    if (inspecting) key = "play.banner.align";
    if (element("instruction").dataset.key !== key) {
      element("instruction").dataset.key = key;
      element("instruction").textContent = msg(key);
    }
  }
  function guide() {
    instruction();
    const target = !reading && !wait && aim();
    dot.classList.toggle("ready", !!target);
    useButton.hidden = !target;
    pin.hidden = true;
    if (target) {
      let label = action[id()];
      if (onTrip() && !hasTicket) label = "play.takeTicket";
      if (inspecting) label = keyFits(keyAngle, lock().answer) ? "play.unlock" : "play.insert";
      if (useButton.dataset.action !== label) {
        useButton.dataset.action = label;
        useButton.innerHTML = `<kbd>E</kbd>${msg(label)}`;
      }
      return;
    }
    if (wait || reading) return;
    if (onTrip() && !hasTicket) waypoint.set(kiosk.x, 2.95, kiosk.z + 0.67);
    else waypoint.copy(waypoints[id()]);
    const dx = waypoint.x - camera.position.x,
      dz = waypoint.z - camera.position.z;
    const distance = Math.hypot(dx, dz);
    const bearing = Math.atan2(dx, -dz) + camera.rotation.y;
    const angle = Math.atan2(Math.sin(bearing), Math.cos(bearing));
    waypoint.project(camera);
    if (distance < (onTrip() && hasTicket ? 7 : 2.4) && Math.abs(angle) < 1.07 && Math.abs(waypoint.y) < 1.1) return;
    const side = Math.abs(angle) > Math.PI / 2 || waypoint.z > 1 || Math.abs(waypoint.x) > 0.87;
    const x = side ? (angle > 0 ? innerWidth - 45 : 45) : ((waypoint.x + 1) * innerWidth) / 2;
    const y = side
      ? innerHeight * 0.47
      : T.MathUtils.clamp(((1 - waypoint.y) * innerHeight) / 2 - 48, 155, innerHeight * 0.7);
    pin.hidden = false;
    pin.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`;
    const label =
      (side ? (angle > 0 ? "→" : "←") : waypoint.y < -0.8 ? "↓" : waypoint.y > 0.8 ? "↑" : "⌖") +
      " " +
      Math.ceil(distance) +
      " " +
      msg("play.meters");
    if (pin.textContent !== label) pin.textContent = label;
  }
  function frame(now: number) {
    if (phase !== "active") return;
    const dt = Math.max(0, (now - lastTime) / 1000);
    lastTime = now;
    input.move(Math.min(0.09, dt), walls);
    if (feedback > 0 && (feedback -= dt) <= 0) toast.textContent = "";
    if (wait) {
      wait -= dt;
      if (wait <= 0) {
        index++;
        if (complete()) return ending();
        prepare();
      }
    } else if (!free) {
      elapsed += dt * 1000;
      const p = Math.min(1, elapsed / timeLimit);
      strength = severityAt(index, p);
      const remaining = msg("play.seconds", { n: String(Math.ceil(((1 - p) * timeLimit) / 1000)) });
      if (element("time").textContent !== remaining) element("time").textContent = remaining;
      element("bar").style.transform = `scaleX(${1 - p})`;
      if (p === 1) finish(false);
    }
    const vision = msg(nameKey[condition]) + " · " + Math.round(strength * 100) + "%";
    if (element("vision").textContent !== vision) element("vision").textContent = vision;
    positionProps();
    render(scene, condition, strength);
    if (showTasks && !complete()) guide();
    raf = requestAnimationFrame(frame);
  }

  function positionProps() {
    // Keep near objects inside the player's collision radius, even at a wall.
    const dy = 0.18 * Math.tan((camera.fov * Math.PI) / 360);
    const dx = dy * camera.aspect;
    const scale = Math.min(0.38, dx / 0.294);
    const focus = condition === "tunnel" ? Math.min(1, (1 - strength) * 1.12) : 1;
    const holder =
      id() === "prescription" ? objects.note : id() === "returnBus" ? objects.returnTicket : objects.ticket;
    holder.scale.setScalar(reading ? Math.min(dy * 6.4, dx * 8.6) : scale);
    holder.position.set(-Math.min(dx * 0.59, focus * dy * 1.14), -dy * (0.29 + 0.18 * focus), -0.18);
    if (reading) holder.position.set(0, 0, -0.18);
    holder.rotation.z = reading ? 0 : 0.085;
    if (inspecting) {
      objects.key.scale.setScalar(0.43);
      objects.key.position.set(0, 0, -0.18);
    } else {
      objects.key.scale.setScalar(scale);
      objects.key.position.set(-Math.min(dx * 0.48, dy * (0.176 + 0.53 * focus)), -dy * 0.16, -0.18);
    }
    objects.key.rotation.z = (-keyAngle * Math.PI) / 180;
  }
  window.addEventListener("resize", resize);
  home();
}
