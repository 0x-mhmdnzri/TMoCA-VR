"""Light the DEM terrain scene for a reference render: a sun at the winter-solstice noon position that tests/day.py reports
for the museum (elevation 30.9 deg, azimuth 179.3 deg), a physical sky with the sun disc off (the lamp supplies direct light,
as blender-lighting-lookdev advises), and a camera far clip long enough for a 15 km patch.
Run: blender -b masters/blender/tochal-cam.blend -P pipelines/blender_tochal_light.py -- masters/blender/tochal-lit.blend"""
import bpy, math, sys
out = sys.argv[sys.argv.index('--') + 1]
el, az = math.radians(30.9), math.radians(179.3)
sun_data = bpy.data.lights.new('Sun', 'SUN'); sun_data.energy = 4.0; sun_data.angle = math.radians(0.53)
sun = bpy.data.objects.new('Sun', sun_data); bpy.context.scene.collection.objects.link(sun)
# Blender: +Y north, +X east. The light shines along its local -Z.
sun.rotation_euler = (math.pi / 2 - el, 0, math.pi - az)
world = bpy.context.scene.world or bpy.data.worlds.new('World'); bpy.context.scene.world = world
world.use_nodes = True; nt = world.node_tree; nt.nodes.clear()
sky = nt.nodes.new('ShaderNodeTexSky'); bg = nt.nodes.new('ShaderNodeBackground'); wo = nt.nodes.new('ShaderNodeOutputWorld')
for name, value in (('sun_disc', False), ('sun_elevation', el), ('sun_rotation', az), ('altitude', 1500.0), ('air_density', 1.0), ('aerosol_density', 0.3)):
    if hasattr(sky, name): setattr(sky, name, value)
bg.inputs['Strength'].default_value = 0.35
nt.links.new(sky.outputs[0], bg.inputs[0]); nt.links.new(bg.outputs[0], wo.inputs[0])
cam = bpy.context.scene.camera; cam.data.clip_start = 1.0; cam.data.clip_end = 200000.0
bpy.context.scene.view_settings.view_transform = 'AgX'
bpy.ops.wm.save_as_mainfile(filepath=bpy.path.abspath(out) if out.startswith('//') else out)
print('{"ok": true, "camera": "%s", "location": %s, "saved": "%s"}' % (cam.name, list(map(round, cam.location)), out.replace('\\', '/')))
