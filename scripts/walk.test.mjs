import { chromium } from "playwright";
import { test } from "node:test";
import { preview } from "vite";
import { createSession, TASK_LIMIT_MS } from "../src/play/rules.ts";
import assert from "node:assert/strict";

test("walk the whole route, use each object and replay through all timeouts", (t) => play(t, false));
test("finish the untimed story and keep walking on a narrow screen", (t) => play(t, true));
async function play(t, free) {
  const server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
  t.after(() => server.close());
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const p = await browser.newPage({
    viewport: free ? { width: 390, height: 844 } : { width: 800, height: 560 },
    hasTouch: free,
  });
  const errors = [];
  p.on("pageerror", (error) => errors.push(error.message));
  // Drive movement by elapsed game time independent of the test machine's GPU.
  // Use only the normal keyboard controls and the public session seed.
  await p.addInitScript(() => {
    let now, frame;
    Date.now = () => 20261216;
    window.requestAnimationFrame = (f) => {
      frame = f;
      return 1;
    };
    window.run = (dt, code) => {
      if (!now) now = performance.now();
      const event = (type) => window.dispatchEvent(new KeyboardEvent(type, { code }));
      if (code) event("keydown");
      while (dt > 0.00001) {
        const step = Math.min(0.09, dt);
        frame((now += step * 1000));
        dt -= step;
      }
      if (code) event("keyup");
    };
    window.advance = (seconds) => frame((now += seconds * 1000));
  });
  await p.goto(server.resolvedUrls.local[0] + "?play");
  await p.waitForSelector("#start");
  const start = async (selector) => p.evaluate((s) => document.querySelector(s).click(), selector);
  await start(free ? "#walk" : "#start");
  const [film, bus, wires, bottles, homeward, keys, lock, projector] = createSession(
    Number(await p.getAttribute("#app", "data-seed")),
  ).tasks;
  const run = (dt, code) => p.evaluate(([dt, code]) => window.run(dt, code), [dt, code]);
  const advance = (dt) => p.evaluate((dt) => window.advance(dt), dt);
  const key = (code) => p.keyboard.press(code);
  const finish = async (i) => {
    assert.equal(await p.locator("#progress").textContent(), "Дело " + i + " из 8");
    assert.ok(await p.locator("#use").isVisible());
    await key("e");
    assert.match(await p.locator("#toast").textContent(), free ? /./ : /\+\d+/);
    await advance(1.75);
  };
  await run(0.01);
  assert.ok(!(await p.locator("#use").isVisible()));
  let x = 12.2,
    z = 6.7,
    pitch = 0;
  async function go(X, Z, Pitch) {
    const speed = 5.8;
    await p.keyboard.down("ShiftLeft");
    await run(Math.abs(X - x) / speed, X > x ? "KeyD" : "KeyA");
    await run(Math.abs(Z - z) / speed, Z < z ? "KeyW" : "KeyS");
    await p.keyboard.up("ShiftLeft");
    await run(Math.abs(Pitch - pitch) / 1.5, Pitch > pitch ? "ArrowDown" : "ArrowUp");
    x = X;
    z = Z;
    pitch = Pitch;
  }
  const pickAtCafe = async (item) => {
    const cell = film.cells.indexOf(item);
    const height = item === "film" ? 0.58 : 0.635;
    await go(12.2 + ((cell % 4) - 1.5) * 0.564, -1.85, Math.atan2(height, 1.741 - Math.floor(cell / 4) * 0.391));
  };
  await pickAtCafe("film");
  await finish(1);
  async function ride(trip, step) {
    await go(x, 2.9, 0);
    await go(15, 2.9, 0);
    assert.match(await p.locator("#use").textContent(), /Взять билет/);
    await key("e");
    await run(0.01);
    assert.match(await p.locator("#instruction").textContent(), /направлени/);
    await key("f");
    assert.match(await p.locator("#read").textContent(), /Опустить/);
    await key("f");
    await go(10.4, -1.7, 0);
    const bay = (route) => -15.8 + 3.2 * trip.buses.indexOf(route);
    const wrongBus = trip.buses.find(
      (route) => route.number === trip.answer.number && route.destination !== trip.answer.destination,
    );
    await go(bay(wrongBus), -2.06, 0);
    await key("e");
    assert.match(await p.locator("#toast").textContent(), free ? /Попробуйте|Совместите/ : /−25/);
    await go(bay(trip.answer), -2.06, 0);
    await finish(step);
    x = -5;
    z = 0.35;
    pitch = 0;
    await run(Math.PI / 2 / 1.9, "ArrowLeft");
  }
  await ride(bus, 2);
  await go(1 - 0.18 + 0.524 * wires.wires.indexOf(wires.answer), -4.28, 0.085);
  await finish(3);
  await go(x, -1.7, 0);
  await go(17.8, -4.24, 0);
  const bottle = async (choice) => {
    const slot = bottles.bottles.indexOf(choice);
    await go(17.8 + 0.86 * ((slot % 3) - 1), -4.24, Math.atan2(-0.17 + Math.floor(slot / 3) * 0.522, 1.61));
  };
  await bottle(bottles.bottles.find((b) => b.dose === bottles.answer.dose && b.label !== bottles.answer.label));
  await key("e");
  assert.match(await p.locator("#toast").textContent(), free ? /Попробуйте|Совместите/ : /−25/);
  await bottle(bottles.answer);
  await key("f");
  await run(0.05);
  assert.ok(await p.locator("#use").isHidden());
  assert.match(await p.locator("#read").textContent(), /Опустить/);
  await key("f");
  await run(0.05);
  await finish(4);
  await ride(homeward, 5);
  await pickAtCafe("keys");
  assert.match(await p.locator("#instruction").textContent(), /брелоком/);
  await finish(6);
  await go(6.6, -4.72, 0.08);
  assert.match(await p.locator("#use").textContent(), /Осмотреть/);
  await key("e");
  await run(0.01);
  assert.ok(await p.locator("#rotate").isVisible());
  await key("e");
  assert.match(await p.locator("#toast").textContent(), free ? /Попробуйте|Совместите/ : /−25/);
  for (let i = 0; i < Math.abs(lock.answer - lock.keyAngle) / 5; i++)
    await key(lock.answer > lock.keyAngle ? "r" : "q");
  await run(0.02);
  assert.match(await p.locator("#use").textContent(), /Открыть/);
  await finish(7);
  x = 3.8;
  z = 1.7;
  pitch = 0.08;
  await go(x - 0.186 + 0.408 * projector.wires.indexOf(projector.answer), -0.32, 0.26);
  await finish(8);
  assert.ok(await p.locator("#ending").isVisible());
  assert.match(await p.locator("#lastLine").textContent(), /танцуют/);
  await start("#summary");
  if (free) {
    await run(0.2, "KeyW");
    assert.ok(await p.locator("#ending").isHidden());
    assert.ok(await p.locator("#objective").isHidden());
    await key("p");
    assert.ok(await p.locator("#resume").isVisible());
    assert.deepEqual(errors, []);
    return;
  }
  assert.equal(await p.locator(".row").count(), 8);
  assert.ok(
    (await p.locator(".row b").allTextContents()).every(
      (score, i) => Number(score) >= ([1, 3, 4, 6].includes(i) ? 75 : 100),
    ),
  );
  await start("#again");
  await run(0.01);
  assert.match(await p.locator("#instruction").textContent(), /плёнку/);
  const retry = createSession(Number(await p.getAttribute("#app", "data-seed")));
  for (const task of retry.tasks) {
    if (task.id === "lock") assert.match(await p.locator("#instruction").textContent(), /запасной/);
    await advance(TASK_LIMIT_MS[task.id] / 1000 + 0.1);
    await advance(1.75);
  }
  assert.match(await p.locator("#lastLine").textContent(), /помощью/);
  await start("#summary");
  assert.match(await p.locator("h2").textContent(), /0 \/ 1200/);
  assert.deepEqual(errors, []);
}
