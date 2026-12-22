"""Build the rigged walking avatar: blender -b --factory-startup -P blender/naiwa.py"""
from math import cos, sin, pi
from pathlib import Path
import bpy
import bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree

bpy.ops.wm.read_factory_settings(use_empty=True)
context = bpy.context
root = Path(__file__).resolve().parents[1]
# Profiles follow the supplied character sheet. Front faces +Y in Blender (-Z in Three).
unit = .00394
floor = 560

def point(x, row, depth):
    return (x*unit, -depth*unit, (floor-row)*unit)


def mesh_object(name, verts, faces):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    context.collection.objects.link(obj)
    return obj


verts, faces = [], []

def loft(rows, side=1, segments=32):
    """Closed stack of elliptical sections: row, offset, width radius, near, far."""
    start = len(verts)
    for k, (row, x, w, front, back) in enumerate(rows):
        base = len(verts)
        for i in range(segments):
            a = 2*pi*i/segments
            depth = (front+back+(back-front)*sin(a))*.5
            verts.append(point(side*(x+w*cos(a)), row, depth))
            if k:
                p, q = base+i, base+(i+1)%segments
                faces.append((p-segments, q-segments, q, p))
    faces.append(tuple(reversed(range(start, start+segments))))
    faces.append(tuple(range(base, base+segments)))


def smooth(a, b, x):
    t = max(0., min(1., (x-a)/(b-a)))
    return t*t*(3-2*t)


def arm_gap(row):
    return 11*smooth(234,293,row)


# Forehead, slight muzzle, narrow neck and the projecting belly share one contour.
loft([
    (94,0,6,-20,-5), (96,0,18,-34,9), (101,0,29,-44,19),
    (111,0,38,-52,29), (127,0,44,-58,39), (142,0,46,-65,46),
    (152,0,48,-70,51), (161,0,50,-66,55), (175,0,54,-57,61),
    (192,0,63,-54,68), (211,0,78,-57,74), (226,0,86,-64,78),
    (250,0,88,-79,82), (280,0,93,-96,86), (308,0,98,-106,88),
    (332,0,99,-108,88), (353,0,96,-105,85), (374,0,90,-98,80),
    (392,0,81,-87,72), (406,0,69,-72,60), (417,0,52,-52,44),
    (425,0,33,-32,30), (430,0,12,-13,10),
], segments=72)
for side in (-1,1):
    arm_start = len(verts)
    loft([
        (201,60,5,-6,7), (214,70,14,-19,19), (228,79,21,-28,28),
        (244,92,21,-32,34), (265,109,18,-28,32), (285,114,17,-27,28),
        (304,118,17,-26,21), (321,118,17,-29,15), (343,117,16,-33,4),
        (360,116,14,-36,-5), (375,112,11,-39,-13), (386,110,12,-41,-14),
        (394,110,11,-41,-14), (402,108,9,-39,-15), (406,106,5,-33,-18),
    ],side)
    # Thumb and three rounded fingers curve gently inward.
    loft([(373,108,7,-37,-21),(382,103,6,-40,-26),(392,97,4.8,-42,-30),
          (397,96,3.5,-40,-32),(398,96,1,-37,-34)],side)
    for j in (-1,0,1):
        d = -26+9*j
        loft([(390,113,7,d-6,d+6),(399,110,6.5,d-5,d+5),
              (406-abs(j)*2,106,5,d-5,d+5),(410-abs(j)*2,102,2,d-3,d+3)],side,14)
    # Separate the forearm during the voxel union. Restore its relaxed position after skinning.
    for i in range(arm_start,len(verts)):
        x, y, z = verts[i]
        verts[i] = (x+side*unit*arm_gap(floor-z/unit),y,z)
    loft([
        (363,43,15,-25,21), (387,46,30,-43,30), (408,47,30,-42,29),
        (432,49,28,-37,25), (458,52,24,-30,22), (482,55,19,-20,20),
        (503,58,14,-11,20), (519,62,9,-3,18), (529,64,7,-5,16),
        (536,65,10,-24,19), (543,66,16,-38,23), (550,67,18,-41,24),
        (555,68,14,-36,22), (558,69,7,-27,10),
    ],side)
    for j in (-1,1):
        tip = 79+j*18
        loft([(539,72+j*6,5,-28,3),(545,79+j*10,10,-56,0),
              (551,82+j*16,14,-78,-6),(555,83+j*16,15,-79,-12),
              (559,84+j*16,13,-78,-16),(560,tip,7,-68,-20)],side)

body = mesh_object('Naiwa', verts, faces)
context.view_layer.objects.active = body
body.select_set(True)

def apply(kind, **options):
    mod = body.modifiers.new(kind, kind)
    for key, value in options.items():
        setattr(mod, key, value)
    bpy.ops.object.modifier_apply(modifier=mod.name)


# Fuse the sections once offline; the browser only has to draw a smooth, skinned mesh.
apply('SUBSURF', levels=2)
apply('REMESH', mode='VOXEL', voxel_size=unit*1.9)
apply('SMOOTH', factor=.84, iterations=5)
# Preserve the color boundary when decimating large, nearly flat surfaces.
def belly_radius(x, y):
    return ((y-315)/(85 if y<315 else 51))**2+(x/98)**2


plain = body.vertex_groups.new(name='Simplify')
plain.add([v.index for v in body.data.vertices
           if v.co.y<unit*10 or abs(1-belly_radius(v.co.x/unit, floor-v.co.z/unit))>.155], 1., 'REPLACE')
apply('DECIMATE', ratio=min(1, 16800/len(body.data.polygons)),
      vertex_group=plain.name, vertex_group_factor=24.)
body.vertex_groups.remove(body.vertex_groups['Simplify'])
for poly in body.data.polygons:
    poly.use_smooth = True


def rgb(code):
    return Vector(tuple((v/255)**2.2 for v in bytes.fromhex(code)))


def material(name, color, rough=.7):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*rgb(color), 1.)
    if not mat.node_tree:
        mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = mat.diffuse_color
    shader.inputs['Roughness'].default_value = rough
    return mat


# All joint axes are aligned so local X is the hinge for the walk cycle.
armature = bpy.data.armatures.new('NaiwaRig')
rig = bpy.data.objects.new('Rig', armature)
context.collection.objects.link(rig)
context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode='EDIT')

def joint(name, x, y, z, parent=None):
    bone = armature.edit_bones.new(name)
    bone.head = point(x,y,z)
    bone.tail = point(x,y-20,z)
    if parent:
        bone.parent = armature.edit_bones[parent]


joint('Core',0,398,0)
joint('Head',0,201,0,'Core')
for s, suffix in [(-1,'L'),(1,'R')]:
    joint('Shoulder'+suffix,s*86,244,0,'Core')
    joint('Elbow'+suffix,s*118,309,0,'Shoulder'+suffix)
    joint('Hip'+suffix,s*46,402,0,'Core')
    joint('Knee'+suffix,s*54,473,0,'Hip'+suffix)
    joint('Ankle'+suffix,s*63,529,5,'Knee'+suffix)
bpy.ops.object.mode_set(mode='OBJECT')

def bind(obj):
    obj.parent = rig
    obj.modifiers.new('Skin','ARMATURE').object = rig


bind(body)
groups = {b.name:body.vertex_groups.new(name=b.name) for b in armature.bones}
body.data.materials.append(material('Skin','ffffff'))
colors = body.data.color_attributes.new(name='Pigment', type='BYTE_COLOR', domain='POINT')
lemon, gold, cream = map(rgb,['fff05c','ffbd21','fff0d1'])
fingers, toes = rgb('503926'), rgb('80603c')
for v in body.data.vertices:
    x,depth,h = v.co/unit
    y, depth = floor-h, -depth
    suffix = 'L' if x<0 else 'R'
    x = abs(x)
    # Taper the arm weights at the armpit; the flank must stay still when the hand swings.
    border = 72+27*smooth(211,293,y)-9*smooth(343,391,y)+arm_gap(y)*.5
    width = 20-19*smooth(239,275,y)
    arm = smooth(border-width,border+width,x)*smooth(200,258,y)*(1-smooth(410,423,y))
    v.co.x -= (1 if v.co.x>0 else -1)*unit*arm_gap(y)*arm
    leg = (1-arm)*smooth(372,429,y)*smooth(4,30,x) if y<430 else 1.
    head = 1-smooth(171,235,y)
    bend = smooth(282,332,y)
    knee = smooth(445,498,y)
    ankle = smooth(511,541,y)
    weights = {'Core':(1-arm-leg)*(1-head), 'Head':(1-arm-leg)*head,
               'Shoulder'+suffix:arm*(1-bend), 'Elbow'+suffix:arm*bend,
               'Hip'+suffix:leg*(1-knee), 'Knee'+suffix:leg*(knee-ankle),
               'Ankle'+suffix:leg*ankle}
    for name, w in weights.items():
        if w>.0001:
            groups[name].add([v.index],w,'REPLACE')
    base = lemon.lerp(gold,.29+.71*smooth(140,415,y))
    base = base.lerp(lemon,.31*leg*(1-smooth(480,515,y)))
    belly = belly_radius(x,y)
    patch = (1-smooth(.935,1.065,belly))*smooth(5,30,-depth)*(1-arm)
    base = base.lerp(cream,patch)
    base = base.lerp(fingers,arm*smooth(359,388,y))
    base = base.lerp(toes,leg*smooth(495,550,y))
    colors.data[v.index].color = (*base,1.)

# Position facial features on the final, smoothed surface, including the smile's corners.
surface = BVHTree.FromPolygons([v.co for v in body.data.vertices],[p.vertices[:] for p in body.data.polygons])

def at(x,y):
    hit, normal, _, _ = surface.ray_cast(point(x,y,-200),(0,-1,0))
    return hit, normal


def feature(obj, mat):
    obj.data.materials.append(mat)
    obj.vertex_groups.new(name='Head').add(list(range(len(obj.data.vertices))),1.,'REPLACE')
    for p in obj.data.polygons:
        p.use_smooth = True
    bind(obj)


iris, pupil = material('Iris','76ab46',.44), material('Pupil','0c1710',.36)
for s in (-1,1):
    center, _ = at(s*28,128)
    normal = Vector((s*.59,.8,.13)).normalized()
    for mat, dims, offset in [(iris,(12.6,6.4,12.8),.12),(pupil,(6.9,2.55,7.4),5.12)]:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=28,ring_count=18)
        obj = context.object
        obj.name = mat.name
        for v in obj.data.vertices:
            scaled = Vector([a*b for a,b in zip(v.co,dims)])
            v.co = center + unit*(Vector((0,1,0)).rotation_difference(normal) @ scaled + offset*normal)
        feature(obj,mat)

verts, faces = [], []
for i in range(31):
    u = (i-15)/15
    pos, n = at(20.5*u,153-2.5*u*u)
    radius = unit*(.14+1.28*(1-u*u)**.6)
    for j in range(8):
        a = j*pi/4
        verts.append(pos + n*(unit*.13+radius*cos(a)) + Vector((0,0,radius*sin(a))))
        if i:
            p, q = i*8+j, i*8+(j+1)%8
            faces.append((p-8,q-8,q,p))
faces.extend([tuple(range(7,-1,-1)),tuple(range(240,248))])
feature(mesh_object('Smile',verts,faces),material('Smile','63351b'))

bpy.ops.export_scene.gltf(filepath=str(root/'src/naiwa.glb'),export_format='GLB',
                          export_animations=False,export_skins=True,export_vertex_color='ACTIVE',
                          export_texcoords=False,export_yup=True)
