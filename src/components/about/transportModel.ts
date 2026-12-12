import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const steel = 0xaeb8b8;
const pale = 0xe6e4d9;
const dark = 0x425453;
const brass = 0xbb9666;
const slotY = [0.465, 0.237, 0.009];
const departed = [0, 0.09, 0.43];
const delivered = [0.27, 0.976, 0.76];
const rackX = 1.38;
const front = 0.133;
const railZ = 0.18;
const easing = T.MathUtils.smootherstep;

function round(w: number, h: number, d: number, r: number) {
  return new RoundedBoxGeometry(w, h, d, r > 0.05 ? 3 : 1, r);
}

function roundRect(w: number, h: number, r: number) {
  const shape = new T.Shape();
  const x = w / 2,
    y = h / 2;
  shape.moveTo(-x + r, -y);
  shape.lineTo(x - r, -y);
  shape.quadraticCurveTo(x, -y, x, -y + r);
  shape.lineTo(x, y - r);
  shape.quadraticCurveTo(x, y, x - r, y);
  shape.lineTo(-x + r, y);
  shape.quadraticCurveTo(-x, y, -x, y - r);
  shape.lineTo(-x, -y + r);
  shape.quadraticCurveTo(-x, -y, -x + r, -y);
  return shape;
}

function extrude(shape: T.Shape, depth: number, radius: number) {
  return new T.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: radius,
    bevelSize: radius,
    bevelSegments: 3,
    curveSegments: 9,
  }).translate(0, 0, -depth / 2);
}

// Both branches share the middle section of the same transport. A packet
// takes the file or the chat branch only at the two ends of the connection.
function lane(isChat: boolean, sourceY: number) {
  const path = new T.CurvePath<T.Vector3>();
  const endY = isChat ? -0.423 : 0.238;
  const throatY = -0.08;
  const end = (side: number) => v(side * rackX, sourceY, front);
  const entrance = (side: number) => v(side * 1.01, endY, railZ);
  const throat = (side: number) => v(side * 0.435, throatY, 0.29);
  path.add(
    new T.CubicBezierCurve3(
      end(-1),
      v(-1.17, sourceY, front),
      v(-1.12, endY, railZ),
      entrance(-1),
    ),
  );
  path.add(
    new T.CubicBezierCurve3(
      entrance(-1),
      v(-0.75, endY, railZ),
      v(-0.69, throatY, 0.29),
      throat(-1),
    ),
  );
  path.add(new T.LineCurve3(throat(-1), throat(1)));
  path.add(
    new T.CubicBezierCurve3(
      throat(1),
      v(0.69, throatY, 0.29),
      v(0.75, endY, railZ),
      entrance(1),
    ),
  );
  path.add(
    new T.CubicBezierCurve3(
      entrance(1),
      v(1.12, endY, railZ),
      v(1.17, sourceY, front),
      end(1),
    ),
  );
  return path;
}

function fileFragment(
  index: number,
  color: T.MeshStandardMaterial,
  ink: T.Material,
) {
  const fragment = new T.Group();
  const w = 0.51,
    h = 0.198,
    r = 0.016;
  let shape = roundRect(w, h, r);
  if (index === 0) {
    // The clipped corner of the top fragment gives the assembled file its silhouette.
    shape = new T.Shape();
    shape.moveTo(-w / 2 + r, -h / 2);
    shape.lineTo(w / 2 - r, -h / 2);
    shape.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
    shape.lineTo(w / 2, h / 2 - 0.109);
    shape.lineTo(w / 2 - 0.109, h / 2);
    shape.lineTo(-w / 2 + r, h / 2);
    shape.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
    shape.lineTo(-w / 2, -h / 2 + r);
    shape.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  }
  const substrate = new T.Mesh(extrude(shape, 0.092, 0.012), color);
  fragment.add(substrate);
  const marks: T.BufferGeometry[] = [];
  // Register dots keep the fragment order visible in transit.
  for (let i = 0; i <= index; i++) {
    marks.push(
      new T.CircleGeometry(0.013, 16).translate(
        -0.19 + 0.041 * i,
        0.047,
        0.059,
      ),
    );
  }
  marks.push(
    new T.PlaneGeometry([0.205, 0.303, 0.257][index], 0.013).translate(
      -0.035,
      -0.036,
      0.059,
    ),
  );
  fragment.add(new T.Mesh(mergeGeometries(marks)!, ink));
  marks.forEach((g) => g.dispose());
  return fragment;
}

function chatFrame(color: T.MeshStandardMaterial, ink: T.Material) {
  const chat = new T.Group();
  const bubble = new T.Shape();
  bubble.moveTo(-0.176, -0.071);
  bubble.quadraticCurveTo(-0.216, -0.065, -0.216, -0.011);
  bubble.lineTo(-0.216, 0.062);
  bubble.quadraticCurveTo(-0.216, 0.122, -0.145, 0.122);
  bubble.lineTo(0.145, 0.122);
  bubble.quadraticCurveTo(0.216, 0.122, 0.216, 0.062);
  bubble.lineTo(0.216, -0.014);
  bubble.quadraticCurveTo(0.216, -0.073, 0.146, -0.073);
  bubble.lineTo(-0.036, -0.073);
  bubble.lineTo(-0.12, -0.134);
  bubble.lineTo(-0.117, -0.073);
  bubble.closePath();
  chat.add(new T.Mesh(extrude(bubble, 0.095, 0.012), color));
  const dots = [-0.077, 0, 0.077].map((x) =>
    new T.CircleGeometry(0.019, 18).translate(x, 0.024, 0.061),
  );
  chat.add(new T.Mesh(mergeGeometries(dots)!, ink));
  dots.forEach((g) => g.dispose());
  return chat;
}

export function createTransportModel() {
  const group = new T.Group();
  group.name = "MiniQUIC stream reassembly study";
  const apparatus = new T.Group();
  apparatus.rotation.y = -0.09;
  group.add(apparatus);
  const material = (color: number, roughness: number, metalness = 0) =>
    new T.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      envMapIntensity: 0.85,
    });
  const metal = material(steel, 0.33, 0.78);
  const ceramic = material(pale, 0.45, 0.13);
  const interior = material(dark, 0.58, 0.23);
  const bronze = material(brass, 0.38, 0.68);
  const fileSurface = material(0x70a6a2, 0.38, 0.23);
  const chatSurface = material(0xe2a25d, 0.45, 0.17);
  const ink = material(0xe9ede1, 0.58);
  const batches = new Map<T.Material, T.BufferGeometry[]>();
  function fixed(
    geometry: T.BufferGeometry,
    m: T.Material,
    x = 0,
    y = 0,
    z = 0,
  ) {
    let pieces = batches.get(m);
    if (!pieces) {
      pieces = [];
      batches.set(m, pieces);
    }
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    pieces.push(g.translate(x, y, z));
  }
  function rod(
    start: T.Vector3,
    end: T.Vector3,
    radius: number,
    m: T.Material,
  ) {
    const direction = end.clone().sub(start);
    const g = new T.CylinderGeometry(radius, radius, direction.length(), 20);
    g.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(v(0, 1, 0), direction.normalize()),
    );
    const center = start.clone().lerp(end, 0.5);
    fixed(g, m, center.x, center.y, center.z);
  }

  const lamps = new T.InstancedMesh(
    new T.SphereGeometry(0.021, 12, 8),
    new T.MeshBasicMaterial({ toneMapped: false }),
    6,
  );
  const idle = new T.Color(0x354445),
    ready = new T.Color(0x86ffe6);
  const waiting = new T.Color(0xffb356),
    light = new T.Color();
  apparatus.add(lamps);
  for (const side of [-1, 1]) {
    const x = side * rackX;
    fixed(round(0.89, 0.16, 0.89, 0.075), ceramic, x, -0.974, -0.03);
    fixed(round(0.77, 0.045, 0.77, 0.02), interior, x, -1.061, -0.03);
    fixed(round(0.52, 0.39, 0.3, 0.067), metal, x, -0.774, -0.135);
    // Open picture-frame racks let a missing file offset show as a vacant bay.
    const rim = roundRect(0.747, 1.49, 0.087);
    rim.holes.push(new T.Path(roundRect(0.614, 1.27, 0.043).getPoints(12)));
    fixed(extrude(rim, 0.295, 0.019), ceramic, x, 0.069, -0.086);
    // Engraved send/receive arrows read in either page language.
    const arrowTip = 0.759 - side * 0.031;
    rod(
      v(x, 0.759 + side * 0.028, 0.084),
      v(x, arrowTip, 0.084),
      0.0065,
      interior,
    );
    for (const wing of [-1, 1]) {
      rod(
        v(x, arrowTip, 0.084),
        v(x + wing * 0.027, arrowTip + side * 0.023, 0.084),
        0.0065,
        interior,
      );
    }
    rod(
      v(x - 0.055, 0.717, 0.084),
      v(x + 0.055, 0.717, 0.084),
      0.0065,
      interior,
    );
    fixed(round(0.647, 1.33, 0.075, 0.035), interior, x, 0.069, -0.2);
    // Three lamps sit below the file bays, clear of the separate chat slot.
    fixed(round(0.545, 0.115, 0.046, 0.018), metal, x, -0.213, -0.134);
    fixed(round(0.52, 0.09, 0.03, 0.012), interior, x, -0.213, -0.115);
    for (let i = 0; i < 3; i++) {
      const px = x - 0.184 + i * 0.081;
      fixed(
        new T.CylinderGeometry(0.029, 0.029, 0.012, 16).rotateX(Math.PI / 2),
        metal,
        px,
        -0.213,
        -0.098,
      );
      const n = i + (side > 0 ? 3 : 0);
      lamps.setMatrixAt(n, new T.Matrix4().makeTranslation(px, -0.213, -0.089));
    }
    for (let i = 0; i < 6; i++) {
      fixed(
        new T.BoxGeometry(0.011, 0.048, 0.008),
        metal,
        x + 0.045 + i * 0.032,
        -0.213,
        -0.097,
      );
    }
    for (let i = -3; i <= 3; i++) {
      fixed(
        new T.BoxGeometry(0.024, 0.004, 0.212),
        metal,
        x + i * 0.068,
        -0.892,
        0.206,
      );
    }
    for (const y of slotY) {
      fixed(round(0.536, 0.2, 0.028, 0.011), metal, x, y, -0.144);
      fixed(round(0.493, 0.159, 0.018, 0.008), interior, x, y, -0.124);
      for (const foot of [-1, 1]) {
        fixed(
          round(0.041, 0.03, 0.3, 0.012),
          metal,
          x + foot * 0.215,
          y - 0.104,
          0.014,
        );
      }
    }
    fixed(round(0.57, 0.045, 0.305, 0.018), bronze, x, -0.558, 0.008);
    for (const col of [-1, 1]) {
      for (const row of [-1, 1]) {
        const px = x + col * 0.304,
          py = 0.069 + row * 0.684;
        fixed(
          new T.CylinderGeometry(0.022, 0.022, 0.01, 20).rotateX(Math.PI / 2),
          metal,
          px,
          py,
          0.083,
        );
        fixed(
          new T.CylinderGeometry(0.009, 0.009, 0.003, 6).rotateX(Math.PI / 2),
          interior,
          px,
          py,
          0.09,
        );
      }
    }
  }
  // Tension rods hold the two end racks apart. The data path above them
  // forks only after the common datagram link clears its central guides.
  for (const z of [-0.2, 0.03])
    rod(v(-rackX, -0.864, z), v(rackX, -0.864, z), 0.034, metal);
  const fileLane = lane(false, slotY[1]),
    chatLane = lane(true, -0.423);
  for (const [path, isChat] of [
    [fileLane, false],
    [chatLane, true],
  ] as const) {
    for (const index of [1, 2, 3]) {
      if (isChat && index === 2) continue;
      const curve = path.curves[index];
      for (const z of [-0.089, 0.03]) {
        fixed(
          new T.TubeGeometry(
            curve,
            index === 2 ? 1 : 24,
            index === 2 ? 0.028 : 0.021,
            10,
            false,
          ),
          isChat || index === 2 ? bronze : metal,
          0,
          -0.093,
          z - 0.055,
        );
      }
    }
  }
  for (const x of [-0.436, 0.436]) {
    fixed(round(0.074, 0.087, 0.255, 0.026), interior, x, -0.191, 0.191);
    rod(v(x, -0.83, -0.085), v(x, -0.22, 0.154), 0.027, metal);
  }
  for (const [m, pieces] of batches) {
    apparatus.add(new T.Mesh(mergeGeometries(pieces)!, m));
    pieces.forEach((g) => g.dispose());
  }

  const frames = slotY.map((_, i) => fileFragment(i, fileSurface, ink));
  const replacement = frames[1].clone();
  const chat = chatFrame(chatSurface, ink);
  apparatus.add(...frames, replacement, chat);
  const paths = slotY.map((y) => lane(false, y));
  function move(frame: T.Group, path: T.CurvePath<T.Vector3>, t: number) {
    path.getPoint(t, frame.position);
    frame.rotation.y = -0.14 * Math.sin(Math.PI * t);
    frame.rotation.z = Math.sin(2 * Math.PI * t) * 0.047;
  }
  function transfer(progress: number, packetScale = 1) {
    frames[0].scale.setScalar(packetScale);
    frames[2].scale.setScalar(packetScale);
    chat.scale.setScalar(packetScale);
    move(frames[0], paths[0], easing(progress, -0.1, 0.27));
    move(chat, chatLane, easing(progress, 0.27, 0.62));
    move(frames[2], paths[2], easing(progress, 0.43, 0.76));

    // Offset one is lost in flight. The chat and later file fragment can
    // arrive before the sender's timeout and retransmission fill that gap.
    const lost = easing(progress, 0.299, 0.386);
    const first = frames[1];
    first.visible = lost < 1;
    move(first, paths[1], 0.52 * easing(progress, 0.09, 0.374));
    first.scale.setScalar((1 - lost) * packetScale);
    first.position.y -= lost * 0.125;
    replacement.visible = progress > 0.585;
    replacement.scale.setScalar(easing(progress, 0.585, 0.665) * packetScale);
    move(replacement, paths[1], easing(progress, 0.687, 0.976));
    // Offset one stays amber through the gap, even after offset two arrives.
    for (let i = 0; i < 3; i++) {
      const arrived = easing(progress, delivered[i] - 0.038, delivered[i]);
      const sent = easing(progress, departed[i], departed[i] + 0.06);
      const retry = i === 1 && lost > 0.5 && progress < 0.976;
      lamps.setColorAt(
        i,
        light
          .copy(idle)
          .lerp(
            retry ? waiting : ready,
            packetScale * (retry ? 1 : 1 - 0.84 * sent),
          ),
      );
      lamps.setColorAt(
        i + 3,
        light
          .copy(idle)
          .lerp(
            retry ? waiting : ready,
            packetScale * (retry ? 0.62 : arrived),
          ),
      );
    }
    lamps.instanceColor!.needsUpdate = true;
  }
  let focus = 0,
    lastFocus = -1,
    lastTime = 0,
    heldSince = 0,
    playhead = 0;
  function pose(progress: number) {
    focus = progress;
  }
  function animate(seconds: number, pointerX: number, pointerY: number) {
    const dt = Math.min(0.08, Math.max(0, seconds - lastTime));
    lastTime = seconds;
    if (Math.abs(focus - lastFocus) > 0.0003) {
      heldSince = seconds;
      lastFocus = focus;
    }
    if (seconds - heldSince < 0.48) {
      playhead = T.MathUtils.damp(playhead, focus, 17, dt);
    } else {
      // Let a complete transaction play while the reader stays here. After
      // delivery the three pieces clear their bays before a new file arrives.
      playhead = (playhead + dt * 0.145) % 1.33;
    }
    const reload = playhead >= 1.23;
    const size = reload
      ? easing(playhead, 1.23, 1.33)
      : 1 - easing(playhead, 1.1, 1.23);
    transfer(reload ? 0 : Math.min(playhead, 1), size);
    apparatus.rotation.set(
      -pointerY * 0.049,
      -0.09 + pointerX * 0.13 + Math.sin(seconds * 0.51) * 0.025,
      0,
      "YXZ",
    );
  }
  transfer(0);
  return { group, pose, animate };
}
