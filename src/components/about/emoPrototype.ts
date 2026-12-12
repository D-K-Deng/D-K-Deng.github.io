import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { nextFrame } from "./nextFrame";

const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const straightUp = v(0, 1, 0);
const segmentsPerArm = 8;
const armCount = 4;

function roundedRectangle(w: number, h: number, radius: number) {
  const x = w / 2,
    y = h / 2,
    r = radius;
  const path = new T.Shape();
  path.moveTo(-x + r, -y);
  path.lineTo(x - r, -y);
  path.quadraticCurveTo(x, -y, x, -y + r);
  path.lineTo(x, y - r);
  path.quadraticCurveTo(x, y, x - r, y);
  path.lineTo(-x + r, y);
  path.quadraticCurveTo(-x, y, -x, y - r);
  path.lineTo(-x, -y + r);
  path.quadraticCurveTo(-x, -y, -x + r, -y);
  return path;
}

function housing(
  w: number,
  h: number,
  d: number,
  segments: number,
  fillet: number,
) {
  // Start from a unit box so the corner normals stay circular even on the
  // narrow metal lip of the USB-C plug.
  const g = new RoundedBoxGeometry(1, 1, 1, segments, 0.125);
  const p = g.getAttribute("position"),
    n = g.getAttribute("normal");
  const r = Math.min(fillet, w / 2, h / 2, d / 2);
  for (let i = 0; i < p.count; i++) {
    p.setXYZ(
      i,
      Math.sign(p.getX(i)) * (w / 2 - r) + n.getX(i) * r,
      Math.sign(p.getY(i)) * (h / 2 - r) + n.getY(i) * r,
      Math.sign(p.getZ(i)) * (d / 2 - r) + n.getZ(i) * r,
    );
  }
  return g;
}
function plate(w: number, h: number, r: number, depth: number, bevel: number) {
  return new T.ExtrudeGeometry(roundedRectangle(w, h, r), {
    depth,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 3,
    curveSegments: 10,
  }).translate(0, 0, -depth / 2);
}

// Sweep the full volume of the moulded head from its domed back to the
// shoulder of the recessed display. Each section is a rounded square.
function headShell() {
  const section = (z: number, radius: number) => new T.Vector2(z, radius);
  const back = new T.CubicBezierCurve(
    section(-0.91, 0),
    section(-0.91, 0.46),
    section(-0.71, 0.99),
    section(-0.28, 1),
  );
  const cheeks = new T.CubicBezierCurve(
    section(-0.28, 1),
    section(-0.11, 1.004),
    section(0.19, 1.008),
    section(0.32, 0.979),
  );
  const forehead = new T.CubicBezierCurve(
    section(0.32, 0.979),
    section(0.51, 0.936),
    section(0.584, 0.851),
    section(0.584, 0.773),
  );
  const rings = [
    ...back.getPoints(26),
    ...cheeks.getPoints(15).slice(1),
    ...forehead.getPoints(19).slice(1),
  ];
  const halfW = 0.795,
    halfH = 0.676;
  const points = [0, 0, rings[0].x],
    indices: number[] = [];
  const sides = 96;
  const cap = new T.Shape();
  for (let ring = 1; ring < rings.length; ring++) {
    const { x: z, y: radius } = rings[ring];
    const power = T.MathUtils.lerp(
      1,
      0.44,
      T.MathUtils.smoothstep(z, -0.91, -0.37),
    );
    const signedPower = (n: number) =>
      Math.sign(n) * Math.pow(Math.abs(n), power);
    for (let j = 0; j < sides; j++) {
      const angle = (2 * Math.PI * j) / sides;
      const x = halfW * radius * signedPower(Math.cos(angle));
      const y = halfH * radius * signedPower(Math.sin(angle));
      points.push(x, y, z);
      const i = 1 + (ring - 1) * sides + j;
      const next = 1 + (ring - 1) * sides + ((j + 1) % sides);
      if (ring === 1) indices.push(0, next, i);
      else indices.push(i - sides, next - sides, i, next - sides, next, i);
      if (ring === rings.length - 1) {
        if (j === 0) cap.moveTo(x, y);
        else cap.lineTo(x, y);
      }
    }
  }
  const body = new T.BufferGeometry();
  body.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  body.setAttribute(
    "uv",
    new T.BufferAttribute(new Float32Array((points.length / 3) * 2), 2),
  );
  body.setIndex(indices);
  body.computeVertexNormals();
  cap.closePath();
  const window = roundedRectangle(1.111, 0.757, 0.052);
  const screenY = -0.022;
  cap.holes.push(
    new T.Path(window.getPoints(16).map((p) => p.setY(p.y + screenY))),
  );
  const front = forehead.v3.x;
  const rim = new T.ShapeGeometry(cap, 16).translate(0, 0, front);

  // Seat each opening on the curved cheek rather than on a vertical plate.
  const speakerSeats = [0.12, 0.24, 0.36].map((t) => {
    const { x: z, y: radius } = cheeks.getPoint(t);
    const y = -0.243;
    const power = 2 / 0.44;
    const edge = (atY: number, r: number) =>
      -halfW * r * (1 - (Math.abs(atY) / (halfH * r)) ** power) ** (1 / power);
    const tangent = cheeks.getTangent(t);
    const dxdy = (edge(y + 0.001, radius) - edge(y - 0.001, radius)) / 0.002;
    const dxdr = (edge(y, radius + 0.001) - edge(y, radius - 0.001)) / 0.002;
    const normal = v(-1, dxdy, (dxdr * tangent.y) / tangent.x).normalize();
    return { point: v(edge(y, radius), y, z), normal };
  });
  return { body, rim, front, screenY, speakerSeats };
}

// The OLED is drawn directly on the faceplate, so gaze and eyelids can move
// at the display refresh rate without re-uploading a canvas on every blink.
function displayArt() {
  const gaze = { value: new T.Vector2() };
  const smile = { value: 0 };
  const blink = { value: 0 };
  const material = new T.ShaderMaterial({
    uniforms: { gaze, smile, blink },
    toneMapped: false,
    vertexShader: `
      varying vec2 screenUV;
      void main() {
        screenUV = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: `
      varying vec2 screenUV;
      uniform vec2 gaze;
      uniform float smile, blink;
      float stroke(float distance, float width) {
        float aa = clamp(fwidth(distance), .65, 4.);
        return 1. - smoothstep(width - aa, width + aa, distance);
      }
      float arch(vec2 p, float halfWidth, float height, float weight) {
        float x = clamp(p.x, -halfWidth, halfWidth);
        return stroke(length(p - vec2(x, height * (1. - x*x/(halfWidth*halfWidth)))), weight);
      }
      void main() {
        vec2 p = vec2(screenUV.x * 512. - 256., screenUV.y * 344. - 172.);
        vec3 paper = mix(vec3(.892,.902,.861), vec3(.972,.972,.944), screenUV.y);
        paper -= .010 * sin(screenUV.y * 344. * 1.5708) * (1. - smoothstep(.001,.008,fwidth(screenUV.y)));
        float side = p.x < 0. ? -1. : 1.;
        vec2 q = p - vec2(side * 122. + gaze.x * 24., 3. + gaze.y * 16.);
        vec2 brow = p - vec2(side * 122.+gaze.x*9., 63.+smile*4.+gaze.y*8.);
        float eyebrow = arch(vec2(brow.x,brow.y-side*brow.x*.062), 40., 9.+smile*4., 4.8);
        float joy = smoothstep(.50,.94,smile);
        float lid = max(joy, blink);
        vec2 radius = vec2(19.+2.*lid, mix(36.,4.5,lid));
        float oval = stroke((length(q/radius)-1.)*min(radius.x,radius.y),0.);
        float closed = arch(q,19.,4.+10.*joy,5.2);
        float eye = mix(oval, closed, smoothstep(.72,.97,lid));
        vec2 mouth = p - vec2(gaze.x*8., -55. + gaze.y*4.);
        float grin = arch(mouth, 38.+smile*9., -11.-smile*13., 5.2);
        vec2 cheek = (p - vec2(side*150., -38.))/vec2(31.,13.);
        paper = mix(paper,vec3(.99,.64,.49),.52*joy*exp(-dot(cheek,cheek)));
        vec3 rgb = mix(paper, vec3(.62,.64,.58), eyebrow);
        rgb = mix(rgb,vec3(.18,.21,.2),eye);
        float gleam = stroke(length(q-vec2(-5.,13.)),5.5);
        rgb = mix(rgb,vec3(1.),gleam*eye*(1.-lid));
        rgb = mix(rgb,vec3(.33,.42,.38),grin);
        float reflection = p.x + .58*p.y + 210. - 62.*gaze.x;
        rgb += vec3(.042) * (1.-smoothstep(2.,102.,abs(reflection)));
        rgb *= .97+.03*(1.-smoothstep(.78,1.28,length(p/vec2(256.,172.))));
        gl_FragColor = vec4(rgb,1.);
      }
    `,
  });
  return { material, gaze: gaze.value, smile, blink };
}

// The working print has a fork and a tongue on opposite ends. A single
// axial tendon can bend the articulated vertebrae without stretching them.
function printedJoint() {
  const s = new T.Shape();
  s.moveTo(-0.032, -0.1);
  s.quadraticCurveTo(-0.046, -0.102, -0.046, -0.075);
  s.lineTo(-0.087, -0.071);
  s.quadraticCurveTo(-0.116, -0.059, -0.119, -0.024);
  s.lineTo(-0.118, 0.042);
  s.quadraticCurveTo(-0.112, 0.078, -0.091, 0.084);
  s.lineTo(-0.05, 0.088);
  s.lineTo(-0.047, 0.012);
  s.lineTo(0.047, 0.012);
  s.lineTo(0.05, 0.088);
  s.lineTo(0.091, 0.084);
  s.quadraticCurveTo(0.113, 0.078, 0.118, 0.042);
  s.lineTo(0.119, -0.024);
  s.quadraticCurveTo(0.116, -0.061, 0.087, -0.071);
  s.lineTo(0.046, -0.075);
  s.quadraticCurveTo(0.046, -0.102, 0.032, -0.1);
  s.closePath();
  const joint = new T.ExtrudeGeometry(s, {
    depth: 0.057,
    bevelEnabled: true,
    bevelSize: 0.018,
    bevelThickness: 0.043,
    bevelSegments: 4,
    curveSegments: 5,
  })
    .translate(0, 0, -0.0285)
    .rotateX(Math.PI / 2)
    .scale(1, 1, 0.82);
  const normal = joint.getAttribute("normal");
  const shade = new Float32Array(normal.count * 3);
  for (let i = 0; i < normal.count; i++) {
    const occlusion =
      0.98 -
      0.49 * Math.abs(normal.getZ(i)) ** 2 -
      0.1 * Math.max(0, -normal.getY(i));
    shade.fill(occlusion, i * 3, i * 3 + 3);
  }
  joint.setAttribute("color", new T.BufferAttribute(shade, 3));
  return joint;
}

function fingertip() {
  // The reference tips are rounded asymmetric wedges, widest just beyond
  // the last joint, with a thin downturned pad at the far end.
  const rings = [
    [0, 0.061, 0.047, 0.0],
    [0.038, 0.107, 0.069, 0.004],
    [0.105, 0.122, 0.077, 0.004],
    [0.183, 0.111, 0.071, -0.002],
    [0.258, 0.08, 0.052, -0.012],
    [0.318, 0.043, 0.03, -0.027],
    [0.353, 0.007, 0.009, -0.039],
  ];
  const pos: number[] = [],
    index: number[] = [];
  const steps = 26;
  for (let iz = 0; iz < rings.length; iz++) {
    const [z, w, h, lift] = rings[iz];
    for (let j = 0; j < steps; j++) {
      const angle = (2 * Math.PI * j) / steps;
      pos.push(
        w * Math.cos(angle),
        Math.max(-0.078, h * Math.sin(angle) + lift),
        z,
      );
      if (iz < rings.length - 1) {
        const a = iz * steps + j,
          b = iz * steps + ((j + 1) % steps);
        index.push(a, b, b + steps, a, b + steps, a + steps);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

// The USB lead in the grasp study rests on the table. Its own pose never
// follows a finger; the articulated joints have to reach and curl over it.
function graspCable() {
  const cable = new T.Group();
  cable.name = "USB-C grasp demonstrator";
  const points = [
    v(-1.73, -1.09, 0.99),
    v(-1.46, -1.088, 0.88),
    v(-1.22, -1.08, 0.81),
    v(-1, -1.07, 0.77),
    v(-0.72, -1.078, 0.78),
    v(-0.43, -1.088, 0.75),
    v(-0.19, -1.084, 0.66),
  ];
  const path = new T.CatmullRomCurve3(points);
  const tile = document.createElement("canvas");
  tile.width = tile.height = 64;
  const ctx = tile.getContext("2d")!;
  ctx.fillStyle = "#594f49";
  ctx.fillRect(0, 0, 64, 64);
  ctx.lineWidth = 3.2;
  for (let start = -64; start < 128; start += 8) {
    for (const sign of [-1, 1]) {
      ctx.strokeStyle = sign === 1 ? "#776f65" : "#454441";
      ctx.setLineDash([7.8, 3.5]);
      ctx.lineDashOffset = start % 16;
      ctx.beginPath();
      ctx.moveTo(start, 0);
      ctx.lineTo(start + sign * 64, 64);
      ctx.stroke();
    }
  }
  const weave = new T.CanvasTexture(tile);
  weave.colorSpace = T.SRGBColorSpace;
  weave.wrapS = weave.wrapT = T.RepeatWrapping;
  weave.repeat.set(13, 2);
  cable.add(
    new T.Mesh(
      new T.TubeGeometry(path, 48, 0.049, 20, false),
      new T.MeshStandardMaterial({
        map: weave,
        roughness: 0.85,
        envMapIntensity: 0.45,
      }),
    ),
  );
  const rubberParts: T.BufferGeometry[] = [],
    metalParts: T.BufferGeometry[] = [];
  for (const end of [0, 1]) {
    const origin = path.getPoint(end),
      direction = path.getTangent(end).multiplyScalar(end ? 1 : -1);
    const side = v().crossVectors(straightUp, direction).normalize();
    const basis = new T.Matrix4()
      .makeBasis(side, v().crossVectors(direction, side), direction)
      .setPosition(origin);
    function piece(
      parts: T.BufferGeometry[],
      geometry: T.BufferGeometry,
      offset: number,
    ) {
      const g = geometry.index ? geometry.toNonIndexed() : geometry;
      parts.push(g.translate(0, 0, offset).applyMatrix4(basis));
    }
    piece(
      rubberParts,
      new T.CylinderGeometry(0.046, 0.061, 0.1, 24).rotateX(Math.PI / 2),
      0.04,
    );
    piece(metalParts, housing(0.15, 0.097, 0.244, 3, 0.028), 0.19);
    piece(rubberParts, housing(0.135, 0.085, 0.038, 2, 0.021), 0.305);
    piece(metalParts, housing(0.1, 0.042, 0.095, 3, 0.015), 0.355);
    piece(rubberParts, housing(0.073, 0.016, 0.005, 2, 0.006), 0.404);
  }
  for (const [parts, material] of [
    [
      rubberParts,
      new T.MeshStandardMaterial({ color: "#45433f", roughness: 0.66 }),
    ],
    [
      metalParts,
      new T.MeshStandardMaterial({
        color: "#968f84",
        metalness: 0.77,
        roughness: 0.29,
      }),
    ],
  ] as const) {
    cable.add(new T.Mesh(mergeGeometries(parts)!, material));
    for (const part of parts) part.dispose();
  }
  return cable;
}

export async function createEmoPrototype() {
  const group = new T.Group();
  group.name = "EmoPus";
  const product = new T.Group();
  product.rotation.y = 0.29;
  group.add(product);
  const head = new T.Group();
  head.position.y = -0.783;
  product.add(head);
  const matte = (
    color: T.ColorRepresentation,
    roughness = 0.56,
    metalness = 0.03,
  ) =>
    new T.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      envMapIntensity: 0.65,
    });
  const shell = matte("#f0e8bd", 0.48),
    vertebra = matte("#d5cdb7", 0.61);
  const seal = matte("#5b5a50", 0.68),
    insert = matte("#968b75", 0.56, 0.17);
  const amber = matte("#cda66c", 0.43, 0.19),
    steel = matte("#aaa99e", 0.36, 0.58);
  const lens = matte("#232a27", 0.19, 0.24),
    thread = matte("#d5cfb9", 0.48, 0.1);
  const chunks = new Map<T.Material, T.BufferGeometry[]>();
  function fixed(
    g: T.BufferGeometry,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    rx = 0,
  ) {
    if (rx) g.rotateX(rx);
    g.translate(x, y, z);
    let bucket = chunks.get(m);
    if (!bucket) {
      bucket = [];
      chunks.set(m, bucket);
    }
    bucket.push(g.index ? g.toNonIndexed() : g);
  }

  const headY = -0.123;
  const { body, rim, front, screenY, speakerSeats } = headShell();
  const panelY = headY + screenY;
  // Keep the shared vertices and smooth normals around both curved sides.
  const casing = new T.Mesh(mergeGeometries([body, rim])!, shell);
  casing.position.y = headY - head.position.y;
  head.add(casing);
  await nextFrame();

  // Matte amber carrier, recessed charcoal gasket and a silver lip around
  // the pale OLED panel shown in the labelled construction drawing.
  fixed(
    plate(1.137, 0.784, 0.052, 0.02, 0.006),
    amber,
    0,
    panelY,
    front - 0.018,
  );
  fixed(
    plate(1.058, 0.707, 0.035, 0.008, 0.003),
    seal,
    0,
    panelY,
    front - 0.004,
  );
  fixed(
    plate(1.044, 0.692, 0.029, 0.005, 0.002),
    steel,
    0,
    panelY,
    front + 0.003,
  );
  const face = displayArt();
  const screenW = 1.027,
    screenH = 0.678;
  const screenGeo = new T.ShapeGeometry(
    roundedRectangle(screenW, screenH, 0.018),
    12,
  );
  const screenPos = screenGeo.getAttribute("position"),
    uv = screenGeo.getAttribute("uv");
  for (let j = 0; j < screenPos.count; j++)
    uv.setXY(
      j,
      screenPos.getX(j) / screenW + 0.5,
      screenPos.getY(j) / screenH + 0.5,
    );
  const display = new T.Mesh(screenGeo, face.material);
  display.position.set(0, panelY - head.position.y, front + 0.009);
  head.add(display);

  // Front camera / range sensor and the three side speaker openings.
  fixed(
    new T.CylinderGeometry(0.057, 0.058, 0.015, 36),
    amber,
    0.095,
    headY + 0.486,
    front,
    Math.PI / 2,
  );
  fixed(
    new T.CylinderGeometry(0.041, 0.045, 0.018, 28),
    seal,
    0.095,
    headY + 0.486,
    front + 0.007,
    Math.PI / 2,
  );
  const glass = new T.SphereGeometry(1, 24, 12).scale(0.027, 0.027, 0.012);
  fixed(glass, lens, 0.095, headY + 0.486, front + 0.018);
  fixed(
    new T.SphereGeometry(0.005, 12, 8),
    steel,
    0.087,
    headY + 0.498,
    front + 0.027,
  );
  for (const { point, normal } of speakerSeats) {
    const aperture = new T.SphereGeometry(1, 20, 12).scale(0.004, 0.041, 0.018);
    aperture.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(v(-1, 0, 0), normal),
    );
    fixed(aperture, seal, point.x, headY + point.y, point.z);
  }
  for (const [material, parts] of chunks) {
    const geometry = mergeGeometries(parts)!.translate(0, -head.position.y, 0);
    head.add(new T.Mesh(geometry, material));
    for (const part of parts) part.dispose();
  }
  chunks.clear();
  await nextFrame();

  // Underside carrier for the motor capstans, between the four arm roots.
  fixed(housing(0.58, 0.28, 0.55, 4, 0.093), insert, 0, -0.889, 0);
  fixed(housing(0.55, 0.088, 0.53, 4, 0.038), seal, 0, -1.006, 0);
  fixed(housing(0.61, 0.07, 0.57, 4, 0.034), amber, 0, -0.785, 0);
  for (const sign of [-1, 1]) {
    fixed(
      new T.CylinderGeometry(0.082, 0.082, 0.03, 24),
      steel,
      sign * 0.148,
      -0.913,
      0.277,
      Math.PI / 2,
    );
    fixed(
      new T.CylinderGeometry(0.047, 0.047, 0.012, 20),
      amber,
      sign * 0.148,
      -0.913,
      0.294,
      Math.PI / 2,
    );
  }
  for (const [material, parts] of chunks) {
    const combined = mergeGeometries(parts)!;
    product.add(new T.Mesh(combined, material));
    for (const g of parts) g.dispose();
  }

  await nextFrame();
  function instances(
    geometry: T.BufferGeometry,
    material: T.Material,
    count: number,
    name: string,
  ) {
    const mesh = new T.InstancedMesh(geometry, material, count);
    mesh.name = name;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    product.add(mesh);
    return mesh;
  }
  const printedSurface = vertebra.clone();
  printedSurface.vertexColors = true;
  const joints = instances(
    printedJoint(),
    printedSurface,
    segmentsPerArm * armCount,
    "Printed arm vertebrae",
  );
  const couplers = instances(
    housing(0.078, 0.085, 0.107, 2, 0.021),
    insert,
    segmentsPerArm * armCount,
    "Flexure tongues",
  );
  const tendons = instances(
    new T.CylinderGeometry(0.0065, 0.0065, 1, 8),
    thread,
    segmentsPerArm * armCount * 2,
    "Paired tendon guides",
  );
  const tips = instances(
    fingertip(),
    vertebra,
    armCount,
    "Tapered contact pads",
  );
  const baseAngles = [-1.28, 0.69, -2.72, 1.95];
  const naturalBend = [-0.14, 0.21, 0.14, -0.19];
  const turning = [1.66, -1.43, -1.05, 1.31];
  const rise = [0.64, 0.49, 1.07, 0.86];
  await nextFrame();
  const cable = graspCable();
  product.add(cable);
  const gripElevations = [0, 0.015, 0.025, 0.13, 0.26, 0.13, -0.23, -0.2];
  const cursor = v(),
    direction = v(),
    mid = v(),
    right = v(),
    up = v(),
    p = v(),
    delta = v(),
    ones = v(1, 1, 1);
  const matrix = new T.Matrix4(),
    orientation = new T.Quaternion(),
    linkOrientation = new T.Quaternion(),
    scale = v();
  const basis = new T.Matrix4();
  const previousEnds = [v(), v()];
  let graspExpression = 0,
    motion = 0,
    tappedAt = -3;
  function pose(progress: number, demonstration = false) {
    motion = demonstration
      ? T.MathUtils.smootherstep(progress, 0.05, 0.79)
      : T.MathUtils.smoothstep(progress, 0, 1);
    cable.visible = demonstration;
    graspExpression = T.MathUtils.smoothstep(motion, 0.2, 0.92);
  }
  function articulate(seconds: number, greeting: number) {
    for (let arm = 0; arm < armCount; arm++) {
      const heading = baseAngles[arm];
      cursor.set(Math.sin(heading) * 0.253, -1.052, Math.cos(heading) * 0.231);
      previousEnds[0].copy(cursor);
      previousEnds[1].copy(cursor);
      for (let j = 0; j < segmentsPerArm; j++) {
        const t = (j + 0.5) / segmentsPerArm;
        const grasping = cable.visible && arm === 0;
        const bend = grasping ? 1.72 : turning[arm];
        const wave = seconds * 2.1 - t * 2.9 + arm * 1.74;
        const flutter = Math.sin(
          (seconds - tappedAt) * 10 - t * 3.8 + arm * 0.58,
        );
        const yaw =
          heading +
          (naturalBend[arm] + bend * motion) * t ** 1.32 +
          (grasping
            ? 0
            : t * (0.09 * Math.cos(wave) + 0.31 * greeting * flutter));
        const rest =
          (0.028 + 0.026 * Math.sin(arm * 1.4)) * Math.sin(Math.PI * t);
        const elevation = grasping
          ? T.MathUtils.lerp(rest, gripElevations[j], motion) +
            0.58 * Math.sin(Math.PI * motion) * Math.sin(Math.PI * t * 0.75)
          : rest +
            motion * rise[arm] * Math.sin(Math.PI * t * 1.18) +
            t * (0.095 * Math.sin(wave) + greeting * (0.62 + 0.48 * flutter));
        direction.set(
          Math.sin(yaw) * Math.cos(elevation),
          Math.sin(elevation),
          Math.cos(yaw) * Math.cos(elevation),
        );
        right.crossVectors(straightUp, direction).normalize();
        up.crossVectors(direction, right).normalize();
        orientation.setFromRotationMatrix(
          basis.makeBasis(right, up, direction),
        );
        const size = 1.06 - 0.15 * t;
        const step = 0.184 * size;
        mid.copy(cursor).addScaledVector(direction, step / 2);
        const index = arm * segmentsPerArm + j;
        joints.setMatrixAt(
          index,
          matrix.compose(mid, orientation, scale.setScalar(size)),
        );
        p.copy(cursor).addScaledVector(direction, 0.012);
        couplers.setMatrixAt(index, matrix.compose(p, orientation, scale));
        for (let k = 0; k < 2; k++) {
          const side = k ? 1 : -1;
          p.copy(mid)
            .addScaledVector(direction, -step * 0.28)
            .addScaledVector(right, side * 0.092 * size);
          if (!j) previousEnds[k].copy(p).addScaledVector(direction, -0.053);
          delta.copy(p).sub(previousEnds[k]);
          const length = delta.length();
          linkOrientation.setFromUnitVectors(straightUp, delta.normalize());
          p.addScaledVector(delta, -length / 2);
          tendons.setMatrixAt(
            index * 2 + k,
            matrix.compose(p, linkOrientation, scale.set(1, length, 1)),
          );
          previousEnds[k]
            .copy(mid)
            .addScaledVector(direction, step * 0.28)
            .addScaledVector(right, side * 0.092 * size);
        }
        cursor.addScaledVector(direction, step);
      }
      tips.setMatrixAt(arm, matrix.compose(cursor, orientation, ones));
    }
    joints.instanceMatrix.needsUpdate =
      couplers.instanceMatrix.needsUpdate =
      tendons.instanceMatrix.needsUpdate =
      tips.instanceMatrix.needsUpdate =
        true;
  }
  function animate(seconds: number, pointerX: number, pointerY: number) {
    const age = seconds - tappedAt;
    const greeting =
      T.MathUtils.smoothstep(age, 0, 0.23) *
      (1 - T.MathUtils.smootherstep(age, 0.93, 1.78));
    articulate(seconds, greeting);
    // A short double blink punctuates a longer look. Even with the arm held
    // around a cable the smile relaxes and the robot can turn to the visitor.
    const t = seconds % 6.8;
    const eyelid = Math.min(
      Math.abs(t - 2.1),
      Math.abs(t - 5.3),
      Math.abs(t - 5.62),
    );
    face.blink.value = 1 - T.MathUtils.smoothstep(eyelid, 0.012, 0.12);
    const expression = T.MathUtils.smoothstep(
      Math.sin(seconds * 0.91),
      -0.66,
      0.65,
    );
    face.smile.value = Math.max(
      greeting,
      expression * (0.86 + 0.14 * graspExpression),
    );
    face.gaze.set(
      0.84 * pointerX + 0.18 * Math.sin(seconds * 0.83),
      0.88 * pointerY + 0.13 * Math.sin(seconds * 1.17),
    );
    head.rotation.set(
      -0.116 * pointerY +
        0.026 * Math.sin(seconds * 1.05) +
        0.088 * greeting * Math.sin(age * 8),
      0.3 * pointerX + 0.075 * Math.sin(seconds * 0.67),
      -0.025 * pointerX + 0.015 * Math.sin(seconds * 0.78) - 0.116 * greeting,
      "YXZ",
    );
  }
  pose(0);
  animate(0, 0, 0);
  return {
    group,
    pose,
    animate,
    tap: (seconds: number) => {
      tappedAt = seconds;
    },
  };
}
