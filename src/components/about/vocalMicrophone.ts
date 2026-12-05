import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { recordingWaves } from "./recordingWaves";
import { meterSampleRate, recordingLevels } from "./recordingMeter";

const tau = Math.PI * 2;
const point = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

function turned(profile: number[][], segments = 64) {
  return new THREE.LatheGeometry(
    profile.map(([radius, height]) => new THREE.Vector2(radius, height)),
    segments,
  );
}

function rod(a: THREE.Vector3, b: THREE.Vector3, radius: number, sides = 10) {
  const direction = b.clone().sub(a);
  const geometry = new THREE.CylinderGeometry(
    radius,
    radius,
    direction.length(),
    sides,
  );
  geometry.applyQuaternion(
    new THREE.Quaternion().setFromUnitVectors(
      point(0, 1, 0),
      direction.normalize(),
    ),
  );
  const centre = a.clone().add(b).multiplyScalar(0.5);
  return geometry.translate(centre.x, centre.y, centre.z);
}

function around(angle: number, y: number, radius: number) {
  return point(radius * Math.sin(angle), y, radius * Math.cos(angle));
}

function hoop(radius: number, thickness: number, y: number) {
  return new THREE.TorusGeometry(radius, thickness, 8, 72)
    .rotateX(Math.PI / 2)
    .translate(0, y, 0);
}

function innerMesh() {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 32;
  const ctx = tile.getContext("2d")!;
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, 32, 32);
  ctx.fillStyle = "black";
  ctx.fillRect(5, 5, 22, 22);
  const mesh = new THREE.CanvasTexture(tile);
  mesh.wrapS = mesh.wrapT = THREE.RepeatWrapping;
  mesh.repeat.set(110, 42);
  mesh.anisotropy = 4;
  const fabric = new THREE.MeshStandardMaterial({
    color: 0x525356,
    metalness: 0.53,
    roughness: 0.51,
    alphaMap: mesh,
    alphaTest: 0.45,
    alphaToCoverage: true,
  });
  const geometry = turned([
    [0.39, 0.2],
    [0.39, 0.961],
    [0.378, 1.006],
    [0.342, 1.048],
    [0.284, 1.083],
    [0.204, 1.112],
    [0.108, 1.128],
    [0, 1.131],
  ]).scale(1, 1, 0.84);
  const uv = geometry.getAttribute("uv"),
    pos = geometry.getAttribute("position");
  for (let i = 0; i < uv.count; i++) uv.setY(i, (pos.getY(i) - 0.2) / 0.935);
  return new THREE.Mesh(geometry, fabric);
}

// Contiguous diagonals interlace over the lip of the headbasket. Each strand
// shares vertices along its length, so the woven wire remains inexpensive.
function headbasket() {
  const vertices: number[] = [],
    normals: number[] = [],
    indices: number[] = [];
  const strandCount = 32,
    steps = 62,
    sides = 5;
  const cross = point(),
    tangent = point(),
    side = point(),
    outward = point();
  function centre(t: number, start: number, direction: number, strand: number) {
    const shoulder = Math.max(0, (t - 0.76) / 0.24) * 1.32;
    const angle = start + direction * t * 2.96;
    const weave =
      0.0035 * direction * Math.cos(t * 2.96 * strandCount + strand * tau);
    const r = 0.407 * Math.cos(shoulder) + weave;
    const y =
      0.197 + 0.771 * Math.min(t / 0.76, 1) + 0.188 * Math.sin(shoulder);
    return point(Math.sin(angle) * r, y, Math.cos(angle) * r * 0.84);
  }
  for (const direction of [-1, 1]) {
    for (let strand = 0; strand < strandCount; strand++) {
      const start = (tau * strand) / strandCount;
      const offset = vertices.length / 3;
      for (let step = 0; step <= steps; step++) {
        const t = step / steps,
          p = centre(t, start, direction, strand);
        tangent
          .subVectors(
            centre(Math.min(1, t + 0.001), start, direction, strand),
            centre(Math.max(0, t - 0.001), start, direction, strand),
          )
          .normalize();
        outward.set(p.x, Math.max(0, t - 0.76) * 2, p.z / 0.706).normalize();
        side.crossVectors(tangent, outward).normalize();
        outward.crossVectors(side, tangent).normalize();
        for (let s = 0; s < sides; s++) {
          const angle = (s / sides) * tau;
          cross
            .copy(outward)
            .multiplyScalar(Math.cos(angle))
            .addScaledVector(side, Math.sin(angle));
          vertices.push(
            p.x + cross.x * 0.0065,
            p.y + cross.y * 0.0065,
            p.z + cross.z * 0.0065,
          );
          normals.push(cross.x, cross.y, cross.z);
          if (step < steps) {
            const a = offset + step * sides + s,
              b = offset + step * sides + ((s + 1) % sides);
            indices.push(a, b, a + sides, b, b + sides, a + sides);
          }
        }
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(vertices, 3),
  );
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geometry.setIndex(indices);
  return geometry;
}

export function createVocalMicrophone(audio?: HTMLAudioElement | null) {
  const group = new THREE.Group(),
    microphone = new THREE.Group();
  group.add(microphone);
  const finish = (color: number, metalness: number, roughness: number) =>
    new THREE.MeshStandardMaterial({ color, metalness, roughness });
  const shell = finish(0xadafb0, 0.85, 0.3);
  const bezel = finish(0xbcc0c2, 0.93, 0.19);
  const wire = finish(0x8b8d8f, 0.87, 0.31);
  const chassis = finish(0x363a3e, 0.78, 0.32);
  const rubber = finish(0x17191c, 0.12, 0.66);
  const engravingMetal = finish(0x6e6e6e, 0.78, 0.34);
  const gold = finish(0xbca077, 0.71, 0.32);
  const batches = new Map<THREE.Material, THREE.BufferGeometry[]>();
  function add(
    material: THREE.Material,
    geometry: THREE.BufferGeometry,
    x = 0,
    y = 0,
    z = 0,
  ) {
    const pieces = batches.get(material) ?? [];
    geometry.translate(x, y, z);
    geometry.deleteAttribute("uv");
    if (!geometry.index) {
      const count = geometry.getAttribute("position").count;
      geometry.setIndex(Array.from({ length: count }, (_, index) => index));
    }
    pieces.push(geometry);
    batches.set(material, pieces);
  }

  // A spun metal shell swages inwards at the XLR socket and opens up into a
  // wider shoulder beneath the basket. Fine rings break the specular edge.
  add(
    shell,
    turned([
      [0, -1.063],
      [0.19, -1.063],
      [0.213, -1.046],
      [0.23, -0.986],
      [0.301, -0.822],
      [0.32, -0.733],
      [0.332, -0.426],
      [0.346, -0.026],
      [0.353, 0.103],
      [0.386, 0.137],
      [0.394, 0.162],
      [0.394, 0.192],
      [0.375, 0.216],
      [0, 0.216],
    ]),
  );
  add(
    chassis,
    turned([
      [0, -1.173],
      [0.158, -1.173],
      [0.171, -1.155],
      [0.172, -1.061],
      [0, -1.061],
    ]),
  );
  add(bezel, hoop(0.17, 0.008, -1.128));
  add(chassis, hoop(0.24, 0.008, -0.969));
  add(rubber, hoop(0.355, 0.008, 0.105));
  add(bezel, hoop(0.384, 0.011, 0.142));
  add(
    chassis,
    turned([
      [0.376, 0.167],
      [0.414, 0.173],
      [0.42, 0.183],
      [0.42, 0.213],
      [0.407, 0.225],
      [0.374, 0.227],
    ]).scale(1, 1, 0.85),
  );
  add(bezel, hoop(0.412, 0.009, 0.218).scale(1, 1, 0.85));
  add(wire, headbasket());
  microphone.add(innerMesh());
  add(
    bezel,
    turned([
      [0.071, 1.14],
      [0.114, 1.14],
      [0.115, 1.151],
      [0.09, 1.158],
      [0, 1.159],
    ]).scale(1, 1, 0.84),
  );

  // A front-address diaphragm, backplate, mounting post and edge screws sit
  // behind the metal weave. The second, recessed plate is visible from behind.
  add(chassis, rod(point(0, 0.203, -0.026), point(0, 0.65, -0.026), 0.101, 24));
  add(
    rubber,
    turned([
      [0.295, 0.214],
      [0.326, 0.322],
      [0.332, 0.93],
      [0.305, 0.993],
      [0.21, 1.053],
      [0.05, 1.065],
      [0, 1.065],
    ]).scale(1, 1, 0.4),
    0,
    0,
    -0.127,
  );
  add(chassis, rod(point(0, 0.68, -0.145), point(0, 0.68, 0.099), 0.285, 60));
  add(gold, rod(point(0, 0.68, 0.099), point(0, 0.68, 0.117), 0.279, 64));
  add(chassis, new THREE.TorusGeometry(0.256, 0.011, 8, 64), 0, 0.68, 0.12);
  add(bezel, new THREE.TorusGeometry(0.274, 0.008, 8, 64), 0, 0.68, 0.125);
  for (let ring = 1; ring <= 8; ring++) {
    const count = ring * 6;
    for (let i = 0; i < count; i++) {
      const angle = (tau * (i + (ring % 2) * 0.5)) / count;
      add(
        chassis,
        new THREE.CircleGeometry(0.0058, 7),
        Math.sin(angle) * ring * 0.027,
        0.68 + Math.cos(angle) * ring * 0.027,
        0.119,
      );
    }
  }
  add(gold, new THREE.CircleGeometry(0.027, 24), 0, 0.68, 0.121);
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6;
    add(
      chassis,
      new THREE.CircleGeometry(0.01, 12),
      Math.sin(a) * 0.242,
      0.68 + Math.cos(a) * 0.242,
      0.121,
    );
  }

  // Every mark is one span of the actual recording, wrapped around the
  // curved body like a shallow laser engraving, above the suspension collar.
  const peaks = recordingWaves["/music/baby_girl.mp3"].peaks;
  const engraving: number[] = [];
  for (let i = 0; i < peaks.length; i++) {
    const a = -1.55 + ((i + 0.16) / peaks.length) * 3.1;
    const b = -1.55 + ((i + 0.86) / peaks.length) * 3.1;
    const h = 0.0018 + peaks[i] * 0.00046;
    for (const [angle, y] of [
      [a, -0.183 - h],
      [b, -0.183 - h],
      [a, -0.183 + h],
      [b, -0.183 - h],
      [b, -0.183 + h],
      [a, -0.183 + h],
    ]) {
      const r = 0.347 + (y + 0.026) * 0.035 + 0.0008;
      engraving.push(r * Math.sin(angle), y, r * Math.cos(angle));
    }
  }
  const etched = new THREE.BufferGeometry();
  etched.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(engraving, 3),
  );
  etched.computeVertexNormals();
  add(engravingMetal, etched);

  // Outer alloy frame, elastic lacing and a sprung inner saddle leave an
  // actual air gap between the mic body and the stand attachment.
  add(chassis, hoop(0.584, 0.032, -0.395));
  add(bezel, hoop(0.582, 0.01, -0.368));
  add(chassis, hoop(0.602, 0.035, -0.764));
  add(chassis, hoop(0.313, 0.037, -0.699));
  for (let i = 0; i < 8; i++) {
    const a = (tau * i) / 8 + 0.15,
      top = around(a, -0.395, 0.587),
      bottom = around(a, -0.764, 0.6);
    add(chassis, rod(top, bottom, 0.023));
    add(
      bezel,
      rod(around(a, -0.361, 0.584), around(a, -0.392, 0.584), 0.032, 12),
    );
    for (const side of [-1, 1]) {
      const fork = around(a + side * 0.29, -0.697, 0.344);
      add(rubber, rod(top, fork, 0.012, 8));
      add(rubber, rod(fork, around(a + side * 0.56, -0.752, 0.596), 0.014, 8));
    }
  }
  add(
    chassis,
    rod(point(-0.517, -0.479, 0), point(-0.826, -0.48, 0), 0.057, 20),
  );
  add(
    chassis,
    rod(point(-0.56, -0.755, 0), point(-0.824, -0.476, 0), 0.049, 20),
  );
  add(
    chassis,
    rod(point(-0.849, -0.496, 0), point(-1.129, -0.847, 0), 0.071, 24),
  );
  const endA = point(-1.086, -0.794, 0),
    endB = point(-1.19, -0.929, 0);
  add(shell, rod(endA, endB, 0.089, 28));
  add(
    chassis,
    rod(point(-0.814, -0.486, -0.135), point(-0.814, -0.486, 0.117), 0.114, 36),
  );
  add(
    shell,
    rod(point(-0.814, -0.486, 0.112), point(-0.814, -0.486, 0.15), 0.108, 36),
  );
  for (let i = 0; i < 26; i++) {
    const a = (i * tau) / 26,
      x = -0.814 + 0.108 * Math.cos(a),
      y = -0.486 + 0.108 * Math.sin(a);
    add(chassis, rod(point(x, y, 0.115), point(x, y, 0.144), 0.005, 6));
  }
  add(chassis, new THREE.CircleGeometry(0.029, 6), -0.814, -0.486, 0.151);

  for (const [material, pieces] of batches) {
    microphone.add(new THREE.Mesh(mergeGeometries(pieces)!, material));
    pieces.forEach((piece) => piece.dispose());
  }
  // The engraved line stays fixed. A separate ring of enamel cells reads the
  // RMS of the recording at the current playhead, including pause and replay.
  const cells = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.027, 0.019, 0.004),
    new THREE.MeshBasicMaterial({ toneMapped: false }),
    14,
  );
  const dark = new THREE.Color("#51595a"),
    green = new THREE.Color("#92c5ad");
  const amber = new THREE.Color("#dfb276"),
    peak = new THREE.Color("#d78a68");
  const cell = new THREE.Object3D();
  for (let i = 0; i < cells.count; i++) {
    const a = -0.79 + i * 0.122;
    cell.position.set(0.348 * Math.sin(a), -0.075, 0.348 * Math.cos(a));
    cell.rotation.y = a;
    cell.updateMatrix();
    cells.setMatrixAt(i, cell.matrix);
    cells.setColorAt(i, dark);
  }
  microphone.add(cells);
  let source = "",
    samples = "",
    lastLevel = 0,
    focus = 0;
  function pose(progress: number) {
    focus = progress;
    microphone.position.set(0.17, -0.005, 0);
    microphone.rotation.set(
      -0.065 + 0.068 * progress,
      -0.255 + progress * 0.47,
      -0.145 + progress * 0.085,
    );
    microphone.scale.setScalar(1.06);
  }
  function animate(seconds: number, pointerX: number, pointerY: number) {
    microphone.rotation.set(
      -0.065 + 0.068 * focus - pointerY * 0.069,
      -0.255 +
        focus * 0.47 +
        pointerX * 0.19 +
        Math.sin(seconds * 0.53) * 0.083,
      -0.145 + focus * 0.085 + Math.sin(seconds * 0.79) * 0.016,
    );
    let level = 0;
    if (audio && !audio.paused) {
      if (source !== audio.currentSrc) {
        source = audio.currentSrc;
        samples =
          recordingLevels[source.substring(source.lastIndexOf("/") + 1)] ?? "";
      }
      if (samples) {
        const sample = Math.min(
          samples.length - 1,
          audio.currentTime * meterSampleRate,
        );
        const at = Math.floor(sample);
        const amplitude = THREE.MathUtils.lerp(
          samples.charCodeAt(at),
          samples.charCodeAt(Math.min(at + 1, samples.length - 1)),
          sample - at,
        );
        level = Math.round((amplitude * cells.count) / 255);
      }
    }
    if (level !== lastLevel) {
      for (let i = 0; i < cells.count; i++)
        cells.setColorAt(
          i,
          i >= level ? dark : i < 10 ? green : i < 13 ? amber : peak,
        );
      cells.instanceColor!.needsUpdate = true;
      lastLevel = level;
    }
  }
  pose(0);
  return { group, pose, animate };
}
