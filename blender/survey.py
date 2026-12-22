"""Photo-based campus masses. Local x runs right, v runs down the site map.
Each ground-bearing volume records its own walk barrier, in the same coordinates.
"""
from math import sin, cos, pi, atan2, hypot


def make(kind, palette, box, disk, solid, site):
    mats = {m.name:m for m in palette}
    brick, white, ivory, glass, dark, smoke, steel, cap, grey, red, blue, sand, gold = [mats[n] for n in (
        'Campus brick','Ivory render','Limestone','Curtain glass','Basalt','Smoked glass',
        'Aluminium','Flat roof','Concrete','Vermilion','Azure roof','Sand render','Brass')]
    parts=[]
    def rect(x,v,z,w,d,h,mat,angle=0):
        box(x,-v,z,w,d,h,mat,-angle)
    def mass(x,v,w,d,h,m,angle=0):
        rect(x,v,0,w,d,h,m,angle)
        parts.append([x,v,w,d,h,angle])
    def col(x,v,r,h,m=white):
        disk(x,-v,0,r,h,m,12)
        parts.append([x,v,2*r,2*r,h,0])
    def bar(a,b,z,width,h,m):
        x,y=a; u,t=b
        rect((x+u)/2,(y+t)/2,z,hypot(u-x,t-y)+.015,width,h,m,atan2(t-y,u-x))
    def lattice(x,v,w,d,h,rows=6,depth=2):
        for s in (-1,1):
            rect(x,v+s*d/2,h+depth,w+.32,.28,.22,white)
        for i in range(rows+1):
            u=x+w*(i/rows-.5)
            rect(u,v,h+depth,.21,d+.48,.24,white)
            for s in (-1,1): rect(u,v+s*d/2,h,.2,.23,depth,white)
    def canopy(x,v,w,d,z,rise,m):
        # Continuous bowed metal roof, with ribs at the eaves.
        n=16
        for i in range(n):
            def yz(j):
                a=(2*j/n-1)
                return -v-a*d/2,z+rise*(1-a*a)
            y1,z1=yz(i);y2,z2=yz(i+1)
            points=[(u,y,h) for u in (x-w/2,x+w/2) for y,h in ((y1,z1),(y2,z2),(y2,z2+.18),(y1,z1+.18))]
            solid(points,[(0,1,2,3),(7,6,5,4),(4,5,1,0),(5,6,2,1),(6,7,3,2),(7,4,0,3)],m)
        for s in (-1,1): rect(x,v+s*d/2,z-.08,w+.13,.19,.28,steel)
    def facade(x,v,width,levels,side,style,step,base=0):
        # side 0 faces the plaza (+v); the other faces follow clockwise.
        a=side*pi/2; c=cos(a);s=sin(a)
        def put(u,out,z,w,d,h,m): rect(x+u*c-out*s,v+u*s+out*c,z,w,d,h,m,a)
        count=max(2,round(width/(4.2 if style=='grid' else 3.25)))
        bay=(width-.6)/count
        if style=='curtain':
            put(0,.075,base+.13,width-.18,.16,levels*step-.25,glass)
            for i in range(count*2+1): put((i-count)*bay/2,.19,base+.09,.072,.09,levels*step,steel)
            for j in range(levels):
                put(0,.18,base+j*step+.1,width,.12,.18,dark)
                put(0,.19,base+(j+.73)*step,width,.07,.062,steel)
            return
        if style=='grid':
            for k in range(count+1): put((k-count/2)*bay,.21,base,.38,.53,step*levels+.2,ivory)
        for j in range(levels):
            z=base+j*step
            if style=='grid':
                put(0,.04,z+.06,width-.55,.15,step-.15,brick)
                put(0,.26,z+step-.12,width,.58,.26,ivory)
            elif style=='gallery':
                put(0,.47,z,width,1.06,.19,white)
                put(0,.96,z+.16,width,.09,.57,ivory)
                put(0,.98,z+1.03,width,.055,.08,dark)
            elif style=='ribbon': put(0,.06,z+step-.38,width,.2,.13,white)
            elif style=='brick': put(0,.045,z+.24,width,.13,.1,ivory)
            for i in range(count):
                u=(i+.5-count/2)*bay
                ww=bay*({'ribbon':.92,'grid':.77,'gallery':.72,'brick':.65,'plain':.58}[style])
                wh=step*(.48 if style=='ribbon' else .57)
                front=.19 if style=='grid' else .1
                sill=z+step*.265
                put(u,front-.04,sill-.055,ww+.15,.14,wh+.14,dark)
                put(u,front+.044,sill,ww,.04,wh,smoke if (j*5+i*3+side)%7==0 else glass)
                put(u,front+.093,sill,.055,.065,wh,steel)
                if style in ('grid','brick','ribbon'): put(u,front+.097,sill+wh*.73,ww,.064,.054,dark)
                if style=='brick': put(u,.14,sill-.11,ww+.26,.32,.11,grey)
                if style=='gallery' and i%2==0: put(u-bay*.42,.93,z,.14,.17,step,white)
    def wing(x,v,w,d,n,mat,style='brick',sides=(0,2),step=3.45,top=cap):
        h=step*n
        mass(x,v,w,d,h,mat)
        rect(x,v,0,w+.13,d+.13,.37,dark)
        rect(x,v,h,w+.22,d+.22,.16,top)
        for s in (-1,1):
            rect(x,v+s*(d/2-.04),h,w+.24,.2,.5,ivory)
            rect(x+s*(w/2-.04),v,h,.2,d,.5,ivory)
        for i in sides:
            u,t,span=[(x,v+d/2,w),(x-w/2,v,d),(x,v-d/2,w),(x+w/2,v,d)][i]
            facade(u,t,span,n,i,style,step)
        return h
    def core(x,v,w,d,h,mat=white):
        mass(x,v,w,d,h,mat)
        rect(x,v,h,w+.38,d+.38,.23,grey)
        for s in [-1,1]:
            rect(x,v+s*(d/2+.05),.8,w*.34,.14,h-1.75,smoke)
            for j in range(1,round(h/3.45)): rect(x,v+s*(d/2+.16),j*3.45,w*.36,.13,.09,steel)
    def lobby(x,v,w,sgn=1):
        rect(x,v+sgn*.2,.12,w,.48,3.12,smoke)
        for i in range(6): rect(x+w*((i+.5)/6-.5),v+sgn*.48,.16,w/6-.09,.09,2.83,glass)
        rect(x,v+sgn*1.35,3.24,w+1.1,2.96,.22,ivory)
        rect(x,v+sgn*1.35,3.46,w+1.18,3.02,.08,steel)
        for k in range(3): rect(x,v+sgn*(1.84-.48*k),.02,w+1.35-k*.21,.62,.06+.065*k,grey)
        for s in (-1,1): col(x+s*(w/2+.28),v+sgn*2.43,.12,3.25,steel)
    def bow(x,v,w,bulge,n,m=ivory):
        # Segmented projecting glass bay, set between solid horizontal bands.
        def pt(i):
            t=i/14
            return x+w*(t-.5),v+.18+bulge*4*t*(1-t)
        for i in range(14):
            a,b=pt(i),pt(i+1)
            bar(a,b,0,.36,n*3.45,smoke)
            rect(*a,0,.068,.44,n*3.45,steel)
            for j in range(n): bar(a,b,j*3.45,.58,1.04,m)
            bar(a,b,n*3.45-.24,.66,.62,m)
        for i in range(4):
            u,z=pt(i*3.5+1.75)
            parts.append([u,(z+v)/2,w/4,z-v+.48,n*3.45,0])
    def link(x,v,w,d,z,h,frame):
        rect(x,v,z+.12,w,d,h-.24,glass)
        for k in (0,h-.22):rect(x,v,z+k,w+.19,d+.15,.25,frame)
        for s in [-1,1]:
            for i in range(round(d/1.36)+1):
                rect(x+s*w/2,v+d*(i/round(d/1.36)-.5),z,.14,.11,h,frame)
            rect(x+s*w/2,v,z+h*.69,.14,d,.084,frame)
    # The existing gate and the repeated roadside bays share one profile.
    def pier(u,p,angle):
        rect(u,p,0,.45,.45,2.12,brick,angle)
        rect(u,p,2.12,.53,.53,.1,ivory,angle)
        rect(u,p,2.22,.4,.4,.06,grey,angle)
    def wall(a,b,posts=True):
        x,v=a;dx=b[0]-x;dv=b[1]-v
        length=hypot(dx,dv);angle=atan2(dv,dx)
        bays=max(1,round(length/site['roadside']['bay']))
        def at(t):return x+t*dx,v+t*dv
        bar(a,b,0,.37,.13,dark)
        bar(a,b,.13,.31,.8,brick)
        bar(a,b,.93,.39,.095,ivory)
        for z in [1.14,1.96]:bar(a,b,z,.072,.066,mats['Ironwork'])
        if posts:
            for i in range(bays+1): pier(*at(i/bays),angle)
        count=max(3,round((length/bays-.48)/.165))
        for k in range(bays):
            for j in range(count):
                t=(k+(.26+(j+.5)/count*(length/bays-.52))/(length/bays))/bays
                u,p=at(t)
                rect(u,p,1.02,.035,.036,1.08,mats['Ironwork'],angle)
                # Pyramidal spearheads above the upper rail.
                points=[(u+i,-p+j,2.10) for i,j in [(-.051,-.051),(.051,-.051),(.051,.051),(-.051,.051)]]
                solid(points+[(u,-p,2.28)],[(3,2,1,0),(0,1,4),(1,2,4),(2,3,4),(3,0,4)],mats['Ironwork'])
        parts.append([*at(.5),length,.45,2.28,angle])

    if kind=='roadside-panel':
        half=site['roadside']['bay']/2
        wall((-half,0),(half,0),False)
    elif kind=='roadside-pier':
        pier(0,0,0)
    elif kind=='innovation':
        # 58–68 s and campus gallery 34173. Front points toward the west road.
        wing(0,-10,44,10,8,sand,'grid',(0,2),3.48,ivory)
        wing(16,5,12,20,8,sand,'grid',(1,3),3.48,ivory)
        core(-20,-9.8,4.8,10.7,28.6,sand)
        for u in range(-16,16,4):
            rect(u,-10,28.02,3.12,4.85,.12,cap)
            for s in [-1,1]: rect(u+s*1.65,-10,28.03,.25,6.83,.61,white)
        for z in [-2,2,6,10]: rect(16,z,28,6.5,2.72,.26,grey)
        # Red external stair cage with alternating flights, louvres and a glass slit.
        mass(13.8,15.43,9.65,2.42,29.2,red)
        rect(13.2,16.68,.21,7.31,.14,28.5,smoke)
        rect(17.94,16.71,.18,1.42,.12,28.8,glass)
        for j in range(8):
            z=j*3.56
            rect(13.16,16.87,z+.14,7.75,.26,.22,red)
            for i in range(14): rect(10.02+i*.46,16.84,z+.24+i*.225,.54,.15,.21,grey)
            for k in range(1,10):rect(13.2,17.02,z+.355*k,7.42,.19,.095,red)
        for i in range(5):rect(9.46+i*1.88,16.98,0,.14,.25,29,red)
        mass(-11.35,7.85,21.3,14.3,14.15,sand)
        facade(-11.35,15,21.3,2,0,'curtain',3.76)
        facade(-22,7.85,14.3,2,1,'curtain',3.76)
        rect(-14.14,15.11,10,15.62,.21,1.23,smoke)
        rect(-4.44,15.34,2.31,7.6,.62,6.39,red)
        rect(-4.44,15.69,2.65,6.93,.13,5.7,smoke)
        for k in range(21):rect(-4.44,15.82,2.74+k*.27,6.93,.15,.093,red)
        rect(-11.35,7.85,14.16,21.5,14.5,.35,ivory)
        rect(-11.35,7.85,14.53,13,6,.15,grey)
        for k in [7.08,10.47]: rect(4.65,11.72,k,10.95,4.56,.79,red)
        rect(4.65,11.72,7.84,10.95,3.68,2.74,glass)
        for i in range(9): rect(i*1.2,13.58,7.84,.07,.11,2.69,steel)
        for i in range(4):rect(0,19.5-i*.46,.02,43.6-i*.32,.53,.03+i*.066,grey)
        for u in [-19,-11,14]:
            rect(u,18,.05,6.7,1.22,.37,ivory)
            rect(u,18,.42,6.5,1.06,.45,mats['Lawn'])
    elif kind=='library':
        # The clock-like ventilation tower and stepped glass corners identify T1.
        wing(0,-3.8,30,11.4,5,brick,'brick',(0,1,2,3))
        wing(-10,4.85,10,5.9,5,brick,'ribbon',(0,1,3))
        core(-11.9,7.42,5.55,5.1,21.28,brick)
        rect(-11.9,10.05,.13,5.56,.22,21,brick)
        for z in (5.12,13.04,17.67,20.97):rect(-11.9,7.42,z,5.74,5.45,.16,ivory)
        for i in range(5):rect(-14.04+i*1.06,10.2,18.25,.58,.13,2.16,smoke)
        rect(-11.9,7.42,21.5,6.95,6.43,.36,ivory)
        wing(8.42,4.84,11,5.86,5,brick,'brick',(0,3))
        core(3.47,6.19,2.85,4.66,18.94,smoke)
        facade(8.49,7.81,8.6,4,0,'curtain',3.55)
        lattice(3.47,6.19,2.7,3.9,19.1,2,1.1)
        lobby(-1.25,1.93,5.45)
        # Centres have identical x and are 32.30 m apart, gap 12.1 m.
        link(8.4,16.1,3.38,16.86,4.58,3.05,sand)
        for v in (10.17,21.65):
            for x in (6.82,9.98):col(x,v,.16,7.64,sand)
    elif kind=='reading':
        wing(0,1,28,15,4,brick,'brick',(0,1,2,3))
        wing(7.6,-8.18,10.6,3.36,4,brick,'ribbon',(2,3))
        for i in range(3):
            z=3.45*(i+1)
            rect(-7.88,9.08,z,12.56,1.49,.29,white)
            for k in [0,.36,.76]:rect(-7.88,9.76,z+k+.31,12.51,.08,.061,steel)
            for k in range(6):rect(-13.89+2.39*k,9.76,z+.29,.063,.09,1.03,steel)
        core(10.28,6.14,4.57,7.1,15.37,brick)
        lobby(3,8.5,6.1)
        for i in range(5):
            rect(-9+i*3.1,1,13.98,2.52,4,.87,grey)
            for s in (-1,1):disk(-9+i*3.1,-1+s,14.85,.82,.08,dark,12)
    elif kind=='artcourt':
        # The field-facing colonnade curves between a glazed stair and the studio block.
        wing(0,-7,32,7.5,4,brick,'brick',(0,2))
        wing(-11,-.32,10,6,4,brick,'ribbon',(0,1,3))
        wing(11,1,9.8,8.5,5,brick,'brick',(0,1,3))
        canopy(-7,-7,17.8,8.1,14.22,1.35,steel)
        lattice(11,1,9.5,8.28,17.67,5,2.33)
        core(-14,5.08,4.24,5.58,16.1,smoke)
        facade(-14,7.93,4.2,4,0,'curtain',3.91)
        def pt(k):
            t=k/20
            return -13+26*t,5.24+5.04*(1-(t*2-1)**2)
        for k in range(20):
            a,b=pt(k),pt(k+1)
            for z,h,depth,mat in [(3.94,.31,3.07,white),(4.22,2.46,2.66,brick),(4.84,1.46,2.89,glass),(6.68,.34,3.06,white),(7.72,.11,3.03,steel)]:
                bar(a,b,z,depth,h,mat)
            if k%2==0 and k!=10:
                col(a[0],a[1]+1.52,.18,8.17)
                col(a[0],a[1]-1.29,.145,4.09)
            bar(a,b,7.13,.09,.08,steel)
            rect(a[0],a[1]+1.31,4.78,.078,.27,1.61,steel)
        # Keep a clear central bay under the colonnade.
        col(13,6.76,.18,8.17)
        lobby(0,-3.25,6.2)
    elif kind=='eastgate':
        # Viewed from outside: open lanes, a compact guard booth and a freestanding name wall.
        mass(0,0,2.5,4.8,3.05,dark)
        for side in (-1,1):
            rect(0,side*2.41,.96,2.34,.08,1.81,smoke)
            rect(side*1.25,0,.93,.07,4.58,1.88,glass)
            for v in (-2.32,-.78,.78,2.32):rect(side*1.29,v,0,.085,.09,3.02,steel)
        rect(0,0,3,3.35,5.41,.22,steel)
        rect(0,-.62,3.22,1.06,.68,.79,ivory)
        for side in (-1,1):
            rect(side*3.89,0,.01,4.21,8.31,.08,grey)
            mass(side*1.69,1.97,.4,.51,1.13,mats['Terracotta'])
            rect(side*1.69,1.97,1.06,.12,.12,2.74,white)
            for j in range(4):rect(side*1.69,1.97,1.1+j*.72,.135,.14,.29,red)
            for v in (-3,0,3):col(side*6.18,v,.09,1.1,steel)
            for h in (.21,.99):rect(side*6.18,0,h,.066,6.12,.064,steel)
            for j in range(24):rect(side*6.18,-2.88+j*.25,.2,.032,.04,.82,white)
        mass(12.6,.44,11.72,1.26,2.64,grey)
        rect(12.6,1.1,.1,11.81,.22,2.52,steel)
        for i in range(7):rect(6.78+i*1.94,1.22,.13,.023,.026,2.41,dark)
        rect(12.6,1.7,0,12,1,.43,dark)
        for j in range(23):rect(7.03+j*.5,1.72,.41,.52,.84,.3+.04*(j%4),mats['Lawn'])
        for side in (-1,1):
            for v in (-3.57,-1.2,1.2,3.57):col(-10.1+side*2.7,v,.08,3.1,steel)
        for i in range(14):
            a=(i-6.5)*.15
            rect(-10.1+3.16*sin(a),0,1.48+3.16*cos(a),.53,7.8,.1,blue)
        for v in (-3.57,-1.2,1.2,3.57):rect(-10.1,v,3.14,5.48,.1,.11,steel)
        mass(-15.6,-.83,4.88,6.4,3.51,white)
        rect(-15.6,-.83,3.5,5.31,6.83,.26,ivory)
        facade(-15.6,2.38,4.8,1,0,'plain',3.48)
    elif kind=='fountain':
        # Five lobes around the centre, as seen from above at 00:26.
        disk(0,0,.01,9.23,.09,grey,96)
        disk(0,0,.1,8.95,.045,ivory,96)
        for j in range(5):
            a=2*pi*j/5+.32
            x,v=5.34*cos(a),5.34*sin(a)
            disk(x,-v,.15,2.78,.44,dark,44)
            disk(x,-v,.59,2.85,.11,grey,44)
            disk(x,-v,.7,2.61,.055,mats['Lawn'],44)
            for k in range(13):
                b=2*pi*k/13
                disk(x+1.84*cos(b),-v+1.84*sin(b),.71,.64,.36+.05*(k%3),mats['Lawn'] if k%3==0 else mats['Wood'],10)
        for r,z,h,mat in [(3.23,.15,.65,dark),(3.45,.8,.22,grey),(3.19,1.02,.05,glass),(1.15,1.07,.47,dark),(2.28,1.54,.28,grey),(2.13,1.82,.042,glass)]:
            disk(0,0,z,r,h,mat,64)
    elif kind=='meiyuan':
        # Facing the pedestrian bridge across the west dormitory plaza.
        wing(0,-1.95,28,14.9,4,ivory,'plain',(1,2,3),3.44,grey)
        mass(0,6.55,16.2,2.25,13.74,white)
        facade(0,7.69,16,4,0,'curtain',3.4)
        for j in range(4):
            rect(0,7.92,j*3.4+.17,16.32,.38,.42,ivory)
            rect(0,7.93,j*3.4+2.71,16.32,.4,.59,[blue,brick,grey,ivory][j])
        for side in (-1,1):
            x=10.68*side
            core(x,5.85,5.16,5.44,14.3,ivory)
            rect(x-side*1.23,8.68,.24,2.52,.14,13.66,smoke)
            for j in range(4):
                rect(x+side*1.25,8.66,.76+j*3.4,1.96,.14,2.01,glass)
                rect(x+side*1.25,8.74,.6+j*3.4,2.21,.3,.17,white)
            for k in range(9):
                a=k*pi/18
                u=x+side*(1.64+1.95*sin(a));v=6.36+1.95*cos(a)
                rect(u,v,0,.45,.52,13.87,white,-side*a)
                for j in range(4):rect(u+side*.26*sin(a),v+.26*cos(a),j*3.4+.72,.35,.08,1.96,glass,-side*a)
            rect(x,5.87,14.48,4.48,4.8,.36,grey)
            for k in range(4):rect(x,5.82,14.83+.43*k,4.32-k*.99,4.76-k*1.03,.44,glass)
        # Narrow shop fronts, different awnings, and framed transoms facing the plaza.
        for j in range(6):rect(-8+3.2*j,7.98,0,.14,.25,13.74,white)
        for j in range(5):
            u=-6.4+3.2*j
            for k in range(3):
                rect(u,8.04,3.4*k+2.61,3.06,.14,.65,[blue,brick,smoke,ivory,brick][(j+k)%5])
                for r in (-1,0,1):rect(u+r*.83,8.02,3.4*k+.31,.067,.07,2.21,steel)
            if j in (0,4):rect(u,8.67,2.48,3.11,1.62,.18,blue if j==0 else dark)
        for side in (-1,1):
            for z in (3.22,6.64,10.04,13.32):rect(side*10.65,8.82,z,5.22,.31,.19,ivory)
        rect(0,8.41,13.1,15.7,.47,1.47,ivory)
        lobby(-.45,7.77,7.61)
        rect(-.45,9.34,3.57,9.31,3.13,.26,blue)
        for j in range(6):rect(-9+3.54*j,-4.79,13.96,1.76,1.56,.78,grey)
    elif kind=='yingyuan':
        # Low pink wings, a broad glazed entrance and an arched centre parapet.
        pink=mats['Peach plaster']
        wing(0,-1.9,31.6,13.8,2,pink,'plain',(1,2,3),3.64,grey)
        for side in (-1,1):
            facade(11.56*side,5.02,8.38,2,0,'plain',3.64)
            rect(11.56*side,-1.9,7.51,8.76,14.26,.41,glass)
        mass(0,5.78,14.64,4.04,9.18,pink)
        for z in (.26,7.9,8.81,9.1):rect(0,7.9,z,14.9,.23,.14,grey)
        for j in range(-18,19):
            x=j*.083
            h=max(0,1.56**2-x*x)**.5
            rect(x,7.59,9.11,.087,.49,h,pink)
        for i in range(30):
            a=pi*(i+.5)/30
            u,v=1.57*cos(a),9.11+1.57*sin(a)
            rect(u,7.82,v,.17,.23,.15,grey)
        for j in range(-7,8):rect(j*.98,7.81,4.47,.013,.015,3.4,grey)
        for j in range(6):rect(0,7.817,4.8+j*.56,14.58,.016,.012,grey)
        rect(0,7.87,6.36,7.04,.17,2.02,mats['Maroon'])
        rect(0,7.94,.05,6.56,.35,4.08,smoke)
        for i in range(-3,4):rect(i*1.05,8.14,.06,.085,.1,4.03,steel)
        rect(0,8.15,2.76,6.61,.16,.11,steel)
        rect(0,8.81,4.11,14.2,2.54,.68,steel)
        rect(0,10.11,4.61,14.3,.12,.14,blue)
        for j in range(3):rect(0,8.61-j*.29,.007,8.12-j*.27,1.29,.11+.09*j,grey)
    elif kind=='auditorium':
        # The pale folded block behind T2 at 00:23.6 has a dark window grid and a recessed court.
        def strip(x,v,w,a=0):
            def face(u,o,z,b,t,h,m):
                rect(x+u*cos(a)-o*sin(a),v+u*sin(a)+o*cos(a),z,b,t,h,m,a)
            bays=max(2,round(w/3.6))
            for j in range(5):
                z=j*3.45
                face(0,.07,z+.61,w,.17,2.1,smoke)
                face(0,.18,z+2.7,w,.17,.14,dark)
                for k in range(bays):
                    u=(k+.5-bays/2)*w/bays
                    face(u,.18,z+.76,w/bays-.15,.1,1.78,glass)
                    for l in [-1,0,1]:face(u+l*w/bays/4,.25,z+.78,.052,.06,1.78,steel)
                    face(u,.26,z+2.04,w/bays-.12,.06,.08,dark)
                face(0,.15,z+.52,w,.37,.16,white)
            for j in range(0,bays+1,2):face((j/bays-.5)*w,.27,.12,.28,.44,17.42,dark)
        wing(0,-4.8,19,9,5,ivory,'ribbon',(),top=grey)
        strip(0,-9.3,18.9,pi)
        strip(0,-.3,17.1)
        for side in (-1,1):
            a=side*.36
            def point(u,v):return side*16.1+u*cos(a)-v*sin(a),-2+u*sin(a)+v*cos(a)
            mass(*point(0,0),16,9,17.25,white,a)
            rect(*point(0,0),17.25,16.34,9.41,.29,grey,a)
            for v in [-4.5,4.5]:
                rect(*point(0,v),17.52,16,.19,.48,ivory,a)
                strip(*point(0,v),15.5,a+(pi if v<0 else 0))
            strip(*point(side*8,0),8.41,a-side*pi/2)
            core(side*21.96,4.62,4.29,9.91,17.95,ivory)
            for j in range(5):
                rect(side*24.14,4.42,j*3.45+.74,.16,2.01,1.88,smoke)
                rect(side*21.96,9.67,j*3.45+.77,2.3,.15,1.84,glass)
            for i in range(4):rect(side*(4.7+2.7*i),-4.65,17.57,1.76,2.1,.14,grey)
        for j in range(1,6):
            rect(0,1.65,3.45*j,13.9,4,.25,ivory)
            if j<5:
                rect(0,3.6,3.45*j+.25,13.8,.22,.57,white)
                rect(0,3.6,3.45*j+1.21,13.8,.09,.09,dark)
        for x in (-6.75,6.75):col(x,3.47,.23,17.53,dark)
        rect(0,1.72,17.51,13.9,4.24,.16,grey)
        lobby(0,-.29,7.63)
        rect(0,1.93,3.35,9.3,4.11,.24,grey)
    elif kind=='studios':
        wing(0,-7,28,6,4,brick,'gallery',(0,2))
        for s in (-1,1):
            wing(s*10.52,1.7,6.96,11.5,4,brick,'brick',(1,3))
            core(s*10.54,8.37,6.9,2.18,14.72,ivory)
            for i in range(5):rect(s*10.52,7.31,2.42+i*2.32,6.97,1.9,.14,steel)
        bow(0,-4,13.85,1.74,4)
        for i in range(8):rect(0,-1.76,11.4+i*.23,8.6,.17,.1,steel)
        lattice(0,-7,27,5.96,14.16,10,1.3)
    elif kind=='administration':
        # U plan with a cut-out entrance and a white crown, seen from the east.
        wing(0,-6.9,30,8.6,5,brick,'ribbon',(0,2))
        for s in (-1,1):
            wing(s*11.1,3.63,7.8,12.46,5,brick,'brick',(1,3))
            core(s*14.11,8.38,1.93,5.66,18.71)
            facade(s*10.2,9.87,5.6,5,0,'ribbon',3.45)
        rect(0,8.91,4.07,14.76,2.14,12.94,white)
        facade(0,10.01,12.5,3,0,'curtain',3.2,5.27)
        for k in range(8):rect(0,10.23,6.3+k*.97,12.56,.19,.11,steel)
        lattice(0,9.05,29.6,3.44,17.05,11,2.09)
        lobby(0,-2.6,7)
    elif kind=='economics':
        wing(0,-6.2,28,7.64,5,brick,'brick',(0,2))
        for s in (-1,1):
            wing(s*10.58,3.47,6.84,11.72,5,brick,'gallery',(1,3))
            # Parallel blue vaulted roofs cover the two teaching wings.
            for i in range(13):
                u=i/6-1
                rect(s*10.58+u*3.48,1,17.65+1.12*(1-u*u),.63,17.58,.17,blue)
            core(s*10.6,9.68,6.63,1.58,18.18,smoke)
        rect(0,8.68,4.17,15.17,2.32,7.12,ivory)
        facade(0,9.86,14.76,2,0,'curtain',3.23,4.47)
        for i in range(-3,4):col(i*2.28,10.28,.18,13.34)
        lattice(0,9.1,14.8,2.64,11.3,6,2.12)
        lobby(0,-2.39,6.6)
    elif kind in ('lakeside','language'):
        long=kind=='lakeside'
        w=33 if long else 27
        wing(0,-2.4,w,8.8,4,brick,'brick',(0,1,2,3),top=grey)
        s=1 if long else -1
        wing(s*(w/2-4.4),4.52,8.8,5,4,brick,'ribbon',(0,1,3),top=grey)
        core(-s*(w/2-1.72),-1.67,3.6,10.5,14.82,ivory)
        if long:
            lattice(-13.25,1.62,6.68,5.8,14.1,3,1.4)
            for z in [2.9,6.46,9.87,13.32]:
                for a,b in [((-16.6,5),(-10.05,5)),((-16.6,5),(-16.6,-5))]:bar(a,b,z,.22,.2,white)
            for i in range(4):col(-16.5+i*2.14,5,.13,14.23)
        else:
            bow(1.8,2.02,13.83,2.4,4,brick)
        lobby(-s*6.35,-6.8,5.72,-1)
    elif kind=='mechanical':
        # Long blue workshop vault with a taller laboratory wing at its back.
        wing(0,-5.68,31,7.72,5,ivory,'ribbon',(0,1,2,3))
        wing(-1.84,3.8,27.32,10.92,3,white,'plain',(0,1,3))
        canopy(-1.84,3.8,27.99,11.34,10.75,2.83,blue)
        core(13.56,3.22,3.8,11.7,17.8,ivory)
        for k in range(6):rect(-14.63+5.12*k,-9.6,.46,.41,.44,16.98,brick)
        lobby(.68,9.26,6.71)
    elif kind=='civil':
        wing(0,-5,24,7,5,ivory,'plain',(0,2))
        for s in (-1,1):
            wing(8.75*s,3.48,6.5,9.96,5,white,'ribbon',(0,1,3))
            rect(8.75*s,8.66,.2,1.18,.32,16.83,brick)
        lobby(0,-1.5,5.45)
    elif kind in ('electric','materials','chemistry','environment','powerlab','envlab','medicine'):
        designs={
          'electric':(24,14,5,-1,'ribbon',brick), 'materials':(24,15,5,1,'plain',white),
          'chemistry':(25,15,5,-1,'brick',brick), 'environment':(23,14,5,1,'gallery',ivory),
          'powerlab':(21,13,4,-1,'plain',ivory), 'envlab':(23,14,4,1,'ribbon',brick),
          'medicine':(32,23,5,1,'ribbon',white)}
        w,d,n,s,style,mat=designs[kind]
        main=d*.62 if kind!='medicine' else 8.6
        h=wing(0,(main-d)/2,w,main,n,mat,style,(0,1,2,3))
        depth=d-main
        mid=main-d/2
        wing(s*(w/2-3.7),main/2,7.4,depth,n,ivory if mat==brick else brick,'plain',(0,1,3))
        if kind in ('electric','materials','chemistry','medicine'):
            wing(-s*(w/2-3.25),main/2,6.5,depth,n,ivory,'gallery',(1,3))
            if kind=='medicine':
                rect(0,10.02,4.22,19.5,2.68,4.17,ivory)
                facade(0,11.37,19.3,1,0,'curtain',3.59,4.48)
                rect(0,-7.2,h+.18,17,4.6,.57,glass)
            else:bow(0,mid,w-13.5,2.42,n,ivory)
        if kind in ('environment','chemistry','envlab'):
            core(s*(w*.5-1.9),-2.14,4.13,7.94,h+1.47,brick if mat==ivory else ivory)
        if kind=='powerlab':canopy(-2.84,-1.65,15.6,8.39,h+.42,1.26,steel)
        if kind=='materials':
            for i in range(4):rect(8.27,-2.2,h+.22+i*.28,5.5,3.6,.21,grey)
        if kind=='electric':lattice(-5.39,-2.7,11,5.42,h+.35,5,1.28)
        lobby(0,mid if kind=='medicine' else -d/2,5.47,1 if kind=='medicine' else -1)
    elif kind in ('westhome','southhome','greenhome'):
        # Preserve the map's dorm numbers; only silhouettes visible at altitude are inferred.
        w,d,n,m={'westhome':(22.4,10.6,6,ivory),'southhome':(22.8,11.5,7,white),'greenhome':(21.7,10.1,6,grey)}[kind]
        h=wing(0,0,w,d,n,m,'plain',(0,1,2,3),3.03,grey if kind=='westhome' else cap)
        if kind=='southhome':
            for s in (-1,1):
                for i in range(n):rect(s*7.29,d/2+.42,3.03*i+.3,7,.88,.56,white)
                rect(s*3.86,d/2+.56,0,.22,.57,h,grey)
            core(0,d/2-.85,4.2,3.06,h+1.17,ivory)
        elif kind=='westhome':
            for i in range(n):
                for s in (-1,1):rect(s*5.55,5.75,3.03*i+.17,10.01,.93,.72,ivory)
            for i in range(6):rect(-9.42+i*3.77,6.06,0,.21,.23,h,grey)
            # Shallow pitched grey roofs, roof vents and projecting end landings seen at 00:13.
            def roof_face(u):
                z=h+.5
                points=[(x,y,t) for x in (u-5.86,u+5.86) for y,t in [(-5.86,z),(0,z+2.11),(5.86,z)]]
                solid(points,[(0,1,2),(3,5,4),(0,3,4,1),(1,4,5,2),(0,2,5,3)],mats['Roof'])
            roof_face(-5.64)
            roof_face(5.64)
            rect(0,0,h+2.57,23.11,.24,.23,dark)
            for x in (-8.73,1.83,8.71):
                rect(x,-2.3,h+1.34,1.43,1.16,1.44,grey)
                rect(x,-2.3,h+2.77,1.56,1.26,.15,ivory)
            for side in (-1,1):
                for i in range(n):
                    rect(side*(w/2+.29),0,3.03*i+.32,.74,3.11,.22,grey)
                    rect(side*(w/2+.5),0,3.03*i+.52,.29,2.91,.62,ivory)
                    rect(side*(w/2+.15),0,3.03*i+1.15,.15,2.57,1.56,smoke)
        else:
            for s in (-1,1):
                rect(s*7.65,5.21,.1,.53,.44,h,white)
                rect(s*7.65,-5.21,.1,.53,.44,h,white)
            rect(0,0,h+.18,5.11,4.23,.74,grey)
        lobby(0,d/2+(.74 if kind=='southhome' else .15),3.27)
    elif kind=='gate':
        # Looking into campus: covered turnstile, security kiosk and vehicle lane.
        ped=site['westGate']['pedestrian']
        ped_side=0
        navy,trim,bank,signal=[mats[n] for n in ('Canopy navy','Canvas trim','Bank blue','Signal green')]
        booth=site['westGate']['booth']
        mass(booth,ped_side-.34,2.32,3.15,2.74,bank)
        rect(booth,ped_side-.34,.08,2.38,3.21,.15,dark)
        rect(booth,ped_side-.34,.91,2.39,3.22,.09,white)
        rect(booth,ped_side-.34,1,2.35,3.18,1.37,smoke)
        for s in (-1,1):
            for i in (-1,0,1):
                rect(booth+s*1.18,ped_side-.34+1.58*i,.96,.065,.076,1.46,steel)
                rect(booth+1.16*i,ped_side-.34+s*1.59,.96,.075,.081,1.46,steel)
            rect(booth,ped_side-.34+s*1.63,1.01,2.48,.21,.071,steel)
            rect(booth+s*1.2,ped_side-.34,1.01,.18,3.26,.071,steel)
            rect(booth,ped_side-.34+s*1.64,2.36,2.51,.12,.45,navy)
        rect(booth,ped_side-.34,2.8,2.72,3.55,.13,steel)
        rect(booth,ped_side-.34,2.93,2.68,3.52,.085,dark)
        # Bowed navy fabric over the pedestrian lane, scalloped front & rear hems.
        def strip(x1,z1,x2,z2,v,depth,thick,mat):
            pts=[(x,-u,z+h) for u in (v-depth/2,v+depth/2)
                 for x,z,h in [(x1,z1,0),(x2,z2,0),(x2,z2,thick),(x1,z1,thick)]]
            solid(pts,[(0,1,2,3),(7,6,5,4),(4,5,1,0),(5,6,2,1),(6,7,3,2),(7,4,0,3)],mat)
        def profile(i):
            t=i/20-1
            return ped+t*1.84,2.59+.69*(1-t*t)
        for i in range(40):
            x1,z1=profile(i); x2,z2=profile(i+1)
            strip(x1,z1,x2,z2,ped_side+1.7,9.8,.055,navy)
            for v in (-3.19,6.59):
                a=2.36+.035*(-1)**i
                strip(x1,a,x2,4.72-a,ped_side+v,.036,.29,trim)
                strip(x1,2.58,x2,2.58,ped_side+v,.025,max(z1,z2)-2.54,navy)
            if not i%4:
                ex,ez=profile(i+4)
                for k in range(6):strip(x1,z1-.055,ex,ez-.055,ped_side-3.1+1.92*k,.05,.051,steel)
        for s in (-1,1):
            x=ped+s*1.76
            rect(x,ped_side+1.7,2.42,.06,9.8,.2,trim)
            for k in range(6):
                v=ped_side-3.1+1.92*k
                col(x,v,.046,2.57,steel)
                rect(x,v,0,.15,.17,.09,dark)
                rect(ped,v,2.54,3.5,.058,.057,steel)
            # Side queue guides do not cross the walking axis.
            mass(x,ped_side+1.7,.055,9.6,.13,steel)
            for h in (.42,.91):rect(x,ped_side+1.7,h,.052,9.62,.053,steel)
            u=ped+s*.99
            mass(u,ped_side,.36,1.68,1.01,steel)
            rect(u,ped_side,.96,.37,1.69,.115,smoke)
            for side in (-1,1):
                rect(u,ped_side+side*.85,.22,.31,.042,.62,bank)
                rect(u,ped_side+side*.88,.78,.21,.035,.034,signal)
                rect(u,ped_side+side*.57,1.064,.18,.21,.023,signal)
                rect(u,ped_side+side*.51,1.08,.038,.038,.27,steel)
                rect(u,ped_side+side*.51,1.34,.225,.085,.326,smoke)
                rect(u,ped_side+side*.56,1.39,.17,.024,.18,blue)
            rect(u,ped_side,.04,.39,1.72,.08,dark)
            for v in [-.74,.74]:bar((u,ped_side+v),(x,ped_side+v),.72,.05,.057,steel)
        # One perimeter, with openings at the walkway and the vehicle entrance.
        half=site['westGate']['gateHalf']
        wall((site['westGate']['wallEnds'][0],0),(ped-1.8,0))
        wall((ped+1.8,0),(-half-.15,0))
        wall((half+.15,0),(site['westGate']['wallEnds'][1],0))
        mass(4.42,0,.64,.81,1.31,mats['Postal yellow'])
        rect(4.42,0,1.3,.68,.85,.09,dark)
        for u in (-9.87,-7.72):col(u,.41,.062,2.17,steel)
        rect(-8.8,.41,.91,2.3,.12,1.35,navy)
        rect(-8.8,.477,1,2.16,.025,.86,white)
        for i in range(5):rect(-8.8,.496,1.1+i*.15,1.82,.018,.038,steel)
    elif kind in ('westpost','westbank'):
        # Two adjoining street fronts face the path just inside the west gate.
        post=kind=='westpost'
        w=13.6 if post else 8.6
        brand=mats['Postal green' if post else 'Bank blue']
        stripe=mats['Postal yellow'] if post else white
        mass(0,0,w,6.6,4.42,ivory)
        rect(0,0,4.42,w+.17,6.72,.19,dark)
        rect(0,0,4.61,w-.32,6.31,.06,grey)
        rect(0,-1.7,4.65,2.68,1.22,.51,steel)
        rect(0,3.37,.18,w-.4,.16,2.88,smoke)
        rect(0,3.44,.06,w,.27,.19,dark)
        rect(0,3.75,3.05,w+.04,1.52,.14,steel)
        rect(0,4.38,3.19,w+.04,.24,1.1,brand)
        rect(0,4.51,3.19,w,.05,.088,stripe)
        for side in (-1,1):
            rect(side*(w/2-.18),3.44,0,.35,.34,3.08,white)
            rect(side*(w/2+.023),0,1,.06,4.5,1.52,glass)
            for i in range(-2,3):rect(side*(w/2+.065),i*1.11,1,.08,.052,1.54,white)
        if post:
            for u in [-5.66,-4.04,-2.42,-.8,.82,2.44]:
                rect(u,3.52,.23,1.55,.08,2.61,glass)
                rect(u-.79,3.59,.2,.064,.12,2.78,steel)
            for u in [-1.76,-1.46]:rect(u,3.65,.81,.054,.126,.76,white)
            rect(-1.6,3.62,2.48,3.25,.15,.09,white)
            rect(-1.6,3.59,.89,9.68,.06,.11,brand)
            # Pillar box on the postal side of the pavement.
            mass(-5.8,4.47,.87,.69,1.34,brand)
            rect(-5.8,4.47,1.33,.97,.79,.12,brand)
            rect(-5.8,4.83,1.08,.57,.03,.1,dark)
            rect(-5.8,4.84,.81,.42,.05,.18,stripe)
            machines=[4.91]
        else:
            rect(-2.77,3.51,.2,2.64,.13,2.77,glass)
            rect(-2.77,3.63,1.15,1.96,.19,1.29,steel)
            rect(-2.77,3.76,1.32,1.59,.1,.8,glass)
            rect(-2.77,4.38,3.21,2.97,.26,1.08,dark)
            machines=[.1,2.75]
        for x in machines:
            rect(x,3.53,.18,2.53,.2,2.82,brand)
            mass(x,3.84,1.34,.86,2.14,steel)
            rect(x,4.302,1.12,.94,.09,.75,dark)
            rect(x,4.366,1.26,.77,.046,.47,blue)
            rect(x,4.37,.94,1.04,.42,.08,dark)
            rect(x,4.31,.57,.67,.1,.074,smoke)
            rect(x,4.29,1.95,1.08,.09,.114,white)
            for side in [-1,1]:
                rect(x+side*.86,4.03,.14,.07,1.29,2.2,steel)
                rect(x+side*.86,4.03,1.04,.09,1.21,1.19,glass)
                parts.append([x+side*.86,4.03,.09,1.29,2.34,0])
    elif kind=='westarena':
        wing(0,0,26,16,2,ivory,'ribbon',(0,1,2,3),4.27)
        canopy(0,0,27.2,17.6,8.94,2.61,steel)
        for i in range(9):rect(-12.53+3.13*i,8.22,0,.29,.56,8.93,white)
        lobby(0,8.12,6.12)
    else:
        raise ValueError(kind)
    return [[round(value,4) for value in part] for part in parts]
