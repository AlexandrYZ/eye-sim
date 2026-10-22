import type { Locale } from "../i18n.ts";

export type SceneKind = "chart" | "lights" | "grid";

const LETTERS: Record<Locale, string[]> = {
  ru: ["Н О С К", "Ш М И Б", "О К Н С Ш", "М Б И Н К О"],
  en: ["H O C D", "E F P R", "D O H C F", "P E R F C D"],
};

function paper(ctx: CanvasRenderingContext2D, n: number): void {
  ctx.fillStyle = "#f3f4ef";
  ctx.fillRect(0, 0, n, n);
}

export function drawScene(
  ctx: CanvasRenderingContext2D,
  n: number,
  kind: SceneKind,
  locale: Locale,
): void {
  ctx.clearRect(0, 0, n, n);
  if (kind === "lights") drawLights(ctx, n);
  else if (kind === "grid") drawGrid(ctx, n);
  else drawChart(ctx, n, locale);
}

function drawChart(ctx: CanvasRenderingContext2D, n: number, locale: Locale): void {
  paper(ctx, n);
  ctx.fillStyle = "#17211e";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const rows = LETTERS[locale];
  const sizes = [0.13, 0.078, 0.048, 0.03];
  const baselines = [0.13, 0.28, 0.41, 0.52];
  rows.forEach((text, i) => {
    ctx.font = `600 ${Math.max(8, n * sizes[i])}px Spectral, Palatino, serif`;
    ctx.fillText(text, n / 2, n * baselines[i]);
  });
  const y0 = n * 0.8;
  const wedges = 36;
  const radius = n * 0.12;
  const cx = n * 0.28;
  const cy = y0;
  for (let i = 0; i < wedges; i++) {
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, (i * 2 * Math.PI) / wedges, ((i + 0.5) * 2 * Math.PI) / wedges);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? "#17211e" : "#f3f4ef";
    ctx.fill();
  }
  ctx.strokeStyle = "#17211e";
  ctx.lineWidth = Math.max(1, n * 0.004);
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  const patches: Array<[string, number]> = [
    ["#9d1c14", 0.58],
    ["#d6a20a", 0.7],
    ["#1d6b4a", 0.82],
    ["#163a86", 0.94],
  ];
  const s = n * 0.07;
  for (const [color, x] of patches) {
    ctx.fillStyle = color;
    ctx.fillRect(n * x - s / 2, y0 - s / 2, s, s);
  }
}

function drawLights(ctx: CanvasRenderingContext2D, n: number): void {
  ctx.fillStyle = "#070b10";
  ctx.fillRect(0, 0, n, n);
  const moonX = n * 0.72;
  const moonY = n * 0.28;
  const moonR = n * 0.09;
  ctx.fillStyle = "#efe6cf";
  ctx.beginPath();
  ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#070b10";
  ctx.beginPath();
  ctx.arc(moonX + moonR * 0.45, moonY - moonR * 0.15, moonR * 0.78, 0, Math.PI * 2);
  ctx.fill();
  const lamps = [
    { x: 0.18, y: 0.62, r: 0.012, c: "#ffd7a1" },
    { x: 0.3, y: 0.7, r: 0.008, c: "#fff4dd" },
    { x: 0.46, y: 0.58, r: 0.016, c: "#ffb15a" },
    { x: 0.62, y: 0.74, r: 0.007, c: "#c9ddff" },
    { x: 0.8, y: 0.66, r: 0.011, c: "#fff" },
  ];
  for (const lamp of lamps) {
    ctx.fillStyle = lamp.c;
    ctx.beginPath();
    ctx.arc(lamp.x * n, lamp.y * n, Math.max(1.2, lamp.r * n), 0, Math.PI * 2);
    ctx.fill();
  }
  const win = Math.max(2, n * 0.012);
  const gap = win * 1.7;
  const x0 = n * 0.12;
  const y0 = n * 0.78;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 7; col++) {
      if ((row + col) % 5 === 0) continue;
      ctx.fillStyle = (row + col) % 2 === 0 ? "#f0c27a" : "#f7e7c4";
      ctx.fillRect(x0 + col * gap, y0 + row * gap, win, win);
    }
  }
}

function drawGrid(ctx: CanvasRenderingContext2D, n: number): void {
  paper(ctx, n);
  ctx.fillStyle = "#17211e";
  const bands = [2, 4, 8, 16];
  const colW = n / bands.length;
  bands.forEach((period, band) => {
    for (let x = 0; x < colW; x += period) {
      ctx.fillRect(band * colW + x, n * 0.08, period / 2, n * 0.55);
    }
  });
  for (let y = n * 0.72; y < n * 0.92; y += 3) {
    ctx.fillRect(n * 0.1, y, n * 0.8, 1);
  }
}
