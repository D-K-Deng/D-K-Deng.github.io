import * as T from "three";

export type Point = [number, number, number];

// Merge the coloured parts of a miniature into one draw per finish.
export class Model {
  private parts: { geometry: T.BufferGeometry; color: number; at: Point }[] =
    [];
  solid(
    geometry: T.BufferGeometry,
    color: number,
    at: Point,
    rot: Point = [0, 0, 0],
  ) {
    if (rot[0] || rot[1] || rot[2]) {
      geometry.applyMatrix4(
        new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot)),
      );
    }
    this.parts.push({ geometry, color, at });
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
    // Keep the shared vertices of curved pieces. Write straight into the final
    // buffers so no expanded triangle lists or per-piece colour buffers survive.
    let vertices = 0,
      count = 0;
    for (const { geometry } of this.parts) {
      vertices += geometry.attributes.position.count;
      count += geometry.index?.count ?? geometry.attributes.position.count;
    }
    const xyz = new Float32Array(vertices * 3);
    const normals = new Float32Array(vertices * 3);
    const colors = new Float32Array(vertices * 3);
    const indices =
      vertices > 65535 ? new Uint32Array(count) : new Uint16Array(count);
    const ink = new T.Color();
    let vertex = 0,
      cursor = 0;
    for (const { geometry, color, at } of this.parts) {
      const { position, normal } = geometry.attributes;
      const source = geometry.index?.array;
      if (source) {
        for (let i = 0; i < source.length; i++)
          indices[cursor++] = vertex + source[i];
      } else {
        for (let i = 0; i < position.count; i++) indices[cursor++] = vertex + i;
      }
      ink.setHex(color);
      normals.set(normal.array, vertex * 3);
      for (let i = 0; i < position.array.length; i += 3) {
        const k = vertex++ * 3;
        xyz[k] = position.array[i] + at[0];
        xyz[k + 1] = position.array[i + 1] + at[1];
        xyz[k + 2] = position.array[i + 2] + at[2];
        ink.toArray(colors, k);
      }
      geometry.dispose();
    }
    this.parts.length = 0;
    const merged = new T.BufferGeometry();
    merged.setAttribute("position", new T.BufferAttribute(xyz, 3));
    merged.setAttribute("normal", new T.BufferAttribute(normals, 3));
    merged.setAttribute("color", new T.BufferAttribute(colors, 3));
    merged.setIndex(new T.BufferAttribute(indices, 1));
    return new T.Mesh(merged, material);
  }
}
