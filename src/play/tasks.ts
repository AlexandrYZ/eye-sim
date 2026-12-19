import * as T from "three";
import { Models } from "./models.ts";
import { busStops, stores, kiosk, table } from "./town.ts";
import { cinema, projector, reel } from "./cinema.ts";
import { WIRE_COLOR, type Session, type TableItem, type TaskId } from "./rules.ts";
import { t, type Locale } from "../i18n.ts";

export type Target = { box: T.Box3; correct: boolean; range: number };
const halfPi = Math.PI / 2;
const steel = "#526174",
  ivory = "#fff4d9",
  gold = "#dfa849",
  dark = "#213145";

function tableItem(m: Models, item: TableItem, x: number, z: number) {
  const y = 0.984;
  switch (item) {
    case "film":
      reel(m, x, y + 0.015, z, 0.169, true);
      break;
    case "keys":
      m.ring(steel, x - 0.09, y, z, 0.076, 0.016, halfPi);
      m.box("#e0362b", x - 0.188, y, z, 0.114, 0.028, 0.132, 0, 0.2);
      m.sign("8", "#fff5db", "#e0362b", x - 0.188, y + 0.016, z, 0.093, 0.1, true);
      for (const s of [-1, 1]) {
        m.ring(gold, x - 0.025, y + 0.004, z + s * 0.044, 0.038, 0.015, halfPi);
        m.box(gold, x + 0.11, y, z + s * 0.044, 0.19, 0.023, 0.044);
        for (const dx of [0.19, 0.14]) m.box(gold, x + dx, y, z + s * 0.07, 0.021, 0.02, 0.039);
      }
      break;
    case "coin":
      m.tube(gold, x, y, z, 0.078, 0.025);
      m.ring("#ad762b", x, y + 0.014, z, 0.059, 0.005, halfPi);
      break;
    case "glasses":
      for (const s of [-1, 1]) m.ring(dark, x + s * 0.082, y, z, 0.067, 0.009, halfPi);
      m.box(dark, x, y, z, 0.045, 0.015, 0.017);
      break;
    case "pen":
      m.box(steel, x, y, z, 0.29, 0.033, 0.031, 0, 0.4);
      m.box(gold, x + 0.097, y, z - 0.041, 0.018, 0.036, 0.034, 0, 0.4);
      break;
    case "cup":
      m.tube(ivory, x, y + 0.08, z, 0.07, 0.18, 0.094);
      m.tube("#6f3a29", x, y + 0.171, z, 0.081, 0.005);
      m.ring(ivory, x + 0.091, y + 0.092, z, 0.057, 0.013);
      break;
    case "phone":
    case "remote":
      m.box(dark, x, y, z, item === "phone" ? 0.15 : 0.1, 0.033, 0.236);
      if (item === "phone") m.box("#5688ac", x, y + 0.018, z, 0.132, 0.007, 0.19);
      else for (let i = 0; i < 5; i++) m.box(ivory, x, y + 0.018, z - 0.076 + 0.039 * i, 0.066, 0.008, 0.016);
      break;
    case "receipt":
      m.box(ivory, x, y - 0.01, z, 0.16, 0.01, 0.237);
      for (let i = 0; i < 5; i++) m.box(steel, x, y, z - 0.076 + 0.034 * i, 0.108, 0.004, 0.007);
  }
}

// A folded slip gripped by the left thumb. All lettering goes through the eye shader.
function slip(title: string, first: string, second: string, accent: string) {
  const m = new Models();
  const skin = "#e29a71",
    paper = "#fff5da";
  m.box(paper, 0, 0, 0, 0.18, 0.144, 0.003);
  m.sign(title, "#fffdf9", accent, 0, 0.054, 0.002, 0.18, 0.036);
  m.sign(first, "#203446", paper, 0, 0.008, 0.002, 0.147, 0.05);
  m.sign(second, "#203446", paper, 0.016, -0.043, 0.002, 0.134, 0.044);
  m.box(accent, 0, 0.034, 0.002, 0.18, 0.003, 0.001);
  m.tube("#294962", -0.161, -0.275, -0.017, 0.078, 0.4, 0.047, 0, -0.42);
  m.tube("#52718a", -0.081, -0.099, -0.016, 0.049, 0.021, 0.047, 0, -0.42);
  m.crown(skin, -0.076, -0.065, -0.014, 0.045, 0.054, 0.026);
  for (let i = 0; i < 3; i++) {
    m.tube(skin, -0.074, -0.028 + i * 0.019, -0.015, 0.011, 0.061, 0.01, 0, -1.3);
    m.crown(skin, -0.098, -0.035 + i * 0.019, -0.012, 0.013, 0.012, 0.014);
  }
  m.tube(skin, -0.081, -0.057, 0.011, 0.018, 0.059, 0.014, 0, -0.64);
  m.crown(skin, -0.064, -0.033, 0.011, 0.015, 0.017, 0.014);
  m.box("#f5b792", -0.064, -0.033, 0.024, 0.016, 0.018, 0.003, 0, 0, -0.64);
  return m.finish();
}

export function buildTasks({ tasks }: Session, locale: Locale) {
  const [film, bus, wires, medicine, returnBus, keys, lock, plugs] = tasks;
  const m = new Models();
  const targets: Record<TaskId, Target[]> = {
    film: [],
    bus: [],
    returnBus: [],
    wires: [],
    prescription: [],
    keys: [],
    lock: [],
    projector: [],
  };
  const stage = cinema();
  const cablePanel = new Models();
  const departures = new Models();
  const arrivals = new Models();
  function hit(
    correct: boolean,
    range: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ): Target {
    const box = new T.Box3().setFromCenterAndSize(new T.Vector3(x, y, z), new T.Vector3(w, h, d));
    return { box, correct, range };
  }
  const machine = hit(true, 2.1, kiosk.x, 1.43, kiosk.z, 1.62, 2.68, 1.4);
  m.sign(t(locale, "play.signTickets"), dark, "#fff1ce", kiosk.x, 2.37, kiosk.z + 0.63, 1.41, 0.379);
  m.sign(t(locale, "play.signBus"), "#215676", "#bce7e6", kiosk.x, 1.77, kiosk.z + 0.678, 0.93, 0.21);
  m.sign("↓", "#ffffff", "#22778e", kiosk.x, 1.48, kiosk.z + 0.678, 0.34, 0.29);
  function routes(m: Models, trip: typeof bus | typeof returnBus) {
    busStops.forEach((x, i) => {
      const route = trip.buses[i];
      m.sign(route.number, "#ffca62", "#1a2430", x - 0.79, 2.757, -3.933, 0.87, 0.48);
      m.sign(t(locale, `play.${route.destination}`), "#ffda85", "#1a2430", x + 0.43, 2.757, -3.932, 1.53, 0.48);
      targets[trip.id].push(
        hit(
          route.number === trip.answer.number && route.destination === trip.answer.destination,
          3.15,
          x,
          1.72,
          -4.01,
          2.84,
          2.98,
          0.28,
        ),
      );
    });
    const ticket = slip(
      t(locale, "play.signTicket"),
      trip.answer.number,
      t(locale, `play.${trip.answer.destination}`),
      trip.id === "bus" ? "#22778e" : "#994338",
    );
    m.finish();
    return ticket;
  }
  const ticket = routes(departures, bus);
  const returnTicket = routes(arrivals, returnBus);
  m.group.add(departures.group, arrivals.group);
  const [a, b, , d] = stores;
  const names = [
    t(locale, "play.signPharmacy"),
    t(locale, "play.signWorkshop"),
    t(locale, "play.signCafe"),
    t(locale, "play.signHome"),
  ];
  stores.forEach((x, i) =>
    m.sign(names[i], "#fff6dc", ["#148d75", "#316d9d", "#d34c37", "#335962"][i], x, 2.38, -6.76, 2.59, 0.43),
  );
  for (const side of [-1, 1]) {
    m.box("#35da8d", a + side * 1.93, 2.1, -6.8, 0.7, 0.21, 0.08);
    m.box("#35da8d", a + side * 1.93, 2.1, -6.8, 0.21, 0.7, 0.08);
    m.box("#328475", a + side * 1.36, 1.05, -6.28, 0.09, 2.1, 1.1);
  }
  m.box("#63a593", a, 0.257, -6.28, 2.82, 0.52, 1.1);
  m.box("#315954", a, 1.29, -6.8, 2.7, 1.6, 0.1);
  m.wall(a, -6.32, 2.94, 1.47);
  for (let row = 0; row < 3; row++) m.box(ivory, a, 0.536 + row * 0.522, -6.28, 2.8, 0.046, 1.1);
  const mg = " " + t(locale, "unit.mg");
  medicine.bottles.forEach(({ label, dose }, i) => {
    const x = a + ((i % 3) - 1) * 0.86,
      y = 1.79 - Math.floor(i / 3) * 0.522;
    m.tube("#a15d34", x, y, -6.04, 0.177, 0.372);
    m.tube("#a15d34", x, y + 0.208, -6.04, 0.177, 0.05, 0.106);
    m.tube(ivory, x, y + 0.264, -6.04, 0.123, 0.062);
    m.tube(ivory, x, y, -6.04, 0.18, 0.237);
    m.sign(t(locale, `play.${label}`), "#ffffff", "#176b62", x, y + 0.059, -5.852, 0.306, 0.112);
    m.sign(dose + mg, "#332219", "#fff4d9", x, y - 0.059, -5.852, 0.306, 0.12);
    targets.prescription.push(
      hit(
        label === medicine.answer.label && dose === medicine.answer.dose,
        2.05,
        x,
        y + 0.04,
        -6.04,
        0.449,
        0.47,
        0.394,
      ),
    );
  });
  m.box(steel, b, 1.44, -6.69, 2.53, 1.37, 0.46);
  m.box(dark, b, 1.44, -6.43, 2.39, 1.24, 0.09);
  m.wall(b, -6.72, 2.53, 0.66);
  m.tube(ivory, b - 0.78, 1.48, -6.37, 0.229, 0.05, 0.229, halfPi);
  m.tube(WIRE_COLOR[wires.reference], b - 0.78, 1.48, -6.338, 0.175, 0.04, 0.175, halfPi);
  wires.wires.forEach((wire, i) => {
    const x = b - 0.18 + 0.524 * i;
    m.box(WIRE_COLOR[wire], x, 1.45, -6.33, 0.142, 0.91, 0.095);
    for (const dy of [-0.42, 0.42]) m.box(ivory, x, 1.45 + dy, -6.31, 0.211, 0.152, 0.151);
    targets.wires.push(hit(wire === wires.answer, 2.5, x, 1.45, -6.33, 0.36, 1.06, 0.21));
  });
  // The workshop tests the motor. The projector in the courtyard needs a lamp connection.
  for (const s of [-1, 1]) reel(m, b + s * 1.86, 1.58, -6.69, 0.36);
  const { x: px, z: pz } = projector;
  cablePanel.tube(ivory, px - 0.6, 1.2, pz + 0.485, 0.178, 0.04, 0.178, halfPi);
  cablePanel.tube(WIRE_COLOR[plugs.reference], px - 0.6, 1.2, pz + 0.511, 0.127, 0.04, 0.127, halfPi);
  plugs.wires.forEach((wire, i) => {
    const x = px - 0.186 + i * 0.408;
    cablePanel.box(WIRE_COLOR[wire], x, 1.19, pz + 0.51, 0.135, 0.62, 0.086);
    for (const dy of [-0.288, 0.288]) cablePanel.box(ivory, x, 1.19 + dy, pz + 0.53, 0.17, 0.1, 0.1);
    targets.projector.push(hit(wire === plugs.answer, 2.1, x, 1.19, pz + 0.51, 0.3, 0.75, 0.19));
  });
  stage.group.add(cablePanel.finish());
  m.group.add(stage.group);
  const bundle = new Models(),
    spool = new Models();
  m.box("#c69771", table.x, 0.91, table.z, 2.41, 0.108, 1.27);
  m.wall(table.x, table.z, 2.41, 1.27);
  for (const dx of [-1, 1])
    for (const dz of [-0.47, 0.47]) m.box(dark, table.x + dx, 0.44, table.z + dz, 0.1, 0.88, 0.1);
  film.cells.forEach((item, i) => {
    const x = table.x + ((i % 4) - 1.5) * 0.564,
      z = table.z + (Math.floor(i / 4) - 1) * 0.391;
    tableItem(item === "film" ? spool : item === "keys" ? bundle : m, item, x, z);
    targets.film.push(hit(item === film.answer, 2.35, x, item === "film" ? 1.039 : 0.985, z, 0.564, 0.023, 0.391));
    if (item !== "film") targets.keys.push(hit(item === keys.answer, 2.35, x, 0.985, z, 0.564, 0.023, 0.391));
  });
  m.box("#74402d", d, 1.03, -6.82, 1.62, 2.06, 0.19);
  for (const dx of [-0.371, 0.371]) m.box("#874f36", d + dx, 1.1, -6.7, 0.65, 1.75, 0.083);
  m.tube(dark, d, 1.45, -6.58, 0.374, 0.18, 0.374, halfPi);
  m.tube("#839cb2", d, 1.45, -6.474, 0.337, 0.064, 0.337, halfPi);
  m.ring(gold, d, 1.45, -6.442, 0.331, 0.014);
  m.box("#101827", d, 1.45, -6.428, 0.092, 0.53, 0.032, 0, 0, (-lock.answer * Math.PI) / 180);
  m.wall(d, -6.74, 1.62, 0.58);
  targets.lock.push(hit(true, 2.15, d, 1.15, -6.52, 1.62, 2.15, 0.25));
  const note = slip(
    t(locale, "play.signNote"),
    t(locale, `play.${medicine.answer.label}`),
    medicine.answer.dose + mg,
    "#146c57",
  );
  const droppedKeys = bundle.finish();
  const droppedFilm = spool.finish();
  m.group.add(droppedKeys, droppedFilm);
  const key = new Models();
  key.ring(gold, 0, -0.063, 0, 0.032, 0.009);
  key.box(gold, 0, 0.024, 0, 0.019, 0.125, 0.01);
  for (const y of [0.045, 0.077]) key.box(gold, 0.016, y, 0, 0.028, 0.015, 0.01);
  return {
    group: m.finish(),
    walls: m.walls,
    targets,
    machine,
    ticket,
    returnTicket,
    note,
    droppedKeys,
    droppedFilm,
    key: key.finish(),
    stage,
    outbound: departures.group,
    inbound: arrivals.group,
  };
}
