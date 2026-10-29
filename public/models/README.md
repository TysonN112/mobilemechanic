# Uploaded Acura MDX model

`acura-mdx.glb` is the browser-optimized derivative of the user-supplied `acura-mdx.zip` (`source/untitled.blend`). The original archive is unchanged. Conversion used Blender 4.5.15 LTS with automatic Python execution disabled.

- Original: 95,335,024-byte Blender file, 111 meshes, 1,222,767 triangles.
- Web asset: 1,591,604 bytes, 383,039 triangles, Draco compression, named meshes retained.
- No external textures are required; the original uses material colors.
- Model year/generation is unverified. It is a visual MDX reference, not verification of the demo vehicle's 2017 configuration.
- Includes exterior, cabin, wheels and brake geometry. No separate battery, alternator, engine, radiator, suspension, transmission or cabin-filter meshes were found. Those hotspot locations remain approximate.
- Selecting brakes hides the nearest front wheel's tire/rim/trim to expose existing brake geometry. Reset or selecting another part restores the wheel.

The user described the source as **free use**. The archive contained no license or author information, and no original download link has been provided. Retain the original source's license and attribution when identified. This third-party model is **not covered by the repository's MIT license**; no independent license verification is claimed.

Rebuild using `scripts/export-model.py` with Blender. The report is `acura-mdx.json`. See `docs/assets.md` for conversion and future model requirements.
