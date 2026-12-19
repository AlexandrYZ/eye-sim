import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, test } from "node:test";
import { chromium, devices, webkit } from "playwright";
import { PNG } from "pngjs";
import { preview } from "vite";

const server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
after(() => server.close());

const width = 800, height = 500;
const conditions = ["myopia", "hyperopia", "astigmatism", "cataract", "tunnel", "color"];
const gray = n => [n, n, n];

test("language selection persists across the simulator, lab and game", async t => {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 360, height: 800 } });
  const url = server.resolvedUrls.local[0];
  const language = page.locator("#language");
  await page.goto(url);
  assert.equal(await language.inputValue(), "ru");
  for (const [code, title] of Object.entries({
    en: "Vision simulator", es: "Simulador de visión", fr: "Simulateur de vision",
    de: "Sehsimulator", pt: "Simulador de visão", zh: "视觉模拟器",
  })) {
    await language.selectOption(code);
    assert.equal(await page.locator("html").getAttribute("lang"), code);
    assert.equal(await page.locator("h1").textContent(), title);
    const heading = await page.locator("h1").boundingBox();
    const reset = await page.locator("#reset").boundingBox();
    assert(heading.x + heading.width <= reset.x, code);
  }
  await page.goto(url + "?lab");
  assert.equal(await language.inputValue(), "zh");
  assert.equal(await page.locator("h1").textContent(), "他人眼中的世界");
  await language.selectOption("fr");
  assert.equal(await page.locator("h1").textContent(), "Comment voient les autres");
  await page.goto(url + "?play");
  assert.equal(await language.inputValue(), "fr");
  await language.selectOption("es");
  await page.waitForSelector('html[lang="es"] #start');
  assert.equal(await page.locator("h1").textContent(), "Un día");
  await page.goto(url);
  assert.equal(await language.inputValue(), "es");
});

function fixture(rgb) {
  const img = new PNG({ width, height });
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) img.data.set([...rgb(x, y), 255], (y * width + x) * 4);
  }
  return PNG.sync.write(img);
}

const grid = fixture((x, y) => gray(20 + (x % 18 < 9 ? 100 : 0) + (y % 18 < 9 ? 100 : 0)));
const lamp = fixture((x, y) => gray(Math.abs(x - 400) < 8 && Math.abs(y - 250) < 8 ? 255 : 0));
const palette = [[255, 0, 0], [0, 255, 0], [0, 0, 255], gray(128), gray(255)];
const colors = fixture(x => palette[Math.floor(x / 160)]);

function pixel(img, x, y) {
  const start = (img.width * y + x) * 4;
  return Array.from(img.data.subarray(start, start + 3));
}

// Peak-to-peak contrast of two periods of the grid along one axis.
function contrast(img, x, y, vertical = false) {
  const samples = Array.from({ length: 36 }, (_, i) =>
    pixel(img, vertical ? x : x + i, vertical ? y + i : y)[0]);
  return Math.max(...samples) - Math.min(...samples);
}

function near(value, expected, tolerance = 3) {
  assert(Math.abs(value - expected) <= tolerance, `${value} outside ${expected} ± ${tolerance}`);
}

test("the native slider thumb covers the visible handle across the photo on mobile WebKit", async t => {
  const browser = await webkit.launch();
  t.after(() => browser.close());
  const page = await browser.newPage(devices["iPhone 13"]);
  await page.goto(server.resolvedUrls.local[0]);
  const surface = page.locator(".surface");
  await surface.waitFor();
  // Reveal the otherwise transparent native drag target without changing its size.
  await page.addStyleTag({ content: `
    #compare { opacity: 1; }
    #compare::-webkit-slider-thumb { background: magenta; }
  ` });
  for (const value of [50, 0, 100]) {
    await page.locator("#compare").evaluate((input, value) => {
      input.value = value;
      input.dispatchEvent(new Event("input"));
    }, value);
    const img = PNG.sync.read(await surface.screenshot({ scale: "css" }));
    const handle = await page.locator(".divider span").boundingBox();
    const photo = await surface.boundingBox();
    const left = handle.x - photo.x;
    for (const fraction of [0.25, 0.5, 0.75]) {
      const row = Math.floor(img.height * fraction);
      const thumb = [];
      for (let x = 0; x < img.width; x++) {
        const [r, g, b] = pixel(img, x, row);
        if (r === 255 && g === 0 && b === 255) thumb.push(x);
      }
      assert(thumb.length, `missing native thumb at ${value}%, row ${row}`);
      near(thumb[0], Math.max(0, left), 2);
      near(thumb.at(-1) + 1, Math.min(photo.width, left + handle.width), 2);
    }
  }
});

test("dragging the divider on an uploaded photo keeps up with unfiltered frames in WebKit", async t => {
  const browser = await webkit.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 3 });
  await page.goto(server.resolvedUrls.local[0]);
  await page.locator('.choice:has(input[value="cataract"])').click();
  await page.locator("#file").setInputFiles("public/scenes/city.webp");
  await page.locator('.picture[data-scene="upload"][data-condition="cataract"]').waitFor();
  await page.locator(".filtered").evaluate(img => img.decode());

  // Compare on the same device to allow for different refresh rates and headless throttling.
  async function drag(strength) {
    return page.evaluate(async strength => {
      const amount = document.querySelector("#strength");
      amount.value = strength;
      amount.dispatchEvent(new Event("input"));
      const compare = document.querySelector("#compare");
      const frames = [];
      for (let value = 10; value <= 90; value += 4) {
        compare.value = value;
        compare.dispatchEvent(new Event("input"));
        await new Promise(requestAnimationFrame);
        frames.push(performance.now());
      }
      // Discard startup frames, including the initial render of the filter.
      const intervals = frames.slice(4).map((time, i) => time - frames[i + 3]);
      return intervals.sort((a, b) => a - b)[Math.floor(intervals.length / 2)];
    }, strength);
  }

  const original = await drag(0);
  const filtered = await drag(100);
  t.diagnostic(`Median frame interval: original ${original} ms, cataract ${filtered} ms`);
  assert(filtered <= original * 2, "the filter slowed dragging by more than 2×");
});

for (const engine of [chromium, webkit]) {
  test(engine.name(), async t => {
    const browser = await engine.launch();
    t.after(() => browser.close());
    const page = await browser.newPage({ viewport: { width: 1280, height: 960 } });
    const errors = [];
    let workers = 0;
    page.on("worker", () => workers++);
    const network = [];
    page.context().on("request", req => {
      if (req.url().startsWith("http")) network.push([req.method(), req.url()]);
    });
    page.on("pageerror", e => errors.push(e.message));
    await page.route("**/scenes/*.webp", route => route.fulfill({ contentType: "image/png", body: grid }));
    await page.goto(server.resolvedUrls.local[0]);
    const surface = page.locator(".surface");
    await surface.waitFor();
    await page.addStyleTag({ content: `
      header, .intro { display: none; }
      .wrap { width: 1192px; }
      .picture { width: 800px; height: 500px; min-height: 0; border-radius: 0; }
      .tag, #expand, .divider { visibility: hidden !important; }
    ` });
    await page.evaluate(() => document.fonts.ready);

    async function upload(buffer) {
      const last = await page.locator(".source").getAttribute("src");
      await page.locator("#file").setInputFiles({ name: "target.png", mimeType: "image/png", buffer });
      await page.waitForFunction(src => document.querySelector(".source").getAttribute("src") !== src, last);
    }

    async function waitDepth(status = "ready") {
      await page.locator(`.picture[data-depth="${status}"]`).waitFor();
    }

    const depthOverlay = page.locator(".depth-overlay");
    const compare = page.locator("#compare");
    const depthSwitch = page.getByRole("switch", { name: "Карта глубины" });

    async function render(condition, strength = 100, split = 0) {
      await page.locator(`.choice:has(input[value="${condition}"])`).click();
      await surface.evaluate(async (el, values) => {
        for (const [id, value] of Object.entries(values)) {
          const input = document.getElementById(id);
          input.value = value;
          input.dispatchEvent(new Event("input"));
        }
        await Promise.all([...el.querySelectorAll("img")].map(img => img.decode()));
      }, { strength, compare: split });
      return PNG.sync.read(await surface.screenshot({ style: "#depth-view { visibility: hidden; }" }));
    }

    await t.test("the four real depth maps determine local contrast without loading the model", async () => {
      // Project each map onto identical stripes. On city and night scenes we
      // deliberately compare objects on the SAME row, at different distances.
      for (const [scene, far, close] of [
        ["mountains", [240, 65], [680, 460]],
        ["city", [500, 105], [756, 105]],
        ["night", [380, 260], [745, 260]],
        ["book", null, [380, 230]],
      ]) {
        await page.locator(`button[data-scene="${scene}"]`).click();
        await waitDepth();
        const my = await render("myopia"), hyper = await render("hyperopia");
        const delta = point => contrast(my, ...point) - contrast(hyper, ...point);
        if (far) assert(delta(far) < -20, `${scene} far: ${delta(far)}`);
        assert(delta(close) > 20, `${scene} near: ${delta(close)}`);
      }
      assert.equal(workers, 0);
      assert(!network.some(([, url]) => /\.(wasm|onnx)$/.test(url)));
    });

    await t.test("depth follows the same detail through a centered crop", async () => {
      await page.locator('button[data-scene="night"]').click();
      await waitDepth();
      const picture = page.locator(".picture");
      const full = await render("myopia");
      try {
        await picture.evaluate(el => el.style.height = "300px");
        const cropped = await render("myopia");
        assert.equal(cropped.height, 300);
        near(contrast(cropped, 520, 250), contrast(full, 520, 350));
      } finally {
        await picture.evaluate(el => el.style.removeProperty("height"));
      }
    });

    await t.test("the depth switch overlays a built-in map and restores the comparison", async () => {
      await render("tunnel");
      await page.locator('button[data-scene="city"]').click();
      assert.match(await page.locator("#upload-note").textContent(), /Depth Anything V2 Small/);
      assert.equal(await depthOverlay.isVisible(), false);
      await depthSwitch.check();
      await depthOverlay.waitFor({ state: "visible" });
      assert.equal(await compare.isVisible(), false);
      const map = PNG.sync.read(await readFile("public/depth/city.png"));
      const point = [400, 150];
      const drawn = await depthOverlay.evaluate((canvas, [x, y]) => (
        Array.from(canvas.getContext("2d").getImageData(x, y, 1, 1).data)
      ), point);
      assert.deepEqual(drawn, [...pixel(map, ...point), 255]);
      assert.equal(workers, 0);
      await depthSwitch.uncheck();
      assert.equal(await depthOverlay.isVisible(), false);
      assert.equal(await compare.isVisible(), true);
    });

    await t.test("real upload infers depth once, locally, and reverses the focused region", async () => {
      await render("tunnel");
      const file = await readFile("public/scenes/city.webp");
      await page.locator("#file").setInputFiles({ name: "test.webp", mimeType: "image/webp", buffer: file });
      await page.locator('.picture[data-scene="upload"]').waitFor();
      assert.equal(workers, 0);
      await depthSwitch.check();
      await depthOverlay.waitFor({ state: "visible" });
      assert.equal(workers, 1);
      await depthSwitch.uncheck();
      const my = await render("myopia", 80), hyper = await render("hyperopia", 80);
      // Compare edges on the distant facade and on the nearby right wall.
      function detail(img, x) {
        let sum = 0;
        for (let y = 110; y < 350; y++) {
          for (let i = x; i < x + 40; i++) {
            sum += Math.abs(pixel(img, i, y)[0] - pixel(img, i + 1, y)[0]);
          }
        }
        return sum;
      }
      assert(detail(my, 545) < detail(hyper, 545) * 0.7);
      assert(detail(hyper, 750) < detail(my, 750) * 0.7);
      await render("myopia", 45);
      assert.equal(workers, 1);
      assert(network.every(([method, url]) => method === "GET" && url.startsWith(server.resolvedUrls.local[0])));
    });

    await t.test("switching away from an upload cancels its depth request", async () => {
      await upload(grid);
      await page.locator('button[data-scene="mountains"]').click();
      await waitDepth();
      const img = await render("myopia");
      assert(contrast(img, 680, 460) > 80);
    });

    // Keep the remaining synthetic fixtures independent of inference.
    await page.context().route("**/models/*.onnx", route => route.abort());
    await t.test("unavailable model falls back to uniform blur", async () => {
      await upload(grid);
      await waitDepth("failed");
      assert.match(await page.locator(".hint").textContent(), /Не удалось/);
      await depthSwitch.check();
      assert.match(await page.locator(".hint").textContent(), /Не удалось показать карту/);
      assert.equal(await depthOverlay.isVisible(), false);
      await depthSwitch.uncheck();
      for (const id of ["myopia", "hyperopia"]) {
        const mild = await render(id, 25), strong = await render(id);
        near(contrast(strong, 380, 65), contrast(strong, 380, 435));
        assert(contrast(mild, 380, 250) > contrast(strong, 380, 250) + 20);
      }
    });

    await t.test("astigmatism blurs vertical stripes more", async () => {
      await upload(grid);
      const img = await render("astigmatism");
      assert(contrast(img, 380, 250, true) > contrast(img, 380, 250) + 40);
    });

    await t.test("cataract scatters light locally and fades colors", async () => {
      await upload(lamp);
      const img = await render("cataract");
      const [center] = pixel(img, 400, 250);
      assert(center > 50 && center < 250);
      near(pixel(img, 100, 250)[0], 0);
      assert(pixel(img, 430, 250)[0] > 5);
      await upload(colors);
      const [r, g, b] = pixel(await render("cataract"), 80, 250);
      assert(r > g && r - Math.min(g, b) < 220);
    });

    await t.test("tunnel leaves center intact and hides peripheral detail", async () => {
      await upload(grid);
      const mild = await render("tunnel", 25), strong = await render("tunnel");
      near(contrast(strong, 382, 250), 100);
      near(contrast(mild, 382, 60), 100);
      near(contrast(strong, 382, 60), 0);
    });

    await t.test("Machado reference swatches in sRGB", async () => {
      await upload(colors);
      // Linear RGB matrices at 0.5, halfway to 0.6, and 1.0, encoded back to sRGB.
      for (const [level, rgb] of [
        [50, [[195, 118, 0], [205, 229, 46], [0, 54, 253]]],
        [55, [[191, 122, 0], [210, 227, 48], [0, 55, 253]]],
        [100, [[163, 144, 0], [239, 214, 58], [0, 61, 251]]],
      ]) {
        const img = await render("color", level);
        [...rgb, gray(128), gray(255)].forEach((target, i) => {
          pixel(img, 80 + 160 * i, 250).forEach((n, c) => near(n, target[c]));
        });
      }
    });

    await t.test("zero strength and the original side are pixel-identical", async () => {
      await upload(colors);
      const original = PNG.sync.read(colors);
      for (const id of conditions) {
        assert(original.data.equals((await render(id, 0)).data), id);
        assert(original.data.equals((await render(id, 100, 100)).data), id);
        const split = await render(id, 100, 50);
        assert(!split.data.equals(original.data), id);
        for (let row = 0; row < height; row++) {
          const start = row * width * 4, end = start + width * 2;
          assert(original.data.subarray(start, end).equals(split.data.subarray(start, end)), id);
        }
      }
    });
    assert.deepEqual(errors, []);
  });
}
