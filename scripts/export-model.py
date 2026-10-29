"""Convert the supplied MDX blend into a mobile-sized GLB without modifying the source.

blender --background --disable-autoexec data/source/mdx/untitled.blend --python scripts/export-model.py
"""
import bpy
import json
from pathlib import Path

output = Path('public/models')
output.mkdir(parents=True, exist_ok=True)
bpy.ops.object.select_all(action='DESELECT')
before = 0
after = 0
for obj in bpy.context.scene.objects:
    if obj.type != 'MESH' or obj.hide_render:
        continue
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    triangles = sum(max(0, len(p.vertices)-2) for p in obj.data.polygons)
    before += triangles
    # Preserve small components and names for component highlighting.
    body_panel = any(m and m.name.startswith('carpaint') for m in obj.data.materials)
    if triangles > 2000 and not body_panel:
        mod = obj.modifiers.new('Web detail reduction', 'DECIMATE')
        mod.ratio = max(0.18, min(1.0, 700 / triangles))
        bpy.ops.object.modifier_apply(modifier=mod.name)
    after += sum(max(0, len(p.vertices)-2) for p in obj.data.polygons)
    # Retain original body geometry and authored shading; simplify smaller details.

bpy.ops.export_scene.gltf(
    filepath=str((output/'acura-mdx.glb').resolve()),
    export_format='GLB',
    use_selection=True,
    export_animations=False,
    export_cameras=False,
    export_lights=False,
    export_yup=True,
    export_draco_mesh_compression_enable=True,
    export_draco_mesh_compression_level=6,
    export_draco_position_quantization=14,
    export_draco_normal_quantization=10,
)
report={'source':'acura-mdx.zip / source/untitled.blend','original_triangles':before,'web_triangles':after,'bytes':(output/'acura-mdx.glb').stat().st_size,'license':'User reports free use; original source/license text not provided.','model_year':'Unverified','internal_geometry':'Exterior, cabin, wheels and brake meshes; engine-bay components not modeled.'}
(output/'acura-mdx.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
print('EXPORT SUMMARY: '+json.dumps(report))
