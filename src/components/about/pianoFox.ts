import * as T from "three";
import { Model, type Point } from "./miniatureCasting";

const ginger = 0xf68b39;
const cream = 0xfff4de;
const ink = 0x38272a;
const coral = 0xff8578;

function oval(model: Model, color: number, center: Point, radii: Point, tilt = 0) {
  model.solid(new T.SphereGeometry(1, 14, 10).scale(...radii), color, center, [0, 0, tilt]);
}

function stroke(model: Model, points: Point[], width: number, color: number) {
  const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
  model.solid(new T.TubeGeometry(curve, 12, width, 8), color, [0, 0, 0]);
  for (const end of [points[0], points[points.length - 1]])
    oval(model, color, end, [width, width, width]);
}

// A closed stack of rings. Shaping each ring around the colour boundary
// makes the cream fur part of the sculpt, including on the back of the tail.
function coat(
  surface: (angle: number, t: number) => Point,
  lower: number,
  upper = lower,
  sides = 48,
  rows = 32,
) {
  const points: number[] = [],
    indices: number[] = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i < sides; i++) {
      points.push(...surface((i * Math.PI * 2) / sides, j / rows));
      if (j === rows) continue;
      const a = j * sides + i,
        b = j * sides + ((i + 1) % sides);
      indices.push(a, b, a + sides, b, b + sides, a + sides);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const smooth = geometry.toNonIndexed();
  const colors = new Float32Array(indices.length * 3);
  const bottom = new T.Color(lower),
    top = new T.Color(upper);
  for (let i = 0; i < indices.length; i++)
    (i < indices.length / 2 ? bottom : top).toArray(colors, i * 3);
  smooth.setAttribute("color", new T.BufferAttribute(colors, 3));
  return smooth;
}

function snout(x: number, y: number) {
  return 0.052 * Math.exp(-((x / 0.13) ** 2 + ((y + 0.04) / 0.12) ** 2));
}

function muzzleDepth(x: number, y: number) {
  const latitude = Math.sqrt(1 - (y / 0.244) ** 2);
  const front = Math.sqrt(1 - (x / ((0.302 - 0.17 * y) * latitude)) ** 2);
  return front * latitude * (0.245 + snout(x, y) * front);
}

function face() {
  return coat(
    (angle, t) => {
      const side = Math.sin(angle),
        front = Math.cos(angle);
      const bib = 0.012 - 0.088 * Math.abs(side) + 0.14 * Math.min(front, 0);
      const latitude = (t - 0.5) * Math.PI + Math.asin(bib / 0.244) * Math.sin(Math.PI * t);
      const y = 0.244 * Math.sin(latitude);
      const cheek = 0.086 * Math.exp(-(((y + 0.069) / 0.05) ** 2)) * side ** 8;
      const x = side * Math.cos(latitude) * (0.302 - 0.17 * y + cheek);
      return [x, y, front * Math.cos(latitude) * (0.245 + snout(x, y) * Math.max(0, front))];
    },
    cream,
    ginger,
    72,
    48,
  );
}

function expression() {
  const details = new Model();
  const onFace = (x: number, y: number): Point => [x, y, muzzleDepth(x, y) + 0.004];
  for (const side of [-1, 1]) {
    stroke(
      details,
      [onFace(side * 0.146, 0.044), onFace(side * 0.086, 0.015), onFace(side * 0.146, -0.014)],
      0.013,
      ink,
    );
    for (const dx of [0, 0.023]) {
      oval(details, coral, onFace(side * (0.16 + dx), -0.066), [0.007, 0.017, 0.007], -0.44);
    }
  }
  oval(details, ink, [0, 0.001, 0.293], [0.028, 0.019, 0.016]);
  oval(details, 0xffd7bf, [-0.009, 0.008, 0.307], [0.006, 0.003, 0.002]);
  // Wrap the smile around the muzzle so it also reads in profile.
  function smile(y: number, width: number, height: number, relief: number, color: number) {
    const shape = new T.SphereGeometry(1, 24, 16);
    const p = shape.getAttribute("position");
    for (let i = 0; i < p.count; i++) {
      const x = width * p.getX(i) * (1 + 0.22 * p.getY(i));
      const h = y + height * p.getY(i);
      p.setXYZ(i, x, h, muzzleDepth(x, h) + relief + 0.006 * p.getZ(i));
    }
    shape.computeVertexNormals();
    details.solid(shape, color, [0, 0, 0]);
  }
  smile(-0.063, 0.049, 0.057, 0.002, ink);
  smile(-0.069, 0.036, 0.04, 0.008, 0xff8490);
  for (const side of [-1, 1]) {
    stroke(
      details,
      [onFace(0, -0.016), onFace(side * 0.029, -0.026), onFace(side * 0.053, -0.015)],
      0.007,
      ink,
    );
  }
  return details;
}

function ear(side: number) {
  const ear = new Model();
  // The pink inset follows the thickness of the orange ear.
  function pinna(inner: boolean) {
    return coat(
      (angle, t) => {
        const width = Math.pow(Math.sin(Math.PI * t), 0.55) * (1.36 - t);
        const x = side * t * 0.079 + Math.sin(angle) * width * (inner ? 0.081 : 0.122);
        const y = inner ? 0.029 + t * 0.218 : t * 0.309;
        const z = inner
          ? 0.061 + 0.012 * t + Math.cos(angle) * width * 0.034
          : 0.042 * t + Math.cos(angle) * width * 0.076;
        return [x, y, z];
      },
      ginger,
      ginger,
      24,
      18,
    );
  }
  ear.solid(pinna(false), ginger, [0, 0, 0]);
  ear.solid(pinna(true), 0xffb7a0, [0, 0, 0]);
  oval(ear, cream, [side * 0.022, 0.078, 0.087], [0.048, 0.036, 0.013]);
  return ear;
}

function brush() {
  const spine = new T.CubicBezierCurve3(
    new T.Vector3(0, 0, 0),
    new T.Vector3(-0.38, -0.16, -0.21),
    new T.Vector3(-0.47, 0.3, -0.11),
    new T.Vector3(-0.71, 0.32, 0.02),
  );
  return coat(
    (angle, t) => {
      const edge = 0.65 + 0.056 * Math.cos(6 * angle) + 0.014 * Math.sin(3 * angle);
      const u = t < 0.5 ? 2 * t * edge : edge + (2 * t - 1) * (1 - edge);
      const p = spine.getPoint(u),
        tangent = spine.getTangent(u);
      const radius = Math.sin(Math.PI * u) ** 0.7 * (0.136 + u * 0.13);
      const radial = Math.sin(angle) * radius;
      return [
        p.x + tangent.y * radial,
        p.y - tangent.x * radial,
        p.z + Math.cos(angle) * radius * 0.83,
      ];
    },
    ginger,
    cream,
    48,
    36,
  );
}

export function createFox() {
  const group = new T.Group();
  const fur = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.67 });
  const torso = new Model();
  oval(torso, ginger, [0, 0, 0], [0.202, 0.19, 0.325]);
  oval(torso, cream, [0, 0.041, 0.225], [0.171, 0.187, 0.135]);
  for (let i = -2; i <= 2; i++) {
    const tilt = i * 0.4;
    oval(
      torso,
      cream,
      [0.088 * i, -0.052 + i * i * 0.023, 0.285 - i * i * 0.018],
      [0.073, 0.105, 0.073],
      tilt,
    );
  }
  const body = torso.finish(fur);
  const head = new T.Mesh(face(), fur);
  head.add(expression().finish(fur));
  const ears = [-1, 1].map((side) => {
    const piece = ear(side).finish(fur);
    piece.position.set(side * 0.185, 0.095, -0.018);
    head.add(piece);
    return piece;
  });
  const tail = new T.Mesh(brush(), fur);
  group.add(body, head, tail);

  const legs = [-1, 1].flatMap((side) =>
    [-1, 1].map((end) => {
      const limb = new Model();
      const rear = end < 0;
      oval(limb, ginger, [0, -0.045, -0.016], rear ? [0.099, 0.128, 0.113] : [0.069, 0.115, 0.069]);
      oval(limb, ginger, [0, -0.129, 0], [0.058, 0.089, 0.054]);
      const leg = limb.finish(fur);
      const toes = new Model();
      oval(toes, cream, [0, 0.051, 0.018], [0.066, 0.057, 0.087]);
      for (const toe of [-1, 0, 1]) {
        oval(toes, cream, [toe * 0.033, 0.034, 0.074], [0.026, 0.032, 0.035]);
      }
      const paw = toes.finish(fur);
      group.add(leg, paw);
      return { side, end, leg, paw };
    }),
  );
  group.traverse((part) => {
    part.castShadow = part.receiveShadow = true;
  });

  function update(time: number, beat: number) {
    const cycle = time % 10.5;
    const walk =
      T.MathUtils.smoothstep(cycle, 2.95, 3.65) * (1 - T.MathUtils.smoothstep(cycle, 9.15, 9.95));
    // Advance the clock by 1.5 seconds on the audience side only. Integrating
    // a cosine pulse gives a smooth sprint and leaves the return pace intact.
    const elapsed = cycle - 3.12;
    const t = T.MathUtils.clamp((elapsed - 0.38) / 2.12, 0, 1);
    const turn = 2 * Math.PI * t;
    const advance = 1.5 * (t - Math.sin(turn) / (2 * Math.PI));
    const sprint = (1 - Math.cos(turn)) / 2;
    const u = T.MathUtils.clamp((elapsed + advance) / 8.04, 0, 1);
    const a = 0.24 + 2 * Math.PI * T.MathUtils.smoothstep(u, 0, 1);
    const x = -2.12 * Math.cos(a),
      z = 0.08 + 1.4 * Math.sin(a);
    const dx = 2.12 * Math.sin(a),
      dz = 1.4 * Math.cos(a);
    const heading = Math.atan2(dx, dz);
    const pace = (4 * u * (1 - u) * Math.hypot(dx, dz)) / 2.12;
    group.position.set(x, 0, z);
    group.rotation.y = heading * walk + 0.12 * (1 - walk);
    // Lengthen the stride through the sprint so the paws don't just cycle faster.
    const phase = 19 * (a - 0.1 * Math.sin(2 * a)) - 15 * T.MathUtils.smoothstep(a, 0.45, 2.7);
    const step = Math.sin(phase);
    const rest = 1 - walk;
    const breath = Math.sin(time * 2.7);
    // Look up at the singer, cock one ear and pat twice before setting off.
    const pulse = (at: number, width: number) =>
      1 - T.MathUtils.smoothstep(Math.abs(cycle - at), 0, width);
    const listen = pulse(1.19, 1.19);
    const pawUp = pulse(1.52, 0.43) + 0.78 * pulse(2.12, 0.34);
    const twitch = pulse(0.67, 0.18) + 0.65 * pulse(0.95, 0.14);
    const wag = Math.sin(time * 5.6 + 0.5 * Math.sin(time * 2.5));
    const bob =
      (0.005 + 0.012 * rest) * breath +
      0.02 * beat +
      (0.022 + 0.042 * pace + 0.029 * sprint) * step * step * walk;
    const lean = 0.013 * step * walk - 0.033 * pawUp;
    body.position.set(lean, 0.294 + bob - 0.051 * rest, 0);
    body.rotation.x = -0.3 * rest + 0.029 * step * walk + 0.075 * pace + 0.08 * sprint;
    head.position.set(lean, 0.625 + bob + 0.02 * listen, 0.182 + 0.035 * walk + 0.055 * sprint);
    head.rotation.set(
      -0.12 +
        0.042 * breath +
        0.06 * step * step * walk +
        0.1 * pace -
        0.33 * listen +
        0.11 * pawUp,
      0.07 * Math.sin(time * 1.27) + 0.87 * listen,
      0.105 * rest + 0.043 * step * walk + 0.035 * breath - 0.41 * listen,
    );
    ears[0].rotation.z = 0.11 + 0.51 * twitch + 0.096 * step * walk;
    ears[1].rotation.z = -0.07 - 0.38 * pulse(2.48, 0.18) - 0.096 * step * walk;
    ears[0].rotation.x = 0.28 * twitch + 0.095 * beat - 0.27 * pace - 0.39 * sprint;
    ears[1].rotation.x = -0.12 * twitch + 0.071 * beat - 0.27 * pace - 0.39 * sprint;
    tail.position.set(-0.034, 0.21 + bob + 0.055 * walk, -0.217);
    tail.rotation.set(
      0,
      -1.36 * walk + 0.17 * Math.sin(time * 4.5) + rest * (0.46 * wag - 0.24),
      -0.077 * breath -
        0.18 * twitch -
        0.09 * beat +
        0.18 * pace +
        0.14 * sprint +
        rest * (0.31 * Math.sin(time * 5.6 - 0.7) - 0.1),
    );

    // Near-linear travel during ground contact keeps the planted paw in
    // place as the fox advances. Opposite diagonal pairs lift together.
    const travel = -(0.105 + 0.054 * sprint) * Math.asin(0.995 * Math.cos(phase)) * walk;
    for (const { side, end, leg, paw } of legs) {
      const pat = side > 0 && end > 0 ? pawUp : 0;
      const diagonal = side * end;
      const lift = Math.max(0, diagonal * step) * walk * (0.7 + 0.65 * pace);
      const stride = travel * diagonal;
      const hipY = body.position.y - 0.026 + end * 0.048 * rest;
      const hipZ = end * 0.183;
      const ankleY = 0.071 + 0.081 * lift + 0.142 * pat;
      const ankleZ = hipZ + stride + (end < 0 ? 0.096 : 0.015) * rest + 0.14 * pat;
      const x = side * (end < 0 ? 0.151 : 0.096);
      leg.position.set(x, hipY, hipZ);
      leg.rotation.x = Math.atan2(hipZ - ankleZ, hipY - ankleY);
      leg.scale.y = Math.hypot(hipY - ankleY, hipZ - ankleZ) / 0.19;
      paw.position.set(x, ankleY - 0.071, ankleZ);
      paw.rotation.x = 0.28 * lift * diagonal * Math.cos(phase) - 0.55 * pat;
    }
  }
  update(0, 0);
  return { group, update };
}
