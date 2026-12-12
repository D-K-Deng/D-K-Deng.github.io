import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import innerEn from "./glitter-duo-en.webp?url";
import innerZh from "./glitter-duo-zh.webp?url";
import coverEn from "./glitter-lesson-en.webp?url";
import coverZh from "./glitter-lesson-zh.webp?url";

// Dimensions of the open Duo, expressed in studio units per millimetre.
const unit = 0.019;
const height = 117.8 * unit;
const halfWidth = (164.6 * unit) / 2;
const thickness = 5.2 * unit;
const bend = 0.057;
const wing = halfWidth - bend;
const bezel = 0.041;
const displayWidth = 2 * (halfWidth - bezel);
const displayHeight = height - 2 * bezel;

function outline(w: number, h: number, left: number, right = left) {
  const shape = new T.Shape();
  const x = w / 2,
    y = h / 2;
  shape.moveTo(-x + left, -y);
  shape.lineTo(x - right, -y);
  shape.quadraticCurveTo(x, -y, x, -y + right);
  shape.lineTo(x, y - right);
  shape.quadraticCurveTo(x, y, x - right, y);
  shape.lineTo(-x + left, y);
  shape.quadraticCurveTo(-x, y, -x, y - left);
  shape.lineTo(-x, -y + left);
  shape.quadraticCurveTo(-x, -y, -x + left, -y);
  return shape;
}

function shell(shape: T.Shape, depth: number, bevel: number) {
  return new T.ExtrudeGeometry(shape, {
    depth,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 3,
    curveSegments: 12,
  }).translate(0, 0, -depth / 2);
}

function face(shape: T.Shape, w: number, h: number) {
  const geometry = new T.ShapeGeometry(shape, 16);
  const positions = geometry.getAttribute("position"),
    uv = geometry.getAttribute("uv");
  for (let i = 0; i < positions.count; i++) {
    uv.setXY(i, 0.5 + positions.getX(i) / w, 0.5 + positions.getY(i) / h);
  }
  return geometry;
}

export function createGlitterPrototype(zh: boolean) {
  const group = new T.Group(),
    book = new T.Group();
  group.add(book);
  const titanium = new T.MeshStandardMaterial({
    color: 0xc1bbb1,
    metalness: 0.91,
    roughness: 0.3,
  });
  const edge = new T.MeshStandardMaterial({
    color: 0xe0ddd5,
    metalness: 0.92,
    roughness: 0.16,
  });
  const glassBack = new T.MeshStandardMaterial({
    color: 0xe8e5dc,
    metalness: 0.17,
    roughness: 0.28,
  });
  const gasket = new T.MeshStandardMaterial({
    color: 0x17191a,
    metalness: 0.28,
    roughness: 0.26,
  });
  const lens = new T.MeshStandardMaterial({
    color: 0x142335,
    metalness: 0.74,
    roughness: 0.12,
  });
  const flash = new T.MeshStandardMaterial({
    color: 0xf8ebd2,
    metalness: 0.1,
    roughness: 0.27,
  });
  const loader = new T.TextureLoader();
  const screen = new T.MeshBasicMaterial({ toneMapped: false });
  const cover = new T.MeshBasicMaterial({ toneMapped: false });
  const ready = Promise.all(
    (
      [
        [screen, zh ? innerZh : innerEn],
        [cover, zh ? coverZh : coverEn],
      ] as const
    ).map(async ([material, source]) => {
      const map = await loader.loadAsync(source);
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 4;
      material.map = map;
      material.needsUpdate = true;
    }),
  );

  const fold = { value: 0.5 },
    reflection = { value: 0.5 },
    speaker = { value: new T.Vector2() };
  screen.onBeforeCompile = (shader) => {
    shader.uniforms.fold = fold;
    shader.uniforms.reflection = reflection;
    shader.uniforms.speaker = speaker;
    shader.fragmentShader =
      "uniform float fold, reflection;\nuniform vec2 speaker;\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `#ifdef USE_MAP
        vec2 p = vMapUv;
        vec2 uvSpeaker = (p-vec2(.746,.46))/vec2(.104,.222);
        float portrait = 1.-smoothstep(.46,1.,length(uvSpeaker));
        portrait *= smoothstep(.199,.24,p.y)*(1.-smoothstep(.587,.606,p.y));
        p -= speaker*portrait;
        vec4 texel = texture2D(map,p);
        float hinge = abs(vMapUv.x-.5);
        float shade = 1.-fold*(.14*exp(-130.*hinge)+.10*(1.-smoothstep(.47,.53,vMapUv.x)));
        // The two planes reflect the same softbox at different angles.
        float plane = smoothstep(.485,.515,vMapUv.x) - .5;
        float strip = vMapUv.x - .32*(vMapUv.y-.5) + fold*plane*.32 - reflection;
        float light = .073*exp(-56.*strip*strip) + .022*exp(-490.*pow(abs(strip+.158),2.));
        float lip = .083 * fold * exp(-260.*abs(hinge-.011));
        diffuseColor.rgb *= mix(texel.rgb*shade,vec3(.96,.98,1.),light+lip);
      #endif`,
      );
  };

  function buildWing(side: number) {
    const joint = new T.Group(),
      center = (side * wing) / 2;
    const batches = new Map<T.Material, T.BufferGeometry[]>();
    function part(
      material: T.Material,
      geometry: T.BufferGeometry,
      x = 0,
      y = 0,
      z = 0,
    ) {
      geometry.translate(x, y, z);
      const pieces = batches.get(material) ?? [];
      pieces.push(geometry.index ? geometry.toNonIndexed() : geometry);
      batches.set(material, pieces);
    }
    const corners = (w: number, h: number, r: number) =>
      outline(w, h, side < 0 ? r : 0.018, side > 0 ? r : 0.018);
    part(
      titanium,
      shell(
        corners(wing - 0.015, height - 0.022, 0.16),
        thickness - 0.02,
        0.008,
      ),
      center,
      0,
      -thickness * 0.56,
    );
    part(
      edge,
      shell(corners(wing - 0.012, height - 0.017, 0.155), 0.005, 0.004),
      center,
      0,
      -0.011,
    );
    part(
      gasket,
      shell(corners(wing - 0.006, height - 0.029, 0.15), 0.006, 0.002),
      center,
      0,
      -0.0078,
    );
    const panelW = wing - bezel;
    const panel = face(
      outline(
        panelW,
        displayHeight,
        side < 0 ? 0.127 : 0,
        side > 0 ? 0.127 : 0,
      ),
      panelW,
      displayHeight,
    );
    panel.translate((side * panelW) / 2, 0, 0);
    const pos = panel.getAttribute("position"),
      uv = panel.getAttribute("uv");
    for (let i = 0; i < pos.count; i++)
      uv.setX(i, 0.5 + (side * bend + pos.getX(i)) / displayWidth);
    part(screen, panel);

    const backZ = -thickness - 0.004;
    if (side < 0) {
      const w = wing - 0.078,
        h = height - 0.09;
      part(
        gasket,
        shell(outline(wing - 0.04, height - 0.043, 0.14), 0.006, 0.002),
        center,
        0,
        backZ,
      );
      const outer = face(outline(w, h, 0.13), w, h);
      // Fill the cover display from the portrait app, without stretching artwork.
      const coverUV = outer.getAttribute("uv");
      const crop = 640 / 1376 / (w / h);
      for (let i = 0; i < coverUV.count; i++)
        coverUV.setY(i, 1 - crop + crop * coverUV.getY(i));
      part(cover, outer.rotateY(Math.PI), center, 0, backZ - 0.008);
      part(
        gasket,
        shell(outline(0.14, 0.034, 0.017), 0.002, 0.001),
        center,
        h / 2 - 0.059,
        backZ - 0.012,
      );
    } else {
      part(
        glassBack,
        shell(corners(wing - 0.04, height - 0.04, 0.145), 0.005, 0.004),
        center,
        0,
        backZ,
      );
      const cameraY = height / 2 - 0.239,
        cameraX = wing - 0.36;
      part(
        titanium,
        shell(outline(0.58, 0.31, 0.15), 0.034, 0.014),
        cameraX,
        cameraY,
        backZ - 0.019,
      );
      for (const x of [cameraX - 0.123, cameraX + 0.123]) {
        part(
          edge,
          new T.CylinderGeometry(0.112, 0.118, 0.025, 48).rotateX(Math.PI / 2),
          x,
          cameraY,
          backZ - 0.053,
        );
        part(
          gasket,
          new T.CircleGeometry(0.106, 48).rotateY(Math.PI),
          x,
          cameraY,
          backZ - 0.068,
        );
        part(
          lens,
          new T.CircleGeometry(0.077, 40).rotateY(Math.PI),
          x,
          cameraY,
          backZ - 0.07,
        );
      }
      part(
        flash,
        new T.CircleGeometry(0.035, 32).rotateY(Math.PI),
        cameraX - 0.35,
        cameraY + 0.045,
        backZ - 0.011,
      );
      part(
        gasket,
        new T.CircleGeometry(0.012, 16).rotateY(Math.PI),
        cameraX - 0.35,
        cameraY - 0.047,
        backZ - 0.011,
      );
    }
    const keyYs = side < 0 ? [0.44, 0.265] : [0.32];
    for (const y of keyYs) {
      const button = shell(
        outline(0.044, side < 0 ? 0.135 : 0.22, 0.02),
        0.011,
        0.004,
      );
      part(edge, button.rotateY(Math.PI / 2), side * wing, y, -thickness / 2);
    }
    for (const y of [-0.78, 0.8]) {
      part(
        gasket,
        new T.BoxGeometry(0.002, 0.015, thickness * 0.69),
        side * wing,
        y,
        -thickness * 0.56,
      );
    }
    if (side > 0) {
      part(
        gasket,
        shell(outline(0.151, 0.045, 0.021), 0.002, 0.001).rotateX(Math.PI / 2),
        center,
        -height / 2 + 0.001,
        -thickness * 0.53,
      );
    }
    for (let j = 0; j < 6; j++) {
      part(
        gasket,
        new T.CircleGeometry(0.009, 12).rotateX(Math.PI / 2),
        center + side * (0.21 + j * 0.035),
        -height / 2 + 0.001,
        -thickness * 0.53,
      );
    }
    for (const [material, pieces] of batches) {
      joint.add(new T.Mesh(mergeGeometries(pieces)!, material));
      pieces.forEach((piece) => piece.dispose());
    }
    book.add(joint);
    return joint;
  }

  const left = buildWing(-1),
    right = buildWing(1);
  const hinge = new T.Mesh(
    new T.CapsuleGeometry(0.035, height - 0.14, 5, 24),
    titanium,
  );
  book.add(hinge);

  // One continuous OLED surface. The strip bends around the shared spine; its
  // ends and UVs meet the two rigid panels at their tangents on every frame.
  const strips = 16;
  const crease = new T.PlaneGeometry(1, displayHeight, strips, 1);
  const creasePos = crease.getAttribute("position") as T.BufferAttribute;
  creasePos.setUsage(T.DynamicDrawUsage);
  const creaseUV = crease.getAttribute("uv");
  for (let i = 0; i < creaseUV.count; i++) {
    creaseUV.setX(i, 0.5 + ((creaseUV.getX(i) * 2 - 1) * bend) / displayWidth);
  }
  const foldBezel = new T.Mesh(crease, gasket);
  foldBezel.scale.y = (height - 0.018) / displayHeight;
  foldBezel.position.z = -0.004;
  book.add(foldBezel, new T.Mesh(crease, screen));

  function atPixel(mesh: T.Mesh, x: number, y: number) {
    const offset = x < 700 ? -bend : bend;
    mesh.position.set(
      (x / 1400 - 0.5) * displayWidth - offset,
      (0.5 - y / 1000) * displayHeight,
      0.003,
    );
  }
  const pulseInk = new T.MeshBasicMaterial({
    color: 0x538aa1,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  const pulse = new T.Mesh(new T.RingGeometry(0.08, 0.085, 64), pulseInk);
  right.add(pulse);
  atPixel(pulse, 1042, 851);
  const touchInk = pulseInk.clone();
  const touch = new T.Mesh(new T.RingGeometry(0.027, 0.033, 48), touchInk);
  left.add(touch);
  const levels = new T.InstancedMesh(
    new T.PlaneGeometry(0.006, 1),
    new T.MeshBasicMaterial({ color: 0x4f879b, toneMapped: false }),
    7,
  );
  levels.frustumCulled = false;
  levels.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const bar = new T.Object3D();
  right.add(levels);

  let progress = 0;
  function setFold(angle: number) {
    const radius = bend / angle,
      edgeX = radius * Math.sin(angle),
      edgeZ = radius * (1 - Math.cos(angle));
    left.position.set(-edgeX, 0, edgeZ);
    right.position.set(edgeX, 0, edgeZ);
    left.rotation.y = angle;
    right.rotation.y = -angle;
    hinge.position.z = edgeZ - thickness * 0.67;
    for (let i = 0; i <= strips; i++) {
      const a = angle * ((2 * i) / strips - 1),
        x = radius * Math.sin(a),
        z = radius * (1 - Math.cos(a));
      creasePos.setX(i, x);
      creasePos.setZ(i, z);
      creasePos.setX(i + strips + 1, x);
      creasePos.setZ(i + strips + 1, z);
    }
    creasePos.needsUpdate = true;
    fold.value = angle;
  }
  function animate(seconds: number, pointerX: number, pointerY: number) {
    const open = T.MathUtils.smootherstep(progress, 0.02, 0.59);
    const leaving = T.MathUtils.smootherstep(progress, 0.67, 1.0);
    const angle = 1.22 - 0.93 * open + 0.48 * leaving;
    reflection.value =
      -0.12 +
      1.25 * progress +
      0.29 * pointerX +
      0.12 * Math.sin(seconds * 0.56);
    setFold(angle + 0.043 * Math.sin(seconds * 0.71) + pointerX * 0.038);
    book.rotation.set(
      -0.09 - pointerY * 0.042,
      -0.23 + 0.12 * open + pointerX * 0.105 + 0.055 * Math.sin(seconds * 0.49),
      0.024,
      "YXZ",
    );
    book.position.z = -0.31;
    const beat = (seconds * 0.8) % 1;
    pulse.scale.setScalar(1 + 0.72 * beat);
    pulseInk.opacity = 0.66 * (1 - beat) ** 2;
    const tap = seconds * 0.28;
    atPixel(touch, Math.floor(tap) % 2 === 0 ? 321 : 630, 878);
    touch.scale.setScalar(0.68 + (tap % 1) * 1.24);
    touchInk.opacity = 0.6 * (1 - T.MathUtils.smoothstep(tap % 1, 0, 0.47));
    speaker.value.set(
      0.0023 * Math.sin(seconds * 0.84) + pointerX * 0.0016,
      0.0018 * Math.sin(seconds * 1.36),
    );
    const voice = 0.55 + 0.45 * Math.sin(seconds * 2.1);
    for (let i = 0; i < levels.count; i++) {
      bar.position.set(
        ((1264 + i * 7) / 1400 - 0.5) * displayWidth - bend,
        0.225 * displayHeight,
        0.003,
      );
      bar.scale.y =
        0.007 +
        0.028 * voice * (0.5 + 0.5 * Math.sin(seconds * 6.2 + i * 1.32));
      bar.updateMatrix();
      levels.setMatrixAt(i, bar.matrix);
    }
    levels.instanceMatrix.needsUpdate = true;
  }
  function pose(value: number) {
    progress = value;
  }
  animate(0, 0, 0);
  return { group, pose, animate, ready };
}
