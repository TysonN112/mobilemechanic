"""Run with Blender --background --disable-autoexec <file> --python this-file."""
import bpy
import json
from pathlib import Path
from mathutils import Vector

objects = []
for obj in bpy.context.scene.objects:
    if obj.type != 'MESH':
        continue
    corners = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
    objects.append({
        'name': obj.name,
        'vertices': len(obj.data.vertices),
        'polygons': len(obj.data.polygons),
        'triangles': sum(max(0, len(p.vertices)-2) for p in obj.data.polygons),
        'hidden': obj.hide_render,
        'min': [min(c[i] for c in corners) for i in range(3)],
        'max': [max(c[i] for c in corners) for i in range(3)],
        'materials': [m.name if m else None for m in obj.data.materials],
        'modifiers': [{'name': m.name, 'type': m.type} for m in obj.modifiers],
    })
report = {
    'objects': objects,
    'images': [{'name': i.name, 'size': list(i.size), 'packed': bool(i.packed_file), 'path': i.filepath} for i in bpy.data.images],
    'texts': [t.name for t in bpy.data.texts],
    'triangles_total': sum(o['triangles'] for o in objects),
}
Path('data/model-inspection.json').write_text(json.dumps(report, indent=2), encoding='utf-8')
print(json.dumps({'mesh_count': len(objects), 'triangles': report['triangles_total'], 'images': report['images'], 'objects': [{'name': o['name'], 'triangles': o['triangles'], 'min': o['min'], 'max': o['max']} for o in objects]}, indent=2))
