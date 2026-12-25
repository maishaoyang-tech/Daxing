import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RHINO_SIGNS } from './rhino-profiles.js';

export function shapeFromPoints(points) {
  const shape = new THREE.Shape();
  points.forEach(([x, y], index) => index ? shape.lineTo(x, y) : shape.moveTo(x, y));
  shape.closePath();
  return shape;
}

export function roundedPolygon(points, radius = 0.02) {
  const shape = new THREE.Shape();
  const count = points.length;
  const entries = points.map((p, i) => {
    const prev = new THREE.Vector2(...points[(i - 1 + count) % count]);
    const curr = new THREE.Vector2(...p);
    const next = new THREE.Vector2(...points[(i + 1) % count]);
    const r = Math.min(radius, curr.distanceTo(prev) * 0.22, curr.distanceTo(next) * 0.22);
    const a = curr.clone().add(prev.clone().sub(curr).normalize().multiplyScalar(r));
    const b = curr.clone().add(next.clone().sub(curr).normalize().multiplyScalar(r));
    return { curr, a, b };
  });
  shape.moveTo(entries[0].a.x, entries[0].a.y);
  for (let i = 0; i < count; i++) {
    const e = entries[i];
    const n = entries[(i + 1) % count];
    shape.quadraticCurveTo(e.curr.x, e.curr.y, e.b.x, e.b.y);
    shape.lineTo(n.a.x, n.a.y);
  }
  shape.closePath();
  return shape;
}

export function extruded(shape, depth, materials, uvWidth, uvHeight) {
  const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 8 });
  if (uvWidth && uvHeight) {
    const pos = geometry.attributes.position;
    const uv = geometry.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / uvWidth + 0.5, pos.getY(i) / uvHeight);
    uv.needsUpdate = true;
  }
  const mesh = new THREE.Mesh(geometry, materials);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function box(w, h, d, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function cylinder(radius, length, material, axis = 'y') {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 16), material);
  if (axis === 'z') mesh.rotation.x = Math.PI / 2;
  if (axis === 'x') mesh.rotation.z = Math.PI / 2;
  mesh.castShadow = true;
  return mesh;
}

export function hollowTube(width, depth, length, wall, material) {
  const group = new THREE.Group();
  group.add(box(wall, length, depth, material, -(width - wall) / 2, 0, 0));
  group.add(box(wall, length, depth, material, (width - wall) / 2, 0, 0));
  group.add(box(width - wall * 2, length, wall, material, 0, 0, -(depth - wall) / 2));
  group.add(box(width - wall * 2, length, wall, material, 0, 0, (depth - wall) / 2));
  return group;
}

export function tubeBetween(a, b, width, depth, wall, material) {
  const start = new THREE.Vector2(...a);
  const end = new THREE.Vector2(...b);
  const delta = end.clone().sub(start);
  const group = hollowTube(width, depth, delta.length(), wall, material);
  group.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0);
  group.rotation.z = -Math.atan2(delta.x, delta.y);
  return group;
}

export function addEdgeStrips(group, points, zCenter, depth, stripWidth, material) {
  const geometries = [];
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const quaternion = new THREE.Quaternion();
  const scale = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < points.length; i++) {
    const a = new THREE.Vector2(...points[i]);
    const b = new THREE.Vector2(...points[(i + 1) % points.length]);
    const delta = b.clone().sub(a);
    const length = delta.length();
    const geometry = new THREE.BoxGeometry(length, stripWidth, depth);
    position.set((a.x + b.x) / 2, (a.y + b.y) / 2, zCenter);
    quaternion.setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.atan2(delta.y, delta.x));
    matrix.compose(position, quaternion, scale);
    geometry.applyMatrix4(matrix);
    geometries.push(geometry);
  }
  const merged = mergeGeometries(geometries);
  geometries.forEach((geometry) => geometry.dispose());
  const mesh = new THREE.Mesh(merged, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
}

export function triangularGusset(width, height, depth, material) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0); shape.lineTo(width, 0); shape.lineTo(0, height); shape.closePath();
  return extruded(shape, depth, material);
}

export function lineBetween(a, b, color = 0x527067) {
  const geometry = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...a), new THREE.Vector3(...b)]);
  return new THREE.Line(geometry, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.8 }));
}

export function outlinePoints(type) {
  return RHINO_SIGNS[type].outline;
}

export function raisedShapes(type) {
  return Object.fromEntries(
    Object.entries(RHINO_SIGNS[type].raised).map(([name, panel]) => [name, shapeFromPoints(panel.points)]),
  );
}
