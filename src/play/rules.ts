export const CONDITIONS = ["myopia", "hyperopia", "astigmatism", "cataract", "tunnel", "color"] as const;
export type Condition = (typeof CONDITIONS)[number];

export const TASK_LIMIT_MS = {
  film: 35_000,
  bus: 45_000,
  wires: 30_000,
  prescription: 45_000,
  returnBus: 45_000,
  keys: 35_000,
  lock: 30_000,
  projector: 30_000,
};
export const storyTimes = {
  film: "08:00",
  bus: "08:30",
  wires: "10:00",
  prescription: "12:30",
  returnBus: "17:00",
  keys: "18:00",
  lock: "18:15",
  projector: "19:30",
};
export const LOCK_TOLERANCE = 12;
export const LOCK_ANGLES = [-50, -25, 0, 25, 50, 75] as const;
export const KEY_TURN = { min: -90, max: 90, step: 5 } as const;

export const BUS_SETS = [
  ["42", "24", "45"],
  ["68", "89", "86"],
  ["17", "71", "14"],
  ["38", "83", "33"],
  ["52", "25", "55"],
] as const;

export const DOSE_SETS = [
  ["0,25", "0,5", "2,5"],
  ["0,5", "5,0", "0,05"],
  ["1,25", "12,5", "1,5"],
] as const;

// Pair sits on a deutan confusion line: normal vision separates them, Machado at the
// final projector task pulls them together, and yellow stays apart. A bright
// red/green pair keeps a lightness cue and never actually collides.
export const WIRE_COLOR = {
  red: "#b85a28",
  green: "#4a8c22",
  yellow: "#e2c200",
} as const;
export type WireColor = keyof typeof WIRE_COLOR;

export const TABLE_FILLERS = ["coin", "pen", "cup", "phone", "remote", "receipt", "glasses"] as const;
export type TableItem = (typeof TABLE_FILLERS)[number] | "keys" | "film";

export const destinations = ["centre", "park", "port"] as const;
export const labels = ["luna", "lipa", "lira"] as const;
export type Route = { number: string; destination: (typeof destinations)[number] };
export type Bottle = { dose: string; label: (typeof labels)[number] };
export type BusTask<Id extends "bus" | "returnBus" = "bus"> = { id: Id; answer: Route; buses: Route[] };
export type PrescriptionTask = { id: "prescription"; answer: Bottle; bottles: Bottle[] };
export type WiresTask<Id extends "wires" | "projector" = "wires"> = {
  id: Id;
  answer: WireColor;
  reference: "red" | "green";
  wires: [WireColor, WireColor, WireColor];
};
export type KeysTask = { id: "keys"; answer: "keys"; cells: TableItem[] };
export type LockTask = { id: "lock"; answer: number; keyAngle: number };
export type FilmTask = { id: "film"; answer: "film"; cells: TableItem[] };
export type Session = {
  seed: number;
  tasks: [
    FilmTask,
    BusTask,
    WiresTask,
    PrescriptionTask,
    BusTask<"returnBus">,
    KeysTask,
    LockTask,
    WiresTask<"projector">,
  ];
};
export type Task = Session["tasks"][number];
export type TaskId = Task["id"];

const SEVERITY_STARTS = [0.18, 0.28, 0.39, 0.5, 0.61, 0.72, 0.82, 0.92] as const;

export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function severityAt(taskIndex: number, p: number): number {
  const start = SEVERITY_STARTS[taskIndex];
  const end = Math.min(0.98, start + 0.08);
  return start + (end - start) * p;
}

export function scoreTask(solved: boolean, elapsedMs: number, mistakes: number, limitMs: number): number {
  if (!solved) return 0;
  const speed = Math.round(Math.max(0, 1 - elapsedMs / limitMs) * 50);
  return Math.max(0, 100 + speed - mistakes * 25);
}

export function createSession(seed: number): Session {
  const rng = mulberry32(seed);
  const cells = tableContents(rng);
  const outbound = busTask(rng, "bus");
  const homeward = busTask(rng, "returnBus", outbound);
  const repair = wiresTask(rng);
  const reference = repair.reference === "green" ? "red" : "green";
  const plugs = shuffle(rng, repair.wires);
  if (plugs.indexOf(reference) === repair.wires.indexOf(repair.reference)) plugs.push(plugs.shift()!);
  return {
    seed,
    tasks: [
      { id: "film", answer: "film", cells },
      outbound,
      repair,
      prescriptionTask(rng),
      homeward,
      { id: "keys", answer: "keys", cells },
      lockTask(rng),
      { id: "projector", reference, answer: reference, wires: asTriple(plugs) },
    ],
  };
}

function busTask<Id extends "bus" | "returnBus">(rng: () => number, id: Id, previous?: BusTask): BusTask<Id> {
  const available = BUS_SETS.filter((set) => !set.some((n) => n === previous?.answer.number));
  const [a, b, c] = shuffle(rng, available[Math.floor(rng() * available.length)]);
  const to = id === "bus" ? "centre" : "port";
  const [other, last] = shuffle(
    rng,
    destinations.filter((stop) => stop !== to),
  );
  const answer: Route = { number: a, destination: to };
  const buses = shuffle<Route>(rng, [
    answer,
    { number: a, destination: other },
    { number: b, destination: to },
    { number: c, destination: other },
    { number: b, destination: last },
  ]);
  if (previous && buses.indexOf(answer) === previous.buses.indexOf(previous.answer)) buses.push(buses.shift()!);
  return { id, answer, buses };
}

function prescriptionTask(rng: () => number): PrescriptionTask {
  const doses = DOSE_SETS[Math.floor(rng() * DOSE_SETS.length)];
  const bottles = shuffle(
    rng,
    labels.flatMap((label) => doses.map((dose) => ({ dose, label }))),
  );
  return { id: "prescription", answer: bottles[Math.floor(rng() * bottles.length)], bottles };
}

// A slot looks the same after a half turn.
export function keyFits(angle: number, slot: number) {
  const diff = Math.abs(angle - slot) % 180;
  return Math.min(diff, 180 - diff) <= LOCK_TOLERANCE;
}

function wiresTask(rng: () => number): WiresTask {
  const reference: "red" | "green" = rng() < 0.5 ? "red" : "green";
  const wires = asTriple(shuffle(rng, ["red", "green", "yellow"] as const));
  return { id: "wires", answer: reference, reference, wires };
}

function tableContents(rng: () => number): TableItem[] {
  const fillers: TableItem[] = [...TABLE_FILLERS];
  while (fillers.length < 10) fillers.push(TABLE_FILLERS[Math.floor(rng() * TABLE_FILLERS.length)]);
  return shuffle(rng, [...fillers, "film", "keys"]);
}

function lockTask(rng: () => number): LockTask {
  const answer = LOCK_ANGLES[Math.floor(rng() * LOCK_ANGLES.length)];
  // Start outside the success window so the lock is not already open.
  const options: number[] = [];
  for (let angle = KEY_TURN.min; angle <= KEY_TURN.max; angle += KEY_TURN.step) {
    if (!keyFits(angle, answer)) options.push(angle);
  }
  return { id: "lock", answer, keyAngle: options[Math.floor(rng() * options.length)] };
}

function shuffle<T>(rng: () => number, items: readonly T[]): T[] {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const swap = copy[i];
    copy[i] = copy[j];
    copy[j] = swap;
  }
  return copy;
}

function asTriple<T>(items: readonly T[]): [T, T, T] {
  return [items[0], items[1], items[2]];
}
