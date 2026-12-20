"""Run export_scene.py, then Blender -b --factory-startup --python-exit-code 1 -P pipelines/cycles.py."""
import bpy, json, math, numpy as np
from mathutils import Vector
from pathlib import Path
src=json.loads(Path('/private/tmp/tmoca-static.json').read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES'
sc.cycles.samples=48
sc.cycles.max_bounces=5
sc.cycles.diffuse_bounces=4
sc.cycles.sample_clamp_indirect=4
sc.world=bpy.data.worlds.new('Overcast sky')
sc.world.color=(.5,.62,.8)
def create(name,verts,faces):
 mesh=bpy.data.meshes.new(name)
 mesh.from_pydata(verts,[],faces)
 mesh.validate()
 mesh.update()
 obj=bpy.data.objects.new(name,mesh)
 sc.collection.objects.link(obj)
 mat=bpy.data.materials.new(name)
 mat.use_nodes=True
 bsdf=mat.node_tree.nodes.get('Principled BSDF')
 color={'plaster':(.74,.7,.62),'concrete':(.39,.34,.28),'carpet':(.23,.2,.17),'dark':(.06,.05,.04),'stone':(.13,.12,.11)}.get(name,(.45,.42,.38))
 bsdf.inputs['Base Color'].default_value=(*color,1)
 bsdf.inputs['Roughness'].default_value=.65
 if name in ['aperture','bulb']:
  window=name=='aperture'
  bsdf.inputs['Emission Color'].default_value=(.85,.94,1,1) if window else (1,.74,.46,1)
  bsdf.inputs['Emission Strength'].default_value=6 if window else 36
 mesh.materials.append(mat)
 return obj
for key,v in src['meshes'].items():
 assert len(v)%9==0
 create(key,list(zip(*[iter(v)]*3)),[(i,i+1,i+2) for i in range(0,len(v)//3,3)])
verts=[];faces=[]
for c in src['cells']:
 if c['id'] in ['cafe','library','books','cinema']:continue
 base=len(verts)
 for u,v in [(0,0),(0,1),(1,1),(1,0)]:
  verts.append((c['r' if u else 'x'],-c['b' if v else 'z'],c['y']+.025+c['dx']*u+c['dy']*v))
 faces.append(tuple(range(base,base+4)))
obj=create('Floor light receivers',verts,faces)
mesh=obj.data
uv=mesh.uv_layers.new()
for loop in mesh.loops:
 x,y,z=verts[loop.vertex_index]
 uv.data[loop.index].uv=((x+60)/88,(12-y)/88)
assert all(f.normal.z>.97 for f in mesh.polygons)
mat=mesh.materials[0]
node=mat.node_tree.nodes.new('ShaderNodeTexImage')
img=bpy.data.images.new('Diffuse irradiance',704,704,alpha=True,float_buffer=True)
img.colorspace_settings.name='Non-Color'
node.image=img
mat.node_tree.nodes.active=node
obj.select_set(True)
bpy.context.view_layer.objects.active=obj
bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},margin=3,margin_type='EXTEND')
# Smooth the low-frequency signal in linear space before 8-bit encoding.
light=np.empty(704*704*4,dtype=np.float32)
img.pixels.foreach_get(light)
a=light.reshape(704,704,4)
for i in range(5):
 for axis in (0,1):
  a[:]=(np.roll(a,1,axis)+2*a+np.roll(a,-1,axis))*.25
a[:,:,:3]=np.minimum(a[:,:,:3],1.)
img.pixels.foreach_set(light)
img.update()
img.filepath_raw=str(Path('public/gallery-light.png').resolve())
img.file_format='PNG'
img.save()
obj.hide_render=True
sun=bpy.data.lights.new('Sun','SUN')
sun.energy=2.2
s=bpy.data.objects.new('Sun',sun)
sc.collection.objects.link(s)
x,y,z=src['sun']
s.rotation_euler=Vector((-x,z,-y)).to_track_quat('-Z','Y').to_euler()
cam=bpy.data.objects.new('Reference',bpy.data.cameras.new('Reference'))
sc.collection.objects.link(cam)
sc.camera=cam
cam.data.sensor_fit='VERTICAL'
cam.data.angle=math.radians(68)
sc.render.resolution_x=560
sc.render.resolution_y=350
sc.render.resolution_percentage=100
sc.cycles.use_denoising=True
sc.cycles.samples=12
out=Path('reports/OFFLINE_REFERENCE_RENDERS').resolve()
bpy.ops.wm.save_as_mainfile(filepath='/private/tmp/TMoCA-reference.blend')
for k in ['5','2','1','entry','7','court','pool','9']:
 x,y,z,a=src['stops'][k]
 cam.location=(x,-z,y+1.62)
 if k=='5':
  # Stand on the southern margin and look through the centre of the well.
  cam.location=(-46.14,-50.5,y+1.62)
  a=0
 cam.rotation_euler=(math.pi/2+{'1':.02,'entry':.05,'5':.19}.get(k,0),0,a)
 sc.render.filepath=str(out/('cycles-'+k+'.png'))
 bpy.ops.render.render(write_still=True)
