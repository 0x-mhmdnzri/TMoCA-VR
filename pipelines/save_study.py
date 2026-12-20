"""Pack the generated Cycles study for independent local review."""
import bpy,math
from pathlib import Path
sc=bpy.context.scene
sc.camera.location=(-46.14,-50.5,-.18)
sc.camera.rotation_euler=(math.pi/2+.19,0,0)
sc.render.filepath='//cycles-5.png'
obj=bpy.data.objects['Floor light receivers']
obj.hide_set(True)
img=bpy.data.images['Diffuse irradiance']
img.source='FILE'
img.filepath=str(Path('public/gallery-light.png').resolve())
img.reload()
img.pack()
assert img.packed_file and len(bpy.data.meshes)>3
bpy.ops.wm.save_as_mainfile(filepath=str(Path('reports/OFFLINE_REFERENCE_RENDERS/TMoCA-study.blend').resolve()),compress=True)
