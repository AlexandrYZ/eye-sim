import * as T from "three";
import { Models } from "./models.ts";
import { mulberry32 } from "./rules.ts";

export const projector = { x: 3.8, z: -2.35 };
export const screen = { x: projector.x, y: 2.85, z: -5.52 };

export function reel(m: Models, x: number, y: number, z: number, r: number, flat = false) {
  const rx = flat ? 0 : Math.PI / 2;
  m.tube("#273340", x, y, z, r, 0.067, r, rx);
  const face = (paint: string, dx: number, dy: number, radius: number, offset: number) => {
    m.tube(paint, x + dx, y + (flat ? offset : dy), z + (flat ? dy : offset), radius, 0.008, radius, rx);
  };
  face("#edca70", 0, 0, r * 0.91, 0.035);
  face("#334151", 0, 0, r * 0.14, 0.041);
  for (let i = 0; i < 5; i++) {
    const a = (2 * Math.PI * i) / 5;
    face("#273340", Math.sin(a) * r * 0.56, Math.cos(a) * r * 0.56, r * 0.205, 0.041);
  }
}

// An original still for the home movie, drawn directly on the projector's screen texture.
function weddingFrame() {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 660;
  const c = canvas.getContext("2d")!;
  const random = mulberry32(1968);
  function circle(x: number, y: number, r: number, color: string) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  function shape(color: string, points: number[][]) {
    c.beginPath();
    for (const [x, y] of points) c.lineTo(x, y);
    c.closePath();
    c.fillStyle = color;
    c.fill();
  }
  const sky = c.createLinearGradient(0, 0, 0, 440);
  sky.addColorStop(0, "#456b87");
  sky.addColorStop(0.58, "#ff9977");
  sky.addColorStop(1, "#ffe4a0");
  c.fillStyle = sky;
  c.fillRect(0, 0, 1200, 660);
  circle(580, 310, 228, "#fff4bd");
  const ink = "#312b42",
    ivory = "#ffefca";
  for (const s of [-1, 1]) {
    c.save();
    c.translate(600, 0);
    c.scale(s, 1);
    shape("#ae6371", [
      [0, 414],
      [155, 337],
      [214, 369],
      [356, 262],
      [440, 310],
      [600, 173],
      [600, 452],
      [0, 452],
    ]);
    shape("#69465c", [
      [0, 432],
      [293, 376],
      [394, 392],
      [600, 287],
      [600, 457],
      [0, 457],
    ]);
    c.restore();
  }
  c.fillStyle = "#427185";
  c.fillRect(0, 424, 1200, 236);
  for (let i = 0; i < 270; i++) {
    const x = random() * 1200;
    c.fillStyle = Math.abs(x - 599) < random() * 290 ? "#f5c27e" : "#86a2a3";
    c.fillRect(x, 425 + random() * 230, 12 + random() * 45, random() * 4);
  }
  shape(ink, [
    [0, 606],
    [328, 576],
    [505, 552],
    [833, 565],
    [1200, 620],
    [1200, 660],
    [0, 660],
  ]);
  // Bride, veil, jacket and the bouquet.
  shape("#ffd6b6", [
    [484, 244],
    [468, 455],
    [276, 474],
    [393, 375],
  ]);
  shape(ivory, [
    [479, 302],
    [535, 300],
    [550, 396],
    [646, 561],
    [334, 574],
    [464, 394],
  ]);
  circle(500, 261, 40, ink);
  circle(463, 253, 23, ink);
  circle(475, 225, 10, ivory);
  circle(489, 221, 8, ivory);
  shape(ink, [
    [478, 272],
    [529, 285],
    [534, 317],
    [468, 295],
  ]);
  shape(ink, [
    [656, 306],
    [704, 301],
    [743, 338],
    [749, 580],
    [619, 576],
    [627, 378],
    [594, 407],
    [573, 394],
  ]);
  circle(657, 261, 41, ink);
  shape(ink, [
    [630, 275],
    [689, 274],
    [709, 321],
    [647, 325],
  ]);
  shape(ivory, [
    [649, 307],
    [693, 316],
    [644, 374],
  ]);
  shape("#dc5b55", [
    [642, 316],
    [674, 338],
    [676, 315],
    [642, 336],
  ]);
  shape(ink, [
    [529, 317],
    [592, 375],
    [583, 399],
    [516, 344],
  ]);
  for (let i = 0; i < 22; i++)
    circle(590 + random() * 51 - 24, 358 + random() * 38, 10, ["#fdbe52", "#e5564e", "#ffedcd"][i % 3]);
  // The waterfront beacon.
  shape(ivory, [
    [135, 417],
    [158, 234],
    [203, 234],
    [230, 417],
  ]);
  shape("#ba5054", [
    [150, 291],
    [211, 291],
    [217, 334],
    [146, 334],
  ]);
  c.fillStyle = ink;
  c.fillRect(141, 222, 79, 16);
  c.fillRect(156, 174, 49, 53);
  c.fillStyle = "#fff6bb";
  c.fillRect(162, 185, 37, 29);
  shape(ink, [
    [140, 177],
    [180, 143],
    [221, 177],
  ]);
  c.strokeStyle = ink;
  c.lineWidth = 5;
  for (const [x, y] of [
    [890, 163],
    [998, 191],
    [926, 229],
  ]) {
    c.beginPath();
    c.moveTo(x - 25, y - 10);
    c.quadraticCurveTo(x - 11, y - 13, x, y);
    c.quadraticCurveTo(x + 7, y - 14, x + 29, y - 13);
    c.stroke();
  }
  for (const x of [0, 1144]) {
    c.fillStyle = "#272031";
    c.fillRect(x, 0, 56, 660);
    c.fillStyle = "#f1c99a";
    for (let i = 0; i < 12; i++) c.fillRect(x + 12, i * 56 + 4, 32, 28);
  }
  for (let i = 0; i < 23000; i++) {
    c.fillStyle = i % 2 ? "#fff1c729" : "#3624431a";
    c.fillRect(random() * 1200, random() * 660, 2, 2);
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

export function cinema() {
  const m = new Models();
  const { x, z } = projector;
  m.wall(x, z, 2.22, 1);
  m.wall(screen.x, screen.z, 4.44, 0.15);
  m.box("#543d3a", x, 0.68, z, 2.22, 0.13, 1.05);
  for (const s of [-1, 1]) {
    m.box("#283448", x + s * 0.94, 0.34, z, 0.12, 0.68, 0.77);
    m.box("#293147", screen.x + s * 2.15, 1.99, screen.z, 0.11, 3.98, 0.12);
    reel(m, x + s * 0.41, 1.91, z, 0.37);
  }
  m.box("#223344", x, 1.19, z, 1.92, 0.94, 0.9);
  m.box("#4b657a", x, 1.19, z + 0.45, 1.84, 0.85, 0.047);
  m.box("#293147", screen.x, screen.y, screen.z, 4.42, 2.48, 0.09);
  m.box("#e5d7b6", screen.x, screen.y, screen.z + 0.05, 4.2, 2.31, 0.02);
  for (let i = -9; i <= 9; i++) {
    const y = 4.26 + 0.005 * i * i;
    m.box("#3b3540", screen.x + i * 0.32, y, screen.z, 0.335, 0.027, 0.022, 0, 0, 0.03 * i);
    m.tube("#fcd064", screen.x + i * 0.32, y - 0.06, screen.z, 0.045, 0.089);
  }
  const frame = new T.Mesh(new T.PlaneGeometry(4.2, 2.31), new T.MeshBasicMaterial({ map: weddingFrame() }));
  frame.position.set(screen.x, screen.y, screen.z + 0.068);
  frame.visible = false;
  m.group.add(frame);
  return { group: m.finish(), walls: m.walls, frame };
}
