import { writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { PNG } from "pngjs";
import { createServer } from "vite";

// Use the upload pipeline, including the browser's image decoder and resampler.
const server = await createServer({ server: { host: "127.0.0.1", port: 0, strictPort: false, hmr: false } });
await server.listen();
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  page.on("console", message => console.log(message.text()));
  const url = server.resolvedUrls.local[0];
  await page.route(url, route => route.fulfill({ contentType: "text/html", body: "<!doctype html>" }));
  await page.goto(url);
  for (const scene of ["mountains", "city", "book", "night"]) {
    const { width, height, pixels } = await page.evaluate(async name => {
      const { estimateDepth } = await import("/src/preview/depth.ts");
      const image = new Image();
      image.src = `/scenes/${name}.webp`;
      const depth = await estimateDepth(image, new AbortController().signal);
      return { ...depth, pixels: Array.from(depth.pixels) };
    }, scene);
    const png = new PNG({ width, height });
    pixels.forEach((v, i) => png.data.set([v, v, v, 255], i * 4));
    await writeFile(`public/depth/${scene}.png`, PNG.sync.write(png, { colorType: 0 }));
    console.log(scene, width, height);
  }
} finally {
  await browser.close();
  await server.close();
}
