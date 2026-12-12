import * as T from "three";
import { Model } from "./miniatureCasting";

const gilt = 0xd6ac64,
  petrol = 0x195957,
  enamel = 0xfff5dd;
const tau = 2 * Math.PI;

// Local +Z points along the great circle. Cast the whole miniature in one piece.
export function makeAirliner() {
  const cast = new Model();
  const hull = new T.LatheGeometry(
    [
      [0, -0.153],
      [0.008, -0.134],
      [0.019, -0.073],
      [0.021, 0.058],
      [0.02, 0.09],
      [0.016, 0.108],
      [0.009, 0.12],
      [0, 0.124],
    ].map(([x, z]) => new T.Vector2(x, z)),
    16,
  ).rotateX(Math.PI / 2);
  cast.solid(hull, enamel, [0, 0, 0]);
  cast.solid(
    new T.SphereGeometry(1, 12, 7).scale(0.015, 0.006, 0.012),
    0x163f46,
    [0, 0.014, 0.094],
  );
  function panel(points: number[][], depth: number) {
    const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
    return new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  }
  for (const side of [-1, 1]) {
    const foil = (points: number[][]) =>
      panel(
        points.map(([x, z]) => [side * x, -z]),
        0.008,
      ).rotateX(-Math.PI / 2);
    cast.solid(
      foil([
        [0.007, 0.051],
        [0.13, -0.035],
        [0.136, -0.054],
        [0.044, -0.023],
        [0.009, -0.023],
      ]),
      petrol,
      [0, -0.005, 0],
    );
    cast.solid(
      foil([
        [0.016, 0.051],
        [0.13, -0.035],
        [0.13, -0.042],
        [0.016, 0.034],
      ]),
      gilt,
      [0, -0.004, 0],
    );
    cast.solid(
      foil([
        [0.003, -0.083],
        [0.053, -0.125],
        [0.055, -0.138],
        [0.006, -0.123],
      ]),
      gilt,
      [0, 0.003, 0],
    );
    cast.rod([side * 0.055, -0.012, -0.019], [side * 0.055, -0.012, 0.028], 0.011, gilt, 10);
    cast.rod([side * 0.055, -0.012, 0.028], [side * 0.055, -0.012, 0.03], 0.008, petrol, 10);
    cast.box([0.005, 0.016, 0.018], [side * 0.13, 0.004, -0.045], gilt, [0, 0, -side * 0.42]);
  }
  const fin = panel(
    [
      [0.082, 0.009],
      [0.127, 0.06],
      [0.144, 0.06],
      [0.134, 0.002],
    ],
    0.007,
  );
  cast.solid(fin.rotateY(Math.PI / 2), petrol, [-0.0035, 0, 0]);
  return cast.finish(
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.28,
      metalness: 0.4,
      side: T.DoubleSide,
    }),
  );
}

// The dial is a single printed surface. Only the balanced needle turns.
export function makeCompass() {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 512;
  const ctx = tile.getContext("2d")!;
  ctx.translate(256, 256);
  const field = ctx.createRadialGradient(-34, -58, 10, 0, 0, 252);
  field.addColorStop(0, "#447772");
  field.addColorStop(0.84, "#215251");
  field.addColorStop(1, "#0b2e30");
  ctx.fillStyle = field;
  ctx.fillRect(-256, -256, 512, 512);
  for (const r of [253, 246, 204, 160, 84]) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, tau);
    ctx.lineWidth = r === 253 ? 6 : 1.5;
    ctx.strokeStyle = r > 160 ? "#f0cb87" : "#96aca0";
    ctx.stroke();
  }
  for (let i = 0; i < 120; i++) {
    ctx.fillStyle = i % 5 ? "#d8d1b7" : "#ffd88b";
    ctx.fillRect(i % 5 ? -1 : -2, -240, i % 5 ? 2 : 4, i % 5 ? 13 : 30);
    ctx.rotate(tau / 120);
  }
  for (let i = 0; i < 8; i++) {
    for (const s of [-1, 1]) {
      ctx.fillStyle = s > 0 ? "#e1c37a" : "#fdf0c9";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(30 * s, -49);
      ctx.lineTo(0, i % 2 ? -128 : -191);
      ctx.fill();
    }
    ctx.rotate(tau / 8);
  }
  const map = new T.CanvasTexture(tile);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const dial = new T.Mesh(
    new T.CircleGeometry(0.587, 80).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({ map, metalness: 0.25, roughness: 0.4 }),
  );
  dial.position.y = 0.096;
  dial.scale.z = 0.65;
  const needle = new Model();
  for (const sign of [-1, 1]) {
    const arrow = new T.ConeGeometry(0.071, 0.47, 4).rotateX((sign * Math.PI) / 2);
    needle.solid(arrow.scale(1, 0.23, 1), sign < 0 ? 0xce4e31 : enamel, [0, 0.026, 0.235 * sign]);
  }
  needle.post(0.052, 0.063, 0.035, [0, 0.041, 0], gilt, 24);
  needle.post(0.027, 0.029, 0.014, [0, 0.06, 0], petrol, 20);
  const pointer = needle.finish(
    new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.5, roughness: 0.27 }),
  );
  dial.add(pointer);
  return { dial, pointer };
}
