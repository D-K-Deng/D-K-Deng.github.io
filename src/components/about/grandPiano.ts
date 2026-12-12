import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Model, type Point } from "./miniatureCasting";
import { nextFrame } from "./nextFrame";

const ivory = 0xfffaf0;
const gold = 0xe6b465;
const paleGold = 0xffdb8b;
const bronze = 0x95612e;
const ebony = 0x151721;
const keyWidth = 5.56 / 52;
const sharpWidth = 0.061;
const lidAngle = Math.PI * 0.26;

function block(model: Model, size: Point, at: Point, color: number, radius = 0.025) {
  model.solid(new RoundedBoxGeometry(...size, 1, radius), color, at);
}

function bevel(shape: T.Shape, thickness: number, radius: number) {
  return new T.ExtrudeGeometry(shape, {
    depth: thickness - 2 * radius,
    bevelThickness: radius,
    bevelSize: radius,
    bevelSegments: 3,
    curveSegments: 20,
  }).translate(0, 0, radius);
}

// The bed, meadow and raised lid share the same curved case outline.
export function pianoOutline(inset = 0) {
  const edge = 2.97 - inset;
  const front = -1.59 + inset;
  const shape = new T.Shape();
  shape.moveTo(-edge, front + 0.075);
  shape.lineTo(-edge, 2.12);
  shape.bezierCurveTo(-edge, 3.04 - inset, -2.48, 3.47 - inset, -1.48, 3.47 - inset);
  shape.bezierCurveTo(0.86, 3.47 - inset, 0.64 - inset, 1.39 - inset, 2.01 - inset, 1.04 - inset);
  shape.bezierCurveTo(2.76 - inset, 0.85 - inset, edge, 0.68 - inset, edge, 0.24);
  shape.lineTo(edge, front + 0.075);
  shape.quadraticCurveTo(edge, front, edge - 0.075, front);
  shape.lineTo(-edge + 0.075, front);
  shape.quadraticCurveTo(-edge, front, -edge, front + 0.075);
  return shape;
}

function rim(inset: number, width: number) {
  const shape = pianoOutline(inset);
  shape.holes.push(pianoOutline(inset + width));
  return shape;
}

function slab(
  model: Model,
  shape: T.Shape,
  y: number,
  height: number,
  color: number,
  radius = 0.01,
) {
  model.solid(bevel(shape, height, radius).rotateX(-Math.PI / 2), color, [0, y, 0]);
}

function fallboardMark(shell: Model, brass: Model) {
  // Trace the site's favicon in its original 240 × 237 proportions, with Y up.
  const frame = new T.Shape();
  frame.moveTo(74, 1);
  frame.lineTo(166, 1);
  frame.bezierCurveTo(205, 1, 237, 33, 237, 72);
  frame.lineTo(237, 165);
  frame.bezierCurveTo(237, 204, 205, 236, 166, 236);
  frame.lineTo(74, 236);
  frame.bezierCurveTo(35, 236, 3, 204, 3, 165);
  frame.lineTo(3, 72);
  frame.bezierCurveTo(3, 33, 35, 1, 74, 1);

  const letter = new T.Path();
  letter.moveTo(42, 181);
  letter.quadraticCurveTo(42, 201, 62, 201);
  letter.lineTo(74, 201);
  letter.bezierCurveTo(154, 219, 197, 188, 198, 125);
  letter.bezierCurveTo(196, 56, 148, 22, 59, 32);
  letter.quadraticCurveTo(49, 33, 49, 44);
  letter.lineTo(42, 181);
  frame.holes.push(letter);

  const counter = new T.Shape();
  counter.moveTo(93, 154);
  counter.quadraticCurveTo(93, 164, 104, 163);
  counter.bezierCurveTo(154, 165, 162, 86, 105, 77);
  counter.quadraticCurveTo(96, 76, 96, 84);
  counter.lineTo(93, 154);

  // A fine gold lip catches the light around the charcoal enamel.
  const scale = 0.00084;
  for (const shape of [frame, counter]) {
    const base = bevel(shape, 10, 3).scale(scale, scale, scale);
    const enamel = bevel(shape, 5, 1).scale(scale, scale, scale);
    brass.solid(base, gold, [-120 * scale, 0.1, 1.617]);
    shell.solid(enamel, 0x302f30, [-120 * scale, 0.1, 1.625]);
  }
}

function casework(shell: Model, brass: Model) {
  slab(shell, pianoOutline(), -0.66, 0.93, ivory, 0.023);
  slab(shell, rim(0, 0.18), -0.685, 1.095, ivory, 0.028);
  slab(brass, rim(-0.029, 0.03), -0.59, 0.026, gold, 0.004);
  slab(brass, rim(0.022, 0.076), 0.41, 0.009, paleGold, 0.003);
  slab(brass, rim(0.155, 0.04), 0.055, 0.32, gold, 0.009);
  block(shell, [5.98, 0.44, 1.47], [0, -0.455, 2.06], ivory, 0.054);
  block(shell, [5.6, 0.063, 1.19], [0, -0.204, 2.17], ebony);
  block(shell, [5.65, 0.065, 0.042], [0, 0.035, 1.632], 0xa9323d, 0.005);
  block(shell, [5.77, 0.22, 0.067], [0, -0.205, 2.765], ivory);
  block(brass, [5.97, 0.025, 0.016], [0, -0.49, 2.795], gold);
  block(brass, [5.75, 0.022, 0.024], [0, 0.334, 1.623], paleGold);

  // Scrolled cheeks step down from the high rim to the key slip.
  const cheek = new T.Shape();
  cheek.moveTo(1.53, -0.58);
  cheek.lineTo(1.53, 0.384);
  cheek.bezierCurveTo(1.95, 0.384, 1.85, 0.107, 2.25, 0.107);
  cheek.lineTo(2.71, 0.107);
  cheek.quadraticCurveTo(2.77, 0.107, 2.77, 0.04);
  cheek.lineTo(2.77, -0.58);
  cheek.closePath();
  for (const side of [-1, 1]) {
    shell.solid(bevel(cheek, 0.197, 0.023).rotateY(-Math.PI / 2), ivory, [
      side * 2.894 + 0.0985,
      0,
      0,
    ]);
    block(brass, [0.2, 0.025, 1.22], [side * 2.895, -0.49, 2.18], gold);
  }

  fallboardMark(shell, brass);
}

function raisedLid(shell: Model, brass: Model) {
  const lid = new Model(),
    trim = new Model();
  slab(lid, pianoOutline(), 0, 0.125, ivory, 0.024);
  slab(trim, rim(-0.024, 0.041), 0.032, 0.023, gold, 0.003);
  slab(trim, rim(0.119, 0.033), -0.005, 0.009, gold, 0.003);
  for (const z of [1.1, -0.63, -2.21]) {
    brass.rod([-2.984, 0.443, z - 0.13], [-2.984, 0.443, z + 0.13], 0.05, gold, 16);
    block(brass, [0.043, 0.15, 0.245], [-3.001, 0.357, z], gold);
  }
  const foot: Point = [2.91, 0.405, 1.26];
  const top: Point = [-3 + 5.72 * Math.cos(lidAngle), 0.45 + 5.72 * Math.sin(lidAngle), 1.26];
  shell.rod(foot, top, 0.044, ivory, 18);
  brass.post(0.08, 0.085, 0.09, foot, gold);
  block(trim, [0.19, 0.077, 0.22], [2.72, -0.029, 1.26], gold);
  return [
    lid.finish(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.23 })),
    trim.finish(
      new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.7 }),
    ),
  ].map((mesh) => {
    mesh.geometry.translate(3, 0, 0).rotateZ(lidAngle).translate(-3, 0.45, 0);
    return mesh;
  });
}

function undercarriage(shell: Model, brass: Model) {
  for (const [x, z] of [
    [-2.66, 1.96],
    [2.66, 1.96],
    [-1.54, -2.97],
  ]) {
    block(shell, [0.51, 0.21, 0.5], [x, -0.73, z], ivory, 0.05);
    block(brass, [0.415, 0.045, 0.415], [x, -0.842, z], gold);
    const leg = new RoundedBoxGeometry(0.365, 1.8, 0.365, 2, 0.035);
    const positions = leg.getAttribute("position");
    for (let i = 0; i < positions.count; i++) {
      const taper = 0.76 + positions.getY(i) * 0.26;
      positions.setXYZ(i, positions.getX(i) * taper, positions.getY(i), positions.getZ(i) * taper);
    }
    leg.computeVertexNormals();
    shell.solid(leg, ivory, [x, -1.73, z]);
    block(brass, [0.209, 0.127, 0.209], [x, -2.59, z], gold);
    brass.post(0.065, 0.065, 0.135, [x, -2.706, z], bronze);
    brass.post(0.112, 0.087, 0.074, [x, -2.748, z], paleGold);
    block(brass, [0.05, 0.165, 0.096], [x, -2.82, z], gold);
    for (const side of [-1, 1]) {
      brass.rod([x + side * 0.028, -2.899, z], [x + side * 0.086, -2.899, z], 0.121, gold, 24);
      brass.rod([x + side * 0.086, -2.899, z], [x + side * 0.092, -2.899, z], 0.07, bronze, 24);
      brass.rod([x + side * 0.092, -2.899, z], [x + side * 0.1, -2.899, z], 0.029, paleGold, 12);
    }
  }
  block(shell, [0.99, 0.164, 0.42], [0, -0.726, 1.71], ivory);
  for (const side of [-1, 1]) {
    const x = side * 0.355;
    block(shell, [0.124, 1.79, 0.164], [x, -1.68, 1.71], ivory);
    for (const y of [-0.87, -2.463]) block(brass, [0.141, 0.052, 0.179], [x, y, 1.71], gold);
    brass.rod([x, -2.5, 1.64], [x * 1.6, -0.66, 0.38], 0.025, bronze);
  }
  block(shell, [0.95, 0.263, 0.43], [0, -2.662, 1.71], ivory, 0.057);
  block(brass, [0.921, 0.029, 0.408], [0, -2.792, 1.71], gold);
  for (const x of [-0.196, 0, 0.196]) {
    brass.post(0.018, 0.018, 1.77, [x, -1.665, 1.71], gold);
    brass.rod([x, -2.672, 1.88], [x, -2.734, 2.19], 0.043, bronze, 12);
    brass.solid(
      new T.SphereGeometry(1, 18, 10).scale(0.084, 0.036, 0.197),
      paleGold,
      [x, -2.724, 2.197],
      [0.06, 0, 0],
    );
  }
}

// Shift the accidentals towards the edges of each two- or three-key group
// to give the narrow backs of the naturals comparable widths.
const offsets = new Map([
  [1, -0.01],
  [3, 0.01],
  [6, -0.014],
  [8, 0],
  [10, 0.014],
]);

function natural(midi: number) {
  const half = keyWidth / 2 - 0.005;
  const notch = sharpWidth / 2 + 0.005;
  const previous = offsets.get((midi - 1) % 12);
  const next = offsets.get((midi + 1) % 12);
  const left = previous === undefined || midi === 21 ? -half : -half + notch + previous;
  const right = next === undefined || midi === 108 ? half : half - notch + next;
  const shape = new T.Shape();
  shape.moveTo(left, 0);
  shape.lineTo(right, 0);
  shape.lineTo(right, -0.654);
  if (right < half) shape.lineTo(half, -0.654);
  shape.lineTo(half, -1.066);
  shape.lineTo(-half, -1.066);
  shape.lineTo(-half, -0.654);
  if (left > -half) shape.lineTo(left, -0.654);
  shape.closePath();
  const key = bevel(shape, 0.131, 0.0026)
    .rotateX(-Math.PI / 2)
    .translate(0, -0.131, 0);
  // Darken the recessed side walls. The fine seams stay visible even when
  // the shadow map is too coarse to resolve one gap between white keys.
  const normal = key.getAttribute("normal");
  const tones = new Float32Array(normal.count * 3);
  for (let i = 0; i < normal.count; i++) {
    const z = key.attributes.position.getZ(i);
    const brightness =
      (1 - Math.abs(normal.getX(i)) * 0.89) * (0.69 + 0.31 * T.MathUtils.smoothstep(z, 0, 0.76));
    tones.fill(brightness, i * 3, i * 3 + 3);
  }
  key.setAttribute("color", new T.BufferAttribute(tones, 3));
  return key;
}

// The light runs down the length of the lever, strongest just behind its lip.
// All keys with the same cut share geometry, shading and a single draw.
function keyFinish(accidental: boolean) {
  const material = new T.MeshStandardMaterial({
    color: accidental ? ebony : 0xfffdf5,
    vertexColors: !accidental,
    roughness: accidental ? 0.31 : 0.27,
    emissive: accidental ? 0xff9a21 : 0x00ae94,
  });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      `
      attribute float pressure;
      varying vec2 vHammer;
    ` +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vHammer = vec2(pressure, position.z * ${accidental ? "1.58" : "0.94"});`,
      );
    shader.fragmentShader =
      "varying vec2 vHammer;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float amount = vHammer.x;
        float end = smoothstep(.14, .95, vHammer.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, emissive, amount * (.94 - .17 * end));
        totalEmissiveRadiance *= amount * (.24 + .58 * end);`,
      );
  };
  return material;
}

export async function createGrandPiano() {
  const group = new T.Group();
  const shell = new Model(),
    brass = new Model();
  casework(shell, brass);
  await nextFrame();
  undercarriage(shell, brass);
  await nextFrame();
  group.add(...raisedLid(shell, brass));
  group.add(
    shell.finish(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.29 })),
    brass.finish(
      new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.7, roughness: 0.26 }),
    ),
  );
  await nextFrame();
  const sharp = new RoundedBoxGeometry(sharpWidth, 0.211, 0.634, 2, 0.008).translate(
    0,
    -0.033,
    0.317,
  );
  const edge = sharp.attributes.position;
  for (let i = 0; i < edge.count; i++) {
    const slope = T.MathUtils.smoothstep(edge.getY(i), -0.016, 0.071);
    edge.setX(i, edge.getX(i) * (1 - slope * 0.12));
    edge.setZ(i, edge.getZ(i) * (1 - slope * 0.044));
  }
  sharp.computeVertexNormals();
  const keys: { x: number; accidental: boolean }[] = [];
  const patterns = new Map<number, number[]>();
  let boundary = -2.78;
  for (let midi = 21; midi <= 108; midi++) {
    const offset = offsets.get(midi % 12);
    const accidental = offset !== undefined;
    const cut = accidental ? -1 : midi === 21 || midi === 108 ? midi : midi % 12;
    if (!patterns.has(cut)) patterns.set(cut, []);
    patterns.get(cut)!.push(keys.length);
    keys.push({ x: boundary + (offset ?? keyWidth / 2), accidental });
    if (!accidental) boundary += keyWidth;
  }
  const white = keyFinish(false),
    black = keyFinish(true);
  const pivot = new T.Matrix4();
  const batches = Array.from(patterns, ([cut, indices]) => {
    const accidental = cut === -1;
    const geometry = accidental ? sharp : natural(indices[0] + 21);
    const pressure = new T.InstancedBufferAttribute(new Float32Array(indices.length), 1);
    pressure.setUsage(T.DynamicDrawUsage);
    geometry.setAttribute("pressure", pressure);
    const mesh = new T.InstancedMesh(geometry, accidental ? black : white, indices.length);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.userData.keys = indices;
    indices.forEach((index, i) =>
      mesh.setMatrixAt(i, pivot.makeTranslation(keys[index].x, 0, 1.643)),
    );
    group.add(mesh);
    return { mesh, pressure, indices, travel: accidental ? 0.084 : 0.056 };
  });
  for (const mesh of group.children) mesh.castShadow = mesh.receiveShadow = true;

  // Local origins are the rear pivots. Black keys have a shorter lever.
  const last = new Float32Array(88);
  function update(levels: Float32Array) {
    for (const { mesh, pressure, indices, travel } of batches) {
      let changed = false;
      for (let i = 0; i < indices.length; i++) {
        const index = indices[i];
        const level = levels[index] < 0.001 ? 0 : levels[index];
        if (last[index] === level) continue;
        last[index] = level;
        changed = true;
        pivot.makeRotationX(level * travel).setPosition(keys[index].x, 0, 1.643);
        mesh.setMatrixAt(i, pivot);
        pressure.setX(i, 1 - (1 - level) ** 3);
      }
      if (changed) mesh.instanceMatrix.needsUpdate = pressure.needsUpdate = true;
    }
  }
  return { group, keys, update };
}
