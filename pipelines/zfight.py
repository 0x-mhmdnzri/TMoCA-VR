"""Locate coplanar, same-facing overlapping triangles (z-fighting) in the study scene and group them in 2 m cells.
Complements blender-asset-qa qa_check, which counts pairs but does not say where they are.
Run: blender -b reports/OFFLINE_REFERENCE_RENDERS/TMoCA-study.blend -P pipelines/zfight.py -- out.json
Positions are reported in Three.js coordinates (x, y up, z) using the inverse of pipelines/export_scene.py."""
import bpy, bmesh, json, sys
from collections import defaultdict
from mathutils import Vector
from mathutils.bvhtree import BVHTree

out = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'zfight.json'
names = [o.name for o in bpy.data.objects if o.type == 'MESH' and o.name not in ('Floor light receivers',)]
tris = []  # (object, centroid, normal, verts)
for name in names:
    ob = bpy.data.objects[name]
    me = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    me.calc_loop_triangles()
    mw = ob.matrix_world
    for t in me.loop_triangles:
        v = [mw @ me.vertices[i].co for i in t.vertices]
        n = (v[1] - v[0]).cross(v[2] - v[0])
        if n.length < 1e-9:
            continue
        tris.append((name, (v[0] + v[1] + v[2]) / 3, n.normalized(), v))
    ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh_clear()

def inside(p, tri, margin):
    """Point lies in the triangle's plane footprint and at least `margin` metres from every edge."""
    a, b, c = tri
    n = (b - a).cross(c - a).normalized()
    for u, v in ((a, b), (b, c), (c, a)):
        edge = v - u
        side = n.cross(edge).normalized()  # points into the triangle for counter-clockwise winding
        if (p - u).dot(side) < margin:
            return False
    return True


tree = BVHTree.FromPolygons([p for t in tris for p in t[3]], [(3 * i, 3 * i + 1, 3 * i + 2) for i in range(len(tris))], epsilon=0)
cells, pairs, facing = defaultdict(lambda: defaultdict(int)), set(), defaultdict(lambda: defaultdict(int))
for i, (name, c, n, v) in enumerate(tris):
    # Candidates: triangles whose surface passes within 2 mm of this centroid.
    for loc, nrm, j, dist in tree.find_nearest_range(c, 0.002):
        if j == i or (min(i, j), max(i, j)) in pairs:
            continue
        other = tris[j]
        if n.dot(other[2]) < 0.999 or abs((c - other[1]).dot(n)) > 0.002:
            continue  # opposite-facing (back to back) or not coplanar
        if not inside(c, other[3], 0.001):
            continue  # only touching at an edge, which is a seam, not an overlap
        pairs.add((min(i, j), max(i, j)))
        key = '<->'.join(sorted({name, other[0]}))
        cell = (round(c.x / 2) * 2, round(c.y / 2) * 2, round(c.z / 2) * 2)
        cells[cell][key] += 1
        axis = max(range(3), key=lambda k: abs(n[k]))
        sign = n[axis] > 0 if axis != 1 else n[axis] < 0  # Blender +y is Three.js -z
        facing[cell][('x', 'z', 'y')[axis] + ('+' if sign else '-')] += 1  # Three.js axis names

rows = []
for (x, y, z), kinds in cells.items():
    rows.append(dict(three=[x, z, -y], blender=[x, y, z], pairs=sum(kinds.values()), kinds=dict(kinds), facing=dict(facing[(x, y, z)])))
rows.sort(key=lambda r: -r['pairs'])
by = defaultdict(int)
for r in rows:
    for k, v in r['facing'].items(): by[k] += v
json.dump(dict(total_pairs=len(pairs), cells=len(rows), facing=dict(by), top=rows[:60]), open(out, 'w'), indent=1)
print(json.dumps(dict(total_pairs=len(pairs), cells=len(rows), facing=dict(by), top=rows[:6])))
