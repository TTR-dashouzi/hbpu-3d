"""blender -b --factory-startup --python-exit-code 1 -P blender/build.py"""
import bpy, json, math, runpy, subprocess
from pathlib import Path
from math import sin, cos, pi, radians

root = Path(__file__).resolve().parents[1]
site = json.loads((root/'src/site.json').read_text(encoding='utf-8'))
boundary = json.loads(subprocess.check_output(['node',str(root/'blender/roadside.mjs')],cwd=root))
outer_road = boundary.pop('road')
site['roadside'] = boundary
scale = site['scale']
ox, oz = site['origin']
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene.render.engine = 'CYCLES'
scene.cycles.samples = 24

def material(name, color, metal=0.0, rough=.72):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    rgb=tuple((int(color[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1.,)
    m.diffuse_color=rgb
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=rgb
    p.inputs['Roughness'].default_value=rough
    p.inputs['Metallic'].default_value=metal
    return m

stone=material('Limestone','e4dfd1')
cream=material('Concrete','c2bcb0')
dark=material('Basalt','555d62')
brick=material('Red brick','ac6550')
ochre=material('Terracotta','b98369')
tile=material('Clay tiles','914733')
steel=material('Steel','718086',.56,.35)
roof=material('Roof','8e9796')
glass=material('Curtain glass','41657a',.45,.21)
clear=material('Window','54788a',.36,.28)
shadow=material('Recess','21313b')
wood=material('Wood','7e5540')
green=material('Lawn','709656')
grey=material('Asphalt','707879')
terracotta=material('Track','b65e4b')
gold=material('Brass','e5bc76',.55,.35)
sunstone=material('Golden limestone','c7ad7a')
ivory=material('Ivory render','f3eddf')
redwall=material('Campus brick','b55b48')
silver=material('Aluminium','b9c3ce',.52,.36)
felt=material('Flat roof','474854')
smoke=material('Smoked glass','203345',.56,.19)
palette=[stone,cream,dark,brick,ochre,tile,steel,roof,glass,clear,shadow,wood,green,grey,terracotta,gold,sunstone,ivory,redwall,silver,felt,smoke]
palette.extend([material('Vermilion','bd302b'),material('Azure roof','85b8d2',.32,.44),material('Sand render','e6d1ac')])
palette.extend([material('Peach plaster','d3a58d'),material('Maroon','8b3133')])
palette.extend([material('Postal green','00724b'),material('Bank blue','00559b'),material('Postal yellow','ffbe32')])
palette.extend([material('Canopy navy','243d60'), material('Canvas trim','d65a47'),material('Signal green','27e99b')])
make_survey=runpy.run_path(str(root/'blender/survey.py'))['make']
palette.append(material('Ironwork','273943',.5,.42))
make_bridge=runpy.run_path(str(root/'blender/bridges.py'))['make']
bridge_finish=[material(name,color) for name,color in [
    ('Porcelain rail','f4f6f4'),('Cycle red','c64c3c'),('Walk blue','27afce'),
    ('Fin violet','9251aa'),('Fin indigo','5063ba'),('Fin blue','319cd8'),
    ('Fin aqua','28cad0'),('Fin pink','c85990')]]
palette.extend(bridge_finish)
barriers={}
models={}

def reset():
    global verts, faces, mats
    verts,faces,mats=[],[],[]

def solid(points, polygons, mat):
    n=len(verts)
    verts.extend(points)
    faces.extend(tuple(v+n for v in face) for face in polygons)
    mats.extend([palette.index(mat)]*len(polygons))

def prism(poly,z,h,mat):
    n=len(poly)
    loops=[tuple(reversed(range(n))),tuple(range(n,2*n))]
    loops.extend((i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n))
    solid([(x,y,v) for v in [z,z+h] for x,y in poly],loops,mat)

def box(x,y,z,w,d,h,mat,angle=0):
    c,s=cos(angle),sin(angle)
    prism([(x+c*i*w-s*j*d,y+s*i*w+c*j*d) for i,j in
           ((-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5))],z,h,mat)

def disk(x,y,z,r,h,mat,n=32):
    prism([(x+r*cos(i*2*pi/n),y+r*sin(i*2*pi/n)) for i in range(n)],z,h,mat)

def mesh(name):
    data=bpy.data.meshes.new(name)
    data.from_pydata(verts,[],faces)
    for mat in palette: data.materials.append(mat)
    data.polygons.foreach_set('material_index',mats)
    data.update()
    return data

def obj(name,data,location=(0,0,0),angle=0):
    item=bpy.data.objects.new(name,data)
    scene.collection.objects.link(item)
    item.location=location
    item.rotation_euler.z=radians(-angle)
    return item

def entrance(y,w,top,glasswall=False):
    box(0,y-.65,.28,w,1.7,3.68,shadow)
    for i in range(6):
        box((i-2.5)*w/6,y-1.53,.28,w/6-.09,.08,3.33,clear)
    for i in range(3):
        box(0,y-2.84+i*.52,.01,w+1.85-i*.34,1.86,.13+i*.14,cream)
    box(0,y-1.48,3.92,w+2.2,3.8,.45,stone)
    box(0,y-1.48,4.36,w+2,3.62,.1,steel)
    for s in [-1,1]:
        box(s*(w/2+.41),y-2.65,.25,.46,.48,3.7,dark)
    if glasswall:
        box(0,y-.24,4.36,w,.7,top-4.2,glass)
        for j in range(-3,4):
            box(j*w/6,y-.64,4.35,.1,.16,top-4,steel)
        for j in range(5,int(top),2):
            box(0,y-.62,j,w,.16,.09,steel)
        for s in [-1,1]:
            box(s*(w*.5+.46),y-.62,0,.89,1.62,top+1.6,stone)
        box(0,y-.58,top-.25,w+1.9,1.65,1.56,stone)

def hip(w,d,z,h):
    x=w/2+.4
    y=d/2+.4
    r=max(.1,x-y)
    solid([(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z),(-r,0,z+h),(r,0,z+h)],
          [(0,1,5,4),(1,2,5),(2,3,4,5),(3,0,4)],tile)
    box(0,0,z+h,2*r+.23,.33,.23,brick)
    for i in range(-int(r),int(r)+1):
        for s in [-1,1]:
            box(i,s*y*.5,z+h*.5,.15,1.3,.82,cream)

def building(kind,w,d):
    floors={'library':6,'reading':4,'faculty':5,'engineering':5,
            'dorm':6,'hall':3,'arts':5,'office':6,'clinic':3,'villa':3}[kind]
    base={'dorm':ochre,'library':stone,'arts':dark,'faculty':cream,
          'reading':brick,'hall':stone,'engineering':ochre,'office':cream}.get(kind,stone)
    floor=3.15 if kind=='dorm' else 3.62
    H=floor*floors+.45
    box(0,0,0,w,d,H,base)
    box(0,0,0,w+.32,d+.32,.72,dark)
    box(0,0,H,w+.85,d+.85,.43,stone)
    box(0,0,H+.42,w-.2,d-.2,.12,roof)
    is_dorm=kind=='dorm'
    modern=kind in ['office','library','arts','engineering']
    for side in range(4):
        l,depth=(w,d) if side%2==0 else (d,w)
        a=side*pi/2
        def panel(x,y,z,b,t,h,mat):
            y=-depth/2-y
            box(x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),z,b,t,h,mat,a)
        panel(0,0,H+.35,l+.14,.25,.68,cream)
        panel(0,0,H+1,l+.23,.38,.1,stone)
        n=max(3,round((l-1.6)/3.25))
        gap=(l-1.6)/n
        narrow=side%2==1 and not modern
        for k in range(n+1):
            px=(k-n/2)*gap
            if k in [0,n] or modern or k%3==0:
                panel(px,.12,.63,.27 if modern else .46,.45,H-.5,stone if not modern else cream)
        for j in range(floors):
            z=j*floor+.4
            panel(0,.115,z+floor-.07,l+.22,.42,.19,stone)
            if modern and not narrow:
                panel(0,.05,z+floor-.52,l-.98,.28,.35,dark)
            for k in range(n):
                if narrow and k%2: continue
                u=(k+.5-n/2)*gap
                win=gap*(.87 if modern else .68)
                wh=floor*.63
                if is_dorm and not narrow and j>0:
                    panel(u,.17,z+.35,win,.34,wh+.55,shadow)
                    panel(u,.66,z+.22,gap,1.34,.18,stone)
                    panel(u,1.21,z+.34,gap-.12,.16,.42,cream)
                    panel(u,1.22,z+1.24,gap,.09,.074,steel)
                    panel(u-gap*.46,1.22,z+.62,.07,.1,.65,dark)
                    for i in range(3):
                        panel(u+(i-1)*.61,1.22,z+.61,.043,.043,.59,steel)
                panel(u,.16,z+.83,win+.17,.14,wh+.16,shadow)
                panel(u,.24,z+.89,win,.053,wh,glass if (j*7+k*3+side)%5<2 else clear)
                panel(u,.28,z+.89,.063,.063,wh,steel)
                panel(u,.28,z+.86+wh*.72,win,.063,.068,steel)
                panel(u,.21,z+.75,win+.28,.48,.14,cream)
                if (k+2*j)%3==0 and j and not modern:
                    panel(u+.42,.38,z+.34,.82,.44,.43,stone)
                    panel(u+.42,.61,z+.39,.64,.03,.27,steel)
    if kind in ['faculty','dorm','villa','clinic']:
        hip(w,d,H+1.05,2.26 if not is_dorm else 1.6)
    else:
        box(-w*.25,d*.21,H+.45,5.2,4.4,2.33,cream)
        box(-w*.25,d*.21,H+2.76,5.46,4.6,.25,stone)
        for i in range(4):
            box(w*.03+i*1.58,d*.23,H+.48,1.4,2.8,.95,cream)
            for s in [-1,1]: disk(w*.03+i*1.58,d*.23+s*.63,H+1.45,.48,.08,dark,12)
    if kind=='library':
        for s in [-1,1]:
            box(10*s,-d*.5-.34,0,2.2,1.5,H+1.2,brick)
            for j in range(5):
                box(s*(5.69+j*.82),-d*.5-.67,4.48,.27,1.39,H-3.76,stone)
        box(0,-d*.5-1.53,H+1.27,w+1,5,.66,cream)
        box(0,-d*.5-1.58,H+1.91,w+1.6,5.25,.12,stone)
        box(0,-3,H+.59,12,8,1.6,glass)
        for k in range(-4,5): box(k*1.5,-3,H+2.2,.09,8,.14,steel)
    entrance(-d*.5,9 if kind=='library' else 5.94,H,modern)

def teaching(kind,plan):
    """Build the west plan in map coordinates, then reflect the complete east mesh."""
    floor=3.54
    H=5*floor
    north='drum' in plan
    def rect(x,v,z,w,d,h,mat):
        box(x,-v,z,w,d,h,mat)

    def mass(part,h,mat):
        x,v,w,d=part
        rect(x,v,0,w,d,h,mat)
        rect(x,v,0,w+.12,d+.12,.4,dark)
        rect(x,v,h,w+.15,d+.15,.14,felt)
        for side in [-1,1]:
            rect(x,v+side*(d/2-.05),h,w+.22,.21,.52,stone)
            rect(x+side*(w/2-.05),v,h,.21,d,.52,stone)
            rect(x,v+side*(d/2-.05),h+.52,w+.3,.31,.075,cream)
            rect(x+side*(w/2-.05),v,h+.52,.31,d,.075,cream)

    def wall(cx,v,dx,dv):
        def put(u,out,z,w,d,h,mat):
            rect(cx+u*dv+out*dx,v+u*dx+out*dv,z,
                 abs(dv)*w+abs(dx)*d,abs(dx)*w+abs(dv)*d,h,mat)
        return put

    def windows(put,width,count,levels=5,ribbon=False):
        pitch=(width-.62)/count
        for j in range(levels):
            z=j*floor
            if not ribbon:
                for dz in [.05,.34]:
                    put(0,.035,z+dz,width,.105,.088,stone)
            for i in range(count):
                u=(i+.5-count/2)*pitch
                w=pitch*(.90 if ribbon else .685)
                h=1.63 if ribbon else 2.06
                put(u,.05,z+1,w+.19,.14,h+.18,shadow)
                put(u,.132,z+1.09,w,.05,h,glass if (i+3*j)%5 else clear)
                for k in ([-.25,0,.25] if ribbon else [0]):
                    put(u+k*w,.17,z+1.07,.06,.06,h+.04,dark)
                put(u,.17,z+1.09+h*.72,w,.06,.055,dark)
                put(u,.13,z+.93,w+.27,.33,.09,cream)

    def gallery(put,width,levels):
        bays=round(width/4.5)
        put(0,.035,.05,width,.12,levels*floor-.1,shadow)
        for j in range(levels):
            z=j*floor
            put(0,.25,z+.12,width,.13,2.83,redwall)
            put(0,.88,z,width,1.82,.22,stone)
            put(0,1.69,z+.22,width,.16,.65,ivory)
            for k in range(bays):
                u=(k+.5-bays*.5)*width/bays
                put(u,.335,z+.45,1.55,.085,2.44,glass)
            for h in [.98,1.18]:
                put(0,1.72,z+h,width,.06,.055,steel)
        for i in range(bays+1):
            put((i/bays-.5)*width,1.56,0,.26,.36,levels*floor,stone)
        put(0,.84,levels*floor-.22,width,1.86,.36,ivory)

    xs,vs,ws,ds=plan['spine']
    xw,vw,ww,dw=plan['wing']
    xt,vt,wt,dt=plan['stair']
    mass(plan['spine'],H,ivory if north else redwall)
    mass(plan['wing'],H if north else floor*4,redwall)
    outer=wall(xs-ws/2,0,-1,0)
    windows(outer,ds-8,5 if north else 8,ribbon=north)
    for side in [-1,1]:
        edge=side*(ds/2-1.8)
        outer(edge,.1,0,3.6,.4,H+.65,ivory)
        for j in range(5):
            outer(edge,.32,j*floor+1.1,1.1,.08,1.66,smoke)
        end=wall(xs,side*ds/2,0,side)
        windows(end,ws-.3,3)
        if not north:
            end(-3.74,.19,0,2.45,.48,H+.63,ivory)
    if north:
        gallery(wall(-9,-.5,1,0),10.95,5)
    else:
        gallery(wall(-9,6,1,0),19.9,5)
    for s in [-1,1]:
        windows(wall(xw,vw+s*dw/2,0,s),ww,8,5 if north else 4)
    for i in range(2 if kind in ('j1','j4') else 1):
        rect(xs,ds/2-2.05-4.3*i,H+.12,4.5,3.5,1.62,ivory)
        rect(xs,ds/2-2.05-4.3*i,H+1.74,4.72,3.7,.12,felt)

    # Recessed landings, projecting balconies and corner glazing on the end cores.
    direction=1 if north else -1
    rect(xt,vt,0,wt,dt-3.8,H+.72,ivory)
    rect(xt,vt,H+.72,wt,dt,.18,felt)
    front=wall(xt+wt/2,vt,1,0)
    for s in [-1,1]:
        v=vt+s*(dt/2-.96)
        rect(xt,v,H-.1,wt,1.92,.82,ivory)
        rect(xt-1.83,v,0,.34,1.91,H,ivory)
        for j in range(5):
            z=j*floor
            rect(xt,v,z,wt,1.93,.24,ivory)
            if s==direction and north and j>=2:
                rect(xt+.06,v,z+.24,3.78,1.8,3.28,clear)
                for i in range(5):
                    rect(xt-1.6+.88*i,v+s*.93,z+.24,.07,.09,3.28,steel)
                rect(xt,v+s*.93,z+2.37,3.98,.09,.09,steel)
            else:
                for h in [.55,.81,1.09]:
                    rect(xt,v+s*.93,z+h,3.9,.065,.055,steel)
                    rect(xt+1.94,v,z+h,.065,1.91,.055,steel)
                for i in range(4):
                    rect(xt-1.6+i*1.18,v+s*.93,z+.24,.065,.08,.88,steel)
    for j in range(5):
        z=j*floor
        u=.36*direction
        front(u,.06,z+.18,1.96,.16,2.61,shadow)
        for i in [-1,1]: front(u+i*.45,.16,z+.21,.83,.08,2.46,glass)
        front(u,.64,z+.02,2.46,1.35,.2,stone)
        if j:
            for i in [-1,0,1]: front(u+i*1.16,1.25,z+.22,.064,.064,.98,dark)
            for h in [.4,.63,.86,1.19]:
                front(u,1.26,z+h,2.4,.07,.055,steel)
                for s in [-1,1]: front(u+s*1.16,.66,z+h,.065,1.21,.055,steel)
    front(.36*direction,.66,H-.62,2.6,1.4,.23,stone)
    front(.36*direction,1.07,3.02,3.35,2.27,.2,ivory)
    if not north:
        # The fourth-floor classrooms have a clerestory under white curved blades.
        z0=floor*4
        v0=vw-5.18
        def arc(x,width,offset,mat):
            def pt(u,i,r):
                a=i*pi/16
                return (x+u*width, -(v0+3.6-r*cos(a)), z0-.02+r*sin(a)*.895)
            for i in range(8):
                solid([pt(u,k,r+offset) for u in [-.5,.5]
                       for k,r in [(i,3.6),(i+1,3.6),(i+1,3.43),(i,3.43)]],
                      [(3,2,1,0),(4,5,6,7),(1,5,4,0),(2,6,5,1),(3,7,6,2),(0,4,7,3)],mat)
        arc(xw,ww,0,smoke)
        for i in range(34): arc(xw+(i/33-.5)*ww,.29,.21,ivory)
        rect(xw,v0+3.63,z0,ww,.26,3.24,ivory)
        rect(xw,v0+3.61,z0+3.18,ww+.28,.5,.19,ivory)
        rect(xw,v0-.09,z0-.08,ww+.2,.48,.28,ivory)
        for k in [-1,1]:
            disk(xs+k*1.45,-2,H+.12,.49,2.02,silver,16)
            disk(xs+k*1.45,-2,H+2.14,.56,.1,steel,16)
    else:
        mass(plan['return'],H,redwall)
        windows(wall(-.9,-16,0,-1),16.2,5)
        windows(wall(-1.8,-6,0,1),14.4,4)
        x,v,r=plan['drum']
        y=-v
        def hoop(radius,z,t,mat,n=48):
            for i in range(n):
                a=(i+.5)*2*pi/n
                box(x+radius*cos(a),y+radius*sin(a),z,t,2*radius*math.tan(pi/n)+.02,t,mat,a)
        disk(x,y,.01,r+.45,.21,cream,48)
        disk(x,y,.22,r-.52,floor,clear,48)
        for k in range(16):
            a=k*pi/8
            disk(x+(r-.17)*cos(a),y+(r-.17)*sin(a),.21,.18,3.46,ivory,12)
        for j in range(1,5):
            z=j*floor
            disk(x,y,z,r,floor,smoke,64)
            disk(x,y,z,r+.14,.55,ivory,64)
            hoop(r+.025,z+2.51,.047,dark)
        for i in range(48):
            a=i*pi/24
            box(x+r*cos(a),y+r*sin(a),floor,.075,.065,4*floor,steel,a)
        disk(x,y,3.21,r+.65,.17,silver,64)
        disk(x,y,H-.09,r+.19,1.17,ivory,64)
        disk(x,y,H+1.08,r+.21,.24,silver,64)
        disk(x,y,H+1.32,r,.065,felt,64)
        # Open annular rooftop lantern with a flared wire crown.
        for i in range(6):
            hoop(r*.63,H+1.36+i*.27,.245,silver if i%2 else cream)
        for i in range(16):
            a=i*pi/8
            for j in range(4):
                radius=r*.63+j*.39
                box(x+radius*cos(a),y+radius*sin(a),H+2.65+j*.25,.49,.073,.28,steel,a)
        hoop(r*.83,H+3.63,.085,steel)
        hoop(r*.64,H+3.63,.065,steel)
    if plan['mirror']<0:
        verts[:]=[(-x,y,z) for x,y,z in verts]
        faces[:]=[tuple(reversed(f)) for f in faces]

def middle_gate():
    # Twin return arches on the left when approached from outside.
    for y in [-1.67,1.67]:
        for i in range(24):
            def p(j,r):
                a=pi*(j/24-.5)
                return (-14.6-r*cos(a),5.33+r*sin(a))
            a,b,c,d=p(i,5.35),p(i+1,5.35),p(i+1,3.86),p(i,3.86)
            solid([(x,v,z) for v in [y-.69,y+.69] for x,z in [a,b,c,d]],
                  [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],silver)
        box(-2.32,y,9.19,24.56,1.38,1.49,silver)
        for z in [9.23,10.35]:
            box(-2.32,y,z,24.56,1.44,.105,steel)
        for i in range(24):
            box(-14.4+i*1.02,y,9.2,.026,1.404,1.44,steel)
        box(-14.27,y,0,.7,1.38,1.48,silver)
    for y in [-2.12,0,2.12]:
        x=7.95
        disk(x,y,0,.66,14.72,silver,32)
        for i in range(13):
            disk(x,y,1.08*(i+1),.67,.036,steel,32)
        disk(x,y,14.72,.65,.09,dark,32)
    # Curved roof and glazed guard room beside the pedestrian lane.
    for i in range(24):
        def canopy(j,h):
            v=j*.5-6
            return (v,12.55-.025*v*v+h)
        section=[canopy(i,0),canopy(i+1,0),canopy(i+1,.74),canopy(i,.74)]
        solid([(x,v,z) for x in [4.09,18.49] for v,z in section],
              [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],silver)
    box(16,0,0,5.38,5.5,12,steel)
    box(16,0,.64,5.5,5.6,10.4,glass)
    for i in range(7):
        box(16,0,.6+i*1.74,5.59,5.69,.079,silver)
    for k in range(5):
        box(13.4+k*1.3,0,.6,.08,5.74,10.49,silver)
    for i in range(12):
        a=(i+.5)*pi/12-pi/2
        box(10.9+2.14*sin(a),0,2.99+.78*cos(a),.58,7.85,.15,glass)
    for s in [-1,1]:
        box(10.9+s*2.04,0,0,.17,7.83,3.25,steel)

def beam(x,y,z,u,v,h,width,mat):
    # Rectangular rail with a slope in elevation, including diagonal braces.
    dx,dy,dz=u-x,v-y,h-z
    angle=math.atan2(dy,dx)+pi/2
    w=width/2
    pts=[(a+cos(angle)*i,b+sin(angle)*i,c+j) for a,b,c in ((x,y,z),(u,v,h))
         for i,j in [(-w,-w),(w,-w),(w,w),(-w,w)]]
    solid(pts,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],mat)

# Separate meshes let the browser fold the gate while retaining an editable
# closed pair of leaves and a telescoping fence in the full Blender scene.
def west_moving_parts():
    half=site['westGate']['gateHalf']
    reset()
    for i in range(15):
        x=-2*half*i/14
        for side in (-1,1):
            y=.19*side
            box(x,y,.13,.07,.08,1.38,silver)
            if i<14:
                for a,b in ((.26,1.27),(1.27,.26)):
                    beam(x,y*1.21,a,x-2*half/14,y*1.21,b,.044,steel)
        box(x,0,1.46,.11,.47,.074,silver)
        box(x,0,.075,.13,.52,.16,dark)
        box(x,0,1.53,.09,.27,.045,gold)
    yield 'west-fold',mesh('west-fold')
    reset()
    box(0,0,.08,.41,.61,1.54,dark)
    box(0,0,.16,.43,.63,1.08,silver)
    box(0,0,1.24,.43,.64,.27,smoke)
    for y in [-.333,.333]:box(0,y,1.32,.31,.02,.068,palette[22])
    yield 'west-drive',mesh('west-drive')
    reset()
    box(.4,0,.24,.79,.068,.6,glass)
    for h in [.24,.84]:box(.4,0,h,.805,.081,.045,silver)
    box(.4,0,.68,.78,.072,.088,palette[28])
    yield 'west-wing',mesh('west-wing')

def curved():
    for i in range(4):
        disk(0,0,i*3.66,9.2,3.71,glass)
        disk(0,0,i*3.66,9.62,.86,stone)
    for j in range(36):
        a=j*pi/18
        box(9.33*cos(a),9.33*sin(a),0,.28,.24,15.1,brick if j%3 else stone,a)
    disk(0,0,14.74,10.2,.78,stone)
    disk(0,0,15.51,9.54,.2,roof)
    disk(0,0,15.65,5.8,.45,glass)
    entrance(-9,5,13)

def wisdom(w,d):
    """East-gate teaching tower, matched to the university's campus photographs."""
    body=sunstone
    floor=3.35
    floors=10
    H=floor*floors
    main=41.2
    wing=(w-main)/2
    box(0,0,0,w,d,.54,cream)
    box(0,0,.54,main,d-1.2,H-.54,body)
    for side in (-1,1):
        u=side*(main+wing)/2
        box(u,0,.54,wing,d*.76,17.03,body)
        box(u,0,17.57,wing+.37,d*.76+.45,.34,stone)
        for j in range(5):
            for k in range(5):
                for sy in [-1,1]:
                    x=u+(k-2)*3.95
                    box(x,sy*(d*.38+.05),.94+floor*j,2.7,.21,2.18,dark)
                    box(x,sy*(d*.38+.17),1.03+floor*j,2.54,.092,2,glass)
                    box(x,sy*(d*.38+.24),1.03+floor*j,.079,.074,2,steel)
            for k in range(-3,4):box(side*(w*.5+.06),k*4,1.08+floor*j,.16,2.64,2.07,glass)
        # Shallow rounded strips on each side of the deep central grid.
        box(16.39*side,-18.55,.54,7.48,3.04,H-.44,body)
        for j in range(9):
            for k in range(5):
                a=(k-2)*.27
                box(side*16.4+3.74*sin(a),-17.17-3.67*cos(a),1.21+j*floor,1.03,.19,1.94,clear,-a)
        gx=side*20.47
        box(gx,-18.84,.58,1.66,4.12,H-.17,glass)
        for j in range(floors):box(gx,-20.97,.72+j*floor,1.69,.08,.09,steel)
        box(side*11.48,-19.98,.54,3.08,2.27,H+.7,body)
        box(side*12.78,-21.19,.54,.16,.25,H+.45,stone)
    for side in (-1,1):
        y=side*(d/2-.4)
        for j in range(1,floors-1):
            for k in range(-2,3):
                x=k*3.9
                box(x,y,j*floor+.78,3.82,.31,2.48,shadow)
                box(x,y+side*.16,j*floor+1.01,3.65,.1,2.13,glass if (k+j)%4 else clear)
                for dx in [-.94,0,.94]:box(x+dx,y+side*.26,j*floor+1,.052,.11,2.16,steel)
                box(x,y+side*.28,j*floor+2.55,3.75,.08,.09,steel)
            box(0,y+side*.27,j*floor+.48,20.24,.84,.38,stone)
        for i in range(6):box((i-2.5)*3.9,y+side*.36,3.89,.29,.89,26.69,body)
    box(0,-19.7,.56,19.94,.68,4.19,smoke)
    for k in range(-4,5):box(k*2.1,-20.1,.59,2.01,.09,3.31,glass)
    box(0,-20.62,4.02,20.12,3.44,.49,stone)
    # The higher lobby landing is reached from the plaza steps.
    box(0,-20.15,0,19.9,.43,1.52,cream)
    for x in [-7.4,-3.7,0,3.7,7.4]:box(x,-20.23,1.52,.12,.14,2.45,silver)
    box(0,-19.45,H-4.72,19.74,4.26,6.89,glass)
    for k in range(-6,7):box(k*1.61,-21.61,H-4.7,.076,.14,6.87,steel)
    for k in range(4):box(0,-21.63,H-4.68+2.25*k,19.75,.085,.07,steel)
    box(0,0,H,main+.39,d-1.06,.37,stone)
    box(0,-7.3,H+.36,24.4,28.1,1.97,body)
    box(0,-7.3,H+2.33,25.1,28.94,.34,stone)
    box(0,-7.3,H+2.68,21.41,23.3,.13,cream)


def wisdom_plaza():
    # Local -Y is the facade facing the east gate, just as in wisdom().
    p=site['wisdomPlaza']
    w,front,rear=p['width'],p['front'],p['rear']
    deck=p['tiers']*p['rise']
    for i in range(p['tiers']):
        inset=i*p['tread']
        length=front-inset-rear
        box(0,-rear-length/2,i*p['rise'],w-inset*2,length,p['rise'],cream)
        box(0,-front+inset+.055,(i+1)*p['rise'],w-inset*2,.098,.009,stone)
    # Fine joints between pale granite slabs; darker borders frame the open centre.
    for i in range(-21,22):box(i*1.2,-30.3,deck,.019,20.4,.005,roof)
    for i in range(1,26):box(0,-rear-i*.8,deck,52.4,.016,.005,roof)
    for x in [-21,-20.6,-8.6,8.6,20.6,21]:
        box(x,-30.25,deck+.006,.23 if abs(x)==21 else .12,20.3,.009,roof)
    for y in [24.2,35.65,40.15]:box(0,-y,deck+.006,42.2,.18,.009,roof)
    for side in [-1,1]:
        for y in p['beds']:
            x=p['bedX']*side
            box(x,-y,deck,3.1,6.5,.49,cream)
            box(x,-y,deck+.49,3.18,6.58,.1,stone)
            box(x,-y,deck+.59,2.62,6.02,.04,green)
    for i in range(p['doorSteps']):
        length=(p['doorSteps']-i)*p['doorTread']
        z=deck+i*p['doorRise']
        box(0,-rear-length/2,z,p['doorWidth'],length,p['doorRise'],cream)
        box(0,-rear-length+.045,z+p['doorRise'],p['doorWidth'],.08,.009,stone)
    for side in [-1,1]:
        for i in range(4):
            box(side*8.48,-rear-(i+.5)*.8,deck,1,.8,1.35-i*.26,roof)
            box(side*8.48,-rear-(i+.5)*.8,deck+1.35-i*.26,1.06,.8,.08,stone)
    y=-p['stone']
    box(0,y,deck,11.6,2.9,.14,roof)
    box(0,y,deck+.14,11.25,2.66,.45,cream)
    box(0,y,deck+.59,11.4,2.77,.085,stone)
    # Faceted pink stone: flat front for the inscription, broken natural ridge.
    outline=[(-5.3,.69),(5.33,.69),(5.12,1.85),(4.55,2.58),(3.36,2.66),(.82,2.9),(-1.8,2.67),(-3.97,2.76),(-4.9,2.05)]
    n=len(outline)
    pts=[(x*k,y+v,deck+.67+(z-.69)*k) for k,v in [(.935,-1.14),(1,-.49),(.97,.58),(.85,1.13)] for x,z in outline]
    sides=[(j*n+i,(j+1)*n+i,(j+1)*n+(i+1)%n,j*n+(i+1)%n) for j in range(3) for i in range(n)]
    solid(pts,[tuple(range(n)),tuple(reversed(range(3*n,4*n))),*sides],palette[25])


def gym(w,d):
    box(0,0,0,w,d,9.8,brick)
    for s in [-1,1]:
        box(0,s*d*.51,4.34,w,.68,5.29,glass)
        for j in range(-6,7): box(j*1.98,s*d*.54,0,.27,.51,10.2,cream)
    for i in range(20):
        a=(i-9.5)*.07
        box(0,16*sin(a),-2.1+16*cos(a),w+1,1.36,.5,steel)
        box(0,16*sin(a),8.8,w+.1,1.3,-10.9+16*cos(a),cream)
    entrance(-d/2,8.8,10)

for name,(w,d) in site['footprints'].items():
    reset()
    if name in site['survey']:
        barriers[name]=make_survey(name,palette,box,disk,solid,site)
    elif name in site['teaching']: teaching(name,site['teaching'][name])
    elif name=='midgate': middle_gate()
    elif name in site['bridges']:
        barriers[name]=make_bridge(site['bridges'][name],w,d,bridge_finish,cream,stone,box,disk,beam,solid)
    elif name=='round': curved()
    elif name=='wisdom': wisdom(w,d)
    elif name=='gym': gym(w,d)
    else: building(name,w,d)
    models[name]=mesh(name)
    obj(name,models[name])

moving=dict(west_moving_parts())
for name,data in moving.items(): obj(name,data)
for name in ('roadside-panel','roadside-pier'):
    reset()
    make_survey(name,palette,box,disk,solid,site)
    models[name]=mesh(name)
    obj(name,models[name])
barriers['roadside']=boundary
reset()
wisdom_plaza()
plaza=mesh('wisdom-plaza')
obj('wisdom-plaza',plaza)

(root/'src/barriers.json').write_text(json.dumps(barriers,separators=(',',':')),encoding='utf-8')
# Export each unique mesh once. The web client places linked instances by map coordinates.
bpy.ops.export_scene.gltf(filepath=str(root/'src/landmarks.glb'),export_format='GLB',
                          export_yup=True,export_cameras=False,export_lights=False,
                          export_tangents=False,export_animations=False)
for item in list(scene.objects): bpy.data.objects.remove(item,do_unlink=True)

def xy(x,y): return ((x-ox)*scale,(oz-y)*scale)
for kind,x,y,angle,label in site['buildings']:
    obj(label,models[kind],(*xy(x,y),0),angle)
    if kind=='gate':
        g=site['westGate']
        def leaf(label,part,u,rot=0):
            a,b=xy(x,y)
            obj(label,moving[part],(a+u*cos(radians(angle)),b-u*sin(radians(angle)),0),angle+rot)
        leaf('西门 · 伸缩门','west-fold',g['gateHalf'])
        leaf('西门 · 门机','west-drive',-g['gateHalf'])
        for side in (-1,1): leaf('西门 · 人行闸翼','west-wing',g['pedestrian']+side*.81,180 if side>0 else 0)
    if kind=='wisdom': obj('智慧大楼前广场',plaza,(*xy(x,y),0),angle)
for row in boundary['rows']:
    points=row['points']
    group=obj('临路围墙 · '+row['id'],None)
    for i,(x,z) in enumerate(points):
        if i:
            a,b=points[i-1]
            angle=math.degrees(math.atan2(z-b,x-a))
            part=obj('围墙 · 栏杆',models['roadside-panel'],((x+a)/2,-(z+b)/2,0),angle)
            part.scale.x=math.hypot(x-a,z-b)/boundary['bay']
            part.parent=group
        if (not i and row['skipFirst']) or (i==len(points)-1 and row['skipLast']): continue
        a,b=points[max(i-1,0)]
        c,d=points[min(i+1,len(points)-1)]
        obj('围墙 · 砖柱',models['roadside-pier'],(x,-z,0),math.degrees(math.atan2(d-b,c-a))).parent=group
reset()
box(0,0,-1,1050,650,.98,green)
roads=json.loads((root/'src/routes.json').read_text(encoding='utf-8'))
for index,(width,kind,points) in enumerate(roads):
    points=[(x,-z) for x,z in outer_road] if index==0 else [xy(*p) for p in points]
    for a,b in zip(points,points[1:]):
        x,y=a
        u,v=b
        box((x+u)/2,(y+v)/2,0,math.hypot(x-u,y-v)+1,width,.05,
            cream if kind=='path' else grey,math.atan2(v-y,u-x))
        disk(x,y,0,width/2,.051,grey if kind!='path' else cream)
obj('校园路网',mesh('校园路网'))
for i,(x,y,angle,s) in enumerate(site['fields']):
    reset()
    for r,h,m in [(18,.07,terracotta),(13.7,.13,green)]:
        box(0,0,h,2*r*s,38*s,.04,m)
        for j in [-1,1]: disk(0,j*19*s,h,r*s,.04,m,48)
    obj(['东门体育场','西门体育场'][i],mesh('运动场'),(*xy(x,y),0),-angle)
reset()
court_green=material('Court surround','43786b')
court_line=material('Court marking','e6e3d4')
palette.extend([court_green,court_line])
box(0,0,.079,26,14,.024,court_green)
box(0,0,.104,23,12,.024,terracotta)
box(0,0,.13,.11,12,.024,court_line)
for side in (-1,1):
    box(0,side*5.7,.13,22,.12,.024,court_line)
    box(side*11,0,.13,.11,11.5,.024,court_line)
    box(side*8.76,0,.132,4.3,4,.024,court_green)
    disk(side*11.7,0,0,.11,3.44,steel)
for cx,r in [(0,1.68),(-6.63,1.78),(6.63,1.78)]:
    for i in range(32):
        a=i*pi/16
        box(cx+r*cos(a),r*sin(a),.15,.095,r*pi/16+.01,.015,court_line,a)
court=mesh('篮球场')
for i,(x,y,angle) in enumerate(site['courts']):
    obj('篮球场 '+str(i+1),court,(*xy(x,y),0),-angle)
reset()
box(0,0,0,31,66,.12,cream)
for i,(radius,mat) in enumerate([(11.5,steel),(11.1,stone),(9.6,ochre),(8.45,stone),
                                 (6.85,steel),(6.47,stone),(3.3,cream),(2.85,stone)]):
    disk(0,0,.12+i*.004,radius,.004,mat,96)
for a,r in [(0,7.6),(pi/4,4.45)]:
    for i in range(4):
        t=a+i*pi/2
        box(r*cos(t),r*sin(t),.155,.54,2*r+.5,.01,steel,t)
obj('中心广场',mesh('中心广场'),(*xy(1147,227),0))
ref=bpy.data.images.load(str(root/'src/campus-map.jpg'))
ref.pack()
back=obj('校园导览图 · 顶视校对',None,(*xy(2369/2,1280/2),.19))
back.empty_display_type='IMAGE'
back.data=ref
back.empty_display_size=2369*scale
back.color[3]=.6
back.use_empty_image_alpha=True
back.hide_set(True)
back.hide_render=True
sun=bpy.data.lights.new('日光','SUN')
sun.energy=2.45
sun.angle=.12
obj('日光',sun).rotation_euler=(.53,-.66,-.45)
scene.world=bpy.data.worlds.new('晴空')
scene.world.color=(.45,.52,.64)
cam=bpy.data.cameras.new('Campus')
scene.camera=obj('鸟瞰',cam,(0,-560,720))
scene.camera.rotation_euler.x=math.atan2(560,720)
cam.lens=32
cam.clip_end=3500
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            v=area.spaces.active
            v.clip_end=5000
            v.region_3d.view_distance=850
            v.region_3d.view_rotation=(.95,.31,0,0)
            v.shading.color_type='MATERIAL'
            v.shading.show_cavity=True
            v.overlay.show_overlays=False
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'blender/HBPU-campus.blend'),compress=True)
