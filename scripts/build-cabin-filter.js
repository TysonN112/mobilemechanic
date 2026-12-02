// Original generic cabin-filter reference, released under the repository MIT license.
// No manufacturer dimensions, fitment, or branding are implied.
import * as THREE from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { writeFileSync } from "node:fs";

globalThis.FileReader = class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then(buffer => {
      this.result = buffer;
      this.onloadend?.();
    });
  }
};
const root = new THREE.Group();
root.name = "Generic pleated cabin air filter";
const frame = new THREE.MeshStandardMaterial({ color: 0x374557, roughness: 0.88 });
const paper = new THREE.MeshStandardMaterial({ color: 0xece5d5, roughness: 1, side: THREE.DoubleSide });
const seal = new THREE.MeshStandardMaterial({ color: 0x1b242d, roughness: 1 });
function box(name, size, position, material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.name = name;
  mesh.position.set(...position);
  root.add(mesh);
}
box("Left frame", [0.012, 0.03, 0.22], [-0.114, 0, 0], frame);
box("Right frame", [0.012, 0.03, 0.22], [0.114, 0, 0], frame);
box("Front frame", [0.216, 0.03, 0.012], [0, 0, 0.104], frame);
box("Rear frame", [0.216, 0.03, 0.012], [0, 0, -0.104], frame);
for (const x of [-0.12, 0.12]) box("Side foam seal", [0.006, 0.034, 0.224], [x, 0, 0], seal);
const positions = [];
const segments = 56;
for (let i = 0; i < segments; i++) {
  const x0 = -0.108 + 0.216 * i / segments;
  const x1 = -0.108 + 0.216 * (i + 1) / segments;
  const y0 = i % 2 ? 0.012 : -0.012, y1 = -y0;
  positions.push(x0,y0,-0.098, x1,y1,-0.098, x1,y1,0.098,
    x0,y0,-0.098, x1,y1,0.098, x0,y0,0.098);
}
const pleats = new THREE.BufferGeometry();
pleats.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
pleats.computeVertexNormals();
const media = new THREE.Mesh(pleats, paper);
media.name = "Pleated filter media";
root.add(media);
const data = await new GLTFExporter().parseAsync(root, { binary: true });
writeFileSync("public/models/parts/cabin-filter.glb", Buffer.from(data));
console.log(`Built cabin-filter.glb (${data.byteLength} bytes)`);
