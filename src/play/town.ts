import * as T from "three";
import { Models } from "./models.ts";
import { mulberry32 } from "./rules.ts";

export const busStops = [-15.8, -12.6, -9.4, -6.2, -3];
export const kiosk = { x: 15, z: 0.6 };
export const stores = [17.8, 1, 12.2, 6.6]; // pharmacy, workshop, café, home
export const table = { x: stores[2], z: -3.2 };

const cream = "#fff1ce",
  metal = "#304357",
  glass = "#315771",
  brass = "#e69c43";
const walls = ["#e6aa77", "#f0ce99", "#ce7961", "#76b7ae", "#ebba78", "#e59378"];
const halfPi = Math.PI / 2;

function bus(m: Models, x: number, paint: string) {
  m.wall(x, -8, 2.85, 8.2);
  m.box(metal, x, 0.48, -8, 2.6, 0.48, 7.8);
  m.box(paint, x, 0.92, -8, 2.83, 1, 8);
  m.box(cream, x, 2.25, -8, 2.8, 1.77, 7.96);
  m.box(paint, x, 3.14, -8, 2.86, 0.16, 8.05);
  m.box(cream, x, 3.26, -8, 2.66, 0.12, 7.83);
  m.box("#a7b3b0", x, 3.4, -8, 1.85, 0.22, 3.2);
  m.box(metal, x, 2.21, -4, 2.66, 1.67, 0.1);
  m.box(glass, x, 1.96, -3.94, 2.48, 1.02, 0.04);
  m.box("#6594a5", x, 2.29, -3.917, 2.46, 0.32, 0.01);
  m.box(metal, x, 1.98, -3.9, 0.06, 1.11, 0.04);
  m.box(cream, x, 1.31, -3.97, 2.85, 0.115, 0.12);
  m.box(metal, x, 0.46, -3.96, 2.88, 0.21, 0.22);
  m.box("#c6d1c9", x, 0.51, -3.83, 2.6, 0.06, 0.04);
  for (let i = 0; i < 4; i++) m.box(metal, x, 0.66 + i * 0.093, -3.989, 1.12, 0.05, 0.06);
  m.tube(cream, x, 1.13, -3.967, 0.09, 0.04, 0.09, halfPi);
  m.box("#ffe3a2", x, 0.46, -3.782, 0.67, 0.155, 0.04);
  m.sign("A " + (300 + Math.round(x * 7)) + " CT", "#223346", "#ffe3a2", x, 0.46, -3.76, 0.59, 0.13);
  for (const dx of [-0.61, 0.61]) {
    m.box("#497489", x + dx, 2.079, -3.907, 0.56, 0.07, 0.017, 0, 0, 0.65);
    m.box("#497489", x + dx + 0.14, 2.079, -3.907, 0.56, 0.028, 0.017, 0, 0, 0.65);
  }
  for (const s of [-1, 1]) {
    m.tube("#1c2938", x + s * 1.07, 0.34, -4.76, 0.34, 0.36, 0.34, 0, halfPi);
    m.box(metal, x + s * 0.59, 1.59, -3.89, 0.78, 0.032, 0.04, 0, 0, 0.24);
    m.box(metal, x + s * 1.45, 2.48, -4, 0.27, 0.06, 0.08);
    m.box(metal, x + s * 1.5, 2.29, -4, 0.19, 0.45, 0.16);
    m.box("#141f32", x + s * 1.055, 0.81, -3.977, 0.53, 0.36, 0.12);
    m.box("#fff4d0", x + s * 0.982, 0.83, -3.9, 0.295, 0.2, 0.04);
    m.box("#ff7623", x + s * 1.223, 0.83, -3.9, 0.115, 0.2, 0.04);
    for (let i = 0; i < 6; i++) {
      m.box(metal, x + s * 1.4, 2.17, -4.74 - i * 1.27, 0.05, 1.36, 1.19);
      m.box(glass, x + s * 1.43, 2.1, -4.74 - i * 1.27, 0.03, 1.09, 1.07);
    }
    for (const z of [-5.64, -10.6]) {
      m.tube("#192434", x + s * 1.37, 0.49, z, 0.5, 0.28, 0.5, 0, halfPi);
      m.tube("#bdc6c0", x + s * 1.37, 0.49, z, 0.28, 0.3, 0.28, 0, halfPi);
    }
  }
}

function facade(m: Models, x: number, z: number, floors: number, color: string, shop = false) {
  const h = 3.65 + floors * 2.65;
  m.box(color, x, h / 2, z - 3, 5.59, h, 6);
  m.box(cream, x, 3.45, z, 5.58, 0.22, 0.45);
  m.box(cream, x, h, z - 3, 5.69, 0.36, 6.46);
  m.box("#995046", x, h + 0.72, z - 3, 5.58, 1.2, 5.97);
  m.box("#b76245", x, h + 0.81, z - 1.53, 5.68, 0.18, 3.86, 0.43);
  m.box("#b76245", x, h + 0.81, z - 4.47, 5.68, 0.18, 3.86, -0.43);
  m.box("#cf876a", x + 1.75, h + 1.65, z - 2, 0.62, 1.76, 0.64);
  m.box(cream, x + 1.75, h + 2.53, z - 2, 0.82, 0.18, 0.8);
  for (let j = 0; j < floors; j++) {
    const y = 4.99 + j * 2.65;
    for (const dx of [-1.76, 0, 1.76]) {
      const px = x + dx;
      m.box(cream, px, y, z, 1.16, 1.89, 0.16);
      m.box(glass, px, y, z + 0.08, 0.96, 1.65, 0.05);
      m.box("#64899c", px, y + 0.56, z + 0.12, 0.96, 0.48, 0.04);
      m.box(cream, px, y, z + 0.12, 0.065, 1.7, 0.05);
      m.box(cream, px, y - 0.96, z + 0.06, 1.4, 0.13, 0.52);
      if (j === 0 && dx !== 0) {
        m.box("#ad583d", px, y - 0.78, z + 0.18, 1.14, 0.26, 0.27);
        m.box("#478448", px, y - 0.59, z + 0.2, 1.22, 0.21, 0.33);
        for (let i = -2; i <= 2; i++)
          m.crown(i % 2 ? "#fc5e4d" : "#ffd35d", px + i * 0.21, y - 0.47, z + 0.34, 0.1, 0.12, 0.1);
      }
    }
  }
  m.box(metal, x, 1.5, z, 5.14, 3, 0.06);
  m.box(glass, x, 1.53, z + 0.04, 4.93, 2.5, 0.06);
  for (const dx of [-2.49, -1.38, 1.38, 2.49]) m.box(cream, x + dx, 1.45, z + 0.1, 0.1, 2.89, 0.14);
  if (!shop) return;
  const accent = ["#148d75", "#316d9d", "#d34c37", "#335962"][stores.indexOf(x)];
  for (let i = -6; i <= 6; i++) {
    const c = i % 2 ? cream : accent;
    m.box(c, x + i * 0.41, 3.14, z + 0.72, 0.41, 0.09, 1.44, 0.31);
    m.box(c, x + i * 0.41, 2.81, z + 1.38, 0.41, 0.23, 0.09);
  }
  m.box(accent, x, 2.38, z + 0.15, 2.88, 0.59, 0.16);
}

function tree(m: Models, x: number, z: number) {
  m.wall(x, z, 1.51, 1.51);
  m.box("#d7bca0", x, 0.25, z, 1.5, 0.5, 1.5);
  m.box("#f5ddbd", x, 0.5, z, 1.6, 0.12, 1.6);
  m.box("#5f913e", x, 0.59, z, 1.38, 0.16, 1.38);
  m.tube("#81513d", x, 1.88, z, 0.21, 2.8, 0.14);
  m.box("#81513d", x + 0.27, 2.48, z, 0.17, 1.35, 0.17, 0, 0, -0.54);
  m.crown("#599642", x - 0.58, 3.61, z, 1.62, 1.53, 1.67);
  m.crown("#7cb23f", x + 0.82, 3.69, z + 0.31, 1.43, 1.44, 1.36);
  m.crown("#9ac341", x + 0.1, 4.8, z, 1.65, 1.54, 1.61);
  m.crown("#669c38", x + 0.1, 3.8, z - 1, 1.5, 1.6, 1.44);
}

function lamp(m: Models, x: number, z: number) {
  m.wall(x, z, 0.37, 0.37);
  m.tube(metal, x, 1.87, z, 0.102, 3.74, 0.061);
  m.tube(metal, x, 0.34, z, 0.21, 0.68, 0.148);
  m.tube(brass, x, 0.7, z, 0.15, 0.06);
  m.tube(metal, x, 3.6, z, 0.08, 0.26, 0.31);
  m.tube("#fff5bf", x, 4, z, 0.24, 0.58, 0.33);
  m.tube(metal, x, 4.41, z, 0.43, 0.29, 0.04);
  m.tube(brass, x, 4.61, z, 0.056, 0.15);
}

function bench(m: Models, x: number, z: number) {
  m.wall(x, z, 2.32, 0.73);
  for (const s of [-1, 1]) {
    m.box(metal, x + s * 0.95, 0.25, z, 0.095, 0.5, 0.6);
    m.box(metal, x + s * 0.95, 0.67, z + 0.31, 0.095, 0.84, 0.09);
  }
  for (let i = -1; i < 2; i++) {
    m.box("#b76230", x, 0.5, z + i * 0.21, 2.32, 0.08, 0.19);
    m.box("#cf7640", x, 0.9 + i * 0.17, z + 0.25, 2.32, 0.14, 0.09);
  }
}

export function town(scene: T.Scene) {
  const m = new Models();
  const random = mulberry32(731);
  scene.fog = new T.FogExp2("#ffefdc", 0.022);
  const sky = new T.Mesh(
    new T.SphereGeometry(110, 32, 24),
    new T.ShaderMaterial({
      uniforms: { evening: { value: 0 } },
      side: T.BackSide,
      vertexShader: `varying vec3 dir;
      void main(){dir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform float evening; varying vec3 dir;
      void main(){
        vec3 horizon=mix(vec3(.94,.88,.71),vec3(1.,.32,.19),evening);
        vec3 zenith=mix(vec3(.118,.58,.96),vec3(.057,.053,.19),evening);
        gl_FragColor=vec4(mix(horizon,zenith,smoothstep(-.05,.58,normalize(dir).y)),1.);
        #include <colorspace_fragment>
      }`,
    }),
  );
  scene.add(sky);
  const sun = new T.DirectionalLight("#fff1d2", 2.22);
  sun.position.set(13, 23, 12);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 24, bottom: -24, near: 0.5, far: 68 });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.00023;
  sun.shadow.normalBias = 0.024;
  const ambient = new T.HemisphereLight("#fffaff", "#f2cbcd", 1.84);
  scene.add(ambient, sun);

  m.box("#b9aa96", 0, -0.17, 0, 65, 0.28, 48);
  for (let i = -12; i <= 12; i++)
    for (let j = -6; j <= 10; j++) {
      m.box(
        ["#d5c6ae", "#deceb8", "#dbccb4", "#e2d3bb"][Math.floor(random() * 4)],
        i * 1.8 + (j % 2) * 0.9,
        -0.06,
        j * 1.2,
        1.776,
        0.12,
        1.175,
      );
    }
  m.box("#626875", -9.5, -0.092, -6.5, 17, 0.2, 16);
  for (let x = -17; x <= -2; x += 2) m.box(cream, x, 0.015, 0.18, 1.19, 0.01, 0.11);
  for (let i = 0; i < 8; i++) m.box(cream, -9.83 + i * 0.81, 0.015, -0.06, 0.46, 0.01, 2.86);
  for (const x of [-17.4, -14.2, -11, -7.8, -4.6, -1.4]) m.box(cream, x, 0.015, -5.2, 0.1, 0.01, 6.5);

  busStops.forEach((x, i) => bus(m, x, ["#4c82b8", "#e58b53", "#26a89d", "#e15a42", "#ffae25"][i]));
  stores.forEach((x, i) => facade(m, x, -7, [2, 3, 2, 3][i], walls[i + 1], true));
  const south = new Models();
  for (let i = 0; i < 6; i++) {
    facade(m, -24 + i * 5.6, -16, 2 + (i % 3), walls[i]);
    facade(south, -15.2 + i * 5.6, -13, 2 + (i % 2), walls[5 - i]);
  }
  south.finish().rotation.y = Math.PI;
  scene.add(south.group);
  for (let i = 0; i < 4; i++) {
    m.box(walls[i], -21, 4, -5 + i * 5.6, 6, 8, 5.6);
    m.box(cream, -21, 8.1, -5 + i * 5.6, 6.5, 0.25, 5.6);
    for (let j = 0; j < 3; j++)
      for (const s of [-1, 1]) {
        m.box(cream, -18, 1.6 + j * 2.45, -5 + i * 5.6 + s * 1.25, 0.16, 1.98, 1.6);
        m.box(glass, -17.91, 1.6 + j * 2.45, -5 + i * 5.6 + s * 1.25, 0.06, 1.74, 1.36);
      }
  }
  for (const [x, z] of [
    [-16.6, 1.9],
    [-13, 3],
    [-16, 9],
    [-8, 10],
    [-1, 10],
    [3, 4],
    [12, 9],
    [18, 6],
    [21, -4],
    [-1.28, -5.7],
  ])
    tree(m, x, z);
  for (const [x, z] of [
    [-11, 10],
    [-4.5, 10],
    [6, 4],
    [15, 10.7],
  ])
    bench(m, x, z);
  for (const [x, z] of [
    [-14, 0],
    [-10, 9],
    [-0.7, 1.7],
    [9, 4],
    [19.9, 1],
  ])
    lamp(m, x, z);

  // Ticket machine, facing the promenade.
  const { x, z } = kiosk;
  m.wall(x, z, 1.62, 1.05);
  m.box(metal, x, 1.36, z, 1.62, 2.72, 1.05);
  m.box("#268f93", x, 1.38, z + 0.53, 1.52, 2.55, 0.09);
  m.box(cream, x, 2.37, z + 0.59, 1.46, 0.48, 0.06);
  m.box(metal, x, 1.64, z + 0.59, 1.18, 0.79, 0.1);
  m.box("#bce7e6", x, 1.64, z + 0.654, 1.06, 0.68, 0.04);
  m.box(metal, x, 0.98, z + 0.59, 0.94, 0.18, 0.12);
  m.box(cream, x, 0.94, z + 0.696, 0.53, 0.025, 0.21);
  m.box(brass, x, 2.75, z, 1.83, 0.14, 1.28);
  for (const side of [-1, 1]) {
    m.tube(metal, x + side * 1.14, 0.42, z, 0.1, 0.84);
    m.tube(brass, x + side * 1.14, 0.72, z, 0.108, 0.13);
    m.wall(x + side * 1.14, z, 0.2, 0.2);
  }

  // A striped parasol makes the outdoor café table visible across the square.
  m.tube(cream, table.x, 1.45, table.z - 1, 0.05, 2.9);
  m.wall(table.x, table.z - 1, 0.12, 0.12);
  for (let i = 0; i < 4; i++) {
    m.tube(i % 2 ? cream : "#dc4133", table.x, 2.47 + i * 0.15, table.z - 0.75, 1.98 - i * 0.48, 0.15, 1.5 - i * 0.48);
  }
  m.tube("#c03f32", table.x, 3.04, table.z - 0.75, 0.093, 0.19);

  // Railings at the back of the bus bays.
  for (let i = -18; i <= -2; i++) {
    m.box(metal, i, 0.58, -7.2, 0.085, 1.16, 0.085);
    m.box(metal, i, 0.91, -7.2, 1.02, 0.08, 0.08);
    m.box(metal, i, 0.42, -7.2, 1.02, 0.07, 0.07);
  }
  m.box("#b9aa96", 20.75, -0.1, 2, 0.56, 0.17, 21);
  // Fountain and promenade overlooking the hills.
  m.wall(7, 8, 3.9, 3.9);
  m.tube("#ccb192", 7, 0.26, 8, 2, 0.52);
  m.tube(cream, 7, 0.54, 8, 2.1, 0.15);
  m.tube("#51c2cf", 7, 0.63, 8, 1.88, 0.07);
  m.tube(cream, 7, 1.18, 8, 0.41, 1.1, 0.21);
  m.tube(cream, 7, 1.67, 8, 0.31, 0.44, 1);
  m.tube("#59bfdf", 7, 2.13, 8, 0.15, 0.6, 0.06);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    m.tube("#84dbec", 7 + Math.sin(a), 1.28, 8 + Math.cos(a), 0.04, 1.21);
  }
  for (let i = 0; i < 10; i++) {
    const x = -17 + i * 4;
    m.box(metal, x, 0.95, 12.2, 4, 0.09, 0.09);
    m.box(metal, x, 0.37, 12.2, 4, 0.07, 0.07);
    m.box(metal, x + 2, 0.53, 12.2, 0.1, 1.06, 0.1);
  }
  for (let i = -7; i < 13; i++) {
    m.box(metal, 20.95, 0.95, i, 0.08, 0.08, 1.01);
    m.box(metal, 20.95, 0.47, i, 0.08, 0.94, 0.08);
  }
  m.box("#50a8bf", 38, -0.23, 0, 34, 0.2, 86);
  for (let i = 0; i < 50; i++) {
    const a = i * 2.4;
    m.crown("#568f83", 54 * Math.sin(a), -2, 54 * Math.cos(a), 13, 8 + random() * 14, 13);
    if (i % 3 === 0) m.crown("#fffdf6", 39 * Math.sin(a), 14 + random() * 10, 39 * Math.cos(a), 8, 2, 4);
  }
  scene.add(m.finish());
  return {
    walls: m.walls,
    setEvening(amount: number) {
      sky.material.uniforms.evening.value = amount;
      sun.color.set("#fff1d2").lerp(new T.Color("#ff9855"), amount);
      sun.intensity = 2.22 - amount * 1.41;
      ambient.color.set("#fffaff").lerp(new T.Color("#acc1ff"), amount);
      ambient.intensity = 1.84 - amount * 0.63;
      scene.fog!.color.set("#ffefdc").lerp(new T.Color("#e59b94"), amount);
    },
  };
}
