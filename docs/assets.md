# Vehicle assets and importing another car

## Market part models (2026-12-02)

The four sample Market listings now use local GLB models and rendered PNG posters
in `public/models/parts/`. Open a listing for the interactive viewer. These are
generic visual references, not scans of the listed products, verified Acura parts,
or fitment evidence. Seller-uploaded photos keep priority; new seller inventory
is never automatically assigned a generic model by category.

| File | Creator and source | License and preparation |
| --- | --- | --- |
| `alternator.glb` | [Innerscene, Car alternator](https://www.innerscene.com/tools/library/3d-parts/car-alternator-1f116d77) | CC0 1.0; downloaded GLB unchanged |
| `headlight.glb` | [Innerscene, Car headlamp unit](https://www.innerscene.com/tools/library/3d-parts/car-headlamp-unit-0da2c31d) | CC0 1.0; downloaded GLB unchanged |
| `brake-pads.glb` | [NVIDIA SimReady, brakeSystem_pad_b01](https://huggingface.co/datasets/nvidia/simready-assets/tree/main/brakeSystem_pad_b01), web conversion by [CodePawl](https://huggingface.co/datasets/codepawl/simready-glb) | CC BY 4.0; CodePawl's compressed GLB downloaded unchanged |
| `cabin-filter.glb` | Original Mobile Mechanic generic pleated filter; `scripts/build-cabin-filter.js` | Repository MIT license; made for this app because the found downloadable engine-filter models were the wrong type |

The original NVIDIA dataset and the CodePawl conversion both declare CC BY 4.0.
License texts are included alongside the assets in `CC-BY-4.0.txt` and
`CC0-1.0.txt`; the filter uses the repository `LICENSE`. Visible listing credits
link to each source and license. The PNGs are renders of these same models.
Geometry is centered and normalized only at runtime; no model is measured to
establish compatibility, and no manufacturer endorsement is implied.

Total GLB download size is approximately 2.6 MB, plus approximately 0.2 MB of
posters. Only the opened listing downloads its GLB. The viewer renders on demand,
caps pixel density, and disposes controls, textures, geometry, materials and GPU
context when closed. Reduced-motion mode has no automatic rotation; touch drag,
pinch zoom, keyboard arrows, plus/minus and reset are available. Missing models,
failed textures and unavailable WebGL retain a poster and usable listing details.

The existing local Three.js loader bundle now also exports OrbitControls and the
Meshopt decoder. Embedded image decoding requires `blob:` in CSP `connect-src`;
models, scripts and images are still hosted locally, without third-party embeds.

To rebuild the original filter and posters:

```sh
node scripts/build-cabin-filter.js
npm run build:vendor
# With the app running at localhost:3000:
node scripts/render-market-posters.js
```

File sizes, hashes and exact download URLs are recorded in
`public/models/parts/sources.json`.

## Uploaded MDX

The explorer now uses `public/models/acura-mdx.glb`, converted from the user's `acura-mdx.zip` / `source/untitled.blend`. The 95 MB Blender source contains 111 mesh objects and 1,222,767 triangles. The browser derivative has 383,039 triangles and is **1.59 MB** with Draco compression. The original ZIP is unchanged; a source copy is in ignored `data/source/mdx/`.

This file includes exterior, cabin, wheels and brake geometry. No separate battery, engine, alternator, radiator, suspension, transmission or cabin-filter meshes were found. Their educational hotspots indicate approximate areas. The model's year/generation is not verified against the sample 2017 configuration. It is a visual reference, not repair CAD or fitment evidence.

Selecting a hotspot or accessible component card eases the camera toward the part. The compact panel keeps the explorer visible, with a separate button for full details. Rotation, pinch/scroll zoom and reset use the same frame-rate-independent damping. User input interrupts automatic movement; reduced-motion mode snaps directly. Rendering stops when motion settles. Selecting brakes hides the nearest front wheel's tire/rim/trim to expose existing brake geometry; reset or another selection restores it.

The GLB is decoded once per page session and reused across tab visits. Per-view materials and environment resources are disposed when leaving the page; shared geometry remains cached. Failed loads use the original schematic. Devices without WebGL retain the accessible component library.

The user describes the source model as **free use**. The archive included no author or license file, and no original download URL has been supplied. Original license/attribution terms remain unverified. The uploaded model retains its original license and is **not covered by the repository MIT license**. Provenance is recorded in [the model README](../public/models/README.md). No public deployment was performed for this import.

## Rebuilding

Run Blender from the repository root with automatic scripts disabled:

```sh
blender --background --disable-autoexec data/source/mdx/untitled.blend --python scripts/inspect-model.py
blender --background --disable-autoexec data/source/mdx/untitled.blend --python scripts/export-model.py
npm run build:vendor
```

Tested with Blender 4.5.15 LTS. Inspection writes `data/model-inspection.json`. Export retains mesh names/materials, reduces complex meshes and writes the compressed GLB plus `public/models/acura-mdx.json`. The original Blender file is never saved over. `build:vendor` rebuilds the loader bundle from installed Three.js; it shares the application's Three.js runtime. Draco files are served locally. The CSP permits WebAssembly compilation for the decoder without allowing general JavaScript eval.

## Files to provide for another model

- Best: a `.glb` with geometry, materials and textures embedded. See [Khronos glTF documentation](https://www.khronos.org/gltf/).
- Also useful: a `.blend` with images packed, or a ZIP containing `.gltf`, `.bin` and all referenced textures.
- Include make, model, year/generation, trim/engine if known, original download URL, author and license/attribution text.
- For selectable internals, provide separate named meshes such as `engine`, `battery`, `alternator`, `radiator` and `brake_caliper_front_left`. An exterior shell cannot reveal geometry it does not contain.
- Provide separate hood, door and wheel meshes and suitable pivots for opening/removal animations. Keep original full-quality files; optimize a separate web copy.
- Rendered images and turntable videos can guide appearance, but do not supply interactive 3D geometry or hidden components.

The current orientation, normalization and component mapping in `public/explorer.js` are specific to this MDX. New cars need their own mappings. There is no public model-upload form yet; preparation is a repository workflow.

## Original assets and libraries

The fallback schematic in `public/explorer.js` and product illustrations in `public/app.js` are original procedural geometry/SVG created for this repository, licensed under the repository MIT license. They are explicitly labeled schematic/illustration only. UI icons are original simple SVG path drawings. The app uses device fonts and makes no third-party font requests. The uploaded MDX is separate third-party content and includes vehicle badges in the supplied geometry.

Three.js is MIT licensed; its license is included in `node_modules/three/LICENSE` and `public/vendor/THREE-LICENSE.txt` for the generated loader bundle. Decoder files are served from the installed Three.js distribution with their existing notices. Other dependencies retain their own licenses. User photos retain their uploaders' rights.

For a future accurate model:

1. Obtain a glTF/GLB with a license permitting web distribution, commercial display and derivative optimization. Record author, source URL, license text, attribution and any restrictions in this file. Permission for a rendered screenshot does not necessarily permit distributing the mesh.
2. Add locally hosted assets, with a compressed mobile LOD, sensible texture limits and explicit download budget. Avoid relying on a third-party model URL.
3. Adapt the existing `GLTFLoader` path and mesh mapping in `mountExplorer`; retain its `select`, `reset` and `destroy` interface, loading/error handling, list fallback, capped pixel density and on-demand rendering.
4. Independently verify component positions for the exact MDX generation/configuration. An exterior mesh cannot establish internal component geometry. Store hotspot coordinates per asset/configuration and continue labeling illustrative positions.
5. Test touch rotation, pinch zoom, ray picking, reduced motion, memory cleanup and devices without WebGL. Keep the component list usable while loading and on error.

An uploaded MDX visual model is bundled, with the provenance limitations above. Camera text OCR, missing internal components and verified repair animations are not represented as implemented.

## Interior tour

`public/interior.js` separates the supplied front passenger door, window, handle,
mirror and trim from combined meshes and adds a hinge. The connected inner lining
is clipped at the doorway seams, preserving interpolated vertex attributes. This
preparation runs once on the cached model; original source files stay untouched.
The cabin uses the supplied dashboard and seats with charcoal and warm neutral
materials. It remains a simplified reference interior.

Clicking the door, cabin hotspot, Interior tab or Enter interior control starts a
2.8-second eased door-opening and camera-entry sequence. Inside, dragging changes
look direction without moving through the cabin. Reset view / Back outside moves
the camera out and closes the door. Reduced-motion mode jumps to each final state.
