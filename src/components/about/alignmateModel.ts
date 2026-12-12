import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);

// A spatial reading of the paper's MemoTree. Lavender checkpoints preserve a
// conversation path. The gold rail alongside it is the separate milestone plan.
export function createAlignmateModel(zh: boolean, labelFamily: string) {
  const group = new T.Group();
  const frame = new T.Group();
  group.add(frame);
  const surface = (color: number, metalness: number, roughness: number) =>
    new T.MeshStandardMaterial({ color, metalness, roughness });
  const shell = surface(0xede9e1, 0.22, 0.36);
  const pewter = surface(0x999991, 0.81, 0.3);
  const dark = surface(0x3b3c3b, 0.55, 0.32);
  const lilac = surface(0x9382cc, 0.36, 0.35);
  const amethyst = surface(0x665495, 0.4, 0.28);
  const brass = surface(0xc69d53, 0.76, 0.29);
  const translucent = surface(0xd4c7f5, 0.27, 0.16);
  const groups = new Map<T.Material, T.BufferGeometry[]>();
  const identity = new T.Quaternion();
  const unit = v(1, 1, 1);
  function add(
    geometry: T.BufferGeometry,
    mat: T.Material,
    at: T.Vector3,
    rotate = identity,
  ) {
    geometry.applyMatrix4(new T.Matrix4().compose(at, rotate, unit));
    const vertices = geometry.index ? geometry.toNonIndexed() : geometry;
    if (vertices !== geometry) geometry.dispose();
    if (!groups.has(mat)) groups.set(mat, []);
    groups.get(mat)!.push(vertices);
  }
  const box = (w: number, h: number, d: number, r: number) =>
    new RoundedBoxGeometry(w, h, d, 2, r);
  function bar(a: T.Vector3, b: T.Vector3, radius: number, mat: T.Material) {
    const offset = b.clone().sub(a);
    const cylinder = new T.CylinderGeometry(
      radius,
      radius,
      offset.length(),
      16,
    );
    add(
      cylinder,
      mat,
      a.clone().lerp(b, 0.5),
      new T.Quaternion().setFromUnitVectors(v(0, 1, 0), offset.normalize()),
    );
  }
  function wire(curve: T.Curve<T.Vector3>, radius: number, mat: T.Material) {
    add(new T.TubeGeometry(curve, 48, radius, 10, false), mat, v(0, 0, 0));
  }
  const disk = (r: number, d: number) =>
    new T.CylinderGeometry(r, r, d, 32).rotateX(Math.PI / 2);
  function node(at: T.Vector3, radius: number, color: T.Material) {
    const layer = (z: number) => at.clone().add(v(0, 0, z));
    add(disk(radius, 0.072), pewter, layer(0));
    add(disk(radius * 0.92, 0.037), color, layer(0.044));
    add(new T.TorusGeometry(radius * 0.77, 0.007, 6, 36), pewter, layer(0.066));
    add(disk(radius * 0.27, 0.018), shell, layer(0.066));
  }

  // A small cast foot and standoffs place the leaves at visibly different depths.
  add(box(3.18, 0.17, 1.04, 0.076), shell, v(0, -1.09, 0));
  add(box(3.02, 0.034, 0.91, 0.016), pewter, v(0, -1.178, 0));
  add(box(2.94, 0.023, 0.85, 0.011), dark, v(0, -1.2, 0));
  add(box(3.08, 0.014, 1.044, 0.006), brass, v(0, -1.112, 0));
  const planX = 0.93,
    treeX = -0.11;
  const scope = v(treeX, 0.96, 0),
    outline = v(treeX, 0.6, 0),
    fork = v(treeX, 0.22, 0);
  const draft = v(treeX, -0.23, 0),
    original = v(treeX, -0.71, 0);
  const revisit = v(0.47, -0.2, 0.4),
    alternate = v(0.53, -0.73, 0.52);
  const rail = new T.LineCurve3(scope, original);
  const branch = new T.CubicBezierCurve3(
    fork,
    v(treeX, -0.05, 0),
    v(0.47, 0.03, 0.39),
    revisit,
  );
  const branchTip = new T.CubicBezierCurve3(
    revisit,
    v(0.51, -0.32, 0.45),
    v(0.53, -0.64, 0.52),
    alternate,
  );
  wire(rail, 0.026, amethyst);
  wire(branch, 0.032, lilac);
  wire(branchTip, 0.029, lilac);
  [scope, outline, fork, draft, original, revisit, alternate].forEach((p, i) =>
    node(
      p,
      i === 2 ? 0.136 : i === 6 ? 0.139 : 0.105,
      i < 3 || i > 4 ? translucent : pewter,
    ),
  );
  bar(v(treeX, -1.006, -0.035), v(treeX, -0.74, -0.035), 0.033, pewter);
  bar(v(0.53, -1.006, 0.47), v(0.53, -0.77, 0.47), 0.03, pewter);
  bar(v(planX, -1.005, -0.27), v(planX, 1.03, -0.27), 0.022, brass);
  // Recessed sockets seat all three rails in the base.
  for (const [x, z] of [
    [treeX, -0.035],
    [0.53, 0.47],
    [planX, -0.27],
  ]) {
    const radius = z > 0 ? 0.048 : 0.093;
    add(
      new T.CylinderGeometry(radius * 0.87, radius, 0.035, 24),
      pewter,
      v(x, -0.994, z),
    );
    add(
      new T.CylinderGeometry(radius * 0.72, radius * 0.76, 0.016, 24),
      brass,
      v(x, -0.97, z),
    );
  }
  const milestones = [
    v(planX, 0.96, -0.27),
    v(planX, 0.22, -0.27),
    v(planX, -0.65, -0.27),
  ];
  milestones.forEach((p, i) => node(p, i === 1 ? 0.158 : 0.128, brass));
  for (const [from, to] of [
    [scope, milestones[0]],
    [fork, milestones[1]],
  ]) {
    const z = -0.085;
    const a = from.clone().add(v(0, 0, z)),
      b = to.clone().add(v(0, 0, z));
    wire(
      new T.CubicBezierCurve3(
        a,
        a.clone().add(v(0.36, 0, 0)),
        b.clone().sub(v(0.3, 0, 0)),
        b,
      ),
      0.009,
      brass,
    );
  }

  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1024;
  const ink = canvas.getContext("2d")!;
  const labels = zh
    ? [
        ["写作计划", "先列提纲"],
        ["检查点", "换一个开头"],
        ["另存的分支", "保留原稿"],
      ]
    : [
        ["Writing plan", "Set the outline"],
        ["Checkpoint", "Try a new opening"],
        ["Saved branch", "Keep the draft"],
      ];
  const cards = [
    v(-0.98, 0.81, -0.14),
    v(-1.01, 0.14, 0.12),
    v(-0.96, -0.52, -0.16),
  ];
  const widths = [1.18, 1.31, 1.15];
  for (let i = 0; i < 3; i++) {
    const y = i * 320,
      w = 1024;
    ink.fillStyle = "#f9f7f1";
    ink.fillRect(0, y, w, 320);
    ink.fillStyle = "#76648f";
    ink.fillRect(42, y + 44, 9, 41);
    ink.fillStyle = "#615b66";
    ink.font = `500 54px ${labelFamily}`;
    ink.fillText(labels[i][0], 74, y + 82);
    ink.fillStyle = "#26282a";
    ink.font = `500 89px ${labelFamily}`;
    ink.fillText(labels[i][1], 44, y + 201);
    ink.strokeStyle = "#cecbc5";
    ink.lineWidth = 3;
    ink.beginPath();
    ink.moveTo(45, y + 266);
    ink.lineTo(965, y + 266);
    ink.stroke();
    const lines = i === 2 ? 2 : 4;
    for (let n = 0; n < lines; n++) {
      ink.fillStyle = i === 1 ? "#ae99d3" : "#c5bdcc";
      ink.fillRect(45 + n * 27, y + 282, 18, 5);
    }
  }
  const lettering = new T.CanvasTexture(canvas);
  lettering.colorSpace = T.SRGBColorSpace;
  lettering.anisotropy = 4;
  const paper = new T.MeshBasicMaterial({ map: lettering, toneMapped: false });
  const oneSide = new T.Quaternion().setFromEuler(new T.Euler(0, 0.09, 0));
  const cardHeight = 0.38;
  for (let i = 0; i < cards.length; i++) {
    const at = cards[i],
      w = widths[i];
    add(box(w + 0.035, cardHeight + 0.035, 0.067, 0.026), pewter, at, oneSide);
    const face = new T.PlaneGeometry(w, cardHeight);
    const uv = face.getAttribute("uv");
    for (let n = 0; n < uv.count; n++)
      uv.setY(n, 1 - ((1 - uv.getY(n)) * 320 + i * 320) / 1024);
    add(face, paper, at.clone().add(v(0.004, 0, 0.035)), oneSide);
    const end = [scope, fork, original][i];
    const first = at.clone().add(v(w / 2, 0, -0.02));
    wire(
      new T.CubicBezierCurve3(
        first,
        first.clone().add(v(0.2, 0, 0)),
        end.clone().sub(v(0.16, 0, 0.035)),
        end.clone().sub(v(0, 0, 0.035)),
      ),
      0.014,
      pewter,
    );
  }
  const plan = document.createElement("canvas");
  plan.width = 512;
  plan.height = 512;
  const type = plan.getContext("2d")!;
  const stages = zh ? ["提纲", "初稿", "修订"] : ["Outline", "Draft", "Revise"];
  for (let i = 0; i < stages.length; i++) {
    const y = 160 * i;
    type.fillStyle = "#f5e7cd";
    type.fillRect(0, y, 512, 160);
    type.fillStyle = "#5d4329";
    type.font = `500 84px ${labelFamily}`;
    type.fillText(stages[i], 80, y + 106);
  }
  const indexMap = new T.CanvasTexture(plan);
  indexMap.colorSpace = T.SRGBColorSpace;
  indexMap.anisotropy = 4;
  const indexInk = new T.MeshBasicMaterial({
    map: indexMap,
    toneMapped: false,
  });
  milestones.forEach((at, i) => {
    const w = 0.54,
      h = 0.17,
      x = at.x + 0.4;
    const center = v(x, at.y, at.z);
    add(box(w + 0.032, h + 0.025, 0.048, 0.019), brass, center);
    const face = new T.PlaneGeometry(w, h);
    const uv = face.getAttribute("uv");
    for (let n = 0; n < uv.count; n++)
      uv.setY(n, 1 - ((1 - uv.getY(n)) * 160 + i * 160) / 512);
    add(face, indexInk, v(x, at.y, at.z + 0.025));
  });
  for (const [mat, pieces] of groups) {
    const merged = mergeGeometries(pieces)!;
    const mesh = new T.Mesh(merged, mat);
    frame.add(mesh);
    pieces.forEach((piece) => piece.dispose());
  }

  // The selector replays the paper's revision example: step back from the
  // first draft to the outline, then take the other path. Both drafts stay put.
  const travel = new T.CurvePath<T.Vector3>();
  travel.add(new T.LineCurve3(original, fork));
  travel.add(branch);
  travel.add(branchTip);
  const selector = new T.Mesh(
    new T.TorusGeometry(0.15, 0.018, 12, 48),
    amethyst,
  );
  const milestoneSelector = new T.Mesh(
    new T.TorusGeometry(0.18, 0.012, 10, 48),
    brass,
  );
  const guide = new T.Mesh(
    new T.SphereGeometry(0.039, 16, 10),
    new T.MeshStandardMaterial({
      color: 0xc1a5ff,
      emissive: 0x8341df,
      metalness: 0.18,
      roughness: 0.16,
    }),
  );
  selector.add(guide);
  const planGuide = new T.Mesh(
    guide.geometry,
    new T.MeshStandardMaterial({
      color: 0xffebac,
      emissive: 0xe59330,
      metalness: 0.35,
      roughness: 0.18,
    }),
  );
  milestoneSelector.add(planGuide);
  frame.add(selector, milestoneSelector);
  let progress = 0.5;
  const smooth = T.MathUtils.smootherstep;
  const forkAt = travel.curves[0].getLength() / travel.getLength();
  function animate(time: number, pointerX = 0, pointerY = 0) {
    const t = (time / 11.8 + 0.24 * progress) % 1;
    // Pause at the fork so the return to the checkpoint reads as a decision.
    const leg = t < 0.5 ? t : 1 - t;
    const along =
      forkAt * smooth(leg, 0.045, 0.197) +
      (1 - forkAt) * smooth(leg, 0.244, 0.444);
    travel.getPoint(along, selector.position);
    selector.position.z += 0.088;
    const pulse = 1 - smooth(Math.abs(along - forkAt), 0.004, 0.13);
    selector.scale.setScalar(1 + 0.088 * pulse + 0.024 * Math.sin(time * 2.15));
    guide.material.emissiveIntensity = 0.42 + 0.8 * pulse;
    // Changing branches restores its planning state along with its conversation.
    const restoring = smooth(along, 0, forkAt) * (1 - smooth(along, forkAt, 1));
    milestoneSelector.position
      .copy(milestones[2])
      .lerp(milestones[1], restoring);
    milestoneSelector.position.z += 0.083;
    frame.rotation.set(
      -0.023 + pointerY * 0.035,
      -0.23 + pointerX * 0.1 + 0.12 * (progress - 0.5),
      0.013,
      "YXZ",
    );
  }
  function pose(p: number) {
    progress = p;
  }
  animate(0);
  return { group, pose, animate };
}
