"""Footbridges. Use map-local (across, along, height) until writing Blender vertices."""
from math import sin, cos, pi, hypot, ceil


def make(cfg, span, width, finishes, concrete, trim, box, disk, beam, solid):
    white, red, blue, *fins = finishes
    high, end, half = cfg['rise'], span/2, width/2
    curved = 'bend' in cfg
    panels, rails, piers = [], [], []
    xyz = lambda p: (p[0], -p[1], p[2])

    def bar(a, b, size, color=white):
        beam(*xyz(a), *xyz(b), size, color)

    def rail(p, q):
        x, v, h = p
        y, w, k = q
        rails.append([*p, *q])
        for level, size in ((.09,.105),(.72,.045),(1.19,.075)):
            bar((x,v,h+level),(y,w,k+level),size)
        n = ceil(hypot(y-x,w-v)/.245)
        for i in range(n):
            t = i/n
            box(x+(y-x)*t,-v-(w-v)*t,h+(k-h)*t,.043,.043,1.19,white)
        box(y,-w,k,.064,.064,1.19,white)

    def slab(a, b, c, d, color, thick=.46):
        # Surface triangles are shared with the walk mesh, including the hairpins.
        quad = [a,b,c,d]
        if (b[0]-a[0])*(d[1]-a[1]) > (b[1]-a[1])*(d[0]-a[0]):
            quad.reverse()
        panels.append([round(n,5) for p in quad for n in p])
        top = [xyz(p) for p in quad]
        base = [(x,y,h-thick) for x,y,h in top]
        solid(top,[(0,1,2,3)],color)
        solid(top+base,[(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],concrete)

    def support(x, v, height):
        piers.append([x,v,.73,height])
        disk(x,-v,0,.72,height-.44,trim,20)
        disk(x,-v,0,.86,.24,concrete,20)
        for s in (-1,1):
            bar((x,v,height-2.55),(x,v+s*1.85,height-.51),.68,trim)
        box(x,-v,height-.8,1.25,4.4,.34,trim)

    # A shallow S with two coloured lanes. The fins rise from the median,
    # curling towards each lane in opposite directions, as seen from the bike.
    def deck(x, v):
        return (x,v+cfg.get('bend',0)*sin(pi*x/end)**3,high)

    n = 72 if curved else 1
    for i in range(n):
        x, y = -end+i*span/n, -end+(i+1)*span/n
        strips = [(-half,0,blue),(0,half,red)] if curved else [(-half,half,trim)]
        for v, w, color in strips:
            slab(deck(x,v),deck(y,v),deck(y,w),deck(x,w),color,.69)
        for sign in (-1,1):
            v = sign*(half-.065)
            rail(deck(x,v),deck(y,v))
            bar(deck(x,v)[:2]+(high-.17,),deck(y,v)[:2]+(high-.17,),.21)
        if curved and 3 <= abs(x) <= end-2:
            sign = 1 if x>0 else -1
            mat = fins[[4,0,1,2,3,2,1,0][int((x+end)*8/span)]]
            u,v,h = deck(x,0)
            box(u,-v,h,.096,.1,2.18,mat)
            prev = (u,v,h+2.18)
            for j in range(1,10):
                t = j*pi/18
                point = (u,v+sign*1.36*(1-cos(t)),h+2.18+1.43*sin(t))
                bar(prev,point,.096,mat)
                prev = point
    if curved:
        for side in (-1,1):
            for i in range(5,32):
                rail(deck(side*i*span/n,0),deck(side*(i+1)*span/n,0))

    def stairs(x, direction, r):
        # Run along the road from the edge of the upper landing. The deck and
        # the first tread meet along a single edge, without overlapping slabs.
        run, count = cfg['stairRun'], cfg['steps']
        for i in range(count):
            a = direction*(half+run*i/count)
            b = direction*(half+run*(i+1)/count)
            h = high*(1-i/count)
            slab((x-r,a,h),(x+r,a,h),(x+r,b,h),(x-r,b,h),
                 blue if curved else trim,.37)
            box(x,-b+direction*.043,h-.012,2*r-.09,.063,.013,white if curved else concrete)
        for s in (-1,1):
            u = x+s*(r-.065)
            rail((u,direction*half,high),(u,direction*(half+run),0))
            u = x+s*(r-.24)
            bar((u,direction*half,high-.42),(u,direction*(half+run),-.42),.43,concrete)
        disk(x,-direction*(half+run*.5),0,.51,high/2-.21,trim,16)
        piers.append([x,direction*(half+run*.5),.51,high/2])

    def slope(rows, color):
        for (a,b),(d,c) in zip(rows,rows[1:]):
            slab(a,b,c,d,color)
            rail(a,d)
            rail(b,c)

    def hairpin(sign, x, radius):
        turn, out, back = cfg['turnRadius'], cfg['rampOut'], cfg['rampBack']
        run = out+pi*turn+back
        def section(t, dist):
            h = high*(1-dist/run)
            return [(x+sign*(turn-(turn+edge)*cos(t)),
                     sign*(half+out+(turn+edge)*sin(t)),h) for edge in (-radius,radius)]
        rows = [[(x-sign*r,sign*half,high) for r in (-radius,radius)]]
        rows.extend(section(i*pi/24,out+i*pi*turn/24) for i in range(25))
        rows.append([(x+sign*(2*turn+r),sign*(half+out-back),0) for r in (-radius,radius)])
        slope(rows,red)
        for u,v,dist in [(0,half+out,out),(2*turn,half+out,out+pi*turn),
                         (2*turn,half+out-14,out+pi*turn+14)]:
            h = high*(1-dist/run)
            disk(x+sign*u,-sign*v,0,.49,h-.44,trim,16)
            piers.append([x+sign*u,sign*v,.49,h])

    for side in (-1,1):
        if not curved and side < 0:
            # A single straight slope to Yucheng, with no break at the deck.
            length = cfg['rampRun']
            slope([[(u,v,h) for v in (-half,half)]
                   for u,h in [(-end,high),(-end-length,0)]],trim)
            support(-end+1,0,high)
            support(-end-length*.45,0,high*.55)
            continue
        x = side*(end+half)
        outer = side*(end+width)
        support(x,0,high)
        slab((x-half,-half,high),(x+half,-half,high),
             (x+half,half,high),(x-half,half,high),blue if curved else trim,.69)
        rail((outer,-half,high),(outer,half,high))
        for direction in (-1,1):
            ramp = curved and direction==side
            radius = (1.74 if ramp else 2.1) if curved else half
            if radius < half:
                for s in (-1,1):
                    v = direction*half
                    rail((x+s*(radius-.05),v,high),(x+s*half,v,high))
            if ramp:
                hairpin(side,x,radius)
            else:
                stairs(x,direction,radius)
    return dict(panels=panels,rails=[[round(n,5) for n in r] for r in rails],piers=piers)
