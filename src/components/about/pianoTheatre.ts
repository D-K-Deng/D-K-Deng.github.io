import * as T from "three";
import { Model, type Point } from "./miniatureCasting";
import { nextFrame } from "./nextFrame";
import { pianoOutline } from "./grandPiano";
import { createFox } from "./pianoFox";
import { contactShade } from "./contactShade";

function oval(model: Model, color: number, at: Point, size: Point) {
  model.solid(new T.SphereGeometry(1, 16, 10).scale(...size), color, at);
}

function makeSun(material: T.Material) {
  const model = new Model();
  oval(model, 0xffc221, [0, 0, 0], [0.303, 0.287, 0.18]);
  for (const side of [-1, 1])
    oval(model, 0x321e19, [side * 0.12, 0.041, 0.163], [0.021, 0.051, 0.016]);
  for (const side of [-1, 1]) {
    oval(model, 0xfff1b6, [side * 0.12 - 0.004, 0.057, 0.178], [0.008, 0.012, 0.004]);
    oval(model, 0xff943d, [side * 0.175, -0.044, 0.146], [0.031, 0.014, 0.008]);
  }
  const smile = new T.CatmullRomCurve3(
    [
      [-0.085, -0.035],
      [-0.049, -0.088],
      [0, -0.058],
      [0.049, -0.088],
      [0.085, -0.035],
    ].map(([x, y]) => new T.Vector3(x, y, 0.175)),
  );
  model.solid(new T.TubeGeometry(smile, 24, 0.013, 8), 0x321e19, [0, 0, 0]);
  const sun = model.finish(material);
  const glow = new Model();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5;
    glow.solid(
      new T.CapsuleGeometry(0.022, i % 2 ? 0.09 : 0.13, 4, 8),
      0xffbe14,
      [0.43 * Math.sin(a), 0.43 * Math.cos(a), 0],
      [0, 0, -a],
    );
  }
  const rays = glow.finish(material);
  sun.add(rays);
  return { sun, rays };
}

function makeCloud(material: T.Material) {
  const model = new Model();
  for (const [x, y, r] of [
    [-0.225, 0, 0.116],
    [-0.104, 0.058, 0.161],
    [0.037, 0.093, 0.188],
    [0.22, 0.015, 0.128],
    [0, -0.025, 0.12],
  ]) {
    oval(model, 0x76bfff, [x, y - 0.012, -0.01], [r * 1.1, r * 1.06, r]);
    oval(model, 0xe9f9ff, [x, y, 0.018], [r, r, r]);
  }
  return model.finish(material);
}

async function meadow(material: T.Material) {
  const shape = pianoOutline(0.172);
  const grass = new T.ShapeGeometry(shape, 32);
  const { position, uv } = grass.attributes;
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, (position.getX(i) + 3) / 6, (position.getY(i) + 2) / 6);
  }

  // Paint at the scale of the keys. The short strokes read as grass even at
  // grazing angles, without a separate mesh for each blade.
  const tile = document.createElement("canvas");
  tile.width = tile.height = 1024;
  const ctx = tile.getContext("2d")!;
  ctx.scale(1024 / 6, 1024 / 6);
  ctx.translate(3, 4);
  const light = ctx.createRadialGradient(0.35, 0, 0.15, 0, 0, 3.7);
  light.addColorStop(0, "#c4e985");
  light.addColorStop(0.58, "#8ecb68");
  light.addColorStop(1, "#529f68");
  ctx.fillStyle = light;
  ctx.fillRect(-3, -4, 6, 6);
  let seed = 41;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const blades = ["#fffbb945", "#51874529", "#d5fa7e48", "#42856122"];
  ctx.lineCap = "round";
  for (const color of blades) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 0.009;
    ctx.beginPath();
    for (let i = 0; i < 2300; i++) {
      const x = random() * 6 - 3,
        z = random() * 5 - 3.5;
      const length = 0.015 + random() * 0.045;
      ctx.moveTo(x, z);
      ctx.lineTo(x + length * Math.sin(z * 4 + x * 2) * 0.6, z - length);
    }
    ctx.stroke();
  }
  ctx.beginPath();
  for (const p of shape.getPoints(32)) ctx.lineTo(p.x, -p.y);
  ctx.closePath();
  ctx.strokeStyle = "#224e3320";
  for (const width of [0.35, 0.18, 0.08]) {
    ctx.lineWidth = width;
    ctx.stroke();
  }
  const map = new T.CanvasTexture(tile);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const lawn = new T.Mesh(
    grass.rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({ map, roughness: 1 }),
  );

  // Short tufts have an anchored root and a flexible sunlit tip. All of
  // them share one mesh and one time uniform, even when viewed close up.
  const wind = { value: 0 };
  const vertices: number[] = [],
    colors: number[] = [];
  const shades = [0x699842, 0x86b94a, 0x81b450, 0x76b867].map((c) => new T.Color(c));
  const tip = new T.Color(0xe7ef9a);
  ctx.beginPath();
  for (const p of pianoOutline(0.3).getPoints(20)) ctx.lineTo(p.x, -p.y);
  ctx.closePath();
  for (let i = 0; i < 2900; i++) {
    const x = random() * 5.4 - 2.7,
      z = random() * 4.5 - 3.18;
    if (!ctx.isPointInPath(((x + 3) * 1024) / 6, ((z + 4) * 1024) / 6)) continue;
    const shade = shades[i % shades.length];
    for (let j = 0; j < 3; j++) {
      const a = i * 2.4 + j * 2.09;
      const dx = Math.cos(a) * 0.012,
        dz = Math.sin(a) * 0.012;
      const h = 0.022 + random() * 0.052;
      vertices.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x - dz * 2, h, z + dx * 2);
      colors.push(shade.r, shade.g, shade.b, shade.r, shade.g, shade.b, tip.r, tip.g, tip.b);
    }
  }
  const blades3d = new T.BufferGeometry();
  blades3d.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  blades3d.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const leafInk = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    toneMapped: false,
  });
  leafInk.onBeforeCompile = (shader) => {
    shader.uniforms.meadowTime = wind;
    shader.vertexShader =
      "uniform float meadowTime;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        float breeze = .42*sin(2.8*position.x + 2.*position.z - 1.62*meadowTime);
        breeze += .14*sin(7.6*position.z - 2.14*meadowTime);
        transformed.x += position.y * (.16 + breeze);
        transformed.z += position.y * .23 * breeze;`,
      );
  };
  lawn.add(new T.Mesh(blades3d, leafInk));

  // Small clusters follow the bent rim, leaving the middle free for the fox.
  await nextFrame();
  const plants = new Model();
  const border = pianoOutline(0.44).getSpacedPoints(94);
  for (const [i, p] of border.entries()) {
    if (random() < 0.32) continue;
    const x = p.x + (random() - 0.5) * 0.22;
    const z = -p.y + (random() - 0.5) * 0.22;
    for (let j = -1; j <= 1; j++) {
      const length = 0.04 + random() * 0.07;
      const leaf = new T.SphereGeometry(1, 5, 3).scale(0.018, length, 0.011);
      plants.solid(
        leaf,
        j ? 0x499666 : 0xa5d54d,
        [x + j * 0.031, length * 0.48, z],
        [random() - 0.5, 0, -j * 0.6],
      );
    }
    if (i % 2) continue;
    const height = 0.07 + random() * 0.065;
    plants.post(0.006, 0.007, height, [x, height / 2, z], 0x438353, 5);
    const color = [0xfff9de, 0xff997b, 0xffe471, 0xf1d5ff][(i / 2) % 4];
    for (let k = 0; k < 5; k++) {
      const a = (k * 2 * Math.PI) / 5;
      const petal = new T.SphereGeometry(0.024, 6, 4).scale(1, 0.75, 0.74);
      plants.solid(petal, color, [
        x + 0.027 * Math.cos(a),
        height + 0.019 * Math.sin(a),
        z - 0.019 * Math.sin(a),
      ]);
    }
    plants.solid(new T.SphereGeometry(0.019, 6, 4), 0xffac26, [x, height + 0.012, z + 0.012]);
  }
  lawn.add(plants.finish(material));
  return { lawn, wind };
}

export async function createTheatre() {
  let face: T.Mesh | undefined;
  const group = new T.Group();
  group.position.y = 0.327;
  const cast = new T.Group();
  cast.scale.setScalar(0.59);
  cast.position.set(0.24, 0, -0.05);
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.46 });
  const fox = createFox();
  fox.group.scale.setScalar(0.88);
  const contact = contactShade(0x283d22);
  const petShadow = contact(0.55, 0.39, 0.49),
    singerShadow = contact(0.94, 0.51, 0.51);
  singerShadow.position.set(-0.1, 0.005, -0.07);
  const performer = new T.Group();
  await nextFrame();
  const { lawn, wind } = await meadow(material);
  await nextFrame();
  const { sun, rays } = makeSun(material);
  sun.position.set(-1.37, 2.72, -0.15);
  sun.scale.setScalar(0.84);
  const cloud = makeCloud(material);
  const clouds = [cloud, cloud.clone(), cloud.clone()];
  clouds[0].position.set(-1.97, 1.55, 0.16);
  clouds[1].position.set(0.48, 3.62, -0.24);
  clouds[1].scale.setScalar(0.73);
  clouds[2].position.set(1.65, 2.38, -0.36);
  const cloudHeights = clouds.map((cloud) => cloud.position.y);
  cast.add(fox.group, petShadow, sun, ...clouds);
  group.add(lawn, cast);
  // Moving paws use their own contact shadow instead of the baked lid shadow.
  fox.group.traverse((part) => {
    part.castShadow = false;
  });
  return {
    group,
    addSinger(singer: T.Group) {
      // The GLB is one unit tall with its origin at mid-height.
      singer.scale.setScalar(2.98);
      singer.position.set(-0.035, 1.49, -0.045);
      face = singer.getObjectByName("Singer") as T.Mesh;
      performer.add(singer);
      cast.add(performer, singerShadow);
    },
    update(time: number, beat: number) {
      wind.value = time;
      fox.update(time, beat);
      const { x, z } = fox.group.position;
      petShadow.position.set(x - 0.04, 0.005, z);
      petShadow.rotation.y = fox.group.rotation.y;
      performer.rotation.set(
        -0.012 + beat * 0.026,
        0.061 * Math.sin(time * 1.24) + 0.027 * x,
        0.018 * Math.sin(time * 2.48),
      );
      if (face) {
        const shapes = face.morphTargetDictionary!;
        const expression = face.morphTargetInfluences!;
        expression[shapes.Lift] = 0.68 + 0.09 * Math.sin(time * 1.8) + 0.23 * beat;
        expression[shapes.Look] = x * 0.35 - 0.1;
        expression[shapes.Blink] =
          1 - T.MathUtils.smoothstep(Math.abs(((time + 1.4) % 4.6) - 2.3), 0.022, 0.12);
        expression[shapes.Mouth] = 0.72 - beat;
      }
      sun.rotation.z = -0.19 + Math.sin(time) * 0.09;
      rays.rotation.z = time * 0.15;
      rays.scale.setScalar(1 + beat * 0.11);
      clouds.forEach((cloud, i) => {
        cloud.position.y = cloudHeights[i] + Math.sin(time * 0.85 + i * 2) * 0.062;
        cloud.rotation.z = 0.13 * Math.sin(time * 0.64 + i);
      });
    },
  };
}
