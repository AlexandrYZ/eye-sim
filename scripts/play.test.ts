import { walk, bounds } from "../src/play/motion.ts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { deutanColorMatrix } from "../src/preview/color-vision.ts";
import {
  BUS_SETS,
  DOSE_SETS,
  LOCK_ANGLES,
  keyFits,
  TASK_LIMIT_MS,
  TABLE_FILLERS,
  createSession,
  scoreTask,
  severityAt,
  WIRE_COLOR,
} from "../src/play/rules.ts";

function sameMembers(set: readonly string[], values: readonly string[]): boolean {
  return set.length === values.length && set.every((item) => values.includes(item));
}

test("same seed yields the same tasks", () => {
  assert.deepEqual(createSession(20261216), createSession(20261216));
  assert.notDeepEqual(createSession(1).tasks, createSession(2).tasks);
});

test("tasks keep the answer inside the confusable scene", () => {
  for (let seed = 0; seed < 40; seed += 1) {
    const { tasks } = createSession(seed);
    const [film, outbound, wires, prescription, homeward, keys, lock, projector] = tasks;
    assert.deepEqual(
      tasks.map((task) => task.id),
      ["film", "bus", "wires", "prescription", "returnBus", "keys", "lock", "projector"],
    );

    assert.equal(film.cells.filter((item) => item === "film").length, 1);
    assert.deepEqual(film.cells, keys.cells);
    assert.notDeepEqual(outbound.answer.number, homeward.answer.number);
    assert.equal(outbound.answer.destination, "centre");
    assert.equal(homeward.answer.destination, "port");
    assert.notDeepEqual(outbound.buses.indexOf(outbound.answer), homeward.buses.indexOf(homeward.answer));
    assert.notDeepEqual(wires.answer, projector.answer);
    assert.notDeepEqual(wires.wires.indexOf(wires.answer), projector.wires.indexOf(projector.answer));
    for (const bus of [outbound, homeward]) {
      const numbers = [...new Set(bus.buses.map((route) => route.number))];
      assert.ok(BUS_SETS.some((set) => sameMembers(set, numbers)));
      assert.equal(bus.buses.length, 5);
      assert.ok(bus.buses.filter((route) => route.number === bus.answer.number).length > 1);
      assert.ok(bus.buses.filter((route) => route.destination === bus.answer.destination).length > 1);
      assert.equal(
        bus.buses.filter((route) => route.number === bus.answer.number && route.destination === bus.answer.destination)
          .length,
        1,
      );
    }
    const doses = [...new Set(prescription.bottles.map((b) => b.dose))];
    assert.ok(DOSE_SETS.some((set) => sameMembers(set, doses)));
    assert.equal(prescription.bottles.length, 9);
    assert.equal(prescription.bottles.filter((b) => b.dose === prescription.answer.dose).length, 3);
    assert.equal(prescription.bottles.filter((b) => b.label === prescription.answer.label).length, 3);
    assert.equal(
      prescription.bottles.filter((b) => b.dose === prescription.answer.dose && b.label === prescription.answer.label)
        .length,
      1,
    );

    assert.ok(wires.reference === "red" || wires.reference === "green");
    assert.equal(wires.answer, wires.reference);
    assert.equal(wires.wires.filter((color) => color === wires.reference).length, 1);
    assert.deepEqual([...wires.wires].sort(), ["green", "red", "yellow"]);

    assert.equal(keys.answer, "keys");
    assert.equal(keys.cells.length, 12);
    assert.equal(keys.cells.filter((item) => item === "keys").length, 1);
    for (const item of keys.cells) {
      assert.ok(item === "film" || item === "keys" || (TABLE_FILLERS as readonly string[]).includes(item));
    }

    assert.ok((LOCK_ANGLES as readonly number[]).includes(lock.answer));
    assert.ok(lock.keyAngle % 5 === 0);
    assert.ok(!keyFits(lock.keyAngle, lock.answer));
  }
});

test("severity rises across the eight tasks and ends at 98%", () => {
  assert.equal(severityAt(0, 0), 0.18);
  assert.equal(severityAt(7, 1), 0.98);
  const starts = [0, 1, 2, 3, 4, 5, 6, 7].map((index) => severityAt(index, 0));
  for (let index = 1; index < starts.length; index += 1) assert.ok(starts[index] > starts[index - 1]);
});

test("score rewards speed, charges mistakes, and never goes negative", () => {
  for (const limit of Object.values(TASK_LIMIT_MS)) {
    assert.equal(scoreTask(true, 0, 0, limit), 150);
    assert.equal(scoreTask(true, limit, 0, limit), 100);
    assert.equal(scoreTask(true, 0, 1, limit), 125);
    assert.equal(scoreTask(true, limit, 1, limit), 75);
    assert.equal(scoreTask(true, limit / 2, 1, limit), 100);
    assert.equal(scoreTask(false, 0, 0, limit), 0);
    assert.equal(scoreTask(true, limit, 10, limit), 0);
  }
});

test("slot alignment treats reversed angles equally", () => {
  assert.equal(keyFits(-85, 85), true);
  assert.equal(keyFits(-80, 85), false);
  assert.equal(keyFits(0, 12), true);
  assert.equal(keyFits(0, 13), false);
});

test("wire colors separate for normal vision and collapse under deutan", () => {
  const untouched = distance(apply(WIRE_COLOR.red, 0), apply(WIRE_COLOR.green, 0));
  const atWires = distance(apply(WIRE_COLOR.red, 55), apply(WIRE_COLOR.green, 55));
  const confused = distance(apply(WIRE_COLOR.red, 100), apply(WIRE_COLOR.green, 100));
  assert.ok(untouched > 0.05);
  assert.ok(atWires < untouched * 0.45);
  assert.ok(confused < untouched * 0.2);
  const redToYellow = distance(apply(WIRE_COLOR.red, 100), apply(WIRE_COLOR.yellow, 100));
  assert.ok(redToYellow > confused * 3);
});

function apply(hex: string, percent: number): [number, number, number] {
  const rgb = [0, 1, 2].map((index) => linearChannel(hex, index));
  const matrix = deutanColorMatrix(percent);
  return [
    matrix[0] * rgb[0] + matrix[1] * rgb[1] + matrix[2] * rgb[2],
    matrix[5] * rgb[0] + matrix[6] * rgb[1] + matrix[7] * rgb[2],
    matrix[10] * rgb[0] + matrix[11] * rgb[1] + matrix[12] * rgb[2],
  ];
}

function linearChannel(hex: string, index: number): number {
  const value = Number.parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16) / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function distance(a: readonly number[], b: readonly number[]): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

test("walk follows camera yaw, keeps diagonal speed and slides along walls", () => {
  const pos = { x: 0, z: 0 };
  walk(pos, -Math.PI / 2, 1, 0, 3, []);
  assert.ok(Math.abs(pos.x - 3) < 1e-8 && Math.abs(pos.z) < 1e-8);
  walk(pos, 0, 1, -1, 3, []);
  assert.ok(Math.abs(Math.hypot(pos.x - 3, pos.z) - 3) < 1e-8);

  const wall = { left: -5, right: 5, back: -3.1, front: -3 };
  walk(pos, 0, 1, 1, 4, [wall]);
  assert.ok(pos.x > 3 && pos.z >= -2.7 && pos.z < -2.4);
  walk(pos, 0, 0, 1, 40, []);
  assert.ok(pos.x < bounds.right && pos.x > bounds.right - 1);
});
