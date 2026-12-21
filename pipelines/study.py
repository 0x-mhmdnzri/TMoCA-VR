"""Run in the existing TMoCA-reference.blend. Local diagnostic frames only."""
import bpy, math, json
from pathlib import Path
sc=bpy.context.scene
sc.render.engine='CYCLES'
sc.cycles.samples=8
out=Path('reports/BEFORE_AFTER_COMPARISONS/film-integration').resolve()
out.mkdir(exist_ok=True,parents=True)
floor=bpy.data.objects['Floor light receivers']
floor.hide_render=False
floor.hide_set(False)
bpy.ops.object.select_all(action='DESELECT')
floor.select_set(True)
bpy.context.view_layer.objects.active=floor
nodes=floor.data.materials[0].node_tree.nodes
node=nodes.new('ShaderNodeTexImage')
img=bpy.data.images.new('Floor AO',704,704,alpha=True)
img.colorspace_settings.name='Non-Color'
node.image=img
nodes.active=node
bpy.ops.object.bake(type='AO',margin=2,margin_type='EXTEND')
img.filepath_raw=str(Path('public/floor-ao.png').resolve())
img.file_format='PNG'
img.save()
floor.hide_render=True
sc.render.resolution_percentage=100
sc.render.resolution_x=1280
sc.render.resolution_y=720
sc.camera.data.angle=math.radians(60)
stops=json.loads(Path('reports/collision.json').read_text())['stops']
for k in ['pool','1','entry']:
    x,y,z,a=stops[k]
    sc.camera.location=(x,-z,y+1.65)
    sc.camera.rotation_euler=(math.pi/2+{'pool':-.19,'1':.48,'entry':.1}[k],0,a)
    sc.render.filepath=str(out/('cycles-'+k+'.png'))
    bpy.ops.render.render(write_still=True)
