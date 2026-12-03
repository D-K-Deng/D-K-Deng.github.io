import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// Units follow a compact cassette's 100 × 63 × 12 mm proportions.
const W = 5.2,
  H = 3.28;
const spoolX = 1.065,
  spoolY = 0.035;
const turn = Math.PI * 2;

function rounded<TPath extends T.Path>(
  path: TPath,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): TPath {
  path.moveTo(x + r, y);
  path.lineTo(x + w - r, y);
  path.quadraticCurveTo(x + w, y, x + w, y + r);
  path.lineTo(x + w, y + h - r);
  path.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  path.lineTo(x + r, y + h);
  path.quadraticCurveTo(x, y + h, x, y + h - r);
  path.lineTo(x, y + r);
  path.quadraticCurveTo(x, y, x + r, y);
  path.closePath();
  return path;
}

function bore(x: number, y: number, r: number) {
  return new T.Path().absarc(x, y, r, 0, turn, true);
}

function casting(shape: T.Shape, depth: number, bevel = 0.014) {
  return new T.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 3,
    curveSegments: 24,
    steps: 1,
  });
}

function annulus(outer: number, inner: number, depth: number, bevel = 0.006) {
  const face = new T.Shape();
  face.absarc(0, 0, outer, 0, turn, false);
  face.holes.push(bore(0, 0, inner));
  return casting(face, depth, bevel);
}

function texture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d")!);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function printPlate(side: "A" | "B") {
  return texture(1600, 800, (c) => {
    c.fillStyle = "#eee1bd";
    c.fillRect(0, 0, 1600, 800);
    // An offset-printed stripe continues down both sides of the clear window.
    c.fillStyle = "#da531c";
    c.fillRect(0, 237, 1600, 34);
    c.fillStyle = "#b74117";
    c.fillRect(0, 273, 1600, 10);
    c.fillStyle = "#1c201d";
    c.fillRect(0, 288, 1600, 9);
    c.fillRect(64, 59, 1472, 3);
    c.font = "600 24px Consolas, monospace";
    c.fillText(
      side === "A" ? "Z.D.   /   PERSONAL RECORDINGS" : "Z.D.   /   TRACK LIST",
      122,
      43,
    );
    c.textAlign = "right";
    c.fillText("STEREO    •    TYPE I", 1530, 43);
    c.textAlign = "left";
    if (side === "A") {
      c.font = "900 158px Arial, sans-serif";
      c.fillText("DENG", 57, 208);
      c.font = "italic 51px Georgia, serif";
      c.fillText("Zhaowen", 572, 201);
    } else {
      const songs = ["Baby Girl", "爱爱爱", "歌手与模特儿"];
      const columns = [72, 513, 887];
      songs.forEach((title, index) => {
        const x = columns[index];
        c.fillStyle = "#99522d";
        c.font = "bold 24px Consolas, monospace";
        c.fillText("B / 0" + (index + 1), x, 113);
        c.fillStyle = "#1c201d";
        c.font = '600 54px Arial, "Microsoft YaHei", "PingFang SC", sans-serif';
        c.fillText(title, x, 192);
      });
    }
    c.textAlign = "right";
    c.font = "700 26px Consolas, monospace";
    c.fillText("SIDE", 1433, 136);
    c.font = "bold 110px Arial, sans-serif";
    c.fillText(side, 1530, 211);
    c.fillRect(64, 690, 1472, 3);
    c.font = "600 23px Consolas, monospace";
    c.fillText("NORMAL BIAS   •   120 μs EQ", 1527, 752);
    c.textAlign = "left";
    c.fillText("C–60   /   COMPACT CASSETTE", 65, 752);
    // Fine registration ticks and a narrow printed tape counter, not UI text.
    for (let i = 0; i <= 30; i++)
      c.fillRect(540 + 17.3 * i, 703, 2, i % 5 === 0 ? 16 : 8);
    const pixels = c.getImageData(0, 0, 1600, 800);
    let seed = 811;
    for (let i = 0; i < pixels.data.length; i += 4) {
      seed = (1664525 * seed + 1013904223) >>> 0;
      const grain = (seed / 4294967296 - 0.5) * 7;
      pixels.data[i] += grain;
      pixels.data[i + 1] += grain;
      pixels.data[i + 2] += grain;
    }
    c.putImageData(pixels, 0, 0);
  });
}

function studioMaterial(
  color: T.ColorRepresentation,
  roughness = 0.36,
  metalness = 0,
) {
  return new T.MeshStandardMaterial({ color, roughness, metalness });
}

function add(
  group: T.Group,
  g: T.BufferGeometry,
  mat: T.Material,
  x: number,
  y: number,
  z: number,
) {
  const m = new T.Mesh(g, mat);
  m.position.set(x, y, z);
  group.add(m);
  return m;
}

// Merge the fixed pieces by finish. The only independent moving parts are the two reels.
function batchFixed(group: T.Group) {
  const byMaterial = new Map<T.Material, T.BufferGeometry[]>();
  const source = new Set<T.BufferGeometry>();
  for (const child of [...group.children]) {
    if (!(child instanceof T.Mesh)) continue;
    child.updateMatrix();
    const geometry = child.geometry.index
      ? child.geometry.toNonIndexed()
      : child.geometry.clone();
    geometry.applyMatrix4(child.matrix);
    const key = child.material as T.Material;
    const parts = byMaterial.get(key) ?? [];
    parts.push(geometry);
    byMaterial.set(key, parts);
    source.add(child.geometry);
    group.remove(child);
  }
  for (const [material, parts] of byMaterial) {
    const geometry = mergeGeometries(parts)!;
    group.add(new T.Mesh(geometry, material));
    parts.forEach((part) => part.dispose());
  }
  source.forEach((geometry) => geometry.dispose());
}

export function createTapeModel() {
  const body = new T.Group();
  const graphite = studioMaterial("#292b28", 0.28, 0.16);
  const edge = studioMaterial("#49483c", 0.29, 0.24);
  const inside = studioMaterial("#171b18", 0.54, 0.12);
  const brass = studioMaterial("#ad9366", 0.23, 0.82);
  const nickel = studioMaterial("#acaca3", 0.265, 0.9);
  const ivory = studioMaterial("#dcd8ba", 0.3, 0.07);
  const brown = studioMaterial("#53402e", 0.32, 0.46);
  const oxide = studioMaterial("#251a16", 0.37, 0.34);
  const lip = studioMaterial("#393931", 0.39, 0.09);
  const stipple = texture(192, 192, (ctx) => {
    const pixels = ctx.createImageData(192, 192);
    let s = 2081;
    for (let i = 0; i < pixels.data.length; i += 4) {
      s = (1664525 * s + 1013904223) >>> 0;
      const value = 90 + Math.round((s / 4294967296) * 72);
      pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = value;
      pixels.data[i + 3] = 255;
    }
    ctx.putImageData(pixels, 0, 0);
  });
  stipple.wrapS = stipple.wrapT = T.RepeatWrapping;
  stipple.colorSpace = T.NoColorSpace;
  stipple.repeat.set(1.7, 1.7);
  graphite.bumpMap = lip.bumpMap = stipple;
  graphite.bumpScale = 0.0018;
  lip.bumpScale = 0.003;
  const smoky = new T.MeshPhysicalMaterial({
    color: "#c3a277",
    transparent: true,
    opacity: 0.12,
    roughness: 0.19,
    clearcoat: 1,
    metalness: 0.05,
    depthWrite: false,
  });
  const screws = [
    [-2.36, 1.395],
    [2.36, 1.395],
    [-2.37, -1.4],
    [2.37, -1.4],
    [0, -0.98],
  ];
  const drivers = [
    [-1.55, -1.35, 0.095],
    [1.55, -1.35, 0.095],
    [-0.77, -1.29, 0.11],
    [0.77, -1.29, 0.11],
  ];

  function shellFace() {
    const shape = rounded(new T.Shape(), -W / 2, -H / 2, W, H, 0.11);
    shape.holes.push(rounded(new T.Path(), -2.1, -0.57, 4.2, 1.2, 0.34));
    drivers.forEach(([x, y, r]) => shape.holes.push(bore(x, y, r)));
    return shape;
  }
  const shell = casting(shellFace(), 0.102, 0.021);
  add(body, shell, graphite, 0, 0, 0.141);
  add(body, shell, graphite, 0, 0, -0.141).rotation.y = Math.PI;
  const gasket = rounded(new T.Shape(), -2.593, -1.629, 5.186, 3.258, 0.115);
  gasket.holes.push(rounded(new T.Path(), -2.48, -1.51, 4.96, 3.02, 0.095));
  add(body, casting(gasket, 0.26, 0.01), edge, 0, 0, -0.132);
  const seam = rounded(new T.Shape(), -2.602, -1.634, 5.204, 3.268, 0.114);
  seam.holes.push(rounded(new T.Path(), -2.46, -1.5, 4.92, 3.0, 0.09));
  add(body, casting(seam, 0.016, 0.003), inside, 0, 0, -0.009);

  const radii = [0.983, 0.665];
  const tray = rounded(new T.Shape(), -2.48, -1.48, 4.96, 2.96, 0.12);
  [-spoolX, spoolX].forEach((x, i) =>
    tray.holes.push(bore(x, spoolY, radii[i] + 0.003)),
  );
  drivers.forEach(([x, y, r]) => tray.holes.push(bore(x, y, r)));
  add(body, casting(tray, 0.018, 0.002), inside, 0, 0, -0.009);

  const labelWidth = 4.92,
    labelHeight = 2.15,
    labelY = -0.768;
  function label(side: "A" | "B", parent: T.Group) {
    const face = rounded(
      new T.Shape(),
      -labelWidth / 2,
      labelY,
      labelWidth,
      labelHeight,
      0.1,
    );
    face.holes.push(rounded(new T.Path(), -2.17, -0.578, 4.34, 1.21, 0.345));
    const geometry = new T.ShapeGeometry(face, 32);
    const vertices = geometry.getAttribute("position");
    const uv = geometry.getAttribute("uv");
    for (let i = 0; i < vertices.count; i++)
      uv.setXY(
        i,
        vertices.getX(i) / labelWidth + 0.5,
        (vertices.getY(i) - labelY) / labelHeight,
      );
    const material = studioMaterial("white", 0.74);
    material.map = printPlate(side);
    add(parent, geometry, material, 0, 0, 0.269);
  }
  label("A", body);
  const reverse = new T.Group();
  label("B", reverse);
  reverse.rotation.y = Math.PI;
  body.add(reverse);

  // The window has physical shaft holes. Both the shadow in the hub and the reel teeth are geometry.
  const faceHardware = new T.Group();
  const windowShape = rounded(new T.Shape(), -2.12, -0.57, 4.24, 1.2, 0.34);
  [-spoolX, spoolX].forEach((x) =>
    windowShape.holes.push(bore(x, spoolY, 0.404)),
  );
  add(faceHardware, casting(windowShape, 0.015, 0.004), smoky, 0, 0, 0.177);
  for (let i = 0; i < 9; i++) {
    const tickHeight = i % 4 === 0 ? 0.084 : 0.039;
    add(
      faceHardware,
      new T.BoxGeometry(0.009, tickHeight, 0.002),
      ivory,
      (i - 4) * 0.085,
      -0.35 + tickHeight * 0.5,
      0.203,
    );
  }
  [-spoolX, spoolX].forEach((x) =>
    add(
      faceHardware,
      annulus(0.411, 0.393, 0.015, 0.002),
      edge,
      x,
      spoolY,
      0.185,
    ),
  );
  const reels: T.Group[] = [];
  for (const [index, cx] of [-spoolX, spoolX].entries()) {
    const reel = new T.Group();
    reel.position.set(cx, spoolY, 0);
    const radius = radii[index];
    add(reel, annulus(radius, 0.405, 0.178), oxide, 0, 0, -0.089);
    for (let i = 0; i < 25; i++) {
      const r = 0.422 + ((radius - 0.422) * (i + 1)) / 26;
      const ring = new T.RingGeometry(r, r + 0.0026, 96);
      const finish = i % 4 === 0 ? brown : lip;
      add(reel, ring, finish, 0, 0, 0.097);
      add(reel, ring, finish, 0, 0, -0.097).rotation.y = Math.PI;
    }
    // Cream reel with six inward drive lugs, molded openings and a concentric metal lip.
    const hub = new T.Shape();
    hub.absarc(0, 0, 0.402, 0, turn, false);
    const teeth = new T.Path();
    for (let i = 0; i < 6; i++) {
      const a = (-i * turn) / 6;
      for (const [k, r] of [
        [0, 0.263],
        [0.19, 0.263],
        [0.23, 0.208],
        [0.55, 0.208],
        [0.59, 0.263],
        [0.99, 0.263],
      ]) {
        const theta = a - (k * turn) / 6;
        const x = Math.cos(theta) * r,
          y = Math.sin(theta) * r;
        if (i === 0 && k === 0) teeth.moveTo(x, y);
        else teeth.lineTo(x, y);
      }
    }
    teeth.closePath();
    hub.holes.push(teeth);
    for (let i = 0; i < 6; i++) {
      const angle = (i * turn) / 6 + 0.3;
      hub.holes.push(
        bore(Math.cos(angle) * 0.335, Math.sin(angle) * 0.335, 0.029),
      );
    }
    add(reel, casting(hub, 0.336, 0.012), ivory, 0, 0, -0.168);
    add(reel, annulus(0.395, 0.372, 0.008, 0.002), ivory, 0, 0, 0.175);
    add(reel, annulus(0.395, 0.372, 0.008, 0.002), ivory, 0, 0, -0.183);
    batchFixed(reel);
    body.add(reel);
    reels.push(reel);
  }

  // Lower transport block, ferrules, recording-head slot, embossed grip lines and an exposed tape edge.
  const transport = new T.Shape();
  transport.moveTo(-1.95, -1.58);
  transport.lineTo(1.95, -1.58);
  transport.lineTo(1.68, -0.84);
  transport.quadraticCurveTo(1.66, -0.8, 1.6, -0.8);
  transport.lineTo(-1.6, -0.8);
  transport.quadraticCurveTo(-1.67, -0.8, -1.68, -0.84);
  transport.closePath();
  drivers.forEach(([x, y, r]) => transport.holes.push(bore(x, y, r)));
  add(faceHardware, casting(transport, 0.073, 0.023), lip, 0, 0, 0.25);
  for (const [x, y, r] of drivers) {
    add(
      faceHardware,
      annulus(r + 0.032, r + 0.005, 0.025, 0.004),
      edge,
      x,
      y,
      0.322,
    );
    add(
      faceHardware,
      annulus(r - 0.003, r - 0.024, 0.1, 0.003),
      inside,
      x,
      y,
      0.19,
    );
  }
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const width = 0.31 + i * 0.025;
      add(
        faceHardware,
        new T.BoxGeometry(width, 0.013, 0.007),
        edge,
        sign * (2.4 - width / 2),
        -0.865 - i * 0.058,
        0.265,
      );
    }
  }
  const cross = new T.Path();
  const points = [
    [-0.052, -0.014],
    [-0.015, -0.014],
    [-0.015, -0.052],
    [0.015, -0.052],
    [0.015, -0.014],
    [0.052, -0.014],
    [0.052, 0.014],
    [0.015, 0.014],
    [0.015, 0.052],
    [-0.015, 0.052],
    [-0.015, 0.014],
    [-0.052, 0.014],
  ];
  points.forEach(([x, y], i) => (i ? cross.lineTo(x, y) : cross.moveTo(x, y)));
  cross.closePath();
  screws.forEach(([x, y], i) => {
    const z = i === 4 ? 0.34 : 0.27;
    add(faceHardware, annulus(0.102, 0.066, 0.01, 0.003), inside, x, y, z);
    const screw = new T.Shape();
    screw.absarc(0, 0, 0.068, 0, turn, false);
    screw.holes.push(cross);
    add(
      faceHardware,
      casting(screw, 0.013, 0.004),
      nickel,
      x,
      y,
      z + 0.006,
    ).rotation.z = 0.24 + i * 0.57;
    add(
      faceHardware,
      annulus(0.07, 0.059, 0.008, 0.001),
      brass,
      x,
      y,
      z + 0.007,
    );
  });
  batchFixed(faceHardware);
  const backHardware = faceHardware.clone();
  backHardware.rotation.y = Math.PI;
  body.add(faceHardware, backHardware);
  for (const x of [-1.65, 0, 1.65]) {
    add(
      body,
      new T.BoxGeometry(x ? 0.39 : 0.76, 0.021, 0.27),
      inside,
      x,
      -1.659,
      0,
    );
  }
  add(body, new T.BoxGeometry(3.92, 0.01, 0.14), brown, 0, -1.667, -0.014);
  batchFixed(body);
  return { body, reels, reelRatio: radii[0] / radii[1] };
}
