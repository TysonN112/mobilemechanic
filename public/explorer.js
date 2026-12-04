import * as THREE from "/vendor/three/three.module.js";
import { prepareDoor } from "./interior.js";
// Share the decoded asset between tab visits; each view owns its materials.
let modelPromise;
function loadMDX() {
  if (!modelPromise)
    modelPromise = (async () => {
      const { GLTFLoader, DRACOLoader, RoomEnvironment } =
        await import("./vendor/model-loaders.js");
      const decoder = new DRACOLoader()
        .setDecoderPath("/vendor/three-draco/")
        .setWorkerLimit(2);
      try {
        const loader = new GLTFLoader().setDRACOLoader(decoder);
        const response = await fetch("/models/acura-mdx.glb", {
          signal: AbortSignal.timeout(20000),
        });
        if (!response.ok) throw new Error("MDX asset unavailable");
        const model = await loader.parseAsync(
          await response.arrayBuffer(),
          "/models/",
        );
        prepareDoor(model.scene);
        return { source: model.scene, RoomEnvironment };
      } finally {
        decoder.dispose();
      }
    })().catch((error) => {
      modelPromise = undefined;
      throw error;
    });
  return modelPromise;
}

// The original schematic remains available if the uploaded asset cannot load.
export function mountExplorer(
  host,
  { onSelect, onModelState, onViewState, selected = "" } = {},
) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "low-power",
    });
  } catch {
    host.innerHTML =
      '<div class="model-fallback">3D is unavailable on this device. Use the parts list below to explore every component.</div>';
    onModelState?.("unavailable");
    return {
      destroy() {},
      select() {},
      reset() {
        onViewState?.("exterior");
      },
      enterInterior() {
        onViewState?.("unavailable");
      },
    };
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.setClearColor(0, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  host.append(renderer.domElement);
  renderer.domElement.setAttribute(
    "aria-label",
    "Interactive vehicle explorer. Drag to rotate, pinch or scroll to zoom. Select a hotspot or use the parts list to focus on a part.",
  );
  renderer.domElement.setAttribute("role", "img");
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(37, 1, 0.02, 100),
    car = new THREE.Group();
  scene.add(car);
  scene.add(new THREE.HemisphereLight(0xc4dcff, 0x242933, 1.6));
  const light = new THREE.DirectionalLight(0xffffff, 3);
  light.position.set(-3, 7, 5);
  scene.add(light);
  const rim = new THREE.DirectionalLight(0x4a89ff, 2);
  rim.position.set(4, 2, -4);
  scene.add(rim);
  const paint = new THREE.MeshStandardMaterial({
    color: 0xb7c4d1,
    metalness: 0.75,
    roughness: 0.28,
  });
  const dark = new THREE.MeshStandardMaterial({
    color: 0x111b28,
    metalness: 0.4,
    roughness: 0.3,
  });
  const rubber = new THREE.MeshStandardMaterial({
    color: 0x101114,
    roughness: 0.9,
  });
  const chrome = new THREE.MeshStandardMaterial({
    color: 0xa5b1bf,
    metalness: 0.9,
    roughness: 0.25,
  });
  function box(x, y, z, w, h, d, mat) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    car.add(m);
    return m;
  }
  box(0, 0.72, 0, 4.5, 0.65, 1.9, paint);
  box(-0.22, 1.25, 0, 2.75, 0.8, 1.72, paint);
  const cabin = box(-0.25, 1.38, 0, 2.55, 0.57, 1.75, dark);
  cabin.userData.partId = "cabin-filter";
  box(-0.23, 1.72, 0, 2.73, 0.12, 1.77, paint);
  box(1.66, 1.03, 0, 1.08, 0.16, 1.86, paint);
  box(-1.86, 1.03, 0, 0.65, 0.15, 1.85, paint);
  // Window pillars and door seams.
  for (const x of [-1.35, -0.32, 0.9]) box(x, 1.4, 0, 0.09, 0.64, 1.79, paint);
  for (const z of [-0.958, 0.958]) {
    box(-0.25, 0.88, z, 2.55, 0.025, 0.012, chrome);
    for (const x of [-0.8, 0.4]) box(x, 1.01, z, 0.22, 0.045, 0.025, chrome);
  }
  box(2.27, 0.73, 0, 0.04, 0.38, 1.02, dark);
  for (let i = -2; i <= 2; i++)
    box(2.3, 0.73, i * 0.16, 0.05, 0.28, 0.025, chrome);
  const white = new THREE.MeshStandardMaterial({
    color: 0xe2f2ff,
    emissive: 0x8dbbff,
    emissiveIntensity: 0.8,
  });
  const red = new THREE.MeshStandardMaterial({
    color: 0xe34850,
    emissive: 0x8c1622,
    emissiveIntensity: 0.7,
  });
  for (const z of [-0.72, 0.72]) {
    box(2.27, 0.91, z, 0.06, 0.14, 0.43, white);
    box(-2.27, 0.92, z, 0.05, 0.17, 0.4, red);
    box(0.72, 1.25, z * 1.42, 0.25, 0.16, 0.15, paint);
  }
  for (const x of [-1.42, 1.42])
    for (const z of [-0.98, 0.98]) {
      const tire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.47, 0.47, 0.26, 24),
        rubber,
      );
      tire.rotation.x = Math.PI / 2;
      tire.position.set(x, 0.48, z);
      car.add(tire);
      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.31, 0.31, 0.275, 16),
        chrome,
      );
      hub.rotation.x = Math.PI / 2;
      hub.position.copy(tire.position);
      car.add(hub);
      const center = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 0.29, 16),
        dark,
      );
      center.rotation.x = Math.PI / 2;
      center.position.copy(tire.position);
      car.add(center);
    }
  const placeholderMeshes = [...car.children];
  let uploadedModel = null,
    environmentTarget = null,
    selectedId = selected;
  const grid = new THREE.GridHelper(16, 32, 0x263a55, 0x1b2533);
  grid.position.y = -0.03;
  scene.add(grid);
  const positions = {
    battery: [1.3, 1.35, -0.55],
    alternator: [1.6, 1.25, 0.4],
    "brake-pads": [1.4, 0.55, 1.2],
    engine: [1.35, 1.5, 0],
    radiator: [2.5, 0.85, 0],
    strut: [-1.4, 0.85, 1.1],
    transmission: [0.45, 0.65, 1.05],
    headlight: [2.35, 1, 0.72],
    "cabin-filter": [-0.2, 1.9, 0],
  };
  const spots = [];
  for (const [id, p] of Object.entries(positions)) {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(0.065, 0.095, 32),
      new THREE.MeshBasicMaterial({
        color: id === selected ? 0xffffff : 0x4c99ff,
        depthTest: false,
        depthWrite: false,
        side: THREE.DoubleSide,
        transparent: true,
      }),
    );
    mesh.position.set(...p);
    mesh.renderOrder = 5;
    mesh.userData.id = id;
    car.add(mesh);
    spots.push(mesh);
  }
  const home = { theta: 0.84, phi: 1.18, distance: 6.9 };
  const current = { ...home },
    goal = { ...home };
  const target = new THREE.Vector3(0, 0.8, 0);
  const goalTarget = target.clone();
  const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
  let view = "exterior",
    tour = null,
    door = null,
    pendingEntry = false;
  const cabinEye = new THREE.Vector3(0.27, 1.24, 0.42);
  const cabinLook = new THREE.Vector3(1.06, 1.03, -0.12);
  const doorwayEye = new THREE.Vector3(-0.15, 1.3, 3.8);
  const doorwayLook = new THREE.Vector3(0.38, 1.02, 0.35);
  const freeEye = new THREE.Vector3(),
    freeLook = new THREE.Vector3();
  const insideAngles = { yaw: 0, pitch: 0 };
  const setView = (next) => {
    view = next;
    host.dataset.view = next;
    onViewState?.(next);
  };
  const setDoor = (angle) => {
    if (door) door.rotation.y = angle;
    host.dataset.doorAngle = String(angle);
  };
  const ease = (t) => {
    t = THREE.MathUtils.clamp(t, 0, 1);
    return t * t * t * (t * (t * 6 - 15) + 10);
  };
  const orbitPosition = (orbit, center) =>
    new THREE.Vector3(
      center.x + orbit.distance * Math.sin(orbit.phi) * Math.cos(orbit.theta),
      center.y + orbit.distance * Math.cos(orbit.phi),
      center.z + orbit.distance * Math.sin(orbit.phi) * Math.sin(orbit.theta),
    );
  let frame = 0,
    lastTime = 0,
    damping = 7,
    disposed = false;
  let dragged = false,
    start = null;
  const pointers = new Map();
  let pinch = 0;
  const pointer = new THREE.Vector2();
  const raycaster = new THREE.Raycaster();
  const cabinHit = () => {
    raycaster.setFromCamera(pointer, camera);
    const surfaces = uploadedModel ? [uploadedModel] : placeholderMeshes;
    const hit = raycaster
      .intersectObjects(surfaces, true)
      .find(({ object }) => {
        for (let node = object; node; node = node.parent)
          if (!node.visible) return false;
        return true;
      });
    return (
      hit?.object.userData.enterInterior ||
      hit?.object.userData.partId === "cabin-filter"
    );
  };
  const draw = () => {
    if (disposed) return;
    if (view !== "exterior") {
      camera.position.copy(freeEye);
      camera.lookAt(freeLook);
    } else {
      camera.position.set(
        target.x +
          current.distance * Math.sin(current.phi) * Math.cos(current.theta),
        target.y + current.distance * Math.cos(current.phi),
        target.z +
          current.distance * Math.sin(current.phi) * Math.sin(current.theta),
      );
      camera.lookAt(target);
    }
    camera.updateMatrixWorld();
    spots.forEach((spot) => spot.quaternion.copy(camera.quaternion));
    renderer.render(scene, camera);
  };
  const snap = () => {
    Object.assign(current, goal);
    target.copy(goalTarget);
  };
  const tick = (time) => {
    frame = 0;
    if (disposed) return;
    const dt = Math.min((time - lastTime) / 1000, 0.05);
    lastTime = time;
    if (tour) {
      const t = motionPreference.matches
        ? 1
        : Math.min((time - tour.start) / tour.duration, 1);
      const entering = tour.entering;
      const travel = ease(entering ? (t - 0.42) / 0.58 : t / 0.62);
      const approach = ease(entering ? t / 0.42 : (t - 0.62) / 0.38);
      if (entering) {
        freeEye
          .lerpVectors(tour.eye, doorwayEye, approach)
          .lerp(cabinEye, travel);
        freeLook
          .lerpVectors(tour.look, doorwayLook, approach)
          .lerp(cabinLook, travel);
        setDoor(1.18 * ease(t / 0.46));
        camera.fov = THREE.MathUtils.lerp(tour.fov, 68, travel);
      } else {
        freeEye
          .lerpVectors(tour.eye, doorwayEye, travel)
          .lerp(tour.endEye, approach);
        freeLook
          .lerpVectors(tour.look, doorwayLook, travel)
          .lerp(goalTarget, approach);
        setDoor(tour.doorAngle * (1 - ease((t - 0.65) / 0.35)));
        camera.fov = THREE.MathUtils.lerp(tour.fov, 37, ease(t));
      }
      camera.updateProjectionMatrix();
      if (t === 1) {
        tour = null;
        if (entering) {
          insideAngles.yaw = 0;
          insideAngles.pitch = 0;
          setView("interior");
        } else {
          snap();
          setView("exterior");
          spots.forEach((spot) => {
            spot.visible = true;
          });
        }
      }
      draw();
      if (tour) frame = requestAnimationFrame(tick);
      return;
    }
    const alpha = motionPreference.matches ? 1 : 1 - Math.exp(-damping * dt);
    for (const key of ["theta", "phi", "distance"])
      current[key] += (goal[key] - current[key]) * alpha;
    target.lerp(goalTarget, alpha);
    const pending =
      Math.abs(goal.theta - current.theta) +
        Math.abs(goal.phi - current.phi) +
        Math.abs(goal.distance - current.distance) +
        target.distanceTo(goalTarget) >
      0.001;
    if (!pending) snap();
    draw();
    if (pending) frame = requestAnimationFrame(tick);
  };
  const animate = () => {
    if (disposed) return;
    if (tour) {
      if (!frame) frame = requestAnimationFrame(tick);
      return;
    }
    if (motionPreference.matches) {
      cancelAnimationFrame(frame);
      frame = 0;
      snap();
      draw();
    } else if (!frame) {
      lastTime = performance.now();
      frame = requestAnimationFrame(tick);
    }
  };
  const stopFlight = () => {
    // User input takes over from wherever an automatic camera move has reached.
    Object.assign(goal, current);
    goalTarget.copy(target);
    damping = 18;
  };
  const enterInterior = () => {
    if (view === "interior" || view === "entering" || view === "exiting")
      return;
    if (!uploadedModel) {
      pendingEntry = host.dataset.modelState === "loading";
      onViewState?.(pendingEntry ? "loading" : "unavailable");
      return;
    }
    pendingEntry = false;
    highlight("");
    spots.forEach((spot) => {
      spot.visible = false;
    });
    tour = {
      entering: true,
      start: performance.now(),
      duration: 2800,
      eye: camera.position.clone(),
      look: view === "exterior" ? target.clone() : freeLook.clone(),
      fov: camera.fov,
    };
    freeEye.copy(tour.eye);
    freeLook.copy(tour.look);
    setView("entering");
    animate();
  };
  const leaveInterior = () => {
    tour = {
      entering: false,
      start: performance.now(),
      duration: 2300,
      eye: camera.position.clone(),
      look: freeLook.clone(),
      fov: camera.fov,
      doorAngle: door?.rotation.y || 0,
      endEye: orbitPosition(goal, goalTarget),
    };
    setView("exiting");
    animate();
  };
  const highlight = (id) => {
    selectedId = id;
    for (const s of spots) {
      const active = s.userData.id === id;
      s.material.color.set(active ? 0xffffff : 0x4c99ff);
      s.scale.setScalar(active ? 1.35 : 1);
      s.material.opacity = id && !active ? 0.3 : 1;
    }
    uploadedModel?.traverse((mesh) => {
      // Reveal only supplied brake geometry; never fabricate internals.
      if (/^(detail003|bolt002|logo|Tire_005|rim_det)$/.test(mesh.name))
        mesh.visible = id !== "brake-pads";
      if (!mesh.isMesh) return;
      const active =
        id === "brake-pads"
          ? /^(brakedisk_001|brakepart_02|support_001)$/.test(mesh.name)
          : id === "headlight"
            ? /Front_light|Frontlightdetail/.test(mesh.name)
            : false;
      for (const material of Array.isArray(mesh.material)
        ? mesh.material
        : [mesh.material]) {
        if (material.emissive) {
          material.emissive.set(active ? 0x277dcc : 0x000000);
          material.emissiveIntensity = active ? 0.2 : 0;
        }
      }
    });
  };
  const focusPart = (id) => {
    if (!positions[id]) return;
    highlight(id);
    goalTarget.set(...positions[id]);
    // Each illustrative hotspot is approached from outside the body.
    const angles = {
      battery: [-0.8, 0.7],
      alternator: [0.65, 0.75],
      "brake-pads": [1.05, 1.2],
      engine: [0.5, 0.5],
      radiator: [0.12, 1.1],
      strut: [2.1, 1.15],
      transmission: [1.1, 1.15],
      headlight: [0.55, 1.1],
      "cabin-filter": [1.15, 0.65],
    };
    const [theta, phi] = angles[id];
    goal.theta =
      current.theta +
      Math.atan2(
        Math.sin(theta - current.theta),
        Math.cos(theta - current.theta),
      );
    goal.phi = phi;
    const closeup = id === "brake-pads" || id === "headlight" ? 2.2 : 3.1;
    goal.distance = Math.max(closeup, 2.7 / Math.min(camera.aspect, 1.4));
    damping = 6.5;
    pendingEntry = false;
    if (view !== "exterior") leaveInterior();
    else animate();
  };
  const resize = () => {
    const w = Math.max(host.clientWidth, 1),
      h = Math.max(host.clientHeight, 1);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    draw();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  const down = (e) => {
    if (tour) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (!pointers.size) {
      if (view === "exterior") stopFlight();
      start = { x: e.clientX, y: e.clientY };
      dragged = false;
    }
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size > 1) {
      dragged = true;
      const [a, b] = [...pointers.values()];
      pinch = Math.hypot(a.x - b.x, a.y - b.y);
    }
    renderer.domElement.setPointerCapture(e.pointerId);
  };
  const move = (e) => {
    if (!pointers.has(e.pointerId)) return;
    const old = pointers.get(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (view === "interior") {
      if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 5)
        dragged = true;
      if (dragged && pointers.size === 1) {
        insideAngles.yaw -= (e.clientX - old.x) * 0.005;
        insideAngles.pitch = THREE.MathUtils.clamp(
          insideAngles.pitch + (e.clientY - old.y) * 0.004,
          -0.65,
          0.65,
        );
        const direction = cabinLook.clone().sub(cabinEye).normalize();
        direction.applyAxisAngle(new THREE.Vector3(0, 1, 0), insideAngles.yaw);
        direction.y += insideAngles.pitch;
        freeLook.copy(freeEye).add(direction);
        draw();
      }
      return;
    }
    if (pointers.size === 2) {
      const a = [...pointers.values()];
      const d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
      if (pinch && d > 0)
        goal.distance = THREE.MathUtils.clamp(
          (goal.distance * pinch) / d,
          2.3,
          14,
        );
      pinch = d;
      dragged = true;
    } else {
      if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 5)
        dragged = true;
      if (dragged) {
        goal.theta -= (e.clientX - old.x) * 0.008;
        goal.phi = THREE.MathUtils.clamp(
          goal.phi + (e.clientY - old.y) * 0.006,
          0.3,
          1.5,
        );
      }
    }
    animate();
  };
  const up = (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    pinch = 0;
    if (view === "exterior" && !dragged && start && e.type === "pointerup") {
      const r = renderer.domElement.getBoundingClientRect();
      pointer.set(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        (-(e.clientY - r.top) / r.height) * 2 + 1,
      );
      // Projected hit areas stay finger-sized even when zoomed out.
      const projected = new THREE.Vector3();
      let hit = null,
        nearest = e.pointerType === "touch" ? 25 : 17;
      for (const spot of spots) {
        if (!spot.visible) continue;
        projected.copy(spot.position).project(camera);
        if (projected.z < -1 || projected.z > 1) continue;
        const distance = Math.hypot(
          ((projected.x - pointer.x) * r.width) / 2,
          ((projected.y - pointer.y) * r.height) / 2,
        );
        if (distance < nearest) {
          hit = spot;
          nearest = distance;
        }
      }
      if (hit?.userData.id === "cabin-filter" || (!hit && cabinHit())) {
        enterInterior();
      } else if (hit) {
        focusPart(hit.userData.id);
        onSelect?.(hit.userData.id);
      }
    }
    if (!pointers.size) start = null;
  };
  const wheel = (e) => {
    e.preventDefault();
    if (view !== "exterior") return;
    if (damping !== 18) stopFlight();
    const delta =
      e.deltaY *
      (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? host.clientHeight : 1);
    goal.distance = THREE.MathUtils.clamp(
      goal.distance * Math.exp(THREE.MathUtils.clamp(delta * 0.001, -0.3, 0.3)),
      2.3,
      14,
    );
    animate();
  };
  const motionChanged = () => animate();
  motionPreference.addEventListener("change", motionChanged);
  const canvas = renderer.domElement;
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("lostpointercapture", up);
  canvas.addEventListener("wheel", wheel, { passive: false });
  resize();
  if (selected) focusPart(selected);
  host.dataset.modelState = "loading";
  onModelState?.("loading");
  loadMDX()
    .then(({ source, RoomEnvironment }) => {
      if (disposed) return;
      uploadedModel = source.clone(true);
      door = uploadedModel.getObjectByName("FrontPassengerDoor");
      uploadedModel.rotation.y = Math.PI / 2;
      const bounds = new THREE.Box3().setFromObject(uploadedModel);
      const size = bounds.getSize(new THREE.Vector3());
      uploadedModel.scale.multiplyScalar(4.5 / size.x);
      bounds.setFromObject(uploadedModel);
      const center = bounds.getCenter(new THREE.Vector3());
      uploadedModel.position.sub(
        new THREE.Vector3(center.x, bounds.min.y, center.z),
      );
      uploadedModel.traverse((mesh) => {
        if (!mesh.isMesh) return;
        if (/^(Interior|Window|window|sidewindow)$/.test(mesh.name))
          mesh.userData.partId = "cabin-filter";
        mesh.userData.sharedGeometry = true;
        const adapt = (sourceMaterial) => {
          const material = sourceMaterial.clone();
          if (/carpaint/.test(material.name)) {
            material.metalness = 0.35;
            material.roughness = 0.42;
          } else if (/interior/.test(material.name)) {
            material.color.set(
              mesh.name === "polySurface68" ? 0x655b50 : 0x303942,
            );
            material.metalness = 0;
            material.roughness = 0.88;
          } else if (/chrome|rim|mirror/.test(material.name)) {
            material.metalness = 0.8;
            material.roughness = 0.24;
          } else if (/glass/.test(material.name)) {
            material.roughness = 0.16;
            material.depthWrite = false;
            if (/windowglass/.test(material.name)) {
              material.color.set(0x172b38);
              material.opacity = 0.65;
            }
          }
          return material;
        };
        mesh.material = Array.isArray(mesh.material)
          ? mesh.material.map(adapt)
          : adapt(mesh.material);
      });
      const environment = new RoomEnvironment();
      const generator = new THREE.PMREMGenerator(renderer);
      environmentTarget = generator.fromScene(environment, 0.04);
      scene.environment = environmentTarget.texture;
      scene.environmentIntensity = 0.8;
      environment.dispose();
      generator.dispose();
      car.add(uploadedModel);
      placeholderMeshes.forEach((mesh) => {
        mesh.visible = false;
      });
      Object.assign(positions, {
        battery: [1.3, 1.2, -0.55],
        alternator: [1.6, 1.15, 0.4],
        "brake-pads": [1.36, 0.35, 0.95],
        engine: [1.4, 1.18, 0],
        radiator: [2.23, 0.75, 0],
        strut: [-1.21, 0.75, 0.99],
        transmission: [0.45, 0.6, 0.95],
        headlight: [1.98, 0.84, 0.72],
        "cabin-filter": [-0.2, 1.67, 0],
      });
      uploadedModel.updateMatrixWorld(true);
      const brakeDisc = uploadedModel.getObjectByName("brakedisk_001");
      if (brakeDisc)
        positions["brake-pads"] = new THREE.Box3()
          .setFromObject(brakeDisc)
          .getCenter(new THREE.Vector3())
          .toArray();
      spots.forEach((spot) =>
        spot.position.set(...positions[spot.userData.id]),
      );
      if (selectedId) focusPart(selectedId);
      host.dataset.modelState = "uploaded";
      onModelState?.("uploaded");
      draw();
      if (pendingEntry) enterInterior();
    })
    .catch(() => {
      if (disposed) return;
      host.dataset.modelState = "placeholder";
      onModelState?.("placeholder");
      if (pendingEntry) {
        pendingEntry = false;
        onViewState?.("unavailable");
      }
    });
  return {
    enterInterior,
    reset() {
      pendingEntry = false;
      Object.assign(goal, home);
      goal.theta =
        current.theta +
        Math.atan2(
          Math.sin(home.theta - current.theta),
          Math.cos(home.theta - current.theta),
        );
      goalTarget.set(0, 0.8, 0);
      damping = 6.5;
      highlight("");
      if (view !== "exterior") leaveInterior();
      else {
        setView("exterior");
        animate();
      }
    },
    select: focusPart,
    destroy() {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      motionPreference.removeEventListener("change", motionChanged);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("lostpointercapture", up);
      canvas.removeEventListener("wheel", wheel);
      scene.traverse((o) => {
        if (!o.userData.sharedGeometry) o.geometry?.dispose();
        if (o.material) {
          for (const m of Array.isArray(o.material) ? o.material : [o.material])
            m.dispose();
        }
      });
      environmentTarget?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
