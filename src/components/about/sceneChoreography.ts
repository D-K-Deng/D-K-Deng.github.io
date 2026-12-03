import * as THREE from "three";

const smooth = (a: number, b: number, value: number) => {
  const t = THREE.MathUtils.clamp((value - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Keep the authored poses, so scrolling backwards exactly reverses assembly. */
export function prepareSceneChoreography(group: THREE.Group) {
  group.userData.assembly = group.children.map((object) => ({
    object,
    position: object.position.clone(),
    scale: object.scale.clone(),
  }));
}

export function choreographScene(
  group: THREE.Group,
  chapter: number,
  progress: number,
  entry: number,
  exit: number,
  compact: boolean,
) {
  const arrive = smooth(entry - 0.032, entry + 0.032, progress);
  const depart = smooth(exit - 0.026, exit + 0.032, progress);
  const expansion =
    0.25 + smooth(entry - 0.014, entry + 0.045, progress) * 0.75;
  const direction = chapter % 2 ? 1 : -1;
  group.position.x +=
    direction * ((1 - arrive) * 1.15 - depart * 0.65) * (compact ? 0.4 : 1);
  group.position.y += (1 - arrive) * -0.35 + depart * 0.5;
  group.position.z = (1 - arrive) * -3.2 + depart * 1.8;
  group.scale.multiplyScalar((0.86 + arrive * 0.14) * (1 + depart * 0.08));

  const parts = group.userData.assembly as {
    object: THREE.Object3D;
    position: THREE.Vector3;
    scale: THREE.Vector3;
  }[];
  parts.forEach(({ object, position, scale }, index) => {
    const delay = (index % 9) * 0.002;
    const reveal = smooth(
      entry - 0.014 + delay,
      entry + 0.037 + delay,
      progress,
    );
    if (chapter === 1 && index > 0) {
      object.scale.copy(scale);
      object.scale.y *= 0.08 + reveal * 0.92;
      object.position.y = position.y * reveal;
    } else if (chapter === 3 || chapter === 5) {
      object.position.copy(position).multiplyScalar(expansion);
      if (object instanceof THREE.Line) {
        object.scale.copy(scale).multiplyScalar(expansion);
      } else if (
        object.name.includes("node") ||
        object.name.includes("satellite") ||
        object.name.includes("panel")
      ) {
        object.scale.copy(scale).multiplyScalar(0.15 + reveal * 0.85);
      }
    } else if (chapter === 4 && object.name.startsWith("tentacle")) {
      object.scale.copy(scale).multiplyScalar(0.45 + reveal * 0.55);
    } else if (chapter === 6 && object.name.startsWith("music-bar")) {
      object.scale.y *= reveal;
    }
  });
}
