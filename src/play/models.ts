import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Rect } from "./motion.ts";

type Paint = string | number;

export class Models {
  group = new T.Group();
  walls: Rect[] = [];
  private solids: T.BufferGeometry[] = [];

  wall(x: number, z: number, w: number, d: number) {
    this.walls.push({ left: x - w / 2, right: x + w / 2, back: z - d / 2, front: z + d / 2 });
  }

  private shape(g: T.BufferGeometry, color: Paint, x: number, y: number, z: number) {
    const mesh = g.index ? g.toNonIndexed() : g;
    mesh.translate(x, y, z);
    mesh.deleteAttribute("uv");
    const c = new T.Color(color);
    const colors = new Float32Array(mesh.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i);
    mesh.setAttribute("color", new T.BufferAttribute(colors, 3));
    this.solids.push(mesh);
  }

  box(c: Paint, x: number, y: number, z: number, w: number, h: number, d: number, rx = 0, ry = 0, rz = 0) {
    const g = new T.BoxGeometry(w, h, d).rotateX(rx).rotateY(ry).rotateZ(rz);
    this.shape(g, c, x, y, z);
  }

  tube(c: Paint, x: number, y: number, z: number, r: number, h: number, top = r, rx = 0, rz = 0, sides = 16) {
    const g = new T.CylinderGeometry(top, r, h, sides).rotateX(rx).rotateZ(rz);
    this.shape(g, c, x, y, z);
  }

  ring(c: Paint, x: number, y: number, z: number, r: number, thickness: number, rx = 0) {
    this.shape(new T.TorusGeometry(r, thickness, 6, 24).rotateX(rx), c, x, y, z);
  }

  crown(c: Paint, x: number, y: number, z: number, w: number, h: number, d: number) {
    this.shape(new T.DodecahedronGeometry(1).rotateY(x).rotateZ(z).scale(w, h, d), c, x, y, z);
  }

  sign(str: string, fg: string, bg: string, x: number, y: number, z: number, w: number, h: number, flat = false) {
    const canvas = document.createElement("canvas");
    canvas.height = 128;
    canvas.width = Math.round((128 * w) / h);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.font = "bold 111px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = fg;
    ctx.fillText(str, canvas.width / 2, 70, canvas.width * 0.91);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }));
    mesh.position.set(x, y, z);
    if (flat) mesh.rotation.x = -Math.PI / 2;
    this.group.add(mesh);
    return mesh;
  }

  finish() {
    // All painted geometry in this batch shares a draw call, including its shadow pass.
    if (this.solids.length) {
      const mesh = new T.Mesh(
        mergeGeometries(this.solids),
        new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
      );
      mesh.castShadow = mesh.receiveShadow = true;
      this.group.add(mesh);
      this.solids = [];
    }
    return this.group;
  }
}

export function dispose(group: T.Group) {
  group.removeFromParent();
  group.traverse((mesh) => {
    if (mesh instanceof T.Mesh) {
      mesh.geometry.dispose();
      mesh.material.map?.dispose();
      mesh.material.dispose();
    }
  });
}
