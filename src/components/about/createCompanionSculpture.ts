import * as THREE from "three";
import type { SignatureSculptureMaterials } from "./createSignatureSculpture";

const TAU = Math.PI * 2;
const TENTACLE_SEGMENTS = 52;
const TENTACLE_SIDES = 12;

function tentacleRadius(progress: number): number {
  return 0.245 * Math.pow(1 - progress, 0.62);
}

function createTentacleCurve(index: number): THREE.CatmullRomCurve3 {
  const angle = (index / 8) * TAU + Math.PI / 8;
  const curl = index % 2 ? 1 : -1;
  const reach = 0.93 + Math.sin(index * 2.4) * 0.065;
  const lift = index % 3 === 0 ? 0.18 : 0;
  const points = [
    [0.43, 0.11, 0],
    [0.78, -0.035, curl * 0.025],
    [1.18, -0.14, curl * 0.11],
    [1.61, -0.105, curl * 0.22],
    [1.91, 0.035 + lift * 0.4, curl * 0.26],
    [1.98, 0.23 + lift, curl * 0.17],
    [1.85, 0.32 + lift, curl * 0.055],
  ];
  return new THREE.CatmullRomCurve3(
    points.map(([radial, height, sideways]) => {
      return new THREE.Vector3(
        (Math.cos(angle) * radial - Math.sin(angle) * sideways) * reach,
        height,
        (Math.sin(angle) * radial + Math.cos(angle) * sideways) * reach * 0.87,
      );
    }),
  );
}

// The radius reaches a single shared tip vertex, so each arm closes smoothly
// instead of exposing the cut end of a constant-radius TubeGeometry.
function createTentacleGeometry(
  curve: THREE.CatmullRomCurve3,
): THREE.BufferGeometry {
  const positions = new Float32Array(
    (TENTACLE_SEGMENTS * TENTACLE_SIDES + 2) * 3,
  );
  const frames = curve.computeFrenetFrames(TENTACLE_SEGMENTS, false);
  const indices: number[] = [];
  const vertex = new THREE.Vector3();

  for (let segment = 0; segment < TENTACLE_SEGMENTS; segment += 1) {
    const progress = segment / TENTACLE_SEGMENTS;
    const center = curve.getPointAt(progress);
    const radius = tentacleRadius(progress);
    for (let side = 0; side < TENTACLE_SIDES; side += 1) {
      const angle = (side / TENTACLE_SIDES) * TAU;
      vertex
        .copy(center)
        .addScaledVector(frames.normals[segment], Math.cos(angle) * radius)
        .addScaledVector(frames.binormals[segment], Math.sin(angle) * radius);
      vertex.toArray(positions, (segment * TENTACLE_SIDES + side) * 3);

      if (segment < TENTACLE_SEGMENTS - 1) {
        const a = segment * TENTACLE_SIDES + side;
        const b = a + TENTACLE_SIDES;
        const aNext = segment * TENTACLE_SIDES + ((side + 1) % TENTACLE_SIDES);
        const bNext = aNext + TENTACLE_SIDES;
        indices.push(a, aNext, b, b, aNext, bNext);
      }
    }
  }

  const start = TENTACLE_SEGMENTS * TENTACLE_SIDES;
  const end = start + 1;
  curve.getPointAt(0).toArray(positions, start * 3);
  curve.getPointAt(1).toArray(positions, end * 3);
  for (let side = 0; side < TENTACLE_SIDES; side += 1) {
    const next = (side + 1) % TENTACLE_SIDES;
    const lastRing = (TENTACLE_SEGMENTS - 1) * TENTACLE_SIDES;
    indices.push(start, next, side, lastRing + side, lastRing + next, end);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function createCompanionSculpture({
  markMaterial,
  registerThemeMaterial,
}: SignatureSculptureMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = "companion-sculpture";

  function surface(
    darkColor: string,
    lightColor: string,
    properties: THREE.MeshPhysicalMaterialParameters = {},
  ): THREE.MeshPhysicalMaterial {
    const material = new THREE.MeshPhysicalMaterial({
      color: darkColor,
      roughness: 0.47,
      metalness: 0,
      clearcoat: 0.2,
      clearcoatRoughness: 0.4,
      envMapIntensity: 0.85,
      ...properties,
    });
    markMaterial(material, 1, true);
    registerThemeMaterial(material, { darkColor, lightColor });
    return material;
  }

  function solid(
    geometry: THREE.BufferGeometry,
    material: THREE.MeshPhysicalMaterial,
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.onBeforeRender = () => {
      material.depthWrite = material.opacity > 0.985;
    };
    return mesh;
  }

  const skin = surface("#b7abb8", "#bcb0bb", {
    roughness: 0.46,
    sheen: 0.2,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color("#e9dfe5"),
  });
  const cupMaterial = surface("#b5a3a9", "#bbabb0", {
    roughness: 0.64,
    clearcoat: 0.08,
  });
  const seamMaterial = surface("#79727f", "#918894", {
    roughness: 0.6,
    clearcoat: 0.1,
  });
  const bezelMaterial = surface("#777080", "#877f8c", {
    roughness: 0.32,
    metalness: 0.18,
  });
  const lensMaterial = surface("#171820", "#24232c", {
    roughness: 0.1,
    metalness: 0.06,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.5,
  });

  const headGeometry = new THREE.SphereGeometry(1, 48, 32);
  const headVertices = headGeometry.attributes.position;
  for (let index = 0; index < headVertices.count; index += 1) {
    const y = headVertices.getY(index);
    const fullness = 1 + y * 0.065;
    headVertices.setXYZ(
      index,
      headVertices.getX(index) * 0.91 * fullness,
      y * 0.965,
      headVertices.getZ(index) * 0.81 * fullness,
    );
  }
  headGeometry.computeVertexNormals();
  const head = solid(headGeometry, skin);
  head.position.y = 0.84;
  head.name = "octopus-head";
  group.add(head);

  const seam = solid(
    new THREE.TorusGeometry(0.653, 0.008, 6, 72),
    seamMaterial,
  );
  seam.position.y = 0.2;
  seam.rotation.x = Math.PI / 2;
  seam.scale.y = 0.89;
  group.add(seam);

  const eyeGeometry = new THREE.SphereGeometry(1, 24, 16);
  for (const side of [-1, 1]) {
    const bezel = solid(eyeGeometry, bezelMaterial);
    bezel.position.set(side * 0.265, 1.01, 0.777);
    bezel.scale.set(0.123, 0.142, 0.041);
    bezel.rotation.y = side * 0.16;
    group.add(bezel);

    const lens = solid(eyeGeometry, lensMaterial);
    lens.position.set(side * 0.267, 1.013, 0.807);
    lens.scale.set(0.091, 0.112, 0.035);
    lens.rotation.y = side * 0.16;
    group.add(lens);
  }

  const cupGeometry = new THREE.TorusGeometry(1, 0.19, 6, 12);
  const cupPose = new THREE.Object3D();
  const cupNormal = new THREE.Vector3();
  const down = new THREE.Vector3(0, -1, 0);
  const cupAxis = new THREE.Vector3(0, 0, 1);
  for (let index = 0; index < 8; index += 1) {
    const curve = createTentacleCurve(index);
    const tentacle = solid(createTentacleGeometry(curve), skin);
    tentacle.name = `tentacle-${index}`;
    group.add(tentacle);

    const cups = new THREE.InstancedMesh(cupGeometry, cupMaterial, 4);
    cups.onBeforeRender = () => {
      cupMaterial.depthWrite = cupMaterial.opacity > 0.985;
    };
    for (let cupIndex = 0; cupIndex < 4; cupIndex += 1) {
      const progress = 0.36 + cupIndex * 0.145;
      const tangent = curve.getTangentAt(progress);
      const radius = tentacleRadius(progress);
      cupNormal
        .copy(down)
        .addScaledVector(tangent, -down.dot(tangent))
        .normalize();
      cupPose.position
        .copy(curve.getPointAt(progress))
        .addScaledVector(cupNormal, radius * 0.96);
      cupPose.quaternion.setFromUnitVectors(cupAxis, cupNormal);
      cupPose.scale.setScalar(radius * 0.39);
      cupPose.updateMatrix();
      cups.setMatrixAt(cupIndex, cupPose.matrix);
    }
    tentacle.add(cups);
  }

  return group;
}
