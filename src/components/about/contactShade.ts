import * as T from "three";

// Local contact shadows move with the miniatures, independent of the larger
// baked shadow under the exhibit. One small texture serves the whole scene.
export function contactShade(color: number) {
  const sheet = document.createElement("canvas");
  sheet.width = sheet.height = 96;
  const context = sheet.getContext("2d")!;
  const fade = context.createRadialGradient(48, 48, 0, 48, 48, 48);
  fade.addColorStop(0, "#fff");
  fade.addColorStop(0.38, "#ffffffc0");
  fade.addColorStop(0.68, "#ffffff54");
  fade.addColorStop(1, "#ffffff00");
  context.fillStyle = fade;
  context.fillRect(0, 0, 96, 96);
  const map = new T.CanvasTexture(sheet);
  const plane = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  return (width: number, depth: number, opacity: number) => {
    const material = new T.MeshBasicMaterial({
      map,
      color,
      opacity,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    const mesh = new T.Mesh(plane, material);
    mesh.scale.set(width, 1, depth);
    return mesh;
  };
}
