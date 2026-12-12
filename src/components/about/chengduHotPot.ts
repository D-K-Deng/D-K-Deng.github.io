import * as T from "three";
import { Model, type Point } from "./miniatureCasting";
import { nextFrame } from "./nextFrame";

const tau = 2 * Math.PI;
const soupY = 0.462;

function lathe(section: number[][]) {
  return new T.LatheGeometry(
    section.map(([r, y]) => new T.Vector2(r, y)),
    112,
  );
}

function ring(radius: number, wire: number) {
  return new T.TorusGeometry(radius, wire, 10, 100).rotateX(Math.PI / 2);
}

function copperBody() {
  const copper = new T.MeshStandardMaterial({
    color: 0xb76e4e,
    metalness: 0.86,
    roughness: 0.34,
  });
  copper.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec2 copperUV;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n copperUV=vec2(uv.x,position.y);",
      );
    shader.fragmentShader =
      "varying vec2 copperUV;\n" +
      shader.fragmentShader.replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
      vec2 cell=copperUV*vec2(46.,26.);
      cell.x+=.5*mod(floor(cell.y),2.);
      vec2 d=fract(cell)-.5;
      float hammered=-.0036*pow(max(0.,1.-3.8*dot(d,d)),2.);
      vec3 tx=dFdx(-vViewPosition), ty=dFdy(-vViewPosition);
      vec3 ax=cross(ty,normal), ay=cross(normal,tx);
      float area=dot(tx,ax);
      normal=normalize(max(abs(area),1.e-9)*normal-sign(area)*(dFdx(hammered)*ax+dFdy(hammered)*ay));`,
      );
  };
  return new T.Mesh(
    lathe([
      [0.005, 0.124],
      [0.28, 0.124],
      [0.352, 0.143],
      [0.419, 0.171],
      [0.476, 0.216],
      [0.528, 0.271],
      [0.567, 0.344],
      [0.59, 0.411],
      [0.597, 0.467],
      [0.584, 0.485],
      [0.57, 0.462],
      [0.547, 0.38],
      [0.475, 0.239],
      [0.335, 0.158],
      [0.005, 0.152],
    ]),
    copper,
  );
}

function potHardware(group: T.Group, bowl: T.Group) {
  const metal = new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.79,
    roughness: 0.29,
  });
  const warmer = new Model();
  warmer.solid(
    lathe([
      [0.004, 0.008],
      [0.325, 0.008],
      [0.347, 0.019],
      [0.354, 0.035],
      [0.346, 0.052],
      [0.314, 0.058],
      [0.304, 0.097],
      [0.326, 0.131],
      [0.354, 0.147],
      [0.357, 0.164],
      [0.322, 0.173],
      [0.004, 0.168],
    ]),
    0x3f3933,
    [0, 0, 0],
  );
  warmer.solid(ring(0.339, 0.006), 0xbca27e, [0, 0.038, 0]);
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12;
    const at: Point = [0.315 * Math.sin(a), 0.092, 0.315 * Math.cos(a)];
    warmer.box([0.081, 0.023, 0.007], at, 0x211d1b, [0, a, 0]);
    warmer.box([0.053, 0.004, 0.009], [at[0], 0.087, at[2]], 0x9a522d, [
      0,
      a,
      0,
    ]);
  }
  group.add(warmer.finish(metal));
  bowl.add(copperBody());
  const trim = new Model();
  trim.solid(ring(0.59, 0.0165), 0xd7b897, [0, 0.479, 0]);
  trim.solid(ring(0.584, 0.006), 0x79543d, [0, 0.418, 0]);
  trim.solid(ring(0.582, 0.006), 0xd49965, [0, 0.4, 0]);
  for (const side of [-1, 1]) {
    const points: Point[] = [
      [0.55, 0.367, -0.16],
      [0.61, 0.405, -0.174],
      [0.707, 0.482, -0.172],
      [0.753, 0.507, -0.119],
      [0.759, 0.509, 0.015],
      [0.749, 0.502, 0.138],
      [0.705, 0.473, 0.179],
      [0.617, 0.408, 0.168],
      [0.55, 0.367, 0.148],
    ];
    const handle = new T.CatmullRomCurve3(
      points.map(([x, y, z]) => new T.Vector3(x * side, y, z)),
    );
    trim.solid(
      new T.TubeGeometry(handle, 38, 0.019, 10, false),
      0xb8935d,
      [0, 0, 0],
    );
    for (const z of [-0.153, 0.146]) {
      const lug = new T.SphereGeometry(1, 16, 10).scale(0.031, 0.045, 0.047);
      trim.solid(lug, 0x9a7357, [side * 0.55, 0.36, z]);
      trim.solid(new T.SphereGeometry(0.011, 12, 8), 0xd5b68a, [
        side * 0.578,
        0.36,
        z,
      ]);
    }
  }
  bowl.add(trim.finish(metal));
  const chopsticks = new Model();
  for (const z of [-0.278, -0.224]) {
    const a: Point = [-0.634, 0.513, z + 0.093],
      b: Point = [0.699, 0.513, z - 0.093];
    const delta = new T.Vector3(b[0] - a[0], 0, b[2] - a[2]);
    const wood = new T.CylinderGeometry(0.013, 0.006, delta.length(), 12);
    wood.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        delta.normalize(),
      ),
    );
    chopsticks.solid(wood, 0x503224, [(a[0] + b[0]) / 2, 0.513, z]);
    for (const x of [0.557, 0.588]) {
      const stripeStart: Point = [
        x,
        0.513,
        z + 0.093 - ((x + 0.634) * 0.186) / 1.333,
      ];
      chopsticks.rod(
        stripeStart,
        [x + 0.012, 0.513, stripeStart[2] - 0.0017],
        0.0135,
        0xc3a67c,
        10,
      );
    }
  }
  bowl.add(
    chopsticks.finish(
      new T.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.4,
        metalness: 0.12,
      }),
    ),
  );
}

// A rolling surface carries a darker stock beneath islands of bright chili oil.
// Displaced normals move the reflections with the broth even when the mouse is still.
function brothSurface(time: { value: number }) {
  const surface = new T.MeshPhysicalMaterial({
    roughness: 0.28,
    metalness: 0,
    specularIntensity: 0.26,
    clearcoat: 0.045,
    clearcoatRoughness: 0.19,
  });
  const wave = `
    uniform float simmerTime;
    varying vec2 stockXY;
    float swell(vec2 p) {
      return .006*sin(13.*p.x+7.*p.y+simmerTime*2.3)
           +.0035*sin(28.*p.y-4.*p.x-simmerTime*3.0)
           +.003*sin(length(p+vec2(.09,-.11))*26.-simmerTime*3.7);
    }
    `;
  surface.onBeforeCompile = (shader) => {
    shader.uniforms.simmerTime = time;
    shader.vertexShader =
      wave +
      shader.vertexShader
        .replace(
          "#include <beginnormal_vertex>",
          `#include <beginnormal_vertex>
        vec2 p=position.xz, e=vec2(.0035,0.);
        objectNormal=normalize(vec3(swell(p-e)-swell(p+e),.007,swell(p-e.yx)-swell(p+e.yx)));`,
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
        stockXY=position.xz;
        transformed.y+=swell(stockXY);`,
        );
    shader.fragmentShader =
      `
      uniform float simmerTime; varying vec2 stockXY;
      float grain(vec2 p) {
        p=fract(p*vec2(.1031,.11369));
        p+=dot(p,p.yx+33.33);
        return fract((p.x+p.y)*p.x);
      }
      float oilNoise(vec2 p) {
        vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(grain(i),grain(i+vec2(1,0)),f.x),
                   mix(grain(i+vec2(0,1)),grain(i+1.),f.x),f.y);
      }
      ` +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        vec2 p=stockXY; float t=simmerTime;
        vec2 eddy=vec2(sin(p.y*7.+t*.46),cos(p.x*6.-t*.51));
        vec2 q=p*7.6+.85*eddy+.36*vec2(sin(t*.31+p.x*3.),cos(t*.36+p.y*4.));
        vec2 curl=vec2(oilNoise(q+1.9),oilNoise(q-.8));
        float oil=.58*oilNoise(q+curl*2.8)+.28*oilNoise(q*2.35+eddy)+.14*oilNoise(q*5.7);
        float seam=1.-smoothstep(.005,.028,abs(oil-.56));
        vec3 stock=mix(vec3(.12,.0029,.0013),vec3(.46,.020,.0025),smoothstep(.24,.57,oil));
        stock=mix(stock,vec3(.74,.142,.009),smoothstep(.53,.67,oil)*.87);
        float fleck=oilNoise(58.*p+.21*eddy);
        stock*=1.-.52*smoothstep(.69,.88,fleck);
        stock+=vec3(.14,.037,.002)*seam;
        diffuseColor.rgb=stock;`,
      );
  };
  const soup = new T.Mesh(
    new T.RingGeometry(0.0001, 0.572, 96, 24).rotateX(-Math.PI / 2),
    surface,
  );
  soup.position.y = soupY;
  return soup;
}

function chilli() {
  const vertices: number[] = [],
    indices: number[] = [];
  const rows = 24,
    segments = 14;
  for (let i = 0; i <= rows; i++) {
    const t = i / rows;
    const r =
      0.035 *
        Math.pow(1 - t, 0.8) *
        (0.6 + 0.6 * Math.sin((Math.min(1, t * 2.7) * Math.PI) / 2)) +
      0.0008;
    for (let j = 0; j <= segments; j++) {
      const a = (tau * j) / segments;
      const skin =
        r *
        (1 +
          0.095 * Math.sin(5 * a + 4 * t) +
          0.042 * Math.sin(t * 46 + 3 * a));
      vertices.push(
        -0.123 + 0.274 * t,
        0.013 * Math.sin(t * Math.PI * 1.6) + skin * Math.sin(a),
        0.049 * Math.sin(Math.PI * t) - 0.055 * t * t + skin * Math.cos(a),
      );
    }
    if (i < rows)
      for (let j = 0; j < segments; j++) {
        const n = i * (segments + 1) + j,
          m = n + segments + 1;
        indices.push(n, m, n + 1, m, m + 1, n + 1);
      }
  }
  const pod = new T.BufferGeometry();
  pod.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  pod.setIndex(indices);
  pod.computeVertexNormals();
  const ingredient = new Model();
  ingredient.solid(pod, 0x991d15, [0, 0, 0]);
  ingredient.solid(
    new T.SphereGeometry(1, 12, 8).scale(0.023, 0.021, 0.022),
    0x77703d,
    [-0.124, 0.003, 0],
  );
  ingredient.rod([-0.127, 0.004, 0], [-0.143, 0.018, -0.008], 0.007, 0x806b3a);
  ingredient.rod(
    [-0.143, 0.018, -0.008],
    [-0.162, 0.018, -0.021],
    0.004,
    0x8f7845,
  );
  return ingredient;
}

function lotusSlice() {
  const face = new T.Shape();
  const radius = 0.116;
  for (let i = 0; i <= 96; i++) {
    const a = (i * tau) / 96,
      r = radius * (1 + 0.025 * Math.sin(7 * a));
    if (i === 0) face.moveTo(r, 0);
    else face.lineTo(r * Math.cos(a), r * 0.83 * Math.sin(a));
  }
  for (let i = 0; i < 7; i++) {
    const a = (i * tau) / 7 + 0.12,
      hole = new T.Path();
    hole.absellipse(
      0.068 * Math.cos(a),
      0.055 * Math.sin(a),
      0.024,
      0.016,
      0,
      tau,
      true,
      a,
    );
    face.holes.push(hole);
  }
  const center = new T.Path();
  center.absellipse(0, 0, 0.008, 0.007, 0, tau, true, 0);
  face.holes.push(center);
  const cut = new T.ExtrudeGeometry(face, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.0025,
    bevelSize: 0.0025,
    bevelSegments: 2,
    curveSegments: 9,
  });
  cut.rotateX(-Math.PI / 2);
  const root = new Model();
  root.solid(cut, 0xe2bf87, [0, -0.012, 0]);
  return root;
}

function spices() {
  const garnish = new Model();
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8;
    const pod = new T.SphereGeometry(1, 12, 8).scale(0.012, 0.011, 0.032);
    garnish.solid(
      pod,
      0x844b2d,
      [0.026 * Math.sin(a), 0, 0.026 * Math.cos(a)],
      [0.16, a, 0],
    );
    const seed = new T.SphereGeometry(1, 9, 7).scale(0.005, 0.004, 0.019);
    garnish.solid(
      seed,
      0x563529,
      [0.029 * Math.sin(a), 0.01, 0.029 * Math.cos(a)],
      [0.16, a, 0],
    );
  }
  return garnish;
}

function springOnion() {
  const piece = new Model();
  piece.solid(
    new T.CylinderGeometry(0.018, 0.024, 0.107, 16, 1, true),
    0x7e974a,
    [0, 0, 0],
    [1.2, 0.16, 0.12],
  );
  piece.solid(
    new T.RingGeometry(0.012, 0.018, 16).rotateX(-Math.PI / 2),
    0xb6bd73,
    [0.002, 0.019, 0.05],
    [1.2, 0.16, 0.12],
  );
  piece.solid(
    new T.CylinderGeometry(0.015, 0.014, 0.078, 12, 1, true),
    0x667f43,
    [0.022, -0.007, -0.037],
    [1.28, -0.46, 0.02],
  );
  return piece;
}

// Curl three wisps through the space above the stock. One strip per plume,
// with soft edges and a moving crest instead of a cloud of particle sprites.
function steam(time: { value: number }) {
  const vapor = new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  vapor.onBeforeCompile = (shader) => {
    shader.uniforms.simmerTime = time;
    shader.vertexShader =
      "uniform float simmerTime; varying vec3 wisp;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
        float lane = float(gl_InstanceID);
        float age = fract(simmerTime * (.41 + .046 * lane) + .38 * lane);
        float height = uv.y;
        float curl = sin(8. * height - simmerTime * 2.6 + lane * 4.);
        vec3 transformed = position;
        transformed.x = .08 * curl * height + position.x * (.078 + .25 * height);
        transformed.y = height * (.43 + .16 * sin(2.8 * lane)) + .18 * age;
        wisp = vec3(uv, age);`,
      );
    shader.fragmentShader =
      "varying vec3 wisp;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
        float d = abs(wisp.x - .5);
        float density = sin(3.14159 * wisp.z) * sin(3.14159 * wisp.y);
        diffuseColor.rgb = mix(vec3(1.,.94,.83), vec3(.39,.31,.24), smoothstep(.04, .28, d));
        diffuseColor.a = .29 * density * (1. - smoothstep(.015, .44, d));`,
      );
  };
  const plumes = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1, 1, 20),
    vapor,
    3,
  );
  const matrix = new T.Matrix4();
  for (let i = 0; i < 3; i++)
    plumes.setMatrixAt(
      i,
      matrix.makeTranslation((i - 1) * 0.225, 0.475, 0.18 - 0.08 * i),
    );
  return plumes;
}

export async function createChengduHotPot() {
  const group = new T.Group();
  const bowl = new T.Group();
  // The low warmer cradles the vessel at a display angle so the broth and the
  // rolled lip are visible in the same three-quarter view as the globe.
  bowl.rotation.x = 0.3;
  bowl.position.y = 0.018;
  group.add(bowl);
  potHardware(group, bowl);
  const time = { value: 0 };
  bowl.add(brothSurface(time));
  group.add(steam(time));
  await nextFrame();
  const wet = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.38,
    metalness: 0.035,
    side: T.DoubleSide,
  });
  const pepper = chilli().finish(wet),
    lotus = lotusSlice().finish(wet),
    onion = springOnion().finish(wet);
  const star = spices().finish(wet);
  const ingredients = [
    { mesh: pepper, x: -0.3, z: 0.22, a: 0.38, s: 1.03 },
    { mesh: pepper.clone(), x: 0.325, z: 0.13, a: 2.35, s: 1.1 },
    { mesh: pepper.clone(), x: 0.0, z: -0.27, a: -0.6, s: 0.9 },
    { mesh: pepper.clone(), x: -0.39, z: -0.12, a: -0.96, s: 0.8 },
    { mesh: lotus, x: 0.175, z: -0.12, a: 0.44, s: 1.02 },
    { mesh: lotus.clone(), x: -0.055, z: 0.29, a: -1.5, s: 0.83 },
    { mesh: star, x: 0.145, z: 0.258, a: 0.45, s: 1 },
    { mesh: onion, x: -0.19, z: -0.18, a: 1.09, s: 1.1 },
    { mesh: onion.clone(), x: 0.37, z: -0.162, a: -0.8, s: 0.93 },
  ];
  ingredients.forEach(({ mesh, s }) => {
    mesh.scale.setScalar(s);
    bowl.add(mesh);
  });
  const simmer = boilingOil(bowl);
  function animate(seconds: number) {
    time.value = seconds;
    for (let i = 0; i < ingredients.length; i++) {
      const { mesh, x, z, a } = ingredients[i];
      mesh.position.set(
        x + 0.007 * Math.sin(seconds * 1.6 + i),
        soupY + 0.005 + 0.007 * Math.sin(seconds * 2.5 + i * 1.6),
        z + 0.008 * Math.cos(seconds * 1.13 + i),
      );
      mesh.rotation.set(
        0.07 * Math.sin(seconds * 1.7 + i),
        a + 0.085 * Math.cos(seconds * 0.81 + i),
        0.05 * Math.cos(seconds * 2 + i),
        "YXZ",
      );
    }
    simmer(seconds);
  }
  animate(0);
  return { group, animate };
}

// Every vent first swells above the stock, throws an oil bead on a short
// ballistic arc, then sends a capillary ring outwards from its landing point.
function boilingOil(bowl: T.Group) {
  const vents = [
    [-0.251, 0.034, 0.21, 0.033, 1.52, 0.1],
    [0.015, 0.135, 0.27, 0.039, 1.72, 0.43],
    [0.268, -0.012, 0.2, 0.032, 1.63, 0.76],
    [-0.074, -0.165, 0.24, 0.036, 1.92, 0.23],
    [0.178, 0.355, 0.13, 0.025, 1.41, 0.54],
    [-0.317, -0.221, 0.15, 0.026, 1.59, 0.37],
    [0.011, -0.375, 0.17, 0.028, 1.86, 0.68],
    [-0.21, 0.345, 0.16, 0.026, 1.36, 0.9],
  ];
  const bead = new T.MeshPhysicalMaterial({
    color: 0xbc4012,
    metalness: 0,
    roughness: 0.17,
    clearcoat: 0.42,
    clearcoatRoughness: 0.14,
    transparent: true,
    depthWrite: false,
    opacity: 0.88,
  });
  bead.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `float beadRim=1.-abs(dot(normal,normalize(vViewPosition)));
       outgoingLight=mix(outgoingLight,vec3(.58,.105,.006),.17+.15*beadRim);
       diffuseColor.a*=.72+.27*beadRim;
       #include <opaque_fragment>`,
    );
  };
  const beads = new T.InstancedMesh(
    new T.SphereGeometry(1, 12, 8),
    bead,
    vents.length * 3 + 28,
  );
  const wakeGeometry = new T.TorusGeometry(1, 0.035, 5, 24).rotateX(
    -Math.PI / 2,
  );
  const strength = new T.InstancedBufferAttribute(
    new Float32Array(vents.length * 2),
    1,
  );
  wakeGeometry.setAttribute("wakeStrength", strength);
  const wave = new T.MeshStandardMaterial({
    color: 0xf2a64a,
    roughness: 0.29,
    metalness: 0.13,
    transparent: true,
    depthWrite: false,
  });
  wave.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "attribute float wakeStrength; varying float ringAlpha;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n ringAlpha=wakeStrength;",
      );
    shader.fragmentShader =
      "varying float ringAlpha;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        "#include <color_fragment>\n diffuseColor.a*=ringAlpha;",
      );
  };
  const rings = new T.InstancedMesh(wakeGeometry, wave, vents.length * 2);
  for (const mesh of [beads, rings]) {
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    bowl.add(mesh);
  }
  strength.setUsage(T.DynamicDrawUsage);
  const part = new T.Object3D();
  return (seconds: number) => {
    beads.count = rings.count = 0;
    for (let i = 0; i < vents.length; i++) {
      const [x, z, h, r, period, offset] = vents[i];
      const phase = (seconds / period + offset) % 1;
      const driftX = 0.038 * Math.cos(2.4 * i),
        driftZ = 0.039 * Math.sin(2.4 * i);
      const air = T.MathUtils.clamp((phase - 0.23) / 0.42, 0, 1);
      const cap =
        T.MathUtils.smoothstep(phase, 0, 0.22) *
        (1 - T.MathUtils.smoothstep(phase, 0.23, 0.28));
      part.position.set(x, soupY - 0.003, z);
      part.scale.set(1.75 * r * cap, 1.15 * r * cap, 1.55 * r * cap);
      part.updateMatrix();
      if (cap > 0.01) beads.setMatrixAt(beads.count++, part.matrix);
      const visible =
        T.MathUtils.smoothstep(phase, 0.215, 0.255) *
        (1 - T.MathUtils.smoothstep(phase, 0.632, 0.667));
      const drop = 0.83 * r * visible,
        elongation = 1 + 1.1 * Math.abs(1 - 2 * air);
      part.position.set(
        x + air * driftX,
        soupY + 0.008 + 4 * h * air * (1 - air),
        z + air * driftZ,
      );
      const waist = drop / Math.sqrt(elongation);
      part.scale.set(waist, drop * elongation, waist);
      part.updateMatrix();
      if (visible > 0.01) beads.setMatrixAt(beads.count++, part.matrix);
      const smallAir = T.MathUtils.clamp((phase - 0.265) / 0.29, 0, 1);
      const little =
        0.46 *
        r *
        T.MathUtils.smoothstep(phase, 0.255, 0.286) *
        (1 - T.MathUtils.smoothstep(phase, 0.535, 0.57));
      part.position.set(
        x - 0.038 * smallAir,
        soupY + 0.006 + 2.46 * h * smallAir * (1 - smallAir),
        z + 0.035 * smallAir,
      );
      part.scale.set(little, 1.17 * little, little);
      part.updateMatrix();
      if (little > 0.001) beads.setMatrixAt(beads.count++, part.matrix);
      for (let j = 0; j < 2; j++) {
        const t = T.MathUtils.clamp(
          (phase - 0.631 - j * 0.06) / (0.35 - j * 0.05),
          0,
          1,
        );
        if (t === 0 || t === 1) continue;
        const radius = 0.014 + 0.103 * t;
        part.position.set(x + driftX, soupY + 0.011, z + driftZ);
        part.scale.set(radius, 0.26 * radius, radius * 0.93);
        part.updateMatrix();
        rings.setMatrixAt(rings.count, part.matrix);
        strength.setX(
          rings.count++,
          0.77 *
            (1 - j * 0.31) *
            T.MathUtils.smoothstep(t, 0, 0.1) *
            (1 - T.MathUtils.smoothstep(t, 0.28, 1)),
        );
      }
    }
    // Small surface blisters along the pot wall keep the simmer continuous
    // while the larger beads are in flight or their impact rings are fading.
    for (let i = 0; i < 28; i++) {
      const a = i * 2.39996;
      const distance = 0.38 + (0.133 * ((i * 11) % 27)) / 27;
      const phase = (seconds * (0.72 + 0.2 * (i % 4)) + i * 0.157) % 1;
      const dome =
        Math.sin(Math.PI * phase) ** 0.85 * (0.011 + 0.006 * (i % 3));
      part.position.set(
        distance * Math.cos(a),
        soupY + 0.003,
        distance * Math.sin(a),
      );
      part.scale.set(dome, dome * 0.64, dome);
      part.updateMatrix();
      beads.setMatrixAt(beads.count++, part.matrix);
    }
    beads.instanceMatrix.needsUpdate = true;
    rings.instanceMatrix.needsUpdate = true;
    strength.needsUpdate = true;
  };
}
