import * as THREE from "/vendor/three/three.module.js";

// Clip the connected lining at the seams so low-poly faces do not leave
// triangular shards across the open doorway. Interpolate every attribute.
function splitLining(geometry) {
  const attributes = Object.entries(geometry.attributes);
  const moving = [],
    fixed = [];
  const planes = [
    [0, -76, -1],
    [1, 121, -1],
    [2, -8, 1],
    [2, 100, -1],
  ];
  const mix = (a, b, t) =>
    Object.fromEntries(
      attributes.map(([name]) => [
        name,
        a[name].map((v, i) => v + (b[name][i] - v) * t),
      ]),
    );
  const cut = (polygon, axis, edge, sign) => {
    const inside = [],
      outside = [];
    for (let i = 0; i < polygon.length; i++) {
      const a = polygon[i],
        b = polygon[(i + 1) % polygon.length];
      const da = (a.position[axis] - edge) * sign;
      const db = (b.position[axis] - edge) * sign;
      (da >= 0 ? inside : outside).push(a);
      if (da >= 0 !== db >= 0) {
        const intersection = mix(a, b, da / (da - db));
        inside.push(intersection);
        outside.push(intersection);
      }
    }
    return [inside, outside];
  };
  const triangulate = (polygon, output) => {
    for (let i = 1; i < polygon.length - 1; i++)
      output.push(polygon[0], polygon[i], polygon[i + 1]);
  };
  for (let i = 0; i < geometry.index.count; i += 3) {
    let polygon = [0, 1, 2].map((offset) => {
      const vertex = geometry.index.getX(i + offset);
      return Object.fromEntries(
        attributes.map(([name, attribute]) => [
          name,
          Array.from({ length: attribute.itemSize }, (_, component) =>
            attribute.getComponent(vertex, component),
          ),
        ]),
      );
    });
    for (const plane of planes) {
      const [inside, outside] = cut(polygon, ...plane);
      triangulate(outside, fixed);
      polygon = inside;
      if (!polygon.length) break;
    }
    triangulate(polygon, moving);
  }
  const build = (vertices) => {
    const result = new THREE.BufferGeometry();
    for (const [name, attribute] of attributes)
      result.setAttribute(
        name,
        new THREE.Float32BufferAttribute(
          vertices.flatMap((vertex) => vertex[name]),
          attribute.itemSize,
        ),
      );
    result.normalizeNormals();
    result.computeBoundingBox();
    result.computeBoundingSphere();
    return result;
  };
  return [build(moving), build(fixed)];
}

// The supplied MDX stores separate panels in combined meshes. Split only the
// front passenger door's existing geometry; retain all original vertex attributes.
export function prepareDoor(scene) {
  const door = new THREE.Group();
  door.name = "FrontPassengerDoor";
  door.position.set(-87, 75, 95);
  scene.add(door);
  scene.updateMatrixWorld(true);
  const names =
    /^(polySurface70|sidewindow|Window_molding|hendls|mirror_marker|mirror_p02|Mirror_p01|Mirror_glass|Interior)$/;
  const meshes = [];
  scene.traverse((mesh) => {
    if (mesh.isMesh && names.test(mesh.name)) meshes.push(mesh);
  });
  for (const mesh of meshes) {
    const geometry = mesh.geometry;
    if (mesh.name === "Interior") {
      const [panelGeometry, fixedGeometry] = splitLining(geometry);
      const panel = new THREE.Mesh(panelGeometry, mesh.material);
      panel.name = "Interior_door";
      panel.userData.enterInterior = true;
      panel.applyMatrix4(mesh.matrixWorld);
      scene.add(panel);
      door.attach(panel);
      mesh.geometry = fixedGeometry;
      geometry.dispose();
      continue;
    }
    const position = geometry.attributes.position;
    const index = geometry.index;
    if (!index) continue;
    const parents = Array.from({ length: position.count }, (_, i) => i);
    const root = (i) => {
      while (parents[i] !== i) {
        parents[i] = parents[parents[i]];
        i = parents[i];
      }
      return i;
    };
    const join = (a, b) => {
      parents[root(a)] = root(b);
    };
    const welded = new Map();
    for (let i = 0; i < position.count; i++) {
      const key = [position.getX(i), position.getY(i), position.getZ(i)]
        .map((v) => Math.round(v * 100))
        .join(",");
      if (welded.has(key)) join(i, welded.get(key));
      else welded.set(key, i);
    }
    for (let i = 0; i < index.count; i += 3) {
      join(index.getX(i), index.getX(i + 1));
      join(index.getX(i), index.getX(i + 2));
    }
    const bounds = new Map();
    const point = new THREE.Vector3();
    for (let i = 0; i < position.count; i++) {
      const id = root(i);
      if (!bounds.has(id)) bounds.set(id, new THREE.Box3());
      bounds.get(id).expandByPoint(point.fromBufferAttribute(position, i));
    }
    const moving = [],
      fixed = [];
    for (let i = 0; i < index.count; i += 3) {
      const triangle = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
      const box = bounds.get(root(triangle[0]));
      const belongs = box.max.x < -65 && box.min.z > -12 && box.max.z < 105;
      (belongs ? moving : fixed).push(...triangle);
    }
    if (!moving.length) continue;
    const panelGeometry = geometry.clone();
    panelGeometry.setIndex(moving);
    panelGeometry.computeBoundingBox();
    panelGeometry.computeBoundingSphere();
    const panel = new THREE.Mesh(panelGeometry, mesh.material);
    panel.name = `${mesh.name}_door`;
    panel.userData.enterInterior = true;
    panel.applyMatrix4(mesh.matrixWorld);
    scene.add(panel);
    door.attach(panel);
    const fixedGeometry = geometry.clone();
    fixedGeometry.setIndex(fixed);
    fixedGeometry.computeBoundingBox();
    fixedGeometry.computeBoundingSphere();
    mesh.geometry = fixedGeometry;
    geometry.dispose();
  }
  return door;
}
