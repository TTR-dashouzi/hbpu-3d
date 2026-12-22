import * as T from 'three'
import {blocks,fields,roads,X,Z,local,offset,nearBridge,hill} from './site'
import {nearCourt} from './sports'
import {eastGround,eastGarden} from './east'
import {westGround} from './west'
import {nursery} from './trees'
import {nearWall} from './roadside'
import {destructibleGround} from './terrain'

// One continuously curved road network drives both the painted surface and the planting strips.
export function grounds(scene,m,materials,mobile) {
  const {rand}=m
  const surface=document.createElement('canvas')
  const size=mobile?3072:6144
  surface.width=size
  surface.height=size*2/3
  const ctx=surface.getContext('2d')
  ctx.scale(size/1200,size/1200)
  ctx.translate(600,400)
  ctx.fillStyle='#71854d'
  ctx.fillRect(-600,-400,1200,800)
  for(let i=0;i<3900;i++) {
    const x=rand()*1200-600,z=rand()*800-400,r=rand()*30+5
    const g=ctx.createRadialGradient(x,z,0,x,z,r)
    g.addColorStop(0,rand()>.5?'#b1b9726b':'#35574078')
    g.addColorStop(1,'#566e4000')
    ctx.fillStyle=g
    ctx.fillRect(x-r,z-r,2*r,2*r)
  }
  function path(pts) {
    ctx.beginPath()
    for(const [x,z] of pts) ctx.lineTo(x,z)
  }
  for(const b of blocks) {
    if(b.bridge||b.type==='fountain') continue
    ctx.save()
    ctx.translate(b.x,b.z)
    ctx.rotate(-b.angle)
    if(b.type==='meiyuan') {
      ctx.fillStyle='#d8c8b4'
      ctx.fillRect(-12,9,24,35)
      ctx.fillStyle='#ab9281'
      for(const v of [15,16,28,29]) ctx.fillRect(-12,v,24,.39)
    }
    if(b.type==='gate') {
      ctx.fillStyle='#c7bcaf'
      ctx.fillRect(-20.1,-4.1,25.2,5.2)
      ctx.restore()
      continue
    }
    if(b.survey) {
      const w=b.w/2,d=b.d/2
      const apron=b.type.endsWith('home')?1.75:2.35
      ctx.fillStyle='#c8c1b5'
      ctx.fillRect(-w-apron,-d-apron,b.w+apron*2,b.d+apron*2)
      ctx.fillStyle='#ada79d'
      for(let i=-Math.floor(w/3);i<=Math.floor(w/3);i++) ctx.fillRect(3*i,-d-apron,.068,b.d+2*apron)
      if(b.type==='westbank'||b.type==='westpost') {
        ctx.fillStyle='#cfc7b8'
        ctx.fillRect(-w-.25,d,b.w+.5,6.7)
        ctx.fillStyle='#afa99c'
        for(let i=1;i<=5;i++)ctx.fillRect(-w-.25,d+i*1.12,b.w+.5,.09)
      }
      if(b.type==='innovation') {
        ctx.fillStyle='#dfdbd0'
        ctx.fillRect(-22,15.6,44,7.4)
        // Tie the underpass to the sidewalk of the west road.
        ctx.fillRect(-1,22.5,10,16)
        for(const u of [-1,8.55]) {
          ctx.fillStyle='#a49484'
          ctx.fillRect(u,15.6,.45,22)
        }
        ctx.fillStyle='#bdb6a8'
        for(let v=23;v<37;v+=2.3) ctx.fillRect(-.55,v,9.1,.13)
        for(let i=0;i<3;i++) {
          ctx.fillStyle=i%2?'#c0b8ab':'#948e81'
          ctx.fillRect(1.1+i*2.38,-4.95,.43,21.05)
        }
      }
      if(b.type==='auditorium') {
        ctx.fillStyle='#c9bfb0'
        ctx.fillRect(-5.1,5,10.2,17)
      }
      if(b.type==='artcourt') {
        ctx.fillStyle='#d7cfc1'
        ctx.fillRect(-8,12,18,12)
      }
      if(b.type==='library') {
        ctx.fillStyle='#bdb8ac'
        ctx.fillRect(-3,9,5,14)
        ctx.fillRect(6.7,8,3.4,15)
      }
      ctx.restore()
      continue
    }
    if(b.plan) {
      ctx.scale(b.plan.mirror,1)
      const north=!!b.plan.drum
      ctx.fillStyle='#c1b9af'
      ctx.fillRect(-21,-b.d/2-1.5,42,b.d+3)
      ctx.fillStyle='#729354'
      ctx.fillRect(-7,north?-5:-3,23,north?9.5:18.5)
      ctx.fillStyle='#c4b9ae'
      ctx.fillRect(-8,north?-1.92:4.3,30,2.8)
      ctx.fillRect(6,-4,3,north?10:21)
      ctx.restore()
      continue
    }
    const apron=b.type==='dorm'?3.5:5.4
    ctx.fillStyle='#c3bcb0'
    ctx.fillRect(-b.w/2-apron,-b.d/2-apron,b.w+2*apron,b.d+2*apron)
    if(b.type!=='wisdom') {
      ctx.fillStyle='#aaa59b'
      ctx.fillRect(-4.7,0,9.4,b.d/2+12)
    }
    ctx.restore()
  }
  for(const r of roads) {
    const spline=new T.CatmullRomCurve3(r.pts.map(([x,z])=>new T.Vector3(x,0,z)))
    r.points=spline.getSpacedPoints(Math.ceil(spline.getLength()/2)).map(p=>[p.x,p.z])
  }
  const surfaceOrder=[...roads].sort((a,b)=>(b.type==='path')-(a.type==='path'))
  ctx.lineJoin=ctx.lineCap='round'
  for(const [diff,color] of [[4.8,'#69765c'],[4.38,'#c5bdae'],[.64,'#93918a'],[0,'#656969']]) {
    for(const r of surfaceOrder) {
      if(r.type==='path' && diff>.66) continue
      path(r.points)
      ctx.lineWidth=r.width+diff
      ctx.strokeStyle=r.type==='path'&&diff===0?'#b6a894':color
      ctx.stroke()
    }
  }
  function lane(points,w,c,dash) {
    path(points);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([])
  }
  // Keep the crossing itself clear of center and edge lines.
  ctx.save()
  ctx.beginPath()
  ctx.rect(-600,-400,1200,800)
  ctx.rect(X(1976),Z(461),X(2044)-X(1976),Z(506)-Z(461))
  ctx.rect(X(484),Z(659),X(515)-X(484),Z(687)-Z(659))
  ctx.rect(X(721),Z(658),X(751)-X(721),Z(688)-Z(658))
  const [turnX,turnZ]=roads[10].pts.at(-1)
  ctx.moveTo(turnX+5.6,turnZ)
  ctx.arc(turnX,turnZ,5.6,0,Math.PI*2)
  ctx.clip('evenodd')
  for(const r of roads.filter(r=>r.type!=='path')) {
    if(r.type==='ring'||r===roads[9]) continue
    lane(r.points,.17,'#e0c78e',[3,4])
    for(const s of [-1,1]) {
      lane(shift(r.points,(r.width/2-.42)*s),.145,'#dcdad3',[])
      if(r.type==='outer') lane(shift(r.points,(r.width/4)*s),.14,'#dfdfd8',[4,5])
    }
  }
  ctx.restore()
  for(const [x,z,a] of [[1155,94,0],[527,495,1.91],[1985,67,0],[1495,263,.3],[770,355,-.35],[442,1119,0],
                         [716,673,0],[756,673,0],[736,694,Math.PI/2]]) {
    ctx.save()
    ctx.translate(X(x),Z(z))
    ctx.rotate(a)
    ctx.fillStyle='#e7dfcd'
    for(let i=-6;i<=6;i++) ctx.fillRect(-2.5,i*.78,5,.42)
    ctx.restore()
  }
  westGround(ctx)
  eastGround(ctx)
  for(const b of blocks) {
    if(b.bridge||b.type==='fountain') continue
    ctx.save()
    ctx.translate(b.x,b.z)
    ctx.rotate(-b.angle)
    ctx.shadowColor='#212724e0'
    ctx.shadowBlur=size/260
    ctx.fillStyle='#383931'
    if(b.survey) {
      for(const [x,z,w,d,,angle] of b.volumes) {
        if(w<1||d<1) continue
        ctx.save()
        ctx.translate(x,z)
        ctx.rotate(angle)
        ctx.fillRect(-w/2,-d/2,w,d)
        ctx.restore()
      }
    } else if(b.plan) {
      for(const [x,z,w,d,round] of b.parts) {
        if(round) {
          ctx.beginPath()
          ctx.arc(x,z,w/2,0,Math.PI*2)
          ctx.fill()
        } else ctx.fillRect(x-w/2,z-d/2,w,d)
      }
    } else if(b.type!=='gate'&&b.type!=='midgate') ctx.fillRect(-b.w/2,-b.d/2,b.w,b.d)
    ctx.restore()
  }
  const texture=new T.CanvasTexture(surface)
  texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=8
  const lawn=new T.MeshLambertMaterial({map:texture})
  lawn.onBeforeCompile=shader=>{
    shader.uniforms.grit={value:materials.grit}
    shader.vertexShader='attribute float cut,soil; varying float depthCut,coverage;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      depthCut=cut;
      coverage=soil;
    `)
    shader.fragmentShader='uniform sampler2D grit; varying float depthCut,coverage;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 p=vMapUv*vec2(1200.,800.);
      vec3 grain=texture2D(grit,p*.058).rgb-.5;
      vec3 small=texture2D(grit,p*.41).rgb-.5;
      float grass=smoothstep(.012,.049,diffuseColor.g-diffuseColor.r);
      float variation=texture2D(grit,p*.005).g-.5;
      diffuseColor.rgb*=1.+(.14+grass*.28)*grain.x+(.15+grass*.4)*small.y+.10*variation;
      vec2 gap=abs(fract(p/.84)-.5);
      float tile=step(.09,diffuseColor.r-diffuseColor.b)*(1.-grass);
      diffuseColor.rgb*=1.-tile*.25*step(.484,max(gap.x,gap.y))*(1.-smoothstep(.01,.14,length(fwidth(p))));
      float charred=smoothstep(.02,1.9,depthCut+grain.x*.38);
      vec3 soil=mix(vec3(.172,.092,.047),vec3(.023,.017,.014),charred);
      soil*=1.+grain.x*.88+small.y*.65+variation*.49;
      diffuseColor.rgb=mix(diffuseColor.rgb,soil,smoothstep(.002,.14,coverage*(1.+grain.x)));
    `)
  }
  const plane=new T.PlaneGeometry(1200,800,450,300).rotateX(-Math.PI/2)
  const pos=plane.attributes.position
  plane.setAttribute('cut',new T.BufferAttribute(new Float32Array(pos.count),1))
  plane.setAttribute('soil',new T.BufferAttribute(new Float32Array(pos.count),1))
  for(let i=0;i<pos.count;i++) pos.setY(i,hill(pos.getX(i),pos.getZ(i)))
  plane.computeVertexNormals()
  const ground=new T.Mesh(plane,lawn)
  ground.receiveShadow=true
  scene.add(ground)
  // Continue the ridgeline beyond the map so a tall phone viewport never sees the edge.
  const terrain=new T.PlaneGeometry(4100,4200,310,312).rotateX(-Math.PI/2)
  const ext=terrain.attributes.position
  const colors=[]
  for(let i=0;i<ext.count;i++) {
    const x=ext.getX(i),z=ext.getZ(i)
    const border=Math.max(Math.abs(x)-598,Math.abs(z)-398)
    const height=hill(x,z)+Math.max(0,Math.min(1,border/75))*(44+31*Math.cos(.013*z+.01*x))
    ext.setY(i,height+(border<0?Math.max(-52,border*.63):-2))
    const c=new T.Color('#506840').multiplyScalar(.82+rand()*.52)
    colors.push(c.r,c.g,c.b)
  }
  terrain.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  terrain.computeVertexNormals()
  scene.add(new T.Mesh(terrain,new T.MeshLambertMaterial({vertexColors:true})))
  const grove=nursery(scene,m)
  const pixels=ctx.getImageData(0,0,size,surface.height).data
  function clear(x,z,r=3.5) {
    if(x>X(440)-r && x<X(565)+r && z>Z(541)-r && z<Z(705)+r) return false
    if(Math.abs(x-X(1985))<23+r&&z>Z(-29)&&z<Z(78)) return false
    if(Math.hypot(x-X(1985),z-Z(139))<22+r) return false
    if(x>X(1974)-r && x<X(2050)+r && z>Z(150) && z<Z(570))return false
    if(x>X(2138)-r && x<X(2284)+r && z>Z(395)-r && z<Z(455)+r)return false
    if(x>X(136)-r && x<X(273)+r && z>Z(708)-r && z<Z(789)+r)return false
    if(Math.abs(x-X(1148))<16+r && Math.abs(z-Z(221))<36+r) return false
    if(Math.abs(x-X(954))<13+r && Math.abs(z-Z(230))<7.5+r) return false
    for(const f of fields) {
      const [u,v]=local(f,x,z)
      if(Math.abs(u)<26*f.s+r && Math.abs(v)<38*f.s+r) return false
      if(Math.hypot(u,Math.max(0,Math.abs(v)-19*f.s))<19.2*f.s+r+2.2) return false
    }
    for(const b of blocks) {
      if(Math.abs(x-b.x)>63+r || Math.abs(z-b.z)>38+r) continue
      const [u,v]=local(b,x,z)
      if(Math.abs(u)<b.w/2+r+1 && Math.abs(v)<b.d/2+r+1) return false
      if(Math.abs(u)<5+r && v>0 && v<b.d/2+16) return false
    }
    if(nearBridge(x,z,r)) return false
    if(nearCourt(x,z,r)) return false
    return grass(x,z)
  }
  // A small spatial index keeps woodland, curbs and walking routes separate.
  const cells=new Set()
  function plant(x,z,h,gold=false) {
    if(nearWall(x,z,1.15)) return
    const key=Math.floor(x/4)+':'+Math.floor(z/4)
    if(cells.has(key)) return
    cells.add(key)
    grove.add(x,z,h,gold)
  }
  for(const r of roads) {
    if(r.type==='ring')continue
    for(const s of [-1,1]) {
      const row=shift(r.points,s*(r.width/2+3.75))
      const behind=r===roads[0]&&shift(r.points,s*(r.width/2+6.75))
      for(let i=3;i<row.length-2;i+=4) {
        const [x,z]=behind&&nearWall(...row[i],1.15)?behind[i]:row[i]
        if(clear(x,z,1.75)) plant(x,z,6.7+rand()*3.8,r===roads[7]&&Math.abs(x-X(1147))>72)
      }
      if(r.type==='path') continue
      const poles=shift(r.points,s*(r.width/2+1))
      for(let i=6;i<poles.length-1;i+=14) {
        const [x,z]=poles[i]
        if(nearWall(x,z,.8))continue
        if(x>X(438)&&x<X(563)&&z>Z(550)&&z<Z(702))continue
        if(nearBridge(x,z)||nearCourt(x,z,1)) continue
        if(Math.hypot(x-X(1985),z-Z(139))<20)continue
        if(blocks.some(b=>b.type.endsWith('gate') && Math.hypot(b.x-x,b.z-z)<28)) continue
        if(roads.some(other=>other!==r && other.points.some(([u,v])=>Math.hypot(x-u,z-v)<other.width/2+.35))) continue
        m.cylinder(x,3.23,z,.132,6.46,'#475353')
        m.cylinder(x,.49,z,.32,.98,'#484d4e')
        m.cylinder(x,6.49,z,.71,.13,'#454b46')
        m.add('light',x,6.21,z,.44,.41,.44,'#f7e1b4')
        m.add('pool',x,.095,z,14,1,14,0xffd89a)
      }
    }
  }
  function grass(x,z) {
    const i=(Math.floor((z+400)*size/1200)*size+Math.floor((x+600)*size/1200))*4
    return pixels[i+1]>pixels[i]+4
  }
  for(let i=0;i<(mobile?4800:7500);i++) {
    const x=rand()*1140-570,z=rand()*720-360
    const edge=Math.abs(x)>445||z>268||z<-221
    if(!grass(x,z)|| !grass(x+2,z)|| !grass(x,z-2)) continue
    if(!edge && hill(x,z)<1 && rand()>.42) continue
    if(!edge && !clear(x,z,3)) continue
    plant(x,z,5.8+rand()*(edge?11:6.3))
  }
  for(const b of blocks.filter(b=>b.plan)) {
    const garden=b.plan.drum?[[-3,2,5.1],[2,-3.5,5.7],[12,2.7,4.2]]:
      [[-3,1,6.9],[2,11,7.8],[12,10,7.1],[-3,14,6.4],[13,1,5.8]]
    for(const [u,v,h] of garden) plant(...offset(b,u*b.plan.mirror,v),h)
  }
  const center=blocks.find(b=>b.type==='innovation')
  for(const u of [-3.3,11.3]) {
    const [x,z]=offset(center,u,25.6)
    m.box(x,.18,z,2.6,.36,6.8,'#aa9b87',center.angle)
    m.box(x,.38,z,2.3,.08,6.5,'#4e683c',center.angle)
    m.block(x,z,2.6,6.8,.43,false,center.angle)
    for(let i=-3;i<=3;i++) {
      const [bx,bz]=offset(center,u,25.6+i*.87)
      m.add('bush',bx,.77,bz,2.2,.94,1.34,i%2?'#61783c':'#506f37',center.angle)
    }
    plant(x,z,5.6)
  }
  // Shelter belt along the eastern edge of the teaching courts.
  for(let i=0;i<24;i++) {
    const u=X(1302)+(i%2)*3.1,v=Z(131)+i*2.97
    if(Math.abs(v-Z(216))>3.5 && grass(u,v)) plant(u,v,8.6+rand()*5.2)
  }
  eastGarden(scene,m,plant)
  plaza(scene,m,plant)
  grove.finish()
  return destructibleGround(ground)
}
function shift(points,amount) {
  return points.map(([x,z],i)=>{
    const before=points[Math.max(0,i-1)],after=points[Math.min(points.length-1,i+1)]
    const dx=after[0]-before[0],dz=after[1]-before[1]
    const k=amount/(Math.hypot(dx,dz)||1)
    return [x-k*dz,z+k*dx]
  })
}
function plaza(scene,m,plant) {
  const x=X(1147),z=Z(227)
  const paving=document.createElement('canvas')
  paving.width=992
  paving.height=2112
  const ctx=paving.getContext('2d')
  ctx.translate(496,1056)
  ctx.scale(32,32)
  ctx.fillStyle='#d2cbc5'
  ctx.fillRect(-15.5,-33,31,66)
  for(let k=-6;k<=6;k++) {
    const a=k*5.4
    for(const p of [-.26,.26]) {
      ctx.fillStyle='#b2918b'
      ctx.fillRect(a+p,-33,.135,66)
      ctx.fillRect(-15.5,a+p,31,.135)
    }
    for(let i=-2;i<=2;i++) {
      ctx.fillStyle='#986e6a'
      ctx.fillRect(5.4*i-.34,a-.34,.68,.68)
    }
  }
  const circle=(r,c)=>{
    ctx.fillStyle=c
    ctx.beginPath()
    ctx.arc(0,0,r,0,Math.PI*2)
    ctx.fill()
  }
  circle(11.55,'#6f8596')
  circle(11.16,'#c5c7c4')
  for(let i=0;i<8;i++) {
    ctx.rotate(Math.PI/4)
    ctx.fillStyle='#ba7774'
    ctx.beginPath()
    ctx.moveTo(-2.1,-7.18)
    ctx.lineTo(0,-10.63)
    ctx.lineTo(2.1,-7.18)
    ctx.fill()
  }
  function frame(r,width) {
    ctx.lineWidth=width
    ctx.strokeStyle='#768fa2'
    ctx.strokeRect(-r,-r,r*2,r*2)
  }
  frame(7.38,.79)
  circle(6.66,'#6c859b')
  circle(6.35,'#dbd4c9')
  ctx.save()
  ctx.rotate(Math.PI/4)
  frame(4.13,.56)
  ctx.restore()
  circle(3.27,'#8197a3')
  circle(3.04,'#c4b4ac')
  circle(.75,'#83909c')
  circle(.53,'#ded5c9')
  for(let u=-16;u<16;u+=.8) for(let v=-33;v<33;v+=.8) {
    ctx.fillStyle=`rgba(65,58,56,${.015+m.rand()*.073})`
    ctx.fillRect(u,v,.8,.8)
    ctx.strokeStyle='#604f4c27'
    ctx.lineWidth=.022
    ctx.strokeRect(u,v,.8,.8)
  }
  const texture=new T.CanvasTexture(paving)
  texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=8
  const floor=new T.Mesh(new T.PlaneGeometry(31,66).rotateX(-Math.PI/2),new T.MeshLambertMaterial({map:texture}))
  floor.userData.trim=true
  floor.receiveShadow=true
  floor.position.set(x,.14,z)
  scene.add(floor)
  m.box(x,.06,z,31,.12,66,'#bab0a7')
  for(const s of [-1,1]) {
    m.box(x+s*15.67,.07,z+25,1.63,.14,15,'#b6aea1')
    for(let i=-3;i<=3;i++) {
      m.cylinder(x+s*15.67,1.49,z+25+i*2.32,.085,2.91,'#747f87')
      m.box(x+s*15.67,2.9,z+25+i*2.32,2.11,.09,.1,'#97b6c4')
    }
    m.box(x+s*15.67,2.99,z+25,2.19,.12,14.95,'#3185b0')
  }
  for(let i=0;i<3;i++) m.box(x,.205+i*.13,z-27,4.75-i*.56,.13,3.55-i*.48,'#c5c0ba')
  m.cylinder(x,7.6,z-27,.12,15.2,'#aaaaa2')
  m.block(x,z-27,.26,.26,15,true)
  for(let i=0;i<21;i++) {
    m.box(x+.1+i*.2,13.44-.017*i,z-27+.21*Math.sin(i*.41),.24,2.34,.09,'#b61f17')
  }
  for(const s of [-1,1]) for(let i=-4;i<=4;i++) {
    if(i===0||i===-3||i===1) continue
    const u=x+s*14.34,v=z+i*7.32
    plant(u,v,4.8+1.1*m.rand())
    m.box(u,.23,v,2.22,.2,4.62,'#b5ac96')
    m.box(u,.36,v,2.05,.14,4.44,'#576935')
    for(let k=-3;k<=3;k++)
      m.add('bush',u-s*.58,.69,v+k*.59,1.13,.77+m.rand()*.31,1.13,k%3?'#506332':'#647941')
  }
}
