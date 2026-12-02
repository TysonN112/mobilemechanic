import * as THREE from "/vendor/three/three.module.js";

// Only associate generic references with known sample listings, never seller inventory.
export const marketModels = {
  "demo-pads": {
    file: "brake-pads", label: "Brake pads", author: "NVIDIA / CodePawl",
    source: "https://huggingface.co/datasets/nvidia/simready-assets/tree/main/brakeSystem_pad_b01",
    license: "CC BY 4.0", licenseURL: "https://creativecommons.org/licenses/by/4.0/",
  },
  "demo-alternator": {
    file: "alternator", label: "Alternator", author: "Innerscene",
    source: "https://www.innerscene.com/tools/library/3d-parts/car-alternator-1f116d77",
    license: "CC0", licenseURL: "https://creativecommons.org/publicdomain/zero/1.0/",
  },
  "demo-filter": {
    file: "cabin-filter", label: "Cabin air filter", author: "Mobile Mechanic (original model)",
    source: "https://github.com/TysonN112/mobilemechanic",
    license: "MIT", licenseURL: "https://opensource.org/license/mit",
  },
  "demo-lamp": {
    file: "headlight", label: "Headlight", author: "Innerscene",
    source: "https://www.innerscene.com/tools/library/3d-parts/car-headlamp-unit-0da2c31d",
    license: "CC0", licenseURL: "https://creativecommons.org/publicdomain/zero/1.0/",
  },
};

export function modelForListing(listing) {
  return listing.sample && !listing.photos?.length ? marketModels[listing.id] : null;
}

// One renderer per open listing, with no idle animation or network dependencies.
export function mountMarketModel(host, model) {
  let renderer, controls, observer, scene, environment, disposed = false;
  const abort = new AbortController();
  const status = host.querySelector("[role=status]");
  const fallback = host.querySelector(".model-poster");
  const buttons = [...host.querySelectorAll("button")];
  const cleanup = () => {
    disposed = true;
    abort.abort();
    observer?.disconnect();
    controls?.dispose();
    buttons.forEach(b => b.onclick = null);
    host.removeEventListener("keydown", onKey);
    const geometries = new Set(), materials = new Set(), textures = new Set();
    scene?.traverse(node => {
      if (node.geometry) geometries.add(node.geometry);
      for (const material of [node.material].flat().filter(Boolean)) {
        materials.add(material);
        Object.values(material).forEach(value => { if (value?.isTexture) textures.add(value); });
      }
    });
    geometries.forEach(g => g.dispose());
    materials.forEach(m => m.dispose());
    textures.forEach(t => t.dispose());
    environment?.dispose();
    renderer?.dispose();
    renderer?.forceContextLoss();
    renderer?.domElement.remove();
  };
  const draw = () => {
    if (!disposed && renderer && scene && camera) renderer.render(scene, camera);
  };
  let camera;
  function onKey(event) {
    if (event.target !== renderer?.domElement) return;
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "+", "-", "="].includes(event.key)) {
      event.preventDefault();
      if (event.key === "+" || event.key === "=") zoom(0.8);
      else if (event.key === "-") zoom(1.25);
      else {
        const delta = camera.position.clone().sub(controls.target);
        const spherical = new THREE.Spherical().setFromVector3(delta);
        spherical.theta += event.key === "ArrowLeft" ? -0.18 : event.key === "ArrowRight" ? 0.18 : 0;
        spherical.phi += event.key === "ArrowUp" ? -0.18 : event.key === "ArrowDown" ? 0.18 : 0;
        spherical.makeSafe();
        camera.position.copy(controls.target).add(delta.setFromSpherical(spherical));
        controls.update();
      }
    }
  }
  function zoom(factor) {
    const delta = camera.position.clone().sub(controls.target);
    const length = THREE.MathUtils.clamp(delta.length() * factor, controls.minDistance, controls.maxDistance);
    camera.position.copy(controls.target).add(delta.setLength(length));
    controls.update();
  }
  (async () => {
    try {
      const { GLTFLoader, OrbitControls, MeshoptDecoder, RoomEnvironment } = await import("./vendor/model-loaders.js");
      if (disposed) return;
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;
      const canvas = renderer.domElement;
      canvas.tabIndex = 0;
      canvas.setAttribute("role", "img");
      canvas.setAttribute("aria-label", `${model.label} 3D reference. Drag to rotate; use arrow keys to turn and plus or minus to zoom.`);
      host.querySelector(".market-model-stage").append(canvas);
      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(35, 1, 0.01, 100);
      controls = new OrbitControls(camera, canvas);
      controls.enablePan = false;
      controls.minDistance = 1.8;
      controls.maxDistance = 9;
      controls.addEventListener("change", draw);
      const room = new RoomEnvironment();
      const pmrem = new THREE.PMREMGenerator(renderer);
      environment = pmrem.fromScene(room, 0.04);
      scene.environment = environment.texture;
      room.dispose();
      pmrem.dispose();
      scene.add(new THREE.HemisphereLight(0xe2efff, 0x46516a, 2));
      const key = new THREE.DirectionalLight(0xffffff, 3);
      key.position.set(3, 5, 4);
      scene.add(key);
      const response = await fetch(`/models/parts/${model.file}.glb`, { signal: abort.signal });
      if (!response.ok) throw Error("Model not available");
      let missingTexture = false;
      const manager = new THREE.LoadingManager();
      manager.onError = () => { missingTexture = true; };
      const loader = new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder);
      const gltf = await loader.parseAsync(await response.arrayBuffer(), "/models/parts/");
      scene.add(gltf.scene);
      if (missingTexture) throw Error("Model texture unavailable");
      if (disposed) { cleanup(); return; }
      const bounds = new THREE.Box3().setFromObject(gltf.scene);
      const size = bounds.getSize(new THREE.Vector3());
      const center = bounds.getCenter(new THREE.Vector3());
      const scale = 2 / Math.max(size.x, size.y, size.z);
      gltf.scene.scale.multiplyScalar(scale);
      gltf.scene.position.addScaledVector(center, -scale);
      const resize = () => {
        if (disposed) return;
        const stage = host.querySelector(".market-model-stage");
        const width = stage.clientWidth, height = stage.clientHeight;
        if (!width || !height) return;
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        // Fit both portrait-shaped parts and narrow phone viewports.
        const distance = 1.15 / Math.sin(Math.atan(Math.tan(THREE.MathUtils.degToRad(17.5)) * Math.min(camera.aspect, 1)));
        camera.position.set(0.65, model.file === "cabin-filter" ? 1.1 : 0.42, 1).normalize().multiplyScalar(distance);
        controls.target.set(0, 0, 0);
        controls.update();
        controls.saveState();
        draw();
      };
      observer = new ResizeObserver(resize);
      observer.observe(host.querySelector(".market-model-stage"));
      resize();
      fallback.hidden = true;
      status.textContent = "Drag to rotate · Pinch to zoom";
      host.dataset.modelState = "ready";
      buttons.forEach(button => button.disabled = false);
      host.querySelector("[data-model-reset]").onclick = () => controls.reset();
      host.querySelector("[data-model-zoom-in]").onclick = () => zoom(0.8);
      host.querySelector("[data-model-zoom-out]").onclick = () => zoom(1.25);
      host.addEventListener("keydown", onKey);
      canvas.addEventListener("webglcontextlost", event => {
        event.preventDefault();
        if (disposed) return;
        fallback.hidden = false;
        canvas.hidden = true;
        status.textContent = "3D paused. Close and reopen to try again. Part details remain available.";
        host.dataset.modelState = "unavailable";
        buttons.forEach(button => button.disabled = true);
      });
    } catch (error) {
      if (disposed) return;
      status.textContent = "3D unavailable. Showing a model image; part details are below.";
      host.dataset.modelState = "unavailable";
      renderer?.domElement.remove();
    }
  })();
  return { destroy: cleanup };
}
