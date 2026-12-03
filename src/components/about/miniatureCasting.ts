import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type Point = [number, number, number];

// Merge the coloured parts of a miniature into one draw per finish.
export class Model {
  private parts: T.BufferGeometry[] = [];
  solid(
    geometry: T.BufferGeometry,
    color: number,
    at: Point,
    rot: Point = [0, 0, 0],
  ) {
    const mesh = geometry.index ? geometry.toNonIndexed() : geometry;
    if (mesh !== geometry) geometry.dispose();
    mesh.deleteAttribute("uv");
    mesh.clearGroups();
    mesh.applyMatrix4(
      new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot)),
    );
    mesh.translate(...at);
    const c = new T.Color(color);
    const rgb = new Float32Array(mesh.getAttribute("position").count * 3);
    for (let i = 0; i < rgb.length; i += 3) c.toArray(rgb, i);
    mesh.setAttribute("color", new T.BufferAttribute(rgb, 3));
    this.parts.push(mesh);
  }
  box(size: Point, at: Point, color: number, rot: Point = [0, 0, 0]) {
    this.solid(new T.BoxGeometry(...size), color, at, rot);
  }
  post(
    top: number,
    base: number,
    height: number,
    at: Point,
    color: number,
    sides = 16,
  ) {
    this.solid(new T.CylinderGeometry(top, base, height, sides), color, at);
  }
  rod(a: Point, b: Point, radius: number, color: number, sides = 6) {
    const from = new T.Vector3(...a),
      to = new T.Vector3(...b);
    const delta = to.clone().sub(from);
    const geometry = new T.CylinderGeometry(
      radius,
      radius,
      delta.length(),
      sides,
    );
    geometry.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        delta.normalize(),
      ),
    );
    const center = from.lerp(to, 0.5);
    this.solid(geometry, color, [center.x, center.y, center.z]);
  }
  profile(shape: T.Shape, depth: number, at: Point, color: number) {
    const mesh = new T.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: false,
      curveSegments: 12,
    });
    mesh.translate(0, 0, -depth / 2);
    this.solid(mesh, color, at);
  }
  finish(material: T.Material) {
    const merged = mergeGeometries(this.parts)!;
    this.parts.forEach((part) => part.dispose());
    return new T.Mesh(merged, material);
  }
}
