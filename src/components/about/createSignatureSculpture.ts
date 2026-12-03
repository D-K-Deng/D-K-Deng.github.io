import * as THREE from "three";

type ThemeColors = {
  darkColor?: string;
  lightColor?: string;
  darkEmissive?: string;
  lightEmissive?: string;
  darkEmissiveIntensity?: number;
  lightEmissiveIntensity?: number;
};

export type SignatureSculptureMaterials = {
  markMaterial: (
    material: THREE.Material,
    opacity?: number,
    depthWrite?: boolean,
  ) => THREE.Material;
  registerThemeMaterial: <T extends THREE.Material>(
    material: T,
    values: ThemeColors,
  ) => T;
};

type SculptureMotion = {
  ribbons: THREE.Mesh[];
  pearl: THREE.Mesh;
  orbit: THREE.Group;
  satellite: THREE.Mesh;
  solidMaterials: THREE.Material[];
};

const TAU = Math.PI * 2;

// Broad studio lights give the curved surfaces a readable reflection, without
// downloading an HDR image or adding another light/shadow render pass.
function createStudioReflection(): THREE.DataTexture {
  const width = 256;
  const height = 128;
  const pixels = new Uint8Array(width * height * 4);

  for (let y = 0; y < height; y += 1) {
    const v = y / height;
    for (let x = 0; x < width; x += 1) {
      const u = x / width;
      const overhead = Math.exp(-Math.pow((v - 0.2) / 0.13, 2));
      const key =
        Math.exp(-Math.pow((u - 0.24) / 0.085, 6)) *
        Math.exp(-Math.pow((v - 0.48) / 0.27, 6));
      const rim =
        Math.exp(-Math.pow((u - 0.73) / 0.045, 4)) *
        Math.exp(-Math.pow((v - 0.5) / 0.32, 4));
      const warm =
        Math.exp(-Math.pow((u - 0.93) / 0.11, 2)) *
        Math.exp(-Math.pow((v - 0.6) / 0.2, 2));
      const offset = (y * width + x) * 4;
      pixels[offset] = Math.min(
        255,
        28 + overhead * 70 + key * 175 + rim * 116 + warm * 87,
      );
      pixels[offset + 1] = Math.min(
        255,
        34 + overhead * 76 + key * 175 + rim * 132 + warm * 48,
      );
      pixels[offset + 2] = Math.min(
        255,
        48 + overhead * 88 + key * 165 + rim * 172 + warm * 33,
      );
      pixels[offset + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(pixels, width, height);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

// A closed, flattened tube makes a ribbon with real thickness and rounded
// edges. Its twisting cross section catches light as the sculpture opens.
function createRibbonGeometry(
  radius: number,
  halfWidth: number,
  phase: number,
): THREE.BufferGeometry {
  const segments = 180;
  const sides = 12;
  const positions = new Float32Array(segments * sides * 3);
  const indices: number[] = [];
  const tangent = new THREE.Vector3();
  const radial = new THREE.Vector3();
  const lateral = new THREE.Vector3();
  const normal = new THREE.Vector3();

  for (let segment = 0; segment < segments; segment += 1) {
    const angle = (segment / segments) * TAU;
    const radiusAtAngle = radius + Math.cos(angle * 3 + phase) * 0.075;
    const radiusSlope = -Math.sin(angle * 3 + phase) * 0.225;
    const centerX = Math.cos(angle) * radiusAtAngle;
    const centerY = Math.sin(angle) * radiusAtAngle * 0.89;
    const centerZ = Math.sin(angle * 2 + phase) * 0.22;
    tangent
      .set(
        -Math.sin(angle) * radiusAtAngle + Math.cos(angle) * radiusSlope,
        (Math.cos(angle) * radiusAtAngle + Math.sin(angle) * radiusSlope) *
          0.89,
        Math.cos(angle * 2 + phase) * 0.44,
      )
      .normalize();
    radial.set(Math.cos(angle), Math.sin(angle), 0);
    lateral
      .copy(radial)
      .addScaledVector(tangent, -radial.dot(tangent))
      .normalize();
    normal.crossVectors(tangent, lateral).normalize();
    const twist = angle + Math.sin(angle * 2 + phase) * 0.36 + phase;
    const cosTwist = Math.cos(twist);
    const sinTwist = Math.sin(twist);
    const widthAtAngle = halfWidth * (0.84 + Math.cos(angle + phase) * 0.16);

    for (let side = 0; side < sides; side += 1) {
      const crossAngle = (side / sides) * TAU;
      const wide = Math.cos(crossAngle) * widthAtAngle;
      const thin = Math.sin(crossAngle) * 0.047;
      const across = wide * cosTwist - thin * sinTwist;
      const depth = wide * sinTwist + thin * cosTwist;
      const offset = (segment * sides + side) * 3;
      positions[offset] = centerX + lateral.x * across + normal.x * depth;
      positions[offset + 1] = centerY + lateral.y * across + normal.y * depth;
      positions[offset + 2] = centerZ + lateral.z * across + normal.z * depth;

      const a = segment * sides + side;
      const b = ((segment + 1) % segments) * sides + side;
      const aNext = segment * sides + ((side + 1) % sides);
      const bNext = ((segment + 1) % segments) * sides + ((side + 1) % sides);
      indices.push(a, aNext, b, b, aNext, bNext);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function createSignatureSculpture({
  markMaterial,
  registerThemeMaterial,
}: SignatureSculptureMaterials): THREE.Group {
  const group = new THREE.Group();
  group.name = "signature-sculpture";
  const reflection = createStudioReflection();
  group.userData.environment = reflection;
  const solidMaterials: THREE.Material[] = [];

  function surface(
    colors: ThemeColors,
    properties: THREE.MeshPhysicalMaterialParameters,
  ): THREE.MeshPhysicalMaterial {
    const material = new THREE.MeshPhysicalMaterial({
      envMap: reflection,
      envMapIntensity: 1.5,
      roughness: 0.24,
      metalness: 0.42,
      clearcoat: 1,
      clearcoatRoughness: 0.18,
      ...properties,
    });
    markMaterial(material, 1, true);
    registerThemeMaterial(material, colors);
    solidMaterials.push(material);
    return material;
  }

  const pearlMaterial = surface(
    { darkColor: "#ede9e6", lightColor: "#efede8" },
    {
      color: "#ede9e6",
      roughness: 0.21,
      metalness: 0.15,
      iridescence: 0.32,
      iridescenceIOR: 1.35,
      iridescenceThicknessRange: [120, 280],
      envMapIntensity: 1.15,
    },
  );
  pearlMaterial.addEventListener("dispose", () => reflection.dispose());
  const pearl = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 48, 32),
    pearlMaterial,
  );
  pearl.name = "core-shell";
  pearl.scale.set(1, 1.05, 0.97);
  group.add(pearl);

  const ribbonSurfaces = [
    surface(
      { darkColor: "#b8c7ec", lightColor: "#8194bd" },
      { color: "#b8c7ec", metalness: 0.64, roughness: 0.2, iridescence: 0.22 },
    ),
    surface(
      { darkColor: "#e4c5b6", lightColor: "#c59b87" },
      { color: "#e4c5b6", metalness: 0.5, roughness: 0.25 },
    ),
    surface(
      { darkColor: "#dbdfef", lightColor: "#a1abc9" },
      { color: "#dbdfef", metalness: 0.56, roughness: 0.22 },
    ),
  ];
  const ribbons = ribbonSurfaces.map((material, index) => {
    const ribbon = new THREE.Mesh(
      createRibbonGeometry(
        1.2 + index * 0.24,
        0.25 - index * 0.025,
        index * 0.8,
      ),
      material,
    );
    ribbon.name = `core-ring-${index}`;
    group.add(ribbon);
    return ribbon;
  });

  const orbit = new THREE.Group();
  orbit.name = "core-orbit";
  const orbitMaterial = registerThemeMaterial(
    markMaterial(
      new THREE.MeshBasicMaterial({ color: "#a9b8dc" }),
      0.28,
      false,
    ),
    { darkColor: "#a9b8dc", lightColor: "#8490a8" },
  );
  const orbitArc = new THREE.Mesh(
    new THREE.TorusGeometry(2.04, 0.006, 5, 160, Math.PI * 1.63),
    orbitMaterial,
  );
  orbit.add(orbitArc);
  const satellite = new THREE.Mesh(
    new THREE.SphereGeometry(0.036, 12, 8),
    surface(
      { darkColor: "#e9d8cc", lightColor: "#a18c77" },
      { color: "#e9d8cc", metalness: 0.7, roughness: 0.2 },
    ),
  );
  orbit.add(satellite);
  group.add(orbit);

  group.userData.signatureMotion = {
    ribbons,
    pearl,
    orbit,
    satellite,
    solidMaterials,
  } satisfies SculptureMotion;
  updateSignatureSculpture(group, 0, 0);
  return group;
}

/** Scroll is the page's normalized 0–1 progress; time is elapsed seconds. */
export function updateSignatureSculpture(
  group: THREE.Group,
  scrollProgress: number,
  time: number,
): void {
  const { ribbons, pearl, orbit, satellite, solidMaterials } = group.userData
    .signatureMotion as SculptureMotion;
  const opening = THREE.MathUtils.smoothstep(scrollProgress, 0, 0.14);
  const returning = THREE.MathUtils.smoothstep(scrollProgress, 0.9, 1);
  const spread = opening * (1 - returning * 0.7);
  const drift = time * 0.055;

  ribbons.forEach((ribbon, index) => {
    const direction = index % 2 === 0 ? 1 : -1;
    ribbon.rotation.set(
      0.48 + index * 0.84 + spread * (0.58 + index * 0.12),
      -0.4 + index * 0.68 + drift * direction + spread * direction * 0.56,
      -0.48 + index * 0.72 + Math.sin(time * 0.18 + index) * 0.055,
    );
    ribbon.position.set(
      (index - 1) * spread * 0.25,
      Math.sin(index * 2.1) * spread * 0.2,
      (index - 1) * spread * 0.24,
    );
    ribbon.scale.setScalar(1 + spread * (0.1 + index * 0.035));
  });

  pearl.position.y = Math.sin(time * 0.38) * 0.035;
  pearl.rotation.y = time * 0.08;
  orbit.rotation.set(1.14 + spread * 0.28, -0.4 + drift * 0.55, -0.32);
  const satelliteAngle = time * 0.13 + 0.7 + scrollProgress * Math.PI;
  satellite.position.set(
    Math.cos(satelliteAngle) * 2.04,
    Math.sin(satelliteAngle) * 2.04,
    0,
  );

  // The page fade disables depth writes. Restore them at rest so opaque ribbons
  // occlude one another correctly; keep the transparent transition unchanged.
  for (const material of solidMaterials) {
    material.depthWrite = material.opacity > 0.985;
  }
}
