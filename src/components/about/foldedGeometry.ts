import * as T from "three";

// All five poses use identical foil, bevel, and cap indices. The GPU folds the
// original leaves between poses without swapping geometry or blending opacity.
const leafCount = 33;
const longitudinalSegments = 78;
const quadSteps = 3;
const tau = Math.PI * 2;
const vec = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const guide = (points: number[][]) =>
  new T.CatmullRomCurve3(
    points.map(([x, y, z]) => vec(x, y, z)),
    false,
    "centripetal",
  );

const opening = guide([
  [0.34, 0.3, 0.82],
  [-0.16, 0.62, 0.65],
  [-0.73, 0.45, 0.15],
  [-1.08, -0.12, -0.33],
  [-0.94, -0.78, -0.24],
  [-0.37, -1.16, 0.18],
  [0.43, -1.01, 0.52],
  [0.92, -0.44, 0.67],
  [1.02, 0.29, 0.41],
  [0.66, 0.99, 0.03],
  [0.0, 1.29, -0.24],
  [-0.63, 1.2, -0.17],
  [-0.99, 0.85, 0.2],
]);
const curl = guide([
  [-1.17, -0.43, 0.55],
  [-0.9, -0.92, 0.45],
  [-0.3, -1.11, 0.18],
  [0.38, -0.95, -0.09],
  [0.77, -0.44, -0.27],
  [0.74, 0.08, -0.18],
  [0.24, 0.43, 0.04],
  [-0.39, 0.56, 0.33],
  [-0.69, 1.01, 0.38],
  [-0.52, 1.44, 0.17],
  [-0.12, 1.61, -0.06],
  [0.31, 1.4, -0.2],
  [0.36, 1.04, -0.08],
]);
const closing = guide([
  [-0.77, 0.8, 0.6],
  [-1.02, 0.39, 0.22],
  [-0.92, -0.28, -0.22],
  [-0.49, -0.79, -0.33],
  [0.19, -0.93, -0.1],
  [0.77, -0.56, 0.28],
  [0.92, 0.05, 0.56],
  [0.65, 0.58, 0.52],
  [0.18, 0.75, 0.3],
  [-0.18, 0.56, 0.09],
  [-0.21, 0.19, 0.0],
  [0.02, -0.03, 0.15],
  [0.37, 0.08, 0.35],
]);

const crossSection: { x: number; y: number; nx: number; ny: number }[] = [];
for (let corner = 0; corner < 4; corner++) {
  for (let step = 0; step <= quadSteps; step++) {
    const a = ((corner + step / quadSteps) * Math.PI) / 2;
    crossSection.push({
      x: corner === 0 || corner === 3 ? 1 : -1,
      y: corner < 2 ? 1 : -1,
      nx: Math.cos(a),
      ny: Math.sin(a),
    });
  }
}

function buildPose(pose: number, withIndex: boolean) {
  const points: number[] = [],
    normals: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  const center = vec(0, 0, 0),
    tangent = vec(0, 0, 0),
    width = vec(0, 0, 0),
    normal = vec(0, 0, 0);
  const axis = vec(0, 0, 1),
    vertex = vec(0, 0, 0),
    shade = vec(0, 0, 0);
  const extent = new T.Box3();
  const ring = crossSection.length;
  const path = pose === 0 ? opening : pose === 2 ? curl : closing;
  for (let leaf = 0; leaf < leafCount; leaf++) {
    const layer = (leaf / (leafCount - 1)) * 2 - 1;
    const base = points.length / 3;
    const ends: { vertices: number[]; direction: T.Vector3 }[] = [];
    for (let row = 0; row <= longitudinalSegments; row++) {
      const u = row / longitudinalSegments;
      const angle = u * tau;
      const swell = Math.sin(Math.PI * u);
      let radius: number, leafOffset: number, roll: number;
      if (pose === 1) {
        // Arcs of latitude, with a staggered opening through the globe.
        const longitude = (u * 0.94 + 0.52) * tau + layer * 0.29;
        const radiusAtLatitude = Math.sqrt(1 - 0.91 * layer * layer) * 1.47;
        center.set(
          Math.cos(longitude) * radiusAtLatitude,
          layer * 1.24,
          Math.sin(longitude) * radiusAtLatitude,
        );
        tangent.set(-Math.sin(longitude), 0, Math.cos(longitude));
        width.set(Math.cos(longitude), 0, Math.sin(longitude));
        normal.crossVectors(tangent, width).normalize();
        roll = 0.1 * Math.sin(longitude + layer) + layer * 0.21;
        radius = 0.1 + 0.085 * swell;
        leafOffset = 0;
      } else if (pose === 3) {
        const wave = angle * 1.13 + 0.32 + layer * 1.17;
        const height = 0.42 + 0.38 * swell;
        center.set(
          (u - 0.5) * 3.7,
          height * Math.sin(wave) + layer * 0.52,
          0.46 * Math.cos(angle * 0.87) + layer * 0.63,
        );
        tangent
          .set(
            3.7,
            0.38 * Math.PI * Math.cos(Math.PI * u) * Math.sin(wave) +
              height * Math.cos(wave) * tau * 1.13,
            -0.46 * tau * 0.87 * Math.sin(angle * 0.87),
          )
          .normalize();
        width.crossVectors(axis, tangent).normalize();
        normal.crossVectors(tangent, width).normalize();
        radius = 0.18 + 0.11 * swell;
        roll = 0.46 * Math.cos(wave + 0.3) + layer * 0.26;
        leafOffset = 0;
      } else {
        path.getPoint(u, center);
        path.getTangent(u, tangent);
        width.crossVectors(axis, tangent).normalize();
        normal.crossVectors(tangent, width).normalize();
        roll =
          pose === 0
            ? 0.35 + 1.0 * Math.sin(angle * 1.03 - 0.67) + 0.54 * u
            : pose === 2
              ? -0.5 + 1.28 * Math.sin(angle * 0.9 - 0.64) + 0.9 * u
              : 0.48 + 1.17 * Math.sin(angle * 0.86 + 0.3);
        roll += layer * (0.15 + 0.15 * swell);
        radius = (0.26 + 0.19 * swell) * (pose === 4 ? 0.83 : 1);
        leafOffset = layer * (0.42 + 0.11 * swell);
      }
      width.applyAxisAngle(tangent, roll);
      normal.crossVectors(tangent, width).normalize();
      center.addScaledVector(normal, leafOffset);
      const halfThickness = pose === 1 ? 0.017 : 0.0088;
      const bevel = halfThickness * 0.88;
      const endVertices: number[] = [];
      for (let c = 0; c < ring; c++) {
        const section = crossSection[c];
        const across = section.x * (radius - bevel) + section.nx * bevel;
        const deep = section.y * (halfThickness - bevel) + section.ny * bevel;
        vertex
          .copy(center)
          .addScaledVector(width, across)
          .addScaledVector(normal, deep);
        points.push(vertex.x, vertex.y, vertex.z);
        extent.expandByPoint(vertex);
        shade
          .copy(width)
          .multiplyScalar(section.nx)
          .addScaledVector(normal, section.ny)
          .normalize();
        normals.push(shade.x, shade.y, shade.z);
        if (withIndex) {
          // The open edges catch the softbox. The interior faces receive less
          // indirect light as the adjacent leaves close around them.
          const face = Math.abs(section.ny);
          const exposed = section.ny > 0 ? layer : -layer;
          const ambient =
            0.52 + 0.36 * (1 - face) + 0.31 * face * Math.max(0, exposed) ** 5;
          colors.push(ambient * 0.978, ambient * 0.985, ambient);
          if (row < longitudinalSegments) {
            const a = base + row * ring + c;
            const b = base + row * ring + ((c + 1) % ring);
            indices.push(a, b, b + ring, a, b + ring, a + ring);
          }
        }
        if (row === 0 || row === longitudinalSegments)
          endVertices.push(vertex.x, vertex.y, vertex.z);
      }
      if (endVertices.length)
        ends.push({
          vertices: endVertices,
          direction: tangent.clone().multiplyScalar(row === 0 ? -1 : 1),
        });
    }
    ends.forEach(({ vertices, direction }, end) => {
      const start = points.length / 3;
      points.push(...vertices);
      for (let i = 0; i < ring; i++) {
        normals.push(direction.x, direction.y, direction.z);
        if (withIndex) colors.push(0.68, 0.69, 0.7);
      }
      if (withIndex)
        for (let i = 1; i < ring - 1; i++) {
          if (end === 0) indices.push(start, start + i + 1, start + i);
          else indices.push(start, start + i, start + i + 1);
        }
    });
  }
  const middle = extent.getCenter(vec(0, 0, 0));
  const size = extent.getSize(vec(0, 0, 0));
  const scale = 3.3 / Math.max(size.x, size.y, size.z);
  for (let j = 0; j < points.length; j += 3) {
    points[j] = (points[j] - middle.x) * scale;
    points[j + 1] = (points[j + 1] - middle.y) * scale;
    points[j + 2] = (points[j + 2] - middle.z) * scale;
  }
  return {
    position: new T.Float32BufferAttribute(points, 3),
    normal: new T.Float32BufferAttribute(normals, 3),
    colors,
    indices,
  };
}

export function afterPaint() {
  return new Promise<void>((resolve) =>
    requestAnimationFrame(() => window.setTimeout(resolve, 0)),
  );
}

export async function makeFoldedRibbon(signal?: AbortSignal) {
  const poses = [];
  for (let i = 0; i < 5; i++) {
    await afterPaint();
    if (signal?.aborted) return;
    poses.push(buildPose(i, i === 0));
  }
  const [first, ...folds] = poses;
  const g = new T.BufferGeometry();
  g.setAttribute("position", first.position);
  g.setAttribute("normal", first.normal);
  g.setAttribute("color", new T.Float32BufferAttribute(first.colors, 3));
  g.setIndex(first.indices);
  g.morphAttributes.position = folds.map((p) => p.position);
  g.morphAttributes.normal = folds.map((p) => p.normal);
  g.boundingSphere = new T.Sphere(vec(0, 0, 0), 3.1);
  return g;
}
