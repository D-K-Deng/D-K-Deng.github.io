import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { Model, type Point } from "./miniatureCasting";
import { createChengduHotPot } from "./chengduHotPot";
import { nextFrame } from "./nextFrame";
const stone = 0xd5cbb6,
  ivory = 0xeee6d4,
  soot = 0x484f4e;
const teal = 0x527e79,
  glass = 0x759b99;
const brass = 0xb79963,
  slate = 0x697373,
  brick = 0x985e4e;
const tau = Math.PI * 2;

function pitchedRoof(
  model: Model,
  x: number,
  y: number,
  z: number,
  width: number,
  depth: number,
  height: number,
  color: number,
) {
  const section = new T.Shape();
  section.moveTo(-width / 2, 0);
  section.lineTo(0, height);
  section.lineTo(width / 2, 0);
  section.closePath();
  model.profile(section, depth, [x, y, z], color);
}

function kunshan() {
  const m = new Model();
  m.box([1.34, 0.035, 0.63], [0, 0.036, 0], stone);
  m.box([1.31, 0.022, 0.6], [0, 0.062, 0], ivory);
  m.box([1.17, 0.015, 0.45], [0, 0.082, -0.018], slate);
  m.box([1.15, 0.347, 0.42], [0, 0.245, -0.018], glass);
  const reflections = [0x6e8f90, 0x89a4a1, 0x839c9a, 0x759595];
  for (let i = 0; i < 12; i++) {
    m.box(
      [0.083, 0.197, 0.007],
      [-0.534 + i * 0.097, 0.198, 0.193],
      reflections[i % 4],
    );
    m.box(
      [0.083, 0.101, 0.007],
      [-0.534 + i * 0.097, 0.353, 0.193],
      reflections[(i + 2) % 4],
    );
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++)
      m.box(
        [0.009, 0.34, 0.01],
        [side * 0.579, 0.246, -0.219 + i * 0.1],
        ivory,
      );
    m.box([0.011, 0.01, 0.42], [side * 0.579, 0.298, -0.018], ivory);
  }
  for (let i = 0; i <= 12; i++)
    for (const z of [-0.236, 0.196])
      m.box([0.013, 0.343, 0.014], [-0.582 + i * 0.097, 0.246, z], ivory);
  for (const y of [0.102, 0.301, 0.413])
    m.box([1.17, 0.009, 0.011], [0, y, 0.198], ivory);
  // The roof of the Water Pavilion is a run of shallow, concave bays.
  const bays = 5,
    step = 0.269;
  const section = new T.Shape();
  section.moveTo(-0.672, 0.548);
  for (let i = 0; i < bays; i++) {
    const start = -0.672 + i * step;
    section.quadraticCurveTo(start + step / 2, 0.388, start + step, 0.548);
  }
  section.lineTo(0.673, 0.569);
  for (let i = bays - 1; i >= 0; i--) {
    const start = -0.672 + i * step;
    section.quadraticCurveTo(start + step / 2, 0.409, start, 0.569);
  }
  section.closePath();
  m.profile(section, 0.63, [0, 0, 0], slate);
  // Stainless ridges and the darker soffit reveal the depth of each roof bay.
  for (let i = 0; i <= bays; i++) {
    const x = -0.672 + step * i;
    m.box([0.009, 0.011, 0.633], [x, 0.568, 0], ivory);
    if (i === bays) continue;
    m.box([0.226, 0.025, 0.417], [x + step / 2, 0.437, -0.018], soot);
    for (const side of [-1, 1])
      m.box(
        [0.1, 0.006, 0.63],
        [x + step / 2 + side * 0.05, 0.505, 0],
        0x829193,
        [0, 0, side * 0.403],
      );
  }
  for (const side of [-1, 1]) {
    m.box([0.091, 0.193, 0.009], [side * 0.048, 0.195, 0.205], 0x375f61);
    m.box([0.006, 0.061, 0.011], [side * 0.015, 0.184, 0.213], brass);
    m.box([0.46, 0.012, 0.026], [side * 0.339, 0.299, 0.216], 0xc8b897);
  }
  for (const z of [-0.265, 0.265])
    for (let i = 0; i < bays; i++) {
      const x = -0.672 + (i + 0.5) * step;
      m.post(0.017, 0.018, 0.145, [x, 0.146, z], ivory, 10);
      for (const side of [-1, 1]) {
        const x2 = x + side * 0.036;
        m.rod([x, 0.212, z], [x2, 0.365, z], 0.016, ivory);
        m.rod([x2, 0.365, z], [x + side * 0.121, 0.525, z], 0.016, ivory);
      }
    }
  return m;
}

function durham() {
  const m = new Model();
  const quarry = 0x9e9587,
    trim = 0xcfc1a6;
  const towerX = 0,
    towerZ = 0.24;
  m.box([0.6, 0.035, 1.12], [-0.009, 0.03, -0.03], stone);
  m.box([0.47, 0.285, 0.84], [0.002, 0.19, -0.155], quarry);
  pitchedRoof(m, 0.004, 0.335, -0.155, 0.545, 0.88, 0.162, 0x556469);
  m.rod([0.004, 0.498, -0.597], [0.004, 0.498, 0.204], 0.008, slate, 8);
  for (const side of [-1, 1]) {
    m.box([0.022, 0.012, 0.87], [side * 0.267, 0.335, -0.155], trim);
    for (let bay = 0; bay < 10; bay++) {
      const z = -0.566 + bay * 0.077;
      m.rod(
        [0.004, 0.497, z],
        [0.004 + side * 0.272, 0.335, z],
        0.004,
        0x7e8e8b,
        5,
      );
    }
  }
  m.box([0.513, 0.199, 0.83], [0, 0.144, -0.135], quarry);
  for (const side of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const z = -0.47 + i * 0.114;
      m.box([0.026, 0.174, 0.025], [side * 0.28, 0.143, z], trim);
      m.rod([side * 0.281, 0.216, z], [side * 0.228, 0.306, z], 0.013, trim, 6);
      m.box([0.01, 0.121, 0.052], [side * 0.259, 0.166, z + 0.049], trim);
      m.box([0.008, 0.105, 0.043], [side * 0.259, 0.163, z + 0.048], slate);
      m.box([0.006, 0.096, 0.005], [side * 0.266, 0.163, z + 0.048], trim);
    }
  m.box([0.31, 0.895, 0.31], [towerX, 0.495, towerZ], quarry);
  // Recess the upper belfry and wrap the tracery around the return walls.
  for (const y of [0.289, 0.464, 0.779, 0.926])
    m.box([0.325, 0.012, 0.325], [0, y, towerZ], 0x736d62);
  for (let step = 0; step < 3; step++)
    m.box(
      [0.227 - 0.015 * step, 0.012, 0.106 - 0.024 * step],
      [0, 0.053 + 0.011 * step, 0.448 - step * 0.012],
      trim,
    );
  for (const y of [0.307, 0.48, 0.795, 0.941])
    m.box([0.339, 0.019, 0.338], [towerX, y, towerZ], trim);
  for (const face of [-1, 1])
    for (let j = -2; j <= 2; j++) {
      m.box(
        [0.027, 0.031, 0.028],
        [towerX + j * 0.052, 0.958, towerZ + face * 0.148],
        trim,
      );
      m.box(
        [0.027, 0.031, 0.028],
        [towerX + face * 0.148, 0.958, towerZ + j * 0.052],
        trim,
      );
    }
  for (const sign of [-1, 1])
    for (const near of [-1, 1]) {
      const x = towerX + sign * 0.148,
        z = towerZ + near * 0.148;
      m.box([0.05, 0.79, 0.049], [x, 0.46, z], trim);
      m.box([0.047, 0.15, 0.047], [x, 0.918, z], quarry);
      m.post(0.022, 0.039, 0.074, [x, 1.018, z], trim, 4);
      m.post(0.002, 0.022, 0.09, [x, 1.098, z], trim, 4);
      for (const level of [0.982, 1.011, 1.04])
        m.box([0.048, 0.009, 0.048], [x, level, z], trim);
    }
  const lance = new T.Shape();
  lance.moveTo(-0.03, 0);
  lance.lineTo(-0.03, 0.13);
  lance.quadraticCurveTo(-0.021, 0.169, 0, 0.195);
  lance.quadraticCurveTo(0.021, 0.169, 0.03, 0.13);
  lance.lineTo(0.03, 0);
  lance.closePath();
  for (const side of [-1, 1]) {
    for (const dx of [-0.065, 0.018, 0.095])
      m.profile(
        lance,
        0.004,
        [towerX + dx, 0.572, towerZ + side * 0.157],
        soot,
      );
    for (const dz of [-0.054, 0.038])
      m.box(
        [0.004, 0.17, 0.044],
        [towerX + side * 0.157, 0.675, towerZ + dz],
        soot,
      );
    for (let j = 0; j < 6; j++)
      m.box(
        [0.007, 0.007, 0.203],
        [side * 0.162, 0.6 + j * 0.026, towerZ],
        stone,
      );
    for (const dz of [-0.082, 0, 0.082]) {
      m.box([0.007, 0.068, 0.035], [side * 0.158, 0.865, towerZ + dz], slate);
      m.box([0.009, 0.061, 0.006], [side * 0.16, 0.864, towerZ + dz], trim);
    }
    for (let j = 0; j < 5; j++)
      m.box(
        [0.224, 0.006, 0.008],
        [towerX, 0.6 + j * 0.027, towerZ + side * 0.159],
        stone,
      );
    for (const dx of [-0.067, 0.067]) {
      m.box(
        [0.024, 0.109, 0.006],
        [towerX + dx, 0.398, towerZ + side * 0.157],
        slate,
      );
      m.box(
        [0.006, 0.109, 0.005],
        [towerX + dx, 0.398, towerZ + side * 0.161],
        trim,
      );
    }
    for (const dx of [-0.082, 0, 0.082]) {
      m.box(
        [0.036, 0.067, 0.006],
        [towerX + dx, 0.866, towerZ + side * 0.157],
        slate,
      );
      m.box(
        [0.006, 0.069, 0.005],
        [towerX + dx, 0.866, towerZ + side * 0.161],
        trim,
      );
    }
  }
  // Recessed Gothic doorway below the first course of the tower.
  const entry = new T.Shape();
  entry.moveTo(-0.076, 0);
  entry.lineTo(-0.076, 0.108);
  entry.quadraticCurveTo(-0.067, 0.167, 0, 0.213);
  entry.quadraticCurveTo(0.067, 0.167, 0.076, 0.108);
  entry.lineTo(0.076, 0);
  entry.closePath();
  const molding = new T.ExtrudeGeometry(entry, {
    depth: 0.012,
    bevelEnabled: false,
  });
  m.solid(molding, trim, [towerX, 0.049, towerZ + 0.156]);
  m.solid(
    new T.ExtrudeGeometry(entry, { depth: 0.008, bevelEnabled: false }).scale(
      0.83,
      0.86,
      1,
    ),
    0xa88150,
    [towerX, 0.051, towerZ + 0.17],
  );
  return m;
}

function guangzhou() {
  const m = new Model();
  const count = 24,
    h = 0.946;
  const foot = (i: number, t: number): Point => {
    const a = (tau * i) / count,
      b = a + 2.55;
    return [
      T.MathUtils.lerp(0.215 * Math.cos(a), 0.158 * Math.cos(b) + 0.028, t),
      0.056 + h * t,
      T.MathUtils.lerp(0.146 * Math.sin(a), 0.131 * Math.sin(b), t),
    ];
  };
  for (const [y, r, h, color] of [
    [0.012, 0.276, 0.024, slate],
    [0.028, 0.27, 0.008, brass],
    [0.046, 0.234, 0.03, glass],
    [0.062, 0.23, 0.008, ivory],
  ])
    m.solid(new T.CylinderGeometry(r, r, h, 40).scale(1, 1, 0.73), color, [
      0,
      y,
      0,
    ]);
  m.post(0.025, 0.034, 0.8, [0.014, 0.453, 0], slate, 30);
  m.post(0.09, 0.043, 0.18, [0.023, 0.89, 0], glass, 30);
  for (let i = 0; i < count; i++)
    m.rod(foot(i, 0), foot(i, 1), 0.0073, ivory, 7);
  for (let level = 0; level <= 16; level++) {
    const t = level / 16;
    for (let i = 0; i < count; i++)
      m.rod(foot(i, t), foot(i + 1, t), 0.0064, brass, 5);
  }
  m.post(0.128, 0.139, 0.035, [0.028, 0.993, 0], slate, 40);
  for (let floor = 0; floor < 5; floor++) {
    const r = 0.073 + floor * 0.011;
    m.post(
      r,
      r,
      0.008,
      [0.026, 0.863 + floor * 0.027, 0],
      floor === 4 ? brass : soot,
      28,
    );
  }
  for (const y of [1.109, 1.141, 1.173, 1.205])
    m.post(0.023, 0.025, 0.009, [0.026, y, 0], 0xb0674c, 12);
  m.post(0.02, 0.044, 0.167, [0.026, 1.091, 0], ivory);
  m.post(0.008, 0.02, 0.116, [0.026, 1.226, 0], brass);
  m.post(0.001, 0.008, 0.055, [0.026, 1.309, 0], soot);
  return m;
}

function hanover() {
  const m = new Model();
  m.box([1.15, 0.04, 0.49], [0, 0.031, 0], stone);
  m.box([1.08, 0.235, 0.42], [0, 0.162, 0], brick);
  m.box([1.114, 0.025, 0.444], [0, 0.286, 0], ivory);
  m.box([1.105, 0.01, 0.432], [0, 0.266, 0], 0x764638);
  m.box([1.09, 0.018, 0.43], [0, 0.065, 0], stone);
  // Recessed door with a columned entry, dentil cornice and copper roof seams.
  m.box([0.105, 0.156, 0.019], [0, 0.14, 0.217], 0x39534d);
  m.box([0.184, 0.017, 0.074], [0, 0.22, 0.235], ivory);
  m.box([0.211, 0.011, 0.088], [0, 0.235, 0.235], stone);
  m.box([0.199, 0.015, 0.08], [0, 0.063, 0.235], ivory);
  for (const sign of [-1, 1]) {
    m.post(0.012, 0.014, 0.156, [sign * 0.072, 0.141, 0.256], ivory, 8);
    m.box([0.039, 0.056, 0.006], [sign * 0.024, 0.176, 0.229], 0xc9ac79);
    m.box([0.051, 0.124, 0.048], [sign * 0.409, 0.418, -0.04], brick);
    m.box([0.064, 0.016, 0.059], [sign * 0.409, 0.482, -0.04], stone);
    for (const z of [-0.14, 0, 0.14])
      for (const y of [0.128, 0.215]) {
        m.box([0.008, 0.058, 0.046], [sign * 0.542, y, z], ivory);
        m.box([0.008, 0.045, 0.033], [sign * 0.548, y, z], soot);
      }
  }
  const roof = new T.Shape();
  roof.moveTo(-0.228, 0);
  roof.lineTo(0, 0.103);
  roof.lineTo(0.228, 0);
  roof.closePath();
  const ridge = new T.ExtrudeGeometry(roof, {
    depth: 1.12,
    bevelEnabled: false,
  });
  ridge.translate(0, 0, -0.56);
  ridge.rotateY(Math.PI / 2);
  m.solid(ridge, slate, [0, 0.295, 0]);
  for (let i = -7; i <= 7; i++) {
    const x = i * 0.074;
    if (Math.abs(x) > 0.16)
      m.rod([x, 0.399, 0], [x, 0.295, 0.229], 0.003, 0x82908d, 5);
  }
  for (const x of [-0.402, -0.134, 0.134, 0.402]) {
    for (const dx of [-0.086, 0, 0.086])
      for (const y of [0.128, 0.215]) {
        m.box([0.05, 0.061, 0.008], [x + dx, y, 0.212], ivory);
        m.box([0.034, 0.046, 0.009], [x + dx, y, 0.218], soot);
        m.box([0.004, 0.045, 0.004], [x + dx, y, 0.223], stone);
        m.box([0.034, 0.004, 0.004], [x + dx, y + 0.004, 0.223], stone);
      }
  }
  m.box([0.312, 0.288, 0.315], [0, 0.405, 0.05], brick);
  for (const x of [-0.078, 0, 0.078]) {
    m.box([0.037, 0.112, 0.008], [x, 0.462, 0.21], ivory);
    m.box([0.025, 0.092, 0.008], [x, 0.462, 0.215], soot);
    m.box([0.04, 0.01, 0.014], [x, 0.404, 0.214], ivory);
  }
  m.box([0.325, 0.031, 0.326], [0, 0.555, 0.05], ivory);
  m.box([0.257, 0.206, 0.259], [0, 0.666, 0.05], ivory);
  m.box([0.288, 0.026, 0.283], [0, 0.773, 0.05], ivory);
  for (const y of [0.58, 0.748, 0.976])
    m.post(0.124, 0.129, 0.012, [0, y, 0.05], brass, 24);
  const cupola = new T.LatheGeometry(
    [
      [0.129, 0.777],
      [0.137, 0.796],
      [0.109, 0.811],
      [0.099, 0.828],
      [0.093, 0.833],
    ].map(([x, y]) => new T.Vector2(x, y)),
    8,
  );
  m.solid(cupola, teal, [0, 0, 0.05]);
  m.post(0.064, 0.071, 0.149, [0, 0.904, 0.05], soot, 8);
  for (let i = 0; i < 8; i++) {
    const a = (tau * i) / 8;
    m.post(
      0.008,
      0.01,
      0.147,
      [0.085 * Math.cos(a), 0.906, 0.05 + 0.085 * Math.sin(a)],
      ivory,
      7,
    );
  }
  const crown = new T.LatheGeometry(
    [
      [0.103, 0.98],
      [0.116, 0.988],
      [0.093, 1.009],
      [0.088, 1.037],
      [0.069, 1.06],
      [0.029, 1.081],
      [0.018, 1.1],
      [0.013, 1.116],
    ].map(([x, y]) => new T.Vector2(x, y)),
    32,
  );
  m.solid(crown, teal, [0, 0, 0.05]);
  m.post(0.002, 0.011, 0.122, [0, 1.169, 0.05], brass, 12);
  m.rod([-0.042, 1.204, 0.05], [0.049, 1.204, 0.05], 0.005, brass);
  return m;
}

// Still water around the pavilion carries ripples from the lotus stems.
function lakeSurface(model: T.Mesh) {
  const time = { value: 0 };
  const water = new T.MeshStandardMaterial({
    color: 0x829d98,
    roughness: 0.28,
    metalness: 0.39,
  });
  water.customProgramCacheKey = () => "kunshan-lake";
  water.onBeforeCompile = (shader) => {
    shader.uniforms.waterTime = time;
    shader.vertexShader =
      "varying vec2 waterXY;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n waterXY=position.xz;",
      );
    shader.fragmentShader =
      "varying vec2 waterXY; uniform float waterTime;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
      vec2 p=waterXY;
      float crest=sin(length((p-vec2(.05,.31))*vec2(.78,1.))*53.-waterTime*3.6);
      float broken=smoothstep(-.44,.70, sin(p.x*15.+p.y*23.+waterTime*.53));
      float line=smoothstep(.60-fwidth(crest)*.45,.98,crest)*broken;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.72,.84,.79), line*.85);
      `,
      );
  };
  // Leave a strip of the lake in front of the pavilion's stone terrace.
  model.geometry.translate(0, 0, -0.065);
  const surface = new T.CircleGeometry(1, 80)
    .scale(0.653, 0.405, 1)
    .rotateX(-Math.PI / 2);
  const pool = new T.Mesh(surface, water);
  pool.position.set(0, 0.009, 0.015);
  model.add(pool);
  return (seconds: number) => {
    time.value = seconds;
  };
}

function lakeLotus(model: T.Mesh, material: T.Material) {
  const pond = lakeSurface(model);
  const stand = new T.Group();
  stand.position.set(0.043, 0.014, 0.304);
  model.add(stand);
  const waterLeaves = [
    { x: -0.14, z: 0.002, r: 0.083, angle: 0.24 },
    { x: 0.085, z: 0.011, r: 0.061, angle: -0.65 },
    { x: -0.042, z: 0.061, r: 0.043, angle: 0.58 },
  ].map(({ x, z, r, angle }, i) => {
    const pad = new Model();
    pad.solid(
      new T.ConeGeometry(r, 0.013, 28, 1, true).rotateZ(Math.PI),
      i === 1 ? 0x70947a : 0x537b68,
      [0, 0.01, 0],
    );
    for (let k = 0; k < 8; k++) {
      const a = (k * tau) / 8;
      pad.rod(
        [0, 0.005, 0],
        [r * 0.87 * Math.cos(a), 0.018, r * 0.87 * Math.sin(a)],
        0.0017,
        0x94af8e,
        4,
      );
    }
    const leaf = pad.finish(material);
    leaf.position.set(x, 0.008, z);
    leaf.rotation.y = angle;
    stand.add(leaf);
    return leaf;
  });
  const stem = new Model();
  stem.rod([0, 0, 0], [0.013, 0.088, 0], 0.004, 0x60795b);
  stem.post(0.026, 0.018, 0.013, [0.013, 0.086, 0], 0xc19b57, 14);
  const blossom = stem.finish(material);
  stand.add(blossom);
  const petalForm = new Model();
  petalForm.solid(
    new T.SphereGeometry(1, 12, 9).scale(0.024, 0.042, 0.011),
    0xc98289,
    [0, 0.042, 0],
  );
  const petals = petalForm.finish(material);
  const flowers = new T.InstancedMesh(petals.geometry, material, 14);
  flowers.instanceMatrix.setUsage(T.DynamicDrawUsage);
  flowers.frustumCulled = false;
  blossom.add(flowers);
  const tint = new T.Color();
  for (let i = 8; i < 14; i++)
    flowers.setColorAt(i, tint.setRGB(1.35, 1.33, 1.23));
  for (let i = 0; i < 8; i++) flowers.setColorAt(i, tint.setRGB(1, 1, 1));
  const petal = new T.Object3D();
  return (seconds: number) => {
    pond(seconds);
    const breeze = Math.sin(seconds * 1.34);
    blossom.rotation.z = 0.32 * breeze - 0.08;
    stand.position.x = 0.043 + 0.031 * Math.sin(seconds * 0.92);
    const open = 0.5 + 0.5 * Math.sin(seconds * 1.12);
    for (let i = 0; i < flowers.count; i++) {
      const outer = i < 8;
      const a = outer ? (i * tau) / 8 : ((i - 8) * tau) / 6 + 0.26;
      petal.position.set(
        0.013 + 0.012 * Math.sin(a),
        0.086,
        0.012 * Math.cos(a),
      );
      petal.rotation.set(
        (outer ? 0.21 : 0.12) + open * (outer ? 1.16 : 0.69),
        a,
        0,
        "YXZ",
      );
      petal.scale.setScalar(outer ? 1 : 0.8);
      petal.updateMatrix();
      flowers.setMatrixAt(i, petal.matrix);
    }
    flowers.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < waterLeaves.length; i++) {
      waterLeaves[i].rotation.z = 0.12 * Math.sin(seconds * 1.3 + i);
      waterLeaves[i].rotation.x = 0.09 * Math.sin(seconds * 1.61 - i);
    }
  };
}

function chapelWindows(model: T.Mesh, cast: T.MeshStandardMaterial) {
  const glass = new Model();
  const colours = [0x986b60, 0x6f88a4, 0xc2a372];
  for (const side of [-1, 1]) {
    for (let bay = 0; bay < 6; bay++) {
      const z = -0.422 + bay * 0.114;
      for (let row = 0; row < 3; row++) {
        for (const half of [-1, 1]) {
          glass.box(
            [0.003, 0.027, 0.016],
            [side * 0.265, 0.13 + row * 0.033, z + 0.011 * half],
            colours[(bay + row + (half + 1) / 2) % 3],
          );
        }
      }
    }
  }
  const time = { value: 0 };
  const stonework = cast.clone();
  stonework.onBeforeCompile = (shader) => {
    shader.uniforms.sunTime = time;
    shader.vertexShader =
      "varying float sunward;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n sunward=position.x*.8+position.y*.70+position.z*.57;",
      );
    shader.fragmentShader =
      "varying float sunward; uniform float sunTime;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
      float sun = smoothstep(-.4,.75,cos(3.1*sunward-1.96*sin(sunTime*.64)));
      diffuseColor.rgb *= mix(vec3(.64,.72,.79),vec3(1.30,1.13,.94),sun);`,
      );
  };
  model.material = stonework;
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.22,
    metalness: 0.31,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.windowTime = time;
    shader.vertexShader =
      "varying float nave;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n nave=position.z;",
      );
    shader.fragmentShader =
      "varying float nave; uniform float windowTime;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        "#include <color_fragment>\n diffuseColor.rgb *= .64+1.5*smoothstep(-.65,.94,cos(nave*5.4-windowTime*.55));",
      );
  };
  model.add(glass.finish(material));
  const doors = [-1, 1].map((side) => {
    const leaf = new Model();
    const center = -side * 0.029;
    leaf.box([0.058, 0.114, 0.009], [center, 0.057, 0], 0x54463b);
    leaf.box([0.039, 0.079, 0.005], [center, 0.066, 0.0055], 0x74634e);
    for (const y of [0.046, 0.083])
      leaf.box([0.039, 0.004, 0.006], [center, y, 0.006], 0x493d32);
    leaf.box([0.005, 0.02, 0.009], [-side * 0.047, 0.042, 0.008], brass);
    const hinge = leaf.finish(cast);
    hinge.position.set(side * 0.059, 0.052, 0.422);
    model.add(hinge);
    return hinge;
  });
  return (seconds: number) => {
    time.value = seconds;
    const open = T.MathUtils.smootherstep(
      0.5 + 0.5 * Math.sin(seconds * 0.92),
      0.1,
      0.84,
    );
    doors[0].rotation.y = -1.2 * open;
    doors[1].rotation.y = 1.15 * open;
  };
}

function bubbleTram(model: T.Mesh, material: T.MeshStandardMaterial) {
  // A sloping track carries the cabins round the observation deck. Each
  // capsule stays upright on its own mount as it travels over the incline.
  function trackPoint(angle: number): Point {
    return [
      0.028 + 0.158 * Math.cos(angle),
      1.016 + 0.032 * Math.cos(angle),
      0.136 * Math.sin(angle),
    ];
  }
  const evening = { value: 0 };
  const lattice = material.clone();
  lattice.onBeforeCompile = (shader) => {
    shader.uniforms.lightTime = evening;
    shader.vertexShader =
      "varying float deckHeight;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n deckHeight=position.y;",
      );
    shader.fragmentShader =
      "varying float deckHeight; uniform float lightTime;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float band = pow(.5+.5*cos(deckHeight*7. - lightTime*1.52),1.65);
        float latticeMask=smoothstep(.03,.11,deckHeight)*(1.-smoothstep(.97,1.03,deckHeight));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.14,.42,.52), .85*band*latticeMask);`,
      );
  };
  model.material = lattice;
  const rail = new Model();
  for (let i = 0; i < 64; i++)
    rail.rod(
      trackPoint((i * tau) / 64),
      trackPoint(((i + 1) * tau) / 64),
      0.005,
      slate,
      6,
    );
  model.add(rail.finish(material));
  const pod = new Model();
  pod.solid(
    new T.SphereGeometry(0.02, 16, 10).scale(1, 1.08, 1),
    0xa3bbc0,
    [0, 0.021, 0],
  );
  pod.post(0.02, 0.014, 0.012, [0, 0.01, 0], 0xc27040);
  pod.post(0.014, 0.016, 0.006, [0, 0.038, 0], stone);
  const cabin = pod.finish(material);
  const cabins = new T.InstancedMesh(cabin.geometry, material, 16);
  cabins.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const shades = [
    0xffffff, 0xb8c9c4, 0xd4ded8, 0xd8a378, 0xe7ece4, 0xc1cfca, 0xa9c9d1,
    0xe8bd96,
  ];
  const tint = new T.Color();
  for (let i = 0; i < cabins.count; i++)
    cabins.setColorAt(i, tint.set(shades[i % shades.length]));
  cabins.frustumCulled = false;
  const matrix = new T.Matrix4();
  model.add(cabins);
  return (seconds: number) => {
    evening.value = seconds;
    for (let i = 0; i < cabins.count; i++) {
      const angle = (i * tau) / cabins.count + seconds * 0.33;
      const x = Math.cos(angle);
      matrix.makeTranslation(
        0.028 + 0.158 * x,
        1.016 + 0.032 * x,
        0.136 * Math.sin(angle),
      );
      cabins.setMatrixAt(i, matrix);
    }
    cabins.instanceMatrix.needsUpdate = true;
  };
}

function mapleOnTheGreen(model: T.Mesh, cast: T.Material) {
  const tree = new Model();
  const bark = 0x6d5e4a;
  tree.rod([0, 0, 0], [0.002, 0.14, 0], 0.014, bark, 9);
  tree.rod([0.002, 0.13, 0], [-0.01, 0.258, 0], 0.009, bark, 7);
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4;
    const y = 0.12 + 0.013 * i;
    const tip: Point = [0.09 * Math.cos(a), y + 0.092, 0.069 * Math.sin(a)];
    tree.rod([0, y, 0], tip, 0.0055, bark);
    tree.rod(tip, [tip[0] * 0.77, tip[1] + 0.053, tip[2] * 0.82], 0.0035, bark);
  }
  // A five-lobed pressed maple leaf. Copies on the branches and the three
  // falling leaves share the same silhouette on both sides.
  const shape = new T.Shape();
  const edge = [
    [0, 1],
    [0.16, 0.5],
    [0.37, 0.66],
    [0.29, 0.26],
    [0.77, 0.52],
    [0.69, 0.26],
    [1, 0.29],
    [0.82, 0.01],
    [0.93, -0.11],
    [0.45, -0.31],
    [0.54, -0.5],
    [0.084, -0.41],
    [0.044, -0.78],
    [-0.033, -0.78],
    [-0.02, -0.4],
  ];
  shape.moveTo(0, 1);
  for (const [x, y] of edge.slice(1)) shape.lineTo(x, y);
  for (let i = 11; i >= 1; i--) shape.lineTo(-edge[i][0], edge[i][1]);
  shape.closePath();
  const leaf = new T.ShapeGeometry(shape);
  const tones = [0xdc9143, 0xe7b359, 0xb9663f, 0xd69c54, 0xb87748, 0xc8894d];
  for (let i = 0; i < 112; i++) {
    const a = i * 2.39996,
      h = (i + 0.5) / 112,
      r = Math.sqrt(1 - (h * 2 - 1) ** 2);
    const radii = 0.075 + 0.075 * (((i * 47) % 109) / 109);
    const s = 0.02 + (0.012 * ((i * 23) % 113)) / 113;
    tree.solid(
      leaf.clone().scale(s, s, s),
      tones[i % tones.length],
      [
        r * radii * Math.cos(a),
        0.164 + 0.225 * h,
        r * radii * 0.72 * Math.sin(a),
      ],
      [0.25 * Math.sin(a), a, 0.55 * Math.cos(a)],
    );
  }
  const maple = tree.finish(cast);
  maple.position.set(0.37, 0.009, 0.29);
  maple.scale.set(1.2, 1.47, 1.1);
  model.add(maple);
  const drifting = tones.slice(0, 3).map((tone, i) => {
    const form = new Model();
    const s = 0.049 - i * 0.004;
    form.solid(leaf.clone().scale(s, s, s), tone, [0, 0, 0]);
    form.rod([0, -s * 0.53, 0.001], [0, s * 0.7, 0.002], 0.0016, 0x9c7042, 4);
    const mesh = form.finish(cast);
    model.add(mesh);
    return mesh;
  });
  leaf.dispose();
  return (seconds: number) => {
    maple.rotation.z = 0.046 * Math.sin(seconds * 1.46);
    for (let i = 0; i < drifting.length; i++) {
      const t = (seconds * 0.214 + i / 3) % 1;
      const wind = t * tau;
      const leaf = drifting[i];
      leaf.position.set(
        0.41 - 0.92 * t + 0.085 * Math.sin(wind * 1.52 + i),
        0.066 + 0.48 * (1 - t) + 0.061 * Math.sin(wind * 1.31 + i),
        0.291 + 0.053 * Math.sin(wind + i * 0.74),
      );
      leaf.rotation.set(
        0.31 + 0.63 * Math.sin(wind * 2.1 + i),
        wind * 1.3 + i,
        wind + 0.48 * Math.sin(wind * 1.55),
      );
      leaf.scale.setScalar(
        T.MathUtils.smoothstep(t, 0, 0.07) *
          (1 - T.MathUtils.smoothstep(t, 0.89, 1)),
      );
    }
  };
}

function towerClock(model: T.Mesh, cast: T.Material) {
  const autumn = mapleOnTheGreen(model, cast);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.translate(128, 128);
  ctx.fillStyle = "#424b49";
  ctx.fillRect(-128, -128, 256, 256);
  ctx.fillStyle = "#e9e3ce";
  ctx.beginPath();
  ctx.arc(0, 0, 119, 0, tau);
  ctx.fill();
  ctx.fillStyle = "#454943";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold 25px Georgia, serif";
  const dial = [
    "XII",
    "I",
    "II",
    "III",
    "IIII",
    "V",
    "VI",
    "VII",
    "VIII",
    "IX",
    "X",
    "XI",
  ];
  for (let i = 0; i < dial.length; i++) {
    const a = (i * tau) / 12;
    ctx.fillText(dial[i], 90 * Math.sin(a), -90 * Math.cos(a));
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const material = new T.MeshBasicMaterial({ map, toneMapped: false });
  const directions = { value: new T.Vector4() };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.handDirections = directions;
    shader.fragmentShader =
      "uniform vec4 handDirections;\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `#include <map_fragment>
      vec2 p=(vMapUv-.5)*2.;
      vec2 h=handDirections.xy*.48, m=handDirections.zw*.69;
      float d=min(length(p-h*clamp(dot(p,h)/dot(h,h),0.,1.))-.045,
                  length(p-m*clamp(dot(p,m)/dot(m,m),0.,1.))-.033);
      float aa=max(fwidth(p.x),fwidth(p.y))*.60;
      diffuseColor.rgb=mix(vec3(.038,.052,.047),diffuseColor.rgb,smoothstep(-aa,aa,d));`,
      );
  };
  const faces = [];
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    faces.push(
      new T.CircleGeometry(0.083, 56)
        .rotateY(a)
        .translate(0.134 * Math.sin(a), 0.666, 0.05 + 0.134 * Math.cos(a)),
    );
  }
  model.add(new T.Mesh(mergeGeometries(faces)!, material));
  faces.forEach((face) => face.dispose());
  const localTime = new Intl.DateTimeFormat("en-GB", {
    timeZone: "America/New_York",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  let lastMinute = -1,
    hours = 0,
    minutes = 0;
  return (seconds: number) => {
    autumn(seconds);
    const now = Date.now();
    const utcMinute = Math.floor(now / 60000);
    if (utcMinute !== lastMinute) {
      const local = localTime.format(now);
      hours = Number(local.slice(0, 2));
      minutes = Number(local.slice(3, 5));
      lastMinute = utcMinute;
    }
    const minute = minutes + (now % 60000) / 60000;
    const h = ((hours + minute / 60) * tau) / 12,
      m = (minute * tau) / 60;
    directions.value.set(Math.sin(h), Math.cos(h), Math.sin(m), Math.cos(m));
  };
}

export async function createLandmarks() {
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.23,
    roughness: 0.49,
    side: T.DoubleSide,
  });
  const hotPot = await createChengduHotPot();
  const models: T.Object3D[] = [hotPot.group];
  const animate = [hotPot.animate];
  for (const [make, motion] of [
    [kunshan, lakeLotus],
    [durham, chapelWindows],
    [guangzhou, bubbleTram],
    [hanover, towerClock],
  ] as const) {
    await nextFrame();
    const model = make().finish(material);
    models.push(model);
    animate.push(motion(model, material));
  }
  animate.forEach((update) => update(0));
  return { models, animate };
}
