import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { trainingTraces } from "./trainingTraces";

const xStart = -0.97,
  traceWidth = 2.39;
const colors = [0x276b95, 0xb66c36, 0xa84443];

function printedScale(
  label: string,
  color: number,
  bottom: boolean,
  labelFamily: string,
) {
  const page = document.createElement("canvas");
  page.width = 1536;
  page.height = 310;
  const ink = page.getContext("2d")!;
  ink.fillStyle = "#fbfaf6";
  ink.fillRect(0, 0, page.width, page.height);
  const x = (v: number) => ((v + 1.65) / 3.3) * page.width;
  ink.lineWidth = 2;
  for (let i = 0; i <= 10; i++) {
    const at = x(xStart + (traceWidth * i) / 10);
    ink.strokeStyle = i % 5 ? "#e4e4dc" : "#bbc2ba";
    ink.beginPath();
    ink.moveTo(at, 46);
    ink.lineTo(at, 260);
    ink.stroke();
  }
  ink.strokeStyle = "#d6d9d0";
  for (const y of [59, 148, 237]) {
    ink.beginPath();
    ink.moveTo(x(xStart), y);
    ink.lineTo(x(xStart + traceWidth), y);
    ink.stroke();
  }
  ink.font = `500 43px ${labelFamily}`;
  ink.fillStyle = "#2d3434";
  ink.fillText(label, 36, 92);
  ink.fillStyle = "#" + color.toString(16).padStart(6, "0");
  ink.fillRect(37, 119, 86, 8);
  if (bottom) {
    ink.font = "26px Consolas, monospace";
    ink.fillStyle = "#454c48";
    for (const [pos, word] of [
      [0, "01"],
      [0.5, "50"],
      [1, "100"],
    ] as const)
      ink.fillText(word, x(xStart + pos * traceWidth) - 12, 293);
  }
  const map = new T.CanvasTexture(page);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function createTrainingModel(zh: boolean, labelFamily: string) {
  const group = new T.Group();
  const nickel = new T.MeshStandardMaterial({
    color: 0xa3a6a0,
    metalness: 0.82,
    roughness: 0.32,
  });
  const frame = new T.MeshStandardMaterial({
    color: 0x535d5b,
    metalness: 0.68,
    roughness: 0.36,
  });
  const pins = new T.MeshStandardMaterial({
    color: 0xb9a17c,
    metalness: 0.76,
    roughness: 0.35,
  });
  const labels = zh
    ? ["正确率", "奖励", "损失"]
    : ["Correctness", "Reward", "Loss"];
  const holders: T.Group[] = [];
  const needles: T.Mesh[] = [];
  const badges: T.Mesh[] = [];
  const spacers: T.Mesh[][] = [];
  const spineZ = -0.72;
  // Only the step number is a measurement here. Plot heights are traced
  // from the source chart, so the read head doesn't invent metric values.
  const counter = document.createElement("canvas");
  counter.width = 256;
  counter.height = 80;
  const ctx = counter.getContext("2d")!;
  ctx.font = "bold 44px Consolas, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const digits = new T.CanvasTexture(counter);
  digits.colorSpace = T.SRGBColorSpace;
  digits.minFilter = T.LinearFilter;
  digits.generateMipmaps = false;
  const readout = new T.Mesh(
    new T.PlaneGeometry(0.5, 0.156),
    new T.MeshBasicMaterial({ map: digits, toneMapped: false }),
  );
  readout.position.set(-1.322, -0.114, 0.062);
  let step = 0;
  const head = { value: 0 };
  for (const x of [-1.46, 1.46]) {
    const post = new T.Mesh(
      new T.CylinderGeometry(0.024, 0.024, 2.12, 18),
      nickel,
    );
    post.position.set(x, 0, spineZ);
    group.add(post);
  }
  const polished = new T.CylinderGeometry(0.043, 0.043, 0.026, 28).rotateX(
    Math.PI / 2,
  );
  const yAt = (sample: number) => -0.2 + (0.42 * sample) / 1000;
  for (let k = 0; k < trainingTraces.length; k++) {
    const layer = new T.Group();
    const metal = new T.Mesh(
      new RoundedBoxGeometry(3.42, 0.76, 0.105, 4, 0.046),
      nickel,
    );
    layer.add(metal);
    const paper = new T.MeshStandardMaterial({
      map: printedScale(labels[k], colors[k], k === 2, labelFamily),
      roughness: 0.67,
    });
    paper.onBeforeCompile = (shader) => {
      shader.uniforms.head = head;
      shader.uniforms.traceColor = { value: new T.Color(colors[k]) };
      shader.fragmentShader =
        "uniform float head; uniform vec3 traceColor;\n" +
        shader.fragmentShader.replace(
          "#include <map_fragment>",
          `#include <map_fragment>
        vec2 p = (vMapUv - .5) * vec2(3.3,.664);
        float grid = step(-.97,p.x) * step(abs(p.y),.238);
        float behind = 1. - smoothstep(head-.02, head+.005, p.x);
        float band = .048 + .13 * exp(-16. * abs(p.x-head));
        diffuseColor.rgb = mix(diffuseColor.rgb,traceColor,grid*behind*band);`,
        );
    };
    const scale = new T.Mesh(new T.PlaneGeometry(3.3, 0.664), paper);
    scale.position.z = 0.055;
    layer.add(scale);
    if (k === 0) layer.add(readout);
    for (const side of [-1, 1]) {
      const rivet = new T.Mesh(polished, pins);
      rivet.scale.setScalar(0.47);
      rivet.position.set(side * 1.65, -0.295, 0.065);
      layer.add(rivet);
    }
    const samples = trainingTraces[k];
    // The small rods meet at the measured samples, retaining the sharp peaks in the plot.
    const ink = new T.MeshStandardMaterial({
      color: colors[k],
      roughness: 0.43,
      metalness: 0.19,
    });
    const rods = new T.InstancedMesh(
      new T.CylinderGeometry(0.011, 0.011, 1, 8),
      ink,
      samples.length - 1,
    );
    const marks = new T.InstancedMesh(
      new T.SphereGeometry(0.014, 8, 6),
      ink,
      samples.length,
    );
    const dummy = new T.Object3D(),
      up = new T.Vector3(0, 1, 0);
    const points = samples.map(
      (value, i) =>
        new T.Vector3(
          xStart + (traceWidth * i) / (samples.length - 1),
          yAt(value),
          0.079,
        ),
    );
    points.forEach((p, i) => {
      dummy.position.copy(p);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      marks.setMatrixAt(i, dummy.matrix);
      if (i === points.length - 1) return;
      const delta = new T.Vector3().subVectors(points[i + 1], p);
      dummy.position.addScaledVector(delta, 0.5);
      dummy.scale.y = delta.length();
      dummy.quaternion.setFromUnitVectors(up, delta.normalize());
      dummy.updateMatrix();
      rods.setMatrixAt(i, dummy.matrix);
    });
    layer.add(rods, marks);
    const needle = new T.Mesh(new T.BoxGeometry(0.009, 0.51, 0.014), frame);
    needle.position.z = 0.088;
    const badge = new T.Mesh(new T.SphereGeometry(0.041, 16, 10), ink);
    layer.add(needle, badge);
    needles.push(needle);
    badges.push(badge);
    const brackets = [-1.46, 1.46].map((x) => {
      const bracket = new T.Mesh(
        new T.CylinderGeometry(0.032, 0.032, 1, 16).rotateX(Math.PI / 2),
        frame,
      );
      bracket.position.x = x;
      group.add(bracket);
      return bracket;
    });
    spacers.push(brackets);
    group.add(layer);
    holders.push(layer);
  }
  let focus = 0;
  let yaw = 0;
  function readTrace(cursor: number) {
    const n = Math.min(98, Math.floor(cursor)),
      f = cursor - n;
    const x = xStart + (traceWidth * cursor) / 99;
    head.value = x;
    if (Math.round(cursor) + 1 !== step) {
      step = Math.round(cursor) + 1;
      ctx.fillStyle = "#263435";
      ctx.fillRect(0, 0, 256, 80);
      ctx.fillStyle = "#b0f2db";
      ctx.fillText(
        zh ? `第 ${step} 步` : `STEP ${String(step).padStart(3, "0")}`,
        128,
        42,
      );
      digits.needsUpdate = true;
    }
    for (let i = 0; i < needles.length; i++) {
      needles[i].position.x = x;
      badges[i].position.set(
        x,
        yAt(
          T.MathUtils.lerp(trainingTraces[i][n], trainingTraces[i][n + 1], f),
        ),
        0.103,
      );
    }
  }
  function pose(p: number) {
    focus = T.MathUtils.clamp(p, 0, 1);
    const open = T.MathUtils.smootherstep(p, 0, 0.72);
    yaw = -0.37 + 0.15 * open;
    holders.forEach((layer, i) => {
      layer.position.set(
        (1 - i) * (0.026 + 0.035 * open),
        (1 - i) * (0.71 + 0.12 * open),
        (i - 1) * (0.14 + 0.32 * open),
      );
      for (const bracket of spacers[i]) {
        const backZ = layer.position.z - 0.05;
        bracket.position.y = layer.position.y;
        bracket.position.z = (spineZ + backZ) / 2;
        bracket.scale.z = backZ - spineZ;
      }
    });
    group.rotation.set(-0.025, yaw, -0.032, "YXZ");
  }
  function animate(seconds: number, pointerX: number, pointerY: number) {
    // One read head crosses all three plots at the same training step. The
    // visitor can slide the reading point without changing the measured data.
    const position = focus + seconds * 0.075 + 0.2 * pointerX;
    const sweep = 1 - Math.abs(T.MathUtils.euclideanModulo(position, 2) - 1);
    readTrace(99 * sweep);
    group.rotation.set(
      -0.025 - pointerY * 0.057,
      yaw + pointerX * 0.105 + Math.sin(seconds * 0.42) * 0.027,
      -0.032,
      "YXZ",
    );
  }
  pose(0);
  readTrace(0);
  return { group, pose, animate };
}
