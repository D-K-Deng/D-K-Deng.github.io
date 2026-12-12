import * as T from "three";
import { createLandmarks } from "./cityLandmarks";
import { makeAirliner, makeCompass } from "./globeDetails";
import { contactShade } from "./contactShade";
import { nextFrame } from "./nextFrame";

const rad = Math.PI / 180;
const tau = Math.PI * 2;
const sphereRadius = 0.93;
// Longitudes are unwrapped so the transpacific passages rotate continuously.
const stations = [
  [30.57, 104.07],
  [31.38, 120.98],
  [36, 281.06],
  [22.9, 113.48],
  [43.7, 287.71],
];
const up = new T.Vector3(0, 1, 0);
function location(lat: number, lon: number) {
  return new T.Vector3(
    Math.cos(lat * rad) * Math.cos(lon * rad),
    Math.sin(lat * rad),
    -Math.cos(lat * rad) * Math.sin(lon * rad),
  );
}
function metal(color: number, roughness: number, metalness = 0.74) {
  return new T.MeshStandardMaterial({ color, roughness, metalness });
}
function turned(profile: number[][], material: T.Material) {
  return new T.Mesh(
    new T.LatheGeometry(
      profile.map(([x, y]) => new T.Vector2(x, y)),
      72,
    ),
    material,
  );
}
function cable(a: T.Vector3, b: T.Vector3, r: number, mat: T.Material) {
  const delta = b.clone().sub(a);
  const mesh = new T.Mesh(
    new T.CylinderGeometry(r, r, delta.length(), 12),
    mat,
  );
  mesh.quaternion.setFromUnitVectors(up, delta.normalize());
  mesh.position.copy(a).lerp(b, 0.5);
  return mesh;
}

// Short great-circle routes with a small clearance above the printed sphere.
class Passage extends T.Curve<T.Vector3> {
  private a: T.Vector3;
  private b: T.Vector3;
  private arc: number;
  readonly axis: T.Vector3;
  constructor(from: number[], to: number[]) {
    super();
    this.a = location(from[0], from[1]);
    this.b = location(to[0], to[1]);
    this.arc = this.a.angleTo(this.b);
    this.axis = new T.Vector3().crossVectors(this.a, this.b).normalize();
  }
  getPoint(t: number, target = new T.Vector3()) {
    target
      .copy(this.a)
      .multiplyScalar(Math.sin((1 - t) * this.arc))
      .addScaledVector(this.b, Math.sin(t * this.arc))
      .normalize();
    return target.multiplyScalar(
      sphereRadius +
        0.009 +
        0.036 * Math.sin(t * Math.PI) * Math.sin(this.arc / 2),
    );
  }
}

export async function createTravelGlobe(map: T.Texture) {
  const group = new T.Group();
  const silk = metal(0xb7b2a2, 0.32);
  const brass = metal(0xc59958, 0.26);
  const dark = metal(0x434b48, 0.41, 0.47);
  const porcelain = metal(0xd3d5cb, 0.47, 0.18);
  const ink = metal(0xd88336, 0.34, 0.36);
  const enamel = metal(0x2e625e, 0.4, 0.27);

  // Both the instrument and its interchangeable architectural specimen sit on
  // one turned oval foot. Their decks are at the same physical level.
  const base = turned(
    [
      [0, -1.276],
      [0.94, -1.276],
      [0.988, -1.26],
      [1, -1.244],
      [1, -1.214],
      [0.992, -1.202],
      [0.967, -1.199],
      [0.967, -1.19],
      [0.951, -1.178],
      [0, -1.178],
    ],
    porcelain,
  );
  base.scale.set(1.48, 1, 0.63);
  base.position.set(0.05, 0, 0.18);
  group.add(base);
  const inlay = turned(
    [
      [0.982, -1.258],
      [0.994, -1.252],
      [0.996, -1.241],
      [0.994, -1.238],
    ],
    brass,
  );
  inlay.scale.copy(base.scale);
  inlay.position.copy(base.position);
  group.add(inlay);

  const bearing = new T.Group();
  bearing.position.set(-0.48, 0.052, -0.08);
  bearing.rotation.z = -0.19;
  group.add(bearing);
  const earth = new T.Group();
  bearing.add(earth);
  // Natural Earth 1:50m SRTM shaded relief, 1:50m land and lakes.
  // The relief is already shaded on the printed map. The shader lays down
  // antialiased graticules at display resolution on top of that print.
  const chart = new T.MeshStandardMaterial({
    map,
    roughness: 0.54,
    metalness: 0.09,
  });
  chart.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      `
      #include <map_fragment>
      float sea = 1.-smoothstep(-.025,.04,diffuseColor.r-diffuseColor.b);
      diffuseColor.rgb *= mix(vec3(1.07,1.015,.98),vec3(.64,.88,.94),sea);
      vec2 graticule=vMapUv*vec2(24.,12.);
      vec2 line=abs(fract(graticule-.5)-.5)/max(fwidth(graticule), vec2(.001));
      float ruling=1.-smoothstep(.0,1.,min(line.x,line.y));
      diffuseColor.rgb*=1.-.20*ruling;
      float equator = abs(vMapUv.y-.5) / max(fwidth(vMapUv.y), .00001);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.43,.25,.1),.58*(1.-smoothstep(0.,1.5,equator)));
    `,
    );
  };
  const printedEarth = new T.Mesh(
    new T.SphereGeometry(sphereRadius, 104, 64),
    chart,
  );
  printedEarth.name = "printed-earth";
  earth.add(printedEarth);

  const halo = new T.Group();
  halo.rotation.y = 0.22;
  bearing.add(halo);
  const rim = new T.Shape();
  rim.absarc(0, 0, 1.046, Math.PI / 2, Math.PI * 1.5, false);
  rim.absarc(0, 0, 1.006, Math.PI * 1.5, Math.PI / 2, true);
  rim.closePath();
  const meridian = new T.Mesh(
    new T.ExtrudeGeometry(rim, {
      depth: 0.04,
      curveSegments: 54,
      bevelThickness: 0.006,
      bevelSize: 0.004,
      bevelSegments: 2,
    }),
    silk,
  );
  meridian.position.z = -0.02;
  halo.add(meridian);
  const ticks = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), dark, 89);
  const tick = new T.Object3D();
  for (let i = 0; i < 89; i++) {
    const a = (92 + i * 2) * rad,
      length = i % 5 === 4 ? 0.027 : 0.012;
    tick.position.set(
      Math.cos(a) * (1.011 + length / 2),
      Math.sin(a) * (1.011 + length / 2),
      0.029,
    );
    tick.scale.set(length, 0.0038, 0.0018);
    tick.rotation.z = a;
    tick.updateMatrix();
    ticks.setMatrixAt(i, tick.matrix);
  }
  halo.add(ticks);
  for (const sign of [-1, 1]) {
    const bearingPin = turned(
      [
        [0, 0],
        [0.028, 0],
        [0.034, 0.006],
        [0.034, 0.029],
        [0.022, 0.034],
        [0.022, 0.08],
        [0.043, 0.081],
        [0.046, 0.093],
        [0.04, 0.099],
        [0, 0.1],
      ],
      brass,
    );
    bearingPin.position.y = sign * 0.924;
    bearingPin.scale.y = sign;
    bearing.add(bearingPin);
  }
  const cradle = turned(
    [
      [0.336, -1.177],
      [0.35, -1.165],
      [0.341, -1.142],
      [0.245, -1.128],
      [0.148, -1.114],
      [0.074, -1.071],
      [0.057, -1.013],
      [0.056, -0.965],
      [0.078, -0.953],
      [0.066, -0.934],
      [0, -0.934],
    ],
    silk,
  );
  cradle.position.set(-0.672, 0, -0.08);
  group.add(cradle);
  const shade = contactShade(0x362f25);
  const stemShade = shade(0.58, 0.39, 0.45);
  stemShade.position.set(-0.665, -1.176, -0.05);
  const stageShade = shade(0.78, 0.45, 0.45);
  stageShade.position.set(0.715, -1.176, 0.345);
  group.add(stemShade, stageShade);

  const dots = stations.map(([lat, lon]) => {
    const n = location(lat, lon),
      marker = new T.Group();
    marker.position.copy(n).multiplyScalar(sphereRadius + 0.003);
    marker.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), n);
    const collar = new T.Mesh(new T.TorusGeometry(0.021, 0.004, 8, 32), brass);
    const stone = new T.Mesh(new T.SphereGeometry(0.0105, 14, 10), enamel);
    stone.position.z = 0.004;
    marker.add(collar, stone);
    earth.add(marker);
    return marker;
  });
  await nextFrame();
  const aircraft = makeAirliner();
  earth.add(aircraft);
  const arcs = stations.slice(1).map((to, i) => new Passage(stations[i], to));
  const routes = arcs.map((path) => {
    const arc = new T.Mesh(new T.TubeGeometry(path, 94, 0.0052, 5, false), ink);
    earth.add(arc);
    return arc;
  });
  // The locator expands in the tangent plane of the current city. The map
  // itself remains on the meridian reached by scrolling.
  const locatorInk = new T.MeshBasicMaterial({
    color: 0x347770,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  const locator = new T.Mesh(new T.RingGeometry(0.035, 0.041, 56), locatorInk);
  earth.add(locator);

  // A little rotary display stage brings each silhouette up after arrival.
  const platform = new T.Group();
  platform.position.set(0.73, -1.176, 0.41);
  group.add(platform);
  const pad = turned(
    [
      [0, 0],
      [0.62, 0],
      [0.66, 0.014],
      [0.674, 0.03],
      [0.671, 0.066],
      [0.655, 0.078],
      [0.61, 0.084],
      [0, 0.084],
    ],
    silk,
  );
  pad.scale.z = 0.65;
  platform.add(pad);
  const top = turned(
    [
      [0, 0.083],
      [0.604, 0.083],
      [0.611, 0.087],
      [0.604, 0.095],
      [0, 0.095],
    ],
    porcelain,
  );
  top.scale.z = 0.65;
  platform.add(top);
  const line = turned(
    [
      [0.669, 0.038],
      [0.676, 0.041],
      [0.675, 0.05],
      [0.669, 0.052],
    ],
    brass,
  );
  line.scale.z = 0.65;
  platform.add(line);
  const { dial, pointer } = makeCompass();
  platform.add(dial);
  const contact = shade(0.56, 0.33, 0.53);
  contact.position.y = 0.098;
  platform.add(contact);
  await nextFrame();
  const { models: landmarks, animate: animateLandmark } =
    await createLandmarks();
  for (const mini of landmarks) platform.add(mini);
  const scales = [0.86, 0.91, 0.97, 0.99, 0.91];
  const viewpoints = [-0.26, -0.32, -0.65, -0.31, -0.31];
  const displaySweep = [0.07, 0.09, 0.14, 0.065, 0.12];
  // A slim radial line connects the two stations on the instrument deck.
  const rail = cable(
    new T.Vector3(-0.365, -1.157, 0.21),
    new T.Vector3(0.24, -1.157, 0.39),
    0.013,
    brass,
  );
  group.add(rail);

  let station = 0;
  let arrival = 1;
  let settledLongitude = 0;
  let heading = 0;
  let bank = 0;
  const right = new T.Vector3(),
    normal = new T.Vector3(),
    forward = new T.Vector3();
  const frame = new T.Matrix4();
  const attitude = new T.Quaternion();
  const bearings = viewpoints.slice();
  function pose(route: number) {
    station = Math.round(route);
    arrival = T.MathUtils.smoothstep(
      1 - Math.min(1, Math.abs(route - station) * 2),
      0.65,
      1,
    );
    const leg = Math.min(3, Math.floor(route)),
      frac = route - leg;
    const travel = frac;
    const lon = T.MathUtils.lerp(
      stations[leg][1],
      stations[leg + 1][1],
      travel,
    );
    // Follow the actual great circle. On the transpacific legs the route
    // passes near the pole, where a linear longitude would lose the plane.
    const path = arcs[leg];
    path.getPoint(travel, aircraft.position);
    normal.copy(aircraft.position).normalize();
    forward.crossVectors(path.axis, normal);
    right.crossVectors(normal, forward);
    attitude.setFromRotationMatrix(frame.makeBasis(right, normal, forward));
    const flight = Math.sin(Math.PI * travel);
    const climb = T.MathUtils.smoothstep(flight, 0, 0.43);
    aircraft.visible = climb > 0.001;
    aircraft.position.addScaledVector(normal, 0.074 * climb);
    aircraft.scale.setScalar(climb * (leg === 0 ? 0.73 : 1));
    bank = 0.39 * Math.sin(tau * travel);
    const delta = Math.atan2(-normal.z, normal.x) - lon * rad;
    settledLongitude =
      -(lon + 84) * rad - 0.88 * Math.atan2(Math.sin(delta), Math.cos(delta));
    earth.rotation.x = flight * Math.max(0, Math.asin(normal.y) - 0.38);
    earth.rotation.y = settledLongitude;
    heading = Math.atan2(
      forward.x * normal.z - forward.z * normal.x,
      forward.y,
    );
    dial.visible = flight > 0.51;
    dial.scale.x = T.MathUtils.smoothstep(flight, 0.51, 0.88);
    dial.scale.z = dial.scale.x * 0.65;
    dial.scale.y = dial.scale.x;
    contact.visible = flight < 0.51;
    dots.forEach((dot, i) =>
      dot.scale.setScalar(1 + 0.68 * Math.max(0, 1 - Math.abs(route - i))),
    );
    routes.forEach((mesh, i) => {
      mesh.visible =
        (i === leg && travel > 0.002) || (i === leg - 1 && travel < 0.997);
      if (mesh.visible) {
        const written = i === leg ? travel : 1 - travel;
        const faces = 94 * 5 * 6;
        const length = Math.max(0, Math.floor(written * 94)) * 5 * 6;
        mesh.geometry.setDrawRange(i === leg ? 0 : faces - length, length);
      }
    });
    landmarks.forEach((model, i) => {
      const distance = Math.abs(route - i);
      const lift = 1 - T.MathUtils.smootherstep(distance, 0.006, 0.19);
      model.visible = lift > 0.001;
      if (!model.visible) return;
      const size = scales[i] * lift * (1 + 0.04 * Math.sin(lift * Math.PI));
      model.scale.setScalar(size);
      bearings[i] = viewpoints[i] + (route < i ? -1 : 1) * 0.64 * (1 - lift);
      model.rotation.y = bearings[i];
      model.position.y = 0.095;
      contact.scale.set((i === 3 ? 0.38 : 0.595) * lift, 1, 0.355 * lift);
    });
  }
  function animate(seconds: number, pointerX: number, pointerY: number) {
    if (aircraft.visible) {
      aircraft.quaternion.copy(attitude);
      aircraft.rotateZ(bank + 0.07 * Math.sin(seconds * 2.5));
      aircraft.rotateX(-0.055 * Math.cos(seconds * 1.72));
      pointer.rotation.y = -heading + 0.035 * Math.sin(seconds * 2.3);
    }
    earth.rotation.y =
      settledLongitude + arrival * 0.108 * Math.sin(seconds * 0.63);
    const phase = (seconds * 0.43) % 1;
    locator.position.copy(dots[station].position).multiplyScalar(1.003);
    locator.quaternion.copy(dots[station].quaternion);
    locator.scale.setScalar(0.82 + phase * 1.82);
    locatorInk.opacity = arrival * Math.sin(Math.PI * phase) * 0.75;
    for (let i = 0; i < landmarks.length; i++) {
      if (!landmarks[i].visible) continue;
      landmarks[i].rotation.y =
        bearings[i] +
        pointerX * 0.19 +
        arrival * displaySweep[i] * Math.sin(seconds * (0.62 + i * 0.03) + i);
      animateLandmark[i](seconds);
    }
    group.rotation.set(-pointerY * 0.027, pointerX * 0.047, 0);
  }
  pose(0);
  animate(0, 0, 0);
  return { group, earth, pose, animate };
}
